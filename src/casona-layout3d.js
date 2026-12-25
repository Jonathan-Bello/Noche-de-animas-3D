// Geometry built exclusively from layout-runtime's collision and interaction registry.
const NDAHouseArt=globalThis.NDAHouseArt=(()=>{
 const P={stone:0xbca480,light:0xd5c3a4,shade:0x927d62,wine:0x6b2030,wood:0x66412b,woodLight:0x8e603a,dark:0x412a20,bone:0xe4d4b7,teal:0x315c5b,terra:0xa15c3a,green:0x3f5941,gold:0xba8d49,water:0x274c58,iron:0x302c31};
 const LUNA_DIR=new THREE.Vector3(35,52,45).normalize(); // de aquí viene la luna: la luz, las sombras, los haces y el disco del cielo usan esta misma dirección
 const STATIC_MATERIAL=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,metalness:0});
 const WALL_COLORS={capilla:P.wine,biblioteca:0x52616a,cocina:0xb2a286,comedor:0x9a735a,reposteria:0x899a8e,botica:0x426568,despacho:0x716a59,despensa:0x96826c,planchaduria:0xb1a395,aperos:0x807369,escalera:0x8f6f64,zaguan:0x996e58,porteria:0x7a7665,desvan:0x7e6e64,costura:0x9a777b,nana:0x818b7a,recn:0x71838c,huespedes:0x938581,abuelo:0x8b7a63,recp:0x99798b,salon:0x86677a,hija:0x8a6f80,coro:P.wine};
 const wallTint=(f,x,y,z,nx,ny,nz)=>Math.abs(ny)>.5?P.shade:WALL_COLORS[ROOMS[f][roomAt(f,x+nx*.04,z+nz*.04)]?.id]||P.wine;
 class Batch{constructor(name){this.name=name;this.p=[];this.c=[];this.k=[];}add(input,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,kind){const g=input.index?input.toNonIndexed():input.clone(),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1));g.applyMatrix4(m);const a=g.attributes.position,n=g.attributes.normal,color=typeof c==='function'||c===null?null:new THREE.Color(c);for(let i=0;i<a.count;i+=3){const v=color||(c===null?new THREE.Color().fromBufferAttribute(g.attributes.color,i):new THREE.Color(c((a.getX(i)+a.getX(i+1)+a.getX(i+2))/3,(a.getY(i)+a.getY(i+1)+a.getY(i+2))/3,(a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3,n.getX(i),n.getY(i),n.getZ(i))));const S=globalThis.NDASurf,k=kind??(typeof c==='function'?(Math.abs(n.getY(i))>.5?2:(a.getZ(i)+a.getZ(i+1)+a.getZ(i+2))/3>39.9&&this.fachada!==false?19:3):S?S.kindOfRGB(v.r,v.g,v.b):0);for(let j=0;j<3;j++){this.p.push(a.getX(i+j),a.getY(i+j),a.getZ(i+j));this.c.push(v.r,v.g,v.b);this.k.push(k);}}g.dispose();input.dispose();}append(b,x,z,ry){const c=Math.cos(ry),sn=Math.sin(ry);for(let k=0;k<b.p.length;k+=3)this.p.push(x+c*b.p[k]+sn*b.p[k+2],b.p[k+1],z-sn*b.p[k]+c*b.p[k+2]);for(const v of b.c)this.c.push(v);for(const v of b.k)this.k.push(v);}mesh(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(this.k,1));g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,STATIC_MATERIAL);m.name=this.name;m.castShadow=m.receiveShadow=true;m.userData.NDAHouseArt=true;return m;}}
 const box=(b,x,y,z,w,h,d,c,ry=0)=>{if(w>0&&h>0&&d>0)b.add(new THREE.BoxGeometry(w,h,d),c,x,y,z,0,ry);};
 function poly(b,pts,depth,c,x,y,z,ry=0,holes=[]){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));for(const h of holes)s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(...p))));b.add(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:1,steps:1}),c,x,y,z,0,ry);}
 const cylinder=(b,x,y,z,r1,r2,h,c,n=8)=>b.add(new THREE.CylinderGeometry(r1,r2,h,n,1,false),c,x,y,z);
 function subtract(a,b){const l=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.max(a[2],b[2])],u=[Math.min(a[3],b[3]),Math.min(a[4],b[4]),Math.min(a[5],b[5])];if(l.some((v,i)=>v>=u[i]))return[a];const out=[];let q=a.slice();for(let i=0;i<3;i++){if(q[i]<l[i]){const p=q.slice();p[i+3]=l[i];out.push(p);q[i]=l[i];}if(q[i+3]>u[i]){const p=q.slice();p[i]=u[i];out.push(p);q[i+3]=u[i];}}return out;}
 function windowCut(w){const[a,b]=w.start,[c,d]=w.end;if(a!==c)return[a,w.floor*FH+w.sillRelative,b,c,w.floor*FH+w.sillRelative+w.height,b+1];const x=w.wall.startsWith('oeste')?a-1:a;return[x,w.floor*FH+w.sillRelative,b,x+1,w.floor*FH+w.sillRelative+w.height,d];}
 function tableLocal(b,o){const[a,z,c,d]=o.rect,x=(a+c)/2,zz=(z+d)/2,w=c-a,dep=d-z,H=o.height||.78,m=o.model;
  box(b,x,H-.04,zz,w,.08,dep,P.woodLight);
  for(const dx of[-1,1])for(const dz of[-1,1])box(b,x+dx*(w/2-.12),(H-.08)/2,zz+dz*(dep/2-.12),.10,H-.08,.10,P.dark);
  box(b,x,.20,zz,w-.16,.065,.07,P.wood);
  if(['dresser','counter','bedside','console','vanity','washstand','trunkTable'].includes(m)){box(b,x,(H-.14)/2,zz,w-.18,H-.14,dep-.16,P.wood);for(let yy=.22;yy<H-.1;yy+=.18){box(b,x,yy,d-.07,w-.25,.14,.035,P.dark);box(b,x,yy,d-.035,.12,.025,.035,P.gold);}}
  if(m==='vanity'&&!NDALayout.decorInstances?.some(i=>i.support===o.id&&i.asset==='wall_mirror')){box(b,x,H+.5,z+.12,w*.65,.9,.055,P.dark);box(b,x,H+.5,z+.16,w*.65-.12,.78,.02,0x788584);}
  if(m==='ironing'||m==='sewing'){box(b,x,H+.015,zz,w*.65,.025,dep*.7,0x9a777b);}
  if(m==='stove'){box(b,x,H/2,zz,w-.08,H-.08,dep-.08,P.shade);for(const xx of[x-.45,x+.45])cylinder(b,xx,H+.025,zz,.26,.26,.05,P.iron,8);}
  if(m==='workbench'&&!NDALayout.decorInstances?.some(i=>i.room===o.room))for(let k=0;k<3;k++)box(b,a+.25+k*.22,H+.035,zz,.13,.07,.28,P.iron);
 }
 function table(b,o){if(!o.backWall||o.backWall==='north')return tableLocal(b,o);const[a,z,c,d]=o.rect,turn=['west','east'].includes(o.backWall),w=turn?d-z:c-a,dep=turn?c-a:d-z,tmp=new Batch('mesa_orientada');tableLocal(tmp,{...o,rect:[-w/2,-dep/2,w/2,dep/2]});b.append(tmp,(a+c)/2,(z+d)/2,o.backWall==='west'?Math.PI/2:o.backWall==='east'?-Math.PI/2:Math.PI);}
 function cabinet(b,o){const[aa,zz0,cc,dd]=o.rect,turn=dd-zz0>cc-aa&&o.model!=='screen',cx=(aa+cc)/2,cz=(zz0+dd)/2,[a,z,c,d]=turn?[-(dd-zz0)/2,-(cc-aa)/2,(dd-zz0)/2,(cc-aa)/2]:o.rect,x=(a+c)/2,zz=(z+d)/2,w=c-a,dep=d-z,H=o.height||1.9,m=o.model;
  const cabBox=(b,x,y,z,w,h,d,color)=>turn?box(b,cx-z,y,cz+x,d,h,w,color):box(b,x,y,z,w,h,d,color);
  const cabCyl=(b,x,y,z,r1,r2,h,color,n)=>turn?cylinder(b,cx-z,y,cz+x,r1,r2,h,color,n):cylinder(b,x,y,z,r1,r2,h,color,n);
  if(m==='screen'){for(let k=0;k<3;k++){const za=z+(k+.5)*dep/3;cabBox(b,x,H/2,za,.10,H,dep/3-.035,P.dark);cabBox(b,x+.065,H/2,za,.025,H-.16,dep/3-.15,P.bone);}return;}
  cabBox(b,x,H/2,z+.055,w,H,.11,P.dark);for(const xx of[a+.055,c-.055])cabBox(b,xx,H/2,zz,.11,H,dep-.22,P.wood);
  const levels=m==='bookcase'?[.18,.65,1.12,1.59,2.06]:[.16,.72,1.28,H-.06];
  for(const yy of levels)cabBox(b,x,yy-.035,zz,w-.22,.07,dep-.22,P.woodLight);
  if(m==='bookcase'||NDALayout.decorInstances?.some(i=>i.support===o.id))return;
  if(m==='apothecary'||m==='pantryTall'){for(let j=0;j<levels.length-1;j++)for(let k=0;k<Math.floor(w*2);k++){const xx=a+.3+k*.43;cabCyl(b,xx,levels[j]+.13,zz,.105,.09,.26,[P.teal,P.terra,P.bone][k%3],6);cabBox(b,xx,levels[j]+.28,zz,.18,.04,.18,P.dark);}return;}
  for(let k=0;k<Math.floor(w*2);k++){const xx=a+.3+k*.42;cabCyl(b,xx,.8,zz,.15,.15,.045,P.bone,8);cabCyl(b,xx,1.36,zz,.11,.1,.18,P.teal,6);}
 }
 function mergeProp(part){const b=new Batch('objeto_amueblado');for(const child of part.children.slice()){if(!child.isMesh)continue;b.add(child.geometry,child.geometry.attributes.color?null:child.material.color.getHex(),child.position.x,child.position.y,child.position.z,child.rotation.x,child.rotation.y,child.rotation.z);child.material.dispose();part.remove(child);}if(b.p.length)part.add(b.mesh());}
 function bookMesh(o){const b=new Batch('libro_independiente_'+o.id),definition=structuredClone(NDAFurnitureComponents.tools.book_standard),colors=['#6b2030','#315c5b','#a15c3a','#ba8d49'];for(const p of definition.parts)if(p.color==='#6b2030'&&p.id!=='paginas')p.color=colors[o.id%4];const g=NDAFurnitureArt.create('book_standard',{definition});g.updateMatrixWorld(true);g.traverse(n=>{if(n.isMesh)b.add(n.geometry.clone().applyMatrix4(n.matrixWorld),n.geometry.attributes.color?null:n.material.color.getHex());});NDAFurnitureArt.dispose(g);return b.mesh();}
 function chair(b,o){const[a,z,c,d]=o.rect,x=(a+c)/2,zz=(z+d)/2,ry=o.facing||0;box(b,x,.46,zz,.6,.08,.6,P.woodLight,ry);box(b,x-Math.sin(ry)*.25,.80,zz-Math.cos(ry)*.25,.6,.62,.065,P.wood,ry);for(const dx of[-.23,.23])for(const dz of[-.23,.23])box(b,x+dx,.21,zz+dz,.065,.42,.065,P.dark);}
 function fountain(b){for(const[x,z,w,d]of[[30,18.05,4.3,.5],[30,21.95,4.3,.5],[28.05,20,.5,3.4],[31.95,20,.5,3.4]]){box(b,x,.63,z,w,.08,d,P.light);box(b,x,.05,z,w+.04,.10,d+.04,P.shade);}for(const[x,z,w,d]of[[30,18.15,4,.3],[30,21.85,4,.3],[28.15,20,.3,3.4],[31.85,20,.3,3.4]])box(b,x,.3,z,w,.6,d,P.stone);box(b,30,.12,20,3.4,.08,3.4,P.water);cylinder(b,30,1.1,20,.32,.32,2.2,P.shade);cylinder(b,30,1.0,20,1.2,.70,.25,P.light);cylinder(b,30,1.94,20,.72,.40,.20,P.light);cylinder(b,30,2.31,20,.06,.16,.22,P.water,6);}
 const MACETAS=[[17.2,11.8],[42.8,28.2],[17.2,28.2],[42.8,11.8],[50,7.5]];
 function plant(b,x,z){cylinder(b,x,.23,z,.24,.16,.46,P.terra,6);for(let j=0;j<4;j++){const a=j*Math.PI/2;poly(b,[[0,0],[.38,.40],[.16,.60],[-.05,.18]],.04,P.green,x,.42,z,a);}}
 function memories(b,f,r){const[a,z,c,d]=r.r,candidates=[];for(let y=z+1.5;y<d;y+=2)for(const[x,nx]of[[a+.035,1],[c+.965,-1]])candidates.push({x,z:y,nx,nz:0});for(let x=a+1.5;x<c;x+=2)for(const[zz,nz]of[[z+.035,1],[d+.965,-1]])candidates.push({x,z:zz,nx:0,nz});
  const p=candidates.find(p=>tileAt(f,p.x-p.nx*.15,p.z-p.nz*.15)===T.WALL&&!layoutWindowNear(f,p.x,p.z,.65)&&!NDALayout.doors.some(d=>d.floor===f&&Math.hypot((d.rect[0]+d.rect[2])/2-p.x,(d.rect[1]+d.rect[3])/2-p.z)<1.2)&&!SPOTS.some(s=>s.f===f&&Math.hypot(s.x+.5-p.x,s.y+.5-p.z)<1.25)&&!LAYOUT_FURN.some(o=>o.floor===f&&o.height>1.2&&p.x>o.rect[0]-.2&&p.x<o.rect[2]+.2&&p.z>o.rect[1]-.2&&p.z<o.rect[3]+.2));if(!p)return;const angle=Math.atan2(p.nx,p.nz),x=p.x,zp=p.z;
  box(b,x+p.nx*.025,2.15,zp+p.nz*.025,.74,.96,.05,P.dark,angle);box(b,x+p.nx*.065,2.15,zp+p.nz*.065,.63,.84,.025,P.bone,angle);
  poly(b,[[-.2,-.31],[.2,-.31],[.13,-.04],[0,.05],[-.13,-.04]],.008,P.wine,x+p.nx*.09,2.15,zp+p.nz*.09,angle);poly(b,[[-.08,.10],[.08,.10],[.12,.20],[.06,.30],[-.06,.30],[-.12,.20]],.008,P.wood,x+p.nx*.09,2.15,zp+p.nz*.09,angle);
 }
 function papelPicado(b,detail){for(const z of[17.5,22.5]){const count=detail?16:8,ys=t=>3.5-.4*(1-Math.abs(2*t-1));for(let k=0;k<8;k++){const a=k/8,c=(k+1)/8,dx=(c-a)*23,dy=ys(c)-ys(a);b.add(new THREE.BoxGeometry(Math.hypot(dx,dy),.012,.012),P.dark,18.5+(a+c)*11.5,(ys(a)+ys(c))/2,z,0,0,Math.atan2(dy,dx));}for(let k=0;k<count;k++){const t=(k+.5)/count,x=18.5+t*23,holes=detail?[[[-.07,-.08],[0,-.02],[.07,-.08],[0,-.15]]]:[];poly(b,[[-.36,0],[.36,0],[.36,-.27],[.24,-.34],[.12,-.27],[0,-.34],[-.12,-.27],[-.24,-.34],[-.36,-.27]],.008,[P.wine,0xc18d40,P.teal,0x8f657d][k%4],x,ys(t)-.025,z,0,holes);}}}
 function furnishing(b,o){const[a,z,c,d]=o.rect,x=(a+c)/2,zz=(z+d)/2,w=c-a,dep=d-z;
  if(o.kind!=='prop'&&NDAFurnitureArt.append(b,o))return;
  if(o.kind==='chair'){chair(b,o);return;}if(o.kind==='prop')return;
  if(o.kind==='bench'){box(b,x,.46,zz,w,.08,dep,P.woodLight);box(b,x,.76,z+.06,w,.55,.10,P.dark);for(const xx of[a+.15,c-.15])box(b,xx,.21,zz,.10,.42,.70,P.dark);return;}
  if(o.kind==='bath'){for(const[xx,zrow,ww,dd]of[[x,z+.12,w,.24],[x,d-.12,w,.24],[a+.12,zz,.24,dep-.48],[c-.12,zz,.24,dep-.48]])box(b,xx,.45,zrow,ww,.65,dd,P.bone);box(b,x,.24,zz,w-.48,.06,dep-.48,P.water);return;}
  if(o.type===T.PILLAR){const oct=(y,r1,r2,h,c)=>b.add(new THREE.CylinderGeometry(r1,r2,h,8,1,false),c,x,y,zz,0,Math.PI/8);
   box(b,x,.14,zz,1,.28,1,P.shade);box(b,x,.33,zz,.92,.10,.92,P.light);oct(.45,.40,.47,.14,P.stone);oct(1.42,.345,.375,1.80,P.light);oct(2.36,.42,.35,.12,P.stone);oct(2.47,.47,.42,.10,P.light);box(b,x,2.585,zz,1,.13,1,P.stone);box(b,x,3.10,zz,.88,.90,.88,P.light);box(b,x,3.60,zz,1,.10,1,P.stone);box(b,x,3.725,zz,.92,.15,.92,P.light);return;}
  if(o.id==='fuente'){fountain(b);return;}if(o.id==='figura_central_fuente')return;
  if(o.type===T.BED){const head=o.backWall||'north';for(const xx of[a+.14,c-.14])for(const zp of[z+.14,d-.14])box(b,xx,.14,zp,.14,.28,.14,P.dark);box(b,x,.36,zz,w,.20,dep,P.wood);box(b,x,.515,zz,w-.06,.11,dep-.08,P.bone);box(b,x,.59,zz,w-.10,.04,dep-.10,P.wine);const fx=head==='west'?c-.45:head==='east'?a+.45:x,fz=head==='north'?d-.45:head==='south'?z+.45:zz;box(b,fx,.64,fz,['west','east'].includes(head)?.5:w-.16,.06,['west','east'].includes(head)?dep-.16:.5,P.teal);
   const side=['west','east'].includes(head),hx=head==='west'?a+.08:head==='east'?c-.08:x,hz=head==='north'?z+.08:head==='south'?d-.08:zz;box(b,hx,1,hz,side?.16:w,1,side?dep:.16,P.dark);
   for(const sign of[-1,1])box(b,side?(head==='west'?a+.45:c-.45):x+sign*w*.23,.70,side?zz+sign*dep*.23:(head==='north'?z+.45:d-.45),side?.45:w*.38,.16,side?dep*.38:.45,P.bone);return;}
  if(o.type===T.ALTAR){box(b,x,.46,zz,w,.92,dep,P.dark);box(b,x,.935,zz,w+.08,.03,dep+.02,P.bone);return;}
  if(o.blocksSight){cabinet(b,o);return;}if(o.type===T.TABLE)table(b,o);
 }
 function archPoints(width,spring,apex){return[[0,0],[width,0],[width,spring],[width*.82,spring+.18],[width*.5,apex],[width*.18,spring+.18],[0,spring]];}
 function portal(b,d){const[a,z,c,e]=d.rect,vertical=c-a===1,ext=d.kind==='portón',spring=ext?2.5:2.1,apex=ext?3.25:2.6,ry=vertical?-Math.PI/2:0,x=vertical?a+1:a;
  const inner=[[0,0],[0,spring],[.36,spring+.18],[1,apex],[1.64,spring+.18],[2,spring],[2,0]],outer=[[-.12,0],[-.12,spring+.04],[.1,spring+.28],[1,apex+.17],[1.9,spring+.28],[2.12,spring+.04],[2.12,0]];
  const front=(pts,color,back,depth)=>{const shape=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),g=new THREE.ShapeGeometry(shape).toNonIndexed();if(!back){const a=g.attributes.position;for(let i=0;i<a.count;i+=3)for(let j=0;j<3;j++){const q=a.getComponent(i+1,j);a.setComponent(i+1,j,a.getComponent(i+2,j));a.setComponent(i+2,j,q);}g.computeVertexNormals();}b.add(g,color,x-(vertical?depth:0),0,z+(vertical?0:depth),0,ry);};
  const frame=[...outer,...inner.slice().reverse()],head=[outer[1],...outer.slice(2,6),[2.12,FH],[-.12,FH]];
  // Inlaid frame and head share edges on each wall face. No intersecting extruded U solids.
  for(const back of[false,true]){const depth=back?1:0;front(frame,P.light,back,depth);front(head,(...v)=>wallTint(d.floor,...v),back,depth);}
  const pp=[];for(let i=1;i<inner.length;i++){const p=inner[i-1],q=inner[i];for(const v of[[p[0],p[1],0],[q[0],q[1],0],[q[0],q[1],1],[p[0],p[1],0],[q[0],q[1],1],[p[0],p[1],1]])pp.push(...v);}const reveal=new THREE.BufferGeometry();reveal.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));reveal.computeVertexNormals();b.add(reveal,P.stone,x,0,z,0,ry);
 }
 function windowFrameCut(w){const r=windowCut(w),wide=w.start[0]!==w.end[0],b=.08;return[r[0]-(wide?b:0),Math.max(w.floor*FH,r[1]-b),r[2]-(wide?0:b),r[3]+(wide?b:0),r[4]+b,r[5]+(wide?0:b)];}
 function windowModel(b,w){const r=windowCut(w),outer=windowFrameCut(w),[x,y,z,c,h,d]=r,wide=w.start[0]!==w.end[0],span=wide?c-x:d-z,cx=(x+c)/2,cz=(z+d)/2,ry=wide?0:Math.PI/2,lo=outer[1],hi=outer[4],half=span/2;
  const pts=lo<y-.001?[[-half-.08,lo],[half+.08,lo],[half+.08,hi],[-half-.08,hi]]:[[-half-.08,lo],[-half-.08,hi],[half+.08,hi],[half+.08,lo],[half,lo],[half,h],[-half,h],[-half,lo]],holes=lo<y-.001?[[[-half,y],[-half,h],[half,h],[half,y]]]:[];
  // One continuous frame replaces overlapping lintel and jamb boxes.
  const frame=new Batch('marco');poly(frame,pts,1,P.stone,wide?cx:x,0,wide?z:cz,ry,holes);
  // Floor-level jambs rest on the preceding wall course: omit their hidden
  // bottom caps rather than putting two coplanar faces at the storey joint.
  for(let i=0;i<frame.p.length;i+=9){if(lo===w.floor*FH&&[1,4,7].every(j=>Math.abs(frame.p[i+j]-lo)<1e-5))continue;b.p.push(...frame.p.slice(i,i+9));b.c.push(...frame.c.slice(i,i+9));b.k.push(...frame.k.slice(i/3,i/3+3));}
  if(w.internal||w.state==='abierta')return;
  const put=(u,yy,ww,hh,depth,color,offset=0)=>wide?box(b,cx+u,yy,cz+offset,ww,hh,depth,color):box(b,cx+offset,yy,cz+u,depth,hh,ww,color);
  if(w.kind==='balcon con barandal'){put(0,y+.09,span+.3,.10,.75,P.stone,.8);for(let u=-half;u<=half;u+=.3)put(u,y+.60,.055,1.05,.055,P.wood,1.12);put(0,y+1.15,span+.12,.065,.07,P.wood,1.12);}
  if(w.state==='tapiada'){put(0,(y+h)/2,span-.04,h-y-.04,.8,P.shade);return;}
  if(w.state==='postigos cerrados'){for(const sd of[-1,1]){put(sd*span*.25,(y+h)/2,span/2-.025,h-y-.04,.08,P.dark);put(sd*span*.25,(y+h)/2,span/2-.12,.06,.12,P.woodLight);}return;}
  if(w.state==='tablas con rendijas'){for(let yy=y+.15;yy<h-.14;yy+=.32)put(0,yy,span-.04,.24,.075,P.wood);}else for(let j=0;j<3;j++)put(-half+.12+j*(span-.24)/2,y+.17,.17,.28,.035,0x78919a);
 }
 function stairGeometry(b,s){
  const p=s.path,FH=3.8,posts=new Set();
  // Build each rail from exact endpoints; posts embed into tread and handrail, never float.
  const rail=(a,c,tread)=>{const d=new THREE.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),length=d.length();if(length<.001)return;
   const geo=new THREE.BoxGeometry(length,.055,.055);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),d.clone().normalize()));b.add(geo,P.iron,(a[0]+c[0])/2,(a[1]+c[1])/2+1.05,(a[2]+c[2])/2);
   const count=Math.max(1,Math.ceil(Math.hypot(d.x,d.z)/.32));for(let i=0;i<=count;i++){const t=i/count,x=a[0]+d.x*t,z=a[2]+d.z*t,top=a[1]+d.y*t+1.05,base=(tread?tread(t):a[1]+d.y*t)-.015,key=[x,z,top].map(v=>v.toFixed(4)).join(':');if(posts.has(key))continue;posts.add(key);box(b,x,(top+base)/2,z,.035,top-base,.035,P.iron);}
  };
  for(let j=1;j<p.length;j++){const a=p[j-1],c=p[j],dx=c[0]-a[0],dz=c[1]-a[1],run=Math.hypot(dx,dz),up=c[2]-a[2],ry=-Math.atan2(dz,dx);if(Math.abs(up)>.1){const N=s.id==='principal'?10:20,profile=[[0,0],[run,0],[run,c[2]]];for(let i=N-1;i>=0;i--){profile.push([run*i/N,a[2]+(i+1)*up/N]);if(i)profile.push([run*i/N,a[2]+i*up/N]);}poly(b,profile,s.width,P.stone,a[0]+dz/run*s.width/2,0,a[1]-dx/run*s.width/2,ry);
    for(const side of[-1,1]){const nx=-dz/run*side*(s.width/2-.025),nz=dx/run*side*(s.width/2-.025);rail([a[0]+nx,a[2],a[1]+nz],[c[0]+nx,c[2],c[1]+nz],t=>a[2]+Math.min(N,Math.floor(t*N)+1)*up/N);}
   }else box(b,(a[0]+c[0])/2,a[2]/2,(a[1]+c[1])/2,Math.abs(dx)>.01?run+s.width:s.width,a[2],Math.abs(dz)>.01?run+s.width:s.width,P.stone);
  }
  const end=p.at(-1),length=s.id==='principal'?1:1.68;box(b,end[0]+length/2,FH-.09,end[1],length,.18,s.width,P.stone);
  for(const[a,z,c,d,y]of s.landingRails||[])rail([a,y,z],[c,y,d]);
  const[a,z,c,d]=s.hole;for(const zz of[z,d])rail([a,FH,zz],[c,FH,zz]);rail([a,FH,z],[a,FH,d]);
 }
 // Todo lo que da altura por fuera: rodapié, pilastras, cornisas, pretil con almenas, espadaña con campana y gárgolas.
 const FRENTE=39.99;
 function fachada(b){const z=FRENTE,sal=(x,y,w,h,d,c)=>box(b,x,y,z+d/2,w,h,d,c);
  for(const[a,c]of[[0,28.75],[31.25,60]]){sal((a+c)/2,.24,c-a,.48,.16,P.shade);sal((a+c)/2,.51,c-a,.07,.21,P.light);}
  for(const[a,c]of[[0,60]]){sal(30,3.70,c-a,.10,.12,P.stone);sal(30,3.81,c-a,.13,.24,P.light);sal(30,3.92,c-a,.07,.15,P.stone);}
  sal(30,7.22,60,.10,.10,P.stone);sal(30,7.36,60,.16,.22,P.stone);sal(30,7.52,60,.14,.40,P.light);
  for(const x of[.45,13.4,26.1,33.9,43.6,59.55]){sal(x,2.05,.78,3.1,.17,P.light);sal(x,.30,.96,.60,.27,P.stone);sal(x,3.50,.94,.18,.25,P.stone);sal(x,5.55,.74,3.15,.15,P.light);sal(x,4.08,.90,.26,.23,P.stone);sal(x,7.08,.92,.18,.23,P.stone);}
  for(const w of NDALayout.windows){if(w.wall!=='sur')continue;const x=(w.start[0]+w.end[0])/2,lo=w.floor*FH+w.sillRelative,hi=lo+w.height;if(w.start[1]!==39)continue;sal(x,hi+.20,2.62,.22,.15,P.stone);sal(x,hi+.36,2.9,.10,.30,P.light);if(w.sillRelative>.2){sal(x,lo-.13,2.7,.13,.26,P.light);sal(x-1.05,lo-.32,.22,.26,.17,P.stone);sal(x+1.05,lo-.32,.22,.26,.17,P.stone);}for(const sx of[-1.16,1.16])sal(x+sx,(lo+hi)/2,.22,hi-lo+.16,.09,P.stone);
   if(w.sillRelative>.2&&w.state!=='tapiada'){for(let u=-.9;u<=.91;u+=.225)box(b,x+u,(lo+hi)/2,z+.16,.028,hi-lo,.028,P.iron);for(const y of[lo+.2,(lo+hi)/2,hi-.2])box(b,x,y,z+.16,2.0,.03,.035,P.iron);}}
  // portada: dos medias columnas, entablamento y nicho con cruz
  for(const x of[28.35,31.65]){b.add(new THREE.CylinderGeometry(.17,.20,2.7,10),P.light,x,1.85,z+.19);box(b,x,.30,z+.2,.58,.60,.44,P.stone);box(b,x,3.27,z+.2,.54,.16,.44,P.stone);}
  sal(30,3.49,4.2,.24,.40,P.stone);sal(30,3.66,4.5,.10,.52,P.light);
  for(let x=2.5;x<60;x+=5){if(Math.abs(x-30)<3)continue;box(b,x,7.30,z+.45,.20,.17,.90,P.stone);box(b,x,7.41,z+.45,.10,.05,.9,P.iron);}
 }
 function azotea(b){const A=FH*2,muro=(x,z,w,d,h=.85)=>{b.add(new THREE.BoxGeometry(w,h,d),WINE,x,A+h/2,z,0,0,0,19);box(b,x,A+h+.05,z,w+.16,.10,d+.16,P.light);},WINE=P.wine;
  // pretil de afuera
  muro(13,39.7,26,.55);muro(47,39.7,26,.55);muro(30,.3,60,.55);muro(.3,20,.55,39);muro(59.7,20,.55,39);
  for(let x=1.2;x<60;x+=2.35){if(x>25.4&&x<34.6)continue;box(b,x,A+1.16,39.7,.62,.42,.50,P.stone);poly(b,[[-.31,0],[.31,0],[0,.30]],.50,P.light,x,A+1.37,39.45);}
  // espadaña sobre el zaguán
  const esp=(pts,d,c,z,holes)=>{const k=b.p.length/3;poly(b,pts,d,c,30,A,z,0,holes);if(c===WINE)for(let i=k;i<b.k.length;i++)b.k[i]=19;},arco=(cx,y,r,h)=>[[cx-r,y],[cx+r,y],[cx+r,y+h],[cx+r*.71,y+h+r*.71],[cx,y+h+r],[cx-r*.71,y+h+r*.71],[cx-r,y+h]];
  esp([[-4,0],[4,0],[4,.9],[3.2,1.2],[2.5,1.35],[2.1,2.2],[1.9,3.0],[1.2,3.35],[.6,3.95],[0,4.15],[-.6,3.95],[-1.2,3.35],[-1.9,3.0],[-2.1,2.2],[-2.5,1.35],[-3.2,1.2],[-4,.9]],.62,WINE,39.36,[arco(0,1.05,.62,.95),arco(-1.42,1.0,.30,.45),arco(1.42,1.0,.30,.45)]);
  for(const zf of[39.28,39.98]){esp([[-1.95,2.95],[1.95,2.95],[2.05,3.10],[-2.05,3.10]],.08,P.light,zf);esp([[-4.05,.86],[4.05,.86],[4.05,.98],[-4.05,.98]],.08,P.light,zf);}
  box(b,30,A+4.72,39.67,.10,1.15,.10,P.iron);box(b,30,A+4.88,39.67,.66,.10,.10,P.iron);
  b.add(new THREE.CylinderGeometry(.16,.40,.55,10),P.gold,30,A+1.95,39.67);b.add(new THREE.CylinderGeometry(.43,.43,.07,10),P.gold,30,A+1.67,39.67);box(b,30,A+2.30,39.67,1.2,.10,.12,P.wood);
  for(const x of[.45,59.55]){box(b,x,A+1.05,39.6,.9,.40,.9,P.stone);b.add(new THREE.ConeGeometry(.42,1.1,4),P.light,x,A+1.8,39.6,0,Math.PI/4);b.add(new THREE.IcosahedronGeometry(.15,1),P.stone,x,A+2.42,39.6);}
  // patio: alero de teja con canecillos y pretil; se recorta contra el cielo
  const teja=(x0,z0,x1,z1,nx,nz)=>{const L=Math.hypot(x1-x0,z1-z0),g=new THREE.PlaneGeometry(L,1.25);const k0=b.k.length;b.add(g,P.terra,0,0,0);const cx=(x0+x1)/2,cz=(z0+z1)/2,ux=(x1-x0)/L,uz=(z1-z0)/L;for(let i=k0*3;i<b.p.length;i+=3){const u=b.p[i],v=b.p[i+1];b.p[i]=cx+ux*u+nx*(-v*.94+.28);b.p[i+1]=A+.28+v*.36;b.p[i+2]=cz+uz*u+nz*(-v*.94+.28);}for(let i=k0;i<b.k.length;i++)b.k[i]=17;
   const n=Math.round(L/.9);for(let i=0;i<=n;i++){const u=-L/2+L*i/n;box(b,cx+ux*u+nx*.42,A+.02,cz+uz*u+nz*.42,nx?.62:.12,.13,nx?.12:.62,P.dark);}box(b,cx+nx*.05,A-.02,cz+nz*.05,nx?.14:L,.20,nx?L:.14,P.light);};
  teja(42,13,18,13,0,1);teja(18,27,42,27,0,-1);teja(18,13,18,27,1,0);teja(42,27,42,13,-1,0);
  for(const[x,z,w,d]of[[30,12.1,25.8,.3],[30,27.9,25.8,.3],[17.1,20,.3,16],[42.9,20,.3,16]])muro(x,z,w,d,.72);
 }
 function build({floors,world}){const batches=new Map(),get=(f,id)=>{const key=f+':'+id;if(!batches.has(key))batches.set(key,new Batch('casona_v11_'+key));return batches.get(key);};
  const apertureCuts=NDALayout.windows.map(windowCut),frameCuts=NDALayout.windows.map(windowFrameCut),cuts=frameCuts.slice();for(const d of NDALayout.doors){const[a,z,c,e]=d.rect,v=c-a===1;cuts.push([a-(v?0:.12),d.floor*FH,z-(v?.12:0),c+(v?0:.12),(d.floor+1)*FH,e+(v?.12:0)]);}
  // Drop internal faces between wall cells. Coincident faces cast dotted shadow seams.
  const wallPiece=(batch,f,a,b,c,d,e,g)=>{const geo=new THREE.BoxGeometry(d-a,e-b,g-c).toNonIndexed(),p=geo.attributes.position,n=geo.attributes.normal,kept=[];geo.translate((a+d)/2,(b+e)/2-f*FH,(c+g)/2);for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3+n.getX(i)*.001,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3+n.getY(i)*.001+f*FH,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3+n.getZ(i)*.001,solid=x>=0&&x<60&&z>=0&&z<40&&y>f*FH&&y<(f+1)*FH&&((tileAt(f,x,z)===T.WALL&&!cuts.some(q=>x>q[0]&&x<q[3]&&y>q[1]&&y<q[4]&&z>q[2]&&z<q[5]))||frameCuts.some((q,i)=>x>q[0]&&x<q[3]&&y>q[1]&&y<q[4]&&z>q[2]&&z<q[5]&&!(x>apertureCuts[i][0]&&x<apertureCuts[i][3]&&y>apertureCuts[i][1]&&y<apertureCuts[i][4]&&z>apertureCuts[i][2]&&z<apertureCuts[i][5]))||NDALayout.doors.some(d=>{if(d.floor!==f)return false;const r=d.rect,v=r[2]-r[0]===1,u=v?z-r[1]:x-r[0],depth=v?x-r[0]:z-r[1];return depth>0&&depth<1&&u>-.12&&u<2.12&&(u<0||u>2||y-f*FH>layoutPortalHead(d,x,z));}));if(!solid)for(let j=0;j<3;j++)kept.push(p.getX(i+j),p.getY(i+j),p.getZ(i+j));}geo.dispose();if(kept.length){const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(kept,3));out.computeVertexNormals();batch.add(out,(...v)=>wallTint(f,...v));}};
  for(const f of[0,1]){
   for(let z=0;z<40;z++){const wall=new Batch('muros_'+f+'_'+z);for(let x=0;x<60;x++){const t=tileAt(f,x,z),ri=roomAt(f,x,z),rm=ROOMS[f][ri];if(t===T.WALL){if(x>0&&x<59&&z>0&&z<39&&![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>tileAt(f,x+a,z+b)!==T.WALL))continue;let pieces=[[x,f*FH,z,x+1,(f+1)*FH,z+1]];for(const cut of cuts)pieces=pieces.flatMap(a=>subtract(a,cut));for(const[a,b,c,d,e,g]of pieces)wallPiece(wall,f,a,b,c,d,e,g);}
    if(t!==T.VOID&&rm&&t!==T.WALL&&!NDALayout.stairs.some(s=>f&&x+.5>s.hole[0]&&x+.5<s.hole[2]&&z+.5>s.hole[1]&&z+.5<s.hole[3])){const b=get(f,rm.id),color=['patio','corredor','galeria'].includes(rm.id)?((x+z)%2?0x877b6c:0x958979):['cocina','banoalto','reposteria'].includes(rm.id)?((x+z)%2?0xbdb6a0:0x6b7975):rm.id==='capilla'?((x+z)%2?0x8d7771:0x826d69):0x8b6a4e;b.add(new THREE.PlaneGeometry(1,1),color,x+.5,.015,z+.5,-Math.PI/2);}
   }if(wall.p.length){const g=new THREE.Group(),m=wall.mesh();g.add(m);floors[f].add(g);wallRuns.push({f,y:z,x0:0,x1:59,g});}}
   for(const r of ROOMS[f]){if(!ROOM_CENTER[f][RID[f][r.id]]||['patio','traspatio','corredor','galeria','afuera','afuera1','capilla','vacio','vaciocapilla'].includes(r.id))continue;const roof=new Batch('techo_'+f+'_'+r.id);for(let z=r.r[1];z<=r.r[3];z++)for(let x=r.r[0];x<=r.r[2];x++){if(!f&&NDALayout.stairs.some(s=>x+.5>s.hole[0]&&x+.5<s.hole[2]&&z+.5>s.hole[1]&&z+.5<s.hole[3]))continue;roof.add(new THREE.PlaneGeometry(1,1),0x49352f,x+.5,FH-.075,z+.5,Math.PI/2);}if(roof.p.length){const m=roof.mesh();m.userData.f=f;floors[f].add(m);ceilMeshes.push(m);}
    const b=get(f,'vigas_'+r.id);for(let x=r.r[0]+1;x<r.r[2];x+=2)if(!['escalera','rellano','cocina','nana'].includes(r.id))box(b,x,FH-.16,(r.r[1]+r.r[3]+1)/2,.14,.22,r.r[3]-r.r[1]+1,P.dark);
   }
  }
  for(const f of[0,1]){const roof=new Batch('techo_galeria_'+f);for(let z=10;z<30;z++)for(let x=15;x<45;x++)if(!(x>=18&&x<42&&z>=13&&z<27))roof.add(new THREE.PlaneGeometry(1,1),0x49352f,x+.5,FH-.075,z+.5,Math.PI/2);const m=roof.mesh();m.userData.f=f;floors[f].add(m);ceilMeshes.push(m);}
  const enPuerta=(f,x,z)=>NDALayout.doors.some(d=>d.floor===f&&x+.5>d.rect[0]&&x+.5<d.rect[2]&&z+.5>d.rect[1]&&z+.5<d.rect[3]);
  for(const f of[0,1])for(let z=0;z<40;z++)for(let x=0;x<60;x++){const muro=tileAt(f,x,z)===T.WALL,puerta=!muro&&enPuerta(f,x,z);if(!muro&&!puerta)continue;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=tileAt(f,x+dx,z+dz);if(t===T.WALL||t===T.VOID||t===undefined||z+dz>=40||enPuerta(f,x+dx,z+dz)||(puerta&&tileAt(f,x-dx,z-dz)===T.WALL))continue;
    const b=get(f,'molduras_'+Math.floor(x/10)+'_'+Math.floor(z/10)),xx=x+.5+dx*.5,zz=z+.5+dz*.5,libre=(lo,hi)=>!frameCuts.some(q=>q[1]<f*FH+hi&&q[4]>f*FH+lo&&x<q[3]&&x+1>q[0]&&z<q[5]&&z+1>q[2]),put=(y,h,g,l,c)=>box(b,xx+dx*g/2,y,zz+dz*g/2,dx?g:l,h,dz?g:l,c);
    if(muro&&libre(0,.18)){put(.085,.17,.045,1,P.dark);}
    if(libre(3.36,3.56)){put(3.50,.10,.13,1.02,P.light);put(3.415,.07,.07,1.01,P.stone);}}}
  // corredores: la viguería se ve pasar sobre la cabeza y da la altura
  for(const f of[0,1]){const b=get(f,'vigas_corredor');for(let x=15.6;x<45;x+=1.2){box(b,x,FH-.17,11.5,.15,.22,3,P.dark);box(b,x,FH-.17,28.5,.15,.22,3,P.dark);}for(let z=13.6;z<27;z+=1.2){box(b,16.5,FH-.17,z,3,.22,.15,P.dark);box(b,43.5,FH-.17,z,3,.22,.15,P.dark);}}
  fachada(get(0,'fachada'));azotea(get(0,'azotea'));
  for(const d of NDALayout.doors)portal(get(d.floor,'portal_'+d.id),d);
  for(const w of NDALayout.windows){const b=get(0,'ventana_'+w.id);windowModel(b,w);}
  for(const o of LAYOUT_FURN)furnishing(get(o.floor,'muebles_'+roomAt(o.floor,(o.rect[0]+o.rect[2])/2,(o.rect[1]+o.rect[3])/2)),o);
  for(const s of NDALayout.stairs)stairGeometry(get(0,'escaleras'),s);
  for(const f of[0,1]){const b=get(f,'arqueria'),span=(x,z,length,ry=0)=>{const w=length-.9;const N=NDAVisualQuality.current().detail?14:8,arc=(a,h,g=0)=>Array.from({length:N+1},(_,i)=>{const t=Math.PI*(1-i/N);return[w/2+Math.cos(t)*(w/2-g),a+Math.sin(t)*(h-g)];});poly(b,[...arc(2.65,.86),[w,3.8],[0,3.8]],.30,P.light,x,0,z,ry);
   const sn=Math.sin(ry),cs=Math.cos(ry),off=.045;poly(b,[...arc(2.65,.86),...arc(2.65,.86,-.13).reverse()],.39,P.stone,x-sn*off,0,z-cs*off,ry);const cl=.13;poly(b,[[w/2-cl*.7,3.44],[w/2+cl*.7,3.44],[w/2+cl,3.74],[w/2-cl,3.74]],.44,P.stone,x-sn*.07,0,z-cs*.07,ry);};for(const z of[13.5,26.5]){const xs=[18.5,23.5,27.5,33.5,37.5,41.5];for(let i=1;i<xs.length;i++)span(xs[i-1]+.45,z-.15,xs[i]-xs[i-1]);}for(const x of[18.5,41.5]){const zs=[13.5,17.5,22.5,26.5];for(let i=1;i<zs.length;i++)span(x+.15,zs[i-1]+.45,zs[i]-zs[i-1],-Math.PI/2);}if(f)for(const o of LAYOUT_FURN.filter(o=>o.type===T.PILLAR))furnishing(b,o);}
  // Upper gallery balustrade follows the void; neither a door nor a prop can replace it.
  const rail=get(1,'barandales');for(const z of[13,27]){box(rail,30,1.05,z,24,.06,.06,P.iron);for(let x=18;x<42;x+=.4)box(rail,x,.52,z,.035,1.04,.035,P.iron);}for(const x of[18,42]){box(rail,x,1.05,20,.06,.06,14,P.iron);for(let z=13;z<27;z+=.4)box(rail,x,.52,z,.035,1.04,.035,P.iron);}box(rail,30,1.05,6,12,.07,.07,P.dark);for(let x=24;x<36;x+=.4)box(rail,x,.52,6,.045,1.04,.045,P.dark);
  // Only one retablo and one architectural cross, registered to the rebuilt chapel.
  const chapel=get(0,'capilla_arte');box(chapel,30,1.8,1.20,7,3.6,.35,P.dark);for(const x of[27,33]){box(chapel,x,2,1.48,.28,3.8,.30,P.gold);box(chapel,x,.35,1.5,.45,.7,.40,P.stone);}poly(chapel,[[-3.3,0],[3.3,0],[2.6,.8],[0,1.3],[-2.6,.8]],.28,P.gold,30,3.1,1.1);box(chapel,30,2.7,1.5,.13,1.65,.10,P.bone);box(chapel,30,2.98,1.51,.92,.13,.12,P.bone);
  for(let j=0;j<8;j++){const x=26.5+j;cylinder(chapel,x,1.04,1.75,.10,.075,.16,P.terra,6);cylinder(chapel,x,1.2,1.75,.12,.04,.18,0xd69a44,5);}
  // Chapel roof spans the actual double-height void only, adjoining the coro roof.
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(12,5),new THREE.MeshStandardMaterial({color:0x49352f,roughness:1,side:THREE.DoubleSide}));m.rotation.x=Math.PI/2;m.position.set(30,7.57,3.5);m.userData.f=1;floors[0].add(m);ceilMeshes.push(m);}
  const outdoor=get(0,'exterior');for(let z=40;z<58;z++)for(let x=0;x<60;x++){if(tileAt(0,x,z)===T.GATE){for(let j=0;j<4;j++)box(outdoor,x+.14+j*.24,1.5,z+.5,.035,3,.035,P.iron);box(outdoor,x+.5,2.7,z+.5,1,.055,.06,P.iron);}}
  const detail=NDAVisualQuality.current().detail;papelPicado(get(0,'papel_picado'),detail);for(const f of[0,1])for(const r of ROOMS[f])if(r.home&&!NDALayout.decorInstances?.some(i=>i.room===r.code&&NDALayout.decorAssets[i.asset].mount==='wall'))memories(get(f,'recuerdos_'+r.id),f,r);if(detail){for(const[x,z]of MACETAS)cylinder(get(0,'plantas'),x,.23,z,.27,.17,.46,P.terra,10);for(const f of[0,1])for(const [t,a,z,c,d]of FURN[f])if(t===T.TABLE&&z<39&&!NDALayout.decorInstances?.some(i=>{const o=NDALayout.obstacles.find(o=>o.id===i.support);return o&&o.floor===f&&a===o.rect[0]&&z===o.rect[1];})&&!world.loose.concat(world.items,world.devices||[],world.propPositions||[]).some(p=>p.f===f&&Math.hypot(p.x-a-.25,p.y-z-.25)<.65)){const b=get(f,'recuerdos'),x=a+.25,zz=z+.25;box(b,x,.81,zz,.28,.05,.21,P.teal);box(b,x+.05,.85,zz,.25,.03,.19,P.wine);cylinder(b,x+.45,.88,zz,.055,.055,.16,P.terra,6);}}
  const meshes=[];for(const[key,b]of batches){if(!b.p.length)continue;const m=b.mesh();m.userData.ceilingDetail=key.includes(':vigas_');if(key.includes(':ventana_'))m.userData.viewFloor=NDALayout.windows.find(w=>key.endsWith(w.id)).floor;floors[+key[0]].add(m);meshes.push(m);}
  const q=NDAVisualQuality.current(),mapa=q.dpr>=2?3072:q.detail?2048:1024,moon=new THREE.DirectionalLight(0xa9bdf2,1);moon.position.copy(LUNA_DIR).multiplyScalar(95).add(new THREE.Vector3(30,0,28));moon.target.position.set(30,0,28);moon.castShadow=true;Object.assign(moon.shadow.camera,{left:-40,right:40,top:30,bottom:-30,near:20,far:170});moon.shadow.mapSize.set(mapa,mapa);moon.shadow.bias=-.0004;moon.shadow.normalBias=.03;moon.shadow.radius=1.6;moon.shadow.autoUpdate=false;moon.shadow.needsUpdate=true;scene.add(moon,moon.target);
  return{version:NDALayout.version,zones:NDALayout.rooms.map(r=>r.key),meshes,triangles:meshes.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0),quality:NDAVisualQuality.preference,moon};
 }
 function buildDoors(){doorMeshes=[];const wood=STATIC_MATERIAL;exitMesh={material:wood.clone(),leaves:[]};for(const d of w.doors){if(d.arch)continue;const root=new THREE.Group(),vertical=d.o==='V',first=d.tiles[0],ext=!!d.ext,spring=ext?2.5:2.1,apex=ext?3.25:2.6;root.position.set(first[0]+(vertical?.5:0),0,first[1]+(vertical?0:.5));root.rotation.y=vertical?-Math.PI/2:0;floorGroups[d.f].add(root);const leaves=[];
   for(const sd of[-1,1]){const pivot=new THREE.Group();pivot.position.x=sd<0?.035:1.965;root.add(pivot);const left=sd<0,pts=left?[[0,.02],[.96,.02],[.96,apex-.04],[.325,spring+.16],[0,spring-.025]]:[[0,.02],[-.96,.02],[-.96,apex-.04],[-.325,spring+.16],[0,spring-.025]],shape=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false,curveSegments:1});const batch=new Batch('hoja_'+d.id+'_'+sd);batch.add(g,P.wood,0,0,-.038);box(batch,left?.46:-.46,1.35,0,.77,.075,.10,P.dark);const leaf=batch.mesh();if(ext)leaf.material=exitMesh.material;pivot.add(leaf);leaves.push(pivot);}
   const glow=new THREE.Mesh(new THREE.PlaneGeometry(.55,.55),new THREE.MeshBasicMaterial({map:handT,transparent:true,depthWrite:false,side:THREE.DoubleSide}));glow.position.set(.5,1.3,.055);leaves[0].add(glow);glow.visible=false;
   const ruda=new THREE.Mesh(new THREE.ConeGeometry(.12,.35,5),new THREE.MeshStandardMaterial({color:P.green,roughness:1}));ruda.position.set(.6,1.9,.08);leaves[0].add(ruda);ruda.visible=false;const ros=new THREE.Mesh(new THREE.TorusGeometry(.12,.02,4,6),new THREE.MeshStandardMaterial({color:P.bone,roughness:1}));ros.position.set(.6,1.7,.08);leaves[0].add(ros);ros.visible=false;doorMeshes.push({d,piv:leaves[0],leaves,glow,ruda,ros,base:-1.48});}
 }
 function buildHides(){spotMeshes=[];const wood=new THREE.MeshStandardMaterial({color:P.wood,roughness:1,flatShading:true}),dark=new THREE.MeshStandardMaterial({color:P.dark,roughness:1}),bone=new THREE.MeshStandardMaterial({color:P.bone,roughness:1});
  for(const[s,k]of SPOTS.map((s,k)=>[s,k])){const chest=/arcon|baul/.test(s.type),eye=chest?.78:1.5;s.eyeHeight=eye;const g=new THREE.Group();g.name='refugio_'+s.id;g.position.set(s.x+.5,0,s.y+.5);floorGroups[s.f].add(g);const model=NDAFurnitureArt.create(s.modelRef||'hide_'+s.id);model.rotation.y=-Math.atan2(s.hy-s.y-.5,s.hx-s.x-.5)+Math.PI/2;g.add(model);const{door,slit,lock,eyes}=model.userData.hide;spotMeshes.push({k,g,door,slit,lock,eyes});
  }
 }
 let drawerMeshes=[];
 function buildDrawers(world){drawerMeshes=[];for(const c of world.containers||[]){const root=new THREE.Group();root.name='cajon_'+c.id;root.position.set(c.x,0,c.y);root.rotation.y=Math.atan2(c.dx,c.dy);floorGroups[c.f].add(root);const slide=new THREE.Group();slide.position.y=c.h-.50+c.level*.15;root.add(slide);const model=NDAFurnitureArt.create('drawer_standard');model.position.z=.30;slide.add(model);drawerMeshes.push({id:c.id,slide});}}
 function updateDrawers(world,dt){for(const d of drawerMeshes){const c=world.containers?.[d.id];if(c)d.slide.position.z+=((c.open?.10:0)-d.slide.position.z)*Math.min(1,dt*9);}}
 return{LUNA:LUNA_DIR,MACETAS,stairMesh(s){const b=new Batch('escalera_editor_'+s.id);stairGeometry(b,s);return b.mesh();},build,buildDoors,buildHides,buildDrawers,updateDrawers,bookMesh,mergeProp,ownsPoint:()=>true,replacesTile:()=>true};
})();
