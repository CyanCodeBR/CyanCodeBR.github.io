import { describe, expect, it } from 'vitest';
import {
  escolherPrincipal,
  experimentalAtual,
  globParaRegex,
  lerArquivoChecksum,
  normalizarRelease,
  podeSerPrincipal,
  sha256DoDigest,
  totalDownloads,
  ultimaEstavel,
  type ApiRelease,
} from '../../src/lib/releases.ts';

const H1 = 'a'.repeat(64);
const H2 = 'b'.repeat(64);
const regras = { arquivoPrincipal: ['App-*-win-x64.zip'], arquivoChecksum: ['*.sha256'] };

function rel(parcial: Partial<ApiRelease> & { tag_name: string }): ApiRelease {
  return { name: null, draft: false, prerelease: false, published_at: '2026-01-01T00:00:00Z', html_url: `https://github.com/o/r/releases/tag/${parcial.tag_name}`, body: '', assets: [], ...parcial };
}
function asset(name: string, extra: Partial<ApiRelease['assets'][number]> = {}) {
  return { name, size: 100, download_count: 3, browser_download_url: `https://github.com/o/r/releases/download/x/${name}`, state: 'uploaded', ...extra };
}

describe('glob', () => {
  it('casa padrões com * e ?, sem diferenciar maiúsculas', () => {
    expect(globParaRegex('App-*-win-x64.zip').test('app-1.2.3-WIN-x64.zip')).toBe(true);
    expect(globParaRegex('App-?.zip').test('App-1.zip')).toBe(true);
    expect(globParaRegex('App-*.zip').test('App-1.zip.sha256')).toBe(false);
  });
  it('escapa caracteres especiais de regex', () => {
    expect(globParaRegex('a+b(1).zip').test('a+b(1).zip')).toBe(true);
    expect(globParaRegex('a.zip').test('abzip')).toBe(false);
  });
});

describe('arquivo principal', () => {
  it('nunca escolhe checksum, símbolos de depuração ou código-fonte', () => {
    for (const n of ['App.zip.sha256', 'App.pdb', 'App-symbols.zip', 'App-debug.zip', 'App-source.zip', 'App.zip.sig']) expect(podeSerPrincipal(n)).toBe(false);
    expect(podeSerPrincipal('App-1.0.0-win-x64.zip')).toBe(true);
  });
  it('respeita a ordem de prioridade dos padrões', () => {
    const nomes = ['App-1-linux.tar.gz', 'App-1-win-x64.zip'];
    expect(escolherPrincipal(nomes, { arquivoPrincipal: ['*-win-x64.zip', '*.tar.gz'], arquivoChecksum: [] })).toBe('App-1-win-x64.zip');
    expect(escolherPrincipal(nomes, { arquivoPrincipal: ['*.tar.gz', '*-win-x64.zip'], arquivoChecksum: [] })).toBe('App-1-linux.tar.gz');
  });
  it('ignora um padrão amplo demais que casaria com o checksum', () => {
    expect(escolherPrincipal(['App.zip.sha256', 'App.zip'], { arquivoPrincipal: ['App*'], arquivoChecksum: [] })).toBe('App.zip');
  });
  it('devolve null sem correspondência', () => {
    expect(escolherPrincipal(['outro.exe'], regras)).toBeNull();
  });
});

describe('checksums', () => {
  it('lê digest do GitHub', () => {
    expect(sha256DoDigest(`sha256:${H1.toUpperCase()}`)).toBe(H1);
    expect(sha256DoDigest('sha512:abc')).toBeNull();
    expect(sha256DoDigest(undefined)).toBeNull();
  });
  it('lê formatos GNU, binário, BSD e hash isolado', () => {
    expect(lerArquivoChecksum(`${H1.toUpperCase()}  App.zip\r\n`, 'App.zip')).toBe(H1);
    expect(lerArquivoChecksum(`${H1} *App.zip`, 'App.zip')).toBe(H1);
    expect(lerArquivoChecksum(`SHA256 (App.zip) = ${H1}`, 'App.zip')).toBe(H1);
    expect(lerArquivoChecksum(`﻿${H1}\n`, 'App.zip')).toBe(H1);
    expect(lerArquivoChecksum(`${H1}  Outro.zip\n${H2}  App.zip`, 'App.zip')).toBe(H2);
    expect(lerArquivoChecksum(`${H1}  Outro.zip`, 'App.zip')).toBeNull();
  });
});

