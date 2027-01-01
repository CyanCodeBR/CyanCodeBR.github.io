# Registro de alterações

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões seguem [SemVer](https://semver.org/lang/pt-BR/). A versão do portal fica em `package.json` e aparece no rodapé.

## [Não lançado]

### Adicionado
- Simão 0.7.0 (experimental): download, novas funcionalidades e requisitos.
- Projeto Simão cadastrado no catálogo (em desenvolvimento, sem download).
- Central de Sugestões e Feedback ativa: formulário do Google Forms configurado em `site.config.yaml`, com projeto e versão pré-preenchidos.
- `docs/modelos/criar-formulario.gs`: script do Google Apps Script que cria o formulário e a planilha de respostas.
- Cadastro de projetos novos por agentes de IA: `AGENTS.md` (e `CLAUDE.md`), `npm run novo-projeto -- Dono/Repo` (rascunho a partir do GitHub), bloqueio de cadastros com campos `PREENCHER` na validação e no build, `npm run conferir-formulario`, prompt pronto (`docs/modelos/PROMPT_NOVO_PROJETO.md`), trecho para o `AGENTS.md` dos projetos e modelo de pull request.

### Alterado
- Endereço oficial: https://cyancodebr.github.io/ (repositório `CyanCodeBR/CyanCodeBR.github.io`).

## [0.1.0] - 2026-12-16

Primeira versão do portal.

### Adicionado
- Portal estático em Astro 7 + TypeScript: Início, Projetos (pesquisa e filtros), página por projeto (apresentação, galeria com ampliação, downloads, histórico, roadmap, documentação e suporte), Versões, Histórico, Documentação (com pesquisa), Downloads (com guia de verificação SHA-256), Novidades (com feed RSS), Sugestões e feedback, Sobre, Privacidade e 404.
- Identidade visual: símbolo de dois "C" concêntricos com cursor de texto; versões principal, horizontal, símbolo, monocromáticas, claro/escuro em SVG e PNG; favicons e imagem Open Graph gerados por `npm run brand`.
- Tema claro/escuro com detecção da preferência do sistema, alternância manual e persistência; respeito a movimento reduzido.
- Cadastro de projetos em YAML com validação estrita no build e modelo documentado (`projects/_modelo/`).
- Sincronização com o GitHub: releases estáveis/experimentais (rascunhos excluídos), arquivo principal por padrões, SHA-256 com dupla conferência, contadores de downloads, changelog e documentos lidos na tag do último release estável; cache em `data/` com preservação dos últimos dados válidos.
- Endereço estável `/feedback/<slug>/` e dados `/projetos/<slug>/versao.json` para os aplicativos.
- Integração com Google Forms preparada (desativada até a configuração do formulário).
- Workflows: CI, publicação (manual, a cada 6 h, por `repository_dispatch`, por push), links externos semanais, Dependabot; verificação do site publicado.
- MultiScala como primeiro projeto, com capturas reais da versão 1.0.2 em dados fictícios.
- Testes: 67 unitários (regras de release, Markdown/sanitização, configuração, sincronização com falhas de API, workflows) e 102 E2E (acessibilidade WCAG 2.1 AA nos dois temas, responsividade, teclado, menu, filtros, galeria, downloads, subdiretório).
