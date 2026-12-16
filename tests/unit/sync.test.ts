import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { carregarCache } from '../../src/lib/catalog.ts';
import { projectSchema } from '../../src/lib/schema.ts';
import { escolherRefDocumentos, sincronizarTodos, type Fetch } from '../../src/lib/sync.ts';

const HASH = 'c'.repeat(64);
const projeto = projectSchema.parse({
  id: 'app', nome: 'App', slug: 'app', resumo: 'r', descricao: 'd', categoria: 'c', status: 'estavel',
  repositorio: { dono: 'o', nome: 'r', publico: true },
  distribuicao: { arquivoPrincipal: ['App-*.zip'], sistema: 'Windows' },
  documentacao: [{ slug: 'leia', titulo: 'Leia', fonte: 'repo:README.md' }],
  changelog: 'repo:CHANGELOG.md',
});

const repo = { full_name: 'o/r', html_url: 'https://github.com/o/r', private: false, description: null, license: { spdx_id: 'MIT', name: 'MIT' }, language: 'C#', stargazers_count: 1, forks_count: 0, open_issues_count: 0, default_branch: 'main', pushed_at: '2026-01-02T00:00:00Z', topics: [] };
const releases = [
  { tag_name: 'v2', name: 'Rascunho', draft: true, prerelease: false, published_at: null, html_url: 'https://github.com/o/r/releases/tag/v2', body: '', assets: [] },
  { tag_name: 'v1', name: 'App 1', draft: false, prerelease: false, published_at: '2026-01-01T00:00:00Z', html_url: 'https://github.com/o/r/releases/tag/v1', body: 'notas', assets: [
    { name: 'App-1.zip', size: 10, download_count: 7, browser_download_url: 'https://github.com/o/r/releases/download/v1/App-1.zip', state: 'uploaded', digest: `sha256:${HASH}` },
    { name: 'App-1.zip.sha256', size: 80, download_count: 1, browser_download_url: 'https://github.com/o/r/releases/download/v1/App-1.zip.sha256', state: 'uploaded' },
  ] },
];

type Rota = (url: string) => Response | Promise<Response>;
function fetchFalso(rotas: Record<string, Rota>, padrao?: Rota): Fetch & { chamadas: string[] } {
  const chamadas: string[] = [];
  const f = (async (entrada: string | URL | Request) => {
    const url = String(entrada);
    chamadas.push(url);
    const chave = Object.keys(rotas).find((k) => url.includes(k));
    if (chave) return rotas[chave]!(url);
    if (padrao) return padrao(url);
    return new Response('não encontrado', { status: 404 });
  }) as Fetch & { chamadas: string[] };
  f.chamadas = chamadas;
  return f;
}
const ok = (corpo: unknown, headers: Record<string, string> = {}) => () => new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status: 200, headers: { 'x-ratelimit-remaining': '50', ...headers } });
const rotasOk: Record<string, Rota> = {
  '/releases?': ok(releases),
  'contents/README.md': ok('# Leia\n\nConteúdo'),
  'contents/CHANGELOG.md': ok('# Changelog\n\n## [1] - 2026-01-01'),
  'App-1.zip.sha256': ok(`${HASH}  App-1.zip`),
  'repos/o/r': ok(repo),
};

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'cc-sync-'));
});
const agora = () => new Date('2026-06-01T12:00:00Z');

