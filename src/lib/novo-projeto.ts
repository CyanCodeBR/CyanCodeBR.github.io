/**
 * Monta o rascunho de project.yaml de um projeto novo a partir de dados REAIS do GitHub.
 *
 * Regra central: o que não pode ser lido do GitHub não é inventado. Esses campos saem com a
 * marca MARCA_PENDENTE ("PREENCHER: ...") e o cadastro é recusado pela validação e pelo build
 * até que alguém (pessoa ou agente) os substitua por informação verificada.
 *
 * Funções puras: o acesso à rede fica em scripts/novo-projeto.ts.
 */
import { MARCA_PENDENTE } from './catalog.ts';
import { podeSerPrincipal } from './releases.ts';

export interface DadosRepositorio {
  dono: string;
  nome: string;
  descricao: string | null;
  privado: boolean;
  arquivado: boolean;
  branchPadrao: string;
  licenca: { nome: string; url: string | null } | null;
  /** Arquivos .md encontrados (caminhos relativos à raiz), ex.: README.md, CHANGELOG.md, docs/GUIA.md. */
  markdown: string[];
  releases: { tag: string; prerelease: boolean; draft: boolean; arquivos: string[] }[];
}

export interface OpcoesCadastro {
  slug?: string;
  nome?: string;
}

/** "Meu App.Net" → "meu-app-net". */
export function slugDoNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const pendente = (instrucao: string) => `${MARCA_PENDENTE}: ${instrucao}`;
const q = (texto: string) => JSON.stringify(texto); // string YAML entre aspas duplas (JSON é YAML válido)

/** Troca a versão do nome do arquivo por "*": "App-1.2.0-win-x64.zip" (tag v1.2.0) → "App-*-win-x64.zip". */
export function padraoDoArquivo(nomeArquivo: string, tag: string): string {
  const versao = tag.replace(/^v/i, '');
  return versao && nomeArquivo.includes(versao) ? nomeArquivo.split(versao).join('*') : nomeArquivo;
}

/** Sugere os padrões do arquivo principal a partir do release mais recente (estável, se houver). */
export function sugerirDistribuicao(releases: DadosRepositorio['releases']): { principal: string[]; checksum: string[] } | null {
  const publicados = releases.filter((r) => !r.draft);
  const base = publicados.find((r) => !r.prerelease) ?? publicados[0];
  if (!base) return null;
  const candidatos = base.arquivos.filter(podeSerPrincipal);
  if (!candidatos.length) return null;
  const principal = [...new Set(candidatos.map((a) => padraoDoArquivo(a, base.tag)))];
  const checksum = base.arquivos.some((a) => /\.sha256$/i.test(a)) ? ['*.sha256'] : [];
  return { principal, checksum };
}

export function statusSugerido(dados: DadosRepositorio): string {
  if (dados.arquivado) return 'descontinuado';
  const publicados = dados.releases.filter((r) => !r.draft);
  if (publicados.some((r) => !r.prerelease)) return 'estavel';
  if (publicados.length) return 'experimental';
  return 'em-desenvolvimento';
}

