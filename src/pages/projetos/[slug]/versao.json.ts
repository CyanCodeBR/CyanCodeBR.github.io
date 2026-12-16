/**
 * Dados públicos e estáveis para os aplicativos: versão estável atual e links oficiais.
 * Endereço: /projetos/<slug>/versao.json — ver docs/INTEGRACAO_SOFTWARES.md.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { projetosVisiveis, type Projeto } from '../../../lib/catalog.ts';
import { arquivoPrincipal } from '../../../lib/releases.ts';
import { versaoDaTag } from '../../../lib/format.ts';
import { rotas, urlAbsoluta } from '../../../lib/url.ts';

export const getStaticPaths = (() => projetosVisiveis().map((projeto) => ({ params: { slug: projeto.config.slug }, props: { projeto } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ projeto: Projeto }> = ({ props, site }) => {
  const { config, estavel, experimental, github } = props.projeto;
  const arquivo = arquivoPrincipal(estavel);
  const abs = (c: string) => urlAbsoluta(c, site);
  const corpo = {
    versaoEsquema: 1,
    projeto: config.slug,
    nome: config.nome,
    status: config.status,
    estavel:
      estavel && arquivo
        ? { versao: versaoDaTag(estavel.tag), tag: estavel.tag, publicadoEm: estavel.publicadoEm, arquivo: arquivo.nome, url: arquivo.url, tamanho: arquivo.tamanho, sha256: estavel.sha256Principal, notas: estavel.url }
        : null,
    experimental: experimental ? { versao: versaoDaTag(experimental.tag), tag: experimental.tag, publicadoEm: experimental.publicadoEm, notas: experimental.url } : null,
    links: {
      paginaOficial: abs(rotas.projeto(config.slug)),
      sugestoes: abs(rotas.feedbackProjeto(config.slug)),
      documentacao: abs(rotas.docs(config.slug)),
      historico: abs(rotas.historico(config.slug)),
      versoes: abs(rotas.versoes(config.slug)),
    },
    sincronizadoEm: github?.sincronizadoEm ?? null,
  };
  return new Response(JSON.stringify(corpo, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
