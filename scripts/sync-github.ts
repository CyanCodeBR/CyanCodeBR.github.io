/**
 * Sincroniza o portal com o GitHub (releases, downloads, changelogs e documentos).
 *
 * Uso: npm run sync            → falhas são registradas e o comando termina com sucesso
 *      npm run sync -- --estrito → termina com erro se algum projeto falhar
 *
 * Token opcional: GITHUB_TOKEN (no GitHub Actions é fornecido automaticamente; nunca é gravado).
 */
import { appendFileSync } from 'node:fs';
import { carregarConfigsProjetos, DIR_DADOS } from '../src/lib/catalog.ts';
import { sincronizarTodos } from '../src/lib/sync.ts';

const estrito = process.argv.includes('--estrito');
const projetos = carregarConfigsProjetos();
const relatorio = await sincronizarTodos(projetos, { dadosDir: DIR_DADOS, token: process.env.GITHUB_TOKEN || undefined });

const linhas = [
  '## Sincronização com o GitHub',
  '',
  ...relatorio.sucesso.map((s) => `- ✅ ${s}: atualizado`),
  ...relatorio.falhas.map((f) => `- ⚠️ ${f.slug}: falhou — ${f.erro}. Os últimos dados válidos foram preservados.`),
  ...relatorio.ignorados.map((i) => `- ➖ ${i.slug}: ignorado (${i.motivo})`),
];
console.log(linhas.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${linhas.join('\n')}\n`);

if (estrito && relatorio.falhas.length > 0) process.exit(1);
