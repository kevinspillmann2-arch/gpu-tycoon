// ===== Mainboards =====
const MFORM=[{n:'ATX',w:305,h:244,c:8,sl:4,x16:3,m2:5},{n:'Micro-ATX',w:244,h:244,c:6,sl:4,x16:2,m2:3},{n:'Mini-ITX',w:170,h:170,c:5,sl:2,x16:1,m2:2},{n:'E-ATX',w:305,h:330,c:12,sl:8,x16:4,m2:5}];
const TIER=[{n:'Einsteiger',c:4,f:0},{n:'Mittelklasse',c:8,f:1},{n:'High-End',c:15,f:2},{n:'Workstation',c:30,f:3}];
const VRM_PH=[4,6,8,12,16,20,24,30],MOS_A=[20,30,40,50,60,70,90,110,150];
const VRMC=[{n:'Keine',c:0},{n:'Alu-Kühlkörper',c:3},{n:'Mit Heatpipe',c:8},{n:'Aktiv mit Lüfter',c:15}];
const USBN=['USB 1.1','USB 2.0','USB 3.0','USB 3.2','USB4','USB5'],LANN=['100 Mbit','1 Gbit','2,5 Gbit','10 Gbit','25 Gbit','100 Gbit'],LANC=[1,2,6,15,30,60];
const WIFIN=['Kein WLAN','WiFi 4','WiFi 5','WiFi 6','WiFi 7','WiFi 8','WiFi 9'],WIFIC=[0,6,10,14,18,24,30];
const AUDN=['Basis-Sound','HiFi-Audio','Studio-DAC'],SLOTS=[2,4,8];
const MCOL=[['#1f6b45','Grün'],['#1c2023','Schwarz'],['#e6e9ec','Weiss'],['#1d4f8a','Blau']];
const MHS=[['#8a9399','Silber'],['#1d2326','Schwarz'],['#e6e9ec','Weiss'],['#b3262e','Rot'],['#d9a441','Gold']];
const mbPower=d=>VRM_PH[0]&&d.ph*MOS_A[d.mos]*1.2*0.9*[0.9,1,1.08,1.15][d.vrmc];
const cpuNeed=()=>cpuComp({name:'Silicor'}).tdp;
function mbScore(d){const pf=Math.min(1.2,mbPower(d)/(cpuNeed()*1.6));
 return (1+0.2*d.tier)*(1+0.06*d.usb+0.06*d.lan+0.05*d.wifi+0.12*d.pcie+0.12*d.cmem)*(1+0.05*SLOTS[d.slots]/2+0.06*d.x16+0.04*d.m2+0.01*d.usbn+0.04*d.aud+0.03*d.bios+0.02*d.armor+0.02*d.ioc)*pf**0.5}
function mbComp(c,tier=1){const Y=1998+yrs(),pro=c&&c.name==='Circuitry',tf=Math.min(2,Math.max(0,tier+(pro?1:0)));
 return{type:'mb',form:tier===0?1:0,tier:tf,cmem:lvlAt('cmem',Y),slots:1,ph:VRM_PH[lvlAt('vrm',Y)],mos:lvlAt('mos',Y),vrmc:Y>=2008?1:0,pcie:lvlAt('pcie',Y),x16:2,armor:Y>=2016?1:0,m2:Y>=2013?2:0,usb:lvlAt('usb',Y),usbn:8,lan:lvlAt('lan',Y),wifi:Math.max(0,lvlAt('wifi',Y)-1),aud:Math.min(1,lvlAt('aud',Y)),bios:Y>=2015?1:0,ioc:Y>=2017?1:0,rgb:Y>=2016?1:0,color:'#1c2023',hs:'#8a9399'}}
function mbSpec(d){const sc=mbScore(d),perf=sc/mbScore(mbComp())*100,pw=mbPower(d),need=cpuNeed();
 const parts={pcb:MFORM[d.form].c*[1,1.2,1.5,2][d.tier]+TIER[d.tier].c,vrm:d.ph*1.2*(1+d.mos*0.1)+VRMC[d.vrmc].c,
  slots:SLOTS[d.slots]*1.5+d.x16*2*(d.armor?1.5:1)+d.m2*1.5,io:d.usbn*0.4*(1+d.usb*0.2)+LANC[d.lan]+WIFIC[d.wifi]+[1,4,10][d.aud],extra:d.bios*3+[0,3,5][d.rgb]+d.ioc*2};
 const cost=Object.values(parts).reduce((a,b)=>a+b,0)*(evOn('short')?1.3:1);
 const appeal=1+[0,0.03,0.05][d.rgb]+d.bios*0.02+(d.wifi?0.02:0)+(d.form===2?0.02:0);
 return{perf,cost,parts,appeal,power:pw,weak:pw<need*1.1,penalty:pw<need*1.1?-15:0,hot:false}}
