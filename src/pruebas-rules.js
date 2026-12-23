// ================= v2.2 · Las pruebas salen de lo que hace el ánima =================
// Temperatura: toda la casa empieza igual y se enfría por donde el ánima pasa. Un cuarto de paso se enfría un rato y se
// recupera; su guarida es el único que sigue bajando.
// Manos: solo en la puerta que el ánima movió (abrió, cerró o azotó). Pisadas: solo después de pisar ceniza.
// Espejo: se lleva en la mano y muestra lo que hay detrás de ti; por ratos, también al ánima. Gas: avisa cada vez que pasa.
CFG.temp = { base: 18, home: 2, zero: -6, roam: 7, hall: 10, tauHome: 45, tauRoam: 15, warm: 120, warmHome: 400 }; // °C y segundos
CFG.huella = { mano: 0.75, dur: 120, cerrar: 0.7, gap: 12, paso: 0.55, pasos: 8, max: 6 }; // en una puerta movida: probabilidad y segundos
CFG.reflejo = { r: 7, cono: 0.5, on: 4, off: [5, 11], ver: 0.8 }; // se refleja 4 s de cada 9 a 15; hay que sostenerla casi un segundo a la vista
CFG.gasPaso = { s: 1.5, rojo: 0.5, luz: 15 }; // cada pasada: 50 % de oler a azufre, si tiene esa prueba
CFG.ash.prints = 120;

const _newWorldPr = newWorld;
newWorld = function (opt) {
  const w = _newWorldPr(opt); w.trails = []; w.trailId = 0;
  if (w.core) { w.temp = w.rastro.map(a => new Float32Array(a.length).fill(CFG.temp.base)); w.rastro[w.g.home.f][w.g.home.r] = 0;
    for (let k = 0; k < 2; k++) w.items.push(Object.assign(newItem('ceniza', { f: 0, x: 14.4 + k * 0.95, y: 55.55 }), { h: 0.78 })); } // dos puños en la mesa de la base
  return w;
};
function tempTick(w, dt) {
  const g = w.g, C = CFG.temp, gr = roomOf(g), on = !['despertando', 'desvanecida'].includes(g.state) && w.phase === 'night';
  for (let f = 0; f < 2; f++) for (let r = 0; r < w.temp[f].length; r++) {
    const home = f === g.home.f && r === g.home.r, here = on && f === g.f && r === gr;
    const to = !here ? C.base : home ? (g.def.ev.includes('BC') ? C.zero : C.home) : isHall(f, r) ? C.hall : C.roam;
    if (here && w.temp[f][r] < to) continue; // un cuarto de paso nunca se enfría más que su límite
    w.temp[f][r] += (to - w.temp[f][r]) * (1 - Math.exp(-dt / (here ? (home ? C.tauHome : C.tauRoam) : home ? C.warmHome : C.warm)));
  }
}
// dentro del cuarto hace más frío cerca de su punto frío: ahí es donde baja de cero
const _tempAtPr = tempAt;
tempAt = function (w, f, x, y) {
  if (!w.temp) return _tempAtPr(w, f, x, y); const r = roomAt(f, x, y); if (r < 0) return CFG.temp.base;
  const c = w.cold[f][r], k = clamp(1.15 - (c ? Math.hypot(c.x - x, c.y - y) : 9) / 9, 0.7, 1); return CFG.temp.base - (CFG.temp.base - w.temp[f][r]) * k;
};

