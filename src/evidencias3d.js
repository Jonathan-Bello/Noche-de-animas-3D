// ================= v2.1 · Evidencias que se ven y se oyen: lámpara morada, huellas verdes, EMF que pita, trampa de gas y espejo =================
// Regla de la casa: si el juego cuenta una evidencia, una persona atenta tiene que poder verla en pantalla.
const EVC = { uv: 0x7a3bff, huella: 0xb8ff5a, linterna: 0xffe6b8, haz: 0xffdca0 };
let evDoors = null, evScene = null;

// ---------- huellas: manos en las dos hojas y por las dos caras, y pisadas que cruzan la puerta ----------
function evPrintTex(kind) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), f = (a, b, w, h, r) => { x.beginPath(); x.ellipse(a, b, w, h, r, 0, 7); x.fill(); }; x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 5;
  if (kind === 'mano') { f(66, 84, 20, 22, 0); f(45, 46, 6, 20, -0.24); f(58, 37, 6.5, 23, -0.07); f(72, 37, 6.5, 23, 0.07); f(86, 47, 6, 19, 0.24); f(39, 78, 6, 18, -0.95); }
  else { f(64, 92, 15, 20, 0); f(66, 52, 19, 24, 0.05); [[46, 24, 5], [56, 19, 5], [66, 17, 5.5], [77, 19, 6], [88, 27, 8]].forEach(q => f(q[0], q[1], q[2], q[2], 0)); }
  return new THREE.CanvasTexture(c); }
function evBuildDoors() {
  evScene = scene; const mat = k => new THREE.MeshBasicMaterial({ map: evPrintTex(k), color: EVC.huella, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide });
  const mano = mat('mano'), gm = new THREE.PlaneGeometry(0.42, 0.42);
  evDoors = doorMeshes.map(dm => { const M = [mano.clone()], G = [], put = (par, geo, m, x, y, z, rx, ry, rz, s) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.scale.setScalar(s); q.visible = false; q.renderOrder = 4; par.add(q); G.push(q); };
    dm.leaves.forEach((leaf, k) => { const sx = k ? -1 : 1; for (const z of [0.066, -0.066]) { const ry = z < 0 ? Math.PI : 0; put(leaf, gm, M[0], sx * 0.5, 1.34 - k * 0.12, z, 0, ry, 0.2 * sx, 1); put(leaf, gm, M[0], sx * 0.68, 0.98 + k * 0.1, z, 0, ry, -0.35 * sx, 0.8); } });
    return { d: dm.d, M, G, op: 0 }; });
}
function evUpdateDoors(t, dt) { if (evScene !== scene || !evDoors || evDoors.length !== doorMeshes.length || (evDoors[0] && evDoors[0].d !== doorMeshes[0].d)) evBuildDoors();
  for (const e of evDoors) { const on = t < (e.d.glowUntil || 0); e.op = Math.max(0, Math.min(1, e.op + (on ? 2.2 : -1.6) * dt)); const vis = e.op > 0.01; if (e.G[0].visible !== vis) e.G.forEach(q => { q.visible = vis; }); if (vis) { e.M[0].opacity = e.op * 0.95; } } evTrails(t, dt); }
