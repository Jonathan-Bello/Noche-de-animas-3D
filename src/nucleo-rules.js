// ================= v2.0 · Núcleo: las reglas básicas del juego, sin extras =================
// Lo básico: encontrar la guarida, reunir 3 evidencias, apostar en la libreta y salir vivo.
// «esencial» (la de siempre) usa solo eso y tres objetos: té, rosario y copal. En la campaña, cada cuarto
// que se destapa trae un objeto más, así las reglas se aprenden de una en una.
// «completas» deja el juego como estaba en la v1.8: tragamonedas, dinero, objetivos y todos los objetos.
const esCore = opt => !!opt && !opt.lab && (!!opt.camp || opt.reglas !== 'completas');

const CORE_EQUIP = { te: [5, 3, 4, 5], rosario: [3, 2, 2, 3], copal: [3, 1, 2, 2], ceniza: [2, 2, 2, 2] }; // en solitario nadie más te cubre: lleva más
// lo que cada cuarto agrega a la noche cuando está destapado (en la campaña)
const CAMP_PRIZE = {
  B02: { te: 1 }, B03: { rosario: 1, cruz: 1 }, B05: { ruda: 1 }, B06: { limpia: 1 }, B09: { pan: 1 }, B10: { foco: 1, focos: 1 },
  A02: { limpia: 1 }, A04: { vela: 2 }, A06: { te: 1 }, A08: { rosario: 1 }, A09: { limpia: 1 }, A10: { te: 1 }, A11: { ceniza: 2 }, A12: { copal: 1 }, A14: { cruz: 1 }, A15: { te: 1 },
};
const campComplement = code => { if (code === 'B07') return 'abre la planta alta';
  return Object.entries(CAMP_PRIZE[code] || {}).map(([k, n]) => k === 'focos' ? `+${n} foco prendido a la vez` : `+${n} ${ITEMS[k].n}`).join(', '); };

// números que cambian con las reglas esenciales; los de la v1.8 se guardan para «completas»
const CFG_V18 = { huntFirst: CFG.huntFirst, huntGap: CFG0.huntGap, darkDrain: CFG.darkDrain, hallDrain: CFG.hallDrain, mustHunt: CFG.mustHunt, huntThrPlus: 0, soloThr: 10, force: CFG.force, equip: CFG.equip, ev: CFG.ev, uv: CFG.uv, termo: CFG.termo };
const CFG_CORE = { huntFirst: 150, huntGap: 75, darkDrain: 0.2, hallDrain: 0.08, mustHunt: 25, huntThrPlus: 10, soloThr: 5, force: { 1: 0.4, 2: 1.2, 3: 2.4, 4: 3.4 }, equip: null,
  // una evidencia que existe se deja ver más seguido: descartar por no verla es deducir, no apostar
  ev: { emf: 0.4, emfPulso: 0.5, pulso: [14, 24], voz: 0.5, espejo: 1 / 3, radio: 3 }, uv: Object.assign({}, CFG.uv, { p: 1, re: 25 }),
  // la guarida se siente fría en todo el cuarto y el termómetro se asienta antes: encontrarla abre la noche, no la consume
  termo: Object.assign({}, CFG.termo, { settle: 5, min: 0.65, zero: 40 }) };
// en solitario toda cacería va contra la misma persona: empiezan más tarde y dan más respiro
const CFG_CORE_SOLO = { huntFirst: 260, huntGap: 140, soloThr: 18 };
// cuánto dura la noche según cuántos son: una sola persona hace el trabajo de todo el equipo, y entre cuatro se busca en paralelo
const CORE_NIGHT = { 1: 1.3, 2: 1, 3: 0.85, 4: 0.75 };
const CFG_CORE_MESA = { 3: { huntFirst: 130, huntGap: 60 }, 4: { huntFirst: 115, huntGap: 50 } }; // y al ánima le sobra a quién buscar
const CORE_ROOM_SEC = 14; // cada cuarto destapado de más agrega estos segundos: una casa grande tarda más en recorrerse
const coreNight = opt => Math.round(((opt.night || 600) + (opt.camp ? Math.max(0, new Set(opt.camp.open).size - CAMP_INITIAL.length) * CORE_ROOM_SEC : 0)) * (CORE_NIGHT[clamp(opt.nInv || 1, 1, 4)] || 1));
const CORE_HOME_TRACE = 60; // rastro que ya hay en la guarida cuando llega el equipo
const ITEM_PLACES_V18 = Object.fromEntries(Object.entries(ITEM_PLACES).map(([k, v]) => [k, v.slice()]));

