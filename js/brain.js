// A brain made of neurons. It trains as the About section is read (noise settles into a brain),
// turns toward the cursor, fires where the cursor is, rotates on drag and sends a signal on click.
// WebGL when available, a lighter 2D drawing otherwise.

const AMBER = [0.949, 0.69, 0.29];

async function loadBrain(url) {
  // the neuron data is shipped as base64 text
  const txt = await fetch(url).then(r => { if (!r.ok) throw new Error('brain ' + r.status); return r.text(); });
  const bin = atob(txt.trim()); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const buf = bytes.buffer;
  const dv = new DataView(buf);
  const n = dv.getUint32(0, true), e = dv.getUint32(4, true);
  let off = 8;
  const q = new Int16Array(buf.slice(off, off + n * 6)); off += n * 6;
  const info = new Uint8Array(buf.slice(off, off + n * 2)); off += n * 2;
  const nq = new Int8Array(buf.slice(off, off + n * 3)); off += n * 3 + (n % 2);
  const ed = new Uint16Array(buf.slice(off, off + e * 4));
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), gro = new Float32Array(n), seed = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) { pos[i] = q[i] / 32000; nrm[i] = nq[i] / 127; }
  for (let i = 0; i < n; i++) { gro[i] = info[i * 2] / 255; seed[i] = (info[i * 2 + 1] % 85) / 84; }
  // neighbours, for signals that travel along the links
  const deg = new Uint16Array(n);
  for (let k = 0; k < e; k++) { deg[ed[k * 2]]++; deg[ed[k * 2 + 1]]++; }
  const start = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) start[i + 1] = start[i] + deg[i];
  const adj = new Uint16Array(start[n]); const fill = start.slice(0, n);
  for (let k = 0; k < e; k++) { const a = ed[k * 2], b = ed[k * 2 + 1]; adj[fill[a]++] = b; adj[fill[b]++] = a; }
  return { n, e, pos, nrm, gro, seed, edges: ed, start, adj };
}

// deterministic scatter for the untrained state
function scatter(n) {
  const out = new Float32Array(n * 3);
  let s = 1234567;
  const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = 0.55 + Math.cbrt(rnd()) * 0.95;
    const k = Math.sqrt(1 - u * u);
    out[i * 3] = Math.cos(t) * k * r * 1.15; out[i * 3 + 1] = u * r * 0.85; out[i * 3 + 2] = Math.sin(t) * k * r * 1.15;
  }
  return out;
}

