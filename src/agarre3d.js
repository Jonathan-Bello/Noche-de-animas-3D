// ================= v2.1 · Apuntar para agarrar: qué objeto está bajo la mira, y agacharse =================
let grabAim = null, crouching = false, crouchK = 0, grabMark = null; const grabV = new THREE.Vector3(), grabD = new THREE.Vector3();
function crouchToggle() { const me = w && w.invs[ME]; if (!me || !me.alive || me.escaped || me.hidden >= 0) return; crouching = !crouching; }
const GRAB_TALL = { vela: 0.2, te: 0.12, cam: 0.2, fotocam: 0.12, emf: 0.16, termo: 0.18, grab: 0.12, uv: 0.2, espejo: 0.24, gases: 0.16 };
function grabScan() {
  const me = w && w.opt.role === 'inv' ? w.invs[ME] : null; if (!me || !me.alive || me.escaped || me.hidden >= 0 || PL.on || TZ.on || journalOpen) return null;
  camera.getWorldDirection(grabD); let best = null, bs = 1;
  for (const it of w.items) { if (it.holder || it.f !== me.f || !layoutItemVisible(w, it)) continue; const pd = Math.hypot(it.x - me.x, it.y - me.y); if (pd > 4) continue;
    grabV.set(it.x, elv(it) + (it.h || 0) + (GRAB_TALL[it.kind] || 0.08), it.y).sub(camera.position); const along = grabV.dot(grabD); if (along < 0.15) continue;
    const off = Math.sqrt(Math.max(0, grabV.lengthSq() - along * along)), s = off / (0.17 + along * 0.05); // tolerancia: un poco más grande que el objeto
    if (s < bs && grabReach(w, me, it, 4)) { bs = s; best = it; } }
  return best && { it: best, ok: grabReach(w, me, best) };
}
// halo y aro sobre lo que se va a agarrar
function grabShow(t) {
  if (!grabMark || grabMark.scene !== scene) { const g = new THREE.Group(), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ambGlowTex(), color: 0xffd68a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })), ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 28), new THREE.MeshBasicMaterial({ color: 0xffd68a, transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015; g.add(halo, ring); scene.add(g); grabMark = { g, halo, ring, scene }; }
  const me = w.opt.role === 'inv' ? w.invs[ME] : null, pa = me && !grabAim && !PL.on && !TZ.on ? primaryAction(me) : null, it = grabAim ? grabAim.it : pa && pa.item || null, ok = grabAim ? grabAim.ok : !!it, r = $('#reticle');
  grabMark.g.visible = !!it; r.classList.toggle('grab', !!it && ok && !!grabAim); r.classList.toggle('far', !!it && !ok);
  if (it) { const p = 0.5 + 0.5 * Math.sin(t * 5); grabMark.g.position.set(it.x, elv(it) + (it.h || 0), it.y); grabMark.halo.position.y = GRAB_TALL[it.kind] || 0.08; grabMark.halo.scale.setScalar(0.6); grabMark.halo.material.opacity = ok ? 0.14 + p * 0.1 : 0.06; grabMark.ring.material.opacity = ok ? 0.95 : 0.3; grabMark.ring.scale.setScalar(1 + p * 0.08); }
  const el = $('#itemlabel'); if (grabAim && !grabAim.ok) { grabV.set(it.x, elv(it) + (it.h || 0) + 0.34, it.y).project(camera); el.hidden = grabV.z > 1; el.style.left = (grabV.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - grabV.y) / 2 * innerHeight + 'px'; el.innerHTML = ITEMS[it.kind].n + ' · acércate'; }
}
{ const st = document.createElement('style'); st.textContent = '#prompt .lee{display:block;text-align:center;font-size:20px;margin-top:4px;color:#cfe8c8}#prompt .lee.doubtful{color:#ffcf6a}#prompt .lee.positive{color:#ff7a62}#reticle{transition:width .08s,height .08s,margin .08s}#reticle.grab{width:20px;height:20px;margin:-10px 0 0 -10px;background:rgba(255,214,138,.22);box-shadow:0 0 0 2px #ffd68a,0 0 10px rgba(255,214,138,.7)}#reticle.far{width:12px;height:12px;margin:-6px 0 0 -6px;background:none;box-shadow:0 0 0 2px rgba(243,230,207,.5)}'; document.head.appendChild(st); }
const _updateCameraGrab = updateCamera;
updateCamera = function (dt) { const V = viewer(), me = w && w.opt.role === 'inv' ? w.invs[ME] : null; if (crouching && (!me || !me.alive || me.hidden >= 0 || keys.has('shift'))) crouching = false; // correr te pone de pie
  crouchK += ((V && V.crouch ? 1 : 0) - crouchK) * Math.min(1, dt * 10); _updateCameraGrab(dt); if (V && V.kind === 'inv' && V.alive && menuOpt.cam === 'fp') flash.intensity *= clamp((1.58 - crouchK * 0.75) / Math.max(0.05, Math.sin(-pitch)) / 3.6, 0.22, 1); /* de cerca la linterna no quema lo que está en el suelo */ camera.updateMatrixWorld(); grabAim = grabScan(); grabShow(performance.now() / 1000); };
window.__grab = () => ({ aim: grabAim && { kind: grabAim.it.kind, ok: grabAim.ok, id: grabAim.it.id }, crouching, crouchK });
