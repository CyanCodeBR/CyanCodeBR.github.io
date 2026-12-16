/**
 * Esquemas de validação do portal. Usados no build (Astro), na validação (scripts/validate.ts)
 * e na sincronização com o GitHub (scripts/sync-github.ts).
 */
import { z } from 'zod';

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use apenas letras minúsculas, números e hífens (ex.: meu-projeto)');
const cor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'use uma cor hexadecimal de 6 dígitos (ex.: #00BCD4)');
const textoCurto = z.string().trim().min(1);
const urlHttps = z.url({ protocol: /^https$/ });

export const STATUS_PROJETO = ['em-desenvolvimento', 'experimental', 'estavel', 'em-manutencao', 'descontinuado'] as const;
export const STATUS_ROADMAP = ['planejado', 'em-analise', 'em-desenvolvimento', 'em-testes', 'concluido'] as const;

export const siteConfigSchema = z.strictObject({
  nome: textoCurto,
  slogan: textoCurto,
  descricao: textoCurto,
  github: z.strictObject({ usuario: textoCurto }),
  desenvolvedor: z.strictObject({ nome: textoCurto }),
  feedback: z.strictObject({
    url: z.union([z.literal(''), urlHttps.refine((u) => /^https:\/\/docs\.google\.com\/forms\//.test(u), 'deve ser um endereço https://docs.google.com/forms/...')]),
    campos: z.strictObject({
      projeto: z.union([z.literal(''), z.string().regex(/^entry\.\d+$/, 'formato esperado: entry.123456789')]),
      versao: z.union([z.literal(''), z.string().regex(/^entry\.\d+$/, 'formato esperado: entry.123456789')]),
    }),
  }),
});
export type SiteConfig = z.infer<typeof siteConfigSchema>;

/** Fonte de um documento: `repo:<caminho no repositório>` ou `local:<caminho dentro da pasta do projeto>`. */
const fonteDoc = z
  .string()
  .regex(/^(repo|local):[A-Za-z0-9_./ -]+\.md$/, 'use repo:<caminho>.md ou local:<caminho>.md')
  .refine((s) => !s.includes('..'), 'o caminho não pode conter ".."');

export const projectSchema = z
  .strictObject({
    id: slug,
    nome: textoCurto,
    slug,
    resumo: textoCurto.max(200, 'o resumo deve ter no máximo 200 caracteres'),
    descricao: textoCurto,
    finalidade: textoCurto.optional(),
    publicoAlvo: textoCurto.optional(),
    categoria: textoCurto,
    status: z.enum(STATUS_PROJETO),
    repositorio: z
      .strictObject({
        dono: textoCurto,
        nome: textoCurto,
        publico: z.boolean(),
        /**
         * De onde ler documentos e changelog: "ultima-estavel" (tag do último release estável — padrão,
         * mantém a documentação coerente com o download), "branch-padrao" ou o nome de um branch/tag.
         */
        refDocumentacao: textoCurto.default('ultima-estavel'),
      })
      .optional(),
    licenca: z.strictObject({ nome: textoCurto, url: urlHttps.optional() }).optional(),
    visivel: z.boolean().default(true),
    destaque: z.boolean().default(false),
    cores: z.strictObject({ primaria: cor, fundoLogo: cor.optional() }).optional(),
    midia: z
      .strictObject({
        logo: z.string().optional(),
        logoAlt: z.string().optional(),
        capturas: z.array(z.strictObject({ arquivo: textoCurto, legenda: textoCurto })).default([]),
        observacaoCapturas: z.string().optional(),
      })
      .default({ capturas: [] }),
    funcionalidades: z.array(z.strictObject({ titulo: textoCurto, descricao: textoCurto })).default([]),
    diferenciais: z.array(textoCurto).default([]),
    aviso: z.string().optional(),
    distribuicao: z
      .strictObject({
        arquivoPrincipal: z.array(textoCurto).min(1, 'informe ao menos um padrão para o arquivo principal'),
        arquivoChecksum: z.array(textoCurto).default(['*.sha256']),
        sistema: textoCurto,
        formato: textoCurto.optional(),
        requisitos: z.array(textoCurto).default([]),
        instalacao: z.array(textoCurto).default([]),
        atualizacao: z.array(textoCurto).default([]),
        observacoes: z.array(textoCurto).default([]),
      })
      .optional(),
    documentacao: z.array(z.strictObject({ slug, titulo: textoCurto, fonte: fonteDoc })).default([]),
    changelog: fonteDoc.optional(),
    roadmap: z
      .array(
        z.strictObject({
          titulo: textoCurto,
          descricao: z.string().optional(),
          status: z.enum(STATUS_ROADMAP),
          origem: z.enum(['interna', 'comunidade']).default('interna'),
          versao: z.string().optional(),
        }),
      )
      .default([]),
    feedback: z.strictObject({ opcaoFormulario: textoCurto }).optional(),
  })
  .superRefine((p, ctx) => {
    if (p.id !== p.slug) ctx.addIssue({ code: 'custom', path: ['slug'], message: 'id e slug devem ser iguais' });
    const usaRepo = [...p.documentacao.map((d) => d.fonte), p.changelog ?? ''].some((f) => f.startsWith('repo:'));
    if (usaRepo && !p.repositorio) ctx.addIssue({ code: 'custom', path: ['repositorio'], message: 'fontes "repo:" exigem o campo repositorio' });
    if (p.distribuicao && !p.repositorio) ctx.addIssue({ code: 'custom', path: ['distribuicao'], message: 'distribuicao exige o campo repositorio (as versões vêm do GitHub Releases)' });
    const slugs = p.documentacao.map((d) => d.slug);
    const dup = slugs.find((s, i) => slugs.indexOf(s) !== i);
    if (dup) ctx.addIssue({ code: 'custom', path: ['documentacao'], message: `slug de documento repetido: ${dup}` });
  });
export type ProjectConfig = z.infer<typeof projectSchema>;

/* ---------------------------- Cache da sincronização ---------------------------- */

export const assetSchema = z.strictObject({
  nome: z.string(),
  tamanho: z.number().int().nonnegative(),
  downloads: z.number().int().nonnegative(),
  url: urlHttps,
  sha256: z.string().regex(/^[0-9a-f]{64}$/).nullable(),
  papel: z.enum(['principal', 'checksum', 'outro']),
});
export type Asset = z.infer<typeof assetSchema>;

export const releaseSchema = z.strictObject({
  tag: z.string(),
  nome: z.string(),
  tipo: z.enum(['estavel', 'experimental']),
  publicadoEm: z.iso.datetime(),
  url: urlHttps,
  notas: z.string(),
  arquivos: z.array(assetSchema),
  /** SHA-256 do arquivo principal confirmado (digest do GitHub e/ou arquivo .sha256 publicado). */
  sha256Principal: z.string().regex(/^[0-9a-f]{64}$/).nullable(),
  /** Origem do SHA-256 exibido. */
  sha256Origem: z.enum(['github', 'arquivo', 'ambos']).nullable(),
  /** Verdadeiro quando o digest do GitHub e o arquivo .sha256 publicado não coincidem. */
  checksumDivergente: z.boolean(),
});
export type Release = z.infer<typeof releaseSchema>;

export const githubCacheSchema = z.strictObject({
  versaoEsquema: z.literal(1),
  sincronizadoEm: z.iso.datetime(),
  repositorio: z.strictObject({
    nomeCompleto: z.string(),
    url: urlHttps,
    descricao: z.string().nullable(),
    licenca: z.string().nullable(),
    linguagem: z.string().nullable(),
    estrelas: z.number().int().nonnegative(),
    forks: z.number().int().nonnegative(),
    issuesAbertas: z.number().int().nonnegative(),
    branchPadrao: z.string(),
    atualizadoEm: z.iso.datetime(),
    topicos: z.array(z.string()),
  }),
  releases: z.array(releaseSchema),
  /** Branch ou tag de onde os documentos foram lidos. */
  refDocumentos: z.string(),
  /** Arquivos Markdown baixados do repositório (caminhos relativos ao repositório). */
  documentos: z.array(z.string()),
});
export type GithubCache = z.infer<typeof githubCacheSchema>;

export const syncStatusSchema = z.strictObject({
  ultimaExecucao: z.iso.datetime(),
  projetos: z.record(
    z.string(),
    z.strictObject({
      ok: z.boolean(),
      ultimaTentativa: z.iso.datetime(),
      ultimoSucesso: z.iso.datetime().nullable(),
      erro: z.string().nullable(),
    }),
  ),
});
export type SyncStatus = z.infer<typeof syncStatusSchema>;

/** Converte erros do Zod em mensagens legíveis com o caminho do campo. */
export function formatarErros(error: z.ZodError, arquivo: string): string {
  return error.issues.map((i) => `  ${arquivo} → ${i.path.join('.') || '(raiz)'}: ${i.message}`).join('\n');
}
