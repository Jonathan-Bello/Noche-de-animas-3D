// ================= v2.2 · Terror analógico en pantalla: cómo se ve y se oye que el juego se rompe =================
// La regla de oro: durante la ruptura no hay letreros ni avisos. Tiene que parecer un error, y el error se arregla solo.
const RU = { key: '', R: null, wire: null, hall: null, vx: 0, vy: 0, steps: 0, buzz: 0, shown: 0 };
const suave = () => menuOpt.fx === 'suave';
const ruMe = () => w && w.opt.role === 'inv' ? w.invs[ME] : null;
function ruVelo(k) { let el = $('#ruVelo'); if (!el) { el = document.createElement('div'); el.id = 'ruVelo'; $('#stage').after(el); } el.style.opacity = k; }
function ruptOpen(R) {
  if (!w.lab && w.ruptS) try { localStorage.setItem(RU_KEY, JSON.stringify(w.ruptS.used.length >= 5 ? [] : w.ruptS.used)); } catch (e) {}
  RU.R = R; RU.steps = 0; RU.buzz = 0; $('#game').classList.toggle('sinhud', R.k !== 'pared' && R.k !== 'solo'); $('#game').classList.add('roto');
  if (R.k === 'pared') { tone(52, 2.2, 'sine', 0.3, null, -8); noise(1.9, 'lowpass', 260, 0.6, 0.35, null, 0, 0.5); tone(1220, 0.05, 'square', 0.05, null); }
  if (R.k === 'otro') { duck(0.7); ruHallBuild(R); }
  if (R.k === 'piso') { duck(1); tone(130, 3.2, 'sine', 0.22, null, -95); noise(3.6, 'bandpass', 420, 0.4, 0.18, null, 0.2, 1.4); }
  if (R.k === 'solo') tone(38, 4.6, 'sine', 0.22, null, 4);
  if (R.k === 'congelado') ruptAtasco(3.1);
}
function ruptClose(R) {
  RU.R = null; $('#game').classList.remove('sinhud', 'roto'); if (scene) scene.overrideMaterial = null; ruVelo(0);
  if (R.k === 'otro') { ruHallDrop(); yaw = R.a; pitch = 0; duck(0.35); glitch(0.35); noise(0.5, 'lowpass', 500, 0.8, 0.4, null); }
  if (R.k === 'piso') { glitch(0.4); tone(60, 0.35, 'sine', 0.5, null, -25); if (!suave()) shakeAmt = Math.max(shakeAmt, 0.35); }
  if (R.k === 'pared') { tone(70, 0.3, 'sine', 0.35, null, -30); glitch(0.25); }
  if (R.k === 'congelado') { yaw += Math.PI; pitch = 0; glitch(0.3); setTimeout(() => { const me = ruMe(); if (running && me && me.alive) spawnShadow({ f: me.f, x: me.x, y: me.y }); }, 250); tone(48, 1, 'sine', 0.25, null, -10); }
}
// el sonido se queda pegado como disco rayado: un pedacito que se repite, y silencio debajo
function ruptAtasco(sec) { if (!audio || audio.muted) return; duck(0.05); for (let k = 0; k < sec / 0.085; k++) { tone(196, 0.05, 'square', suave() ? 0.03 : 0.07, null, 0, k * 0.085); noise(0.03, 'bandpass', 2100, 2, suave() ? 0.03 : 0.07, null, k * 0.085); } }

