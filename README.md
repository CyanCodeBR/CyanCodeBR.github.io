<p align="center">
  <img src="public/brand/cyancode-principal-escuro.svg" alt="CyanCode — Transformando ideias em código." width="320">
</p>

# CyanCode

**Transformando ideias em código.**

Portal oficial dos projetos de software CyanCode: catálogo, downloads com verificação SHA-256, documentação, novidades, roadmap e Central de Sugestões — gerado como site estático e publicado no GitHub Pages, sem servidor próprio.

Primeiro projeto integrado: [MultiScala](https://github.com/SrLuther/MultiScala).

## Como funciona

- Cada projeto é um arquivo `projects/<slug>/project.yaml` (+ mídias). Nenhuma página é escrita à mão.
- O GitHub Actions consulta a API do GitHub (versões, downloads, changelog, documentos), grava o cache em `data/` e publica o portal.
- Atualização manual, a cada 6 horas e a cada novo release dos projetos. Se a sincronização falhar, os últimos dados válidos continuam no ar.

## Início rápido

Requer Node.js ≥ 22.23 (recomendado 24).

```bash
npm ci
npm run sync      # opcional: atualiza data/ a partir do GitHub
npm run dev       # http://localhost:4321/
npm run verify    # validação, tipos, lint, testes, build e links
```

Testes de ponta a ponta: `npx playwright install chromium && npm run build:e2e && npm run test:e2e`.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Camadas, rotas, dados, segurança. |
| [docs/DECISOES.md](docs/DECISOES.md) | Histórico de decisões técnicas. |
| [AGENTS.md](AGENTS.md) | Instruções para agentes de IA, incluindo o cadastro de projetos novos. Prompt pronto em [docs/modelos/PROMPT_NOVO_PROJETO.md](docs/modelos/PROMPT_NOVO_PROJETO.md). |
| [docs/CADASTRO_DE_PROJETOS.md](docs/CADASTRO_DE_PROJETOS.md) | Como adicionar um projeto (`npm run novo-projeto -- Dono/Repo`; modelo em `projects/_modelo/`). |
| [docs/AUTOMACAO.md](docs/AUTOMACAO.md) | Workflows, disparo por release, GitHub Pages. |
| [docs/GOOGLE_FORMS.md](docs/GOOGLE_FORMS.md) | Configuração da Central de Sugestões e Feedback. |
| [docs/INTEGRACAO_SOFTWARES.md](docs/INTEGRACAO_SOFTWARES.md) | Padrão de links dentro dos aplicativos. |
| [docs/IDENTIDADE_VISUAL.md](docs/IDENTIDADE_VISUAL.md) | Logotipo, paleta, tipografia. |
| [docs/MANUTENCAO.md](docs/MANUTENCAO.md) | Comandos, publicação de versões, recuperação. |
| [docs/REGISTRO_IA.md](docs/REGISTRO_IA.md) | Registro das alterações feitas por agentes de IA. |
| [CYANCODE_RELATORIO_TECNICO.md](CYANCODE_RELATORIO_TECNICO.md) | Relatório técnico da construção. |

## Estrutura

```
projects/<slug>/       cadastro, mídias e documentos locais de cada projeto (_modelo = modelo)
site.config.yaml       configuração central (nome, slogan, GitHub, formulário de feedback)
data/                  cache gerado pela sincronização (não editar à mão)
src/lib/               esquemas, regras de release, sincronização, Markdown, catálogo
src/pages/             rotas do portal          src/components/  componentes
scripts/               sync, validate, check-links, brand, verificação do site publicado
tests/unit/            Vitest                   tests/e2e/       Playwright + axe
.github/workflows/     CI, publicação, links externos
docs/                  documentação técnica e modelos
```

## Privacidade

Sem cadastro, publicidade ou rastreamento próprio; fontes servidas localmente. Detalhes na página `/privacidade/` do portal.

---

Desenvolvido por **Luciano Santos Costa** · [github.com/SrLuther](https://github.com/SrLuther)
