// ================= v2.1 · Agarrar lo que miras y agacharse =================
// Una sola regla para todos: el objeto que apuntas se agarra desde GRAB.reach; si no apuntas a nada, el más cercano a menos de GRAB.near.
// La puntería la calcula quien juega (grabId llega con la tecla) y aquí se comprueba que sí lo alcance.
const GRAB = { reach: 2.2, near: 1.3 };
CFG.crouch = 0.55; // velocidad al caminar agachado; no esconde ni cambia lo que oye el ánima
function grabReach(w, i, it, R) {
  if (!it || it.holder || it.f !== i.f || !layoutItemVisible(w, it) || d2(it, i) > (R || GRAB.reach)) return false;
  const n = Math.max(1, Math.ceil(d2(it, i) * 6)); // ni a través de un muro ni de una puerta cerrada
  for (let k = 1; k < n; k++) { const x = i.x + (it.x - i.x) * k / n, y = i.y + (it.y - i.y) * k / n; if (tileAt(i.f, x, y) === T.WALL || w.doors.some(d => d.f === i.f && d.closed && d.tiles.some(([a, b]) => a === (x | 0) && b === (y | 0)))) return false; }
  return true;
}
const grabAimed = (w, i, id) => { const it = id === undefined || id === null ? null : w.items.find(t => t.id === id); return grabReach(w, i, it) ? it : null; };
const _interactGrab = interact;
interact = function (w, i) {
  const it = i.hidden < 0 && !i.bot ? grabAimed(w, i, i.grabId) : null; i.grabId = null;
  if (it) { i.grabIt = it; const ok = pickUp(w, i); i.grabIt = null; return ok ? 'tomar' : 'lleno'; }
  return _interactGrab(w, i);
};
