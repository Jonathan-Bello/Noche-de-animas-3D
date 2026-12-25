// ================= v2.3 · Luz con motivo: cada luz sale de algo que se ve =================
// La luna entra por ventanas y arcos (con su sombra), las velas alumbran de verdad y un foco prendido se derrama por la
// puerta abierta. Pocas luces de punto se reparten entre las fuentes más cercanas, y ninguna atraviesa los muros:
// cada luz lleva el rectángulo de su cuarto y, fuera de él, se revisa en el plano si hay pared de por medio.
const LZ = { src: [], pool: [], pts: [], tp: 0, firma: '', moonT: 0, moonAt: null, haz: null, flama: null, fl: [], res: null };
const LZ_MAX = 24, LZR = { uLr: { value: Array.from({ length: LZ_MAX }, () => new THREE.Vector4(-999, -999, 999, 999)) }, uLa: { value: Array.from({ length: LZ_MAX }, () => new THREE.Vector4(0, 0, -99, 99)) }, uMU: { value: null } };
Object.assign(NDASurf.U, LZR);
{ const d = new Uint8Array(W * 116), t = new THREE.DataTexture(d, W, 116, THREE.RedFormat, THREE.UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.NearestFilter; LZR.uMU.value = t; }
function luzMuros() { // el plano de muros y puertas cerradas; se rehace solo cuando una puerta cambia
  let h = ''; for (const d of w.doors) h += d.closed ? 1 : 0; if (h === LZ.firma) return; LZ.firma = h; const t = LZR.uMU.value, d = t.image.data; d.fill(0);
  for (const f of [0, 1]) for (let y = 0; y < 58; y++) for (let x = 0; x < W; x++) if (y < 40 && tileAt(f, x, y) === T.WALL) d[(f * 58 + y) * W + x] = 255;
  for (const q of w.doors) if (q.closed) for (const [x, y] of q.tiles) d[(q.f * 58 + y) * W + x] = 255; t.needsUpdate = true; LZ.moonT = 0;
}
const LZ_HALL = [15, 10, 45, 30];
function luzZona(f, x, y, L) { // rectángulo y alturas donde esa luz pega directo
  const r = f === 0 && y >= 40 ? -1 : roomAt(f, x, y), R = r >= 0 ? ROOMS[f][r] : null, hall = r >= 0 && (isHall(f, r) || ['patio', 'vacio'].includes(R.id)), q = !R ? [-60, 40, 120, 120] : hall ? LZ_HALL : [R.r[0], R.r[1], R.r[2] + 1, R.r[3] + 1], alto = R && ['capilla', 'coro', 'escalera', 'rellano', 'cocina'].includes(R.id);
  L.userData.r = q; L.userData.a = R ? [x, y, alto ? -0.4 : f * FH - 0.35, alto ? 8 : (f + 1) * FH + (hall ? 0.6 : 0.02)] : [x, y, -9, 30];
}
const LZ_GLSL = `uniform sampler2D uMU;uniform vec4 uLr[${LZ_MAX}];uniform vec4 uLa[${LZ_MAX}];
float luzPasa(vec4 r,vec4 a,vec3 p,vec3 n){ if(p.y<a.z||p.y>a.w)return 0.; vec2 q=p.xz+n.xz*.09; vec2 e=max(r.xy-q,q-r.zw); float df=max(e.x,e.y); if(df<=0.)return 1.;
#ifdef NDA_RELIEVE
 if(df>9.)return 0.; vec2 d=a.xy-q; float L=length(d),n1=min(30.,ceil(L/.30)); vec2 s=d/n1; int pi=p.y>NDA_FH-.02?58:0;
 for(float i=1.;i<n1;i+=1.){ vec2 m=q+s*i; if(m.x>r.x&&m.y>r.y&&m.x<r.z&&m.y<r.w)return 1.; if(m.y<57.9&&texelFetch(uMU,ivec2(int(m.x),int(m.y)+pi),0).r>.5)return 0.; } return 1.;
#else
 return 1.-smoothstep(.0,.55,df);
#endif
}
`;
NDASurf.luz = { head: LZ_GLSL, chunk: THREE.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', `getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible ) directLight.color *= luzPasa( uLr[ i ], uLa[ i ], vNW, gW );`) };

// ---------- de dónde sale la luz ----------
function luzFuentes() {
  const S = LZ.src = [], put = (f, x, y, z, c, i, d, fl, on, extra) => { const o = Object.assign({ f, x, y, z, c, i, d, fl, on: on || (() => true), g: 0, userData: {}, s: S.length * 1.7 }, extra || {}); luzZona(f, x, z, o); S.push(o); return o; };
  VELAS.forEach((v, k) => put(v.f, v.x + v.nx * 0.42, v.f * FH + CFG.velaMuro.alto + 0.30, v.y + v.ny * 0.42, 0xffa858, 3.9, 6.4, 0.14, () => w.velas && w.velas[k], { vela: k }));
  const a = w.altarSurface; put(a.f, a.x, a.f * FH + a.h + 0.55, a.y + 0.15, 0xffa848, 5.5, 6, 0.12);
  for (const q of NDADecorArt.luces || []) { const cap = q.k === 'candle_group'; put(q.f, q.x, q.f * FH + q.y + (cap ? 0.42 : 0.3), q.z + (cap ? 0.3 : 0.1), cap ? 0xff9c44 : 0xffbe78, cap ? 6.5 : 3.6, cap ? 8 : 5.5, cap ? 0.13 : 0.03); }
  for (const q of NDAExterior.S.luces) put(0, q.x, q.y, q.z, q.c, q.i, q.d, q.fl);
  // las teles viejas, cuando la casona las prende, y las veladoras que dejas en el piso, se agregan en cada cuadro
}
// flamas y su resplandor: una sola malla para todas
function luzFlamas(G) {
  const F = LZ.fl = []; VELAS.forEach((v, k) => F.push([v.x + v.nx * 0.17, v.f * FH + CFG.velaMuro.alto + 0.185, v.y + v.ny * 0.17, 1, k])); const a = w.altarSurface; for (let k = 0; k < 4; k++) F.push([a.x - 0.27 + k * 0.18, a.f * FH + a.h + 0.385, a.y + 0.12, 0.8, -1]);
  for (const q of NDADecorArt.luces || []) if (q.k === 'candle_group') for (const [x, y] of [[-0.13, 0.17], [0, 0.23], [0.13, 0.2]]) F.push([q.x + x, q.f * FH + q.y + y + 0.06, q.z, 0.75, -1]);
  candleMeshes.forEach(c => { const cg = c.flame.parent; c.flame.visible = false; if (cg.visible) F.push([cg.position.x, c.f * FH + cg.position.y + 0.32, cg.position.z, 0.8, -1]); }); for (const q of NDAExterior.S.faroles) F.push([...q, 0.9, -1]);
  const g = new THREE.InstancedBufferGeometry(), n = F.length; // 4 vértices de flama y 4 de resplandor
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(F.flatMap(q => q.slice(0, 4))), 4)); LZ.onA = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); LZ.onA.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aO', LZ.onA); g.instanceCount = n;
  const m = LZ.flama = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: NDAExterior.S.viento, uK: { value: 1 } },
    vertexShader: `uniform float uT,uK;attribute vec4 aP;attribute float aO;varying vec2 vU;varying float vG,vO,vS;void main(){float s=aP.x*7.3+aP.z*3.1;vU=position.xy;vG=position.z;vS=s;vec4 c=viewMatrix*vec4(aP.xyz,1.);float d=-c.z;vO=aO*(1.-smoothstep(22.,34.,d));float z=aP.w*(1.+uK*.18*sin(uT*9.+s)*sin(uT*3.7+s*2.));
if(vG<.5){vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;vec2 r=normalize(vec2(up.y,-up.x)+1e-5);c.xyz+=vec3(r,0.)*position.x*.040*z+up*position.y*.17*z;}else{c.xy+=position.xy*.52*z;c.xyz+=normalize(-c.xyz)*.12;}
gl_Position=vO<.02?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
    fragmentShader: `uniform float uT;varying vec2 vU;varying float vG,vO,vS;void main(){if(vG>.5){float l=length(vU);float a=pow(max(0.,1.-l),2.6)*.42+exp(-l*l*40.)*.30;gl_FragColor=vec4(vec3(1.,.47,.14)*a*vO*(.92+.08*sin(uT*13.+vS)),1.);return;}
float y=vU.y;float x=vU.x+sin(y*4.-uT*7.+vS)*.22*y*y;float an=.85*sqrt(max(0.,1.-y))*smoothstep(-.02,.20,y);float a=smoothstep(an,an*.35,abs(x));vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.86,.52),smoothstep(.95,.25,y)*smoothstep(1.,.1,abs(x)/max(an,.01)));c=mix(vec3(.16,.30,1.)*.7,c,smoothstep(.0,.20,y));gl_FragColor=vec4(c*a*2.4*vO,1.);}` })); m.frustumCulled = false; m.renderOrder = 3; G.add(m);
}
// candeleros de hojalata: el plato refleja la luz
function luzCandeleros(G) {
  const L = new NDASurf.Lote(false), C = CFG.velaMuro; VELAS.forEach(v => { const ry = Math.atan2(v.nx, v.ny); L.m.makeRotationY(ry).setPosition(v.x, v.f * FH + C.alto, v.y);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; L.add(new THREE.ConeGeometry(0.11, 0.15, 3), 0xb98a48, NDASurf.K.laton, Math.sin(a) * 0.165, 0.20 + Math.cos(a) * 0.165, 0.018, 0, 0, -a, 1, 1, 0.22); } L.cil(0, 0.20, 0.014, 0.15, 0.15, 0.018, 0xba8d49, NDASurf.K.laton, Math.PI / 2, 0, 0, 14); L.cil(0, 0.20, 0.03, 0.05, 0.085, 0.02, 0xd0a45c, NDASurf.K.laton, Math.PI / 2, 0, 0, 9);
    L.box(0, -0.02, 0.09, 0.03, 0.025, 0.18, 0x302c31, NDASurf.K.fierro); L.cil(0, 0.0, 0.17, 0.075, 0.05, 0.03, 0xba8d49, NDASurf.K.laton, 0, 0, 0, 10); L.cil(0, 0.09, 0.17, 0.030, 0.034, 0.17, 0xe8dcb8, 0, 0, 0, 0, 9); L.cil(0.022, 0.05, 0.185, 0.010, 0.014, 0.08, 0xe8dcb8, 0, 0, 0, 0, 5); L.box(0, 0.185, 0.17, 0.006, 0.02, 0.006, 0x15100c, 0); });
  G.add(L.mesh());
}
// haces de luna que entran por las ventanas de la fachada: volumen real, sin orillas duras
function luzHaces(G) {
  const D = NDAHouseArt.LUNA, vs = NDALayout.windows.filter(v => !v.internal && v.wall === 'sur' && /roto|rendijas|abierta/.test(v.state)); if (!vs.length) return;
  const g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(vs.flatMap(v => [/rendijas/.test(v.state) ? 1 : 0, v.height])), 2));
  const M = LZ.haz = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uR: NDASurf.U.uR, uT: NDAExterior.S.viento, uP: { value: 0.11 } },
    vertexShader: 'attribute vec2 aR;varying vec2 vR;varying vec3 vL,vO,vD,vW;void main(){vR=aR;mat4 m=modelMatrix*instanceMatrix;mat4 i=inverse(m);vec4 p=m*vec4(position,1.);vW=p.xyz;vL=position;vO=(i*vec4(cameraPosition,1.)).xyz;vD=vL-vO;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform highp sampler3D uR;uniform float uT,uP;varying vec2 vR;varying vec3 vL,vO,vD,vW;float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uR,(i+f+.5)/32.).r;}
void main(){vec3 a=(-.5-vO)/vD,b=(.5-vO)/vD,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));if(t1<=t0)discard;float L=distance(cameraPosition,vW);float s=0.;for(int k=0;k<4;k++){float t=mix(t0,t1,(float(k)+.5)/4.);vec3 q=vO+vD*t;vec2 e=smoothstep(vec2(.5),vec2(.26),abs(q.xy));if(vR.x>.5)e.y*=2.6*smoothstep(.10,.0,abs(fract((q.y+.5)*vR.y/.32+.03)-.5)*2.-.86+.02);vec3 pw=mix(cameraPosition,vW,t);s+=e.x*e.y*(1.-smoothstep(-.35,.5,q.z)*.75)*(.55+.9*n3(pw*1.3+vec3(uT*.10,-uT*.05,0.)));}
gl_FragColor=vec4(vec3(.46,.58,1.)*s*.25*(t1-t0)*L*uP*3.2*exp(-L*.045),1.);}` }), vs.length), m = new THREE.Matrix4();
  vs.forEach((v, k) => { const f = v.floor, y0 = f * FH + v.sillRelative, alto = v.height, x0 = v.start[0], x1 = v.end[0], z = 39.35, len = (y0 + alto * 0.5 - f * FH) / D.y * 1.12, e = new THREE.Vector3(-D.x, -D.y, -D.z).multiplyScalar(len);
    m.set(x1 - x0, 0, e.x, (x0 + x1) / 2 + e.x / 2, 0, alto, e.y, y0 + alto / 2 + e.y / 2, 0, 0, e.z, z + e.z / 2, 0, 0, 0, 1); M.setMatrixAt(k, m); });
  M.frustumCulled = false; M.renderOrder = 2; G.add(M);
}

