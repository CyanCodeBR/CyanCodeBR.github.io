# Como cadastrar um novo projeto

Nenhuma página precisa ser criada: o portal gera catálogo, página do projeto, versões, histórico, documentação, feed e links de feedback a partir do cadastro.

## Passo a passo

1. **Copie o modelo:** duplique `projects/_modelo/` para `projects/<slug>/` (ex.: `projects/meu-app/`). O `slug` vira a URL (`/projetos/meu-app/`) e deve ser igual a `id`, `slug` e ao nome da pasta.
2. **Preencha `project.yaml`.** O modelo comenta cada campo. Regras importantes:
   - Descreva somente funcionalidades **já implementadas**.
   - `status`: `em-desenvolvimento`, `experimental`, `estavel`, `em-manutencao` ou `descontinuado`.
   - `repositorio.publico: true` somente se o repositório for público. Repositórios privados nunca são publicados.
   - `distribuicao.arquivoPrincipal`: padrões do arquivo que o usuário deve baixar, em ordem de prioridade. Checksums, `.pdb`, "symbols", "debug" e "source" nunca são escolhidos.
   - `documentacao[].fonte`: `repo:<caminho no repositório>` (sincronizado) ou `local:<caminho dentro da pasta do projeto>`.
   - `roadmap`: apenas itens escolhidos por você, sem datas.
   - `feedback.opcaoFormulario`: texto **idêntico** à opção do projeto no Google Forms (veja `docs/GOOGLE_FORMS.md`).
3. **Adicione a mídia** em `projects/<slug>/media/` (logotipo e capturas em PNG/JPG/WebP/SVG). O build otimiza as imagens automaticamente. Use dados fictícios nas capturas.
4. **Inclua o projeto no formulário:** adicione a opção no campo "Projeto relacionado" do Google Forms.
5. **Valide localmente:**
   ```bash
   npm run sync       # baixa versões e documentos do GitHub
   npm run validate   # confere cadastro, mídias e documentos
   npm run dev        # http://localhost:4321/
   ```
6. **Publique:** faça commit e push na branch `main`. O workflow "Publicar portal" sincroniza, gera e publica.
7. **(Opcional, recomendado) Atualização imediata a cada release:** copie `docs/modelos/notificar-cyancode.yml` para `.github/workflows/` do repositório do projeto, ajuste `PROJETO: <slug>` e configure o segredo `CYANCODE_DISPATCH_TOKEN` (veja `docs/AUTOMACAO.md`). Sem isso, o portal se atualiza a cada 6 horas.
8. **(Opcional) Links dentro do aplicativo:** siga `docs/INTEGRACAO_SOFTWARES.md`.

## Ocultar ou destacar

- `visivel: false` remove o projeto do catálogo e de todas as páginas.
- `destaque: true` coloca o projeto em "Projetos em destaque" na página inicial.

## Erros comuns na validação

| Mensagem | Causa |
|---|---|
| `slug: deve ser igual ao nome da pasta` | Pasta e `slug` diferentes. |
| `mídia não encontrada: media/...` | Caminho do logotipo/captura errado. |
| `fontes "repo:" exigem o campo repositorio` | Documento `repo:` sem `repositorio`. |
| `Unrecognized key` | Campo com nome errado (os esquemas não aceitam campos desconhecidos). |
| `SHA-256 divergente` | O `.sha256` publicado não confere com o arquivo no release: republique o release. |
