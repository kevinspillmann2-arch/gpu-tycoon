// ===== Netzteile =====
const PSW=[300,400,550,750,1000,1300,1600,2000,2800,4000];
const EFF=[{n:'Ohne Zertifikat',e:0.7,c:'#8a9399'},{n:'80 Plus',e:0.8,c:'#e6e9ec'},{n:'Bronze',e:0.85,c:'#c47a3a'},{n:'Silber',e:0.88,c:'#c0c6ca'},{n:'Gold',e:0.9,c:'#e3b552'},{n:'Platin',e:0.92,c:'#a9b8c4'},{n:'Titan',e:0.94,c:'#5d6b75'},{n:'Diamant',e:0.965,c:'#bfefff'},{n:'Supraleitend',e:0.985,c:'#c084fc'}];
const PMOD=[{n:'Fest verkabelt',c:0,ap:0},{n:'Teilmodular',c:6,ap:0.02},{n:'Vollmodular',c:12,ap:0.04}];
const PFORM=[{n:'ATX',w:150,h:86,d:140,c:0,mx:99999,ap:0},{n:'SFX',w:125,h:63.5,d:100,c:6,mx:850,ap:0.03},{n:'SFX-L',w:125,h:63.5,d:130,c:8,mx:1300,ap:0.03}];
const PFAN=[{n:'80-mm-Lüfter',c:2,nz:42},{n:'120-mm-Lüfter',c:3,nz:34},{n:'135-mm-Lüfter',c:4,nz:30},{n:'Zero-RPM',c:6,nz:22},{n:'Passiv',c:10,nz:0}];
const PWAR=[{n:'3 Jahre',c:0,ap:0},{n:'5 Jahre',c:6,ap:0.03},{n:'10 Jahre',c:15,ap:0.06}];
const PCOL=[['#15191b','Schwarz'],['#e6e9ec','Weiss'],['#8a9399','Silber'],['#b3262e','Rot']];
const psuNeed=()=>Math.round((gpuSpec(gpuComp()).eff+cpuPower(cpuComp())+90)*1.3/50)*50;
const psuMaxW=(t,form)=>{const m=PSW[t.psw],f=PFORM[form].mx*(t.psg?1.5:1);return Math.min(m,f)};
function psuComp(c,tier=1){const Y=1998+yrs(),need=psuNeed()*[0.75,1,1.6][tier],t={psw:lvlAt('psw',Y),psg:lvlAt('psg',Y)};
 let w=PSW.find(v=>v>=need)||PSW[t.psw];w=Math.min(w,PSW[t.psw]);const pse=lvlAt('pse',Y);
 return{type:'psu',w,eff:clamp(pse+[-2,-1,0][tier],0,pse),mod:Math.min(tier,lvlAt('psm',Y)),form:0,fan:tier?1:0,caps:tier===2?1:0,atx3:Math.min(1,lvlAt('psa',Y)),dig:tier===2?Math.min(1,lvlAt('psd',Y)):0,sleeve:tier===2?1:0,war:tier,color:'#15191b'}}
function psuSpec(d){const need=psuNeed(),wr=Math.min(1.4,d.w/need),e=EFF[d.eff].e,pass=d.fan===4&&d.w>700;
 const q=1+0.05*d.mod+0.04*d.caps+0.03*d.dig+0.03*d.atx3+0.03*d.war,perf=wr**0.5*(e/0.85)**2*q*(pass?0.7:1)*100;
 const nz=PFAN[d.fan].nz*(pass?1.5:1),sh=evOn('short')?1.3:1;
 const parts={elek:d.w*0.045*(1+(e-0.7)*4)*(1+d.caps*0.15)*(d.form?1.15:1)*sh,mech:PMOD[d.mod].c+PFAN[d.fan].c+PFORM[d.form].c+d.sleeve*6,extra:d.dig*5+d.atx3*4+PWAR[d.war].c};
 const cost=parts.elek+parts.mech+parts.extra;
 const appeal=1+PMOD[d.mod].ap+PFORM[d.form].ap+PWAR[d.war].ap+(nz<25?0.03:0)+d.sleeve*0.02;
 return{perf,cost,parts,appeal,need,noise:nz,weak:d.w<need*0.8,penalty:(pass?-15:0)+(d.w<need*0.8?-10:0),hot:false}}
