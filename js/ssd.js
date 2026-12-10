// ===== SSDs =====
const NAND=[{n:'SLC',b:1,sp:1.4,ap:0.04},{n:'MLC',b:2,sp:1,ap:0.02},{n:'TLC',b:3,sp:0.75,ap:0},{n:'QLC',b:4,sp:0.55,ap:-0.03},{n:'PLC',b:5,sp:0.4,ap:-0.06}];
const LAYF=[1,1.8,3,5.5,9,12,15,25,45,80],LAYN=['Planar','24 Lagen','48 Lagen','96 Lagen','176 Lagen','232 Lagen','300 Lagen','500 Lagen','1000 Lagen','2000 Lagen'];
const SSD_CAP=[16,32,64,128,256,512,1024,2048,4096,8192,16384,32768,65536,131072,262144];
const SFORM=[{n:'2,5" SATA',c:8,pk:8},{n:'M.2 SATA',c:3,pk:4},{n:'M.2 NVMe',c:3,pk:4}];
const SCH=[2,4,8,16],SDRAM=[{n:'Kein Cache',f:0.55,c:0},{n:'HMB',f:0.85,c:0},{n:'DRAM-Cache',f:1,c:4}];
const SKC=[{n:'Keine',c:0,ap:0},{n:'Kupfer-Label',c:1,ap:0.01},{n:'Kühlkörper',c:4,ap:0.03},{n:'Aktiv mit Lüfter',c:10,ap:0.04}];
const SLAB=[['#1d2326','Schwarz'],['#e6e9ec','Weiss'],['#b3262e','Rot'],['#1f5fbf','Blau'],['#d9a441','Gold']];
const LANE_BW=[0.25,0.25,0.5,0.985,1.97,3.94,7.88,15.75,31.5];
const ssdIface=d=>d.form<2?(d.sata3?600:300)*0.92:LANE_BW[d.pcie]*4*1000*0.9;
const ssdNeed=()=>{const y=yrs();return Math.max(32,Math.min(32*1.3**(y-9),1024*1.12**(y-22)))};
const dieGB=d=>2*LAYF[d.lay]*NAND[d.nand].b;
const ssdMaxCap=d=>dieGB(d)*SFORM[d.form].pk*4;
function ssdComp(c,tier=1){const Y=1998+yrs(),t={nand:lvlAt('nand',Y),lay:lvlAt('lay',Y)};
 const d={type:'ssd',form:Y<2013?0:Y<2015?1:2,nand:tier===0?t.nand:Math.min(t.nand,tier===2||(c&&c.name==='Flashpoint')?2:3),lay:t.lay,ch:1+Math.min(tier?1:0,lvlAt('sch',Y)),dram:tier?2:(lvlAt('hmb',Y)?1:0),cool:Math.min(tier,lvlAt('skc',Y)),pcie:lvlAt('pcie',Y),sata3:Y>=2009?1:0,label:'#1d2326',pcb:0};
 const mx=ssdMaxCap(d),need=ssdNeed();d.cap=SSD_CAP.findIndex(v=>v>=Math.min(need,mx/2));if(d.cap<0)d.cap=0;d.cap=Math.max(0,d.cap+tier-1);while(SSD_CAP[d.cap]>mx&&d.cap>0)d.cap--;return d}
function ssdRaw(d){const chan=40*1.85**d.lay*NAND[d.nand].sp;let seq=Math.min(ssdIface(d),SCH[d.ch]*chan),thr=1;
 if(seq>2000&&d.cool<1)thr=0.6;else if(seq>8000&&d.cool<2)thr=0.7;else if(seq>20000&&d.cool<3)thr=0.75;seq*=thr;
 return{seq,rnd:seq**0.6*SDRAM[d.dram].f*[1.3,1,0.85,0.7,0.6][d.nand],thr}}