let evTr = new Map(), evTrScene = null, evPieTex = null; const evPieGeo = new THREE.PlaneGeometry(0.3, 0.3);
function evTrails(t, dt) { if (evTrScene !== scene) { evTr = new Map(); evTrScene = scene; } evPieTex = evPieTex || evPrintTex('pie'); const vivas = new Set();
  for (const s of w.trails || []) { vivas.add(s.id); let e = evTr.get(s.id); if (!e) { e = { op: 0, q: [], g: new THREE.Group(), m: new THREE.MeshBasicMaterial({ map: evPieTex, color: EVC.huella, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }) }; scene.add(e.g); evTr.set(s.id, e); }
    const n = s.p.length / 2; for (let k = e.q.length; k < n; k++) { const j = k ? k : 1, dx = n > 1 ? s.p[j * 2] - s.p[j * 2 - 2] : 1, dy = n > 1 ? s.p[j * 2 + 1] - s.p[j * 2 - 1] : 0, a = Math.atan2(dy, dx), l = k % 2 ? 0.13 : -0.13, q = new THREE.Mesh(evPieGeo, e.m), x = s.p[k * 2] - Math.sin(a) * l, y = s.p[k * 2 + 1] + Math.cos(a) * l;
      q.position.set(x, elv({ f: s.f, x, y }) + 0.035, y); q.rotation.set(-Math.PI / 2, 0, -a - Math.PI / 2); q.renderOrder = 4; e.g.add(q); e.q.push(q); }
    e.op = Math.max(0, Math.min(1, e.op + (t < (s.glow || 0) ? 2.6 : -1.6) * dt)); e.g.visible = e.op > 0.01; e.m.opacity = e.op * 0.85 * Math.min(1, (s.until - t) / 10 + 0.25); }
  for (const [id, e] of evTr) if (!vivas.has(id)) { scene.remove(e.g); e.m.dispose(); evTr.delete(id); } }

// ---------- lámpara ultravioleta: la luz de la mano se vuelve morada, con o sin linterna ----------
function evUV(V) { const me = V && V.kind === 'inv' && V.alive && V.hidden < 0 ? handItem(V) : null, on = !!me && me.kind === 'uv' && viewKind() === 'inv';
  flash.color.setHex(on ? EVC.uv : EVC.linterna); if (on) flash.intensity = 60; const b = ambi && ambi.beams && ambi.beams[0]; if (b) { b.m.material.uniforms.uC.value.setHex(on ? EVC.uv : EVC.haz); b.m.material.uniforms.uP.value = on ? 0.3 : 0.17; } return on; }

// ---------- EMF: pita solo, en la mano, guardado o en el piso ----------
const EV_PIP = { 2: [1.5, 0.75, 0.22], 3: [1.0, 0.95, 0.28], 4: [0.6, 1.15, 0.34], 5: [0.26, 1.7, 0.75] }; // cada cuánto, tono y volumen
SFX.emf = () => {}; // antes sonaba una sola vez al llegar a 5; ahora el pitido sigue mientras haya lectura
const evPip = new Map(); let evPips = 0;
function evEmf(t) { const me = uiMe(), hud = evHud(); let mine = null;
  for (const it of w.items) { if (it.kind !== 'emf') continue; const lv = t < (it.emfUntil || 0) ? it.emfLvl || 1 : 1, own = !!me && it.holder === me; if (own) mine = lv; const c = EV_PIP[lv]; if (!c) { evPip.delete(it.id); continue; }
    if (t < (evPip.get(it.id) || 0)) continue; evPip.set(it.id, t + c[0]); evPips++; const p = own ? null : itemPos(w, it); if (!own && !p) continue;
    if (!S('beep', p, { vol: c[2], rate: c[1] })) tone(900 + lv * 260, lv === 5 ? 0.12 : 0.06, 'square', c[2] * 0.12, p); }
  const show = mine !== null && me.alive && !journalOpen && $('#modal').hidden && (handItem(me) || {}).kind !== 'emf'; hud.hidden = !show; if (show && hud.dataset.lv !== String(mine)) { hud.dataset.lv = mine; hud.innerHTML = `<b>EMF</b>${[1, 2, 3, 4, 5].map(k => `<i class="${k <= mine ? 'on' + k : ''}"></i>`).join('')}<span>${mine}</span>`; } }
function evHud() { let e = $('#emfHud'); if (e) return e; const st = document.createElement('style'); st.textContent = '#emfHud{position:fixed;right:14px;top:66px;z-index:4;display:flex;align-items:center;gap:5px;background:rgba(18,13,34,.82);border:1px solid rgba(242,176,78,.35);border-radius:10px;padding:7px 11px;font-size:14px;color:#f3e6cf;pointer-events:none}#emfHud[hidden]{display:none}#emfHud i{width:11px;height:16px;border-radius:2px;background:#2a2733}#emfHud .on1{background:#557a43}#emfHud .on2{background:#9dbb48}#emfHud .on3{background:#e0b13c}#emfHud .on4{background:#e0803a}#emfHud .on5{background:#ff3b3b}#emfHud[data-lv="5"]{border-color:#ff3b3b;box-shadow:0 0 16px rgba(255,59,59,.7)}';
  document.head.appendChild(st); e = document.createElement('div'); e.id = 'emfHud'; e.hidden = true; ($('#game') || document.body).appendChild(e); return e; }

