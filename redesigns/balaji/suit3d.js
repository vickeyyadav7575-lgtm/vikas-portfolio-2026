/* The aluminised proximity suit, modelled in code from the catalogue photo, in a dark works hall.
   start(box, opts) returns { setProgress(p), turn(d), dispose() } or throws when WebGL is missing. */
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));

/* Value noise and a few octaves of it. */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm = (x, y, z) => noise(x, y, z) * .6 + noise(x * 2.03, y * 2.03, z * 2.03) * .28 + noise(x * 4.1, y * 4.1, z * 4.1) * .12;

/* Average normals of vertices in the same place, so seams of lathes and tubes do not show. */
function weld(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  n.needsUpdate = true; return g;
}

/* Cloth folds. Real heavy fabric bunches into rings at the joints and hangs in long
   vertical folds below the waist; small noise on top breaks up anything too regular.
   o.rings: [[y, width, strength]] joint bands, o.freq: rings per metre,
   o.drape: vertical fold strength, o.drapeFrom/To: where drape grows, o.cx: centre x for the drape angle. */
function folds(g, amp, o = {}) {
  const { rings = [], freq = 34, base = .25, drape = 0, drapeFrom = 1, drapeTo = .6, cx = 0, lobes = 9, fine = .35, tilt = 0, crease = .8 } = o;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let w = base; for (const [jy, jw, js] of rings) w += js * Math.exp(-(((y - jy) / jw) ** 2));
    const ph = y * freq + fbm(x * 6, y * 3, z * 6) * 3.2 + (x * 1.3 + z) * freq * tilt * (1 + fbm(x * 3 + 5, y * 2, z * 3));
    const ring = Math.sin(ph) * .55 + (Math.pow(1 - Math.abs(Math.sin(ph * .5)), 4) - .2) * crease;
    const ang = Math.atan2(x - cx, z);
    const dr = drape ? drape * smooth(drapeFrom, drapeTo, y) * (Math.sin(ang * lobes + fbm(x * 3, y * 2, z * 3) * 2.4) * .7 + fbm(x * 5, y * 1.2, z * 5) * .5) : 0;
    const d = amp * (w * ring + dr + fine * fbm(x * 22, y * 22, z * 22));
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  g.computeVertexNormals();
  return weld(g);
}

/* Grime: slightly darker and warmer towards the ground and in patches. Read as vertex colours. */
function grime(g, k = 1) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = (smooth(.55, 0, y) * .22 + Math.max(0, fbm(x * 4, y * 4, z * 4)) * .2) * k;
    c[i * 3] = 1 - d * .9; c[i * 3 + 1] = 1 - d; c[i * 3 + 2] = 1 - d * 1.15;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

/* A tube along a curve whose radius changes: sleeves, legs, fingers. */
function limb(points, radii, seg = 40, rings = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p)));
  const n = rings || Math.max(24, points.length * 18), fr = curve.computeFrenetFrames(n, false);
  const pos = [], uv = [], idx = [], len = curve.getLength();
  const r = t => { const k = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(k)); return mix(radii[i], radii[i + 1], ease(k - i)); };
  for (let i = 0; i <= n; i++) {
    const t = i / n, P = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], R = r(t);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(P.x + R * (c * N.x + s * B.x), P.y + R * (c * N.y + s * B.y), P.z + R * (c * N.z + s * B.z));
      uv.push(j / seg * 1.4, t * len * 3);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/* A lathe with denser rows, so folds have vertices to live on. */
function lathe(pts, seg = 96, z = 1, phi = Math.PI, len = Math.PI * 2, rows = 4) {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(curve.getSpacedPoints(pts.length * rows), seg, phi, len);
  g.scale(1, 1, z); return g;
}
/* A thin raised seam following a list of points. */
const seam = (pts, r = .0045) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), Math.max(16, pts.length * 8), r, 6, false);

