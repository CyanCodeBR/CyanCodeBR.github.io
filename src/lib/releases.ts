/**
 * Regras de interpretação dos releases do GitHub. Funções puras, sem rede, cobertas por testes.
 */
import type { Asset, Release } from './schema.ts';

/** Formato mínimo de um release devolvido por GET /repos/{owner}/{repo}/releases. */
export interface ApiRelease {
  tag_name: string;
  name: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  html_url: string;
  body: string | null;
  assets: ApiAsset[];
}
export interface ApiAsset {
  name: string;
  size: number;
  download_count: number;
  browser_download_url: string;
  state?: string;
  digest?: string | null;
}

/**
 * Arquivos que nunca são o download principal, mesmo que casem com o padrão configurado:
 * checksums, assinaturas, símbolos de depuração e arquivos de código-fonte.
 */
const NUNCA_PRINCIPAL = [
  /\.(sha256|sha512|sha1|md5|sig|asc|minisig|pem)$/i,
  /\.(pdb|dbg|debug|dSYM|map)(\.zip)?$/i,
  /(^|[-_.])(symbols?|debug|dbg)([-_.]|$)/i,
  /(^|[-_.])(source|src|sources)([-_.]|$)/i,
];

/** Converte um padrão glob simples (`*`, `?`) em expressão regular ancorada, sem diferenciar maiúsculas. */
export function globParaRegex(glob: string): RegExp {
  const escapado = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escapado}$`, 'i');
}

export function casaAlgum(nome: string, padroes: readonly string[]): boolean {
  return padroes.some((p) => globParaRegex(p).test(nome));
}

export function podeSerPrincipal(nome: string): boolean {
  return !NUNCA_PRINCIPAL.some((r) => r.test(nome));
}

/** Extrai o SHA-256 de um "digest" do GitHub (formato `sha256:<hex>`). */
export function sha256DoDigest(digest: string | null | undefined): string | null {
  const m = /^sha256:([0-9a-f]{64})$/i.exec(digest ?? '');
  return m?.[1] ? m[1].toLowerCase() : null;
}

/**
 * Lê um arquivo de checksum (formatos `HASH  nome`, `HASH *nome`, `SHA256 (nome) = HASH` ou apenas `HASH`)
 * e devolve o hash correspondente ao arquivo indicado.
 */
export function lerArquivoChecksum(conteudo: string, nomeArquivo: string): string | null {
  const linhas = conteudo.replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const linha of linhas) {
    const bsd = /^SHA256 \((.+)\) = ([0-9a-fA-F]{64})$/.exec(linha);
    if (bsd?.[1] && bsd[2] && bsd[1] === nomeArquivo) return bsd[2].toLowerCase();
    const gnu = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(linha);
    if (gnu?.[1] && gnu[2] && gnu[2].trim() === nomeArquivo) return gnu[1].toLowerCase();
  }
  if (linhas.length === 1 && /^[0-9a-fA-F]{64}$/.test(linhas[0] ?? '')) return (linhas[0] ?? '').toLowerCase();
  return null;
}

export interface RegrasDistribuicao {
  arquivoPrincipal: readonly string[];
  arquivoChecksum: readonly string[];
}

/** Escolhe o arquivo principal: o primeiro padrão configurado que casar (ordem de prioridade), ignorando proibidos. */
export function escolherPrincipal(nomes: readonly string[], regras: RegrasDistribuicao): string | null {
  for (const padrao of regras.arquivoPrincipal) {
    const re = globParaRegex(padrao);
    const achado = nomes.find((n) => re.test(n) && podeSerPrincipal(n));
    if (achado) return achado;
  }
  return null;
}

/**
 * Normaliza um release da API. Rascunhos devolvem `null` (nunca são publicados no portal).
 * `checksums` mapeia nome do arquivo de checksum → conteúdo baixado (quando disponível).
 */
export function normalizarRelease(api: ApiRelease, regras: RegrasDistribuicao | null, checksums: ReadonlyMap<string, string> = new Map()): Release | null {
  if (api.draft || !api.published_at) return null;
  const assets = api.assets.filter((a) => (a.state ?? 'uploaded') === 'uploaded');
  const principal = regras ? escolherPrincipal(assets.map((a) => a.name), regras) : null;

  const arquivos: Asset[] = assets.map((a) => ({
    nome: a.name,
    tamanho: a.size,
    downloads: a.download_count,
    url: a.browser_download_url,
    sha256: sha256DoDigest(a.digest),
    papel: a.name === principal ? 'principal' : regras && casaAlgum(a.name, regras.arquivoChecksum) ? 'checksum' : 'outro',
  }));

  let sha256Principal: string | null = null;
  let sha256Origem: Release['sha256Origem'] = null;
  let checksumDivergente = false;
  if (principal) {
    const doGithub = arquivos.find((a) => a.nome === principal)?.sha256 ?? null;
    let doArquivo: string | null = null;
    for (const [nome, conteudo] of checksums) {
      if (!casaAlgum(nome, regras?.arquivoChecksum ?? [])) continue;
      doArquivo = lerArquivoChecksum(conteudo, principal);
      if (doArquivo) break;
    }
    if (doGithub && doArquivo) {
      checksumDivergente = doGithub !== doArquivo;
      // Em caso de divergência nenhum hash é exibido como confiável.
      sha256Principal = checksumDivergente ? null : doGithub;
      sha256Origem = checksumDivergente ? null : 'ambos';
    } else if (doGithub || doArquivo) {
      sha256Principal = doGithub ?? doArquivo;
      sha256Origem = doGithub ? 'github' : 'arquivo';
    }
  }

  return {
    tag: api.tag_name,
    nome: api.name?.trim() || api.tag_name,
    tipo: api.prerelease ? 'experimental' : 'estavel',
    publicadoEm: new Date(api.published_at).toISOString(),
    url: api.html_url,
    notas: api.body ?? '',
    arquivos,
    sha256Principal,
    sha256Origem,
    checksumDivergente,
  };
}

/** Ordena do mais recente para o mais antigo. */
export function ordenarReleases<T extends { publicadoEm: string }>(lista: readonly T[]): T[] {
  return [...lista].sort((a, b) => b.publicadoEm.localeCompare(a.publicadoEm));
}

/** Última versão estável que possui arquivo principal identificado. */
export function ultimaEstavel(releases: readonly Release[]): Release | null {
  return ordenarReleases(releases).find((r) => r.tipo === 'estavel' && r.arquivos.some((a) => a.papel === 'principal')) ?? null;
}

/** Experimental mais recente, somente se for posterior à última estável. */
export function experimentalAtual(releases: readonly Release[]): Release | null {
  const estavel = ultimaEstavel(releases);
  const exp = ordenarReleases(releases).find((r) => r.tipo === 'experimental' && r.arquivos.some((a) => a.papel === 'principal'));
  if (!exp) return null;
  return !estavel || exp.publicadoEm > estavel.publicadoEm ? exp : null;
}

export function arquivoPrincipal(r: Release | null): Asset | null {
  return r?.arquivos.find((a) => a.papel === 'principal') ?? null;
}

/** Total de downloads registrados pelo GitHub para os arquivos principais (não representa usuários únicos). */
export function totalDownloads(releases: readonly Release[]): number {
  return releases.reduce((soma, r) => soma + r.arquivos.filter((a) => a.papel === 'principal').reduce((s, a) => s + a.downloads, 0), 0);
}