const _buildHouseLz = buildHouse;
buildHouse = function () {
  _buildHouseLz(); const d = NDAVisualQuality.current(), G = ambi.G; LZ.firma = ''; LZ.moonT = 0; LZ.pts = []; LZ.tp = 0;
  velaLights.forEach(l => { l.parent && l.parent.remove(l); }); velaLights = []; // las veladoras del piso entran al mismo reparto
  luzFuentes(); luzCandeleros(G); luzFlamas(G); if (d.detail) luzHaces(G);
  LZ.pool = Array.from({ length: d.dpr >= 2 ? 7 : d.detail ? 5 : 2 }, () => { const l = new THREE.PointLight(0xff9a40, 0, 6, 1.35); G.add(l); return { l, o: null, k: 0 }; });
  ambi.velaGlow.forEach(s => (s.visible = false)); ambi.velaGlow = []; LZ.moon = houseArtState.moon; luzMuros();
};

const lzCol = new THREE.Color(), lzV = new THREE.Vector3();
function luzReparto(t, dt, V, vf, hunt) {
  const cx = camera.position.x, cz = camera.position.z, cf = V ? V.f : 0, din = [];
  for (const it of w.items) if (it.kind === 'vela' && it.lit && !it.holder) { const o = it._lz || Object.defineProperty(it, '_lz', { value: { userData: {}, s: it.id, g: 0 }, enumerable: false })._lz; Object.assign(o, { f: it.f, x: it.x, y: it.f * FH + (it.h || 0) + 0.42, z: it.y, c: 0xffa246, i: 5.4, d: 7, fl: 0.13, on: () => it.lit }); luzZona(it.f, it.x, it.y, o); din.push(o); }
  if (devMeshes && performance.now() < casLocal.tvUntil) for (const m of devMeshes) if (m.d.kind === 'tv' && casLocal.tvDev === m.k) { const o = m.lz || (m.lz = { userData: {}, s: 3 }); Object.assign(o, { f: m.d.f, x: m.d.x + Math.sin(m.g.rotation.y) * 0.6, y: m.d.f * FH + (m.d.h || 0) + 0.35, z: m.d.y + Math.cos(m.g.rotation.y) * 0.6, c: 0x9ab8ff, i: 6, d: 7, fl: 0.45, on: () => true }); luzZona(o.f, o.x, o.z, o); din.push(o); }
  const cand = []; for (const o of LZ.src.concat(din)) { if (!o.on()) continue; const dd = Math.hypot(o.x - cx, o.z - cz) + (o.f !== cf ? (cf ? 7 : 5) : 0); if (dd < 24) cand.push([dd - (LZ.pool.some(p => p.o === o) ? 1.1 : 0) - o.i * 0.25, o]); }
  cand.sort((a, b) => a[0] - b[0]); const quiero = cand.slice(0, LZ.pool.length).map(q => q[1]), ya = new Set();
  for (const p of LZ.pool) { const sigue = p.o && quiero.includes(p.o) && !ya.has(p.o); if (sigue) ya.add(p.o); p.k += ((sigue ? 1 : 0) - p.k) * Math.min(1, dt * (sigue ? 7 : 12)); if (!sigue && p.k < 0.04) { p.o = quiero.find(o => !ya.has(o) && !LZ.pool.some(q => q.o === o)) || null; if (p.o) ya.add(p.o); p.k = 0; } }
  const g = w.g; for (const p of LZ.pool) { const o = p.o, l = p.l; if (!o) { l.intensity = 0; continue; } const mal = hunt && g.f === o.f && Math.hypot(g.x - o.x, g.y - o.z) < 9, a = o.fl * (mal ? 3.2 : 1), n = Math.sin(t * 9.1 + o.s) * 0.5 + Math.sin(t * 15.7 + o.s * 2.3) * 0.3 + Math.sin(t * 3.3 + o.s * 5) * 0.4;
    l.position.set(o.x + n * a * 0.05, o.y + n * a * 0.03, o.z); l.color.setHex(o.c); l.distance = o.d; l.intensity = o.i * p.k * Math.max(0.12, 1 + n * a); l.userData.r = o.userData.r; l.userData.a = [o.x, o.z, o.userData.a[2], o.userData.a[3]]; }
}
function luzUniformes(dt) { // el orden de las luces en el sombreador es el orden en que cuelgan de la escena
  LZ.tp -= dt; if (LZ.tp <= 0 || !LZ.pts.length) { LZ.tp = 1; LZ.pts = []; (function anda(o, ve) { if (!ve || !o.visible) return; if (o.isPointLight) LZ.pts.push(o); for (const c of o.children) anda(c, true); })(scene, true); }
  let k = 0; for (const l of LZ.pts) { if (!l.visible) continue; if (k >= LZ_MAX) break; const r = l.userData.r, a = l.userData.a; if (r) { LZR.uLr.value[k].set(...r); LZR.uLa.value[k].set(...a); } else { LZR.uLr.value[k].set(-999, -999, 999, 999); LZR.uLa.value[k].set(0, 0, -99, 99); } k++; }
}
const _updateSceneLz = updateScene;
updateScene = function (t, dt) {
  _updateSceneLz(t, dt); if (!ambi || !w || !scene || ambi.G.parent !== scene || !LZ.moon) return;
  const V = viewer(), vk = viewKind(), vf = V ? V.f : 0, inv = vk === 'inv', fuera = V && V.f === 0 && V.y >= 39, hunt = !!(w.g.hunt && V && !fuera), d = NDAVisualQuality.current();
  NDAExterior.tick(t); NDASurf.U.uT.value = t; luzMuros();
  roomLights.forEach(l => { if (l.intensity > 0) { const f = l.position.y > FH + 0.1 ? 1 : 0; luzZona(l.position.y > 5 && l.position.y < 6 ? 0 : f, l.position.x, l.position.z, l); l.userData.a[0] = l.position.x; l.userData.a[1] = l.position.z; } });
  luzReparto(t, dt, V, vf, hunt); luzUniformes(dt);
  let mueve = false; LZ.fl.forEach((q, k) => { const v = q[4], on = v < 0 ? 1 : w.velas && w.velas[v] ? 1 : 0; let a = LZ.onA.array[k], n = a + (on - a) * Math.min(1, dt * (on ? 5 : 14)); if (Math.abs(n - on) < 0.01) n = on; if (n !== a) { LZ.onA.array[k] = n; mueve = true; } }); if (mueve) LZ.onA.needsUpdate = true; LZ.flama.material.uniforms.uK.value = hunt ? 3 : 1;
  ambi.ember.visible = d.detail;
  if (inv) { flash.decay = 0.62; flash.intensity *= 0.52; if (ambi.beams && menuOpt.cam === 'fp') ambi.beams[0].m.visible = false; } // de cerca ya no quema el muro; en primera persona el haz lo dibuja el polvo
  { // la luna: su sombra se vuelve a calcular seguido solo si alguien anda donde pega
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = d.detail ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap; // también en calidad ligera: sin esta sombra la luna atravesaría los techos. Ahí se calcula cada 12 s o al mover una puerta
    const L = LZ.moon, cerca = V && (fuera || isHall(V.f, roomOf(V)) || ['patio'].includes((ROOMS[V.f][roomOf(V)] || {}).id)); LZ.moonT -= dt; if (LZ.moonT <= 0) { L.shadow.needsUpdate = true; LZ.moonT = !d.detail ? 12 : cerca ? (d.dpr >= 2 ? 0.045 : 0.09) : 0.45; }
    L.intensity = inv ? 2.1 : 1.2; L.color.setHex(hunt ? 0xd87a78 : 0xa9bdf2); if (LZ.haz) { LZ.haz.visible = inv; LZ.haz.material.uniforms.uP.value = hunt ? 0.03 : 0.11; } if (NDAExterior.S.sel) NDAExterior.S.sel.uniforms.uCaza.value += ((hunt ? 0.75 : 0) - NDAExterior.S.sel.uniforms.uCaza.value) * Math.min(1, dt * 2); }
  if (inv) { ambient.intensity = fuera ? 1.0 : 1.3; hemi.intensity = fuera ? 0.62 : 0.42; hemi.color.setHex(0x7f93d8); hemi.groundColor.setHex(0x1a1210); scene.fog.near = 11; scene.fog.far = fuera ? 52 : 40; }
};
window.__lz = LZ;
