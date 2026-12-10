// ===== Oberfläche, Aktionen, Start =====
const DK={gpu:'draft',cpu:'cdraft',ram:'rdraft',ssd:'sdraft',mb:'mdraft',psu:'pdraft',case:'kdraft',pc:'pcdraft'};const D=t=>S[DK[t]];
const VB=(t,d)=>TYPES[t].vb?TYPES[t].vb(d):'0 0 480 262';
const seg=(path,label,opts,note='')=>{const [t,f]=path.split('.'),d=D(t);return `<div class="fld"><span class="lh"><span>${label}</span>${note?`<small>${note}</small>`:''}</span><div class="seg">${opts.map(o=>`<button data-act="set" data-v="${path}|${o.v}" aria-pressed="${String(d[f])===String(o.v)}" ${o.dis?'disabled':''}>${o.sw?`<i style="background:${o.sw}"></i>`:''}<span>${o.t}</span>${o.s?`<small>${o.s}</small>`:''}</button>`).join('')}</div></div>`};
const rng=(path,label,min,max,step,val,note='')=>{const [t,f]=path.split('.');return `<label class="fld"><span class="lh"><span>${label}</span><b class="num" id="o_${t}_${f}">${TYPES[t].fmt[f](D(t)[f])}</b></span><input type="range" data-f="${path}" min="${min}" max="${max}" step="${step}" value="${val}">${note?`<small>${note}</small>`:''}</label>`};
const meter=(lbl,val,max,txt,bad)=>`<div><div class="lh"><span class="mut">${lbl}</span><b class="${bad?'bad':''}">${txt}</b></div><div class="meter"><i style="width:${Math.min(100,val/max*100)}%;background:${bad?'var(--bad)':val/max>0.8?'var(--cu)':'var(--ok)'}"></i></div></div>`;
const finalPage=(t,d,unit,num=6)=>`<h2>${num} · Produktion & Preis</h2><label class="fld">Name der ${unit}<input type="text" id="dName" maxlength="20" value="${esc(d.name)}"></label>
 <dl class="rows" id="costRows"></dl>
 <label class="fld"><span class="lh"><span>Verkaufspreis (CHF)</span><small id="margin"></small></span><input type="number" id="dPrice" inputmode="numeric" min="1" value="${d.price}"></label>
 ${varPick(t,d)}
 <label class="fld"><span class="lh"><span>Erste Produktion</span><b class="num" id="o_qty">${fN(d.qty)} Stück</b></span><input type="range" data-q="draft:${t}" min="0" max="100" step="1" value="${qIdx(t,d.qty)}"><small>Wird während der Entwicklung hergestellt. Danach kannst du beliebig oft nachproduzieren.</small></label>
 <dl class="rows" id="totRows"></dl><button class="pri" id="dGo" data-act="launch" data-v="${t}"></button><small id="dHint"></small>`;

// ---- Varianten: ein Modell in mehreren Ausführungen (z. B. 8 und 16 GB) ----
const vEq=(a,b)=>String(a)===String(b);
const varPick=(t,d)=>{const V=TYPES[t].variants;if(!V)return '';const o=V.opts(d),vs=d.vars||[];if(o.length<2)return '';
 return `<div class="fld"><span class="lh"><span>Weitere Varianten</span><small>Gleiches Modell in anderer Ausführung. Je Variante +15 % Entwicklung, halbe Stückzahl, Preis passend zu den Kosten.</small></span><div class="seg">${o.map(v=>{const main=vEq(v,d[V.f]);return `<button data-act="vtog" data-v="${t}|${v}" aria-pressed="${main||vs.some(x=>vEq(x,v))}" ${main?'disabled':''}><span>${esc(String(V.label(v)))}</span>${main?'<small>Hauptmodell</small>':''}</button>`}).join('')}</div></div>`};
function plan(t,d){const T=TYPES[t],V=T.variants,base=T.fix(d),spB=T.spec(base),out=[{d:JSON.parse(JSON.stringify(base)),sp:spB,qty:d.qty,price:d.price}];
 if(V)(d.vars||[]).filter(v=>!vEq(v,base[V.f])).forEach(v=>{let x=JSON.parse(JSON.stringify(base));x[V.f]=v;x=T.fix(x);if(!vEq(x[V.f],v))return;const sp=T.spec(x);
  out.push({d:x,sp,qty:Math.max(10,rq(d.qty*0.5)),price:Math.max(1,Math.round(d.price*sp.cost/Math.max(1,spB.cost)))})});
 if(out.length>1)out.forEach(o=>o.d.name=(d.name.trim()+' '+V.label(o.d[V.f])).slice(0,44));else out[0].d.name=d.name.trim();
 return{out,dc:Math.round(T.devCost(base)*(1+0.15*(out.length-1))),prod:out.reduce((a,o)=>a+o.qty*o.sp.cost,0)}}
// zusätzliche Varianten für die bestehenden Typen
TYPES.gpu.variants={f:'vram',label:v=>fV(v),opts:d=>vSteps(d.m)};
TYPES.ram.variants={f:'cap',label:v=>{const c=RAM_CAP[v];return c>=1?fN(c)+' GB':Math.round(c*1000)+' MB'},opts:d=>RAM_CAP.map((v,i)=>i).filter(i=>i<=S.tech.rd)};
TYPES.ssd.variants={f:'cap',label:v=>SSD_CAP[v]>=1024?fN(SSD_CAP[v]/1024)+' TB':SSD_CAP[v]+' GB',opts:d=>SSD_CAP.map((v,i)=>i).filter(i=>SSD_CAP[i]<=ssdMaxCap(d))};
TYPES.cpu.variants={f:'cores',label:v=>v+' Kerne',opts:d=>CORE_STEPS.slice(0,S.tech.mc+1)};
TYPES.mb.variants={f:'form',label:v=>MFORM[v].n,opts:d=>[1,0,2]};

