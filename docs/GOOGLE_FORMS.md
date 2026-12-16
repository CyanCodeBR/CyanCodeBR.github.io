# Configurar a Central de Sugestões e Feedback (Google Forms)

O portal já está preparado. Enquanto `feedback.url` estiver vazio em `site.config.yaml`, todos os botões aparecem como **"em configuração"** e nenhum link de formulário é exibido.

## Atalho: criar tudo com um script

Cole `docs/modelos/criar-formulario.gs` em <https://script.google.com> (novo projeto), execute `criarFormulario` e autorize. O script cria o formulário e a planilha de respostas e escreve no registro de execução o bloco pronto para `site.config.yaml`, já com os identificadores dos campos. Depois disso, pule para a seção 3 e confira as configurações da seção 1 no formulário criado.

## 1. Criar o formulário

1. Acesse <https://forms.google.com> com a conta que vai administrar as respostas e crie um formulário em branco.
2. Título: **Central de Sugestões e Feedback — CyanCode**.
3. Em **Configurações → Respostas**:
   - **Coletar endereços de e-mail:** *Não coletar*.
   - **Exigir login / Limitar a 1 resposta:** desativado (o envio deve ser anônimo, sem conta Google).
   - Desative "Permitir que os participantes editem respostas".
4. Crie as perguntas, **nesta ordem e com estes tipos**:

| Pergunta | Tipo | Obrigatória | Opções |
|---|---|---|---|
| Projeto relacionado | Lista suspensa | Sim | `MultiScala`, `Geral` (uma opção por projeto, com o texto exato de `feedback.opcaoFormulario`) |
| Categoria da contribuição | Múltipla escolha | Sim | Sugestão de funcionalidade · Melhoria · Relato de erro · Crítica · Opinião · Outros |
| Título | Resposta curta | Sim | — |
| Descrição detalhada | Parágrafo | Sim | — |
| Versão utilizada | Resposta curta | Não | — |

   Sugestão de descrição do formulário: *"Envio anônimo. Não inclua dados pessoais seus ou de terceiros. As contribuições são lidas pelo desenvolvedor e não são publicadas automaticamente."*

5. Em **Respostas → Vincular ao Planilhas**, crie a planilha "Central de Sugestões — respostas" (Google Sheets) para administrar as contribuições.

## 2. Descobrir os identificadores dos campos (links pré-preenchidos)

1. No formulário: menu **⋮ → Gerar link pré-preenchido** (*Get pre-filled link*).
2. Selecione `MultiScala` em "Projeto relacionado" e digite `1.0.0` em "Versão utilizada". Clique em **Gerar link** e copie.
3. O link terá o formato:
   ```
   https://docs.google.com/forms/d/e/<ID>/viewform?usp=pp_url&entry.111111111=MultiScala&entry.222222222=1.0.0
   ```
   - `entry.111111111` é o campo **projeto**; `entry.222222222` é o campo **versão**.

## 3. Configurar o portal

Edite `site.config.yaml`:

```yaml
feedback:
  url: "https://docs.google.com/forms/d/e/<ID>/viewform"
  campos:
    projeto: "entry.111111111"
    versao: "entry.222222222"
```

Depois: `npm run validate`, commit e push. O workflow publica a mudança. A validação rejeita URLs que não sejam `https://docs.google.com/forms/...` e ids fora do formato `entry.<número>`.

## 4. Conferir

- `/feedback/` deixa de mostrar "em configuração".
- Na página de um projeto, "Enviar sugestão ou feedback" abre o formulário com o projeto (e a versão estável) já preenchidos.
- `/feedback/multiscala/?versao=1.1.0` redireciona para o formulário pré-preenchido — é o endereço usado dentro do aplicativo.

## Novo projeto

Adicione a opção correspondente no campo "Projeto relacionado" com o mesmo texto de `feedback.opcaoFormulario` do cadastro.
