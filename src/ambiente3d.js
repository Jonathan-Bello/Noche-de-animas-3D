// ================= v2.0 · Ambiente: luz con volumen, polvo en el haz, brasas, pétalos y muros con textura =================
// Se conserva el estilo de aristas duras: el grano son cuadros gruesos y las partículas, rombos. En calidad ligera va lo mínimo.
const AMB_COL = { luna: 0x8ea6ff, foco: 0xffcb90, caza: 0xff3a24, noche: 0x0a0c20 };
let ambi = null;
const AMB_CAPS = () => { const d = NDAVisualQuality.current(); return !d.detail ? { polvo: 130, petalos: 40, bruma: 0, conos: false, luna: false } : { polvo: d.dpr >= 2 ? 620 : 420, petalos: 110, bruma: 9, conos: true, luna: true }; };

// ---------- grano, mugre y sombra de rincón en muros y muebles (sin imágenes: se calcula por posición) ----------
const AMB_NOISE = `
float aH(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float aN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(aH(i),aH(i+vec3(1,0,0)),f.x),mix(aH(i+vec3(0,1,0)),aH(i+vec3(1,1,0)),f.x),f.y),mix(mix(aH(i+vec3(0,0,1)),aH(i+vec3(1,0,1)),f.x),mix(aH(i+vec3(0,1,1)),aH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function ambGrime(m) {
  if (!m || m.userData.grano || !m.isMeshStandardMaterial) return; m.userData.grano = true;
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAmbW;').replace('#include <project_vertex>', '#include <project_vertex>\nvAmbW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAmbW;' + AMB_NOISE).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 gN=normalize(cross(dFdx(vAmbW),dFdy(vAmbW))); float vert=1.-smoothstep(.35,.7,abs(gN.y)), hy=mod(vAmbW.y+.002,${FH.toFixed(2)});
  vec3 q=floor((vAmbW+gN*.01)*14.)/14.;                              // cuadros de 7 cm: se ve pintado a mano, no fotográfico
  float grano=aH(q*57.), mancha=aN(vAmbW*.9+3.), veta=aN(q*vec3(3.2,.7,3.2));
  float k=mix(.90,1.08,grano)*mix(.72,1.12,smoothstep(.2,.8,mancha))*mix(.93,1.05,veta);
  float bajo=1.-smoothstep(0.,.75,hy), alto=smoothstep(${(FH - 0.9).toFixed(2)},${FH.toFixed(2)},hy);
  k*=1.-vert*(.38*bajo+.30*alto);                                    // la mugre sube del piso y baja de las vigas
  float hum=vert*smoothstep(.62,.8,aN(vec3(vAmbW.x*.35,vAmbW.y*.18,vAmbW.z*.35)+9.))*.35; // salitre
  diffuseColor.rgb=mix(diffuseColor.rgb*k,vec3(.30,.29,.27),hum*.5); }`); };
  m.customProgramCacheKey = () => 'nda-grano'; m.needsUpdate = true;
}

// ---------- texturas y materiales de luz ----------
function ambGlowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(0.6, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const ambCone = (color, power) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(color) }, uP: { value: power } },
  vertexShader: 'varying float vD;varying vec3 vN,vV;void main(){vD=1.-uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 uC;uniform float uP;varying float vD;varying vec3 vN,vV;void main(){float e=abs(dot(normalize(vN),normalize(vV)));float a=pow(e,1.6)*pow(1.-vD,1.5)*smoothstep(0.,.06,vD)*uP;gl_FragColor=vec4(uC*a,1.);}' });
// cono con la punta en el origen, abierto hacia +Z y de largo 1
function ambConeGeo(rad, seg) { const g = new THREE.CylinderGeometry(0.004, rad, 1, seg, 1, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2); return g; }

