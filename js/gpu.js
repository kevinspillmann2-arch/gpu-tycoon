// ===== Grafikkarten =====
const MEMS=['SDR','DDR','GDDR3','GDDR5','GDDR6','GDDR7','GDDR7X','GDDR8','HBM-Next','Optisch'];
const MEMMAX=[64,256,1024,8192,16384,32768,65536,131072,262144,524288],MEMC=[600,250,50,10,5,4,3,2.2,1.6,1];
const GB=[[0.1,0.2],[0.2,0.5],[0.7,2],[3.5,8],[12,20],[24,36],[36,48],[48,72],[72,110],[110,180]],BUS=[64,128,192,256,384,512];
const COOL=[{n:'Passiv',cap:25,c:3,mode:'passive'},{n:'Alu-Kühlkörper',cap:56,c:5,mode:'fan'},{n:'Kupfer-Kühlkörper',cap:90,c:12,mode:'fan'},{n:'Heatpipes',cap:160,c:25,mode:'fan'},{n:'Vapor Chamber',cap:260,c:45,mode:'fan',slots:2},{n:'AIO 240 mm',cap:400,c:80,mode:'water',slots:2},{n:'Vapor-Hybrid',cap:480,c:95,mode:'fan',slots:2},{n:'AIO 360 mm',cap:640,c:130,mode:'water',slots:2},{n:'Thermoelektrisch',cap:850,c:180,mode:'tec',slots:2},{n:'Graphen-Lamellen',cap:1100,c:220,mode:'graphene',slots:2},{n:'Mikrofluid-Block + 360 mm',cap:1500,c:300,mode:'micro',slots:2}];
const CONN=[{n:'Nur PCIe-Slot',w:75,c:0},{n:'1× 6-Pin',w:150,c:2},{n:'2× 6-Pin',w:225,c:3},{n:'6+8-Pin',w:300,c:4},{n:'2× 8-Pin',w:375,c:5},{n:'3× 8-Pin',w:525,c:7},{n:'12V-2x6',w:600,c:8},{n:'2× 12V-2x6',w:1200,c:14},{n:'48V-Stromschiene',w:2000,c:22},{n:'Direkt-Bus',w:3200,c:35}];
const FT=[{n:'Axial',s:'kühl und leise',m:1,nz:0,c:3},{n:'Blower',s:'1 Radiallüfter, laut',m:0.85,nz:6,c:3.9},{n:'Ring-Lüfter',s:'+6 %, leiser',m:1.06,nz:-2,c:4},{n:'Flow-Through',s:'+10 % Kühlung',m:1.1,nz:-1,c:4.5},{n:'Magnetlager',s:'+12 %, fast lautlos',m:1.12,nz:-6,c:7}];
const PASTE=[{n:'Standard',m:1,c:0},{n:'Premium',m:1.08,c:2},{n:'Flüssigmetall',m:1.15,c:6},{n:'Phasenwechsel-Pad',m:1.18,c:8},{n:'Graphen-Pad',m:1.25,c:14}];
const LED=[{n:'Aus',c:0,ap:0},{n:'Einfarbige LED',c:2,ap:0.02},{n:'RGB-Streifen',c:4,ap:0.04},{n:'ARGB',c:9,ap:0.07},{n:'Infinity-Mirror',c:14,ap:0.09},{n:'LCD-Display',c:22,ap:0.11},{n:'Holo-Projektion',c:40,ap:0.15}];
const BPL=[{n:'Keine',c:0,ap:0,m:1},{n:'Metall',c:6,ap:0.03,m:1},{n:'Flow-Through',c:10,ap:0.04,m:1.05},{n:'Kohlefaser',c:18,ap:0.06,m:1.03}];
const COLORS=[['#1d2326','Schwarz'],['#e6e9ec','Weiss'],['#8a9399','Silber'],['#b3262e','Rot'],['#1f5fbf','Blau'],['#1f8a4c','Grün'],['#d9a441','Gold'],['#6b3fa0','Lila']];
const MEM_Y=[1998,1999,2004,2008,2018,2025,2028,2032,2036,2041];
const maxCores=n=>64*2**n,maxClock=n=>300+260*n,nodeW=n=>2/1.97**n;
const vramNeed=()=>{const y=yrs();return y<21?16*2**(y/2.2):12288*1.08**(y-21)};
const vSteps=m=>{const a=[];for(let v=16;v<=MEMMAX[m];v*=2)a.push(v);return a};
const graw=d=>d.cores*(d.base+d.boost)/2000*(1+0.25*d.a);
const gbw=d=>d.bus/8*d.gbps;
function gpuComp(c,tier=1){const Y=1998+yrs(),n=NODE_Y.filter(v=>v<=Y).length-1,m=MEM_Y.filter(v=>v<=Y).length-1,a=lvlAt('a',Y);
 const cores=Math.round(maxCores(n)*[0.22,0.55,0.95][tier]),boost=Math.round(maxClock(n)*[0.82,0.9,0.97][tier]),base=Math.round(boost*0.88);
 let vram=16;while(vram<vramNeed()*[0.6,1.2,2.2][tier]&&vram<MEMMAX[m])vram*=2;
 const power=cores*boost/1000*nodeW(n);let conn=0;while(conn<CONN.length-1&&CONN[conn].w<power)conn++;
 let cool=1;while(cool<COOL.length-1&&COOL[cool].cap*1.3225<power*1.05)cool++;
 return{type:'gpu',form:tier,slots:tier?2:1,fans:tier===2&&Y>=2008?3:2,fanType:0,backplate:tier===2&&Y>=2008?1:0,rgb:tier===2?Math.min(2,lvlAt('rgb',Y)):0,finish:0,paste:0,hdmi:1,dp:tier?3:1,n,cores,base,boost,a,m,vram,bus:[[64,128],[128,256],[256,384]][tier][n<3?0:1],gbps:(GB[m][0]+GB[m][1])/2,cool,conn,color:'#1d2326'}}
