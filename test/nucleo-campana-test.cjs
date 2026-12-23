// Reglas esenciales y campaña: premios, llaves, derrota y planta alta cerrada.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
let seed=37;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const rules=['rules3.js','rules4.js','decor-runtime.js','layout-rules.js','decor-rules.js','rules5.js','campaign-rules.js','ux-rules.js','nucleo-rules.js','lab.js','agarre-rules.js'];
const source='const NDALayout='+read('layout-v11.json')+';\n'+read('stair-layout.js')+'\n'+read('placement-layout.js')+'\n'+read('logic2.js').replace('/*LAYOUT_RUNTIME*/',read('layout-runtime.js'))+'\n'+rules.map(read).join('\n');
const a=new Function('module',source+';return {newItem,dropItem,interact,standDist,d2,walkableT,tileAt,ROOM_CENTER,newWorld,step,campResult,CAMP_INITIAL,CAMP_PRIZE,campComplement,campRoomOpen,CFG,roomAt,LAYOUT_ROOMS,SURFACES};')({exports:{}});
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
// ---------- evidencias que una persona puede notar ----------
const idle={mx:0,my:0,press:new Set()},run=(w,sec,each)=>{for(let t=0;t<sec;t+=.1){w.g.huntReady=1e9;w.invs[0].san=100;each&&each();a.step(w,.1,{...idle,press:new Set()});w.events.length=0;}};
const night=ghost=>{const w=a.newWorld({role:'inv',nInv:1,ghost,night:600,diff:'normal',equip:'normal',reglas:'esencial'}),i=w.invs[0],c=w.cold[w.g.home.f][w.g.home.r];Object.assign(i,{f:w.g.home.f,x:c.x,y:c.y,flash:true});return{w,i};};
const give=(w,i,kind,s=0)=>{const it=a.newItem(kind,i);it.holder=i;i.slots[s]=it;w.items.push(it);return it;};
// el termómetro baja de cero caminando, sin quedarse quieto
{const{w,i}=night('aparecido');give(w,i,'termo');const x0=i.x;let k=0;run(w,8,()=>{i.x=x0+Math.sin(k++*.25)*.9;});assert(w.obs.BC,'el termómetro debe leer bajo cero al caminar');}
// el EMF avisa guardado en otra ranura
{const{w,i}=night('aparecido');const it=give(w,i,'emf',2);i.hand=0;run(w,1,()=>w.emfSrc.push({f:i.f,x:i.x,y:i.y,lvl:5,until:w.t+1}));assert.equal(it.emfLvl,5);assert(w.obs.LU);}
// el medidor de gas se queda marcado: rojo con azufre, amarillo sin él
for(const[ghost,red]of[['bruja',true],['aparecido',false]]){const{w,i}=night(ghost);const it=give(w,i,'gases');a.dropItem(w,i,0);run(w,6,()=>Object.assign(w.g,{f:it.f,x:it.x+.5,y:it.y}));run(w,60);assert.equal(w.t<it.redUntil,red);assert.equal(w.t<(it.yellowUntil||0),!red);}

// ---------- agarrar lo que se apunta ----------
{const{w,i}=night('aparecido');w.items=[];const cerca=a.newItem('te',i),lejos=a.newItem('rosario',i);let q=null;for(let t=0;t<6.28&&!q;t+=.1){const p={x:i.x+Math.cos(t)*1.8,y:i.y+Math.sin(t)*1.8};if([.5,1].every(s=>a.walkableT(a.tileAt(i.f,i.x+(p.x-i.x)*s,i.y+(p.y-i.y)*s))))q=p;}
 Object.assign(cerca,{x:i.x+.2,y:i.y});Object.assign(lejos,q);w.items.push(cerca,lejos);i.grabId=lejos.id;assert.equal(a.interact(w,i),'tomar');assert(i.slots.includes(lejos)&&!cerca.holder,'se toma el que apuntas, no el más cercano');
 lejos.holder=null;i.slots.fill(null);Object.assign(lejos,{x:i.x+5,y:i.y});i.grabId=lejos.id;a.interact(w,i);assert(!lejos.holder,'no se agarra desde lejos');}
// todo lo que la casa reparte se alcanza de pie desde el piso
for(let k=0;k<30;k++){const w=world({nInv:1+k%4,reglas:k%2?'completas':'esencial'});for(const it of w.items)if(!it.holder&&!(it.f===0&&it.y>=39))assert(a.standDist(it.f,it.x,it.y)<=1.05,'fuera de alcance: '+it.kind);}
console.log('Reglas esenciales, premios por cuarto, llaves, derrota y planta alta cerrada: correctos.');
