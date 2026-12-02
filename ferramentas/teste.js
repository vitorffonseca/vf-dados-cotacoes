// Teste rápido da página fora do navegador: carrega o app.js com uma tela de mentira e os dados de privado/.
// Uso:  node ferramentas/teste.js            (usa privado/carga.json)
//       node ferramentas/teste.js privado/backup-carteira-AAAA-MM-DD.json
// Ele monta cada aba e avisa se alguma quebrou. Não substitui olhar a página no navegador.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const arq = process.argv[2] ? path.resolve(process.argv[2]) : path.join(raiz, 'privado', 'carga.json');
if (!fs.existsSync(arq)) { console.log('Não achei ' + arq + '. Coloque a carga ou um backup em privado/.'); process.exit(1); }
const C = JSON.parse(fs.readFileSync(arq, 'utf8'));
const src = fs.readFileSync(path.join(raiz, 'app.js'), 'utf8');
function monta(hash) {
  let html = '';
  const app = { set innerHTML(v) { html = v; }, get innerHTML() { return html; }, dataset: {}, style: {} };
  const st = () => ({ closest: () => st(), classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, append() {}, children: [], rows: [], dataset: {}, style: {}, value: '', setAttribute() {}, removeAttribute() {}, getAttribute() { return ''; }, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, set innerHTML(v) {}, textContent: '' });
  const ls = {}; if (C.estado) ls.ST = JSON.stringify(C.estado);
  global.document = { querySelector: s => s === '#app' ? app : st(), querySelectorAll: () => [], documentElement: {}, createElement: () => st(), addEventListener() {}, activeElement: null };
  global.getComputedStyle = () => ({ getPropertyValue: () => '#000000' });
  global.localStorage = { getItem: k => ls[k] !== undefined ? ls[k] : null, setItem() {}, removeItem() {} };
  global.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  global.location = { hash, reload() {} }; global.addEventListener = () => {}; global.matchMedia = () => ({ addEventListener() {} });
  global.MutationObserver = class { observe() {} }; global.scrollTo = () => {};
  global.Chart = class { constructor() {} destroy() {} };
  global.window = { Chart: 1, name: '', COT: null, claude: null };
  const d = JSON.parse(JSON.stringify({ base: C.base, pb: C.pb, demo: C.demo, mov: C.mov, fech: C.fech || [] }));
  new Function(src + ';return APP')()(d);
  return html;
}
let falhas = 0;
for (const aba of ['#visao', '#posicoes', '#fundamentos', '#historico', '#encerradas', '#extrato', '#fechamento']) {
  try { const h = monta(aba); const ok = h.length > 50; /* a aba Extrato preenche a tabela depois, por isso vem curta */ if (!ok) falhas++; console.log((ok ? 'ok   ' : 'VAZIA') + ' ' + aba.padEnd(14) + h.length + ' caracteres'); }
  catch (e) { falhas++; console.log('ERRO  ' + aba.padEnd(14) + (e && e.message)); }
}
console.log(falhas ? falhas + ' aba(s) com problema.' : 'Todas as abas montaram.');
process.exit(falhas ? 1 : 0);
