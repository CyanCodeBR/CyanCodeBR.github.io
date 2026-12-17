# Instruções para agentes de IA — portal CyanCode

Este repositório gera o portal **https://cyancodebr.github.io/** (Astro, site estático no GitHub Pages).
Interface e documentação em **português do Brasil**. Leia este arquivo inteiro antes de alterar qualquer coisa.

## Regras que valem sempre

1. **Não invente nada.** Funcionalidades, números, datas, requisitos, URLs e créditos vêm de fontes verificáveis: o código, o README, o CHANGELOG e os releases do projeto, ou o proprietário. Na dúvida, pergunte ao proprietário ou deixe de fora.
2. **Repositórios privados nunca entram no portal** sem autorização expressa do proprietário.
3. **Nunca grave tokens** em arquivos, no código do site ou em logs. A sincronização com o GitHub roda no GitHub Actions.
4. **Não publique direto.** Um push na `main` publica o site. Trabalhe num branch e abra um pull request; quem aprova e faz o merge é o proprietário. Commit, push e criação de PR só com autorização dele.
5. **Não desative verificações** nem remova testes para fazer algo passar. Se uma verificação não puder rodar, diga qual e por quê.
6. **Registre o que fez:** `CHANGELOG.md` (seção "Não lançado") e uma entrada em `docs/REGISTRO_IA.md` (data, agente, escopo, ações externas).
7. **Ambiente:** Node.js ≥ 22.23.4 (`.nvmrc`). No Windows/Git Bash, prefixe variáveis com caminho (`BASE_PATH=/x/`) com `MSYS_NO_PATHCONV=1`.

## Cadastrar um projeto novo

O portal gera sozinho todas as páginas do projeto (catálogo, apresentação, downloads com SHA-256, versões, histórico, documentação, novidades, feedback) a partir de **um arquivo**: `projects/<slug>/project.yaml`. Não crie páginas.

### 1. Confira os pré-requisitos

- O repositório do projeto é **público** no GitHub. Se for privado, pare e pergunte ao proprietário.
- Se o projeto distribui arquivos, eles estão anexados a um **release publicado** (não rascunho), de preferência com um `.sha256` ao lado.

### 2. Gere o rascunho a partir do GitHub

```bash
npm ci
npm run novo-projeto -- Dono/Repositorio            # opções: --slug meu-app  --nome "Meu App"
```

O script lê do GitHub o nome, a licença, os releases, o padrão do arquivo de download, o README e o CHANGELOG, e grava `projects/<slug>/project.yaml`. Tudo o que ele não consegue saber sai como **`PREENCHER: …`**. **Enquanto existir um `PREENCHER`, a validação e o build recusam o cadastro**, então um rascunho nunca vai ao ar por engano. O script não sobrescreve cadastros existentes.

### 3. Preencha os campos pendentes com informação verificada

| Campo | Fonte |
|---|---|
| `resumo`, `descricao`, `finalidade`, `publicoAlvo` | README e o próprio software; em português; sem marketing vazio |
| `categoria` | Escolha curta e consistente com as já usadas no catálogo |
| `funcionalidades` | **Só o que já está implementado** (confira no código ou no CHANGELOG) |
| `distribuicao` | Requisitos e passos de instalação reais (README / notas do release). Confira o padrão `arquivoPrincipal` sugerido |
| `status` | Sugerido pelos releases; confirme com o proprietário se houver dúvida |
| `cores.primaria` | Cor da identidade do projeto (do logotipo ou do código da interface) |
| `documentacao` | `repo:<caminho>` publica um documento do repositório, lido na tag do último release estável; `local:<caminho>` publica um arquivo em `projects/<slug>/` |
| `roadmap` | **Somente itens aprovados pelo proprietário. Nunca coloque datas.** Na dúvida, deixe `[]` |
| `aviso` | Use para alertas reais (ex.: migração de banco, executável sem assinatura) |

Referência de todos os campos: `projects/_modelo/project.yaml`. Exemplo completo e real: `projects/multiscala/project.yaml`.

### 4. Mídia (opcional, recomendada)

- Logotipo: copie do repositório do projeto para `projects/<slug>/media/` e declare em `midia.logo` e `midia.logoAlt`. Sem logotipo, o portal mostra a inicial do nome.
- Capturas de tela: tire do **software real**, com **dados fictícios**. Recorte qualquer dado pessoal (nome de usuário, caminhos com o nome do usuário, e-mails). Declare em `midia.capturas` com legenda e, em `midia.observacaoCapturas`, a versão de origem.

### 5. Formulário de feedback

O campo `feedback.opcaoFormulario` precisa existir, com o texto exato, como opção da pergunta "Projeto relacionado" no Google Forms. Só o proprietário edita o formulário: peça que ele adicione a opção e depois confira:

```bash
npm run conferir-formulario
```

### 6. Valide e teste

```bash
npm run sync        # baixa releases e documentos do GitHub para data/ (GITHUB_TOKEN opcional)
npm run validate    # cadastro, mídias, documentos, SHA-256
npm run verify      # validate + tipos + lint + testes unitários + build + links internos
npm run build:e2e && npm run test:e2e   # acessibilidade e páginas (requer: npx playwright install chromium)
npm run dev         # revise visualmente em http://localhost:4321/projetos/<slug>/
```

Inclua `data/github/<slug>.json` e `data/remote/<slug>/` gerados pelo `sync` no commit.

### 7. Entregue

Branch `projeto/<slug>`, `CHANGELOG.md` + `docs/REGISTRO_IA.md` atualizados, pull request usando o checklist do modelo. Depois do merge, o workflow "Publicar portal" publica e confere o site.

### 8. No repositório do projeto (com autorização do proprietário)

- **Atualização imediata a cada release:** copie `docs/modelos/notificar-cyancode.yml` para `.github/workflows/` do projeto, ajuste `PROJETO: <slug>`, e peça ao proprietário para criar o segredo `CYANCODE_DISPATCH_TOKEN` (`docs/AUTOMACAO.md`). Sem isso, o portal se atualiza a cada 6 horas.
- **Instruções para os próximos agentes do projeto:** acrescente ao `AGENTS.md` do projeto o trecho de `docs/modelos/AGENTS-projeto.md`.
- **Links dentro do aplicativo** (opcional): `docs/INTEGRACAO_SOFTWARES.md`. Nunca altere regras de negócio, e o aplicativo deve continuar funcionando sem internet.

## Outras tarefas comuns

- Mudar textos institucionais: `site.config.yaml` e `src/pages/`.
- Formulário: `docs/GOOGLE_FORMS.md`. Automação: `docs/AUTOMACAO.md`. Manutenção e recuperação: `docs/MANUTENCAO.md`. Arquitetura e decisões: `docs/ARQUITETURA.md`, `docs/DECISOES.md`.
