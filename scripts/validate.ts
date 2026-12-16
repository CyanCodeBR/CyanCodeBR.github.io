/**
 * Valida a configuração central, os cadastros de projetos, os arquivos referenciados e o cache.
 * Executado no CI antes do build. Termina com erro e lista cada problema encontrado.
 *
 * Uso: npm run validate
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { caminhoDocumento, carregarCache, carregarConfigsProjetos, carregarSite, carregarStatusSync, DIR_PROJETOS } from '../src/lib/catalog.ts';

const problemas: string[] = [];
const avisos: string[] = [];

function tentar<T>(f: () => T): T | null {
  try {
    return f();
  } catch (e) {
    problemas.push((e as Error).message);
    return null;
  }
}

const site = tentar(carregarSite);
const projetos = tentar(() => carregarConfigsProjetos()) ?? [];
tentar(carregarStatusSync);

if (site && site.feedback.url === '') avisos.push('Formulário de feedback ainda não configurado (site.config.yaml → feedback.url). Veja docs/GOOGLE_FORMS.md.');
if (site && site.feedback.url !== '' && site.feedback.campos.projeto === '') avisos.push('Formulário configurado sem o campo "projeto": os links não virão pré-preenchidos.');

for (const p of projetos) {
  const pasta = join(DIR_PROJETOS, p.slug);
  const midias = [p.midia.logo, ...p.midia.capturas.map((c) => c.arquivo)].filter((m): m is string => !!m);
  for (const m of midias) {
    if (!existsSync(join(pasta, 'media', m))) problemas.push(`projects/${p.slug}: mídia não encontrada: media/${m}`);
  }
  if (p.midia.logo && !p.midia.logoAlt) problemas.push(`projects/${p.slug}: informe midia.logoAlt (texto alternativo do logotipo)`);

  const cache = tentar(() => carregarCache(p.slug));
  if (p.repositorio && !cache) avisos.push(`${p.slug}: ainda não há dados do GitHub (execute npm run sync).`);
  for (const d of [...p.documentacao.map((x) => x.fonte), ...(p.changelog ? [p.changelog] : [])]) {
    if (d.startsWith('local:') && !existsSync(caminhoDocumento(p.slug, d))) problemas.push(`projects/${p.slug}: documento local não encontrado: ${d}`);
    if (d.startsWith('repo:') && cache && !existsSync(caminhoDocumento(p.slug, d))) avisos.push(`${p.slug}: documento do repositório ainda não sincronizado: ${d}`);
  }
  if (p.distribuicao && cache && !cache.releases.some((r) => r.arquivos.some((a) => a.papel === 'principal'))) {
    avisos.push(`${p.slug}: nenhum release com arquivo principal reconhecido (confira distribuicao.arquivoPrincipal).`);
  }
  if (cache?.releases.some((r) => r.checksumDivergente)) problemas.push(`${p.slug}: SHA-256 divergente entre o GitHub e o arquivo .sha256 publicado em algum release.`);
}

for (const a of avisos) console.warn(`aviso: ${a}`);
if (problemas.length) {
  console.error(`\n${problemas.length} problema(s) encontrado(s):\n${problemas.join('\n')}`);
  process.exit(1);
}
console.log(`Configuração válida: ${projetos.length} projeto(s).`);
