// ================= v2.4 · El ánima de verdad, de cuerpo entero =================
// La misma regla que la cara: la casona es un juego y ella no. Es una figura esculpida y calculada para el juego (camisón
// que cayó como tela, pelo y manos), no la foto de nadie. Nunca en cacería, no es pista, no quita cordura y cada quien ve la suya.
//   parada    al fondo, mirándote; parpadea la linterna y ya está más cerca, o ya no está
//   espaldas  quieta, dándote la espalda; si te acercas, voltea
//   cruza     pasa de un lado a otro del hueco de una puerta
const AP = { a: null, next: 0, n: 0, noche: null, negro: 0, max: 2, alto: 1.96 };
for (const k of ['frente', 'lado', 'espalda', 'alcanza']) { RL_IMG[k] = 0.5; const im = RL.img[k] = new Image(); im.decoding = 'async'; im.src = `${ASSET}r/${k}.webp`; }
const apLista = () => ['frente', 'lado', 'espalda', 'alcanza'].every(rlLista);
const apLibre = (f, x, y) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => { const n = f * FL + ((y + b) | 0) * W + ((x + a) | 0); return walkableT(tileAt(f, x + a, y + b)) && !w.invMask[n] && !w.doorTile.get(n)?.closed; });
const apVe = (me, x, y) => { const dx = x - me.x, dy = y - me.y, l = Math.hypot(dx, dy) || 1; return { l, mira: (dx * Math.cos(yaw) + dy * Math.sin(yaw)) / l, libre: los(me.f, me.x, me.y, x, y, 1.55, 1.3, w) }; };

function apFigura(k) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(AP.alto * 0.5, AP.alto), new THREE.MeshBasicMaterial({ map: rlTex(k), transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide, color: 0 }));
  m.position.y = AP.alto * 0.474; m.renderOrder = 3; m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: rlTex(k), alphaTest: 0.5, side: THREE.DoubleSide });
  const s = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ map: apSombra(), transparent: true, depthWrite: false, color: 0 })); s.rotation.x = -Math.PI / 2; s.position.y = 0.03; s.renderOrder = 2; g.add(m, s); g.userData = { m, s }; scene.add(g); return g;
}
function apSombra() { if (!AP.som) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); AP.som = new THREE.CanvasTexture(c); } return AP.som; }
const apCara = (A, k) => { const { m } = A.g.userData; if (A.k === k) return; A.k = k; m.material.map = m.customDepthMaterial.map = rlTex(k); };
function apQuita() { const A = AP.a; if (!A) return; scene.remove(A.g); const { m, s } = A.g.userData; for (const o of [m, s]) { o.geometry.dispose(); o.material.dispose(); } m.customDepthMaterial.dispose(); AP.a = null; if (!A.lab && !A.visto) AP.next = Math.min(AP.next, w.t + 20); /* nadie la vio: vuelve a intentar pronto */ }
const apNegro = s => { if (!suave()) AP.negro = w.t + s; };

// ---------- dónde ----------
// parada o de espaldas: un lugar oscuro y a la vista si volteas, con muro detrás para que se le vea la sombra
function apLugar(me, lab, min, max) {
  let best = null, bs = -9;
  for (let k = 0; k < 90; k++) { const a = Math.random() * Math.PI * 2, l = min + Math.random() * (max - min), x = me.x + Math.cos(a) * l, y = me.y + Math.sin(a) * l; if (!apLibre(me.f, x, y) || isOutside({ f: me.f, y })) continue;
    const v = apVe(me, x, y); if (!v.libre || (lab ? v.mira < 0.9 : v.mira > 0.45)) continue; let muro = 0; for (let d = 0.5; d < 2.4; d += 0.3) if (tileAt(me.f, x + Math.cos(a) * d, y + Math.sin(a) * d) === T.WALL) { muro = 1; break; }
    const s = muro + (litAt(w, { f: me.f, x, y }) ? 0 : 0.8) + Math.random() * 0.6; if (s > bs) { bs = s; best = { x, y }; } }
  return best;
}
// cruza: por el otro lado de un hueco que sí estás viendo; los muros la tapan al entrar y al salir
function apPaso(me) {
  const op = [];
  for (const d of w.doors) { if (d.f !== me.f || d.closed || d.ext) continue; const v = apVe(me, d.x, d.y); if (v.l < 4 || v.l > 12 || v.mira < 0.84 || !v.libre) continue;
    const V = d.o === 'V'; if (Math.abs(V ? d.x - me.x : d.y - me.y) / v.l < 0.8) continue; // de sesgo, la hoja abierta tapa el hueco
    const xs = d.tiles.map(q => q[0]), ys = d.tiles.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1, lado = (V ? me.x < d.x : me.y < d.y) ? 1 : -1;
    // la franja que se ve por el hueco, llevada al plano por donde camina; sobra medio cuerpo por lado para entrar y salir tapada
    const fondo = (V ? (lado > 0 ? x1 : x0) : (lado > 0 ? y1 : y0)) + lado * 0.95, ojo = V ? me.y : me.x, esc = Math.abs(fondo - (V ? me.x : me.y)) / Math.max(1, Math.abs(V ? d.x - me.x : d.y - me.y)), a = ojo + ((V ? y0 : x0) - ojo) * esc - 0.62, b = ojo + ((V ? y1 : x1) - ojo) * esc + 0.62, en = u => (V ? [fondo, u] : [u, fondo]); let ok = true; for (let u = a; u <= b + 0.01; u += (b - a) / 6) { const [x, y] = en(u); if (!apLibre(me.f, x, y)) ok = false; } { const [x, y] = en((a + b) / 2); if (!los(me.f, me.x, me.y, x, y, 1.55, 1.3, w)) ok = false; }
    if (ok) op.push({ en, a, b, s: v.l }); }
  return op.length ? op[Math.floor(Math.random() * op.length)] : null;
}

