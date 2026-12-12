// Three.js scenes for the public demo, loaded only when a scene is on screen.
// Each scene pauses when it scrolls out of view or the tab is hidden, uses a lower pixel ratio and fewer
// elements on small screens, and draws one still frame when the visitor prefers reduced motion.
let THREE = null;
const load = async () => THREE || (THREE = await import('../vendor/three.module.min.js'));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = () => matchMedia('(max-width: 760px)').matches;
export function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }
export const fps = { value: 0, frames: 0, t: performance.now() };

function loop(el, renderer, scene, camera, tick) {
  let on = true, vis = true, raf = 0;
  const frame = t => { raf = 0; if (!on || !vis || document.hidden) return; tick(t); renderer.render(scene, camera);
    fps.frames++; if (t - fps.t > 1000) { fps.value = Math.round(fps.frames * 1000 / (t - fps.t)); fps.frames = 0; fps.t = t; }
    raf = requestAnimationFrame(frame); };
  const start = () => { if (!raf && !reduced()) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) start(); }, { threshold: 0.01 }); io.observe(el);
  const onVis = () => { if (!document.hidden) start(); }; document.addEventListener('visibilitychange', onVis);
  const resize = () => { const w = el.clientWidth, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); };
  const ro = new ResizeObserver(resize); ro.observe(el); resize();
  tick(0); renderer.render(scene, camera); start();
  return { stop() { on = false; io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); if (raf) cancelAnimationFrame(raf); renderer.dispose(); renderer.domElement.remove(); }, kick: start };
}
function mkRenderer(el) {
  const r = new THREE.WebGLRenderer({ antialias: !small(), alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.25 : 1.75)); r.domElement.className = 'gl'; r.domElement.setAttribute('aria-hidden', 'true');
  el.appendChild(r.domElement); return r;
}

// ------------------------------------------------------------ A. enterprise intelligence globe
export async function globe(el) {
  if (!webglOK()) { el.classList.add('nogl'); return { stop() {} }; }
  await load();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100); camera.position.set(0, 0.4, 6.2);
  const renderer = mkRenderer(el), root = new THREE.Group(); scene.add(root);
  const N = small() ? 900 : 2200, R = 1.9, pos = new Float32Array(N * 3), pts = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
    const v = new THREE.Vector3(Math.cos(th) * r * R, y * R, Math.sin(th) * r * R); pts.push(v); pos.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd4b675, size: small() ? 0.022 : 0.016, transparent: true, opacity: 0.75 })));
  // architectural latitude / longitude lines
  const lines = [];
  for (let k = 1; k < 8; k++) { const y = -R + (2 * R * k) / 8, rr = Math.sqrt(R * R - y * y); for (let a = 0; a < 96; a++) { const t0 = a / 96 * Math.PI * 2, t1 = (a + 1) / 96 * Math.PI * 2; lines.push(Math.cos(t0) * rr, y, Math.sin(t0) * rr, Math.cos(t1) * rr, y, Math.sin(t1) * rr); } }
  for (let k = 0; k < 10; k++) { const ph = k / 10 * Math.PI; for (let a = 0; a < 64; a++) { const t0 = a / 64 * Math.PI * 2, t1 = (a + 1) / 64 * Math.PI * 2; lines.push(Math.cos(ph) * Math.sin(t0) * R, Math.cos(t0) * R, Math.sin(ph) * Math.sin(t0) * R, Math.cos(ph) * Math.sin(t1) * R, Math.cos(t1) * R, Math.sin(ph) * Math.sin(t1) * R); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xefe3c4, transparent: true, opacity: 0.07 })));
  // organisational hubs and the information pathways between them
  const hubs = [], hubMat = new THREE.MeshBasicMaterial({ color: 0xefe3c4 }), hubGeo = new THREE.SphereGeometry(0.035, 12, 12);
  for (let i = 0; i < 16; i++) { const v = pts[Math.floor((i * 977) % N)].clone().multiplyScalar(1.01); const m = new THREE.Mesh(hubGeo, hubMat); m.position.copy(v); root.add(m); hubs.push(v); }
  const arcs = [], pulseGeo = new THREE.SphereGeometry(0.022, 8, 8), pulseMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  for (let i = 0; i < 22; i++) { const a = hubs[i % 16], b = hubs[(i * 5 + 3) % 16]; if (a === b) continue;
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.setLength(R * (1.06 + a.distanceTo(b) * 0.07));
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b), cg = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
    root.add(new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0xd4b675, transparent: true, opacity: 0.32 })));
    const p = new THREE.Mesh(pulseGeo, pulseMat); root.add(p); arcs.push({ curve, p, off: i * 0.137, speed: 0.06 + (i % 5) * 0.012 }); }
  // halo
  const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 48, 48), new THREE.MeshBasicMaterial({ color: 0x1a1712, transparent: true, opacity: 0.55 }));
  root.add(halo);
  let mx = 0, my = 0; const onMove = e => { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); };
  if (!small()) addEventListener('pointermove', onMove, { passive: true });
  root.rotation.z = 0.32;
  const L = loop(el, renderer, scene, camera, t => {
    const s = t / 1000; root.rotation.y = s * 0.06;
    camera.position.x += (mx * 0.8 - camera.position.x) * 0.04; camera.position.y += (0.4 - my * 0.6 - camera.position.y) * 0.04; camera.lookAt(0, 0, 0);
    arcs.forEach(a => a.p.position.copy(a.curve.getPoint(((s * a.speed) + a.off) % 1)));
  });
  return { stop() { removeEventListener('pointermove', onMove); L.stop(); } };
}

