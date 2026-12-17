# Registro de decisões técnicas

Formato: contexto → decisão → consequências. Datas no fuso de Brasília.

## D01 — Astro + TypeScript para geração estática (16/12/2026)
**Contexto:** GitHub Pages só serve arquivos estáticos; o portal precisa de páginas geradas a partir de dados (projetos, releases, Markdown).
**Decisão:** Astro 7 com TypeScript estrito. Páginas `.astro` sem framework de interface; JavaScript só onde há interação (tema, menu, filtros, galeria, pesquisa).
**Consequências:** HTML leve e acessível sem JS; otimização de imagens embutida (WebP, dimensões explícitas). Exige Node ≥ 22.23 (o CI usa Node 24 via `.nvmrc`).

## D02 — Cadastro em YAML validado por Zod (16/12/2026)
**Decisão:** um `projects/<slug>/project.yaml` por projeto + `site.config.yaml`; esquemas estritos (`strictObject`) em `src/lib/schema.ts`.
**Consequências:** campos desconhecidos ou inválidos interrompem o build com o caminho do campo; novo projeto não exige código. O modelo `projects/_modelo/` é testado contra o esquema.

## D03 — Sincronização nas Actions com cache versionado (16/12/2026)
**Contexto:** a API do GitHub tem limites; o portal não pode depender dela em tempo real nem expor token.
**Decisão:** `npm run sync` roda no Actions (com `GITHUB_TOKEN`), grava `data/` e o workflow faz commit somente quando há mudança real (ignorando carimbos de horário).
**Consequências:** o portal sempre tem os últimos dados válidos; histórico auditável dos dados; nenhuma chamada à API no navegador.

## D04 — Documentação lida na tag do último release estável (16/12/2026)
**Contexto:** no MultiScala o branch padrão (`master`) ainda está na versão 0.4.0; a 1.x vive em `reconstrucao-motor` e nas tags.
**Decisão:** `repositorio.refDocumentacao` com padrão `ultima-estavel`.
**Consequências:** documentação e changelog coerentes com o download oferecido. Configurável por projeto.

## D05 — Escolha do arquivo principal por padrões + lista de exclusão (16/12/2026)
**Decisão:** padrões glob em ordem de prioridade (`distribuicao.arquivoPrincipal`) e exclusão fixa de checksums, assinaturas, símbolos de depuração e arquivos de código-fonte.
**Consequências:** o botão principal nunca aponta para `.sha256`, `.pdb` ou "source". Rascunhos são descartados; pré-releases viram "experimental" e só aparecem se forem mais novas que a estável.

## D06 — SHA-256 com dupla conferência (16/12/2026)
**Decisão:** usar o `digest` que o GitHub calcula para cada asset e o arquivo `.sha256` publicado; se ambos existirem e divergirem, nenhum hash é exibido, a página alerta e `npm run validate` falha.

## D07 — Google Forms com redirecionamento estável (16/12/2026)
**Decisão:** URL e ids de campos em `site.config.yaml`; os aplicativos usam `/feedback/<slug>/?versao=x`, que redireciona para o link pré-preenchido.
**Consequências:** trocar de formulário não exige nova versão dos aplicativos. Sem URL configurada, a interface mostra "em configuração" e nenhum link funcional falso.

## D08 — Fontes servidas localmente (16/12/2026)
**Decisão:** Ubuntu via `@fontsource/ubuntu` (somente subconjunto latino, pesos 400/500/700).
**Consequências:** nenhuma requisição a serviços de fontes de terceiros (privacidade e desempenho).

## D09 — Logotipo gerado por script (16/12/2026)
**Decisão:** `scripts/build-brand.ts` gera SVGs (texto convertido em contornos com opentype.js) e PNGs (sharp) de todas as variantes a partir de uma definição.
**Consequências:** identidade reprodutível; mudar uma cor regenera todas as versões com `npm run brand`.

## D10 — Override de `css-what` (16/12/2026)
**Contexto:** `npm audit` apontou vulnerabilidades moderadas em `css-what` ≤ 8.0.0, dependência de `svgo` (usado pelo Astro só em tempo de build).
**Decisão:** `overrides: { "css-what": "^8.1.0" }` no `package.json`. Build e testes passaram com a versão corrigida.
**Revisar:** remover o override quando o Astro/svgo trouxer a versão corrigida.

## D11 — Acessibilidade verificada no navegador (axe) em vez de lint JSX (16/12/2026)
**Contexto:** `eslint-plugin-jsx-a11y` não suporta ESLint 10.
**Decisão:** não rebaixar o ESLint; verificar WCAG 2.1 A/AA com axe-core sobre as páginas renderizadas, nos dois temas e em desktop/celular (Playwright).

## D12 — Capturas do MultiScala com dados fictícios (16/12/2026)
**Decisão:** gerar as capturas com o executável **publicado** da 1.0.2, banco temporário e `--demo`; a barra de status (que mostra o caminho do banco no computador) foi recortada.
**Consequências:** imagens reais da interface, sem dados de pessoas nem do computador do desenvolvedor.

## D13 — Integração no MultiScala em branch separado (16/12/2026)
**Contexto:** havia trabalho em andamento no repositório do MultiScala; o portal ainda não estava publicado.
**Decisão:** implementar o menu "Portal CyanCode" num worktree/branch local `feat/integracao-cyancode`, sem push nem release, com entrada "Não lançado" no CHANGELOG.
**Consequências:** nenhuma interferência no trabalho existente; a mudança deve ser lançada só depois de o portal estar no ar no endereço configurado.

## D14 — Cadastro de projetos novos por qualquer agente (16/12/2026)
**Contexto:** projetos futuros devem entrar no portal como o MultiScala, inclusive por outros agentes de IA, sem inventar informações.
**Decisão:** (1) `AGENTS.md` na raiz, formato lido pela maioria dos agentes, com `CLAUDE.md` importando-o; (2) `npm run novo-projeto` gera o rascunho com o que o GitHub informa e marca o resto com `PREENCHER`; (3) `carregarConfigsProjetos` recusa qualquer cadastro com essa marca, o que bloqueia validação e build, e não só um aviso; (4) `npm run conferir-formulario` confere a opção do projeto no Google Forms, também na verificação semanal; (5) entrega por pull request com checklist, porque push na `main` publica.
**Consequências:** um rascunho incompleto nunca é publicado; o trabalho de pesquisa fica explícito em cada campo pendente. Editar o Google Forms continua sendo tarefa do proprietário.
