/* Eventos e inicialização */
document.addEventListener('click',async e=>{const t=e.target,d=t.dataset||{};
 if(d.tab){TAB=d.tab;render();return}
 const mz=t.closest('[data-m]');if(mz){M=mz.dataset.m;TAB='mez';render();return}
 if(d.del){await mut('DELETE','api/paletes/'+encodeURIComponent(d.del),0,()=>{S.p=S.p.filter(q=>q.id!==d.del)});return}
 if(d.out){U=null;TOKEN=null;try{sessionStorage.removeItem('tu');sessionStorage.removeItem('tk')}catch(x){}render();return}
 if(d.ped){R(await API.pedir(d.ped,PLAN.rows.find(x=>x.l===d.ped).sug,U.u));return}
 if(d.pall){R(await API.pedirTodos(U.u));return}
 if(d.ab){const sl=t.parentNode.querySelector('[data-k2=pal]');R(await API.abastecer(d.ab,U.u,sl&&sl.value));return}
 if(d.cx){await mut('DELETE','api/pedidos/'+encodeURIComponent(d.cx),0,()=>{S.rq=S.rq.filter(q=>q.id!==d.cx)});return}
 if(d.rmu){await mut('DELETE','api/usuarios/'+encodeURIComponent(d.rmu),0,()=>{S.us=S.us.filter(x=>x.u!==d.rmu)});return}
 if(d.act){const ks=t.parentNode.querySelector('[data-k2=k]'),k=ks?ks.value:'c',l=d.pp;R(await(d.act==='ini'?API.iniciarPassada(l,k):d.act==='enc'?API.encerrarPassada(l):API.trocarCaixas(l,k)))}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};
 if(d.par){const v=Math.max(0,parseFloat(t.value)||0);await mut('PUT','api/parametros',{[d.par]:v},()=>{S.par[d.par]=v});return}
 const x=S.p.find(q=>q.id===d.id);if(!x)return;let b,lf;
 if(d.f){const k=d.f[0],z=d.f[1];b=PG(x);b[z][k]=Math.max(0,parseInt(t.value)||0);lf=()=>{CO.forEach(c=>{x[c]=b.P[c]+b.G[c];x.g[c]=b.G[c]})}}
 else{b={local:t.value};lf=()=>{x.l=t.value}}
 await mut('PATCH','api/paletes/'+encodeURIComponent(x.id),b,lf)});
$('lb').onclick=$('lf').onkeydown=async e=>{if(e.type==='keydown'&&e.key!=='Enter')return;let f,em='Usuário ou senha inválidos.';const un=$('lu').value.trim().toLowerCase(),pw=$('lp').value;
 if(SERVER){const r=await call('POST','api/login',{usuario:un,senha:pw});if(r.ok){TOKEN=r.data.token;f=r.data.user;try{sessionStorage.setItem('tk',TOKEN)}catch(x){}}else em=r.msg}
 else f=S.us.find(x=>x.u===un&&x.s===pw);
 if(!f){$('lm').textContent=em;return}U=f;$('lm').textContent='';$('lp').value='';try{sessionStorage.setItem('tu',f.u)}catch(x){}TAB=f.r==='g'?'sum':'est';if(SERVER)await refresh();else render()};
$('add').onclick=async()=>{const g=i=>Math.max(0,parseInt($(i).value)||0),P={c:g('ncP'),p:g('npP'),a:g('naP')},G={c:g('ncG'),p:g('npG'),a:g('naG')},ty=$('nid').value.trim();
 if(tt(P)+tt(G)===0){msg('Informe ao menos uma caixa.',0);return}
 const clr=()=>{$('nid').value='';['ncP','ncG','npP','npG','naP','naG'].forEach(i=>$(i).value=0)};
 if(SERVER){const r=await call('POST','api/paletes',{id:ty,local:$('nd').value,P,G});if(r.ok){clr();await refresh()}msg(r.msg,r.ok);return}
 let id=ty||'P'+String(S.n++).padStart(3,'0');if(S.p.some(q=>q.id===id))id+='-'+(S.n++);
 S.p.push({id,c:P.c+G.c,p:P.p+G.p,a:P.a+G.a,l:$('nd').value,g:{...G}});clr();save();render();msg('Palete '+id+' adicionado.',1)};
$('au').onclick=async()=>{const u=$('nu').value.trim().toLowerCase(),s=$('ns').value;if(!u||!s){msg('Informe usuário e senha.',0);return}
 if(SERVER){const r=await call('POST','api/usuarios',{usuario:u,senha:s,perfil:$('nr').value});if(r.ok){$('nu').value=$('ns').value='';await refresh()}msg(r.msg,r.ok);return}
 if(S.us.some(x=>x.u===u)){msg('Usuário já existe.',0);return}
 S.us.push({u,s,r:$('nr').value,n:u});$('nu').value=$('ns').value='';save();render();msg('Usuário criado.',1)};
$('ex').onclick=()=>{$('js').value=API.exportarJSON()};
$('im').onclick=()=>R(API.importarJSON($('js').value));
const rb=$('reset');rb.onclick=async()=>{if(!rb.dataset.a){rb.dataset.a=1;rb.textContent='Clique de novo para confirmar';setTimeout(()=>{delete rb.dataset.a;rb.textContent='Zerar tudo'},3000);return}
 delete rb.dataset.a;rb.textContent='Zerar tudo';await mut('POST','api/zerar',0,()=>{S={n:1,p:[],pp:{},par:S.par,us:S.us,rq:[]}})};
(async()=>{load();
 try{const r=await fetch('api/saude',{signal:AbortSignal.timeout(2500)});SERVER=r.ok&&(await r.json()).ok===true}catch(e){}
 if(SERVER){S={n:1,p:[],pp:{},par:{d:200,t:2},us:[],rq:[]};try{TOKEN=sessionStorage.getItem('tk')}catch(e){}
  if(TOKEN){const r=await call('GET','api/me');if(r.ok){U=r.data.user;await refresh()}else TOKEN=null}}
 else try{U=S.us.find(x=>x.u===sessionStorage.getItem('tu'))||null}catch(e){}
 if(U)TAB=U.r==='g'?'sum':'est';
 $('demo').hidden=SERVER;$('nd').innerHTML=opts(RES);render()})();
