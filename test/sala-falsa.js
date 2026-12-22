// Sustituto local de la «sala» de un artefacto (window.claude.use('room')) para probar src/sala-artefacto.js entre pestañas.
// Imita sus límites: 4 KB por mensaje, unos 40 envíos por segundo, retraso y mensajes que se pierden.
(() => {
  const P = new URLSearchParams(location.search), RET = +(P.get('ret') || 90), PIERDE = +(P.get('pierde') || 0), VER = P.get('ver') === '1';
  const bc = new BroadcastChannel('sala-falsa'), yo = 'p' + Math.random().toString(36).slice(2, 12), oyen = new Set(), ven = new Set(), otros = new Map();
  const S = window.__sala = { emit: 0, pres: 0, tirados: 0, rechazo: 0, max: 0, bytes: 0 }; let mia = {}, cubo = 80, tc = performance.now(), sucio = false, foto = null, porMandar = null;
  const largo = o => new TextEncoder().encode(JSON.stringify(o)).length, err = (code, message) => Promise.reject({ code, message });
  const paga = () => { const t = performance.now(); cubo = Math.min(80, cubo + (t - tc) / 1000 * 40); tc = t; if (cubo < 1) return false; cubo--; return true; };
  const manda = m => setTimeout(() => bc.postMessage(m), RET * (0.6 + Math.random() * 0.8));
  const gente = () => foto || (foto = Object.freeze([{ peer: yo, isMe: true, sameTab: true, kind: 'viewer', guest: false, by: null, presence: mia }, ...otros.values()]));
  const cambio = () => { foto = null; if (sucio) return; sucio = true; setTimeout(() => { sucio = false; for (const f of ven) f({ peers: gente(), joined: [], left: [], updated: [] }); }, 16); };
  const suelta = () => { if (!porMandar) porMandar = setTimeout(() => { porMandar = null; if (!paga()) return suelta(); S.pres++; manda({ k: 'p', de: yo, d: JSON.parse(JSON.stringify(mia)) }); }, 33); };
  bc.onmessage = ({ data: m }) => {
    if (m.k === 'p') { if (!otros.has(m.de)) suelta(); otros.set(m.de, Object.freeze({ peer: m.de, isMe: false, sameTab: false, kind: 'viewer', guest: true, by: null, presence: m.d })); cambio(); }
    if (m.k === 'x') { otros.delete(m.de); cambio(); }
    if (m.k === 'e') for (const f of oyen) f({ peer: m.de, isMe: false, sameTab: false, kind: 'viewer', guest: true, topic: 'nda', data: m.d });
  };
  addEventListener('pagehide', () => bc.postMessage({ k: 'x', de: yo }));
  const room = {
    connected: () => true, peers: gente,
    emit(t, d) { if (VER) return err('not_permitted', ''); const n = largo(d); S.max = Math.max(S.max, n); if (n > 4096) { S.rechazo++; return err('invalid_argument', 'emit ' + n); } if (!paga()) { S.tirados++; return Promise.resolve(); } S.emit++; S.bytes += n; if (Math.random() >= PIERDE) manda({ k: 'e', de: yo, d: JSON.parse(JSON.stringify(d)) }); return Promise.resolve(); },
    on(t, f) { oyen.add(f); return () => oyen.delete(f); },
    presence(p) { const n = Object.assign({}, mia, p); for (const k in n) if (n[k] === null) delete n[k]; const l = largo(n); S.max = Math.max(S.max, l); if (l > 4096) { S.rechazo++; return err('invalid_argument', 'presencia ' + l); } mia = Object.freeze(n); foto = null; suelta(); return Promise.resolve(); },
    onPeers(f) { ven.add(f); cambio(); return () => ven.delete(f); },
  };
  window.claude = { use: n => new Promise(r => setTimeout(() => r(n === 'room' && P.get('sin') !== '1' ? room : null), 200)) };
})();
