// Off the clock: a badminton rally you can play, a first person block shooter, and a word card that flips between English, Hindi and Arabic.
const AMBER = '#f2b04a', BONE = '#ece7dc', ASH = 'rgba(236,231,220,0.35)', FAINT = 'rgba(236,231,220,0.10)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- badminton: two rackets, one shuttle ---------- */
function badminton(g, w, h, t, s) {
  if (!s.init) {
    Object.assign(s, { init: true, ly: h / 2, ry: h / 2, x: w / 2, y: h / 2, vx: 210, vy: 60, you: 0, cpu: 0, trail: [], flash: 0 });
  }
  const dt = s.dt, PH = h * 0.24, PX = 22, R = 6;
  // the left racket is yours when the pointer is on the tile, otherwise it plays itself
  const targetL = s.hover && s.my != null ? s.my : s.y + Math.sin(t * 1.3) * 14;
  s.ly += clamp(targetL - s.ly, -520 * dt, 520 * dt);
  s.ry += clamp(s.y - s.ry, -230 * dt, 230 * dt);
  s.ly = clamp(s.ly, PH / 2 + 8, h - PH / 2 - 8); s.ry = clamp(s.ry, PH / 2 + 8, h - PH / 2 - 8);
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (s.y < R + 6 || s.y > h - R - 6) { s.vy *= -1; s.y = clamp(s.y, R + 6, h - R - 6); }
  const hit = (py) => Math.abs(s.y - py) < PH / 2 + R;
  if (s.vx < 0 && s.x < PX + 10 && s.x > PX - 6 && hit(s.ly)) { s.vx = Math.min(560, -s.vx * 1.06); s.vy += (s.y - s.ly) * 4; s.flash = 1; s.side = 'L'; }
  if (s.vx > 0 && s.x > w - PX - 10 && s.x < w - PX + 6 && hit(s.ry)) { s.vx = -Math.min(560, s.vx * 1.06); s.vy += (s.y - s.ry) * 4; s.flash = 1; s.side = 'R'; }
  if (s.x < -20 || s.x > w + 20) { if (s.x < 0) s.cpu++; else s.you++; Object.assign(s, { x: w / 2, y: h / 2, vx: (s.x < 0 ? 1 : -1) * 210, vy: (Math.random() - 0.5) * 160, trail: [] }); }
  s.vy = clamp(s.vy, -320, 320);
  s.trail.push([s.x, s.y]); if (s.trail.length > 22) s.trail.shift();
  s.flash = Math.max(0, s.flash - dt * 3);
  // court
  g.strokeStyle = FAINT; g.lineWidth = 1; g.strokeRect(10, 6, w - 20, h - 12);
  g.setLineDash([4, 6]); g.strokeStyle = ASH; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w / 2, h - 8); g.stroke(); g.setLineDash([]);
  // score
  g.fillStyle = ASH; g.font = '700 22px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(`${s.you}   ${s.cpu}`, w / 2, 34);
  g.font = '500 11px Archivo, system-ui, sans-serif'; g.fillText(s.hover ? 'You' : '', w / 4, 24); g.fillText(s.hover ? 'CPU' : '', w * 0.75, 24);
  // rackets: the two tiles
  [[PX, s.ly, 'L'], [w - PX, s.ry, 'R']].forEach(([x, y, side]) => {
    g.fillStyle = s.flash > 0 && s.side === side ? AMBER : (side === 'L' && s.hover ? AMBER : BONE);
    g.globalAlpha = side === 'L' && s.hover ? 1 : 0.85; g.beginPath(); g.roundRect(x - 5, y - PH / 2, 10, PH, 5); g.fill(); g.globalAlpha = 1;
  });
  // trail and shuttle
  s.trail.forEach(([x, y], i) => { g.fillStyle = `rgba(242,176,74,${(i / s.trail.length) * 0.4})`; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); });
  const a = Math.atan2(s.vy, s.vx);
  g.save(); g.translate(s.x, s.y); g.rotate(a); g.fillStyle = BONE; g.beginPath(); g.arc(4, 0, 3.6, 0, 7); g.fill();
  g.strokeStyle = BONE; g.lineWidth = 1.2; g.beginPath(); g.moveTo(3, -3); g.lineTo(-10, -7); g.moveTo(3, 3); g.lineTo(-10, 7); g.moveTo(-10, -7); g.quadraticCurveTo(-13, 0, -10, 7); g.stroke(); g.restore();
  g.fillStyle = ASH; g.font = '500 12px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(s.hover ? '' : (s.fine ? 'Hover to take the left racket' : 'Touch to take the left racket'), w / 2, h - 14);
}