// ---------- manos: en la puerta que movió ----------
function ghostMovedDoor(w, g, d) { d.cruceT = w.t; if (g.def.ev.includes('CE') && Math.random() < CFG.huella.mano) d.printsUntil = w.t + CFG.huella.dur; }
const _ghostEventPr = ghostEvent;
ghostEvent = function (w, g, type, extra) {
  const res = _ghostEventPr(w, g, type, extra), d = extra && extra.door; if (!d) return res;
  if (type === 'portazo') ghostMovedDoor(w, g, d);
  // a veces cierra la puerta que acaba de cruzar: se oye, y ahí hay que ir a alumbrar
  else if (type === 'door' && !g.hunt && !d.ext && !d.closed && w.t > (d.cruceT || -99) + CFG.huella.gap) { d.cruceT = w.t; if (Math.random() < CFG.huella.cerrar) g.cierra = d; }
  return res;
};
function doorTick(w) {
  const g = w.g; for (const d of w.doors) if (d.movio !== undefined) { d.movio = undefined; ghostMovedDoor(w, g, d); } // la abrió
  const d = g.cierra; if (!d) return; if (d.closed || g.hunt || g.f !== d.f || d2(d, g) > 5) { g.cierra = null; return; }
  if (d2(d, g) < 1.2 || w.invs.some(i => i.alive && i.f === d.f && d2(i, d) < 1.4)) return;
  g.cierra = null; d.closed = true; d.anim = 0; w.noise(d, 14, 'door'); w.ev('doorToggle', { f: d.f, x: d.x, y: d.y, closed: true }); ghostMovedDoor(w, g, d);
}
// ---------- pisadas: salen de la ceniza que pisó y dicen hacia dónde siguió ----------
function trailTick(w) {
  const g = w.g, H = CFG.huella; w.trails = w.trails.filter(q => w.t < q.until);
  for (const a of w.ashes) { if (!a.stepped) continue; if (w.t > (a.printsUntil || 0)) { a.stepped = a.prints = a.siguio = false; continue; } // la ceniza sigue ahí: puede volver a pisarla
    if (a.prints && !a.siguio) { a.siguio = true; const s = { id: ++w.trailId, f: g.f, until: w.t + H.dur, glow: 0, p: [Math.round(a.x * 100) / 100, Math.round(a.y * 100) / 100] }; w.trails.push(s); if (w.trails.length > H.max) w.trails.shift(); g.trail = s; g.trailAt = { x: g.x, y: g.y }; } }
  const s = g.trail; if (!s) return; if (g.f !== s.f || s.p.length >= H.pasos * 2 || !w.trails.includes(s)) { g.trail = null; return; }
  const a = g.trailAt, R = v => Math.round(v * 100) / 100; let d = Math.hypot(g.x - a.x, g.y - a.y);
  while (d >= H.paso && s.p.length < H.pasos * 2) { a.x += (g.x - a.x) * H.paso / d; a.y += (g.y - a.y) * H.paso / d; d -= H.paso; if (walkableT(tileAt(s.f, a.x, a.y))) s.p.push(R(a.x), R(a.y)); }
}
function trailSeen(w) {
  for (const i of alive(w)) { const it = handItem(i); if (!it || it.kind !== 'uv' || i.hidden >= 0) continue;
    for (const s of w.trails) { if (s.f !== i.f) continue; let vis = false;
      for (let k = 0; k < s.p.length && !vis; k += 2) { const x = s.p[k], y = s.p[k + 1]; vis = Math.hypot(x - i.x, y - i.y) <= CFG.uv.r && angDiff(Math.atan2(y - i.y, x - i.x), i.face) <= 0.75 && los(i.f, i.x, i.y, x, y); }
      if (vis) { s.glow = w.t + 0.4; observe(w, 'CE', i, 'pisadas bajo la luz UV'); } } }
}
// ---------- espejo: lo que hay detrás de ti ----------
espejoTick = function () {}; // ya no se deja en el piso esperando una marca
const reflejoOn = w => w.t < (w.g.reflejo || 0) && !['despertando', 'desvanecida'].includes(w.g.state);
function reflejoTick(w, dt) {
  const g = w.g, C = CFG.reflejo; if (!g.def.ev.includes('ES') && !(w.t < (w.labReflUntil || 0))) return;
  if (w.t >= (g.reflejoNext || 0)) { g.reflejo = w.t + C.on; g.reflejoNext = g.reflejo + rnd(C.off[0], C.off[1]); }
  for (const i of alive(w)) { const it = handItem(i); if (!it || it.kind !== 'espejo') continue;
    // los bots no saben apuntar: basta con que la tengan cerca y a la vista
    const ve = reflejoOn(w) && i.hidden < 0 && g.f === i.f && d2(g, i) <= C.r && (i.bot || angDiff(Math.atan2(g.y - i.y, g.x - i.x), i.face + Math.PI) <= C.cono) && los(i.f, i.x, i.y, g.x, g.y);
    it.reflT = ve ? (it.reflT || 0) + dt : 0; if (!ve) continue; it.reflUntil = w.t + 0.5;
    if (it.reflT >= C.ver) { if (w.t > (it.reflSon || 0)) { it.reflSon = w.t + 12; w.ev('espejo', { f: i.f, x: i.x, y: i.y }); } observe(w, 'ES', i, 'el ánima en el reflejo'); } }
}
// ---------- gas: pita en cada pasada, se reinicia solo y guarda el azufre ----------
function gasTick(w, dt) {
  const g = w.g, C = CFG.gasPaso, awake = !['despertando', 'desvanecida'].includes(g.state) && w.phase === 'night';
  for (const it of w.items) { if (it.kind !== 'gases') continue; const p = itemPos(w, it); if (!p) continue;
    const cerca = awake && p.f === g.f && (d2(p, g) <= CFG.gas.r || (roomAt(p.f, p.x, p.y) >= 0 && roomAt(p.f, p.x, p.y) === roomOf(g)));
    it.gasAcc = clamp((it.gasAcc || 0) + (cerca ? dt : -dt), 0, C.s); if (it.gasAcc === 0) it.gasDentro = false;
    if (it.gasAcc >= C.s && !it.gasDentro) { it.gasDentro = true; it.gasT = w.t; const rojo = g.def.ev.includes('AZ') && Math.random() < C.rojo;
      if (rojo) { it.gasRojo = true; it.redUntil = w.t + C.luz; } else it.yellowUntil = w.t + C.luz; w.ev('gases', { f: p.f, x: p.x, y: p.y, rojo }); }
    if (it.gasRojo) observe(w, 'AZ', (it.holder && it.holder.alive ? it.holder : null) || witnessOf(w, p, 5), 'el medidor marca azufre'); }
}
const _dropItemPr = dropItem;
dropItem = function (w, i, k) { const it = i.slots[k], r = _dropItemPr(w, i, k); if (r && it && it.kind === 'gases') { it.gasRojo = it.gasDentro = false; it.gasT = undefined; } return r; };

const _toolTickPr = toolTick;
toolTick = function (w, dt) { if (w.temp) tempTick(w, dt); doorTick(w); trailTick(w); _toolTickPr(w, dt); trailSeen(w); reflejoTick(w, dt); gasTick(w, dt); };
