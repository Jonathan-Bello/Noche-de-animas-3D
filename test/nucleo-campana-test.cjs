// Reglas esenciales y campaña: premios, llaves, derrota y planta alta cerrada.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
let seed=37;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const rules=['rules3.js','rules4.js','decor-runtime.js','layout-rules.js','decor-rules.js','rules5.js','campaign-rules.js','ux-rules.js','nucleo-rules.js','lab.js','agarre-rules.js','pruebas-rules.js','ruptura-rules.js','velas-rules.js'];
const source='const NDALayout='+read('layout-v11.json')+';\n'+read('stair-layout.js')+'\n'+read('placement-layout.js')+'\n'+read('logic2.js').replace('/*LAYOUT_RUNTIME*/',read('layout-runtime.js'))+'\n'+rules.map(read).join('\n');
const a=new Function('module',source+';return {los,GHOSTS,puertasDe,HOME_CHOICES,ghostEvent,trailTick,newItem,dropItem,interact,standDist,d2,walkableT,tileAt,ROOM_CENTER,newWorld,step,campResult,CAMP_INITIAL,CAMP_PRIZE,campComplement,campRoomOpen,ruptMax,ruptEmpuja,ruptEnd,FL,W,collides,roomOf,CFG,roomAt,LAYOUT_ROOMS,SURFACES};')({exports:{}});
const world=o=>a.newWorld({role:'bots',nInv:2,ghost:'pena',night:600,diff:'normal',equip:'normal',...o});
const camp=open=>({ghost:'pena',open,last:null,prev:null});
const count=(w,k)=>w.items.filter(i=>i.kind===k).length;

// esenciales: sin dinero, objetivos, fotos ni objeto maldito; «completas» conserva los números de la v1.8
const core=world({}),full=world({reglas:'completas'});
assert(core.core&&!core.obj.length&&!count(core,'fotocam')&&count(core,'te')===3);
assert(!full.core&&full.obj.length>0);
assert.strictEqual(a.CFG.soloThr,10,'completas restaura los números de la v1.8');

// en solitario las cacerías empiezan más tarde, y la mesa siguiente no hereda esos números
{const s1=world({nInv:1,night:600});assert.strictEqual(a.CFG.huntFirst,260);assert.strictEqual(s1.opt.night,780);const s2=world({nInv:2,night:600});assert.strictEqual(a.CFG.huntFirst,150);assert.strictEqual(s2.opt.night,600);
 const s3=world({nInv:3,night:600});assert.strictEqual(a.CFG.huntFirst,130);assert.strictEqual(s3.opt.night,510);
 // cada cuarto destapado alarga la noche
 const c0=world({nInv:2,night:600,camp:camp(a.CAMP_INITIAL.slice())}),c1=world({nInv:2,night:600,camp:camp([...a.CAMP_INITIAL,'B02','B05'])});assert.strictEqual(c1.opt.night-c0.opt.night,28);}
