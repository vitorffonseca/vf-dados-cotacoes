// Robô diário: busca cotações e benchmarks e grava em dados/cotacoes.json
// Fontes: brapi (ativos da B3 e Ibovespa) e Banco Central (dólar PTAX, CDI e IPCA).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const TOKEN = process.env.BRAPI_TOKEN || '';
const ARQ = 'dados/cotacoes.json';
const erros = [];

const lerJson = async (p, pad) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return pad; } };
const pausa = ms => new Promise(r => setTimeout(r, ms));

async function pega(url, headers = {}) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers });
      if (r.ok) return await r.json();
      if (r.status === 429 || r.status >= 500) { await pausa(2000 * (i + 1)); continue; }
      throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 150));
    } catch (e) { if (i === 2) throw e; await pausa(2000); }
  }
  throw new Error('sem resposta');
}

// brapi: 1 ativo por chamada e 1 chamada por vez no plano grátis
async function brapi(sym) {
  const j = await pega('https://brapi.dev/api/v2/stocks/quote?symbols=' + encodeURIComponent(sym), { Authorization: 'Bearer ' + TOKEN });
  const x = j.results && j.results[0];
  if (!x || !x.data || typeof x.data.regularMarketPrice !== 'number') throw new Error('resposta sem preço');
  return { p: x.data.regularMarketPrice, ant: x.data.regularMarketPreviousClose, t: x.data.regularMarketTime, sym: x.symbol };
}

// Banco Central (SGS): devolve [{data:'dd/mm/aaaa', valor:'1.23'}]
async function sgs(serie, n) {
  return pega(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/${n}?formato=json`);
}
const iso = d => d.split('/').reverse().join('-');

const cfg = await lerJson('ativos.json', { b3: [], indices: [] });

// Ativos novos: a página grava a lista em um documento público do banco (só tickers, sem valores)
const PROJ = 'vf-controle-de-investimentos';
try {
  const j = await pega(`https://firestore.googleapis.com/v1/projects/${PROJ}/databases/(default)/documents/publico/ativos`);
  const novos = ((((j.fields || {}).b3 || {}).arrayValue || {}).values || []).map(v => String(v.stringValue || '').toUpperCase().trim()).filter(t => /^[A-Z]{4}\d{1,2}$/.test(t));
  cfg.b3 = [...new Set([...cfg.b3, ...novos])];
} catch (e) { erros.push('lista do banco: ' + e.message); }
const out = await lerJson(ARQ, {});
out.b3 = out.b3 || {}; out.indices = out.indices || {}; out.ibovDia = out.ibovDia || {};
out.cdi = out.cdi || {}; out.ipca = out.ipca || {}; out.usdDia = out.usdDia || {};

if (!TOKEN) erros.push('BRAPI_TOKEN não configurado');
else {
  for (const s of cfg.b3) {
    try { out.b3[s] = await brapi(s); } catch (e) { erros.push(s + ': ' + e.message); }
    await pausa(300);
  }
  for (const s of cfg.indices) {
    try {
      const q = await brapi(s); out.indices[s] = q;
      if (s === '^BVSP' && q.t) out.ibovDia[q.t.slice(0, 10)] = q.p;   // guarda o fechamento de cada dia
    } catch (e) { erros.push(s + ': ' + e.message); }
    await pausa(300);
  }
}

try {  // dólar PTAX venda (série 1), diário
  const a = await sgs(1, 10);
  a.forEach(x => { out.usdDia[iso(x.data)] = +x.valor; });
  const u = a[a.length - 1]; out.usd = { p: +u.valor, d: iso(u.data) };
} catch (e) { erros.push('dólar: ' + e.message); }
try {  // CDI mensal em % (série 4391)
  (await sgs(4391, 12)).forEach(x => { out.cdi[iso(x.data).slice(0, 7)] = +x.valor; });
} catch (e) { erros.push('CDI: ' + e.message); }
try {  // IPCA mensal em % (série 433)
  (await sgs(433, 12)).forEach(x => { out.ipca[iso(x.data).slice(0, 7)] = +x.valor; });
} catch (e) { erros.push('IPCA: ' + e.message); }

out.atualizado = new Date().toISOString();
out.erros = erros;
await mkdir('dados', { recursive: true });
await writeFile(ARQ, JSON.stringify(out, null, 1));
console.log('Ativos B3:', Object.keys(out.b3).length, '| erros:', erros.length);
erros.forEach(e => console.log(' -', e));
