/* Regras: reserva, plano de abastecimento, API local e modo servidor */
/* reserva e estoque */
function pick(list,k,q,commit){const o=[];let r=q;for(const x of list){if(r<=0)break;const d=Math.min(x[k],r);if(d>0){const g=Math.max(0,d-(x[k]-x.g[k]));o.push({id:x.id,q:d,g});r-=d;if(commit){x[k]-=d;x.g[k]-=g}}}return r>0?null:o}
function take(list,k,q){return pick(list,k,q)?pick(list,k,q,1):null}
const clean=()=>{S.p=S.p.filter(x=>x.p+x.c+x.a>0)};
function give(k,q,g){let d=S.p.find(x=>x.id==='DEVOLUCAO');if(!d){d={id:'DEVOLUCAO',p:0,c:0,a:0,l:RES,g:gz()};S.p.push(d)}d[k]+=q;d.g[k]+=g}
const done=m=>{save();render();return{ok:true,msg:m}},fail=m=>({ok:false,msg:m});
function msg(m,ok){const e=$('msg');e.textContent=m;e.className=ok?'ok':'err'}
const R=r=>msg(r.msg,r.ok);
/* plano de abastecimento (gestão) */
function plano(){const D=S.par.d,T=S.par.t,av={c:resQ('c'),p:resQ('p'),a:resQ('a')},pd=rqSum();CO.forEach(k=>av[k]=Math.max(0,av[k]-pd[k]));
 const rows=PPS.map(l=>{const on=!!(S.pp[l]&&S.pp[l].on),st=sum(at(l)),pe=rqSum(l),need=D+(on?0:9)+9*T,falta=Math.max(0,need-st.c-pe.c);return{l,nivel:LVOF[l],on,st,pe,need,falta,ratio:(st.c+pe.c)/need}});
 const tf=rows.reduce((t,r)=>t+r.falta,0),emerg=tf>av.c;
 rows.forEach(r=>{const ok=r.st.c>=9||(emerg&&(r.st.p>=9||r.st.a>=9));r.semIni=!r.on&&!ok;r.semTroca=r.on&&!ok;r.crit=r.semIni||r.semTroca});
 rows.sort((a,b)=>(b.crit-a.crit)||a.ratio-b.ratio||a.l.localeCompare(b.l));
 const z={...av};rows.forEach(r=>{const g=Math.min(r.falta,z.c);z.c-=g;let rest=r.falta-g,pr=0,az=0;if(emerg&&rest>0){pr=Math.min(rest,z.p);z.p-=pr;az=Math.min(rest-pr,z.a);z.a-=az}r.sug={c:g,p:pr,a:az}});
 return{rows,emerg,av,tf}}
