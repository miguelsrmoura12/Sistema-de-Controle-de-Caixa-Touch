'use strict';
// Servidor do Estoque Touch: API REST + SQLite embutido (node:sqlite), sem dependências.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
let DatabaseSync;try{({DatabaseSync}=require('node:sqlite'))}catch(e){console.error('Este servidor precisa do Node 22.13 ou mais novo. Sua versão: '+process.version);process.exit(1)}
const PORT=+process.env.PORT||3000,APIKEY=process.env.API_KEY||'',INDEX=path.join(__dirname,'..','index.html');
const db=new DatabaseSync(process.env.DB_FILE||path.join(__dirname,'estoque.db'));
db.exec(`pragma journal_mode=wal;
create table if not exists usuarios(usuario text primary key,hash text not null,perfil text not null check(perfil in('g','o')),nome text);
create table if not exists paletes(id text primary key,c int not null default 0,p int not null default 0,a int not null default 0,gc int not null default 0,gp int not null default 0,ga int not null default 0,local text not null);
create table if not exists passadas(pp text primary key,ativa int not null default 0,c int default 0,p int default 0,a int default 0,gc int default 0,gp int default 0,ga int default 0);
create table if not exists pedidos(id text primary key,pp text not null,c int,p int,a int,st text not null default 'pend',por text,em int,op text,feito_em int,origem text,entregas text);
create table if not exists params(k text primary key,v text);
create table if not exists movimentos(id integer primary key autoincrement,quando int,usuario text,acao text,detalhe text);`);
const q=(s,...a)=>db.prepare(s).all(...a),one=(s,...a)=>db.prepare(s).get(...a),run=(s,...a)=>db.prepare(s).run(...a);
/* migração de bancos antigos (tamanho por palete -> P e G dentro do palete) */
const cols=t=>q(`pragma table_info(${t})`).map(r=>r.name);
if(cols('paletes').includes('tam'))db.exec(`alter table paletes rename to paletes_old;create table paletes(id text primary key,c int not null default 0,p int not null default 0,a int not null default 0,gc int not null default 0,gp int not null default 0,ga int not null default 0,local text not null);insert into paletes select id,c,p,a,case when tam='G' then c else 0 end,case when tam='G' then p else 0 end,case when tam='G' then a else 0 end,local from paletes_old;drop table paletes_old;`);
if(!cols('passadas').includes('gc'))db.exec("alter table passadas add column gc int default 0;alter table passadas add column gp int default 0;alter table passadas add column ga int default 0;update passadas set gc=c,gp=p,ga=a where tam='G'");
if(!cols('pedidos').includes('entregas'))db.exec('alter table pedidos add column entregas text');
const E=(c,m)=>Object.assign(new Error(m),{code:c});
const tx=f=>{db.exec('begin immediate');try{const r=f();db.exec('commit');return r}catch(e){db.exec('rollback');throw e}};
const par=k=>one('select v from params where k=?',k).v,CO=['c','p','a'],NM={p:'preta',c:'cinza',a:'azul'};
const MEZ={CR:[['CRD','CRE'],['CRF','CRG']],PA:[['PAB','PAC'],['PAD','PAE'],['PAF','PAG']],PB:[['PBB','PBC'],['PBD','PBE'],['PBF','PBG']]};
const PPS=new Set();Object.values(MEZ).forEach(f=>f.forEach(cs=>cs.forEach(c=>{PPS.add(c+'-PP1');PPS.add(c+'-PP2')})));
const LOCS=new Set(['RESERVA',...PPS]);
const K=k=>{if(!CO.includes(k))throw E(400,'Cor inválida (use c, p ou a)');return k};
const N=v=>{const n=Number(v??0);if(!Number.isInteger(n)||n<0)throw E(400,'Quantidade inválida');return n};
const next=()=>{const n=+par('n');run("update params set v=? where k='n'",String(n+1));return n};
const log=(u,ac,d)=>run('insert into movimentos(quando,usuario,acao,detalhe) values(?,?,?,?)',Date.now(),u,ac,JSON.stringify(d));
/* senhas e tokens */
const hash=s=>{const salt=crypto.randomBytes(16);return salt.toString('hex')+':'+crypto.scryptSync(s,salt,32).toString('hex')};
const check=(s,h)=>{const [a,b]=h.split(':'),x=crypto.scryptSync(s,Buffer.from(a,'hex'),32);return crypto.timingSafeEqual(x,Buffer.from(b,'hex'))};
db.prepare("insert or ignore into params(k,v) values('n','10'),('d','200'),('t','2')").run();
if(!one("select v from params where k='secret'"))run("insert into params values('secret',?)",crypto.randomBytes(32).toString('hex'));
const SECRET=par('secret');
if(!one('select 1 x from usuarios')){const g=process.env.GESTOR_SENHA,o=process.env.OPERADOR_SENHA;
 if(!g||!o)console.warn('AVISO: usando senhas de demonstração. Defina GESTOR_SENHA e OPERADOR_SENHA antes do primeiro start.');
 [['gestor',g||'gestor123','g','Gestor'],['operador1',o||'op123','o','Operador 1'],['operador2',o||'op123','o','Operador 2']].forEach(([u,s,r,n])=>run('insert into usuarios values(?,?,?,?)',u,hash(s),r,n))}
