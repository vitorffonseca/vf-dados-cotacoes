const CFG={apiKey:"AIzaSyBxYJeJLzBOZfHoOLOLR6IbWTaQjgcVsAs",authDomain:"vf-controle-de-investimentos.firebaseapp.com",projectId:"vf-controle-de-investimentos",storageBucket:"vf-controle-de-investimentos.firebasestorage.app",messagingSenderId:"377789563680",appId:"1:377789563680:web:6920c17ed8055b05454d45"};
const COT_API='https://api.github.com/repos/vitorffonseca/vf-dados-cotacoes/contents/dados/cotacoes.json';
const COT_URL='https://raw.githubusercontent.com/vitorffonseca/vf-dados-cotacoes/main/dados/cotacoes.json';
firebase.initializeApp(CFG);const AUTH=firebase.auth(),FS=firebase.firestore();
const G=document.getElementById('gate'),h=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function gate(html){G.style.display='flex';G.innerHTML='<div class="box"><h1>VF Investimentos</h1>'+html+'</div>'}
const sair=()=>AUTH.signOut().then(()=>location.reload());
const jdoc=p=>FS.doc(p).get().then(s=>s.exists?JSON.parse(s.data().j):null);
const jcol=c=>FS.collection(c).get().then(q=>q.docs.map(d=>JSON.parse(d.data().j)));
const jset=(p,v)=>FS.doc(p).set({j:JSON.stringify(v),t:firebase.firestore.FieldValue.serverTimestamp()});
// Mesmo formato que a página já usava para o banco: doc(caminho).get()/.set()
window.claude={use:async n=>n==='db'?{doc:p=>({get:async()=>{const v=await jdoc(p);return{exists:v!=null,data:()=>v}},set:v=>jset(p,v)})}:null};
function login(msg){gate((msg?'<p>'+h(msg)+'</p>':'<p>Entre com a sua conta Google para ver a carteira.</p>')+'<button id="gIn" type="button">Entrar com Google</button>');
 document.getElementById('gIn').onclick=()=>AUTH.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e=>login('Não consegui entrar: '+(e&&e.message||e)))}
function carga(u){gate('<p>Banco vazio. Envie o arquivo <b>carga.json</b> para fazer a carga inicial dos dados.</p><label class="btn">Escolher arquivo<input type="file" id="gF" accept=".json,application/json"></label><p id="gM"></p><button class="sec" id="gOut" type="button">Sair ('+h(u.email)+')</button>');
 document.getElementById('gOut').onclick=sair;
 document.getElementById('gF').onchange=async e=>{const f=e.target.files[0],M=document.getElementById('gM');if(!f)return;
  try{M.textContent='Lendo o arquivo…';const c=JSON.parse(await f.text());for(const k of['base','pb','demo','mov'])if(!c[k])throw new Error('arquivo sem a parte "'+k+'"');
   M.textContent='Gravando no banco…';await jset('dados/pb',c.pb);await jset('dados/demo',c.demo);await jset('dados/mov',c.mov);if(c.estado)await jset('estado/carteira',c.estado);await jset('dados/base',c.base);
   M.textContent='Pronto. Abrindo…';location.reload()}catch(x){M.textContent='Não deu certo: '+(x&&x.message||x)}}}
