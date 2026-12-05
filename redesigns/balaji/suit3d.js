/* The aluminised proximity suit, modelled in code from the catalogue photo, in a dark works hall.
   start(box, opts) returns { setProgress(p), dispose() } or throws when WebGL is missing. */
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

/* Small value noise, used to crumple the cloth. */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
/* Push vertices along their normals: soft folds plus sharper creases, which is what makes foil cloth read as cloth. */
function crumple(g, amp, f = 9, stretch = [1, 2.2, 1]) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * f * stretch[0], y = p.getY(i) * f * stretch[1], z = p.getZ(i) * f * stretch[2];
    const d = noise(x, y, z) * .65 + (1 - Math.abs(noise(x * 2.1 + 7, y * 2.3, z * 2.1))) * .5 - .25;
    p.setXYZ(i, p.getX(i) + n.getX(i) * d * amp, p.getY(i) + n.getY(i) * d * amp, p.getZ(i) + n.getZ(i) * d * amp);
  }
  g.computeVertexNormals();
  return weld(g);
}
/* Average the normals of vertices that share a place, so the seam of a lathe or tube does not show. */
function weld(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  n.needsUpdate = true; return g;
}

/* A tube along a curve whose radius changes, closed at both ends: sleeves, legs, gloves. */
function limb(points, radii, seg = 28, rings = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p)));
  const n = rings || Math.max(16, points.length * 10), fr = curve.computeFrenetFrames(n, false);
  const pos = [], uv = [], idx = [], len = curve.getLength();
  const r = t => { const k = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(k)); return mix(radii[i], radii[i + 1], ease(k - i)); };
  for (let i = 0; i <= n; i++) {
    const t = i / n, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], R = r(t);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(P.x + R * (c * N.x + s * B.x), P.y + R * (c * N.y + s * B.y), P.z + R * (c * N.z + s * B.z));
      uv.push(j / seg, t * len * 2);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const lathe = (pts, seg = 64, z = 1, phi = Math.PI, len = Math.PI * 2) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phi, len); g.scale(1, 1, z); return g; };

