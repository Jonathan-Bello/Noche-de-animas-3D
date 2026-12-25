// ================= v2.2 · Terror analógico: el juego parece romperse =================
// Momentos cortos en que la casona deja de respetar sus propias reglas. Son sustos, nunca pistas ni castigos:
// no dejan evidencias, no enseñan al ánima, no matan y siempre te regresan a un lugar válido.
// Mientras dura una, no puede empezar una cacería. Nunca pasa afuera, escondido ni en plena cacería.
//   pared     empujas un muro y el muro cede: sales en el cuarto de junto
//   otro      igual, pero del otro lado hay un pasillo que no existe
//   piso      el piso deja de sostenerte y ves la casona desde abajo
//   solo      tu cuerpo camina sin ti
//   congelado el juego se traba; al volver, algo cambió
const RUPT = { pared: { dur: 2.4 }, otro: { dur: 24 }, piso: { dur: 5.6 }, solo: { dur: 5 }, congelado: { dur: 3.4 } };
CFG.rupt = { first: [150, 230], gap: [140, 220], arm: 70, push: 0.45, san: 4, far: 6 };
// más cuartos abiertos, más rota está la casa
const ruptMax = w => { const n = w.camp ? w.camp.open.size || w.camp.open.length || 0 : 12; return n <= 8 ? 1 : 2; };
const ruptOn = w => w.invs.some(i => i.rupt && w.t < i.rupt.until);
const ruptOk = (w, i) => i.alive && !i.escaped && i.hidden < 0 && !i.possessed && w.t >= (i.stunUntil || 0) && !isOutside(i) && roomOf(i) >= 0 && stairAt(i.x, i.y) < 0;