const sign=o=>{const b=Buffer.from(JSON.stringify(o)).toString('base64url');return b+'.'+crypto.createHmac('sha256',SECRET).update(b).digest('base64url')};
const same=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
function auth(req){const k=req.headers['x-api-key'];if(APIKEY&&k&&same(k,APIKEY))return{usuario:'integracao',nome:'Integração',perfil:'g'};
 const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return null;const [b,s]=h.slice(7).split('.');if(!b||!s)return null;
 if(!same(crypto.createHmac('sha256',SECRET).update(b).digest('base64url'),s))return null;
 let o;try{o=JSON.parse(Buffer.from(b,'base64url'))}catch(e){return null}if(!o.exp||o.exp<Date.now())return null;
 return one('select usuario,perfil,coalesce(nome,usuario) nome from usuarios where usuario=?',o.u)||null}
/* regras de estoque */
function pick(l,k,n){const o=[];let r=n;for(const x of l){if(r<=0)break;const d=Math.min(x[k],r);if(d>0){o.push({id:x.id,q:d,g:Math.max(0,d-(x[k]-x['g'+k]))});r-=d}}return r>0?null:o}
const list=(local,k)=>q(`select * from paletes where local=? and ${K(k)}>0 order by rowid`,local);
function take(local,k,n){const o=pick(list(local,k),k,n);if(!o)return null;o.forEach(x=>run(`update paletes set ${k}=${k}-?,g${k}=g${k}-? where id=?`,x.q,x.g,x.id));return o}
const clean=()=>run('delete from paletes where c+p+a<=0');
function give(k,n,gn){const id='DEVOLUCAO';if(!one('select 1 x from paletes where id=?',id))run("insert into paletes(id,c,p,a,gc,gp,ga,local) values(?,0,0,0,0,0,0,'RESERVA')",id);run(`update paletes set ${K(k)}=${k}+?,g${k}=g${k}+? where id=?`,n,gn,id)}
const remaining=(r,en)=>{const o={};CO.forEach(k=>o[k]=Math.max(0,r[k]-en.reduce((t,e)=>t+e[k],0)));return o};
/* P e G dentro do mesmo palete: body {P:{c,p,a},G:{c,p,a}}; campos omitidos mantêm o valor atual */
function sizes(b,x){const P=b.P||{},G=b.G||{},o={};CO.forEach(k=>{const cp=x?x[k]-x['g'+k]:0,cg=x?x['g'+k]:0,pp=P[k]==null?cp:N(P[k]),gg=G[k]==null?cg:N(G[k]);o[k]=pp+gg;o['g'+k]=gg});return o}
function emergencia(){const D=+par('d'),T=+par('t'),st={},pe={},on={};
 q('select local l,sum(c) c from paletes group by local').forEach(r=>st[r.l]=r.c);
 q("select * from pedidos where st='pend'").forEach(r=>{pe[r.pp]=(pe[r.pp]||0)+remaining(r,JSON.parse(r.entregas||'[]')).c});
 q('select pp from passadas where ativa=1').forEach(r=>on[r.pp]=1);
 const avc=Math.max(0,(st.RESERVA||0)-Object.values(pe).reduce((a,b)=>a+b,0));
 return [...PPS].reduce((t,l)=>t+Math.max(0,D+(on[l]?0:9)+9*T-(st[l]||0)-(pe[l]||0)),0)>avc}
