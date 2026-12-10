// ===== Fertig-PCs: aus eigenen (oder zugekauften) Teilen zusammenbauen =====
const PCOOL=[{n:'Box-Kühler der CPU',cap:95,c:0},{n:'Turm-Luftkühler',cap:220,c:30},{n:'AIO 240 mm',cap:300,c:60,rad:1},{n:'AIO 360 mm',cap:450,c:90,rad:2},{n:'Custom-Wasserkühlung',cap:900,c:180,rad:2}];
const PSLOTS=['case','psu','mb','cpu','gpu','ram','ssd'],PNAME={case:'Gehäuse',psu:'Netzteil',mb:'Mainboard',cpu:'CPU',gpu:'Grafikkarte',ram:'RAM',ssd:'SSD'};
const HDD={name:'Festplatte (Zukauf)',perf:0.35},BULK=0.8; // Händlerrabatt auf zugekaufte Teile
const compsOf=t=>S.comps.filter(c=>c.type===t);
// Teile-Auswahl: eigene Produkte (Herstellkosten) oder Konkurrenz (Ladenpreis)
function partOpts(t){const o=[];prodsOf(t).filter(p=>p.dev<=0).forEach(p=>o.push({key:'p'+p.id,name:p.name,d:p,cost:TYPES[t].spec(p).cost,own:true}));
 compsOf(t).forEach((c,ci)=>cardsOf(c).forEach((k,ti)=>o.push({key:`c${ci}_${ti}`,name:k.name,d:k,cost:Math.round(k.price*BULK),own:false})));
 if(t==='ssd')o.push({key:'hdd',name:HDD.name,d:null,cost:Math.round(60*0.985**yrs()),own:false});
 if(t==='gpu')o.push({key:'none',name:'Keine (Grafik der CPU)',d:null,cost:0,own:false});return o}
function getPart(t,key){if(key&&typeof key==='object')return key;const o=partOpts(t);return o.find(x=>x.key===key)||o.find(x=>!x.own&&x.d&&x.d.tier===1)||o[0]}
const pcParts=d=>{const r={};PSLOTS.forEach(t=>r[t]=d.parts?d.parts[t]:getPart(t,d[t]));return r};
function pcComp(c,tier=1){const ci=c&&c.name==='Nordic Systems'?1:0,parts={};
 PSLOTS.forEach(t=>{const cs=compsOf(t),cc=cs[Math.min(ci,cs.length-1)],k=cc&&cardsOf(cc)[tier];parts[t]=k?{key:'x',name:k.name,d:k,cost:Math.round(k.price*BULK),own:false}:t==='ssd'?{key:'hdd',name:HDD.name,d:null,cost:Math.round(60*0.985**yrs()),own:false}:null});
 const cpu=parts.cpu&&parts.cpu.d,cp=cpu?Math.min(cpuPower(cpu),cpu.tdp||1e9):0;let cooler=[0,1,2,3,4].find(i=>(i||(cpu&&cpu.box))&&PCOOL[i].cap>=cp);if(cooler==null)cooler=4;if(tier===2)cooler=Math.max(cooler,lvlAt('krad',1998+yrs())?3:1);
 return{type:'pc',comp:1,parts,cooler,os:1,war:tier,cabl:Math.min(tier,lvlAt('pcm',1998+yrs())>=2?2:1),gmount:0,rgbsync:0,ramN:1,ssdN:1}}
