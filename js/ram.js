// ===== Arbeitsspeicher (RAM) =====
const RAMG=[{n:'SDR',lo:100,hi:133,cl:[2,3],pc:800,y:1998},{n:'DDR',lo:200,hi:400,cl:[2,3],pc:200,y:2000},{n:'DDR2',lo:400,hi:1066,cl:[4,6],pc:60,y:2004},{n:'DDR3',lo:800,hi:2400,cl:[7,11],pc:12,y:2007},{n:'DDR4',lo:2133,hi:4800,cl:[14,19],pc:4,y:2014},{n:'DDR5',lo:4800,hi:8800,cl:[30,46],pc:3,y:2021},{n:'DDR6',lo:8800,hi:17600,cl:[40,60],pc:2.4,y:2028},{n:'DDR7',lo:17600,hi:32000,cl:[50,80],pc:1.8,y:2034},{n:'Optisch',lo:32000,hi:64000,cl:[40,70],pc:1.2,y:2041}];
const RAM_CAP=[0.064,0.128,0.256,0.512,1,2,4,8,16,32,48,64,128,256,512],KITS=[1,2,4,8];
const RH=[{n:'Nackte Platine',c:0,ap:0},{n:'Alu-Heatspreader',c:1.5,ap:0.02},{n:'Hoher Kühlkörper',c:3,ap:0.04},{n:'Mit Lüfter',c:6,ap:0.05},{n:'RGB-Lichtleiste',c:5,ap:0.07},{n:'Mini-Display',c:15,ap:0.1}];
const RCOL=[['#1d2326','Schwarz'],['#e6e9ec','Weiss'],['#8a9399','Silber'],['#b3262e','Rot'],['#d9a441','Gold'],['#1f5fbf','Blau']];
const RX_F=[0,0.92,1,1.05,1.12,1.2];
const jedec=g=>Math.round(RAMG[g].lo+(RAMG[g].hi-RAMG[g].lo)*0.4);
const ramMax=(g,t)=>Math.round(t.rx?RAMG[g].hi*RX_F[t.rx]:jedec(g));
const clMid=g=>(RAMG[g].cl[0]+RAMG[g].cl[1])/2;
const clMin=(g,t)=>Math.max(1,Math.round(t.rl>=2?RAMG[g].cl[0]*0.9:t.rl?RAMG[g].cl[0]:clMid(g)));
const ramNeed=()=>{const y=yrs();return y<22?0.064*2**(y/2.8):16*1.06**(y-22)};
const ramLat=d=>d.cl*2000/d.mts;
function ramComp(c,tier=1){const Y=1998+yrs(),g=lvlAt('cmem',Y),need=ramNeed()*[0.5,1,2][tier];let rd=RAM_CAP.findIndex(v=>v*2>=need);if(rd<0||rd>lvlAt('rd',Y))rd=lvlAt('rd',Y);
 return{type:'ram',gen:g,cap:rd,kit:1,mts:Math.round(Math.min(ramMax(g,{rx:lvlAt('rx',Y)}),jedec(g)*(c&&c.name==='Ramfire'?1.08:1)*[1,1,1.15][tier])),cl:Math.round(clMid(g)),rank:tier?1:0,ecc:0,rh:Y>=2003?Math.min(lvlAt('rh',Y),[1,1,4][tier]):0,color:'#1d2326',pcb:0}}
