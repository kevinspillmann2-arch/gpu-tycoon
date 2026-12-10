// ===== PC-Gehäuse =====
const KSIZE=[{n:'Mini-ITX',D:300,H:260,W:190,gpu:300,boards:[2],rad:240,fans:4,c:16},{n:'Micro-Tower',D:380,H:400,W:210,gpu:330,boards:[2,1],rad:360,fans:5,c:20},{n:'Midi-Tower',D:450,H:480,W:230,gpu:400,boards:[2,1,0],rad:360,fans:7,c:26},{n:'Big-Tower',D:550,H:600,W:250,gpu:460,boards:[2,1,0,3],rad:420,fans:9,c:38}];
const KMAT=[{n:'Stahl',f:1,ap:0},{n:'Aluminium',f:1.6,ap:0.02},{n:'Holzfront',f:1.9,ap:0.04},{n:'Kohlefaser',f:3.2,ap:0.06}];
const KSIDE=[{n:'Blech',c:0,ap:0},{n:'Acryl-Fenster',c:4,ap:0.02},{n:'Glas',c:10,ap:0.05},{n:'Display-Glas',c:45,ap:0.1}];
const KFRONT=[{n:'Geschlossen',c:0,a:0.5},{n:'Lochblech',c:2,a:0.85},{n:'Mesh',c:4,a:1.2}];
const KFSZ=[{n:'120 mm',f:1,c:2},{n:'140 mm',f:1.3,c:3},{n:'180 mm',f:1.8,c:4},{n:'Magnetlager',f:2.1,c:7}];
const KRAD=['Keine','240 mm','360 mm','420 mm'],KRADMM=[0,240,360,420];
const KCOL=[['#1a1d1f','Schwarz'],['#e6e9ec','Weiss'],['#8a9399','Silber'],['#b3262e','Rot'],['#1f5fbf','Blau'],['#d6c9b4','Beige']];
const kAir=d=>d.fans*KFSZ[d.fsz].f*KFRONT[d.front].a*(d.filt?0.95:1)*(d.dual?1.1:1);
const kScore=d=>(1+0.05*d.mat+0.05*d.side+0.06*d.cab+0.04*d.usbc+0.04*d.vert+0.05*d.dual+0.03*d.disp+0.04*d.rad)*Math.max(0.3,kAir(d))**0.4*[0.9,0.95,1,1.05][d.size];
function caseComp(c,tier=1){const Y=1998+yrs(),L=k=>lvlAt(k,Y);
 return{type:'case',size:tier===0?1:tier===2?3:2,mat:tier===2?L('kmat'):Math.min(1,L('kmat')),side:Math.min(L('kside'),tier?2:1),front:L('kfront'),fans:[2,3,5][tier],fsz:Math.min(L('kfan'),tier?3:1),rad:Math.min(L('krad'),[0,1,2][tier]),filt:L('kfilt'),cab:L('kcab'),usbc:L('kusbc'),vert:tier===2?L('kvert'):0,dual:tier?L('kdual'):0,disp:tier===2?L('kdisp'):0,rgb:Math.min(L('krgb'),tier),color:c&&c.name==='Frostbyte'?'#e6e9ec':'#1a1d1f'}}
function caseSpec(d){const perf=kScore(d)/kScore(caseComp())*100,sh=evOn('short')?1.2:1;
 const parts={body:KSIZE[d.size].c*KMAT[d.mat].f*sh+KSIDE[d.side].c+KFRONT[d.front].c,cool:d.fans*KFSZ[d.fsz].c*(d.rgb?1.5:1)+d.rad*2+d.filt*2,extra:d.cab*3+d.vert*8+d.dual*6+d.usbc*3+d.disp*15+[0,6,12][d.rgb]};
 const cost=parts.body+parts.cool+parts.extra,appeal=1+KSIDE[d.side].ap+KMAT[d.mat].ap+[0,0.03,0.06][d.rgb]+d.disp*0.04+d.vert*0.02;
 return{perf,cost,parts,appeal,air:kAir(d),penalty:kAir(d)<1.2?-10:0,hot:false}}
