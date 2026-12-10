// ===== Prozessoren (CPU) =====
const CORE_STEPS=[1,2,4,6,8,12,16,24,32,48,64,96,128,192,256];
const CPU_CLK=[500,1500,3000,3600,3800,4000,4500,5000,5500,6000,6300,6600,7000,7500,8000];
const CPU_W=[85,22,15,8,4.6,2.9,1.5,0.9,0.82,0.78,0.57,0.45,0.32,0.25,0.18];
const CMEMS=['SDR','DDR','DDR2','DDR3','DDR4','DDR5','DDR6','DDR7','Optischer RAM'],CMEM_BW=[0.8,2.1,6.4,12.8,25.6,51.2,102,204,500];
const PCIE=['AGP','PCIe 1.0','PCIe 2.0','PCIe 3.0','PCIe 4.0','PCIe 5.0','PCIe 6.0','PCIe 7.0','PCIe 8.0'];
const CHS=[1,2,4,8,12],LANES=[16,20,24,28,48,64,128];
const L3OPT=[0,0.25,0.5,1,2,4,6,8,12,16,24,32,48,64,96,128,192,256,384,512];
const IGPU=[{n:'Keine',c:0,w:0,ap:0},{n:'Basis-Grafik',c:6,w:6,ap:0.04},{n:'Gaming-iGPU',c:16,w:18,ap:0.08},{n:'Raytracing-iGPU',c:32,w:35,ap:0.11}];
const NPU=[{n:'Keine',c:0,w:0,ap:0},{n:'10 TOPS',c:4,w:2,ap:0.03},{n:'50 TOPS',c:8,w:4,ap:0.06},{n:'200 TOPS',c:16,w:8,ap:0.09},{n:'1000 TOPS',c:30,w:15,ap:0.12}];
const IHS=[{n:'Nickel-Kupfer',c:2,f:1,ap:0},{n:'Verlötet (Indium)',c:4,f:1.03,ap:0.01},{n:'Flüssigmetall',c:8,f:1.05,ap:0.02},{n:'Diamant',c:30,f:1.09,ap:0.04}];
const BOX=[{n:'Kein Kühler',c:0,ap:0},{n:'Standard-Kühler',c:6,ap:0.03},{n:'Turm-Kühler RGB',c:18,ap:0.06},{n:'Mini-AIO',c:45,ap:0.08}];
const SUBS=[['#1f6b45','Grün'],['#1d4f8a','Blau'],['#1c2023','Schwarz']];
const maxCh=t=>[2,4,8,12][t.ch]||2;
const pkgDims=d=>d.cores>32?[76,105]:d.cores>16?[58.5,75.4]:[37.5,37.5];
const l3eff=d=>d.l3*(d.vc?3:1);
function cpuPower(d){const mc=CPU_CLK[d.n],oc=d.boost>mc?(d.boost/mc)**2:1;
 return (d.cores+0.3*d.ecores)*(d.boost/1000)**1.5*CPU_W[d.n]*(d.smt?1.08:1)*oc+IGPU[d.igpu].w+NPU[d.npu].w}
const craw=d=>{const ipc=(1+0.18*d.ca)*(1+0.05*d.isa)*(d.chip&&!d.mono?0.98:1),pc=l3eff(d)/Math.max(1,d.cores+0.5*d.ecores),cf=0.78+0.22*Math.min(1,pc/2)+(d.vc?0.1:0);
 return{ipc,cf,mt:(d.cores+0.45*d.ecores)*(d.smt?1.25:1)*(d.base+d.boost)/2000*ipc*cf}};