function ssdSpec(d){const c=ssdComp(),r=ssdRaw(d),rc=ssdRaw(c),cap=SSD_CAP[d.cap];
 const perf=(r.seq/rc.seq)**0.45*(r.rnd/rc.rnd)**0.25*Math.min(1.3,cap/ssdNeed())**0.3*100;
 const perGB=4/(LAYF[d.lay]*NAND[d.nand].b)*0.95**Math.max(0,yrs()-9),sh=evOn('short')?1.5:1;
 const parts={nand:cap*perGB*sh,ctrl:[4,6,10,18][d.ch]+(d.form===2?3:0)+SDRAM[d.dram].c*(1+cap/4096),body:SFORM[d.form].c+SKC[d.cool].c};
 const cost=parts.nand+parts.ctrl+parts.body,appeal=1+NAND[d.nand].ap+SKC[d.cool].ap+(d.form>0?0.02:0);
 return{perf,cost,parts,appeal,seq:r.seq,rnd:r.rnd,thr:r.thr,penalty:r.thr<1?-12:0,hot:false}}
function ssdFix(d){const t=S.tech;d.nand=Math.min(d.nand,t.nand);d.lay=Math.min(d.lay,t.lay);
 if(!t.m2&&d.form>0)d.form=0;if(!t.nvme&&d.form===2)d.form=t.m2?1:0;d.pcie=t.pcie;d.sata3=t.sata3;
 d.ch=Math.min(d.ch,1+t.sch);if(d.dram===1&&!t.hmb)d.dram=2;d.cool=Math.min(d.cool,t.skc);
 const mx=ssdMaxCap(d);while(SSD_CAP[d.cap]>mx&&d.cap>0)d.cap--;return d}

// ---- 3D: M.2-Riegel oder 2,5"-Gehäuse ----
function drawSSD(d,sp,name,uid,still){const m2=d.form>0,[W,H]=m2?[80,22]:[100,69.85],s=m2?4.4:2.75;
 const {P,poly,box,txt}=iso(232,136,s,W,H),u=k=>'s'+uid+k,lab=d.label,lt=isLight(lab),pcb=['#1a1d1f','#1f6b45','#1d4f8a'][d.pcb||0];
 let g=`<defs><filter id="${u('bl')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
 <linearGradient id="${u('al')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f4"/><stop offset=".5" stop-color="#b6bec3"/><stop offset="1" stop-color="#868f94"/></linearGradient>
 <linearGradient id="${u('cu')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3c48f"/><stop offset="1" stop-color="#a8682f"/></linearGradient></defs>`;
 const c0=P(W/2,H/2,0);g+=`<ellipse cx="${c0[0]}" cy="${c0[1]+12}" rx="${(W+H)*0.4*s}" ry="${(W+H)*0.14*s}" fill="#000" opacity=".3" filter="url(#${u('bl')})"/>`;
 const cap=SSD_CAP[d.cap],capT=cap>=1024?fN(cap/1024)+' TB':cap+' GB';
 if(!m2){g+=box(0,0,W,H,0,7,`url(#${u('al')})`,'#7d868b','#9aa3a8');
  g+=box(W-0.2,8,0.6,20,1.5,5,'#0b0e0f','#000','#111')+box(W-0.2,32,0.6,8,1.5,5,'#0b0e0f','#000','#111');
  g+=poly([[8,8,7.01],[W-8,8,7.01],[W-8,H-8,7.01],[8,H-8,7.01]],lab);
  g+=poly([[8,H-20,7.02],[W-8,H-20,7.02],[W-8,H-17,7.02],[8,H-17,7.02]],'#e3a857');
  g+=txt(12,14,7.03,0.22,[['TYCOON',10,12,700],[esc(name).toUpperCase().slice(0,18),24,11,700],[capT+' · SATA · '+NAND[d.nand].n,38,8,500]],lt?'#262c30':'#e8f3ec');
  if(d.cool>=1)g+=poly([[8,H-14,7.02],[W-8,H-14,7.02],[W-8,H-9,7.02],[8,H-9,7.02]],`url(#${u('cu')})`);
  return g}
 // M.2 2280
 g+=box(0,0,W,H,0,0.8,pcb);
 g+=poly([[0,1,0.81],[4,1,0.81],[4,H-1,0.81],[0,H-1,0.81]],'#d9a441');g+=poly([[-0.1,5.5,0.82],[4.2,5.5,0.82],[4.2,7,0.82],[-0.1,7,0.82]],shade(pcb,0.6));
 g+=poly([[W-2.5,H/2-1.8,0.81],[W,H/2-1.8,0.81],[W,H/2+1.8,0.81],[W-2.5,H/2+1.8,0.81]],'#c9b27a');
 g+=box(8,4,12,12,0.8,1.9,'#22292d','#111','#181d20');
 if(d.dram===2)g+=box(22,6,8,10,0.8,1.7,'#1b2125','#0c0f11','#14181b');
 const pk=Math.min(4,Math.max(1,Math.ceil(cap/(dieGB(d)*4))));for(let i=0;i<Math.min(pk,d.dram===2?3:4);i++)g+=box(32+i*12.5-(d.dram===2?0:10),3,11,16,0.8,2,'#151a1e','#0a0d0f','#101417');
 if(d.cool===0){g+=poly([[20,2,2.05],[W-8,2,2.05],[W-8,H-2,2.05],[20,H-2,2.05]],lab,'opacity=".96"');
  g+=txt(23,4.5,2.06,0.18,[['TYCOON',8,11,700],[esc(name).toUpperCase().slice(0,16),19,10,700],[capT+' · '+(d.form===2?'NVMe':'SATA')+' · '+NAND[d.nand].n,30,8,500]],lt?'#262c30':'#e8f3ec')}
 else if(d.cool===1){g+=poly([[20,2,2.05],[W-8,2,2.05],[W-8,H-2,2.05],[20,H-2,2.05]],`url(#${u('cu')})`);g+=txt(23,4.5,2.06,0.18,[['TYCOON',8,11,700],[esc(name).toUpperCase().slice(0,16),19,10,700],[capT,30,8,500]],'#4a2a10')}
 else{const hz=d.cool===3?9:7;g+=box(6,0.5,W-10,H-1,2,hz,lab===  '#e6e9ec'?'#d5dadd':shade(lab,1.5),shade(lab,0.6),shade(lab,0.8));
  for(let i=0;i<9;i++){const x=10+i*7.5;g+=poly([[x,1,hz+0.01],[x+2,1,hz+0.01],[x+2,H-1,hz+0.01],[x,H-1,hz+0.01]],'#000','opacity=".22"')}
  g+=txt(10,4,hz+0.02,0.17,[[esc(name).toUpperCase().slice(0,16),10,11,700],[capT,22,9,500]],isLight(lab)?'#262c30':'#e8f3ec');
  if(d.cool===3){const c=P(W/2+10,H/2,hz+0.02);g+=`<ellipse cx="${c[0]}" cy="${c[1]}" rx="30" ry="17" fill="#05080a"/><g transform="translate(${c[0]} ${c[1]}) scale(1 .56)"><g class="${still?'':'fan'}" style="--s:.4s"><circle r="27" fill="none"/>${[0,1,2,3,4,5,6].map(k=>`<path transform="rotate(${k*51.4})" d="M6 -2 C12 -14 22 -16 26 -6 C20 2 12 4 6 4Z" fill="#46535a"/>`).join('')}</g><circle r="8" fill="#1d2326" stroke="#e3a857" stroke-width="2"/></g>`}}
 return g}

