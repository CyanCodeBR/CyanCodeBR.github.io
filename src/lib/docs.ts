/**
 * Documentos dos projetos, renderizados com segurança e com links internos reescritos
 * (documentos também publicados no portal apontam para o portal; os demais para o GitHub).
 */
import type { Projeto } from './catalog.ts';
import { lerDocumento } from './catalog.ts';
import { renderizarMarkdown, type Renderizado } from './markdown.ts';
import { rotas } from './url.ts';

export interface Documento {
  slug: string;
  titulo: string;
  fonte: string;
  origem: 'repo' | 'local';
  /** Caminho dentro do repositório ou da pasta do projeto. */
  caminho: string;
  conteudo: Renderizado | null;
  urlFonte: string | null;
}

function contexto(projeto: Projeto, caminho: string, origem: 'repo' | 'local') {
  const paginas = new Map<string, string>();
  for (const d of projeto.config.documentacao) {
    if (d.fonte.startsWith('repo:')) paginas.set(d.fonte.slice(5), rotas.doc(projeto.config.slug, d.slug));
  }
  if (projeto.config.changelog?.startsWith('repo:')) paginas.set(projeto.config.changelog.slice(5), rotas.historico(projeto.config.slug));
  const repo = projeto.github ? { nomeCompleto: projeto.github.repositorio.nomeCompleto, branch: projeto.github.refDocumentos } : undefined;
  return { repo: origem === 'repo' ? repo : undefined, caminhoArquivo: caminho, paginasPortal: origem === 'repo' ? paginas : new Map<string, string>() };
}

export function renderizarFonte(projeto: Projeto, fonte: string): { conteudo: Renderizado | null; caminho: string; origem: 'repo' | 'local'; urlFonte: string | null } {
  const origem = fonte.startsWith('repo:') ? 'repo' : 'local';
  const caminho = fonte.slice(origem.length + 1);
  const md = lerDocumento(projeto.config.slug, fonte);
  const urlFonte = origem === 'repo' && projeto.github ? `${projeto.github.repositorio.url}/blob/${projeto.github.refDocumentos}/${caminho}` : null;
  return { conteudo: md === null ? null : renderizarMarkdown(md, contexto(projeto, caminho, origem)), caminho, origem, urlFonte };
}

const memo = new Map<string, Documento[]>();

export function documentosDoProjeto(projeto: Projeto): Documento[] {
  const chave = projeto.config.slug;
  const salvo = memo.get(chave);
  if (salvo) return salvo;
  const docs = projeto.config.documentacao.map((d) => ({ slug: d.slug, titulo: d.titulo, fonte: d.fonte, ...renderizarFonte(projeto, d.fonte) }));
  memo.set(chave, docs);
  return docs;
}

/** Notas de lançamento renderizadas (Markdown vindo do GitHub, sanitizado). */
export function renderizarNotas(projeto: Projeto, notas: string) {
  return renderizarMarkdown(notas, contexto(projeto, '', 'repo'));
}
