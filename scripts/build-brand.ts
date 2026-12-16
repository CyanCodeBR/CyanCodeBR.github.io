/**
 * Gera todos os arquivos da identidade visual CyanCode a partir de uma única definição.
 *
 * Saída em public/brand/ (SVG + PNG com fundo transparente) e favicons em public/.
 * O texto é convertido em contornos vetoriais da fonte Ubuntu (licença Ubuntu Font Licence),
 * então os SVGs não dependem de fontes instaladas.
 *
 * Uso: npm run brand
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype, { type Font } from 'opentype.js';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = join(ROOT, 'public', 'brand');
const PUBLIC = join(ROOT, 'public');
mkdirSync(OUT, { recursive: true });

/** Paletas por fundo. As tonalidades claras foram escurecidas para manter contraste no branco. */
const PALETAS = {
  escuro: { externo: '#00BCD4', interno: '#00E5FF', cursor: '#F8FAFC', cyan: '#00E5FF', code: '#F8FAFC', slogan: '#94A3B8' },
  claro: { externo: '#00838F', interno: '#00ACC1', cursor: '#0B1120', cyan: '#00838F', code: '#0B1120', slogan: '#475569' },
  mono: { externo: '#000000', interno: '#000000', cursor: '#000000', cyan: '#000000', code: '#000000', slogan: '#000000' },
  'mono-branco': { externo: '#FFFFFF', interno: '#FFFFFF', cursor: '#FFFFFF', cyan: '#FFFFFF', code: '#FFFFFF', slogan: '#FFFFFF' },
} as const;
type Variante = keyof typeof PALETAS;

/**
 * Símbolo (viewBox 0 0 64 64): dois "C" concêntricos — o externo e o interno — e um cursor de
 * texto na abertura, representando código sendo escrito.
 */
function simbolo(p: (typeof PALETAS)[Variante], dx = 0, dy = 0, escala = 1): string {
  const t = `transform="translate(${dx} ${dy}) scale(${escala})"`;
  return `<g ${t} fill="none" stroke-linecap="round">
    <path d="M50.38 16.57 A24 24 0 1 0 50.38 47.43" stroke="${p.externo}" stroke-width="7"/>
    <path d="M39.71 22.81 A12 12 0 1 0 39.71 41.19" stroke="${p.interno}" stroke-width="6"/>
    <rect x="46" y="24" width="5" height="16" rx="2.5" fill="${p.cursor}" stroke="none"/>
  </g>`;
}

const fonteDir = join(ROOT, 'node_modules', '@fontsource', 'ubuntu', 'files');
function carregarFonte(peso: number): Font {
  const buf = readFileSync(join(fonteDir, `ubuntu-latin-${peso}-normal.woff`));
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}
const fonteForte = carregarFonte(700);
const fonteMedia = carregarFonte(500);
const fonteNormal = carregarFonte(400);

/** Converte texto em <path> e devolve também a largura ocupada. */
function texto(fonte: Font, conteudo: string, x: number, y: number, tamanho: number, cor: string) {
  const path = fonte.getPath(conteudo, x, y, tamanho);
  const largura = fonte.getAdvanceWidth(conteudo, tamanho);
  return { svg: `<path d="${path.toPathData(2)}" fill="${cor}"/>`, largura };
}

function svgDoc(w: number, h: number, corpo: string, titulo: string, fundo?: string): string {
  const bg = fundo ? `<rect width="${w}" height="${h}" fill="${fundo}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${titulo}"><title>${titulo}</title>${bg}${corpo}</svg>\n`;
}

/** Versão horizontal: símbolo + "CyanCode". */
function horizontal(v: Variante): string {
  const p = PALETAS[v];
  const h = 64;
  const cyan = texto(fonteForte, 'Cyan', 76, 45, 34, p.cyan);
  const code = texto(fonteMedia, 'Code', 76 + cyan.largura, 45, 34, p.code);
  const w = Math.ceil(76 + cyan.largura + code.largura + 4);
  return svgDoc(w, h, simbolo(p) + cyan.svg + code.svg, 'CyanCode');
}

/** Logotipo principal (vertical): símbolo, nome e slogan. */
function principal(v: Variante): string {
  const p = PALETAS[v];
  const w = 360;
  const tam = 52;
  const larguraNome = fonteForte.getAdvanceWidth('Cyan', tam) + fonteMedia.getAdvanceWidth('Code', tam);
  const x0 = (w - larguraNome) / 2;
  const cyan = texto(fonteForte, 'Cyan', x0, 196, tam, p.cyan);
  const code = texto(fonteMedia, 'Code', x0 + cyan.largura, 196, tam, p.code);
  const sloganTxt = 'Transformando ideias em código.';
  const tamS = 17;
  const ls = fonteNormal.getAdvanceWidth(sloganTxt, tamS);
  const slogan = texto(fonteNormal, sloganTxt, (w - ls) / 2, 228, tamS, p.slogan);
  return svgDoc(w, 248, simbolo(p, (w - 128) / 2, 8, 2) + cyan.svg + code.svg + slogan.svg, 'CyanCode — Transformando ideias em código.');
}

