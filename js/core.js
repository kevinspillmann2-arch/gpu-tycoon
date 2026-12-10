// ===== GPU Tycoon – Kern: Daten, Wirtschaft, Forschung, Zeit =====
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAVE='gpuTycoon.v2',SETKEY='gpuTycoon.settings';
let S,tab='lab',speed=1,timer=null,armed='',lastSig='',dragging=false,pendingPause='',optMsg='',resTab='gpu';
const SET_DEF={spm:4,apSold:true,apEvent:false,apComp:false,apRes:false,apDev:true,autosave:true};
let SET=Object.assign({},SET_DEF);
try{Object.assign(SET,JSON.parse(localStorage.getItem(SETKEY)||'{}'))}catch(e){}
if(!SET.v5){SET.v5=1;if(SET.spm<4)SET.spm=4}
const saveSet=()=>{try{localStorage.setItem(SETKEY,JSON.stringify(SET))}catch(e){}};

// ---- Formatierung ----
const fN=v=>{const a=Math.abs(v);return a>=1e9?(v/1e9).toLocaleString('de-CH',{maximumFractionDigits:2})+' Mrd.':a>=1e6?(v/1e6).toLocaleString('de-CH',{maximumFractionDigits:1})+' Mio.':Math.round(v).toLocaleString('de-CH')};
const chf=v=>'CHF '+fN(v);
const nice=v=>{const p=10**Math.floor(Math.log10(Math.max(v,1))),f=v/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p};
const rq=v=>{const p=10**Math.max(0,Math.floor(Math.log10(v))-1);return Math.round(v/p)*p};
const fV=mb=>mb>=1024?(mb/1024).toLocaleString('de-CH')+' GB':mb+' MB';
const shade=(h,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
const isLight=h=>{const r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return (r*.3+g*.59+b*.11)>150};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// ---- Gemeinsame Daten ----
const NODES=[180,130,90,65,45,28,14,7,5,3,2,1.4,1,0.7,0.5];
const NODE_L=['180 nm','130 nm','90 nm','65 nm','45 nm','28 nm','14 nm','7 nm','5 nm','3 nm','2 nm','A14','A10','A7','A5'];
const NODE_Y=[1998,2001,2004,2006,2008,2012,2016,2019,2022,2025,2027,2029,2032,2035,2039];
const LABS=[1,2,4,8,16];
const OFF=[{n:'Garage',cap:3,rent:0,cost:0},{n:'Büro',cap:10,rent:3000,cost:40000},{n:'Etage',cap:40,rent:15000,cost:300000},{n:'Campus',cap:150,rent:80000,cost:3000000},{n:'Forschungszentrum',cap:400,rent:350000,cost:25000000}];
const MAXPROD=20;

// ---- Forschung: Kategorien [Schlüssel, Name, Beschreibung, Gruppe] ----
const CATS=[
 ['n','Fertigung','Kleinere Strukturen für alle Chips: mehr Kerne, mehr Takt, weniger Strom.','both'],
 ['a','Grafik-Architektur','Jede Generation: +25 % Leistung pro Kern und Takt.','gpu'],
 ['m','Grafikspeicher','Schnellerer Speicher und mehr VRAM.','gpu'],
 ['c','Kühlung','Kühler, Lüfter und Wärmeleitung.','gpu'],
 ['p','Stromversorgung','Stärkere Stromanschlüsse für hungrige Grafikkarten.','gpu'],
 ['x','Licht & Ausstattung','LEDs, Displays und Backplates, die Kunden lieben.','gpu'],
 ['ca','CPU-Architektur','Jede Generation: +18 % Leistung pro Takt (IPC).','cpu'],
 ['ci','Befehlssätze','Neue Befehle: +5 % Leistung pro Stufe.','cpu'],
 ['cc','Kerne & Cache','Mehr Kerne, Multithreading, Chiplets und 3D-Cache.','cpu'],
 ['std','Standards','RAM-Generationen und PCIe: wichtig für CPU, RAM, SSD und Mainboard.','both'],
 ['cm','Speicherkanäle','Mehr Kanäle für Kerne-Monster.','cpu'],
 ['cg','Grafik & KI','Eingebaute Grafik und KI-Beschleuniger.','cpu'],
 ['cx','Gehäuse & Kühler','Heatspreader und Box-Kühler.','cpu'],
 ['rd','RAM-Chips','Höhere Speicherdichte: grössere Module.','ram'],
 ['rx','Takt & Timings','Übertaktungsprofile und schärfere Timings.','ram'],
 ['rh','RAM-Kühlung & Licht','Heatspreader, Lüfter, RGB und Displays.','ram'],
 ['sn','NAND-Flash','Speicherzellen und gestapelte 3D-Lagen.','ssd'],
 ['sc','SSD-Controller','Schnittstellen, Kanäle und Cache.','ssd'],
 ['sk','SSD-Bauform & Kühlung','Formfaktoren und Kühlung.','ssd'],
 ['mv','Stromversorgung','Spannungswandler für starke CPUs.','mb'],
 ['mi','Board-Anschlüsse','USB, Netzwerk und WLAN.','mb'],
 ['mx','Board-Ausstattung','Formfaktoren, Audio und Extras.','mb'],
 ['ka','Gehäusebau','Material, Seitenteile und Front.','case'],
 ['kk','Gehäuse-Kühlung','Lüfter, Radiatoren und Staubfilter.','case'],
 ['kx','Gehäuse-Extras','Kabelmanagement, Licht und Displays.','case'],
 ['pw','Leistung & Effizienz','Mehr Watt und weniger Abwärme.','psu'],
 ['pf','Netzteil-Bauweise','Modular, leise und kompakt.','psu'],
 ['pb','PC-Montage','Schneller, günstiger und schöner zusammenbauen.','pc']];
// [Kategorie, Schlüssel, Stufe, Name, Beschreibung, ab Jahr, Monate, Wissenschaftler]
const RL=[
 ['n','n',1,'130 nm','Kleinere Transistoren, deutlich mehr Kerne möglich.',2001,2,1],
 ['n','n',2,'90 nm','Weniger Strom pro Kern.',2004,2,2],
 ['n','n',3,'65 nm','Doppelt so viele Kerne auf gleicher Fläche.',2006,3,2],
 ['n','n',4,'45 nm','Grosser Effizienzsprung.',2008,3,3],
 ['n','n',5,'28 nm','Ein gewaltiger Sprung, hielt in echt viele Jahre.',2012,4,4],
 ['n','n',6,'14 nm FinFET','3D-Transistoren: der grösste Sprung der Geschichte.',2016,5,5],
 ['n','n',7,'7 nm','EUV-Belichtung, sehr dichte Chips.',2019,4,6],
 ['n','n',8,'5 nm','Noch mehr Kerne bei gleichem Strom.',2022,4,8],
 ['n','n',9,'3 nm','Die modernste Fertigung von heute.',2025,3,10],
 ['n','n',10,'2 nm GAA','Gate-All-Around: Das Gate umschliesst den Kanal rundum.',2027,5,12],
 ['n','n',11,'A14 (1,4 nm)','Strom kommt von der Rückseite des Chips.',2029,4,14],
 ['n','n',12,'A10 (1 nm)','Übereinander gestapelte CFET-Transistoren.',2032,5,16],
 ['n','n',13,'A7 (0,7 nm)','2D-Materialien statt reinem Silizium.',2035,5,18],
 ['n','n',14,'A5 (0,5 nm)','Transistoren aus wenigen Atomlagen.',2039,5,20],
 // Grafik-Architektur
 ['a','a',1,'Hardware T&L','Die GPU berechnet Licht und Geometrie selbst.',1999,2,1],
 ['a','a',2,'Programmierbare Shader','Entwickler können eigene Effekte schreiben.',2001,3,1],
 ['a','a',3,'Shader Model 3.0','Komplexere Effekte und HDR.',2004,2,2],
 ['a','a',4,'Unified Shader','Alle Kerne können alles: Revolution der GPU-Bauweise.',2006,5,3],
 ['a','a',5,'GPU-Computing','Die Grafikkarte rechnet auch für die Wissenschaft.',2008,3,3],
 ['a','a',6,'Tessellation','Feinere Geometrie in Spielen.',2010,2,4],
 ['a','a',7,'Effizienz-Architektur','Viel mehr Leistung pro Watt.',2014,4,5],
 ['a','a',8,'Raytracing-Kerne','Echtes Licht in Echtzeit, ein riesiger Sprung.',2018,5,7],
 ['a','a',9,'KI-Kerne','Tensor-Kerne für KI-Upscaling und Rechenzentren.',2020,4,8],
 ['a','a',10,'Chiplet-GPU','Die GPU wird aus mehreren Teilen zusammengesetzt.',2022,4,10],
 ['a','a',11,'Neuronales Rendering','KI erzeugt einen Teil des Bildes.',2025,5,12],
 ['a','a',12,'Pfad-Tracing-Kerne','Volles Pfad-Tracing in Echtzeit.',2027,4,13],
 ['a','a',13,'KI-Frame-Generation','Mehrere Bilder pro berechnetem Bild.',2029,3,14],
 ['a','a',14,'Neuronale Shader','Shader-Programme werden zu kleinen KI-Netzen.',2031,4,15],
 ['a','a',15,'Photonische Verbindungen','Licht statt Kupfer zwischen den Chiplets.',2034,5,17],
 ['a','a',16,'Holografisches Rendering','Bilder für 3D-Displays ohne Brille.',2037,5,18],
 ['a','a',17,'Selbstoptimierende GPU','Der Chip passt seine Schaltung zur Laufzeit an.',2041,5,20],
 ['a','a',18,'Quanten-Raytracing','Lichtberechnung mit Quanten-Beschleunigern.',2045,5,22],
 // Grafikspeicher
 ['m','m',1,'DDR','Doppelte Datenrate.',1999,2,1],
 ['m','m',2,'GDDR3','Speicher speziell für Grafikkarten.',2004,3,2],
 ['m','m',3,'GDDR5','Riesiger Bandbreiten-Sprung, bis 8 GB.',2008,4,3],
 ['m','m',4,'GDDR6','Bis 16 GB und 20 Gbit/s.',2018,4,5],
 ['m','m',5,'GDDR7','Bis 32 GB und 36 Gbit/s.',2025,3,8],
 ['m','m',6,'GDDR7X','Bis 64 GB und 48 Gbit/s.',2028,3,10],
 ['m','m',7,'GDDR8','Bis 128 GB und 72 Gbit/s.',2032,4,12],
 ['m','m',8,'HBM-Next','Gestapelter Speicher direkt neben der GPU.',2036,4,15],
 ['m','m',9,'Optischer Speicher','Daten werden mit Licht übertragen.',2041,5,18],
 // Kühlung
 ['c','c',2,'Kupfer-Kühlkörper','Kupfer leitet Wärme fast doppelt so gut wie Alu.',1999,1,1],
 ['c','c',3,'Heatpipes','Wärmerohre verteilen die Hitze auf viele Lamellen.',2004,2,1],
 ['c','fan3',1,'Drei-Lüfter-Design','Bis zu 3 Lüfter auf einer Karte.',2008,1,2],
 ['c','c',4,'Vapor Chamber','Verdampfungskammer direkt auf dem Chip.',2008,3,3],
 ['c','ft',2,'Ring-Lüfter','Ein Ring verbindet die Blattspitzen: mehr Druck, leiser.',2012,1,2],
 ['c','c',5,'AIO-Wasserkühlung 240 mm','Pumpe und Radiator, fertig montiert.',2014,3,4],
 ['c','paste',2,'Flüssigmetall','+15 % Kühlleistung.',2016,2,3],
 ['c','c',6,'Vapor-Hybrid','Vapor Chamber und Heatpipes kombiniert.',2017,3,4],
 ['c','c',7,'AIO-Wasserkühlung 360 mm','Grösserer Radiator für Top-Karten.',2019,3,5],
 ['c','ft',3,'Flow-Through-Design','Ein Lüfter bläst durch die Karte hindurch.',2020,2,4],
 ['c','paste',3,'Phasenwechsel-Pad','Schmilzt bei Hitze und füllt jede Lücke: +18 %.',2022,2,4],
 ['c','c',8,'Thermoelektrische Kühlung','Peltier-Elemente pumpen Wärme aktiv weg.',2029,4,9],
 ['c','ft',4,'Magnetlager-Lüfter','Schweben im Magnetfeld: fast lautlos.',2030,3,7],
 ['c','paste',4,'Graphen-Pad','Leitet Wärme besser als Metall: +25 %.',2032,3,8],
 ['c','c',9,'Graphen-Lamellen','Ultradünne Kühlrippen aus Graphen.',2034,4,12],
 ['c','c',10,'Mikrofluid im Chip','Kühlkanäle direkt im Silizium.',2040,5,16],
 // Strom
 ['p','p',1,'6-Pin-Anschluss','Bis 150 W.',2003,1,1],
 ['p','p',2,'2× 6-Pin','Bis 225 W.',2004,1,1],
 ['p','p',3,'6+8-Pin','Bis 300 W.',2007,1,1],
 ['p','p',4,'2× 8-Pin','Bis 375 W.',2009,2,2],
 ['p','p',5,'3× 8-Pin','Bis 525 W.',2014,2,3],
 ['p','p',6,'12V-2x6','Ein Stecker für bis zu 600 W.',2022,3,4],
 ['p','p',7,'2× 12V-2x6','Bis 1200 W für Monster-Karten.',2025,2,6],
 ['p','p',8,'48V-Stromschiene','Höhere Spannung, weniger Verlust: bis 2000 W.',2032,3,9],
 ['p','p',9,'Direkt-Netzteil-Bus','Die Karte hängt direkt am Netzteil: bis 3200 W.',2038,4,12],
 // Licht & Ausstattung
 ['x','rgb',1,'Einfarbige LED','Ein leuchtendes Logo.',2004,1,1],
 ['x','bp',1,'Metall-Backplate','Schützt die Platine und sieht edel aus.',2008,1,1],
 ['x','rgb',2,'RGB-Streifen','Leuchtstreifen in allen Farben.',2014,1,1],
 ['x','rgb',3,'ARGB adressierbar','Jede LED einzeln steuerbar, auch die Lüfter-Ringe.',2017,2,2],
 ['x','rgb',4,'Infinity-Mirror','Spiegel-Effekt mit endlosen Lichtringen.',2020,2,3],
 ['x','bp',2,'Flow-Through-Backplate','Luftschlitze: +5 % Kühlung.',2020,1,3],
 ['x','rgb',5,'LCD-Display','Ein kleiner Bildschirm zeigt Temperatur und Logo.',2022,2,4],
 ['x','bp',3,'Kohlefaser-Backplate','Leicht, stabil und edel.',2030,2,6],
 ['x','rgb',6,'Holo-Projektion','Das Logo schwebt als Hologramm über der Karte.',2035,4,10],
 // CPU-Architektur
 ['ca','ca',1,'Besserer Out-of-Order-Kern','Befehle werden geschickter umsortiert.',1999,2,1],
 ['ca','ca',2,'Lange Pipeline','Ermöglicht viel höhere Taktraten.',2001,2,1],
 ['ca','ca',3,'Breite Kerne','Mehr Befehle pro Takt: ein Riesensprung.',2006,5,2],
 ['ca','ca',4,'Integrierter Speicher-Controller','Der RAM wird direkt vom Prozessor angesteuert.',2008,3,2],
 ['ca','ca',5,'Ring-Bus','Schnelle Verbindung zwischen Kernen und Cache.',2011,3,3],
 ['ca','ca',6,'Neue Kern-Generation','Komplett neu entworfen: +50 % pro Takt.',2017,5,4],
 ['ca','ca',7,'Breitere Decoder','Mehr Befehle gleichzeitig dekodieren.',2020,3,5],
 ['ca','ca',8,'Kern-Redesign','Grössere Puffer und bessere Sprungvorhersage.',2024,4,6],
 ['ca','ca',9,'Rückseitige Stromversorgung','Mehr Platz für Signale im Chip.',2026,4,8],
 ['ca','ca',10,'KI-Sprungvorhersage','Ein kleines neuronales Netz rät Sprünge.',2029,3,9],
 ['ca','ca',11,'3D-gestapelte Kerne','Logik in mehreren Lagen übereinander.',2033,5,12],
 ['ca','ca',12,'Neuromorphe Einheiten','Recheneinheiten nach dem Vorbild des Gehirns.',2038,5,14],
 ['ca','ca',13,'Photonischer Kern-Bus','Kerne sprechen über Licht miteinander.',2043,5,16],
 // Befehlssätze
 ['ci','isa',1,'SSE','Mehrere Zahlen mit einem Befehl rechnen.',1999,1,1],
 ['ci','isa',2,'SSE2','Doppelte Genauigkeit für SSE.',2001,1,1],
 ['ci','isa',3,'64 Bit','Mehr als 4 GB Arbeitsspeicher: ein grosser Schritt.',2003,4,2],
 ['ci','isa',4,'SSE4','Schnellere Medienbearbeitung.',2007,1,1],
 ['ci','isa',5,'AVX','256-Bit-Vektoren.',2011,2,2],
 ['ci','isa',6,'AVX2','Ganzzahlen und FMA in 256 Bit.',2013,2,2],
 ['ci','isa',7,'AVX-512','512-Bit-Vektoren für Profis.',2017,3,3],
 ['ci','isa',8,'KI-Befehle','Matrix-Befehle für KI direkt im Kern.',2023,2,4],
 ['ci','isa',9,'AVX-1024','1024-Bit-Vektoren.',2030,3,7],
 ['ci','isa',10,'Quanten-Befehle','Steuerung von Quanten-Beschleunigern.',2040,4,12],
 // Kerne & Cache
 ['cc','smt',1,'Multithreading (SMT)','Jeder Kern bearbeitet 2 Threads: +25 % Multi-Core.',2002,2,1],
 ['cc','mc',1,'Dual-Core','Zwei Kerne auf einem Chip.',2005,3,1],
 ['cc','mc',2,'Quad-Core','Bis zu 4 Kerne.',2007,3,2],
 ['cc','mc',3,'6 Kerne','Bis zu 6 Kerne.',2010,2,2],
 ['cc','mc',4,'8 Kerne','Bis zu 8 Kerne.',2011,2,3],
 ['cc','chip',1,'Chiplet-CPU','Mehrere kleine Chips statt einem grossen: billiger bei vielen Kernen.',2017,4,3],
 ['cc','mc',5,'12 Kerne','Bis zu 12 Kerne.',2017,2,3],
 ['cc','mc',6,'16 Kerne','Bis zu 16 Kerne.',2019,2,4],
 ['cc','hyb',1,'Hybrid-Kerne','Zusätzliche sparsame Effizienz-Kerne.',2021,3,4],
 ['cc','vc',1,'3D-Cache','Ein Cache-Chip auf den Kernen: dreifacher L3.',2022,3,4],
 ['cc','mc',7,'24 Kerne','Bis zu 24 Kerne.',2022,3,4],
 ['cc','mc',8,'32 Kerne','Bis zu 32 Kerne.',2025,3,5],
 ['cc','mc',9,'48 Kerne','Bis zu 48 Kerne.',2028,3,6],
 ['cc','mc',10,'64 Kerne','Bis zu 64 Kerne.',2031,3,7],
 ['cc','mc',11,'96 Kerne','Bis zu 96 Kerne.',2035,4,9],
 ['cc','mc',12,'128 Kerne','Bis zu 128 Kerne.',2038,4,11],
 ['cc','mc',13,'192 Kerne','Bis zu 192 Kerne.',2042,4,13],
 ['cc','mc',14,'256 Kerne','Bis zu 256 Kerne.',2046,5,15],
 // Speicher & PCIe
 ['std','cmem',1,'DDR-Controller','Doppelte Datenrate.',2000,1,1],
 ['std','cmem',2,'DDR2-Controller','Schnellerer Arbeitsspeicher.',2004,2,1],
 ['std','pcie',1,'PCIe 1.0','Ersetzt AGP, doppelte Bandbreite.',2004,2,1],
 ['std','cmem',3,'DDR3-Controller','Weniger Strom, mehr Tempo.',2007,2,2],
 ['std','pcie',2,'PCIe 2.0','Doppelte Bandbreite.',2007,1,1],
 ['cm','ch',1,'Quad-Channel','Bis zu 4 Speicherkanäle.',2008,2,2],
 ['std','pcie',3,'PCIe 3.0','Doppelte Bandbreite.',2011,2,2],
 ['std','cmem',4,'DDR4-Controller','Grosser Sprung bei Tempo und Grösse.',2014,3,3],
 ['cm','ch',2,'Octa-Channel','Bis zu 8 Speicherkanäle.',2017,3,3],
 ['std','pcie',4,'PCIe 4.0','Doppelte Bandbreite.',2019,2,3],
 ['std','cmem',5,'DDR5-Controller','Doppelte Bandbreite.',2021,3,4],
 ['std','pcie',5,'PCIe 5.0','Doppelte Bandbreite.',2021,2,3],
 ['cm','ch',3,'12-Kanal','Bis zu 12 Speicherkanäle.',2025,3,5],
 ['std','pcie',6,'PCIe 6.0','Neue Signaltechnik PAM4.',2026,3,5],
 ['std','cmem',6,'DDR6-Controller','Doppelte Bandbreite.',2028,3,6],
 ['std','pcie',7,'PCIe 7.0','Doppelte Bandbreite.',2030,3,6],
 ['std','cmem',7,'DDR7-Controller','Doppelte Bandbreite.',2034,3,8],
 ['std','pcie',8,'PCIe 8.0','Doppelte Bandbreite.',2035,3,8],
 ['std','cmem',8,'Optischer RAM','Arbeitsspeicher mit Lichtverbindung.',2041,4,12],
 // Grafik & KI
 ['cg','igpu',1,'Basis-Grafik','Bild ohne Grafikkarte.',2010,2,2],
 ['cg','igpu',2,'Gaming-iGPU','Genug für einfache Spiele.',2018,3,3],
 ['cg','npu',1,'KI-Beschleuniger 10 TOPS','Erste NPU im Prozessor.',2023,2,3],
 ['cg','npu',2,'NPU 50 TOPS','Genug für lokale KI-Assistenten.',2025,2,4],
 ['cg','igpu',3,'Raytracing-iGPU','Raytracing ohne Grafikkarte.',2026,3,5],
 ['cg','npu',3,'NPU 200 TOPS','Grosse KI-Modelle lokal.',2029,3,6],
 ['cg','npu',4,'NPU 1000 TOPS','Rechenzentrum im Prozessor.',2035,4,9],
 // Gehäuse & Kühler
 ['cx','ihs',1,'Verlöteter Heatspreader','Indium statt Paste unter dem Deckel: +3 %.',2011,1,1],
 ['cx','box',2,'Turm-Kühler RGB','Ein leuchtender Box-Kühler.',2017,1,1],
 ['cx','ihs',2,'Flüssigmetall-Heatspreader','+5 % Dauerleistung.',2021,2,2],
 ['cx','box',3,'Mini-AIO im Karton','Eine kleine Wasserkühlung liegt bei.',2030,2,3],
 ['cx','ihs',3,'Diamant-Heatspreader','Bester Wärmeleiter der Welt: +9 %.',2033,3,6],
 // RAM
 ['rd','rd',2,'256-MB-Module','Doppelt so viele Bits pro Chip.',2000,1,1],
 ['rd','rd',3,'512-MB-Module','',2002,2,1],['rd','rd',4,'1-GB-Module','',2004,2,1],['rd','rd',5,'2-GB-Module','',2006,2,2],
 ['rd','rd',6,'4-GB-Module','',2008,3,2],['rd','rd',7,'8-GB-Module','',2011,3,3],['rd','rd',8,'16-GB-Module','',2014,3,3],
 ['rd','rd',9,'32-GB-Module','',2018,3,4],['rd','rd',10,'48-GB-Module','Nicht-binäre Chipgrössen.',2023,2,4],['rd','rd',11,'64-GB-Module','',2025,3,5],
 ['rd','rd',12,'128-GB-Module','Gestapelte DRAM-Chips.',2028,4,6],['rd','rd',13,'256-GB-Module','',2033,4,8],['rd','rd',14,'512-GB-Module','',2040,5,11],
 ['rx','rl',1,'Chip-Selektion','Nur die besten Chips: schärfere Timings möglich.',2005,1,1],
 ['rx','rx',1,'XMP-Profile','Übertaktung ab Werk, ein Klick im BIOS.',2007,2,1],
 ['rx','rx',2,'XMP 2.0','Stabilere Profile, noch höherer Takt.',2013,1,2],
 ['rx','rl',2,'Spitzen-Chips','Die schnellsten DRAM-Chips der Welt.',2016,2,2],
 ['rx','rx',3,'EXPO & XMP 3.0','+5 % über dem Standard-Maximum.',2022,2,3],
 ['rx','rx',4,'Takttreiber-Module (CUDIMM)','Ein Chip auf dem Modul stabilisiert den Takt: +12 %.',2024,3,4],
 ['rx','rx',5,'Optische Signale','Licht statt Kupfer zum Prozessor: +20 %.',2036,4,9],
 ['rh','rh',1,'Alu-Heatspreader','Kühlt und sieht gut aus.',2003,1,1],
 ['rh','rh',2,'Hoher Kühlkörper','Mehr Fläche für Übertakter.',2008,1,1],
 ['rh','rh',3,'RAM-Lüfter','Ein kleiner Lüfter über den Modulen.',2011,1,2],
 ['rh','rh',4,'RGB-Lichtleiste','Leuchtende RAM-Riegel.',2016,1,2],
 ['rh','rh',5,'Mini-Display','Ein kleines Display zeigt Takt und Temperatur.',2030,3,6],
 // SSD
 ['sn','ssd',1,'Flash-SSD','Speicher ohne bewegliche Teile: eine neue Produktlinie.',2007,4,2],
 ['sn','nand',2,'TLC-Zellen','3 Bit pro Zelle: billiger pro GB.',2010,2,2],
 ['sn','lay',1,'3D-NAND 24 Lagen','Zellen werden übereinander gestapelt.',2013,4,3],
 ['sn','lay',2,'48 Lagen','',2016,2,3],['sn','lay',3,'96 Lagen','',2018,2,4],
 ['sn','nand',3,'QLC-Zellen','4 Bit pro Zelle: riesige SSDs, weniger haltbar.',2018,3,3],
 ['sn','lay',4,'176 Lagen','',2020,3,4],['sn','lay',5,'232 Lagen','',2022,3,5],['sn','lay',6,'300 Lagen','',2025,3,6],
 ['sn','nand',4,'PLC-Zellen','5 Bit pro Zelle.',2027,3,6],
 ['sn','lay',7,'500 Lagen','',2028,4,7],['sn','lay',8,'1000 Lagen','',2032,4,9],['sn','lay',9,'2000 Lagen','',2038,5,12],
 ['sc','sata3',1,'SATA III','600 MB/s statt 300 MB/s.',2009,1,1],
 ['sc','sch',1,'8-Kanal-Controller','Doppelt so viele Flash-Kanäle.',2012,2,2],
 ['sc','nvme',1,'NVMe-Protokoll','SSDs direkt über PCIe: viel schneller als SATA.',2015,3,3],
 ['sc','hmb',1,'Host Memory Buffer','Günstige SSDs nutzen den RAM des PCs als Cache.',2016,1,2],
 ['sc','sch',2,'16-Kanal-Controller','Für extrem schnelle SSDs.',2026,3,6],
 ['sk','m2',1,'M.2-Formfaktor','Kaugummi-grosse SSDs direkt aufs Mainboard.',2013,2,2],
 ['sk','skc',1,'Kupfer-Label','Ein Kupferaufkleber verteilt die Wärme.',2014,1,1],
 ['sk','skc',2,'SSD-Kühlkörper','Verhindert Drosselung bei schnellen SSDs.',2019,1,2],
 ['sk','skc',3,'Aktive SSD-Kühlung','Kühlkörper mit Mini-Lüfter.',2021,2,3],
 // Mainboard
 ['mv','vrm',1,'6 Phasen','Mehr Spannungswandler, mehr Strom für die CPU.',2004,1,1],
 ['mv','mos',1,'DrMOS','Integrierte Leistungsstufen: 30 A pro Phase.',2009,2,1],
 ['mv','vrm',2,'8 Phasen','',2008,1,1],['mv','vrm',3,'12 Phasen','',2012,2,2],['mv','mos',2,'40-A-Leistungsstufen','',2013,2,2],
 ['mv','vrm',4,'16 Phasen','',2016,2,3],['mv','mos',3,'50-A-Leistungsstufen','',2016,2,2],['mv','mos',4,'60-A-Leistungsstufen','',2018,2,3],
 ['mv','vrm',5,'20 Phasen','',2020,2,3],['mv','mos',5,'70-A-Leistungsstufen','',2020,2,3],['mv','vrm',6,'24 Phasen','',2024,3,4],
 ['mv','mos',6,'90-A-Leistungsstufen','',2025,3,5],['mv','vrm',7,'30 Phasen','',2030,3,6],['mv','mos',7,'GaN-Leistungsstufen','110 A pro Phase dank Galliumnitrid.',2030,3,7],
 ['mv','mos',8,'SiC-Leistungsstufen','150 A pro Phase.',2037,4,9],
 ['mi','usb',1,'USB 2.0','40-mal schneller als USB 1.1.',2000,1,1],['mi','lan',1,'Gigabit-LAN','1 Gbit/s Netzwerk.',2003,1,1],
 ['mi','wifi',1,'WiFi 4','WLAN direkt auf dem Board.',2009,2,1],['mi','usb',2,'USB 3.0','5 Gbit/s.',2010,2,2],['mi','wifi',2,'WiFi 5','',2014,2,2],
 ['mi','usb',3,'USB 3.2','20 Gbit/s.',2017,2,2],['mi','lan',2,'2,5-Gbit-LAN','',2019,1,2],['mi','wifi',3,'WiFi 6','',2019,2,3],
 ['mi','usb',4,'USB4','40 Gbit/s mit Thunderbolt.',2021,2,3],['mi','lan',3,'10-Gbit-LAN','',2023,2,3],['mi','wifi',4,'WiFi 7','',2024,2,3],
 ['mi','wifi',5,'WiFi 8','',2028,3,5],['mi','usb',5,'USB5','80 Gbit/s.',2029,3,6],['mi','lan',4,'25-Gbit-LAN','',2030,3,5],
 ['mi','wifi',6,'WiFi 9','',2035,3,7],['mi','lan',5,'100-Gbit-LAN','',2040,4,8],
 ['mx','eatx',1,'E-ATX-Boards','Riesige Boards mit 8 RAM-Slots.',2008,1,2],['mx','aud',1,'HiFi-Audio','Besserer Soundchip mit eigenen Kondensatoren.',2008,1,1],
 ['mx','bios',1,'BIOS-Flashback & Debug-LEDs','Fehler finden ohne Profi.',2015,1,1],['mx','aud',2,'Studio-DAC','Audiophiler Klang direkt vom Board.',2016,2,2],
 ['mx','armor',1,'Stahl-PCIe-Slots','Halten schwere Grafikkarten.',2016,1,1],['mx','mrgb',1,'Board-RGB','Leuchtende Abdeckungen.',2016,1,1],
 ['mx','ioc',1,'Integrierte I/O-Blende','Schon vormontiert.',2017,1,1],['mx','mrgb',2,'ARGB-Anschlüsse','Steuert alle Lichter im PC.',2018,1,1],
 // Gehäuse
 ['ka','kside',1,'Acryl-Fenster','Ein Fenster im Seitenteil.',2002,1,1],['ka','kmat',1,'Alu-Gehäuse','Leichter und edler als Stahl.',2005,2,1],
 ['ka','kfront',1,'Lochblech-Front','Mehr Luft für die Lüfter.',2006,1,1],['ka','kside',2,'Glas-Seitenteil','Gehärtetes Glas zeigt die ganze Technik.',2015,2,2],
 ['ka','kfront',2,'Mesh-Front','Maximaler Luftstrom.',2016,1,2],['ka','kdual',1,'Dual-Chamber','Netzteil und Kabel in einer eigenen Kammer.',2020,2,3],
 ['ka','kmat',2,'Holzfront','Edler Wohnzimmer-Look.',2021,1,2],['ka','kmat',3,'Kohlefaser','Leicht und edel.',2030,3,6],
 ['ka','kside',3,'Display-Seitenteil','Das Seitenteil ist ein durchsichtiger Bildschirm.',2034,4,9],
 ['kk','kfan',1,'140-mm-Lüfter','Mehr Luft bei weniger Lärm.',2008,1,1],['kk','krad',1,'240-mm-Radiator-Halterung','Platz für Wasserkühlungen.',2010,1,1],
 ['kk','kfilt',1,'Magnetische Staubfilter','Weniger Staub, länger kühl.',2012,1,1],['kk','krad',2,'360-mm-Radiator-Halterung','',2014,1,2],
 ['kk','kfan',2,'180-mm-Lüfter','',2016,1,2],['kk','krad',3,'420-mm-Radiator-Halterung','',2022,2,3],['kk','kfan',3,'Magnetlager-Gehäuselüfter','Fast lautlos.',2030,3,6],
 ['kx','kcab',1,'Kabelmanagement','Kabel verschwinden hinter dem Mainboard.',2011,1,1],['kx','krgb',1,'RGB-Lüfter','',2016,1,1],
 ['kx','krgb',2,'ARGB-Hub','Alle Lichter synchron.',2018,1,1],['kx','kusbc',1,'USB-C vorne','',2018,1,1],
 ['kx','kvert',1,'Vertikale GPU-Halterung','Die Grafikkarte zeigt ihre Lüfter durchs Glas.',2019,1,2],['kx','kdisp',1,'Status-Display','Kleines Display vorne mit Temperaturen.',2024,2,3],
 // Netzteil
 ['pw','psw',2,'550 W','',2002,1,1],['pw','pse',1,'80 Plus','Mindestens 80 % Wirkungsgrad.',2004,1,1],['pw','psw',3,'750 W','',2005,1,1],
 ['pw','psw',4,'1000 W','',2008,2,1],['pw','pse',2,'80 Plus Bronze','85 %.',2008,1,1],['pw','pse',3,'80 Plus Silber','88 %.',2009,1,2],
 ['pw','pse',4,'80 Plus Gold','90 %.',2010,2,2],['pw','psw',5,'1300 W','',2011,2,2],['pw','pse',5,'80 Plus Platin','92 %.',2012,2,3],
 ['pw','psw',6,'1600 W','',2014,2,3],['pw','pse',6,'80 Plus Titan','94 %.',2014,2,3],['pw','psw',7,'2000 W','',2020,2,4],
 ['pw','psw',8,'2800 W','',2027,3,6],['pw','pse',7,'Diamant-Effizienz','96,5 %.',2028,3,7],['pw','psw',9,'4000 W','',2035,4,9],['pw','pse',8,'Supraleitende Spulen','98,5 %.',2040,5,12],
 ['pf','psm',1,'Teilmodular','Nur benötigte Kabel anstecken.',2008,1,1],['pf','psf',1,'SFX-Format','Kleine Netzteile für Mini-PCs.',2010,2,2],
 ['pf','psm',2,'Vollmodular','Alle Kabel abnehmbar.',2012,1,2],['pf','psz',1,'Zero-RPM-Lüfter','Lüfter steht bei wenig Last still.',2012,1,1],
 ['pf','psz',2,'Passive Netzteile','Ganz ohne Lüfter bis 700 W.',2016,2,3],['pf','psf',2,'SFX-L-Format','',2016,1,2],
 ['pf','psd',1,'Digitale Steuerung','Präzisere Spannungen.',2016,2,2],['pf','psa',1,'ATX 3.0 & 12V-2x6','Für moderne Grafikkarten.',2022,2,3],
 ['pf','psg',1,'GaN-Transistoren','Kleiner und effizienter.',2030,3,6],
 // Fertig-PC
 ['pb','pcm',1,'Fliessband-Montage','Zusammenbau 30 % günstiger.',2000,2,1],['pb','pcs',1,'Vor-Ort-Service','5 Jahre Garantie möglich.',2005,1,1],
 ['pb','pcm',2,'Kabel-Profis','Showroom-Verkabelung möglich.',2010,2,2],['pb','pcl',1,'Custom-Wasserkühlung','Eigene Wasserkreisläufe für Top-PCs.',2016,3,3],
 ['pb','pcr',1,'RGB-Synchronisation','Alle Lichter im PC leuchten im Takt: Kunden lieben es.',2018,1,2],['pb','pcm',3,'Roboter-Montage','Zusammenbau 60 % günstiger.',2025,4,6]
].map((r,i)=>({id:'r'+i,cat:r[0],k:r[1],v:r[2],name:r[3],desc:r[4],year:r[5],mo:r[6],sci:r[7]}));
RL.forEach(r=>{r.req=RL.filter(q=>q.k===r.k&&q.v<r.v).sort((a,b)=>b.v-a.v)[0]||null;r.group=CATS.find(c=>c[0]===r.cat)[3]});
const TECH0={n:0,m:0,a:0,c:1,p:0,paste:1,fan3:0,ft:1,bp:0,rgb:0,ca:0,isa:0,mc:0,smt:0,chip:0,hyb:0,vc:0,cmem:0,ch:0,pcie:0,igpu:0,npu:0,ihs:0,box:1,
 kside:0,kmat:0,kfront:0,kdual:0,kfan:0,krad:0,kfilt:0,kcab:0,kusbc:0,kvert:0,krgb:0,kdisp:0,psw:1,pse:0,psm:0,psf:0,psz:0,psd:0,psa:0,psg:0,pcm:0,pcs:0,pcl:0,pcr:0,
 rd:1,rx:0,rl:0,rh:0,ssd:0,nand:1,lay:0,sata3:0,sch:0,hmb:0,nvme:0,m2:0,skc:0,vrm:0,mos:0,usb:0,lan:0,wifi:0,eatx:0,aud:0,armor:0,bios:0,mrgb:0,ioc:0};
const lvlAt=(k,Y)=>RL.filter(r=>r.k===k&&r.year<=Y).reduce((a,r)=>Math.max(a,r.v),TECH0[k]||0);

// ---- 3D-Helfer (isometrisch, für CPU/SSD/Mainboard) ----
function iso(cx,cy,s,W,H){const P=(x,y,z)=>[cx+((x-W/2)-(y-H/2))*0.866*s,cy+((x-W/2)+(y-H/2))*0.5*s-z*s];
 const pt=(x,y,z)=>{const p=P(x,y,z);return p[0].toFixed(1)+' '+p[1].toFixed(1)};
 const poly=(a,fill,ex='')=>`<path d="M${a.map(q=>pt(q[0],q[1],q[2])).join(' L')}Z" fill="${fill}" ${ex}/>`;
 const box=(x,y,w,h,z0,z1,top,s1,s2,ex='')=>poly([[x,y+h,z0],[x+w,y+h,z0],[x+w,y+h,z1],[x,y+h,z1]],s1||shade0(top,0.55))+poly([[x+w,y,z0],[x+w,y+h,z0],[x+w,y+h,z1],[x+w,y,z1]],s2||shade0(top,0.72))+poly([[x,y,z1],[x+w,y,z1],[x+w,y+h,z1],[x,y+h,z1]],top,ex);
 const txt=(x,y,z,k,lines,fill,anchor='start')=>{const o=P(x,y,z);return `<g transform="matrix(${(0.866*s*k).toFixed(3)} ${(0.5*s*k).toFixed(3)} ${(-0.866*s*k).toFixed(3)} ${(0.5*s*k).toFixed(3)} ${o[0].toFixed(1)} ${o[1].toFixed(1)})" font-family="Chakra Petch,sans-serif" fill="${fill}" text-anchor="${anchor}">`+lines.map(([t,yy,fz,fw])=>`<text x="0" y="${yy}" font-size="${fz}" font-weight="${fw||600}">${t}</text>`).join('')+`</g>`};
 return{P,pt,poly,box,txt}}
const shade0=(c,f)=>c.startsWith('#')&&c.length===7?shade(c,f):'#222';

// ---- Zeit & Geld ----
const yrs=()=>S.t/12,curYear=()=>1998+Math.floor(S.t/12);
const isDone=r=>(S.tech[r.k]||0)>=r.v;
const busySci=()=>S.proj.reduce((a,p)=>a+p.sci,0),freeSci=()=>S.eng-busySci();
const wageMult=()=>1.03**yrs();
const sciFee=()=>Math.round(3000*wageMult()/100)*100;
const resCost=r=>Math.round(r.sci*r.mo*1500*wageMult()/100)*100;
const maxProj=()=>LABS[S.office]||1;
const dispo=()=>Math.round(Math.max(15000*1.06**yrs(),1.5*(S.revAvg||0))/1000)*1000;
const loanMax=()=>Math.round(Math.max(20000,2*(S.revAvg||0))/1000)*1000;
const canPay=c=>S.money-c>=-dispo();
const evOn=k=>S.ev.some(e=>e.k===k);
const yieldOf=n=>n==null?0.97:Math.min(0.95,0.55+0.04*(S.age[n]||0));
const vis=()=>(0.2+S.rep/90)*(1+0.12*Math.sqrt(S.mkt));
const noiseLbl=n=>n<32?'leise':n<42?'mittel':'laut';

// ---- Produkttypen (werden in gpu.js und cpu.js gefüllt) ----
const TYPES={};
const market=t=>{const T=TYPES[t],y=yrs();let m=T.mFn?T.mFn(y):T.mBase*T.mGrow**y;if(!m)return 0;
 if(t==='gpu'){if(evOn('crypto'))m*=2.2;if(evOn('crash'))m*=0.6}
 if(S.t>=300)m*=t==='gpu'?1.3:1.15;return m};
const refPrice=t=>{const T=TYPES[t];return T.refFn?T.refFn():T.pBase*T.pGrow**yrs()};
const _ep={};const eraPerf=t=>{const k=S.t+'|'+S.comps.reduce((a,c)=>a+c.gen,0);if(_ep[t]&&_ep[t].k===k)return _ep[t].v;const T=TYPES[t],v=T.spec(T.comp()).perf;_ep[t]={k,v};return v};
const value=(t,pf,pr)=>(pf/eraPerf(t))**1.4/(pr/refPrice(t))**2.2;
const qMax=t=>Math.max(500,nice(market(t)*0.6));
const qFrom=(t,i)=>rq(10*(qMax(t)/10)**(i/100));
const qIdx=(t,q)=>clamp(Math.round(100*Math.log(Math.max(10,q)/10)/Math.log(qMax(t)/10)),0,100);
const prodsOf=t=>S.prods.filter(p=>(p.type||'gpu')===t);
const cardsOf=c=>c.cards||(c.card?[c.card]:[]);
function review(t,d,price){const T=TYPES[t],sp=T.spec(d),v=value(t,sp.perf,price)*sp.appeal;
 const best=Math.max(0.01,...S.comps.filter(c=>c.type===t).flatMap(cardsOf).map(k=>value(t,T.spec(k).perf*k.q,k.price)));
 let sc=55+30*Math.log2(v/best)+8*Math.log2(sp.perf/eraPerf(t))+(sp.penalty||0);
 return clamp(Math.round(sc),5,99)}

// ---- Nachrichten ----
function dateStr(){const M=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];return M[S.t%12]+' '+(1998+Math.floor(S.t/12))}
function log(x,k='',cat=''){if(cat&&SET['ap'+cat]&&speed)pendingPause=x;S.log.unshift({x,k,d:dateStr()});S.log.length=Math.min(S.log.length,10)}

