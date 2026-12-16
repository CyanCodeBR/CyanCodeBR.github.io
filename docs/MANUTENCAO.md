# Manutenção, publicação e recuperação

## Ambiente local

- Node.js **≥ 22.23** (recomendado 24, ver `.nvmrc`) e npm.
- `npm ci` → `npm run dev` (http://localhost:4321/).

| Comando | Função |
|---|---|
| `npm run sync` | Atualiza `data/` a partir do GitHub (opcional: `GITHUB_TOKEN` no ambiente). |
| `npm run validate` | Valida configurações, mídias, documentos e cache. |
| `npm run check` | Verificação de tipos (Astro + TypeScript). |
| `npm run lint` | ESLint. |
| `npm test` | Testes unitários (Vitest). |
| `npm run build` | Build de produção em `dist/`. |
| `npm run check-links [-- --externos]` | Links internos (e externos). |
| `npm run build:e2e && npm run test:e2e` | Build em `/CyanCode/` e testes Playwright (instale antes: `npx playwright install chromium`). |
| `npm run verify` | validate + check + lint + test + build + check-links. |
| `npm run brand` | Regenera logotipos e favicons. |

### Observações para Windows

- **Vitest:** rode a partir de um caminho com a letra da unidade em maiúscula (`D:\…`). Com `d:\…` o Vitest carrega dois módulos e falha com "failed to find the runner".
- **Git Bash:** variáveis como `BASE_PATH=/CyanCode/` são convertidas em caminhos do Windows. Use `MSYS_NO_PATHCONV=1` ou o PowerShell. O `npm run build:e2e` já define as variáveis internamente.

## Publicar uma nova versão de um software

1. No repositório do software, publique o release normalmente (tag `vX.Y.Z`, arquivo principal e, de preferência, o `.sha256`).
   - Versão de testes → marque **Pre-release** (aparece como "Experimental").
   - Rascunhos nunca aparecem no portal.
2. O portal se atualiza sozinho: imediatamente (se o disparo por release estiver configurado) ou em até 6 horas. Para forçar: *Actions → Publicar portal → Run workflow*.
3. Novas funcionalidades relevantes: atualize `funcionalidades`/`roadmap` em `projects/<slug>/project.yaml`.

## Publicar uma nova versão do portal

1. Faça as alterações e atualize o `CHANGELOG.md` (obrigatório) e a versão em `package.json` (SemVer).
2. `npm run verify` e os testes E2E.
3. Commit e push na `main` → CI + publicação automáticas. A versão aparece no rodapé ("Portal vX.Y.Z").

## Publicação manual (sem GitHub Actions)

Use somente quando o GitHub Actions estiver indisponível (por exemplo, conta bloqueada por cobrança, como ocorreu na conta pessoal em 16/12/2026). Nesse modo o Pages publica a branch `gh-pages` (*Settings → Pages → Source: Deploy from a branch → gh-pages / root*).

```bash
npm run sync                      # opcional: atualiza data/ com os releases (GITHUB_TOKEN opcional)
SITE_URL=https://cyancodebr.github.io BASE_PATH=/ npm run build
SITE_URL=https://cyancodebr.github.io BASE_PATH=/ npm run check-links
# copie dist/ para uma pasta vazia, crie .nojekyll, faça commit numa branch gh-pages e:
git push -f origin gh-pages
node scripts/verificar-publicado.ts https://cyancodebr.github.io/
```

No Git Bash do Windows, prefixe os comandos com `MSYS_NO_PATHCONV=1` para que `BASE_PATH` não vire caminho do Windows. Faça commit em `main` de `data/` atualizado também.

**Voltar ao modo automático:** resolvida a pendência no GitHub, mude *Settings → Pages → Source* para **GitHub Actions**, execute *Actions → Publicar portal → Run workflow*, confira o job `verificar-publicado` e apague a branch `gh-pages`.

## Recuperação

| Situação | Ação |
|---|---|
| Sincronização falhando | Veja o resumo da execução e `data/sync-status.json`. O portal continua com os últimos dados válidos. Causas comuns: repositório renomeado/privado, documento removido (`repo:` aponta para arquivo inexistente na tag), cota da API. |
| Dados incorretos publicados | Reverter o commit `chore(dados): …` e executar o workflow manualmente. |
| Build quebrado após editar cadastro | `npm run validate` mostra arquivo e campo. |
| Publicação quebrada | *Actions → Publicar portal*: reexecute a última execução bem-sucedida, ou reverta o commit problemático. O GitHub Pages mantém a versão anterior no ar até um deploy bem-sucedido. |
| SHA-256 divergente | O arquivo `.sha256` não confere com o asset: corrija o release no repositório do projeto. O portal não exibe hash nesse caso. |
| Token de dispatch expirado | Gere novo token (ver `docs/AUTOMACAO.md`) e atualize o segredo; nesse meio-tempo a atualização agendada continua. |