function simboloSvg(v: Variante): string {
  return svgDoc(64, 64, simbolo(PALETAS[v]), 'CyanCode');
}

/** Favicon: símbolo sobre quadrado arredondado escuro, legível em abas claras e escuras. */
function favicon(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0B1120"/>${simbolo(PALETAS.escuro, 5, 5, 54 / 64)}</svg>\n`;
}

/** Imagem padrão de compartilhamento (Open Graph), 1200×630. */
function ogImage(): string {
  const p = PALETAS.escuro;
  const tam = 96;
  const larguraNome = fonteForte.getAdvanceWidth('Cyan', tam) + fonteMedia.getAdvanceWidth('Code', tam);
  const bloco = 160 + 40 + larguraNome;
  const x0 = (1200 - bloco) / 2;
  const cyan = texto(fonteForte, 'Cyan', x0 + 200, 330, tam, p.cyan);
  const code = texto(fonteMedia, 'Code', x0 + 200 + cyan.largura, 330, tam, p.code);
  const sloganTxt = 'Transformando ideias em código.';
  const ls = fonteNormal.getAdvanceWidth(sloganTxt, 40);
  const slogan = texto(fonteNormal, sloganTxt, (1200 - ls) / 2, 470, 40, p.slogan);
  const glow = `<defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#00BCD4" stop-opacity=".18"/><stop offset="1" stop-color="#0B1120" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/>`;
  return svgDoc(1200, 630, glow + simbolo(p, x0, 220, 160 / 64) + cyan.svg + code.svg + slogan.svg, 'CyanCode', '#0B1120');
}

/** ICO com imagens PNG embutidas (formato aceito por todos os navegadores atuais). */
function montarIco(pngs: { tamanho: number; dados: Buffer }[]): Buffer {
  const cabecalho = Buffer.alloc(6 + 16 * pngs.length);
  cabecalho.writeUInt16LE(0, 0);
  cabecalho.writeUInt16LE(1, 2);
  cabecalho.writeUInt16LE(pngs.length, 4);
  let offset = cabecalho.length;
  pngs.forEach((png, i) => {
    const b = 6 + i * 16;
    cabecalho.writeUInt8(png.tamanho >= 256 ? 0 : png.tamanho, b);
    cabecalho.writeUInt8(png.tamanho >= 256 ? 0 : png.tamanho, b + 1);
    cabecalho.writeUInt8(0, b + 2);
    cabecalho.writeUInt8(0, b + 3);
    cabecalho.writeUInt16LE(1, b + 4);
    cabecalho.writeUInt16LE(32, b + 6);
    cabecalho.writeUInt32LE(png.dados.length, b + 8);
    cabecalho.writeUInt32LE(offset, b + 12);
    offset += png.dados.length;
  });
  return Buffer.concat([cabecalho, ...pngs.map((p) => p.dados)]);
}

async function png(svg: string, largura: number, destino: string) {
  await sharp(Buffer.from(svg), { density: 384 }).resize({ width: largura }).png({ compressionLevel: 9 }).toFile(destino);
}

const gerados: string[] = [];
function salvar(nome: string, conteudo: string) {
  writeFileSync(join(OUT, nome), conteudo);
  gerados.push(`brand/${nome}`);
}

for (const v of Object.keys(PALETAS) as Variante[]) {
  salvar(`cyancode-simbolo-${v}.svg`, simboloSvg(v));
  salvar(`cyancode-horizontal-${v}.svg`, horizontal(v));
  salvar(`cyancode-principal-${v}.svg`, principal(v));
  await png(simboloSvg(v), 512, join(OUT, `cyancode-simbolo-${v}.png`));
  await png(horizontal(v), 1200, join(OUT, `cyancode-horizontal-${v}.png`));
  await png(principal(v), 1080, join(OUT, `cyancode-principal-${v}.png`));
  gerados.push(`brand/cyancode-simbolo-${v}.png`, `brand/cyancode-horizontal-${v}.png`, `brand/cyancode-principal-${v}.png`);
}

const fav = favicon();
writeFileSync(join(PUBLIC, 'favicon.svg'), fav);
const fav16 = await sharp(Buffer.from(fav), { density: 384 }).resize(16, 16).png().toBuffer();
const fav32 = await sharp(Buffer.from(fav), { density: 384 }).resize(32, 32).png().toBuffer();
const fav48 = await sharp(Buffer.from(fav), { density: 384 }).resize(48, 48).png().toBuffer();
writeFileSync(join(PUBLIC, 'favicon.ico'), montarIco([{ tamanho: 16, dados: fav16 }, { tamanho: 32, dados: fav32 }, { tamanho: 48, dados: fav48 }]));
await png(fav, 180, join(PUBLIC, 'apple-touch-icon.png'));
await png(fav, 512, join(OUT, 'cyancode-icone-512.png'));
await sharp(Buffer.from(ogImage())).png({ compressionLevel: 9 }).toFile(join(OUT, 'cyancode-og.png'));
gerados.push('favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'brand/cyancode-icone-512.png', 'brand/cyancode-og.png');

console.log(`Identidade visual gerada (${gerados.length} arquivos):\n  ${gerados.join('\n  ')}`);