function robo(C,u){const d=document.createElement('div');d.id='robo';const n=document.getElementById('notes');n.parentNode.insertBefore(d,n);
 let t='Cotações: sem dados do robô.';const VER='02/12 15:54';
 if(C){const a=new Date(C.atualizado),hrs=(Date.now()-a)/36e5,nb=Object.keys(C.b3||{}).length,ne=Object.keys(C.ext||{}).length,ne2=(C.erros||[]).length,na=(C.alertas||[]).length;
  t='Cotações do robô: '+a.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+nb+' da B3 · '+ne+' do exterior'+(ne2?' · '+ne2+' erro(s)':'')+(na?' · '+na+' alerta(s)':'')+(hrs>96?' · parado há mais de 4 dias':'')}
 if(C){const hm=x=>x.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),a=new Date(C.atualizado),hrs=(Date.now()-a)/36e5,er=(C.erros||[]).length,na=(C.alertas||[]).length;
  if(C.gs){const rb=Object.keys(C.b3||{}).filter(k=>C.b3[k].f!=='google');t='Cotações: planilha '+C.gs.em.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · robô '+hm(a)+(er?' · '+er+' erro(s)':'')+(na?' · '+na+' alerta(s)':'')+(hrs>96?' · robô parado há mais de 4 dias':'');window.__cotDet='Planilha Google: '+C.gs.n+' preços lidos às '+C.gs.em.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'\nRobô em '+hm(a)+': '+[...rb.slice(0,8),rb.length>8?'e mais '+(rb.length-8):'','PTAX','CDI','IPCA','fundos'].filter(Boolean).join(', ')}
  else t+=' · planilha Google: sem acesso direto'+(C.gsErro?' ('+C.gsErro+')':'')}
 const sp=document.createElement('span');sp.textContent=t+' · página '+VER;if(C&&((C.erros||[]).length||(C.alertas||[]).length||(Date.now()-new Date(C.atualizado))/36e5>96))sp.className='al';if(C)sp.title=[window.__cotDet||'',...(C.erros||[]).map(x=>'Erro: '+x),...(C.alertas||[]).map(x=>'Alerta: '+x)].filter(Boolean).join('\n');sp.style.cursor='help';
 const s2=document.createElement('span');s2.textContent=u.email;const b=document.createElement('button');b.type='button';b.textContent='Sair';b.onclick=sair;
 const bk=document.createElement('button');bk.type='button';bk.textContent='Baixar backup';bk.onclick=async()=>{bk.textContent='Gerando…';try{const o={base:await jdoc('dados/base'),pb:await jdoc('dados/pb'),demo:await jdoc('dados/demo'),mov:await jdoc('dados/mov'),estado:await jdoc('estado/carteira'),fech:await jcol('fech')};
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='backup-carteira-'+new Date().toISOString().slice(0,10)+'.json';a.click()}catch(x){alert('Não consegui gerar o backup: '+(x&&x.message||x))}bk.textContent='Baixar backup'};
 const im=document.createElement('label');im.textContent='Importar arquivo';const fi=document.createElement('input');fi.type='file';fi.accept='.json,application/json';im.appendChild(fi);
 fi.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const c=JSON.parse(await f.text());
   if(c.patch){const P=c.patch,msg=[];
    if(P.pb){const pb=await jdoc('dados/pb');Object.assign(pb,P.pb);await jset('dados/pb',pb);msg.push('saldos de partida das contas')}
    if(P.cotas||P.rf||P.fluxoHist||P.rfMeta){const bs=await jdoc('dados/base');let n=0,m=0;if(P.fluxoHist){bs.fluxoHist=P.fluxoHist;msg.push(Object.keys(P.fluxoHist).length+' mês(es) de fluxo da planilha')}if(P.cotas)[...bs.fundosAcoes,...bs.fundosExt].forEach(r=>{const v=P.cotas[r.t];if(typeof v==='number'&&v>0){r.cotas=v;delete r.cotasD;n++}else if(v&&v.q>0){r.cotas=v.q;r.cotasD=v.d||'';n++}});
     if(P.rf)bs.rf.forEach(r=>{const v=P.rf[r.t];if(v&&v.ir>0){r.ir=v.ir;r.taxaB=v.taxaB;m++}});if(P.rfMeta){let k=0;bs.rf.forEach(r=>{const v=P.rfMeta[r.t];if(v){Object.assign(r,v);k++}});msg.push(k+' título(s) com cadastro corrigido')}await jset('dados/base',bs);if(P.cotas)msg.push(n+' fundo(s) com cotas');if(P.rf)msg.push(m+' título(s) com taxa bruta e imposto')}
    if(P.hist||P.ast){const bs=await jdoc('dados/base'),ms=bs.hist.map(h=>h.m);let nh=0,na=0;
      Object.entries(P.hist||{}).forEach(([m,v])=>{const h=bs.hist.find(x=>x.m===m);if(!h)return;Object.entries(v).forEach(([k,x])=>{if(k==='sub'){h.sub=h.sub||{};Object.entries(x).forEach(([c,o])=>{h.sub[c]=Object.assign({},h.sub[c],o)})}else h[k]=x});nh++});
      Object.entries(P.ast||{}).forEach(([t,v])=>{const a=(bs.ast||[]).find(x=>x.t===t);if(!a)return;Object.entries(v).forEach(([m,x])=>{const j=ms.indexOf(m)-a.i0;if(j>=0&&j<a.v.length){a.v[j]=x;na++}})});
      await jset('dados/base',bs);msg.push(nh+' mês(es) do histórico corrigido(s) e '+na+' valor(es) mensal(is) de ativo')}
    if(P.movAdd){const mv=await jdoc('dados/mov');let n=0;P.movAdd.forEach(r=>{if(!mv.some(x=>x[0]===r[0]&&x[1]===r[1]&&x[2]===r[2]&&Math.abs((x[7]||0)-(r[7]||0))<.005)){mv.push(r);n++}});
      if(n){const ix=new Map(mv.map((r,i)=>[r,i]));mv.sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:ix.get(x)-ix.get(y));await jset('dados/mov',mv)}msg.push(n+' linha(s) nova(s) no extrato')}
    if(P.fluxoHistMes||P.pbBase||P.pbAcomp9){
      if(P.fluxoHistMes){const bs=await jdoc('dados/base');bs.fluxoHist=Object.assign({},bs.fluxoHist,P.fluxoHistMes);await jset('dados/base',bs);msg.push(Object.keys(P.fluxoHistMes).length+' mês(es) da matriz de fluxo corrigido(s)')}
      if(P.pbBase||P.pbAcomp9){const pb=await jdoc('dados/pb');let n=0;Object.entries(P.pbBase||{}).forEach(([t,v])=>{const r=(pb.base||[]).find(x=>x.t===t);if(r){Object.assign(r,v);n++}});if(P.pbAcomp9)pb.acomp9=Object.assign({},pb.acomp9,P.pbAcomp9);await jset('dados/pb',pb);msg.push('saldo de partida de set/26 corrigido ('+n+' ativo)')}}
    if(P.fund){const es=(await jdoc('estado/carteira'))||{};es.fund=Object.assign({},es.fund||{},P.fund);await jset('estado/carteira',es);try{localStorage.removeItem('ST')}catch(x){}msg.push(Object.keys(P.fund).length+' empresa(s) com fundamentos')}
    if(P.fechNu){for(const m in P.fechNu){const a=P.fechNu[m],d=await jdoc('fech/'+m);if(!d){msg.push('mês '+m+' não está fechado, nada alterado');continue}const e=((d.man&&d.man.nu)||[]).find(x=>x.tipo===a.tipo&&Math.abs(Math.abs(+x.v||0)-a.de)<.01);
      if(e){e.v=(+e.v<0?-1:1)*a.para;if(a.ap!=null)e.ap=a.ap;await jset('fech/'+m,d);msg.push('caixa Nubank de '+m+': '+a.tipo.toLowerCase()+' de '+a.de+' corrigido para '+a.para)}else msg.push('não achei em '+m+' o lançamento de '+a.de+' (pode já ter sido corrigido)')}}
    if(P.riscoObs){const es=(await jdoc('estado/carteira'))||{};es.riscoObs=Object.assign({},P.riscoObs,es.riscoObs||{});await jset('estado/carteira',es);try{localStorage.removeItem('ST')}catch(x){}msg.push(Object.keys(P.riscoObs).length+' observação(ões) de risco')}
    if(P.tetos){const es=(await jdoc('estado/carteira'))||{};es.tetos=Object.assign({},P.tetos,es.tetos||{});await jset('estado/carteira',es);try{localStorage.removeItem('ST')}catch(x){}msg.push(Object.keys(P.tetos).length+' anotação(ões) de preço-teto')}
    alert('Gravado: '+(msg.join(', ')||'nada')+'.');location.reload()}
   else if(c.base&&c.pb&&c.demo&&c.mov){if(!confirm('Isso substitui TODOS os dados do banco pelos do arquivo. Continuar?'))return;await jset('dados/pb',c.pb);await jset('dados/demo',c.demo);await jset('dados/mov',c.mov);if(c.estado)await jset('estado/carteira',c.estado);if(Array.isArray(c.fech)){const at=await jcol('fech');for(const f of at)if(!c.fech.some(x=>x.m===f.m))await FS.doc('fech/'+f.m).delete();for(const f of c.fech)if(f&&f.m)await jset('fech/'+f.m,f)}await jset('dados/base',c.base);try{localStorage.removeItem('ST')}catch(x){}alert('Dados restaurados.');location.reload()}
   else alert('Não reconheci esse arquivo.')}catch(x){alert('Não deu certo: '+(x&&x.message||x))}fi.value=''};
 // Tesouro Direto: o site do Tesouro não aceita o robô (servidor fora do Brasil), então a atualização parte do navegador
 const TDU='https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv';
 const tdLer=async txt=>{const L=txt.split(/\r?\n/),cab=L[0].replace(/^﻿/,'').split(';').map(x=>x.trim().toLowerCase().replace(/\s+/g,' ')),ix=n=>cab.indexOf(n),iT=ix('tipo titulo'),iV=ix('data vencimento'),iB=ix('data base'),iTC=ix('taxa compra manha'),iTV=ix('taxa venda manha'),iPC=ix('pu compra manha'),iPV=ix('pu venda manha');
  if([iT,iV,iB,iTC,iPV].some(i=>i<0))throw new Error('não reconheci as colunas do arquivo: '+L[0].slice(0,200));
  const nb=x=>{x=String(x||'').trim();if(!x)return null;const n=Number(x.includes(',')?x.replace(/\./g,'').replace(',','.'):x);return isFinite(n)?n:null},iso=x=>x.split('/').reverse().join('-'),T={};
  (window.TDNOMES||[]).forEach(n=>{const m=/^(Tesouro .+) (\d{4})$/.exec(n);if(m)T[n]={tp:m[1],ano:m[2],venc:'',atual:null,hist:{}}});
  for(let i=1;i<L.length;i++){const c=L[i].split(';');if(c.length<=iPV)continue;for(const n in T){const t=T[n];if(c[iT]!==t.tp||String(c[iV]).slice(6)!==t.ano)continue;const d=iso(c[iB]),tc=nb(c[iTC]),pv=nb(c[iPV]);t.venc=iso(c[iV]);if(d>='2023-01-01')t.hist[d]=[tc,nb(c[iPC]),pv];if(pv>0&&(!t.atual||d>t.atual.d))t.atual={d,puV:pv,puC:nb(c[iPC]),taxaC:tc,taxaV:nb(c[iTV])}}}
  const ok=Object.keys(T).filter(n=>T[n].atual);if(!ok.length)throw new Error('não achei no arquivo os títulos da carteira ('+(window.TDNOMES||[]).join(', ')+')');
  const out={};ok.forEach(n=>out[n]={venc:T[n].venc,atual:T[n].atual,hist:T[n].hist});await jset('dados/tesouro',{atualizado:new Date().toISOString(),titulos:out});
  alert('Tesouro atualizado: '+ok.map(n=>n+' em '+T[n].atual.d.split('-').reverse().join('/')+' a R$ '+T[n].atual.puV.toFixed(2).replace('.',',')).join(' · '));location.reload()};
 const td=document.createElement('button');td.type='button';const tdE=C&&C.tesEm?new Date(C.tesEm):null;td.textContent='Atualizar Tesouro'+(tdE?' (último: '+tdE.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+')':'');
 const tf=document.createElement('input');tf.type='file';tf.accept='.csv,text/csv';tf.style.display='none';tf.onchange=async e=>{const f=e.target.files[0];if(!f)return;td.textContent='Lendo o arquivo…';try{await tdLer(await f.text())}catch(x){alert('Não deu certo: '+(x&&x.message||x));td.textContent='Atualizar Tesouro'}tf.value=''};
 td.onclick=async()=>{td.textContent='Baixando do Tesouro…';try{const r=await fetch(TDU,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);await tdLer(await r.text())}catch(x){tdPasso2();try{window.open(TDU,'_blank')}catch(y){}}};
 const tdPasso2=()=>{td.textContent='Selecionar o arquivo baixado do Tesouro';td.style.borderColor='var(--k2)';td.style.background='color-mix(in srgb,var(--k2) 30%,transparent)';td.title='O arquivo oficial foi aberto para download (precotaxatesourodireto.csv). Clique aqui e escolha o arquivo baixado.';td.onclick=()=>tf.click()};
 d.append(sp,s2,bk,im,td,tf,b)}