// ---------- El otro lado: un pasillo de la casona que se repite igual cada cuatro metros ----------
const HALL = { mod: 4, w: 2.3, h: 2.75 };
function ruTex(wd, ht, fn, rx, ry) { const c = document.createElement('canvas'); c.width = wd; c.height = ht; fn(c.getContext('2d'), wd, ht); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }
function ruHallBuild(R) {
  ruHallDrop(); const s = new THREE.Scene(); s.background = new THREE.Color(0x060407); s.fog = new THREE.Fog(0x060407, 6, 19);
  const cal = ruTex(256, 176, (c, a, b) => { c.fillStyle = '#cfc4a4'; c.fillRect(0, 0, a, b); for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${k % 2 ? '90,70,40' : '235,225,195'},${Math.random() * 0.09})`; c.fillRect(Math.random() * a, Math.random() * b, 2 + Math.random() * 16, 1 + Math.random() * 5); }
    c.fillStyle = '#6b2f25'; c.fillRect(0, b * 0.68, a, b * 0.32); c.fillStyle = '#2b1512'; c.fillRect(0, b * 0.675, a, 3); c.fillStyle = 'rgba(40,20,10,.25)'; for (let k = 0; k < 7; k++) { const x = Math.random() * a; c.fillRect(x, 0, 2, 40 + Math.random() * 70); } });
  const mosaico = ruTex(128, 128, (c, a) => { const q = a / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#5a4a3c' : '#a89a78'; c.fillRect(i * q, j * q, q, q); c.fillStyle = (i + j) % 2 ? '#7a3a2c' : '#3f4a46'; c.beginPath(); c.moveTo(i * q + q / 2, j * q + 5); c.lineTo(i * q + q - 5, j * q + q / 2); c.lineTo(i * q + q / 2, j * q + q - 5); c.lineTo(i * q + 5, j * q + q / 2); c.fill(); } }, 2, 1.2);
  const M = { cal: new THREE.MeshLambertMaterial({ map: cal }), piso: new THREE.MeshLambertMaterial({ map: mosaico }), techo: new THREE.MeshLambertMaterial({ color: 0x4a4038 }), madera: new THREE.MeshLambertMaterial({ color: 0x3a2416 }), marco: new THREE.MeshLambertMaterial({ color: 0x24150d }), laton: new THREE.MeshBasicMaterial({ color: 0x9a7a3a }) };
  const P = (a, b, m, x, y, z, rx, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); return o; }, B = (a, b, c, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); return o; };
  const mods = []; for (let n = 0; n < 11; n++) { const g = new THREE.Group(), L = HALL.mod, a = HALL.w / 2, h = HALL.h;
    g.add(P(L, HALL.w, M.piso, L / 2, 0, 0, -Math.PI / 2), P(L, HALL.w, M.techo, L / 2, h, 0, Math.PI / 2), P(L, h, M.cal, L / 2, h / 2, -a), P(L, h, M.cal, L / 2, h / 2, a, 0, Math.PI));
    for (const z of [-a, a]) { const q = Math.sign(z); g.add(B(1.02, 2.12, 0.08, M.marco, 2, 1.06, z - q * 0.03), B(0.84, 2, 0.1, M.madera, 2, 1, z - q * 0.05), B(0.62, 0.7, 0.13, M.marco, 2, 1.5, z - q * 0.05), B(0.62, 0.7, 0.13, M.marco, 2, 0.6, z - q * 0.05), B(0.06, 0.06, 0.2, M.laton, 2.32, 1, z - q * 0.06)); }
    const foco = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); foco.position.set(0.2, h - 0.35, 0); g.add(foco, B(0.015, 0.3, 0.015, M.marco, 0.2, h - 0.15, 0)); g.foco = foco; s.add(g); mods.push(g); }
  const amb1 = new THREE.AmbientLight(0x8a7a66, 0.55), l1 = new THREE.PointLight(0xffc480, 5.5, 8, 1.7), l2 = new THREE.PointLight(0xffc480, 5.5, 8, 1.7); s.add(amb1, l1, l2);
  // quien viene detrás: solo una silueta, y solo se mueve cuando no la miras
  const fig = makeCharacter('ines'), negro = new THREE.MeshBasicMaterial({ color: 0x020203 }); fig.g.traverse(o => { if (o.isMesh) o.material = negro; if (o.isSprite) o.visible = false; }); fig.g.scale.y = 1.22; fig.g.visible = false; s.add(fig.g);
  const sal = new THREE.Group(); sal.add(B(0.1, HALL.h, HALL.w, M.cal, 0.1, HALL.h / 2, 0), B(0.06, 2.2, 1.15, M.marco, 0.03, 1.1, 0), new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.05), new THREE.MeshBasicMaterial({ color: 0xbfd0ff, fog: false }))); sal.children[2].position.set(-0.02, 1.03, 0); sal.children[2].rotation.y = -Math.PI / 2; const ls = new THREE.PointLight(0x9fb4ff, 14, 10, 1.5); ls.position.set(-1, 1.4, 0); sal.add(ls); sal.visible = false; s.add(sal);
  const cam = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.05, 60);
  RU.hall = { s, cam, mods, l1, l2, fig: fig.g, sal, x: 1.2, y: 0, max: 1.2, figX: -9, tex: [cal, mosaico], bob: 0, done: false }; yaw = 0; pitch = 0; RU.vx = RU.vy = 0;
}
function ruHallDrop() { const H = RU.hall; if (!H) return; H.s.traverse(o => { if (o.geometry) o.geometry.dispose(); }); H.tex.forEach(t => t.dispose()); RU.hall = null; }
function ruHallTick(R, dt) {
  const H = RU.hall, t = w.t - R.t0, c = Math.cos(yaw), s = Math.sin(yaw), ad = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0) - joy.y, la = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + joy.x;
  let mx = c * ad - s * la, my = s * ad + c * la; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } const v = 2.5, k = Math.min(1, dt * 9); RU.vx += (mx * v - RU.vx) * k; RU.vy += (my * v - RU.vy) * k;
  const lim = HALL.w / 2 - 0.32, tope = H.sal.visible ? H.sal.position.x + 0.4 : 1e9; H.x = clamp(H.x + RU.vx * dt, Math.max(0.4, H.figX + 3.2), tope); H.y = clamp(H.y + RU.vy * dt, -lim, lim); H.max = Math.max(H.max, H.x);
  const vel = Math.hypot(RU.vx, RU.vy); H.bob += vel * dt; const paso = Math.floor(H.bob / 1.25); if (paso !== RU.steps) { RU.steps = paso; noise(0.07, 'lowpass', 700, 1, 0.22, null); if (t > 6) noise(0.08, 'lowpass', 420, 1, 0.12, null, 0.42); } // el segundo paso no es tuyo
  const m0 = Math.floor(H.x / HALL.mod); H.mods.forEach((g, n) => { const i = m0 - 4 + n; g.position.x = i * HALL.mod; const viva = (i + 0.6) * HALL.mod > H.max - 2.5; g.foco.material.color.setHex(viva ? 0xffe0a0 : 0x1a1410); }); // los focos se apagan detrás de ti
  const par = !suave() && Math.sin(t * 31) * Math.sin(t * 7.3) > 0.72 ? 0.35 : 1, n1 = Math.ceil((H.x - 0.2) / HALL.mod); H.l1.position.set(n1 * HALL.mod + 0.2, HALL.h - 0.45, 0); H.l2.position.set((n1 - 1) * HALL.mod + 0.2, HALL.h - 0.45, 0); H.l1.intensity = 5.5 * par; H.l2.intensity = H.l2.position.x > H.max - 4 ? 4 * par : 0;
  // la silueta: te sigue por el lado oscuro; de frente se queda quieta
  const mira = c < 0.25; if (t > 7) { H.fig.visible = true; if (!mira) H.figX = Math.max(H.figX, Math.min(H.x - 3.4, H.figX + dt * (t > 14 ? 2.9 : 1.9))); H.figX = Math.max(H.figX, H.x - 9);
    if (mira) { const n = Math.floor((H.figX - 1.2) / HALL.mod); H.l2.position.x = n * HALL.mod + 0.2; H.l2.intensity = 7; H.mods.forEach(g => { if (Math.abs(g.position.x - n * HALL.mod) < 0.1) g.foco.material.color.setHex(0xffe0a0); }); } } H.fig.position.set(H.figX, 0, 0); H.fig.rotation.y = Math.PI / 2;
  if (t > 15 && !H.sal.visible) { H.sal.visible = true; H.sal.position.set(H.x + 11, 0, 0); tone(62, 1.4, 'sine', 0.3, null, -10); noise(0.9, 'bandpass', 900, 3, 0.14, null, 0, 0.3); }
  if (H.sal.visible) { H.mods.forEach(g => g.visible = g.position.x < H.sal.position.x); if (H.x > H.sal.position.x - 0.35 && !H.done) { H.done = true; if (NET.mode === 'guest') netActs.push({ k: 'ruptFin' }); else ruptEnd(w, w.invs[ME]); } }
  if ((RU.buzz -= dt) <= 0) { RU.buzz = 1.6; tone(120, 1.8, 'sawtooth', 0.018, null); tone(60, 1.8, 'sine', 0.06, null); }
  const ey = 1.58 + Math.abs(Math.cos(H.bob * 2.5)) * 0.04 * Math.min(1, vel / 2); H.cam.aspect = innerWidth / innerHeight; H.cam.updateProjectionMatrix(); H.cam.position.set(H.x, ey, H.y); H.cam.lookAt(H.x + c * Math.cos(pitch) * 4, ey + Math.sin(pitch) * 4, H.y + s * Math.cos(pitch) * 4);
  ruVelo(clamp(1 - t / 0.5, 0, 1) || clamp((t - RUPT.otro.dur + 0.5) / 0.5, 0, 1));
}

// ---------- Cámara y dibujo ----------
const _updateCameraRu = updateCamera;
updateCamera = function (dt) {
  const me = ruMe(), R = me && me.alive && me.rupt && w.t < me.rupt.until + 0.3 ? me.rupt : null, key = R ? R.k + R.t0 : '';
  if (key !== RU.key) { if (RU.R) ruptClose(RU.R); RU.key = key; if (R) ruptOpen(R); }
  if (!R) return _updateCameraRu(dt); const t = w.t - R.t0;
  if (R.k === 'solo') { const obj = t < R.until - R.t0 - 1.7 ? R.a : R.a + Math.PI, d = Math.atan2(Math.sin(obj - yaw), Math.cos(obj - yaw)); yaw += clamp(d, -1, 1) * Math.min(1, dt * 2.6); pitch += (0 - pitch) * Math.min(1, dt * 2); }
  if (R.k === 'pared') { const q = clamp((t - 0.3) / (RUPT.pared.dur - 0.7), 0, 1); me.x = R.x0 + (R.x1 - R.x0) * q; me.y = R.y0 + (R.y1 - R.y0) * q; const d = Math.atan2(Math.sin(R.a - yaw), Math.cos(R.a - yaw)); yaw += d * Math.min(1, dt * 5); }
  _updateCameraRu(dt);
  if (R.k === 'piso') { const e = t < 1.9 ? Math.pow(t / 1.9, 2) : 1, baja = e * 7.5 + Math.max(0, t - 1.9) * 0.5; camera.position.y -= baja; camera.position.x += Math.sin(t * 0.9) * e * 0.5; const p = pitch * (1 - e) + 1.15 * e; camera.lookAt(camera.position.x + Math.cos(yaw + t * 0.08) * Math.cos(p) * 4, camera.position.y + Math.sin(p) * 4, camera.position.z + Math.sin(yaw + t * 0.08) * Math.cos(p) * 4); camera.updateMatrixWorld(); if (suave()) ruVelo(t < 0.5 ? t * 2 : t < 1.9 ? 1 : clamp(2.4 - t, 0, 1)); }
  if (R.k === 'otro') ruHallTick(R, dt);
};
// el dibujo del cuadro: normal, en alambre (la casa sin piel) o congelado
renderView = function () {
  const R = RU.R; if (!R) return renderer.render(scene, camera); const t = w.t - R.t0;
  if (R.k === 'otro' && RU.hall) return renderer.render(RU.hall.s, RU.hall.cam);
  if (R.k === 'congelado' && t > 0.12) return; // el último cuadro se queda en pantalla
  const alambre = R.k === 'piso' ? t > 0.9 : R.k === 'pared' && t > 0.75 && t < 1.55, gv = ghostMesh && ghostMesh.g.visible;
  if (R.k !== 'solo' && ghostMesh) ghostMesh.g.visible = false; // que se rompa la casa nunca enseña dónde está el ánima
  if (alambre) { if (!RU.wire) RU.wire = new THREE.MeshBasicMaterial({ color: 0x7f8fa8, wireframe: true, fog: false, transparent: true, opacity: 0.3 }); scene.overrideMaterial = RU.wire; }
  const fg = floorGroups.map(g => g.visible); if (alambre) floorGroups.forEach(g => g.visible = true);
  renderer.render(scene, camera); scene.overrideMaterial = null; floorGroups.forEach((g, k) => g.visible = fg[k]); if (ghostMesh) ghostMesh.g.visible = gv;
};
// de una noche a otra no se repiten hasta haberlas visto todas
const RU_KEY = 'nda_rupturas', ruVistas = () => { try { return JSON.parse(localStorage.getItem(RU_KEY) || '[]'); } catch (e) { return []; } };
const _newWorldRu3 = newWorld; newWorld = function (opt) { return _newWorldRu3(Object.assign({ rupturas: ruVistas() }, opt)); };
const _hudRu = hud; hud = function () { if (RU.R && RU.R.k === 'congelado') return; _hudRu(); };
// efectos suaves: sin sacudidas ni destellos
const _glitchRu = glitch; glitch = function (sec) { $('#game').classList.toggle('suave', suave()); _glitchRu(suave() ? Math.min(0.3, sec || 0.3) : sec); if (suave()) shakeAmt = 0; };
{ const st = document.createElement('style'); st.textContent = '#ruVelo{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:1}#game.sinhud>*:not(#stage):not(#ruVelo):not(#modal):not(#joy):not(#touch){visibility:hidden}#game.suave.glitch canvas{animation:none;filter:saturate(.5)}#game.suave.glitch:after{display:none}'; document.head.appendChild(st); }
window.__ru = RU;
