// Project popups: each card opens a dialog with a short animated explainer and the full story.
import { PROJECTS } from './projects-data.js';

const C = { bone: '#ece7dc', ash: '#9a9ca4', amber: '#f2b04a', dim: 'rgba(236,231,220,.16)', panel: '#0f1117', ink: '#050507' };
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
const io = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/* ---------- drawing kit (design space 640 x 400) ---------- */
function kit(g) {
  const K = {
    rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); },
    text(s, x, y, { size = 13, color = C.bone, align = 'left', weight = 500, alpha = 1 } = {}) {
      g.globalAlpha = alpha; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
      g.font = `${weight} ${size}px Archivo, system-ui, sans-serif`; g.fillText(s, x, y); g.globalAlpha = 1;
    },
    tile(x, y, w, h, kind, label, a = 1) {
      g.globalAlpha = a;
      K.rr(x, y, w, h, 8); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.lineWidth = 1; g.stroke();
      const cx = x + w / 2, cy = y + h / 2 - 8;
      g.strokeStyle = C.amber; g.fillStyle = C.amber; g.lineWidth = 1.5;
      if (kind === 'video') { g.beginPath(); g.moveTo(cx - 7, cy - 9); g.lineTo(cx + 10, cy); g.lineTo(cx - 7, cy + 9); g.closePath(); g.fill(); }
      else if (kind === 'photo') { K.rr(cx - 14, cy - 10, 28, 20, 3); g.stroke(); g.beginPath(); g.moveTo(cx - 12, cy + 8); g.lineTo(cx - 3, cy - 2); g.lineTo(cx + 4, cy + 4); g.lineTo(cx + 8, cy); g.lineTo(cx + 12, cy + 8); g.stroke(); g.beginPath(); g.arc(cx + 7, cy - 5, 2.5, 0, 7); g.fill(); }
      else if (kind === 'doc') { K.rr(cx - 10, cy - 13, 20, 26, 2); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 6, cy - 7 + i * 5); g.lineTo(cx + (i === 3 ? 0 : 6), cy - 7 + i * 5); g.stroke(); } }
      else if (kind === 'med') { g.fillRect(cx - 3, cy - 10, 6, 20); g.fillRect(cx - 10, cy - 3, 20, 6); }
      else if (kind === 'ruler') { g.save(); g.translate(cx, cy); g.rotate(-0.5); K.rr(-16, -5, 32, 10, 2); g.stroke(); for (let i = -12; i <= 12; i += 4) { g.beginPath(); g.moveTo(i, -5); g.lineTo(i, i % 8 === 0 ? 1 : -1); g.stroke(); } g.restore(); }
      else if (kind === 'leaf') { g.beginPath(); g.moveTo(cx - 12, cy + 10); g.quadraticCurveTo(cx - 12, cy - 12, cx + 12, cy - 12); g.quadraticCurveTo(cx + 12, cy + 10, cx - 12, cy + 10); g.stroke(); g.beginPath(); g.moveTo(cx - 10, cy + 8); g.lineTo(cx + 8, cy - 9); g.stroke(); }
      else if (kind === 'face') { g.beginPath(); g.arc(cx, cy - 2, 9, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy + 20, 15, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
      if (label) K.text(label, cx, y + h - 13, { size: 11, color: C.ash, align: 'center' });
      g.globalAlpha = 1;
    },
    flow(x1, y1, x2, y2, t, a = 1) {
      g.globalAlpha = a * 0.5; g.strokeStyle = C.amber; g.lineWidth = 1; g.setLineDash([3, 5]);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
      g.globalAlpha = a; g.fillStyle = C.amber;
      for (let k = 0; k < 3; k++) { const u = (t * 0.9 + k / 3) % 1; g.beginPath(); g.arc(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 2.2, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    },
    box(x, y, w, h, label, p = 1, color = C.amber) {
      if (p <= 0) return;
      const s = 1 + (1 - ease(p)) * 0.5, cx = x + w / 2, cy = y + h / 2;
      const X = cx - (w * s) / 2, Y = cy - (h * s) / 2, Wd = w * s, Hd = h * s, L = Math.min(Wd, Hd) * 0.28;
      g.globalAlpha = Math.min(1, p * 2); g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath();
      [[X, Y, 1, 1], [X + Wd, Y, -1, 1], [X, Y + Hd, 1, -1], [X + Wd, Y + Hd, -1, -1]].forEach(([a, b, dx, dy]) => { g.moveTo(a + dx * L, b); g.lineTo(a, b); g.lineTo(a, b + dy * L); });
      g.stroke();
      if (label && p > 0.5) {
        g.font = '600 11px Archivo, system-ui, sans-serif'; const tw = g.measureText(label).width + 10;
        g.fillStyle = color; g.fillRect(X, Y - 17, tw, 15); K.text(label, X + 5, Y - 9.5, { size: 11, color: C.ink, weight: 600 });
      }
      g.globalAlpha = 1;
    },
    person(cx, cy, s, a = 1, fill = 'rgba(236,231,220,.10)') {
      g.globalAlpha = a; g.fillStyle = fill; g.strokeStyle = 'rgba(236,231,220,.5)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy - 40 * s, 15 * s, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - 34 * s, cy + 50 * s); g.quadraticCurveTo(cx - 36 * s, cy - 18 * s, cx, cy - 20 * s); g.quadraticCurveTo(cx + 36 * s, cy - 18 * s, cx + 34 * s, cy + 50 * s); g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = 1;
    },
    // a body made of rings, turning; fewer, straight segments when lowPoly
    body(cx, cy, s, t, { lowPoly = false, a = 1, fillA = 0 } = {}) {
      const prof = [[-62, 0], [-56, 11], [-46, 13], [-40, 7], [-34, 9], [-28, 20], [-14, 22], [0, 19], [12, 20], [22, 19], [34, 14], [50, 12], [66, 10], [80, 8]];
      const segs = lowPoly ? 6 : 18, rot = t * 1.2;
      g.globalAlpha = a; g.lineWidth = 1;
      const pts = prof.map(([y, r]) => Array.from({ length: segs }, (_, k) => { const ang = rot + (k / segs) * Math.PI * 2; return [cx + Math.cos(ang) * r * s, cy + y * s + Math.sin(ang) * r * s * 0.22, Math.sin(ang)]; }));
      if (fillA > 0) { g.globalAlpha = a * fillA; g.fillStyle = C.amber; g.beginPath(); pts.forEach(ring => ring.forEach(([x, y], k) => { if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); })); g.globalAlpha = a; }
      pts.forEach(ring => { g.beginPath(); ring.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.strokeStyle = 'rgba(242,176,74,.55)'; g.stroke(); });
      for (let k = 0; k < segs; k++) {
        g.beginPath(); pts.forEach((ring, i) => (i ? g.lineTo(ring[k][0], ring[k][1]) : g.moveTo(ring[k][0], ring[k][1])));
        g.strokeStyle = pts[6][k][2] > 0 ? 'rgba(242,176,74,.6)' : 'rgba(242,176,74,.16)'; g.stroke();
      }
      g.globalAlpha = 1;
    },
    rink(x, y, w, h, a = 1) {
      g.globalAlpha = a; K.rr(x, y, w, h, h * 0.28); g.fillStyle = 'rgba(236,231,220,.05)'; g.fill(); g.strokeStyle = 'rgba(236,231,220,.45)'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(220,80,80,.7)'; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
      g.strokeStyle = 'rgba(90,140,230,.7)'; [0.36, 0.64].forEach(f => { g.beginPath(); g.moveTo(x + w * f, y); g.lineTo(x + w * f, y + h); g.stroke(); });
      g.strokeStyle = 'rgba(236,231,220,.35)'; g.beginPath(); g.arc(x + w / 2, y + h / 2, h * 0.16, 0, 7); g.stroke();
      g.globalAlpha = 1;
    },
    lines(x, y, w, n, p, gap = 13, color = 'rgba(236,231,220,.5)') {
      g.strokeStyle = color; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < n; i++) { const q = seg(p * n, i, i + 1); if (q <= 0) break; const len = w * (i === n - 1 ? 0.6 : 0.92 - (i % 3) * 0.12); g.beginPath(); g.moveTo(x, y + i * gap); g.lineTo(x + len * q, y + i * gap); g.stroke(); }
      g.lineCap = 'butt';
    },
  };
  return K;
}