function mbFix(d){const t=S.tech,f=MFORM[d.form];if(d.form===3&&!t.eatx)d.form=0;if(d.tier===3&&!t.eatx)d.tier=2;
 d.cmem=Math.min(d.cmem,t.cmem);d.pcie=Math.min(d.pcie,t.pcie);d.mos=t.mos;d.ph=clamp(d.ph,3,VRM_PH[t.vrm]);
 while(SLOTS[d.slots]>MFORM[d.form].sl)d.slots--;d.x16=clamp(d.x16,1,MFORM[d.form].x16);d.m2=t.m2?clamp(d.m2,0,MFORM[d.form].m2):0;
 d.usb=Math.min(d.usb,t.usb);d.lan=Math.min(d.lan,t.lan);d.wifi=Math.min(d.wifi,t.wifi);d.aud=Math.min(d.aud,t.aud);d.bios=t.bios?d.bios:0;d.armor=t.armor?d.armor:0;d.ioc=t.ioc?d.ioc:0;d.rgb=Math.min(d.rgb,t.mrgb);d.usbn=clamp(d.usbn,2,20);return d}

// ---- 3D: Platine von oben ----
function drawMB(d,sp,name,uid,still){const F=MFORM[d.form],W=F.w,H=F.h,s=Math.min(1.45,430/((W+H)*0.866),232/((W+H)*0.5));
 const {P,poly,box,txt}=iso(240,138,s,W,H),u=k=>'m'+uid+k,pcb=d.color,hs=d.hs,lt=isLight(pcb),fx=W/305,fy=H/244;
 let g=`<defs><filter id="${u('bl')}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
 <linearGradient id="${u('rgb')}" x1="0" x2="1" spreadMethod="repeat"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".33" stop-color="#3bd0ff"/><stop offset=".66" stop-color="#a23bff"/><stop offset="1" stop-color="#ff3b3b"/>${still?'':'<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 0" dur="3s" repeatCount="indefinite"/>'}</linearGradient>
 <filter id="${u('gl')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
 const c0=P(W/2,H/2,0);g+=`<ellipse cx="${c0[0]}" cy="${c0[1]+10}" rx="${(W+H)*0.47*s}" ry="${(W+H)*0.21*s}" fill="#000" opacity=".45" filter="url(#${u('bl')})"/>`;
 g+=box(0,0,W,H,0,1.6,pcb);
 for(let i=0;i<14;i++){const y=12+i*(H-24)/14;g+=poly([[40,y,1.61],[W-30,y+((i*37)%9)-4,1.61],[W-30,y+((i*37)%9)-3.2,1.61],[40,y+0.8,1.61]],lt?'#00000014':'#ffffff10')}
 const items=[];const add=(x,y,w,h,z0,z1,top,ex)=>items.push({x,y,w,h,z0,z1,top,ex});
 // I/O-Abdeckung links hinten
 add(0,8,26,Math.min(150,H*0.62),1.6,32,d.ioc?shade(hs,0.9):'#2a3035');
 // CPU-Sockel
 const sx=70*fx+20,sy=35*fy+10,sk=Math.min(52,W*0.2);add(sx,sy,sk,sk,1.6,6,'#3a4247');
 // Spannungswandler
 const vh=d.vrmc?(d.vrmc===3?16:12):4;add(sx-24,sy-4,16,sk+10,1.6,1.6+vh,d.vrmc?hs:'#1b2023');add(sx-4,sy-24,sk+18,14,1.6,1.6+vh,d.vrmc?hs:'#1b2023');
 // RAM-Slots
 const n=SLOTS[d.slots],rx=sx+sk+18,rlen=Math.min(140,H*0.62);for(let i=0;i<n;i++)add(rx+i*(n>4?7:9),sy-14,6,rlen,1.6,9,i%2?shade(hs,0.7):'#1a1f22');
 // 24-Pin
 add(W-12,sy+20,10,52,1.6,11,'#15191b');
 // PCIe-Slots
 const py0=sy+sk+38;for(let i=0;i<d.x16;i++){const y=py0+i*(H-py0-20)/Math.max(1,d.x16);if(y+8>H-6)break;add(40,y,Math.min(89,W*0.45),8,1.6,12,d.armor?'#c3cacd':'#15191b')}
 // M.2-Abdeckungen
 for(let i=0;i<d.m2;i++){const y=py0+12+i*16;if(y+12>H-8)break;add(48+(i%2)*6,y,Math.min(80,W*0.4),11,1.6,4,hs)}
 // Chipsatz
 if(W>200)add(W*0.68,H*0.7,42*fx,40*fy,1.6,10,hs);
 // SATA
 if(W>200)for(let i=0;i<4;i++)add(W-10,H*0.62+i*9,8,7,1.6,8,'#15191b');
 // Audio
 const ay=H-48;
 items.sort((a,b)=>(a.x+a.w+a.y+a.h)-(b.x+b.w+b.y+b.h)).forEach(q=>{g+=box(q.x,q.y,q.w,q.h,q.z0,q.z1,q.top,null,null,q.ex||'')});
 // Details auf den Teilen
 g+=poly([[sx+6,sy+6,6.01],[sx+sk-6,sy+6,6.01],[sx+sk-6,sy+sk-6,6.01],[sx+6,sy+sk-6,6.01]],'#c9b27a','opacity=".85"');
 g+=poly([[sx+sk-2,sy+4,6.02],[sx+sk+6,sy+4,6.02],[sx+sk+6,sy+sk-4,6.02],[sx+sk-2,sy+sk-4,6.02]],'#9aa3a8');
 for(let i=0;i<4+d.aud*2;i++){const x=8+i*7,y=ay+8+((i*13)%20);const c=P(x,y,7);g+=`<circle cx="${c[0]}" cy="${c[1]}" r="${2.2*s}" fill="${d.aud?'#e3b552':'#3a4247'}"/>`}
 if(d.aud)g+=poly([[4,ay-4,1.62],[46,ay-4,1.62],[46,ay-3,1.62],[4,ay-3,1.62]],'#e3b552','opacity=".8"');
 const cb=P(W*0.55,H-26,2.5);g+=`<ellipse cx="${cb[0]}" cy="${cb[1]}" rx="${10*s}" ry="${5.6*s}" fill="#c3cacd"/>`;
 if(d.rgb){g+=poly([[0,8,32.1],[26,8,32.1],[26,10,32.1],[0,10,32.1]],`url(#${u('rgb')})`,`filter="url(#${u('gl')})"`);if(W>200)g+=poly([[W*0.68,H*0.7+40*fy-2,10.1],[W*0.68+42*fx,H*0.7+40*fy-2,10.1],[W*0.68+42*fx,H*0.7+40*fy,10.1],[W*0.68,H*0.7+40*fy,10.1]],`url(#${u('rgb')})`,`filter="url(#${u('gl')})"`)}
 g+=txt(3,14,32.05,0.14*Math.max(1,W/305),[['TYCOON',10,14,800],[esc(name).toUpperCase().slice(0,14),26,10,700]],isLight(d.ioc?shade(hs,0.9):'#2a3035')?'#262c30':'#e8f3ec');
 if(W>200)g+=txt(W*0.68+3,H*0.7+6,10.05,0.12,[['TY-'+['B','B','Z','W'][d.tier]+(800+d.pcie*10),12,12,700]],isLight(hs)?'#262c30':'#e8f3ec');
 return g}

const mbPages=[
 d=>`<h2>1 · Format & Klasse</h2>${seg('mb.form','Formfaktor',MFORM.map((x,i)=>({v:i,t:x.n,s:i===3&&!S.tech.eatx?'Forschung nötig':`${x.w}×${x.h} mm`,dis:i===3&&!S.tech.eatx})))}
 ${seg('mb.tier','Chipsatz-Klasse',TIER.map((x,i)=>({v:i,t:x.n,s:i===3&&!S.tech.eatx?'Forschung nötig':'+'+x.c+' CHF',dis:i===3&&!S.tech.eatx})))}
 ${seg('mb.color','Farbe der Platine',MCOL.map(c=>({v:c[0],t:c[1],sw:c[0]})))}
 ${seg('mb.hs','Farbe der Kühlkörper',MHS.map(c=>({v:c[0],t:c[1],sw:c[0]})))}`,
 d=>`<h2>2 · Strom & Speicher</h2>${rng('mb.ph','Spannungswandler-Phasen',3,VRM_PH[S.tech.vrm],1,d.ph,`Leistungsstufen: ${MOS_A[S.tech.mos]} A pro Phase`)}
 ${seg('mb.vrmc','Kühlung der Wandler',VRMC.map((x,i)=>({v:i,t:x.n,s:i?'+'+x.c+' CHF':''})))}
 ${seg('mb.cmem','RAM-Typ',CMEMS.slice(0,S.tech.cmem+1).map((x,i)=>({v:i,t:x})))}
 ${seg('mb.slots','RAM-Slots',SLOTS.map((x,i)=>({v:i,t:x+' Slots',dis:x>MFORM[d.form].sl,s:x>MFORM[d.form].sl?'zu wenig Platz':''})))}
 <div id="mbInfo"></div>`,
 d=>`<h2>3 · Steckplätze</h2>${seg('mb.pcie','PCIe-Version',PCIE.slice(0,S.tech.pcie+1).map((x,i)=>({v:i,t:x})))}
 ${seg('mb.x16','Grafikkarten-Slots (x16)',[1,2,3,4].map(n=>({v:n,t:n+'×',dis:n>MFORM[d.form].x16})))}
 ${seg('mb.armor','Stahl-Verstärkung',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.armor?'hält schwere Karten':'Forschung nötig',dis:!S.tech.armor}])}
 ${seg('mb.m2','M.2-Slots',[0,1,2,3,4,5].map(n=>({v:n,t:n+'×',dis:(n&&!S.tech.m2)||n>MFORM[d.form].m2,s:n&&!S.tech.m2?'Forschung nötig':''})),'Für SSDs im Kaugummi-Format')}`,
 d=>`<h2>4 · Anschlüsse</h2>${seg('mb.usb','USB-Generation',USBN.slice(0,S.tech.usb+1).map((x,i)=>({v:i,t:x})))}
 ${rng('mb.usbn','USB-Anschlüsse',2,20,1,d.usbn)}
 ${seg('mb.lan','Netzwerk (LAN)',LANN.slice(0,S.tech.lan+1).map((x,i)=>({v:i,t:x,s:'+'+LANC[i]+' CHF'})))}
 ${seg('mb.wifi','WLAN',WIFIN.slice(0,S.tech.wifi+1).map((x,i)=>({v:i,t:x,s:i?'+'+WIFIC[i]+' CHF':''})))}`,
 d=>`<h2>5 · Ausstattung & Optik</h2>${seg('mb.aud','Audio',AUDN.slice(0,S.tech.aud+1).map((x,i)=>({v:i,t:x})))}
 ${seg('mb.bios','BIOS-Flashback & Debug-LEDs',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.bios?'+3 CHF':'Forschung nötig',dis:!S.tech.bios}])}
 ${seg('mb.ioc','Integrierte I/O-Blende',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.ioc?'+2 CHF':'Forschung nötig',dis:!S.tech.ioc}])}
 ${seg('mb.rgb','Beleuchtung',['Aus','RGB','ARGB mit Anschlüssen'].map((x,i)=>({v:i,t:x,dis:i>S.tech.mrgb,s:i>S.tech.mrgb?'Forschung nötig':''})))}`,
 d=>finalPage('mb',d,'Mainboard',6)];
function mbSum(d,sp){const rel=Math.round(sp.perf/eraPerf('mb')*100),need=cpuNeed();
 return `<div><small>Ausstattung</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>CPU-Strom</small><b class="${sp.weak?'bad':''}">${fN(sp.power)} W</b><small>${sp.weak?'zu schwach für Top-CPUs':'Top-CPUs brauchen '+fN(need)+' W'}</small></div>
 <div><small>Speicher</small><b>${SLOTS[d.slots]}× ${CMEMS[d.cmem]}</b><small>${d.m2} M.2-Slots</small></div>
 <div><small>Anschlüsse</small><b>${USBN[d.usb]}</b><small>${LANN[d.lan]} · ${WIFIN[d.wifi]}</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Format</small><b>${MFORM[d.form].n}</b><small>${MFORM[d.form].w}×${MFORM[d.form].h} mm</small></div>`}
function mbInfo(d,sp){if($('mbInfo'))$('mbInfo').innerHTML=meter('Strom für die CPU',sp.power,cpuNeed()*2,`${fN(sp.power)} W (Top-CPU: ${fN(cpuNeed())} W)`,sp.weak)}
TYPES.mb={key:'mb',tech:k=>`${MFORM[k.form].n} · ${CMEMS[k.cmem]} · ${PCIE[k.pcie]} · ${USBN[k.usb]}`,label:'Mainboard',plural:'Mainboards',art:'das Mainboard',art2:'Das Mainboard',unit:'Board',
 mBase:3500,mGrow:1.1,pBase:110,pGrow:1.035,markup:2.1,
 spec:mbSpec,comp:mbComp,fix:mbFix,draw:drawMB,pages:mbPages,
 steps:['Format & Klasse','Strom & Speicher','Steckplätze','Anschlüsse','Ausstattung & Optik','Produktion & Preis'],
 sum:mbSum,info:mbInfo,fmt:{ph:v=>v+' Phasen',usbn:v=>v+' Ports'},slider:{},
 devCost:d=>Math.round(5000*1.1**d.pcie*1.05**yrs()*(1+d.tier*0.3)),
 devMo:d=>Math.min(5,2+(d.tier>=2?1:0)+(d.form===3?1:0)),
 rows:p=>[['Platine & Chipsatz',p.pcb],['Spannungswandler',p.vrm],['Steckplätze',p.slots],['Anschlüsse',p.io],['Extras',p.extra]],
 sig:d=>JSON.stringify(d),
 compName:c=>(c.name==='Mainforge'?'MF-':'CX-')+(c.gen*10+100),
 nextName:()=>'Tycoon B'+(S.id*10+100)};