// ---- Konkurrenz ----
const TIERN=['Lite','','Ultra'];
function release(c){const T=TYPES[c.type];c.gen++;const base=0.9+Math.random()*0.25+share(c.type)*0.45,nm=c.pre+' '+(T.compName?T.compName(c):c.gen*100);
 c.cards=[0,1,2].map(tier=>{const d=T.comp(c,tier),q=base*(0.97+Math.random()*0.06);return{...d,q,tier,name:(nm+' '+TIERN[tier]).trim(),price:Math.max(5,Math.round(T.spec(d).cost*T.markup*q*[0.92,1,1.3][tier]))}});
 c.card=c.cards[1];c.next=S.t+18+Math.floor(Math.random()*12);
 if(S.t>0)log(`${c.name} bringt die ${nm}-Serie heraus: 3 Modelle von ${chf(c.cards[0].price)} bis ${chf(c.cards[2].price)}.`,'','Comp')}
const EVENTS=[
 ()=>{S.ev.push({k:'crypto',until:S.t+6});log('Krypto-Boom! Miner kaufen alle Grafikkarten: Nachfrage ×2,2 für 6 Monate.','good','Event')},
 ()=>{S.ev.push({k:'short',until:S.t+6});log('Chip-Knappheit! Chips und Speicher 50 % teurer für 6 Monate.','bad','Event')},
 ()=>{S.rep=Math.min(100,S.rep+6);log('Ein Tech-Youtuber lobt deine Firma. Ruf +6.','good','Event')},
 ()=>{if(!S.prods.length)return;S.rep=Math.max(0,S.rep-8);log('Treiber-Bug! Abstürze in Spielen. Ruf −8.','bad','Event')},
 ()=>{if(!prodsOf('cpu').length)return;S.rep=Math.max(0,S.rep-6);log('Sicherheitslücke in deinen CPUs entdeckt! Ruf −6.','bad','Event')}];