const ssdPages=[
 d=>`<h2>1 · Speicherzellen</h2>${seg('ssd.nand','Zelltyp',NAND.map((x,i)=>({v:i,t:x.n,s:i>S.tech.nand?'Forschung nötig':x.b+' Bit/Zelle'+(i>=3?', weniger haltbar':''),dis:i>S.tech.nand})),'Mehr Bits = billiger pro GB, aber langsamer')}
 ${seg('ssd.lay','3D-Lagen',LAYN.slice(0,S.tech.lay+1).map((x,i)=>({v:i,t:x})))}
 ${rng('ssd.cap','Kapazität',0,Math.max(0,SSD_CAP.filter(v=>v<=ssdMaxCap(d)).length-1),1,d.cap,`Nutzer brauchen gerade ca. ${ssdNeed()>=1024?fN(ssdNeed()/1024)+' TB':fN(ssdNeed())+' GB'}`)}`,
 d=>`<h2>2 · Controller & Anschluss</h2>${seg('ssd.form','Bauform & Schnittstelle',SFORM.map((x,i)=>({v:i,t:x.n,s:i===2&&!S.tech.nvme?'Forschung nötig':i>0&&!S.tech.m2?'Forschung nötig':i===2?PCIE[S.tech.pcie]+' ×4':S.tech.sata3?'600 MB/s':'300 MB/s',dis:(i>0&&!S.tech.m2)||(i===2&&!S.tech.nvme)})))}
 ${seg('ssd.ch','Flash-Kanäle',SCH.map((c,i)=>({v:i,t:c+' Kanäle',dis:i>1+S.tech.sch,s:i>1+S.tech.sch?'Forschung nötig':''})))}
 ${seg('ssd.dram','Cache',SDRAM.map((x,i)=>({v:i,t:x.n,s:i===1&&!S.tech.hmb?'Forschung nötig':i===0?'langsam bei vielen Dateien':i===2?'+4 CHF':'',dis:i===1&&!S.tech.hmb})))}
 <div id="ssdInfo"></div>`,
 d=>`<h2>3 · Bauform & Kühlung</h2>${seg('ssd.cool','Kühlung',SKC.map((x,i)=>({v:i,t:x.n,s:i>S.tech.skc?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.skc})),'Schnelle SSDs drosseln ohne Kühlung')}
 ${seg('ssd.label','Farbe',SLAB.map(c=>({v:c[0],t:c[1],sw:c[0]})))}
 ${d.form>0?seg('ssd.pcb','Platine',[{v:0,t:'Schwarz'},{v:1,t:'Grün'},{v:2,t:'Blau'}]):''}`,
 d=>finalPage('ssd',d,'SSD',4)];
