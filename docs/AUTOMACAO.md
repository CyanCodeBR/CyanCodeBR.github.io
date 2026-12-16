# Automação (GitHub Actions)

| Workflow | Quando roda | O que faz |
|---|---|---|
| `ci.yml` | push na `main`, pull requests, manual | `npm audit`, validação, `astro check`, lint, testes unitários, build em subdiretório, links internos, testes E2E (responsividade, acessibilidade, interações). |
| `publicar.yml` | manual, **a cada 6 h**, `repository_dispatch` (`release-publicado`), push na `main` | Sincroniza com o GitHub → valida → testes → commit dos dados (se mudaram) → build → links → publica no Pages → confere o site publicado. |
| `links-externos.yml` | segundas-feiras, manual | Confere links externos, inclusive os downloads no GitHub Releases. |
| `dependabot.yml` | semanal | PRs de atualização de dependências npm e de actions. |

## Os três mecanismos de atualização

1. **Manual:** *Actions → Publicar portal → Run workflow*.
2. **Agendado:** `cron: '17 */6 * * *'` (UTC), sem nenhuma configuração extra.
3. **Por release:** o repositório do projeto envia `repository_dispatch` ao publicar/editar/remover um release.

### Configurar o disparo por release (uma vez por projeto)

1. Crie um token *fine-grained* em **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**:
   - *Repository access:* **Only select repositories** → somente o repositório do portal (`CyanCode`).
   - *Permissions → Repository permissions → Contents:* **Read and write** (exigido pelo GitHub para `repository_dispatch`).
   - Defina uma validade e anote a data para renovar.
2. No repositório do **projeto** (ex.: `MultiScala`): *Settings → Secrets and variables → Actions → New repository secret* → `CYANCODE_DISPATCH_TOKEN`.
3. Copie `docs/modelos/notificar-cyancode.yml` para `.github/workflows/` do projeto e ajuste `PROJETO` e `PORTAL`.

Sem o segredo, o workflow do projeto apenas registra um aviso e termina com sucesso; o portal se atualiza no próximo ciclo agendado.

## Ativar o GitHub Pages (uma vez)

*Settings → Pages → Build and deployment → Source:* **GitHub Actions**. Para domínio próprio, configure-o na mesma tela; o build seguinte usa o novo endereço automaticamente.

> **Estado em 16/12/2026:** o Actions está bloqueado na conta por pendência de cobrança e o Pages está temporariamente em "Deploy from a branch" (`gh-pages`). Veja "Publicação manual" em `docs/MANUTENCAO.md` e como voltar ao modo automático.

## Garantias

- **Falha de sincronização não derruba o portal:** o passo `npm run sync` nunca falha o job; dados anteriores são mantidos e o erro aparece no resumo da execução e em `data/sync-status.json`.
- **Cota da API:** usa o `GITHUB_TOKEN` do próprio workflow (limite maior que o anônimo); interrompe a sincronização se restarem menos de 5 requisições.
- **Sem commits vazios:** `scripts/dados-mudaram.ts` ignora mudanças só de horário.
- **Sem laços:** commits feitos com `GITHUB_TOKEN` não disparam novos workflows.
- **Permissões mínimas:** `contents: read` por padrão; `contents: write` só no job que grava `data/`; `pages: write` e `id-token: write` só no job de publicação.