function caseFix(d){const t=S.tech;d.mat=Math.min(d.mat,t.kmat);d.side=Math.min(d.side,t.kside);d.front=Math.min(d.front,t.kfront);d.fsz=Math.min(d.fsz,t.kfan);
 d.rad=Math.min(d.rad,t.krad);while(d.rad&&KRADMM[d.rad]>KSIZE[d.size].rad)d.rad--;d.fans=clamp(d.fans,0,KSIZE[d.size].fans);
 ['filt','cab','usbc','vert','dual','disp'].forEach(k=>{const tk={filt:'kfilt',cab:'kcab',usbc:'kusbc',vert:'kvert',dual:'kdual',disp:'kdisp'}[k];if(!t[tk])d[k]=0});d.rgb=Math.min(d.rgb,t.krgb);return d}

// ---- 3D: Gehäuse mit Blick durchs Seitenteil. inner(ctx) zeichnet das Innenleben ----
function drawCaseShell(d,uid,still,inner){const K=KSIZE[d.size],D=K.D,H=K.H,W=K.W,kx=0.42,ky=0.26,s=Math.min(390/(D+W*kx),222/(H+W*ky)),col=d.color,lt=isLight(col),u=k=>'k'+uid+k;
 const X0=240-s*(D+W*kx)/2+kx*s*W,Yb=244,P=(x,y,z)=>[X0+s*x-kx*s*z,Yb-s*y-ky*s*z],pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const quad=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 const B=(x0,x1,y0,y1,z0,z1,cf,ct,cl,ex='')=>quad([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],cl||shade0(cf,0.6))+quad([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ct||shade0(cf,1.3))+quad([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],cf,ex);
 const rgbG=`url(#${u('rgb')})`,glow=`filter="url(#${u('gl')})"`;
 let g=`<defs><linearGradient id="${u('rgb')}" x1="0" y1="0" x2="1" y2="1" spreadMethod="repeat"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".25" stop-color="#ffd23b"/><stop offset=".5" stop-color="#3bd0ff"/><stop offset=".75" stop-color="#a23bff"/><stop offset="1" stop-color="#ff3b3b"/>${still?'':'<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 1" dur="4s" repeatCount="indefinite"/>'}</linearGradient>
 <filter id="${u('gl')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="${u('bl')}" x="-20%" y="-150%" width="140%" height="400%"><feGaussianBlur stdDeviation="8"/></filter>
 <pattern id="${u('mesh')}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${shade(col,lt?0.55:1.3)}"/><circle cx="2" cy="2" r="1.25" fill="#05080a"/></pattern>
 <pattern id="${u('perf')}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${shade(col,lt?0.75:1.2)}"/><circle cx="4.5" cy="4.5" r="1.6" fill="#05080a"/></pattern>
 <linearGradient id="${u('glass')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/><stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#fff" stop-opacity=".01"/><stop offset="1" stop-color="#9fd8ff" stop-opacity=".08"/></linearGradient>
 <radialGradient id="${u('fh')}"><stop offset=".55" stop-color="#05080a"/><stop offset="1" stop-color="#20292e"/></radialGradient></defs>`;
 const c0=P(D/2,0,W/2);g+=`<ellipse cx="${c0[0]}" cy="${Yb+6}" rx="${s*D*0.62}" ry="10" fill="#000" opacity=".55" filter="url(#${u('bl')})"/>`;
 [[D*0.06,W*0.1],[D*0.8,W*0.1]].forEach(([x,z])=>{g+=B(x,x+D*0.14,-7,0,z,W*0.9,'#0b0e0f','#15191b','#08090a')});
 const see=d.side>0,wallT=8;
 // Innenraum
 const ib=shade(col,lt?0.32:0.7);g+=quad([[wallT,wallT,W-4],[D-wallT,wallT,W-4],[D-wallT,H-wallT,W-4],[wallT,H-wallT,W-4]],ib);
 g+=quad([[wallT,wallT,4],[wallT,wallT,W-4],[D-wallT,wallT,W-4],[D-wallT,wallT,4]],shade(ib,1.25));
 g+=quad([[D-wallT,wallT,4],[D-wallT,H-wallT,4],[D-wallT,H-wallT,W-4],[D-wallT,wallT,W-4]],shade(ib,0.8));
 for(let i=0;i<4;i++){const y=H*0.35+i*22;g+=quad([[D-wallT-0.5,y,W*0.3],[D-wallT-0.5,y+12,W*0.3],[D-wallT-0.5,y+12,W*0.7],[D-wallT-0.5,y,W*0.7]],'#05080a')}
 if(see){g+=inner?inner({P,B,quad,D,H,W,s,u,rgbG,glow,d}):'';
  if(!inner){[[D*0.3,H*0.45],[D*0.3,H*0.7]].forEach(([x,y])=>{g+=quad([[x,y,W-4.5],[x+14,y,W-4.5],[x+14,y+40,W-4.5],[x,y+40,W-4.5]],'#05080a')});
   if(!d.dual)g+=B(wallT,D-wallT,wallT,112,6,W-6,shade(col,lt?0.8:1.25));
   g+=caseFans(d,{P,B,quad,D,H,W,s,u,rgbG,glow})}}
 // Deckel oben
 g+=quad([[0,H,0],[D,H,0],[D,H,W],[0,H,W]],shade(col,lt?0.95:1.45));
 const MT=`matrix(${s} 0 ${-kx*s} ${-ky*s} ${P(0,H,0)[0]} ${P(0,H,0)[1]})`;
 g+=`<g transform="${MT}"><rect x="${D*0.25}" y="${W*0.18}" width="${D*0.55}" height="${W*0.64}" rx="6" fill="url(#${u('perf')})" opacity=".9"/><rect x="14" y="${W*0.3}" width="${D*0.12}" height="${W*0.4}" rx="4" fill="#0b0e0f"/><circle cx="${14+D*0.06}" cy="${W*0.42}" r="5" fill="${d.rgb?'#7fe3ff':'#3a4247'}"/>${d.usbc?`<rect x="${14+D*0.03}" y="${W*0.55}" width="${D*0.06}" height="4" rx="2" fill="#2a3135"/>`:''}</g>`;
 // Front
 const MF=`matrix(${-kx*s} ${-ky*s} 0 ${s} ${P(0,H,0)[0]} ${P(0,H,0)[1]})`;
 g+=quad([[0,0,0],[0,H,0],[0,H,W],[0,0,W]],d.mat===2?'#7a5232':shade(col,lt?0.8:1.1));
 g+=`<g transform="${MF}">`;
 if(d.front){const fanN=Math.min(3,Math.max(1,Math.ceil(d.fans/2))),fs=Math.min(W*0.7,(H-70)/fanN*0.85);
  g+=`<rect x="${W*0.08}" y="22" width="${W*0.84}" height="${H-40}" rx="8" fill="url(#${u(d.front===2?'mesh':'perf')})"/>`;
  if(d.fans)for(let i=0;i<fanN;i++){const cy=40+fs/2+i*((H-70)/fanN);g+=`<circle cx="${W/2}" cy="${cy}" r="${fs/2}" fill="#05080a" opacity=".45"/>${d.rgb?`<circle cx="${W/2}" cy="${cy}" r="${fs/2-2}" fill="none" stroke="${rgbG}" stroke-width="3" opacity=".85" ${glow}/>`:''}`}}
 else g+=`<rect x="${W*0.1}" y="30" width="${W*0.8}" height="${H-60}" rx="6" fill="${shade(col,lt?0.9:1.25)}"/><rect x="${W*0.47}" y="40" width="${W*0.06}" height="${H-80}" fill="${d.rgb?rgbG:shade(col,lt?0.7:1.6)}" ${d.rgb?glow:''}/>`;
 if(d.mat===2)for(let i=0;i<8;i++)g+=`<path d="M${W*0.08} ${30+i*(H-60)/8} q${W*0.4} 6 ${W*0.84} 0" stroke="#5a3a22" stroke-width="1.2" fill="none" opacity=".6"/>`;
 if(d.disp)g+=`<rect x="${W*0.25}" y="8" width="${W*0.5}" height="14" rx="2" fill="#071a2e"/>`;
 g+=`<text x="${W/2}" y="${H-10}" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-size="11" font-weight="700" fill="${lt?'#262c30':'#e8f3ec'}" transform="scale(-1 1) translate(${-W} 0)">TYCOON</text></g>`;
 // Seitenteil
 const a=P(0,H,0),b=P(D,0,0),fw=b[0]-a[0],fh=b[1]-a[1];
 if(see){const m=d.side===1?0.22:0.05;g+=`<path d="M${a[0]} ${a[1]}h${fw}v${fh}h${-fw}z M${a[0]+fw*m} ${a[1]+fh*m}v${fh*(1-2*m)}h${fw*(1-2*m)}v${-fh*(1-2*m)}z" fill="${shade(col,lt?0.92:1.2)}" fill-rule="evenodd"/>`;
  g+=`<rect x="${a[0]+fw*m}" y="${a[1]+fh*m}" width="${fw*(1-2*m)}" height="${fh*(1-2*m)}" fill="url(#${u('glass')})" stroke="#000" stroke-opacity=".5"/>`;
  if(d.side===3)g+=`<text x="${a[0]+fw*0.08}" y="${a[1]+fh*0.12}" font-family="Chakra Petch,sans-serif" font-size="14" font-weight="700" fill="#7fe3ff" opacity=".8" ${glow}>CPU 54°C · GPU 61°C</text>`}
 else{g+=`<rect x="${a[0]}" y="${a[1]}" width="${fw}" height="${fh}" fill="${shade(col,lt?0.97:1.15)}"/>`;for(let i=0;i<10;i++)g+=`<rect x="${a[0]+fw*0.62}" y="${a[1]+fh*0.15+i*7}" width="${fw*0.25}" height="3" rx="1.5" fill="#000" opacity=".3"/>`}
 g+=`<rect x="${a[0]}" y="${a[1]}" width="${fw}" height="${fh}" fill="none" stroke="#fff" stroke-opacity=".18"/>`;
 return g}
// Gehäuselüfter (von der Seite: hinten, oben)
function caseFans(d,c){let g='';const {P,quad,D,H,W,rgbG,glow}=c,fs=[120,140,180,200][d.fsz];
 const bar=(x0,y0,x1,y1)=>quad([[x0,y0,W*0.2],[x1,y1,W*0.2],[x1,y1,W*0.85],[x0,y0,W*0.85]],'#0b0e0f')+(d.rgb?quad([[x0,y0,W*0.22],[x1,y1,W*0.22],[x1,y1,W*0.25],[x0,y0,W*0.25]],rgbG,glow):'');
 const n=d.fans,front=Math.min(3,Math.ceil(n/2)),rest=n-front;
 for(let i=0;i<front;i++){const y=H*0.25+i*(H*0.6/front);g+=bar(12,y,22,y+fs*0.8)}
 if(rest>0)g+=bar(D-24,H-40-fs,D-14,H-40);
 for(let i=0;i<rest-1;i++){const x=D*0.25+i*fs*1.05;g+=quad([[x,H-24,W*0.2],[x+fs,H-24,W*0.2],[x+fs,H-24,W*0.85],[x,H-24,W*0.85]],'#0b0e0f')}
 return g}
function drawCase(d,sp,name,uid,still){return drawCaseShell(d,uid,still,null)}

const casePages=[
 d=>`<h2>1 · Grösse & Material</h2>${seg('case.size','Grösse',KSIZE.map((x,i)=>({v:i,t:x.n,s:`Grafikkarten bis ${x.gpu} mm`})))}
 ${seg('case.mat','Material',KMAT.map((x,i)=>({v:i,t:x.n,s:i>S.tech.kmat?'Forschung nötig':'',dis:i>S.tech.kmat})))}
 ${seg('case.color','Farbe',KCOL.map(c=>({v:c[0],t:c[1],sw:c[0]})))}`,
 d=>`<h2>2 · Front & Seitenteil</h2>${seg('case.front','Front',KFRONT.map((x,i)=>({v:i,t:x.n,s:i>S.tech.kfront?'Forschung nötig':`Luftstrom ×${x.a.toLocaleString('de-CH')}`,dis:i>S.tech.kfront})))}
 ${seg('case.side','Seitenteil',KSIDE.map((x,i)=>({v:i,t:x.n,s:i>S.tech.kside?'Forschung nötig':i?'+'+x.c+' CHF':'',dis:i>S.tech.kside})),'Mit Fenster sieht man die Technik')}`,
 d=>`<h2>3 · Kühlung</h2>${rng('case.fans','Mitgelieferte Lüfter',0,KSIZE[d.size].fans,1,d.fans)}
 ${seg('case.fsz','Lüftergrösse',KFSZ.map((x,i)=>({v:i,t:x.n,s:i>S.tech.kfan?'Forschung nötig':'',dis:i>S.tech.kfan})))}
 ${seg('case.rad','Radiator-Halterung',KRAD.map((x,i)=>({v:i,t:x,dis:i>S.tech.krad||KRADMM[i]>KSIZE[d.size].rad,s:i>S.tech.krad?'Forschung nötig':KRADMM[i]>KSIZE[d.size].rad?'zu klein':''})),'Nötig für Wasserkühlungen')}
 ${seg('case.filt','Staubfilter',[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech.kfilt?'+2 CHF':'Forschung nötig',dis:!S.tech.kfilt}])}
 <div id="caseInfo"></div>`,
 d=>`<h2>4 · Extras</h2>${[['cab','Kabelmanagement','kcab','+3 CHF'],['usbc','USB-C vorne','kusbc','+3 CHF'],['vert','Vertikale GPU-Halterung','kvert','+8 CHF'],['dual','Dual-Chamber','kdual','+6 CHF'],['disp','Status-Display','kdisp','+15 CHF']].map(([k,n,tk,c])=>seg('case.'+k,n,[{v:0,t:'Nein'},{v:1,t:'Ja',s:S.tech[tk]?c:'Forschung nötig',dis:!S.tech[tk]}])).join('')}
 ${seg('case.rgb','Beleuchtung',['Aus','RGB-Lüfter','ARGB mit Hub'].map((x,i)=>({v:i,t:x,dis:i>S.tech.krgb,s:i>S.tech.krgb?'Forschung nötig':''})))}`,
 d=>finalPage('case',d,'Gehäuse',5)];
function caseSum(d,sp){const rel=Math.round(sp.perf/eraPerf('case')*100),K=KSIZE[d.size];
 return `<div><small>Qualität</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Luftstrom</small><b class="${sp.air<1.2?'bad':''}">${sp.air.toLocaleString('de-CH',{maximumFractionDigits:1})}</b><small>${sp.air<1.2?'zu wenig':'gut'}</small></div>
 <div><small>Grafikkarten</small><b>bis ${K.gpu} mm</b><small>Radiator: ${KRAD[d.rad]}</small></div>
 <div><small>Mainboards</small><b>${K.boards.map(i=>MFORM[i].n).reverse().join(', ').replace('Micro-ATX','mATX')}</b></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Masse</small><b>${K.W}×${K.H}×${K.D}</b><small>mm</small></div>`}
function caseInfo(d,sp){if($('caseInfo'))$('caseInfo').innerHTML=meter('Luftstrom',sp.air,6,sp.air.toLocaleString('de-CH',{maximumFractionDigits:1}),sp.air<1.2)}
TYPES.case={key:'case',label:'Gehäuse',plural:'Gehäuse',art:'das Gehäuse',art2:'Das Gehäuse',unit:'Gehäuse',
 tech:k=>`${KSIZE[k.size].n} · ${KSIDE[k.side].n} · ${k.fans} Lüfter`,
 mBase:3200,mGrow:1.07,pBase:60,pGrow:1.025,markup:2.1,vb:()=>'0 0 480 262',
 spec:caseSpec,comp:caseComp,fix:caseFix,draw:drawCase,pages:casePages,
 steps:['Grösse & Material','Front & Seitenteil','Kühlung','Extras','Produktion & Preis'],
 sum:caseSum,info:caseInfo,fmt:{fans:v=>v+' Lüfter'},slider:{},
 variants:{f:'color',label:v=>(KCOL.find(c=>c[0]===v)||['',v])[1],opts:()=>KCOL.map(c=>c[0])},
 devCost:d=>Math.round(2500*1.04**yrs()*(1+d.size*0.2)),devMo:d=>Math.min(4,2+(d.side>=2?1:0)+(d.dual?1:0)),
 rows:p=>[['Gehäuse & Seitenteil',p.body],['Lüfter & Kühlung',p.cool],['Extras',p.extra]],
 sig:d=>JSON.stringify(d),compName:c=>(c.name==='Frostbyte'?'Air ':'Core ')+(c.gen*100),nextName:()=>'Tycoon Case '+S.id};
