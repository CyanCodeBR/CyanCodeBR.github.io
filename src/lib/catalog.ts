/**
 * Catálogo do portal: lê e valida a configuração central, os cadastros de projetos,
 * o cache da sincronização com o GitHub e os documentos Markdown.
 *
 * Executado apenas em tempo de build (Node). Qualquer cadastro inválido interrompe o build.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { arquivoPrincipal, experimentalAtual, ordenarReleases, totalDownloads, ultimaEstavel } from './releases.ts';
import {
  formatarErros,
  githubCacheSchema,
  projectSchema,
  siteConfigSchema,
  syncStatusSchema,
  type GithubCache,
  type ProjectConfig,
  type Release,
  type SiteConfig,
  type SyncStatus,
} from './schema.ts';

export const RAIZ = process.cwd();
export const DIR_PROJETOS = join(RAIZ, 'projects');
export const DIR_DADOS = join(RAIZ, 'data');

export class ErroDeConfiguracao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeConfiguracao';
  }
}

function lerYaml(caminho: string): unknown {
  try {
    return parseYaml(readFileSync(caminho, 'utf8'));
  } catch (e) {
    throw new ErroDeConfiguracao(`YAML inválido em ${caminho}: ${(e as Error).message}`);
  }
}

export function carregarSite(raiz = RAIZ): SiteConfig {
  const arquivo = join(raiz, 'site.config.yaml');
  const r = siteConfigSchema.safeParse(lerYaml(arquivo));
  if (!r.success) throw new ErroDeConfiguracao(`Configuração inválida:\n${formatarErros(r.error, 'site.config.yaml')}`);
  return r.data;
}

/**
 * Marca usada pelo gerador de cadastros (scripts/novo-projeto.ts) nos campos que ainda exigem
 * informação verificada. Um cadastro com essa marca nunca é aceito: validação e build falham.
 */
export const MARCA_PENDENTE = 'PREENCHER';

/** Caminhos (ex.: "funcionalidades[0].titulo") cujo texto contém a marca de pendência. */
export function camposPendentes(valor: unknown, caminho = ''): string[] {
  if (typeof valor === 'string') return valor.includes(MARCA_PENDENTE) ? [caminho || '(raiz)'] : [];
  if (Array.isArray(valor)) return valor.flatMap((v, i) => camposPendentes(v, `${caminho}[${i}]`));
  if (valor && typeof valor === 'object') {
    return Object.entries(valor).flatMap(([k, v]) => camposPendentes(v, caminho ? `${caminho}.${k}` : k));
  }
  return [];
}

/** Pastas de projetos cadastrados (pastas iniciadas por "_" são ignoradas, ex.: _modelo). */
export function listarPastasProjetos(dir = DIR_PROJETOS): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
}

export function carregarConfigsProjetos(dir = DIR_PROJETOS): ProjectConfig[] {
  const erros: string[] = [];
  const configs: ProjectConfig[] = [];
  for (const pasta of listarPastasProjetos(dir)) {
    const arquivo = join(dir, pasta, 'project.yaml');
    const rel = `projects/${pasta}/project.yaml`;
    if (!existsSync(arquivo)) {
      erros.push(`  ${rel}: arquivo não encontrado`);
      continue;
    }
    const bruto = lerYaml(arquivo);
    const pendentes = camposPendentes(bruto);
    if (pendentes.length) {
      erros.push(`  ${rel}: cadastro incompleto — campos ainda marcados com "${MARCA_PENDENTE}": ${pendentes.join(', ')}`);
      continue;
    }
    const r = projectSchema.safeParse(bruto);
    if (!r.success) {
      erros.push(formatarErros(r.error, rel));
      continue;
    }
    if (r.data.slug !== pasta) erros.push(`  ${rel} → slug: deve ser igual ao nome da pasta ("${pasta}")`);
    configs.push(r.data);
  }
  const ids = configs.map((c) => c.id);
  const repetido = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repetido) erros.push(`  id de projeto repetido: ${repetido}`);
  if (erros.length) throw new ErroDeConfiguracao(`Cadastro de projetos inválido:\n${erros.join('\n')}`);
  return configs;
}

export function caminhoCache(slug: string, dadosDir = DIR_DADOS): string {
  return join(dadosDir, 'github', `${slug}.json`);
}

export function carregarCache(slug: string, dadosDir = DIR_DADOS): GithubCache | null {
  const arquivo = caminhoCache(slug, dadosDir);
  if (!existsSync(arquivo)) return null;
  const r = githubCacheSchema.safeParse(JSON.parse(readFileSync(arquivo, 'utf8')));
  if (!r.success) throw new ErroDeConfiguracao(`Cache do GitHub inválido:\n${formatarErros(r.error, `data/github/${slug}.json`)}`);
  return r.data;
}

export function carregarStatusSync(dadosDir = DIR_DADOS): SyncStatus | null {
  const arquivo = join(dadosDir, 'sync-status.json');
  if (!existsSync(arquivo)) return null;
  const r = syncStatusSchema.safeParse(JSON.parse(readFileSync(arquivo, 'utf8')));
  if (!r.success) throw new ErroDeConfiguracao(`Status de sincronização inválido:\n${formatarErros(r.error, 'data/sync-status.json')}`);
  return r.data;
}

/** Caminho em disco de um documento declarado como `repo:` (cache) ou `local:` (pasta do projeto). */
export function caminhoDocumento(slug: string, fonte: string, raiz = RAIZ): string {
  const [tipo, ...resto] = fonte.split(':');
  const caminho = resto.join(':');
  return tipo === 'repo' ? join(raiz, 'data', 'remote', slug, caminho) : join(raiz, 'projects', slug, caminho);
}

export function lerDocumento(slug: string, fonte: string, raiz = RAIZ): string | null {
  const arquivo = caminhoDocumento(slug, fonte, raiz);
  return existsSync(arquivo) ? readFileSync(arquivo, 'utf8') : null;
}

export interface Projeto {
  config: ProjectConfig;
  github: GithubCache | null;
  releases: Release[];
  estavel: Release | null;
  experimental: Release | null;
  downloads: number | null;
  /** Data da última atualização conhecida (último release publicado ou último push no repositório). */
  atualizadoEm: string | null;
  urlRepositorio: string | null;
}

export function montarProjeto(config: ProjectConfig, github: GithubCache | null): Projeto {
  const releases = ordenarReleases(github?.releases ?? []);
  const estavel = ultimaEstavel(releases);
  const datas = [releases[0]?.publicadoEm, github?.repositorio.atualizadoEm].filter((d): d is string => !!d).sort();
  return {
    config,
    github,
    releases,
    estavel,
    experimental: experimentalAtual(releases),
    downloads: github && config.distribuicao ? totalDownloads(releases) : null,
    atualizadoEm: datas.at(-1) ?? null,
    urlRepositorio: config.repositorio?.publico ? `https://github.com/${config.repositorio.dono}/${config.repositorio.nome}` : null,
  };
}

let memo: { site: SiteConfig; projetos: Projeto[]; status: SyncStatus | null } | null = null;

/** Catálogo completo (memorizado durante o build). */
export function catalogo() {
  if (!memo) {
    const site = carregarSite();
    const projetos = carregarConfigsProjetos().map((c) => montarProjeto(c, c.repositorio ? carregarCache(c.slug) : null));
    memo = { site, projetos, status: carregarStatusSync() };
  }
  return memo;
}

export function projetosVisiveis(): Projeto[] {
  return catalogo().projetos.filter((p) => p.config.visivel);
}

export { arquivoPrincipal };
