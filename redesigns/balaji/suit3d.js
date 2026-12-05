/* The aluminised proximity suit in a dark works hall, with a person inside it.
   Hover (or tap) the suit and it dissolves piece by piece, visor first, to show the person who wears it.
   Real GLB models listed in models/models.json replace the stand-ins built here in code.
   start(box, opts) returns { setProgress, turn, reveal, toggle, models, dispose } or throws when WebGL is missing. */
import * as THREE from "three";
import { gsap } from "gsap";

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
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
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
  let P = "jacket";
  const add = (g, mat, name) => { const o = new THREE.Mesh(g, mat); o.name = name || ""; o.userData.part = P; o.castShadow = o.receiveShadow = true; suit.add(o); return o; };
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
    P = "trousers";
    add(cloth(folds(limb([[s * .102, .84, 0], [s * .11, .62, .012], [s * .118, .44, .006], [s * .122, .3, -.004], [s * .124, .26, -.004]], [.116, .112, .108, .104, .112], 44), .0075, { rings: [[.5, .08, .9], [.3, .06, 1]], freq: 40, base: .12, fine: .55, tilt: .9, crease: .45, drape: .5, drapeFrom: .9, drapeTo: .5, lobes: 5, cx: s * .12 })), m.foil, "leg");
    // Boot cover over a dark rubber boot.
    P = "boots";
    add(cloth(folds(limb([[s * .124, .3, -.006], [s * .125, .18, 0], [s * .126, .09, .004]], [.1, .097, .096], 40), .008, { rings: [[.2, .05, .8]], freq: 60, base: .25 }), 1.3), m.foil, "boot");
    const foot = add(cloth(folds(limb([[s * .126, .088, -.085], [s * .127, .085, .01], [s * .128, .066, .12], [s * .128, .05, .172], [s * .128, .046, .19]], [.078, .086, .074, .05, .001], 36), .006, { freq: 70, base: .3 }), 1.4), m.foil);
    foot.scale.y = .86;
    const sole = add(new THREE.CapsuleGeometry(.074, .2, 6, 24), m.rubber); sole.rotation.x = Math.PI / 2; sole.scale.set(1.04, 1, .26); sole.position.set(s * .128, .018, .05);
    const heel = add(new THREE.BoxGeometry(.13, .03, .07), m.rubber); heel.position.set(s * .128, .015, -.07);
  }

  // Sleeves: bunching at elbow and wrist.
  for (const s of [-1, 1]) {
    P = "jacket";
    add(cloth(folds(limb([[s * .2, 1.37, -.012], [s * .3, 1.25, 0], [s * .325, 1.07, .028], [s * .328, .92, .07], [s * .326, .85, .086]], [.098, .102, .094, .09, .09], 44), .008, { rings: [[1.07, .07, 1], [.88, .06, .8]], freq: 40, base: .1, fine: .55, tilt: .9, crease: .45 })), m.foil, "arm");
    // Gauntlet glove with a bound edge.
    P = "gloves";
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
  P = "hood";
  const hood = [[.0, 1.905], [.09, 1.895], [.16, 1.86], [.206, 1.79], [.221, 1.69], [.222, 1.58], [.229, 1.51], [.266, 1.455], [.322, 1.41], [.356, 1.35], [.364, 1.27], [.356, 1.2], [.342, 1.175]];
  const hg = lathe(hood.slice().reverse(), 128, .8, Math.PI, Math.PI * 2, 6);
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i); if (y < 1.47) { const k = (1.47 - y) / .3; p.setZ(i, z * (1 - .25 * k * (Math.abs(x) > .2 ? 1 : .2))); if (Math.abs(z) < .2 && z > 0) p.setY(i, y - k * .04); } } }
  add(cloth(folds(hg, .0085, { freq: 30, base: .14, drape: 1.3, drapeFrom: 1.46, drapeTo: 1.24, lobes: 11 })), m.foil, "hood");
  // Crown seam and bib binding.
  add(seam([...Array(25)].map((_, i) => { const a = -1.05 + i / 24 * 2.1 + Math.PI / 2; const R = .222 + .004; return [0, 1.69 + Math.sin(a) * .2 * (a > 0 ? 1 : 1), Math.cos(a) * R * .8]; }).filter(p => p[1] > 1.6), .004), m.seam);
  // Visor: dark rubber frame with screws, a dark cavity behind, and gold glass in front.
  P = "visor";
  const frame = add(new THREE.CylinderGeometry(.236, .236, .19, 64, 1, true, -.7, 1.4), m.rim); frame.scale.z = .82; frame.position.y = 1.635;
  const cavity = add(new THREE.CylinderGeometry(.222, .222, .15, 48, 1, true, -.6, 1.2), m.cavity); cavity.scale.z = .8; cavity.position.y = 1.635;
  const glass = add(new THREE.CylinderGeometry(.24, .24, .148, 64, 1, true, -.6, 1.2), m.visor); glass.scale.z = .82; glass.position.y = 1.635; glass.castShadow = false;
  for (const [a, y] of [[-.64, 1.72], [0, 1.722], [.64, 1.72], [-.64, 1.55], [0, 1.548], [.64, 1.55]]) { const b = add(new THREE.SphereGeometry(.0065, 10, 8), m.steel); b.position.set(Math.sin(a) * .244, y, Math.cos(a) * .244 * .82); }
  return suit;
}