// ------------------------------------------------------------ B. organisational digital twin
// tree: [{id, parent, layer, reports}] for MANAGERS only (individual contributors are shown as an aggregate cloud).
export async function twin(el, tip, onPick) {
  if (!webglOK()) { el.classList.add('nogl'); return { set() {}, stop() {} }; }
  await load();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200); camera.position.set(0, 2, 15);
  const renderer = mkRenderer(el), root = new THREE.Group(); scene.add(root);
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9);
  let mesh = null, edges = null, cloud = null, nodes = [], hover = -1, picked = -1, drag = null, rotY = 0, rotT = 0;
  const colIdle = new THREE.Color(0xd4b675), colHi = new THREE.Color(0xfff4d6), colDim = new THREE.Color(0x5a5446), colCap = new THREE.Color(0xd9776b);
  function layout(tree, maxLayer, cap) {
    const kids = {}; tree.forEach(n => { (kids[n.parent] = kids[n.parent] || []).push(n); });
    const rootN = tree.find(n => n.parent == null); let leaf = 0; const pos = {};
    const walk = n => { const c = (kids[n.id] || []).filter(k => k.layer <= maxLayer); if (!c.length) { pos[n.id] = leaf++; return pos[n.id]; } const xs = c.map(walk); pos[n.id] = (Math.min(...xs) + Math.max(...xs)) / 2; return pos[n.id]; };
    walk(rootN); const span = Math.max(1, leaf - 1);
    return tree.filter(n => n.layer <= maxLayer).map(n => { const a = (pos[n.id] / span - 0.5) * Math.PI * 1.6, rr = 1 + (n.layer - 1) * 1.15;
      return { ...n, v: new THREE.Vector3(Math.sin(a) * rr, 4.2 - (n.layer - 1) * 1.05, Math.cos(a) * rr * 0.55), over: n.layer > cap }; });
  }
  function set(tree, { maxLayer = 99, cap = 99, ics = 0 } = {}) {
    [mesh, edges, cloud].forEach(o => { if (o) { root.remove(o); o.geometry.dispose(); } });
    nodes = layout(tree, maxLayer, cap); picked = -1;
    mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 14, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }), nodes.length);
    const m4 = new THREE.Matrix4(); nodes.forEach((n, i) => { const s = 0.7 + Math.min(1.6, n.reports / 6); m4.makeScale(s, s, s).setPosition(n.v); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, n.over ? colCap : colIdle); });
    root.add(mesh);
    const idx = {}; nodes.forEach(n => { idx[n.id] = n; }); const seg = [];
    nodes.forEach(n => { const p = idx[n.parent]; if (p) seg.push(p.v.x, p.v.y, p.v.z, n.v.x, n.v.y, n.v.z); });
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xefe3c4, transparent: true, opacity: 0.22 })); root.add(edges);
    const nIc = Math.min(small() ? 500 : 1400, ics), cp = new Float32Array(nIc * 3), deepest = Math.max(...nodes.map(n => n.v.y));
    const bottom = Math.min(...nodes.map(n => n.v.y)) - 0.9;
    for (let i = 0; i < nIc; i++) { const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 5.5; cp.set([Math.sin(a) * r, bottom - Math.random() * 0.8, Math.cos(a) * r * 0.55], i * 3); }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
    cloud = new THREE.Points(cg, new THREE.PointsMaterial({ color: 0x8b8676, size: 0.05, transparent: true, opacity: 0.6 })); root.add(cloud);
    root.scale.setScalar(0.01); grow = 0; L.kick();
  }
  function chain(i) { const idx = {}; nodes.forEach((n, j) => { idx[n.id] = j; }); const on = new Set(); let j = i; while (j != null && j >= 0) { on.add(j); const p = nodes[j].parent; j = p == null ? null : idx[p]; } return on; }
  function paint() { const on = picked >= 0 ? chain(picked) : null; nodes.forEach((n, i) => mesh.setColorAt(i, i === hover || (on && on.has(i)) ? colHi : on ? colDim : n.over ? colCap : colIdle)); mesh.instanceColor.needsUpdate = true; L.kick(); }
  const rect = () => renderer.domElement.getBoundingClientRect();
  const pickAt = e => { const r = rect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera); const h = mesh ? ray.intersectObject(mesh) : []; return h.length ? h[0].instanceId : -1; };
  renderer.domElement.addEventListener('pointermove', e => {
    if (drag) { rotT += (e.clientX - drag) * 0.01; drag = e.clientX; L.kick(); return; }
    const i = pickAt(e); if (i !== hover) { hover = i; paint(); }
    if (i >= 0) { const n = nodes[i]; tip.hidden = false; tip.style.left = (e.offsetX + 14) + 'px'; tip.style.top = (e.offsetY + 10) + 'px'; tip.textContent = `Layer ${n.layer} manager · ${n.reports} direct reports${n.over ? ' · below the layer cap' : ''}`; } else tip.hidden = true;
  });
  renderer.domElement.addEventListener('pointerdown', e => { drag = e.clientX; });
  addEventListener('pointerup', () => { drag = null; });
  renderer.domElement.addEventListener('click', e => { const i = pickAt(e); picked = i === picked ? -1 : i; paint(); onPick && onPick(i >= 0 ? nodes[i] : null); });
  renderer.domElement.addEventListener('pointerleave', () => { tip.hidden = true; hover = -1; paint(); });
  let grow = 1;
  const L = loop(el, renderer, scene, camera, t => {
    if (!drag) rotT += reduced() ? 0 : 0.0016; rotY += (rotT - rotY) * 0.08; root.rotation.y = rotY;
    if (grow < 1) { grow = Math.min(1, grow + 0.04); const e = 1 - Math.pow(1 - grow, 3); root.scale.setScalar(Math.max(0.01, e)); }
    camera.lookAt(0, 1, 0);
  });
  if (reduced()) grow = 1;
  return { set: (t, o) => { set(t, o); if (reduced()) { root.scale.setScalar(1); renderer.render(scene, camera); } }, stop: L.stop, rotate: d => { rotT += d; L.kick(); } };
}