function ramSpec(d){const c=ramComp(),g=RAMG[d.gen],Y=1998+yrs(),pc=g.pc*0.88**Math.max(0,Y-g.y);
 const tot=RAM_CAP[d.cap]*KITS[d.kit],speed=(d.mts/c.mts)**0.6*(ramLat(c)/ramLat(d))**0.4;
 const unstable=d.mts>jedec(d.gen)*1.15&&d.rh===0;
 const capF=Math.min(1.3,tot/ramNeed())**0.5,perf=speed**0.6*capF**0.4*(d.rank?1.03:1)*(unstable?0.85:1)*100;
 const oc=Math.max(0,d.mts/jedec(d.gen)-1),tight=Math.max(0,(clMid(d.gen)-d.cl)/clMid(d.gen));
 const sh=evOn('short')?1.5:1;
 const parts={chips:tot*pc*(1+d.ecc*0.12)*(1+2.5*oc**1.5)*(1+tight*1.5)*sh,pcb:KITS[d.kit]*(3+d.rank*0.5),cool:KITS[d.kit]*RH[d.rh].c};
 const cost=parts.chips+parts.pcb+parts.cool;
 const appeal=1+RH[d.rh].ap+d.ecc*0.02+(d.kit>=1?0.02:0);
 return{perf,cost,parts,appeal,lat:ramLat(d),tot,unstable,penalty:unstable?-15:0,hot:false}}
function ramFix(d){const t=S.tech;d.gen=Math.min(d.gen,t.cmem);d.cap=clamp(d.cap,0,t.rd);d.rh=Math.min(d.rh,t.rh);
 d.mts=clamp(d.mts,RAMG[d.gen].lo,ramMax(d.gen,t));const cm=clMin(d.gen,t);d.cl=clamp(d.cl,cm,Math.ceil(RAMG[d.gen].cl[1]*1.4));return d}