// Planilha Google (Google Finance): preços lidos direto pela página, sem depender do robô
const GS={id:'1byfS8HkpArf9c_zcezHOWgfL8hLhubFzJlRv_sQTXx8',ult:'',
 csv(t){const L=[];let l=[],c='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===','){l.push(c);c=''}else if(ch==='\n'){l.push(c);L.push(l);l=[];c=''}else if(ch!=='\r')c+=ch}if(c||l.length){l.push(c);L.push(l)}return L},
 num(x){x=String(x||'').trim();if(!x||x[0]==='#')return null;if(x.includes(','))x=x.replace(/\./g,'').replace(',','.');const n=Number(x);return isFinite(n)&&n>0?n:null},
 async le(){const U=['https://docs.google.com/spreadsheets/d/'+this.id+'/export?format=csv&t='+Date.now(),'https://docs.google.com/spreadsheets/d/'+this.id+'/gviz/tq?tqx=out:csv&t='+Date.now()];let err=null;
  for(const u of U){try{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const L=this.csv(await r.text()),cab=(L[0]||[]).map(x=>x.trim().toLowerCase()),iA=cab.indexOf('ativo'),iP=cab.findIndex(x=>x.startsWith('pre'));if(iA<0||iP<0)throw new Error('colunas não reconhecidas');
    const o={};L.slice(1).forEach(r=>{const t=String(r[iA]||'').trim().toUpperCase(),p=this.num(r[iP]);if(t&&p)o[t]=p});if(Object.keys(o).length<5)throw new Error('poucos preços');return o}catch(e){err=e}}
  throw err||new Error('sem resposta')},
 poe(C,g){const ag=new Date().toISOString();C.b3=C.b3||{};C.ext=C.ext||{};C.indices=C.indices||{};
  for(const t in g){const p=g[t];if(t==='DÓLAR'||t==='DOLAR'||t==='USDBRL'){C.usdMercado={p};continue}if(t==='IFIX'){C.indices.IFIX=Object.assign({},C.indices.IFIX,{p});continue}if(t==='IBOV')continue;
   if(C.b3[t]||/^[A-Z]{4}\d{1,2}$/.test(t))C.b3[t]=Object.assign({},C.b3[t],{p,t:ag,f:'google'});else C.ext[t]=Object.assign({},C.ext[t],{p,f:'google'})}},
 vigia(){setInterval(async()=>{try{const g=await GS.le(),j=JSON.stringify(g);if(GS.ult&&j!==GS.ult&&!document.getElementById('gsNovo')){const b=document.createElement('button');b.id='gsNovo';b.type='button';b.textContent='Há cotações novas · Atualizar agora';b.style.borderColor='var(--k2)';b.style.background='color-mix(in srgb,var(--k2) 30%,transparent)';b.onclick=()=>location.reload();const d=document.getElementById('robo');if(d)d.insertBefore(b,d.children[1]||null)}}catch(e){}},5*60*1000)}};
let started=false;
AUTH.onAuthStateChanged(async u=>{if(!u)return login();if(started)return;
 gate('<p>Carregando os dados…</p>');
 try{const [base,pb,demo,mov]=await Promise.all(['dados/base','dados/pb','dados/demo','dados/mov'].map(jdoc));
  if(!base||!pb||!demo||!mov)return carga(u);
  const fech=await jcol('fech');let est=await jdoc('estado/carteira');
  // migração única: o fechamento de outubro feito no modo Piloto vira o primeiro mês fechado
  if(!fech.length&&est&&est.pil&&est.pil.aplicado&&!est.pil.m&&est.pil.files&&Object.keys(est.pil.files).length){const dc={m:'2026-10',files:est.pil.files,man:{cx:est.pil.cx||{},vals:est.pil.vals||{},nu:est.pil.nu||[]},em:new Date().toISOString()};await jset('fech/2026-10',dc);fech.push(dc);est=Object.assign({},est,{pil:{}});await jset('estado/carteira',est)}
  else if(est&&est.pil&&!est.pil.m&&est.pil.files&&Object.keys(est.pil.files).length&&!fech.length){est=Object.assign({},est,{pil:Object.assign({},est.pil,{m:'2026-10'})});await jset('estado/carteira',est)}
  try{if(est)localStorage.setItem('ST',JSON.stringify(est))}catch(e){}
  window.FECH={set:(m,d)=>jset('fech/'+m,d),del:m=>FS.doc('fech/'+m).delete()};
  let C=null;try{C=await fetch(COT_API,{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'}).then(r=>r.ok?r.json():null)}catch(e){}
  if(!C)try{C=await fetch(COT_URL+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null)}catch(e){}
  if(C){let T=null;try{T=await fetch(COT_API.replace('cotacoes.json','tesouro.json'),{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'}).then(r=>r.ok?r.json():null)}catch(e){}if(!T)try{T=await fetch(COT_URL.replace('cotacoes.json','tesouro.json')+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null)}catch(e){}const tdb=await jdoc('dados/tesouro').catch(()=>null);C.tes=(T&&T.titulos&&Object.keys(T.titulos).length?T.titulos:null)||(tdb&&tdb.titulos)||{};C.tesEm=tdb&&tdb.atualizado||null}
  if(C){try{const g=await GS.le();if(g){GS.poe(C,g);C.gs={n:Object.keys(g).length,em:new Date()};GS.ult=JSON.stringify(g)}}catch(e){C.gsErro=String(e&&e.message||e)}}
  window.TDNOMES=[...new Set([...(base.rf||[]),...(pb.base||[])].map(r=>r.t).filter(t=>/^Tesouro /.test(t)))];
  started=true;window.COT=C;G.style.display='none';G.innerHTML='';robo(C,u);APP({base,pb,demo,mov,fech});if(C&&C.gs)GS.vigia();
  const AP=window.COT_AP,sp=document.querySelector('#robo span');if(AP&&sp){sp.title+=(sp.title?'\n':'')+'Preços aplicados a '+AP.n+' posições'+(AP.nf?', '+AP.nf+' fundo(s)':'')+(AP.nt?', '+AP.nt+' título(s) do Tesouro':'')+'\nDólar R$ '+AP.usd.toFixed(4).replace('.',',');sp.textContent+=(AP.sem.length?' · sem cotação: '+AP.sem.join(', '):'')+(AP.susp.length?' · preço suspeito: '+AP.susp.join(', '):'');if(AP.susp.length)sp.className='al'}
 }catch(e){const neg=e&&(e.code==='permission-denied'||/permission/i.test(e.message||''));
  gate('<p>'+(neg?'A conta '+h(u.email)+' não tem acesso a esta carteira.':'Não consegui carregar os dados: '+h(e&&e.message||e))+'</p><button id="gOut" type="button">Sair</button>');document.getElementById('gOut').onclick=sair}});