const gRef=()=>{const c=gpuComp();return gbw(c)/graw(c)};
function gpuSpec(d){
 const mc=maxClock(d.n),oc=d.boost>mc?(d.boost/mc)**2:1,f=FT[d.fanType]||FT[0];
 const power=d.cores*d.boost/1000*nodeW(d.n)*oc,pw=Math.min(1,CONN[d.conn].w/power),eff=power*pw;
 const cap=COOL[d.cool].cap*(d.fans?0.55+0.3*d.fans:1)*(d.fans?f.m:1)*[1,1.15,1.3][d.slots-1]*[0.9,1,1.1][d.form]*PASTE[d.paste].m*BPL[+d.backplate||0].m;
 const hot=eff>cap,bf=clamp((gbw(d)/graw(d))/gRef(),0.25,1.3)**0.4,vf=Math.min(1,Math.sqrt(d.vram/vramNeed()));
 const perf=graw(d)*bf*vf*pw*(hot?cap/eff:1);
 let noise=d.fans?24+d.fans*3+14*Math.min(1.5,eff/cap)+f.nz:18+(hot?6:0);if(COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro')noise-=5;
 const ports=d.hdmi+d.dp;
 const appeal=1+BPL[+d.backplate||0].ap+LED[d.rgb||0].ap+[0,0.01,0.03][d.finish]+(d.form===0?0.02:0)+(ports<2?-0.15:ports>=4?0.02:0)-(noise>45?(noise-45)*0.01:0);
 const sh=evOn('short')?1.5:1,g=GB[d.m];
 const parts={chip:(d.cores*0.5/1.6**d.n*(oc>1?1.2:1)+d.bus/64*2/1.3**d.n)*sh,
  mem:d.vram/1024*MEMC[d.m]*(1+0.6*(d.gbps-g[0])/(g[1]-g[0]||1))*sh,
  cool:COOL[d.cool].c+d.fans*f.c+[0,4,9][d.slots-1]+PASTE[d.paste].c,
  board:10+[0,2,5][d.form]+CONN[d.conn].c+ports*1.5,
  extra:BPL[+d.backplate||0].c+LED[d.rgb||0].c+[0,1,5][d.finish]};
 const cost=parts.chip+parts.mem+parts.cool+parts.board+parts.extra;
 const penalty=(hot?-20:0)+(pw<0.9?-10:0)-(noise>45?(noise-45)*1.5:0);
 return{perf,power,eff,pw,cap,hot,noise,appeal,cost,parts,bw:gbw(d),penalty}}
function gpuFix(d){const t=S.tech;
 d.conn=Math.min(d.conn,t.p);d.paste=Math.min(d.paste,t.paste);d.backplate=Math.min(+d.backplate||0,t.bp);d.rgb=Math.min(d.rgb,t.rgb);d.fanType=Math.min(d.fanType,t.ft);
 if(!t.fan3&&d.fans>2)d.fans=2;d.n=Math.min(d.n,t.n);d.m=Math.min(d.m,t.m);d.cool=Math.min(d.cool,t.c);d.a=t.a;
 if(d.slots<(COOL[d.cool].slots||1))d.slots=COOL[d.cool].slots;
 const mc=maxClock(d.n);d.cores=clamp(d.cores,8,maxCores(d.n));
 d.base=clamp(d.base,100,mc);d.boost=clamp(d.boost,d.base,Math.round(mc*1.2));
 const vs=vSteps(d.m);if(!vs.includes(d.vram))d.vram=vs.filter(v=>v<=d.vram).pop()||vs[0];
 const g=GB[d.m];d.gbps=clamp(d.gbps,g[0],g[1]);
 if(d.cool===0)d.fans=0;else if(d.fans<1)d.fans=1;
 if(COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro'){d.fans=d.cool===5?2:3;if(d.fanType===1)d.fanType=0}
 if(d.fanType===1&&d.fans)d.fans=1;if(d.form===0&&d.fans>2)d.fans=2;return d}
const DIMS=[[200,120],[245,125],[310,137]],thick=sl=>sl*20.32-2;
function drawGPU(d,sp,name,uid,still){
 const s=1.25,kx=0.42,ky=0.26,X0=62,Yb=226,yS=12,[Lm,Hm]=DIMS[d.form],T=thick(d.slots);
 const P=(x,y,z)=>[X0+s*x-kx*s*z,Yb-s*y-ky*s*z],pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const quad=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 const line=(a,b,st,w,ex='')=>`<path d="M${pt(a[0],a[1],a[2])} L${pt(b[0],b[1],b[2])}" stroke="${st}" stroke-width="${w}" ${ex}/>`;
 const col=d.color,lt=isLight(col),u=k=>'g'+uid+k,acc=col==='#d9a441'?'#e1e6e9':'#e3a857';
 const mode=COOL[d.cool].mode,passive=d.cool===0,water=mode==='water'||mode==='micro',micro=mode==='micro',blower=!passive&&!water&&d.fanType===1,bp=d.backplate,led=d.rgb,ledG=led>=2?`url(#${u('rgb')})`:'#7fe3ff';
 const zs=Math.min(8,T*0.3),zb=bp?T-3:T,L=Lm*s,FX=X0,FY=Yb-s*Hm,FH=(Hm-yS)*s;
 const spin=Math.max(0.25,1.6-Math.min(1.5,sp.eff/sp.cap)*1.1).toFixed(2)+'s',rgbG=`url(#${u('rgb')})`,glow=`filter="url(#${u('glow')})"`;
 const lg=(k,c1,c2)=>`<linearGradient id="${u(k)}" gradientUnits="userSpaceOnUse" x1="${X0-9}" x2="${X0+1}" y1="0" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
 let g=`<defs>
 <linearGradient id="${u('sh')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col,lt?1.03:1.4)}"/><stop offset=".5" stop-color="${col}"/><stop offset="1" stop-color="${shade(col,lt?0.8:0.62)}"/></linearGradient>
 <linearGradient id="${u('sheen')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
 <linearGradient id="${u('met')}" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".2"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
 <pattern id="${u('br')}" width="5" height="2" patternUnits="userSpaceOnUse"><rect width="5" height="1" fill="#fff" opacity=".07"/></pattern>
 <pattern id="${u('pin')}" x="${X0}" width="${s}" height="20" patternUnits="userSpaceOnUse"><rect width="${s}" height="20" fill="#0b5a39"/><rect width="${s*0.72}" height="20" fill="#e2b552"/></pattern>
 <pattern id="${u('hex')}" width="8" height="7" patternUnits="userSpaceOnUse"><rect x="1" y="1.5" width="6" height="2.6" rx="1.3" fill="#05080a" opacity=".75"/></pattern>
 <linearGradient id="${u('bev')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(col,lt?1.1:2.2)}"/><stop offset=".5" stop-color="${shade(col,lt?0.75:0.8)}"/><stop offset="1" stop-color="${shade(col,lt?0.5:0.35)}"/></linearGradient>
 <radialGradient id="${u('in')}" cy=".6"><stop offset="0" stop-color="#1c2428"/><stop offset="1" stop-color="#070a0c"/></radialGradient>
 <linearGradient id="${u('bl')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6b7880"/><stop offset=".6" stop-color="#36414a"/><stop offset="1" stop-color="#1e252a"/></linearGradient>
 <radialGradient id="${u('hub')}" cx=".35" cy=".3"><stop offset="0" stop-color="#5a666d"/><stop offset="1" stop-color="#151b1e"/></radialGradient>
 <linearGradient id="${u('sil')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f4"/><stop offset=".5" stop-color="#b9c1c6"/><stop offset="1" stop-color="#848d92"/></linearGradient>
 <linearGradient id="${u('fin')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0e5e8"/><stop offset="1" stop-color="#6a747a"/></linearGradient>
 <radialGradient id="${u('micro')}" cx=".4" cy=".35"><stop offset="0" stop-color="#ffd1f7"/><stop offset=".6" stop-color="#c03bd8"/><stop offset="1" stop-color="#4a0f63"/></radialGradient><pattern id="${u('ftp')}" width="3" height="10" patternUnits="userSpaceOnUse"><rect width="3" height="10" fill="#4b5459"/><rect width="1.4" height="10" fill="#9aa3a8"/></pattern><radialGradient id="${u('cool')}" cx=".4" cy=".35"><stop offset="0" stop-color="#8af3ff"/><stop offset=".6" stop-color="#1f8fe0"/><stop offset="1" stop-color="#0b3f8c"/></radialGradient>
 <radialGradient id="${u('ao')}"><stop offset=".78" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 <linearGradient id="${u('rgb')}" x1="0" x2="1" spreadMethod="repeat"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".2" stop-color="#ffd23b"/><stop offset=".4" stop-color="#3bff7a"/><stop offset=".6" stop-color="#3bd0ff"/><stop offset=".8" stop-color="#a23bff"/><stop offset="1" stop-color="#ff3b3b"/>${still?'':'<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="1 0" dur="3s" repeatCount="indefinite"/>'}</linearGradient>
 <filter id="${u('glow')}" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="${u('blur')}" x="-20%" y="-150%" width="140%" height="400%"><feGaussianBlur stdDeviation="6"/></filter>
 <clipPath id="${u('cl')}"><rect x="${FX}" y="${FY}" width="${L}" height="${FH}" rx="7.5"/></clipPath>
 ${lg('st',shade(col,lt?0.62:0.5),shade(col,lt?0.97:1.55))}${lg('bk',bp===3?'#121314':'#1d2326',bp===3?'#2c2f31':'#3f484d')}${lg('fn',COOL[d.cool].mode==='graphene'?'#202326':'#545d62',COOL[d.cool].mode==='graphene'?'#4a5054':'#a2abb0')}</defs>`;
 // Schatten
 const sc=P(Lm/2,0,T/2);g+=`<ellipse cx="${sc[0]}" cy="${Yb+10}" rx="${L*0.55}" ry="8" fill="#000" opacity=".55" filter="url(#${u('blur')})"/>`;
 // Wasserschläuche (kommen am Kartenende raus)
 if(water){const big=d.cool!==5,nf=big?3:2,Lr=(big?395:275)*0.875,Hr=105,X1=Math.min(240-Lr/2+30,470-Lr),Yt=-140,dz=21,ox2=-0.42*dz,oy2=-0.26*dz,tw=16;
  g+=`<defs><pattern id="${u('rfin')}" width="2.4" height="10" patternUnits="userSpaceOnUse"><rect width="2.4" height="10" fill="#1c2023"/><rect width="1.1" height="10" fill="#6d767b"/></pattern></defs>`;
  g+=`<ellipse cx="${X1+Lr/2}" cy="${Yt+Hr+12}" rx="${Lr*0.5}" ry="7" fill="#000" opacity=".4" filter="url(#${u('blur')})"/>`;
  g+=`<path d="M${X1} ${Yt} l${ox2} ${oy2} h${Lr} l${-ox2} ${-oy2}z" fill="#2c3135"/>`;for(let x=tw;x<Lr-tw;x+=3)g+=`<path d="M${X1+x} ${Yt} l${ox2} ${oy2}" stroke="#4d555a" stroke-width=".8"/>`;
  g+=`<path d="M${X1} ${Yt} l${ox2} ${oy2} v${Hr} l${-ox2} ${-oy2}z" fill="#0f1113"/><rect x="${X1}" y="${Yt}" width="${Lr}" height="${Hr}" fill="#15181a"/>`;
  g+=`<rect x="${X1+tw}" y="${Yt+5}" width="${Lr-2*tw}" height="${Hr-10}" fill="url(#${u('rfin')})"/>`;
  [X1,X1+Lr-tw].forEach(x=>{g+=`<rect x="${x}" y="${Yt}" width="${tw}" height="${Hr}" rx="2" fill="#23282b"/><rect x="${x+2}" y="${Yt+3}" width="${tw-4}" height="2" fill="#3a4247"/>`});
  const fw=(Lr-2*tw)/nf,fsz=Math.min(fw-4,Hr-4),fr=fsz*0.46;
  for(let i=0;i<nf;i++){const cx=X1+tw+fw*(i+0.5),cy=Yt+Hr/2;let bl='';for(let k=0;k<9;k++)bl+=`<path transform="rotate(${k*40})" d="M${fr*.24} ${-fr*.06} C${fr*.44} ${-fr*.36} ${fr*.76} ${-fr*.4} ${fr*.96} ${-fr*.12} C${fr*.84} ${fr*.08} ${fr*.52} ${fr*.14} ${fr*.27} ${fr*.11}Z" fill="url(#${u('bl')})"/>`;
   g+=`<rect x="${cx-fsz/2}" y="${cy-fsz/2}" width="${fsz}" height="${fsz}" rx="9" fill="#0d1012" stroke="#262c30"/>`;
   [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{g+=`<circle cx="${cx+a*(fsz/2-6)}" cy="${cy+b*(fsz/2-6)}" r="2.2" fill="#5a6368"/>`});
   g+=`<circle cx="${cx}" cy="${cy}" r="${fr+2}" fill="url(#${u('hole')})"/><g transform="translate(${cx} ${cy})"><g class="${still?'':'fan'}" style="--s:${spin}"><circle r="${fr}" fill="none"/>${bl}</g><circle r="${fr*.27}" fill="url(#${u('hub')})"/><circle r="${fr*.14}" fill="none" stroke="${acc}" stroke-width="1.2"/></g>`;
   if(led>=3)g+=`<circle cx="${cx}" cy="${cy}" r="${fr+3}" fill="none" stroke="${rgbG}" stroke-width="2" ${glow}/>`}
  const pA=[X1+Lr-tw/2,Yt+Hr],pB=[X1+Lr-tw/2+ox2*0.6,Yt+Hr+oy2*0.6],cA=P(Lm-22,Hm,T*0.3),cB=P(Lm-22,Hm,T*0.72);
  [[pB,cB],[pA,cA]].forEach(([a,b])=>{const dpath=`M${a[0]} ${a[1]} C${a[0]} ${a[1]+45} ${b[0]+30} ${b[1]-60} ${b[0]} ${b[1]-4}`;
   g+=`<path d="${dpath}" stroke="#14181b" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${dpath}" stroke="#56636c" stroke-width="9" fill="none" stroke-dasharray="1.3 2.1" opacity=".6"/><path d="${dpath}" stroke="#9aa7af" stroke-width="1.3" fill="none" opacity=".45" transform="translate(-2.2 -.6)"/><rect x="${a[0]-6}" y="${a[1]-2}" width="12" height="9" rx="2" fill="url(#${u('sil')})"/>`})}
 // Körper als Extrusion (hinten nach vorne)
 const N=Math.ceil(0.5*s*T/0.6);for(let i=N;i>=1;i--){const z=T*i/N,k=z>zb?'bk':z>zs?'fn':'st',p=P(0,Hm,z);g+=`<rect x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" width="${L}" height="${FH}" rx="7.5" fill="url(#${u(k)})"/>`}
 // Kühlrippen oben + seitlich über dem Slotblech
 for(let x=7;x<Lm-6;x+=2.2)g+=line([x,Hm,zs],[x,Hm,zb],'#4c5459',0.8);
 for(let y=109;y<Hm-5;y+=2.2)g+=line([0,y,zs],[0,y,zb],'#3a4246',0.8);
 g+=quad([[5,Hm,0],[Lm-5,Hm,0],[Lm-5,Hm,zs],[5,Hm,zs]],'#fff','opacity=".08"');
 const hp=Math.min([0,0,0,2,4,0,4,0,3,4,0][d.cool],Math.floor((zb-zs)/7));for(let i=0;i<hp;i++){const z=zs+(zb-zs)*(i+1)/(hp+1);g+=line([14,Hm+0.6,z],[Lm-22,Hm+0.6,z],'#9a5f2b',1.6,'stroke-linecap="round"')+line([14,Hm+0.9,z],[Lm-22,Hm+0.9,z],'#f3c48f',0.5,'opacity=".7"')}
 // Logo-Platte oben
 const z1=1.2,z2=Math.min(T-2,zb-0.5),Wp=Math.min(95,Lm*0.38);
 const lcd=led===5;g+=quad([[16,Hm+0.8,z1],[16+Wp,Hm+0.8,z1],[16+Wp,Hm+0.8,z2],[16,Hm+0.8,z2]],lcd?'#7fe3ff':led?ledG:'#0d1113',led?glow:'');
 if(led)g+=quad([[17.2,Hm+0.9,z1+1.2],[16+Wp-1.2,Hm+0.9,z1+1.2],[16+Wp-1.2,Hm+0.9,z2-1.2],[17.2,Hm+0.9,z2-1.2]],lcd?'#0a2440':'#0d1113',lcd?'':'opacity=".55"');
 g+=quad([[16,Hm,z1],[16+Wp,Hm,z1],[16+Wp,Hm+0.8,z1],[16,Hm+0.8,z1]],'#000');
 const Dt=Math.min((z2-z1)*0.62,17);if(Dt*ky*s*0.7>=3.5){const F=10,m=Dt/F,o=P(20,Hm+0.8,z1+(z2-z1-Dt*0.72)/2);
  g+=`<text transform="matrix(1 0 ${(kx*s*m).toFixed(3)} ${(ky*s*m).toFixed(3)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})" font-family="Chakra Petch,sans-serif" font-size="${F}" font-weight="700" letter-spacing="1" fill="${lcd?'#7fe3ff':led?'#fff':'#c9d1d5'}">${lcd?Math.round(40+sp.eff/sp.cap*40)+'°C · ':''}${esc(name).toUpperCase().slice(0,Math.floor(Wp*s/7)-(lcd?7:0))}</text>`}
 if(led===6){const a=P(16,Hm+6,z1),b=P(16+Wp,Hm+6,z1),c2=P(16+Wp,Hm+26,z1),d2=P(16,Hm+26,z1);g+=`<defs><linearGradient id="${u('holo')}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7fe3ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fe3ff" stop-opacity="0"/></linearGradient></defs><path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${c2[0]} ${c2[1]}L${d2[0]} ${d2[1]}Z" fill="url(#${u('holo')})"/><text x="${a[0]+8}" y="${a[1]-8}" font-family="Chakra Petch,sans-serif" font-size="13" font-weight="700" fill="#bff4ff" opacity=".85" ${glow}>${esc(name).toUpperCase().slice(0,16)}</text>`}
 // Stromanschlüsse
 const pc=[0,1,2,2,2,3,1,2,1,1][d.conn],cw=d.conn>=8?34:d.conn>=6?19:21,cz1=Math.max(1.5,T-16),cz2=Math.min(T-2,cz1+11);
 for(let i=0;i<pc;i++){const x=Lm-30-i*(cw+5)-cw,yt=Hm+4.5;
  g+=quad([[x,Hm-1,cz1],[x,Hm-1,cz2],[x,yt,cz2],[x,yt,cz1]],'#050708')+quad([[x,Hm-1,cz1],[x+cw,Hm-1,cz1],[x+cw,yt,cz1],[x,yt,cz1]],'#121618')+quad([[x,yt,cz1],[x+cw,yt,cz1],[x+cw,yt,cz2],[x,yt,cz2]],'#262d31');
  const cols=d.conn>=6?6:4;for(let r=0;r<2;r++)for(let j=0;j<cols;j++){const xx=x+(j+0.5)*cw/cols,zz=cz1+(cz2-cz1)*(r?0.7:0.3),h=Math.min(1.5,cw/cols*0.35);g+=quad([[xx-h,yt,zz-h],[xx+h,yt,zz-h],[xx+h,yt,zz+h],[xx-h,yt,zz+h]],'#000')}}
 // Platine mit PCIe-Kontakten (echte Masse: Kerbe 57,15 mm vom Blech)
 const xp=Lm*0.82;g+=quad([[0,8,0],[xp,8,0],[xp,yS+1,0],[0,yS+1,0]],'#0e6b45');
 for(let x=6;x<xp-8;x+=11)g+=quad([[x,8.8,0],[x+5,8.8,0],[x+5,yS,0],[x,yS,0]],'#151a1c')+quad([[x+6.5,9.5,0],[x+8,9.5,0],[x+8,11,0],[x+6.5,11,0]],'#c9b27a');
 g+=quad([[44.5,0,0],[131.8,0,0],[131.8,8.2,0],[44.5,8.2,0]],'#0e6b45');
 g+=quad([[56.15,0,0],[58.15,0,0],[58.15,7.2,0],[56.15,7.2,0]],'#0a2e21');
 [[45.5,55.6],[58.7,130.8]].forEach(([a,b])=>{g+=quad([[a,0.6,0],[b,0.6,0],[b,7,0],[a,7,0]],`url(#${u('pin')})`)});
 // Slotblech mit echten Anschlüssen
 const bz1=0.5,bz2=T;g+=quad([[-0.6,-10,T*0.42],[-0.6,-10,T*0.42+7],[-0.6,0,T*0.42+7],[-0.6,0,T*0.42]],'#9aa3a8');
 g+=quad([[-0.6,-1,bz1],[-0.6,-1,bz2],[-0.6,106,bz2],[-0.6,106,bz1]],`url(#${u('sil')})`);
 g+=quad([[-1.6,-1,bz1],[-0.6,-1,bz1],[-0.6,106,bz1],[-1.6,106,bz1]],'#dde3e6');
 g+=quad([[-0.6,106,bz1],[-11,106,bz1],[-11,106,bz2],[-0.6,106,bz2]],'#c3cacd')+quad([[-11,104.8,bz1],[-0.6,104.8,bz1],[-0.6,106,bz1],[-11,106,bz1]],'#8b9499');
 for(let i=0;i<d.slots;i++){const zc=bz1+(bz2-bz1)*(i+0.5)/d.slots;g+=quad([[-6.5,106.1,zc-2.2],[-3.5,106.1,zc-2.2],[-3.5,106.1,zc+2.2],[-6.5,106.1,zc+2.2]],'#454d52')}
 const zc=Math.max(8.6,T-11),ports=[...Array(d.hdmi).fill('h'),...Array(d.dp).fill('d')];let py=10;
 ports.forEach(t=>{const w=t==='h'?14:16,h=t==='h'?4.6:4.9,a=zc-w/2,b=zc+w/2;
  g+=quad([[-0.7,py-0.8,a-0.8],[-0.7,py-0.8,b+0.8],[-0.7,py+h+0.8,b+0.8],[-0.7,py+h+0.8,a-0.8]],'#6b7378');
  g+=t==='h'?quad([[-0.8,py+1.2,a],[-0.8,py+1.2,b],[-0.8,py+h,b],[-0.8,py+h,a],],'#07090a')+quad([[-0.8,py,a+1.6],[-0.8,py,b-1.6],[-0.8,py+1.2,b],[-0.8,py+1.2,a]],'#07090a'):`<path d="M${pt(-0.8,py,a)} L${pt(-0.8,py,b-2)} L${pt(-0.8,py+2,b)} L${pt(-0.8,py+h,b)} L${pt(-0.8,py+h,a)}Z" fill="#07090a"/>`;
  g+=quad([[-0.9,py+h*0.42,a+w*0.18],[-0.9,py+h*0.42,b-w*0.18],[-0.9,py+h*0.62,b-w*0.18],[-0.9,py+h*0.62,a+w*0.18]],'#4a5357');py+=h+7.5});
 const vz2=zc-9.5;if(vz2-2>=5)for(let y=6;y<101;y+=5)g+=quad([[-0.7,y,2],[-0.7,y,vz2],[-0.7,y+2.4,vz2],[-0.7,y+2.4,2]],'#3c4448');
 for(let y=py+2;y<101;y+=5)g+=quad([[-0.7,y,zc-7],[-0.7,y,zc+7],[-0.7,y+2.4,zc+7],[-0.7,y+2.4,zc-7]],'#3c4448');
 if(water)[0.72,0.3].forEach(z=>{const c=P(Lm-22,Hm+3,T*z);g+=`<ellipse cx="${c[0]}" cy="${c[1]+3}" rx="7" ry="3.5" fill="#6f787d"/><rect x="${c[0]-7}" y="${c[1]-3}" width="14" height="6" fill="url(#${u('sil')})"/><ellipse cx="${c[0]}" cy="${c[1]-3}" rx="7" ry="3.5" fill="#dfe5e8"/>`});
 // Vorderseite
 const C=(x,y)=>P(x,y,0),cym=(yS+Hm)/2;
 g+=`<g clip-path="url(#${u('cl')})"><rect x="${FX}" y="${FY}" width="${L}" height="${FH}" fill="url(#${u('sh')})"/>`;
 if(d.finish===2)g+=`<rect x="${FX}" y="${FY}" width="${L}" height="${FH}" fill="url(#${u('br')})"/><rect x="${FX}" y="${FY}" width="${L}" height="${FH}" fill="url(#${u('met')})"/>`;
 g+=`<rect x="${FX}" y="${FY}" width="${L}" height="${FH}" fill="url(#${u('sheen')})"/>`;
 g+=`<path d="M${FX} ${FY+14} L${FX+14} ${FY+FH-18} L${FX} ${FY+FH-18}Z" fill="#000" opacity=".18"/><path d="M${FX+L} ${FY+14} L${FX+L-14} ${FY+FH-18} L${FX+L} ${FY+FH-18}Z" fill="#000" opacity=".18"/>`;
 g+=`<rect x="${FX}" y="${FY+FH-6}" width="${L}" height="6" fill="#000" opacity=".25"/><rect x="${FX+14}" y="${FY+FH-8}" width="${L-28}" height="1.4" fill="${acc}"/><rect x="${FX}" y="${FY}" width="${L}" height="1.4" fill="#fff" opacity=".35"/>`;
 [[5,Hm-5],[Lm-5,Hm-5],[5,yS+5],[Lm-5,yS+5]].forEach(([x,y])=>{const c=C(x,y);g+=`<circle cx="${c[0]}" cy="${c[1]}" r="2.4" fill="${shade(col,lt?0.6:0.5)}"/><circle cx="${c[0]}" cy="${c[1]}" r="1.6" fill="url(#${u('sil')})"/><path d="M${c[0]-1.1} ${c[1]}h2.2" stroke="#333" stroke-width=".6"/>`});
 const bevelHole=(cx,cy,R)=>`<circle cx="${cx}" cy="${cy}" r="${R+3}" fill="url(#${u('ao')})"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#05080a"/><circle cx="${cx}" cy="${cy+3}" r="${R-3}" fill="url(#${u('in')})"/>`;
 const bevelRing=(cx,cy,R)=>`<circle cx="${cx}" cy="${cy}" r="${R-0.5}" fill="none" stroke="url(#${u('bev')})" stroke-width="4.5"/>${led>=3?`<circle cx="${cx}" cy="${cy}" r="${R-0.5}" fill="none" stroke="${rgbG}" stroke-width="2" ${glow}/>`:`<circle cx="${cx}" cy="${cy}" r="${R+2}" fill="none" stroke="#000" stroke-opacity=".25"/>`}`;
 const fan=(cx,cy,R,last)=>{const r=R-4,ft=d.fanType;let bl='';for(let k=0;k<11;k++)bl+=`<path transform="rotate(${(k*360/11).toFixed(1)})" d="M${r*.26} ${-r*.06} C${r*.44} ${-r*.36} ${r*.76} ${-r*.4} ${r*.97} ${-r*.12} C${r*.84} ${r*.08} ${r*.52} ${r*.14} ${r*.27} ${r*.11}Z" fill="url(#${u('bl')})" stroke="#8fa0a8" stroke-opacity=".35" stroke-width=".6"/>`;
  let st='';for(let k=0;k<3;k++)st+=`<rect transform="rotate(${k*120+30})" x="0" y="-1.5" width="${r}" height="3" fill="#0b1012"/>`;
  let pre='';if(ft===3&&last)pre+=`<circle r="${r}" fill="url(#${u('ftp')})"/>`;if(led>=4)for(let k=1;k<4;k++)pre+=`<circle r="${r*(1-k*0.13)}" fill="none" stroke="${rgbG}" stroke-width="1.4" opacity="${0.6-k*0.13}"/>`;
  return bevelHole(cx,cy,R)+`<g transform="translate(${cx} ${cy})">${pre}${st}<g class="${still?'':'fan'}" style="--s:${spin}"><circle r="${r}" fill="none"/>${bl}<circle r="${r*.985}" fill="none" stroke="${ft===2?acc:'#2c353a'}" stroke-width="${ft===2?3:1.8}"/></g>${ft===4?`<circle r="${r*.33}" fill="none" stroke="#7fe3ff" stroke-width="1.6" ${glow}/>`:''}<circle r="${r*.29}" fill="url(#${u('hub')})" stroke="#0a0e10"/><circle r="${r*.2}" fill="#101517"/><rect x="${-r*.08}" y="${-r*.08}" width="${r*.16}" height="${r*.16}" rx="1" fill="none" stroke="${acc}" stroke-width="1.1"/><circle r="${r*.2}" fill="none" stroke="${acc}" stroke-opacity=".6" stroke-width=".8"/></g>`+bevelRing(cx,cy,R)};
 const Zh=Hm-yS;
 if(passive){const a=C(8,Hm-8),b=C(Lm-8,yS+6);g+=`<rect x="${a[0]}" y="${a[1]}" width="${b[0]-a[0]}" height="${b[1]-a[1]}" rx="3" fill="#1d2326"/>`;for(let x=a[0]+3;x<b[0]-4;x+=s*3)g+=`<rect x="${x}" y="${a[1]+3}" width="${s*1.9}" height="${b[1]-a[1]-6}" rx=".8" fill="url(#${u('fin')})"/>`;g+=`<rect x="${a[0]}" y="${a[1]}" width="${b[0]-a[0]}" height="${b[1]-a[1]}" rx="3" fill="url(#${u('sheen')})"/>`}
 else if(water&&!micro){const Rm=Zh*0.31,c=C(Lm/2,cym),R=Rm*s;
  [[12,Lm/2-Rm-8],[Lm/2+Rm+8,Lm-12]].forEach(([a,b])=>{for(let k=0;k<6;k++){const x=a+(b-a)*k/6,p=C(x,Hm-12),q=C(x+(b-a)/12,yS+10);g+=`<path d="M${p[0]} ${p[1]} l${q[0]-p[0]} 0 l${-14} ${q[1]-p[1]} l${p[0]-q[0]} 0z" fill="#000" opacity=".22"/>`}});
  g+=bevelHole(c[0],c[1],R)+`<circle cx="${c[0]}" cy="${c[1]}" r="${R-4}" fill="url(#${u('cool')})"/>`;
  let im='';for(let k=0;k<6;k++)im+=`<path transform="rotate(${k*60})" d="M0 0 C${R*.2} ${-R*.1} ${R*.35} ${-R*.3} ${R*.42} ${-R*.45}" stroke="#d7fbff" stroke-opacity=".55" stroke-width="2.2" fill="none"/>`;
  g+=`<g transform="translate(${c[0]} ${c[1]})"><g class="${still?'':'fan'}" style="--s:${spin}"><circle r="${R*.5}" fill="none"/>${im}</g><circle r="${R*.16}" fill="#11161a" stroke="${acc}" stroke-width="1.5"/><text y="3" text-anchor="middle" font-family="Chakra Petch,sans-serif" font-size="7" font-weight="700" fill="${acc}">TY</text></g><ellipse cx="${c[0]-R*.3}" cy="${c[1]-R*.38}" rx="${R*.42}" ry="${R*.16}" fill="#fff" opacity=".35" transform="rotate(-25 ${c[0]-R*.3} ${c[1]-R*.38})"/>`+bevelRing(c[0],c[1],R)}
 else if(micro){const a=C(9,Hm-8),b=C(Lm-9,yS+7),w=b[0]-a[0],h=b[1]-a[1];
  g+=`<rect x="${a[0]}" y="${a[1]}" width="${w}" height="${h}" rx="6" fill="#0c0f12"/><rect x="${a[0]}" y="${a[1]}" width="${w}" height="${h}" rx="6" fill="#bfe9ff" opacity=".1" stroke="#ffffff" stroke-opacity=".35"/>`;
  let pth=`M${a[0]+14} ${a[1]+12}`;const rows=5;for(let r=0;r<rows;r++){const y=a[1]+12+r*(h-24)/(rows-1),x1=a[0]+14,x2=a[0]+w-48;pth+=r%2?` L${x1} ${y}`:` L${x2} ${y}`;if(r<rows-1)pth+=r%2?` L${x1} ${y+(h-24)/(rows-1)}`:` L${x2} ${y+(h-24)/(rows-1)}`}
  g+=`<path d="${pth}" stroke="#7a1f8f" stroke-width="9" fill="none" stroke-linejoin="round" opacity=".9"/><path d="${pth}" stroke="#e25cf5" stroke-width="5" fill="none" stroke-linejoin="round" ${glow}/><path d="${pth}" stroke="#ffd1f7" stroke-width="1.4" fill="none" stroke-linejoin="round" stroke-dasharray="6 10" opacity=".9"/>`;
  g+=`<rect x="${a[0]+w-40}" y="${a[1]+6}" width="30" height="${h-12}" rx="4" fill="url(#${u('sil')})"/>`;[0.3,0.7].forEach(f=>{g+=`<circle cx="${a[0]+w-25}" cy="${a[1]+h*f}" r="8" fill="#2a3135" stroke="#dfe5e8" stroke-width="2"/><circle cx="${a[0]+w-25}" cy="${a[1]+h*f}" r="3.5" fill="#e25cf5"/>`});
  g+=`<path d="M${a[0]+4} ${a[1]+4} l${w*0.35} 0 l-${w*0.12} ${h-8} l-${w*0.23} 0z" fill="#fff" opacity=".06"/>`}
 else if(blower){const Rm=Zh*0.37,c=C(Lm-Rm-11,cym),R=Rm*s,p=C(10,Hm-10),q=C(Lm-2*Rm-20,yS+8);
  g+=`<rect x="${p[0]}" y="${p[1]}" width="${q[0]-p[0]}" height="${q[1]-p[1]}" rx="5" fill="url(#${u('hex')})"/><rect x="${p[0]}" y="${p[1]}" width="${q[0]-p[0]}" height="${q[1]-p[1]}" rx="5" fill="none" stroke="#000" stroke-opacity=".3"/>`;
  let bl='';const r=R-4;for(let k=0;k<24;k++)bl+=`<path transform="rotate(${k*15})" d="M${r*.5} -1.3 Q${r*.75} -2.8 ${r*.96} -2 L${r*.96} 1.3 Q${r*.75} 1.5 ${r*.5} 1.3Z" fill="url(#${u('bl')})"/>`;
  g+=bevelHole(c[0],c[1],R)+`<g transform="translate(${c[0]} ${c[1]})"><g class="${still?'':'fan'}" style="--s:${spin}"><circle r="${r}" fill="none"/>${bl}</g><circle r="${r*.48}" fill="url(#${u('hub')})" stroke="#0a0e10"/><circle r="${r*.3}" fill="none" stroke="${acc}" stroke-opacity=".7"/></g>`+bevelRing(c[0],c[1],R)}
 else{const n=d.fans,seg=(Lm-16)/n,Dm=Math.min(Zh*0.8,seg-5),R=Dm/2*s;
  for(let i=1;i<n;i++){const a=C(8+seg*i,Hm-6),b=C(8+seg*i,yS+6);g+=`<path d="M${a[0]-3} ${a[1]} l6 0 l-3 ${b[1]-a[1]} l-6 0z" fill="#fff" opacity=".1"/><path d="M${a[0]+3} ${a[1]} l-3 ${b[1]-a[1]}" stroke="#000" stroke-opacity=".3"/>`}
  for(let i=0;i<n;i++){const c=C(8+seg*(i+0.5),cym);g+=fan(c[0],c[1],R,i===n-1)}
  if(COOL[d.cool].mode==='tec'){const c=C(10,yS+4.5);g+=`<rect x="${c[0]}" y="${c[1]-7}" width="62" height="9" rx="2" fill="#e9e4da"/><text x="${c[0]+4}" y="${c[1]}" font-family="Inter,sans-serif" font-size="6.5" font-weight="700" fill="#5a4a2a">PELTIER · TEC</text>`}}
 if(d.finish===1)g+=`<path d="M${FX+L*0.1} ${FY} h${L*0.14} l${-L*0.1} ${FH} h${-L*0.14}z" fill="#fff" opacity=".12"/><path d="M${FX+L*0.28} ${FY} h${L*0.04} l${-L*0.1} ${FH} h${-L*0.04}z" fill="#fff" opacity=".09"/>`;
 if(Dt*ky*s*0.7<3.5){const c=C(12,yS+1.6);g+=`<text x="${c[0]}" y="${c[1]}" fill="${lt?'#262c30':'#e8f3ec'}" font-family="Chakra Petch,sans-serif" font-size="6.5" letter-spacing="1">${esc(name).toUpperCase().slice(0,20)}</text>`}
 g+=`</g><rect x="${FX+0.6}" y="${FY+0.6}" width="${L-1.2}" height="${FH-1.2}" rx="7" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.1"/><rect x="${FX}" y="${FY}" width="${L}" height="${FH}" rx="7.5" fill="none" stroke="#000" stroke-opacity=".4"/>`;
 if(led&&led!==5){const a=C(14,Hm-3.2);g+=`<rect x="${a[0]}" y="${a[1]}" width="${L-28*s}" height="2.6" rx="1.3" fill="${ledG}" ${glow}/>`}
 return g}

const gpuPages=[
 d=>`<h2>1 · Aussehen</h2>${seg('gpu.color','Farbe',COLORS.map(c=>({v:c[0],t:c[1],sw:c[0]})))}
 ${seg('gpu.finish','Oberfläche',[{v:0,t:'Matt'},{v:1,t:'Glänzend',s:'+1 CHF'},{v:2,t:'Metallic',s:'+5 CHF'}])}
 ${seg('gpu.form','Bauform',[{v:0,t:'Kompakt',s:'200 × 120 mm, max. 2 Lüfter'},{v:1,t:'Standard',s:'245 × 125 mm'},{v:2,t:'Lang',s:'310 × 137 mm, +10 % Kühlung'}])}
 ${seg('gpu.slots','Dicke',[{v:1,t:'1 Slot',s:'18 mm',dis:(COOL[d.cool].slots||1)>1},{v:2,t:'2 Slots',s:'39 mm, +15 % Kühlung'},{v:3,t:'3 Slots',s:'59 mm, +30 % Kühlung'}])}
 ${seg('gpu.backplate','Backplate',BPL.map((b,i)=>({v:i,t:b.n,s:i>S.tech.bp?'Forschung nötig':i?'+'+b.c+' CHF':'',dis:i>S.tech.bp})))}
 ${seg('gpu.rgb','Beleuchtung',LED.map((l,i)=>({v:i,t:l.n,s:i>S.tech.rgb?'Forschung nötig':i?'+'+l.c+' CHF':'',dis:i>S.tech.rgb})),'Gamer lieben Licht')}`,
 d=>{const mc=maxClock(d.n);return `<h2>2 · Chip</h2>${seg('gpu.n','Fertigung',NODE_L.slice(0,S.tech.n+1).map((v,i)=>({v:i,t:v,s:'Ausbeute '+Math.round(yieldOf(i)*100)+' %'})),'Neuer = stärker, alter = bessere Ausbeute')}
 ${rng('gpu.cores','Shader-Kerne',8,maxCores(d.n),Math.max(8,maxCores(d.n)/256),d.cores,'Mehr Kerne = mehr Leistung, aber teurer und heisser')}
 ${rng('gpu.base','Basistakt',100,mc,10,d.base)}
 ${rng('gpu.boost','Boost-Takt',d.base,Math.round(mc*1.2),10,d.boost,`Über ${mc} MHz ist Übertaktung: deutlich mehr Strom und Hitze`)}
 <p class="mut" style="margin:0">Architektur: ${S.tech.a?RL.find(r=>r.k==='a'&&r.v===S.tech.a).name:'Grundmodell'} (immer die neueste erforschte)</p>`},
 d=>{const vs=vSteps(d.m),g=GB[d.m];return `<h2>3 · Speicher</h2>${seg('gpu.m','Speichertyp',MEMS.slice(0,S.tech.m+1).map((v,i)=>({v:i,t:v})))}
 ${rng('gpu.vram','Menge (VRAM)',0,vs.length-1,1,vs.indexOf(d.vram),'Spiele brauchen gerade ca. '+fV(Math.round(vramNeed())))}
 ${seg('gpu.bus','Speicherbus',BUS.map(b=>({v:b,t:b+' Bit'})),'Breiter = mehr Bandbreite, grösserer Chip')}
 ${rng('gpu.gbps','Speichertakt',g[0],g[1],+((g[1]-g[0])/20).toFixed(3),d.gbps,'Schnellerer Speicher kostet mehr')}
 <div id="memInfo"></div>`},
 d=>`<h2>4 · Kühlung & Strom</h2>${seg('gpu.cool','Kühler',COOL.map((c,i)=>({v:i,t:c.n,s:i>S.tech.c?'Forschung nötig':'+'+c.c+' CHF'+(c.slots>1?', ab 2 Slots':''),dis:i>S.tech.c})))}
 ${seg('gpu.fans',COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro'?`Radiator-Lüfter (${d.cool===5?'240 mm: 2':'360 mm: 3'} fest)`:'Anzahl Lüfter',[0,1,2,3].map(n=>({v:n,t:n?n+'':'Keine',dis:COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro'||(d.cool===0)!==(n===0)||(d.fanType===1&&n>1)||(d.form===0&&n>2)||(n>2&&!S.tech.fan3),s:n>2&&!S.tech.fan3?'Forschung nötig':''})))}
 ${seg('gpu.fanType','Lüftertyp',FT.map((f,i)=>({v:i,t:f.n,s:i>S.tech.ft?'Forschung nötig':f.s,dis:i>S.tech.ft})))}
 ${seg('gpu.paste','Wärmeleitung',PASTE.map((p,i)=>({v:i,t:p.n,s:i>S.tech.paste?'Forschung nötig':i?`+${Math.round((p.m-1)*100)} %, +${p.c} CHF`:'',dis:i>S.tech.paste})))}
 ${seg('gpu.conn','Stromanschluss',CONN.map((c,i)=>({v:i,t:c.n,s:i>S.tech.p?'Forschung nötig':'bis '+c.w+' W',dis:i>S.tech.p})))}
 <div id="coolInfo" style="display:grid;gap:10px"></div>`,
 d=>`<h2>5 · Anschlüsse</h2>${seg('gpu.hdmi','HDMI',[0,1,2].map(n=>({v:n,t:n+'×'})))}
 ${seg('gpu.dp','DisplayPort',[0,1,2,3,4].map(n=>({v:n,t:n+'×'})))}
 <p class="mut" style="margin:0">Weniger als 2 Anschlüsse schreckt Kunden ab, ab 4 gibt es einen kleinen Bonus. Jeder Anschluss kostet 1.50 CHF.</p>`,
 d=>finalPage('gpu',d,'Karte')];
function gpuSum(d,sp){const rel=Math.round(sp.perf/eraPerf('gpu')*100);
 return `<div><small>Leistung</small><b class="${rel>=100?'ok':''}">${rel} %</b><small>vom Marktstandard</small></div>
 <div><small>Stromverbrauch</small><b class="${sp.pw<1?'bad':''}">${Math.round(sp.eff)} W</b><small>${sp.pw<1?'gedrosselt!':'ok'}</small></div>
 <div><small>Kühlung</small><b class="${sp.hot?'bad':''}">${sp.hot?'überhitzt':'ok'}</b><small>${fN(sp.cap)} W möglich</small></div>
 <div><small>Lautstärke</small><b class="${sp.noise>45?'bad':''}">${noiseLbl(sp.noise)}</b><small>${Math.round(sp.noise)} dB</small></div>
 <div><small>Stückkosten</small><b>${chf(sp.cost)}</b></div><div><small>Masse</small><b>${DIMS[d.form][0]}×${DIMS[d.form][1]}×${Math.round(thick(d.slots))}</b><small>mm</small></div>`}
function gpuInfo(d,sp){
 if($('memInfo'))$('memInfo').innerHTML=`<p class="mut" style="margin:0">Bandbreite: <b>${fN(sp.bw)} GB/s</b>. ${(gbw(d)/graw(d))/gRef()<0.8?'<span class="bad">Zu wenig für deinen Chip, er wird ausgebremst.</span>':'Passt zu deinem Chip.'}</p>`;
 if($('coolInfo'))$('coolInfo').innerHTML=meter('Strom vs. Anschluss',sp.power,CONN[d.conn].w,`${fN(sp.power)} / ${fN(CONN[d.conn].w)} W`,sp.pw<1)+meter('Hitze vs. Kühlung',sp.eff,sp.cap,`${fN(sp.eff)} / ${fN(sp.cap)} W`,sp.hot)+meter('Lautstärke',sp.noise-15,40,noiseLbl(sp.noise),sp.noise>45)}
TYPES.gpu={key:'gpu',vb:d=>COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro'?'0 -158 480 420':'0 0 480 262',tech:k=>`${NODE_L[k.n]} · ${MEMS[k.m]} · ${fV(k.vram)} · ${k.boost} MHz`,label:'Grafikkarte',plural:'Grafikkarten',art:'die Grafikkarte',art2:'Die Grafikkarte',unit:'Karte',
 mBase:2500,mGrow:1.13,pBase:120,pGrow:1.05,markup:2.3,
 spec:gpuSpec,comp:gpuComp,fix:gpuFix,draw:(d,sp,name,uid,still)=>drawGPU(d,sp,name,uid,still),pages:gpuPages,
 steps:['Aussehen','Chip','Speicher','Kühlung & Strom','Anschlüsse','Produktion & Preis'],
 sum:gpuSum,info:gpuInfo,
 fmt:{cores:v=>fN(v),base:v=>v+' MHz',boost:v=>v+' MHz',vram:v=>fV(v),gbps:v=>v.toFixed(2)+' Gbit/s'},
 slider:{vram:(d,i)=>vSteps(d.m)[i]},
 devCost:d=>Math.round(4000*1.4**d.n+1200*d.a+300*d.cool),
 devMo:d=>Math.min(5,2+(d.form===2?1:0)+(COOL[d.cool].mode==='water'||COOL[d.cool].mode==='micro'?1:0)+(d.rgb>=5?1:0)),
 rows:p=>[['Chip',p.chip],['Speicher',p.mem],['Kühlung',p.cool],['Platine, Strom, Anschlüsse',p.board],['Optik & Licht',p.extra]],
 sig:(d,sp)=>JSON.stringify(d)+Math.round(sp.eff/sp.cap*20),
 nextName:()=>'GX '+S.id*100};