const cbw=d=>CHS[d.ch]*CMEM_BW[d.cmem];
function cpuComp(c,tier=1){const Y=1998+yrs(),n=NODE_Y.filter(v=>v<=Y).length-1,mcl=lvlAt('mc',Y),cores=CORE_STEPS[clamp(mcl-(c&&c.name==='Silicor'?0:1)+tier-1,0,mcl)];
 const boost=Math.round(CPU_CLK[n]*[0.85,0.95,1][tier]),chip=lvlAt('chip',Y),silicor=!c||c.name==='Silicor';
 const d={type:'cpu',n,ca:lvlAt('ca',Y),isa:lvlAt('isa',Y),cores,ecores:0,smt:Y>=2002?1:0,base:Math.round(boost*0.8),boost,
  l3:L3OPT.find(v=>v>=cores*[1,1.5,2.5][tier])||512,vc:0,chip,mono:chip?0:1,cmem:lvlAt('cmem',Y),ch:1,pcie:lvlAt('pcie',Y),lanes:Y>=2017?1:0,
  igpu:silicor?Math.min(1,lvlAt('igpu',Y)):0,npu:Math.min(1,lvlAt('npu',Y)),ihs:Math.min(1,lvlAt('ihs',Y)),box:1,sub:silicor?1:0};
 if(Y<2000)d.l3=0;d.tdp=Math.ceil(cpuPower(d)*1.05);return d}
const cRef=()=>{const c=cpuComp();return cbw(c)/craw(c).mt};
function cpuSpec(d){const r=craw(d),power=cpuPower(d),pw=power>d.tdp?d.tdp/power:1,ih=IHS[d.ihs];
 const bf=clamp((cbw(d)/r.mt)/cRef(),0.25,1.3)**0.3;
 const st=d.boost/1000*r.ipc*r.cf*(pw<1?pw**0.25:1)*ih.f*(d.chip&&!d.mono?1:1.03);
 const mt=r.mt*bf*(pw<1?pw**0.7:1)*ih.f;
 const perf=Math.sqrt(st*mt),eraTdp=cpuComp().tdp;
 const appeal=1+IGPU[d.igpu].ap+NPU[d.npu].ap*(S.t>=300?1.5:1)+BOX[d.box].ap+ih.ap+(LANES[d.lanes]>=24?0.02:0)-Math.max(0,d.tdp/eraTdp-1.4)*0.15;
 const sh=evOn('short')?1.5:1,many=d.chip&&!d.mono&&d.cores>8;
 const parts={chip:((d.cores+0.4*d.ecores)*12/1.55**d.n*(many?0.75:1)+(d.cores>8&&!many?d.cores*2/1.55**d.n:0))*sh,
  cache:(d.l3*1.2/1.4**d.n*(d.vc?2.5:1))*sh,
  io:CHS[d.ch]*2+LANES[d.lanes]*0.15+d.pcie*0.5,
  extra:IGPU[d.igpu].c+NPU[d.npu].c,
  pack:8+ih.c+BOX[d.box].c};
 const cost=parts.chip+parts.cache+parts.io+parts.extra+parts.pack;
 return{perf,st,mt,power,pw,cost,parts,appeal,hot:false,bw:cbw(d),penalty:pw<0.8?-8:0}}
function cpuFix(d){const t=S.tech;
 d.n=Math.min(d.n,t.n);d.ca=t.ca;d.isa=t.isa;d.cores=clamp(d.cores,1,CORE_STEPS[t.mc]);
 d.ecores=t.hyb?clamp(d.ecores,0,d.cores*2):0;d.smt=t.smt?d.smt:0;d.vc=t.vc?d.vc:0;d.chip=t.chip;if(!t.chip)d.mono=1;
 const mc=CPU_CLK[d.n];d.base=clamp(d.base,100,mc);d.boost=clamp(d.boost,d.base,Math.round(mc*1.15));
 const mx=Math.max(0.5,4*(d.cores+d.ecores/2));if(d.l3>mx)d.l3=L3OPT.filter(v=>v<=mx).pop();
 d.cmem=Math.min(d.cmem,t.cmem);if(CHS[d.ch]>maxCh(t))d.ch=CHS.indexOf(maxCh(t));d.pcie=Math.min(d.pcie,t.pcie);
 d.igpu=Math.min(d.igpu,t.igpu);d.npu=Math.min(d.npu,t.npu);d.ihs=Math.min(d.ihs,t.ihs);d.box=Math.min(d.box,t.box);
 d.tdp=clamp(d.tdp,10,4000);return d}