// el ánima no se queda parada en la escalera de servicio cerrada, ni nadie más de 55 s en silencio adentro
{const w=world({nInv:2,camp:camp(a.CAMP_INITIAL.slice())});for(let k=0;k<3000&&!w.over;k++){a.step(w,.1,{mx:0,my:0,press:new Set()});w.events.length=0;const g=w.g;assert(!w.camp.gS.has(g.f*a.FL+(g.y|0)*a.W+(g.x|0)),'ánima en zona tapiada');assert(w.calma.t<55);}}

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
const idle={mx:0,my:0,press:new Set()},run=(w,sec,each,inp)=>{for(let t=0;t<sec;t+=.1){w.g.huntReady=1e9;w.invs[0].san=100;each&&each();a.step(w,.1,{...idle,...inp,press:new Set()});w.events.length=0;}};
const night=ghost=>{const w=a.newWorld({role:'inv',nInv:1,ghost,night:600,diff:'normal',equip:'normal',reglas:'esencial'}),i=w.invs[0],c=w.cold[w.g.home.f][w.g.home.r];Object.assign(i,{f:w.g.home.f,x:c.x,y:c.y,flash:true});return{w,i};};
const give=(w,i,kind,s=0)=>{const it=a.newItem(kind,i);it.holder=i;i.slots[s]=it;w.items.push(it);return it;};
// toda la casa empieza a la misma temperatura; el termómetro solo mide mientras se mantiene, también caminando
{const{w,i}=night('aparecido');assert(w.temp.every(f=>f.every(v=>v===18)),'la casa empieza pareja');give(w,i,'termo');const h=w.g.home;w.temp[h.f][h.r]=-5;const x0=i.x;let k=0;const mueve=()=>{w.temp[h.f][h.r]=-5;const nx=x0+Math.sin(k++*.25)*.9;if(a.roomAt(i.f,nx,i.y)===h.r)i.x=nx;};
 run(w,8,mueve);assert(!w.obs.BC&&!i.termo,'sin apretar no mide');run(w,8,mueve,{use:true});assert(w.obs.BC,'el termómetro debe leer bajo cero al caminar');}
// su cuarto se enfría con el ánima dentro; un cuarto de paso nunca llega a cero
{const{w}=night('aparecido');const h=w.g.home,otro=a.ROOM_CENTER[0].findIndex((c,r)=>c&&!(h.f===0&&h.r===r)&&a.roomAt(0,c.x,c.y)===r);const c=a.ROOM_CENTER[h.f][h.r],o=a.ROOM_CENTER[0][otro];
 run(w,150,()=>Object.assign(w.g,{f:h.f,x:c.x,y:c.y,stunUntil:w.t+1}));assert(w.temp[h.f][h.r]<0);run(w,150,()=>Object.assign(w.g,{f:0,x:o.x,y:o.y,stunUntil:w.t+1}));assert(w.temp[0][otro]>5&&w.temp[0][otro]<14);}
// el EMF avisa guardado en otra ranura
{const{w,i}=night('aparecido');const it=give(w,i,'emf',2);i.hand=0;run(w,1,()=>w.emfSrc.push({f:i.f,x:i.x,y:i.y,lvl:5,until:w.t+1}));assert.equal(it.emfLvl,5);assert(w.obs.LU);}
// el azufre se junta solo con el cuarto cerrado; con una puerta abierta se escapa, y en rojo se queda
for(const[ghost,red]of[['bruja',true],['aparecido',false]]){const{w,i}=night(ghost);const it=give(w,i,'gases');a.dropItem(w,i,0);const p=a.puertasDe(w,it.f,a.roomAt(it.f,it.x,it.y)).n.map(k=>w.doors[k]);assert(p.length,'su cuarto tiene puerta');
 const con=cerrada=>()=>{p.forEach((d,k)=>{d.closed=cerrada||k>0;});Object.assign(w.g,{f:it.f,x:it.x,y:it.y,stunUntil:w.t+1});};run(w,40,con(false));assert(!it.gasAcc,'abierto no se junta');
 run(w,8,con(true));assert.equal(it.gasAcc>.2,red);run(w,12,con(false));assert(!it.gasAcc,'abrir lo vacía');run(w,20,con(true));assert.equal(!!it.gasRojo,red);run(w,12,con(false));assert.equal(!!it.gasRojo,red,'el rojo se queda');assert.equal(!!w.obs.AZ,red);}