function psuFix(d){const t=S.tech;d.form=Math.min(d.form,t.psf);d.eff=Math.min(d.eff,t.pse);d.mod=Math.min(d.mod,t.psm);
 if(d.fan>=3&&d.fan-2>t.psz)d.fan=1;d.dig=t.psd?d.dig:0;d.atx3=t.psa?d.atx3:0;if(d.war===2&&!t.pcs)d.war=Math.min(d.war,1);
 d.w=clamp(Math.round(d.w/25)*25,200,psuMaxW(t,d.form));return d}

// ---- 3D: Netzteil-Box ----
function drawPSU(d,sp,name,uid,still){const F=PFORM[d.form],s=Math.min(1.75,330/(F.d+F.w*0.42),190/(F.h+F.w*0.26)),kx=0.42,ky=0.26,X0=150,Yb=222,L=F.d,H=F.h,W=F.w,col=d.color,lt=isLight(col),u=k=>'p'+uid+k;
 const P=(x,y,z)=>[X0+s*x-kx*s*z,Yb-s*y-ky*s*z],pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const quad=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 let g=`<defs><linearGradient id="${u('b')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col,lt?1.03:1.6)}"/><stop offset="1" stop-color="${shade(col,lt?0.82:0.9)}"/></linearGradient>
 <pattern id="${u('hex')}" width="5" height="4.4" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.2" r="1.5" fill="#05080a"/></pattern>
 <radialGradient id="${u('hole')}"><stop offset=".55" stop-color="#05080a"/><stop offset="1" stop-color="#20292e"/></radialGradient>
 <filter id="${u('bl')}" x="-20%" y="-150%" width="140%" height="400%"><feGaussianBlur stdDeviation="7"/></filter></defs>`;
 g+=`<ellipse cx="${P(L/2,0,W/2)[0]}" cy="${Yb+8}" rx="${L*s*0.75}" ry="9" fill="#000" opacity=".5" filter="url(#${u('bl')})"/>`;
 // Oberseite mit Lüfter
 g+=quad([[0,H,0],[L,H,0],[L,H,W],[0,H,W]],shade(col,lt?0.92:1.35));
 const M=`matrix(${s} 0 ${-kx*s} ${-ky*s} ${P(0,H,0)[0]} ${P(0,H,0)[1]})`,fr=Math.min(L,W)*0.42,fc=[L/2,W/2];
 if(d.fan<4){let bl='';for(let k=0;k<9;k++)bl+=`<path transform="rotate(${k*40})" d="M${fr*.24} ${-fr*.06} C${fr*.44} ${-fr*.36} ${fr*.76} ${-fr*.4} ${fr*.96} ${-fr*.12} C${fr*.84} ${fr*.08} ${fr*.52} ${fr*.14} ${fr*.27} ${fr*.11}Z" fill="#3c474d"/>`;
  g+=`<g transform="${M}"><circle cx="${fc[0]}" cy="${fc[1]}" r="${fr+3}" fill="url(#${u('hole')})"/><g transform="translate(${fc[0]} ${fc[1]})"><g class="${still||d.fan===3?'':'fan'}" style="--s:.5s"><circle r="${fr}" fill="none"/>${bl}</g><circle r="${fr*.25}" fill="#1d2326" stroke="#e3a857" stroke-width="1"/></g>`;
  for(let i=1;i<6;i++)g+=`<circle cx="${fc[0]}" cy="${fc[1]}" r="${fr*i/5.5}" fill="none" stroke="${shade(col,lt?0.6:1.9)}" stroke-width=".9"/>`;
  g+=`<path d="M${fc[0]-fr} ${fc[1]}h${fr*2}M${fc[0]} ${fc[1]-fr}v${fr*2}" stroke="${shade(col,lt?0.6:1.9)}" stroke-width=".9"/></g>`}
 else g+=`<g transform="${M}"><rect x="10" y="10" width="${L-20}" height="${W-20}" fill="url(#${u('hex')})"/></g>`;
 // Front (Kabelseite)
 g+=quad([[0,0,0],[0,H,0],[0,H,W],[0,0,W]],shade(col,lt?0.7:0.75));
 if(d.mod){const rows=2,cols=d.mod===2?5:3;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const z=12+c*(W-24)/cols,y=12+r*(H-24)/2;g+=quad([[-0.1,y,z],[-0.1,y+H*0.25,z],[-0.1,y+H*0.25,z+(W-24)/cols*0.75],[-0.1,y,z+(W-24)/cols*0.75]],'#05080a')}}
 else{const c=P(0,H*0.5,W*0.5);for(let i=0;i<5;i++)g+=`<path d="M${c[0]+i*2} ${c[1]+i*3-6} q-50 ${30+i*6} -40 ${70+i*4}" stroke="${d.sleeve?['#e3a857','#1d2326','#b3262e','#1d2326','#e3a857'][i]:'#0b0e0f'}" stroke-width="5" fill="none"/>`}
 // Seite mit Etikett
 g+=quad([[0,0,0],[L,0,0],[L,H,0],[0,H,0]],`url(#${u('b')})`);
 const a=P(10,H-8,0),b=P(L-10,10,0),lw=b[0]-a[0],lh=b[1]-a[1];
 g+=`<rect x="${a[0]}" y="${a[1]}" width="${lw}" height="${lh}" rx="3" fill="${lt?'#1d2326':'#e8ece9'}"/>`;
 g+=`<text x="${a[0]+8}" y="${a[1]+16}" font-family="Chakra Petch,sans-serif" font-size="11" font-weight="700" fill="${lt?'#e8f3ec':'#1d2326'}">${esc(name).toUpperCase().slice(0,18)}</text>`;
 g+=`<text x="${a[0]+8}" y="${a[1]+lh-10}" font-family="Chakra Petch,sans-serif" font-size="${Math.min(30,lh*0.45)}" font-weight="700" fill="${lt?'#e8f3ec':'#1d2326'}">${d.w} W</text>`;
 if(d.eff){const ex=a[0]+lw-44,ey=a[1]+lh/2;g+=`<circle cx="${ex}" cy="${ey}" r="${Math.min(22,lh*0.4)}" fill="${EFF[d.eff].c}" stroke="#1d2326"/><text x="${ex}" y="${ey-2}" text-anchor="middle" font-family="Inter,sans-serif" font-size="7" font-weight="700" fill="#1d2326">80 PLUS</text><text x="${ex}" y="${ey+8}" text-anchor="middle" font-family="Inter,sans-serif" font-size="6.5" fill="#1d2326">${EFF[d.eff].n.toUpperCase().slice(0,10)}</text>`}
 return g}