// ---- Labor ----
function labView(){if(TYPES[S.labType].lock&&TYPES[S.labType].lock())S.labType='gpu';const t=S.labType,T=TYPES[t],d=T.fix(D(t)),st=Math.min(S.steps[t]||0,T.steps.length-1),last=T.steps.length-1;
 const kinds=[['pc','Fertig-PC'],['gpu','Grafikkarte'],['cpu','CPU'],['mb','Mainboard'],['ram','RAM'],['ssd','SSD'],['case','Gehäuse'],['psu','Netzteil']];
 return `<div class="seg" style="margin-bottom:10px">${kinds.map(([k,n])=>{const K=TYPES[k],lk=K&&K.lock?K.lock():'';return `<button data-act="labType" data-v="${k}" aria-pressed="${k===t}" ${k==='pc'?'class="labPC"':''} ${K&&!lk?'':'disabled'}><span>${n}</span><small>${!K?'kommt bald':lk?lk:prodsOf(k).length+' / '+MAXPROD+' Modelle'}</small></button>`}).join('')}</div>
 <div class="labTop"><div class="gpuBox"><svg id="gpu" viewBox="${VB(t,d)}" role="img" aria-label="Deine ${T.label}"></svg></div><div class="chips" id="sum"></div></div>
 <ol class="steps">${T.steps.map((s,i)=>`<li><button data-act="step" data-v="${t}:${i}" class="${i===st?'on':i<st?'done':''}">${i+1}. ${s}</button></li>`).join('')}</ol>
 <div class="pan ctl">${T.pages[st](d)}</div>
 <div class="btns nav2"><button data-act="step" data-v="${t}:${st-1}" ${st?'':'disabled'}>← Zurück</button>${st<last?`<button class="pri" data-act="step" data-v="${t}:${st+1}">Weiter: ${T.steps[st+1]} →</button>`:''}</div>`}
function updLab(){if(!$('gpu'))return;const t=S.labType,T=TYPES[t],d=T.fix(D(t)),sp=T.spec(d);
 const sig=t+T.sig(d,sp);if(sig!==lastSig||!$('gpu').firstChild){lastSig=sig;$('gpu').setAttribute('viewBox',VB(t,d));$('gpu').innerHTML=T.draw(d,sp,d.name||'?','L',false)}
 $('sum').innerHTML=T.sum(d,sp);
 Object.keys(T.fmt).forEach(f=>{const el=$('o_'+t+'_'+f);if(el)el.textContent=T.fmt[f](d[f])});
 T.info(d,sp);
 if($('costRows')){const PL=plan(t,d),dc=PL.dc,prod=PL.prod,tot=dc+prod,rv=review(t,d,d.price),full=prodsOf(t).length+PL.out.length>MAXPROD,mo=T.devMo(d),nv=PL.out.length,broken=t==='pc'&&sp.bad;
  $('costRows').innerHTML=T.rows(sp.parts).map(([a,b])=>`<div><dt>${a}</dt><dd>${chf(b)}</dd></div>`).join('')+`<div class="sum"><dt>Produktionspreis pro Stück</dt><dd>${chf(sp.cost)}</dd></div>`;
  $('margin').innerHTML=`Gewinn pro Stück: <b class="${d.price>sp.cost?'ok':'bad'}">${chf(d.price-sp.cost)}</b>`;
  $('totRows').innerHTML=`<div><dt>Entwicklung (einmalig)</dt><dd>${chf(dc)}</dd></div>${nv>1?PL.out.map(o=>`<div><dt>${esc(o.d.name)}<br><small class="mut">${fN(o.qty)} Stück · Stückkosten ${chf(o.sp.cost)}</small></dt><dd>${chf(o.price)}<br><small class="mut">Verkaufspreis</small></dd></div>`).join(''):''}<div><dt>Produktion ${nv>1?nv+' Varianten':fN(d.qty)+' Stück'}</dt><dd>${chf(prod)}</dd></div><div><dt>Davon brauchbar (Ausbeute ${Math.round(yieldOf(d.n)*100)} %)</dt><dd>${fN(Math.floor(d.qty*yieldOf(d.n)))} Stück</dd></div><div><dt>Entwicklungszeit</dt><dd>${mo} Monate</dd></div><div class="sum"><dt>Total</dt><dd>${chf(tot)}</dd></div><div><dt>Erwartete Review (heute)</dt><dd class="${rv>=70?'ok':rv<40?'bad':''}">${rv} / 100</dd></div>`;
  $('dGo').textContent=`Entwicklung starten · ${chf(tot)}`;$('dGo').disabled=!canPay(tot)||full||!d.name.trim()||!(d.price>0)||broken;
  $('dHint').textContent=broken?'Die Teile passen nicht zusammen. Sieh dir die Probleme oben an.':full?`Maximal ${MAXPROD} ${T.plural} gleichzeitig. Stelle eine unter Produkte ein.`:!canPay(tot)?`Dein Kreditrahmen reicht nicht (bis −${fN(dispo())}). Wähle eine kleinere Stückzahl.`:`In ${mo} ${mo===1?'Monat':'Monaten'} ${nv>1?'kommen alle '+nv+' Varianten':'kommt '+T.art}in den Handel.`+(S.money<tot?` Du gehst damit ins Minus: Kapital danach ${chf(S.money-tot)}.`:'')}}

