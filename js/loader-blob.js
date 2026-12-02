/* Loader orb: a glowing golden plasma sphere with energy filaments streaming outward.
   One WebGL fragment shader (no libraries): rotating, domain-warped ridged noise gives the
   bright veins inside the orb, and the same noise bent around the orb gives the tendrils.
   window.GoldBlob.init(canvas, { low }) returns { render(state, time), resize(), destroy() } or null (no WebGL). */
(() => {
  "use strict";

  const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#ifdef LOW
#define OCT 3
#else
#define OCT 5
#endif
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime, uScale, uEnergy, uBurst;

float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCT; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
float ridge(float n){ return 1.0 - abs(2.0 * n - 1.0); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

void main(){
  float t = uTime;
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.y);
  uv -= uMouse * 0.025;                                   // the whole orb leans very slightly toward the cursor

  float R = 0.30 * uScale * (1.0 + 0.022 * sin(t * 1.25)) * (1.0 + uBurst * 0.45);
  float r = length(uv);
  vec3 col = vec3(0.0);
  vec3 inner = vec3(0.0);

  if (r < R + 0.01) {
    /* inside: a turning sphere of molten plasma */
    vec2 q = uv / max(R, 1e-4);
    float z = sqrt(max(1.0 - dot(q, q), 0.0));
    vec3 n = vec3(q, z);
    n.xz = rot(t * 0.11) * n.xz;
    n.yz = rot(0.35 + 0.1 * sin(t * 0.2)) * n.yz;
    vec3 p = n * 2.1;
    vec3 w = vec3(fbm(p + vec3(0.0, t * 0.09, 0.0)), fbm(p + vec3(5.2, 1.3, t * 0.07)), fbm(p + vec3(9.1, t * 0.06, 2.7)));
    float f = fbm(p + w * 1.7 + vec3(t * 0.05));
    float veins = pow(ridge(fbm(p * 1.25 + w * 1.4 - vec3(0.0, t * 0.08, 0.0))), 5.0);
    float cloud = smoothstep(0.25, 0.85, f);
    vec3 deep = vec3(0.78, 0.30, 0.0), gold = vec3(1.0, 0.62, 0.08);
    inner = mix(deep, gold, cloud) * (0.55 + 0.7 * f);
    inner += veins * vec3(1.0, 0.86, 0.45) * 1.05;
    inner *= 0.8 + 0.3 * z;                               // roundness
    inner += pow(1.0 - z, 2.4) * vec3(1.0, 0.58, 0.1) * 0.7;   // glowing amber limb
    inner = mix(inner, vec3(1.0, 0.88, 0.55) * 1.5, uBurst * 0.55);
  }

  /* outside: glow and filaments that stream away and slowly drift */
  float d = max(r - R, 0.0);
  float edgeMask = smoothstep(1.0, 0.42, r);               // everything dies out before the canvas edge
  float glow = exp(-d * 5.5) * 0.42 + exp(-d * 20.0) * 0.85;
  vec3 halo = vec3(1.0, 0.52, 0.08) * glow * (0.55 + 0.45 * uScale);

  float ang = atan(uv.y, uv.x);
  float bend = ang + 0.16 * sin(r * 3.0 + t * 0.16) + 1.5 * (fbm(vec3(uv * 1.3, t * 0.04)) - 0.5);
  vec3 pp = vec3(cos(bend) * 2.6, sin(bend) * 2.6, r * 0.8 - t * 0.07);
  float tendril = pow(ridge(fbm(pp)), 8.0);
  float tendril2 = pow(ridge(fbm(pp * 1.8 + 7.0)), 11.0);
  float fade = exp(-d * 1.9) * smoothstep(0.0, 0.05, d) * uEnergy * (1.0 + uBurst * 0.5);
  vec3 fil = vec3(1.0, 0.5, 0.08) * (tendril * 1.5 + tendril2 * 0.9) * fade;
  fil += vec3(0.1, 0.34, 0.34) * tendril * smoothstep(0.3, 0.8, d) * 0.25 * uEnergy;   // a cool trace far out, as in the reference

  float m = smoothstep(R, R - 0.006, r);                  // orb vs. surroundings, no dark seam
  col = mix((halo + fil) * edgeMask, inner + halo * 0.12, m);

  /* sparse embers */
  vec2 g = floor(uv * 70.0);
  float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
  float star = step(0.9965, h) * smoothstep(0.34, 0.9, r) * (0.5 + 0.5 * sin(t * 1.5 + h * 60.0));
  col += vec3(1.0, 0.7, 0.3) * star * 0.5 * uEnergy;

  col = 1.0 - exp(-col * 1.35);
  float alpha = clamp(max(col.r, max(col.g, col.b)) * 1.15, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  function init(canvas, opts) {
    const o = Object.assign({ low: false, maxDpr: 1.5 }, opts);
    let gl = null;
    try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }); } catch (e) {}
    if (!gl) return null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, (o.low ? "#define LOW 1\n" : "") + FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uMouse", "uTime", "uScale", "uEnergy", "uBurst"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMove = (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = -((e.clientY / innerHeight) * 2 - 1); };
    if (!o.low) addEventListener("mousemove", onMove, { passive: true });

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, o.low ? 1 : o.maxDpr);
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    resize();

    /* state: { s: orb size 0..1, energy: filaments 0..1, burst: final flare 0..1 } */
    function render(st, time) {
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform2f(U.uMouse, mx, my);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uScale, st.s);
      gl.uniform1f(U.uEnergy, st.energy);
      gl.uniform1f(U.uBurst, st.burst);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function destroy() {
      removeEventListener("mousemove", onMove);
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    }
    return { render, resize, destroy };
  }

  window.GoldBlob = { init };
})();