/* The aluminised face: fine woven texture plus crinkles, as a normal map, and patchy wear as a roughness map. */
function fabricMaps() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const x = c.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, S, S);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const cx = rnd() * S, cy = rnd() * S, a = (rnd() - .5) * 1.2 + (rnd() < .65 ? Math.PI / 2 : 0), L = 14 + rnd() * 80;
    x.strokeStyle = `rgba(${rnd() < .5 ? "255,255,255" : "0,0,0"},${.12 + rnd() * .3})`; x.lineWidth = .8 + rnd() * 3.2;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.moveTo(cx + dx - Math.cos(a) * L, cy + dy - Math.sin(a) * L); x.quadraticCurveTo(cx + dx + (rnd() - .5) * 24, cy + dy + (rnd() - .5) * 24, cx + dx + Math.cos(a) * L, cy + dy + Math.sin(a) * L); x.stroke(); }
  }
  x.filter = "blur(1.2px)"; x.drawImage(c, 0, 0); x.filter = "none";
  const h = x.getImageData(0, 0, S, S), o = x.createImageData(S, S);
  const H = (i, j) => { i = (i + S) % S; j = (j + S) % S; const weave = ((i >> 1) + (j >> 1)) % 2 ? .018 : -.018; return h.data[(j * S + i) * 4] / 255 + weave; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = (H(i + 1, j) - H(i - 1, j)) * 2.6, dy = (H(i, j + 1) - H(i, j - 1)) * 2.6, l = Math.hypot(dx, dy, 1), k = (j * S + i) * 4;
    o.data[k] = (-dx / l * .5 + .5) * 255; o.data[k + 1] = (dy / l * .5 + .5) * 255; o.data[k + 2] = (1 / l * .5 + .5) * 255; o.data[k + 3] = 255;
  }
  x.putImageData(o, 0, 0);
  const normal = new THREE.CanvasTexture(c); normal.wrapS = normal.wrapT = THREE.RepeatWrapping; normal.colorSpace = THREE.NoColorSpace; normal.anisotropy = 8;

  const r = document.createElement("canvas"); r.width = r.height = 256; const rx = r.getContext("2d"), im = rx.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const u = i / 256, v = j / 256, w = (s) => noise(Math.cos(u * 6.283) * s + 9, Math.sin(u * 6.283) * s, Math.cos(v * 6.283) * s + Math.sin(v * 6.283) * s * .7);
    const val = clamp(.42 + w(2.2) * .22 + w(7) * .1 + (hash(i, j, 3) - .5) * .05, .16, .75) * 255, k = (j * 256 + i) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = val; im.data[k + 3] = 255;
  }
  rx.putImageData(im, 0, 0);
  const rough = new THREE.CanvasTexture(r); rough.wrapS = rough.wrapT = THREE.RepeatWrapping; rough.colorSpace = THREE.NoColorSpace;
  return { normal, rough };
}
function visorTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#f3d08a"); g.addColorStop(.38, "#c08a35"); g.addColorStop(.62, "#6e4614"); g.addColorStop(1, "#2a1806");
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.globalCompositeOperation = "lighter"; const h = x.createLinearGradient(60, 0, 130, 128); h.addColorStop(0, "rgba(255,240,200,0)"); h.addColorStop(.5, "rgba(255,240,200,.45)"); h.addColorStop(1, "rgba(255,240,200,0)");
  x.fillStyle = h; x.beginPath(); x.moveTo(70, 0); x.lineTo(110, 0); x.lineTo(80, 128); x.lineTo(40, 128); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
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

/* The suit. Feet at y = 0, about 1.9 tall, facing +z. Shapes follow the catalogue photo:
   a hood with a wide gold visor and a shoulder bib, a long coat closed with a front flap and hooks,
   loose trousers over boot covers, and five-finger gauntlet gloves. */