// dónde se sale al cruzar el muro que tienes enfrente: primero hay muro, luego un cuarto abierto donde cabes de pie
function ruptCruce(w, i, a) {
  const c = Math.cos(a), s = Math.sin(a), r0 = roomOf(i); let muro = false;
  for (let d = 0.3; d <= 4.6; d += 0.1) { const x = i.x + c * d, y = i.y + s * d, t = tileAt(i.f, x, y);
    if (!muro) { if (t === T.WALL) { if (d > 1.3) return null; muro = true; } else if (d > 1.3) return null; continue; }
    if (t === T.VOID) return null; if (!walkableT(t) || t === T.STAIR || collides(w, i, x, y)) continue;
    const r = roomAt(i.f, x, y); if (r < 0 || r === r0 || isOutside({ f: i.f, y }) || ['afuera', 'afuera1', 'vacio', 'vaciocapilla'].includes(ROOMS[i.f][r].id)) continue;
    if (w.camp && !campRoomOpen(new Set(w.camp.open), i.f, r)) return null; // nunca a un cuarto tapiado
    return { x, y, r }; }
  return null;
}
const ruptMuro = (w, i, a) => { for (let d = 0.2; d <= 0.95; d += 0.1) if (tileAt(i.f, i.x + Math.cos(a) * d, i.y + Math.sin(a) * d) === T.WALL) return true; return false; };
// a dónde te lleva tu cuerpo cuando camina solo: el tramo despejado más largo, lejos del ánima
function ruptRumbo(w, i) {
  let best = null; for (let k = 0; k < 16; k++) { const a = i.face + k * Math.PI / 8, c = Math.cos(a), s = Math.sin(a); let d = 0;
    while (d < 5 && walkableT(tileAt(i.f, i.x + c * (d + 0.3), i.y + s * (d + 0.3))) && tileAt(i.f, i.x + c * (d + 0.3), i.y + s * (d + 0.3)) !== T.STAIR && !collides(w, i, i.x + c * (d + 0.3), i.y + s * (d + 0.3))) d += 0.3;
    const p = { x: i.x + c * d, y: i.y + s * d }, g = w.g, v = d + (Math.cos(a - i.face) < 0 ? 0.8 : 0) - (g.f === i.f && d2(p, g) < 4 ? 4 : 0) - (isOutside({ f: i.f, y: p.y }) ? 9 : 0); if (d > 1.2 && (!best || v > best.v)) best = Object.assign(p, { v, a }); }
  return best;
}
function ruptStart(w, i, k, extra) {
  const R = Object.assign({ k, t0: w.t, until: w.t + RUPT[k].dur, x0: i.x, y0: i.y }, extra || {});
  if (k === 'solo') { const p = ruptRumbo(w, i); if (!p) return false; R.tx = p.x; R.ty = p.y; R.a = p.a; }
  else i.stunUntil = Math.max(i.stunUntil || 0, R.until); // el cuerpo se queda quieto; en «solo» lo mueve la misma entrada de siempre
  i.vx = i.vy = 0; i.rupt = R;
  w.ev('rupt', Object.assign({ who: i.id, f: i.f, x: i.x, y: i.y }, R)); w.stats.rupt = (w.stats.rupt || 0) + 1;
  if (w.bitacora) blog(w, 'casa', `La casona se rompió con ${i.name}: «${k}».`, i); return true;
}
function ruptEnd(w, i, corta) {
  const R = i.rupt; if (!R) return; i.rupt = null; if (R.k !== 'solo') i.stunUntil = Math.min(i.stunUntil || 0, w.t);
  if (R.k === 'pared') { i.x = corta ? R.x0 : R.x1; i.y = corta ? R.y0 : R.y1; } // interrumpida, te devuelve a tu lado
  w.ev('ruptFin', { who: i.id, k: R.k, corta: !!corta, f: i.f, x: i.x, y: i.y }); if (!corta && !w.lab) w.haunt(i, CFG.rupt.san);
}
// empujar el muro: la primera vez que lo intentes con la casa «armada», cede
function ruptEmpuja(w, i, inp, dt) {
  const A = w.ruptArm; if (!A || A.who !== i.id) return; if (w.phase !== 'night' || w.g.hunt) { A.push = 0; return; } // un muro armado no es salida de una cacería
  const quiere = inp && (inp.mx || inp.my || inp.moving), a = inp && (inp.mx || inp.my) ? Math.atan2(inp.my, inp.mx) : i.face;
  const mueve = Math.hypot(i.x - (A.x === undefined ? i.x : A.x), i.y - (A.y === undefined ? i.y : A.y)); A.x = i.x; A.y = i.y;
  if (!quiere || !ruptOk(w, i) || mueve > CFG.walk * dt * 0.75 || !ruptMuro(w, i, a)) { A.push = 0; return; }
  A.push = (A.push || 0) + dt; if (A.push < CFG.rupt.push) return;
  const p = A.k === 'otro' ? null : ruptCruce(w, i, a), S = w.ruptS; if (!p && S.used.includes('otro')) { A.push = 0; return; } // ese muro no da a ningún lado: busca otro
  w.ruptArm = null; S.used.push(p ? 'pared' : 'otro'); S.n++; S.next = w.t + rnd(...CFG.rupt.gap);
  ruptStart(w, i, p ? 'pared' : 'otro', p ? { x1: p.x, y1: p.y, a } : { a });
}
function ruptTick(w, dt) {
  const S = w.ruptS; if (!S) return;
  for (const i of w.invs) { const R = i.rupt; if (!R) continue; // termina a tiempo, o de golpe si algo grave la interrumpe
    if (!i.alive || w.phase !== 'night' || (w.g.hunt && !w.g.hunt.lab)) { ruptEnd(w, i, true); continue; }
    if (R.k === 'pared') { const k = clamp((w.t - R.t0 - 0.3) / (RUPT.pared.dur - 0.7), 0, 1); i.x = R.x0 + (R.x1 - R.x0) * k; i.y = R.y0 + (R.y1 - R.y0) * k; }
    if (w.t >= R.until) ruptEnd(w, i); }
  if (w.lab || w.phase !== 'night') return;
  if (w.ruptArm && w.g.hunt) w.ruptArm.until += dt; // la cacería no gasta el tiempo del muro
  if (w.ruptArm && w.t > w.ruptArm.until) { w.ruptArm = null; S.next = w.t; S.nopared = true; }
  if (w.g.hunt || w.ruptArm || ruptOn(w) || S.n >= ruptMax(w) || w.t < S.next) return;
  const c = w.invs.filter(i => !i.bot && ruptOk(w, i) && !(w.g.f === i.f && d2(w.g, i) < CFG.rupt.far)); if (!c.length) { S.next = w.t + 6; return; }
  if (S.used.length >= 5) S.used = []; const i = pick(c), op = ['pared', 'piso', 'solo', 'congelado', 'otro'].filter(k => !S.used.includes(k) && !(S.nopared && (k === 'pared' || k === 'otro')));
  const k = !S.used.length && !S.nopared ? 'pared' : op.length ? pick(op) : null; S.nopared = false; if (!k) { S.n = 99; return; } // la primera siempre es el muro: es la que menos se explica
  if (k === 'pared' || k === 'otro') { w.ruptArm = { who: i.id, k, until: w.t + CFG.rupt.arm }; return; }
  if (ruptStart(w, i, k)) { S.used.push(k); S.n++; S.next = w.t + rnd(...CFG.rupt.gap); } else S.next = w.t + 8;
}
const _newWorldRupt = newWorld;
newWorld = function (opt) { const w = _newWorldRupt(opt); w.ruptS = { next: rnd(...CFG.rupt.first), n: w.core ? 0 : 99, used: (opt && opt.rupturas || []).slice() }; w.ruptArm = null; return w; };
// «solo»: las piernas obedecen a la casa, no a ti. La usan el motor y, en línea, la computadora de quien camina
function ruptInput(w, i, inp) {
  const R = i && i.rupt; if (!R || R.k !== 'solo' || !inp) return inp; const dx = R.tx - i.x, dy = R.ty - i.y, l = Math.hypot(dx, dy), va = l > 0.35 && w.t - R.t0 > 0.4 && w.t < R.until - 1;
  return Object.assign({}, inp, { mx: va ? dx / l : 0, my: va ? dy / l : 0, sprint: false, crouch: false, use: false, press: new Set() });
}
const _stepRupt = step;
step = function (w, dt, input) {
  if (input && w.invs.some(i => i.rupt)) input = input.multi ? Object.assign({}, input, { by: Object.fromEntries(Object.entries(input.by).map(([k, v]) => [k, ruptInput(w, w.invs[k], v)])) }) : ruptInput(w, w.invs[0], input);
  _stepRupt(w, dt, input); if (w.over || !w.ruptS) return;
  if (w.ruptArm) { const i = w.invs[w.ruptArm.who], inp = input && input.multi ? input.by[i.id] : input; ruptEmpuja(w, i, inp, dt); }
  ruptTick(w, dt);
};
const _startHuntRupt = startHunt; startHunt = function (w, g) { return ruptOn(w) ? false : _startHuntRupt(w, g); };
// el laboratorio y la bitácora las piden por su nombre
const _casDoRupt = casDo;
casDo = function (w, k, v) {
  if (k.startsWith('x_')) { w.ev('cas', { k, who: v.id, f: v.f, x: v.x, y: v.y }); return; } // solo se ven en la pantalla de quien las prueba (realista3d.js)
  if (!k.startsWith('r_')) return _casDoRupt(w, k, v);
  const q = k.slice(2); if (!ruptOk(w, v)) { w.cas.retry = true; w.cas.retryWhy = 'tienes que estar de pie, dentro de un cuarto'; return; }
  if (q === 'pared') { let p = null, a = 0; for (let n = 0; n < 24 && !p; n++) { a = v.face + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * Math.PI / 12; p = ruptCruceLejos(w, v, a); }
    if (!p) { w.cas.retry = true; w.cas.retryWhy = 'no hay un muro que dé a otro cuarto; acércate a una pared'; return; } ruptStart(w, v, 'pared', { x1: p.x, y1: p.y, a }); return; }
  if (!ruptStart(w, v, q, { a: v.face })) { w.cas.retry = true; w.cas.retryWhy = 'no hay espacio para caminar'; }
};
// en el laboratorio el muro puede estar más lejos: camina hasta él y lo cruza
function ruptCruceLejos(w, i, a) { for (let d = 0; d < 7; d += 0.4) { const q = Object.assign({}, i, { x: i.x + Math.cos(a) * d, y: i.y + Math.sin(a) * d }); if (d && !walkableT(tileAt(i.f, q.x, q.y))) return null; const p = ruptCruce(w, q, a); if (p) return p; } return null; }
