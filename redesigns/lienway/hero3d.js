/* Hero scene: a recovery truck and one car, modelled in code. Drag to look around, press the button to load or unload. */
const hero = document.getElementById("hero"), box = document.getElementById("stage3d"), pin = hero.querySelector("[data-pin]"), btn = document.getElementById("loadBtn");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * t * (t * (6 * t - 15) + 10);

const start = async () => {
  const T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const SKY = new T.Color("#0B1A30"), scene = new T.Scene();
  scene.background = SKY; scene.fog = new T.Fog(SKY, 17, 62);
  const camera = new T.PerspectiveCamera(30, 1, .5, 120);

  /* Reflections come from a small studio of light strips */
  const studio = new T.Scene(), strip = (w, h, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); studio.add(m); };
  studio.background = new T.Color("#0A1526");
  strip(16, .2, 2.2, 0, 9, 2, "#DCE9FF", 9); strip(16, .2, .7, 0, 7, -6, "#8FBDFF", 12); strip(.2, 4, 5, 11, 3, 4, "#BFD6FF", 4); strip(.2, 3, 8, -12, 3, 0, "#4A91FF", 4); strip(22, 1.2, .2, 0, 2.2, 13, "#9CB8DF", 2.2); strip(40, .2, 40, 0, -4, 0, "#060B14", 1);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .02).texture; scene.environmentIntensity = .85;

  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, side: T.DoubleSide, ...o });
  const paint = new T.MeshPhysicalMaterial({ color: "#1E6BEA", metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide });
  const white = new T.MeshPhysicalMaterial({ color: "#DDE5EE", metalness: .1, roughness: .35, clearcoat: .9, clearcoatRoughness: .08, side: T.DoubleSide });
  const glass = new T.MeshPhysicalMaterial({ color: "#060B13", roughness: .06, metalness: .2, clearcoat: 1, side: T.DoubleSide });
  const black = M("#0B0F16", { roughness: .7 }), rubber = M("#0C0E12", { roughness: .88 }), steel = M("#8D9AAB", { metalness: .9, roughness: .34 }), chrome = M("#D5DDE7", { metalness: 1, roughness: .14 }), deckM = M("#5C6A7C", { metalness: .75, roughness: .42 }), seam = M("#07162F", { roughness: .9 });
  const lit = (c, k) => new T.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: k, side: T.DoubleSide });
  const lampW = lit("#FFF3DC", 5), lampR = lit("#FF2A1E", 2.6), lampA = lit("#FF9A1F", 3.4);

  /* Helpers: smooth curves, lofted bodies and patches that sit on a body's surface */
  const curve = p => x => {
    if (x <= p[0][0]) return p[0][1]; let i = 1; while (i < p.length - 1 && x > p[i][0]) i++;
    const s = j => j <= 0 || j >= p.length - 1 ? 0 : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0]);
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], h = x1 - x0, t = clamp((x - x0) / h), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * s(i - 1) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * s(i);
  };
  const loft = (x0, x1, N, K, sec, mats, pick) => {
    const pos = [], groups = mats.map(() => []), W = 2 * K + 1;
    const X = i => { const s = i / N; return mix(x0, x1, .45 * s + .55 * (.5 - .5 * Math.cos(Math.PI * s))); };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= 2 * K; j++) { const v = j / K, [y, z] = sec(X(i), v <= 1 ? v : 2 - v); pos.push(X(i), y, v <= 1 ? z : -z); }
    for (let i = 0; i < N; i++) for (let j = 0; j < 2 * K; j++) { const a = i * W + j, v = (j + .5) / K; groups[pick ? pick((X(i) + X(i + 1)) / 2, v <= 1 ? v : 2 - v) : 0].push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(groups.flat());
    let at = 0; groups.forEach((q, i) => { g.addGroup(at, q.length, i); at += q.length; });
    g.computeVertexNormals(); const m = new T.Mesh(g, mats); m.castShadow = true; return m;
  };
  const patch = (sec, x0, x1, t0, t1, mat, off = .006, both = true, n = 14) => {
    const g3 = new T.Group();
    for (const s of both ? [1, -1] : [1]) {
      const pos = [], idx = [], P = (x, t) => { const [y, z] = sec(x, clamp(t)); return new T.Vector3(x, y, z * s); };
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const x = mix(x0, x1, i / n), t = mix(t0, t1, j / n), p = P(x, t), a = P(x + .004, t).sub(P(x - .004, t)), b = P(x, t + .004).sub(P(x, t - .004)), q = a.cross(b).normalize();
        if (q.y * .4 + q.z * s * Math.min(1, Math.abs(p.z) * 3) < 0) q.negate();
        p.addScaledVector(q, off); pos.push(p.x, p.y, p.z);
        if (i < n && j < n) { const k = i * (n + 1) + j; idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); }
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g3.add(new T.Mesh(g, mat));
    }
    return g3;
  };
  const rounded = (w, h, d, r = .04) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, Math.PI / 2); s.lineTo(-a, b + r); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); const g = new T.ExtrudeGeometry(s, { depth: d - r, bevelSize: r / 2, bevelThickness: r / 2, bevelOffset: -r / 2, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -(d - r) / 2); return g; };
  const put = (to, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const bar = (to, w, h, d, mat, x, y, z, r = .02, rz = 0) => put(to, rounded(w, h, d, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, 0, 0, rz);
  const cyl = (to, r, len, mat, x, y, z, axis = "z", r2 = r) => put(to, new T.CylinderGeometry(r, r2, len, 24), mat, x, y, z, axis === "z" ? Math.PI / 2 : 0, 0, axis === "x" ? Math.PI / 2 : 0);

  const wheel = (R, W, spokes, rim) => {
    const g = new T.Group(), p = [[R * .64, -W / 2], [R * .9, -W / 2], [R * .985, -W * .4], [R, -W * .25], [R, W * .25], [R * .985, W * .4], [R * .9, W / 2], [R * .64, W / 2]].map(a => new T.Vector2(...a));
    put(g, new T.LatheGeometry(p, 48), rubber, 0, 0, 0, Math.PI / 2);
    put(g, new T.TorusGeometry(R * .64, R * .035, 8, 40), rim, 0, 0, W * .46); put(g, new T.CylinderGeometry(R * .64, R * .64, W * .7, 32, 1, true), black, 0, 0, 0, Math.PI / 2); put(g, new T.CircleGeometry(R * .63, 32), black, 0, 0, W * .12);
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, s = put(g, rounded(R * .56, R * (spokes > 6 ? .13 : .17), W * .16, .012), rim, Math.cos(a) * R * .35, Math.sin(a) * R * .35, W * .36); s.rotation.z = a; }
    cyl(g, R * .15, W * .2, rim, 0, 0, W * .38); return g;
  };
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const glow = (to, c, s, x, y, z, o = .8) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.scale.setScalar(s); m.position.set(x, y, z); to.add(m); return m; };

  /* ---------- The car ---------- */
  const car = new T.Group(), carWheels = [];
  {
    const top = curve([[-2.35, .97], [-1.6, 1.02], [-.6, .98], [.9, .96], [1.6, .88], [2.35, .74]]), end = x => { const u = clamp((Math.abs(x) - 1.98) / .37); return 1 - Math.sqrt(1 - u * u); };
    const arch = x => { for (const w of [-1.4, 1.4]) { const d = Math.abs(x - w); if (d < .41) return Math.max(.22, .33 + Math.sqrt(.41 * .41 - d * d)); } return .22; };
    const body = (x, t) => {
      const e = end(x), yt = mix(top(x), .6, e * .9), yb = mix(arch(x), .46, e), w = .92 * (1 - .07 * Math.pow(Math.abs(x) / 2.35, 3)) * (1 - .3 * e), y1 = yt - .12 * (1 - e * .8);
      if (t < .62) { const s = t / .62; return [mix(yb, y1, s), w * (.945 + .055 * Math.sin(Math.PI * Math.pow(s, .85)) + .012 * Math.exp(-Math.pow((s - .74) * 14, 2)))]; }
      const a = (t - .62) / .38 * Math.PI / 2; return [mix(y1, yt, Math.pow(Math.sin(a), .75)), w * .945 * Math.pow(Math.max(0, Math.cos(a)), .6)];
    };
    car.add(loft(-2.35, 2.35, 170, 22, body, [paint]));
    const roof = curve([[-1.85, .97], [-1.45, 1.16], [-.85, 1.4], [-.2, 1.47], [.25, 1.43], [.72, 1.2], [1.14, .92]]);
    const house = (x, t) => { const yr = roof(x), yb = .92, y1 = Math.max(yb, yr - .07), w = y => mix(.85, .66, clamp((y - .94) / .5)); if (t < .7) { const y = mix(yb, y1, t / .7); return [y, w(y)]; } const a = (t - .7) / .3 * Math.PI / 2; return [mix(y1, yr, Math.sin(a)), w(y1) * Math.pow(Math.max(0, Math.cos(a)), .62)]; };
    car.add(loft(-1.85, 1.14, 120, 30, house, [paint, glass], (x, t) => { if (x > .3 || x < -.95) return t > .76 || (t < .56 && x > -1.28 && x < .8) ? 1 : 0; return t < .62 && Math.abs(x + .22) > .035 ? 1 : 0; }));
    for (const x of [1, -.22, -1.12]) car.add(patch(body, x - .005, x + .005, .03, .64, seam, .003, true, 8));
    car.add(patch(body, -1.12, 1, .05, .062, seam, .003)); for (const x of [.0, -.95]) car.add(patch(body, x - .02, x + .13, .5, .53, chrome, .018, true, 4));
    car.add(patch(body, 1.0, 1.02, .66, 1, seam, .003)); car.add(patch(body, -1.86, -1.84, .66, 1, seam, .003));
    car.add(patch(body, 2.06, 2.29, .42, .6, lampW, .008), patch(body, -2.3, -2.02, .42, .62, lampR, .008));
    bar(car, .06, .13, 1.0, black, 2.31, .5, 0); bar(car, .05, .1, 1.3, black, 2.27, .33, 0); bar(car, .05, .03, 1.15, lampR, -2.335, .72, 0, .01); bar(car, .02, .12, .34, M("#D9DFE7"), -2.36, .58, 0, .01); bar(car, 4.1, .2, 1.45, black, 0, .33, 0);
    for (const s of [1, -1]) { bar(car, .16, .12, .2, paint, .83, 1.02, s * .98, .04); for (const x of [1.4, -1.4]) { const w = wheel(.335, .22, 5, chrome); w.position.set(x, .335, s * .81); if (s < 0) w.rotation.y = Math.PI; car.add(w); carWheels.push([w, s]); } }
  }

  /* ---------- The truck ---------- */
  const truck = new T.Group(), bed = new T.Group(), truckWheels = []; scene.add(truck); truck.add(bed, car);
  {
    const ct = curve([[1.72, 2.66], [2.1, 2.8], [2.9, 2.8], [3.2, 2.68], [3.78, 1.86]]);
    const cab = (x, t) => { const yt = ct(x), y1 = yt - .16, w = y => 1.1 - .12 * clamp((y - 1.8) / 1); if (t < .74) { const y = mix(.98, y1, t / .74); return [y, w(y)]; } const a = (t - .74) / .26 * Math.PI / 2; return [mix(y1, yt, Math.sin(a)), w(y1) * Math.pow(Math.max(0, Math.cos(a)), .42)]; };
    truck.add(loft(1.72, 3.78, 70, 26, cab, [white]));
    truck.add(patch(cab, 3.24, 3.72, .79, 1, glass, .012), patch(cab, 2.24, 3.12, .44, .7, glass, .01), patch(cab, 2.2, 2.21, .05, .72, seam, .004), patch(cab, 3.17, 3.18, .05, .6, seam, .004), patch(cab, 2.28, 2.44, .34, .36, chrome, .02));
    truck.add(patch(cab, 1.74, 3.6, .2, .235, paint, .006));
    bar(truck, .06, 1.6, 2.02, white, 1.74, 1.85, 0, .05); bar(truck, .05, .5, 1.3, glass, 1.7, 2.25, 0);
    const ht = curve([[3.5, 1.9], [4.4, 1.82], [5.08, 1.66]]), hood = (x, t) => { const u = clamp((x - 4.82) / .26), e = 1 - Math.sqrt(1 - u * u), yt = mix(ht(x), 1.3, e * .45), y1 = yt - .17, w = mix(1.02, .8, clamp((x - 3.5) / 1.58)) * (1 - .12 * e); if (t < .66) return [mix(1.02, y1, t / .66), w]; const a = (t - .66) / .34 * Math.PI / 2; return [mix(y1, yt, Math.sin(a)), w * Math.pow(Math.max(0, Math.cos(a)), .5)]; };
    truck.add(loft(3.5, 5.08, 50, 20, hood, [white]));
    bar(truck, .08, .64, 1.22, chrome, 5.07, 1.28, 0, .05); for (let i = 0; i < 6; i++) bar(truck, .04, .055, 1.06, black, 5.115, 1.06 + i * .088, 0, .01);
    bar(truck, .24, .3, 2.34, chrome, 5.2, .72, 0, .08); bar(truck, .03, .13, .36, M("#D9DFE7"), 5.335, .74, 0, .01);
    for (const s of [1, -1]) {
      const f = new T.Shape(); f.absarc(0, 0, .74, -.1, Math.PI + .1); f.absarc(0, 0, .6, Math.PI + .1, -.1, true);
      put(truck, new T.ExtrudeGeometry(f, { depth: .4, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 30 }), white, 4.2, .56, s > 0 ? .74 : -1.14);
      bar(truck, .42, .4, .34, white, 4.84, 1.16, s * .9, .09); bar(truck, .05, .2, .28, lampW, 5.06, 1.2, s * .9, .04); bar(truck, .06, .07, .28, lampA, 5.05, 1.02, s * .9, .02);
      bar(truck, 1.1, .1, .3, steel, 2.75, .62, s * 1.0); bar(truck, 1.1, .06, .24, steel, 2.75, .88, s * 1.06);
      cyl(truck, .25, 1.15, chrome, 1.05, .72, s * .84, "x"); bar(truck, 1.2, .48, .5, white, -.5, .76, s * .84, .04); bar(truck, .24, .03, .02, chrome, -.5, .86, s * 1.1, .01);
      bar(truck, .08, .44, .2, black, 3.5, 2.1, s * 1.36, .04); bar(truck, .04, .04, .36, black, 3.5, 2.28, s * 1.2, .015);
      bar(truck, 8.9, .24, .1, black, .35, .88, s * .42); bar(truck, .02, .56, .5, rubber, -3.05, .5, s * .86, .01);
      cyl(truck, .07, 1.7, chrome, 1.5, 2.2, s * .86, "y");
      for (const x of [4.2, -2.2]) for (const d of x < 0 ? [.62, .95] : [.94]) { const w = wheel(.5, .27, 8, chrome); w.position.set(x, .5, s * d); if (s < 0) w.rotation.y = Math.PI; truck.add(w); truckWheels.push([w, s]); }
      glow(truck, "#FFEBC4", 1.5, 5.15, 1.2, s * .9);
      const cone = new T.Mesh(new T.ConeGeometry(1.5, 8, 32, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float h;void main(){gl_FragColor=vec4(vec3(1.,.93,.78)*pow(h,2.6)*.11,1.);}" }));
      cone.geometry.translate(0, -4, 0); cone.rotation.z = Math.PI / 2 - .05; cone.position.set(5.1, 1.2, s * .9); truck.add(cone);
    }
    cyl(truck, .05, 1.9, steel, 4.2, .5, 0); cyl(truck, .09, 1.6, steel, -2.2, .5, 0);
    for (const z of [-.7, -.35, 0, .35, .7]) bar(truck, .12, .05, .12, lampA, 2.95, 2.83, z, .02);
    bar(truck, .3, .06, 1.4, black, 2.3, 2.84, 0);
    /* frame behind the cab and the sliding bed; the bed's origin is its pivot */
    for (const z of [-1, 1]) bar(truck, .08, 1.2, .08, steel, 1.56, 1.95, z); for (const y of [1.75, 2.15, 2.52]) bar(truck, .06, .06, 2.05, steel, 1.56, y, 0);
    bar(bed, 6.3, .1, 2.42, deckM, 1.5, .13, 0, .02); bar(bed, .34, .05, 2.4, steel, -1.78, .1, 0, .02, -.16);
    for (const s of [1, -1]) { bar(bed, 6.5, .17, .07, white, 1.45, .14, s * 1.24, .02); bar(bed, 6.2, .14, .12, black, 1.5, .02, s * .5); for (let i = 0; i < 5; i++) bar(bed, .09, .05, .02, lampA, -1 + i * 1.3, .14, s * 1.285, .01); bar(bed, .04, .1, .3, lampR, -1.72, .0, s * .95, .01); bar(bed, .16, .1, .28, M("#E8B23A", { roughness: .6 }), 2.64, .23, s * .81, .02); }
    for (let i = 0; i < 14; i++) bar(bed, .025, .012, 2.3, steel, -1.3 + i * .44, .185, 0, .005);
    cyl(bed, .13, .7, steel, 4.3, .36, 0); bar(bed, .3, .3, .16, black, 4.3, .3, .42); bar(bed, .3, .3, .16, black, 4.3, .3, -.42);
  }
  const cable = put(truck, new T.CylinderGeometry(.014, .014, 1, 6), steel, 0, 0, 0);
  const beacons = [-.45, .45].map(z => { const m = bar(truck, .24, .13, .42, lit("#FF9A1F", 2), 2.3, 2.93, z, .05); m.userData.g = glow(truck, "#FF9A1F", 2, 2.3, 2.95, z, 0); return m; });
  const beaconL = new T.PointLight("#FF9A1F", 0, 14, 1.6); beaconL.position.set(1.4, 3.3, 0); truck.add(beaconL);

  /* ---------- The road ---------- */
  const ground = new T.Mesh(new T.PlaneGeometry(220, 160), new T.MeshPhysicalMaterial({ color: "#1A2433", roughness: .62, metalness: 0, specularIntensity: .3, envMapIntensity: .3 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const many = (geo, mat, n, f) => { const m = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(); m.frustumCulled = false; for (let i = 0; i < n; i++) { f(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } scene.add(m); return m; };
  const flat = (w, d) => new T.BoxGeometry(w, .012, d), mark = new T.MeshStandardMaterial({ color: "#B9C8DA", roughness: .7, emissive: "#6E83A0", emissiveIntensity: .25 });
  const dashes = many(flat(2.6, .13), mark, 20, (o, i) => o.position.set((i - 10) * 7, .006, 2.5)), edge = new T.Mesh(flat(220, .12), mark); edge.position.set(0, .006, -2.6); scene.add(edge); const edge2 = edge.clone(); edge2.position.z = 7.4; scene.add(edge2);
  const posts = many(new T.BoxGeometry(.09, .75, .09), steel, 40, (o, i) => o.position.set((i - 20) * 3.5, .37, -4.1)); const rail = new T.Mesh(new T.BoxGeometry(220, .26, .06), steel); rail.position.set(0, .68, -4.02); scene.add(rail);
  const poles = many(new T.CylinderGeometry(.06, .09, 7, 8), M("#26374F"), 8, (o, i) => o.position.set((i - 4) * 21, 3.5, -5.2)), heads = many(new T.BoxGeometry(.28, .08, 1.1), lit("#FFE3B0", 4), 8, (o, i) => o.position.set((i - 4) * 21, 7, -4.6));
  const block = new T.BoxGeometry(1, 1, 1), tone = [new T.Color("#081424"), new T.Color("#14273F")]; block.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: block.attributes.position.count }, (_, i) => tone[block.attributes.position.getY(i) > 0 ? 1 : 0].toArray()).flat(), 3)); /* buildings fade into the dark at street level */
  const city = many(block, new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }), 60, (o, i) => { const h = 3 + (i * 37 % 11); o.position.set((i - 30) * 4.6, h / 2, -38 - (i * 13 % 9)); o.scale.set(3.6 + i % 3, h, 4); });
  const win = many(new T.PlaneGeometry(.34, .42), new T.MeshBasicMaterial({ color: "#54503F", fog: false, toneMapped: false }), 150, (o, i) => o.position.set((i * 7.31 % 250) - 125, 1 + (i * 3.7 % 7), -33.5 - (i % 3) * .2));

  /* ---------- Light ---------- */
  scene.add(new T.HemisphereLight("#7FA6DD", "#0A1220", .55));
  const key = new T.SpotLight("#E6F0FF", 520, 40, .62, .7, 2); key.position.set(5, 13, 8); key.target.position.set(0, .5, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.camera.near = 5; key.shadow.camera.far = 32; scene.add(key, key.target);
  const rim = new T.DirectionalLight("#86B2F5", 1.6); rim.position.set(-8, 6, -9); scene.add(rim);
  const passing = [0, 1].map(() => { const l = new T.PointLight("#FFDDA6", 60, 16, 1.7); scene.add(l); return l; });
  const road = new T.SpotLight("#FFF0D2", 130, 24, .5, .8, 1.6); road.position.set(5.2, 1.3, 0); road.target.position.set(14, -.6, 0); truck.add(road, road.target);

  /* ---------- Loading: 0 = car on the road with the bed down, 1 = loaded and level ---------- */
  const PIV = new T.Vector3(-3.2, 1.06, 0), TAIL = -1.93, v = new T.Vector3(), v2 = new T.Vector3();
  let q = still ? 1 : 0, goal = 1, cur = { slide: 0, th: 0 };
  const onPath = (d, out) => {
    const { slide, th } = cur, px = l => [PIV.x + (l - slide) * Math.cos(th) - .19 * Math.sin(th), PIV.y + (l - slide) * Math.sin(th) + .19 * Math.cos(th)];
    if (d >= 0) { const [x, y] = px(TAIL + d); return out.set(x, Math.max(0, y), 0); }
    const [x, y] = px(TAIL); return out.set(x + d, Math.max(0, y + d * .5), 0);
  };
  const pose = () => {
    const a = 1 - ease(clamp((q - .6) / .4)), d = mix(-1.75, 4.93, ease(clamp(q / .6)));
    cur = { slide: 2.75 * a, th: Math.asin(1.12 / (2.75 - TAIL)) * a };
    bed.position.set(PIV.x - cur.slide * Math.cos(cur.th), PIV.y - cur.slide * Math.sin(cur.th), 0); bed.rotation.z = cur.th;
    onPath(d, v); onPath(d - 2.8, v2); car.position.set((v.x + v2.x) / 2, (v.y + v2.y) / 2, 0); car.rotation.z = Math.atan2(v.y - v2.y, v.x - v2.x);
    carWheels.forEach(([w, s]) => w.rotation.z = -s * d / .335);
    truck.updateMatrixWorld(true);
    v.set(4.1, .36, 0); bed.localToWorld(v); v2.set(2.3, .4, 0); car.localToWorld(v2); const len = v.distanceTo(v2); cable.position.copy(v).add(v2).multiplyScalar(.5); cable.scale.y = len; cable.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v2.sub(v).normalize());
  };

  /* ---------- View: drag, arrow keys and a little cursor movement ---------- */
  const BASE = .98; let yaw = BASE + (still ? 0 : .22), yawTo = BASE, pitch = .17, pitchTo = .17, mx = 0, my = 0, sx = 0, sy = 0, W = 1, H = 1, drag = null, offset = 0, speed = 0, t = 0, textW = 600;
  const say = () => { const deg = Math.round(((yawTo - BASE) * 180 / Math.PI % 360 + 360) % 360); box.setAttribute("aria-valuenow", deg); box.setAttribute("aria-valuetext", `Turned ${deg} degrees`); };
  box.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); box.classList.add("drag"); hero.classList.add("turned"); });
  box.addEventListener("pointermove", e => { if (!drag) return; yawTo += (e.clientX - drag.x) * (W < 700 ? .009 : .0062); if (e.pointerType === "mouse") pitchTo = clamp(pitchTo + (e.clientY - drag.y) * .003, .06, .62); drag = { x: e.clientX, y: e.clientY }; say(); wake(); });
  for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => { drag = null; box.classList.remove("drag"); });
  box.addEventListener("keydown", e => { const d = { ArrowLeft: -.26, ArrowRight: .26 }[e.key]; if (d) { e.preventDefault(); yawTo += d; } else if (e.key === "Home") { e.preventDefault(); yawTo = BASE; pitchTo = .17; } else return; say(); wake(); });
  if (!still) hero.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  btn.addEventListener("click", () => { goal = goal ? 0 : 1; btn.textContent = goal ? "Unload the car" : "Load the car"; if (still) q = goal; wake(); });

  const size = () => {
    W = box.clientWidth; H = box.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H;
    const narrow = W < 1000; camera.userData = { narrow, R: narrow ? clamp(17.5 / Math.min(1.5, W / H) ** .72, 22.5, 34) : clamp(26 / (W / H) ** .35, 20, 25) };
    camera.setViewOffset(W, H, narrow ? -W * .02 : -W * .15, narrow ? -H * (W > H ? .26 : .23) : -H * .12, W, H); camera.updateProjectionMatrix(); const r = document.createRange(); r.selectNodeContents(head); textW = r.getBoundingClientRect().width; draw(); wake();
  };
  const label = pin.querySelector("i"), words = hero.querySelector(".acts"), head = hero.querySelector("h1 .ln:last-of-type > span");
  const draw = () => {
    pose();
    const R = camera.userData.R + (1 - ease(q)) * 4, y = yaw + sx * .16 + (camera.userData.narrow ? (1 - ease(q)) * (W < H ? 1.8 : 1.3) : 0), p = clamp(pitch + sy * .06, .05, .7), tx = mix(camera.userData.narrow ? -3.6 : -1.7, .15, ease(q));
    camera.position.set(tx + Math.cos(y) * Math.cos(p) * R, 1.1 + Math.sin(p) * R, Math.sin(y) * Math.cos(p) * R); camera.lookAt(tx, 1.15, 0);
    const wrap = s => offset % s;
    dashes.position.x = -wrap(7); posts.position.x = -wrap(3.5); poles.position.x = heads.position.x = -wrap(21); city.position.x = win.position.x = -(offset * .02 % 4.6);
    passing.forEach((l, i) => l.position.set(i * 21 - wrap(21), 6.6, -3.2));
    truckWheels.forEach(([w, s]) => w.rotation.z = -s * offset / .5);
    const work = still ? 0 : clamp(1 - speed / 2), b = Math.sin(t * 7); beacons.forEach((m, i) => { const k = work * clamp((i ? b : -b) * 1.6); m.material.emissiveIntensity = .5 + k * 7; m.userData.g.material.opacity = k * .75; }); beaconL.intensity = work * 22 * Math.abs(b);
    renderer.render(scene, camera);
    v.set(-.2, 1.5, 0); car.localToWorld(v).project(camera);
    const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H, h = camera.userData.narrow ? 54 : 96;
    pin.style.transform = `translate(${px.toFixed(1)}px, ${(py - h).toFixed(1)}px)`; pin.style.height = h + "px"; pin.classList.toggle("flip", px > W - 270);
    const clear = py - h > words.offsetTop + words.offsetHeight + 8 || (!camera.userData.narrow && px > words.offsetLeft + textW + 24);
    pin.classList.toggle("on", px > 16 && px < W - 16 && clear);
    const s = q > .985 ? "Stage 5 of 8, on the way to storage" : goal ? "Stage 4 of 8, being loaded" : q > .02 ? "Being unloaded" : "On the road, ready to load"; if (label.textContent !== s) label.textContent = s;
  };
  let on = true, run = false, last = 0, quiet = 0;
  const frame = now => {
    if (!on || document.hidden) { run = false; return; }
    const dt = last ? clamp((now - last) / 1000, 0, .05) : 0; last = now; /* never negative: the first frame can be stamped before the scene finished starting */ t += dt;
    const k = 1 - Math.exp(-dt * 5);
    if (goal > q) q = Math.min(1, q + dt / 5.6); else if (speed < .4) q = Math.max(goal, q - dt / 5.6); /* stop before unloading */
    yaw += (yawTo - yaw) * k * (t < 3 && !hero.classList.contains("turned") ? .28 : 1); pitch += (pitchTo - pitch) * k; sx += (mx - sx) * k * .6; sy += (my - sy) * k * .6;
    speed += ((q >= 1 && goal && !still ? 8.5 : 0) - speed) * (1 - Math.exp(-dt * (q >= 1 ? .8 : 3))); offset += speed * dt;
    draw();
    quiet = still && Math.abs(yaw - yawTo) < .0005 && Math.abs(pitch - pitchTo) < .0005 ? quiet + 1 : 0;
    if (quiet > 2) { run = false; return; }
    requestAnimationFrame(frame);
  };
  function wake() { if (!run) { run = true; quiet = 0; last = 0; requestAnimationFrame(frame); } }

  const el = renderer.domElement; el.setAttribute("aria-hidden", "true"); box.prepend(el);
  el.addEventListener("webglcontextlost", () => { on = false; fallback(); });
  size(); new ResizeObserver(size).observe(box);
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(hero);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  hero.classList.add("ready"); say(); wake();
  hero.scene3d = { set(n) { q = goal = n; speed = n ? 8.5 : 0; yaw = yawTo; draw(); }, turn(a) { yaw = yawTo = BASE + a; draw(); }, tris: () => renderer.info.render };
};

/* No WebGL, or the library did not load: show the photo instead */
function fallback() { const im = hero.querySelector("[data-src]"); if (im && !im.src) im.src = im.dataset.src; hero.classList.remove("ready"); hero.classList.add("photo"); }
start().catch(e => { console.warn("3D scene not available, showing the photo.", e.message); fallback(); });