function buildSuit(m) {
  const suit = new THREE.Group();
  const add = (g, mat, name) => { const o = new THREE.Mesh(g, mat); o.name = name || ""; o.castShadow = o.receiveShadow = true; suit.add(o); return o; };
  const cloth = (g, k = 1) => grime(g, k);

  // Coat: elliptical, flared hem, long drape folds from the waist down and bunching at the waist.
  const Z = .7;
  const body = [[.0, .58], [.272, .58], [.284, .62], [.276, .74], [.258, .88], [.24, 1.0], [.243, 1.12], [.254, 1.24], [.246, 1.33], [.2, 1.41], [.12, 1.46], [.05, 1.48], [0, 1.485]];
  add(cloth(folds(lathe(body, 120, Z), .0095, { rings: [[1.0, .06, .6]], freq: 40, base: .1, drape: 1.2, drapeFrom: 1.02, drapeTo: .7, lobes: 8 })), m.foil, "coat");
  const rAt = y => { for (let i = 1; i < body.length; i++) if (y <= body[i][1]) { const [r0, y0] = body[i - 1], [r1, y1] = body[i]; return mix(r0, r1, (y - y0) / (y1 - y0)); } return .2; };
  const onCoat = (a, y, out = .004) => [Math.sin(a) * (rAt(y) + out), y, Math.cos(a) * (rAt(y) + out) * Z];
  // Front storm flap, slightly off centre like a real overlap, with snap hooks.
  const flap = body.filter(([, y]) => y >= .59 && y <= 1.38).map(([r, y]) => [r + .014, y]);
  add(cloth(folds(lathe(flap, 10, Z, -.2, .3), .006, { freq: 48, base: .3 })), m.foil, "flap");
  for (const a of [-.2, .1]) add(seam([...Array(9)].map((_, i) => onCoat(a, .6 + i * .095, .016)), .0035), m.seam);
  for (const y of [.72, .88, 1.04, 1.2]) {
    const [x, , z] = onCoat(-.03, y, .03);
    const plate = add(new THREE.BoxGeometry(.036, .016, .008), m.steel); plate.position.set(x, y, z);
    const hook = add(new THREE.TorusGeometry(.011, .0032, 8, 18, Math.PI * 1.4), m.steel); hook.position.set(x - .02, y, z + .004); hook.rotation.z = Math.PI * .8;
  }
  // Side seams, waist seam and hem binding.
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) add(seam([...Array(9)].map((_, i) => onCoat(a, .6 + i * .093)), .004), m.seam);
  add(seam([...Array(49)].map((_, i) => onCoat(-Math.PI + i / 48 * Math.PI * 2, .995, .006)), .004), m.seam);
  add(seam([...Array(49)].map((_, i) => onCoat(-Math.PI + i / 48 * Math.PI * 2, .585, .012)), .008), m.seam);

  // Trousers: loose, bunching at the knee and above the boot.
  for (const s of [-1, 1]) {
    add(cloth(folds(limb([[s * .102, .84, 0], [s * .11, .62, .012], [s * .118, .44, .006], [s * .122, .3, -.004], [s * .124, .26, -.004]], [.116, .112, .108, .104, .112], 44), .0075, { rings: [[.5, .08, .9], [.3, .06, 1]], freq: 40, base: .12, fine: .55, tilt: .9, crease: .45, drape: .5, drapeFrom: .9, drapeTo: .5, lobes: 5, cx: s * .12 })), m.foil, "leg");
    // Boot cover over a dark rubber boot.
    add(cloth(folds(limb([[s * .124, .3, -.006], [s * .125, .18, 0], [s * .126, .09, .004]], [.1, .097, .096], 40), .008, { rings: [[.2, .05, .8]], freq: 60, base: .25 }), 1.3), m.foil, "boot");
    const foot = add(cloth(folds(limb([[s * .126, .088, -.085], [s * .127, .085, .01], [s * .128, .066, .12], [s * .128, .05, .172], [s * .128, .046, .19]], [.078, .086, .074, .05, .001], 36), .006, { freq: 70, base: .3 }), 1.4), m.foil);
    foot.scale.y = .86;
    const sole = add(new THREE.CapsuleGeometry(.074, .2, 6, 24), m.rubber); sole.rotation.x = Math.PI / 2; sole.scale.set(1.04, 1, .26); sole.position.set(s * .128, .018, .05);
    const heel = add(new THREE.BoxGeometry(.13, .03, .07), m.rubber); heel.position.set(s * .128, .015, -.07);
  }

  // Sleeves: bunching at elbow and wrist.
  for (const s of [-1, 1]) {
    add(cloth(folds(limb([[s * .2, 1.37, -.012], [s * .3, 1.25, 0], [s * .325, 1.07, .028], [s * .328, .92, .07], [s * .326, .85, .086]], [.098, .102, .094, .09, .09], 44), .008, { rings: [[1.07, .07, 1], [.88, .06, .8]], freq: 40, base: .1, fine: .55, tilt: .9, crease: .45 })), m.foil, "arm");
    // Gauntlet glove with a bound edge.
    add(cloth(folds(limb([[s * .326, .87, .082], [s * .328, .8, .1], [s * .329, .745, .112]], [.1, .085, .068], 40), .007, { freq: 60, base: .35 })), m.foil, "glove");
    // Palm: flattened, thumb side forward.
    const palm = limb([[s * .329, .752, .114], [s * .33, .71, .118], [s * .33, .67, .118], [s * .33, .655, .117]], [.05, .056, .054, .05], 32);
    { const p = palm.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, s * .33 + (p.getX(i) - s * .33) * .5); }
    add(cloth(folds(palm, .004, { freq: 80, base: .4 })), m.foil, "hand");
    // Four fingers, gently curled, and a thumb.
    [.086, .106, .126, .146].forEach((z, k) => {
      const L = [.07, .082, .078, .064][k];
      add(cloth(folds(limb([[s * .33, .665, z], [s * .329, .665 - L * .55, z + .008], [s * .325, .665 - L, z + .022], [s * .323, .665 - L - .008, z + .028]], [.0155, .0145, .013, .002], 16, 22), .002, { freq: 120, base: .4 })), m.foil);
    });
    add(cloth(folds(limb([[s * (.33 - .012), .73, .158], [s * .322, .7, .178], [s * .318, .668, .19], [s * .317, .66, .192]], [.018, .016, .014, .002], 16, 22), .002, { freq: 120 })), m.foil);
  }

  // Hood: crown, face and a wide bib over the shoulders, with long drape folds in the bib.
  const hood = [[.0, 1.905], [.09, 1.895], [.16, 1.86], [.206, 1.79], [.221, 1.69], [.222, 1.58], [.229, 1.51], [.266, 1.455], [.322, 1.41], [.356, 1.35], [.364, 1.27], [.356, 1.2], [.342, 1.175]];
  const hg = lathe(hood.slice().reverse(), 128, .8, Math.PI, Math.PI * 2, 6);
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i); if (y < 1.47) { const k = (1.47 - y) / .3; p.setZ(i, z * (1 - .25 * k * (Math.abs(x) > .2 ? 1 : .2))); if (Math.abs(z) < .2 && z > 0) p.setY(i, y - k * .04); } } }
  add(cloth(folds(hg, .0085, { freq: 30, base: .14, drape: 1.3, drapeFrom: 1.46, drapeTo: 1.24, lobes: 11 })), m.foil, "hood");
  // Crown seam and bib binding.
  add(seam([...Array(25)].map((_, i) => { const a = -1.05 + i / 24 * 2.1 + Math.PI / 2; const R = .222 + .004; return [0, 1.69 + Math.sin(a) * .2 * (a > 0 ? 1 : 1), Math.cos(a) * R * .8]; }).filter(p => p[1] > 1.6), .004), m.seam);
  // Visor: dark rubber frame with screws, a dark cavity behind, and gold glass in front.
  const frame = add(new THREE.CylinderGeometry(.236, .236, .19, 64, 1, true, -.7, 1.4), m.rim); frame.scale.z = .82; frame.position.y = 1.635;
  const cavity = add(new THREE.CylinderGeometry(.222, .222, .15, 48, 1, true, -.6, 1.2), m.cavity); cavity.scale.z = .8; cavity.position.y = 1.635;
  const glass = add(new THREE.CylinderGeometry(.24, .24, .148, 64, 1, true, -.6, 1.2), m.visor); glass.scale.z = .82; glass.position.y = 1.635; glass.castShadow = false;
  for (const [a, y] of [[-.64, 1.72], [0, 1.722], [.64, 1.72], [-.64, 1.55], [0, 1.548], [.64, 1.55]]) { const b = add(new THREE.SphereGeometry(.0065, 10, 8), m.steel); b.position.set(Math.sin(a) * .244, y, Math.cos(a) * .244 * .82); }
  return suit;
}

