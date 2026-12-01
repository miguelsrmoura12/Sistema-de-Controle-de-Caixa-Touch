/* Dados: constantes, estado, armazenamento local e tabelas de paletes */
const MEZ={CR:[['CRD','CRE'],['CRF','CRG']],PA:[['PAB','PAC'],['PAD','PAE'],['PAF','PAG']],PB:[['PBB','PBC'],['PBD','PBE'],['PBF','PBG']]};
const RES='RESERVA',KEY='estoque-touch-v2',nm={p:'preta',c:'cinza',a:'azul'},CO=['c','p','a'];
const PPS=[],LV=[],LVOF={};
Object.entries(MEZ).forEach(([m,fl])=>fl.forEach((cs,i)=>{const n=m+' '+(i+1)+'º';LV.push({n,cs});cs.forEach(c=>{PPS.push(c+'-PP1',c+'-PP2');LVOF[c+'-PP1']=LVOF[c+'-PP2']=n})}));
const locs=[RES,...PPS];
let S,M='CR',TAB='sum',U=null,PLAN,EM=false,SERVER=false,TOKEN=null;
const $=id=>document.getElementById(id),H=(id,h)=>{$(id).innerHTML=h};
const USERS=()=>[{u:'gestor',s:'gestor123',r:'g',n:'Gestor'},{u:'operador1',s:'op123',r:'o',n:'Operador 1'},{u:'operador2',s:'op123',r:'o',n:'Operador 2'}];
function seed(){const Z=(c,p,a)=>({c,p,a});return{n:10,p:[{id:'R001',c:300,p:0,a:0,l:RES,g:Z(100,0,0)},{id:'R002',c:200,p:0,a:0,l:RES,g:Z(200,0,0)},{id:'R003',c:0,p:100,a:60,l:RES,g:Z(0,40,0)},{id:'P004',c:150,p:0,a:0,l:'CRD-PP1',g:Z(0,0,0)},{id:'P005',c:5,p:20,a:0,l:'CRD-PP2',g:Z(5,20,0)},{id:'P006',c:210,p:0,a:0,l:'PAB-PP1',g:Z(0,0,0)}],pp:{'CRD-PP1':{on:1,s:Z(9,0,0),sg:Z(0,0,0)}},par:{d:200,t:2},us:USERS(),rq:[]}}
function norm(){S.p.forEach(x=>{if(!x.g)x.g=x.t==='G'?{c:x.c,p:x.p,a:x.a}:gz();delete x.t});S.pp=S.pp||{};Object.values(S.pp).forEach(q=>{if(!q.sg)q.sg=q.t==='G'?{...q.s}:gz();delete q.t});S.par=Object.assign({d:200,t:2},S.par);S.us=S.us&&S.us.length?S.us:USERS();S.rq=S.rq||[];S.rq.forEach(r=>r.en=r.en||[])}
function load(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!S||!Array.isArray(S.p))S=seed();norm()}
function save(){if(SERVER)return;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const sum=a=>a.reduce((t,x)=>({p:t.p+x.p,c:t.c+x.c,a:t.a+x.a}),{p:0,c:0,a:0});
const tt=s=>s.p+s.c+s.a,at=l=>S.p.filter(x=>x.l===l),resQ=k=>at(RES).reduce((t,x)=>t+x[k],0);
const chips=s=>`<span class="ch c" title="Cinzas">${s.c}</span><span class="ch p" title="Pretas">${s.p}</span><span class="ch a" title="Azuis">${s.a}</span>`;
const emUso=()=>sum(Object.values(S.pp).filter(q=>q.on).map(q=>q.s));
const gz=()=>({c:0,p:0,a:0}),rem=r=>{const e=sum(r.en||[]);return{c:Math.max(0,r.c-e.c),p:Math.max(0,r.p-e.p),a:Math.max(0,r.a-e.a)}};
const rqSum=l=>sum(S.rq.filter(r=>r.st==='pend'&&(!l||r.pp===l)).map(rem));
const fmt=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const opts=cur=>locs.map(l=>`<option value="${l}"${l===cur?' selected':''}>${l===RES?'Reserva':l.replace('-PP',' · PP')}</option>`).join('');
const szSum=t=>{const g=sum(S.p.map(x=>x.g).concat(Object.values(S.pp).filter(q=>q.on).map(q=>q.sg||gz()))),a=sum(S.p.concat([emUso()]));return t==='G'?g:{c:a.c-g.c,p:a.p-g.p,a:a.a-g.a}};
const PG=x=>({P:{c:x.c-x.g.c,p:x.p-x.g.p,a:x.a-x.g.a},G:{...x.g}}),NC={c:'Cinza',p:'Preta',a:'Azul'};
function row(x){const v=PG(x);return `<tr><td><b>${x.id}</b></td>`+CO.flatMap(k=>['P','G'].map(z=>`<td><input type="number" min="0" value="${v[z][k]}" data-id="${x.id}" data-f="${k}${z}" aria-label="${nm[k]}s ${z}"></td>`)).join('')+`<td><b>${tt(x)}</b></td><td><select data-id="${x.id}" data-mv="1" aria-label="Mover para">${opts(x.l)}</select></td><td><button data-del="${x.id}">Excluir</button></td></tr>`}
const table=list=>list.length?`<div class="sc"><table><tr><th>Palete</th>${CO.flatMap(k=>['P','G'].map(z=>`<th>${NC[k]} ${z}</th>`)).join('')}<th>Total</th><th>Mover para</th><th></th></tr>${list.map(row).join('')}</table></div>`:'<div class="empty">Nenhum palete.</div>';