// ---- Verkauf ----
// Kundengruppen: nicht alle kaufen das Beste. bud = Schmerzgrenze relativ zum üblichen Preis
const SEGS=[{n:'Preisbewusste',sh:0.45,bud:0.75,pe:0.9,pr:3.2},{n:'Mittelklasse',sh:0.4,bud:1.5,pe:1.4,pr:2.2},{n:'Enthusiasten',sh:0.15,bud:4.5,pe:2.4,pr:1.1}];
const segU=(sg,pf,pr,era,ref)=>{let u=(Math.max(pf,1e-6)/era)**sg.pe/(pr/ref)**sg.pr;const b=sg.bud*ref;if(pr>b)u*=Math.exp(-4*(pr/b-1));return u};
function sell(t){const T=TYPES[t],size=market(t),v=vis(),items=[];if(!size)return{rev:0,units:{},seg:[]};const era=eraPerf(t),ref=refPrice(t);
 S.comps.forEach(c=>{if(c.type===t)cardsOf(c).forEach(k=>items.push({who:c.name,pf:T.spec(k).perf*k.q,pr:k.price,m:1}))});
 prodsOf(t).forEach(p=>{if(p.dev>0)return;const sp=T.spec(p);items.push({who:'Du',p,pf:sp.perf,pr:p.price,m:v*sp.appeal*(sp.hot||sp.bad?0.6:1)})});
 items.forEach(it=>{it.n=0;it.sg=[0,0,0]});
 SEGS.forEach((sg,j)=>{const us=items.map(it=>segU(sg,it.pf,it.pr,era,ref)*it.m),tot=1+us.reduce((a,b)=>a+b,0);items.forEach((it,i)=>{const n=size*sg.sh*us[i]/tot;it.n+=n;it.sg[j]+=n})});
 const units={};let rev=0;
 items.forEach(it=>{let n=Math.round(it.n);if(it.p)it.p.seg=it.sg.map(x=>Math.round(x));
  if(it.p){const p=it.p,sold=Math.min(n,p.stock);if(n>sold&&p.stock>0)log(`${T.art2} ${p.name} ist ausverkauft!`+' Du kannst nachproduzieren.','bad','Sold');
   p.stock-=sold;p.lastSold=sold;p.miss=n-sold;p.sold+=sold;rev+=sold*p.price;n=sold}
  units[it.who]=(units[it.who]||0)+n});
 return{rev,units}}