function pcCheck(d,P){const e=[],w=[],K=P.case&&P.case.d,mb=P.mb&&P.mb.d,cpu=P.cpu&&P.cpu.d,gpu=P.gpu&&P.gpu.d,ram=P.ram&&P.ram.d,psu=P.psu&&P.psu.d,ssd=P.ssd&&P.ssd.d;
 if(!K||!mb||!cpu||!ram||!psu)return{e:['Es fehlen Teile.'],w,need:0};
 if(!KSIZE[K.size].boards.includes(mb.form))e.push(`${MFORM[mb.form].n}-Board passt nicht ins ${KSIZE[K.size].n}-Gehäuse.`);
 if(gpu&&DIMS[gpu.form][0]>KSIZE[K.size].gpu)e.push(`Grafikkarte ist ${DIMS[gpu.form][0]} mm lang, ins Gehäuse passen nur ${KSIZE[K.size].gpu} mm.`);
 if(cpu.cmem!==mb.cmem)e.push(`CPU kann ${CMEMS[cpu.cmem]}, das Mainboard hat ${CMEMS[mb.cmem]}.`);
 if(ram.gen!==mb.cmem)e.push(`RAM ist ${RAMG[ram.gen].n}, das Mainboard braucht ${CMEMS[mb.cmem]}.`);
 if(KITS[ram.kit]*d.ramN>SLOTS[mb.slots])e.push(`${KITS[ram.kit]*d.ramN} RAM-Module, aber nur ${SLOTS[mb.slots]} Slots.`);
 if(!gpu&&!cpu.igpu)e.push('Ohne Grafikkarte braucht die CPU eine eingebaute Grafik.');
 const cp=cpuPower(cpu)*Math.min(1,cpu.tdp/cpuPower(cpu)),gp=gpu?gpuSpec(gpu).eff:0,need=Math.round((cp+gp+60)*1.15);
 if(psu.w<need*0.9)e.push(`Netzteil zu schwach: ${psu.w} W, der PC braucht ${need} W.`);else if(psu.w<need)w.push(`Netzteil knapp: ${psu.w} W für ${need} W.`);
 if(mbPower(mb)<cp)e.push(`Spannungswandler des Boards schaffen die CPU nicht (${fN(mbPower(mb))} W für ${fN(cp)} W).`);
 const cl=PCOOL[d.cooler];if(d.cooler===0&&!cpu.box)e.push('Diese CPU hat keinen Box-Kühler.');else if(cp>cl.cap)e.push(`CPU-Kühler schafft nur ${cl.cap} W, die CPU braucht ${fN(cp)} W.`);
 let rads=(cl.rad||0)?[cl.rad]:[];if(gpu&&(COOL[gpu.cool].mode==='water'||COOL[gpu.cool].mode==='micro'))rads.push(gpu.cool===5?1:2);
 if(rads.length&&(K.rad<Math.max(...rads)))e.push(`Das Gehäuse hat keine Halterung für einen ${KRAD[Math.max(...rads)]}-Radiator.`);
 if(rads.length>1&&K.size<2)e.push('Zwei Radiatoren passen nur in Midi- oder Big-Tower.');
 if(K.size===0&&psu.form===0)e.push('Mini-ITX-Gehäuse brauchen ein SFX-Netzteil.');
 if(ssd&&ssd.form>0&&mb.m2<d.ssdN)e.push(`Für ${d.ssdN} M.2-SSD${d.ssdN>1?'s':''} fehlen M.2-Slots auf dem Board.`);
 if(d.gmount&&!K.vert)e.push('Das Gehäuse hat keine vertikale GPU-Halterung.');
 if(kAir(K)<1.2)w.push('Wenig Luftstrom im Gehäuse.');
 return{e,w,need}}