export function start(box, opts = {}) {
  const { onReady, reduced = false } = opts;
  const probe = document.createElement("canvas");
  if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) throw new Error("no webgl");

  const small = innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene(), bg = new THREE.Color("#080A0D");
  scene.background = bg; scene.fog = new THREE.FogExp2(bg, .075);
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 60);

  /* Reflections come from a small dark studio: a narrow orange strip on the left, a large soft box above,
     a cool rim on the right and a warm floor bounce. Foil is mostly reflection, so this sets its look. */
  const pm = new THREE.PMREMGenerator(renderer), studio = new THREE.Scene();
  const panel = (w, h, col, k, p, look) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); mesh.position.copy(p); mesh.lookAt(look || V(0, 1, 0)); studio.add(mesh); };
  studio.background = new THREE.Color("#0e1114");
  panel(.6, 9, "#ff6a2a", 3.4, V(-4.5, 1.5, 1.2));
  panel(6, 2.4, "#eef2f6", 3.2, V(0, 6, 0.8));
  panel(2.4, 4.4, "#dfe5eb", 1.4, V(3.4, 2.2, 3.4));
  panel(1.4, 3, "#ffffff", 2.2, V(-1.6, 2.6, 4.2));
  panel(.5, 7, "#b8cadb", 3, V(4.2, 1.5, -2.5));
  panel(4, 4, "#30353c", 1, V(-3, 1.5, -4));
  panel(14, 14, "#2c2520", .8, V(0, -3, 0));
  const env = pm.fromScene(studio, .02).texture; scene.environment = env;

  const maps = fabricMaps(); maps.normal.repeat.set(4, 4); maps.rough.repeat.set(1, 1);
  const m = {
    foil: new THREE.MeshPhysicalMaterial({ color: "#d4d9df", metalness: .96, roughness: 1, roughnessMap: maps.rough, normalMap: maps.normal, normalScale: new THREE.Vector2(.7, .7), vertexColors: true, clearcoat: .12, clearcoatRoughness: .5 }),
    seam: new THREE.MeshStandardMaterial({ color: "#8b929a", metalness: .85, roughness: .45 }),
    steel: new THREE.MeshStandardMaterial({ color: "#5c6269", metalness: 1, roughness: .32 }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#c99a45", metalness: .75, roughness: .08, envMapIntensity: 1.3, emissive: "#ffffff", emissiveIntensity: .42, emissiveMap: visorTex(), clearcoat: 1, clearcoatRoughness: .04 }),
    cavity: new THREE.MeshStandardMaterial({ color: "#050506", roughness: .9, side: THREE.BackSide }),
    rim: new THREE.MeshStandardMaterial({ color: "#121417", metalness: .2, roughness: .62, side: THREE.DoubleSide }),
    rubber: new THREE.MeshStandardMaterial({ color: "#111315", metalness: 0, roughness: .8 })
  };
  const suit = buildSuit(m); scene.add(suit);

  // The hall: floor, columns, a catwalk and a narrow beam of orange light.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: "#0c0e11", metalness: .5, roughness: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), new THREE.MeshBasicMaterial({ map: soft("rgba(0,0,0,.7)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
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

  // Lights. A soft white top light casts the shadows that show the folds; the orange key adds the fire side.
  const top = new THREE.SpotLight("#f4f1ec", 46, 12, .42, .9, 1.4); top.position.set(1.1, 5.2, 2.6); top.target.position.set(0, .95, 0);
  top.castShadow = true; top.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); top.shadow.bias = -.0004; top.shadow.normalBias = .012; top.shadow.radius = 4; top.shadow.camera.near = 2; top.shadow.camera.far = 9;
  scene.add(top, top.target);
  const key = new THREE.SpotLight("#ff7a3c", 30, 14, .4, .8, 1.6); key.position.set(-2.8, 2.6, 2.0); key.target.position.set(0, 1.1, 0);
  key.castShadow = !small; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = 6;
  scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight("#bcd0e4", 1.6); rimL.position.set(2.5, 3, -3); scene.add(rimL);
  scene.add(new THREE.HemisphereLight("#4a4f57", "#140c08", .45));

  // Embers and a little smoke.
  const N = small ? 70 : 150, eg = new THREE.BufferGeometry(), ep = new Float32Array(N * 3), sp = new Float32Array(N);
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
    { id: "visor", p: V(0, 1.64, .205) }, { id: "shell", p: V(.12, 1.16, .17) },
    { id: "glove", p: V(.33, .63, .16) }, { id: "boot", p: V(-.13, .14, .14) }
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
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.normalMap && x.normalMap.dispose(); x.roughnessMap && x.roughnessMap.dispose(); x.dispose(); }); });
      env.dispose(); pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    }
  };
}