// ---- Ziele ----
const share=t=>{const u=S.last&&S.last.units&&S.last.units[t];if(!u)return 0;const tot=Object.values(u).reduce((a,b)=>a+b,0);return tot?(u.Du||0)/tot:0};
const GOALS=[
 ['first','Erste eigene Grafikkarte verkauft',()=>prodsOf('gpu').some(p=>p.sold>0)],
 ['m1','1 Mio. CHF Kapital',()=>S.money>=1e6],
 ['cpu1','Erste eigene CPU verkauft',()=>prodsOf('cpu').some(p=>p.sold>0)],
 ['g25','25 % Marktanteil bei Grafikkarten',()=>share('gpu')>=0.25],
 ['c25','25 % Marktanteil bei CPUs',()=>share('cpu')>=0.25],
 ['m100','100 Mio. CHF Kapital',()=>S.money>=1e8],
 ['g50','Grafikkarten-Marktführer (50 %)',()=>share('gpu')>=0.5],
 ['c50','CPU-Marktführer (50 %)',()=>share('cpu')>=0.5],
 ['b1','1 Mrd. CHF Kapital',()=>S.money>=1e9],
 ['ram1','Ersten RAM verkauft',()=>prodsOf('ram').some(p=>p.sold>0)],
 ['mb1','Erstes Mainboard verkauft',()=>prodsOf('mb').some(p=>p.sold>0)],
 ['ssd1','Erste SSD verkauft',()=>prodsOf('ssd').some(p=>p.sold>0)],
 ['pc1','Ersten Fertig-PC verkauft',()=>prodsOf('pc').some(p=>p.sold>0)],
 ['pc25','25 % Marktanteil bei Fertig-PCs',()=>share('pc')>=0.25],
 ['allm','In allen 8 Märkten über 25 %',()=>Object.keys(TYPES).every(t=>!market(t)||share(t)>=0.25)],
 ['all','Alles erforscht',()=>RL.every(isDone)],
 ['b100','100 Mrd. CHF Kapital',()=>S.money>=1e11]];

