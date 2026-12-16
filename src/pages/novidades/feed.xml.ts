/** Feed RSS 2.0 com os lançamentos de todos os projetos. */
import type { APIRoute } from 'astro';
import { catalogo } from '../../lib/catalog.ts';
import { renderizarNotas } from '../../lib/docs.ts';
import { versaoDaTag } from '../../lib/format.ts';
import { novidades } from '../../lib/novidades.ts';
import { rotas, urlAbsoluta } from '../../lib/url.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = ({ site }) => {
  const { site: cfg } = catalogo();
  const itens = novidades(50)
    .map(({ projeto, release }) => {
      const link = `${urlAbsoluta(rotas.versoes(projeto.config.slug), site)}#${encodeURIComponent(release.tag)}`;
      const tipo = release.tipo === 'estavel' ? 'versão estável' : 'versão experimental';
      return `<item>
  <title>${esc(`${projeto.config.nome} ${versaoDaTag(release.tag)} (${tipo})`)}</title>
  <link>${esc(link)}</link>
  <guid isPermaLink="false">${esc(`${projeto.config.slug}:${release.tag}`)}</guid>
  <pubDate>${new Date(release.publicadoEm).toUTCString()}</pubDate>
  <description>${esc(renderizarNotas(projeto, release.notas).html)}</description>
</item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(`Novidades · ${cfg.nome}`)}</title>
  <link>${esc(urlAbsoluta(rotas.novidades(), site))}</link>
  <atom:link href="${esc(urlAbsoluta(`${rotas.novidades()}feed.xml`, site))}" rel="self" type="application/rss+xml"/>
  <description>${esc(cfg.descricao)}</description>
  <language>pt-BR</language>
${itens}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
