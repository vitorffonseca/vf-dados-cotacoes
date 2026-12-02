// Robô de cotações. Grava dados/cotacoes.json.
// Lista de ativos, classe, setor e VP: planilha Google (uma linha por ativo).
// Preços: planilha (Google Finance). A brapi cobre só o que a planilha não traz (hoje BITH11, LFTB11 e o Ibovespa).
// Dólar PTAX, CDI e IPCA: Banco Central.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execSync } from 'node:child_process';

const TOKEN = process.env.BRAPI_TOKEN || '';
const PLANILHA = 'https://docs.google.com/spreadsheets/d/1byfS8HkpArf9c_zcezHOWgfL8hLhubFzJlRv_sQTXx8/export?format=csv';
const ARQ = 'dados/cotacoes.json';
// Fundos: CNPJ -> nome (informe diário da CVM)
const FUNDOS = {
  '33.588.607/0001-93': 'Real Investor 70 Prev',
  '17.400.251/0001-66': 'Organon FIC FIA',
  '41.035.989/0001-56': 'Real Investor 100 XP Seg Advisory FIC Ações',
  '45.756.473/0001-51': 'XP Balanceado FGTS Carteira Livre',
  '63.986.683/0001-18': 'WHG Long Biased IX FIC FIA'
};
// Ativos da B3 que a planilha Google não traz e que valem consulta externa (HG Brasil primeiro, brapi de reserva)
const EXTERNOS = new Set(['LFTB11']);
// Ativos sem preço na planilha que não interessam mais: ficam fora das consultas e não geram alerta
const IGNORAR = new Set(['BITH11']);
const erros = [], alertas = [];

const lerJson = async (p, pad) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return pad; } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const ehB3 = t => /^[A-Z]{4}\d{1,2}$/.test(t);

async function pega(url, headers = {}, texto = false) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(i ? url + (url.includes('?') ? '&' : '?') + '_=' + Date.now() : url, { headers: { 'Cache-Control': 'no-cache', ...headers }, redirect: 'follow', cache: 'no-store' });
      if (r.ok) return texto ? await r.text() : await r.json();
      if (r.status === 304) { await pausa(1500); continue; }   // resposta "sem alteração": tenta de novo sem cache
      if (r.status === 429 || r.status >= 500) { await pausa(2000 * (i + 1)); continue; }
      throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 150));
    } catch (e) { if (i === 2) throw e; await pausa(2000); }
  }
  throw new Error('sem resposta');
}

export function csv(txt) {           // leitor simples de CSV com aspas
  const L = []; let l = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { l.push(c); c = ''; }
    else if (ch === '\n') { l.push(c); L.push(l); l = []; c = ''; }
    else if (ch !== '\r') c += ch;
  }
  if (c || l.length) { l.push(c); L.push(l); }
  return L;
}
export function numBR(s) {           // "1.325,82" ou "1325,82" ou "100"
  s = String(s || '').trim(); if (!s || s[0] === '#') return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s); return Number.isFinite(n) ? n : null;
}

