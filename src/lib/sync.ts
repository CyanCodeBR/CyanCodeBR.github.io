/**
 * Sincronização com o GitHub: consulta repositório, releases e documentos e grava o cache em data/.
 *
 * Garantias:
 * - Rascunhos nunca entram no cache; pré-releases viram "experimental".
 * - Repositórios privados nunca são publicados (mesmo que o token tenha acesso).
 * - Se qualquer etapa de um projeto falhar, os arquivos anteriores desse projeto ficam intactos
 *   (os últimos dados válidos são preservados) e o erro é registrado em data/sync-status.json.
 * - O token, quando usado, só existe no ambiente do GitHub Actions; nunca é gravado.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { casaAlgum, normalizarRelease, type ApiRelease } from './releases.ts';
import { githubCacheSchema, syncStatusSchema, type GithubCache, type ProjectConfig, type SyncStatus } from './schema.ts';

export type Fetch = typeof fetch;

export interface OpcoesSync {
  fetch?: Fetch;
  token?: string | undefined;
  dadosDir: string;
  agora?: () => Date;
  /** Tempo máximo por requisição, em milissegundos. */
  timeoutMs?: number;
}

const API = 'https://api.github.com';
const MAX_DOC_BYTES = 1_000_000;
const MAX_CHECKSUM_BYTES = 64_000;
const LIMITE_MINIMO_API = 5;

export class ErroSync extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroSync';
  }
}

function cabecalhos(token: string | undefined, accept = 'application/vnd.github+json'): Record<string, string> {
  const h: Record<string, string> = { Accept: accept, 'User-Agent': 'cyancode-portal-sync', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function requisitar(url: string, opcoes: OpcoesSync, accept?: string): Promise<Response> {
  const f = opcoes.fetch ?? fetch;
  let resposta: Response;
  try {
    const apiGithub = url.startsWith(API);
    resposta = await f(url, {
      headers: apiGithub ? cabecalhos(opcoes.token, accept) : { 'User-Agent': 'cyancode-portal-sync' },
      signal: AbortSignal.timeout(opcoes.timeoutMs ?? 20_000),
      redirect: 'follow',
    });
  } catch (e) {
    throw new ErroSync(`falha de rede ao acessar ${url}: ${(e as Error).message}`);
  }
  const restante = resposta.headers.get('x-ratelimit-remaining');
  if (resposta.status === 403 || resposta.status === 429) {
    throw new ErroSync(`limite da API do GitHub atingido ou acesso negado (${resposta.status}) em ${url}`);
  }
  if (!resposta.ok) throw new ErroSync(`resposta ${resposta.status} em ${url}`);
  if (restante !== null && Number(restante) < LIMITE_MINIMO_API) {
    throw new ErroSync(`limite da API do GitHub quase esgotado (${restante} restantes); sincronização interrompida para preservar a cota`);
  }
  return resposta;
}

async function json<T>(url: string, opcoes: OpcoesSync): Promise<T> {
  const r = await requisitar(url, opcoes);
  try {
    return (await r.json()) as T;
  } catch {
    throw new ErroSync(`JSON inválido em ${url}`);
  }
}

async function textoLimitado(r: Response, limite: number, url: string): Promise<string> {
  const declarado = Number(r.headers.get('content-length') ?? '0');
  if (declarado > limite) throw new ErroSync(`arquivo grande demais (${declarado} bytes) em ${url}`);
  const texto = await r.text();
  if (texto.length > limite) throw new ErroSync(`arquivo grande demais em ${url}`);
  return texto;
}

interface ApiRepo {
  full_name: string;
  html_url: string;
  private: boolean;
  description: string | null;
  license: { spdx_id: string | null; name: string } | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  pushed_at: string;
  topics?: string[];
}

/** Define a referência (branch/tag) de onde ler a documentação. */
export function escolherRefDocumentos(preferencia: string, branchPadrao: string, releases: readonly ApiRelease[]): string {
  if (preferencia === 'branch-padrao') return branchPadrao;
  if (preferencia !== 'ultima-estavel') return preferencia;
  const estavel = releases
    .filter((r) => !r.draft && !r.prerelease && r.published_at)
    .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''))[0];
  return estavel?.tag_name ?? branchPadrao;
}

export interface ResultadoProjeto {
  cache: GithubCache;
  documentos: Map<string, string>;
}