// ---- 3D: RAM-Riegel (DIMM 133,35 × 31,25 mm) ----
function drawRAM(d,sp,name,uid,still){
 const s=2.65,kx=0.42,ky=0.26,X0=66,Yb=214,L=133.35,n=KITS[d.kit],gap=9.5,u=k=>'r'+uid+k,col=d.color,lt=isLight(col);
 const tall=d.rh>=2&&d.rh!==4?44:d.rh===4?38:31.25,pcb=d.pcb?'#1a1d1f':'#1f6b45';
 const P=(x,y,z)=>[X0+s*x-kx*s*z,Yb-s*y-ky*s*z],pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const quad=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 let g=`<defs><linearGradient id="${u('hs')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col,lt?1.03:1.5)}"/><stop offset="1" stop-color="${shade(col,lt?0.8:0.75)}"/></linearGradient>
 <linearGradient id="${u('gold')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5d684"/><stop offset="1" stop-color="#b4822c"/></linearGradient>
 <linearGradient id="${u('rgb')}" x1="0" x2="1" spreadMethod="repeat"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".25" stop-color="#ffd23b"/><stop offset=".5" stop-color="#3bd0ff"/><stop offset=".75" stop-color="#a23bff"/><stop offset="1" stop-color="#ff3b3b"/>${still?'':'<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 0" dur="3s" repeatCount="indefinite"/>'}</linearGradient>
 <filter id="${u('glow')}" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="${u('bl')}" x="-20%" y="-150%" width="140%" height="400%"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
 const sc=P(L/2,0,(n-1)*gap/2);g+=`<ellipse cx="${sc[0]}" cy="${Yb+8}" rx="${L*s*0.58}" ry="10" fill="#000" opacity=".5" filter="url(#${u('bl')})"/>`;
 const notch=d.gen>=4?72.5:d.gen>=2?71:73;
 for(let i=n-1;i>=0;i--){const z=i*gap,T=d.rh?7:3.4;
  // Platine
  g+=quad([[0,0,z],[L,0,z],[L,31.25,z],[0,31.25,z]],pcb)+quad([[0,31.25,z],[L,31.25,z],[L,31.25,z+1.3],[0,31.25,z+1.3]],shade(pcb,1.3));
  g+=quad([[2,0,z-0.1],[notch-1,0,z-0.1],[notch-1,3.2,z-0.1],[2,3.2,z-0.1]],`url(#${u('gold')})`)+quad([[notch+1,0,z-0.1],[L-2,0,z-0.1],[L-2,3.2,z-0.1],[notch+1,3.2,z-0.1]],`url(#${u('gold')})`);
  for(let x=2.4;x<L-2;x+=1.7){if(Math.abs(x-notch)<1.2)continue;g+=quad([[x,0.2,z-0.15],[x+0.3,0.2,z-0.15],[x+0.3,3.1,z-0.15],[x,3.1,z-0.15]],'#8a6420','opacity=".5"')}
  if(!d.rh){for(let k=0;k<8;k++){const x=6+k*15.5;g+=quad([[x,9,z-0.1],[x+11,9,z-0.1],[x+11,20,z-0.1],[x,20,z-0.1]],'#111518')+quad([[x,20,z-0.1],[x+11,20,z-0.1],[x+11,20,z-1],[x,20,z-1]],'#2a3035')}
   g+=quad([[L-16,23,z-0.1],[L-10,23,z-0.1],[L-10,27,z-0.1],[L-16,27,z-0.1]],'#111518');
   const o=P(8,24.5,z-0.2);g+=`<text x="${o[0]}" y="${o[1]}" font-family="Chakra Petch,sans-serif" font-size="7" fill="#d9e6dc">${esc(name).toUpperCase().slice(0,22)} · ${fN(RAM_CAP[d.cap]*1024>=1024?RAM_CAP[d.cap]:RAM_CAP[d.cap]*1024)}${RAM_CAP[d.cap]>=1?'GB':'MB'}</text>`;continue}
  // Heatspreader
  const y0=4.2,y1=tall,zz=z-1.2;
  g+=quad([[0.5,y1,zz],[L-0.5,y1,zz],[L-0.5,y1,zz+T],[0.5,y1,zz+T]],shade(col,lt?0.85:1.7));
  g+=quad([[L-0.5,y0,zz],[L-0.5,y1,zz],[L-0.5,y1,zz+T],[L-0.5,y0,zz+T]],shade(col,lt?0.62:0.55));
  g+=quad([[0.5,y0,zz],[L-0.5,y0,zz],[L-0.5,y1,zz],[0.5,y1,zz]],`url(#${u('hs')})`);
  if(d.rh>=2)for(let k=0;k<7;k++){const x=6+k*18;g+=quad([[x,y1-2,zz-0.05],[x+3,y1-2,zz-0.05],[x+3,y1-9,zz-0.05],[x,y1-9,zz-0.05]],'#000','opacity=".25"')}
  g+=quad([[0.5,y0+6,zz-0.05],[46,y0+6,zz-0.05],[40,y0+15,zz-0.05],[0.5,y0+15,zz-0.05]],'#000','opacity=".18"');
  g+=quad([[52,y0+2,zz-0.06],[L-4,y0+2,zz-0.06],[L-4,y0+2.8,zz-0.06],[52,y0+2.8,zz-0.06]],lt?'#1d2326':'#e3a857','opacity=".8"');
  const o=P(48,y0+11,zz-0.1);g+=`<text x="${o[0]}" y="${o[1]}" font-family="Chakra Petch,sans-serif" font-size="9.5" font-weight="700" fill="${lt?'#262c30':'#e8f3ec'}" letter-spacing="1">${esc(name).toUpperCase().slice(0,18)}</text>`;
  const o2=P(48,y0+6.5,zz-0.1);g+=`<text x="${o2[0]}" y="${o2[1]}" font-family="Inter,sans-serif" font-size="6.5" fill="${lt?'#4a5257':'#a3c7b4'}">${RAMG[d.gen].n}-${d.mts} CL${d.cl} · ${RAM_CAP[d.cap]>=1?RAM_CAP[d.cap]+' GB':RAM_CAP[d.cap]*1024+' MB'}</text>`;
  if(d.rh===4){g+=quad([[1.5,y1,zz+1],[L-1.5,y1,zz+1],[L-1.5,y1+5,zz+1],[1.5,y1+5,zz+1]],`url(#${u('rgb')})`,`opacity=".9" filter="url(#${u('glow')})"`)+quad([[1.5,y1+5,zz+1],[L-1.5,y1+5,zz+1],[L-1.5,y1+5,zz+T-1],[1.5,y1+5,zz+T-1]],'#fff','opacity=".55"')}
  if(d.rh===5){const a=P(8,y0+3,zz-0.1),b=P(42,y0+3,zz-0.1),c=P(42,y1-3,zz-0.1);g+=`<rect x="${a[0]}" y="${c[1]}" width="${b[0]-a[0]}" height="${a[1]-c[1]}" rx="2" fill="#071a2e"/><text x="${a[0]+4}" y="${a[1]-6}" font-family="Chakra Petch,sans-serif" font-size="8" fill="#7fe3ff">${d.mts}</text><text x="${a[0]+4}" y="${a[1]-15}" font-family="Chakra Petch,sans-serif" font-size="7" fill="#7be0a6">${38+i}°C</text>`}}
 if(d.rh===3){const z0=-3,z1=(n-1)*gap+8,y=tall+2,a=10,b=L-10;
  g+=quad([[a,y,z0],[b,y,z0],[b,y+14,z0],[a,y+14,z0]],'#15191c')+quad([[a,y+14,z0],[b,y+14,z0],[b,y+14,z1],[a,y+14,z1]],'#2a3136');
  [0.3,0.7].forEach(f=>{const c=P(a+(b-a)*f,y+7,z0-0.1);g+=`<circle cx="${c[0]}" cy="${c[1]}" r="15" fill="#05080a"/><g transform="translate(${c[0]} ${c[1]})"><g class="${still?'':'fan'}" style="--s:.6s"><circle r="13" fill="none"/>${[0,1,2,3,4,5,6].map(k=>`<path transform="rotate(${k*51.4})" d="M3 -1 C6 -7 11 -8 13 -3 C10 1 6 2 3 2Z" fill="#46535a"/>`).join('')}</g><circle r="4" fill="#1d2326" stroke="#e3a857"/></g>`})}
 return g}

