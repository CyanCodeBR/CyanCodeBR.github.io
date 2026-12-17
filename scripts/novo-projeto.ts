/**
 * Cria o rascunho do cadastro de um projeto novo a partir do repositório público no GitHub.
 *
 * Uso:
 *   npm run novo-projeto -- Dono/Repositorio [--slug meu-app] [--nome "Meu App"]
 *   (também aceita https://github.com/Dono/Repositorio)
 *
 * Grava projects/<slug>/project.yaml com os dados lidos do GitHub (nome, licença, releases,
 * padrão do arquivo de download, README, CHANGELOG). O que não pode ser lido sai marcado com
 * "PREENCHER" e bloqueia validação e build até ser preenchido. Nunca sobrescreve um cadastro.
 *
 * Token opcional: GITHUB_TOKEN (só para aumentar a cota da API; nunca é gravado).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DIR_PROJETOS } from '../src/lib/catalog.ts';
import { gerarCadastro, slugDoNome, type DadosRepositorio } from '../src/lib/novo-projeto.ts';

const args = process.argv.slice(2);
const opcao = (nome: string) => {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const alvo = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1]?.startsWith('--')));
const m = alvo?.match(/^(?:https:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
if (!m) {
  console.error('Uso: npm run novo-projeto -- Dono/Repositorio [--slug meu-app] [--nome "Meu App"]');
  process.exit(2);
}
const [, dono, repo] = m as unknown as [string, string, string];

const token = process.env.GITHUB_TOKEN;
async function api<T>(caminho: string): Promise<T> {
  const r = await fetch(`https://api.github.com${caminho}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'cyancode-portal-novo-projeto',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (r.status === 404) throw new Error(`não encontrado no GitHub: ${caminho} (repositório inexistente ou privado)`);
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status} em ${caminho}`);
  return (await r.json()) as T;
}

interface ApiRepo {
  name: string;
  owner: { login: string };
  description: string | null;
  private: boolean;
  archived: boolean;
  default_branch: string;
  license: { spdx_id: string | null; name: string } | null;
}

try {
  const info = await api<ApiRepo>(`/repos/${dono}/${repo}`);
  const [licenca, arvore, releases] = await Promise.all([
    info.license ? api<{ html_url: string }>(`/repos/${dono}/${repo}/license`).catch(() => null) : Promise.resolve(null),
    api<{ tree: { path: string; type: string }[] }>(`/repos/${dono}/${repo}/git/trees/${encodeURIComponent(info.default_branch)}?recursive=1`).catch(() => ({ tree: [] })),
    api<{ tag_name: string; prerelease: boolean; draft: boolean; assets: { name: string }[] }[]>(`/repos/${dono}/${repo}/releases?per_page=30`),
  ]);

  const dados: DadosRepositorio = {
    dono: info.owner.login,
    nome: info.name,
    descricao: info.description,
    privado: info.private,
    arquivado: info.archived,
    branchPadrao: info.default_branch,
    licenca: info.license && info.license.spdx_id !== 'NOASSERTION' ? { nome: info.license.spdx_id ?? info.license.name, url: licenca?.html_url ?? null } : null,
    markdown: arvore.tree.filter((n) => n.type === 'blob' && /\.md$/i.test(n.path) && (/^[^/]+$/.test(n.path) || /^docs\//i.test(n.path))).map((n) => n.path),
    releases: releases.map((r) => ({ tag: r.tag_name, prerelease: r.prerelease, draft: r.draft, arquivos: r.assets.map((a) => a.name) })),
  };

  const nome = opcao('nome');
  const slug = opcao('slug') ?? slugDoNome(nome ?? dados.nome);
  const pasta = join(DIR_PROJETOS, slug);
  const arquivo = join(pasta, 'project.yaml');
  if (existsSync(arquivo)) throw new Error(`${relative(process.cwd(), arquivo)} já existe; nada foi alterado.`);

  const yaml = gerarCadastro(dados, { slug, ...(nome ? { nome } : {}) });
  mkdirSync(join(pasta, 'media'), { recursive: true });
  writeFileSync(arquivo, yaml, 'utf8');

  const pendentes = yaml.split('\n').filter((linha) => !linha.trimStart().startsWith('#') && linha.includes('PREENCHER')).length;
  console.log(`Rascunho criado: ${relative(process.cwd(), arquivo)}`);
  console.log(`Campos a preencher: ${pendentes}. Próximos passos: AGENTS.md → "Cadastrar um projeto novo".`);
} catch (e) {
  console.error(`Erro: ${(e as Error).message}`);
  process.exit(1);
}