function ssdSum(d,sp){const rel=Math.round(sp.perf/eraPerf('ssd')*100),cap=SSD_CAP[d.cap];
 return `<div><small>Leistung</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Lesen</small><b>${fN(sp.seq)} MB/s</b><small>${sp.thr<1?'<span class="bad">drosselt!</span>':'sequenziell'}</small></div>
 <div><small>Kapazität</small><b>${cap>=1024?fN(cap/1024)+' TB':cap+' GB'}</b><small>${NAND[d.nand].n} · ${LAYN[d.lay]}</small></div>
 <div><small>Schnittstelle</small><b>${d.form===2?PCIE[d.pcie]:'SATA'}</b><small>max ${fN(ssdIface(d))} MB/s</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Bauform</small><b>${SFORM[d.form].n}</b><small>${d.form?'22×80 mm':'100×70×7 mm'}</small></div>`}
function ssdInfo(d,sp){if($('ssdInfo'))$('ssdInfo').innerHTML=`<p class="mut" style="margin:0">${SCH[d.ch]} Kanäle schaffen ${fN(Math.min(SCH[d.ch]*40*1.85**d.lay*NAND[d.nand].sp,999999))} MB/s, die Schnittstelle ${fN(ssdIface(d))} MB/s. ${sp.thr<1?'<span class="bad">Zu heiss: mehr Kühlung nötig.</span>':''}</p>`}
TYPES.ssd={key:'ssd',tech:k=>`${SFORM[k.form].n} · ${NAND[k.nand].n} · ${SSD_CAP[k.cap]>=1024?fN(SSD_CAP[k.cap]/1024)+' TB':SSD_CAP[k.cap]+' GB'}`,label:'SSD',plural:'SSDs',art:'die SSD',art2:'Die SSD',unit:'SSD',
 mFn:y=>y<9?0:3000*1.16**(y-9),pBase:150,pGrow:0.995,markup:2.1,
 lock:()=>S.tech.ssd?'':'Forschung „Flash-SSD“ (ab 2007)',
 spec:ssdSpec,comp:ssdComp,fix:ssdFix,draw:drawSSD,pages:ssdPages,
 steps:['Speicherzellen','Controller & Anschluss','Bauform & Kühlung','Produktion & Preis'],
 sum:ssdSum,info:ssdInfo,
 fmt:{cap:v=>SSD_CAP[v]>=1024?fN(SSD_CAP[v]/1024)+' TB':SSD_CAP[v]+' GB'},slider:{},
 devCost:d=>Math.round(5000*1.15**d.lay*1.04**yrs()),
 devMo:d=>Math.min(5,2+(d.form===2?1:0)+(d.ch>=2?1:0)),
 rows:p=>[['Flash-Speicher',p.nand],['Controller & Cache',p.ctrl],['Gehäuse & Kühlung',p.body]],
 sig:d=>JSON.stringify(d),
 compName:c=>(c.name==='Flashpoint'?'FP':'NC')+(c.gen*100+50),
 nextName:()=>'Rapid '+S.id};