const psuPages=[
 d=>`<h2>1 · Leistung & Effizienz</h2>${rng('psu.w','Leistung',200,psuMaxW(S.tech,d.form),25,d.w,`Ein typischer Gaming-PC braucht gerade ca. ${psuNeed()} W`)}
 ${seg('psu.eff','Effizienz',EFF.map((x,i)=>({v:i,t:x.n,s:i>S.tech.pse?'Forschung nötig':Math.round(x.e*1000)/10+' %',dis:i>S.tech.pse,sw:x.c})))}
 ${seg('psu.caps','Kondensatoren',[{v:0,t:'Standard'},{v:1,t:'Japanisch 105 °C',s:'langlebiger, +15 %'}])}`,
 d=>`<h2>2 · Bauweise</h2>${seg('psu.form','Formfaktor',PFORM.map((x,i)=>({v:i,t:x.n,s:i>S.tech.psf?'Forschung nötig':`${x.w}×${x.d} mm`,dis:i>S.tech.psf})))}
 ${seg('psu.mod','Kabel',PMOD.map((x,i)=>({v:i,t:x.n,s:i>S.tech.psm?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.psm})))}
 ${seg('psu.fan','Kühlung',PFAN.map((x,i)=>({v:i,t:x.n,s:i>=3&&i-2>S.tech.psz?'Forschung nötig':i===4?'nur bis 700 W':'',dis:i>=3&&i-2>S.tech.psz})))}
 ${seg('psu.sleeve','Kabel-Optik',[{v:0,t:'Schwarz, flach'},{v:1,t:'Gesleevt',s:'+6 CHF'}])}`,
 d=>`<h2>3 · Ausstattung & Optik</h2>${seg('psu.dig','Digitale Steuerung',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.psd?'+5 CHF':'Forschung nötig',dis:!S.tech.psd}])}
 ${seg('psu.atx3','ATX 3.0 / 12V-2x6',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.psa?'+4 CHF':'Forschung nötig',dis:!S.tech.psa}])}
 ${seg('psu.war','Garantie',PWAR.map((x,i)=>({v:i,t:x.n,s:i===2&&!S.tech.pcs?'Forschung „Vor-Ort-Service“':i?'+'+x.c+' CHF':'',dis:i===2&&!S.tech.pcs})))}
 ${seg('psu.color','Farbe',PCOL.map(c=>({v:c[0],t:c[1],sw:c[0]})))}`,
 d=>finalPage('psu',d,'Netzteil',4)];