function pcSpec(d){const P=pcParts(d),chk=pcCheck(d,P),rel=(t,o)=>o&&o.d?TYPES[t].spec(o.d).perf*(o.d.q||1)/eraPerf(t):0;
 const cpu=P.cpu&&P.cpu.d,gR=P.gpu&&P.gpu.d?rel('gpu',P.gpu):0.04*(1+(cpu?cpu.igpu:0)*1.5),cR=rel('cpu',P.cpu)||0.3,rR=(rel('ram',P.ram)||0.5)*(d.ramN>1?1.08:1),sR=P.ssd&&P.ssd.d?rel('ssd',P.ssd):HDD.perf;
 const game=Math.max(0.01,gR)**0.6*cR**0.25*rR**0.08*Math.max(0.05,sR)**0.07,work=cR**0.7*rR**0.15*Math.max(0.05,sR)**0.15;
 const bad=chk.e.length>0&&!d.comp,perf=game*100*(bad?0.5:1);
 const own=PSLOTS.filter(t=>P[t]&&P[t].own).length,pcm=S.tech.pcm||0;
 const asm=[60,42,32,24][pcm]*wageMult(),parts={teile:PSLOTS.reduce((a,t)=>a+(P[t]?P[t].cost*(t==='ram'?d.ramN:t==='ssd'?d.ssdN:1):0),0),kuehl:PCOOL[d.cooler].c,montage:asm+[0,10,25][d.cabl],service:d.os*Math.round(60*0.99**yrs())+[0,15,40][d.war]+d.rgbsync*5};
 const cost=Object.values(parts).reduce((a,b)=>a+b,0);
 const rgbN=(P.case&&P.case.d&&P.case.d.rgb?1:0)+(P.gpu&&P.gpu.d&&P.gpu.d.rgb>=2?1:0)+(P.ram&&P.ram.d&&P.ram.d.rh===4?1:0)+(P.mb&&P.mb.d&&P.mb.d.rgb?1:0);
 const appeal=1+own*0.012+[0,0.03,0.07][d.cabl]+d.war*0.03+d.os*0.06+(d.rgbsync&&rgbN>=2?0.06:0)+d.gmount*0.03+(P.case&&P.case.d?(caseSpec(P.case.d).appeal-1)*0.5:0);
 return{perf,game,work,cost,parts,appeal,chk,own,bad,penalty:bad?-30:chk.w.length&&!d.comp?-5:0,hot:false}}
function pcFix(d){const t=S.tech;if(d.cooler===4&&!t.pcl)d.cooler=3;if(d.war===2&&!t.pcs)d.war=1;if(d.cabl===2&&(t.pcm||0)<2)d.cabl=1;if(!t.pcr)d.rgbsync=0;
 PSLOTS.forEach(k=>{const o=partOpts(k);if(!o.some(x=>x.key===d[k])){const m=o.find(x=>!x.own&&x.d&&x.d.tier===1)||o[0];d[k]=m?m.key:null}});return d}

