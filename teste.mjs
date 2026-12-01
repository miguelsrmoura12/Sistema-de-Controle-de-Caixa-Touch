import {spawn} from 'node:child_process';import assert from 'node:assert/strict';import fs from 'node:fs';
const DB='/tmp/estoque-teste.db';for(const f of [DB,DB+'-wal',DB+'-shm'])fs.rmSync(f,{force:true});
const PORT=3999,B='http://localhost:'+PORT;
const srv=spawn(process.execPath,['server/server.js'],{env:{...process.env,PORT,DB_FILE:DB},stdio:'ignore'});
const call=async(m,p,b,t)=>{const r=await fetch(B+p,{method:m,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json()}};
const est=async t=>(await call('GET','/api/estado',null,t)).j;
try{
 for(let i=0;i<40;i++){try{if((await fetch(B+'/api/saude')).ok)break}catch(e){await new Promise(r=>setTimeout(r,150))}}
 for(const [u,tp] of [['/','text/html'],['/css/style.css','text/css'],['/js/app.js',null],['/js/eventos.js','javascript'],['/server/server.js',null],['/..%2Fpackage.json',null]]){const r=await fetch(B+u);if(tp)assert.ok(r.ok&&r.headers.get('content-type').includes(tp),u);else assert.equal(r.status,404,u)}
 const g=(await call('POST','/api/login',{usuario:'gestor',senha:'gestor123'})).j.token,o=(await call('POST','/api/login',{usuario:'operador1',senha:'op123'})).j.token;
 assert.ok(g&&o,'login');
 assert.equal((await call('POST','/api/login',{usuario:'gestor',senha:'errada'})).s,401);
 assert.equal((await call('GET','/api/estado')).s,401);
 // palete com P e G misturadas
 await call('POST','/api/paletes',{id:'R1',local:'RESERVA',P:{c:70},G:{c:30}},g);
 await call('POST','/api/paletes',{id:'R2',local:'RESERVA',P:{p:50}},g);
 let e=await est(g),r1=e.p.find(x=>x.id==='R1');assert.equal(r1.c,100);assert.equal(r1.g.c,30,'30 grandes dentro do palete');
 assert.equal((await call('POST','/api/pedidos',{pedidos:[{pp:'CRD-PP1',c:60}]},o)).s,403,'operador não cria pedido');
 assert.equal((await call('POST','/api/pedidos',{pedidos:[{pp:'CRD-PP1',c:60}]},g)).s,200);
 e=await est(o);const rid=e.rq[0].id;assert.equal(e.us,undefined,'operador não vê usuários');
 assert.equal((await call('POST','/api/pedidos/'+rid+'/abastecer',{},o)).s,400,'precisa informar o palete');
 assert.equal((await call('POST','/api/pedidos/'+rid+'/abastecer',{palete:'R2'},o)).s,409,'palete sem cinza');
 assert.equal((await call('POST','/api/pedidos/'+rid+'/abastecer',{palete:'R1'},o)).s,200);
 e=await est(o);assert.equal(e.p.find(x=>x.id==='R1').l,'CRD-PP1','palete foi para o passa-palete');assert.equal(e.rq[0].st,'ok');
 assert.equal((await call('POST','/api/passadas/CRD-PP1/iniciar',{cor:'c'},o)).s,200);
 e=await est(o);assert.equal(e.pp['CRD-PP1'].on,1);assert.equal(e.p.find(x=>x.id==='R1').c,91);
 assert.equal((await call('POST','/api/passadas/CRD-PP2/iniciar',{cor:'c'},o)).s,409,'sem caixas no passa-palete');
 assert.equal((await call('POST','/api/passadas/CRD-PP1/iniciar',{cor:'z'},o)).s,400);
 const s=(await call('GET','/api/estoque',null,g)).j;
 assert.equal(s.total.c,100);assert.equal(s.porTamanho.G.c,30);assert.equal(s.porTamanho.P.c,70);assert.equal(s.emUso.c,9);assert.equal(s.passadasAtivas,1);
 // pedido maior que um palete: entrega parcial com dois paletes
 await call('POST','/api/paletes',{id:'R3',local:'RESERVA',P:{c:50}},g);await call('POST','/api/paletes',{id:'R4',local:'RESERVA',G:{c:40}},g);
 await call('POST','/api/pedidos',{pedidos:[{pp:'PAB-PP1',c:80}]},g);e=await est(o);const r2=e.rq.find(x=>x.pp==='PAB-PP1').id;
 await call('POST','/api/pedidos/'+r2+'/abastecer',{palete:'R3'},o);e=await est(o);assert.equal(e.rq.find(x=>x.id===r2).st,'pend','ainda faltam 30');
 await call('POST','/api/pedidos/'+r2+'/abastecer',{palete:'R4'},o);e=await est(o);assert.equal(e.rq.find(x=>x.id===r2).st,'ok');
 assert.deepEqual(e.p.filter(x=>x.l==='PAB-PP1').map(x=>x.id).sort(),['R3','R4']);
 assert.ok((await call('GET','/api/historico',null,o)).j.some(x=>x.acao==='abastecer'));
 console.log('OK: todos os testes passaram');
}catch(err){console.error('FALHA:',err.message);process.exitCode=1}finally{srv.kill()}
