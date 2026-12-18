// Small dot-drawn animations for each project card. Everything on the page is made of points.
const BONE = '#ece7dc', ASH = 'rgba(236,231,220,0.28)', FAINT = 'rgba(236,231,220,0.12)', AMBER = '#f2b04a';
const TAU = Math.PI * 2;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// batch dots of one colour into a single path
function dots(g, list, color) {
  if (!list.length) return;
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < list.length; i += 3) { const x = list[i], y = list[i + 1], r = list[i + 2]; if (r <= 0.05) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill();
}
function brackets(g, x, y, w, h, len, color, lw) {
  g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
  g.moveTo(x, y + len); g.lineTo(x, y); g.lineTo(x + len, y);
  g.moveTo(x + w - len, y); g.lineTo(x + w, y); g.lineTo(x + w, y + len);
  g.moveTo(x + w, y + h - len); g.lineTo(x + w, y + h); g.lineTo(x + w - len, y + h);
  g.moveTo(x + len, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h - len);
  g.stroke();
}

const M = {};

// Incident video agent: a strip of video frames slides by; the agent marks highlights
M.highlights = (g, w, h, t, s) => {
  const fw = w * 0.26, fh = fw * 0.62, gap = w * 0.03, y0 = h * 0.26;
  const speed = w * 0.045, off = (t * speed) % (fw + gap);
  const p = w / 150, b = [], a = [], f = [];
  const n = Math.ceil(w / (fw + gap)) + 2;
  const base = Math.floor(t * speed / (fw + gap));
  for (let k = -1; k < n; k++) {
    const id = base + k, x0 = k * (fw + gap) - off + gap;
    const hi = (id * 7 + 3) % 5 === 0;
    const ph = id * 1.7;
    for (let yy = 0; yy < fh; yy += p * 3) for (let xx = 0; xx < fw; xx += p * 3) {
      const v = 0.5 + 0.5 * Math.sin(xx * 0.05 + ph + Math.sin(yy * 0.07 + id) * 1.6 + t * 0.6) * Math.cos(yy * 0.04 - ph * 0.6);
      (hi ? a : b).push(x0 + xx + p * 1.5, y0 + yy + p * 1.5, p * (0.25 + v * 0.85));
    }
    if (hi) {
      g.save(); brackets(g, x0 - p * 2, y0 - p * 2, fw + p * 4, fh + p * 4, p * 6, AMBER, Math.max(1, p * 0.5)); g.restore();
      f.push(x0 + fw / 2, y0 + fh + h * 0.12, p * 1.8);
    }
  }
  // timeline of dots under the strip
  const ty = y0 + fh + h * 0.12, tl = [];
  for (let x = gap; x < w - gap; x += p * 3) tl.push(x, ty, p * 0.45);
  dots(g, b, ASH); dots(g, a, AMBER); dots(g, tl, FAINT); dots(g, f, AMBER);
  // playhead
  const ph = (t * 0.12 % 1) * (w - gap * 2) + gap;
  g.fillStyle = BONE; g.fillRect(ph, ty - p * 5, Math.max(1, p * 0.5), p * 10);
};