function passada(u,pp,acao,k){K(k);const ps=one('select * from passadas where pp=?',pp),back=()=>CO.forEach(c=>ps[c]&&give(c,ps[c],ps['g'+c]));
 if(acao==='encerrar'){if(!ps||!ps.ativa)throw E(409,'Passada não está ativa');back();run('update passadas set ativa=0,c=0,p=0,a=0,gc=0,gp=0,ga=0 where pp=?',pp);log(u.usuario,'encerrar',{pp});return{msg:pp+' encerrada: caixas devolvidas à reserva.'}}
 if(acao==='iniciar'&&ps&&ps.ativa)throw E(409,'Passada já ativa');if(acao==='trocar'&&!(ps&&ps.ativa))throw E(409,'Inicie a passada primeiro');
 if(k!=='c'&&!emergencia())throw E(409,'Só caixa cinza começa ou troca. Pretas e azuis apenas em emergência.');
 const t=take(pp,k,9);if(!t)throw E(409,'Sem 9 caixas '+NM[k]+'s neste passa-palete. Peça abastecimento.');
 if(acao==='trocar')back();const gs=t.reduce((n,x)=>n+x.g,0),v=c=>k===c?9:0,w=c=>k===c?gs:0;
 run('insert or replace into passadas(pp,ativa,c,p,a,gc,gp,ga) values(?,1,?,?,?,?,?,?)',pp,v('c'),v('p'),v('a'),w('c'),w('p'),w('a'));clean();log(u.usuario,acao,{pp,cor:k});
 return{msg:acao==='iniciar'?pp+' iniciada com 9 '+NM[k]+'s do próprio passa-palete.':pp+': troca feita, as 9 antigas voltaram à reserva.'}}
function abastecer(u,id,pid){const r=one('select * from pedidos where id=?',id);if(!r||r.st!=='pend')throw E(409,'Pedido não está pendente');
 const pl=one("select * from paletes where id=? and local='RESERVA'",String(pid||''));if(!pl)throw E(400,'Informe um palete que esteja na reserva (campo palete)');
 const en=JSON.parse(r.entregas||'[]'),m=remaining(r,en);if(!CO.some(k=>m[k]>0&&pl[k]>0))throw E(409,'Esse palete não tem as caixas que o pedido ainda precisa');
 run('update paletes set local=? where id=?',r.pp,pl.id);en.push({op:u.usuario,at:Date.now(),pid:pl.id,c:pl.c,p:pl.p,a:pl.a,g:{c:pl.gc,p:pl.gp,a:pl.ga}});
 const fim=!CO.some(k=>remaining(r,en)[k]>0);run('update pedidos set entregas=?,st=?,op=?,feito_em=? where id=?',JSON.stringify(en),fim?'ok':'pend',fim?u.usuario:r.op,fim?Date.now():r.feito_em,id);
 log(u.usuario,'abastecer',{pedido:id,pp:r.pp,palete:pl.id,c:pl.c,p:pl.p,a:pl.a});
 return{msg:'Palete '+pl.id+' deixado em '+r.pp+(fim?'. Pedido concluído.':'. Ainda faltam caixas no pedido.')}}
const pedidos=(w='',...a)=>q(`select * from pedidos ${w} order by rowid`,...a).map(r=>({id:r.id,pp:r.pp,c:r.c,p:r.p,a:r.a,st:r.st,by:r.por,at:r.em,op:r.op,at2:r.feito_em,en:JSON.parse(r.entregas||'[]')}));
const pal=r=>({id:r.id,c:r.c,p:r.p,a:r.a,l:r.local,g:{c:r.gc,p:r.gp,a:r.ga}});
const palAPI=r=>({id:r.id,local:r.local,total:{c:r.c,p:r.p,a:r.a},P:{c:r.c-r.gc,p:r.p-r.gp,a:r.a-r.ga},G:{c:r.gc,p:r.gp,a:r.ga}});
function estado(u){const pp={};q('select * from passadas').forEach(r=>pp[r.pp]={on:r.ativa,s:{c:r.c,p:r.p,a:r.a},sg:{c:r.gc,p:r.gp,a:r.ga}});
 const o={n:+par('n'),p:q('select * from paletes order by rowid').map(pal),pp,rq:pedidos(),par:{d:+par('d'),t:+par('t')}};
 if(u.perfil==='g')o.us=q('select usuario u,perfil r,coalesce(nome,usuario) n from usuarios');return o}
const S3=w=>one(`select coalesce(sum(c),0) c,coalesce(sum(p),0) p,coalesce(sum(a),0) a from paletes ${w}`);
/* rotas */
const RT=[],route=(m,re,roles,fn)=>RT.push({m,re:new RegExp('^'+re+'$'),roles,fn}),fails=new Map();
route('GET','/api/saude','pub',()=>({ok:true}));
route('POST','/api/login','pub',(u,m,b,qs,req)=>{const ip=req.socket.remoteAddress,f=fails.get(ip)||{n:0,t:0};if(Date.now()-f.t>600000)f.n=0;if(f.n>=8)throw E(429,'Muitas tentativas. Aguarde alguns minutos.');
 const r=one('select * from usuarios where usuario=?',String(b.usuario||'').toLowerCase());if(!r||!check(String(b.senha||''),r.hash)){fails.set(ip,{n:f.n+1,t:Date.now()});throw E(401,'Usuário ou senha inválidos.')}
 fails.delete(ip);return{token:sign({u:r.usuario,exp:Date.now()+43200000}),user:{u:r.usuario,n:r.nome||r.usuario,r:r.perfil}}});
