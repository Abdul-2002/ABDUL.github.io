// Loads the prepared portrait data (colour, luminance, depth, face box) used by two project card visuals.
const loadImage = (src) => new Promise((res, rej) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => rej(new Error('Could not load ' + src));
  im.src = src;
});
const pixels = (im) => {
  const c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
};
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const STRIDE = 10;
export async function loadPortrait(pitch = 1 / 205) {
  const [a, b, face] = await Promise.all([loadImage('assets/portrait.png'), loadImage('assets/portrait-ld.png'), fetch('assets/face.json').then(r => r.json())]);
  const col = pixels(a), ld = pixels(b);
  const W = col.width, H = col.height;
  const aspect = W / H; // portrait is height 1, width = aspect
  const pts = [];
  // dot-matrix on a hexagonal lattice, like a drone show or an LED wall
  const n = Math.ceil(0.62 / pitch);
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const x = (i + (j & 1) * 0.5) * pitch, y = j * pitch * 0.866;   // local units, centred
      if (Math.abs(x) > aspect / 2 || Math.abs(y) > 0.5) continue;
      const u = Math.min(W - 1, Math.max(0, Math.round((x / aspect + 0.5) * W - 0.5)));
      const v = Math.min(H - 1, Math.max(0, Math.round((0.5 - y) * H - 0.5)));
      const k = (v * W + u) * 4;
      const al = col.data[k + 3] / 255;
      if (al < 0.08) continue;
      const L = ld.data[k] / 255, d = ld.data[k + 1] / 255 * face.depth;
      const eye = Math.round(ld.data[k + 2] / 85), head = ld.data[k + 3] / 255;
      pts.push(x, y, d, col.data[k] / 255, col.data[k + 1] / 255, col.data[k + 2] / 255, L, al, eye, head);
    }
  }
  return { pts, W, H, aspect, pitch, count: pts.length / STRIDE, img: col, ld, face };
}