/* ---------- first person block shooter ---------- */
function shooter(g, w, h, t, s) {
  const dt = s.dt, cx = w / 2, cy = h * 0.42, F = w * 0.9;
  if (!s.init) { s.init = true; s.blocks = []; s.bits = []; s.hits = 0; s.recoil = 0; s.flash = 0; s.auto = 0; for (let i = 0; i < 8; i++) spawn(s, 1.8 + i * 0.75); }
  function spawn(st, z) { const sz = 0.55 + Math.random() * 0.35; st.blocks.push({ x: (Math.random() - 0.5) * 2.6, y: 1.4 - Math.random() * 0.5, z: z ?? 7.5, vx: (Math.random() - 0.5) * 0.7, s: sz, hue: Math.random() < 0.4 }); }
  const P = (x, y, z) => [cx + x / z * F * 0.5, cy + y / z * F * 0.5];
  // room: floor grid and walls toward a vanishing point
  g.fillStyle = '#0c0e13'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(242,176,74,.10)'; g.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { const a = P(i * 0.6, 1.4, 1), b = P(i * 0.6, 1.4, 12); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  const scroll = (t * 0.8) % 1;
  for (let z = 1; z < 12; z++) { const zz = z - scroll + 1; const a = P(-4, 1.4, zz), b = P(4, 1.4, zz); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  // blocks approach, strafe, respawn far away
  for (const b of s.blocks) { b.z -= dt * 0.55; b.x += b.vx * dt; if (Math.abs(b.x) > 1.8) b.vx *= -1; }
  s.blocks = s.blocks.filter(b => b.z > 0.9); while (s.blocks.length < 8) spawn(s);
  s.blocks.sort((a, b) => b.z - a.z);
  const rects = [];
  for (const b of s.blocks) {
    const half = b.s / 2, [x0, y0] = P(b.x - half, b.y - half * 2, b.z), [x1, y1] = P(b.x + half, b.y, b.z);
    const [tx0, ty0] = P(b.x - half, b.y - half * 2, b.z + b.s), [tx1] = P(b.x + half, b.y - half * 2, b.z + b.s);
    const fog = clamp(1 - (b.z - 1) / 9, 0.15, 1);
    g.globalAlpha = fog;
    g.fillStyle = b.hue ? '#8a5f22' : '#4b4f5a'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(tx0, ty0); g.lineTo(tx1, ty0); g.lineTo(x1, y0); g.closePath(); g.fill();
    g.fillStyle = b.hue ? AMBER : '#8d919c'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.globalAlpha = 1; rects.push([x0, y0, x1, y1, b]);
  }
  // shards
  s.bits = s.bits.filter(p => (p.life -= dt) > 0);
  for (const p of s.bits) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = `rgba(242,176,74,${p.life})`; g.fillRect(p.x, p.y, p.r, p.r); }
  // aim: the pointer, or a demo that tracks the nearest block
  let ax, ay;
  if (s.hover && s.mx != null) { ax = s.mx; ay = s.my; }
  else {
    const tgt = rects[rects.length - 1]; s.ax = s.ax ?? cx; s.ay = s.ay ?? cy;
    if (tgt) { s.ax += ((tgt[0] + tgt[2]) / 2 - s.ax) * Math.min(1, dt * 4); s.ay += ((tgt[1] + tgt[3]) / 2 - s.ay) * Math.min(1, dt * 4); }
    ax = s.ax; ay = s.ay; s.auto += dt; if (s.auto > 1.1) { s.auto = 0; s.fire = true; }
  }
  s.shoot = (px, py) => {
    s.recoil = 1; s.flash = 1;
    for (let i = rects.length - 1; i >= 0; i--) {
      const [x0, y0, x1, y1, b] = rects[i];
      if (px >= x0 && px <= x1 && py >= y0 && py <= y1) {
        s.blocks.splice(s.blocks.indexOf(b), 1); s.hits++;
        for (let k = 0; k < 18; k++) s.bits.push({ x: px, y: py, vx: (Math.random() - 0.5) * 380, vy: -Math.random() * 320, r: 2 + Math.random() * 4, life: 0.9 });
        return;
      }
    }
  };
  if (s.fire) { s.fire = false; s.shoot(ax, ay); }
  s.recoil = Math.max(0, s.recoil - dt * 6); s.flash = Math.max(0, s.flash - dt * 9);
  // tracer
  if (s.flash > 0) { g.strokeStyle = `rgba(255,220,150,${s.flash})`; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.74, h * 0.8); g.lineTo(ax, ay); g.stroke(); }
  // crosshair
  g.strokeStyle = s.hover ? AMBER : BONE; g.lineWidth = 1.5; g.beginPath(); g.arc(ax, ay, 9, 0, 7);
  [[-18, 0, -6, 0], [6, 0, 18, 0], [0, -18, 0, -6], [0, 6, 0, 18]].forEach(([a, b, c, d]) => { g.moveTo(ax + a, ay + b); g.lineTo(ax + c, ay + d); }); g.stroke();
  // the gun, bottom right, kicking back on each shot
  const kx = w * 0.74 + s.recoil * 8, ky = h * 0.82 + s.recoil * 10;
  g.save(); g.translate(kx, ky); g.rotate(-0.28 - s.recoil * 0.12);
  g.fillStyle = '#1d2027'; g.beginPath(); g.roundRect(-6, -10, w * 0.32, 26, 6); g.fill();
  g.fillStyle = '#2c3039'; g.beginPath(); g.roundRect(18, 10, 22, 40, 5); g.fill();
  g.fillStyle = AMBER; g.fillRect(w * 0.06, -6, w * 0.12, 3);
  if (s.flash > 0.3) { g.fillStyle = `rgba(255,200,110,${s.flash})`; g.beginPath(); g.arc(-12, 2, 14 * s.flash, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = ASH; g.font = '600 13px Archivo, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(`Hits ${s.hits}`, 14, 24);
  g.textAlign = 'right'; g.fillText(s.hover ? 'Click to shoot' : (s.fine ? 'Hover to take aim' : 'Tap to shoot'), w - 14, 24);
}

const FN = { badminton, shooter };

/* ---------- words: English, Hindi and Arabic ---------- */
const WORDS = [
  ['Hello', ['नमस्ते', 'namaste'], ['مرحبا', 'marhaban']],
  ['Thank you', ['धन्यवाद', 'dhanyavaad'], ['شكرا', 'shukran']],
  ['Friend', ['दोस्त', 'dost'], ['صديق', 'sadiq']],
  ['Dream', ['सपना', 'sapna'], ['حلم', 'hulm']],
  ['Light', ['रोशनी', 'roshni'], ['نور', 'nur']],
  ['Journey', ['सफ़र', 'safar'], ['رحلة', 'rihla']],
  ['Home', ['घर', 'ghar'], ['بيت', 'bayt']],
  ['Peace', ['शांति', 'shanti'], ['سلام', 'salam']],
];
const LANGS = [['English', 'en', 'ltr'], ['Hindi', 'hi', 'ltr'], ['Arabic', 'ar', 'rtl']];
function mountWords(el, reduce) {
  if (!el) return;
  let k = 0, side = 0, rot = 0;
  const flip = el.querySelector('.flip'), faces = el.querySelectorAll('.face');
  const fill = (face, idx) => {
    const wi = Math.floor(idx / 3) % WORDS.length, li = idx % 3, row = WORDS[wi], [lname, code, dir] = LANGS[li];
    const word = li === 0 ? row[0] : row[li][0], say = li === 0 ? '' : row[li][1];
    face.querySelector('.w').textContent = word; face.querySelector('.w').lang = code; face.querySelector('.w').dir = dir;
    face.querySelector('.l').textContent = lname;
    face.querySelector('.m').textContent = li === 0 ? 'in English' : `${say}, meaning “${row[0].toLowerCase()}”`;
    return { word };
  };
  fill(faces[0], 0);
  const next = (dirn = 1) => {
    k = (k + dirn + WORDS.length * 3) % (WORDS.length * 3);
    side = 1 - side; const info = fill(faces[side], k);
    rot += dirn * 180; flip.style.transform = `rotateY(${rot}deg)`;
    el.setAttribute('aria-label', `${info.word}. Show another word`);
  };
  el.addEventListener('click', () => { if (el._swiped) { el._swiped = false; return; } next(1); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(1); } if (e.key === 'ArrowRight') next(1); if (e.key === 'ArrowLeft') next(-1); });
  // swipe across the card for a new word
  let x0 = null;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 36) { el._swiped = true; next(dx > 0 ? 1 : -1); } });
  if (reduce) flip.style.transition = 'none';
}