const AMB_DUST_VS = `uniform float uT,uCaza,uDpr;uniform vec3 uCam,uFp,uFd;uniform float uFc,uFi;uniform vec4 uL[4];attribute float aS;varying vec3 vC;
void main(){vec3 box=vec3(13.,4.2,13.);vec3 dr=vec3(sin(uT*.21+aS*40.)*.5,-uT*.045+sin(uT*.5+aS*23.)*.10,cos(uT*.17+aS*31.)*.5);if(uCaza>.5)dr.y=uT*.5*(.5+aS);
vec3 p=mod(position*box+dr-uCam+box*.5,box)-box*.5+uCam;vec3 d=p-uFp;float l=length(d);float c=dot(d/max(l,.001),uFd);
float b=uFi*smoothstep(uFc,uFc+.05,c)*(1.-smoothstep(1.,11.,l))*smoothstep(.25,.9,l)*1.1;vec3 col=vec3(1.,.90,.70)*b;
for(int i=0;i<4;i++){float q=uL[i].w*(1.-smoothstep(.4,5.5,distance(p,uL[i].xyz)));col+=vec3(1.,.72,.40)*q*.42;}
if(uCaza>.5&&aS>.55)col+=vec3(1.,.20,.06)*(.45+.4*sin(uT*9.+aS*80.));
vec4 mv=viewMatrix*vec4(p,1.);col*=smoothstep(.35,1.1,-mv.z)*(1.-smoothstep(6.,9.,-mv.z)*.6);vC=col;gl_Position=projectionMatrix*mv;float m=max(col.r,col.b);gl_PointSize=m<.02?0.:uDpr*(.55+aS*.9)*17./max(.6,-mv.z);if(m<.02)gl_Position=vec4(2.,2.,2.,1.);}`;
const AMB_DUST_FS = 'varying vec3 vC;void main(){vec2 q=abs(gl_PointCoord-.5);if(q.x+q.y>.5)discard;gl_FragColor=vec4(vC*.62,1.);}';
const AMB_EMBER_VS = `uniform float uT,uDpr;attribute vec4 aE;varying float vA;void main(){float k=fract(uT*(.22+aE.w*.2)+aE.x);vec3 p=position+vec3(sin(k*6.+aE.y*9.)*.07*k,k*(.35+aE.w*.5),cos(k*5.+aE.z*9.)*.07*k);vec4 mv=viewMatrix*vec4(p,1.);vA=(1.-k)*smoothstep(0.,.1,k);gl_Position=projectionMatrix*mv;gl_PointSize=uDpr*(1.-k*.6)*13./max(.5,-mv.z);}`;
const AMB_EMBER_FS = 'varying float vA;void main(){vec2 q=abs(gl_PointCoord-.5);if(q.x+q.y>.5)discard;gl_FragColor=vec4(vec3(1.,.50,.14)*vA,1.);}';
const AMB_PETAL_VS = `uniform float uT;uniform vec4 uR;uniform float uTop;attribute vec4 aP;varying vec3 vC;varying float vF;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){float v=.22+aP.w*.22,h=uTop-mod(uT*v+aP.y*uTop*3.,uTop*1.35);float suelo=step(h,.03);h=max(h,.03);float t=suelo>.5?aP.x*50.:uT*(.8+aP.w)+aP.x*50.;
vec3 q=ry(t)*rx(suelo>.5?0.:t*1.3)*position;vec3 c=vec3(uR.x+aP.x*uR.z,h,uR.y+aP.z*uR.w);if(suelo<.5)c.xz+=vec2(sin(uT*.7+aP.y*30.),cos(uT*.6+aP.x*30.))*.45;
vC=mix(vec3(1.,.42,.05),vec3(1.,.66,.12),aP.w);if(aP.y>.86)vC=vec3(.80,.12,.42);vec4 mv=viewMatrix*vec4(q+c,1.);vF=1.-smoothstep(16.,34.,-mv.z);gl_Position=projectionMatrix*mv;}`;
const AMB_PETAL_FS = 'varying vec3 vC;varying float vF;uniform float uB;void main(){gl_FragColor=vec4(vC*uB*vF,1.);}';

