// Dispara o robô de cotações no GitHub. Cole em Extensões > Apps Script da planilha de cotações.
// O token fica guardado em Configurações do projeto > Propriedades do script, com o nome GH_TOKEN.
function rodarRobo() {
  var agora = new Date();
  var dia = Number(Utilities.formatDate(agora, 'America/Sao_Paulo', 'u'));   // 1 = segunda ... 7 = domingo
  var hora = Number(Utilities.formatDate(agora, 'America/Sao_Paulo', 'H'));
  if (dia > 5) return;                                   // só dias úteis
  if (!((hora >= 11 && hora <= 18) || hora === 20)) return;   // das 11h às 18h e uma rodada às 20h
  var token = PropertiesService.getScriptProperties().getProperty('GH_TOKEN');
  if (!token) throw new Error('Falta a propriedade GH_TOKEN');
  var r = UrlFetchApp.fetch('https://api.github.com/repos/vitorffonseca/vf-dados-cotacoes/actions/workflows/atualizar.yml/dispatches', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 204) throw new Error('GitHub respondeu ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
}
