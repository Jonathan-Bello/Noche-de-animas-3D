// ================= v2.3 · Lo de verdad: cuando el susto no está hecho de lo mismo que la casa =================
// La casona se ve como un juego. Lo que da miedo, no: son imágenes con piel, ojos y pelo de verdad (esculpidas y
// calculadas para el juego, no son fotos de nadie). La regla: duran poco, casi nunca avisan y NUNCA son pista ni castigo.
// No dicen dónde está el ánima ni qué evidencia tiene, y cada quien ve las suyas: a tu compañero no le salen.
//   asoma    media cara en el marco de una puerta; se esconde en cuanto la miras
//   grito    voltear cuando te dijeron que no voltearas, y morir
//   retrato  el cuadro donde saliste tú, cuando ya no lo estabas viendo
//   tele     los ojos detrás del vidrio
//   pasillo  la cara de quien te sigue en el otro lado
//   ojo      un solo cuadro cuando el juego se traba
const RL = { tex: {}, img: {}, as: null, next: 0, vistas: 0, noche: null, full: null };
const RL_IMG = { quieta: 640 / 800, g0: 0.8, g1: 0.8, g2: 0.8, ojo: 16 / 9 };
for (const k in RL_IMG) { const im = RL.img[k] = new Image(); im.decoding = 'async'; im.src = `${ASSET}r/${k}.webp`; }
const rlLista = k => { const im = RL.img[k]; return im.complete && im.naturalWidth > 0; };
function rlTex(k) { let t = RL.tex[k]; if (!t) { t = RL.tex[k] = new THREE.Texture(RL.img[k]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; } if (!t.userData.ok && rlLista(k)) { t.needsUpdate = true; t.userData.ok = true; } return t; }

// ---------- a pantalla completa ----------
{ const st = document.createElement('style'); st.textContent = `#rlFull{position:fixed;inset:0;z-index:30;background:#000;overflow:hidden;pointer-events:none}
#rlFull img{position:absolute;left:50%;top:50%;height:128vh;max-width:none;transform:translate(-50%,-46%);opacity:0;filter:brightness(1.25) contrast(1.08)}#rlFull img.on{opacity:1}
#rlFull.tiembla{animation:rlT .11s steps(2) infinite}#rlFull.suave{background:rgba(0,0,0,.8)}#rlFull.suave img{height:92vh;filter:brightness(.6);transition:opacity .5s}
@keyframes rlT{0%{transform:translate(0,0)}50%{transform:translate(-9px,6px) scale(1.02)}100%{transform:translate(7px,-5px)}}`; document.head.appendChild(st); }
// secuencia: [imagen, desde qué ms, tamaño]
function rlPantalla(sec, dur) {
  if (RL.full) RL.full.remove(); const s = suave(), el = RL.full = document.createElement('div'); el.id = 'rlFull'; if (s) { el.className = 'suave'; sec = [['quieta', 0, 1]]; }
  const im = sec.map(([k]) => { const i = RL.img[k].cloneNode(); el.appendChild(i); return i; }); $('#game').appendChild(el);
  sec.forEach(([, ms, z], n) => setTimeout(() => { im.forEach((i, m) => i.classList.toggle('on', m === n)); if (!s) { im[n].style.height = 128 * z + 'vh'; im[n].style.transform = `translate(-50%,${-46 - (z - 1) * 26}%)`; if (n) el.classList.add('tiembla'); } }, ms + 16));
  if (s) setTimeout(() => im[0].classList.remove('on'), dur * 0.55); setTimeout(() => { el.remove(); if (RL.full === el) RL.full = null; }, dur);
}
const _bigScareRl = bigScare;
bigScare = function () {
  if (!['g0', 'g1', 'g2'].every(rlLista)) return _bigScareRl();
  rlPantalla([['g0', 0, 1], ['g1', 420, 1.12], ['g2', 520, 1.35], ['g2', 640, 1.6]], 1250); duck(0.3);
  if (suave()) tone(48, 1.4, 'sine', 0.25, null, -8); else setTimeout(() => { S(['r_growly'], null, { vol: 1, rate: 0.8 }); noise(0.75, 'bandpass', 1500, 0.7, 0.6, null); tone(760, 0.7, 'sawtooth', 0.26, null, -560); glitch(0.7); }, 420);
  const me = w && w.opt.role === 'inv' ? w.invs[ME] : null; if (me && me.alive) { if (NET.mode === 'guest') netActs.push({ k: 'haunt', v: 10 }); else w.haunt(me, 10); }
};

// ---------- asomarse al marco de una puerta ----------
// se pone en el hueco de una puerta abierta que NO estás viendo, y espera a que voltees
function rlHueco(me, cerca) {
  const c = Math.cos(yaw), s = Math.sin(yaw), op = [];
  for (const d of w.doors) { if (d.f !== me.f || d.closed || d.ext || d.arch) continue; const dx = d.x - me.x, dy = d.y - me.y, l = Math.hypot(dx, dy); if (l < 3.2 || l > (cerca ? 11 : 8)) continue;
    if (!cerca && (dx * c + dy * s) / l > 0.45) continue; if (!los(me.f, me.x, me.y, d.x, d.y)) continue; op.push([Math.abs(l - 4.6) + Math.random() * 1.5, d]); }
  op.sort((a, b) => a[0] - b[0]);
  for (const [, d] of op) { const p = rlEsquina(me, d, Math.random() < 0.5 ? 1 : -1) || rlEsquina(me, d, 1) || rlEsquina(me, d, -1); if (p) return p; } return null;
}
// la arista que tapa la vista de ese lado del hueco, vista desde donde estás
function rlEsquina(me, d, lado) {
  const xs = d.tiles.map(q => q[0]), ys = d.tiles.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1, V = d.o === 'V'; // V: el muro corre de norte a sur
  const u = V ? me.x : me.y, a = V ? x0 : y0, b = V ? x1 : y1, cerca = u > b ? b : u < a ? a : null, lejos = cerca === b ? a : b; if (cerca === null) return null;
  const jam = V ? (lado > 0 ? y1 : y0) : (lado > 0 ? x1 : x0), v = V ? me.y : me.x; if (lado > 0 ? v >= jam - 0.05 : v <= jam + 0.05) return null; // solo la arista del fondo, la que se ve a través del hueco
  // las hojas abren hacia el sur (o el poniente): si quedan del otro lado, quien se asoma está detrás de la hoja
  const hoja = V ? lejos === x0 : lejos === y1, nx = V ? 0 : lado, ny = V ? lado : 0, sig = lejos === b ? 1 : -1, fondo = lejos + sig * (hoja ? 0.47 : 0.02), hueco = jam - lado * (hoja ? 0.15 : 0.13);
  const ex = V ? fondo : hueco, ey = V ? hueco : fondo; if (!los(me.f, me.x, me.y, ex - nx * 0.15, ey - ny * 0.15)) return null;
  const px = V ? lejos + sig * 0.9 : jam - lado * 0.2, py = V ? jam - lado * 0.2 : lejos + sig * 0.9; if (!walkableT(tileAt(me.f, px, py))) return null;
  return { d, lado, ex, ey, nx, ny };
}
function rlPlano(k, alto) { const m = new THREE.Mesh(new THREE.PlaneGeometry(alto * RL_IMG[k], alto), new THREE.MeshLambertMaterial({ map: rlTex(k), emissiveMap: rlTex(k), emissive: 0x6a6a70, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.03 })); m.renderOrder = 3; m.receiveShadow = false; return m; }
// debajo del pelo, una bata negra que se pierde hacia el piso
function rlBata() {
  if (!RL.bata) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.filter = 'blur(3px)'; const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(7,6,8,1)'); q.addColorStop(0.7, 'rgba(5,5,7,.96)'); q.addColorStop(1, 'rgba(4,4,6,0)'); x.fillStyle = q;
    x.beginPath(); x.moveTo(34, 0); x.lineTo(94, 0); x.quadraticCurveTo(112, 14, 110, 60); x.lineTo(118, 256); x.lineTo(10, 256); x.lineTo(18, 60); x.quadraticCurveTo(16, 14, 34, 0); x.fill(); RL.bata = new THREE.CanvasTexture(c); RL.bata.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.3), new THREE.MeshBasicMaterial({ map: RL.bata, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.set(0, -0.86, -0.02); m.renderOrder = 2; return m;
}
function rlAsoma(me, cerca) {
  const p = rlHueco(me, cerca); if (!p) return false; rlQuita();
  const cara = rlPlano('quieta', 1.02); cara.add(rlBata()); scene.add(cara);
  RL.as = Object.assign(p, { cara, f: me.f, t0: w.t, visto: 0, fuera: 0, se: 0, alto: 1.42 + Math.random() * 0.3, cerca }); return true;
}
function rlQuita() { const A = RL.as; if (!A) return; scene.remove(A.cara); A.cara.traverse(o => { o.geometry.dispose(); o.material.dispose(); }); RL.as = null; }
function rlAsomaTick(dt, me) {
  const A = RL.as; if (!me || !me.alive || me.f !== A.f || w.g.hunt || me.rupt || A.d.closed || w.phase !== 'night') return rlQuita();
  // sigue la línea que va de tu ojo a la arista: siempre asoma lo mismo, te muevas como te muevas
  const e = rlEsquina(me, A.d, A.lado); if (!e) return rlQuita(); A.ex += (e.ex - A.ex) * Math.min(1, dt * 6); A.ey += (e.ey - A.ey) * Math.min(1, dt * 6);
  const cx = camera.position.x, cz = camera.position.z, dx = A.ex - cx, dz = A.ey - cz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let sx = -uz, sz = ux; if (sx * A.nx + sz * A.ny < 0) { sx = -sx; sz = -sz; } // hacia el muro
  const der = -(Math.sin(yaw)) * sx + Math.cos(yaw) * sz > 0 ? 1 : -1; // 1: el muro queda a la derecha en pantalla
  const mira = ux * Math.cos(yaw) + uz * Math.sin(yaw), ve = mira > 0.86 && !(performance.now() < (RL.ciego || 0)), libre = los(me.f, me.x, me.y, A.ex - A.nx * 0.12 - ux * 0.1, A.ey - A.ny * 0.12 - uz * 0.1);
  if (ve && libre) A.visto += dt; else if (!A.visto) A.fuera += dt;
  if (!A.se && (A.visto > (mira > 0.975 ? 0.55 : 0.95) || (A.visto && l < 2.6))) { A.se = 1e-3; RL.vistas += A.cerca ? 0 : 1; S('r_breath', { f: me.f, x: A.ex, y: A.ey }, { vol: 0.8, rate: 0.85 }); tone(58, 1.1, 'sine', 0.16, null, -14); }
  if (!A.se && !A.visto && (l < 2.3 || l > 11 || A.fuera > 26)) return rlQuita(); if (A.se && (A.se += dt) > 0.75) return rlQuita();
  const sale = A.se ? Math.pow(Math.min(1, A.se / 0.42), 2) : 0, resp = Math.sin(w.t * 1.7) * 0.006, base = A.f * FH, lad = -0.035 + sale * 0.62 + resp, k = 0.36;
  A.cara.position.set(A.ex + ux * k + sx * lad, base + A.alto - 0.12 - sale * 0.05, A.ey + uz * k + sz * lad); A.cara.lookAt(cx, A.cara.position.y, cz); A.cara.rotateZ(-der * (0.10 - sale * 0.16)); A.cara.scale.x = der;
}

// ---------- el retrato ----------
// el cuadro ya traía tu cara; si dejas de verlo y vuelves, ya no es la tuya
function rlRetratos(me) {
  if (!me || !rlLista('quieta')) return; casa3d.portraits.forEach((g, n) => { const p = (w.portraits || [])[n]; if (!p || p.f !== me.f || g.userData.rl === 2) return;
    const dx = p.x - me.x, dy = p.y - me.y, l = Math.hypot(dx, dy), ve = l < 8 && (dx * Math.cos(yaw) + dy * Math.sin(yaw)) / (l || 1) > 0.7 && los(me.f, me.x, me.y, p.x + (p.nx || 0) * 0.3, p.y + (p.ny || 0) * 0.3);
    if (ve) { g.userData.vio = (g.userData.vio || 0) + 0.1; g.userData.no = 0; return; } if ((g.userData.vio || 0) < 0.6) return; if ((g.userData.no = (g.userData.no || 0) + 0.1) < 2.5) return;
    const pic = g.children[1], c = document.createElement('canvas'); c.width = 352; c.height = 480; const x = c.getContext('2d'), q = x.createRadialGradient(176, 210, 40, 176, 240, 300); q.addColorStop(0, '#6a5a44'); q.addColorStop(1, '#17110b'); x.fillStyle = q; x.fillRect(0, 0, 352, 480);
    x.filter = 'grayscale(1) sepia(.45) brightness(1.75) contrast(.92)'; x.drawImage(RL.img.quieta, 90, 60, 470, 641, 0, 0, 352, 480); x.filter = 'none'; for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(${k % 3 ? '20,12,6' : '230,215,180'},${Math.random() * 0.25})`; x.fillRect(Math.random() * 352, Math.random() * 480, 1, 2 + Math.random() * 26); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; pic.material = new THREE.MeshLambertMaterial({ map: t, emissive: 0x0c0a08 }); g.userData.rl = 2; }); }

// ---------- la tele: alguien pegado al vidrio ----------
const _drawEyesRl = drawEyes;
drawEyes = function (ctx, t, lx, ly) {
  if (!rlLista('ojo') || !rlLista('g0')) return _drawEyesRl(ctx, t, lx, ly); ctx.fillStyle = '#030303'; ctx.fillRect(0, 0, TVW, TVH); const tic = Math.floor(t * 9), j = (tic * 7919 % 13) / 13 - 0.5; ctx.save(); ctx.filter = 'grayscale(1) contrast(1.35) brightness(1.5)';
  const n = t % 5.2; if (n < 3.1) { const z = 1 + n * 0.09, W0 = 800 / z, H0 = W0 * 0.75 * 0.9; ctx.drawImage(RL.img.ojo, (800 - W0) / 2 + lx * 26, Math.max(0, (450 - Math.min(450, H0)) / 2), W0, Math.min(450, H0), 0, 0, TVW, TVH); } // el ojo se acerca
  else { const z = 1.15 + (n - 3.1) * 0.7, hh = 430 / z; ctx.drawImage(RL.img[n > 4.6 ? 'g1' : 'g0'], 300 - hh * 0.667 + lx * 14 + j * 5, 300 - hh * 0.5, hh * 1.333, hh, 0, 0, TVW, TVH); }
  ctx.restore(); for (let y = 0; y < TVH; y += 3) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0, y, TVW, 1); } if (!suave() && tic % 11 === 0) { ctx.fillStyle = 'rgba(210,220,235,.16)'; ctx.fillRect(0, (tic * 37) % TVH, TVW, 22); } noiseOver(ctx, 0.14); };

// ---------- el pasillo del otro lado: quien te sigue tiene cara ----------
const _ruHallBuildRl = ruHallBuild;
ruHallBuild = function (R) { _ruHallBuildRl(R); const H = RU.hall; if (!H || !rlLista('quieta')) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.775), new THREE.MeshBasicMaterial({ map: rlTex('quieta'), color: 0x000000, transparent: true, depthWrite: false })); m.renderOrder = 4; m.visible = false; H.s.add(m); H.cara = m; };
const _ruHallTickRl = ruHallTick;
ruHallTick = function (R, dt) { _ruHallTickRl(R, dt); const H = RU.hall; if (!H || !H.cara) return; const mira = Math.cos(yaw) < 0.25 && H.fig.visible, d = H.x - H.figX; H.luzC = clamp((H.luzC || 0) + (mira ? dt * 1.1 : -dt * 5), 0, 1); H.cara.visible = H.fig.visible && H.luzC > 0.02; // al mirarla, la cara va saliendo de lo negro
  const v = H.luzC * clamp(1.15 - d / 11, 0.25, 0.95); H.cara.material.color.setScalar(v); H.cara.position.set(H.figX + 0.24, 1.78, 0); H.cara.rotation.y = Math.PI / 2; };

// ---------- el cuadro de más cuando el juego se traba ----------
const _renderViewRl = renderView;
renderView = function () { const R = RU.R; if (R && R.k === 'congelado' && !R.rl && w.t - R.t0 > 2.35 && !suave() && rlLista('ojo')) { R.rl = true; const el = document.createElement('div'); el.style.cssText = `position:fixed;inset:0;z-index:2;background:#000 url(${ASSET}r/ojo.webp) center/cover;filter:brightness(.85);pointer-events:none`; $('#stage').after(el); setTimeout(() => el.remove(), 130); } _renderViewRl(); };

// ---------- cuándo ----------
const _playEventsRl = playEvents;
playEvents = function () {
  if (w) for (const e of w.events) {
    if (e.type === 'death' && w.opt.role === 'inv' && e.who === ME && rlLista('g2')) rlPantalla([['g1', 0, 1.25], ['g2', 90, 1.5], ['g2', 210, 1.95]], 620);
    if (e.type === 'lab' && e.ok && e.who === ME && e.id === 'x_asoma') { const me = w.invs[ME]; if (!rlAsoma(me, true)) toast('Aquí no hay una puerta abierta a la vista. Abre una, aléjate unos pasos y vuelve a probar.', '', 5); }
    if (e.type === 'lab' && e.ok && e.who === ME && e.id === 'x_grito') bigScare(); }
  _playEventsRl();
};
let rlT = 0; const _updateSceneRl = updateScene;
updateScene = function (t, dt) {
  _updateSceneRl(t, dt); if (!w || !scene) return; const me = w.opt.role === 'inv' ? w.invs[ME] : null;
  if (RL.noche !== w) { RL.noche = w; RL.as = null; RL.vistas = 0; RL.next = w.t + 75 + Math.random() * 60; }
  if (RL.as) rlAsomaTick(dt, me); if ((rlT += dt) < 0.1) return; rlT = 0; rlRetratos(me);
  // tres por noche como mucho, y solo cuentan las que alcanzas a ver
  if (!RL.as && !w.lab && me && me.alive && !me.escaped && me.hidden < 0 && !me.rupt && w.phase === 'night' && !w.g.hunt && !isOutside(me) && w.t > RL.next && RL.vistas < 3 && menuOpt.cam === 'fp' && rlLista('quieta')) RL.next = w.t + (rlAsoma(me) ? 70 + Math.random() * 60 : 2);
};
window.__rl = RL;