// ---- Ein Monat vergeht ----
function month(){if(S.over)return;S.t++;
 S.age=S.age.map(a=>a+1);
 S.proj.forEach(p=>{p.left--;if(p.left<=0){const r=RL.find(x=>x.id===p.id);S.tech[r.k]=Math.max(S.tech[r.k]||0,r.v);if(r.k==='n')S.age[r.v]=0;log(`Forschung fertig: ${r.name}! ${p.sci} Wissenschaftler ${p.sci===1?'ist':'sind'} wieder frei.`,'good','Res')}});
 S.proj=S.proj.filter(p=>p.left>0);
 S.prods.forEach(p=>{const T=TYPES[p.type||'gpu'];
  if(p.inc){p.stock+=p.inc;p.inc=0}
  if(p.dev>0){p.dev--;if(p.dev===0){p.stock+=Math.floor(p.firstQty*yieldOf(p.n));p.review=review(p.type,p,p.price);S.rep+=(p.review-S.rep)*0.3;
   log(`${T.art2} ${p.name} ist fertig entwickelt und im Handel! Die Presse gibt ${p.review}/100.`,p.review>=60?'good':p.review<40?'bad':'','Dev')}}});
 const wage=(Math.max(0,S.eng-1)*2500+S.mkt*2200)*wageMult(),rent=OFF[S.office].rent,int=S.debt*0.02+(S.money<0?-S.money*0.03:0);
 S.ev.forEach(e=>{if(e.until===S.t&&e.k==='crypto'){S.ev.push({k:'crash',until:S.t+5});log('Krypto-Crash! Gebrauchte Mining-Karten fluten den Markt. Nachfrage −40 %.','bad','Event')}});
 S.ev=S.ev.filter(e=>e.until>S.t);
 if(S.t>6&&Math.random()<0.035)EVENTS[Math.floor(Math.random()*EVENTS.length)]();
 if(S.t===300)log('KI-Boom! Rechenzentren wollen Rechenleistung. Nachfrage dauerhaft höher.','good','Event');
 S.comps.forEach(c=>{const T=TYPES[c.type],sh=share(c.type);if(sh>0.35&&c.next>S.t+8){c.next=S.t+4+Math.floor(Math.random()*5);log(`${c.name} reagiert auf deinen Erfolg und beschleunigt das nächste Modell.`,'bad','Comp')}
  if(S.t>=c.next)release(c);else cardsOf(c).forEach(k=>{k.price=Math.max(Math.round(T.spec(k).cost*1.2),Math.round(k.price*(sh>0.35?0.97:0.985)))})});
 const units={},revT={};let rev=0;Object.keys(TYPES).forEach(t=>{const r=sell(t);units[t]=r.units;revT[t]=r.rev;rev+=r.rev});
 const cost=wage+rent+int,pre=rev-cost-S.spend,tax=pre>0?pre*0.25:0;
 S.money+=rev-cost-tax;S.taxLast=tax;S.rep+=(10-S.rep)*0.01;
 S.last={rev,revT,run:cost,prod:S.spend,units,tax};S.spend=0;S.revAvg=(S.revAvg||0)*0.8+rev*0.2;
 GOALS.forEach(([id,nm,ok])=>{if(!S.goals.includes(id)&&ok()){S.goals.push(id);log(`Ziel erreicht: ${nm}!`,'good','Event')}});
 if(S.money<-dispo()*1.5){S.over=true;modal('Bankrott','Deine Firma ist pleite. '+dateStr()+' war Schluss.',[['Neues Spiel','reset']])}
 save();if(pendingPause){pendingPause='';setSpeed(0);log('Automatisch pausiert (siehe Einstellungen).')}render(false)}

// ---- Speichern ----
function save(force){if(!SET.autosave&&!force)return;try{localStorage.setItem(SAVE,JSON.stringify(S))}catch(e){}}
function load(){try{const j=localStorage.getItem(SAVE);if(j)return JSON.parse(j)}catch(e){}return null}
