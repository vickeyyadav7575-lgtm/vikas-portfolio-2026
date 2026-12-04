/* Hero scene: one road, seven stops. The car drives between the stages of a car loan. */
import { models } from "./models.js";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const STOPS = 7, GAP = 19;

export const start = async (box, { onStop, onMove, first = 0 }) => {
  const T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const SKY = new T.Color("#DCE4EC"), scene = new T.Scene(); scene.background = SKY; scene.fog = new T.Fog("#DCE4EC", 24, 78);
  const camera = new T.PerspectiveCamera(27, 1, .5, 140);

  /* Reflections: a pale sky with long light strips and a dark floor */
  const studio = new T.Scene(), strip = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); studio.add(m); };
  studio.background = new T.Color("#A9B8C9"); strip(30, .2, 2, 0, 10, 4, "#FFFFFF", 7); strip(30, .2, 1, 0, 8, -6, "#FFFFFF", 5); strip(.2, 5, 9, 14, 3, 0, "#FFF3E2", 3); strip(40, .2, 40, 0, -3, 0, "#1A222D", 1); strip(40, 2.4, .2, 0, 0, 15, "#39475A", 1);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .02).texture; scene.environmentIntensity = .62;

  const { M, lit, paint, white, glass, black, steel, chrome, bar, cyl, put, car, carWheels, truck } = models(T);
  scene.add(car);
  const stone = M("#C9D2DC", { roughness: .85 }), pale = M("#E6EBF0", { roughness: .7 }), dark = M("#1B2430", { roughness: .55 }), ink = M("#0D141D", { roughness: .45 }), wood = M("#B79F86", { roughness: .7 }), leaf = M("#8FA597", { roughness: .95 }), blue = lit("#2F7DF5", 1.1), warm = lit("#FFE2B4", 1.5), amber = lit("#FF9F2E", 1.5);
  const clear = new T.MeshPhysicalMaterial({ color: "#C7D8E6", roughness: .05, metalness: 0, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false });
  const titanium = new T.MeshPhysicalMaterial({ color: "#9AA7B6", metalness: .55, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide });
  const graphite = titanium.clone(); graphite.color.set("#3B4655");
  const copy = mat => { const c = car.clone(); c.traverse(o => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map(m => m === paint ? mat : m) : o.material === paint ? mat : o.material; }); return c; };

  /* ---------- Road and ground ---------- */
  const LEN = STOPS * GAP, flat = (w, d, mat, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  flat(LEN + 240, 120, M("#B4C0CD", { roughness: .95 }), LEN / 2, -.02, -50);
  flat(LEN + 240, 40, new T.MeshPhysicalMaterial({ color: "#141B25", roughness: .85, envMapIntensity: .3, specularIntensity: .15 }), LEN / 2, 0, 17.2);
  const kerb = new T.Mesh(new T.BoxGeometry(LEN + 240, .16, .3), pale); kerb.position.set(LEN / 2, .06, -2.75); kerb.receiveShadow = true; scene.add(kerb);
  flat(LEN + 240, .09, lit("#438CFF", 1.25), LEN / 2, .012, -2.2);
  const many = (geo, mat, n, f) => { const m = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; for (let i = 0; i < n; i++) { f(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } scene.add(m); return m; };
  many(new T.BoxGeometry(2.6, .01, .11), M("#8B98A8"), 44, (o, i) => o.position.set(i * 6.2 - 50, .008, 3.1)).castShadow = false;
  /* A long colonnade: thin fins carrying one roof line */
  many(new T.BoxGeometry(.36, 9.4, 2.4), stone, 78, (o, i) => o.position.set(i * 3.17 - 54, 4.7, -17.5));
  const beam = new T.Mesh(new T.BoxGeometry(LEN + 120, .7, 5), pale); beam.position.set(LEN / 2, 9.7, -17); beam.castShadow = true; scene.add(beam);

  /* ---------- Stops ---------- */
  const digit = n => { const c = document.createElement("canvas"); c.width = 128; c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#101823"; x.fillRect(0, 0, 128, 256); x.fillStyle = "#fff"; x.font = "500 104px 'Host Grotesk', Arial"; x.textAlign = "center"; x.fillText(n, 64, 112); x.fillStyle = "#438CFF"; x.fillRect(22, 222, 84, 6); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({ map: t, roughness: .5 }); };
  const person = (g, x, z, s = 1) => { cyl(g, .11, .78, dark, x, .39, z, "y", .09); cyl(g, .17, .62, graphite, x, 1.05, z, "y", .13); put(g, new T.SphereGeometry(.125, 20, 14), wood, x, 1.52, z); };
  const tree = (g, x, z, k = 1) => { cyl(g, .07 * k, 1.8 * k, wood, x, .9 * k, z, "y"); put(g, new T.IcosahedronGeometry(1.05 * k, 3), leaf, x, 2.5 * k, z); put(g, new T.IcosahedronGeometry(.7 * k, 3), leaf, x + .6 * k, 2 * k, z + .2); };
  const chair = (g, x, z, ry) => { const c = new T.Group(); bar(c, .5, .07, .5, dark, 0, .45, 0, .03); bar(c, .07, .5, .5, dark, -.24, .72, 0, .03); for (const a of [-.2, .2]) for (const b of [-.2, .2]) bar(c, .03, .44, .03, steel, a, .22, b, .01); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); };
  const pad = (g, w, d, x, z, h = .14) => bar(g, w, h, d, pale, x, h / 2, z, .05);
  const make = [
    g => { /* 1 showroom */
      pad(g, 13.6, 7.4, 0, -8.4); for (const [x, m, r] of [[-3.7, titanium, .5], [3.6, white, -.42]]) { cyl(g, 2.75, .2, stone, x, .24, -8.1, "y"); const c = copy(m); c.position.set(x, .34, -8.1); c.rotation.y = r; g.add(c); }
      bar(g, 14, .28, 8, pale, 0, 4.5, -8.6, .06); for (const x of [-6.6, 6.6]) for (const z of [-5, -12.2]) bar(g, .2, 4.4, .2, steel, x, 2.2, z); bar(g, 13.2, 4.2, .05, clear, 0, 2.2, -12.2, .01); bar(g, 12, .05, .14, warm, 0, 4.33, -6.2, .01); bar(g, 12, .05, .14, warm, 0, 4.33, -9.6, .01);
    },
    g => { /* 2 lender's office: a desk and a large loan document */
      pad(g, 11.6, 6.8, 0, -8); bar(g, 12, .26, 7.2, pale, 0, 3.7, -8, .06); bar(g, 11.2, 3.5, .18, stone, 0, 1.85, -11.2, .03); for (const x of [-5.6, 5.6]) bar(g, .16, 3.5, 6.4, clear, x, 1.85, -8, .02); bar(g, 10.4, .05, .14, warm, 0, 3.55, -7, .01);
      bar(g, 2.9, .09, 1.1, wood, -2.1, .92, -7.6, .03); for (const x of [-3.3, -.9]) bar(g, .07, .8, .9, steel, x, .5, -7.6); bar(g, .95, .58, .04, ink, -2.5, 1.42, -7.8, .02); bar(g, .86, .5, .02, blue, -2.5, 1.42, -7.775, .01); bar(g, .06, .25, .06, steel, -2.5, 1.06, -7.85); person(g, -2.2, -8.6); chair(g, -1.2, -6.6, Math.PI / 2); chair(g, -2.7, -6.6, Math.PI / 2);
      bar(g, 2.3, 2.9, .1, M("#F7F9FC", { roughness: .6 }), 2.7, 1.72, -8.4, .04); [1.1, 1.8, 1.5, 1.8, .9, 1.7].forEach((w, i) => bar(g, w, i ? .07 : .15, .03, i ? stone : ink, 1.75 + w / 2, 2.8 - i * .27, -8.33, .01)); bar(g, .95, .03, .03, ink, 2.3, .74, -8.33, .01); put(g, new T.TorusGeometry(.17, .025, 8, 24, 4.4), blue, 2.15, .92, -8.32); put(g, new T.TorusGeometry(.12, .025, 8, 24, 4.4), blue, 2.45, .88, -8.32);
    },
    g => { /* 3 home and garage */
      const roof = (w, d, h, x, y, z) => { const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.lineTo(d / 2, -.16); s.lineTo(0, h - .18); s.lineTo(-d / 2, -.16); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); q.translate(0, 0, -w / 2); put(g, q, graphite, x, y, z, 0, Math.PI / 2, 0); const t = new T.Shape(); t.moveTo(-d / 2 + .4, -.1); t.lineTo(0, h - .25); t.lineTo(d / 2 - .4, -.1); const e = new T.ExtrudeGeometry(t, { depth: w - .7, bevelEnabled: false }); e.translate(0, 0, -(w - .7) / 2); put(g, e, pale, x, y, z, 0, Math.PI / 2, 0); };
      bar(g, 6, 3, 5, pale, -2.2, 1.5, -10, .04); roof(6.8, 6.2, 1.9, -2.2, 3, -10); bar(g, 4.2, 2.6, 4.4, stone, 3.3, 1.3, -9.8, .04); bar(g, 4.7, .18, 5, graphite, 3.3, 2.68, -9.7, .03);
      for (let i = 0; i < 5; i++) bar(g, 3.1, .38, .06, pale, 3.3, .25 + i * .42, -7.58, .02); bar(g, 1, 2.1, .08, dark, -.5, 1.05, -7.47, .03); bar(g, 1.9, 1.3, .06, warm, -3.3, 1.65, -7.48, .02); bar(g, .05, 1.3, .1, pale, -3.3, 1.65, -7.44, .01); bar(g, 1.9, .05, .1, pale, -3.3, 1.65, -7.44, .01); bar(g, .18, .32, .18, warm, .4, 1.9, -7.42, .03);
      const d = new T.Mesh(new T.PlaneGeometry(3.4, 4.7), stone); d.rotation.x = -Math.PI / 2; d.position.set(3.3, .02, -5.2); d.receiveShadow = true; g.add(d); tree(g, -6.6, -8.6, 1.25); tree(g, 6.9, -11, 1.5); bar(g, .07, 1, .07, dark, -4.6, .5, -3.8); bar(g, .5, .3, .28, dark, -4.6, 1.1, -3.8, .08); bar(g, .03, .22, .05, lit("#2F7DF5", .9), -4.34, 1.22, -3.64, .01); bar(g, 4.4, .5, .5, leaf, -2.9, .25, -6.6, .18);
    },
    g => { /* 4 support: a calendar with one day marked, and two people talking */
      pad(g, 11.6, 6.4, 0, -8); const t = bar(g, 11.8, .2, 5.4, pale, 0, 3.85, -8.3, .05); for (const x of [-5.5, 5.5]) bar(g, .18, 3.7, 4.4, stone, x, 1.95, -8.4, .03); bar(g, 10.4, .05, .14, warm, 0, 3.72, -7.2, .01);
      bar(g, 5, 2.9, .12, ink, -2.5, 1.95, -10, .05); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) bar(g, .52, .46, .06, r === 2 && c === 3 ? amber : r * 7 + c < 17 ? M("#4E5D70") : dark, -4.4 + c * .63, 2.95 - r * .63, -9.92, .05);
      cyl(g, .95, .08, wood, 2.5, .86, -7.4, "y"); cyl(g, .08, .74, steel, 2.5, .47, -7.4, "y"); person(g, 1.1, -7.6); person(g, 3.9, -7.5); bar(g, .42, .025, .3, blue, 2.6, .92, -7.2, .01); bar(g, .3, .02, .4, pale, 2.1, .91, -7.5, .01); tree(g, 7.4, -9, 1.2);
    },
    g => { /* 5 recovery: the truck, parked and ready */
      pad(g, 15, 5.4, 0, -7.6, .08); truck.children[0].position.set(-3.2, 1.06, 0); truck.position.set(.4, .08, -7); truck.rotation.y = -.16; g.add(truck); for (let i = 0; i < 4; i++) { const x = 6.2 + (i % 2) * .5, z = -4.4 - i * .7; put(g, new T.ConeGeometry(.17, .55, 20), amber, x, .36, z); bar(g, .42, .05, .42, dark, x, .1, z, .02); }
      bar(g, 1.5, 2.3, .1, ink, 7.4, 1.3, -9.4, .05); for (let i = 0; i < 4; i++) { bar(g, .16, .16, .04, i < 3 ? blue : M("#4E5D70"), 6.95, 2.1 - i * .42, -9.33, .03); bar(g, .7, .07, .04, M("#7C8A9B"), 7.5, 2.1 - i * .42, -9.33, .02); }
    },
    g => { /* 6 storage lot: marked bays and an inspection arch */
      for (let i = 0; i < 5; i++) { const l = new T.Mesh(new T.PlaneGeometry(.1, 6), pale); l.rotation.x = -Math.PI / 2; l.position.set(-6.6 + i * 3.1, .02, -8.4); g.add(l); }
      [[-5.05, graphite], [-1.95, white], [1.15, titanium]].forEach(([x, m]) => { const c = copy(m); c.position.set(x, 0, -8.3); c.rotation.y = -Math.PI / 2; g.add(c); });
      for (const x of [3, 5.8]) bar(g, .16, 3, .5, steel, x, 1.5, -6.6, .03); bar(g, 2.96, .18, .5, steel, 4.4, 3.05, -6.6, .04); bar(g, 2.6, .05, .3, warm, 4.4, 2.94, -6.6, .01); for (const x of [3.1, 5.7]) bar(g, .03, 2.6, .3, warm, x, 1.5, -6.6, .01); person(g, 6.9, -6.2); bar(g, .28, .38, .03, blue, 6.9, 1.2, -5.95, .02);
      for (let i = 0; i < 26; i++) bar(g, .05, 2.1, .05, steel, -8 + i * .66, 1.05, -12.2, .01); bar(g, 17, .07, .07, steel, .2, 2.1, -12.2, .01);
    },
    g => { /* 7 resale: a block, a lectern and the sale board */
      pad(g, 13, 7, 0, -8.4, .1); cyl(g, 3.3, .3, stone, -2.3, .2, -8, "y"); put(g, new T.TorusGeometry(3.1, .025, 8, 80), blue, -2.3, .36, -8, Math.PI / 2); const c = copy(white); c.position.set(-2.3, .35, -8); c.rotation.y = .4; g.add(c);
      bar(g, 5.2, 2.9, .16, ink, 3.2, 2.3, -11, .06); [.8, 1.3, 1.05, 1.7, 1.5, 2.1].forEach((h, i) => bar(g, .42, h, .05, i === 5 ? blue : M("#4E5D70"), 1.35 + i * .72, 1.1 + h / 2, -10.9, .04)); bar(g, .8, 1.15, .5, wood, 3.4, .65, -6.8, .05); bar(g, .9, .06, .6, dark, 3.4, 1.25, -6.8, .02); person(g, 3.4, -7.5); for (let i = 0; i < 3; i++) person(g, 5.4 + i * .75, -5.2 - (i % 2) * .7); bar(g, 13, .24, .4, pale, 0, 5, -11, .05); for (const x of [-6.3, 6.3]) bar(g, .2, 5, .3, steel, x, 2.5, -11, .03);
    }
  ];
  const stops = make.map((f, i) => { const g = new T.Group(); f(g); g.position.x = i * GAP; const s = new T.Mesh(new T.BoxGeometry(.75, 1.5, .16), [ink, ink, ink, ink, digit(i + 1), ink]); s.position.set(-4.9, .85, -3.35); s.rotation.y = .12; s.castShadow = true; g.add(s); scene.add(g); return g; });
  /* Light gates between the stops */
  for (let i = -1; i < STOPS; i++) { const g = new T.Group(); bar(g, .26, 5.6, .5, dark, 0, 2.8, -3.6, .05); bar(g, .26, .26, 6.2, dark, 0, 5.5, -.7, .05); bar(g, .12, .04, 5.6, warm, 0, 5.36, -.6, .01); g.position.x = (i + .5) * GAP; scene.add(g); }

  /* ---------- Light ---------- */
  scene.add(new T.HemisphereLight("#C6DAF2", "#6F7E92", .8));
  const sun = new T.DirectionalLight("#FFEBD2", 3.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -16, near: 1, far: 70 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = 5; scene.add(sun, sun.target);

  /* ---------- Driving ---------- */
  let p = still ? first : first - .55, to = first, v = 0, W = 1, H = 1, drag = null, mx = 0, my = 0, sx = 0, sy = 0, shown = -1, view = {};
  const size = () => {
    W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H;
    const tall = W / H < .95, mid = W < 1000; view = { R: tall ? clamp(20.5 / (W / H) ** .55, 25, 34) : mid ? 25 : clamp(27 / (W / H) ** .55, 17, 22), yaw: tall ? 1.02 : 1.12, y: tall ? .1 : .13 };
    camera.setViewOffset(W, H, tall ? -W * .07 : W * .02, -H * (tall ? .065 : W < 1221 ? .12 : .2), W, H); camera.updateProjectionMatrix(); draw(); wake();
  };
  const draw = () => {
    const x = p * GAP, y = view.yaw - sx * .07, e = view.y + sy * .02, lead = clamp(v * .35, -1.2, 1.2);
    car.position.x = x; carWheels.forEach(([w, s]) => w.rotation.z = -s * x / .335); car.rotation.z = clamp(v * -.0025, -.012, .012);
    camera.position.set(x - lead + Math.cos(y) * Math.cos(e) * view.R, 1.2 + Math.sin(e) * view.R, Math.sin(y) * Math.cos(e) * view.R); camera.lookAt(x - lead + .2, 1.15, -1.6);
    sun.position.set(x - 23, 17, 12); sun.target.position.set(x, 0, -5); stops.forEach((g, i) => g.visible = Math.abs(i - p) < 2.6);
    renderer.render(scene, camera);
    const n = clamp(Math.round(p), 0, STOPS - 1); if (n !== shown) { shown = n; onStop(n); } onMove && onMove(clamp(p / (STOPS - 1)));
  };
  let on = true, run = false, last = 0, quiet = 0;
  const frame = now => {
    if (!on || document.hidden) { run = false; return; }
    const dt = last ? clamp((now - last) / 1000, 0, .05) : 0; last = now; /* never negative */
    const before = p; if (dt) { const top = 1.35, want = clamp((to - p) * 2.6, -top, top); let nv = v / GAP; nv += (want - nv) * (1 - Math.exp(-dt * (drag ? 16 : 5.5))); p += nv * dt; v = nv * GAP; }
    if (Math.abs(to - p) < .0004 && Math.abs(v) < .02) { p = to; v = 0; }
    sx += (mx - sx) * (1 - Math.exp(-dt * 3)); sy += (my - sy) * (1 - Math.exp(-dt * 3)); draw();
    quiet = before === p && Math.abs(mx - sx) + Math.abs(my - sy) < .002 ? quiet + 1 : 0; if (quiet > 3) { run = false; return; }
    requestAnimationFrame(frame);
  };
  function wake() { if (!run) { run = true; quiet = 0; last = 0; requestAnimationFrame(frame); } }
  const go = n => { to = clamp(n, 0, STOPS - 1); if (still) { p = to; v = 0; draw(); } wake(); };

  box.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, from: to, at: e.clientX, t: e.timeStamp, s: 0 }; box.setPointerCapture(e.pointerId); box.classList.add("drag"); });
  box.addEventListener("pointermove", e => { if (!drag) return; const d = e.timeStamp - drag.t; if (d > 0) { drag.s = (e.clientX - drag.at) / d; drag.at = e.clientX; drag.t = e.timeStamp; } go(drag.from + (e.clientX - drag.x) / clamp(W * .3, 130, 420)); });
  const drop = () => { if (!drag) return; const s = drag.s; drag = null; box.classList.remove("drag"); go(clamp(Math.round(to + clamp(s * .35, -.4, .4)), 0, STOPS - 1)); };
  box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
  if (!still) box.parentElement.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && !drag) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; wake(); } });

  const el = renderer.domElement; el.setAttribute("aria-hidden", "true"); box.prepend(el);
  el.addEventListener("webglcontextlost", () => { on = false; box.dispatchEvent(new Event("lost3d")); });
  size(); new ResizeObserver(size).observe(box);
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(box);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  return { go, jump(n) { p = to = n; v = 0; draw(); }, at: () => p, info: () => renderer.info.render };
};