const ramPages=[
 d=>`<h2>1 · Chips & Kapazität</h2>${seg('ram.gen','RAM-Generation',RAMG.slice(0,S.tech.cmem+1).map((x,i)=>({v:i,t:x.n,s:x.lo+'–'+x.hi+' MT/s'})),'Neue Generationen unter Forschung → Standards')}
 ${rng('ram.cap','Grösse pro Modul',0,S.tech.rd,1,d.cap,`Programme brauchen gerade ca. ${ramNeed()>=1?(Math.round(ramNeed()*10)/10).toLocaleString('de-CH')+' GB':Math.round(ramNeed()*1024)+' MB'}`)}
 ${seg('ram.kit','Kit',KITS.map((k,i)=>({v:i,t:k+'×',s:k>1?k+' Module':'1 Modul'})))}
 ${seg('ram.rank','Aufbau',[{v:0,t:'Single-Rank',s:'günstiger'},{v:1,t:'Dual-Rank',s:'+3 % Leistung'}])}
 ${seg('ram.ecc','Fehlerkorrektur (ECC)',[{v:0,t:'Aus'},{v:1,t:'An',s:'+12 %, gefragt bei Profis'}])}`,
 d=>{const g=RAMG[d.gen],mx=ramMax(d.gen,S.tech),cm=clMin(d.gen,S.tech);return `<h2>2 · Takt & Timings</h2>
 ${rng('ram.mts','Takt (MT/s)',g.lo,mx,Math.max(1,Math.round((mx-g.lo)/60)),d.mts,`Standard (JEDEC) bis ${jedec(d.gen)} MT/s, darüber Übertaktung: teurere Chips${S.tech.rx?'':' · Forschung „XMP-Profile“ für mehr'}`)}
 ${rng('ram.cl','CAS-Latenz (CL)',cm,Math.ceil(g.cl[1]*1.4),1,d.cl,'Kleiner = schneller, aber teurer'+(S.tech.rl?'':' · Forschung „Chip-Selektion“ für schärfere Werte'))}
 <div id="ramInfo"></div>`},
 d=>`<h2>3 · Kühlung & Optik</h2>${seg('ram.rh','Kühlung & Licht',RH.map((x,i)=>({v:i,t:x.n,s:i>S.tech.rh?'Forschung nötig':i?'+'+x.c+' CHF pro Modul':'',dis:i>S.tech.rh})),'Ohne Kühlung wird übertakteter RAM instabil')}
 ${seg('ram.color','Farbe',RCOL.map(c=>({v:c[0],t:c[1],sw:c[0]})))}
 ${seg('ram.pcb','Platine',[{v:0,t:'Grün'},{v:1,t:'Schwarz'}])}`,
 d=>finalPage('ram',d,'RAM-Kit',4)];