// ---- Forschung ----
function resView(){const fr=freeSci(),Y=curYear(),full=S.eng+S.mkt>=OFF[S.office].cap,labFull=S.proj.length>=maxProj();
 const run=S.proj.map(p=>{const r=RL.find(x=>x.id===p.id),pc=(1-p.left/p.mo)*100;return `<div style="margin:8px 0"><div class="lh"><b>${r.name}</b><small>noch ${p.left} ${p.left===1?'Monat':'Monate'} · ${p.sci} Wissenschaftler</small></div><div class="meter"><i style="width:${Math.max(4,pc)}%;background:var(--cu)"></i></div></div>`}).join('');
 const row=r=>{const rn=S.proj.find(p=>p.id===r.id),lockY=r.year>Y,lockR=r.req&&!isDone(r.req),c=resCost(r);
  let st;if(rn)st=`<span class="tag" style="background:#3d3418;color:#ffe2b3">läuft · noch ${rn.left} Mo</span>`;
  else if(lockY)st=`<span class="tag">ab ${r.year}</span>`;
  else if(lockR)st=`<span class="tag">zuerst ${r.req.name}</span>`;
  else st=`<button class="pri" data-act="research" data-v="${r.id}" ${fr<r.sci||!canPay(c)||labFull?'disabled':''} style="min-height:40px">Starten</button>`;
  return `<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px dashed #22704f88;padding:8px 0"><div><b>${r.name}</b><br><small>${r.desc}</small><br><small class="num">${r.mo} ${r.mo===1?'Monat':'Monate'} · ${r.sci} Wissenschaftler · ${chf(c)}${!rn&&!lockY&&!lockR&&fr<r.sci?' · <span class="bad">zu wenig frei</span>':''}</small></div>${st}</div>`};
 const groups=[['pc','Fertig-PC'],['gpu','Grafikkarte'],['cpu','CPU'],['mb','Mainboard'],['ram','RAM'],['ssd','SSD'],['case','Gehäuse'],['psu','Netzteil'],['both','Gemeinsam']];
 return `<h2>Forschung</h2><div class="grid2"><div class="pan"><h3>Wissenschaftler: ${S.eng}</h3><p class="mut" style="margin:4px 0">${fr} frei, ${S.eng-fr} forschen gerade. Jedes Projekt braucht seine Wissenschaftler, bis es fertig ist, und kostet Material. Lohn ${chf(2500*wageMult())} pro Monat (du als Gründer arbeitest gratis).</p>
 <div class="btns"><button data-act="hire" data-v="eng:1" ${full||!canPay(sciFee())?'disabled':''}>+1 einstellen · ${chf(sciFee())}</button><button data-act="hire" data-v="eng:5" ${S.eng+S.mkt+5>OFF[S.office].cap||!canPay(sciFee()*5)?'disabled':''}>+5</button><button data-act="hire" data-v="eng:-1" ${fr<1||S.eng<=1?'disabled':''}>−1 entlassen</button></div>${full?'<small class="bad">Kein Platz mehr: Zieh unter Firma in einen grösseren Standort.</small>':''}</div>
 <div class="pan"><h3>Laufende Projekte: ${S.proj.length} / ${maxProj()} Labore</h3>${run||'<p class="mut" style="margin:4px 0">Gerade wird nichts erforscht.</p>'}${labFull?`<small class="bad">Alle Labore belegt. ${OFF[S.office+1]?'Ein grösserer Standort bringt mehr Labore.':''}</small>`:`<small class="mut">Standort ${OFF[S.office].n}: ${maxProj()} ${maxProj()===1?'Labor':'Labore'} gleichzeitig.</small>`}</div></div>
 <div class="seg" style="margin:12px 0">${groups.map(([g,n])=>{const it=RL.filter(r=>r.group===g),av=it.filter(r=>!isDone(r)&&r.year<=Y&&!(r.req&&!isDone(r.req))&&!S.proj.some(p=>p.id===r.id)).length;return `<button data-act="resTab" data-v="${g}" aria-pressed="${resTab===g}"><span>${n}</span><small>${it.filter(isDone).length}/${it.length} erforscht${av?` · ${av} bereit`:''}</small></button>`}).join('')}</div>
 <div class="grid2">${CATS.filter(c=>c[3]===resTab).map(([c,nm,ds])=>{const it=RL.filter(r=>r.cat===c).sort((a,b)=>a.year-b.year),done=it.filter(isDone),open=it.filter(r=>!isDone(r)),show=open.slice(0,4);
  return `<div class="pan"><h3>${nm}</h3><p class="mut" style="margin:2px 0 6px">${ds}</p>${done.length?`<p style="margin:0 0 6px"><span class="ok">✓</span> <small>${done.map(r=>r.name).join(', ')}</small></p>`:''}${show.map(row).join('')}${open.length>4?`<small class="mut">… und ${open.length-4} weitere bis ${open[open.length-1].year}</small>`:''}${!open.length?'<p class="ok" style="margin:0">Alles erforscht.</p>':''}</div>`}).join('')}</div>`}

// ---- Produkte ----
function prodCard(p){const t=p.type||'gpu',T=TYPES[t],sp=T.spec(p),era=eraPerf(t),q1=rq(nice(Math.max(200,market(t))*0.05)),rq0=p.rq||q1,vb=VB(t,p);
 if(p.dev>0)return `<div class="pan"><div class="lh"><h3>${esc(p.name)}</h3><span class="tag" style="background:#3d3418;color:#ffe2b3">In Entwicklung</span></div>
  <svg viewBox="${vb}" style="width:100%;height:auto;opacity:.75">${T.draw(p,sp,p.name,p.id,true)}</svg>
  <div class="lh"><span>Noch ${p.dev} ${p.dev===1?'Monat':'Monate'}</span><small>${fN(p.firstQty)} Stück werden hergestellt</small></div><div class="meter"><i style="width:${Math.max(4,(1-p.dev/p.devMo)*100)}%;background:var(--cu)"></i></div>
  <div class="btns"><button data-act="price" data-v="${p.id}:0.9">Preis −10 %</button><button data-act="price" data-v="${p.id}:1.1">Preis +10 %</button><span class="tag">${chf(p.price)}</span></div></div>`;
 return `<div class="pan"><div class="lh"><h3>${esc(p.name)}</h3><span class="tag">Review ${p.review}</span></div>
 <svg viewBox="${vb}" style="width:100%;height:auto">${T.draw(p,sp,p.name,p.id,true)}</svg>
 <dl class="rows"><div><dt>Leistung</dt><dd>${Math.round(sp.perf/era*100)} % vom Standard</dd></div>
 <div><dt>Preis</dt><dd>${chf(p.price)}</dd></div><div><dt>Stückkosten</dt><dd>${chf(sp.cost)}</dd></div>
 <div><dt>Lager</dt><dd class="${p.stock?'':'bad'}">${fN(p.stock)}${p.stock?'':' · ausverkauft'}${p.inc?` <span class="ok">(+${fN(p.inc)} kommen)</span>`:''}</dd></div>
 <div><dt>Verkauft (letzter Monat)</dt><dd>${fN(p.lastSold||0)}${p.miss?` <span class="bad">(+${fN(p.miss)} verpasst)</span>`:''}</dd></div>
 <div><dt>Total verkauft</dt><dd>${fN(p.sold)}</dd></div>${p.seg&&p.lastSold?`<div><dt>Wer kauft?</dt><dd>${SEGS.map((g,i)=>`${g.n} ${Math.round(p.seg[i]/Math.max(1,p.seg[0]+p.seg[1]+p.seg[2])*100)} %`).join('<br>')}</dd></div>`:''}${t==='pc'&&p.parts?`<div><dt>Teile</dt><dd>${PSLOTS.filter(k=>p.parts[k]).map(k=>esc(p.parts[k].name)+(p.parts[k].own?' <span class="ok">●</span>':'')).join('<br>')}</dd></div>`:''}</dl>
 <div class="btns"><button data-act="price" data-v="${p.id}:0.9">Preis −10 %</button><button data-act="price" data-v="${p.id}:1.1">Preis +10 %</button></div>
 ${true?`<p class="mut" style="margin:10px 0 0">Nachproduktion · Ausbeute ${Math.round(yieldOf(p.n)*100)} % · Lieferung nächsten Monat</p><div class="ctl" style="margin-top:6px"><label class="fld"><span class="lh"><span>Menge</span><b class="num" id="oq_${p.id}">${fN(rq0)} Stück</b></span><input type="range" data-q="${p.id}" min="0" max="100" step="1" value="${qIdx(t,rq0)}"></label></div><div class="btns" style="margin-top:6px"><button class="pri" id="ob_${p.id}" data-act="order" data-v="${p.id}" ${canPay(rq0*sp.cost)&&!p.inc?'':'disabled'}>${p.inc?'Lieferung unterwegs':'Nachproduzieren · '+chf(rq0*sp.cost)}</button></div>`:'<p class="mut" style="margin:10px 0 0">Keine Nachproduktion mehr möglich.</p>'}
 <div class="btns"><button data-act="retire" data-v="${p.id}">${armed==='retire:'+p.id?'Wirklich einstellen?':'Einstellen'}</button></div></div>`}