// Forensic reports: a source page is read line by line; the report on the right fills in
M.forensic = (g, w, h, t, s) => {
  const p = w / 150, r = s.r || (s.r = rng(31));
  if (!s.lines) { s.lines = []; for (let i = 0; i < 14; i++) s.lines.push([0.45 + r() * 0.55, r() < 0.3]); s.out = []; for (let i = 0; i < 10; i++) s.out.push(0.4 + r() * 0.6); }
  const pw = w * 0.36, ph = h * 0.74, x1 = w * 0.08, x2 = w * 0.56, y0 = h * 0.13;
  const cyc = 7, k = (t % cyc) / cyc;
  const scanY = y0 + ph * 0.12 + k * ph * 0.82;
  const a = [], b = [], c = [];
  // photo block on the source page
  for (let yy = 0; yy < ph * 0.22; yy += p * 2.6) for (let xx = 0; xx < pw * 0.42; xx += p * 2.6) {
    const v = 0.5 + 0.5 * Math.sin(xx * 0.08 + yy * 0.05) * Math.cos(yy * 0.09 - xx * 0.02);
    b.push(x1 + pw * 0.55 + xx, y0 + yy, p * (0.3 + v * 0.7));
  }
  s.lines.forEach(([len, cite], i) => {
    const ly = y0 + ph * 0.3 + i * ph * 0.05;
    const read = ly < scanY;
    for (let xx = 0; xx < pw * len; xx += p * 2.2) (read && cite ? a : c).push(x1 + xx, ly, p * 0.6);
  });
  const filled = Math.floor(k * 12);
  s.out.forEach((len, i) => {
    const ly = y0 + i * ph * 0.075 + (i === 0 ? 0 : ph * 0.06);
    if (i > filled) return;
    for (let xx = 0; xx < pw * len; xx += p * 2.2) (i === 0 ? a : b).push(x2 + xx, ly, p * (i === 0 ? 0.95 : 0.6));
  });
  dots(g, c, FAINT); dots(g, b, ASH); dots(g, a, AMBER);
  g.fillStyle = 'rgba(242,176,74,0.5)'; g.fillRect(x1 - p * 2, scanY, pw + p * 4, Math.max(1, p * 0.4));
  // seal on the report: a ring of dots
  const ring = [], cx = x2 + pw * 0.78, cy = y0 + ph * 0.9, rr = p * 7;
  for (let i = 0; i < 24; i++) { const an = i / 24 * TAU; ring.push(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, p * 0.7); }
  if (filled >= 10) dots(g, ring, AMBER);
};

// Photo to 3D: a 3D shape builds itself from the bottom up and turns
M.mesh = (g, w, h, t, s) => {
  const p = w / 150;
  if (!s.pts) {
    s.pts = [];
    for (let i = 0; i < 46; i++) { // surface of revolution: a vase
      const v = i / 45, rad = 0.34 + 0.18 * Math.sin(v * 3.4 + 0.4) - 0.12 * v;
      for (let j = 0; j < 40; j++) { const u = j / 40 * TAU; s.pts.push(Math.cos(u) * rad, v - 0.5, Math.sin(u) * rad, v); }
    }
  }
  const build = Math.min(1, (t % 8) / 5.5), rot = t * 0.5;
  const cs = Math.cos(rot), sn = Math.sin(rot), tilt = 0.32, ct = Math.cos(tilt), st = Math.sin(tilt);
  const S = h * 0.7, cx = w / 2, cy = h * 0.52;
  const back = [], front = [], hot = [];
  for (let i = 0; i < s.pts.length; i += 4) {
    const v = s.pts[i + 3]; if (v > build) continue;
    let x = s.pts[i] * cs - s.pts[i + 2] * sn, z = s.pts[i] * sn + s.pts[i + 2] * cs, y = s.pts[i + 1];
    const y2 = y * ct - z * st, z2 = y * st + z * ct;
    const px = cx + x * S, py = cy - y2 * S;
    const edge = build - v < 0.03 && build < 1;
    (edge ? hot : z2 > 0 ? front : back).push(px, py, p * (z2 > 0 ? 0.75 : 0.45));
  }
  dots(g, back, FAINT); dots(g, front, BONE); dots(g, hot, AMBER);
};

