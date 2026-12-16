/**
 * Monta URLs internas respeitando o subdiretório de publicação (BASE_PATH).
 * Nunca fixe "/" ou o endereço do GitHub Pages nos componentes: use sempre `url()`.
 */
export function url(caminho = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const limpo = caminho.replace(/^\//, '');
  return `${base}/${limpo}`;
}

/** URL absoluta a partir de um caminho já gerado por `url()`/`rotas` (para links usados fora do portal). */
export function urlAbsoluta(caminhoComBase: string, site: URL | undefined): string {
  return new URL(caminhoComBase, site ?? 'http://localhost:4321').toString();
}

export const rotas = {
  inicio: () => url(''),
  projetos: () => url('projetos/'),
  projeto: (slug: string) => url(`projetos/${slug}/`),
  versoes: (slug: string) => url(`projetos/${slug}/versoes/`),
  historico: (slug: string) => url(`projetos/${slug}/historico/`),
  docs: (slug: string) => url(`projetos/${slug}/documentacao/`),
  doc: (slug: string, doc: string) => url(`projetos/${slug}/documentacao/${doc}/`),
  downloads: () => url('downloads/'),
  documentacao: () => url('documentacao/'),
  novidades: () => url('novidades/'),
  feedback: () => url('feedback/'),
  feedbackProjeto: (slug: string) => url(`feedback/${slug}/`),
  sobre: () => url('sobre/'),
  privacidade: () => url('privacidade/'),
};
