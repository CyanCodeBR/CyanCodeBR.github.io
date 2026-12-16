# Arquitetura do portal CyanCode

## Visão geral

O CyanCode é um **site estático** gerado pelo [Astro](https://astro.build) e hospedado no **GitHub Pages**. Não há servidor próprio nem banco de dados: toda informação dinâmica (versões, downloads, changelogs, documentação) é obtida da API do GitHub **durante a execução do GitHub Actions** e gravada como arquivos de cache versionados em `data/`. O build lê esses arquivos e gera HTML puro.

```
   Repositórios dos projetos (GitHub)                     Portal (este repositório)
 ┌───────────────────────────────┐   release publicado  ┌──────────────────────────────────────────┐
 │ SrLuther/MultiScala            │ ─repository_dispatch─▶│ .github/workflows/publicar.yml            │
 │  • Releases + assets (.zip)    │                      │  1. npm run sync  (API do GitHub)         │
 │  • README / CHANGELOG / docs   │ ◀──── API (leitura) ─│      └─ data/github/<slug>.json           │
 └───────────────────────────────┘                      │      └─ data/remote/<slug>/*.md           │
                                                        │      └─ data/sync-status.json            │
   projects/<slug>/project.yaml  ──────────────────────▶│  2. validate + testes                     │
   projects/<slug>/media/*                              │  3. astro build  → dist/                  │
   site.config.yaml                                     │  4. check-links                           │
                                                        │  5. deploy → GitHub Pages                 │
                                                        │  6. verificar-publicado                   │
                                                        └──────────────────────────────────────────┘
```

## Camadas

| Camada | Arquivos | Responsabilidade |
|---|---|---|
| Configuração | `site.config.yaml`, `projects/<slug>/project.yaml` | Dados editoriais, curados pelo administrador. |
| Esquemas | `src/lib/schema.ts` | Validação (Zod) de configurações e caches. Erro = build interrompido com mensagem clara. |
| Regras de release | `src/lib/releases.ts` | Funções puras: estável × experimental, rascunhos, arquivo principal, SHA-256, downloads. |
| Sincronização | `src/lib/sync.ts`, `scripts/sync-github.ts` | Consulta a API, grava o cache de forma atômica, preserva o último dado válido em caso de falha. |
| Catálogo | `src/lib/catalog.ts` | Junta configuração + cache em um modelo `Projeto` usado pelas páginas. |
| Markdown | `src/lib/markdown.ts`, `src/lib/docs.ts` | Renderização segura (sanitização), reescrita de links, avisos, índice. |
| Interface | `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/` | Páginas estáticas, componentes reutilizáveis, tema claro/escuro. |
| Qualidade | `tests/unit/`, `tests/e2e/`, `scripts/check-links.ts`, `scripts/validate.ts` | Testes unitários, ponta a ponta, acessibilidade, links. |
| Automação | `.github/workflows/` | CI, publicação, verificação semanal de links externos. |

## Rotas

| Rota | Conteúdo |
|---|---|
| `/` | Início: identidade, apresentação, indicadores, destaques, últimas atualizações, downloads rápidos, convite. |
| `/projetos/` | Catálogo com pesquisa e filtros por categoria e situação. |
| `/projetos/<slug>/` | Página do projeto (modelo único): apresentação, galeria, downloads, histórico, documentação e suporte. |
| `/projetos/<slug>/versoes/` | Todas as versões, arquivos, SHA-256 e notas de lançamento. |
| `/projetos/<slug>/historico/` | Roadmap e changelog completo. |
| `/projetos/<slug>/documentacao/` e `/<doc>/` | Índice e páginas de documentação. |
| `/projetos/<slug>/versao.json` | Dados estáveis para os aplicativos (versão atual e links oficiais). |
| `/downloads/` | Downloads de todos os projetos e instruções de verificação de integridade. |
| `/documentacao/` | Central de ajuda com pesquisa. |
| `/novidades/` e `/novidades/feed.xml` | Linha do tempo de lançamentos e feed RSS. |
| `/feedback/` e `/feedback/<slug>/` | Central de Sugestões; a segunda é o endereço estável usado pelos aplicativos. |
| `/sobre/`, `/privacidade/`, `404` | Institucional, privacidade, erro personalizado. |
| `/sitemap-index.xml`, `/robots.txt` | SEO. |

## Endereço e subdiretório

Nada é fixo no código. `astro.config.mjs` lê `SITE_URL` e `BASE_PATH`; no GitHub Actions eles vêm de `actions/configure-pages`. Todos os links internos passam por `url()`/`rotas` (`src/lib/url.ts`). Os testes E2E rodam num build em `/CyanCode/` e verificam que todo link interno respeita o subdiretório. Para um domínio próprio, basta configurá-lo no GitHub Pages: o próximo build passa a usá-lo automaticamente.

> `robots.txt` só é lido pelos buscadores na raiz do domínio. Num subdiretório (`usuario.github.io/repositorio/`) ele é gerado mas ignorado. O endereço oficial, `https://cyancodebr.github.io/`, é raiz de domínio, então o `robots.txt` vale.

## Dados e falhas

- `data/github/<slug>.json`: cache validado por esquema (versão, releases, repositório, referência dos documentos).
- `data/remote/<slug>/`: Markdown baixado do repositório, na **tag do último release estável** (padrão), para que a documentação corresponda ao que é baixado.
- `data/sync-status.json`: última execução, sucesso/erro por projeto e data do último sucesso.
- Falha de rede, cota, 404, JSON inválido, repositório privado: o projeto afetado mantém os arquivos anteriores intactos; o portal é publicado com eles; o erro aparece no resumo da execução.

## Segurança

- Nenhum token no frontend. O `GITHUB_TOKEN` existe apenas no ambiente do Actions e nunca é gravado (teste dedicado).
- Repositórios privados ou marcados `publico: false` nunca são consultados/publicados.
- Markdown externo é sanitizado com `rehype-sanitize` (esquema do GitHub): sem scripts, eventos, iframes ou `javascript:`; ids arbitrários removidos.
- Workflows com permissões mínimas (`contents: read` por padrão), sem interpolação de dados do evento dentro de scripts.
- Downloads: SHA-256 conferido entre o digest do GitHub e o arquivo `.sha256` publicado; divergência bloqueia a exibição do hash e falha a validação.