// ---------- armar la escena ----------
const _buildHouseAmb = buildHouse;
buildHouse = function () {
  _buildHouseAmb(); const cap = AMB_CAPS(), G = new THREE.Group(); scene.add(G); ambi = { G, cap, dust: null, lamps: [], halos: [], t: 0 };
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
  scene.background.setHex(AMB_COL.noche); scene.fog.color.setHex(AMB_COL.noche);
  const seen = new Set(); if (cap.conos) floorGroups.forEach(g => g.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.vertexColors && !seen.has(o.material)) { seen.add(o.material); ambGrime(o.material); } }));
  const glow = ambi.glow = ambGlowTex(), dpr = renderer.getPixelRatio() * renderer.domElement.clientHeight / 620 || 1, noCull = m => { m.frustumCulled = false; G.add(m); return m; };
  { // polvo: solo se ve donde le da la luz
    const n = cap.polvo, p = new Float32Array(n * 3).map(() => Math.random()), s = new Float32Array(n).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    ambi.dust = noCull(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: AMB_DUST_VS, fragmentShader: AMB_DUST_FS,
      uniforms: { uT: { value: 0 }, uCaza: { value: 0 }, uDpr: { value: dpr }, uCam: { value: new THREE.Vector3() }, uFp: { value: new THREE.Vector3() }, uFd: { value: new THREE.Vector3(0, 0, 1) }, uFc: { value: Math.cos(0.5) }, uFi: { value: 0 }, uL: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } } }))); }
  { // brasas y resplandor de las velas
    const pos = []; candleMeshes.forEach(c => { const cg = c.flame.parent; if (cg.visible) pos.push([cg.position.x, c.f * FH + cg.position.y + 0.36, cg.position.z, c.f]); }); const a = w.altarSurface; for (let k = 0; k < 4; k++) pos.push([a.x - 0.27 + k * 0.18, a.f * FH + a.h + 0.4, a.y + 0.12, a.f]);
    ambi.velas = pos; const per = cap.conos ? 5 : 2, n = pos.length * per, p = new Float32Array(n * 3), e = new Float32Array(n * 4).map(() => Math.random()); for (let i = 0; i < n; i++) p.set(pos[Math.floor(i / per)].slice(0, 3), i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 4));
    ambi.ember = noCull(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: AMB_EMBER_VS, fragmentShader: AMB_EMBER_FS, uniforms: { uT: { value: 0 }, uDpr: { value: dpr } } })));
    ambi.velaGlow = pos.map(q => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff9a3c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(q[0], q[1], q[2]); s.scale.setScalar(0.9); s.userData.f = q[3]; G.add(s); return s; }); }
  { // pétalos de cempasúchil que caen en el patio y se quedan en el piso
    const r = ROOMS[0][RID[0].patio].r, n = cap.petalos, g = new THREE.InstancedBufferGeometry(), a = 0.055; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-a, 0, 0, 0, 0.01, a * 1.5, a, 0, 0, -a, 0, 0, a, 0, 0, 0, 0.01, -a * 0.9]), 3)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); g.instanceCount = n;
    ambi.petal = noCull(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: AMB_PETAL_VS, fragmentShader: AMB_PETAL_FS, uniforms: { uT: { value: 0 }, uB: { value: 0.4 }, uTop: { value: 8 }, uR: { value: new THREE.Vector4(r[0] + 0.5, r[1] + 0.5, r[2] - r[0], r[3] - r[1]) } } }))); 
    if (cap.luna) { const c = [(r[0] + r[2] + 1) / 2, (r[1] + r[3] + 1) / 2], half = Math.min(r[2] - r[0], r[3] - r[1]) / 2;
      const L = ambi.moon = new THREE.SpotLight(AMB_COL.luna, 95, 34, Math.atan(half / 17), 0.55, 1); L.position.set(c[0] + 2, 17, c[1] - 2); L.target.position.set(c[0], 0, c[1]); G.add(L, L.target);
      const shaft = new THREE.Mesh(ambConeGeo(Math.min(half * 0.95, 5.5), 20), ambCone(AMB_COL.luna, 0.085)); shaft.scale.set(1, 1, 17); shaft.position.copy(L.position); shaft.lookAt(c[0], 0, c[1]); ambi.shaft = noCull(shaft);
      ambi.mist = Array.from({ length: cap.bruma }, (_, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x7f8fc8, transparent: true, opacity: 0.075, depthWrite: false, fog: false })); s.scale.set(7, 2.6, 1); s.userData = { x: r[0] + Math.random() * (r[2] - r[0]), z: r[1] + Math.random() * (r[3] - r[1]), k }; if (k > 5) Object.assign(s.userData, { x: 14 + Math.random() * 18, z: 44 + Math.random() * 8 }); G.add(s); return s; }); } }
  { // cielo: estrellas y luna
    const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, h = 0.12 + Math.random() * 1.3; p.set([Math.cos(a) * Math.cos(h) * 150, Math.sin(h) * 150, Math.sin(a) * Math.cos(h) * 150], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    ambi.sky = new THREE.Group(); G.add(ambi.sky); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xb8c4ff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })); st.frustumCulled = false; ambi.sky.add(st);
    const mo = new THREE.Mesh(new THREE.CircleGeometry(6, 9), new THREE.MeshBasicMaterial({ color: 0xf6efd8, fog: false })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x9fb0ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); mo.position.set(40, 92, -95); mo.lookAt(0, 0, 0); halo.position.copy(mo.position); halo.scale.setScalar(52); ambi.sky.add(halo, mo); }
  // resplandor y cono de cada foco prendido
  ambi.halos = roomLights.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: AMB_COL.foco, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(1.9); s.visible = false; G.add(s); let c = null; if (cap.conos) { c = new THREE.Mesh(ambConeGeo(1.9, 14), ambCone(AMB_COL.foco, 0.11)); c.rotation.x = Math.PI / 2; c.scale.set(1, 1, 3); c.visible = false; G.add(c); } return { s, c }; });
  // haz de la linterna
  if (cap.conos) { ambi.beams = [flash, ...botFlashes].map((L, k) => { const m = new THREE.Mesh(ambConeGeo(Math.tan(0.44), 22), ambCone(0xffdca0, k ? 0.09 : 0.17)); m.visible = false; m.frustumCulled = false; G.add(m); return { L, m, len: k ? 7 : 8.5 }; }); }
};