/* Stand-in person who wears the suit: same height, same stance, built to fit inside it.
   Plain dark uniform and work boots. Replace with a real model through models/models.json. */
function buildPerson(m) {
  const me = new THREE.Group();
  const add = (g, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = true; me.add(o); return o; };
  const ell = (r, sx, sy, sz, mat, x, y, z) => { const o = add(new THREE.SphereGeometry(r, 48, 32), mat, x, y, z); o.scale.set(sx, sy, sz); return o; };
  // Fitted T-shirt over the chest and shoulders, tucked into work trousers.
  add(lathe([[0, .84], [.15, .84], [.158, .9], [.162, 1.0], [.168, 1.1], [.182, 1.22], [.188, 1.3], [.17, 1.37], [.12, 1.41], [.07, 1.43], [0, 1.432]].reverse(), 72, .64), m.tee);
  add(lathe([[0, .925], [.157, .925], [.165, .88], [.164, .84], [.15, .78], [0, .76]], 72, .66), m.pants);
  add(lathe([[.163, .9], [.166, .87], [.163, .84]], 72, .67), m.belt);
  for (const s of [-1, 1]) {
    // Arms hang along the same line as the suit sleeves.
    add(limb([[s * .165, 1.37, -.01], [s * .245, 1.29, 0], [s * .268, 1.18, .01]], [.062, .06, .056], 32), m.tee);
    add(limb([[s * .258, 1.2, .008], [s * .29, 1.06, .028], [s * .305, .93, .06], [s * .312, .82, .085]], [.044, .04, .036, .03], 32), m.skin);
    const hand = ell(.05, .44, 1, .8, m.skin, s * .318, .76, .1); hand.rotation.x = -.15;
    add(limb([[s * .312, .79, .14], [s * .31, .755, .148], [s * .306, .73, .142]], [.014, .013, .011], 12), m.skin);
    // Work trousers and boots.
    add(limb([[s * .09, .86, 0], [s * .1, .62, .01], [s * .112, .4, .004], [s * .118, .16, -.004]], [.082, .074, .066, .06], 36), m.pants);
    add(limb([[s * .12, .2, -.004], [s * .122, .1, 0], [s * .123, .05, .004]], [.06, .058, .058], 28), m.boot);
    ell(.05, 1, .72, 2.4, m.boot, s * .124, .05, .045);
    add(new THREE.BoxGeometry(.1, .026, .27), m.sole, s * .124, .014, .045);
  }
  // Neck and head. Simple features: this is a placeholder, not a portrait.
  add(limb([[0, 1.4, -.005], [0, 1.47, 0], [0, 1.53, .005]], [.056, .05, .048], 28), m.skin);
  ell(.1, .84, 1.06, .96, m.skin, 0, 1.63, .008);
  const hair = ell(.104, .86, .82, .98, m.hair, 0, 1.665, -.004); hair.geometry = new THREE.SphereGeometry(.104, 48, 24, 0, Math.PI * 2, 0, Math.PI * .52); hair.rotation.x = -.32;
  for (const s of [-1, 1]) {
    ell(.02, .5, 1, .8, m.skin, s * .084, 1.625, -.004);
    ell(.0105, 1, .8, .5, m.eye, s * .031, 1.648, .092);
    const brow = add(new THREE.CapsuleGeometry(.004, .026, 4, 8), m.hair, s * .032, 1.672, .089); brow.rotation.z = Math.PI / 2 - s * .12;
  }
  ell(.016, .8, 1.3, 1, m.skin, 0, 1.618, .1);
  const smile = add(new THREE.TorusGeometry(.026, .0035, 8, 24, Math.PI * .78), m.lip, 0, 1.6, .088); smile.rotation.z = Math.PI + Math.PI * .11; smile.scale.y = .7;
  return me;
}