const openP=new Set();
function prodRow(p){const st=p.dev>0?`<span class="tag" style="background:#3d3418;color:#ffe2b3">noch ${p.dev} Mo</span>`:p.stock?`<span class="num">${fN(p.stock)} Lager</span>`:'<span class="bad">ausverkauft</span>',o=openP.has(p.id);
 return `<details class="prow" data-pid="${p.id}" ${o?'open':''}><summary><i class="dot" style="background:${p.type==='pc'&&p.parts&&p.parts.case&&p.parts.case.d?p.parts.case.d.color:p.color||p.label||'#e3a857'}"></i><span><b>${esc(p.name)}</b>${p.dev>0?'':` <small class="mut">· Review ${p.review}</small>`}</span><span class="num hm">${chf(p.price)}</span><span class="num">${p.dev>0?'':fN(p.lastSold||0)+' / Mo'}${p.miss?' <span class="bad">!</span>':''}</span>${st}</summary>${o?prodCard(p):''}</details>`}
function prodView(){if(!S.prods.length)return `<div class="pan"><h2>Noch keine Produkte</h2><p>Entwirf im Labor dein erstes Produkt, zum Beispiel einen Fertig-PC aus zugekauften Teilen oder eine eigene Grafikkarte.</p><button class="pri" data-act="tab" data-v="lab">Zum Labor</button></div>`;
 return '<p class="mut" style="margin:0 0 6px">Tippe auf ein Produkt für Details, Preis und Nachproduktion.</p>'+Object.values(TYPES).map(T=>{const ps=prodsOf(T.key);if(!ps.length)return '';const sold=ps.reduce((a,p)=>a+(p.lastSold||0),0);
  return `<h2 style="margin-top:14px">${T.plural} <small class="mut">${ps.length} / ${MAXPROD} · ${fN(sold)} verkauft letzten Monat</small></h2>${ps.map(prodRow).join('')}`}).join('')}

// ---- Markt ----
function mktView(){const L=S.last;
 const part=T=>{const t=T.key,u=L&&L.units&&L.units[t]||{},tot=Object.values(u).reduce((a,b)=>a+b,0)||1,cols={Du:'#e3a857'},era=eraPerf(t);S.comps.filter(c=>c.type===t).forEach(c=>cols[c.name]=c.col);
  const bars=Object.keys(cols).map(k=>{const pc=(u[k]||0)/tot*100;return `<div class="bar"><span>${k}</span><span><b style="width:${Math.max(pc,0.5)}%;background:${cols[k]}"></b></span><span class="num">${pc.toFixed(1)} %</span></div>`}).join('');
  return `<h2 style="margin-top:6px">${T.plural}</h2><div class="grid2" style="margin-bottom:14px"><div class="pan"><h3>Marktanteil</h3>${bars}<p class="mut" style="margin:8px 0 0">Kunden: ${SEGS.map(g=>`${g.n} ${Math.round(g.sh*100)} %${g.bud<4?' (bis ca. '+chf(refPrice(t)*g.bud)+')':''}`).join(' · ')}</p><p class="mut">Markt: ${fN(market(t))} ${T.plural} pro Monat · üblicher Preis ${chf(refPrice(t))}${t==='gpu'&&evOn('crypto')?' · Krypto-Boom':''}${t==='gpu'&&evOn('crash')?' · Krypto-Crash':''}</p></div>
  ${S.comps.filter(c=>c.type===t&&cardsOf(c).length).map(c=>`<div class="pan"><h3 style="color:${c.col}">${c.name}</h3><dl class="rows" style="margin-top:8px">${cardsOf(c).map(k=>{const sp=T.spec(k);return `<div><dt>${esc(k.name)}<br><small class="mut">${T.tech?T.tech(k):''}</small></dt><dd>${chf(k.price)}<br><small class="mut">${Math.round(sp.perf*k.q/era*100)} % Leistung</small></dd></div>`}).join('')}</dl></div>`).join('')}</div>`};
 return `<div class="pan" style="margin-bottom:12px"><h3>Letzter Monat</h3>${L?`<dl class="rows" style="margin-top:6px">${Object.values(TYPES).map(T=>`<div><dt>Umsatz ${T.plural}</dt><dd class="ok">${chf(L.revT?L.revT[T.key]||0:0)}</dd></div>`).join('')}<div><dt>Löhne, Miete, Zinsen</dt><dd>${chf(L.run)}</dd></div><div><dt>Produktion</dt><dd>${chf(L.prod)}</dd></div><div><dt>Gewinnsteuer (25 %)</dt><dd>${chf(L.tax||0)}</dd></div><div class="sum"><dt>Ergebnis</dt><dd class="${L.rev-L.run-L.prod-(L.tax||0)>=0?'ok':'bad'}">${chf(L.rev-L.run-L.prod-(L.tax||0))}</dd></div></dl>`:'<p class="mut">Noch keine Daten.</p>'}</div>
 ${Object.values(TYPES).filter(T=>market(T.key)>0).map(part).join('')}<p class="mut">Nicht alle kaufen das Beste: Preisbewusste nehmen ein günstiges Modell, das für den Preis gut ist. Enthusiasten zahlen für Spitzenleistung. Dazu zählen Ausstattung und dein Ruf.</p>`}