// SizeMeUp: Abdul's own silhouette, measured by sweeping lines
M.body = (g, w, h, t, s, ctx) => {
  const p = w / 150, P = ctx.portrait; if (!P) return;
  if (!s.pts) {
    s.pts = []; const step = 7;
    for (let y = 0; y < P.H; y += step) for (let x = 0; x < P.W; x += step) {
      const al = P.img.data[(y * P.W + x) * 4 + 3] / 255; if (al < 0.4) continue;
      s.pts.push((x / P.W - 0.5) * P.aspect, y / P.H);
    }
  }
  const S = h * 0.86, cx = w * 0.42, y0 = h * 0.08, out = [];
  for (let i = 0; i < s.pts.length; i += 2) out.push(cx + s.pts[i] * S, y0 + s.pts[i + 1] * S, p * 0.55);
  dots(g, out, ASH);
  const lines = [0.42, 0.62, 0.82];
  lines.forEach((ly, i) => {
    const k = Math.min(1, Math.max(0, ((t * 0.5 + i * 0.33) % 1.6) * 1.4));
    const y = y0 + ly * S, x0 = cx - S * 0.36, x1 = x0 + S * 0.72 * k;
    g.strokeStyle = AMBER; g.lineWidth = Math.max(1, p * 0.4);
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x0, y - p * 2.5); g.lineTo(x0, y + p * 2.5);
    if (k >= 1) { g.moveTo(x1, y - p * 2.5); g.lineTo(x1, y + p * 2.5); }
    g.stroke();
  });
};

// LiveScribble: a tracked hand writes in the air
M.scribble = (g, w, h, t, s) => {
  const p = w / 150;
  const path = (u) => { // a looping cursive stroke
    const x = 0.5 + 0.32 * Math.sin(u) + 0.06 * Math.sin(u * 5);
    const y = 0.48 + 0.2 * Math.sin(u * 2) + 0.04 * Math.cos(u * 3);
    return [x * w, y * h];
  };
  const u = t * 0.9, trail = [];
  for (let i = 0; i < 160; i++) { const [x, y] = path(u - i * 0.025); trail.push(x, y, p * 1.1 * (1 - i / 160)); }
  dots(g, trail, AMBER);
  const [fx, fy] = path(u);
  // a simple 21-point hand, index finger pointing at the stroke
  const lm = [[0, 0], [-.11, -.06], [-.19, -.14], [-.25, -.22], [-.3, -.28], [-.07, -.3], [-.05, -.44], [-.03, -.54], [0, -.62], [.03, -.29], [.06, -.3], [.06, -.22], [.04, -.17], [.1, -.25], [.13, -.24], [.12, -.17], [.1, -.13], [.15, -.19], [.18, -.18], [.17, -.13], [.15, -.1]];
  const S = h * 0.42, wob = Math.sin(t * 2) * 0.04, bx = fx - lm[8][0] * S, by = fy - lm[8][1] * S;
  const P = lm.map(([x, y]) => [bx + (x + wob * y) * S, by + y * S]);
  const bones = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
  g.strokeStyle = 'rgba(236,231,220,0.35)'; g.lineWidth = Math.max(1, p * 0.35); g.beginPath();
  for (const [a, b] of bones) { g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); }
  g.stroke();
  const j = []; P.forEach(([x, y], i) => { if (i !== 8) j.push(x, y, p * 0.9); });
  dots(g, j, BONE); dots(g, [P[8][0], P[8][1], p * 2], AMBER);
};