/** Consulta o GitHub e devolve o cache de um projeto, sem gravar nada. */
export async function consultarProjeto(config: ProjectConfig, opcoes: OpcoesSync): Promise<ResultadoProjeto> {
  const repo = config.repositorio;
  if (!repo) throw new ErroSync('projeto sem repositório');
  if (!repo.publico) throw new ErroSync('repositório marcado como não público no cadastro; nada é publicado');
  const base = `${API}/repos/${encodeURIComponent(repo.dono)}/${encodeURIComponent(repo.nome)}`;

  const r = await json<ApiRepo>(base, opcoes);
  if (r.private) throw new ErroSync('o repositório é privado no GitHub; nenhuma informação foi publicada');

  const apiReleases: ApiRelease[] = [];
  for (let pagina = 1; pagina <= 5; pagina++) {
    const lote = await json<ApiRelease[]>(`${base}/releases?per_page=100&page=${pagina}`, opcoes);
    if (!Array.isArray(lote)) throw new ErroSync('resposta inesperada da lista de releases');
    apiReleases.push(...lote);
    if (lote.length < 100) break;
  }

  const regras = config.distribuicao ?? null;
  const releases = [];
  for (const api of apiReleases) {
    if (api.draft) continue;
    const checksums = new Map<string, string>();
    if (regras) {
      for (const a of api.assets) {
        if (!casaAlgum(a.name, regras.arquivoChecksum) || a.size > MAX_CHECKSUM_BYTES) continue;
        const resp = await requisitar(a.browser_download_url, opcoes);
        checksums.set(a.name, await textoLimitado(resp, MAX_CHECKSUM_BYTES, a.browser_download_url));
      }
    }
    const rel = normalizarRelease(api, regras, checksums);
    if (rel) releases.push(rel);
  }

  const ref = escolherRefDocumentos(repo.refDocumentacao, r.default_branch, apiReleases);
  const documentos = new Map<string, string>();
  const fontes = [...config.documentacao.map((d) => d.fonte), ...(config.changelog ? [config.changelog] : [])].filter((f) => f.startsWith('repo:'));
  for (const fonte of new Set(fontes)) {
    const caminho = fonte.slice('repo:'.length);
    const url = `${base}/contents/${caminho.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`;
    const resp = await requisitar(url, opcoes, 'application/vnd.github.raw+json');
    documentos.set(caminho, await textoLimitado(resp, MAX_DOC_BYTES, url));
  }

  const cache = githubCacheSchema.parse({
    versaoEsquema: 1,
    sincronizadoEm: (opcoes.agora?.() ?? new Date()).toISOString(),
    repositorio: {
      nomeCompleto: r.full_name,
      url: r.html_url,
      descricao: r.description,
      licenca: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : (r.license?.name ?? null),
      linguagem: r.language,
      estrelas: r.stargazers_count,
      forks: r.forks_count,
      issuesAbertas: r.open_issues_count,
      branchPadrao: r.default_branch,
      atualizadoEm: new Date(r.pushed_at).toISOString(),
      topicos: r.topics ?? [],
    },
    releases,
    refDocumentos: ref,
    documentos: [...documentos.keys()],
  });
  return { cache, documentos };
}

function escreverAtomico(arquivo: string, conteudo: string) {
  mkdirSync(dirname(arquivo), { recursive: true });
  const tmp = `${arquivo}.tmp`;
  writeFileSync(tmp, conteudo);
  renameSync(tmp, arquivo);
}

/** Grava o resultado de um projeto. Só é chamado após a consulta completa ter dado certo. */
export function gravarProjeto(slug: string, resultado: ResultadoProjeto, dadosDir: string) {
  const dirRemoto = join(dadosDir, 'remote', slug);
  const dirNovo = `${dirRemoto}.novo`;
  rmSync(dirNovo, { recursive: true, force: true });
  for (const [caminho, conteudo] of resultado.documentos) {
    const destino = join(dirNovo, caminho);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, conteudo);
  }
  rmSync(dirRemoto, { recursive: true, force: true });
  if (resultado.documentos.size > 0) renameSync(dirNovo, dirRemoto);
  escreverAtomico(join(dadosDir, 'github', `${slug}.json`), `${JSON.stringify(resultado.cache, null, 2)}\n`);
}

export function lerStatus(dadosDir: string): SyncStatus | null {
  const arquivo = join(dadosDir, 'sync-status.json');
  if (!existsSync(arquivo)) return null;
  const r = syncStatusSchema.safeParse(JSON.parse(readFileSync(arquivo, 'utf8')));
  return r.success ? r.data : null;
}

export interface RelatorioSync {
  sucesso: string[];
  falhas: { slug: string; erro: string }[];
  ignorados: { slug: string; motivo: string }[];
}

/** Sincroniza todos os projetos com repositório. Nunca lança: falhas ficam no relatório e no status. */
export async function sincronizarTodos(projetos: ProjectConfig[], opcoes: OpcoesSync): Promise<RelatorioSync> {
  const agora = (opcoes.agora?.() ?? new Date()).toISOString();
  const anterior = lerStatus(opcoes.dadosDir);
  const status: SyncStatus = { ultimaExecucao: agora, projetos: {} };
  const relatorio: RelatorioSync = { sucesso: [], falhas: [], ignorados: [] };

  for (const p of projetos) {
    if (!p.repositorio) {
      relatorio.ignorados.push({ slug: p.slug, motivo: 'sem repositório cadastrado' });
      continue;
    }
    const ultimoSucessoAnterior = anterior?.projetos[p.slug]?.ultimoSucesso ?? null;
    try {
      const resultado = await consultarProjeto(p, opcoes);
      gravarProjeto(p.slug, resultado, opcoes.dadosDir);
      status.projetos[p.slug] = { ok: true, ultimaTentativa: agora, ultimoSucesso: agora, erro: null };
      relatorio.sucesso.push(p.slug);
    } catch (e) {
      const erro = e instanceof Error ? e.message : String(e);
      status.projetos[p.slug] = { ok: false, ultimaTentativa: agora, ultimoSucesso: ultimoSucessoAnterior, erro };
      relatorio.falhas.push({ slug: p.slug, erro });
    }
  }
  escreverAtomico(join(opcoes.dadosDir, 'sync-status.json'), `${JSON.stringify(status, null, 2)}\n`);
  return relatorio;
}
