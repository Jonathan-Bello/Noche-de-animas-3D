// ================= v2.2 · Las pruebas salen de lo que hace el ánima =================
// Temperatura: toda la casa empieza igual y se enfría por donde el ánima pasa. Un cuarto de paso se enfría un rato y se
// recupera; su guarida es el único que sigue bajando.
// Manos: solo en la puerta que el ánima movió (abrió, cerró o azotó). Pisadas: solo después de pisar ceniza.
// Espejo: se lleva en la mano y muestra lo que hay detrás de ti; por ratos, también al ánima. Gas: el azufre se junta solo en un cuarto cerrado.
CFG.temp = { base: 18, home: 2, zero: -6, roam: 7, hall: 10, tauHome: 45, tauRoam: 15, warm: 120, warmHome: 400 }; // °C y segundos
CFG.huella = { mano: 0.75, dur: 30, durPie: 60, cerrar: 0.7, gap: 12, paso: 0.55, pasos: 8, max: 6 }; // en una puerta movida: probabilidad y segundos
CFG.reflejo = { r: 7, cono: 0.5, on: 4, off: [5, 11], ver: 0.8 }; // se refleja 4 s de cada 9 a 15; hay que sostenerla casi un segundo a la vista
CFG.gasCuarto = { llena: 15, escapa: 8 }; // segundos con el ánima dentro y todo cerrado para llegar a rojo; segundos para vaciarse con una puerta abierta
CFG.ash.prints = CFG.huella.durPie; // la ceniza no se oye de lejos: sus pisadas duran más que la mano

const _newWorldPr = newWorld;
newWorld = function (opt) {
  const w = _newWorldPr(opt); w.trails = []; w.trailId = 0;
  if (w.core) { w.temp = w.rastro.map(a => new Float32Array(a.length).fill(CFG.temp.base)); w.rastro[w.g.home.f][w.g.home.r] = 0; }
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
function ghostMovedDoor(w, g, d) { d.cruceT = w.t; w.puertaOida = { f: d.f, x: d.x, y: d.y, t: w.t }; if (g.def.ev.includes('CE') && Math.random() < CFG.huella.mano) d.printsUntil = w.t + CFG.huella.dur; }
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
    if (a.prints && !a.siguio) { a.siguio = true; const s = { id: ++w.trailId, f: g.f, until: w.t + H.durPie, glow: 0, p: [Math.round(a.x * 100) / 100, Math.round(a.y * 100) / 100] }; w.trails.push(s); if (w.trails.length > H.max) w.trails.shift(); g.trail = s; g.trailAt = { x: g.x, y: g.y }; } }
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
// ---------- gas: el azufre se junta en el cuarto cerrado donde está el ánima; si se abre una puerta, se escapa ----------
const PUERTAS_CUARTO = new Map(); // «piso:cuarto» → { arco, n: índices de sus puertas }
function puertasDe(w, f, r) {
  const key = f + ':' + r; let c = PUERTAS_CUARTO.get(key); if (c) return c;
  const toca = (x, y, o) => [0.9, -0.9, 1.4, -1.4].some(k => roomAt(f, x + (o === 'V' ? k : 0), y + (o === 'V' ? 0 : k)) === r);
  c = { arco: NDALayout.doors.some(d => d.kind === 'arco abierto' && d.floor === f && toca((d.rect[0] + d.rect[2]) / 2, (d.rect[1] + d.rect[3]) / 2, d.rect[2] - d.rect[0] === 1 ? 'V' : 'H')), n: w.doors.map((d, k) => d.f === f && toca(d.x, d.y, d.o) ? k : -1).filter(k => k >= 0) };
  PUERTAS_CUARTO.set(key, c); return c;
}
function cuartoCerrado(w, f, r) { if (r < 0 || isHall(f, r)) return false; const c = puertasDe(w, f, r); return !c.arco && c.n.length > 0 && c.n.every(k => w.doors[k].closed); }
function gasTick(w, dt) {
  const g = w.g, C = CFG.gasCuarto, awake = !['despertando', 'desvanecida'].includes(g.state) && w.phase === 'night';
  for (const it of w.items) { if (it.kind !== 'gases') continue; const p = itemPos(w, it); if (!p) continue;
    if (it.gasRojo) { observe(w, 'AZ', (it.holder && it.holder.alive ? it.holder : null) || witnessOf(w, p, 5), 'el medidor marca azufre'); continue; }
    const r = roomAt(p.f, p.x, p.y), antes = it.gasAcc || 0; it.gasCerrado = cuartoCerrado(w, p.f, r);
    const sube = it.gasCerrado && awake && g.def.ev.includes('AZ') && g.f === p.f && roomOf(g) === r;
    it.gasAcc = clamp(antes + (sube ? dt / C.llena : it.gasCerrado ? 0 : -dt / C.escapa), 0, 1);
    if (it.gasAcc >= 1) { it.gasRojo = true; w.ev('gases', { f: p.f, x: p.x, y: p.y, rojo: true }); }
    else if (Math.floor(it.gasAcc * 4) > Math.floor(antes * 4)) w.ev('gases', { f: p.f, x: p.x, y: p.y, rojo: false }); }
}
const _dropItemPr = dropItem;
dropItem = function (w, i, k) { const it = i.slots[k], r = _dropItemPr(w, i, k); if (r && it && it.kind === 'gases') it.gasRojo = false; return r; };
// los bots corren con la lámpara a la puerta que acaban de oír, como haría una persona
const _botStudyPr = botStudy;
botStudy = function (w, b, home, dt, sp) {
  const q = w.puertaOida, k = b.slots.findIndex(s => s && s.kind === 'uv');
  if (q && k >= 0 && !botK(w).CE && w.t - q.t < CFG.huella.dur && q.f === b.f && d2(q, b) < 18) { b.hand = k; if (d2(q, b) > 2.5) navTo(w, b, q, CFG.walk * 1.25, dt); else b.face = Math.atan2(q.y - b.y, q.x - b.x); return true; }
  return _botStudyPr(w, b, home, dt, sp);
};
// con pruebas que tardan más, también tardan más en descartarlas
Object.assign(RULE_T, { CE: 300, AZ: 240 });
// los bots cierran las puertas del cuarto donde dejaron el medidor
function gasBots(w) {
  if (w.t < (w.gasBotAt || 0) || w.g.hunt) return; w.gasBotAt = w.t + 2;
  for (const it of w.items) { if (it.kind !== 'gases' || it.holder || it.gasRojo) continue; const r = roomAt(it.f, it.x, it.y); if (r < 0 || isHall(it.f, r)) continue;
    for (const k of puertasDe(w, it.f, r).n) { const d = w.doors[k]; if (d.closed || d.ext) continue; const b = alive(w).find(i => i.bot && i.f === d.f && d2(i, d) < 3); if (!b || [w.g, ...w.invs].some(e => e.f === d.f && d2(e, d) < 1.1)) continue;
      d.closed = true; d.anim = 0; w.noise(d, 4, 'door'); w.ev('doorToggle', { f: d.f, x: d.x, y: d.y, closed: true }); return; } }
}

const _toolTickPr = toolTick;
toolTick = function (w, dt) { if (w.temp) tempTick(w, dt); doorTick(w); trailTick(w); _toolTickPr(w, dt); trailSeen(w); reflejoTick(w, dt); gasTick(w, dt); gasBots(w); };
