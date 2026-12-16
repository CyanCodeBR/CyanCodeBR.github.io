/**
 * Cria a "Central de Sugestões e Feedback — CyanCode" no Google Forms.
 *
 * Como usar:
 *  1. Acesse https://script.google.com com a conta Google que vai administrar as respostas.
 *  2. "Novo projeto", apague o conteúdo e cole este arquivo inteiro.
 *  3. Selecione a função "criarFormulario" e clique em "Executar".
 *     Na primeira vez o Google pede autorização (Forms e Planilhas da sua conta): aceite.
 *  4. Abra "Registro de execução": ele mostra o trecho pronto para colar em site.config.yaml.
 *
 * O que é criado:
 *  - o formulário, com as perguntas na ordem de docs/GOOGLE_FORMS.md, sem coleta de e-mail e
 *    sem exigir login;
 *  - a planilha "Central de Sugestões — respostas", vinculada ao formulário.
 *
 * Para um novo projeto, acrescente o nome (o mesmo de feedback.opcaoFormulario) em PROJETOS
 * ou edite a lista suspensa direto no formulário.
 */

const PROJETOS = ['MultiScala', 'Geral'];
const CATEGORIAS = [
  'Sugestão de funcionalidade',
  'Melhoria',
  'Relato de erro',
  'Crítica',
  'Opinião',
  'Outros',
];

function criarFormulario() {
  const form = FormApp.create('Central de Sugestões e Feedback — CyanCode');
  form.setDescription(
    'Envio anônimo. Não inclua dados pessoais seus ou de terceiros. ' +
      'As contribuições são lidas pelo desenvolvedor e não são publicadas automaticamente.',
  );

  // Envio anônimo: sem e-mail, sem login, sem edição posterior.
  form.setCollectEmail(false);
  tentar(() => form.setRequireLogin(false)); // só existe em contas Google Workspace
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setPublishingSummary(false);
  form.setShowLinkToRespondAgain(true);
  form.setConfirmationMessage('Obrigado! Sua contribuição foi recebida.');

  const projeto = form
    .addListItem()
    .setTitle('Projeto relacionado')
    .setChoiceValues(PROJETOS)
    .setRequired(true);

  form
    .addMultipleChoiceItem()
    .setTitle('Categoria da contribuição')
    .setChoiceValues(CATEGORIAS)
    .setRequired(true);

  form.addTextItem().setTitle('Título').setRequired(true);
  form.addParagraphTextItem().setTitle('Descrição detalhada').setRequired(true);

  const versao = form
    .addTextItem()
    .setTitle('Versão utilizada')
    .setHelpText('Opcional. Ex.: 1.1.0')
    .setRequired(false);

  // Planilha para administrar as respostas.
  const planilha = SpreadsheetApp.create('Central de Sugestões — respostas');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, planilha.getId());

  // Formulários novos podem nascer "não publicados"; publica quando a API oferecer o recurso.
  tentar(() => form.setPublished(true));

  // Descobre os identificadores entry.N gerando um link pré-preenchido de teste.
  const preenchido = form
    .createResponse()
    .withItemResponse(projeto.createResponse(PROJETOS[0]))
    .withItemResponse(versao.createResponse('1.0.0'))
    .toPrefilledUrl();
  const ids = [...preenchido.matchAll(/entry\.(\d+)=([^&]*)/g)];
  const idDe = (valor) => {
    const achado = ids.find((m) => decodeURIComponent(m[2].replace(/\+/g, ' ')) === valor);
    return achado ? 'entry.' + achado[1] : '';
  };

  const url = form.getPublishedUrl().replace(/\?.*$/, '');
  const yaml = [
    'feedback:',
    `  url: "${url}"`,
    '  campos:',
    `    projeto: "${idDe(PROJETOS[0])}"`,
    `    versao: "${idDe('1.0.0')}"`,
  ].join('\n');

  Logger.log('Formulário (público): ' + url);
  Logger.log('Editar formulário: ' + form.getEditUrl());
  Logger.log('Planilha de respostas: ' + planilha.getUrl());
  Logger.log('Link pré-preenchido de teste: ' + preenchido);
  Logger.log('\nCole em site.config.yaml (substituindo o bloco feedback):\n\n' + yaml);
}

function tentar(fn) {
  try {
    fn();
  } catch (e) {
    Logger.log('Aviso (ignorado): ' + e.message);
  }
}