/* ---------- explainers, one per project ---------- */
const SCENES = {
  incident: [
    { cap: 'Every source for one incident comes in: body cams, helicopter and drone cameras, CCTV and bystander phones.', draw(g, K, t) {
      const src = [['video', 'Body cam'], ['video', 'Helicopter'], ['video', 'Drone'], ['video', 'CCTV'], ['photo', 'Phone']];
      src.forEach(([k, l], i) => { const p = ease(seg(t, i * 0.1, i * 0.1 + 0.35)); K.tile(40 + i * 116, 150 - (1 - p) * 40, 96, 92, k, l, p); });
      K.text('One incident, many angles', 320, 300, { size: 15, align: 'center', color: C.ash, alpha: seg(t, 0.5, 0.8) });
    } },
    { cap: 'The agent lines the footage up on one timeline, then finds and timestamps the moments that matter.', draw(g, K, t) {
      const names = ['Body cam', 'Helicopter', 'Drone', 'CCTV', 'Phone'];
      names.forEach((n, i) => {
        const y = 90 + i * 46, off = [0, 60, 30, -20, 90][i] * (1 - ease(seg(t, 0, 0.4)));
        K.text(n, 40, y + 10, { size: 12, color: C.ash });
        K.rr(130 + off, y, 470 - Math.abs(off), 20, 4); g.fillStyle = 'rgba(236,231,220,.08)'; g.fill();
      });
      const marks = [0.22, 0.48, 0.71];
      marks.forEach((m, i) => { const p = seg(t, 0.45 + i * 0.12, 0.6 + i * 0.12); if (!p) return; const x = 130 + 470 * m; g.globalAlpha = p; g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 80); g.lineTo(x, 320); g.stroke(); g.globalAlpha = 1; K.text(['00:41 arrival', '03:12 struggle', '05:47 arrest'][i], x, 66, { size: 11, align: 'center', color: C.amber, alpha: p }); });
      const ph = 130 + 470 * ((t * 1.2) % 1); g.strokeStyle = 'rgba(236,231,220,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ph, 84); g.lineTo(ph, 316); g.stroke();
    } },
    { cap: 'It writes the story, then cuts the best clips into an edit with a title and description.', draw(g, K, t) {
      K.rr(40, 70, 250, 250, 10); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.text('Script', 60, 96, { size: 12, color: C.amber, weight: 600 });
      K.lines(60, 124, 210, 11, ease(seg(t, 0, 0.8)), 16);
      for (let i = 0; i < 5; i++) { const p = ease(seg(t, 0.25 + i * 0.1, 0.5 + i * 0.1)); K.rr(320 + i * 56, 160 + (1 - p) * 60, 50, 70, 5); g.globalAlpha = p; g.fillStyle = 'rgba(242,176,74,' + (0.18 + i * 0.08) + ')'; g.fill(); g.globalAlpha = 1; }
      K.text('Edit', 320, 140, { size: 12, color: C.amber, weight: 600 });
      g.strokeStyle = C.dim; g.beginPath(); g.moveTo(320, 250); g.lineTo(600, 250); g.stroke();
    } },
    { cap: 'Out comes a finished video, ready to upload to YouTube.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.4));
      K.rr(130, 60 + (1 - p) * 20, 380, 214, 12); g.fillStyle = '#16181f'; g.fill(); g.strokeStyle = C.dim; g.stroke();
      g.globalAlpha = p; g.fillStyle = C.amber; g.beginPath(); g.moveTo(305, 140); g.lineTo(345, 167); g.lineTo(305, 194); g.closePath(); g.fill(); g.globalAlpha = 1;
      K.text('Corrupt officer arrested by his own lieutenant', 130, 300, { size: 15, weight: 600, alpha: seg(t, 0.25, 0.5) });
      const up = seg(t, 0.45, 0.95);
      K.rr(130, 322, 380, 6, 3); g.fillStyle = 'rgba(236,231,220,.12)'; g.fill(); K.rr(130, 322, 380 * up, 6, 3); g.fillStyle = C.amber; g.fill();
      K.text(up >= 1 ? 'Ready to upload' : 'Rendering', 510, 345, { size: 12, align: 'right', color: C.ash });
    } },
  ],
  forensic: [
    { cap: 'A case comes in: a slip on a wet floor, or a fall on a staircase that was badly built or maintained.', draw(g, K, t) {
      const items = [['photo', 'Photos'], ['doc', 'Documents'], ['med', 'Medical'], ['ruler', 'Measurements']];
      items.forEach(([k, l], i) => { const p = ease(seg(t, i * 0.12, i * 0.12 + 0.4)); K.tile(60 + i * 134, 130 + (1 - p) * 40, 114, 110, k, l, p); });
      K.text('Everything the lawyer has, in one place', 320, 300, { size: 15, align: 'center', color: C.ash, alpha: seg(t, 0.55, 0.85) });
    } },
    { cap: 'It reads every measurement. Here a stair riser measured 14.5 where the local code asks for 20.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.5));
      g.strokeStyle = 'rgba(236,231,220,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 320);
      for (let i = 0; i < 5; i++) { const h = i === 2 ? 28 : 38; g.lineTo(80 + i * 70, 320 - (i * 38) + (i > 2 ? 10 : 0)); g.lineTo(80 + i * 70, 320 - (i * 38) - h + (i > 2 ? 10 : 0)); }
      g.stroke();
      K.box(208, 216, 76, 46, 'Riser 14.5', seg(t, 0.25, 0.6));
      g.globalAlpha = seg(t, 0.55, 0.8); K.rr(420, 150, 180, 110, 10); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke(); g.globalAlpha = 1;
      K.text('Measured', 440, 180, { size: 12, color: C.ash, alpha: seg(t, 0.55, 0.8) }); K.text('14.5', 580, 180, { size: 16, align: 'right', weight: 700, alpha: seg(t, 0.55, 0.8) });
      K.text('Local code', 440, 212, { size: 12, color: C.ash, alpha: seg(t, 0.6, 0.85) }); K.text('20', 580, 212, { size: 16, align: 'right', weight: 700, color: C.amber, alpha: seg(t, 0.6, 0.85) });
      K.text('Not to code', 440, 242, { size: 12, color: C.amber, weight: 600, alpha: seg(t, 0.75, 0.95) });
      void p;
    } },
    { cap: 'It finds where it happened and researches that city or county code online.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.35));
      g.globalAlpha = p; g.strokeStyle = 'rgba(236,231,220,.25)'; g.lineWidth = 1;
      for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(40, 90 + i * 36); g.lineTo(280, 70 + i * 40); g.stroke(); g.beginPath(); g.moveTo(60 + i * 36, 60); g.lineTo(40 + i * 40, 330); g.stroke(); }
      g.globalAlpha = 1;
      const pin = ease(seg(t, 0.2, 0.45)); g.fillStyle = C.amber; g.beginPath(); g.arc(160, 190 - (1 - pin) * 30, 9, 0, 7); g.fill(); g.globalAlpha = pin; g.beginPath(); g.moveTo(152, 194); g.lineTo(160, 212); g.lineTo(168, 194); g.fill(); g.globalAlpha = 1;
      K.text('Los Angeles County', 160, 236, { size: 12, align: 'center', alpha: pin });
      for (let i = 0; i < 4; i++) { const q = seg(t, 0.35 + i * 0.12, 0.55 + i * 0.12); g.globalAlpha = q; K.rr(320, 80 + i * 62, 280, 50, 8); g.fillStyle = i === 2 ? 'rgba(242,176,74,.16)' : C.panel; g.fill(); g.strokeStyle = i === 2 ? C.amber : C.dim; g.stroke(); g.globalAlpha = 1; K.lines(336, 98 + i * 62, 240, 2, q, 14, i === 2 ? C.amber : 'rgba(236,231,220,.4)'); }
    } },
    { cap: 'Then it writes a report the lawyer can submit to the district court. Hours of work become minutes.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.3));
      K.rr(200, 40 + (1 - p) * 20, 240, 300, 8); g.fillStyle = '#16181f'; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.text('Incident report', 222, 70, { size: 13, weight: 700, alpha: p });
      K.lines(222, 96, 196, 12, seg(t, 0.15, 0.8), 15);
      K.box(220, 268, 120, 40, 'Code cited', seg(t, 0.6, 0.85));
      K.text('5 to 6 hours', 470, 150, { size: 14, color: C.ash, alpha: seg(t, 0.5, 0.7) });
      K.text('under 1 hour', 470, 180, { size: 18, color: C.amber, weight: 700, alpha: seg(t, 0.65, 0.85) });
    } },
  ],
  photo3d: [
    { cap: 'The user takes one photo of themselves.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.5)); K.rr(240, 50, 160, 280, 14); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.person(320, 200, 1.35, p);
      const f = seg(t, 0.55, 0.7); if (f > 0 && f < 1) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - f)})`; g.fillRect(240, 50, 160, 280); }
    } },
    { cap: 'Models find the clothes they were wearing, piece by piece.', draw(g, K, t) {
      K.rr(240, 50, 160, 280, 14); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.person(320, 200, 1.35, 1);
      K.box(266, 168, 108, 96, 'Hoodie', seg(t, 0.1, 0.45));
      K.box(296, 120, 48, 44, 'Face', seg(t, 0.3, 0.6), C.bone);
      K.box(270, 262, 100, 60, 'Trousers', seg(t, 0.5, 0.85));
    } },
    { cap: 'It builds a textured 3D mesh with proper geometry.', draw(g, K, t) { K.body(320, 200, 1.9, t * 2.2, { a: ease(seg(t, 0, 0.4)) }); } },
    { cap: 'And a low poly version that drops straight into games for an immersive experience.', draw(g, K, t) {
      g.strokeStyle = 'rgba(236,231,220,.12)'; g.lineWidth = 1;
      for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(320 + i * 22, 330); g.lineTo(320 + i * 60, 400); g.stroke(); }
      for (let j = 0; j < 4; j++) { const y = 330 + j * j * 6 + j * 8; g.beginPath(); g.moveTo(160, y); g.lineTo(480, y); g.stroke(); }
      K.body(320, 230 - (1 - ease(seg(t, 0, 0.5))) * 60, 1.5, t * 2, { lowPoly: true });
      K.text('Game ready', 320, 46, { size: 13, align: 'center', color: C.amber, weight: 600, alpha: seg(t, 0.4, 0.7) });
    } },
  ],
  hockey: [
    { cap: 'A player uploads their game footage.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.4));
      g.save(); g.translate(320, 200); g.transform(1, 0, -0.35 * p, 0.55 + 0.45 * (1 - p), 0, 0); K.rink(-250, -120, 500, 240); g.restore();
      [[250, 180], [330, 220], [400, 170], [290, 250], [450, 230]].forEach(([x, y], i) => { g.fillStyle = i % 2 ? C.bone : C.amber; g.globalAlpha = p; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.globalAlpha = 1; });
    } },
    { cap: 'The puck is tiny, so a YOLOv8 large model with an extra P2 head runs on sliced tiles with SAHI.', draw(g, K, t) {
      g.save(); g.translate(320, 200); g.transform(1, 0, -0.35, 0.55, 0, 0); K.rink(-250, -120, 500, 240); g.restore();
      const sl = seg(t, 0, 0.5);
      g.strokeStyle = `rgba(242,176,74,${0.35 * (1 - seg(t, 0.6, 0.9))})`; g.setLineDash([4, 4]);
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(80 + i * 120 * sl + (1 - sl) * 240, 110); g.lineTo(80 + i * 120 * sl + (1 - sl) * 240, 290); g.stroke(); }
      g.beginPath(); g.moveTo(80, 200); g.lineTo(80 + 480 * sl, 200); g.stroke(); g.setLineDash([]);
      g.fillStyle = C.ink; g.beginPath(); g.ellipse(352, 214, 4, 2.4, 0, 0, 7); g.fill(); g.strokeStyle = C.bone; g.lineWidth = 1; g.stroke();
      K.box(342, 206, 20, 16, 'Puck 0.91', seg(t, 0.5, 0.8));
    } },
    { cap: 'Jersey numbers are read with a detection and OCR pipeline, so every player has a name.', draw(g, K, t) {
      K.rr(220, 60, 200, 260, 12); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.person(320, 210, 1.6, 1, 'rgba(242,176,74,.14)');
      K.text('17', 320, 222, { size: 34, weight: 800, align: 'center', color: 'rgba(236,231,220,.8)' });
      K.box(290, 198, 60, 46, 'Text', seg(t, 0.15, 0.45));
      K.text('#17', 470, 180, { size: 30, weight: 800, color: C.amber, alpha: seg(t, 0.5, 0.75) });
      K.text('Jersey read', 470, 210, { size: 12, color: C.ash, alpha: seg(t, 0.55, 0.8) });
    } },
    { cap: 'When the boards hide the puck, a body orientation model points to where it really is.', draw(g, K, t) {
      g.strokeStyle = 'rgba(236,231,220,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 250); g.lineTo(570, 250); g.stroke();
      K.text('Boards', 80, 268, { size: 11, color: C.ash });
      [[200, 190, 0.5], [330, 180, 0.15], [440, 195, -0.6]].forEach(([x, y, a]) => {
        g.fillStyle = C.bone; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
        const p = ease(seg(t, 0.15, 0.55)); g.strokeStyle = C.amber; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 90 * p * (x === 330 ? 0.6 : 1) + (330 - x) * 0.6 * p, y + 70 * p); g.stroke();
      });
      const q = seg(t, 0.55, 0.8); g.globalAlpha = q; g.setLineDash([3, 3]); g.strokeStyle = C.amber; g.beginPath(); g.arc(335, 252, 14, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      K.text('Puck, estimated', 335, 290, { size: 12, align: 'center', color: C.amber, alpha: q });
    } },
    { cap: 'A homography maps everyone onto a top down rink, so a coach sees what happened and what should have.', draw(g, K, t) {
      const p = io(seg(t, 0, 0.6));
      g.save(); g.translate(320, 200); g.transform(1, 0, -0.35 * (1 - p), 0.55 + 0.45 * p, 0, 0); K.rink(-250, -120, 500, 240); g.restore();
      const pts = [[-120, -40], [-30, 10], [60, -50], [-80, 60], [130, 30]];
      pts.forEach(([x, y], i) => { const X = 320 + x - 0.35 * (1 - p) * y * (0.55 + 0.45 * p), Y = 200 + y * (0.55 + 0.45 * p); g.fillStyle = i % 2 ? C.bone : C.amber; g.beginPath(); g.arc(X, Y, 6, 0, 7); g.fill(); });
      const q = seg(t, 0.6, 0.95); g.globalAlpha = q; g.strokeStyle = C.amber; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(200, 160); g.quadraticCurveTo(300, 120, 380, 150); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      K.text('Better pass', 390, 140, { size: 12, color: C.amber, alpha: q });
    } },
  ],
  sizemeup: [
    { cap: 'Start with a single photo.', draw(g, K, t) { K.rr(240, 50, 160, 280, 14); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke(); K.person(320, 200, 1.35, ease(seg(t, 0, 0.5))); } },
    { cap: 'PIFuHD reconstructs a high resolution 3D body from it.', draw(g, K, t) {
      const p = ease(seg(t, 0, 0.7));
      const PF = [[-62, 0], [-56, 11], [-46, 13], [-40, 7], [-34, 9], [-28, 20], [-14, 22], [0, 19], [12, 20], [22, 19], [34, 14], [50, 12], [66, 10], [80, 8]];
      const rad = (y) => { for (let j = 1; j < PF.length; j++) if (y <= PF[j][0]) { const [y0, r0] = PF[j - 1], [y1, r1] = PF[j]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 8; };
      for (let i = 0; i < 320; i++) { const a = i * 2.39996, yr = -62 + (i / 320) * 142, rr = rad(yr); const tx = 320 + Math.cos(a) * rr * 1.75, ty = 200 + yr * 1.75 + Math.sin(a) * rr * 0.38; const sx = 320 + Math.cos(a * 3.1) * 220, sy = 200 + Math.sin(a * 1.7) * 150; g.fillStyle = 'rgba(242,176,74,.8)'; g.beginPath(); g.arc(sx + (tx - sx) * p, sy + (ty - sy) * p, 1.6, 0, 7); g.fill(); }
      if (p > 0.95) K.body(320, 200, 1.75, t, { a: seg(t, 0.75, 1) });
    } },
    { cap: 'The Blender Python API cleans the mesh and takes the measurements.', draw(g, K, t) {
      K.body(320, 200, 1.75, t * 1.5);
      [[162, 'Chest'], [200, 'Waist'], [238, 'Hips']].forEach(([y, l], i) => { const p = seg(t, 0.15 + i * 0.15, 0.45 + i * 0.15); g.globalAlpha = p; g.strokeStyle = C.bone; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(250, y); g.lineTo(390, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; K.text(l, 410, y, { size: 12, color: C.amber, alpha: p }); });
    } },
    { cap: 'So you can see how the same clothes would look on you before you buy or tailor them.', draw(g, K, t) { K.body(320, 200, 1.75, t * 2, { a: 1 }); K.text('Your fit, in 3D', 320, 360, { size: 14, align: 'center', color: C.amber, weight: 600, alpha: seg(t, 0.2, 0.5) }); } },
  ],
  greenshield: [
    { cap: 'A grower uploads a photo of a plant leaf.', draw(g, K, t) { const p = ease(seg(t, 0, 0.5)); K.tile(250, 90 - (1 - p) * 30, 140, 180, 'leaf', 'Leaf photo', p); } },
    { cap: 'A CNN and RNN model, trained on PlantVillage, looks for the patterns of disease.', draw(g, K, t) {
      for (let l = 0; l < 4; l++) { const n = [6, 5, 4, 3][l]; for (let i = 0; i < n; i++) { const x = 140 + l * 120, y = 200 + (i - (n - 1) / 2) * 44; const on = seg(t, l * 0.18, l * 0.18 + 0.3); K.rr(x - 16, y - 16, 32, 32, 6); g.fillStyle = `rgba(242,176,74,${0.08 + 0.4 * on * ((i * 7 + l) % 3) / 2})`; g.fill(); g.strokeStyle = C.dim; g.stroke(); if (l < 3) { g.globalAlpha = 0.15 * on; g.strokeStyle = C.amber; for (let j = 0; j < [6, 5, 4, 3][l + 1]; j++) { g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 104, 200 + (j - ([6, 5, 4, 3][l + 1] - 1) / 2) * 44); g.stroke(); } g.globalAlpha = 1; } } }
    } },
    { cap: 'It names the disease and suggests how to treat it.', draw(g, K, t) {
      K.tile(80, 100, 140, 180, 'leaf', '', 1);
      K.box(110, 140, 60, 60, 'Leaf spot', seg(t, 0.05, 0.4));
      K.text('Disease found', 270, 130, { size: 12, color: C.ash, alpha: seg(t, 0.3, 0.5) });
      K.text('Treatment', 270, 200, { size: 12, color: C.ash, alpha: seg(t, 0.45, 0.65) });
      K.lines(270, 152, 280, 2, seg(t, 0.3, 0.55), 16, C.amber); K.lines(270, 222, 280, 3, seg(t, 0.5, 0.9), 16);
    } },
  ],
  biolock: [
    { cap: 'Enrol someone from just a few photos.', draw(g, K, t) { for (let i = 0; i < 4; i++) { const p = ease(seg(t, i * 0.15, i * 0.15 + 0.4)); K.tile(90 + i * 120, 130 - (1 - p) * 30, 100, 120, 'face', 'Photo ' + (i + 1), p); } } },
    { cap: 'Each face becomes a signature, and many people can be stored.', draw(g, K, t) {
      ['User 01', 'User 02', 'Abdul', 'User 04'].forEach((n, i) => { const p = seg(t, i * 0.15, i * 0.15 + 0.35); g.globalAlpha = p; K.rr(140, 80 + i * 62, 360, 46, 8); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke(); g.globalAlpha = 1; K.text(n, 162, 103 + i * 62, { size: 13, alpha: p }); for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(242,176,74,${p * (0.2 + 0.6 * (((k * 13 + i * 7) % 10) / 10))})`; g.fillRect(250 + k * 14, 95 + i * 62, 10, 16); } });
    } },
    { cap: 'Then it recognises them live from the camera.', draw(g, K, t) {
      K.rr(160, 50, 320, 280, 12); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.dim; g.stroke();
      K.person(320, 210, 1.5, 1);
      K.box(290, 120, 60, 64, 'Abdul 0.96', seg(t, 0.2, 0.55));
      K.text('Live', 180, 72, { size: 11, color: C.amber, weight: 600, alpha: 0.5 + 0.5 * Math.sin(t * 12) });
    } },
  ],
};