// ---------- cada cuadro ----------
const ambDir = new THREE.Vector3();
const _updateSceneAmb = updateScene;
updateScene = function (t, dt) {
  _updateSceneAmb(t, dt); if (!ambi || !w || !scene || ambi.G.parent !== scene) return; const vk = viewKind(), inv = vk === 'inv', V = viewer(), A = ambi, vf = V ? V.f : 0;
  const inside = V && !(V.f === 0 && V.y >= 39), hunt = !!(w.g.hunt && inside);
  if (inv) { // de noche manda la luz de verdad: el ambiente baja y se enfría
    ambient.intensity = 1.25; ambient.color.setHex(hunt ? 0x4a2236 : 0x37406e); hemi.intensity = 0.5; scene.fog.near = 9; scene.fog.far = 32; flash.intensity *= 1.75; flash.angle = 0.47; flash.penumbra = 0.85; flash.distance = 20; }
  { // la linterna rebota: alrededor del círculo se adivinan los muebles, sin quitarle miedo a lo que queda lejos
    if (!A.rebote) { A.rebote = new THREE.PointLight(0xffe0b0, 0, 7.5, 1.3); A.G.add(A.rebote); } const L = A.rebote, on = inv && flash.visible !== false && flash.intensity > 0.5; ambDir.copy(flash.target.position).sub(flash.position).normalize();
    L.intensity = on ? Math.min(2.6, flash.intensity * 0.085) : 0; L.color.copy(flash.color); L.position.copy(flash.position).addScaledVector(ambDir, 0.9); }
  scene.fog.color.setHex(hunt ? 0x1c0710 : AMB_COL.noche);
  roomLights.forEach((p, k) => { const h = A.halos[k], lampOn = p.intensity > 0 && p.distance === 13; if (lampOn) { const z = 1 + Math.sin(t * 21 + k * 3) * 0.02 + (Math.sin(t * 2.3 + k * 7) > 0.985 ? -0.35 : 0); p.intensity *= (hunt ? 0.85 : 1.3) * z; p.distance = 15; p.color.setHex(hunt ? AMB_COL.caza : AMB_COL.foco); }
    h.s.visible = lampOn; if (h.c) h.c.visible = lampOn; const u = A.dust.material.uniforms.uL.value[k]; u.set(p.position.x, p.position.y - 0.6, p.position.z, lampOn ? 1 : 0);
    if (lampOn) { h.s.position.copy(p.position); h.s.position.y += 0.1; h.s.material.color.setHex(hunt ? AMB_COL.caza : AMB_COL.foco); h.s.material.opacity = Math.min(0.9, p.intensity * 0.055); if (h.c) { h.c.position.copy(p.position); h.c.position.y += 0.1; h.c.material.uniforms.uC.value.setHex(hunt ? AMB_COL.caza : AMB_COL.foco); } } });
  const U = A.dust.material.uniforms; U.uT.value = t; U.uCaza.value = hunt ? 1 : 0; U.uCam.value.copy(camera.position); U.uFp.value.copy(flash.position); U.uFd.value.copy(ambDir.copy(flash.target.position).sub(flash.position).normalize()); U.uFi.value = Math.min(1, flash.intensity / 24); U.uFc.value = Math.cos(flash.angle);
  A.ember.material.uniforms.uT.value = t; A.petal.material.uniforms.uT.value = t; A.petal.material.uniforms.uB.value = w.lights[0][RID[0].patio] ? 0.62 : 0.34;
  A.velaGlow.forEach((s, k) => { s.visible = s.userData.f === vf || vf === 1; s.material.opacity = 0.42 + Math.sin(t * 11 + k * 5) * 0.06 + Math.sin(t * 5.3 + k) * 0.05; });
  if (A.beams) for (const b of A.beams) { b.m.visible = b.L.intensity > 1; if (!b.m.visible) continue; b.m.position.copy(b.L.position); b.m.lookAt(b.L.target.position); const s = b.len; b.m.scale.set(s, s, s); }
  if (A.mist) for (const s of A.mist) { const u = s.userData; s.position.set(u.x + Math.sin(t * 0.05 + u.k * 2) * 2.5, 0.75 + Math.sin(t * 0.11 + u.k) * 0.2, u.z + Math.cos(t * 0.04 + u.k * 3) * 2); }
  A.sky.position.copy(camera.position);
};
window.__amb = () => ambi;
