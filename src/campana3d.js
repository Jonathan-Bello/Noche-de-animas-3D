// ================= Campaña: guardado del anfitrión, siguiente noche y elección de cuartos =================
const CAMP_KEY = 'nda_campana_p1', CAMP_SIZE = 6;
function campLoad() { try { return JSON.parse(localStorage.getItem(CAMP_KEY) || 'null'); } catch (e) { return null; } }
function campSave(c) { try { localStorage.setItem(CAMP_KEY, JSON.stringify(c)); } catch (e) {} }
function campNew() {
  const pool = shuffle(GHOSTS.filter(G => G.id !== 'charro').map(G => G.id)).slice(0, CAMP_SIZE);
  const c = { v: 1, size: CAMP_SIZE, pool: pool.slice(1), active: pool[0], freed: [], night: 1, keys: 0, fails: 0, open: CAMP_INITIAL.slice(), last: null, prev: null, homes: [], done: false, offers: null };
  campSave(c); return c;
}
const campLeft = c => CAMP_FAILS - (c.fails || 0);
function campStatus(c) {
  if (!c) return 'Campaña nueva: empiezas con 5 cuartos abiertos.';
  if (c.lost) return `La casona ganó en la noche ${c.night - 1}, con ${c.freed.length} de ${c.size} liberadas. Al entrar empieza otra campaña.`;
  if (c.done) return `Campaña ganada: las ${c.size} ánimas están libres. Al entrar empieza otra.`;
  return `Noche ${c.night} · liberadas ${c.freed.length} de ${c.size} · ${c.open.length - 1} cuartos abiertos${c.keys ? ` · ${c.keys} llave${c.keys > 1 ? 's' : ''} sin usar` : ''}${c.fails ? ` · ${campLeft(c) === 1 ? 'última oportunidad' : `${campLeft(c)} intentos`}` : ''}`;
}
// lo que dice la campaña en la tarjeta de «Esta noche»
function campNote(w) {
  if (!w.camp) return ''; const c = NET.mode === 'guest' ? null : campLoad(), prizes = [...w.camp.open].filter(k => CAMP_PRIZE[k]);
  return `${c ? `<p><b>${campStatus(c)}</b></p>` : ''}${prizes.length ? `<p class="small">En los cuartos que destapaste: ${prizes.map(k => `${campRoomName(k)} (${campComplement(k)})`).join(' · ')}</p>` : ''}`;
}
// arrancar la noche: la campaña fija el ánima y los cuartos abiertos (se quedan en menuOpt hasta la siguiente noche)
const _startCamp = start;
start = function (netStart) {
  const lab = menuOpt.lab || (NET.mode === 'host' && $('#onLab') && $('#onLab').checked);
  delete menuOpt.camp;
  if (menuOpt.modo === 'campana' && menuOpt.role === 'inv' && NET.mode !== 'guest' && !lab) {
    let c = campLoad(); if (!c || c.done) c = campNew();
    menuOpt.camp = { ghost: c.active, open: c.open.slice(), last: c.last, prev: c.prev };
  }
  _startCamp(netStart);
  if (menuOpt.camp && w && w.camp) { const n = campLoad().notes; if (n) { n.c.forEach(k => (w.conf[k] = { by: 'tú', t: 0, how: 'de anoche' })); n.d.forEach(k => (w.discard[k] = true)); w.discardG = Object.fromEntries(n.g.map(k => [k, true])); } }
};
// al terminar: liberada o se queda; llaves y cuartos
const _showEndCamp = showEnd;
showEnd = function () {
  _showEndCamp(); if (!w || !w.opt.camp) return; const box = document.createElement('div'); box.className = 'campbox';
  const table = $('#modalIn .endt'); if (table) table.before(box); else $('#modalIn').appendChild(box);
  if (NET.mode === 'guest') { box.innerHTML = '<p>Campaña: el anfitrión elige qué cuartos destapar.</p>'; return; }
  let c = campLoad(); if (!c) return;
  if (!w._campDone) { w._campDone = true; const freed = w.over.win === 'inv'; campResult(c, { id: w.g.def.id, freed, home: w.camp.homeCode, t: Math.round(w.t) });
    // si el ánima se queda, la libreta también: tus marcas pasan a mañana, con las apuestas falladas ya tachadas
    const j = myJournal(); c.notes = freed ? null : { c: j.c, d: j.d, g: [...new Set([...j.g, ...w.over.res.filter(r => r.guess && !r.ok).map(r => r.guess)])] }; campSave(c); }
  const render = () => { c = campLoad(); const last = c.homes[c.homes.length - 1]; let h;
    if (!last) h = `<h3>Campaña nueva</h3><p>${campStatus(c)}</p>`;
    else if (c.lost) h = `<h3>La casona ganó</h3><p>${CAMP_FAILS} noches seguidas sin liberar a nadie. Liberaron ${c.freed.length} de ${c.size} en ${c.night - 1} noches.</p>`;
    else if (c.done) h = `<h3>¡Campaña ganada!</h3><p>Las ${c.size} ánimas descansan. Lo lograron en ${c.night - 1} noches.</p>`;
    else h = `<h3>${last.freed ? `${GT[last.ghost].n} descansa` : 'Mañana estará en otro cuarto'}</h3><p>${last.freed ? '' : `Sigue siendo la misma ánima, y tu libreta conserva lo que marcaste. ${campLeft(c) === 1 ? '<b>Es la última oportunidad.</b> ' : ''}`}${campStatus(c)}</p>`;
    if (c.keys && c.offers && c.offers.length) h += `<p>Elige qué destapar (${c.keys} llave${c.keys > 1 ? 's' : ''}):</p><div class="camprooms">` + c.offers.map(code => `<button data-camp-room="${code}"><b>${campRoomName(code)}</b><small>${campComplement(code)}</small></button>`).join('') + '</div>';
    if (last && !c.done) h += '<p class="small"><button class="ghostbtn" data-camp-new>Abandonar y empezar otra campaña</button></p>';
    box.innerHTML = h; const again = $('#again'); if (again) again.textContent = c.done ? 'Nueva campaña' : `Noche ${c.night}`; };
  box.addEventListener('click', e => { const b = e.target.closest('[data-camp-room]');
    if (b) { const cc = campLoad(), code = b.dataset.campRoom; if (cc.keys > 0 && !cc.open.includes(code)) { cc.open.push(code); cc.last = code; cc.keys--; cc.offers = cc.keys ? campOffers(cc.open, cc.night * 7919 + cc.open.length) : null; campSave(cc); } render(); return; }
    if (e.target.closest('[data-camp-new]')) { campNew(); render(); } });
  render();
};
{ const st = document.createElement('style'); st.textContent = `
.campbox{margin:12px 0;padding:12px 14px;border:1px solid var(--gold);border-radius:12px;background:rgba(242,176,78,.07)}
.campbox h3{margin:0 0 4px;color:var(--gold)}.campbox p{margin:6px 0}
.camprooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}
.camprooms button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:10px 12px;background:var(--wine2);color:var(--bone);border:1px solid var(--gold);border-radius:8px;cursor:pointer}
.camprooms button:hover,.camprooms button:focus-visible{background:var(--gold);color:var(--ink)}.camprooms small{opacity:.85}
.campbox .ghostbtn{color:var(--bone);border:1px solid rgba(243,230,207,.35);border-radius:6px;padding:4px 12px;cursor:pointer}`; document.head.appendChild(st); }