/* Fine crinkle of the aluminised face, drawn once as a normal map. */
function crinkle() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, S, S);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const cx = rnd() * S, cy = rnd() * S, a = (rnd() - .5) * 1.1 + (rnd() < .7 ? Math.PI / 2 : 0), L = 20 + rnd() * 90;
    const g = x.createLinearGradient(cx, cy, cx + Math.cos(a + Math.PI / 2) * 6, cy + Math.sin(a + Math.PI / 2) * 6);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, `rgba(${rnd() < .5 ? "255,255,255" : "0,0,0"},${.25 + rnd() * .35})`); g.addColorStop(1, "rgba(255,255,255,0)");
    x.strokeStyle = g; x.lineWidth = 1 + rnd() * 5;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.moveTo(cx + dx - Math.cos(a) * L, cy + dy - Math.sin(a) * L); x.quadraticCurveTo(cx + dx + (rnd() - .5) * 20, cy + dy + (rnd() - .5) * 20, cx + dx + Math.cos(a) * L, cy + dy + Math.sin(a) * L); x.stroke(); }
  }
  x.filter = "blur(1.4px)"; x.drawImage(c, 0, 0); x.filter = "none";
  const h = x.getImageData(0, 0, S, S), o = x.createImageData(S, S), H = (i, j) => h.data[(((j + S) % S) * S + ((i + S) % S)) * 4] / 255;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = (H(i + 1, j) - H(i - 1, j)) * 2.2, dy = (H(i, j + 1) - H(i, j - 1)) * 2.2, l = Math.hypot(dx, dy, 1), k = (j * S + i) * 4;
    o.data[k] = (-dx / l * .5 + .5) * 255; o.data[k + 1] = (dy / l * .5 + .5) * 255; o.data[k + 2] = (1 / l * .5 + .5) * 255; o.data[k + 3] = 255;
  }
  x.putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return t;
}
function soft(inner, outer, S = 128) {
  const c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function smokeTex() {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  for (let i = 0; i < 26; i++) { const r = 30 + Math.random() * 70, cx = S / 2 + (Math.random() - .5) * 110, cy = S / 2 + (Math.random() - .5) * 80, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* The suit. Feet at y = 0, about 1.86 tall, facing +z. Shapes follow the catalogue photo:
   a hood with a wide visor and a shoulder bib, a long coat with a front flap, loose trousers, gauntlet gloves and boot covers. */
function buildSuit(mat) {
  const { foil, coat, visor, rim, dark } = mat, suit = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name || ""; suit.add(o); return o; };

  // Coat body: elliptical, longer at the back, flared hem.
  const body = [[.0, .6], [.262, .6], [.272, .64], [.262, .78], [.246, .92], [.232, 1.02], [.236, 1.14], [.246, 1.26], [.236, 1.34], [.19, 1.41], [.12, 1.46], [.06, 1.48], [0, 1.49]];
  add(crumple(lathe(body, 72, .66), .02, 7, [2.2, .9, 2.2]), coat, "coat");
  const rAt = y => { for (let i = 1; i < body.length; i++) if (y <= body[i][1]) { const [r0, y0] = body[i - 1], [r1, y1] = body[i]; return mix(r0, r1, (y - y0) / (y1 - y0)); } return .2; };
  // Front storm flap with fasteners.
  const flap = body.filter(([, y]) => y >= .61 && y <= 1.36).map(([r, y]) => [r + .012, y]);
  add(crumple(lathe(flap, 6, .66, -.17, .34), .006, 12), coat, "flap");
  for (const y of [.74, .9, 1.06, 1.22]) { const b = add(new THREE.BoxGeometry(.05, .022, .02), dark); b.position.set(0, y, rAt(y) * .66 + .022); }
  // Waist seam to break the long coat.
  const seam = add(new THREE.TorusGeometry(1, .007, 6, 72), dark); seam.scale.set(.236, .236 * .66, 1); seam.rotation.x = Math.PI / 2; seam.position.y = 1.0; seam.scale.z = 1;

  // Trousers.
  for (const s of [-1, 1]) {
    add(crumple(limb([[s * .1, .82, 0], [s * .11, .6, .01], [s * .118, .42, .0], [s * .12, .3, -.005]], [.112, .108, .1, .096], 30), .013, 10, [1, 3, 1]), foil, "leg");
    // Boot cover: shaft and foot, sole in dark rubber.
    add(crumple(limb([[s * .12, .36, -.005], [s * .122, .2, 0], [s * .124, .1, .005]], [.098, .094, .092], 30), .008, 12), foil, "boot");
    const foot = add(crumple(limb([[s * .124, .085, -.075], [s * .126, .08, .02], [s * .128, .06, .13], [s * .128, .045, .175]], [.075, .083, .07, .045, .001], 28), .006, 14), foil);
    foot.scale.y = .85;
    const sole = add(new THREE.CapsuleGeometry(.07, .2, 4, 16), dark); sole.rotation.x = Math.PI / 2; sole.scale.set(1.05, 1, .3); sole.position.set(s * .127, .016, .045);
  }

  // Arms, cuffs and gauntlet gloves.
  for (const s of [-1, 1]) {
    add(crumple(limb([[s * .2, 1.37, -.01], [s * .29, 1.25, 0], [s * .315, 1.06, .03], [s * .32, .9, .07], [s * .318, .84, .085]], [.095, .098, .09, .086, .086], 30), .014, 9, [1, 2.4, 1]), foil, "arm");
    add(crumple(limb([[s * .318, .86, .08], [s * .322, .78, .1], [s * .324, .72, .112]], [.094, .082, .068], 28), .008, 13), foil, "glove");
    const hand = add(crumple(limb([[s * .324, .735, .112], [s * .326, .68, .118], [s * .327, .62, .118], [s * .325, .575, .112], [s * .324, .56, .11]], [.055, .06, .056, .045, .001], 24), .005, 16), foil, "hand");
    hand.scale.set(.75, 1, 1.15); hand.position.x = s * .324 * .25;
    add(crumple(limb([[s * .3, .7, .14], [s * .29, .65, .165], [s * .29, .62, .17]], [.024, .021, .001], 16), .003, 20), foil);
  }

  // Hood: crown, face, and a wide bib that falls over the shoulders.
  const hood = [[.0, 1.9], [.09, 1.89], [.16, 1.855], [.205, 1.785], [.219, 1.69], [.219, 1.58], [.226, 1.51], [.262, 1.455], [.318, 1.41], [.352, 1.35], [.36, 1.27], [.35, 1.2], [.335, 1.18]];
  const hg = lathe(hood.slice().reverse(), 84, .8);
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i); if (y < 1.47) { const k = (1.47 - y) / .29; p.setZ(i, z * (1 - .25 * k * (Math.abs(x) > .2 ? 1 : .2))); if (Math.abs(z) < .2 && z > 0) p.setY(i, y - k * .04); } } }
  add(crumple(hg, .02, 7, [1.2, 1.8, 1.2]), foil, "hood");
  // Visor: gold glass in a dark frame, curved with the hood.
  const frame = add(new THREE.CylinderGeometry(.232, .232, .175, 48, 1, true, -.66, 1.32), rim); frame.scale.z = .82; frame.position.y = 1.635;
  const glass = add(new THREE.CylinderGeometry(.236, .236, .145, 48, 1, true, -.6, 1.2), visor); glass.scale.z = .82; glass.position.y = 1.635;
  suit.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return suit;
}

