// ================= v2.3 · Velas de los corredores: la luz también juega =================
// Empiezan prendidas. Dan luz de verdad (ahí no se pierde cordura por la oscuridad) y no dependen de los fusibles.
// El ánima las apaga al pasar: un corredor a oscuras dice por dónde anduvo. Se vuelven a prender con E, sin gastar nada.
CFG.velaMuro = { r: 3, sopla: 2.6, alcance: 1.7, alto: 1.55, cada: 6.5 };
// Los lugares salen del plano y son iguales para todos: pared con muro detrás, lejos de puertas, ventanas y muebles.
const VELAS = (() => {
  const out = [], C = CFG.velaMuro, libre = (f, x, y) => walkableT(tileAt(f, x, y));
  const pon = (f, x, y, nx, ny, sep) => {
    for (let d = -0.4; d <= 0.4; d += 0.4) { const a = x + (nx ? 0 : d), b = y + (ny ? 0 : d); if (tileAt(f, a - nx * 0.5, b - ny * 0.5) !== T.WALL || !libre(f, a + nx * 0.45, b + ny * 0.45)) return; }
    if (NDALayout.doors.some(d => d.floor === f && x > d.rect[0] - 1 && x < d.rect[2] + 1 && y > d.rect[1] - 1 && y < d.rect[3] + 1)) return;
    if (NDALayout.windows.some(v => { // por altura y no por piso: los cuartos de doble altura tienen ventanas en la planta alta
      const [a, b] = [v.start, v.end], alto = f * 3.8 + C.alto, bajo = v.floor * 3.8 + v.sillRelative;
      return alto > bajo - 0.6 && alto < bajo + v.height + 0.6 && Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y) < 1.9; })) return;
    if (NDALayout.stairs.some(s => { const q = s.rect || s.footprint; return q && x > q[0] - 1 && x < q[2] + 1 && y > q[1] - 1 && y < q[3] + 1; })) return;
    if (out.some(v => v.f === f && Math.hypot(v.x - x, v.y - y) < sep)) return;
    out.push({ f, x, y, nx, ny, id: out.length });
  };
  for (const f of [0, 1]) {
    for (let k = 0; k <= 26; k += 0.5) for (const s of k ? [-1, 1] : [1]) { // corredores: de en medio hacia las esquinas
      const x = 30 + s * (k + 1.75), y = 20 + s * k; if (x > 15.6 && x < 44.4) { pon(f, x, 10, 0, 1, C.cada); pon(f, x, 30, 0, -1, C.cada); } if (y > 10.6 && y < 29.4) { pon(f, 15, y, 1, 0, C.cada); pon(f, 45, y, -1, 0, C.cada); } }
    if (!f) for (const y of [36.5, 34.5, 33]) { pon(f, 27, y, 1, 0, 9); pon(f, 33, y, -1, 0, 5); } // el zaguán, una por lado
  }
  return out;
})();
// La luz, el soplo y la mano llegan solo por el lado del corredor: ni muros ni puertas cerradas de por medio.
const velaVe = (w, v, x, y) => los(v.f, v.x + v.nx * 0.3, v.y + v.ny * 0.3, x, y, 1.55, 1.55, w);
const velaMuroCerca = (w, i) => { if (!w.velas || i.hidden >= 0) return -1; let b = -1, bd = CFG.velaMuro.alcance; VELAS.forEach((v, k) => { if (w.velas[k] || v.f !== i.f) return; const d = Math.hypot(v.x - i.x, v.y - i.y); if (d < bd && angDiff(Math.atan2(v.y - i.y, v.x - i.x), i.face) < 0.9 && velaVe(w, v, i.x, i.y)) { bd = d; b = k; } }); return b; };
const velaMuroLuz = (w, e, r) => !!w.velas && VELAS.some((v, k) => w.velas[k] && v.f === e.f && Math.hypot(v.x - e.x, v.y - e.y) <= r && velaVe(w, v, e.x, e.y));

const _newWorldVe = newWorld;
newWorld = function (opt) { const w = _newWorldVe(opt); w.velas = VELAS.map(() => 1); return w; };
const _litAtVe = litAt;
litAt = function (w, e) { return _litAtVe(w, e) || velaMuroLuz(w, e, CFG.velaMuro.r); };
const _interactVe = interact;
interact = function (w, i) {
  if (!i.grabId) { const k = velaMuroCerca(w, i); if (k >= 0) { w.velas[k] = 1; w.ev('velaOn', { k, f: i.f, x: VELAS[k].x, y: VELAS[k].y }); return 'vela'; } }
  return _interactVe(w, i);
};
function velaTick(w) {
  const g = w.g; if (!w.velas || w.phase !== 'night' || ['despertando', 'desvanecida'].includes(g.state)) return;
  VELAS.forEach((v, k) => { if (!w.velas[k] || v.f !== g.f || Math.hypot(v.x - g.x, v.y - g.y) > CFG.velaMuro.sopla || !velaVe(w, v, g.x, g.y)) return;
    w.velas[k] = 0; w.ev('velaOff', { k, f: v.f, x: v.x, y: v.y }); });
}
const _toolTickVe = toolTick;
toolTick = function (w, dt) { _toolTickVe(w, dt); velaTick(w); };
