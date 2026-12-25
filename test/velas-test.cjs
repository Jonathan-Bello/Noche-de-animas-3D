// Velas de los corredores: lugares válidos, dan luz, el ánima las apaga al pasar y se vuelven a prender con E.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
let seed=41;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const rules=['rules3.js','rules4.js','decor-runtime.js','layout-rules.js','decor-rules.js','rules5.js','campaign-rules.js','ux-rules.js','nucleo-rules.js','lab.js','agarre-rules.js','pruebas-rules.js','ruptura-rules.js','velas-rules.js'];
const source='const NDALayout='+read('layout-v11.json')+';\n'+read('stair-layout.js')+'\n'+read('placement-layout.js')+'\n'+read('logic2.js').replace('/*LAYOUT_RUNTIME*/',read('layout-runtime.js'))+'\n'+rules.map(read).join('\n');
const a=new Function('module',source+';return {VELAS,CFG,newWorld,interact,velaTick,velaMuroCerca,litAt,walkableT,tileAt,T};')({exports:{}});
const w=a.newWorld({role:'bots',nInv:1,ghost:'pena',night:600,diff:'normal',equip:'normal'});

// lugares: hay en las dos plantas, colgadas de un muro y con piso libre delante
assert(a.VELAS.filter(v=>v.f===0).length>=8&&a.VELAS.filter(v=>v.f===1).length>=6);
for(const v of a.VELAS){assert.equal(a.tileAt(v.f,v.x-v.nx*.5,v.y-v.ny*.5),a.T.WALL,'vela '+v.id+' sin muro');assert(a.walkableT(a.tileAt(v.f,v.x+v.nx*1.1,v.y+v.ny*1.1)),'vela '+v.id+' tapada');}
assert.equal(w.velas.length,a.VELAS.length);assert(w.velas.every(Boolean));

// alumbran sin depender de los focos
const v=a.VELAS.find(q=>q.f===0),i=w.invs[0];w.items.length=0;w.lights.forEach(l=>l.fill(0));
Object.assign(i,{f:v.f,x:v.x+v.nx*1.1,y:v.y+v.ny*1.1,face:Math.atan2(-v.ny,-v.nx),hidden:-1});
const otras=a.VELAS.map((q,k)=>k!==v.id?0:1);w.velas=otras.slice();assert(a.litAt(w,i));w.velas[v.id]=0;assert(!a.litAt(w,i));

// el ánima las apaga solo de noche y de cerca
w.velas=w.velas.map(()=>1);w.phase='night';Object.assign(w.g,{f:v.f,x:v.x+v.nx,y:v.y+v.ny,state:'libre'});w.events.length=0;a.velaTick(w);
assert.equal(w.velas[v.id],0);assert(w.velas.filter(q=>!q).length<=2);assert(w.events.some(e=>e.type==='velaOff'&&e.k===v.id));

// se prende con E, mirándola
i.face+=Math.PI;assert.equal(a.velaMuroCerca(w,i),-1);i.face-=Math.PI;assert.equal(a.velaMuroCerca(w,i),v.id);
assert.equal(a.interact(w,i),'vela');assert.equal(w.velas[v.id],1);
console.log('velas ok',a.VELAS.length);
