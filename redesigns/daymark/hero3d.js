/* The 3D month: 30 tiles that rise out of the page, one for each day.
   start(box, { pick }) returns { set(plan), select(day), top(day) }. Draws only while something is moving. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => 1 - Math.pow(1 - t, 4);
const GAP = 1.09, HALF = .5, MAX = 4000, TALL = 1.75;
const height = bal => bal < 0 ? .07 : .2 + bal / MAX * TALL;

export async function start(box, { pick, move }) {
  const T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.localClippingEnabled = true;
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 1, 80), board = new T.Group(); scene.add(board);

  /* A soft studio for reflections */
  const studio = new T.Scene(); studio.background = new T.Color("#C9D6E6");
  for (const [x, y, z, w, h, c] of [[0, 9, 0, 12, 12, 2.6], [-9, 4, 3, 8, 5, 1.6], [9, 3, -4, 6, 6, 1.1]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c, c * 1.03), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); }
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .04).texture; scene.environmentIntensity = .42; pm.dispose();

  const cut = [new T.Plane(new T.Vector3(0, 1, 0), 0)];
  const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .42, clearcoat: .35, clearcoatRoughness: .35, clippingPlanes: cut, ...o });
  const C = { day: new T.Color("#F3F6FA"), pay: new T.Color("#2D74FA"), under: new T.Color("#E4573D"), low: new T.Color("#BFD4F6") };

  /* Tile: a tall rounded block; the part below the page is cut away, so corners keep their shape as it rises */
  const s = new T.Shape(), r = .13, e = HALF - .035; s.moveTo(-e + r, -e); s.lineTo(e - r, -e); s.absarc(e - r, -e + r, r, -Math.PI / 2, 0); s.lineTo(e, e - r); s.absarc(e - r, e - r, r, 0, Math.PI / 2); s.lineTo(-e + r, e); s.absarc(-e + r, e - r, r, Math.PI / 2, Math.PI); s.lineTo(-e, -e + r); s.absarc(-e + r, -e + r, r, Math.PI, Math.PI * 1.5);
  const D = 2.6, geo = new T.ExtrudeGeometry(s, { depth: D, bevelSize: .035, bevelThickness: .035, bevelSegments: 4, curveSegments: 8 }); geo.rotateX(-Math.PI / 2); geo.translate(0, -D - .035, 0); /* top face sits at y = 0 */

  /* Day numbers, drawn once on a canvas: dark row for white tiles, light row for colored ones */
  await Promise.race([document.fonts.load('600 80px "Funnel Display"', "0123456789MTWFS"), new Promise(f => setTimeout(f, 900))]).catch(() => {});
  const cell = 96, cv = document.createElement("canvas"); cv.width = cell * 10; cv.height = cell * 7; const g = cv.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; g.font = '600 58px "Funnel Display", sans-serif';
  for (let i = 0; i < 30; i++) for (const k of [0, 3]) { g.fillStyle = k ? "#FFFFFF" : "#102744"; g.fillText(i + 1, (i % 10 + .5) * cell, ((i / 10 | 0) + k + .54) * cell); }
  g.fillStyle = "#4D5F78"; g.font = '600 50px "Funnel Display", sans-serif'; "MTWTFSS".split("").forEach((c, i) => g.fillText(c, (i + .5) * cell, 6.54 * cell));
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; const ink = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const face = (c, w, size) => { const p = new T.PlaneGeometry(size, size), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (c + u.getX(i)) / 10, 1 - (w + 1 - u.getY(i)) / 7); p.rotateX(-Math.PI / 2); return p; };

  const px = i => (i % 7 - 3) * GAP, pz = i => ((i / 7 | 0) - 2) * GAP;
  const tiles = Array.from({ length: 30 }, (_, i) => {
    const m = new T.Mesh(geo, mat("#F3F6FA")); m.castShadow = m.receiveShadow = true; m.position.set(px(i), 0, pz(i)); m.userData.i = i; board.add(m);
    const nums = [0, 3].map(k => { const n = new T.Mesh(face(i % 10, (i / 10 | 0) + k, .46), ink); n.position.set(-.2, .003, -.2); m.add(n); return n; });
    return { m, nums, h: 0, from: 0, to: 0, t0: 0, color: C.day.clone(), goal: C.day, lift: 0 };
  });
  for (let i = 0; i < 7; i++) { const n = new T.Mesh(face(i, 6, .5), ink); n.position.set(px(i), .01, -3.12 * GAP); board.add(n); }
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: "#1B3A66", opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* Small things that stand on a day */
  const solid = (color, o) => mat(color, { clippingPlanes: null, ...o }), add = (grp, ge, ma, x, y, z) => { const m = new T.Mesh(ge, ma); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m; };
  const prop = () => { const p = new T.Group(); p.userData = { day: 0, k: 0 }; board.add(p); return p; };
  const house = prop(); { const w = solid("#FFFFFF"), n = solid("#102744"); add(house, new T.BoxGeometry(.4, .28, .34), w, 0, .14, 0); const q = new T.Shape(); q.moveTo(-.27, 0); q.lineTo(.27, 0); q.lineTo(0, .24); const rf = new T.ExtrudeGeometry(q, { depth: .38, bevelEnabled: false }); rf.translate(0, 0, -.19); add(house, rf, n, 0, .27, 0); add(house, new T.BoxGeometry(.09, .16, .02), solid("#2D74FA"), .06, .08, .175); add(house, new T.BoxGeometry(.06, .16, .06), n, .13, .46, -.06); }
  const coins = [prop(), prop()]; { const cm = solid("#77D6B1", { roughness: .3 }), ed = solid("#52B892", { roughness: .35 }), cg = new T.CylinderGeometry(.19, .19, .055, 40), ri = new T.CylinderGeometry(.135, .135, .058, 40); for (const c of coins) for (let i = 0; i < 5; i++) { const x = [0, .015, -.01, .02, 0][i], z = [0, -.01, .012, 0, .01][i]; add(c, cg, ed, x, .03 + i * .062, z); add(c, ri, cm, x, .032 + i * .062, z); } }
  const car = prop(); { const b = solid("#102744"), gl = solid("#9FC0EE", { roughness: .15 }), q = new T.Shape(); q.moveTo(-.28, 0); q.lineTo(.28, 0); q.lineTo(.28, .1); q.quadraticCurveTo(.26, .135, .15, .14); q.lineTo(.07, .24); q.lineTo(-.14, .24); q.lineTo(-.21, .14); q.lineTo(-.28, .13); const ge = new T.ExtrudeGeometry(q, { depth: .2, bevelSize: .015, bevelThickness: .015, bevelSegments: 3 }); ge.translate(0, 0, -.1); add(car, ge, b, 0, .06, 0); add(car, new T.BoxGeometry(.2, .065, .236), gl, -.035, .235, 0); for (const x of [-.16, .17]) for (const z of [-.11, .11]) { const w = add(car, new T.CylinderGeometry(.06, .06, .05, 20), solid("#2A3442"), x, .06, z); w.rotation.x = Math.PI / 2; } car.rotation.y = -.35; }
  const props = [house, ...coins, car];

  scene.add(new T.HemisphereLight("#FFFFFF", "#C3D3E8", 1.15));
  const key = new T.DirectionalLight("#FFFFFF", 2.1); key.position.set(-5.5, 9, -2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 24 }); scene.add(key);
  const ring = new T.Mesh(new T.ExtrudeGeometry((() => { const o = new T.Shape(s.getPoints(8).map(p => p.clone().multiplyScalar(1.08))); o.holes.push(new T.Path(s.getPoints(8).map(p => p.clone().multiplyScalar(.95)))); return o; })(), { depth: .012, bevelEnabled: false }), new T.MeshBasicMaterial({ color: "#397EFF", toneMapped: false })); ring.rotation.x = -Math.PI / 2; board.add(ring);

  /* ---------- View ---------- */
  const BASE = -.38; let yaw = BASE, yawTo = BASE, R = 16, W = 1, H = 1, sel = 11, drag = null, run = false, last = 0, on = true, first = true;
  const v = new T.Vector3(), EL = .97, place = (y, dist) => { camera.position.set(Math.sin(-y) * Math.cos(EL) * dist * -1, Math.sin(EL) * dist, Math.cos(y) * Math.cos(EL) * dist); camera.lookAt(0, .25, 0); camera.updateMatrixWorld(); };
  const size = () => {
    W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    /* the closest distance at which the whole month fits, seen from the resting angle */
    let a = 8, b = 60; for (let k = 0; k < 18; k++) { const d = (a + b) / 2; place(BASE, d); const ok = [-4, 4].every(x => [-3.7, 2.7].every(z => [0, .8].every(y => { v.set(x, y, z).project(camera); return Math.abs(v.x) < .99 && Math.abs(v.y) < .97; }))); ok ? b = d : a = d; }
    R = b; draw(); wake();
  };
  const top = n => { const t = tiles[n - 1]; v.set(t.m.position.x, t.h + t.lift, t.m.position.z); v.project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  const draw = () => {
    place(yaw, R);
    tiles.forEach((t, i) => { t.m.position.y = t.h + t.lift; t.m.material.color.copy(t.color); const c = t.goal === C.pay || t.goal === C.under; t.nums[0].visible = !c; t.nums[1].visible = c; });
    props.forEach(p => { const t = tiles[p.userData.day - 1], k = p.userData.k; p.visible = !!t && k > .01; if (t) { p.position.set(t.m.position.x + .12, t.h + t.lift + (1 - k) * .7, t.m.position.z + (p === car ? -.2 : .1)); p.scale.setScalar(Math.max(.01, k)); } });
    const t = tiles[sel - 1]; ring.position.set(t.m.position.x, t.h + t.lift + .004, t.m.position.z);
    renderer.render(scene, camera); move(top(sel), W);
  };
  const frame = now => {
    if (!on || document.hidden) { run = false; return; }
    const dt = last ? clamp((now - last) / 1000, 0, .05) : 0; last = now; let busy = false; const k = still ? 1 : 1 - Math.exp(-dt * 9);
    for (const t of tiles) {
      if (t.wait > 0) { t.wait -= dt; busy = true; continue; }
      if (t.t0 < 1) { t.t0 = still ? 1 : Math.min(1, t.t0 + dt / .8); t.h = t.from + (t.to - t.from) * ease(t.t0); busy = true; }
      t.color.lerp(t.goal, k); if (Math.abs(t.color.r - t.goal.r) + Math.abs(t.color.b - t.goal.b) > .004) busy = true;
      const l = t === tiles[sel - 1] ? .07 : 0; t.lift += (l - t.lift) * k; if (Math.abs(l - t.lift) > .001) busy = true;
    }
    for (const p of props) { const u = p.userData, at = tiles[(u.day || 1) - 1], go = u.want === u.day && u.want && !(at.wait > 0) ? 1 : 0; u.k += (go - u.k) * k; if (Math.abs(go - u.k) > .002) busy = true; if (u.k < .02 && u.want !== u.day) { u.day = u.want; busy = true; } }
    yaw += (yawTo - yaw) * k; if (Math.abs(yawTo - yaw) > .0005) busy = true;
    draw(); if (busy || drag) requestAnimationFrame(frame); else run = false;
  };
  function wake() { if (!run && on) { run = true; last = 0; requestAnimationFrame(frame); } }

  /* ---------- Pointer: point to read, drag to turn ---------- */
  const ray = new T.Raycaster(), p2 = new T.Vector2(), hit = ev => { const b = box.getBoundingClientRect(); p2.set((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2); ray.setFromCamera(p2, camera); const h = ray.intersectObjects(tiles.map(t => t.m), false).find(x => x.point.y >= 0); return h ? h.object.userData.i + 1 : 0; };
  box.addEventListener("pointerdown", ev => { if (ev.button) return; drag = { x: ev.clientX, x0: ev.clientX, moved: false }; box.setPointerCapture(ev.pointerId); });
  box.addEventListener("pointermove", ev => { if (drag) { if (Math.abs(ev.clientX - drag.x0) > 5) drag.moved = true; if (drag.moved) { yawTo = clamp(yawTo - (ev.clientX - drag.x) * .005, BASE - .75, BASE + 1.4); box.classList.add("drag"); } drag.x = ev.clientX; wake(); } else if (ev.pointerType === "mouse") { const n = hit(ev); if (n && n !== sel) pick(n); } });
  box.addEventListener("pointerup", ev => { if (drag && !drag.moved) { const n = hit(ev); if (n) pick(n); } drag = null; box.classList.remove("drag"); });
  box.addEventListener("pointercancel", () => { drag = null; box.classList.remove("drag"); });

  const el = renderer.domElement; el.setAttribute("aria-hidden", "true"); box.prepend(el);
  el.addEventListener("webglcontextlost", () => { on = false; box.dispatchEvent(new Event("lost3d")); });
  const api = {
    set(plan) {
      plan.days.forEach((d, i) => { const t = tiles[i], pay = d.ev.some(x => x[2] === "pay"), to = height(d.bal); if (Math.abs(to - t.to) > .0005) { t.from = t.h; t.to = to; t.t0 = 0; t.wait = still ? 0 : first ? .15 + (i % 7 + (i / 7 | 0)) * .06 : i * .012; } t.goal = d.bal < 0 ? C.under : pay ? C.pay : d.n === plan.low.n ? C.low : C.day; });
      const day = k => (plan.days.find(d => d.ev.some(x => x[2] === k)) || { n: 0 }).n; house.userData.want = day("rent"); car.userData.want = day("repair"); coins[0].userData.want = 15; coins[1].userData.want = 30;
      first = false; wake();
    },
    select(n) { sel = n; wake(); },
    turn(a) { yaw = yawTo = BASE + a; draw(); }, info: () => ({ ...renderer.info.render, run })
  };
  size(); new ResizeObserver(size).observe(box);
  new IntersectionObserver(x => { on = x[0].isIntersecting; if (on) wake(); }).observe(box);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  return api;
}
