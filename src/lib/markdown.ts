/**
 * Renderização segura de Markdown (documentação, changelog e notas de lançamento).
 *
 * Pipeline: Markdown → GFM → HTML bruto interpretado → reescrita de links → SANITIZAÇÃO
 * (rehype-sanitize, esquema padrão do GitHub) → avisos e âncoras → HTML.
 * As etapas após a sanitização só adicionam classes e ids controlados pelo próprio portal.
 */
import type { Element, ElementContent, Root } from 'hast';
import { toString as hastToString } from 'hast-util-to-string';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeSlug from 'rehype-slug';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';

export interface ContextoLinks {
  /** Repositório de origem (`dono/nome`) e branch, para resolver links relativos. */
  repo?: { nomeCompleto: string; branch: string } | undefined;
  /** Caminho do arquivo dentro do repositório (ex.: docs/motor/REGRAS.md). */
  caminhoArquivo?: string | undefined;
  /** Mapa caminho-no-repositório → URL no portal, para documentos também publicados no portal. */
  paginasPortal?: ReadonlyMap<string, string> | undefined;
}

export interface Titulo {
  nivel: 2 | 3;
  texto: string;
  id: string;
}

export interface Renderizado {
  html: string;
  titulos: Titulo[];
  /** Texto simples (para pesquisa). */
  texto: string;
  /** Primeiro título de nível 1, se houver. */
  titulo: string | null;
}

