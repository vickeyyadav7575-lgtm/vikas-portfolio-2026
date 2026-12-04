/* Procedural vehicles, shared by the road scene and the vehicle viewer. Every shape is made in code. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const models = (T, { withTruck = true } = {}) => {
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, side: T.DoubleSide, ...o });
  const paint = new T.MeshPhysicalMaterial({ color: "#2A78F0", metalness: .4, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide });
  const white = new T.MeshPhysicalMaterial({ color: "#DDE5EE", metalness: .1, roughness: .35, clearcoat: .9, clearcoatRoughness: .08, side: T.DoubleSide });
  const glass = new T.MeshPhysicalMaterial({ color: "#060B13", roughness: .06, metalness: .2, clearcoat: 1, side: T.DoubleSide });
  const black = M("#0B0F16", { roughness: .7 }), rubber = M("#0C0E12", { roughness: .88 }), steel = M("#8D9AAB", { metalness: .9, roughness: .34 }), chrome = M("#D5DDE7", { metalness: 1, roughness: .14 }), deckM = M("#5C6A7C", { metalness: .75, roughness: .42 }), seam = M("#07162F", { roughness: .9 });
  const lit = (c, k) => new T.MeshStandardMaterial({ color: "#000", emissive: c, emissiveIntensity: k, side: T.DoubleSide });
  const lampW = lit("#FFF3DC", 5), lampR = lit("#D81E14", .9), lampA = lit("#FF9A1F", 3.4);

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
  const truck = new T.Group(), bed = new T.Group(), truckWheels = []; truck.add(bed);
  if (withTruck) {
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
  return { M, lit, paint, white, glass, black, steel, chrome, rubber, rounded, put, bar, cyl, car, carWheels, truck, truckWheels };
};