const VS_POINT = `
attribute vec3 aPos; attribute vec3 aInit; attribute vec3 aNrm; attribute vec2 aInfo;
uniform mat3 uR; uniform vec2 uCenter; uniform float uScale; uniform float uTrain; uniform float uTime;
uniform vec2 uMouse; uniform float uHover; uniform vec3 uWave; uniform float uDpr; uniform float uSize; uniform float uGain; uniform float uFire; uniform float uGlam; uniform float uOn;
varying float vB; varying float vHot;
void main(){
  float seed = aInfo.y;
  float conv = smoothstep(0.12 + seed * 0.55, 0.42 + seed * 0.55, uTrain);
  vec3 jit = vec3(sin(uTime * 1.7 + seed * 40.0), cos(uTime * 1.3 + seed * 70.0), sin(uTime * 1.1 + seed * 90.0)) * 0.035 * (1.0 - conv);
  vec3 p = mix(aInit, aPos, conv * conv * (3.0 - 2.0 * conv)) + jit;
  vec3 q = uR * p;
  float persp = 2.8 / (2.8 - q.z);
  vec2 sp = uCenter + vec2(q.x, -q.y) * uScale * persp;
  vec3 n = uR * aNrm;
  float lam = max(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
  float fres = pow(1.0 - abs(n.z), 2.2);
  float depth = clamp((q.z + 1.0) * 0.5, 0.0, 1.0);
  float b = (0.10 + 0.55 * pow(lam, 1.5) + 0.85 * fres) * (1.0 - 0.75 * aInfo.x) * (0.4 + 0.6 * depth);
  if (n.z < -0.15) b *= 0.4;
  float flick = 0.18 + 0.12 * sin(uTime * 3.0 + seed * 60.0);
  b = mix(flick, b, conv);
  float d = distance(sp, uMouse);
  float h = exp(-d * d / (90.0 * 90.0 * uDpr * uDpr)) * uHover;
  float age = uTime - uWave.z;
  float ring = age > 0.0 ? exp(-pow((distance(sp, uWave.xy) - age * 520.0 * uDpr) / (34.0 * uDpr), 2.0)) * exp(-age * 1.1) : 0.0;
  // neurons fire: each one flashes now and then, more often while the page is scrolling
  float fire = pow(max(0.0, sin(uTime * (1.3 + seed * 2.7) + seed * 157.0)), 28.0 - 16.0 * clamp(uFire, 0.0, 1.0)) * uFire * conv;
  // fully trained: waves of light sweep the brain and neurons blink on and off
  float wave = pow(0.5 + 0.5 * sin(uTime * 1.4 - (q.x * 2.4 + q.y * 1.6)), 6.0);
  float blink = step(0.64, fract(sin(seed * 91.7 + floor(uTime * 0.8 + seed * 3.0) * 12.9898) * 43758.5453));
  vHot = h + ring + fire * 1.4 + uGlam * uOn * (wave * 0.7 + blink * 0.55);
  vB = b * uGain + vHot * 1.1;
  gl_Position = vec4((sp / (0.5 * uRes) - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
  gl_PointSize = (uSize * (0.75 + 0.7 * depth) + vHot * 2.5 * uDpr) * persp;
}`;

const FS_POINT = `
precision mediump float; varying float vB; varying float vHot;
void main(){
  vec2 c = gl_PointCoord - 0.5; float r2 = dot(c, c) * 4.0;
  float a = exp(-r2 * 3.2);
  vec3 col = mix(vec3(${AMBER.join(',')}), vec3(1.0, 0.93, 0.78), clamp(vHot * 0.7, 0.0, 1.0));
  vec3 c3 = col * vB * a; gl_FragColor = vec4(c3, max(c3.r, max(c3.g, c3.b)));
}`;

const VS_LINE = `
attribute vec3 aPos; attribute vec3 aInit; attribute vec3 aNrm; attribute vec2 aInfo;
uniform mat3 uR; uniform vec2 uCenter; uniform float uScale; uniform float uTrain; uniform float uLink;
uniform vec2 uMouse; uniform float uHover; uniform float uDpr; uniform float uGain;
varying float vA;
void main(){
  float conv = smoothstep(0.12 + aInfo.y * 0.55, 0.42 + aInfo.y * 0.55, uTrain);
  vec3 p = mix(aInit, aPos, conv);
  vec3 q = uR * p;
  float persp = 2.8 / (2.8 - q.z);
  vec2 sp = uCenter + vec2(q.x, -q.y) * uScale * persp;
  vec3 n = uR * aNrm;
  float depth = clamp((q.z + 1.0) * 0.5, 0.0, 1.0);
  float fres = pow(1.0 - abs(n.z), 2.0);
  float show = smoothstep(0.45, 0.95, uTrain) * conv * conv;
  float d = distance(sp, uMouse);
  float h = exp(-d * d / (110.0 * 110.0 * uDpr * uDpr)) * uHover;
  vA = (0.05 + 0.10 * fres) * (0.3 + 0.7 * depth) * (1.0 - 0.6 * aInfo.x) * show * uLink * uGain + h * 0.35 * show;
  gl_Position = vec4((sp / (0.5 * uRes) - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
}`;

const FS_LINE = `precision mediump float; varying float vA; void main(){ vec3 c3 = vec3(${AMBER.join(',')}) * vA; gl_FragColor = vec4(c3, max(c3.r, max(c3.g, c3.b))); }`;