/** Resolve `alvo` relativo a `base` (caminhos POSIX dentro do repositório). */
export function resolverCaminho(base: string, alvo: string): string {
  const partes = alvo.startsWith('/') ? [] : base.split('/').slice(0, -1);
  for (const p of alvo.replace(/^\//, '').split('/')) {
    if (p === '' || p === '.') continue;
    if (p === '..') partes.pop();
    else partes.push(p);
  }
  return partes.join('/');
}

function ehRelativo(url: string): boolean {
  return !/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith('//') && !url.startsWith('#');
}

function reescreverLinks(ctx: ContextoLinks) {
  return (arvore: Root) => {
    visit(arvore, 'element', (no: Element) => {
      const attr = no.tagName === 'a' ? 'href' : no.tagName === 'img' ? 'src' : null;
      if (!attr) return;
      const valor = no.properties[attr];
      if (typeof valor !== 'string' || !ehRelativo(valor)) return;
      const [caminho = '', ancora] = valor.split('#', 2);
      const resolvido = resolverCaminho(ctx.caminhoArquivo ?? '', decodeURI(caminho));
      const doPortal = ctx.paginasPortal?.get(resolvido);
      if (no.tagName === 'a' && doPortal) {
        no.properties[attr] = doPortal + (ancora ? `#${ancora}` : '');
      } else if (ctx.repo) {
        const tipo = no.tagName === 'img' ? 'raw' : 'blob';
        const base = tipo === 'raw' ? `https://raw.githubusercontent.com/${ctx.repo.nomeCompleto}/${ctx.repo.branch}` : `https://github.com/${ctx.repo.nomeCompleto}/blob/${ctx.repo.branch}`;
        no.properties[attr] = `${base}/${encodeURI(resolvido)}${ancora ? `#${ancora}` : ''}`;
      }
    });
  };
}

const TIPOS_AVISO: Record<string, string> = {
  NOTE: 'Observação',
  TIP: 'Dica',
  IMPORTANT: 'Importante',
  WARNING: 'Atenção',
  CAUTION: 'Cuidado',
};

/** Converte `> [!NOTE]` (padrão do GitHub) em blocos de aviso estilizados. */
function avisos() {
  return (arvore: Root) => {
    visit(arvore, 'element', (no: Element) => {
      if (no.tagName !== 'blockquote') return;
      const primeiroP = no.children.find((c): c is Element => c.type === 'element' && c.tagName === 'p');
      const primeiroTexto = primeiroP?.children[0];
      if (!primeiroP || primeiroTexto?.type !== 'text') return;
      const m = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/.exec(primeiroTexto.value);
      const tipo = m?.[1];
      if (!m || !tipo) return;
      primeiroTexto.value = primeiroTexto.value.slice(m[0].length);
      const rotulo: ElementContent = { type: 'element', tagName: 'p', properties: { className: ['aviso-titulo'] }, children: [{ type: 'text', value: TIPOS_AVISO[tipo] ?? tipo }] };
      no.tagName = 'div';
      no.properties = { className: ['aviso', `aviso-${tipo.toLowerCase()}`], role: 'note' };
      no.children = [rotulo, ...no.children];
    });
  };
}

/** Tabelas roláveis em telas pequenas e imagens com carregamento tardio. */
function ajustesFinais() {
  return (arvore: Root) => {
    visit(arvore, 'element', (no, indice, pai) => {
      if (no.tagName === 'a' && typeof no.properties.href === 'string' && /^https?:/i.test(no.properties.href)) {
        no.properties.rel = ['noopener', 'noreferrer'];
      }
      // Blocos de código roláveis precisam ser alcançáveis pelo teclado.
      if (no.tagName === 'pre') no.properties.tabIndex = 0;
      if (no.tagName === 'img') {
        no.properties.loading = 'lazy';
        no.properties.decoding = 'async';
      }
      if (no.tagName === 'table' && pai && typeof indice === 'number') {
        pai.children[indice] = { type: 'element', tagName: 'div', properties: { className: ['tabela-rolavel'], tabIndex: 0 }, children: [no] };
      }
    });
  };
}

/** Coleta títulos para o índice e remove o primeiro h1 (o portal já exibe o título da página). */
function coletarTitulos(destino: { titulos: Titulo[]; titulo: string | null }) {
  return (arvore: Root) => {
    visit(arvore, 'element', (no, indice, pai) => {
      if (no.tagName === 'h1' && destino.titulo === null && pai && typeof indice === 'number') {
        destino.titulo = hastToString(no).trim();
        pai.children.splice(indice, 1);
        return indice;
      }
      if ((no.tagName === 'h2' || no.tagName === 'h3') && typeof no.properties.id === 'string') {
        destino.titulos.push({ nivel: no.tagName === 'h2' ? 2 : 3, texto: hastToString(no).trim(), id: no.properties.id });
      }
      return undefined;
    });
  };
}

const esquema = {
  ...defaultSchema,
  // Sem prefixo: os ids são gerados depois, pelo rehype-slug, a partir do texto já sanitizado.
  clobberPrefix: '',
  clobber: ['name'],
  attributes: { ...defaultSchema.attributes, '*': (defaultSchema.attributes?.['*'] ?? []).filter((a) => a !== 'id') },
};

export function renderizarMarkdown(markdown: string, ctx: ContextoLinks = {}): Renderizado {
  const meta: { titulos: Titulo[]; titulo: string | null } = { titulos: [], titulo: null };
  let texto = '';
  const html = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(reescreverLinks, ctx)
    .use(rehypeSanitize, esquema)
    .use(avisos)
    .use(rehypeSlug)
    .use(coletarTitulos, meta)
    .use(ajustesFinais)
    .use(() => (arvore: Root) => {
      texto = hastToString(arvore).replace(/\s+/g, ' ').trim();
    })
    .use(rehypeStringify)
    .processSync(markdown)
    .toString();
  return { html, titulos: meta.titulos, texto, titulo: meta.titulo };
}

/** Divide um CHANGELOG no padrão "Keep a Changelog" em seções por versão (`## [x.y.z] - data`). */
export function dividirChangelog(markdown: string): { versao: string; cabecalho: string; corpo: string }[] {
  const secoes: { versao: string; cabecalho: string; corpo: string }[] = [];
  let atual: { versao: string; cabecalho: string; linhas: string[] } | null = null;
  let emCodigo = false;
  for (const linha of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(linha)) emCodigo = !emCodigo;
    const m = !emCodigo ? /^##\s+\[?([^\]\s]+)\]?(.*)$/.exec(linha) : null;
    if (m?.[1]) {
      if (atual) secoes.push({ versao: atual.versao, cabecalho: atual.cabecalho, corpo: atual.linhas.join('\n').trim() });
      atual = { versao: m[1], cabecalho: linha.replace(/^##\s+/, '').trim(), linhas: [] };
    } else if (atual) {
      atual.linhas.push(linha);
    }
  }
  if (atual) secoes.push({ versao: atual.versao, cabecalho: atual.cabecalho, corpo: atual.linhas.join('\n').trim() });
  return secoes;
}