// ---- 3D: Gehäuse mit eingebauten Teilen ----
function pcInner(d,P){return c=>{const {B,quad,D,H,W,rgbG,glow}=c,zB=W*0.88,mb=P.mb.d,cpu=P.cpu.d,gpu=P.gpu&&P.gpu.d,ram=P.ram.d,psu=P.psu.d,K=P.case.d,ssd=P.ssd&&P.ssd.d;let g='';
 const F=MFORM[mb.form],bx1=D-24,bx0=Math.max(30,bx1-F.h*0.95),by1=H-24,by0=Math.max(118,by1-F.w*1.0),fx=(bx1-bx0)/244;
 // Mainboard
 g+=quad([[bx0,by0,zB],[bx1,by0,zB],[bx1,by1,zB],[bx0,by1,zB]],mb.color);
 g+=B(bx1-28,bx1-4,by1-150*fx,by1-6,zB-28,zB,mb.ioc?shade(mb.hs,0.9):'#2a3035');if(mb.rgb)g+=quad([[bx1-28,by1-150*fx,zB-28.2],[bx1-25,by1-150*fx,zB-28.2],[bx1-25,by1-6,zB-28.2],[bx1-28,by1-6,zB-28.2]],c.rgbG,c.glow);
 const cx=bx1-115*fx,cy=by1-75*fx;g+=B(cx-48,cx+40,by1-22,by1-8,zB-14,zB,mb.hs)+B(bx1-50,bx1-36,cy-50,cy+40,zB-14,zB,mb.hs);
 if(bx1-bx0>200)g+=B(bx0+30,bx0+80,by0+30,by0+70,zB-10,zB,mb.hs);
 // Netzteil / Abdeckung
 if(!K.dual){g+=B(8,D-8,8,112,6,W-6,shade(K.color,isLight(K.color)?0.85:1.3));const p=c.P(D*0.3,48,6);g+=`<text x="${p[0]}" y="${p[1]}" font-family="Chakra Petch,sans-serif" font-size="${Math.max(7,Math.min(12,24*c.s))}" font-weight="700" fill="${isLight(K.color)?'#262c30':'#c9d1d5'}">${esc(P.psu.name).toUpperCase().slice(0,14)} · ${psu.w} W</text>`}
 // SSD
 const gy=cy-115*fx;if(ssd&&ssd.form>0)g+=B(cx-50,cx+30,gy-28,gy-12,zB-6,zB,ssd.cool>=2?ssd.label:'#1a1d1f');else if(ssd)g+=B(D*0.62,D*0.62+100,112,119,W*0.3,W*0.3+70,'#9aa3a8');
 // RAM
 const n=Math.min(SLOTS[mb.slots],KITS[ram.kit]*d.ramN),rt=ram.rh>=2&&ram.rh!==4?44:ram.rh===4?38:31;
 for(let i=n-1;i>=0;i--){const x=cx-62-i*9;g+=B(x,x+5,cy-66,cy+66,zB-rt,zB,ram.rh?ram.color:'#1f6b45');if(ram.rh===4)g+=quad([[x,cy-66,zB-rt-0.2],[x+5,cy-66,zB-rt-0.2],[x+5,cy+66,zB-rt-0.2],[x,cy+66,zB-rt-0.2]],rgbG,glow)}
 // Grafikkarte
 if(gpu){const GL=DIMS[gpu.form][0],GH=DIMS[gpu.form][1],GT=thick(gpu.slots),x1=bx1-2,x0=Math.max(14,x1-GL);
  if(d.gmount){const z=W*0.32,y0=112+8,y1=y0+GH;g+=quad([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],gpu.color);const nf=COOL[gpu.cool].mode==='fan'||COOL[gpu.cool].mode==='graphene'||COOL[gpu.cool].mode==='tec'?Math.max(1,gpu.fans):0;
   for(let i=0;i<nf;i++){const fc=c.P(x0+(GL/nf)*(i+0.5),(y0+y1)/2,z),r=Math.min(GL/nf,GH)*0.4*c.s;g+=`<circle cx="${fc[0]}" cy="${fc[1]}" r="${r}" fill="#0b0e0f"/><circle cx="${fc[0]}" cy="${fc[1]}" r="${r*0.25}" fill="${shade(gpu.color,1.6)}"/>${gpu.rgb>=3?`<circle cx="${fc[0]}" cy="${fc[1]}" r="${r}" fill="none" stroke="${rgbG}" stroke-width="2" ${glow}/>`:''}`}
   if(gpu.rgb)g+=quad([[x0+6,y1-6,z-0.2],[x1-6,y1-6,z-0.2],[x1-6,y1-3,z-0.2],[x0+6,y1-3,z-0.2]],gpu.rgb>=2?rgbG:'#7fe3ff',glow)}
  else{g+=B(x0,x1,gy-GT,gy,zB-GH,zB,shade(gpu.color,isLight(gpu.color)?0.95:1.25),gpu.backplate?'#2a3035':'#0e6b45');
   const lp=c.P(x0+18,gy-GT*0.6,zB-GH-0.3);g+=`<text x="${lp[0]}" y="${lp[1]}" font-family="Chakra Petch,sans-serif" font-size="${Math.max(6,Math.min(11,GT*c.s*0.5))}" font-weight="700" fill="${isLight(gpu.color)?'#262c30':'#e8f3ec'}">${esc(P.gpu.name).toUpperCase().slice(0,18)}</text>`;
   if(gpu.rgb)g+=quad([[x0+4,gy-3,zB-GH-0.3],[x1-4,gy-3,zB-GH-0.3],[x1-4,gy-1,zB-GH-0.3],[x0+4,gy-1,zB-GH-0.3]],gpu.rgb>=2?rgbG:'#7fe3ff',glow)}
  if(COOL[gpu.cool].mode==='water'||COOL[gpu.cool].mode==='micro'){const rl=Math.min(gpu.cool===5?270:390,H-150),top=d.cooler<2,y0=Math.max(118,(H-rl)/2);
   if(top)g+=B(Math.max(16,(D-rl)/2-30),Math.max(16,(D-rl)/2-30)+rl,H-52,H-26,W*0.12,W*0.8,'#15181a');else g+=B(40,68,y0,y0+rl,W*0.02,W*0.55,'#15181a','#1d2124','#0b0e0f');
   const a=top?c.P(D*0.35,H-52,W*0.4):c.P(68,y0+rl*0.7,W*0.3),b=c.P(x0+20,gy-GT,zB-GH*0.6);g+=`<path d="M${a[0]} ${a[1]} C${a[0]+30} ${a[1]+20} ${b[0]-30} ${b[1]-20} ${b[0]} ${b[1]}" stroke="#14181b" stroke-width="5" fill="none"/>`}}
 // CPU-Kühler
 const cl=d.cooler;
 if(cl===0)g+=B(cx-36,cx+36,cy-36,cy+36,zB-48,zB,'#1d2326')+`<circle cx="${c.P(cx,cy,zB-48.2)[0]}" cy="${c.P(cx,cy,zB-48.2)[1]}" r="${30*c.s}" fill="#0b0e0f" stroke="${cpu.box===2?'#e3a857':'#3a4247'}"/>`;
 else if(cl===1){g+=B(cx-34,cx+34,cy-72,cy+72,zB-158,zB-10,'#b9c1c6','#dfe5e8','#0b0e0f');for(let i=0;i<14;i++){const y=cy-68+i*10;g+=quad([[cx-34,y,zB-158.2],[cx+34,y,zB-158.2],[cx+34,y+1.2,zB-158.2],[cx-34,y+1.2,zB-158.2]],'#7d868b')}
  const t1=c.P(cx-5,cy+74,zB-150);g+=`<text x="${t1[0]}" y="${t1[1]}" font-family="Chakra Petch,sans-serif" font-size="8" fill="#262c30">TYCOON</text>`}
 else{g+=B(cx-32,cx+32,cy-32,cy+32,zB-42,zB,'#1d2326');const pc=c.P(cx,cy,zB-42.3);g+=`<circle cx="${pc[0]}" cy="${pc[1]}" r="${24*c.s}" fill="${cl===4?'#bfe9ff':'#0b0e0f'}" stroke="${rgbG}" stroke-width="2.5" ${glow}/>`;
  const rl=cl===2?270:390,rx=Math.max(16,(D-rl)/2-30);g+=B(rx,rx+rl,H-52,H-26,W*0.12,W*0.8,'#15181a');for(let i=0;i<(cl===2?2:3);i++){const fx2=rx+rl*(i+0.5)/(cl===2?2:3);g+=quad([[fx2-55,H-53,W*0.2],[fx2+55,H-53,W*0.2],[fx2+55,H-53,W*0.72],[fx2-55,H-53,W*0.72]],'#0b0e0f')+(K.rgb?quad([[fx2-55,H-53.5,W*0.2],[fx2+55,H-53.5,W*0.2],[fx2+55,H-53.5,W*0.25],[fx2-55,H-53.5,W*0.25]],rgbG,glow):'')}
  const a=c.P(cx+10,cy+32,zB-30),b=c.P(rx+rl-20,H-52,W*0.5),col=cl===4?'#3bd0ff':'#14181b';[0,10].forEach(o=>{g+=cl===4?`<path d="M${a[0]+o} ${a[1]} V${b[1]+10} H${b[0]-o}" stroke="${col}" stroke-width="5" fill="none" opacity=".9" ${glow}/>`:`<path d="M${a[0]+o} ${a[1]} C${a[0]+o} ${a[1]-40} ${b[0]-o} ${b[1]+40} ${b[0]-o} ${b[1]}" stroke="${col}" stroke-width="6" fill="none"/>`});
  if(cl===4){g+=B(D*0.12,D*0.12+30,130,260,W*0.35,W*0.55,'#bfe9ff');g+=quad([[D*0.12,140,W*0.349],[D*0.12+30,140,W*0.349],[D*0.12+30,250,W*0.349],[D*0.12,250,W*0.349]],'#3bd0ff',`opacity=".55" ${glow}`)}}
 // Kabel
 if(d.cabl===0){const a=c.P(bx0+4,cy,zB-6),b=c.P(bx0+30,112,W*0.6);g+=`<path d="M${a[0]} ${a[1]} C${a[0]-40} ${a[1]+30} ${b[0]-30} ${b[1]-30} ${b[0]} ${b[1]}" stroke="#2a3035" stroke-width="4" fill="none"/>`}
 else if(psu.sleeve){const a=c.P(bx0+2,cy+40,zB-3),b=c.P(bx0+2,112,zB-3);['#e3a857','#1d2326','#b3262e'].forEach((cc,i)=>{g+=`<path d="M${a[0]-i*3} ${a[1]}L${b[0]-i*3} ${b[1]}" stroke="${cc}" stroke-width="2.5"/>`})}
 g+=caseFans(K,c);
 if(d.rgbsync)g+=`<rect x="${c.P(8,H-8,W*0.5)[0]}" y="${c.P(8,H-8,W*0.5)[1]}" width="${D*c.s*0.95}" height="${H*c.s*0.85}" fill="${rgbG}" opacity=".08"/>`;
 return g}}