async function brapi(sym) {          // plano grátis: 1 ativo por chamada, 1 chamada por vez
  const j = await pega('https://brapi.dev/api/v2/stocks/quote?symbols=' + encodeURIComponent(sym), { Authorization: 'Bearer ' + TOKEN });
  const x = j.results && j.results[0];
  if (!x || !x.data || typeof x.data.regularMarketPrice !== 'number') throw new Error('resposta sem preço');
  return { p: x.data.regularMarketPrice, ant: x.data.regularMarketPreviousClose, t: x.data.regularMarketTime };
}
const HG_KEY = process.env.HG_KEY || '';
async function hgbrasil(sym) {       // HG Brasil Finance: plano grátis de 400 pedidos por dia, 1 ativo por chamada
  const corta = j => JSON.stringify(j).replace(/"key"\s*:\s*"[^"]*"/g, '"key":"..."').slice(0, 260);
  let det = '';
  try {                              // serviço novo (v2)
    const j = await pega('https://api.hgbrasil.com/v2/finance/quotes?tickers=' + encodeURIComponent('B3:' + sym) + '&key=' + encodeURIComponent(HG_KEY));
    const x = j.results && j.results[0], v = x && x.quote && x.quote.value;
    if (typeof v === 'number' && v > 0) return { p: v, ant: x.market && x.market.previous_value, t: x.quote.updated_at };
    det = 'v2: ' + corta(j);
  } catch (e) { det = 'v2: ' + String(e.message).slice(0, 120); }
  try {                              // serviço antigo (v1), ainda documentado para ações
    const j = await pega('https://api.hgbrasil.com/finance/stock_price?key=' + encodeURIComponent(HG_KEY) + '&symbol=' + encodeURIComponent(sym.toLowerCase()));
    const x = j.results && (j.results[sym] || j.results[sym.toUpperCase()] || Object.values(j.results)[0]), v = x && x.price;
    if (typeof v === 'number' && v > 0) return { p: v, ant: typeof x.change_percent === 'number' ? Math.round(v / (1 + x.change_percent / 100) * 100) / 100 : undefined, t: x.updated_at };
    det += ' | v1: ' + corta(j);
  } catch (e) { det += ' | v1: ' + String(e.message).slice(0, 120); }
  throw new Error(det);
}
async function sgs(serie, n) {        // o Banco Central às vezes não responde: insiste mais 2 vezes com pausa maior
  let err;
  for (let i = 0; i < 3; i++) {
    try { return await pega(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/${n}?formato=json`); }
    catch (e) { err = e; await pausa(5000 * (i + 1)); }
  }
  throw err;
}
const iso = d => d.split('/').reverse().join('-');

if (process.argv[1] && process.argv[1].endsWith('robo.mjs')) await main();

async function main() {
  const out = await lerJson(ARQ, {});
  const velho = JSON.parse(JSON.stringify(out));
  for (const k of ['b3', 'ext', 'indices', 'cad', 'ibovDia', 'ifixDia', 'cdi', 'ipca', 'usdDia']) out[k] = out[k] || {};

  // 1. Planilha: lista de ativos, classe, setor, VP e preço do Google
  let linhas = [];
  try {
    linhas = csv(await pega(PLANILHA, {}, true)).slice(1).map(r => ({ t: String(r[0] || '').trim().toUpperCase(), g: numBR(r[1]), vp: numBR(r[2]), cls: (r[3] || '').trim(), setor: (r[4] || '').trim() })).filter(r => r.t);
    out.cad = {}; linhas.forEach(r => { out.cad[r.t] = { cls: r.cls, setor: r.setor, vp: r.vp }; });
  } catch (e) { erros.push('planilha: ' + e.message); }
  const b3 = linhas.length ? linhas.filter(r => ehB3(r.t)) : Object.keys(out.b3).map(t => ({ t, g: null }));
  const fora = linhas.filter(r => !ehB3(r.t) && r.t !== 'IBOV');

  // 2. B3 pela brapi (se falhar, usa o preço do Google como reserva)
  if (!TOKEN && !HG_KEY) erros.push('nem HG_KEY nem BRAPI_TOKEN configurados');
  const nb3 = {};
  for (const r of b3) {
    let q = null;
    // a planilha Google é a fonte principal; a brapi (1.000 pedidos grátis por mês) fica só para o que a planilha não traz
    if (r.g != null) { nb3[r.t] = { p: r.g, ant: (out.b3[r.t] || {}).ant, t: new Date().toISOString(), f: 'google' }; continue; }
    if (IGNORAR.has(r.t)) continue;
    if (!EXTERNOS.has(r.t)) {          // sem preço na planilha e fora da lista de consulta externa: mantém o último preço e avisa
      if (out.b3[r.t]) nb3[r.t] = { ...out.b3[r.t], velho: true };
      if (linhas.length) alertas.push(r.t + ': sem preço na planilha Google nesta rodada (mantido o último)');
      continue;
    }
    let fonte = 'brapi', eHG = '';
    if (HG_KEY && linhas.length) { try { q = await hgbrasil(r.t); fonte = 'hgbrasil'; } catch (e) { eHG = 'HG Brasil: ' + String(e.message).slice(0, 600); } await pausa(300); }
    if (!q && TOKEN && linhas.length) { try { q = await brapi(r.t); } catch (e) { erros.push(r.t + ': ' + (eHG ? eHG + ' / brapi: ' : '') + String(e.message).slice(0, 120)); } await pausa(300); }
    else if (!q && eHG) erros.push(r.t + ': ' + eHG);
    if (q) {
      nb3[r.t] = { ...q, f: fonte };
      if (r.g != null && Math.abs(r.g / q.p - 1) > 0.03) alertas.push(`${r.t}: brapi ${q.p} x Google ${r.g}`);
    } else if (r.g != null) nb3[r.t] = { p: r.g, f: 'google' };
    else if (out.b3[r.t]) nb3[r.t] = { ...out.b3[r.t], velho: true };
  }
  out.b3 = nb3;

  // 3. Ibovespa pela brapi
  let dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);   // data de Brasília
  const ibG = linhas.find(r => r.t === 'IBOV' && r.g != null);   // se a planilha tiver uma linha IBOV, nem chama a brapi
  if (ibG) { out.indices.IBOV = { p: ibG.g, f: 'google' }; out.ibovDia[dia] = ibG.g; }
  else if (TOKEN) try {
    const q = await brapi('^BVSP'); out.indices.IBOV = q;
    if (q.t) { dia = q.t.slice(0, 10); out.ibovDia[dia] = q.p; }
  } catch (e) { erros.push('Ibovespa: ' + String(e.message).slice(0, 120)); }

  // 4. Exterior, IFIX e dólar de mercado pela planilha
  const next = {};
  for (const r of fora) {
    if (r.g == null) { erros.push(r.t + ': sem preço na planilha'); if (out.ext[r.t]) next[r.t] = { ...out.ext[r.t], velho: true }; continue; }
    if (r.t === 'IFIX') { out.indices.IFIX = { p: r.g }; out.ifixDia[dia] = r.g; continue; }
    if (r.t === 'DÓLAR' || r.t === 'DOLAR' || r.t === 'USDBRL') { out.usdMercado = { p: r.g }; continue; }
    const a = velho.ext && velho.ext[r.t];
    if (a && a.p && Math.abs(r.g / a.p - 1) > 0.3) alertas.push(`${r.t}: saltou de ${a.p} para ${r.g}`);
    next[r.t] = { p: r.g, f: 'google' };
  }
  out.ext = next;

  // 4b. Fundos pela CVM, uma vez por dia (o arquivo do mês é grande)
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  out.fundos = out.fundos || {};
  if (out.fundosDia !== hoje || process.env.FORCAR_FUNDOS || !out.fundosHist) {
    try {
      const meses = [hoje.slice(0, 7).replace('-', '')];
      const ant = new Date(Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - 2, 1)).toISOString().slice(0, 7).replace('-', '');
      meses.push(ant);
      // histórico diário de cotas (para converter aplicações em cotas e acompanhar a variação): na primeira vez busca 4 meses para trás
      const semHist = !out.fundosHist || !Object.keys(out.fundosHist).length;
      out.fundosHist = out.fundosHist || {};
      if (semHist) for (let k = 3; k <= 5; k++) meses.push(new Date(Date.UTC(+hoje.slice(0, 4), +hoje.slice(5, 7) - k, 1)).toISOString().slice(0, 7).replace('-', ''));
      const pads = Object.keys(FUNDOS).map(c => `-e '${c}'`).join(' ');
      for (const m of meses) {
        const falta = Object.keys(FUNDOS).filter(c => !(out.fundos[c] && out.fundos[c].d && out.fundos[c].d.slice(0, 7).replace('-', '') >= m));
        const mesAnt = m === meses[1], temAnt = Object.keys(FUNDOS).every(c => Object.keys(out.fundosHist[c] || {}).some(d => d.slice(0, 7).replace('-', '') === m));
        if (m !== meses[0] && !semHist && !falta.length && !(mesAnt && !temAnt)) break;
        try {
          execSync(`curl -sfL --max-time 180 -o /tmp/cvm.zip https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_${m}.zip`);
          const cab = execSync(`unzip -p /tmp/cvm.zip | head -1`, { maxBuffer: 1e6 }).toString().trim().split(';');
          const iC = cab.indexOf('CNPJ_FUNDO_CLASSE'), iD = cab.indexOf('DT_COMPTC'), iQ = cab.indexOf('VL_QUOTA'), iP = cab.indexOf('VL_PATRIM_LIQ'), iS = cab.indexOf('ID_SUBCLASSE');
          if (iC < 0 || iD < 0 || iQ < 0) throw new Error('colunas inesperadas: ' + cab.join(','));
          let txt = ''; try { txt = execSync(`unzip -p /tmp/cvm.zip | grep -F ${pads}`, { maxBuffer: 5e7 }).toString(); } catch (e) { txt = ''; }
          for (const l of txt.split('\n')) {
            const c = l.split(';'); const cn = c[iC]; if (!FUNDOS[cn]) continue;
            const d = c[iD], q = Number(c[iQ]); if (!d || !Number.isFinite(q) || q <= 0) continue;
            const a = out.fundos[cn];
            (out.fundosHist[cn] = out.fundosHist[cn] || {})[d] = q;
            if (!a || !a.d || d >= a.d) out.fundos[cn] = { nome: FUNDOS[cn], cota: q, d, pl: Number(c[iP]) || null, sub: iS >= 0 ? (c[iS] || null) : null };
          }
        } catch (e) { if (!(m === meses[0] && +hoje.slice(8, 10) <= 7)) erros.push('CVM ' + m + ': ' + String(e.message).slice(0, 160)); }   // nos primeiros dias do mês a CVM ainda não publicou o arquivo: não é erro
      }
      const corte = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);   // guarda uns 13 meses de cotas
      Object.keys(out.fundosHist).forEach(c => { if (!FUNDOS[c]) { delete out.fundosHist[c]; return; } Object.keys(out.fundosHist[c]).forEach(d => { if (d < corte) delete out.fundosHist[c][d]; }); });
      Object.keys(out.fundos).forEach(c => { if (!FUNDOS[c]) delete out.fundos[c]; });   // tira fundos que saíram da lista
      Object.keys(FUNDOS).forEach(c => { if (!out.fundos[c]) erros.push('fundo sem cota na CVM: ' + FUNDOS[c] + ' (' + c + ')'); });
      out.fundosDia = hoje;
    } catch (e) { erros.push('fundos: ' + e.message); }
  }

  // 4c. Fechamento mensal do Ibovespa e do IFIX pela aba Hist da planilha (colunas A:B e D:E)
  try {
    const L = csv(await pega(PLANILHA.replace('/export?format=csv', '/gviz/tq?tqx=out:csv&sheet=Hist&range=A1:E5000'), {}, true)).slice(1);
    const mes = d => { const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(String(d || '')); return m ? m[3] + '-' + m[2] : null; };
    const iM = {}, fM = {};
    for (const l of L) { const a = mes(l[0]), va = numBR(l[1]), b = mes(l[3]), vb = numBR(l[4]); if (a && va > 0) iM[a] = va; if (b && vb > 0) fM[b] = vb; }
    if (Object.keys(iM).length > 12) out.ibovM = iM; else erros.push('histórico do Ibovespa veio curto ou vazio');
    if (Object.keys(fM).length > 12) out.ifixM = fM; else erros.push('histórico do IFIX veio curto ou vazio');
  } catch (e) { erros.push('aba Hist: ' + e.message); }

  // 4d. Tesouro Direto: preço e taxa do dia, e histórico de taxas desde 2023 (Tesouro Transparente), uma vez por dia
  // desligado: o site do Tesouro recusa a conexão do servidor do GitHub (curl 35). A página atualiza pelo navegador. Para testar de novo, defina TESOURO=1.
  if (process.env.TESOURO === '1' && (out.tesouroDia !== hoje || process.env.FORCAR_FUNDOS)) {
    try {
      const TES = [['Tesouro IPCA+', '15/05/2029'], ['Tesouro IPCA+', '15/05/2035'], ['Tesouro IPCA+', '15/05/2040']];
      const TDU = 'https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv';
      try { execSync(`curl -sSfL --retry 2 --retry-delay 5 --connect-timeout 30 --max-time 300 -A "Mozilla/5.0 (X11; Linux x86_64)" -H "Accept: text/csv,*/*" -o /tmp/td.csv "${TDU}"`, { stdio: ['ignore', 'pipe', 'pipe'] }); }
      catch (e) { throw new Error('download falhou (curl ' + e.status + '): ' + String(e.stderr || '').trim().slice(-160)); }
      const cab = execSync('head -1 /tmp/td.csv').toString().replace(/^\uFEFF/, '').trim().split(';').map(x => x.trim().toLowerCase().replace(/\s+/g, ' '));
      const ix = n => cab.indexOf(n), iT = ix('tipo titulo'), iV = ix('data vencimento'), iB = ix('data base'), iTC = ix('taxa compra manha'), iTV = ix('taxa venda manha'), iPC = ix('pu compra manha'), iPV = ix('pu venda manha');
      if ([iT, iV, iB, iTC, iPV].some(i => i < 0)) throw new Error('colunas inesperadas: ' + cab.join(','));
      const T = {};
      for (const [tp, vc] of TES) {
        const txt = execSync(`grep -F '${tp};${vc};' /tmp/td.csv || true`, { maxBuffer: 5e7 }).toString(), nome = tp + ' ' + vc.slice(6), h = {}; let at = null;
        for (const l of txt.split('\n')) {
          const c = l.split(';'); if (c[iT] !== tp || c[iV] !== vc) continue;
          const d = iso(c[iB]), tc = numBR(c[iTC]), pv = numBR(c[iPV]);
          if (d >= '2023-01-01') h[d] = [tc, numBR(c[iPC])];
          if (pv > 0 && (!at || d > at.d)) at = { d, puV: pv, puC: numBR(c[iPC]), taxaC: tc, taxaV: numBR(c[iTV]) };
        }
        if (at) T[nome] = { venc: iso(vc), atual: at, hist: h }; else erros.push('Tesouro sem dados: ' + nome);
      }
      await mkdir('dados', { recursive: true });
      await writeFile('dados/tesouro.json', JSON.stringify({ atualizado: new Date().toISOString(), titulos: T }));
      out.tesouro = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.atual])); out.tesouroDia = hoje;
    } catch (e) { erros.push('Tesouro: ' + String(e.message).slice(0, 260)); }
  }

  // 5. Banco Central
  out.bcOk = out.bcOk || {};
  const okBC = k => { out.bcOk[k] = new Date().toISOString(); };
  const falhaBC = (k, msg) => { const u = out.bcOk[k]; if (!u || Date.now() - new Date(u) > 2 * 864e5) erros.push(msg + (u ? ' (último acerto em ' + u.slice(0, 10) + ')' : '')); };
  try { const a = await sgs(1, 10); a.forEach(x => { out.usdDia[iso(x.data)] = +x.valor; }); const u = a[a.length - 1]; out.usd = { p: +u.valor, d: iso(u.data) }; okBC('usd'); }
  catch (e) {          // plano B: serviço PTAX (Olinda) do próprio Banco Central
    try {
      const f = d => String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0') + '-' + d.getUTCFullYear();
      const fim = new Date(), ini = new Date(Date.now() - 15 * 864e5);
      const j = await pega(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@a,dataFinalCotacao=@b)?@a='${f(ini)}'&@b='${f(fim)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`);
      const a = (j.value || []).filter(x => x.cotacaoVenda);
      if (!a.length) throw new Error('lista vazia');
      a.forEach(x => { out.usdDia[String(x.dataHoraCotacao).slice(0, 10)] = +x.cotacaoVenda; });
      const u = a[a.length - 1]; out.usd = { p: +u.cotacaoVenda, d: String(u.dataHoraCotacao).slice(0, 10) }; okBC('usd');
    } catch (e2) { falhaBC('usd', 'dólar: ' + e.message + ' / plano B: ' + e2.message); }
  }
  try { (await sgs(4391, 12)).forEach(x => { out.cdi[iso(x.data).slice(0, 7)] = +x.valor; }); okBC('cdi'); } catch (e) { falhaBC('cdi', 'CDI: ' + e.message); }
  try { (await sgs(433, 12)).forEach(x => { out.ipca[iso(x.data).slice(0, 7)] = +x.valor; }); okBC('ipca'); } catch (e) { falhaBC('ipca', 'IPCA: ' + e.message); }

  // 6. Fechamento de cada mês: a última rodada do mês fica guardada para fechar a carteira depois
  out.fechM = out.fechM || {};
  const ymF = dia.slice(0, 7), um = (out.usdMercado && out.usdMercado.p > 1 ? out.usdMercado.p : 0) || (out.usd && out.usd.p) || null;
  out.fechM[ymF] = { dia, usd: um, ptax: out.usd ? out.usd.p : null, b3: Object.fromEntries(Object.entries(out.b3).filter(([, v]) => v && v.p > 0 && !v.velho).map(([k, v]) => [k, v.p])), ext: Object.fromEntries(Object.entries(out.ext).filter(([, v]) => v && v.p > 0 && !v.velho).map(([k, v]) => [k, v.p])) };
  Object.keys(out.fechM).sort().slice(0, -6).forEach(k => delete out.fechM[k]);   // guarda os 6 últimos meses

  out.dia = dia; out.atualizado = new Date().toISOString(); out.erros = erros; out.alertas = alertas;
  await mkdir('dados', { recursive: true });
  await writeFile(ARQ, JSON.stringify(out, null, 1));
  console.log(`B3: ${Object.keys(out.b3).length} | exterior: ${Object.keys(out.ext).length} | erros: ${erros.length} | alertas: ${alertas.length}`);
  [...erros, ...alertas].forEach(e => console.log(' -', e));
}