// ---------- aparatos en el piso: más grandes, con un foco que se ve desde la puerta ----------
const EV_BIG = { te: 1.45, pan: 1.35, copal: 1.4, vela: 1.35, limpia: 1.7, rosario: 1.9, ruda: 1.8, foco: 2, ceniza: 1.7, cruz: 1.5 }; // chicos de verdad no se distinguían desde la puerta
let evGlow = null; const evHiss = new Map();
function evTraps(t) { const V = viewer(); if (!evGlow) evGlow = ambGlowTex();
  for (const it of w.items) { if (it.holder || (it.f === 0 && it.y >= 39)) continue; if (EV_BIG[it.kind]) { const im = itemMeshes.get(it.id); if (im && im.m && !w.doors.some(d => d.rosarioItem === it)) im.m.scale.setScalar(EV_BIG[it.kind]); continue; } if (!['gases', 'espejo', 'emf', 'termo', 'uv', 'grab'].includes(it.kind)) continue; const im = itemMeshes.get(it.id); if (!im || !im.m.userData.tool) continue; const floor = !(it.h > 0.3); im.m.scale.setScalar(floor ? (it.kind === 'espejo' ? 1.75 : it.kind === 'gases' ? 1.5 : 1.2) : 1);
    // queda de frente a quien lo dejó (antes quedaba de canto) y el espejo, un poco recargado
    im.m.rotation.order = 'YXZ'; // pantalla y vidrio te esperan de frente: se acomodan mientras estás lejos o no los ves
    { const far = V && (im.evA === undefined || Math.hypot(V.x - it.x, V.y - it.y) > 3.2 || Math.abs(Math.atan2(Math.sin(Math.atan2(it.y - V.y, it.x - V.x) - yaw), Math.cos(Math.atan2(it.y - V.y, it.x - V.x) - yaw))) > 1); if (far) im.evA = Math.atan2(V.x - it.x, V.y - it.y);
      im.m.rotation.set(it.kind === 'espejo' ? (floor ? -0.3 : -0.08) : 0, (im.evA || 0) - im.g.rotation.y, 0); }
    if (it.kind === 'espejo') { const tl = im.m.userData.tool; if (tl.sheen && !im.back) { const src = tl.sheen.parent, hp = tl.handprint; im.back = new THREE.Group(); im.back.position.copy(src.position); im.back.position.z = -0.026; im.back.rotation.y = Math.PI; const g1 = new THREE.Mesh(tl.glass.geometry, tl.glass.material), g2 = hp && hp.children.length ? hp.children[hp.children.length - 1].clone() : null; im.back.add(g1); if (g2) { g2.position.z = 0.004; im.back.add(g2); im.backHand = g2; } src.parent.add(im.back); }
      if (im.backHand) im.backHand.visible = tl.handprint.visible; }
    if (it.kind === 'gases') { if (!im.sig) { im.sig = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ toneMapped: false })); im.sigG = new THREE.Sprite(new THREE.SpriteMaterial({ map: evGlow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); im.g.add(im.sig, im.sigG); }
      const vivo = t < (it.redUntil || 0), red = vivo || !!it.gasRojo, yel = !red && t < (it.yellowUntil || 0), col = red ? 0xff2a20 : yel ? 0xffb52a : 0x4fd05a, y = (floor ? 1.5 : 1) * 0.45, on = vivo ? Math.sin(t * 7) > -0.3 : true; im.sig.position.y = im.sigG.position.y = y; im.sig.material.color.setHex(on ? col : 0x901812); im.sigG.material.color.setHex(col); im.sigG.material.opacity = on ? (red ? 0.95 : 0.55) : 0.5; im.sigG.scale.setScalar(red ? 1.5 : 0.7);
      if (vivo && V && V.f === it.f && Math.hypot(V.x - it.x, V.y - it.y) < 9 && t > (evHiss.get(it.id) || 0)) { evHiss.set(it.id, t + 5); S('gas', it, { vol: 0.35, dur: 1.2 }); } } } }