describe('normalizarRelease', () => {
  it('descarta rascunhos e releases sem data de publicação', () => {
    expect(normalizarRelease(rel({ tag_name: 'v1', draft: true }), regras)).toBeNull();
    expect(normalizarRelease(rel({ tag_name: 'v1', published_at: null }), regras)).toBeNull();
  });
  it('classifica pré-release como experimental e usa a tag quando não há nome', () => {
    const r = normalizarRelease(rel({ tag_name: 'v2.0.0-beta.1', prerelease: true }), regras);
    expect(r?.tipo).toBe('experimental');
    expect(r?.nome).toBe('v2.0.0-beta.1');
  });
  it('confirma o SHA-256 quando digest e arquivo .sha256 coincidem', () => {
    const api = rel({ tag_name: 'v1', assets: [asset('App-1-win-x64.zip', { digest: `sha256:${H1}` }), asset('App-1-win-x64.zip.sha256')] });
    const r = normalizarRelease(api, regras, new Map([['App-1-win-x64.zip.sha256', `${H1}  App-1-win-x64.zip`]]));
    expect(r?.arquivos.map((a) => a.papel)).toEqual(['principal', 'checksum']);
    expect(r?.sha256Principal).toBe(H1);
    expect(r?.sha256Origem).toBe('ambos');
    expect(r?.checksumDivergente).toBe(false);
  });
  it('não exibe hash quando as fontes divergem', () => {
    const api = rel({ tag_name: 'v1', assets: [asset('App-1-win-x64.zip', { digest: `sha256:${H1}` }), asset('App-1-win-x64.zip.sha256')] });
    const r = normalizarRelease(api, regras, new Map([['App-1-win-x64.zip.sha256', `${H2}  App-1-win-x64.zip`]]));
    expect(r?.sha256Principal).toBeNull();
    expect(r?.checksumDivergente).toBe(true);
  });
  it('usa uma única fonte quando só ela existe', () => {
    const soArquivo = normalizarRelease(rel({ tag_name: 'v1', assets: [asset('App-1-win-x64.zip'), asset('x.sha256')] }), regras, new Map([['x.sha256', `${H2}  App-1-win-x64.zip`]]));
    expect(soArquivo?.sha256Principal).toBe(H2);
    expect(soArquivo?.sha256Origem).toBe('arquivo');
    const soGithub = normalizarRelease(rel({ tag_name: 'v1', assets: [asset('App-1-win-x64.zip', { digest: `sha256:${H1}` })] }), regras);
    expect(soGithub?.sha256Origem).toBe('github');
  });
  it('ignora arquivos ainda em envio', () => {
    const r = normalizarRelease(rel({ tag_name: 'v1', assets: [asset('App-1-win-x64.zip', { state: 'new' })] }), regras);
    expect(r?.arquivos).toEqual([]);
  });
});

describe('seleção de versões e downloads', () => {
  const mk = (tag: string, data: string, pre: boolean, comPrincipal = true) =>
    normalizarRelease(rel({ tag_name: tag, published_at: data, prerelease: pre, assets: comPrincipal ? [asset(`App-${tag}-win-x64.zip`, { download_count: 5 }), asset('x.sha256', { download_count: 100 })] : [] }), regras)!;
  const lista = [mk('v1', '2026-01-01T00:00:00Z', false), mk('v2-beta', '2026-02-01T00:00:00Z', true), mk('v2', '2026-03-01T00:00:00Z', false, false)];

  it('última estável é a mais recente estável COM arquivo principal', () => {
    expect(ultimaEstavel(lista)?.tag).toBe('v1');
  });
  it('experimental só aparece se for mais nova que a estável', () => {
    expect(experimentalAtual(lista)?.tag).toBe('v2-beta');
    expect(experimentalAtual([mk('v0-beta', '2025-01-01T00:00:00Z', true), mk('v1', '2026-01-01T00:00:00Z', false)])).toBeNull();
  });
  it('soma apenas downloads dos arquivos principais', () => {
    expect(totalDownloads(lista)).toBe(10);
  });
});