const _toMenuCamp = toMenu; toMenu = function () { _toMenuCamp(); menu(); }; // el menú muestra cómo va la campaña
$('#quit').onclick = () => toMenu();

// ---------- tablas clavadas en las puertas tapiadas, por los dos lados ----------
const _buildHouseBoards = buildHouse;
buildHouse = function () {
  _buildHouseBoards(); if (!w.camp) return;
  const doors = w.camp.sealedDoors.filter(d => d.y < 45), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  for (const f of [0, 1]) { const ds = doors.filter(d => d.f === f); if (!ds.length) continue;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), LambertFlat({ color: 0xffffff }), ds.length * 8); let n = 0;
    ds.forEach((d, k) => { const wide = d.tiles.length + 0.35, turn = d.o === 'V' ? Math.PI / 2 : 0;
      for (const side of [-1, 1]) [[0.55, 0.10], [1.15, -0.13], [1.72, 0.07], [2.2, -0.05]].forEach(([y, tilt], j) => {
        const off = side * (0.56 + j * 0.012); e.set(0, turn, (k + j) % 2 ? tilt : -tilt, 'YXZ'); q.setFromEuler(e);
        P.set(d.x + (d.o === 'V' ? off : 0), y, d.y + (d.o === 'V' ? 0 : off)); S.set(wide, 0.2, 0.05); M.compose(P, q, S); mesh.setMatrixAt(n, M);
        mesh.setColorAt(n++, C.set([0x6b4a2e, 0x7a5636, 0x5c3f28, 0x84603c][(j + k) % 4])); }); });
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; floorGroups[f].add(mesh); }
};