function ramSum(d,sp){const rel=Math.round(sp.perf/eraPerf('ram')*100);
 return `<div><small>Leistung</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Takt</small><b>${fN(d.mts)} MT/s</b><small>${d.mts>jedec(d.gen)?'übertaktet (XMP)':'Standard'}</small></div>
 <div><small>Latenz</small><b>${sp.lat.toLocaleString('de-CH',{maximumFractionDigits:1})} ns</b><small>CL${d.cl}</small></div>
 <div><small>Kapazität</small><b>${sp.tot>=1?fN(sp.tot)+' GB':Math.round(sp.tot*1024)+' MB'}</b><small>${KITS[d.kit]}× ${RAM_CAP[d.cap]>=1?RAM_CAP[d.cap]+' GB':RAM_CAP[d.cap]*1024+' MB'}</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b><small>pro Kit</small></div><div><small>Stabilität</small><b class="${sp.unstable?'bad':''}">${sp.unstable?'instabil':'stabil'}</b><small>${sp.unstable?'braucht Kühlung':'ok'}</small></div>`}
function ramInfo(d,sp){if($('ramInfo'))$('ramInfo').innerHTML=`<p class="mut" style="margin:0">Echte Latenz: <b>${sp.lat.toLocaleString('de-CH',{maximumFractionDigits:2})} ns</b>. ${sp.unstable?'<span class="bad">So hoch übertaktet braucht der RAM mindestens einen Heatspreader.</span>':''}</p>`}
TYPES.ram={key:'ram',tech:k=>`${RAMG[k.gen].n}-${k.mts} CL${k.cl} · ${KITS[k.kit]}× ${RAM_CAP[k.cap]>=1?RAM_CAP[k.cap]+' GB':RAM_CAP[k.cap]*1024+' MB'}`,label:'RAM',plural:'RAM-Kits',art:'das RAM-Kit',art2:'Das RAM-Kit',unit:'Kit',
 mBase:6000,mGrow:1.1,pBase:150,pGrow:0.995,markup:2.1,
 spec:ramSpec,comp:ramComp,fix:ramFix,draw:drawRAM,pages:ramPages,
 steps:['Chips & Kapazität','Takt & Timings','Kühlung & Optik','Produktion & Preis'],
 sum:ramSum,info:ramInfo,
 fmt:{cap:v=>RAM_CAP[v]>=1?RAM_CAP[v]+' GB':RAM_CAP[v]*1024+' MB',mts:v=>fN(v)+' MT/s',cl:v=>'CL'+v},
 slider:{},
 devCost:d=>Math.round(2500*1.12**d.gen*1.06**yrs()),
 devMo:d=>Math.min(4,2+(d.rh>=4?1:0)+(d.mts>jedec(d.gen)*1.1?1:0)),
 rows:p=>[['Speicherchips',p.chips],['Platinen',p.pcb],['Kühlung & Licht',p.cool]],
 sig:d=>JSON.stringify(d),
 compName:c=>(c.name==='Memtek'?'Value ':'Fury ')+c.gen,
 nextName:()=>'Velocity '+S.id};
