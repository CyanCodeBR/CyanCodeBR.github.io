/**
 * Verifica os links do portal gerado (dist/).
 *
 * - Links internos: todo href/src que aponte para o próprio portal precisa existir em dist/,
 *   e toda âncora (#id) interna precisa existir na página de destino.
 * - Com --externos: consulta também os links externos (inclui os downloads do GitHub Releases).
 *
 * Uso: npm run check-links [-- --externos]
 * O subdiretório é lido de BASE_PATH (padrão "/"), o mesmo usado no build.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const externos = process.argv.includes('--externos');

if (!existsSync(DIST)) {
  console.error('dist/ não encontrado. Execute o build antes.');
  process.exit(1);
}

function listar(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const c = join(dir, n);
    return statSync(c).isDirectory() ? listar(c) : [c];
  });
}

const paginas = listar(DIST).filter((f) => f.endsWith('.html'));
const idsPorArquivo = new Map<string, Set<string>>();
function ids(arquivo: string): Set<string> {
  let s = idsPorArquivo.get(arquivo);
  if (!s) {
    s = new Set([...readFileSync(arquivo, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1] ?? ''));
    idsPorArquivo.set(arquivo, s);
  }
  return s;
}

function arquivoDestino(caminho: string): string | null {
  const semBase = decodeURIComponent(caminho.slice(base.length));
  const candidatos = semBase === '' || semBase.endsWith('/') ? [join(DIST, semBase, 'index.html')] : [join(DIST, semBase), join(DIST, semBase, 'index.html')];
  return candidatos.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

const decodificar = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const problemas: string[] = [];
const urlsExternas = new Map<string, string>();
let verificados = 0;

for (const pagina of paginas) {
  const html = readFileSync(pagina, 'utf8');
  const nome = relative(DIST, pagina);
  // Ignora o conteúdo de <script type="application/json"> (dados, não links).
  const semDados = html.replace(/<script type="application\/json"[\s\S]*?<\/script>/g, '');
  for (const m of semDados.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const bruto = decodificar(m[1] ?? '');
    if (!bruto || bruto.startsWith('mailto:') || bruto.startsWith('data:')) continue;
    verificados++;
    if (/^https?:\/\//.test(bruto)) {
      if (!bruto.startsWith('http://localhost')) urlsExternas.set(bruto.split('#')[0] ?? bruto, nome);
      continue;
    }
    const [caminho = '', ancora] = bruto.split('#');
    let destino: string | null = pagina;
    if (caminho) {
      if (!caminho.startsWith(base)) {
        problemas.push(`${nome}: link interno fora do subdiretório "${base}": ${bruto}`);
        continue;
      }
      destino = arquivoDestino(caminho.split('?')[0] ?? caminho);
      if (!destino) {
        problemas.push(`${nome}: destino inexistente: ${bruto}`);
        continue;
      }
    }
    if (ancora && destino.endsWith('.html') && !ids(destino).has(decodeURIComponent(ancora))) {
      problemas.push(`${nome}: âncora inexistente: ${bruto}`);
    }
  }
}

if (externos) {
  console.log(`Verificando ${urlsExternas.size} links externos...`);
  const entradas = [...urlsExternas];
  const verificar = async ([url, origem]: [string, string]) => {
    for (let tentativa = 1; tentativa <= 2; tentativa++) {
      try {
        let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'cyancode-link-check' } });
        if (r.status === 405 || r.status === 403) r = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'cyancode-link-check' } });
        if (r.ok) return;
        if (tentativa === 2) problemas.push(`${origem}: link externo respondeu ${r.status}: ${url}`);
      } catch (e) {
        if (tentativa === 2) problemas.push(`${origem}: link externo inacessível (${(e as Error).message}): ${url}`);
      }
    }
  };
  for (let i = 0; i < entradas.length; i += 8) await Promise.all(entradas.slice(i, i + 8).map(verificar));
}

if (problemas.length) {
  console.error(`${problemas.length} problema(s):\n${problemas.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`Links verificados: ${verificados} em ${paginas.length} páginas${externos ? ` (+ ${urlsExternas.size} externos únicos)` : ''}. Nenhum problema.`);