// GreenShield: a leaf of dots; disease spots are found and boxed
M.leaf = (g, w, h, t, s) => {
  const p = w / 150, r = s.r || (s.r = rng(7));
  if (!s.pts) {
    s.pts = [];
    for (let y = -1; y <= 1; y += 0.035) for (let x = -1; x <= 1; x += 0.025) {
      const wv = Math.pow(1 - y * y, 0.9) * (0.42 - 0.08 * y);
      if (Math.abs(x) > wv) continue;
      const vm = ((y + Math.abs(x) * 1.25) % 0.32 + 0.32) % 0.32;
      const vein = Math.abs(x) < 0.02 || (vm < 0.03 && Math.abs(x) < wv * 0.86);
      s.pts.push(x, y, vein ? 1 : 0);
    }
    s.spots = [[0.12, -0.25, 0.09], [-0.18, 0.18, 0.07], [0.08, 0.45, 0.06]];
  }
  const rot = -0.55, cs = Math.cos(rot), sn = Math.sin(rot), S = h * 0.42, cx = w * 0.5, cy = h * 0.5;
  const tf = (x, y) => [cx + (x * cs - y * sn) * S, cy + (x * sn + y * cs) * S];
  const a = [], b = [], c = [];
  for (let i = 0; i < s.pts.length; i += 3) {
    const x = s.pts[i], y = s.pts[i + 1];
    const sick = s.spots.some(([sx, sy, sr]) => Math.hypot(x - sx, y - sy) < sr);
    const [px, py] = tf(x, y);
    (sick ? a : s.pts[i + 2] ? b : c).push(px, py, p * (sick ? 0.95 : s.pts[i + 2] ? 0.75 : 0.55));
  }
  dots(g, c, ASH); dots(g, b, BONE); dots(g, a, AMBER);
  const k = Math.floor(t / 1.6) % s.spots.length, [sx, sy, sr] = s.spots[k], [bx, by] = tf(sx, sy), bs = sr * S * 2.4;
  const pulse = 1 + 0.06 * Math.sin(t * 6);
  brackets(g, bx - bs / 2 * pulse, by - bs / 2 * pulse, bs * pulse, bs * pulse, p * 4, AMBER, Math.max(1, p * 0.45));
};

// Ice hockey: a rink of dots in perspective, players moving, the puck tracked; a top down map in the corner
M.hockey = (g, w, h, t, s) => {
  const p = w / 150;
  // perspective map from rink coords (u: -1..1 along, v: -1..1 across) to the card
  const pr = (u, v) => { const y = h * (0.62 + v * 0.26); const sc = 0.78 + v * 0.22; return [w * 0.5 + u * w * 0.44 * sc, y]; };
  if (!s.pts) {
    s.pts = [];
    for (let v = -1; v <= 1.001; v += 0.1) for (let u = -1; u <= 1.001; u += 0.045) {
      const cu = Math.max(0, Math.abs(u) - 0.72) / 0.28, cv = Math.max(0, Math.abs(v) - 0.5) / 0.5;
      if (cu * cu + cv * cv > 1) continue;
      const line = Math.abs(u) < 0.02 ? 2 : (Math.abs(Math.abs(u) - 0.3) < 0.02 ? 1 : 0);
      s.pts.push(u, v, line);
    }
  }
  const base = [], red = [], blue = [];
  for (let i = 0; i < s.pts.length; i += 3) { const [x, y] = pr(s.pts[i], s.pts[i + 1]); (s.pts[i + 2] === 2 ? red : s.pts[i + 2] === 1 ? blue : base).push(x, y, p * 0.5); }
  dots(g, base, FAINT); dots(g, blue, 'rgba(110,150,235,0.7)'); dots(g, red, 'rgba(225,90,90,0.75)');
  const players = [], team2 = [];
  for (let k = 0; k < 8; k++) {
    const u = Math.sin(t * 0.5 + k * 1.9) * 0.7, v = Math.cos(t * 0.37 + k * 2.3) * 0.75;
    const [x, y] = pr(u, v); (k % 2 ? team2 : players).push(x, y - p * 3, p * 2.1);
  }
  dots(g, players, BONE); dots(g, team2, 'rgba(236,231,220,0.45)');
  const pu = Math.sin(t * 0.9) * 0.6, pv = Math.sin(t * 1.3) * 0.6, [px, py] = pr(pu, pv);
  dots(g, [px, py, p * 1.1], AMBER);
  const bs = p * 9 * (1 + 0.08 * Math.sin(t * 8));
  brackets(g, px - bs / 2, py - bs / 2, bs, bs, p * 2.5, AMBER, Math.max(1, p * 0.45));
  // top down map
  const mx = w * 0.72, my = h * 0.08, mw = w * 0.24, mh = mw * 0.5;
  g.strokeStyle = ASH; g.lineWidth = 1; g.beginPath(); g.roundRect(mx, my, mw, mh, mh * 0.25); g.stroke();
  dots(g, [mx + mw / 2 + pu * mw * 0.45, my + mh / 2 + pv * mh * 0.45, p * 1], AMBER);
};

