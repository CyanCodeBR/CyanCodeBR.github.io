# CyanCode — Relatório técnico da construção do portal

**Data:** 16/12/2026 · **Versão do portal:** 0.1.0 · **Autor da implementação:** Claude Code (Claude Opus 5.5), conforme `docs/REGISTRO_IA.md`

## 1. Resumo executivo

O portal CyanCode foi construído, testado, documentado e **publicado** em **https://cyancodebr.github.io/** (repositório público `CyanCodeBR/CyanCodeBR.github.io`, da organização CyanCodeBR; publicação autorizada pelo proprietário em 16/12/2026). Ele foi publicado primeiro em `SrLuther/CyanCode` e depois transferido para a organização, para ter um endereço sem subdiretório. O nome "CyanCode" no GitHub já pertencia a outra conta.

**Situação da publicação:** na conta pessoal `SrLuther` o GitHub Actions estava bloqueado por uma pendência de cobrança, e o portal ficou algumas horas no ar por publicação manual (branch `gh-pages`). Na organização `CyanCodeBR` o Actions funciona: o workflow "Publicar portal" rodou com sucesso no GitHub (sincronização, build, deploy e `verificar-publicado`), fez o primeiro commit automático de dados e a branch `gh-pages` foi removida. **O portal se atualiza sozinho.** A pendência de cobrança na conta pessoal continua, mas não afeta o portal.

Entregue:
- site estático (Astro 7 + TypeScript) com as sete áreas pedidas, mais Privacidade, 404, sitemap, robots e feed RSS;
- arquitetura modular: um projeto novo exige apenas `projects/<slug>/project.yaml` e mídias;
- sincronização automática com o GitHub (versões, downloads, SHA-256, changelog, documentos), com cache e preservação dos últimos dados válidos;
- três gatilhos de atualização (manual, a cada 6 h e por release via `repository_dispatch`);
- identidade visual original com todas as variantes de logotipo;
- MultiScala integrado com dados reais (já mostra a 1.1.0, publicada durante o trabalho e detectada pela sincronização);
- Central de Sugestões e Feedback no Google Forms, ativa, com projeto e versão pré-preenchidos (formulário criado pelo proprietário com o script `docs/modelos/criar-formulario.gs`);
- menu "Portal CyanCode" no MultiScala, num branch local separado, não lançado.

Verificações: 67 testes unitários, 100 testes E2E (+2 ignorados por plataforma), 0 erros de tipos e de lint, 0 vulnerabilidades no `npm audit`, 599 links internos e 20 externos válidos.

## 2. Arquitetura adotada

Site estático; os dados dinâmicos são obtidos no GitHub Actions e gravados em `data/` (cache versionado). O build lê cadastro + cache e gera HTML. Sem backend, sem banco de dados, sem token no navegador. Diagrama, camadas e rotas: `docs/ARQUITETURA.md`.

## 3. Tecnologias utilizadas

| Tecnologia | Uso |
|---|---|
| Astro 7.5 + TypeScript 5.9 (estrito) | Geração estática, otimização de imagens (sharp) |
| Zod 4, yaml | Esquemas e leitura do cadastro |
| unified/remark/rehype + rehype-sanitize | Markdown seguro (GFM, avisos, índice) |
| @fontsource/ubuntu | Fonte servida localmente |
| @astrojs/sitemap | Sitemap |
| opentype.js, sharp | Geração do logotipo (SVG em contornos + PNG) |
| Vitest 5 | Testes unitários |
| Playwright 1.66 + axe-core | E2E, responsividade, acessibilidade |
| ESLint 10 + typescript-eslint + eslint-plugin-astro | Lint |
| GitHub Actions / Pages / Releases / API | Automação, hospedagem, distribuição, dados |
| Google Forms + Sheets | Feedback |

Node.js ≥ 22.23 (o Astro 7 exige; CI em Node 24 via `.nvmrc`).

## 4. Justificativas técnicas

Registradas em `docs/DECISOES.md` (D01–D13). Principais: Astro pela geração estática e HTML sem JS por padrão (D01); YAML validado com esquemas estritos (D02); sincronização no Actions com cache versionado, que evita a cota da API, não expõe token e mantém o portal no ar se o GitHub falhar (D03); documentação lida na tag do último release estável, porque o branch padrão do MultiScala está desatualizado (D04); dupla conferência do SHA-256 (D06); redirecionamento estável de feedback, para trocar de formulário sem atualizar os aplicativos (D07).

## 5. Estrutura de diretórios