const API=window.EstoqueAPI={
 resumo(){return{total:sum(S.p.concat([emUso()])),reserva:sum(at(RES)),emUso:emUso()}},
 plano,

 iniciarPassada(l,k='c'){if(!PPS.includes(l))return fail('Passa-palete inválido');if(S.pp[l]&&S.pp[l].on)return fail('Passada já ativa');if(k!=='c'&&!plano().emerg)return fail('Só caixa cinza começa passada. Pretas e azuis apenas em emergência.');
  const t=take(at(l),k,9);if(!t)return fail('Sem 9 caixas '+nm[k]+'s neste passa-palete. Peça abastecimento.');const gs=t.reduce((n,x)=>n+x.g,0);S.pp[l]={on:1,s:{p:0,c:0,a:0,[k]:9},sg:{p:0,c:0,a:0,[k]:gs}};clean();return done(l+' iniciada com 9 '+nm[k]+'s do próprio passa-palete.')},
 trocarCaixas(l,k='c'){const q=S.pp[l];if(!q||!q.on)return fail('Inicie a passada primeiro');if(k!=='c'&&!plano().emerg)return fail('Só caixa cinza troca. Pretas e azuis apenas em emergência.');
  const t=take(at(l),k,9);if(!t)return fail('Sem 9 caixas '+nm[k]+'s neste passa-palete. Peça abastecimento.');const gs=t.reduce((n,x)=>n+x.g,0);CO.forEach(c=>q.s[c]&&give(c,q.s[c],q.sg[c]));S.pp[l]={on:1,s:{p:0,c:0,a:0,[k]:9},sg:{p:0,c:0,a:0,[k]:gs}};clean();return done(l+': troca feita, as 9 antigas voltaram à reserva.')},
 encerrarPassada(l){const q=S.pp[l];if(!q||!q.on)return fail('Passada não está ativa');CO.forEach(c=>q.s[c]&&give(c,q.s[c],q.sg[c]));S.pp[l]={on:0,s:gz(),sg:gz()};return done(l+' encerrada: caixas devolvidas à reserva.')},
 pedir(l,q,by){if(!PPS.includes(l))return fail('Passa-palete inválido');const c=q.c|0,p=q.p|0,a=q.a|0;if(c+p+a<1)return fail('Nada a pedir para '+l);S.rq.push({id:'R'+String(S.n++).padStart(3,'0'),pp:l,c,p,a,st:'pend',by:by||'api',at:Date.now()});return done('Pedido criado para '+l+'.')},
 pedirTodos(by){const rs=plano().rows.filter(r=>tt(r.sug)>0);if(!rs.length)return fail('Nada a pedir.');rs.forEach(r=>S.rq.push({id:'R'+String(S.n++).padStart(3,'0'),pp:r.l,c:r.sug.c,p:r.sug.p,a:r.sug.a,st:'pend',by:by||'api',at:Date.now()}));return done(rs.length+' pedidos criados, do mais urgente ao menos urgente.')},

 abastecer(id,op,pid){const r=S.rq.find(q=>q.id===id);if(!r||r.st!=='pend')return fail('Pedido não está pendente');
  const x=S.p.find(q=>q.id===pid&&q.l===RES);if(!x)return fail('Informe um palete que esteja na reserva');
  const m=rem(r);if(!CO.some(k=>m[k]>0&&x[k]>0))return fail('Esse palete não tem as caixas que o pedido ainda precisa');
  x.l=r.pp;r.en=(r.en||[]).concat([{op,at:Date.now(),pid:x.id,c:x.c,p:x.p,a:x.a,g:{...x.g}}]);const m2=rem(r);if(!CO.some(k=>m2[k]>0)){r.st='ok';r.op=op;r.at2=Date.now()}
  return done('Palete '+x.id+' deixado em '+r.pp+(r.st==='ok'?'. Pedido concluído.':'. Ainda faltam caixas no pedido.'))},
 exportarJSON:()=>JSON.stringify(S),
 importarJSON(t){try{const o=JSON.parse(t);if(!Array.isArray(o.p))throw 0;S=o;norm();return done('Dados importados.')}catch(e){return fail('JSON inválido')}}};
/* modo servidor: usa a API REST quando o index.html é servido por server/server.js */
async function call(m,p,b){try{const r=await fetch(p,{method:m,headers:{'Content-Type':'application/json',...(TOKEN?{Authorization:'Bearer '+TOKEN}:{})},body:b?JSON.stringify(b):undefined}),j=await r.json().catch(()=>({}));
 if(r.status===401&&TOKEN){U=null;TOKEN=null;render()}
 return{ok:r.ok,msg:j.msg||j.erro||(r.ok?'OK':'Erro '+r.status),data:j}}catch(e){return{ok:false,msg:'Servidor indisponível.',data:{}}}}
async function refresh(){const r=await call('GET','api/estado');if(r.ok){S=r.data;S.us=S.us||[];render()}}
async function mut(m,p,b,lf){if(!SERVER){lf();save();render();return}const r=await call(m,p,b);if(r.ok)await refresh();else msg(r.msg,0)}
const LOC=Object.assign({},API),RMT={iniciarPassada:(l,k)=>['POST','api/passadas/'+l+'/iniciar',{cor:k||'c'}],trocarCaixas:(l,k)=>['POST','api/passadas/'+l+'/trocar',{cor:k||'c'}],encerrarPassada:l=>['POST','api/passadas/'+l+'/encerrar'],pedir:(l,x)=>['POST','api/pedidos',{pedidos:[{pp:l,c:x.c,p:x.p,a:x.a}]}],abastecer:(id,op,pid)=>['POST','api/pedidos/'+id+'/abastecer',{palete:pid}]};
Object.keys(RMT).forEach(n=>API[n]=async(...a)=>{if(!SERVER)return LOC[n](...a);const [m,p,b]=RMT[n](...a),r=await call(m,p,b);if(r.ok)await refresh();return r});
API.pedirTodos=async by=>{if(!SERVER)return LOC.pedirTodos(by);const rs=plano().rows.filter(r=>tt(r.sug)>0);if(!rs.length)return fail('Nada a pedir.');const r=await call('POST','api/pedidos',{pedidos:rs.map(r=>({pp:r.l,...r.sug}))});if(r.ok)await refresh();return r};
API.importarJSON=t=>SERVER?fail('Importação só no modo local. No servidor, use a API.'):LOC.importarJSON(t);