function drawPC(d,sp,name,uid,still){const P=pcParts(d);if(!P.case||!P.case.d||!P.mb||!P.mb.d||!P.cpu||!P.ram||!P.psu)return '<text x="240" y="130" text-anchor="middle" fill="#a3c7b4" font-family="Inter,sans-serif" font-size="14">Wähle die Teile aus</text>';
 const K=Object.assign({},P.case.d);if(!K.side)K.side=2;return drawCaseShell(K,uid,still,pcInner(d,P))}

const partSeg=(t,label,note)=>{const d=S.pdraft,o=partOpts(t);return `<div class="fld"><span class="lh"><span>${label}</span>${note?`<small>${note}</small>`:''}</span><div class="seg">${o.map(x=>{const sp=x.d?TYPES[t].spec(x.d):null,rel=sp?Math.round(sp.perf*(x.d.q||1)/eraPerf(t)*100):null;
 return `<button data-act="set" data-v="pc.${t}|${x.key}" aria-pressed="${d[t]===x.key}"><span>${esc(x.name)}</span><small>${x.own?'<b class="ok">eigenes</b>':'Zukauf'} · ${chf(x.cost)}${rel!=null?' · '+rel+' %':''}</small></button>`}).join('')}</div></div>`};
const pcPages=[
 d=>`<h2>1 · Gehäuse & Netzteil</h2><p class="mut" style="margin:0">Eigene Teile kosten dich nur die Herstellung. Zugekaufte Teile der Konkurrenz bekommst du als Händler 20 % unter dem Ladenpreis.</p>${partSeg('case','Gehäuse')}${partSeg('psu','Netzteil')}`,
 d=>`<h2>2 · Mainboard, CPU & Kühler</h2>${partSeg('mb','Mainboard')}${partSeg('cpu','CPU')}
 ${seg('pc.cooler','CPU-Kühler',PCOOL.map((x,i)=>({v:i,t:x.n,s:i===4&&!S.tech.pcl?'Forschung nötig':`bis ${x.cap} W`+(x.c?', +'+x.c+' CHF':''),dis:i===4&&!S.tech.pcl})))}`,
 d=>`<h2>3 · Grafikkarte</h2>${partSeg('gpu','Grafikkarte')}
 ${seg('pc.gmount','Einbau',[{v:0,t:'Normal (waagrecht)'},{v:1,t:'Vertikal',s:'zeigt die Lüfter durchs Glas'}])}`,
 d=>`<h2>4 · RAM & Speicher</h2>${partSeg('ram','RAM-Kit')}${seg('pc.ramN','Anzahl RAM-Kits',[{v:1,t:'1 Kit'},{v:2,t:'2 Kits',s:'doppelte Menge'}])}
 ${partSeg('ssd','Speicher')}${seg('pc.ssdN','Anzahl Laufwerke',[{v:1,t:'1×'},{v:2,t:'2×'}])}`,
 d=>`<h2>5 · Montage & Service</h2>${seg('pc.cabl','Verkabelung',['Standard','Sauber verlegt','Showroom'].map((x,i)=>({v:i,t:x,s:i===2&&(S.tech.pcm||0)<2?'Forschung „Kabel-Profis“':['','+10 CHF','+25 CHF'][i],dis:i===2&&(S.tech.pcm||0)<2})))}
 ${seg('pc.os','Betriebssystem',[{v:0,t:'Ohne'},{v:1,t:'Vorinstalliert',s:'Kunden wollen das'}])}
 ${seg('pc.war','Garantie',['2 Jahre','3 Jahre','5 Jahre vor Ort'].map((x,i)=>({v:i,t:x,s:i===2&&!S.tech.pcs?'Forschung nötig':['','+15 CHF','+40 CHF'][i],dis:i===2&&!S.tech.pcs})))}
 ${seg('pc.rgbsync','RGB-Synchronisation',[{v:0,t:'Aus'},{v:1,t:'An',s:S.tech.pcr?'ab 2 leuchtenden Teilen':'Forschung nötig',dis:!S.tech.pcr}])}`,
 d=>`<div id="pcChk"></div>`+finalPage('pc',d,'PC',6)];