// ---- Firma ----
function firmView(){const o=OFF[S.office],nx=OFF[S.office+1],staff=S.eng+S.mkt,w=wageMult(),maxD=loanMax(),chunk=Math.max(5000,nice(maxD/4));
 const row=(k,lbl,wage,txt)=>`<div class="pan"><h3>${lbl}: ${S[k]}</h3><p class="mut" style="margin:4px 0">${txt} Lohn ${chf(wage*w)} pro Monat.</p>
 <div class="btns"><button data-act="hire" data-v="${k}:1" ${staff>=o.cap?'disabled':''}>+1 einstellen</button><button data-act="hire" data-v="${k}:5" ${staff+5>o.cap?'disabled':''}>+5</button><button data-act="hire" data-v="${k}:-1" ${(k==='eng'?S.eng<=1||freeSci()<1:S[k]<1)?'disabled':''}>−1</button></div></div>`;
 return `<h2>Firma</h2><div class="grid2">${row('eng','Wissenschaftler',2500,`Forschen an neuen Technologien (Tab Forschung). Einstellen kostet einmalig ${chf(sciFee())}. Du als Gründer zählst mit und arbeitest gratis.`)}${row('mkt','Marketing',2200,'Mehr Sichtbarkeit bei Kunden, jede weitere Person bringt etwas weniger.')}
 <div class="pan"><h3>Standort: ${o.n}</h3><p class="mut" style="margin:4px 0">${staff} von ${o.cap} Plätzen belegt · Miete ${chf(o.rent)} pro Monat.</p>
 ${nx?`<div class="btns"><button data-act="office" ${canPay(nx.cost)?'':'disabled'}>Umzug: ${nx.n} (${nx.cap} Plätze) · ${chf(nx.cost)}</button></div><small>Miete danach ${chf(nx.rent)} pro Monat.</small>`:'<p class="ok">Grösster Standort erreicht.</p>'}</div>
 <div class="pan"><h3>Bank</h3><p class="mut" style="margin:4px 0">Die Bank richtet sich nach deinem Umsatz. Kreditrahmen: bis ${chf(-dispo())} ins Minus (3 % Zins pro Monat). Unter ${chf(-dispo()*1.5)} bist du bankrott.</p><p class="mut" style="margin:4px 0">Bankkredit (2 % Zins): ${chf(S.debt)} von max. ${chf(maxD)}.</p>
 <div class="btns"><button data-act="loan" ${S.debt+chunk>maxD?'disabled':''}>Kredit ${chf(chunk)}</button><button data-act="repay" ${S.debt<=0||S.money<Math.min(chunk,S.debt)?'disabled':''}>${chf(Math.min(chunk,S.debt))} zurückzahlen</button></div></div>
 <div class="pan"><h3>Labore</h3><p class="mut" style="margin:4px 0">Am Standort ${o.n} kannst du ${maxProj()} ${maxProj()===1?'Forschungsprojekt':'Forschungsprojekte'} gleichzeitig laufen lassen.${nx?` ${nx.n}: ${LABS[S.office+1]}.`:''}</p></div>
 <div class="pan"><h3>Ziele: ${S.goals.length} / ${GOALS.length}</h3>${GOALS.map(([id,nm])=>`<p style="margin:4px 0">${S.goals.includes(id)?'<span class="ok">✓</span>':'<span class="mut">○</span>'} ${nm}</p>`).join('')}</div></div>`}

// ---- Einstellungen ----
const slotKey=n=>'gpuTycoon.slot'+n;
function slotInfo(n){try{const j=localStorage.getItem(slotKey(n));if(j)return JSON.parse(j).meta}catch(e){}return null}
const tog=(k,label,sub)=>`<button data-act="opt" data-v="${k}" aria-pressed="${!!SET[k]}"><span>${label}</span><small>${sub}</small></button>`;
const arm=(key,label,confirm)=>`<button data-act="${key.split(':')[0]}" data-v="${key.split(':')[1]||''}" ${armed===key?'style="border-color:var(--bad);color:var(--bad)"':''}>${armed===key?confirm:label}</button>`;
let instEvt=null;const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true;
function instText(){if(standalone())return 'Läuft bereits als App. Updates kommen automatisch beim nächsten Öffnen.';if(instEvt)return 'Installiere GPU Tycoon als App auf deinem Gerät: eigenes Icon, eigenes Fenster, läuft auch offline.';
 const ua=navigator.userAgent;if(/iPhone|iPad|iPod/.test(ua))return 'iPhone/iPad: In Safari auf „Teilen“ tippen und dann „Zum Home-Bildschirm“ wählen.';
 if(/Android/.test(ua))return 'Android: In Chrome oben rechts auf ⋮ tippen und „App installieren“ wählen.';
 if(!location.hostname.endsWith('github.io'))return 'Installieren geht über die Webseite kevinspillmann2-arch.github.io/gpu-tycoon.';
 return 'Desktop: In Chrome oder Edge rechts in der Adressleiste auf das Installieren-Symbol klicken. In Safari am Mac: Ablage → „Zum Dock hinzufügen“.'}
function updInst(){const on=!!instEvt&&!standalone();['instBtn','instBtn2'].forEach(id=>{if($(id))$(id).hidden=!on});if($('instInfo'))$('instInfo').textContent=instText()}
function optView(){setTimeout(updInst,0);return `<h2>Einstellungen</h2>${optMsg?`<p class="pan" style="border-color:var(--cu);margin:0 0 12px">${esc(optMsg)}</p>`:''}<div class="grid2">
 <div class="pan ctl"><h3>Zeit</h3>
 <label class="fld"><span class="lh"><span>Dauer eines Monats bei ▶</span><b class="num" id="o_spm">${SET.spm.toLocaleString('de-CH')} s</b></span><input type="range" data-s="spm" min="0.5" max="12" step="0.5" value="${SET.spm}"><small>▶▶ ist 2× und ▶▶▶ 4× so schnell. Mit +1 springst du einen Monat weiter.</small></label>
 <div class="fld"><span>Automatisch pausieren, wenn …</span><div class="seg">${tog('apSold','etwas ausverkauft ist','zum Nachproduzieren')}${tog('apDev','eine Entwicklung fertig ist','neues Produkt im Handel')}${tog('apRes','eine Forschung fertig ist','Wissenschaftler wieder frei')}${tog('apEvent','ein Ereignis passiert','Boom, Crash, Ziele …')}${tog('apComp','die Konkurrenz launcht','neue Produkte der Gegner')}</div></div></div>
 <div class="pan ctl"><h3>Spielstand</h3>
 <div class="seg">${tog('autosave','Automatisch speichern','jeden Monat und nach jeder Aktion')}</div>
 <div class="btns" style="margin:0"><button class="pri" data-act="saveNow">Jetzt speichern</button>${arm('newGame','Neues Spiel','Wirklich neu starten?')}</div>
 ${[1,2,3].map(n=>{const m=slotInfo(n);return `<div style="border-top:1px dashed var(--line);padding-top:10px"><b>Slot ${n}</b> <small>${m?`${m.d} · ${chf(m.money)} · gespeichert ${esc(m.when)}`:'leer'}</small>
 <div class="btns" style="margin-top:6px">${m?arm('slotSave:'+n,'Überschreiben','Wirklich überschreiben?'):`<button data-act="slotSave" data-v="${n}">Speichern</button>`}${m?arm('slotLoad:'+n,'Laden','Aktuelles Spiel ersetzen?'):''}${m?arm('slotDel:'+n,'Löschen','Wirklich löschen?'):''}</div></div>`}).join('')}</div>
 <div class="pan ctl"><h3>Auf anderes Gerät übertragen</h3><p class="mut" style="margin:0">Kopiere den Spielstand-Code und füge ihn auf dem anderen Gerät hier ein.</p>
 <div class="btns" style="margin:0"><button data-act="exportCode">Code kopieren</button></div>
 <textarea id="impTxt" rows="3" placeholder="Code hier einfügen" style="width:100%;font:14px monospace;border-radius:10px;border:1px solid var(--line);background:#0a2a1e;color:var(--ink);padding:8px"></textarea>
 <div class="btns" style="margin:0"><button data-act="importCode">Code laden</button></div></div>
 <div class="pan ctl"><h3>Als App installieren</h3><p class="mut" style="margin:0" id="instInfo"></p>
 <div class="btns" style="margin:0"><button class="pri" data-act="install" id="instBtn2" hidden>App installieren</button></div></div>
 <div class="pan ctl"><h3>Daten löschen</h3><p class="mut" style="margin:0">Löscht den aktuellen Spielstand, alle 3 Slots und die Einstellungen in diesem Browser.</p>
 <div class="btns" style="margin:0">${arm('wipeAll','Alles löschen','Wirklich ALLES löschen?')}</div></div></div>`}