// ---------- aparecer ----------
function apAparece(me, tipo, lab) {
  let p = null; if (tipo === 'cruza') p = apPaso(me); else p = apLugar(me, lab, tipo === 'parada' ? 6 : 4.8, tipo === 'parada' ? 11.5 : 8.5); if (!p) return false; apQuita(); rlQuita();
  const k = { parada: 'frente', espaldas: 'espalda', cruza: 'lado' }[tipo], A = AP.a = { tipo, lab, k, f: me.f, g: apFigura(k), t0: w.t, visto: 0, fuera: 0, paso: 0, luz: 0, sale: 0 };
  if (tipo === 'cruza') { const inv = Math.random() < 0.5; Object.assign(A, p, { u: inv ? p.b : p.a, dir: inv ? -1 : 1 }); [A.x, A.y] = p.en(A.u); S('r_breath', { f: me.f, x: A.x, y: A.y }, { vol: 0.5, rate: 0.7 }); } else Object.assign(A, p);
  if (lab && tipo !== 'cruza') apNegro(0.3); return true;
}
function apSusto(A, v, r) { S('r_breath', { f: A.f, x: A.x, y: A.y }, { vol: v, rate: r }); tone(52, 1.3, 'sine', 0.2, null, -12); }
// se acerca sin que la veas moverse: a la mitad del camino o justo enfrente
function apAcerca(A, me, l) { const dx = A.x - me.x, dy = A.y - me.y, d = Math.hypot(dx, dy) || 1; for (const q of [l, l + 0.5, l + 1]) { const x = me.x + dx / d * q, y = me.y + dy / d * q; if (q < d && walkableT(tileAt(A.f, x, y))) { A.x = x; A.y = y; return true; } } return false; }
function apTick(dt, me) {
  const A = AP.a; if (!me || !me.alive || me.escaped || me.f !== A.f || w.g.hunt || me.rupt || me.hidden >= 0 || w.phase !== 'night') return apQuita();
  const v = apVe(me, A.x, A.y), ve = v.mira > 0.86 && v.libre;
  if (A.sale) { if ((A.sale += dt) > 0.9) return apQuita(); } // suave: se desvanece
  else if (A.tipo === 'cruza') { A.u += A.dir * dt * 1.15; [A.x, A.y] = A.en(A.u); if (ve) A.visto += dt; if (A.dir > 0 ? A.u > A.b : A.u < A.a) { if (A.visto > 0.25 && !A.lab) AP.n++; return apQuita(); } }
  else {
    if (ve) { if (!A.visto) { if (!A.lab) AP.n++; apSusto(A, 0.7, 0.8); } A.visto += dt; A.fase = (A.fase || 0) + dt; } else if (!A.visto) A.fuera += dt; else A.fase = (A.fase || 0) + dt * 0.5;
    if (!A.visto && (A.fuera > 28 || v.l > 14 || v.l < 2.4)) return apQuita();
    if (suave()) { if (A.visto && (A.fase > 2.4 || v.l < 3)) A.sale = 1e-3; }
    else if (A.tipo === 'parada') {
      if (!A.paso && A.visto && (A.fase > 1.5 || v.l < 4.2)) { A.paso = 1; A.fase = 0; apNegro(0.22); glitch(0.25); if (A.lab || Math.random() < 0.6) { if (!apAcerca(A, me, Math.max(2.5, v.l * 0.45))) return apQuita(); apCara(A, 'alcanza'); S(['r_echo'], null, { vol: 0.5, rate: 0.8 }); } else { A.ido = true; } }
      else if (A.paso && (A.ido || A.fase > 0.75)) { if (!A.ido) { apNegro(0.3); apSusto(A, 1, 0.65); } return apQuita(); } }
    else if (A.tipo === 'espaldas') {
      if (!A.paso && A.visto && v.l < 3.1) { A.paso = 1; A.fase = 0; apNegro(0.16); apAcerca(A, me, 1.55); apCara(A, 'alcanza'); S(['r_growly'], null, { vol: 0.8, rate: 0.85 }); glitch(0.5); }
      else if (!A.paso && A.fase > 14) { apNegro(0.25); return apQuita(); } else if (A.paso && A.fase > 0.5) { apNegro(0.3); apSusto(A, 1, 0.6); return apQuita(); } } }
  // la luz: casi nada hasta que le pega la linterna, y se apaga con ella
  const { m, s } = A.g.userData, px = camera.position.x, pz = camera.position.z, dx = A.x - px, dz = A.y - pz, l = Math.hypot(dx, dz) || 1, cos = (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / l, on = flash.intensity > 0.5;
  const foco = on ? clamp((cos - 0.86) / 0.1, 0, 1) * clamp(1.25 - l / 13, 0.14, 1) : 0, amb = litAt(w, { f: A.f, x: A.x, y: A.y }) ? 0.3 : 0.07, t = Math.min(0.72, amb + foco * 0.62); A.luz += (t - A.luz) * Math.min(1, dt * 18); const c = w.t < AP.negro ? 0.02 : A.luz, h = clamp(foco * 1.6, 0, 1);
  m.material.color.setRGB(c * (0.62 + 0.38 * h), c * (0.74 + 0.20 * h), c * (1 - 0.16 * h)); m.material.opacity = A.sale ? 1 - A.sale / 0.9 : 1; s.material.opacity = 0.75 * m.material.opacity;
  const resp = A.tipo === 'cruza' ? Math.sin(A.u * 5) * 0.012 : Math.sin(w.t * 1.3) * 0.004; A.g.position.set(A.x, elv({ f: A.f, x: A.x, y: A.y }), A.y); A.g.rotation.y = Math.atan2(px - A.x, pz - A.y); m.scale.y = 1 + resp; m.rotation.z = A.tipo === 'parada' ? Math.sin(w.t * 0.7) * 0.006 : 0;
  if (A.tipo === 'cruza') { const [x2, y2] = A.en(A.u + A.dir * 0.1), der = -(Math.sin(yaw)) * (x2 - A.x) + Math.cos(yaw) * (y2 - A.y) > 0; m.scale.x = der ? -1 : 1; } // el perfil mira hacia donde camina
}

// ---------- cuándo: dos por noche como mucho, y nunca pegadas a la cara que se asoma ----------
const AP_LAB = { x_parada: ['parada', 'Aquí no hay espacio enfrente. Mira hacia un pasillo o un cuarto largo y vuelve a probar.'], x_espaldas: ['espaldas', 'Aquí no hay espacio enfrente. Mira hacia el centro de un cuarto y vuelve a probar.'], x_cruza: ['cruza', 'Aquí no hay una puerta abierta enfrente. Abre una, aléjate unos pasos, mírala y vuelve a probar.'] };
const _playEventsAp = playEvents;
playEvents = function () {
  if (w) for (const e of w.events) if (e.type === 'lab' && e.ok && e.who === ME && AP_LAB[e.id]) { const [tipo, no] = AP_LAB[e.id]; if (!apLista() || !apAparece(w.invs[ME], tipo, true)) toast(no, '', 5); }
  _playEventsAp();
};
let apT = 0; const _updateSceneAp = updateScene;
updateScene = function (t, dt) {
  _updateSceneAp(t, dt); if (!w || !scene) return; const me = w.opt.role === 'inv' ? w.invs[ME] : null;
  if (AP.noche !== w) { AP.noche = w; if (AP.a) apQuita(); AP.n = 0; AP.negro = 0; AP.next = w.t + 150 + Math.random() * 110; }
  if (AP.a) apTick(dt, me);
  if (w.t < AP.negro) { flash.intensity = 0; if (ambi && ambi.rebote) ambi.rebote.intensity = 0; if (ambi && ambi.beams && ambi.beams[0]) ambi.beams[0].m.visible = false; }
  if ((apT += dt) < 0.25) return; apT = 0;
  if (!AP.a && !RL.as && !w.lab && me && me.alive && !me.escaped && me.hidden < 0 && !me.rupt && w.phase === 'night' && !w.g.hunt && !isOutside(me) && w.t > AP.next && AP.n < AP.max && menuOpt.cam === 'fp' && apLista()) {
    const r = Math.random(), orden = r < 0.45 ? ['parada', 'cruza', 'espaldas'] : r < 0.8 ? ['cruza', 'parada', 'espaldas'] : ['espaldas', 'cruza', 'parada'];
    if (orden.some(q => apAparece(me, q))) { AP.next = w.t + 150 + Math.random() * 90; RL.next = Math.max(RL.next, w.t + 45); } else AP.next = w.t + 1.5; }
};
window.__ap = AP;