// ---------- espejo de mano: refleja lo que hay detrás de ti, derecho y con tu cabeza ----------
function evMirror(V, rig) { const fx = Math.cos(yaw), fy = Math.sin(yaw), y0 = elv(V) + 1.5, c = VM.rtCam, T0 = VM.mirrorRT.texture; if (!VM.mirrorFlip) { VM.mirrorFlip = true; T0.wrapS = THREE.RepeatWrapping; T0.repeat.x = -1; T0.offset.x = 1; }
  // tu cara queda a un lado para que se vea lo que tienes detrás
  c.position.set(V.x + fx * 0.8 - fy * 0.5, y0 + 0.06, V.y + fy * 0.8 + fx * 0.5); c.lookAt(V.x - fx * 3 - fy * 0.22, y0 - 0.3 - pitch * 0.3, V.y - fy * 3 + fx * 0.22); c.fov = 58; c.aspect = 1; c.updateProjectionMatrix();
  // en primera persona la cabeza propia está oculta: el espejo sí la muestra. Un poco más de luz para que la cara no quede negra
  const hid = rig ? [rig.head, rig.hair, rig.torso && rig.torso.children[0]].filter(o => o && !o.visible) : [], a = ambient.intensity, h = hemi.intensity; hid.forEach(o => { o.visible = true; }); const li = irLight.intensity; irLight.position.set(V.x + fx * 1.1 - fy * 0.5, y0 + 0.35, V.y + fy * 1.1 + fx * 0.5); irLight.intensity = 3.2; const gv = rig && rig.g.visible; if (rig) rig.g.visible = true; ambient.intensity = a * 2.4; hemi.intensity = h * 2.4;
  const tm = placeMarker && placeMarker.g.visible; if (tm) placeMarker.g.visible = false;
  // el ánima solo existe en el reflejo: se dibuja aquí y no en tu vista
  const refl = reflejoOn(w) && w.g.f === V.f && (w.g.def.ev.includes('ES') || w.t < (w.labReflUntil || 0)), gm = ghostMesh, g0 = gm && gm.g.visible, ops = refl && gm ? gm.fade.map(m => [m, m.opacity, m.depthWrite, m.emissive && m.emissive.getHex()]) : [], e0 = gm && gm.eyeMat.opacity, r0 = gm && gm.g.rotation.y;
  if (refl && gm) { ops.forEach(([m]) => { m.opacity = 0.92; m.depthWrite = true; if (m.emissive) m.emissive.setHex(0x6a86a8); }); gm.eyeMat.opacity = 1; gm.g.visible = true; gm.g.rotation.y = -Math.atan2(V.y - w.g.y, V.x - w.g.x) + Math.PI / 2; }
  renderer.setRenderTarget(VM.mirrorRT); renderer.render(scene, c); renderer.setRenderTarget(null);
  if (refl && gm) { ops.forEach(([m, o, d, e]) => { m.opacity = o; m.depthWrite = d; if (m.emissive) m.emissive.setHex(e); }); gm.eyeMat.opacity = e0; gm.g.visible = g0; gm.g.rotation.y = r0; }
  irLight.intensity = li; ambient.intensity = a; hemi.intensity = h; hid.forEach(o => { o.visible = false; }); if (rig) rig.g.visible = gv; if (tm) placeMarker.g.visible = true; c.fov = 62; c.aspect = 4 / 3; c.updateProjectionMatrix(); }

const _updateSceneEv = updateScene;
updateScene = function (t, dt) { _updateSceneEv(t, dt); if (!w || !scene) return; evUV(viewer()); evUpdateDoors(t, dt); evEmf(t); evTraps(t); };
window.__ev = () => ({ pips: evPips, doors: evDoors, uv: flash && flash.color.getHexString() });