// ---- Darstellung ----
function render(full=true){$('date').textContent=dateStr();
 $('sMoney').textContent=chf(S.money);$('sMoney').className='num'+(S.money<0?' bad':'');$('sLim').textContent='Rahmen bis −'+fN(dispo());
 $('sRp').textContent=freeSci()+' / '+S.eng;$('sRep').textContent=Math.round(S.rep)+' / 100';
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===tab));
 document.querySelectorAll('.speed button').forEach(b=>b.classList.toggle('on',+b.dataset.v===speed));
 if(tab==='lab'){if(full||!$('gpu')){lastSig='';$('view').innerHTML=labView();const st=document.querySelector('.steps .on');if(st)st.parentNode.parentNode.scrollLeft=st.offsetLeft-20}updLab()}
 else if(full||(!dragging&&tab!=='opt'))$('view').innerHTML={res:resView,prod:prodView,mkt:mktView,firm:firmView,opt:optView}[tab]();
 $('log').innerHTML=S.log.map(l=>`<li class="${l.k}"><small class="num">${l.d}</small> · ${esc(l.x)}</li>`).join('')}
function setSpeed(v){speed=v;clearInterval(timer);if(v)timer=setInterval(month,SET.spm*1000/v);render(false)}
function modal(t,x,btns){$('mT').textContent=t;$('mX').textContent=x;$('mB').innerHTML=btns.map(b=>`<button class="pri" data-act="${b[1]}">${b[0]}</button>`).join('');$('modal').style.display='grid'}
const find=id=>S.prods.find(p=>p.id===+id);

// ---- Aktionen ----
const ACT={
 tab:v=>{tab=v;optMsg='';render()},speed:v=>setSpeed(+v),
 stepMonth:()=>{if(speed)setSpeed(0);month()},
 labType:v=>{if(!TYPES[v]||(TYPES[v].lock&&TYPES[v].lock()))return;S.labType=v;save();render()},
 resTab:v=>{resTab=v;render()},
 step:v=>{const [t,i]=v.split(':');S.steps[t]=clamp(+i,0,TYPES[t].steps.length-1);render();window.scrollTo({top:0,behavior:'smooth'})},
 set:v=>{const i=v.indexOf('|'),[t,f]=v.slice(0,i).split('.'),r=v.slice(i+1),d=D(t);d[f]=r==='true'?true:r==='false'?false:r!==''&&!isNaN(+r)?+r:r;if(d.vars&&TYPES[t].variants&&f===TYPES[t].variants.f)d.vars=d.vars.filter(x=>!vEq(x,d[f]));TYPES[t].fix(d);save();render()},
 vtog:v=>{const i=v.indexOf('|'),t=v.slice(0,i),r=v.slice(i+1),val=r!==''&&!isNaN(+r)?+r:r,d=D(t);d.vars=d.vars||[];d.vars=d.vars.some(x=>vEq(x,val))?d.vars.filter(x=>!vEq(x,val)):[...d.vars,val];save();render()},
 launch:t=>{const T=TYPES[t],d=T.fix(D(t));if(!d.name.trim())return;const PL=plan(t,d),tot=PL.dc+PL.prod;if(!canPay(tot)||prodsOf(t).length+PL.out.length>MAXPROD||(t==='pc'&&T.spec(d).bad))return;
  const mo=T.devMo(d);S.money-=tot;S.spend+=PL.prod;
  PL.out.forEach(o=>{let x=JSON.parse(JSON.stringify(o.d));if(T.freeze)x=T.freeze(x);delete x.vars;S.prods.push({...x,type:t,id:S.id++,name:o.d.name,price:Math.round(o.price),stock:0,inc:0,firstQty:o.qty,dev:mo,devMo:mo,sold:0,lastSold:0,miss:0,review:0})});
  log(`Entwicklung gestartet: ${d.name}${PL.out.length>1?' in '+PL.out.length+' Varianten':''} (${mo} ${mo===1?'Monat':'Monate'}, ${fN(PL.out.reduce((a,o)=>a+o.qty,0))} Stück in Produktion).`);
  d.name=T.nextName();d.vars=[];S.steps[t]=0;tab='prod';save();render()},
 research:id=>{const r=RL.find(x=>x.id===id);if(!r||isDone(r)||S.proj.length>=maxProj()||S.proj.some(p=>p.id===id)||r.year>curYear()||(r.req&&!isDone(r.req))||freeSci()<r.sci||!canPay(resCost(r)))return;
  S.money-=resCost(r);S.proj.push({id,left:r.mo,mo:r.mo,sci:r.sci});log(`Forschung gestartet: ${r.name} (${r.mo} ${r.mo===1?'Monat':'Monate'}, ${r.sci} Wissenschaftler).`);save();render()},
 price:v=>{const[i,f]=v.split(':'),p=find(i);if(p){p.price=Math.max(1,Math.round(p.price*+f));save();render()}},
 order:i=>{const p=find(i);if(!p||p.inc)return;const t=p.type||'gpu',q=p.rq||rq(nice(Math.max(200,market(t))*0.05)),c=q*TYPES[t].spec(p).cost;if(!canPay(c))return;
  S.money-=c;S.spend+=c;p.inc=Math.floor(q*yieldOf(p.n));
  log(`Nachproduktion ${p.name}: ${fN(p.inc)} brauchbare Stück kommen nächsten Monat.`);save();render()},
 retire:i=>{if(armed!=='retire:'+i){armed='retire:'+i;render();return}armed='';S.prods=S.prods.filter(p=>p.id!==+i);save();render()},
 hire:v=>{const[k,ns]=v.split(':'),n=+ns;
  if(n>0){if(S.eng+S.mkt+n>OFF[S.office].cap)return;if(k==='eng'){const fee=sciFee()*n;if(!canPay(fee))return;S.money-=fee}S[k]+=n}
  else{if(k==='eng'&&(S.eng<=1||freeSci()<1))return;S[k]=Math.max(0,S[k]+n)}save();render()},
 office:()=>{const nx=OFF[S.office+1];if(nx&&canPay(nx.cost)){S.money-=nx.cost;S.office++;log(`Umzug in: ${nx.n}.`,'good');save();render()}},
 loan:()=>{const m=loanMax(),c=Math.max(5000,nice(m/4));if(S.debt+c>m)return;S.debt+=c;S.money+=c;save();render()},
 repay:()=>{const c=Math.min(Math.max(5000,nice(loanMax()/4)),S.debt);if(S.money>=c){S.money-=c;S.debt-=c;save();render()}},
 reset:()=>{newGame();tab='lab';render()},
 close:()=>{$('modal').style.display='none'},
 install:async()=>{if(!instEvt)return;instEvt.prompt();try{const r=await instEvt.userChoice;if(r.outcome==='accepted')log('GPU Tycoon wurde als App installiert.','good')}catch(e){}instEvt=null;updInst();render(false)},
 opt:k=>{SET[k]=!SET[k];saveSet();if(k==='autosave'&&SET.autosave)save();render()},
 saveNow:()=>{save(true);optMsg='Gespeichert ('+dateStr()+').';render()},
 newGame:()=>{if(armed!=='newGame'){armed='newGame';render();return}armed='';newGame();optMsg='Neues Spiel gestartet.';render()},
 slotSave:n=>{const m=slotInfo(n);if(m&&armed!=='slotSave:'+n){armed='slotSave:'+n;render();return}armed='';
  try{localStorage.setItem(slotKey(n),JSON.stringify({meta:{d:dateStr(),money:S.money,when:new Date().toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})},S}));optMsg='In Slot '+n+' gespeichert.'}catch(e){optMsg='Speichern nicht möglich: Der Browser erlaubt keinen Speicher.'}render()},
 slotLoad:n=>{if(armed!=='slotLoad:'+n){armed='slotLoad:'+n;render();return}armed='';try{S=JSON.parse(localStorage.getItem(slotKey(n))).S;start();lastSig='';save(true);optMsg='Slot '+n+' geladen ('+dateStr()+').'}catch(e){optMsg='Slot konnte nicht geladen werden.'}$('modal').style.display='none';render()},
 slotDel:n=>{if(armed!=='slotDel:'+n){armed='slotDel:'+n;render();return}armed='';try{localStorage.removeItem(slotKey(n))}catch(e){}optMsg='Slot '+n+' gelöscht.';render()},
 exportCode:()=>{const code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));const t=$('impTxt');t.value=code;t.select();
  try{navigator.clipboard.writeText(code).then(()=>{optMsg='Code kopiert. Füge ihn auf dem anderen Gerät unter Einstellungen ein.';render()},()=>{optMsg='Kopieren blockiert: Der Code steht im Feld, kopiere ihn von Hand.';render();$('impTxt').value=code})}catch(e){optMsg='Kopieren blockiert: Der Code steht im Feld, kopiere ihn von Hand.'}},
 importCode:()=>{try{const o=JSON.parse(decodeURIComponent(escape(atob($('impTxt').value.trim()))));if(typeof o.t!=='number'||!o.draft)throw 0;S=o;start();lastSig='';save(true);optMsg='Spielstand geladen ('+dateStr()+').'}catch(e){optMsg='Der Code ist ungültig.'}render()},
 wipeAll:()=>{if(armed!=='wipeAll'){armed='wipeAll';render();return}armed='';try{[SAVE,SETKEY,slotKey(1),slotKey(2),slotKey(3)].forEach(k=>localStorage.removeItem(k))}catch(e){}
  SET=Object.assign({},SET_DEF);newGame();optMsg='Alle Daten gelöscht. Neues Spiel gestartet.';render()}};

