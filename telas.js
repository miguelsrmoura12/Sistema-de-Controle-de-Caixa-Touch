/* Telas: passa-paletes, gestão, operador e render */
/* telas */
function ctl(l){const q=S.pp[l]||{on:0},sel=EM?`<select data-k2="k" aria-label="Cor">${CO.map(x=>`<option value="${x}">${nm[x]}</option>`).join('')}</select>`:'';
 return q.on?`<div class="ctl"><span class="sm">Em uso:</span>${chips(q.s)}${sel}<button data-act="troc" data-pp="${l}">Trocar (9)</button><button data-act="enc" data-pp="${l}">Encerrar</button></div>`:`<div class="ctl">${sel}<button class="pri" data-act="ini" data-pp="${l}">Iniciar passada (9)</button></div>`}
function ppCard(l,c,n){const list=at(l),on=S.pp[l]&&S.pp[l].on;return `<div class="pp${on?' on':''}"><div class="pph"><b>${c} · passa-palete ${n}</b><span class="bd">${on?'Ativa':'Parada'}</span><span class="sp"></span>${chips(sum(list))}</div>${ctl(l)}${list.length?table(list):''}</div>`}
const tag=r=>r.semIni?'<span class="tg bad">SEM CAIXAS P/ COMEÇAR</span>':r.semTroca?'<span class="tg bad">SEM CAIXAS P/ TROCAR</span>':r.falta>0?'<span class="tg wr">Abastecer</span>':'<span class="tg ok">OK</span>';
function rqTab(list,cols){return list.length?`<div class="sc"><table><tr><th>Pedido</th><th>Passa-palete</th><th>Quantidade</th>${cols.h}</tr>${list.map(r=>`<tr><td>${r.id}</td><td><b>${r.pp}</b> <span class="sm">${LVOF[r.pp]}</span></td><td>${chips(r)}</td>${cols.f(r)}</tr>`).join('')}</table></div>`:'<div class="empty">Nenhum registro.</div>'}
function vG(){const P=PLAN,crit=P.rows.filter(r=>r.crit).length;
 return `<div class="form"><label>Demanda por passa-palete (caixas/dia)<input type="number" min="0" value="${S.par.d}" data-par="d"></label><label>Trocas por dia<select data-par="t"><option${S.par.t==1?' selected':''}>1</option><option${S.par.t==2?' selected':''}>2</option></select></label><button class="pri" data-pall="1">Pedir todos</button></div>
 <p class="sm">Necessário = demanda + 9 cinzas para começar (se parada) + 9 por troca. Só cinza começa ou troca. Pretas e azuis só em emergência.</p>`+
 (P.emerg?`<div class="alert">EMERGÊNCIA: faltam ${P.tf} cinzas e a reserva livre tem ${P.av.c}. Orientar começar e trocar com pretas ou azuis.</div>`:'')+
 (crit?`<div class="alert">${crit} passa-palete(s) sem caixas para começar ou trocar.</div>`:'')+
 `<h2>Prioridade de abastecimento <span class="sm">do mais urgente ao menos urgente</span></h2><div class="sc"><table><tr><th>#</th><th>Nível</th><th>Passa-palete</th><th>Situação</th><th>No passa-palete</th><th>Necessário</th><th>Falta (cinza)</th><th>Pedir</th><th></th></tr>`+
 P.rows.map((r,i)=>`<tr class="${r.crit?'crit':''}"><td>${i+1}</td><td>${r.nivel}</td><td><b>${r.l}</b></td><td>${tag(r)}</td><td>${chips(r.st)}</td><td>${r.need}</td><td><b>${r.falta}</b></td><td>${tt(r.sug)?chips(r.sug):'-'}${tt(r.pe)?' <span class="sm">+pendente</span>':''}</td><td>${tt(r.sug)?`<button data-ped="${r.l}">Pedir</button>`:''}</td></tr>`).join('')+'</table></div>'+
 `<h2>Pedidos enviados aos operadores</h2>`+rqTab(S.rq.slice().reverse(),{h:'<th>Situação</th><th></th>',f:r=>r.st==='pend'?`<td><span class="tg wr">Pendente</span>${r.en&&r.en.length?' <span class="sm">faltam</span> '+chips(rem(r)):''}</td><td><button data-cx="${r.id}">Cancelar</button></td>`:`<td><span class="tg ok">Feito</span> ${r.op} ${fmt(r.at2)}</td><td></td>`})}