export function mountOff(reduce) {
  const fine = matchMedia('(pointer: fine)').matches;
  mountWords(document.querySelector('.words'), reduce);
  const items = [...document.querySelectorAll('canvas[data-off]')].map(c => ({ c, g: c.getContext('2d'), fn: FN[c.dataset.off], s: { dt: 0, fine }, on: false, w: 0, h: 0 }));
  // only a real change of size resizes a game; scrolling and viewer resizes leave it running
  const size = (it) => {
    const r = it.c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (Math.abs(r.width - it.w) < 1 && Math.abs(r.height - it.h) < 1 && it.d === d) return;
    const kx = it.w ? r.width / it.w : 1, ky = it.h ? r.height / it.h : 1;
    it.w = r.width; it.h = r.height; it.d = d; it.c.width = Math.round(r.width * d); it.c.height = Math.round(r.height * d); it.g.setTransform(d, 0, 0, d, 0, 0);
    const s = it.s; if (s.init && s.x != null) { s.x *= kx; s.y *= ky; s.ly *= ky; s.ry *= ky; s.trail = []; }
  };
  items.forEach(size); addEventListener('resize', () => items.forEach(size));
  const ro = new ResizeObserver(() => items.forEach(size)); items.forEach(it => ro.observe(it.c));
  const io = new IntersectionObserver(es => es.forEach(e => { const it = items.find(i => i.c === e.target); if (it) it.on = e.isIntersecting; }));
  items.forEach(it => {
    io.observe(it.c);
    const pos = (e) => { const r = it.c.getBoundingClientRect(); it.s.mx = e.clientX - r.left; it.s.my = e.clientY - r.top; };
    it.c.addEventListener('pointerenter', (e) => { it.s.hover = true; pos(e); });
    it.c.addEventListener('pointerleave', () => { it.s.hover = false; });
    it.c.addEventListener('pointermove', pos);
    it.c.addEventListener('pointerdown', (e) => { it.s.hover = true; pos(e); if (it.s.shoot) it.s.shoot(it.s.mx, it.s.my); });
  });
  let last = performance.now();
  const draw = (it, t) => { if (!it.w) size(it); it.g.clearRect(0, 0, it.w, it.h); if (it.fn && it.w) it.fn(it.g, it.w, it.h, t, it.s); };
  return {
    tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const it of items) if (it.on) { it.s.dt = reduce ? 0 : dt; draw(it, now / 1000); } },
    still() { items.forEach(it => { it.s.dt = 0.016; draw(it, 1.5); }); },
  };
}