// ---- Neues Spiel & alte Spielstände ----
const cpuDraft0=()=>({name:'Tycoon 100',n:0,ca:0,isa:0,cores:1,ecores:0,smt:0,base:400,boost:450,l3:0,vc:0,chip:0,mono:1,cmem:0,ch:1,pcie:0,lanes:0,igpu:0,npu:0,ihs:0,box:1,sub:0,tdp:30,price:90,qty:50});
const comps0={ram:t=>[{type:'ram',name:'Memtek',pre:'Memtek',col:'#c084fc',gen:0,next:t,card:null},{type:'ram',name:'Ramfire',pre:'Ramfire',col:'#f472b6',gen:0,next:t+4,card:null}],
 ssd:t=>[{type:'ssd',name:'Flashpoint',pre:'Flashpoint',col:'#38bdf8',gen:0,next:Math.max(t,108),card:null},{type:'ssd',name:'NandCore',pre:'NandCore',col:'#fbbf24',gen:0,next:Math.max(t,112),card:null}],
 mb:t=>[{type:'mb',name:'Mainforge',pre:'Mainforge',col:'#a3e635',gen:0,next:t,card:null},{type:'mb',name:'Circuitry',pre:'Circuitry',col:'#fb7185',gen:0,next:t+3,card:null}]};
const drafts0={rdraft:()=>({name:'Velocity 1',gen:0,cap:1,kit:0,mts:100,cl:3,rank:0,ecc:0,rh:0,color:'#1d2326',pcb:0,price:180,qty:40}),
 sdraft:()=>({name:'Rapid 1',form:0,nand:1,lay:0,cap:2,ch:1,dram:2,cool:0,pcie:0,sata3:0,label:'#1d2326',pcb:0,price:190,qty:50}),
 mdraft:()=>({name:'Tycoon B100',form:0,tier:1,cmem:0,slots:1,ph:4,mos:0,vrmc:0,pcie:0,x16:1,armor:0,m2:0,usb:0,usbn:4,lan:0,wifi:0,aud:0,bios:0,ioc:0,rgb:0,color:'#1f6b45',hs:'#8a9399',price:110,qty:50})};