```
CyanCode/
├── site.config.yaml              configuração central
├── projects/
│   ├── _modelo/project.yaml      modelo documentado (ignorado pelo portal, validado por teste)
│   └── multiscala/               cadastro, docs locais, logo e 5 capturas
├── data/                         cache gerado pela sincronização
│   ├── github/multiscala.json
│   ├── remote/multiscala/        README, CHANGELOG, docs/motor/REGRAS_FORMAIS.md (tag v1.1.0)
│   └── sync-status.json
├── src/
│   ├── lib/                      schema, releases, sync, catalog, markdown, docs, feedback, format, url, midia, novidades
│   ├── components/               Cabecalho, Rodape, Logo, LogoProjeto, CartaoProjeto, SeloStatus, PainelDownload, Galeria, Roadmap, BotaoFeedback
│   ├── layouts/Base.astro        SEO, Open Graph, tema
│   ├── pages/                    18 rotas geradas
│   └── styles/global.css         tokens de tema, componentes base
├── public/                       favicons + brand/ (26 arquivos de logotipo)
├── scripts/                      sync-github, validate, check-links, build-brand, build-e2e, dados-mudaram, verificar-publicado
├── tests/unit/ · tests/e2e/
├── .github/workflows/            ci, publicar, links-externos · dependabot.yml
└── docs/                         arquitetura, decisões, cadastro, automação, Google Forms, integração, identidade, manutenção, registro IA, modelos/
```

## 6. Funcionalidades implementadas

| Requisito | Situação |
|---|---|
| Início: identidade, slogan, apresentação, destaques, últimas atualizações, downloads rápidos, indicadores, GitHub, convite | ✅ Indicadores só com dados reais; downloads rotulados como contagem do GitHub, não usuários. |
| Catálogo: cartão completo, pesquisa, filtros por categoria e situação, 5 estados | ✅ |
| Página do projeto: apresentação, galeria com ampliação, downloads, histórico, roadmap, documentação e suporte, cores próprias | ✅ |
| Downloads: versão, data, tamanho, sistema, requisitos, instalação, SHA-256, anteriores, experimentais, origem, guia de integridade | ✅ |
| Documentação: índice, pesquisa, código, tabelas, imagens, avisos, FAQ, instalação/atualização, sanitização | ✅ |
| Novidades + RSS | ✅ |
| Roadmap com 5 estados, curado, sem datas | ✅ |
| Feedback via Google Forms com pré-preenchimento | ✅ Ativo; formulário público, sem login e sem coleta de e-mail, conferido. Teste E2E confirma o pré-preenchimento (sem acessar o Google). |
| Integração GitHub (releases, pré-releases, rascunhos, assets, downloads, changelog, repositório) | ✅ |
| Automação: validação, testes, sincronização, build, publicação; 3 gatilhos | ✅ Executada com sucesso no GitHub (push → sincronização, build, deploy e verificação). |
| Tema claro/escuro automático, manual e persistente; movimento reduzido | ✅ |
| SEO: metadados por página, Open Graph, favicon, sitemap, robots, 404, URLs amigáveis | ✅ |
| Domínio próprio / subdiretório sem endereço fixo | ✅ Testado em `/CyanCode/`. |
| Privacidade: página, sem cadastro, sem rastreamento | ✅ |
| Identificação discreta da versão do portal | ✅ Rodapé, com a data da última sincronização. |
| Botões dentro do MultiScala | ⚙️ Implementado e conferido num branch local; não lançado (o portal ainda não está no ar). |

## 7. Arquivos criados e modificados