// ---- 3D-Modell: Explosionsansicht, Heatspreader angehoben ----
function drawCPU(d,sp,name,uid){
 const [W,H]=pkgDims(d),OX=-0.74*W,OY=0.74*H,s=Math.min(4.6,430/((W+H)*0.866*1.74),150/((W+H)*0.5)),cx=240+0.866*s*0.37*(W+H),cy=150,T=1.3,u=k=>'c'+uid+k;
 const P=(x,y,z)=>[cx+((x-W/2)-(y-H/2))*0.866*s,cy+((x-W/2)+(y-H/2))*0.5*s-z*s];
 const pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const poly=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 const box=(x,y,w,h,z0,z1,top,side1,side2,ex='')=>poly([[x,y+h,z0],[x+w,y+h,z0],[x+w,y+h,z1],[x,y+h,z1]],side1)+poly([[x+w,y,z0],[x+w,y+h,z0],[x+w,y+h,z1],[x+w,y,z1]],side2)+poly([[x,y,z1],[x+w,y,z1],[x+w,y+h,z1],[x,y+h,z1]],top,ex);
 const sub=SUBS[d.sub||0][0],ih=IHS[d.ihs],dia=d.ihs===3,Z=7,TH=2.8;
 let g=`<defs><linearGradient id="${u('die')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a5d6b"/><stop offset=".45" stop-color="#1b252d"/><stop offset="1" stop-color="#2f3e49"/></linearGradient>
 <linearGradient id="${u('vc')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c8e9a"/><stop offset="1" stop-color="#36444e"/></linearGradient>
 <linearGradient id="${u('lid')}" gradientUnits="userSpaceOnUse" x1="${P(OX,OY,Z)[0]}" y1="${P(OX,OY,Z)[1]}" x2="${P(W+OX,H+OY,Z)[0]}" y2="${P(W+OX,H+OY,Z)[1]}"><stop offset="0" stop-color="${dia?'#59626b':'#f2f5f7'}"/><stop offset=".5" stop-color="${dia?'#1f252b':'#c2c9ce'}"/><stop offset="1" stop-color="${dia?'#3a4249':'#8f989e'}"/></linearGradient>
 <filter id="${u('bl')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="8"/></filter></defs>`;
 [[W/2,H/2],[W/2+OX,H/2+OY]].forEach(([x,y],i)=>{const c0=P(x,y,0);g+=`<ellipse cx="${c0[0]}" cy="${c0[1]+10}" rx="${(W+H)*0.42*s}" ry="${(W+H)*0.19*s}" fill="#000" opacity="${i?0.25:0.45}" filter="url(#${u('bl')})"/>`});
 // Substrat
 g+=box(0,0,W,H,0,T,sub,shade(sub,0.55),shade(sub,0.7));
 g+=poly([[0,H-4,T],[0,H,T],[4,H,T]],'#e3b552');
 const m=W*0.06;for(let i=0;i<Math.floor(W/3.2);i++){const x=m+i*3.2;if(x>W-m)break;g+=box(x,1.2,1.4,0.8,T,T+0.5,'#b8943e','#6e5a2a','#8a7233')+box(x,H-2,1.4,0.8,T,T+0.5,'#1a1d1f','#0c0e0f','#121416')}
 // Chips
 const dies=[];const many=d.chip&&!d.mono&&d.cores>8;
 if(many){const nC=Math.min(32,Math.ceil(d.cores/8)),io=[W*0.32,H*0.3];dies.push({x:W/2-io[0]/2,y:H/2-io[1]/2,w:io[0],h:io[1],k:'io'});
  const cols=nC<=2?2:nC<=8?2:4,rows=Math.ceil(nC/cols),cw=Math.min(W*0.16,(W*0.86-io[0])/(cols/2)/1.15)*(cols>2?1:1),ch=Math.min(H*0.18,H*0.86/rows/1.2);
  for(let i=0;i<nC;i++){const side=i%2,col=Math.floor(i/2)%(cols/2),row=Math.floor(i/cols);const x=side?W/2+io[0]/2+2+col*(cw+1.5):W/2-io[0]/2-2-cw-col*(cw+1.5);const y=H/2-(rows*(ch+1.5))/2+row*(ch+1.5);dies.push({x,y,w:cw,h:ch,k:'ccd'})}}
 else{const units=d.cores+d.ecores*0.3+d.l3/4+d.igpu*3+d.npu,side=clamp(Math.sqrt(units)*3.2,7,Math.min(W,H)*0.62);const w=side*1.25>Math.min(W,H)*0.7?side:side*1.25;dies.push({x:W/2-w/2,y:H/2-side/2,w,h:side,k:'mono'})}
 dies.forEach(q=>{g+=box(q.x,q.y,q.w,q.h,T,T+0.7,`url(#${u('die')})`,'#0e1418','#161f25');
  const z=T+0.71;if(q.k==='mono'){const cols=Math.ceil(Math.sqrt(d.cores)),rows=Math.ceil(d.cores/cols),cw=q.w*0.62/cols,chh=q.h*0.7/rows;
   for(let i=0;i<d.cores;i++){const x=q.x+q.w*0.04+(i%cols)*cw,y=q.y+q.h*0.15+Math.floor(i/cols)*chh;g+=poly([[x+0.3,y+0.3,z],[x+cw-0.3,y+0.3,z],[x+cw-0.3,y+chh-0.3,z],[x+0.3,y+chh-0.3,z]],'#5d7a8c','opacity=".55"')}
   g+=poly([[q.x+q.w*0.69,q.y+q.h*0.15,z],[q.x+q.w*0.96,q.y+q.h*0.15,z],[q.x+q.w*0.96,q.y+q.h*(d.igpu?0.55:0.85),z],[q.x+q.w*0.69,q.y+q.h*(d.igpu?0.55:0.85),z]],'#8aa0ad','opacity=".35"');
   if(d.igpu)g+=poly([[q.x+q.w*0.69,q.y+q.h*0.6,z],[q.x+q.w*0.96,q.y+q.h*0.6,z],[q.x+q.w*0.96,q.y+q.h*0.85,z],[q.x+q.w*0.69,q.y+q.h*0.85,z]],'#3f7bd1','opacity=".55"');
   if(d.npu)g+=poly([[q.x+q.w*0.04,q.y+q.h*0.88,z],[q.x+q.w*0.3,q.y+q.h*0.88,z],[q.x+q.w*0.3,q.y+q.h*0.96,z],[q.x+q.w*0.04,q.y+q.h*0.96,z]],'#a35ad6','opacity=".6"')}
  else if(q.k==='io'){if(d.igpu)g+=poly([[q.x+q.w*0.1,q.y+q.h*0.55,z],[q.x+q.w*0.9,q.y+q.h*0.55,z],[q.x+q.w*0.9,q.y+q.h*0.9,z],[q.x+q.w*0.1,q.y+q.h*0.9,z]],'#3f7bd1','opacity=".55"');
   if(d.npu)g+=poly([[q.x+q.w*0.1,q.y+q.h*0.1,z],[q.x+q.w*0.45,q.y+q.h*0.1,z],[q.x+q.w*0.45,q.y+q.h*0.4,z],[q.x+q.w*0.1,q.y+q.h*0.4,z]],'#a35ad6','opacity=".6"')}
  else for(let i=0;i<8;i++){const x=q.x+q.w*0.08+(i%2)*q.w*0.44,y=q.y+q.h*0.06+Math.floor(i/2)*q.h*0.23;g+=poly([[x,y,z],[x+q.w*0.4,y,z],[x+q.w*0.4,y+q.h*0.19,z],[x,y+q.h*0.19,z]],'#5d7a8c','opacity=".5"')}
  if(d.vc&&q.k!=='io')g+=box(q.x+q.w*0.1,q.y+q.h*0.1,q.w*0.8,q.h*0.8,T+0.7,T+1.2,`url(#${u('vc')})`,'#2a343b','#36424a');
  if(d.ihs>=1)g+=poly([[q.x,q.y,T+(d.vc&&q.k!=='io'?1.25:0.75)],[q.x+q.w,q.y,T+(d.vc&&q.k!=='io'?1.25:0.75)],[q.x+q.w,q.y+q.h,T+(d.vc&&q.k!=='io'?1.25:0.75)],[q.x,q.y+q.h,T+(d.vc&&q.k!=='io'?1.25:0.75)]],d.ihs===3?'#9fb3c4':'#e6ebee',`opacity="${d.ihs===2?0.5:0.3}"`)});
 // Explosions-Hilfslinien
 const ins=W>40?3:2.5;[[ins,ins],[ins,H-ins],[W-ins,H-ins]].forEach(([x,y])=>{const a=P(x,y,T),b=P(x+OX,y+OY,Z);g+=`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#a3c7b4" stroke-opacity=".45" stroke-dasharray="3 3"/>`});
 // Heatspreader
 const k=ins,c=W>40?5:3.2,pg=[[k+c,k],[W-k-c,k],[W-k,k+c],[W-k,H-k-c],[W-k-c,H-k],[k+c,H-k],[k,H-k-c],[k,k+c]].map(([x,y])=>[x+OX,y+OY]);
 for(let i=0;i<pg.length;i++){const a=pg[i],b=pg[(i+1)%pg.length],nx=b[1]-a[1],ny=-(b[0]-a[0]);if(nx+ny>0.01)g+=poly([[a[0],a[1],Z],[b[0],b[1],Z],[b[0],b[1],Z+TH],[a[0],a[1],Z+TH]],dia?'#14181c':(nx>ny?'#7f888e':'#a6aeb3'))}
 g+=poly(pg.map(p=>[p[0],p[1],Z+TH]),`url(#${u('lid')})`,`stroke="#fff" stroke-opacity=".35"`);

 const kk=Math.min(W,H)*0.0078,o=P(OX+k+3,OY+k+4.5,Z+TH),M=`matrix(${(0.866*s*kk).toFixed(3)} ${(0.5*s*kk).toFixed(3)} ${(-0.866*s*kk).toFixed(3)} ${(0.5*s*kk).toFixed(3)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})`,tc=dia?'#c9d6df':'#4a5257';
 const thr=d.cores*(d.smt?2:1)+d.ecores,lines=[['TYCOON',12,700],[esc(name).toUpperCase().slice(0,18),10,700],[`${d.cores+d.ecores}C/${thr}T · ${(d.boost/1000).toLocaleString('de-CH',{maximumFractionDigits:1})} GHz`,8.5,600],[`${NODE_L[d.n]} · ${d.tdp} W · ${d.vc?'3D-CACHE':'L3 '+fV(d.l3*1024)}`,8.5,400],[`© ${curYear()} · ${PCIE[d.pcie]} · ${CMEMS[d.cmem]}`,8,400],[`X${(S.id*7919%99999).toString().padStart(5,'0')}-${curYear()%100}`,8,400]];
 let ly=0;g+=`<g transform="${M}" font-family="Chakra Petch,sans-serif" fill="${tc}" opacity=".9">`+lines.map(([t,fz,fw])=>{ly+=fz*1.35;return `<text x="0" y="${ly}" font-size="${fz}" font-weight="${fw}">${t}</text>`}).join('')+`</g>`;
 g+=poly([[OX+W-k-7,OY+H-k-2.5,Z+TH],[OX+W-k-2.5,OY+H-k-2.5,Z+TH],[OX+W-k-2.5,OY+H-k-7,Z+TH]],'#e3b552','opacity=".9"');
 return g}