route('GET','/api/me','*',u=>({user:{u:u.usuario,n:u.nome,r:u.perfil}}));
route('GET','/api/estado','*',u=>estado(u));
route('GET','/api/estoque','*',()=>{const Z='coalesce(sum(c),0) c,coalesce(sum(p),0) p,coalesce(sum(a),0) a,coalesce(sum(gc),0) gc,coalesce(sum(gp),0) gp,coalesce(sum(ga),0) ga',em=one(`select ${Z},count(*) n from passadas where ativa=1`),pl=one(`select ${Z} from paletes`),
 tot={c:pl.c+em.c,p:pl.p+em.p,a:pl.a+em.a},G={c:pl.gc+em.gc,p:pl.gp+em.gp,a:pl.ga+em.ga};
 return{total:tot,porTamanho:{P:{c:tot.c-G.c,p:tot.p-G.p,a:tot.a-G.a},G},reserva:S3("where local='RESERVA'"),nasPassaPaletes:S3("where local<>'RESERVA'"),emUso:{c:em.c,p:em.p,a:em.a},passadasAtivas:em.n,emergencia:emergencia()}});
route('GET','/api/paletes','*',(u,m,b,qs)=>(qs.get('local')?q('select * from paletes where local=? order by rowid',qs.get('local')):q('select * from paletes order by rowid')).map(palAPI));
route('POST','/api/paletes','*',(u,m,b)=>{const z=sizes(b,null),local=b.local||'RESERVA';if(z.c+z.p+z.a<1)throw E(400,'Informe ao menos uma caixa (P ou G)');if(!LOCS.has(local))throw E(400,'Local inválido');
 let id=String(b.id||'').trim()||'P'+String(next()).padStart(3,'0');if(one('select 1 x from paletes where id=?',id))id+='-'+next();
 run('insert into paletes(id,c,p,a,gc,gp,ga,local) values(?,?,?,?,?,?,?,?)',id,z.c,z.p,z.a,z.gc,z.gp,z.ga,local);log(u.usuario,'palete+',{id,local,...z});return{msg:'Palete '+id+' adicionado.',id}});
route('PATCH','/api/paletes/([^/]+)','*',(u,m,b)=>{const x=one('select * from paletes where id=?',m[0]);if(!x)throw E(404,'Palete não encontrado');
 const z=sizes(b,x),local=b.local??x.local;if(!LOCS.has(local))throw E(400,'Local inválido');
 run('update paletes set c=?,p=?,a=?,gc=?,gp=?,ga=?,local=? where id=?',z.c,z.p,z.a,z.gc,z.gp,z.ga,local,x.id);log(u.usuario,'palete~',{id:x.id,local,...z});return{msg:'Palete atualizado.'}});
route('DELETE','/api/paletes/([^/]+)','*',(u,m)=>{if(!run('delete from paletes where id=?',m[0]).changes)throw E(404,'Palete não encontrado');log(u.usuario,'palete-',{id:m[0]});return{msg:'Palete excluído.'}});
route('POST','/api/passadas/([A-Z]{3}-PP[12])/(iniciar|trocar|encerrar)','*',(u,m,b)=>{if(!PPS.has(m[0]))throw E(400,'Passa-palete inválido');return passada(u,m[0],m[1],b.cor||'c')});
route('GET','/api/pedidos','*',(u,m,b,qs)=>qs.get('status')?pedidos('where st=?',qs.get('status')):pedidos());
route('POST','/api/pedidos',['g'],(u,m,b)=>{const L=Array.isArray(b.pedidos)?b.pedidos:[b];if(!L.length)throw E(400,'Nenhum pedido');
 L.forEach(x=>{if(!PPS.has(x.pp))throw E(400,'Passa-palete inválido: '+x.pp);const c=N(x.c),p=N(x.p),a=N(x.a);if(c+p+a<1)throw E(400,'Pedido sem quantidade para '+x.pp);
  const id='R'+String(next()).padStart(3,'0');run('insert into pedidos(id,pp,c,p,a,por,em) values(?,?,?,?,?,?,?)',id,x.pp,c,p,a,u.usuario,Date.now());log(u.usuario,'pedido',{id,pp:x.pp,c,p,a})});
 return{msg:L.length+' pedido(s) criado(s).'}});