for(const h of a.HOME_CHOICES){const c=a.puertasDe(night('bruja').w,h.f,h.r);assert(c.n.length&&!c.arco,'toda guarida se puede cerrar');}
// la mano queda solo en la puerta que el ánima movió, y las pisadas solo tras pisar ceniza
{const{w,i}=night('llorona');const con=a.GHOSTS.find(g=>g.ev.includes('CE')&&!g.fly),sin=a.GHOSTS.find(g=>!g.ev.includes('CE'));const R=Math.random;
 for(const[def,hay]of[[con,true],[sin,false]]){w.g.def=def;const d=w.doors.find(d=>!d.ext);d.printsUntil=0;Object.assign(w.g,{f:d.f,x:d.x,y:d.y});Math.random=()=>.72;a.ghostEvent(w,w.g,'door',{door:d});assert(!(d.printsUntil>w.t),'cruzar no deja mano');a.ghostEvent(w,w.g,'portazo',{door:d});Math.random=R;assert.equal(d.printsUntil>w.t,hay);
  w.trails=[];w.ashes=[{f:w.g.f,x:w.g.x,y:w.g.y,until:w.t+99,stepped:true,prints:hay,printsUntil:w.t+99,t:w.t}];a.trailTick(w);assert.equal(w.trails.length,hay?1:0);}}
// el espejo enseña al ánima solo si le das la espalda y tiene esa evidencia
for(const[ev,espalda]of[[true,true],[true,false],[false,true]]){const def=a.GHOSTS.find(g=>g.ev.includes('ES')===ev),{w,i}=night(def.id);give(w,i,'espejo');i.hand=0;let p=null;for(let t=0;t<6.28&&!p;t+=.2){const q={x:i.x+Math.cos(t)*1.5,y:i.y+Math.sin(t)*1.5};if([.4,.7,1].every(s=>a.walkableT(a.tileAt(i.f,i.x+(q.x-i.x)*s,i.y+(q.y-i.y)*s)))&&a.los(i.f,i.x,i.y,q.x,q.y))p=q;}
 const f=Math.atan2(p.y-i.y,p.x-i.x)+(espalda?Math.PI:0),x=i.x,y=i.y;run(w,30,()=>{Object.assign(w.g,{f:i.f,...p,state:'libre'});Object.assign(i,{x,y,face:f});});assert.equal(!!w.obs.ES,ev&&espalda,`espejo ${ev} ${espalda}`);}

// ---------- agarrar lo que se apunta ----------
{const{w,i}=night('aparecido');w.items=[];const cerca=a.newItem('te',i),lejos=a.newItem('rosario',i);let q=null;for(let t=0;t<6.28&&!q;t+=.1){const p={x:i.x+Math.cos(t)*1.8,y:i.y+Math.sin(t)*1.8};if([.1,.2,.3,.4,.5,.6,.7,.8,.9,1].every(s=>a.walkableT(a.tileAt(i.f,i.x+(p.x-i.x)*s,i.y+(p.y-i.y)*s))))q=p;}
 Object.assign(cerca,{x:i.x+.2,y:i.y});Object.assign(lejos,q);w.items.push(cerca,lejos);i.grabId=lejos.id;assert.equal(a.interact(w,i),'tomar');assert(i.slots.includes(lejos)&&!cerca.holder,'se toma el que apuntas, no el más cercano');
 lejos.holder=null;i.slots.fill(null);Object.assign(lejos,{x:i.x+5,y:i.y});i.grabId=lejos.id;a.interact(w,i);assert(!lejos.holder,'no se agarra desde lejos');}
