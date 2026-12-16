/**
 * Diz se a sincronização trouxe mudanças reais em data/ (ignorando só os carimbos de horário),
 * para evitar commits a cada execução agendada. Saída: "sim" ou "nao" (também em GITHUB_OUTPUT).
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';

const CAMPOS_DE_HORARIO = new Set(['sincronizadoEm', 'ultimaExecucao', 'ultimaTentativa', 'ultimoSucesso']);
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });

function normalizar(texto: string): string {
  try {
    return JSON.stringify(JSON.parse(texto, (k, v) => (CAMPOS_DE_HORARIO.has(k) ? undefined : v)));
  } catch {
    return texto;
  }
}

const alterados = git('status', '--porcelain', '--', 'data').split('\n').filter(Boolean).map((l) => l.slice(3).trim());
let mudou = false;
for (const arquivo of alterados) {
  if (!arquivo.endsWith('.json')) {
    mudou = true;
    break;
  }
  let anterior = '';
  try {
    anterior = git('show', `HEAD:${arquivo}`);
  } catch {
    mudou = true;
    break;
  }
  let atual = '';
  try {
    atual = readFileSync(arquivo, 'utf8');
  } catch {
    mudou = true;
    break;
  }
  if (normalizar(anterior) !== normalizar(atual)) {
    mudou = true;
    break;
  }
}
const saida = mudou ? 'sim' : 'nao';
console.log(saida);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `mudou=${saida}\n`);
