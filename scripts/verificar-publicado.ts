/**
 * Confere o portal publicado: páginas principais, 404 personalizada, sitemap, robots,
 * dados para os aplicativos e o link do download principal de cada projeto.
 *
 * Uso: node scripts/verificar-publicado.ts https://usuario.github.io/CyanCode/
 */
export {};

const raiz = (process.argv[2] ?? '').replace(/\/?$/, '/');
if (!/^https?:\/\//.test(raiz)) {
  console.error('Informe a URL do portal publicado.');
  process.exit(1);
}

const problemas: string[] = [];
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function obter(url: string, metodo = 'GET'): Promise<Response | null> {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(url, { method: metodo, redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'cyancode-verificacao' } });
      if (r.status !== 404 || url.includes('nao-existe')) return r;
    } catch {
      /* nova tentativa: a propagação do GitHub Pages pode levar alguns segundos */
    }
    await espera(10_000);
  }
  return null;
}

for (const caminho of ['', 'projetos/', 'downloads/', 'documentacao/', 'novidades/', 'feedback/', 'sobre/', 'privacidade/', 'sitemap-index.xml', 'robots.txt', 'novidades/feed.xml', 'favicon.svg']) {
  const r = await obter(raiz + caminho);
  if (!r?.ok) problemas.push(`${caminho || '/'}: status ${r?.status ?? 'sem resposta'}`);
}

const r404 = await obter(`${raiz}nao-existe-${Date.now()}/`);
if (r404?.status !== 404 || !(await r404.text()).includes('Página não encontrada')) problemas.push('404 personalizada não está ativa');

const projetos = await obter(`${raiz}projetos/`);
const slugs = [...new Set([...((await projetos?.text()) ?? '').matchAll(/href="[^"]*\/projetos\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))];
for (const slug of slugs) {
  const r = await obter(`${raiz}projetos/${slug}/versao.json`);
  if (!r?.ok) {
    problemas.push(`${slug}: versao.json indisponível`);
    continue;
  }
  const dados = (await r.json()) as { estavel: { url: string } | null };
  if (dados.estavel) {
    const dl = await obter(dados.estavel.url, 'HEAD');
    if (!dl?.ok) problemas.push(`${slug}: download principal inacessível (${dl?.status ?? 'sem resposta'})`);
  }
}

if (problemas.length) {
  console.error(`Portal publicado com problemas:\n  ${problemas.join('\n  ')}`);
  process.exit(1);
}
console.log(`Portal publicado verificado: ${raiz} (${slugs.length} projeto(s)).`);