// todo lo que la casa reparte se alcanza de pie desde el piso
for(let k=0;k<30;k++){const w=world({nInv:1+k%4,reglas:k%2?'completas':'esencial'});for(const it of w.items)if(!it.holder&&!(it.f===0&&it.y>=39))assert(a.standDist(it.f,it.x,it.y)<=1.05,'fuera de alcance: '+it.kind);}
// ---------- la casona se rompe: siempre de regreso a un lugar válido, sin cacería, sin pistas y sin castigar ----------
{let hubo=new Set(),noches=0;for(let n=0;n<10;n++){const open=n%2?[...a.CAMP_INITIAL,'B02','B03','B04']:a.CAMP_INITIAL.slice(),w=a.newWorld({role:'inv',nInv:1,ghost:a.GHOSTS[n].id,night:600,diff:'normal',equip:'normal',reglas:'esencial',camp:camp(open)}),i=w.invs[0],c=w.cold[w.g.home.f][w.g.home.r];Object.assign(i,{f:w.g.home.f,x:c.x,y:c.y});w.ruptS.next=5;w.ruptS.n=-3;let ang=0,ev=0,usadas=[];
 for(let k=0;k<7000&&!w.over;k++){const obs0=JSON.stringify(Object.keys(w.obs)),r0=i.rupt;i.san=100;w.g.huntReady=n%3?1e9:0;w.g.state='descanso';w.g.restUntil=1e9;if(k%40===0)ang=Math.random()*6.28;if(w.ruptS.next>w.t+15)w.ruptS.next=w.t+15;
  a.step(w,.1,{mx:Math.cos(ang),my:Math.sin(ang),face:ang,press:new Set()});
  if(i.rupt&&i.rupt!==r0){hubo.add(i.rupt.k);usadas.push(i.rupt.k);ev++;}
  if(i.rupt){assert(!w.g.hunt,'no caza mientras se rompe');assert(i.alive);}
  if(r0&&!i.rupt){assert(a.walkableT(a.tileAt(i.f,i.x,i.y)),'fuera de lugar tras '+r0.k);assert(!a.collides(w,i,i.x,i.y),'atorado tras '+r0.k);if(r0.k==='pared')assert(a.campRoomOpen(w.camp.open,i.f,a.roomOf(i)),'cuarto tapiado');assert(!(i.stunUntil>w.t));}}
 assert.equal(new Set(usadas).size,usadas.length,'no se repite en la noche');noches++;}
 console.log('Rupturas vistas:',[...hubo].join(', '));assert.equal(hubo.size,5,'faltó alguna ruptura');}
// un muro armado antes de la cacería no sirve para escapar de ella, y sigue armado al terminar
{let probado=0;for(let s=0;s<40&&!probado;s++){const w=a.newWorld({role:'inv',nInv:1,ghost:a.GHOSTS[0].id,night:600,diff:'normal',equip:'normal',reglas:'esencial',camp:camp(a.CAMP_INITIAL.slice())}),i=w.invs[0];
 w.g.state='descanso';w.g.restUntil=1e9;w.g.huntReady=1e9;for(let k=0;k<4000&&!i.rupt&&!w.over;k++){if(!w.ruptArm||w.ruptArm.who!==i.id){w.ruptS.next=0;}if(k%40===0)i._a=Math.random()*6.28;i.san=100;
  const A=w.ruptArm;if(A&&A.push>.3){w.g.hunt={t0:w.t,until:w.t+20};const x=i.x,y=i.y;for(let q=0;q<10;q++)a.ruptEmpuja(w,i,{mx:Math.cos(i._a),my:Math.sin(i._a)},.1);assert(!i.rupt,'el muro cedió en cacería');assert(w.ruptArm,'se gastó la ruptura');assert.equal(i.x,x);assert.equal(i.y,y);w.g.hunt=null;for(let q=0;q<10&&!i.rupt;q++)a.ruptEmpuja(w,i,{mx:Math.cos(i._a),my:Math.sin(i._a)},.1);assert(i.rupt,'tras la cacería debe ceder');probado=1;
   if(i.rupt.k==='pared'){const R=i.rupt;a.ruptEnd(w,i,true);assert.equal(i.x,R.x0);assert.equal(i.y,R.y0);}break;}
  a.step(w,.1,{mx:Math.cos(i._a),my:Math.sin(i._a),press:new Set()});}}
assert(probado,'no se llegó a empujar un muro armado');}
{const w=world({camp:camp(a.CAMP_INITIAL.slice())});w.ruptS.next=0;for(let k=0;k<300;k++)a.step(w,.1,{mx:0,my:0,press:new Set()});assert(!w.stats.rupt,'los bots no rompen la casa');}
console.log('Reglas esenciales, premios por cuarto, llaves, derrota y planta alta cerrada: correctos.');
