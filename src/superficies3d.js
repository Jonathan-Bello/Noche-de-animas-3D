// ================= v2.3 · Superficies: cada material de la casona se ve como lo que es =================
// Muros con guardapolvo, encalado roto y adobe; cantera con juntas; mosaico de pasta; tablones; fierro; piso mojado.
// No hay imágenes: el color de cada triángulo dice de qué está hecho y el dibujo se calcula por posición.
// El mundo se queda «casi normal» a propósito: lo único fotográfico del juego son los sustos (realista3d.js).
const NDASurf = globalThis.NDASurf = (() => {
  const K = { mate: 0, madera: 1, cantera: 2, muro: 3, laja: 4, pasta: 5, capilla: 6, duela: 7, techo: 8, fierro: 9, laton: 10, agua: 12, barro: 13, hoja: 14, tela: 15, tierra: 16, teja: 17, lamina: 18, fachada: 19 };
  const PAL = { 0x66412b: 1, 0x8e603a: 1, 0x412a20: 1, 0xbca480: 2, 0xd5c3a4: 2, 0x927d62: 2, 0x877b6c: 4, 0x958979: 4, 0xbdb6a0: 5, 0x6b7975: 5, 0x8d7771: 6, 0x826d69: 6, 0x8b6a4e: 7, 0x49352f: 8, 0x302c31: 9, 0xba8d49: 10, 0x274c58: 12, 0xa15c3a: 13, 0x3f5941: 14, 0x6b2030: 15, 0x315c5b: 15 };
  const col = new THREE.Color(), kindOf = hex => PAL[hex] || 0, kindOfRGB = (r, g, b) => kindOf(col.setRGB(r, g, b).getHex());
  const U = { uAO: { value: null }, uAOk: { value: 0 }, uMoj: { value: 0.55 } }; // compartidos por todos los materiales

  // ---------- sombra de contacto: qué tan arrinconado está cada punto del piso (muros y muebles, los dos pisos) ----------
  const AO = { px: 8 };
  function buildAO() {
    const p = AO.px, WW = W * p, HH = 58 * p, c = document.createElement('canvas'); c.width = WW; c.height = HH * 2; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, WW, HH * 2);
    for (const f of [0, 1]) { const paso = document.createElement('canvas'); paso.width = WW; paso.height = HH; const q = paso.getContext('2d');
      q.fillStyle = '#fff'; for (let z = 0; z < 40; z++) for (let i = 0; i < W; i++) if (tileAt(f, i, z) === T.WALL) q.fillRect(i * p, z * p, p, p);
      for (const o of NDALayout.obstacles) if (o.floor === f && o.kind !== 'prop') { const [a, b, d, e] = o.rect; q.fillStyle = `rgba(255,255,255,${o.type === T.TABLE || o.kind === 'chair' ? 0.62 : 0.95})`; q.fillRect(a * p, b * p, (d - a) * p, (e - b) * p); }
      if (!f) { const v = NDALayout.exterior.van.position; q.fillStyle = '#fff'; q.fillRect((v[0] - 2.4) * p, (v[1] - 1.1) * p, 5.4 * p, 2.2 * p); }
      x.save(); x.beginPath(); x.rect(0, f * HH, WW, HH); x.clip(); x.globalCompositeOperation = 'lighter';
      for (const [bl, al] of [[2.2, 0.5], [6, 0.5]]) { x.filter = `blur(${bl}px)`; x.globalAlpha = al; x.drawImage(paso, 0, f * HH); } x.restore(); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; if (U.uAO.value) U.uAO.value.dispose(); U.uAO.value = t; U.uAOk.value = 1;
  }

  // ruido guardado en un cubo de 32³: una lectura en lugar de ocho cuentas; así el detalle sale barato
  function cubo() { const n = 32, d = new Uint8Array(n * n * n); let q = 9177; for (let i = 0; i < d.length; i++) { q = (q * 16807) % 2147483647; d[i] = (q >> 8) & 255; } const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
  U.uR = { value: cubo() }; U.uT = { value: 0 };
  // AF y AM: en calidad ligera, el detalle fino no se lee (vale su promedio, o la mancha que ya se leyó)
  const RUIDO = `
#ifdef NDA_RELIEVE
#define AF(x) (x)
#define AM(x) (x)
#define AG 1.
#else
#define AF(x) .5
#define AM(x) mancha
#define AG 3.
#endif
uniform highp sampler3D uR;
float aH2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float aN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uR,(i+f+.5)/32.).r;}
float aN2(vec2 p){return aN(vec3(p,7.));}
float junta(vec2 q,vec2 b,float g){vec2 d=(.5-abs(q-.5))*b;return smoothstep(g*.35,g,min(d.x,d.y));}`;
  // vP: posición dentro de su piso; vWy: altura en el mundo, para saber de qué piso es
  const FRAG = `
{ vec3 P=vNP; vec3 gN=normalize(cross(dFdx(P),dFdy(P))); vec3 aN_=abs(gN); float k0=floor(vNK+.5), hy=mod(P.y+.002,NDA_FH);
  float mp=length(fwidth(P)); float fino=1.-smoothstep(.012,.05,mp), medio=1.-smoothstep(.05,.18,mp);
  bool plano=aN_.y>.7; vec2 uv=plano?P.xz:(aN_.x>aN_.z?vec2(P.z,P.y):vec2(P.x,P.y)); vec3 c=diffuseColor.rgb; float h=0.,ro=roughnessFactor,me=0.;
  float mancha=aN(P*.85+3.),grano=AF(mix(.5,aN2(uv*34.+gN.xz*7.),fino));
  if(k0==1.){ // madera: veta a lo largo, poros y desgaste en claro
    vec3 q=plano?P*vec3(2.2,1.,21.):P*vec3(19.,1.7,19.); float v=aN(q+mancha*2.),v2=AF(aN(q*2.7+5.)); c*=.70+.44*v+.14*(v2-.5); c=mix(c,c*vec3(.45,.40,.38),smoothstep(.70,.78,AF(aN(q*.6+11.)))*.55*medio); h=(v*.5+v2*.35)*.0035; ro=.62+.22*v; }
  else if(k0==2.){ // cantera: bloques con junta, picada y porosa
    vec2 b=vec2(.86,.43); vec2 q=uv/b; q.x+=mod(floor(q.y),2.)*.5; float j=junta(fract(q),b,.022),t=aH2(floor(q)+3.); float g=aN(P*7.),pic=smoothstep(.66,.86,AF(aN(P*61.)*.7+.3*aN(P*23.)))*fino;
    c*=mix(1.,.86+.26*t,medio*.8)*(.80+.34*g)*(1.-.30*pic); c=mix(c*.52,c,mix(1.,j,medio*.75)); h=(j*.009+g*.005-pic*.0022); ro=.92; }
  else if(k0==3.||k0==19.){ // muro encalado: guardapolvo pintado, humedad, grietas y pedazos caídos que dejan ver el adobe
    float fac=k0==19.?1.:0.; float alto=1.06+.02*AF(aN2(uv*vec2(6.,1.))), z=1.-smoothstep(alto-.006,alto+.006,hy), raya=smoothstep(alto+.022,alto+.028,hy)*(1.-smoothstep(alto+.060,alto+.066,hy));
    vec3 oscuro=mix(c*vec3(.42,.36,.36),vec3(.085,.040,.036),.45); vec3 pin=mix(c,oscuro,z); pin=mix(pin,oscuro*1.25,raya*medio);
    float m1=aN(P*1.9+7.),m2=AF(aN(P*5.3+1.)); pin*=(.70+.50*mancha)*(.86+.24*m1)*(.95+.10*grano);
    float chorro=smoothstep(.56,.80,aN(vec3(uv.x*4.2,P.y*.32,gN.x*9.+2.)))*smoothstep(1.1,3.7,hy); pin*=1.-.42*chorro;                 // escurrimientos que bajan del techo
    float hum=smoothstep(.50,.78,AM(aN(P*vec3(.5,.35,.5)+9.))+.24*(1.-smoothstep(0.,1.3,hy))-.05); pin=mix(pin,pin*vec3(.62,.66,.58)+vec3(.018,.022,.016),hum*.62); // humedad que sube del piso
    float n=aN(P*vec3(.62,.75,.62)+21.)+.30*(m1-.5)+.16*(m2-.5)+.10*(1.-smoothstep(0.,.9,hy))+fac*.035, d=n-.765, roto=smoothstep(0.,.012,d), filo=smoothstep(-.030,0.,d)*(1.-roto);
    vec2 b=vec2(.34,.115),q=uv/b; q.x+=mod(floor(q.y),2.)*.5; float j=junta(fract(q),b,.016),t=aH2(floor(q)); vec3 adobe=mix(vec3(.052,.034,.024),mix(vec3(.205,.092,.050),vec3(.150,.085,.055),t),mix(.75,j,medio))*(.72+.5*m2);
    c=mix(pin,adobe,roto); c=mix(c,vec3(.42,.37,.31)*(.7+.4*m2),filo*.42);
    float gr=abs(AF(aN(P*vec3(1.25,.95,1.25)+31.))*AG-.5)+.45*abs(m1-.5)*.12; float grieta=(1.-smoothstep(.0,.0065+mp*.12,gr))*(1.-roto)*medio*smoothstep(.42,.60,AF(aN(P*.6+40.))); c*=1.-.62*grieta;
    h=(1.-roto)*.016+roto*j*.007+(m2*.0045+grano*.0012)*(1.-roto)-grieta*.007; ro=.90-.18*hum; }
  else if(k0==4.){ // laja del patio y los corredores: juntas con musgo, desgaste y charcos que agarran la luna
    vec2 b=vec2(.5,.5),q=uv/b; q.x+=mod(floor(q.y),2.)*.5; float j=junta(fract(q),b,.024),t=aH2(floor(q)+8.),g=aN(P*6.); c*=(.72+.36*t)*(.80+.36*g)*(.9+.2*grano);
    float mus=smoothstep(.46,.74,mancha); c=mix(mix(c*.38,vec3(.030,.044,.020),mus*.8),c,mix(1.,j,medio*.9)); float ag=smoothstep(.60,.70,aN(vec3(P.xz*.42,4.))+.05*g)*uMoj; c*=1.-.42*ag; ro=mix(.80-.18*t,.10,ag); h=mix(j*.008+g*.0035,0.,ag); me=0.; }
  else if(k0==5.){ // mosaico de pasta: estrella y cuartos de círculo, como en las casas viejas
    vec2 q=uv*2.; vec2 l=fract(q)-.5; vec2 id=floor(q); float r=length(l),e=length(abs(l)-.5); vec3 a=c, bb=mix(vec3(.15,.045,.035),vec3(.045,.105,.115),step(.5,fract((id.x+id.y)*.5)));
    float est=1.-smoothstep(-.01,.01,abs(l.x)+abs(l.y)-.24+.06*cos(atan(l.y,l.x)*8.)), esq=1.-smoothstep(-.008,.008,abs(e-.30)-.035), cen=1.-smoothstep(-.006,.006,r-.07);
    c=mix(a,bb,mix(.35,1.,medio)*max(est*(1.-cen),esq)*.88); float j=junta(fract(q),vec2(.5),.010); c*=mix(.55,1.,mix(1.,j,medio)); c*=.76+.34*mancha; c*=.94+.12*grano; ro=.34+.30*mancha; h=j*.003; }
  else if(k0==6.){ vec2 b=vec2(1.),q=uv; float j=junta(fract(q),b,.02),g=aN(P*4.); float ve=1.-smoothstep(0.,.05,abs(aN(P*1.7+g)-.5)); c*=(.78+.34*g); c=mix(c,c*1.5,ve*.25*medio); c*=mix(1.,mix(.45,1.,j),medio); ro=.30+.35*mancha; h=j*.005; }
  else if(k0==7.){ // duela: tablones de largo distinto, juntas negras y brillo gastado
    float fila=floor(uv.y/.17); vec2 b=vec2(1.7,.17),q=vec2(uv.x/b.x+aH2(vec2(fila,2.))*7.,uv.y/b.y); float j=junta(fract(q),b,.009),t=aH2(floor(q)+1.7),v=aN(vec3(uv.x*2.4+t*30.,t*9.,uv.y*40.)),v2=AF(aN(vec3(uv.x*7.+t*9.,3.,uv.y*110.)));
    c*=(.58+.46*t)*(.72+.42*v+.16*(v2-.5)*fino); c=mix(c*.18,c,mix(1.,j,medio)); c*=.78+.34*mancha; ro=mix(.42,.80,v*.6+mancha*.4); h=j*.007+v*.0022; }
  else if(k0==8.){ // techo de tabla sobre vigas, ahumado
    float ta=floor(uv.x/.24); vec2 b=vec2(.24,2.6),q=vec2(uv.x/b.x,uv.y/b.y+aH2(vec2(ta,5.))*5.); float j=junta(fract(q),b,.012),t=aH2(floor(q)),v=aN(vec3(uv.x*34.,2.,uv.y*2.+t*20.)); c*=1.55*(.60+.45*t)*(.72+.40*v); c=mix(c*.2,c,mix(1.,j,medio)); c*=.62+.5*mancha; ro=.9; h=j*.010+v*.003; }
  else if(k0==9.){ float ox=smoothstep(.52,.74,aN(P*5.)+.2*(grano-.5)); c=mix(c*1.05,vec3(.115,.045,.020),ox*.55); ro=mix(.42,.9,ox); me=mix(.35,0.,ox); h=ox*.002; }
  else if(k0==10.){ float ox=smoothstep(.48,.80,aN(P*9.)); c=mix(c,c*vec3(.45,.52,.42),ox*.55); ro=mix(.32,.72,ox); me=.30*(1.-ox); }
  else if(k0==12.){ float o=aN(vec3(P.xz*5.,uT*.55))+.5*aN(vec3(P.xz*13.-uT*.3,uT*.9)); c*=.35+.25*o; ro=.05; h=o*.010; }
  else if(k0==13.){ float a=aN(P*vec3(3.,22.,3.)); c*=(.72+.36*a)*(.82+.3*mancha); ro=.78; h=a*.002; }
  else if(k0==14.){ c*=.60+.75*aN(P*9.); ro=.72; }
  else if(k0==15.){ vec2 q=uv*vec2(120.,120.); float te=mix(.5,.5+.25*(sin(q.x)+sin(q.y))*.5,fino); c*=(.74+.40*te)*(.78+.36*mancha); ro=.96; h=te*.0012; }
  else if(k0==16.){ // tierra del jardín: hojas secas, piedritas y pasto ralo
    float a=aN(vec3(P.xz*1.3,1.)),b2=aN(vec3(P.xz*7.,2.)),b3=aN(vec3(P.xz*27.,6.)),p2=smoothstep(.83,.88,aN(vec3(P.xz*21.,5.)))*fino; vec3 pa=vec3(.036,.052,.020); c*=(.52+.50*b2)*(.62+.62*b3); c=mix(c,pa*(.5+.9*b3),smoothstep(.40,.72,a+.18*(b2-.5))*.8); c=mix(c,vec3(.105,.095,.080),p2*.7); ro=.96; h=b2*.012+b3*.005+p2*.006; }
  else if(k0==17.){ float f0=fract(uv.x/.22),ca=sin(f0*3.1416),fi=fract(uv.y/.36); c*=(.42+.72*ca)*(.62+.5*aH2(floor(vec2(uv.x/.22,uv.y/.36))))*(.55+.45*smoothstep(0.,.12,fi)); ro=.86; h=ca*.04+fi*.012; }
  else if(k0==18.){ float ab=1.-smoothstep(.45,1.25,P.y),su=smoothstep(.40,.85,aN(P*vec3(2.3,5.,2.3))*.7+.3*aN(P*11.)+.22*ab); c=mix(c,c*vec3(.55,.47,.38),su*.55*(.35+.65*ab)); float ox=smoothstep(.71,.77,aN(P*4.3+2.)*.55+aN(P*15.)*.45+.16*ab)*medio; c=mix(c,vec3(.13,.050,.022),ox*.8); float ra=smoothstep(.80,.86,aN(vec3(P.x*2.,P.y*70.,P.z*2.)))*fino; c*=1.-.18*ra; ro=mix(.36,.85,max(su*.6,ox)); me=0.; h=ox*.0015; }
  else { c*=(.86+.22*mancha)*(.95+.10*grano); }
  // rincones: el piso se oscurece junto a muros y muebles; los muros, donde se juntan
  if(uAOk>.5&&P.x>.5&&P.x<59.5&&P.z>.5&&P.z<57.5){ float pi=step(NDA_FH-.02,vNW.y); vec2 q=P.xz+gN.xz*.34; float oc=texture2D(uAO,vec2(q.x/60.,(q.y+pi*58.)/116.)).r; float a=plano?(gN.y>0.?smoothstep(.10,.95,oc)*step(hy,.12):0.):smoothstep(.42,.95,oc); c*=1.-.62*a; }
  if(!plano){ float su=1.-smoothstep(0.,.34,hy),te=smoothstep(NDA_FH-.7,NDA_FH,hy); c*=1.-.34*su-.26*te; }
  diffuseColor.rgb=c; roughnessFactor=clamp(mix(ro,max(ro,.80),smoothstep(.012,.05,mp)*(k0==12.?0.:1.)),.05,1.); metalnessFactor=me;
#ifdef NDA_RELIEVE
  { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); float hx=dFdx(h),hz=dFdy(h); vec3 r1=cross(dy,normal),r2=cross(normal,dx); float de=dot(dx,r1); vec3 g=sign(de)*(hx*r1+hz*r2); normal=normalize(abs(de)*normal-g*1.6*(1.-smoothstep(.007,.034,mp))); }
#endif
}`;
  // las luces de punto no atraviesan muros (luz3d.js): necesita la posición en el mundo
  function luzEn(sh, detail) { const X = globalThis.NDASurf.luz;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNW;').replace('#include <project_vertex>', '#include <project_vertex>\nvNW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n#define NDA_FH ${FH.toFixed(3)}\n${detail ? '#define NDA_RELIEVE' : ''}\nvarying vec3 vNW;\n` + (X ? X.head : '')); if (X) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', 'vec3 gW=normalize(cross(dFdx(vNW),dFdy(vNW)));\n' + X.chunk); }
  function soloLuz(m, detail) { if (!m || m.userData.superficie || !m.isMeshStandardMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return m; m.userData.superficie = true; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); luzEn(sh, detail); }; m.customProgramCacheKey = () => 'nda-luz-' + (detail ? 1 : 0); m.needsUpdate = true; return m; }
  function apply(m, detail) {
    if (!m || m.userData.superficie || !m.isMeshStandardMaterial) return m; m.userData.superficie = true;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); luzEn(sh, detail);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK;varying vec3 vNP;varying float vNK;').replace('#include <project_vertex>', '#include <project_vertex>\nvNP=transformed;vNK=aK;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uAO;uniform float uAOk,uMoj,uT;varying vec3 vNP;varying float vNK;` + RUIDO).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + FRAG); };
    m.customProgramCacheKey = () => 'nda-sup-' + (detail ? 1 : 0); m.needsUpdate = true; return m;
  }
  // junta muchas piezas en una sola malla: menos dibujos por cuadro. duro = aristas planas, liso = normales suaves
  const M = {}, base = liso => { if (!M[liso]) M[liso] = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: !liso, roughness: 0.9, metalness: 0 }); return M[liso]; };
  class Lote { constructor(liso) { this.liso = liso ? 1 : 0; this.p = []; this.n = []; this.c = []; this.k = []; this.m = new THREE.Matrix4(); }
    // pos, giro (Euler XYZ), escala; kind manda sobre el color
    add(geo, color, kind, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.m)); const a = g.attributes.position.array, b = g.attributes.normal.array, v = new THREE.Color(color), kk = kind === undefined ? kindOf(v.getHex()) : kind; for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.n.push(b[i], b[i + 1], b[i + 2]); this.c.push(v.r, v.g, v.b); this.k.push(kk); } g.dispose(); if (g !== geo) geo.dispose(); return this; }
    box(x, y, z, w, h, d, color, kind, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, kind, x, y, z, rx, ry, rz); }
    cil(x, y, z, r1, r2, h, color, kind, rx, ry, rz, seg) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg || 12), color, kind, x, y, z, rx, ry, rz); }
    mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat || base(this.liso)); m.castShadow = m.receiveShadow = true; return m; } }
  // material propio para piezas sueltas (camioneta, teles, jardín): un color y una superficie
  const mat = (color, kind, extra) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, flatShading: true }, extra || {})); m.userData.kind = kind; return m; };
  const tag = (geo, kind) => { geo.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(kind), 1)); return geo; };
  return { K, kindOf, kindOfRGB, apply, soloLuz, buildAO, mat, tag, U, PAL, Lote, base, RUIDO };
})();
