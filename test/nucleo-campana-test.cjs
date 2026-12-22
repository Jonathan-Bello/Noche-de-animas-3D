// Reglas esenciales y campaña: premios, llaves, derrota y planta alta cerrada.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
let seed=37;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const rules=['rules3.js','rules4.js','decor-runtime.js','layout-rules.js','decor-rules.js','rules5.js','campaign-rules.js','ux-rules.js','nucleo-rules.js'];
const source='const NDALayout='+read('layout-v11.json')+';\n'+read('stair-layout.js')+'\n'+read('placement-layout.js')+'\n'+read('logic2.js').replace('/*LAYOUT_RUNTIME*/',read('layout-runtime.js'))+'\n'+rules.map(read).join('\n');
const a=new Function('module',source+';return {newWorld,step,campResult,CAMP_INITIAL,CAMP_PRIZE,campComplement,campRoomOpen,CFG,roomAt,LAYOUT_ROOMS,SURFACES};')({exports:{}});
const world=o=>a.newWorld({role:'bots',nInv:2,ghost:'pena',night:600,diff:'normal',equip:'normal',...o});
const camp=open=>({ghost:'pena',open,last:null,prev:null});
const count=(w,k)=>w.items.filter(i=>i.kind===k).length;

// esenciales: sin dinero, objetivos, fotos ni objeto maldito; «completas» conserva los números de la v1.8
const core=world({}),full=world({reglas:'completas'});
assert(core.core&&!core.obj.length&&!count(core,'fotocam')&&count(core,'te')===3);
assert(!full.core&&full.obj.length>0);
assert.strictEqual(a.CFG.soloThr,10,'completas restaura los números de la v1.8');

// en solitario las cacerías empiezan más tarde, y la mesa siguiente no hereda esos números
world({nInv:1});assert.strictEqual(a.CFG.huntFirst,200);world({nInv:3});assert.strictEqual(a.CFG.huntFirst,150);

// cada cuarto destapado agrega lo que promete, y nada queda tras una puerta tapiada
const base=world({camp:camp(a.CAMP_INITIAL.slice())}),more=world({camp:camp([...a.CAMP_INITIAL,'B05'])});
assert.strictEqual(count(more,'ruda')-count(base,'ruda'),a.CAMP_PRIZE.B05.ruda);
// el premio queda encima del mueble, no en el piso debajo de él
const lr=a.LAYOUT_ROOMS.get('B02');assert(a.SURFACES[lr.f][lr.r].length);
for(let k=0;k<8;k++){const te=world({camp:camp([...a.CAMP_INITIAL,'B02'])}).items.filter(i=>i.kind==='te'&&i.f===lr.f&&a.roomAt(i.f,i.x,i.y)===lr.r);assert(te.length);for(const i of te)assert(i.h>0,'premio en el piso');}
for(const w of [base,more])for(const i of w.items)if(!i.holder)assert(a.campRoomOpen(w.camp.open,i.f,a.roomAt(i.f,i.x,i.y)),'objeto en cuarto tapiado: '+i.kind);

// llaves por ánima liberada, y derrota a la tercera noche seguida sin liberar
const C=()=>({size:3,pool:['cucuy','nahual'],active:'pena',freed:[],night:1,keys:0,open:a.CAMP_INITIAL.slice(),last:null,prev:null,homes:[],done:false});
const r=(c,freed)=>a.campResult(c,{id:c.active,freed,home:'B02',t:1});
let c=C();r(c,false);r(c,false);assert(!c.lost&&c.active==='pena');r(c,true);assert(c.fails===0&&c.keys===3&&c.active==='cucuy');
r(c,true);r(c,true);assert(c.done&&!c.lost&&c.freed.length===3);
c=C();r(c,false);r(c,false);r(c,false);assert(c.lost&&c.done);

// con la planta alta cerrada nadie queda arriba
const w=world({camp:camp(a.CAMP_INITIAL.slice())});
for(let k=0;k<1500&&!w.over;k++){if(k%300===5)w.g.f=1;a.step(w,.1,{mx:0,my:0,press:new Set()});for(const e of [w.g,...w.invs])assert(e.f===0,'alguien quedó arriba');}
console.log('Reglas esenciales, premios por cuarto, llaves, derrota y planta alta cerrada: correctos.');
