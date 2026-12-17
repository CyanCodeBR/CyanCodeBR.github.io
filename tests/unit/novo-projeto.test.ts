import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { camposPendentes, carregarConfigsProjetos, MARCA_PENDENTE } from '../../src/lib/catalog.ts';
import { gerarCadastro, padraoDoArquivo, slugDoNome, statusSugerido, sugerirDistribuicao, type DadosRepositorio } from '../../src/lib/novo-projeto.ts';
import { projectSchema } from '../../src/lib/schema.ts';

const base: DadosRepositorio = {
  dono: 'SrLuther',
  nome: 'Meu.App',
  descricao: 'An app',
  privado: false,
  arquivado: false,
  branchPadrao: 'main',
  licenca: { nome: 'MIT', url: 'https://github.com/SrLuther/Meu.App/blob/main/LICENSE' },
  markdown: ['README.md', 'CHANGELOG.md', 'docs/GUIA.md'],
  releases: [
    { tag: 'v2.0.0-beta', prerelease: true, draft: false, arquivos: ['MeuApp-2.0.0-beta-win-x64.zip'] },
    { tag: 'v1.4.0', prerelease: false, draft: false, arquivos: ['MeuApp-1.4.0-win-x64.zip', 'MeuApp-1.4.0-win-x64.zip.sha256', 'MeuApp-1.4.0-symbols.zip', 'MeuApp-1.4.0.pdb'] },
  ],
};

/** Substitui todo texto pendente por um valor qualquer, simulando o cadastro preenchido. */
function preencher(v: unknown): unknown {
  if (typeof v === 'string') return v.includes(MARCA_PENDENTE) ? 'Texto verificado' : v;
  if (Array.isArray(v)) return v.map(preencher);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, preencher(x)]));
  return v;
}

describe('rascunho de cadastro (npm run novo-projeto)', () => {
  it('usa dados reais do GitHub e marca como pendente o que não pode ser lido', () => {
    const doc = parse(gerarCadastro(base)) as Record<string, unknown>;
    expect(doc).toMatchObject({
      id: 'meu-app', slug: 'meu-app', nome: 'Meu.App', status: 'estavel',
      repositorio: { dono: 'SrLuther', nome: 'Meu.App', publico: true, refDocumentacao: 'ultima-estavel' },
      licenca: { nome: 'MIT' },
      changelog: 'repo:CHANGELOG.md',
      documentacao: [{ slug: 'leia-me', fonte: 'repo:README.md' }],
      distribuicao: { arquivoPrincipal: ['MeuApp-*-win-x64.zip'], arquivoChecksum: ['*.sha256'] },
      roadmap: [],
      feedback: { opcaoFormulario: 'Meu.App' },
    });
    expect(camposPendentes(doc)).toEqual(expect.arrayContaining(['resumo', 'descricao', 'categoria', 'funcionalidades[0].titulo', 'distribuicao.instalacao[0]']));
  });

  it('depois de preenchido, o rascunho é um cadastro válido', () => {
    const preenchido = preencher(parse(gerarCadastro(base)));
    expect(camposPendentes(preenchido)).toEqual([]);
    expect(projectSchema.safeParse(preenchido).success).toBe(true);
  });

  it('sem releases nem README: sem distribuição, em desenvolvimento, documentos do branch padrão', () => {
    const doc = parse(gerarCadastro({ ...base, markdown: ['docs/A.md'], releases: [], licenca: null })) as Record<string, unknown>;
    expect(doc.status).toBe('em-desenvolvimento');
    expect(doc.distribuicao).toBeUndefined();
    expect(doc.licenca).toBeUndefined();
    expect(doc.documentacao).toEqual([]);
    expect((doc.repositorio as { refDocumentacao: string }).refDocumentacao).toBe('branch-padrao');
    expect(projectSchema.safeParse(preencher(doc)).success).toBe(true);
  });

  it('recusa repositório privado', () => {
    expect(() => gerarCadastro({ ...base, privado: true })).toThrow(/privado/);
  });

  it('aceita slug e nome escolhidos e rejeita slug inválido', () => {
    const doc = parse(gerarCadastro(base, { slug: 'app-x', nome: 'App X' })) as Record<string, unknown>;
    expect(doc).toMatchObject({ id: 'app-x', slug: 'app-x', nome: 'App X' });
    expect(() => gerarCadastro(base, { slug: 'App X' })).toThrow(/slug inválido/);
  });

  it('auxiliares', () => {
    expect(slugDoNome('Gestão de Caixa.Net')).toBe('gestao-de-caixa-net');
    expect(padraoDoArquivo('App-1.2.0-win-x64.zip', 'v1.2.0')).toBe('App-*-win-x64.zip');
    expect(padraoDoArquivo('setup.exe', 'v1.2.0')).toBe('setup.exe');
    expect(sugerirDistribuicao(base.releases)?.principal).toEqual(['MeuApp-*-win-x64.zip']);
    expect(sugerirDistribuicao([{ tag: 'v1', prerelease: false, draft: true, arquivos: ['a.zip'] }])).toBeNull();
    expect(statusSugerido({ ...base, arquivado: true })).toBe('descontinuado');
    expect(statusSugerido({ ...base, releases: [base.releases[0]!] })).toBe('experimental');
  });
});

describe('trava de cadastro incompleto', () => {
  it('localiza a marca em qualquer profundidade', () => {
    expect(camposPendentes({ a: 'ok', b: [{ c: `${MARCA_PENDENTE}: x` }], d: { e: 1 } })).toEqual(['b[0].c']);
  });

  it('carregarConfigsProjetos (usado pela validação e pelo build) recusa o cadastro', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cyancode-projetos-'));
    mkdirSync(join(dir, 'meu-app'));
    writeFileSync(join(dir, 'meu-app', 'project.yaml'), gerarCadastro(base));
    expect(() => carregarConfigsProjetos(dir)).toThrow(/cadastro incompleto.*resumo/s);
  });
});
