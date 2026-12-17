/**
 * Confere se cada projeto visível existe como opção no formulário público do Google Forms
 * (campo "Projeto relacionado"), com o texto exato de feedback.opcaoFormulario.
 * Sem isso, o link pré-preenchido abre o formulário com o projeto em branco.
 *
 * Uso: npm run conferir-formulario   (precisa de internet; só lê a página pública do formulário)
 */
import { carregarConfigsProjetos, carregarSite } from '../src/lib/catalog.ts';

const site = carregarSite();
if (!site.feedback.url) {
  console.log('Formulário não configurado (site.config.yaml → feedback.url); nada a conferir.');
  process.exit(0);
}

const resposta = await fetch(site.feedback.url, { headers: { 'User-Agent': 'Mozilla/5.0 (cyancode-portal)' } });
if (!resposta.ok) {
  console.error(`O formulário respondeu ${resposta.status}: ${site.feedback.url}`);
  process.exit(1);
}
const html = await resposta.text();
const bloco = html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/);
if (!bloco?.[1]) {
  console.error('Não foi possível ler as perguntas do formulário (página fechada, exige login ou mudou de formato).');
  process.exit(1);
}

const textos = new Set<string>();
(function coletar(v: unknown): void {
  if (typeof v === 'string') textos.add(v);
  else if (Array.isArray(v)) v.forEach(coletar);
})(JSON.parse(bloco[1]) as unknown);

const faltando = carregarConfigsProjetos()
  .filter((p) => p.visivel)
  .map((p) => ({ slug: p.slug, opcao: p.feedback?.opcaoFormulario ?? p.nome }))
  .filter((p) => !textos.has(p.opcao));

if (faltando.length) {
  console.error('Projetos sem opção correspondente no formulário (adicione em "Projeto relacionado", com o texto exato):');
  for (const f of faltando) console.error(`  ${f.slug}: "${f.opcao}"`);
  process.exit(1);
}
console.log('Formulário confere: todos os projetos visíveis têm opção no campo "Projeto relacionado".');
