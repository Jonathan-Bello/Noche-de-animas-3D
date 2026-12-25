// ================= v2.2 · Entrar rápido y jugar cómodo: botón arriba, opciones que se recuerdan, sensibilidad y letra legible =================
const OPC_KEY = 'nda_opciones', OPC_VALIDO = { nInv: v => [1, 2, 3, 4].includes(v), char: v => typeof v === 'string' && !!CHARS[v], cam: v => ['fp', 'hombro'].includes(v), fx: v => ['todos', 'suave'].includes(v), tips: v => ['si', 'no'].includes(v), diff: v => ['facil', 'normal', 'pesadilla'].includes(v), libreta: v => ['manual', 'auto'].includes(v), modo: v => typeof v === 'string', sens: v => v >= 0.3 && v <= 2.5 };
menuOpt.sens = 1;
try { const s = JSON.parse(localStorage.getItem(OPC_KEY) || '{}'); for (const k in OPC_VALIDO) if (s[k] !== undefined && OPC_VALIDO[k](s[k])) menuOpt[k] = s[k]; } catch (e) {}
function opcGuardar() { try { localStorage.setItem(OPC_KEY, JSON.stringify(Object.fromEntries(Object.keys(OPC_VALIDO).map(k => [k, menuOpt[k]])))); } catch (e) {} }
// lo primero que se ve al abrir: con qué vas a jugar y el botón para entrar
{ const d = document.createElement('div'); d.id = 'entrar'; d.innerHTML = '<button id="playTop">Entrar a la casona</button><button id="onTop" type="button">Jugar en línea</button><span id="resumen"></span>'; $('.hero').appendChild(d);
  $('#playTop').onclick = () => $('#play').click(); $('#onTop').onclick = () => $('#online').scrollIntoView({ behavior: suave() ? 'auto' : 'smooth' }); }
function opcResumen() { const camp = menuOpt.modo === 'campana', c = camp ? campLoad() : null, n = (NAMES.find(x => x[2] === menuOpt.char) || NAMES[0])[0];
  $('#resumen').textContent = `${camp ? `Campaña, noche ${c && !c.done ? c.night : 1}` : 'Noche libre'} · ${n} · ${menuOpt.nInv === 1 ? 'en solitario' : `${menuOpt.nInv} investigadores (${menuOpt.nInv - 1} ${menuOpt.nInv === 2 ? 'es bot' : 'son bots'})`}`; }
const _menuOpc = menu; menu = function () { _menuOpc(); opcGuardar(); opcResumen(); };
// ajustes que se tocan en plena partida
{ const p = $('#volPanel'), s = document.createElement('label'), f = document.createElement('label'); s.innerHTML = 'Sensibilidad <input type="range" id="sensR" min="0.3" max="2.5" step="0.1"><b id="sensV"></b>'; f.innerHTML = '<input type="checkbox" id="fxSuave"> Efectos suaves'; p.append(s, f);
  const r = $('#sensR'), v = $('#sensV'), c = $('#fxSuave'), pon = () => { r.value = menuOpt.sens; v.textContent = '×' + (+menuOpt.sens).toFixed(1); c.checked = menuOpt.fx === 'suave'; }; pon();
  r.oninput = () => { menuOpt.sens = +r.value; pon(); opcGuardar(); }; c.onchange = () => { menuOpt.fx = c.checked ? 'suave' : 'todos'; opcGuardar(); }; $('#volBtn').title = 'Sonido, sensibilidad y efectos'; $('#volBtn').addEventListener('click', pon); }
{ const st = document.createElement('style'); st.textContent = `
#entrar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}#entrar button{border-radius:999px;padding:12px 24px;font-size:18px;font-weight:700;border:1px solid var(--gold);cursor:pointer;min-height:48px}#playTop{background:var(--gold);color:var(--ink)}#onTop{background:rgba(18,13,34,.85);color:var(--bone)}#resumen{font-size:15px;color:var(--bone);flex-basis:100%;text-shadow:0 1px 3px #000}
small{font-size:max(12px,.78em)}#roomTag{font-size:12.5px;opacity:1}#left b,#left .hp{color:#a6e0a0}.chars button small{font-size:12px}#tool .dev small,#tool .dev.tool-v17 small,#tbtns button{font-size:12px}kbd{font-size:max(12px,.8em)}
#volPanel label{font-size:14px}#volPanel input[type=checkbox]{width:20px;height:20px;vertical-align:middle}
#prompt:not(:empty){background:rgba(12,8,24,.72);border-radius:12px;padding:5px 14px}#game.leyendo #touch,#game.leyendo #tip,#game.leyendo #feed,#game.leyendo #lockhint,#game.leyendo #blogBtn,#game.leyendo #roomTag{display:none!important}#mini b,#mini .san{color:#a6e0a0!important}
@media(max-width:520px){#top{left:52px!important;right:140px;transform:none!important;justify-content:flex-start;white-space:nowrap;overflow:hidden}#top .hora{display:none}#roomTag{left:8px;right:8px;transform:none;text-align:center;white-space:normal}}
@media(max-width:760px),(pointer:coarse){#journal{width:min(440px,calc(100% - 16px))!important;box-sizing:border-box}#feed{font-size:12px}#left,#top{font-size:12.5px}}`; document.head.appendChild(st); }
// con la libreta abierta, los botones táctiles y los consejos se quitan: tapaban las marcas y «Es esta»
const _toggleJournalOpc = toggleJournal; toggleJournal = function () { _toggleJournalOpc(); $('#game').classList.toggle('leyendo', journalOpen); };
const _startOpc = start; start = function (...a) { $('#game').classList.remove('leyendo'); return _startOpc(...a); };
menu();