function vO(){const pend=S.rq.filter(r=>r.st==='pend'),res=at(RES),
 mine=S.rq.flatMap(r=>(r.en||[]).filter(e=>e.op===U.u).map(e=>({...e,pp:r.pp}))).sort((a,b)=>b.at-a.at),
 gt=x=>{const g=x.g||gz();return 'P '+(tt(x)-tt(g))+' · G '+tt(g)},
 pl=x=>CO.filter(k=>x[k]>0).map(k=>`${nm[k]} ${x[k]} (${x[k]-x.g[k]}P ${x.g[k]}G)`).join(', ');
 return `<h2 style="margin-top:0">Pedidos do gestor <span class="sm">${pend.length} pendentes</span></h2>`+(pend.length?`<div class="sc"><table><tr><th>Pedido</th><th>Passa-palete</th><th>Faltam</th><th>Pedido por</th><th>Palete recolhido na reserva</th></tr>`+pend.map(r=>{const m=rem(r),el=res.filter(x=>CO.some(k=>m[k]>0&&x[k]>0));
  return `<tr><td>${r.id}</td><td><b>${r.pp}</b> <span class="sm">${LVOF[r.pp]}</span></td><td>${chips(m)}</td><td>${r.by} ${fmt(r.at)}</td><td>${el.length?`<select data-k2="pal" aria-label="Palete da reserva">${el.map(x=>`<option value="${x.id}">${x.id} · ${pl(x)}</option>`).join('')}</select> <button class="pri" data-ab="${r.id}">Abastecer</button>`:'<span class="tg bad">reserva sem essas caixas</span>'}</td></tr>`}).join('')+'</table></div>':'<div class="empty">Nenhum pedido pendente.</div>')+
 `<p class="sm">Escolha o palete que você recolheu na reserva. Ele sai da reserva e fica no passa-palete do pedido (aba Mezaninos), com todas as caixas que estão nele.</p><h2>Meu histórico de abastecimento</h2>`+(mine.length?`<div class="sc"><table><tr><th>Quando</th><th>Passa-palete</th><th>Palete deixado</th><th>Caixas</th><th>Tamanhos</th></tr>`+mine.map(e=>`<tr><td>${fmt(e.at)}</td><td><b>${e.pp}</b></td><td>${e.pid}</td><td>${chips(e)}</td><td>${gt(e)}</td></tr>`).join('')+'</table></div>':'<div class="empty">Nenhum abastecimento ainda.</div>')}
function render(){
 PLAN=plano();EM=PLAN.emerg;const lg=!U;$('lg').hidden=!lg;$('app').hidden=lg;$('out').hidden=lg;$('who').textContent=U?U.n+' · '+(U.r==='g'?'Gestão':'Operador'):'';if(lg)return;
 const G=U.r==='g',tabs=G?[['sum','Resumo'],['res','Reserva'],['mez','Mezaninos'],['est','Abastecimento'],['dat','Dados']]:[['res','Reserva'],['mez','Mezaninos'],['est','Abastecimento']];
 if(!tabs.some(t=>t[0]===TAB))TAB=tabs[0][0];
 H('nav',tabs.map(([k,n])=>`<button data-tab="${k}" class="${k===TAB?'on':''}">${n}</button>`).join(''));
 const e=emUso(),r=sum(at(RES)),nv=sum(S.p.filter(x=>x.l!==RES)),all=sum(S.p.concat([e])),na=Object.values(S.pp).filter(q=>q.on).length;
 const card=(t,n,c,ex,a)=>`<div class="card" style="--c:${c}"${a||''}><b>${n}</b><span>${t}</span>${ex||''}</div>`;
 if(G)H('sum',`<div class="cards">${card('Total de caixas',tt(all),'var(--or)')}${card('Cinzas',all.c,'var(--cinza)')}${card('Pretas',all.p,'var(--preta)')}${card('Azuis',all.a,'var(--azul)')}</div>
 <h2>Por tamanho</h2><div class="cards">${card('Pequenas (P)',tt(szSum('P')),'var(--cinza)',chips(szSum('P')))}${card('Grandes (G)',tt(szSum('G')),'var(--cinza)',chips(szSum('G')))}</div>
 <h2>Onde estão</h2><div class="cards">${card('Reserva · '+at(RES).length+' paletes',tt(r),'var(--ln)',chips(r))}${card('Em uso · '+na+' passadas ativas',tt(e),'var(--or)',chips(e))}${card('Estoque nos passa-paletes',tt(nv),'var(--ln)',chips(nv))}</div>
 <h2>Mezaninos <span class="sm">toque para abrir</span></h2><div class="cards">`+Object.keys(MEZ).map(m=>{const s=sum(S.p.filter(x=>x.l.startsWith(m)));return card('Mezanino '+m,tt(s),'var(--azul)',chips(s),` data-m="${m}"`)}).join('')+'</div>'+
 (PLAN.emerg?`<div class="alert">EMERGÊNCIA: cinza insuficiente na reserva. Orientar uso de pretas ou azuis.</div>`:'')+(PLAN.rows.some(x=>x.crit)?`<div class="alert">${PLAN.rows.filter(x=>x.crit).length} passa-palete(s) sem caixas para começar ou trocar. Veja Abastecimento.</div>`:''));
 const gR=sum(at(RES).map(x=>x.g)),rg='P: '+(tt(r)-tt(gR))+' · G: '+tt(gR);
 $('hres').textContent=`Reserva: ${at(RES).length} paletes · ${tt(r)} caixas · ${rg}`;
 H('res',table(at(RES)));
 H('mez',`<div class="seg">${Object.keys(MEZ).map(m=>`<button data-m="${m}" class="${m===M?'on':''}">${m}</button>`).join('')}</div>`+MEZ[M].map((cs,i)=>{const fs=sum(S.p.filter(x=>cs.some(c=>x.l.startsWith(c+'-'))));
  return `<h2>${i+1}º andar <span class="sm">${tt(fs)} caixas</span>${chips(fs)}</h2><div class="grid">`+cs.map(c=>[1,2].map(n=>ppCard(`${c}-PP${n}`,c,n)).join('')).join('')+'</div>'}).join(''));
 H('est',G?vG():vO());
 if(G)H('usr','<div class="sc"><table><tr><th>Usuário</th><th>Perfil</th><th></th></tr>'+S.us.map(x=>`<tr><td>${x.u}</td><td>${x.r==='g'?'Gestão':'Operador'}</td><td>${x.u===U.u?'':`<button data-rmu="${x.u}">Remover</button>`}</td></tr>`).join('')+'</table></div>');
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!=='t-'+TAB);
}