const cpuPages=[
 d=>{const mc=CPU_CLK[d.n],mxC=CORE_STEPS[S.tech.mc];return `<h2>1 · Kerne & Takt</h2>${seg('cpu.n','Fertigung',NODE_L.slice(0,S.tech.n+1).map((v,i)=>({v:i,t:v,s:'Ausbeute '+Math.round(yieldOf(i)*100)+' %'})),'Neuer = sparsamer und schneller')}
 ${rng('cpu.cores','Leistungs-Kerne',1,mxC,1,d.cores,`Erforscht: bis ${mxC} ${mxC===1?'Kern':'Kerne'}`)}
 ${S.tech.hyb?rng('cpu.ecores','Effizienz-Kerne',0,d.cores*2,1,d.ecores,'Sparsam: je etwa halbe Leistung, wenig Strom'):'<p class="mut" style="margin:0">Effizienz-Kerne: Forschung „Hybrid-Kerne“ nötig.</p>'}
 ${seg('cpu.smt','Multithreading (SMT)',[{v:0,t:'Aus'},{v:1,t:'An',s:S.tech.smt?'2 Threads pro Kern, +25 %':'Forschung nötig',dis:!S.tech.smt}])}
 ${rng('cpu.base','Basistakt',100,mc,10,d.base)}
 ${rng('cpu.boost','Boost-Takt',d.base,Math.round(mc*1.15),10,d.boost,`Über ${(mc/1000).toLocaleString('de-CH')} GHz ist Übertaktung: viel mehr Strom`)}
 <p class="mut" style="margin:0">Architektur: ${S.tech.ca?RL.find(r=>r.k==='ca'&&r.v===S.tech.ca).name:'Grundmodell'} · Befehlssatz: ${S.tech.isa?RL.find(r=>r.k==='isa'&&r.v===S.tech.isa).name:'x86'}</p>`},
 d=>{const mx=Math.max(0.5,4*(d.cores+d.ecores/2)),opts=L3OPT.filter(v=>v<=mx);return `<h2>2 · Cache & Aufbau</h2>
 ${rng('cpu.l3','L3-Cache',0,opts.length-1,1,Math.max(0,opts.indexOf(d.l3)),'Mehr Cache = schnellere Kerne, grösserer Chip')}
 ${seg('cpu.vc','3D-Cache',[{v:0,t:'Aus'},{v:1,t:'An',s:S.tech.vc?'dreifacher L3, top für Spiele':'Forschung nötig',dis:!S.tech.vc}])}
 ${seg('cpu.mono','Aufbau',[{v:1,t:'Monolithisch',s:'ein grosser Chip, +3 % Single-Core'},{v:0,t:'Chiplets',s:S.tech.chip?'viele kleine Chips, billiger ab 9 Kernen':'Forschung nötig',dis:!S.tech.chip}])}`},
 d=>`<h2>3 · Speicher & PCIe</h2>${seg('cpu.cmem','Arbeitsspeicher',CMEMS.slice(0,S.tech.cmem+1).map((v,i)=>({v:i,t:v})))}
 ${seg('cpu.ch','Speicherkanäle',CHS.map((c,i)=>({v:i,t:c+'×',dis:c>maxCh(S.tech),s:c>maxCh(S.tech)?'Forschung nötig':''})))}
 ${seg('cpu.pcie','PCIe-Version',PCIE.slice(0,S.tech.pcie+1).map((v,i)=>({v:i,t:v})))}
 ${seg('cpu.lanes','PCIe-Lanes',LANES.map((l,i)=>({v:i,t:l})),'Ab 24 Lanes mögen Profis die CPU mehr')}
 <div id="cmemInfo"></div>`,
 d=>`<h2>4 · Grafik & KI</h2>${seg('cpu.igpu','Eingebaute Grafik',IGPU.map((x,i)=>({v:i,t:x.n,s:i>S.tech.igpu?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.igpu})))}
 ${seg('cpu.npu','KI-Beschleuniger (NPU)',NPU.map((x,i)=>({v:i,t:x.n,s:i>S.tech.npu?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.npu})),'Ab dem KI-Boom besonders gefragt')}`,
 d=>`<h2>5 · Strom & Gehäuse</h2>${rng('cpu.tdp','Strom-Limit (TDP)',10,4000,5,d.tdp,'Unter dem Verbrauch wird die CPU gedrosselt; zu hoch schreckt Käufer ab')}
 ${seg('cpu.ihs','Heatspreader',IHS.map((x,i)=>({v:i,t:x.n,s:i>S.tech.ihs?'Forschung nötig':`+${x.c} CHF`+(i?`, +${Math.round((x.f-1)*100)} %`:''),dis:i>S.tech.ihs})))}
 ${seg('cpu.box','Box-Kühler',BOX.map((x,i)=>({v:i,t:x.n,s:i>S.tech.box?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.box})))}
 ${seg('cpu.sub','Farbe der Platine',SUBS.map((c,i)=>({v:i,t:c[1],sw:c[0]})))}
 <div id="cpuPow"></div>`,
 d=>finalPage('cpu',d,'CPU')];