describe('sincronização', () => {
  it('grava cache válido, ignora rascunhos e lê documentos na tag estável', async () => {
    const f = fetchFalso(rotasOk);
    const r = await sincronizarTodos([projeto], { fetch: f, dadosDir: dir, agora, token: 'segredo' });
    expect(r.sucesso).toEqual(['app']);
    const cache = carregarCache('app', dir)!;
    expect(cache.releases.map((x) => x.tag)).toEqual(['v1']);
    expect(cache.releases[0]?.sha256Principal).toBe(HASH);
    expect(cache.releases[0]?.sha256Origem).toBe('ambos');
    expect(cache.refDocumentos).toBe('v1');
    expect(f.chamadas.some((u) => u.includes('contents/README.md?ref=v1'))).toBe(true);
    expect(readFileSync(join(dir, 'remote', 'app', 'README.md'), 'utf8')).toContain('Conteúdo');
    const status = JSON.parse(readFileSync(join(dir, 'sync-status.json'), 'utf8'));
    expect(status.projetos.app).toMatchObject({ ok: true, erro: null, ultimoSucesso: '2026-06-01T12:00:00.000Z' });
  });

  it('nunca grava o token em disco', async () => {
    await sincronizarTodos([projeto], { fetch: fetchFalso(rotasOk), dadosDir: dir, agora, token: 'token-super-secreto' });
    for (const a of ['github/app.json', 'sync-status.json']) expect(readFileSync(join(dir, a), 'utf8')).not.toContain('token-super-secreto');
  });

  it('preserva os últimos dados válidos quando a API falha depois', async () => {
    await sincronizarTodos([projeto], { fetch: fetchFalso(rotasOk), dadosDir: dir, agora });
    const antes = readFileSync(join(dir, 'github', 'app.json'), 'utf8');
    const docAntes = readFileSync(join(dir, 'remote', 'app', 'README.md'), 'utf8');

    const falhas: [string, Fetch][] = [
      ['rede', fetchFalso({}, () => { throw new TypeError('fetch failed'); })],
      ['erro 500', fetchFalso({ ...rotasOk, 'repos/o/r': () => new Response('x', { status: 500 }) })],
      ['cota 403', fetchFalso({ ...rotasOk, 'repos/o/r': () => new Response('rate', { status: 403, headers: { 'x-ratelimit-remaining': '0' } }) })],
      ['cota quase esgotada', fetchFalso({ ...rotasOk, 'repos/o/r': ok(repo, { 'x-ratelimit-remaining': '2' }) })],
      ['documento 404', fetchFalso({ ...rotasOk, 'contents/README.md': () => new Response('', { status: 404 }) })],
      ['JSON inválido', fetchFalso({ ...rotasOk, '/releases?': ok('{quebrado') })],
    ];
    for (const [nome, f] of falhas) {
      const r = await sincronizarTodos([projeto], { fetch: f, dadosDir: dir, agora: () => new Date('2026-07-01T00:00:00Z') });
      expect(r.falhas, nome).toHaveLength(1);
      expect(readFileSync(join(dir, 'github', 'app.json'), 'utf8'), nome).toBe(antes);
      expect(readFileSync(join(dir, 'remote', 'app', 'README.md'), 'utf8'), nome).toBe(docAntes);
      const status = JSON.parse(readFileSync(join(dir, 'sync-status.json'), 'utf8'));
      expect(status.projetos.app.ok, nome).toBe(false);
      expect(status.projetos.app.ultimoSucesso, nome).toBe('2026-06-01T12:00:00.000Z');
    }
  });

  it('não publica repositórios privados nem os marcados como não públicos', async () => {
    const r1 = await sincronizarTodos([projeto], { fetch: fetchFalso({ ...rotasOk, 'repos/o/r': ok({ ...repo, private: true }) }), dadosDir: dir, agora });
    expect(r1.falhas[0]?.erro).toMatch(/privado/);
    const naoPublico = projectSchema.parse({ ...projeto, repositorio: { dono: 'o', nome: 'r', publico: false } });
    const f = fetchFalso(rotasOk);
    const r2 = await sincronizarTodos([naoPublico], { fetch: f, dadosDir: dir, agora });
    expect(r2.falhas).toHaveLength(1);
    expect(f.chamadas).toHaveLength(0);
    expect(existsSync(join(dir, 'github', 'app.json'))).toBe(false);
  });

  it('rejeita checksum grande demais sem baixá-lo inteiro', async () => {
    const grande = { ...rotasOk, 'App-1.zip.sha256': () => new Response('x'.repeat(10), { headers: { 'content-length': '999999' } }) };
    const r = await sincronizarTodos([projeto], { fetch: fetchFalso(grande), dadosDir: dir, agora });
    expect(r.falhas[0]?.erro).toMatch(/grande demais/);
  });

  it('status inválido anterior não impede nova sincronização', async () => {
    writeFileSync(join(dir, 'sync-status.json'), '{"lixo": true}');
    const r = await sincronizarTodos([projeto], { fetch: fetchFalso(rotasOk), dadosDir: dir, agora });
    expect(r.sucesso).toEqual(['app']);
  });
});

describe('referência da documentação', () => {
  const rels = [
    { tag_name: 'v3-beta', draft: false, prerelease: true, published_at: '2026-03-01T00:00:00Z' },
    { tag_name: 'v2', draft: false, prerelease: false, published_at: '2026-02-01T00:00:00Z' },
    { tag_name: 'v1', draft: false, prerelease: false, published_at: '2026-01-01T00:00:00Z' },
  ].map((r) => ({ ...r, name: null, html_url: 'https://x', body: '', assets: [] }));
  it('usa a tag estável mais recente por padrão', () => expect(escolherRefDocumentos('ultima-estavel', 'main', rels)).toBe('v2'));
  it('cai no branch padrão sem releases estáveis', () => expect(escolherRefDocumentos('ultima-estavel', 'main', [])).toBe('main'));
  it('aceita branch padrão ou referência explícita', () => {
    expect(escolherRefDocumentos('branch-padrao', 'main', rels)).toBe('main');
    expect(escolherRefDocumentos('desenvolvimento', 'main', rels)).toBe('desenvolvimento');
  });
});
