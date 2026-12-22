// ================= v2.0 · Acústica de la casona: el sonido sigue tu mirada, los muros lo apagan y los cuartos resuenan =================
// Cada sonido con lugar pasa por aquí: fuente → muros (filtro y volumen) → HRTF → salida, y una parte va al eco del cuarto donde estás.
const ACU = { live: [], send: null, rooms: null, t: 0, zone: '', lastVoice: -99 };
const ACU_ROOMS = { // segundos de cola, brillo y rebotes sueltos de cada tipo de espacio
  cuarto: { len: 0.7, damp: 5.5, taps: [] },
  sala: { len: 1.7, damp: 3.2, taps: [0.031, 0.047] },
  patio: { len: 2.8, damp: 2.0, taps: [0.09, 0.17, 0.26, 0.38] },
};
function acuImpulse(ctx, R, short) {
  const len = R.len * (short ? 0.6 : 1), n = Math.ceil(len * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) { const t = i / n, k = 0.55 * Math.exp(-t * R.damp * 0.7) + 0.04; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * Math.exp(-t * 6.2) * Math.min(1, i / (0.004 * ctx.sampleRate)); }
    for (const s of R.taps) { const i0 = Math.floor((s + c * 0.004) * ctx.sampleRate); for (let j = 0; j < 90 && i0 + j < n; j++) d[i0 + j] += (Math.random() * 2 - 1) * 0.55 * (1 - j / 90) * (1 - s); } }
  return b;
}
const _initAudioA = initAudio;
initAudio = function () {
  _initAudioA(); if (!audio || !audio.ctx || ACU.send) return; const ctx = audio.ctx, short = !NDAVisualQuality.current().detail;
  ACU.send = ctx.createGain(); ACU.rooms = {};
  for (const k in ACU_ROOMS) { const cv = ctx.createConvolver(), g = ctx.createGain(); cv.buffer = acuImpulse(ctx, ACU_ROOMS[k], short); g.gain.value = 0; ACU.send.connect(cv).connect(g).connect(audio.master); ACU.rooms[k] = g; }
  window.__out = p => out(p);
};
// ¿en qué tipo de espacio está quien escucha?
function acuZone(V) {
  if (!V || (V.f === 0 && V.y >= 39)) return ''; const r = roomAt(V.f, V.x, V.y); if (r < 0) return 'patio'; const id = ROOMS[V.f][r].id;
  if (isHall(V.f, r) || ['patio', 'traspatio', 'galeria', 'escalera', 'rellano', 'vacio'].includes(id)) return 'patio';
  return ['capilla', 'zaguan', 'salon', 'musica', 'desvan', 'coro'].includes(id) || ROOM_TILES[V.f][r].length > 100 ? 'sala' : 'cuarto';
}
// cuánto estorba la casa entre dos puntos: 0 a la vista, 1 un muro, 2 o más casi apagado
function acuBlock(V, p) {
  if (!V || !w || p.f === undefined) return 0; const d = Math.hypot(p.x - V.x, p.y - V.y);
  if (V.f !== p.f) return acuZone(V) === 'patio' && acuZone(p) === 'patio' ? 0.8 : 2.2; // por el patio y la galería sí sube
  if (d < 0.6 || los(V.f, V.x, V.y, p.x, p.y, 1.55, 1.3, w)) return 0;
  let walls = 0, doors = 0, inWall = false, last = null; const n = Math.ceil(d * 3);
  for (let i = 1; i < n; i++) { const x = V.x + (p.x - V.x) * i / n, y = V.y + (p.y - V.y) * i / n, dr = w.doorTile.get(V.f * FL + (y | 0) * W + (x | 0)), wall = tileAt(V.f, x, y) === T.WALL;
    if (dr && dr !== last && dr.closed) doors++; last = dr || last; if (wall && !inWall) walls++; inWall = wall; }
  if (walls && pathLen(w, V, p) < d * 1.5 + 3) walls = 0.8 + 0.3 * (walls - 1); // da la vuelta por una puerta cercana
  return walls + doors * 0.7;
}
const acuFreq = b => Math.max(260, 18000 * Math.exp(-b * 1.9)), acuGain = b => 1 / (1 + b * 0.55);
const acuSendLevel = (V, p) => { const d = V ? Math.hypot(p.x - V.x, p.y - V.y) + (V.f !== p.f ? 6 : 0) : 0; return (0.22 + 0.5 * Math.min(1, d / 14)) / (1 + d / 20); };
function acuRoute(pos, o) {
  const ctx = audio.ctx, inp = ctx.createGain(), wet = ctx.createGain(); wet.connect(ACU.send);
  if (pos.self) { inp.connect(audio.master); wet.gain.value = 0.3; inp.connect(wet); return inp; } // tus propios pasos: solo eco
  const V = viewer(), b = acuBlock(V, pos) * (o.block === undefined ? 1 : o.block), lp = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createPanner();
  lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = acuFreq(b); g.gain.value = acuGain(b); wet.gain.value = acuSendLevel(V, pos) * (o.wet || 1);
  pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = o.ref; pan.maxDistance = o.max; pan.rolloffFactor = o.roll;
  const y = pos.f * FH + 1.2; if (pan.positionX) { pan.positionX.value = pos.x; pan.positionY.value = y; pan.positionZ.value = pos.y; } else pan.setPosition(pos.x, y, pos.y);
  inp.connect(lp).connect(g); g.connect(pan).connect(audio.master); g.connect(wet);
  ACU.live.push({ pos, o, lp, g, wet, until: ctx.currentTime + 12 }); if (ACU.live.length > 40) ACU.live.shift();
  return inp;
}
const _outA = out, _outFarA = outFar;
out = function (pos) { return pos && ACU.send ? acuRoute(pos, { ref: 2, max: 40, roll: 1.2 }) : _outA(pos); };
outFar = function (pos) { return pos && ACU.send ? acuRoute(pos, { ref: 7, max: 80, roll: 0.45, block: 0.6, wet: 1.4 }) : _outFarA(pos); };
// los sonidos largos (radio, teléfono) cambian si caminas o alguien cierra la puerta
function acuTick() {
  if (!audio || !ACU.send || !w) return; const now = audio.ctx.currentTime; if (now - ACU.t < 0.2) return; ACU.t = now; const V = viewer(); if (!V) return;
  const z = acuZone(V); if (z !== ACU.zone) { ACU.zone = z; const mix = { cuarto: 0.55, sala: 0.8, patio: 0.7 }; for (const k in ACU.rooms) ACU.rooms[k].gain.setTargetAtTime(k === z ? mix[k] : 0, now, 0.25); }
  ACU.live = ACU.live.filter(s => s.until > now);
  for (const s of ACU.live) { const b = acuBlock(V, s.pos) * (s.o.block === undefined ? 1 : s.o.block); s.lp.frequency.setTargetAtTime(acuFreq(b), now, 0.12); s.g.gain.setTargetAtTime(acuGain(b), now, 0.12); s.wet.gain.setTargetAtTime(acuSendLevel(V, s.pos) * (s.o.wet || 1), now, 0.12); }
}
// izquierda y derecha siguen a la cámara (antes el oído miraba siempre al norte)
const _updateListenerA = updateListener, acuDir = new THREE.Vector3();
updateListener = function () {
  _updateListenerA(); if (!audio || !viewer()) return; const L = audio.ctx.listener; camera.getWorldDirection(acuDir); const n = Math.hypot(acuDir.x, acuDir.z) || 1, x = acuDir.x / n, z = acuDir.z / n;
  if (L.forwardX) { L.forwardX.value = x; L.forwardZ.value = z; } else L.setOrientation(x, 0, z, 0, 1, 0);
  acuTick();
};
// tus pasos resuenan según el cuarto
const _footstepA = footstep;
footstep = function (i, speed, self) { if (!self || !ACU.send) return _footstepA(i, speed, self); const S0 = S; S = (k, p, o) => S0(k, p || { self: true, f: i.f, x: i.x, y: i.y }, o); try { _footstepA(i, speed, self); } finally { S = S0; } };

