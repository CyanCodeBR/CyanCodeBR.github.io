// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Endereço e subdiretório do portal.
 *
 * Nada fica fixo no código: no GitHub Actions os valores vêm de `actions/configure-pages`
 * (SITE_URL = origem, BASE_PATH = subdiretório). Assim o portal funciona tanto em
 * https://usuario.github.io/repositorio/ quanto num domínio personalizado na raiz.
 * Localmente, sem variáveis, o portal é servido em http://localhost:4321/.
 */
const site = process.env.SITE_URL || 'http://localhost:4321';
const rawBase = process.env.BASE_PATH || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      // Páginas de redirecionamento do feedback e a página 404 não entram no sitemap.
      filter: (pagina) => !/\/feedback\/[^/]+\/$/.test(pagina) && !/\/404\/?$/.test(pagina),
    }),
  ],
  image: {
    responsiveStyles: true,
  },
  devToolbar: { enabled: false },
});