const _newWorldCore = newWorld;
newWorld = function (opt) {
  const core = esCore(opt); Object.assign(CFG, CFG_V18); Object.assign(ITEM_PLACES, ITEM_PLACES_V18); CFG0.huntGap = CFG_V18.huntGap;
  if (!core) return _newWorldCore(opt);
  Object.assign(CFG, CFG_CORE, opt.nInv === 1 ? CFG_CORE_SOLO : CFG_CORE_MESA[opt.nInv]); CFG0.huntGap = CFG.huntGap;
  const open = opt.camp ? new Set(opt.camp.open) : null, equip = Object.fromEntries(Object.entries(CORE_EQUIP).map(([k, a]) => [k, a.slice()])), prizes = [];
  if (open) {
    const isOpen = ([f, id]) => campRoomOpen(open, f, RID[f][id]), anyRoom = CAMP_FULL_HC.filter(h => campRoomOpen(open, h.f, h.r) && SURFACES[h.f][h.r].length).map(h => [h.f, ROOMS[h.f][h.r].id]);
    // nada se guarda en un cuarto tapiado: si sus lugares están cerrados, va a cualquier cuarto abierto
    for (const k in ITEM_PLACES) { const p = ITEM_PLACES_V18[k].filter(isOpen); ITEM_PLACES[k] = p.length ? p : shuffle(anyRoom.slice()); }
    for (const code of opt.camp.open) if (CAMP_PRIZE[code]) prizes.push(code);
  }
  CFG.equip = equip;
  const w = _newWorldCore(Object.assign({}, opt, { mods: {}, cursed: 'none', equip: opt.equip }, opt.night ? { night: coreNight(opt) } : null));
  w.core = true; w.mods = {}; w.obj = []; w.calma = { t: 0, max: rnd(...CORE_CALMA) };
  w.items = w.items.filter(it => it.kind !== 'fotocam');
  w.rastro[w.g.home.f][w.g.home.r] = CORE_HOME_TRACE;
  // el premio de cada cuarto destapado está en ese cuarto
  for (const code of prizes) for (const [k, n] of Object.entries(CAMP_PRIZE[code])) {
    if (k === 'focos') { w.lightLimit += n; continue; }
    for (let j = 0; j < n; j++) { const p = corePrizeSpot(w, code); w.items.push(Object.assign(newItem(k, p), { h: p.h })); }
  }
  if (w.g.bot !== false) w.g.mudanzas = 0; // la guarida es fija toda la noche: lo que dedujiste sigue valiendo
  return w;
};
// un hueco libre sobre un mueble del cuarto; si no hay mueble, en el piso
function corePrizeSpot(w, code) {
  const lr = LAYOUT_ROOMS.get(code), taken = p => w.items.some(it => !it.holder && it.f === p.f && Math.hypot(it.x - p.x, it.y - p.y) < 0.3);
  if (SURFACES[lr.f][lr.r].length) for (let k = 0; k < 30; k++) { const p = onFurniture(lr.f, lr.r); if (!taken(p) && standDist(p.f, p.x, p.y) <= 0.95 && layoutPlacementAllowed(p.f, p.x, p.y, 0.16)) return { f: p.f, x: p.x, y: p.y, h: p.h }; }
  for (let k = 0; k < 30; k++) { const p = randomIn(lr.f, lr.r); if (!taken(p)) return Object.assign({ h: 0 }, p); }
  return Object.assign({ h: 0 }, randomIn(lr.f, lr.r));
}

// el ánima que juega sola no posee, no interfiere aparatos ni se muda; con una persona al mando conserva sus teclas
const _gPossessCore = gPossess, _gInterfCore = gInterf, _gMudanzaCore = gMudanza;
gPossess = (w, g) => (w.core && g.bot ? false : _gPossessCore(w, g));
gInterf = (w, g) => (w.core && g.bot ? false : _gInterfCore(w, g));
gMudanza = (w, g) => (w.core && g.bot ? false : _gMudanzaCore(w, g));
// sin dinero: la noche se gana o se pierde
const _finishNightCore = finishNight;
finishNight = function (w) { _finishNightCore(w); if (w.core && w.over) { w.over.pay = {}; w.over.res.forEach(r => { r.pay = 0; r.fotos = 0; }); } };

// ---------- Campaña: tres noches seguidas sin liberar a nadie y la casona gana ----------
const CAMP_FAILS = 3, CAMP_KEYS_PER = 3;
function campResult(c, r) { // r = { id, freed, home, t }; cambia y devuelve la campaña
  c.fails = c.fails || 0; c.homes.push({ night: c.night, ghost: r.id, home: r.home, last: c.last, freed: r.freed, t: r.t, open: c.open.length });
  if (r.freed) { c.freed.push(r.id); c.keys += CAMP_KEYS_PER; c.fails = 0; c.prev = null; c.active = c.pool.shift() || null; if (!c.active) c.done = true; }
  else { c.fails++; c.prev = r.home; if (c.fails >= CAMP_FAILS) c.lost = c.done = true; }
  c.night++; c.offers = c.keys && !c.done ? campOffers(c.open, c.night * 7919 + c.open.length) : null; return c;
}

// ---------- El silencio también cansa ----------
// Si pasa demasiado rato sin que se oiga ni se vea nada cerca, la casa hace un ruido suelto. No es pista: no sale del ánima.
const CORE_CALMA = [32, 50], CALMA_SE_NOTA = new Set(['cas', 'rupt', 'susurro', 'lamento', 'huellas', 'hunt', 'huntEnd', 'mover', 'throw', 'lightsoff', 'portazo', 'death', 'chill', 'manifest', 'apagon', 'special', 'espanto', 'reloj', 'halluEnd', 'possess']);
const _stepCalma = step;
step = function (w, dt, input) {
  const n0 = w.events.length; _stepCalma(w, dt, input); const C = w.calma; if (!C || w.lab || w.over || w.phase !== 'night') return;
  for (let k = Math.min(n0, w.events.length); k < w.events.length; k++) { const e = w.events[k]; if (CALMA_SE_NOTA.has(e.type) && (e.x === undefined || w.invs.some(i => i.alive && i.f === e.f && d2(i, e) < 14))) C.t = 0; }
  if (w.g.hunt) C.t = 0; C.t += dt; if (C.t < C.max) return;
  const v = alive(w).filter(i => !isOutside(i)); C.t = 0; C.max = rnd(...CORE_CALMA); if (!v.length) { C.t = C.max - 4; return; }
  const n1 = w.events.length; casDo(w, pick(['pasos', 'ambiente', 'ambiente', 'eco']), pick(v)); if (w.events.length === n1) C.t = C.max - 3; // no encontró dónde: vuelve a intentar
};