/* ---------- player ---------- */
function makePlayer(stage, scenes, { reduce, onStep }) {
  const cv = document.createElement('canvas'); cv.className = 'pm-canvas'; stage.appendChild(cv);
  const g = cv.getContext('2d'), K = kit(g);
  const DUR = 4.2;
  let i = 0, t = 0, playing = !reduce, raf = 0, last = 0, dead = false;
  function size() { const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  function draw() {
    const s = Math.min(cv.width / 640, cv.height / 400);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(s, 0, 0, s, (cv.width - 640 * s) / 2, (cv.height - 400 * s) / 2);
    const fade = Math.min(1, t / 0.35, (DUR - t) / 0.35);
    g.globalAlpha = 1; g.save(); scenes[i].draw(g, K, Math.min(1, t / (DUR * 0.85))); g.restore();
    if (fade < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(11,13,18,${1 - Math.max(0, fade)})`; g.fillRect(0, 0, cv.width, cv.height); }
  }
  function go(k, keepT) { i = (k + scenes.length) % scenes.length; if (!keepT) t = 0; onStep(i, scenes[i].cap); draw(); }
  function loop(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (playing) { t += dt; if (t >= DUR) go(i + 1); onStep(i, null, t / DUR); }
    draw(); raf = requestAnimationFrame(loop);
  }
  size(); go(0);
  if (reduce) t = DUR * 0.85;
  last = performance.now(); raf = requestAnimationFrame(loop);
  const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(stage);
  return {
    go: (k) => { go(k); },
    toggle() { playing = !playing; return playing; },
    get playing() { return playing; },
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); cv.remove(); },
  };
}

/* ---------- dialog ---------- */
export function mountProjects({ lenis, reduce }) {
  const dlg = document.querySelector('.pm');
  if (!dlg) return;
  const $ = (s) => dlg.querySelector(s);
  let player = null, video = null, opener = null;

  function render(p) {
    $('.pm-meta').innerHTML = `<span>${p.where}</span><span>${p.when}</span>`;
    $('.pm-title').textContent = p.title;
    $('.pm-lede').textContent = p.lede;
    const body = $('.pm-body'); body.innerHTML = '';
    p.sections.forEach(([h, content]) => {
      const sec = document.createElement('section');
      const hh = document.createElement('h4'); hh.textContent = h; sec.appendChild(hh);
      if (Array.isArray(content)) { const ul = document.createElement('ul'); content.forEach(c => { const li = document.createElement('li'); li.innerHTML = c; ul.appendChild(li); }); sec.appendChild(ul); }
      else { const pp = document.createElement('p'); pp.innerHTML = content; sec.appendChild(pp); }
      body.appendChild(sec);
    });
    const tags = $('.pm-tags'); tags.innerHTML = ''; p.stack.forEach(s => { const li = document.createElement('li'); li.textContent = s; tags.appendChild(li); });
    const link = $('.pm-link'); if (p.repo) { link.href = p.repo; link.hidden = false; } else link.hidden = true;
  }

  function openProject(id, from) {
    const p = PROJECTS[id]; if (!p) return;
    opener = from; render(p);
    const stage = $('.pm-stage'), steps = $('.pm-steps'), cap = $('.pm-cap'), bar = $('.pm-bar i'), btn = $('.pm-play');
    steps.innerHTML = ''; stage.querySelectorAll('canvas,video').forEach(n => n.remove()); $('.pm-bar').onclick = null; $('.pm-sound').hidden = true;
    if (p.video) {
      const v = video = document.createElement('video');
      Object.assign(v, { src: p.video, poster: p.poster || '', muted: false, loop: true, playsInline: true, controls: false });
      video.className = 'pm-video'; video.setAttribute('aria-label', p.videoLabel || 'Demo video');
      stage.appendChild(video);
      cap.textContent = p.videoCaption || '';
      v.addEventListener('timeupdate', () => { bar.style.transform = `scaleX(${v.currentTime / (v.duration || 1)})`; });
      btn.onclick = () => { if (v.paused) v.play(); else v.pause(); };
      v.onclick = btn.onclick;
      // play with sound: the click that opened the popup allows it; if the browser still refuses, play muted
      const snd = $('.pm-sound'); snd.hidden = false;
      const showSound = () => { snd.textContent = v.muted ? 'Sound off' : 'Sound on'; snd.classList.toggle('is-muted', v.muted); snd.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute'); };
      snd.onclick = () => { v.muted = !v.muted; if (v.paused) v.play().catch(() => {}); showSound(); };
      if (!reduce) v.play().catch(() => { v.muted = true; showSound(); v.play().catch(() => {}); });
      showSound();
      $('.pm-bar').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); if (v.duration) v.currentTime = v.duration * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
      v.addEventListener('play', () => { btn.setAttribute('aria-label', 'Pause'); btn.classList.remove('is-paused'); }); v.addEventListener('pause', () => { btn.setAttribute('aria-label', 'Play'); btn.classList.add('is-paused'); });
      btn.setAttribute('aria-label', reduce ? 'Play' : 'Pause');
    } else {
      const scenes = SCENES[id];
      scenes.forEach((s, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pm-step'; b.setAttribute('aria-label', `Step ${k + 1} of ${scenes.length}`); b.textContent = k + 1; b.onclick = () => player.go(k); steps.appendChild(b); });
      player = makePlayer(stage, scenes, {
        reduce,
        onStep(k, text, frac) {
          if (text != null) { cap.textContent = text; steps.querySelectorAll('.pm-step').forEach((b, j) => b.classList.toggle('is-on', j === k)); }
          if (frac != null) bar.style.transform = `scaleX(${(k + frac) / scenes.length})`;
        },
      });
      btn.onclick = () => { const on = player.toggle(); btn.setAttribute('aria-label', on ? 'Pause' : 'Play'); btn.classList.toggle('is-paused', !on); };
      btn.setAttribute('aria-label', reduce ? 'Play' : 'Pause'); btn.classList.toggle('is-paused', !!reduce);
    }
    dlg.showModal();
    dlg.scrollTop = 0; $('.pm-scroll').scrollTop = 0;
    lenis && lenis.stop();
    document.documentElement.classList.add('pm-open');
    if (!reduce && window.gsap) {
      gsap.fromTo($('.pm-panel'), { y: 40, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out' });
      gsap.fromTo(dlg, { '--bg': 0 }, { '--bg': 1, duration: 0.4 });
    }
    $('.pm-close').focus({ preventScroll: true });
  }

  function cleanup() {
    if (player) { player.destroy(); player = null; }
    if (video) { video.pause(); video.remove(); video = null; }
    lenis && lenis.start();
    document.documentElement.classList.remove('pm-open');
    if (opener) opener.focus({ preventScroll: true });
  }
  function close() {
    if (!dlg.open) return;
    if (!reduce && window.gsap) gsap.to($('.pm-panel'), { y: 30, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => dlg.close() });
    else dlg.close();
  }
  dlg.addEventListener('close', cleanup);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  $('.pm-close').addEventListener('click', close);
  dlg.addEventListener('keydown', (e) => {
    if (!player) return;
    if (e.key === 'ArrowRight') { const on = [...dlg.querySelectorAll('.pm-step')].findIndex(b => b.classList.contains('is-on')); player.go(on + 1); }
    if (e.key === 'ArrowLeft') { const on = [...dlg.querySelectorAll('.pm-step')].findIndex(b => b.classList.contains('is-on')); player.go(on - 1); }
  });

  // a silent preview plays on the thumbnail while the pointer is over the card
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll('.card[data-project]').forEach(card => {
    const id = card.dataset.project;
    const media = card.querySelector('.card-media');
    if (fine && !reduce && media && PROJECTS[id]) {
      let pv = null;
      card.addEventListener('pointerenter', () => {
        if (!pv) { pv = document.createElement('video'); Object.assign(pv, { src: PROJECTS[id].video, muted: true, loop: true, playsInline: true, preload: 'auto' }); pv.setAttribute('aria-hidden', 'true'); media.appendChild(pv); pv.addEventListener('loadedmetadata', () => { pv.currentTime = 9; }, { once: true }); }
        pv.play().then(() => pv.classList.add('on')).catch(() => {});
      });
      card.addEventListener('pointerleave', () => { if (pv) { pv.classList.remove('on'); pv.pause(); } });
    }
    const btn = card.querySelector('.card-open');
    // the whole card opens the story, except its own links
    card.addEventListener('click', (e) => { if (e.target.closest('a')) return; openProject(id, btn || card); });
    if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); openProject(id, btn); });
  });
}