function cpuSum(d,sp){const c=cpuSpec(cpuComp()),rel=Math.round(sp.perf/c.perf*100),[W,H]=pkgDims(d);
 return `<div><small>Leistung</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Single-Core</small><b>${Math.round(sp.st/c.st*100)} %</b><small>Spiele, Alltag</small></div>
 <div><small>Multi-Core</small><b>${Math.round(sp.mt/c.mt*100)} %</b><small>Video, Rendern</small></div>
 <div><small>Verbrauch</small><b class="${sp.pw<1?'bad':''}">${fN(Math.min(sp.power,d.tdp))} W</b><small>${sp.pw<1?'gedrosselt auf TDP':'unter TDP'}</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Gehäuse</small><b>${W.toLocaleString('de-CH')}×${H.toLocaleString('de-CH')}</b><small>mm</small></div>`}
function cpuInfo(d,sp){
 if($('cmemInfo'))$('cmemInfo').innerHTML=`<p class="mut" style="margin:0">Speicher-Bandbreite: <b>${fN(sp.bw)} GB/s</b>. ${(cbw(d)/craw(d).mt)/cRef()<0.8?'<span class="bad">Zu wenig für so viele Kerne, mehr Kanäle helfen.</span>':'Passt zu deinen Kernen.'}</p>`;
 if($('cpuPow'))$('cpuPow').innerHTML=meter('Verbrauch vs. TDP',sp.power,d.tdp,`${fN(sp.power)} / ${fN(d.tdp)} W`,sp.pw<1)}