// las voces de tus compañeros también cruzan muros y resuenan
const _attachA = VOICE.attach, _updateA = VOICE.update;
VOICE.attach = function (id, s) { _attachA.call(this, id, s); const e = this.calls.get(id); if (e && e.g && ACU.send) e.g.connect(ACU.send); };
VOICE.update = function (world, me, yaw) { _updateA.call(this, world, me, yaw); if (!me || !this.calls.size || !ACU.send) return; const now = this.ac().currentTime;
  for (const [id, e] of this.calls) { const o = e.g && world.invs.find(i => i.peer === id); if (o && o.alive === me.alive) e.lp.frequency.setTargetAtTime(Math.min(12000, acuFreq(acuBlock(me, o))), now, 0.1); } };

// ---------- tu voz en los sucesos ----------
// La casona usa frases que dijeron ustedes y las deforma según lo que pasa. No es evidencia: es la casa jugando.
// Sin micrófono suena una grabación en su lugar.
const VOZ_SUCESO = {
  hunt: { modo: 'reves', sin: ['r_growly', 'r_riser'], vol: 1.1, siempre: true }, manifest: { modo: 'susurro', sin: ['breath1', 'breath2'], vol: 0.9 },
  hora: { modo: 'coro', sin: ['choir'], vol: 1, siempre: true }, death: { modo: 'eco', sin: ['r_echo'], vol: 1, siempre: true, suya: true },
  pasillo: { modo: 'eco', sin: ['r_echo'], vol: 1 }, bucle: { modo: 'eco', sin: ['r_echo'], vol: 1 }, rezando: { modo: 'rezo', sin: ['choir'], vol: 0.9 },
  sombra: { modo: 'susurro', sin: ['r_breath'], vol: 1 }, cadaver: { modo: 'eco', sin: ['r_echo'], vol: 0.8 }, puerta: { modo: 'susurro', sin: ['breath1'], vol: 0.8 }, ofrenda: { modo: 'rezo', sin: ['choir'], vol: 0.7 },
};
function vozBuffer(clip, modo) { // copia pareja de volumen, ya deformada
  const a = audio.ctx, x = clip.d || clip, sr = clip.sr || VOICE.sr, b = a.createBuffer(1, x.length, sr), d = b.getChannelData(0); let pk = 0.01; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  if (modo === 'reves') for (let i = 0; i < d.length; i++) d[i] = x[d.length - 1 - i] / pk;
  else if (modo === 'susurro') { let e = 0; const k = 1 / (0.012 * sr); for (let i = 0; i < d.length; i++) { e += (Math.abs(x[i]) / pk - e) * k; d[i] = (Math.random() * 2 - 1) * Math.min(1, e * 2.6); } } // ruido con el ritmo de tu frase
  else for (let i = 0; i < d.length; i++) d[i] = x[i] / pk;
  const f = Math.min(d.length >> 1, Math.floor(sr * 0.02)); for (let i = 0; i < f; i++) { d[i] *= i / f; d[d.length - 1 - i] *= i / f; } return b;
}
function vozPool(who) { const all = VOICE.clips.concat(...Object.values(VOICE.byInv || {})); const own = who === undefined ? [] : who === ME ? VOICE.clips : (VOICE.byInv || {})[who] || []; return own.length ? own : all; }
function vozSuceso(k, pos, who) {
  const V = VOZ_SUCESO[k]; if (!V || !audio || audio.muted || !ACU.send) return false; const now = audio.ctx.currentTime;
  if (!V.siempre && now - ACU.lastVoice < 14) return false; ACU.lastVoice = now;
  const pool = vozPool(V.suya ? who : undefined); if (!pool.length) { S(V.sin, pos, { vol: V.vol * 0.7, rate: 0.85, vary: 0.1 }); return false; }
  const play = (clip, rate, delay, vol, p, lp, hp) => { const a = audio.ctx, s = a.createBufferSource(), f = a.createBiquadFilter(), h = a.createBiquadFilter(), g = a.createGain(); s.buffer = vozBuffer(clip, V.modo); s.playbackRate.value = rate;
    f.type = 'lowpass'; f.frequency.value = lp; h.type = 'highpass'; h.frequency.value = hp; g.gain.value = vol * V.vol * VOL.voz; s.connect(h).connect(f).connect(g).connect(out(p)); if (p) { const e = a.createGain(); e.gain.value = 0.35; g.connect(e).connect(ACU.send); } s.start(now + delay); };
  const c = pick(pool), away = (d, a) => pos ? { f: pos.f, x: pos.x + Math.cos(a) * d, y: pos.y + Math.sin(a) * d } : null, ang = Math.random() * 6.28;
  if (V.modo === 'reves') play(c, 0.68, 0.25, 1, pos, 2200, 120);
  else if (V.modo === 'susurro') play(c, 0.9, 0.15, 0.8, pos, 7000, 900);
  else if (V.modo === 'eco') for (let j = 0; j < 4; j++) play(c, 1 - j * 0.05, 0.2 + j * 0.62, 0.85 / (1 + j * 0.8), away(j * 3, ang), 3200 / (1 + j * 0.6), 250);
  else if (V.modo === 'rezo') for (let j = 0; j < 5; j++) play(pick(pool), 0.8 + (j % 2) * 0.05, 0.2 + j * 0.85, 0.5, away(0.6, j * 1.3), 1100, 180);
  else if (V.modo === 'coro') for (let j = 0; j < 7; j++) play(pick(pool), 0.6 + Math.random() * 0.35, j * 0.4, 0.6, away(5, j * 0.9), 2400, 150);
  return true;
}
const _playEventsA = playEvents;
playEvents = function () {
  if (w && audio && !audio.muted) { const V = viewer();
    for (const e of w.events) { const p = e.f !== undefined ? { f: e.f, x: e.x, y: e.y } : V ? { f: V.f, x: V.x + 1, y: V.y + 1 } : null; if (!p) continue;
      if (e.type === 'hunt') vozSuceso('hunt', { f: w.g.f, x: w.g.x, y: w.g.y }); else if (e.type === 'cas') { if (V && e.who === V.id && !e.k.startsWith('estatua')) vozSuceso(e.k, p); }
      else if (VOZ_SUCESO[e.type]) vozSuceso(e.type, p, e.who); } }
  _playEventsA();
};
// el micrófono también sirve jugando solo: la casona aprende tu voz
document.addEventListener('click', async e => { if (!e.target.closest || !e.target.closest('#vozBtn')) return; if (!VOICE.on) await $('#onMic').onclick(); menu(); });
// el patio trae los grillos de afuera
const _sndAmbienceA = sndAmbience;
sndAmbience = function () { _sndAmbienceA(); const V = viewer(); if (audio && V && running && acuZone(V) === 'patio') sndLoop('amb_out', V.f === 0 ? 0.16 : 0.1); };
window.__acu = { ACU, acuBlock, acuZone, vozSuceso };