comps0.psu=t=>[{type:'psu',name:'Voltaris',pre:'Voltaris',col:'#facc15',gen:0,next:t,card:null},{type:'psu',name:'Nexpower',pre:'Nexpower',col:'#60a5fa',gen:0,next:t+3,card:null}];
comps0.case=t=>[{type:'case',name:'Frostbyte',pre:'Frostbyte',col:'#e2e8f0',gen:0,next:t,card:null},{type:'case',name:'Towerline',pre:'Towerline',col:'#f97316',gen:0,next:t+2,card:null}];
comps0.pc=t=>[{type:'pc',name:'Hyperion',pre:'Hyperion',col:'#22d3ee',gen:0,next:t,card:null},{type:'pc',name:'Nordic Systems',pre:'Nordic',col:'#a78bfa',gen:0,next:t+2,card:null}];
drafts0.pdraft=()=>({name:'Tycoon Power 1',w:300,eff:0,mod:0,form:0,fan:0,caps:0,atx3:0,dig:0,sleeve:0,war:0,color:'#15191b',price:60,qty:50});
drafts0.kdraft=()=>({name:'Tycoon Case 1',size:2,mat:0,side:0,front:0,fans:1,fsz:0,rad:0,filt:0,cab:0,usbc:0,vert:0,dual:0,disp:0,rgb:0,color:'#1a1d1f',price:60,qty:50});
drafts0.pcdraft=()=>({name:'Tycoon PC 1',case:null,psu:null,mb:null,cpu:null,gpu:null,ram:null,ssd:null,cooler:1,os:1,war:0,cabl:0,gmount:0,rgbsync:0,ramN:1,ssdN:1,price:950,qty:10});
const cpuComps0=t=>[{type:'cpu',name:'Silicor',pre:'Silicor',col:'#5aa9e6',gen:0,next:t,card:null},{type:'cpu',name:'Nexa',pre:'Nexa',col:'#ff9f43',gen:0,next:t+5,card:null}];
function fresh(){return{v:3,t:0,money:10000,rep:15,debt:0,eng:1,mkt:0,office:0,id:1,spend:0,steps:{gpu:0,cpu:0},labType:'pc',proj:[],goals:[],
 tech:Object.assign({},TECH0),age:[24,0,0,0,0,0,0,0,0,0,0,0,0,0,0],prods:[],ev:[],log:[],last:null,over:false,
 comps:[{type:'gpu',name:'Verdant',pre:'VX',col:'#58c98b',gen:0,next:0,card:null},{type:'gpu',name:'Crimson',pre:'Radix',col:'#ff7a6b',gen:0,next:7,card:null},...cpuComps0(0)],
 draft:{name:'GX 100',color:'#1d2326',finish:0,form:1,slots:1,fans:1,fanType:0,backplate:0,rgb:0,n:0,cores:32,base:220,boost:260,a:0,m:0,vram:32,bus:64,gbps:0.15,cool:1,paste:0,conn:0,hdmi:0,dp:1,price:150,qty:50},
 cdraft:cpuDraft0()}}
function start(){
 if(!S.proj){S.proj=[];S.eng=(S.eng||0)+1;S.tech=Object.assign({p:5,paste:2,fan3:1,bp:1,rgb:2},S.tech);delete S.rp}
 if(!S.v){const mapL=v=>v===true?1:v===false?0:v;const rgbMap=v=>[0,2,3][v]||0,cMap=v=>[0,1,3,4,5,6][v]||0;
  S.tech=Object.assign({},TECH0,S.tech);S.tech.rgb=rgbMap(S.tech.rgb);S.tech.p=cMap(S.tech.p);S.tech.bp=S.tech.bp?1:0;
  [S.draft,...S.prods].forEach(d=>{d.conn=cMap(d.conn);d.rgb=rgbMap(d.rgb);d.backplate=mapL(d.backplate)?1:0});
  S.prods.forEach(p=>{p.type='gpu';p.dev=0;p.inc=0;p.devMo=1});S.comps.forEach(c=>{c.type=c.type||'gpu';c.gen=Math.max(0,c.gen-1);release(c)});S.comps.push(...cpuComps0(S.t));
  S.cdraft=cpuDraft0();S.steps={gpu:S.step||0,cpu:0};S.labType='gpu';S.goals=[];delete S.won;
  if(S.last&&S.last.units&&!S.last.units.gpu)S.last.units={gpu:S.last.units,cpu:{}};S.v=3}
 S.tech=Object.assign({},TECH0,S.tech);while(S.age.length<NODES.length)S.age.push(0);
 for(const k in _ep)delete _ep[k];
 ['ram','ssd','mb','psu','case','pc'].forEach(t=>{if(!S.comps.some(c=>c.type===t))S.comps.push(...comps0[t](S.t));if(!S[DK[t]])S[DK[t]]=drafts0[DK[t]]();if(S.steps[t]==null)S.steps[t]=0});
 if(S.last&&S.last.units)Object.keys(TYPES).forEach(t=>{S.last.units[t]=S.last.units[t]||{}});
 const order=c=>c.type==='pc'?1:0;S.comps.sort((a,b)=>order(a)-order(b));
 S.comps.forEach(c=>{if(c.card&&!c.cards){const n=c.next;c.gen=Math.max(0,c.gen-1);release(c);c.next=n}else if(!c.card&&S.t>=c.next)release(c)});
 if(!S.log.length)log('Willkommen in der Garage! Bau im Labor deinen ersten Fertig-PC oder entwirf eigene Teile.','good')}
function newGame(){S=fresh();start();lastSig='';$('modal').style.display='none';save(true);setSpeed(1)}

// ---- Eingaben ----
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled||!ACT[b.dataset.act])return;
 const key=b.dataset.act+(b.dataset.v?':'+b.dataset.v:'');if(armed&&armed!==key)armed='';ACT[b.dataset.act](b.dataset.v)});
document.addEventListener('input',e=>{const el=e.target;
 if(el.dataset.s){SET.spm=+el.value;$('o_spm').textContent=SET.spm.toLocaleString('de-CH')+' s';saveSet();if(speed)setSpeed(speed);return}
 if(el.dataset.q){const [a,b]=el.dataset.q.split(':');if(a==='draft'){const q=qFrom(b,+el.value);D(b).qty=q;$('o_qty').textContent=fN(q)+' Stück';updLab()}
  else{const p=find(a);if(p){const t=p.type||'gpu',q=qFrom(t,+el.value);p.rq=q;$('oq_'+p.id).textContent=fN(q)+' Stück';const c=q*TYPES[t].spec(p).cost,bt=$('ob_'+p.id);if(!p.inc){bt.textContent='Nachproduzieren · '+chf(c);bt.disabled=!canPay(c)}}}return}
 if(el.dataset.f){const [t,f]=el.dataset.f.split('.'),T=TYPES[t],d=D(t);d[f]=T.slider[f]?T.slider[f](d,+el.value):+el.value;updLab();return}
 if(el.id==='dName'){D(S.labType).name=el.value;updLab()}else if(el.id==='dPrice'){D(S.labType).price=+el.value;updLab()}});
document.addEventListener('change',e=>{if(e.target.dataset.f){save();render()}else if(e.target.dataset.q)save()});
document.addEventListener('toggle',e=>{const el=e.target;if(!el.dataset||!el.dataset.pid)return;const id=+el.dataset.pid;
 if(el.open){openP.add(id);if(!el.querySelector('.pan')){const p=find(id);if(p)el.insertAdjacentHTML('beforeend',prodCard(p))}}else openP.delete(id)},true);
document.addEventListener('pointerdown',e=>{if(e.target.type==='range')dragging=true});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{dragging=false}));

S=load()||fresh();start();render();setSpeed(S.over?0:1);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEvt=e;updInst()});
addEventListener('appinstalled',()=>{instEvt=null;updInst()});
if('serviceWorker' in navigator&&location.hostname.endsWith('github.io')){const hadCtl=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});
 let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded||!hadCtl)return;reloaded=true;save(true);location.reload()})}
updInst();
