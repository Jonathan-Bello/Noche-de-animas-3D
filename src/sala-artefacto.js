// ================= En línea dentro de un artefacto de Claude =================
// Un artefacto no permite WebRTC, así que PeerJS y la voz no funcionan ahí. Esta clase ofrece a net.js
// lo mismo que usa de PeerJS (Peer, connect, send, close), pero viaja por la «sala» del artefacto:
//  - el anfitrión habla con emit (4 KB por mensaje): estado de la partida sin acuse y lo importante con acuse y reenvío;
//  - cada invitado habla con su presencia (4 KB, gana lo último): su postura y una cola corta de lo que no se puede perder.
// Solo se incluye con `python3 src/build.py artefacto`.
(() => {
  const TEMA = 'nda', PARTE = 2400, VENTANA = 6, REENVIO = 1200, GRACIA = 8000;
  const azar = () => Math.random().toString(36).slice(2, 10);
  const ahora = () => performance.now();
  // ---- texto corto tal cual; largo, comprimido ----
  async function empacar(o) {
    const s = JSON.stringify(o); if (s.length < 900 || !window.CompressionStream) return 'j' + s;
    const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return 'z' + btoa(t);
  }
  async function abrir(t) {
    if (t[0] === 'j') return JSON.parse(t.slice(1));
    const b = Uint8Array.from(atob(t.slice(1)), c => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  }
  const partir = t => { const r = []; for (let i = 0; i < t.length; i += PARTE) r.push(t.slice(i, i + PARTE)); return r; };
  // el mapa de acuses viaja en la presencia: solo textos y números sueltos
  const datos = p => (p && p.presence && typeof p.presence.nda === 'object' && p.presence.nda) || {};
  let salaP = null;
  const sala = () => salaP || (salaP = (async () => { try { return window.claude ? await window.claude.use('room') : null; } catch (e) { return null; } })());
  class Oyente { constructor() { this._o = {}; } on(e, f) { (this._o[e] = this._o[e] || []).push(f); return this; } avisa(e, ...a) { for (const f of this._o[e] || []) { try { f(...a); } catch (err) { console.error(err); } } } }

  class Conexion extends Oyente {
    constructor(peer, remoto, cid, metadata) { super(); Object.assign(this, { dueno: peer, peer: remoto, cid, metadata, open: false, sale: [], seq: 0, espera: new Map(), sig: 1, trozos: '', visto: ahora(), turno: Promise.resolve(), llega: Promise.resolve() }); }
    // lo que no se puede perder: numerado, con acuse
    seguro(o) { this.turno = this.turno.then(() => empacar(o)).then(t => { const p = partir(t); p.forEach((d, i) => this.sale.push([++this.seq, i === p.length - 1 ? 1 : 0, d])); this.dueno.bombea(); }).catch(e => console.error(e)); }
    acuse(n) { while (this.sale.length && this.sale[0][0] <= n) this.sale.shift(); }
    recibe(parte) {
      if (!Array.isArray(parte)) return; const [n, fin, d] = parte; if (typeof n !== 'number' || typeof d !== 'string' || n < this.sig || this.espera.size > 200) return;
      this.espera.set(n, [fin, d]);
      while (this.espera.has(this.sig)) { const [f, x] = this.espera.get(this.sig); this.espera.delete(this.sig++); this.trozos += x; if (f) { const t = this.trozos; this.trozos = ''; this.entrega(t); } }
    }
    entrega(t) { this.llega = this.llega.then(() => abrir(t)).then(o => { if (this.open) this.avisa('data', o); }).catch(e => console.error(e)); }
    send(o) { if (this.open) this.dueno.envia(this, o); }
    cierra() { if (this.fin) return; this.fin = true; const era = this.open; this.open = false; this.dueno.conns.delete(this.cid); if (era) this.avisa('close'); }
    close() { this.dueno.suelta(this); this.cierra(); }
  }

  class SalaPeer extends Oyente {
    constructor(id) {
      super(); this.anfitrion = typeof id === 'string'; this.id = this.anfitrion ? id : azar() + azar(); this.conns = new Map(); this.bajas = []; this.nSnap = 0; this.snapIn = null; this.ultimo = null; this.ocupado = false;
      this.arranca();
    }
    falla(msg, type) { if (!this.muerto) this.avisa('error', { type: type || 'sala', msg }); }
    async arranca() {
      const s = await sala(); if (this.muerto) return;
      if (!s) { this.falla('Aquí no se puede jugar en línea: entra con tu cuenta de Claude y con una invitación a esta página. En solitario sí funciona.'); return; }
      this.s = s; const t0 = ahora(); while (!s.connected() && ahora() - t0 < 12000) { await new Promise(r => setTimeout(r, 200)); if (this.muerto) return; }
      if (!s.connected()) { this.falla('No se pudo conectar con la sala. Recarga la página e inténtalo de nuevo.'); return; }
      const roto = e => this.falla('Se perdió la conexión de la sala (' + e.code + '). Recarga la página.');
      if (this.anfitrion) {
        try { await s.emit(TEMA, { h: this.id, k: 'hola' }); } catch (e) { this.falla(e.code === 'not_permitted' ? 'Tu permiso en esta página no alcanza para crear la sala. Que la cree quien compartió el enlace, y tú entra con su código.' : 'No se pudo crear la sala (' + e.code + ').'); return; }
        if (s.peers().some(p => !p.sameTab && datos(p).h === this.id)) { this.falla('', 'unavailable-id'); return; }
      } else this.offOn = s.on(TEMA, m => this.oye(m), roto);
      this.publica(); this.offPeers = s.onPeers(() => this.revisa(), roto);
      this.reloj = setInterval(() => { this.revisa(); this.bombea(); }, 300);
      this.avisa('open', this.id);
    }
    // ---- lo que cada quien deja a la vista ----
    publica() {
      if (!this.s || this.muerto) return; let n;
      if (this.anfitrion) { const a = {}; for (const c of this.conns.values()) a[c.cid] = c.sig - 1; n = { h: this.id, a }; }
      else { const c = [...this.conns.values()][0]; if (!c) return; const q = []; let largo = 0; for (const p of c.sale) { const l = JSON.stringify(p).length; if (q.length && largo + l > 2700) break; q.push(p); largo += l; } n = { j: c.peer, y: this.id, c: c.cid, m: c.metadata || {}, a: c.sig - 1, q, i: this.pose || null }; }
      const t = JSON.stringify(n); if (t === this.dicho) return; this.dicho = t; this.s.presence({ nda: n }).catch(e => { this.dicho = null; console.warn('sala:', e.code, e.message); });
    }
    connect(remoto, opt) { const c = new Conexion(this, remoto, azar(), opt && opt.metadata); this.conns.set(c.cid, c); this.publica(); c.plazo = setTimeout(() => { if (!c.open && !c.fin) { c.fin = true; this.conns.delete(c.cid); this.falla('', 'peer-unavailable'); } }, 9000); return c; }
    envia(c, o) {
      if (!this.anfitrion) {
        const unaVez = o.t !== 'in' || (o.press && o.press.length) || (o.acts && o.acts.length) || o.jr || o.pl || o.gr;
        if (unaVez) c.seguro(o); else this.pose = o; // la postura siguiente pisa a la anterior
        this.publica(); return;
      }
      if (o.t !== 'snap') { c.seguro(o); return; }
      if (o === this.ultimo) return; this.ultimo = o; // el mismo estado va a todos en un solo envío
      this.fila = (this.fila || Promise.resolve()).then(() => empacar(o)).then(t => { const n = ++this.nSnap, p = partir(t); p.forEach((d, i) => this.dice({ h: this.id, k: 's', n, i, de: p.length, d })); }).catch(e => console.error(e));
    }
    dice(m) { if (this.s && !this.muerto) this.s.emit(TEMA, m).catch(e => console.warn('sala:', e.code)); }
    bombea() {
      if (!this.anfitrion) { this.publica(); return; }
      const t = ahora(); for (const c of this.conns.values()) for (const p of c.sale.slice(0, VENTANA)) if (!p.t || t - p.t > REENVIO) { p.t = t; this.dice({ h: this.id, k: 'r', c: c.cid, p: [p[0], p[1], p[2]] }); }
    }
    // invitado: lo que manda el anfitrión
    oye(m) {
      const d = m.data, c = [...this.conns.values()][0]; if (!d || !c || d.h !== c.peer || m.sameTab) return;
      if (this.dePeer && m.peer !== this.dePeer) return; // solo le creo a quien abrió la sala
      if (d.k === 'r' && d.c === c.cid) { this.abre(c); c.recibe(d.p); this.publica(); }
      else if (d.k === 's' && c.open && typeof d.d === 'string' && d.de < 40) {
        if (!this.snapIn || d.n > this.snapIn.n) this.snapIn = { n: d.n, p: [], k: 0 };
        const s = this.snapIn; if (s.n !== d.n || s.p[d.i] !== undefined) return; s.p[d.i] = d.d; if (++s.k === d.de) c.entrega(s.p.join(''));
      }
    }
    abre(c) { if (c.open || c.fin) return; clearTimeout(c.plazo); c.open = true; c.avisa('open'); }
    revisa() {
      if (!this.s || this.muerto) return; const gente = this.s.peers(), t = ahora();
      // si se cayó mi propia conexión no culpo a los demás: espero a que vuelva
      if (!this.s.connected()) { for (const c of this.conns.values()) c.visto = t; return; }
      if (this.anfitrion) {
        for (const p of gente) {
          const n = datos(p); if (n.j !== this.id || typeof n.c !== 'string' || typeof n.y !== 'string' || p.kind !== 'viewer') continue;
          let c = this.conns.get(n.c);
          if (!c) { if (this.bajas.includes(n.c)) continue; c = new Conexion(this, n.y, n.c, n.m); c.de = p.peer; this.conns.set(n.c, c); this.avisa('connection', c); c.open = true; c.avisa('open'); }
          if (c.de !== p.peer) continue; c.visto = t; c.acuse(n.a || 0); (Array.isArray(n.q) ? n.q : []).forEach(x => c.recibe(x));
          if (n.i && n.i !== c.pose) { c.pose = n.i; const i = n.i; c.llega = c.llega.then(() => { if (c.open) c.avisa('data', i); }); }
        }
        for (const c of [...this.conns.values()]) { const p = gente.find(g => g.peer === c.de), otro = p && datos(p).c !== c.cid && p.presence.nda !== undefined; if (otro || t - c.visto > GRACIA) { this.suelta(c); c.cierra(); } }
        this.publica(); this.bombea();
      } else {
        const c = [...this.conns.values()][0]; if (!c) return; const p = gente.find(g => !g.sameTab && datos(g).h === c.peer && (!this.dePeer || g.peer === this.dePeer));
        const a = p && datos(p).a; if (p && a && typeof a[c.cid] === 'number') { this.dePeer = p.peer; c.visto = t; c.acuse(a[c.cid]); this.abre(c); this.publica(); }
        else if (c.open && t - c.visto > (p ? 1500 : GRACIA)) c.cierra(); // sigue ahí pero ya no me cuenta: cerró la sala o me sacó
      }
    }
    suelta(c) { this.bajas.push(c.cid); if (this.bajas.length > 50) this.bajas.shift(); }
    call() { const e = new Oyente(); e.close = e.answer = () => {}; return e; }
    reconnect() {}
    destroy() {
      for (const c of [...this.conns.values()]) c.close(); this.muerto = true; clearInterval(this.reloj);
      if (this.offOn) this.offOn(); if (this.offPeers) this.offPeers(); if (this.s) this.s.presence({ nda: null }).catch(() => {});
    }
  }
  window.Peer = SalaPeer; window.NDA_SALA = true;
  addEventListener('pagehide', () => { try { if (NET.peer) NET.peer.destroy(); } catch (e) {} });
})();