route('DELETE','/api/pedidos/([^/]+)',['g'],(u,m)=>{if(!run("delete from pedidos where id=? and st='pend'",m[0]).changes)throw E(404,'Pedido pendente não encontrado');log(u.usuario,'pedido-',{id:m[0]});return{msg:'Pedido cancelado.'}});
route('POST','/api/pedidos/([^/]+)/abastecer','*',(u,m,b)=>abastecer(u,m[0],b.palete));
route('GET','/api/historico','*',(u,m,b,qs)=>{const w=u.perfil==='g'?qs.get('usuario'):u.usuario;return(w?q('select * from movimentos where usuario=? order by id desc limit 200',w):q('select * from movimentos order by id desc limit 200')).map(x=>({...x,detalhe:JSON.parse(x.detalhe)}))});
route('PUT','/api/parametros',['g'],(u,m,b)=>{if(b.d!=null)run("update params set v=? where k='d'",String(N(b.d)));if(b.t!=null){if(![1,2].includes(+b.t))throw E(400,'Trocas por dia: 1 ou 2');run("update params set v=? where k='t'",String(+b.t))}log(u.usuario,'parametros',b);return{msg:'Parâmetros salvos.'}});
route('GET','/api/usuarios',['g'],()=>q('select usuario,perfil,coalesce(nome,usuario) nome from usuarios'));
route('POST','/api/usuarios',['g'],(u,m,b)=>{const n=String(b.usuario||'').toLowerCase();if(!/^[a-z0-9._-]{2,30}$/.test(n))throw E(400,'Usuário inválido (2 a 30 letras, números, . _ -)');if(String(b.senha||'').length<6)throw E(400,'Senha com ao menos 6 caracteres');if(!['g','o'].includes(b.perfil))throw E(400,'Perfil inválido (g ou o)');
 if(one('select 1 x from usuarios where usuario=?',n))throw E(409,'Usuário já existe');run('insert into usuarios values(?,?,?,?)',n,hash(b.senha),b.perfil,b.nome||n);log(u.usuario,'usuario+',{usuario:n,perfil:b.perfil});return{msg:'Usuário criado.'}});
route('DELETE','/api/usuarios/([^/]+)',['g'],(u,m)=>{if(m[0]===u.usuario)throw E(400,'Você não pode remover o próprio usuário');if(!run('delete from usuarios where usuario=?',m[0]).changes)throw E(404,'Usuário não encontrado');log(u.usuario,'usuario-',{usuario:m[0]});return{msg:'Usuário removido.'}});
route('POST','/api/zerar',['g'],u=>{['paletes','passadas','pedidos'].forEach(t=>db.exec('delete from '+t));log(u.usuario,'zerar',{});return{msg:'Estoque zerado.'}});
const body=req=>new Promise(r=>{let s='';req.on('data',c=>{s+=c;if(s.length>1e6)req.destroy()});req.on('end',()=>{try{r(JSON.parse(s||'{}'))}catch(e){r({})}})});
http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x'),send=(c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(o))};
 try{if(!url.pathname.startsWith('/api/')){const ROOT=path.join(__dirname,'..'),TY={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'},f=path.join(ROOT,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname)),ok=req.method==='GET'&&TY[path.extname(f)]&&(f===path.join(ROOT,'index.html')||f.startsWith(path.join(ROOT,'css')+path.sep)||f.startsWith(path.join(ROOT,'js')+path.sep))&&fs.existsSync(f);
  if(ok){res.writeHead(200,{'Content-Type':TY[path.extname(f)]});return res.end(fs.readFileSync(f))}res.writeHead(404);return res.end('Não encontrado')}
  const rt=RT.find(r=>r.m===req.method&&r.re.test(url.pathname));if(!rt)return send(404,{erro:'Rota não encontrada'});
  let u=null;if(rt.roles!=='pub'){u=auth(req);if(!u)return send(401,{erro:'Não autenticado'});if(rt.roles!=='*'&&!rt.roles.includes(u.perfil))return send(403,{erro:'Sem permissão para esta ação'})}
  const b=await body(req),m=url.pathname.match(rt.re).slice(1).map(decodeURIComponent);send(200,tx(()=>rt.fn(u,m,b,url.searchParams,req)))}
 catch(e){send(e.code||500,{erro:e.code?e.message:'Erro interno'});if(!e.code)console.error(e)}}).listen(PORT,()=>console.log('Estoque Touch em http://localhost:'+PORT));