/** Gera o texto do project.yaml (com comentários). Lança erro para repositório privado. */
export function gerarCadastro(dados: DadosRepositorio, opcoes: OpcoesCadastro = {}): string {
  if (dados.privado) {
    throw new Error(`${dados.dono}/${dados.nome} é privado: o portal não publica repositórios privados sem autorização expressa do proprietário.`);
  }
  const nome = opcoes.nome ?? dados.nome;
  const slug = opcoes.slug ?? slugDoNome(nome);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`slug inválido: "${slug}" (use letras minúsculas, números e hífens).`);

  const temEstavel = dados.releases.some((r) => !r.draft && !r.prerelease);
  const dist = sugerirDistribuicao(dados.releases);
  const md = new Set(dados.markdown);
  const changelog = ['CHANGELOG.md', 'changelog.md', 'CHANGES.md'].find((c) => md.has(c));
  const leiame = ['README.md', 'readme.md', 'Readme.md'].find((c) => md.has(c));
  const outrosDocs = dados.markdown.filter((c) => c !== changelog && c !== leiame && /^docs\//i.test(c));
  const descricaoGithub = dados.descricao?.trim() ? ` Descrição no GitHub: ${dados.descricao.trim()}` : '';

  const l: string[] = [];
  l.push(
    `# Rascunho gerado por "npm run novo-projeto" a partir de ${dados.dono}/${dados.nome}.`,
    `# Campos com "${MARCA_PENDENTE}" exigem informação verificada (README, código, releases, conversa com o proprietário).`,
    '# Enquanto existir algum, "npm run validate" e o build recusam este cadastro.',
    '# Guia: AGENTS.md e docs/CADASTRO_DE_PROJETOS.md. Referência completa: projects/_modelo/project.yaml',
    '',
    `id: ${slug}`,
    `nome: ${q(nome)}`,
    `slug: ${slug}`,
    `resumo: ${q(pendente(`uma frase em português, até 200 caracteres.${descricaoGithub}`))}`,
    'descricao: >-',
    `  ${pendente('descrição completa em português, só com o que já existe no software.')}`,
    `finalidade: ${q(pendente('para que o software serve.'))}`,
    `publicoAlvo: ${q(pendente('quem deve usar o software.'))}`,
    `categoria: ${q(pendente('categoria curta, ex.: Produtividade, Utilitários, Jogos.'))}`,
    `status: ${statusSugerido(dados)}   # sugerido pelos releases; confira: em-desenvolvimento | experimental | estavel | em-manutencao | descontinuado`,
    '',
    'repositorio:',
    `  dono: ${dados.dono}`,
    `  nome: ${dados.nome}`,
    '  publico: true',
    `  refDocumentacao: ${temEstavel ? 'ultima-estavel' : 'branch-padrao'}`,
  );
  if (dados.licenca) {
    l.push('', 'licenca:', `  nome: ${q(dados.licenca.nome)}`);
    if (dados.licenca.url) l.push(`  url: ${q(dados.licenca.url)}`);
  }
  l.push(
    '',
    'visivel: true',
    'destaque: false',
    '',
    'cores:',
    '  primaria: "#00BCD4"   # troque pela cor da identidade do projeto, se houver',
    '',
    '# Mídia em projects/<slug>/media/. Sem logotipo, o portal mostra a inicial do nome.',
    '# midia:',
    '#   logo: logo.png',
    `#   logoAlt: Logotipo do ${nome}`,
    '#   capturas:',
    '#     - arquivo: capturas/tela-principal.png',
    '#       legenda: Tela principal.',
    '#   observacaoCapturas: Capturas da versão X com dados fictícios.',
    '',
    'funcionalidades:   # somente o que já está implementado',
    `  - titulo: ${q(pendente('nome da funcionalidade.'))}`,
    `    descricao: ${q(pendente('o que ela faz.'))}`,
  );
  if (dist) {
    l.push(
      '',
      'distribuicao:',
      '  arquivoPrincipal:   # sugerido pelo último release; confira',
      ...dist.principal.map((p) => `    - ${q(p)}`),
    );
    if (dist.checksum.length) l.push('  arquivoChecksum:', ...dist.checksum.map((p) => `    - ${q(p)}`));
    l.push(
      `  sistema: ${q(pendente('sistemas suportados, ex.: Windows 10 ou 11 (64 bits).'))}`,
      `  formato: ${q(pendente('ex.: Pacote portátil (ZIP), Instalador (MSI).'))}`,
      '  instalacao:',
      `    - ${q(pendente('passo de instalação.'))}`,
    );
  } else {
    l.push('', '# Sem arquivos em releases: inclua "distribuicao" quando houver (veja projects/_modelo/project.yaml).');
  }
  l.push('', leiame ? 'documentacao:' : 'documentacao: []');
  if (leiame) l.push('  - slug: leia-me', '    titulo: Leia-me', `    fonte: repo:${leiame}`);
  if (outrosDocs.length) l.push('  # Outros documentos encontrados no repositório (descomente os que valem a pena publicar):');
  for (const d of outrosDocs) l.push(`  # - slug: ${slugDoNome(d.replace(/^docs\//i, '').replace(/\.md$/i, ''))}`, `  #   titulo: Título em português`, `  #   fonte: repo:${d}`);
  if (changelog) l.push('', `changelog: repo:${changelog}`);
  l.push(
    '',
    'roadmap: []   # somente itens aprovados pelo proprietário, sem datas',
    '',
    'feedback:',
    `  opcaoFormulario: ${q(nome)}   # precisa existir como opção no Google Forms (npm run conferir-formulario)`,
    '',
  );
  return l.join('\n');
}