const VS_PULSE = `
attribute vec3 aPos; attribute float aLife;
uniform mat3 uR; uniform vec2 uCenter; uniform float uScale; uniform float uDpr;
varying float vL;
void main(){
  vec3 q = uR * aPos; float persp = 2.8 / (2.8 - q.z);
  vec2 sp = uCenter + vec2(q.x, -q.y) * uScale * persp;
  vL = aLife * (0.35 + 0.65 * clamp((q.z + 1.0) * 0.5, 0.0, 1.0));
  gl_Position = vec4((sp / (0.5 * uRes) - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
  gl_PointSize = 7.0 * uDpr * persp;
}`;
const FS_PULSE = `precision mediump float; varying float vL;
void main(){ vec2 c = gl_PointCoord - 0.5; float a = exp(-dot(c, c) * 18.0); vec3 c3 = vec3(1.0, 0.86, 0.6) * a * vL; gl_FragColor = vec4(c3, max(c3.r, max(c3.g, c3.b))); }`;

function rotation(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // Rx(pitch) * Ry(yaw), column-major for WebGL
  const m = [cy, 0, sy, sp * sy, cp, -sp * cy, -cp * sy, sp, cp * cy];
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}
const apply = (r, x, y, z) => [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];

export async function mountBrain(canvas, opts = {}) {
  const B = await loadBrain(opts.url || 'assets/brain.b64.txt');
  const init = scatter(B.n);
  const reduce = opts.reduce;
  const fine = matchMedia('(pointer: fine)').matches;
  const state = { train: 0, hover: 0, mx: -9999, my: -9999, px: 0, py: 0, yawDrag: 0, vel: 0, drag: false, lastX: 0, wave: [-9999, -9999, -99], visible: false, gain: 0.5, fire: 0, speed: 0, glam: 0 };
  let W = 1, H = 1, dpr = 1, time = 0;

  let gl = null;
  try { gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
  if (opts.force2d) gl = null;

  /* ---------- WebGL ---------- */
  let progP, progL, progQ, buf = {}, pulses = null;
  const NP = fine ? 140 : 70;
  function compile(vs, fs) {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    p.u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) });
    return p;
  }
  // every vertex shader gets the canvas size
  const fix = (s) => s.replace('void main(){', 'uniform vec2 uRes;\nvoid main(){');
  function setupGL() {
    progP = compile(fix(VS_POINT), FS_POINT);
    progL = compile(fix(VS_LINE), FS_LINE);
    progQ = compile(fix(VS_PULSE), FS_PULSE);
    const info = new Float32Array(B.n * 2);
    for (let i = 0; i < B.n; i++) { info[i * 2] = B.gro[i]; info[i * 2 + 1] = B.seed[i]; }
    const mkb = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
    buf.pos = mkb(B.pos); buf.init = mkb(init); buf.nrm = mkb(B.nrm); buf.info = mkb(info);
    buf.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, B.edges, gl.STATIC_DRAW);
    buf.pulse = gl.createBuffer(); pulses = new Float32Array(NP * 4);
  }
  function bindAttrs(p) {
    const a = (name, b, size) => { const loc = gl.getAttribLocation(p, name); if (loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
    a('aPos', buf.pos, 3); a('aInit', buf.init, 3); a('aNrm', buf.nrm, 3); a('aInfo', buf.info, 2);
  }
  function common(p, R, cx, cy, sc) {
    gl.uniformMatrix3fv(p.u.uR, false, R); gl.uniform2f(p.u.uCenter, cx, cy); gl.uniform1f(p.u.uScale, sc);
    gl.uniform2f(p.u.uRes, canvas.width, canvas.height); gl.uniform1f(p.u.uDpr, dpr);
    gl.uniform2f(p.u.uMouse, state.mx * dpr, (state.my) * dpr); gl.uniform1f(p.u.uHover, state.hover);
  }

  /* ---------- signals travelling along links ---------- */
  const walkers = Array.from({ length: NP }, () => ({ a: 0, b: 0, t: 1, life: 0 }));
  function respawn(w, near) {
    let a = near != null ? near : (Math.random() * B.n) | 0;
    const s = B.start[a], e = B.start[a + 1];
    if (e === s) { w.life = 0; return; }
    w.a = a; w.b = B.adj[s + ((Math.random() * (e - s)) | 0)]; w.t = 0; w.life = 1; w.hops = 6 + ((Math.random() * 10) | 0);
  }
  function stepWalkers(dt, rate) {
    for (const w of walkers) {
      if (w.life <= 0) { if (Math.random() < rate * dt) respawn(w); continue; }
      w.t += dt * 7;
      while (w.t >= 1 && w.life > 0) {
        w.t -= 1; w.hops--;
        if (w.hops <= 0) { w.life = 0; break; }
        const s = B.start[w.b], e = B.start[w.b + 1];
        const nb = B.adj[s + ((Math.random() * (e - s)) | 0)];
        w.a = w.b; w.b = nb;
      }
    }
  }

  /* ---------- 2D fallback ---------- */
  let g2 = null; const sub = [];
  if (!gl) { g2 = canvas.getContext('2d'); for (let i = 0; i < B.n; i += 4) sub.push(i); }

  if (gl) { try { setupGL(); } catch (err) { console.warn('brain: WebGL setup failed, using 2D', err); gl = null; g2 = canvas.getContext('2d'); for (let i = 0; i < B.n; i += 4) sub.push(i); } }

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(devicePixelRatio || 1, gl ? 1.75 : 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  resize();

  function frame(dt) {
    time += dt;
    // cursor smoothing and drag inertia
    state.hover += ((state.inside ? 1 : 0) - state.hover) * Math.min(1, dt * 6);
    if (!state.drag) { state.yawDrag += state.vel * dt; state.vel *= Math.exp(-dt * 2.5); }
    const yaw = Math.PI / 2 + 0.55 * Math.sin(time * 0.13) + state.px * 0.35 + state.yawDrag;
    const pitch = 0.2 + state.py * 0.14;
    const R = rotation(yaw, pitch);
    const cx = canvas.width * 0.54, cy = canvas.height * 0.47;
    const sc = Math.min(canvas.width * 0.37, canvas.height * 0.5);
    const trained = state.train > 0.92;
    // scrolling makes it fire harder; the glow builds as it trains
    state.speed *= Math.exp(-dt * 2.2);
    state.glam += ((state.train >= 0.995 ? 1 : 0) - state.glam) * Math.min(1, dt * 2);
    // trained: the whole brain flashes on and off like stage lights (on, off, double flash, off)
    const ph = (time % 3.6) / 3.6;
    const on = ph < 0.42 ? 1 : ph < 0.55 ? 0 : ph < 0.68 ? 1 : ph < 0.76 ? 0 : ph < 0.86 ? 1 : 0;
    state.on = state.glam > 0.05 ? on : 1;
    const base = Math.min(1.5, 0.6 + state.train * 0.75 + state.speed * 0.4);
    const want = state.glam > 0.05 ? base * (1 - state.glam) + state.glam * (on ? 1.75 : 0.22) : base;
    state.gain += (want - state.gain) * Math.min(1, dt * (state.glam > 0.05 ? 7 : 4));
    state.fire += (Math.min(1, 0.15 + state.train * 0.85 + state.speed) - state.fire) * Math.min(1, dt * 4);
    stepWalkers(dt, state.train > 0.12 ? (0.6 + state.train * 6 + state.glam * 6) * (1 + state.speed * 6) : 0);

    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      // links
      gl.useProgram(progL); bindAttrs(progL); common(progL, R, cx, cy, sc);
      gl.uniform1f(progL.u.uTrain, state.train); gl.uniform1f(progL.u.uLink, 1); gl.uniform1f(progL.u.uGain, state.gain);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.idx); gl.drawElements(gl.LINES, B.e * 2, gl.UNSIGNED_SHORT, 0);
      // neurons
      gl.useProgram(progP); bindAttrs(progP); common(progP, R, cx, cy, sc);
      gl.uniform1f(progP.u.uTrain, state.train); gl.uniform1f(progP.u.uTime, time); gl.uniform1f(progP.u.uGain, state.gain); gl.uniform1f(progP.u.uFire, state.fire); gl.uniform1f(progP.u.uGlam, state.glam); gl.uniform1f(progP.u.uOn, state.on ?? 1);
      gl.uniform3f(progP.u.uWave, state.wave[0] * dpr, state.wave[1] * dpr, state.wave[2]);
      gl.uniform1f(progP.u.uSize, 2.0 * dpr * Math.min(1.3, Math.max(0.8, sc / (360 * dpr))));
      gl.drawArrays(gl.POINTS, 0, B.n);
      // signals
      let k = 0;
      for (const w of walkers) {
        if (w.life <= 0) continue;
        const a = w.a * 3, b = w.b * 3, t = w.t;
        pulses[k++] = B.pos[a] + (B.pos[b] - B.pos[a]) * t; pulses[k++] = B.pos[a + 1] + (B.pos[b + 1] - B.pos[a + 1]) * t; pulses[k++] = B.pos[a + 2] + (B.pos[b + 2] - B.pos[a + 2]) * t;
        pulses[k++] = Math.min(1, w.hops / 3);
      }
      if (k) {
        gl.useProgram(progQ);
        for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.pulse); gl.bufferData(gl.ARRAY_BUFFER, pulses.subarray(0, k), gl.DYNAMIC_DRAW);
        const lp = gl.getAttribLocation(progQ, 'aPos'), ll = gl.getAttribLocation(progQ, 'aLife');
        gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 3, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(ll); gl.vertexAttribPointer(ll, 1, gl.FLOAT, false, 16, 12);
        common(progQ, R, cx, cy, sc);
        gl.drawArrays(gl.POINTS, 0, k / 4);
        gl.disableVertexAttribArray(lp); gl.disableVertexAttribArray(ll);
      }
      for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    } else if (g2) {
      g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, canvas.width, canvas.height);
      g2.globalCompositeOperation = 'lighter';
      const tr = state.train, L = [-0.35, 0.55, 0.75], ln = Math.hypot(...L);
      const buckets = [[], [], [], [], []];
      for (const i of sub) {
        const s = B.seed[i];
        let c = Math.min(1, Math.max(0, (tr - 0.12 - s * 0.55) / 0.3)); c = c * c * (3 - 2 * c);
        const x = init[i * 3] + (B.pos[i * 3] - init[i * 3]) * c, y = init[i * 3 + 1] + (B.pos[i * 3 + 1] - init[i * 3 + 1]) * c, z = init[i * 3 + 2] + (B.pos[i * 3 + 2] - init[i * 3 + 2]) * c;
        const q = apply(R, x, y, z), n = apply(R, B.nrm[i * 3], B.nrm[i * 3 + 1], B.nrm[i * 3 + 2]);
        const persp = 2.8 / (2.8 - q[2]);
        const sx = cx + q[0] * sc * persp, sy = cy - q[1] * sc * persp;
        const lam = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / ln), fres = Math.pow(1 - Math.abs(n[2]), 2.2), depth = (q[2] + 1) / 2;
        let b = (0.1 + 0.55 * Math.pow(lam, 1.5) + 0.85 * fres) * (1 - 0.75 * B.gro[i]) * (0.4 + 0.6 * depth);
        if (n[2] < -0.15) b *= 0.4;
        b = (0.2 + (b - 0.2) * c) * state.gain;
        const fl = Math.pow(Math.max(0, Math.sin(time * (1.3 + s * 2.7) + s * 157)), 28 - 16 * Math.min(1, state.fire)) * state.fire * c;
        b += fl * 1.6;
        if (state.glam > 0) { const wv = Math.pow(0.5 + 0.5 * Math.sin(time * 1.4 - (q[0] * 2.4 + q[1] * 1.6)), 6); const bl = ((Math.sin(s * 91.7 + Math.floor(time * 0.8 + s * 3) * 12.9898) * 43758.5453) % 1 + 1) % 1 > 0.64 ? 1 : 0; b += state.glam * (state.on ?? 1) * (wv * 0.7 + bl * 0.55); }
        const dx = sx - state.mx * dpr, dy = sy - state.my * dpr;
        b += Math.exp(-(dx * dx + dy * dy) / (8100 * dpr * dpr)) * state.hover * 1.1;
        buckets[Math.min(4, (b * 4) | 0)].push(sx, sy);
      }
      const r = 1.6 * dpr;
      buckets.forEach((arr, k) => {
        g2.fillStyle = `rgba(242,176,74,${0.18 + k * 0.2})`;
        g2.beginPath();
        for (let j = 0; j < arr.length; j += 2) { g2.moveTo(arr[j] + r, arr[j + 1]); g2.arc(arr[j], arr[j + 1], r, 0, 6.2832); }
        g2.fill();
      });
      // signals travelling along links
      g2.fillStyle = 'rgba(255,226,170,0.95)'; g2.beginPath();
      for (const w of walkers) {
        if (w.life <= 0) continue;
        const a = w.a * 3, bb = w.b * 3, t = w.t;
        const q = apply(R, B.pos[a] + (B.pos[bb] - B.pos[a]) * t, B.pos[a + 1] + (B.pos[bb + 1] - B.pos[a + 1]) * t, B.pos[a + 2] + (B.pos[bb + 2] - B.pos[a + 2]) * t);
        const persp = 2.8 / (2.8 - q[2]), x = cx + q[0] * sc * persp, y = cy - q[1] * sc * persp;
        g2.moveTo(x + 2.4 * dpr, y); g2.arc(x, y, 2.4 * dpr, 0, 6.2832);
      }
      g2.fill();
      g2.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- input ---------- */
  const host = opts.host || canvas;
  const local = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  host.addEventListener('pointermove', (e) => {
    const [x, y, r] = local(e);
    state.mx = x; state.my = y; state.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height && e.pointerType === 'mouse';
    state.px = Math.max(-1, Math.min(1, (x / r.width) * 2 - 1)); state.py = Math.max(-1, Math.min(1, (y / r.height) * 2 - 1));
    if (state.drag) { const dx = e.clientX - state.lastX; state.lastX = e.clientX; state.yawDrag += dx * 0.008; state.vel = dx * 0.008 * 60; }
  });
  host.addEventListener('pointerleave', () => { state.inside = false; state.drag = false; });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { state.drag = true; state.lastX = e.clientX; state.downX = e.clientX; canvas.setPointerCapture(e.pointerId); }
    else { const [x, y] = local(e); state.wave = [x, y, time]; opts.onSignal && opts.onSignal(); }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') return;
    state.drag = false;
    if (Math.abs(e.clientX - (state.downX || 0)) < 4) {
      const [x, y] = local(e); state.wave = [x, y, time];
      // a click also starts signals from the neurons nearest the cursor
      for (let k = 0; k < 18; k++) { const w = walkers.find(v => v.life <= 0); if (w) respawn(w); }
      opts.onSignal && opts.onSignal();
    }
  });

  return {
    gl: !!gl,
    resize,
    setTrain(t) { state.train = Math.max(0, Math.min(1, t)); },
    // scroll speed in px per frame-ish units; any movement makes it fire
    scroll(v) { state.speed = Math.min(2, Math.max(state.speed, Math.abs(v) / 40)); },
    tick(dt) { if (state.visible) frame(Math.min(dt, 0.05)); },
    setVisible(v) { state.visible = v; },
    still() { state.train = 1; frame(0.016); },
  };
}