/* Dissolve: each suit piece burns away along a noisy front from its top edge down, with a hot orange rim,
   and the edge curls slightly outward like peeling foil. uDis runs 0 (whole) to 1 (gone). */
const DIS = `
uniform float uDis; uniform float uY0; uniform float uY1; uniform mat4 uRigInv;
varying vec3 vDP;
float dH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float dN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dH(i), dH(i + vec3(1., 0., 0.)), f.x), mix(dH(i + vec3(0., 1., 0.)), dH(i + vec3(1., 1., 0.)), f.x), f.y),
             mix(mix(dH(i + vec3(0., 0., 1.)), dH(i + vec3(1., 0., 1.)), f.x), mix(dH(i + vec3(0., 1., 1.)), dH(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }
float dField(vec3 p) { float h = clamp((uY1 - p.y) / max(.001, uY1 - uY0), 0., 1.); return h * .6 + (dN(p * 24.) * .65 + dN(p * 70.) * .35) * .4; }
float dCut() { return uDis * 1.14 - .07; }
`;
function dissolve(mat, u, depth) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = DIS + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vDP = (uRigInv * modelMatrix * vec4(position, 1.)).xyz;
      ${depth ? "" : "if (uDis > .001) { float e = 1. - smoothstep(0., .14, dField(vDP) - dCut()); transformed += objectNormal * e * .03 + vec3(0., e * .02, 0.); }"}`);
    let f = DIS + sh.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      float dF = 1., dC = -1.; if (uDis > .001) { dF = dField(vDP); dC = dCut(); if (dF < dC) discard; }`);
    if (!depth) f = f.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (uDis > .001) { float eg = 1. - smoothstep(0., .03, dF - dC); totalEmissiveRadiance += vec3(1., .42, .14) * eg * 5.; }`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => depth ? "dis-depth" : "dis";
  return mat;
}

/* Metallic flakes that lift off the dissolving edge and drift up. One cloud for all pieces;
   each flake knows its piece and where on the piece it sits, so it leaves when the front passes it. */
function buildDust(samples, small) {
  const n = samples.length, pos = new Float32Array(n * 3), dir = new Float32Array(n * 3), seed = new Float32Array(n), part = new Float32Array(n), rnd = new Float32Array(n);
  samples.forEach(([p, k, h], i) => {
    pos.set([p.x, p.y, p.z], i * 3);
    const d = V(p.x, 0, p.z).normalize().multiplyScalar(.6).add(V(Math.random() - .5, Math.random() * .4, Math.random() - .5).multiplyScalar(.8));
    dir.set([d.x, d.y, d.z], i * 3); part[i] = k; seed[i] = h * .6 + Math.random() * .4; rnd[i] = Math.random();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1)); g.setAttribute("aPart", new THREE.BufferAttribute(part, 1)); g.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uD: { value: [0, 0, 0, 0, 0, 0] }, uPx: { value: 1 }, uT: { value: 0 } },
    vertexShader: `attribute vec3 aDir; attribute float aSeed; attribute float aPart; attribute float aRnd;
      uniform float uD[6]; uniform float uPx; uniform float uT; varying float vA; varying float vHot; varying float vR;
      void main() {
        float d = uD[int(aPart + .5)], cut = d * 1.14 - .07;
        float life = clamp((cut - aSeed) / .32, 0., 1.);
        vA = (life > 0. && life < 1.) ? sin(life * 3.1416) : 0.; vHot = 1. - life; vR = aRnd;
        vec3 p = position + aDir * life * .26 + vec3(sin(uT * 1.7 + aRnd * 40.) * .02 * life, life * life * .42, cos(uT * 1.3 + aRnd * 30.) * .02 * life);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (.004 + aRnd * .009) * uPx * (1. - life * .4) / -mv.z;
      }`,
    fragmentShader: `varying float vA; varying float vHot; varying float vR;
      void main() { vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5 || vA < .01) discard;
        float glint = .55 + .45 * sin(vR * 60.);
        vec3 col = mix(vec3(.78, .82, .88) * glint, vec3(1., .5, .2), vHot * vHot * .8);
        gl_FragColor = vec4(col * smoothstep(.5, .1, r) * vA * 1.4, 1.); }`
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 2;
  return pts;
}

const PARTS = ["visor", "hood", "jacket", "gloves", "trousers", "boots"];
/* When each piece goes, in seconds: visor first, then hood, coat and sleeves, gloves, trousers, boots. */
const WHEN = { visor: [0, .7], hood: [.4, 1.2], jacket: [.8, 1.9], gloves: [1.05, 1.75], trousers: [1.45, 2.25], boots: [1.8, 2.5] };
const partOf = name => {
  const n = (name || "").toLowerCase();
  if (/visor|glass|shield|faceplate/.test(n)) return "visor";
  if (/hood|helmet|head/.test(n)) return "hood";
  if (/glove|hand|finger|thumb|gauntlet/.test(n)) return "gloves";
  if (/boot|shoe|sole|foot/.test(n)) return "boots";
  if (/trouser|pant|leg/.test(n)) return "trousers";
  return /jacket|coat|sleeve|arm|torso|body/.test(n) ? "jacket" : null;
};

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
  /* The rig holds the person and the suit together, so they turn, breathe and sway as one. */
  const rig = new THREE.Group(); scene.add(rig);
  const tee = maps.normal.clone(); tee.repeat.set(9, 9); tee.needsUpdate = true;
  const pm2 = {
    skin: new THREE.MeshPhysicalMaterial({ color: "#b98466", roughness: .52, sheen: .4, sheenColor: new THREE.Color("#ffb08a"), sheenRoughness: .6, clearcoat: .05 }),
    tee: new THREE.MeshStandardMaterial({ color: "#2a2e34", roughness: .88, normalMap: tee, normalScale: new THREE.Vector2(.25, .25) }),
    pants: new THREE.MeshStandardMaterial({ color: "#30343a", roughness: .82, normalMap: tee, normalScale: new THREE.Vector2(.3, .3) }),
    belt: new THREE.MeshStandardMaterial({ color: "#0d0e10", roughness: .5, metalness: .2 }),
    boot: new THREE.MeshStandardMaterial({ color: "#141210", roughness: .42, metalness: .05 }),
    sole: new THREE.MeshStandardMaterial({ color: "#0a0a0a", roughness: .8 }),
    hair: new THREE.MeshStandardMaterial({ color: "#17110d", roughness: .75 }),
    eye: new THREE.MeshPhysicalMaterial({ color: "#1b120d", roughness: .15, clearcoat: 1 }),
    lip: new THREE.MeshStandardMaterial({ color: "#8a4c3e", roughness: .5 })
  };
  const stand = { suit: buildSuit(m), person: buildPerson(pm2) };
  rig.add(stand.person, stand.suit);
  let models = "stand-in";

  /* Every suit piece gets its own dissolve value, shared by all its meshes and by their shadows. */
  const rigInv = { value: new THREE.Matrix4() };
  const U = Object.fromEntries(PARTS.map(k => [k, { uDis: { value: 0 }, uY0: { value: 0 }, uY1: { value: 1 }, uRigInv: rigInv }]));
  const depthMats = Object.fromEntries(PARTS.map(k => [k, dissolve(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U[k], true)]));
  let dust = null, smiles = [], mixers = [], pieces = {}, person = stand.person;
  const box3 = new THREE.Box3(), tmpBox = new THREE.Box3();
  function rigSpace(o) { rig.updateMatrixWorld(true); return new THREE.Matrix4().copy(rig.matrixWorld).invert().multiply(o.matrixWorld); }
  function prepareSuit(root, pickPart) {
    const made = new Map(), meshes = Object.fromEntries(PARTS.map(k => [k, []])); pieces = meshes;
    root.traverse(o => {
      if (!o.isMesh) return;
      const k = pickPart(o); if (!k) return;
      meshes[k].push(o);
      const key = o.material.uuid + k;
      if (!made.has(key)) made.set(key, dissolve(o.material.clone(), U[k], false));
      o.material = made.get(key); o.customDepthMaterial = depthMats[k];
    });
    // Each piece dissolves from its own top edge down, so measure it in rig space.
    const samples = [], total = small ? 1400 : 2800, weight = { visor: .05, hood: .22, jacket: .33, gloves: .1, trousers: .18, boots: .12 };
    PARTS.forEach((k, ki) => {
      box3.makeEmpty();
      for (const o of meshes[k]) { o.geometry.computeBoundingBox(); tmpBox.copy(o.geometry.boundingBox).applyMatrix4(rigSpace(o)); box3.union(tmpBox); }
      if (box3.isEmpty()) return;
      U[k].uY0.value = box3.min.y; U[k].uY1.value = box3.max.y;
      const pool = meshes[k].map(o => [o.geometry.attributes.position, rigSpace(o)]), want = Math.round(total * weight[k]);
      for (let i = 0; i < want && pool.length; i++) {
        const [a, mtx] = pool[(Math.random() * pool.length) | 0], j = (Math.random() * a.count) | 0;
        const p = V(a.getX(j), a.getY(j), a.getZ(j)).applyMatrix4(mtx);
        samples.push([p, ki, clamp((box3.max.y - p.y) / Math.max(.001, box3.max.y - box3.min.y), 0, 1)]);
      }
    });
    if (dust) { rig.remove(dust); dust.geometry.dispose(); dust.material.dispose(); }
    dust = reduced ? null : buildDust(samples, small); if (dust) rig.add(dust);
  }
  prepareSuit(stand.suit, o => o.userData.part);
  // Invisible column around the person, used to tell when the cursor is over them.
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(.36, .3, 1.95, 16), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = .975; rig.add(hit);

  /* The reveal, sequenced with GSAP: visor, hood, coat and sleeves, gloves, trousers, boots.
     Reversing plays it backwards, so the suit rebuilds itself around the person, visor last. */
  const smileV = { v: 0 };
  const tl = gsap.timeline({ paused: true });
  for (const k of PARTS) tl.to(U[k].uDis, { value: 1, duration: WHEN[k][1] - WHEN[k][0], ease: "power1.inOut" }, WHEN[k][0]);
  tl.to(smileV, { v: 1, duration: .9, ease: "sine.inOut" }, .5);
  if (reduced) tl.timeScale(4);
  let revealed = false;
  function reveal(on) {
    on = !!on && prog > .14 && prog < .32; if (on === revealed) return; revealed = on;
    if (on) tl.play(); else tl.reverse();
    box.classList.toggle("revealed", on); opts.onReveal && opts.onReveal(on); wake();
  }

  /* Real models: when models/models.json names a human and a suit GLB, load them and use them instead.
     Both must be exported in the same pose and units (see models/README.md). */
  async function loadModels() {
    let list; try { const r = await fetch(new URL("./models/models.json", import.meta.url)); list = r.ok ? await r.json() : null; } catch (e) { list = null; }
    if (!list || !list.human || !list.suit) return;
    box.classList.add("model-loading");
    try {
      const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
      const loader = new GLTFLoader(), base = new URL("./models/", import.meta.url);
      const [h, s] = await Promise.all([loader.loadAsync(new URL(list.human, base).href), loader.loadAsync(new URL(list.suit, base).href)]);
      // Same scale and placement for both, taken from the person: feet on the floor, about 1.9 m tall.
      box3.setFromObject(h.scene); const sz = box3.getSize(V(0, 0, 0)), k = (list.height || 1.9) / sz.y, c = box3.getCenter(V(0, 0, 0));
      for (const g of [h.scene, s.scene]) { g.scale.setScalar(k); g.position.set(-c.x * k, -box3.min.y * k, -c.z * k); g.rotation.y = list.rotateY || 0; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); }
      rig.remove(stand.suit, stand.person); rig.add(h.scene, s.scene); person = h.scene;
            prepareSuit(s.scene, o => { for (let p = o; p && p !== s.scene; p = p.parent) { const k = partOf(p.name) || partOf(p.material && p.material.name); if (k) return k; } return "jacket"; });
      // Shared skeleton: play the same idle clip on both so they move together.
      for (const g of [h, s]) if (g.animations.length) { const mx = new THREE.AnimationMixer(g.scene); mx.clipAction(g.animations.find(a => /idle|breath/i.test(a.name)) || g.animations[0]).play(); mixers.push(mx); }
      h.scene.traverse(o => { const d = o.morphTargetDictionary; if (!d) return; for (const n in d) if (/smile/i.test(n)) smiles.push([o, d[n]]); });
      models = "glb";
    } catch (e) { console.warn("Balaji 3D: models could not load, using stand-ins.", e); }
    box.classList.remove("model-loading"); wake();
  }
  const modelsReady = loadModels();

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

  /* Fire in the visor. The hero opens close on the gold glass with a fire reflected in it.
     A thin shader layer on the glass draws the reflected flames, bent like a convex mirror,
     and an orange light in front of the suit flickers with them. Both fade as the camera pulls back. */
  const fireMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uK: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uK;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
      float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
      void main() {
        float x = (vUv.x - .5) * 2., y = vUv.y, yy = y + x * x * .2;
        float warp = fb(vec2(x * 2.6, yy * 1.8 - uT * .7));
        float body = fb(vec2(x * 3.2 + warp * 1.3, yy * 2.4 - uT * 1.9));
        float f = smoothstep(.04, .6, body * 1.3 - yy * 1.0 + .16);
        float core = smoothstep(.5, .95, body * 1.35 - yy * .95 + .08);
        vec3 col = vec3(.85, .16, .03) * f + vec3(1., .5, .12) * f * f + vec3(1., .88, .55) * core * .9;
        float edge = smoothstep(0., .07, vUv.x) * smoothstep(1., .93, vUv.x) * smoothstep(0., .05, y) * smoothstep(1., .82, y);
        gl_FragColor = vec4(col * edge * uK * .86, 1.);
      }`
  });
  const fire = new THREE.Mesh(new THREE.CylinderGeometry(.2412, .2412, .146, 64, 1, true, -.6, 1.2), fireMat);
  fire.scale.z = .82; fire.position.y = 1.635; fire.renderOrder = 3; rig.add(fire);
  const fireLight = new THREE.PointLight("#ff6424", 0, 3, 1.5); fireLight.position.set(.15, 1.4, 1.2); scene.add(fireLight);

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
    { p: 0, dist: 1.04, ty: 1.63, yaw: .17, pitch: .01, ox: -.235 },
    { p: .035, dist: 1.1, ty: 1.63, yaw: .15, pitch: .01, ox: -.235 },
    { p: .18, dist: 5.6, ty: .98, yaw: .3, pitch: .05, ox: -.2 },
    { p: .32, dist: 3.9, ty: 1.02, yaw: .06, pitch: .04, ox: -.2 },
    { p: .54, dist: 4.2, ty: 1.0, yaw: -1.35, pitch: .07, ox: -.21 },
    { p: .8, dist: 1.3, ty: 1.48, yaw: .42, pitch: .02, ox: -.17 },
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
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); if (compiled) draw();
  }
  function draw() {
    const v = at(prog), far = narrow ? clamp(1.25 / (W / H), 1.15, 2.1) : 1;
    const dist = v.dist * (narrow ? mix(far, 1.15, clamp((prog - .5) / .3, 0, 1)) : 1), yaw = v.yaw + sx * .1, pitch = v.pitch + sy * .04;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, v.ty + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, v.ty, 0);
    const ox = narrow ? 0 : v.ox, oy = narrow ? -H * mix(.2, .04, clamp((prog - .18) / .14, 0, 1)) : 0;
    camera.setViewOffset(W, H, ox * W, oy, W, H);
    rig.rotation.y = spin;
    rig.updateMatrixWorld(true); rigInv.value.copy(rig.matrixWorld).invert();
    renderer.render(scene, camera);
    if (pointer.fresh) { pointer.fresh = false; overPerson(); }
    // Hotspots follow the suit and hide when they face away.
    camera.getWorldDirection(camDir);
    for (const a of anchors) {
      tmp.copy(a.p).applyAxisAngle(V(0, 1, 0), spin);
      const facing = V(tmp.x, 0, tmp.z).normalize().dot(camDir) < -.15;
      tmp.project(camera);
      a.x = (tmp.x * .5 + .5) * W; a.y = (-tmp.y * .5 + .5) * H; a.on = facing && tmp.z < 1 && tl.progress() < .02 && prog > .15 && prog < .3;
    }
    opts.onFrame && opts.onFrame(anchors, prog);
  }
  function loop(t) {
    raf = 0; if (!compiled) return; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    const k = reduced ? 1 : 1 - Math.pow(.0008, dt);
    prog += (goal - prog) * k;
    if (!dragging) { spinV *= Math.pow(.04, dt); spin += spinV * dt; if (!reduced && prog < .2) spin += Math.sin(t / 4200) * .0006; }
    sx += (mx - sx) * (reduced ? 1 : 1 - Math.pow(.02, dt)); sy += (my - sy) * (reduced ? 1 : 1 - Math.pow(.02, dt));
    if (!reduced) {
      const a = eg.attributes.position;
      for (let i = 0; i < N; i++) { let y = a.getY(i) + sp[i] * dt; if (y > 4) y = 0; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t / 900 + i) * .0015); }
      a.needsUpdate = true;
      for (const s of smoke) { s.position.x += s.userData.v * dt; if (Math.abs(s.position.x) > 4) s.userData.v *= -1; s.material.rotation += s.userData.v * dt * .2; }
      beamMat.uniforms.k.value = .85 + Math.sin(t / 700) * .08 + Math.sin(t / 230) * .04;
    }
    // Idle: slow breathing in the chest and a slight shift of weight.
    if (!reduced) { const b = Math.sin(t / 1000 * Math.PI * 2 / 4.6); rig.scale.set(1 + b * .004, 1 + b * .0025, 1 + b * .007); rig.rotation.z = Math.sin(t / 3700) * .006; rig.position.x = Math.sin(t / 3700) * .006; }
    for (const mx of mixers) mx.update(dt);
    for (const [o, i] of smiles) o.morphTargetInfluences[i] = smileV.v;
    if (dust) { dust.material.uniforms.uT.value = t / 1000; dust.material.uniforms.uPx.value = H * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); PARTS.forEach((k, i) => { dust.material.uniforms.uD.value[i] = U[k].uDis.value; }); dust.visible = tl.progress() > 0; }
    // Draw only what can be seen: the person while any of the suit is open, each piece until it is fully gone.
    person.visible = tl.progress() > 0;
    for (const k of PARTS) { const on = U[k].uDis.value < .999; for (const o of pieces[k]) o.visible = on; }
    if (revealed && (prog >= .32 || prog <= .14)) reveal(false);
    // Fire in the visor: strong in the opening close-up, a faint glint after; gone with the visor.
    const fk = (.12 + .88 * (1 - smooth(.04, .17, prog))) * (1 - U.visor.uDis.value) * (models === "glb" ? 0 : 1);
    const flick = reduced ? 1 : 1 + Math.sin(t / 83) * .12 + Math.sin(t / 37 + 1.3) * .08 + Math.sin(t / 211) * .1;
    fireMat.uniforms.uT.value = reduced ? 0 : t / 1000; fireMat.uniforms.uK.value = fk * flick; fire.visible = fk > .001;
    fireLight.intensity = fk * fk * 2.2 * flick;
    draw();
    if (!ready && !box.classList.contains("model-loading")) { ready = true; onReady && onReady(); }
    if (visible) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(loop); } };

  // Drag to turn the suit. Horizontal only, so a vertical swipe still scrolls the page.
  let dragging = false, px = 0, py = 0, lastX = 0, lastT = 0, downT = 0, leaveTimer = 0;
  const surface = box;
  /* Hover reveals the person; leaving the person puts the suit back. Touch has no hover, so a tap toggles. */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pointer = { x: -1, y: -1, in: false, fresh: false, touch: false };
  function hits(x, y) {
    const rc = box.getBoundingClientRect(); if (x < rc.left || x > rc.right || y < rc.top || y > rc.bottom) return false;
    ndc.set((x - rc.left) / rc.width * 2 - 1, -((y - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.intersectObject(hit, false).length > 0;
  }
  function overPerson() {
    if (pointer.touch || !pointer.in) return;
    if (hits(pointer.x, pointer.y)) { clearTimeout(leaveTimer); leaveTimer = 0; reveal(true); }
    else if (revealed && !leaveTimer) leaveTimer = setTimeout(() => { leaveTimer = 0; reveal(false); }, 220);
  }
  const outOfWindow = e => { if (!e.relatedTarget) { pointer.in = false; clearTimeout(leaveTimer); leaveTimer = 0; reveal(false); } };
  document.addEventListener("mouseout", outOfWindow);
  const down = e => { if (e.button > 0 || e.target.closest("a,button")) return; dragging = true; px = lastX = e.clientX; py = e.clientY; downT = performance.now(); lastT = downT; spinV = 0; surface.classList.add("grab"); };
  const move = e => {
    if (e.pointerType === "mouse") { pointer.x = e.clientX; pointer.y = e.clientY; pointer.in = true; pointer.touch = false; pointer.fresh = true; }
    if (dragging) { const d = e.clientX - lastX, now = performance.now(); spin += d * .009; spinV = d * .009 / Math.max(.008, (now - lastT) / 1000); lastX = e.clientX; lastT = now; wake(); opts.onDrag && opts.onDrag(); }
    else if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; wake(); }
  };
  const up = e => {
    if (!dragging) return; dragging = false; surface.classList.remove("grab"); if (reduced) spinV = 0;
    if (e && e.type === "pointerup" && e.pointerType !== "mouse" && Math.hypot(e.clientX - px, e.clientY - py) < 10 && performance.now() - downT < 450) {
      pointer.touch = true; if (revealed || hits(e.clientX, e.clientY)) reveal(!revealed);
    }
  };
  surface.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  const ro = new ResizeObserver(size); ro.observe(box);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } });
  io.observe(box);
  /* Compile every shader before the first frame, in parallel where the browser allows, so the page never freezes. */
  let compiled = false;
  size();
  Promise.all([modelsReady, renderer.compileAsync(scene, camera)]).catch(() => {}).then(() => { compiled = true; size(); wake(); });

  return {
    setProgress(p) { goal = clamp(p, 0, 1); if (reduced) prog = goal; wake(); },
    turn(d) { spinV = 0; spin += d; wake(); },
    reveal, toggle() { reveal(!revealed); }, get revealed() { return revealed; }, get models() { return models; }, ready: modelsReady,
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); tl.kill(); clearTimeout(leaveTimer); document.removeEventListener("mouseout", outOfWindow);
      for (const o of [stand.suit, stand.person]) if (!o.parent) scene.add(o);
      surface.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.normalMap && x.normalMap.dispose(); x.roughnessMap && x.roughnessMap.dispose(); x.dispose(); }); });
      Object.values(depthMats).forEach(d => d.dispose()); env.dispose(); pm.dispose(); renderer.dispose(); renderer.domElement.remove();
    }
  };
}