function pcSum(d,sp){const rel=Math.round(sp.perf/eraPerf('pc')*100),c=pcSpec(pcComp());
 return `<div><small>Gaming</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Arbeit</small><b>${Math.round(sp.work/c.work*100)} %</b><small>Video, Rendern</small></div>
 <div><small>Kompatibilität</small><b class="${sp.bad?'bad':sp.chk.w.length?'':'ok'}">${sp.bad?sp.chk.e.length+' Problem'+(sp.chk.e.length>1?'e':''):sp.chk.w.length?'Hinweis':'passt'}</b><small>Netzteil: ${sp.chk.need} W nötig</small></div>
 <div><small>Eigene Teile</small><b>${sp.own} / 7</b></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b><small>Teile ${chf(sp.parts.teile)}</small></div>`}
function pcInfo(d,sp){if($('pcChk'))$('pcChk').innerHTML=sp.chk.e.length||sp.chk.w.length?`<div class="pan" style="border-color:${sp.bad?'var(--bad)':'var(--cu)'};margin-bottom:12px"><h3>${sp.bad?'Das passt nicht zusammen':'Hinweise'}</h3>${sp.chk.e.map(x=>`<p class="bad" style="margin:4px 0">✗ ${x}</p>`).join('')}${sp.chk.w.map(x=>`<p class="mut" style="margin:4px 0">! ${x}</p>`).join('')}</div>`:'<p class="ok" style="margin:0 0 10px">✓ Alle Teile passen zusammen.</p>'}
TYPES.pc={key:'pc',label:'Fertig-PC',plural:'Fertig-PCs',art:'den PC',art2:'Der PC',unit:'PC',
 tech:k=>{const P=pcParts(k);return `${P.cpu?P.cpu.name:''} · ${P.gpu?P.gpu.name:''}`},
 mBase:3500,mGrow:1.09,pBase:900,pGrow:1.03,markup:1.12,
 refFn:()=>{const c=pcComp();return PSLOTS.reduce((a,t)=>a+(c.parts[t]?c.parts[t].cost:0),0)*1.15+60},
 spec:pcSpec,comp:pcComp,fix:pcFix,draw:drawPC,pages:pcPages,
 steps:['Gehäuse & Netzteil','Mainboard & CPU','Grafikkarte','RAM & Speicher','Montage & Service','Produktion & Preis'],
 sum:pcSum,info:pcInfo,fmt:{},slider:{},
 variants:{f:'gpu',label:v=>{const o=getPart('gpu',v);return o?o.name:v},opts:()=>partOpts('gpu').filter(x=>x.own||x.key==='none').map(x=>x.key)},
 devCost:d=>Math.round(2000*1.04**yrs()),devMo:d=>1,
 rows:p=>[['Teile',p.teile],['CPU-Kühler',p.kuehl],['Montage',p.montage],['Software & Garantie',p.service]],
 sig:d=>JSON.stringify(d)+S.prods.length,compName:c=>String(c.gen*100),nextName:()=>'Tycoon PC '+S.id,
 freeze:d=>{const P=pcParts(d);d.parts={};PSLOTS.forEach(t=>{const p=P[t];d.parts[t]=p?{key:p.key,name:p.name,d:p.d?JSON.parse(JSON.stringify(p.d)):null,cost:p.cost,own:p.own,ref:p.own?p.d.id:null}:null});return d}};
