// ================= v2.2 · Rendimiento: lo chico que está lejos no se dibuja =================
// Una taza a veinte metros mide menos que un punto y cuesta lo mismo que un muro. Solo aplica a tu vista:
// la cámara de video y el espejo siguen viendo todo. Nunca se quitan personas, ánima, luces ni pruebas.
const LEJOS = 5, REN = { list: [], t: 0, tl: 0, sc: null, off: 0 }, renV = new THREE.Vector3();
function renLista() {
  for (const c of [camRig, casa3d.tvRig, VM.rtCam]) if (c) c.layers.enable(LEJOS);
  const no = new Set([ghostMesh && ghostMesh.g, ...invMeshes.map(r => r.g)]); REN.list = []; REN.sc = scene;
  (function anda(o) { if (no.has(o) || o.isLight) return; // personas y ánima completas, siempre
    if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry) { const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && !m.isMeshBasicMaterial && !m.transparent && !(m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere; if (b && b.radius < 2.2) REN.list.push(o); } }
    for (const c of o.children) anda(c); })(scene);
}
function renTick(dt) {
  if (!scene || !w) return; REN.tl -= dt; REN.t -= dt; if (REN.sc !== scene || REN.tl <= 0) { REN.tl = 2; renLista(); REN.t = 0; } if (REN.t > 0) return; REN.t = 0.2;
  const todo = viewKind() !== 'inv' || !!RU.R, detalle = NDAVisualQuality.current().detail ? 1 : 0.75, piso = Math.floor((camera.position.y + 0.2) / FH); REN.off = 0;
  for (const o of REN.list) { const b = o.geometry.boundingSphere; renV.copy(b.center).applyMatrix4(o.matrixWorld); const e = o.matrixWorld.elements, r = b.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])), otro = Math.floor((renV.y + 0.05) / FH) !== piso;
    const lim = (r < 0.22 ? 9 : r < 0.5 ? 14 : r < 1.1 ? 21 : 30) * detalle * (otro ? 0.6 : 1), lejos = !todo && renV.distanceTo(camera.position) - r > lim; if (lejos) REN.off++; o.layers.set(lejos ? LEJOS : 0); }
}
const _updateCameraRen = updateCamera; updateCamera = function (dt) { _updateCameraRen(dt); renTick(dt); };