export function start(box, opts = {}) {
  const { onReady, reduced = false } = opts;
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) throw new Error("no webgl");

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene(), bg = new THREE.Color("#080A0D");
  scene.background = bg; scene.fog = new THREE.FogExp2(bg, .075);
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 60);

  /* Reflections come from a small dark studio: a narrow orange strip on the left, a cool soft box above and a rim on the right. */
  const pm = new THREE.PMREMGenerator(renderer), studio = new THREE.Scene();
    const panel = (w, h, col, k, p, look) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.copy(p); m.lookAt(look || V(0, 1, 0)); studio.add(m); };
  studio.background = new THREE.Color("#121519");
  panel(.7, 9, "#ff6a2a", 3.2, V(-4.5, 1.5, 1.2));
  panel(7, 3, "#e8edf2", 2.6, V(0, 6, 0.5));
  panel(3.2, 5, "#dfe5eb", 1.1, V(3.6, 2, 3.6));
  panel(.6, 7, "#b8cadb", 3, V(4.2, 1.5, -2.5));
  panel(4, 4, "#3a3f46", 1, V(-3, 1.5, -4));
  panel(14, 14, "#2a2622", .9, V(0, -3, 0));
  const env = pm.fromScene(studio, .035).texture; scene.environment = env;

  const normalMap = crinkle(); normalMap.repeat.set(3, 3);
  const mats = {
    foil: new THREE.MeshPhysicalMaterial({ color: "#d7dce2", metalness: 1, roughness: .3, normalMap, normalScale: new THREE.Vector2(.55, .55), clearcoat: .35, clearcoatRoughness: .4 }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#c9963c", metalness: 1, roughness: .1, envMapIntensity: 1.4, emissive: "#4a2e0a", clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }),
    rim: new THREE.MeshStandardMaterial({ color: "#14171b", metalness: .3, roughness: .5, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: "#16191d", metalness: .2, roughness: .65 })
  };
  mats.coat = mats.foil;
  const suit = buildSuit(mats); scene.add(suit);

  // The hall: floor, columns, a catwalk and a narrow beam of orange light.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: "#0b0d10", metalness: .55, roughness: .5 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ map: soft("rgba(0,0,0,.85)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; scene.add(shadow);
  const steel = new THREE.MeshStandardMaterial({ color: "#14181d", metalness: .6, roughness: .55 });
  for (const [x, z] of [[-3.2, -3.5], [-1.2, -5.2], [1.4, -4.6], [3.6, -3.2], [-5, -1.6], [5.4, -1.2]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.32, 7, .32), steel); c.position.set(x, 3.5, z); scene.add(c); }
  const walk = new THREE.Mesh(new THREE.BoxGeometry(12, .18, .9), steel); walk.position.set(0, 3.3, -4.3); scene.add(walk);
  for (let i = 0; i < 24; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .03), steel); r.position.set(-6 + i * .5, 3.65, -3.88); scene.add(r); }
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { k: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying vec2 v; uniform float k; void main(){ float a = smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x); a *= smoothstep(0.,.35,v.y)*mix(.35,1.,v.y); gl_FragColor = vec4(vec3(1.,.42,.18)*a*.16*k, 1.); }"
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 7.5), beamMat); beam.position.set(-1.7, 3.2, -1.6); beam.rotation.z = -.32; scene.add(beam);

  // Lights for highlights on the foil.
  const key = new THREE.SpotLight("#ff7a3c", 28, 14, .38, .7, 1.6); key.position.set(-2.6, 3.2, 2.2); key.target.position.set(0, 1.1, 0); scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight("#bcd0e4", 1.4); rimL.position.set(2.5, 3, -3); scene.add(rimL);
  const fill = new THREE.DirectionalLight("#ffffff", .9); fill.position.set(1.5, 2, 4); scene.add(fill);
  scene.add(new THREE.HemisphereLight("#4a4f57", "#140c08", .5));

  // Embers and a little smoke.
  const N = innerWidth < 700 ? 70 : 150, eg = new THREE.BufferGeometry(), ep = new Float32Array(N * 3), sp = new Float32Array(N);
  for (let i = 0; i < N; i++) { ep[i * 3] = (Math.random() - .5) * 7; ep[i * 3 + 1] = Math.random() * 4; ep[i * 3 + 2] = -3.5 + Math.random() * 4.5; sp[i] = .12 + Math.random() * .3; }
  eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: soft("rgba(255,190,120,1)", "rgba(255,100,45,0)", 64), color: "#ff8a3d", size: .045, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(embers);
  const st = smokeTex(), smoke = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: "#9aa1a9", transparent: true, opacity: .07 + Math.random() * .06, depthWrite: false })); s.position.set((Math.random() - .5) * 6, .4 + Math.random() * 1.6, -2.5 + Math.random() * 2); s.scale.setScalar(2.5 + Math.random() * 2.5); s.userData.v = (Math.random() - .5) * .05; scene.add(s); smoke.push(s); }

  /* Camera stops for the scroll story. ox moves the suit sideways on screen (share of width). */
  const K = [
    { p: 0, dist: 5.6, ty: .98, yaw: .3, pitch: .05, ox: -.2 },
    { p: .25, dist: 3.9, ty: 1.02, yaw: .06, pitch: .04, ox: -.2 },
    { p: .5, dist: 4.2, ty: 1.0, yaw: -1.35, pitch: .07, ox: -.21 },
    { p: .78, dist: 1.3, ty: 1.48, yaw: .42, pitch: .02, ox: -.17 },
    { p: 1, dist: 1.05, ty: 1.5, yaw: .55, pitch: .0, ox: -.17 }
  ];
  const at = p => { let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++; const a = K[i], b = K[i + 1], t = ease(clamp((p - a.p) / (b.p - a.p), 0, 1)); const o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };

  let W = 1, H = 1, narrow = false, goal = 0, prog = 0, spin = 0, spinV = 0, mx = 0, my = 0, sx = 0, sy = 0, visible = true, raf = 0, last = 0, ready = false;
  const anchors = [
    { id: "visor", p: V(0, 1.64, .22) }, { id: "shell", p: V(.12, 1.16, .17) },
    { id: "glove", p: V(.33, .66, .17) }, { id: "boot", p: V(-.13, .14, .14) }
  ];
  const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();

  function size() {
    W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
    narrow = W / H < 1.05;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); draw();
  }
  function draw() {
    const v = at(prog), far = narrow ? clamp(1.25 / (W / H), 1.15, 2.1) : 1;
    const dist = v.dist * (narrow ? mix(far, 1.15, clamp((prog - .5) / .3, 0, 1)) : 1), yaw = v.yaw + sx * .1, pitch = v.pitch + sy * .04;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, v.ty + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, v.ty, 0);
    const ox = narrow ? 0 : v.ox, oy = narrow ? -H * mix(.2, .04, clamp(prog / .25, 0, 1)) : 0;
    camera.setViewOffset(W, H, ox * W, oy, W, H);
    suit.rotation.y = spin;
    renderer.render(scene, camera);
    // Hotspots follow the suit and hide when they face away.
    camera.getWorldDirection(camDir);
    for (const a of anchors) {
      tmp.copy(a.p).applyAxisAngle(V(0, 1, 0), spin);
      const facing = V(tmp.x, 0, tmp.z).normalize().dot(camDir) < -.15;
      tmp.project(camera);
      a.x = (tmp.x * .5 + .5) * W; a.y = (-tmp.y * .5 + .5) * H; a.on = facing && tmp.z < 1;
    }
    opts.onFrame && opts.onFrame(anchors, prog);
  }
  function loop(t) {
    raf = 0; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    const k = reduced ? 1 : 1 - Math.pow(.0008, dt);
    prog += (goal - prog) * k;
    if (!dragging) { spinV *= Math.pow(.04, dt); spin += spinV * dt; if (!reduced && prog < .02) spin += Math.sin(t / 4200) * .0006; }
    sx += (mx - sx) * (reduced ? 1 : 1 - Math.pow(.02, dt)); sy += (my - sy) * (reduced ? 1 : 1 - Math.pow(.02, dt));
    if (!reduced) {
      const a = eg.attributes.position;
      for (let i = 0; i < N; i++) { let y = a.getY(i) + sp[i] * dt; if (y > 4) y = 0; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t / 900 + i) * .0015); }
      a.needsUpdate = true;
      for (const s of smoke) { s.position.x += s.userData.v * dt; if (Math.abs(s.position.x) > 4) s.userData.v *= -1; s.material.rotation += s.userData.v * dt * .2; }
      beamMat.uniforms.k.value = .85 + Math.sin(t / 700) * .08 + Math.sin(t / 230) * .04;
    }
    draw();
    if (!ready) { ready = true; onReady && onReady(); }
    if (visible) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(loop); } };

  // Drag to turn the suit. Horizontal only, so a vertical swipe still scrolls the page.
  let dragging = false, px = 0, lastX = 0, lastT = 0;
  const surface = box;
  const down = e => { if (e.button > 0 || e.target.closest("a,button")) return; dragging = true; px = lastX = e.clientX; lastT = performance.now(); spinV = 0; surface.classList.add("grab"); };
  const move = e => {
    if (dragging) { const d = e.clientX - lastX, now = performance.now(); spin += d * .009; spinV = d * .009 / Math.max(.008, (now - lastT) / 1000); lastX = e.clientX; lastT = now; wake(); opts.onDrag && opts.onDrag(); }
    else if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; wake(); }
  };
  const up = () => { if (!dragging) return; dragging = false; surface.classList.remove("grab"); if (reduced) spinV = 0; };
  surface.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  const ro = new ResizeObserver(size); ro.observe(box);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } });
  io.observe(box);
  size(); wake();

  return {
    setProgress(p) { goal = clamp(p, 0, 1); if (reduced) prog = goal; wake(); },
    turn(d) { spinV = 0; spin += d; wake(); },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      surface.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.normalMap && x.normalMap.dispose(); x.dispose(); }); });
      env.dispose(); pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    }
  };
}