**Repositório do portal (novo, `D:\DOC\CyanCode`)** — todos criados:
- Configuração: `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `.nvmrc`, `site.config.yaml`.
- Cadastro: `projects/_modelo/project.yaml`, `projects/multiscala/{project.yaml, docs/*.md, media/logo.png, media/capturas/*.png}`.
- Dados: `data/github/multiscala.json`, `data/remote/multiscala/**`, `data/sync-status.json`.
- Código: `src/lib/*.ts` (11), `src/components/*.astro` (10), `src/layouts/Base.astro`, `src/pages/**` (18 rotas), `src/styles/global.css`, `src/types/opentype.d.ts`.
- Recursos: `public/favicon.{svg,ico}`, `public/apple-touch-icon.png`, `public/brand/*` (26).
- Scripts: `scripts/*.ts` (7). Testes: `tests/unit/*.test.ts` (5), `tests/e2e/*.spec.ts` (2).
- Automação: `.github/workflows/{ci,publicar,links-externos}.yml`, `.github/dependabot.yml`, `docs/modelos/notificar-cyancode.yml`.
- Documentação: `README.md`, `CHANGELOG.md`, `CYANCODE_RELATORIO_TECNICO.md`, `docs/*.md` (9).

**Repositório MultiScala**, somente no worktree `D:\DOC\MultScala-cyancode`, branch local `feat/integracao-cyancode`, sem commit:
- `src/MultiScala.Planner/CyanCodeLinks.cs` (novo), `src/MultiScala.Planner/MainForm.cs` (+1 linha), `CHANGELOG.md` (seção "Não lançado").

## 8. Integrações realizadas

- **GitHub API:** repositório, releases (paginação, rascunhos excluídos), digests SHA-256, arquivos `.sha256`, conteúdo de documentos na tag `v1.1.0`. Execução real bem-sucedida.
- **GitHub Releases:** botão principal → `MultiScala-Planner-1.1.0-win-x64.zip` (SHA-256 `df58ca33…f46733`, confirmado pelo GitHub e pelo `.sha256` publicado).
- **GitHub Actions/Pages:** workflows prontos; a ativação depende do repositório remoto.
- **Google Forms:** formulário ativo; respostas vão para a planilha "Central de Sugestões — respostas" na conta Google do proprietário (`docs/GOOGLE_FORMS.md`).
- **MultiScala:** menu com Página oficial, Enviar sugestões, Documentação, Histórico e Versões, apontando para `https://cyancodebr.github.io/`.

## 9. Resultados dos testes

| Verificação | Resultado |
|---|---|
| `npm ci` (instalação limpa) + `npm audit` | ✅ 0 vulnerabilidades (com o override de `css-what`, D10) |
| Validação de configuração | ✅ 1 projeto válido, sem avisos |
| `astro check` (TypeScript) | ✅ 0 erros, 0 avisos, 0 dicas (60 arquivos) |
| ESLint | ✅ 0 problemas |
| Vitest | ✅ 67/67: regras de release (17), Markdown/sanitização (9), configuração/feedback/modelo (12), sincronização com falhas da API (9), workflows (20) |
| Build de produção | ✅ 18 páginas, 1,8 MB (logo de 1,37 MB reduzido a 23–36 KB em WebP) |
| Links internos e âncoras | ✅ 599 em 18 páginas; teste negativo confirma a detecção |
| Links externos e downloads | ✅ 20 URLs únicas, incluindo os ZIP e `.sha256` reais |
| E2E desktop + celular (Pixel 7), em `/CyanCode/` | ✅ 100 aprovados; 2 ignorados por plataforma (teclado físico no celular, menu móvel no desktop) |
| Acessibilidade axe WCAG 2.1 A/AA | ✅ 14 páginas × 2 temas × 2 dispositivos, 0 violações |
| Responsividade | ✅ Sem rolagem horizontal em nenhuma página no celular; capturas inspecionadas visualmente |
| Falhas da API | ✅ Rede, 500, 403/cota, cota quase esgotada, 404 de documento, JSON inválido, repositório privado: dados anteriores preservados em todos os casos |
| Token | ✅ Teste confirma que o token nunca é gravado em disco |
| Verificação do site publicado (`verificar-publicado.ts`) | ✅ contra o preview local e contra https://cyancodebr.github.io/ (páginas principais, sitemap, robots, feed e logotipos com HTTP 200; endereço inexistente com 404) |
| Workflows no GitHub Actions | ✅ "Publicar portal" (3 jobs) e "CI" aprovados na organização CyanCodeBR; os gatilhos agendado e `repository_dispatch` ainda não foram observados |
| Painel de Problemas do VS Code | ✅ Nenhum erro ou aviso (pode cobrir só arquivos abertos) |
| MultiScala: build Release do Planner, `dotnet format`, captura da janela | ✅ 0 avisos/erros; menu visível na barra de status |

**Não executado:**
- **actionlint:** o download do binário foi bloqueado pela política de permissões da sessão. Como substituto parcial, `tests/unit/workflows.test.ts` verifica YAML, permissões, `needs`/`outputs`, versões das actions e ausência de interpolação insegura. A execução real dos workflows só acontece depois do push.
- **Testes em Firefox/Safari:** apenas Chromium foi usado. O CSS usa recursos suportados pelos navegadores atuais (`color-mix`, `<dialog>`), mas isso não foi testado nesses navegadores.
- **Clique nos itens do menu do MultiScala:** a captura confirma o menu, mas a abertura do navegador não foi exercitada automaticamente.

## 10. Problemas encontrados e correções aplicadas

| Problema | Correção |
|---|---|
| Astro 7 exige Node ≥ 22.23; a máquina tem 20.19 | Node 24 portátil (verificado por SHA-256) só na pasta temporária; `.nvmrc` = 24 no CI. |
| Vulnerabilidades: Astro 6 (sharp/esbuild) e `css-what` | Astro 7 + override `css-what@^8.1.0` → 0 vulnerabilidades. |
| Branch padrão do MultiScala (`master`) sem `docs/motor` e com changelog antigo | Documentos lidos na tag do último release estável (D04). |
| Capturas mostravam o caminho do banco (com o nome de usuário do Windows) | Barra de status recortada. |
| Filtro do catálogo não escondia cartões (`display:flex` vencia `hidden`) | Regra global `[hidden]{display:none!important}`; detectado por teste E2E. |
| Rolagem horizontal no celular (itens de grid com `min-width:auto`) | `minmax(0,1fr)` / `min-width:0`. |
| `<pre>` roláveis sem acesso por teclado (axe) | `tabindex="0"` nos blocos de código. |
| Contraste do selo "Planejado" 4,34:1 no tema claro | Tons de status escurecidos (≥ 4,5:1). |
| Espaço perdido entre nome e versão no painel de download | Texto agrupado num único elemento. |
| WebP da galeria maior que o PNG; imagem OG de 717 KB | PNG para capturas de interface; JPEG para a OG. |
| `urlAbsoluta` aplicava o subdiretório duas vezes | Função passou a receber o caminho já com a base. |
| `eslint-plugin-jsx-a11y` incompatível com ESLint 10 | Acessibilidade coberta pelo axe (D11). |
| Erro de tipos em `verificar-publicado.ts` (arquivo não era módulo) | `export {}`. |
| Windows: Vitest falha com `d:\` minúsculo; Git Bash converte `BASE_PATH` | Documentado em `docs/MANUTENCAO.md`. |

## 11. Riscos identificados

- **Endereço do portal nos aplicativos:** o MultiScala aponta para `https://cyancodebr.github.io/`. Se o endereço mudar, ajuste a constante `CyanCodeLinks.Portal` antes de lançar.
- **Commits automáticos de dados:** os contadores de downloads mudam com frequência e podem gerar até 4 commits por dia em `data/`.
- **Token de dispatch:** tokens fine-grained expiram. Se expirar, a atualização volta a acontecer só pelo agendamento.
- **Executável sem assinatura digital (MultiScala):** o portal informa isso, mas o aviso do SmartScreen continuará aparecendo.
- **Override de dependência (`css-what`):** precisa ser revisto quando o Astro atualizar o svgo.

## 12. Pendências

1. Resolver a pendência de cobrança da conta pessoal no GitHub (não afeta o portal, que está na organização).
2. Revisar os pull requests abertos pelo Dependabot.
3. Configurar o `CYANCODE_DISPATCH_TOKEN` e o workflow de notificação no MultiScala (`docs/AUTOMACAO.md`).
4. Revisar, commitar e lançar o branch `feat/integracao-cyancode` do MultiScala (o portal já está no ar).
5. Escolher uma licença para o código do portal (hoje `UNLICENSED`, ou seja, todos os direitos reservados).
6. Executar o actionlint e testar em Firefox/Safari.
7. Opcional: atualizar o README do MultiScala, que ainda diz "Versão atual: 1.0.2" na tag v1.1.0, e capturas da 1.1.0 (hoje as capturas são da 1.0.2, o que a página informa).

## 13. Limitações

- `robots.txt` só tem efeito na raiz de um domínio; num subdiretório do GitHub Pages ele é ignorado pelos buscadores.
- A pesquisa da documentação busca texto no navegador (sem índice semântico); funciona bem para dezenas de documentos.
- A contagem de downloads é a do GitHub por arquivo e não indica usuários únicos.
- O portal não lê as respostas do formulário (por definição: a curadoria é manual).

## 14. Endereço oficial do portal

**https://cyancodebr.github.io/** — repositório https://github.com/CyanCodeBR/CyanCodeBR.github.io. Publicado em 16/12/2026 pelo GitHub Actions.

## 15. Procedimentos

- **Cadastrar novos projetos:** `npm run novo-projeto -- Dono/Repo` gera o rascunho a partir do GitHub; campos `PREENCHER` bloqueiam validação e build até serem preenchidos (`docs/CADASTRO_DE_PROJETOS.md`). **Por outro agente de IA:** ele segue o `AGENTS.md` da raiz; prompt pronto em `docs/modelos/PROMPT_NOVO_PROJETO.md` (decisão D14).
- **Publicar novas versões:** de um software, basta publicar o release no GitHub (o portal se atualiza sozinho); do portal, ver `docs/MANUTENCAO.md` (changelog, versão em `package.json`, `npm run verify`, push).
- **Configurar o Google Forms:** `docs/GOOGLE_FORMS.md`.
- **Manutenção e recuperação:** `docs/MANUTENCAO.md` e `docs/AUTOMACAO.md`.
- **Publicação manual e retorno ao modo automático:** `docs/MANUTENCAO.md`, seção "Publicação manual".

## 16. Recomendações futuras

- Assinatura digital dos executáveis (reduz avisos do SmartScreen e reforça a confiança no download).
- Usar `versao.json` para um aviso de "nova versão disponível" iniciado pelo usuário no MultiScala.
- Domínio próprio (ex.: `cyancode.dev`) quando desejado: basta configurá-lo no Pages.
- Capturas automáticas a cada release (o Planner já suporta `--demo --captura`).
- Testes E2E também em Firefox e WebKit no CI.