TYPES.cpu={key:'cpu',tech:k=>`${NODE_L[k.n]} · ${k.cores} Kerne · ${(k.boost/1000).toLocaleString('de-CH',{maximumFractionDigits:2})} GHz · ${k.tdp} W`,label:'CPU',plural:'CPUs',art:'die CPU',art2:'Die CPU',unit:'CPU',
 mBase:4000,mGrow:1.11,pBase:150,pGrow:1.035,markup:2.2,
 spec:cpuSpec,comp:cpuComp,fix:cpuFix,draw:(d,sp,name,uid)=>drawCPU(d,sp,name,uid),pages:cpuPages,
 steps:['Kerne & Takt','Cache & Aufbau','Speicher & PCIe','Grafik & KI','Strom & Gehäuse','Produktion & Preis'],
 sum:cpuSum,info:cpuInfo,
 fmt:{cores:v=>v,ecores:v=>v,base:v=>(v/1000).toLocaleString('de-CH',{minimumFractionDigits:2})+' GHz',boost:v=>(v/1000).toLocaleString('de-CH',{minimumFractionDigits:2})+' GHz',l3:v=>v?fV(v*1024):'keiner',tdp:v=>v+' W'},
 slider:{l3:(d,i)=>L3OPT.filter(v=>v<=Math.max(0.5,4*(d.cores+d.ecores/2)))[i]},
 devCost:d=>Math.round(6000*1.4**d.n+1500*d.ca+(d.vc?5000:0)),
 devMo:d=>Math.min(5,3+(d.cores>16?1:0)+(d.vc?1:0)),
 rows:p=>[['Kerne',p.chip],['Cache',p.cache],['Speicher & PCIe',p.io],['Grafik & KI',p.extra],['Gehäuse & Kühler',p.pack]],
 sig:(d)=>JSON.stringify(d)+S.id,
 compName:c=>(c.name==='Silicor'?'S':'')+(c.gen*100+(c.name==='Silicor'?0:50)),
 nextName:()=>'Tycoon '+(S.id*100+'').padStart(3,'0')};
