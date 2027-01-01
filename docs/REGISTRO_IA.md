# Registro de alterações realizadas por agentes de IA

Cada entrada informa o agente, a data, o escopo e o que foi verificado. Alterações de IA seguem as mesmas regras do projeto: changelog atualizado, testes executados e nada apresentado como concluído sem verificação.

## 16/12/2026 — Claude Code (Claude Opus 5.5) — construção inicial do portal (v0.1.0)

**Escopo no repositório do portal (`CyanCode`, novo, local):** todo o conteúdo inicial — configuração, código-fonte, identidade visual, cadastro do MultiScala, scripts, testes, workflows e documentação. Detalhes em `CYANCODE_RELATORIO_TECNICO.md`.

**Escopo no repositório do MultiScala:** somente no worktree `D:\DOC\MultScala-cyancode`, branch local `feat/integracao-cyancode` (criado a partir de `reconstrucao-motor` em `1dc0b9e`), sem commit e sem push:
- `src/MultiScala.Planner/CyanCodeLinks.cs` (novo) — links do portal e abertura do navegador.
- `src/MultiScala.Planner/MainForm.cs` — uma linha: menu "Portal CyanCode" na barra de status.
- `CHANGELOG.md` — seção "Não lançado".
Nenhuma regra de negócio, motor, validador, banco ou empacotamento foi alterado. A árvore principal `D:\DOC\MultScala` não foi modificada.

**Ações externas (construção):** apenas leitura (API pública do GitHub, downloads de pacotes npm e do Node.js portátil, conferidos por SHA-256).

**Ações externas (publicação, autorizadas pelo proprietário em 16/12/2026):** criado o repositório público `SrLuther/CyanCode`; push da `main`; Pages ativado. Os workflows não rodaram (conta bloqueada por cobrança no GitHub Actions), então o site gerado localmente foi enviado à branch `gh-pages` e a fonte do Pages foi mudada para essa branch. Nenhum release criado; MultiScala não alterado no GitHub. Em seguida, a pedido do proprietário, o repositório foi transferido para a organização `CyanCodeBR` (criada por ele) com o nome `CyanCodeBR.github.io`, e o endereço passou a ser `https://cyancodebr.github.io/`. No worktree do MultiScala, o endereço em `CyanCodeLinks.cs` e no `CHANGELOG.md` foi atualizado. Na organização o Actions funcionou: a fonte do Pages voltou para "GitHub Actions", o workflow "Publicar portal" publicou e verificou o site, e a branch `gh-pages` foi apagada. Depois, o proprietário criou o formulário com o script `docs/modelos/criar-formulario.gs` (escrito pelo agente, executado por ele na própria conta Google) e o agente preencheu `site.config.yaml`. Credencial usada: a do Git Credential Manager da máquina, sem gravá-la em arquivo.

**Arquivos locais fora dos repositórios:** Node.js 24 portátil e capturas temporárias apenas na pasta temporária da sessão. A execução do MultiScala para capturas usou banco temporário com `--demo` (pode ter gravado um arquivo de log em `%LOCALAPPDATA%\MultiScala\`).

**Verificações:** ver seção "Resultados dos testes" do relatório técnico.

## 16/12/2026 — Claude Code (Claude Opus 5.5) — mecanismo de cadastro de projetos por agentes

**Escopo:** `AGENTS.md`, `CLAUDE.md`, `scripts/novo-projeto.ts`, `src/lib/novo-projeto.ts`, `scripts/conferir-formulario.ts`, trava `PREENCHER` em `src/lib/catalog.ts`, `tests/unit/novo-projeto.test.ts`, `.github/pull_request_template.md`, `docs/modelos/{PROMPT_NOVO_PROJETO,AGENTS-projeto}.md`, conferência do formulário em `links-externos.yml`, documentação (CADASTRO_DE_PROJETOS, DECISOES D14, README, CHANGELOG).
**Ações externas:** leitura da API pública do GitHub (teste do gerador com `SrLuther/MultiScala`; rascunho de teste apagado) e da página pública do formulário.

## 01/01/2027 — Claude Code (Claude Sonnet 5.6) — cadastro do projeto Simão

**Escopo:** `projects/simao/` (cadastro e logotipo (`assets/gato.png` do repositório, centralizado num quadro 3:2 para não ser cortado)), `data/` gerado pela sincronização, `CHANGELOG.md` e este registro. Texto baseado no branch `main` do Simão (0.6.0). Sem release, sem download e sem capturas de tela. Ajustado o teste E2E do catálogo, que fixava um único projeto.
**Ações externas:** leitura da API pública do GitHub. Publicação autorizada pelo proprietário em 01/01/2027: commit, push do branch `projeto/simao` e merge na `main`.

## 01/01/2027 — Claude Code (Claude Sonnet 5.6) — Simão 0.7.0

**Escopo:** `projects/simao/project.yaml` (status experimental, download, funcionalidades, aviso) e `data/` da sincronização.
**Ações externas, autorizadas pelo proprietário:** no repositório do Simão, push da `main`, marca e pré-lançamento `v0.7.0` com ZIP e SHA-256 (credencial do Git Credential Manager, sem gravá-la em arquivo); neste, push do branch e merge na `main`.