// BioLock: Abdul's face from the portrait, with a detection box and landmarks
M.face = (g, w, h, t, s, ctx) => {
  const p = w / 150, P = ctx.portrait; if (!P) return;
  if (!s.pts) {
    s.pts = []; const [f0, g0, f1, g1] = P.face.face, fh = (g1 - g0) * P.H;
    const y0 = Math.max(0, Math.floor(g0 * P.H - fh * 0.45)), y1 = Math.min(P.H, Math.floor(g1 * P.H + fh * 0.12));
    const cxp = (f0 + f1) / 2 * P.W, half = (y1 - y0) * 0.62;
    const x0 = Math.max(0, Math.floor(cxp - half)), x1 = Math.min(P.W, Math.floor(cxp + half));
    for (let y = y0; y < y1; y += 3) for (let x = x0 + (y % 6 ? 0 : 1); x < x1; x += 3) {
      const i = (y * P.W + x) * 4, al = P.img.data[i + 3] / 255; if (al < 0.3) continue;
      s.pts.push((x - x0) / (y1 - y0), (y - y0) / (y1 - y0), P.ld.data[i] / 255);
    }
    s.span = (x1 - x0) / (y1 - y0); s.rows = y1 - y0;
  }
  const S = h * 0.96, ox = w / 2 - s.span * S / 2, oy = h * 0.03, pitch = S * 3 / (s.rows || 1), out = [], hot = [];
  const scanY = oy + ((t * 0.3) % 1) * S;
  for (let i = 0; i < s.pts.length; i += 3) {
    const x = ox + s.pts[i] * S, y = oy + s.pts[i + 1] * S, L = s.pts[i + 2];
    (Math.abs(y - scanY) < pitch * 0.8 ? hot : out).push(x, y, pitch * 0.46 * (0.15 + 0.85 * Math.pow(L, 0.9)));
  }
  dots(g, out, BONE); dots(g, hot, AMBER);
  const lock = (t % 4) > 1.2;
  const bw = S * 0.54, bh = S * 0.64, bx = w / 2 - bw / 2, by = oy + S * 0.27;
  const j = lock ? 0 : Math.sin(t * 9) * p * 3;
  brackets(g, bx + j, by - j, bw, bh, p * 7, lock ? AMBER : 'rgba(236,231,220,0.7)', Math.max(1.5, p * 0.6));
  if (lock) {
    const lm = [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.35, 0.7], [0.65, 0.7]];
    dots(g, lm.flatMap(([x, y]) => [bx + x * bw, by + y * bh, p * 1.4]), AMBER);
  }
};

export function mountMotifs(canvases, ctx) {
  const items = [...canvases].map(c => ({ c, g: c.getContext('2d'), fn: M[c.dataset.motif], s: {}, on: false, w: 0, h: 0 }));
  const size = (it) => {
    const r = it.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    it.w = r.width; it.h = r.height; it.c.width = Math.round(r.width * d); it.c.height = Math.round(r.height * d);
    it.g.setTransform(d, 0, 0, d, 0, 0);
  };
  items.forEach(size);
  addEventListener('resize', () => items.forEach(size));
  const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.c === e.target); if (it) it.on = e.isIntersecting; }), { rootMargin: '0px 30% 0px 30%' });
  items.forEach(it => io.observe(it.c));
  const draw = (it, t) => { it.g.clearRect(0, 0, it.w, it.h); if (it.fn && it.w) it.fn(it.g, it.w, it.h, t, it.s, ctx); };
  return {
    tick(t) { for (const it of items) if (it.on) draw(it, t); },
    still() { items.forEach(it => draw(it, 3.2)); },
  };
}