function psuSum(d,sp){const rel=Math.round(sp.perf/eraPerf('psu')*100);
 return `<div><small>Qualität</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Leistung</small><b class="${sp.weak?'bad':''}">${d.w} W</b><small>PCs brauchen ${sp.need} W</small></div>
 <div><small>Effizienz</small><b>${EFF[d.eff].n}</b><small>${Math.round(EFF[d.eff].e*1000)/10} %</small></div>
 <div><small>Lautstärke</small><b>${sp.noise?noiseLbl(sp.noise):'lautlos'}</b><small>${PFAN[d.fan].n}</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Format</small><b>${PFORM[d.form].n}</b><small>${PMOD[d.mod].n}</small></div>`}
TYPES.psu={key:'psu',label:'Netzteil',plural:'Netzteile',art:'das Netzteil',art2:'Das Netzteil',unit:'Netzteil',
 tech:k=>`${k.w} W · ${EFF[k.eff].n} · ${PMOD[k.mod].n}`,
 mBase:3000,mGrow:1.08,pBase:70,pGrow:1.025,markup:2.1,
 spec:psuSpec,comp:psuComp,fix:psuFix,draw:drawPSU,pages:psuPages,
 steps:['Leistung & Effizienz','Bauweise','Ausstattung & Optik','Produktion & Preis'],
 sum:psuSum,info:()=>{},fmt:{w:v=>v+' W'},slider:{},
 variants:{f:'w',label:v=>v+' W',opts:d=>PSW.filter(v=>v>=300&&v<=psuMaxW(S.tech,d.form))},
 devCost:d=>Math.round(3000*1.04**yrs()*(1+d.eff*0.1)),devMo:d=>Math.min(4,2+(d.form?1:0)+(d.eff>=5?1:0)),
 rows:p=>[['Elektronik',p.elek],['Gehäuse, Lüfter, Kabel',p.mech],['Ausstattung & Garantie',p.extra]],
 sig:d=>JSON.stringify(d),compName:c=>(c.name==='Voltaris'?'VP-':'NX-')+(c.gen*100),nextName:()=>'Tycoon Power '+S.id};
