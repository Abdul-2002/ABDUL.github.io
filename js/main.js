import Lenis from '../vendor/lenis/lenis.js';
import { loadPortrait } from './portrait.js';
import { mountMotifs } from './motifs.js';
import { mountBrain } from './brain.js';
import { mountProjects } from './projects.js';
import { mountOff } from './off.js';

const { gsap, ScrollTrigger, SplitText } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const isNarrow = () => innerWidth < 900;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- smooth scroll ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToTarget = (el, offset = 0) => {
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4) });
  else if (typeof el === 'number') scrollTo(0, el); else el.scrollIntoView();
};

/* ---------- veil and loading ---------- */
const veilN = $('.veil-n');
let shown = 0;
const progress = (p) => { const v = Math.round(p * 100); gsap.to({ v: shown }, { v, duration: 0.4, ease: 'power2.out', onUpdate() { shown = this.targets()[0].v; veilN.textContent = Math.round(shown); } }); };

/* ---------- hero name: fit to the width ---------- */
function fitName() {
  const box = $('.hero-name'), disp = $('.hero-name .display');
  const avail = box.clientWidth;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:800 100px/1 Archivo;font-stretch:125%;letter-spacing:-.025em';
  document.body.appendChild(probe);
  probe.textContent = 'ABDUL'; const a = probe.getBoundingClientRect().width;
  probe.textContent = 'AZIZ'; const b = probe.getBoundingClientRect().width;
  probe.remove();
  const size = isNarrow() ? avail / a * 100 * 0.98 : avail / (a + b + 34) * 100 * 0.99;
  root.style.setProperty('--fit', size.toFixed(2) + 'px');
  disp.style.fontSize = size.toFixed(2) + 'px';
}

/* ---------- the film: a frame sequence drawn to canvas, driven by scroll ---------- */
// frames are listed by their source frame in the clip; the hello wave keeps every frame, the tree every 2nd or 3rd
async function makeFilm(canvas) {
  const mobile = isNarrow();
  const meta = await fetch('assets/seq/index.json').then(r => r.json());
  const src = mobile ? meta.m : meta.d;
  const count = src.length, last = meta.frames - 1, hello = meta.hello;
  const dir = mobile ? 'assets/seq/m/' : 'assets/seq/d/';
  const frames = new Array(count);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, drawn = -1, want = 0;
  const geo = { x: 0, y: 0, w: 0, h: 0 };
  const pad = (n) => String(n).padStart(3, '0');
  // index of the stored frame closest to a source frame
  const at = (f) => { let lo = 0, hi = count - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (src[mid] <= f) lo = mid; else hi = mid; } return (f - src[lo] < src[hi] - f) ? lo : hi; };
  function load(i) {
    return new Promise((res) => {
      if (frames[i]) return res(frames[i]);
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { frames[i] = im; if (Math.abs(i - want) < 3) drawn = -1; res(im); };
      im.onerror = () => res(null);
      im.src = dir + pad(i) + '.webp';
    });
  }
  // first frame, then the whole hello wave, then a coarse pass across the tree, then fill in
  const hEnd = at(hello), order = [];
  for (let i = 0; i <= hEnd; i++) order.push(i);
  for (const step of [8, 4, 2, 1]) for (let i = hEnd; i < count; i += step) if (!order.includes(i)) order.push(i);
  if (!order.includes(count - 1)) order.push(count - 1);
  async function loadAll(onProgress) {
    await load(0); onProgress && onProgress(1 / count, false);
    let done = 1, k = 1;
    const worker = async () => { while (k < order.length) { const i = order[k++]; await load(i); done++; onProgress && onProgress(done / count, done > hEnd); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    drawn = -1;
  }
  function nearest(i) {
    if (frames[i]) return frames[i];
    for (let d = 1; d < count; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; }
    return null;
  }
  // f is a source frame (0 to last)
  function draw(f) {
    want = at(clamp(f, 0, last));
    if (want === drawn) return;
    const im = nearest(want);
    if (!im) return;
    const iw = im.naturalWidth, ih = im.naturalHeight;
    const s = Math.max(W / iw, H / ih);
    const dw = iw * s, dh = ih * s;
    // keep him a little right of centre, and keep his head in frame on very wide screens
    const x = (W - dw) * (mobile ? 0.5 : 0.62), y = (H - dh) * 0.15;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#050507'; g.fillRect(0, 0, W, H);
    g.drawImage(im, x, y, dw, dh);
    geo.x = x; geo.y = y; geo.w = dw; geo.h = dh;
    if (frames[want]) drawn = want;
  }
  resize();
  return { count, last, hello, loadAll, resize, draw, mobile, geo, load, at };
}

/* ---------- the journey's targets, read from the film itself ---------- */
// every neuron gets a spot on the gold lion of the opening frame and a spot on the roots of the roots frame,
// so the light lifts exactly off the print and lands exactly on the roots the film then shows
async function journeyTargets(film, n, rootsFrame) {
  const [i0, iS, iR] = await Promise.all([film.load(film.at(0)), film.load(film.at(12)), film.load(film.at(rootsFrame))]);
  if (!i0 || !iS || !iR) throw new Error('frames missing');
  const W = Math.min(800, i0.naturalWidth), H = Math.round(W * i0.naturalHeight / i0.naturalWidth);
  const read = (im) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
  const d0 = read(i0), dS = read(iS), dR = read(iR);
  // the print and the roots are gold: warm, saturated and bright; skin is warm too but carries more blue
  const gold = (d, k) => { const r = d[k], g = d[k + 1], b = d[k + 2]; return r > 105 && g > 0.42 * r && g < 0.93 * r && b < 0.55 * r; };
  const g0 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) g0[i] = gold(d0, i * 4) ? 1 : 0;
  const near0 = (x, y) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && g0[yy * W + xx]) return true; } return false; };
  // the neck under warm light is as gold as the print, so it is left out by place (from face detection on the first frame)
  const NECK = film.mobile ? [0.40, 0.25, 0.66, 0.37] : [0.58, 0.25, 0.668, 0.375];
  const lion = [], root = [];
  let lx = 0, ly = 0, ln = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = i * 4;
    const throat = x > W * NECK[0] && x < W * NECK[2] && y > H * NECK[1] && y < H * NECK[3];
    if (g0[i] && !throat && y > H * 0.28 && y < H * 0.86) lion.push(x, y);
    if (gold(dR, k) && !near0(x, y)) root.push(x, y);
    if (gold(dS, k) && !near0(x, y)) { lx += x; ly += y; ln++; }
  }
  if (lion.length < 100 || root.length < 100) throw new Error('too few target pixels');
  const land = ln ? [lx / ln / W, ly / ln / H] : [root[0] / W, root[1] / H];
  let s = 98765; const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const L = new Float32Array(n * 2), Rt = new Float32Array(n * 3);
  const nl = lion.length / 2, nr = root.length / 2;
  let far = 0;
  for (let j = 0; j < nr; j++) far = Math.max(far, Math.hypot(root[j * 2] / W - land[0], (root[j * 2 + 1] / H - land[1]) * H / W));
  for (let i = 0; i < n; i++) {
    const a = (rnd() * nl) | 0, b = (rnd() * nr) | 0;
    L[i * 2] = (lion[a * 2] + rnd()) / W; L[i * 2 + 1] = (lion[a * 2 + 1] + rnd()) / H;
    const rx = (root[b * 2] + rnd()) / W, ry = (root[b * 2 + 1] + rnd()) / H;
    Rt[i * 3] = rx; Rt[i * 3 + 1] = ry; Rt[i * 3 + 2] = Math.min(1, Math.hypot(rx - land[0], (ry - land[1]) * H / W) / (far || 1));
  }
  return { lion: L, root: Rt, land };
}

/* ---------- boot ---------- */
async function boot() {
  progress(0.05);
  const fontsReady = document.fonts ? Promise.race([
    Promise.all([document.fonts.load('800 100px Archivo'), document.fonts.load('400 17px Archivo')]).then(() => document.fonts.ready),
    new Promise(r => setTimeout(r, 4000)),
  ]) : Promise.resolve();

  const film = await makeFilm($('.story-canvas'));
  // the page opens once the hello wave is in; the tree keeps streaming
  let firstPass = null;
  const filmReady = new Promise((res) => { firstPass = res; });
  film.loadAll((p, helloIn) => { progress(Math.min(0.95, 0.1 + p * 1.4)); if (helloIn && p > 0.18) firstPass(); }).then(() => firstPass());
  await Promise.race([Promise.all([fontsReady, filmReady]), new Promise(r => setTimeout(r, 9000))]);
  fitName();
  document.fonts?.addEventListener?.('loadingdone', () => { fitName(); ScrollTrigger.refresh(); });

  // project card visuals (two of them draw from the portrait data)
  let portrait = null;
  try { portrait = await loadPortrait(1 / 120); } catch (e) { /* the cards still draw without it */ }
  const motifs = mountMotifs($$('canvas[data-motif]'), { portrait });

  /* ----- the story: opening, then the timeline chapters, while the tree grows ----- */
  const story = $('.story'), heroLayer = $('.hero-layer'), chapters = $('.chapters'), shade = $('.story-shade'), rail = $('.story-rail');
  const chs = $$('.ch'), yearBox = $('.ch-year');
  const N = chs.length;
  // one pinned stage, one scroll: the opening; the lion on his hoodie lifts off as light and gathers into a brain;
  // the brain learns as the About words light up; it folds into a seed that drops to the ground; the seed bursts
  // into roots, and the film takes over and grows the tree through the timeline. Each range is a share of the stage scroll.
  const P = {
    heroOut: [0.015, 0.055], show: [0.02, 0.04], lift: [0.03, 0.11], dim: [0.03, 0.095],
    aboutIn: [0.085, 0.115], read: [0.12, 0.30], aboutOut: [0.355, 0.385],
    seed: [0.36, 0.415], fall: [0.405, 0.45], root: [0.45, 0.50], filmIn: [0.465, 0.515], hide: [0.495, 0.535],
  };
  const START = 0.535, END = 0.955;
  const MOVE = 0.35; // share of each chapter spent moving the film; the rest is a rest for reading
  const ROOTS = Math.min(film.last, 32); // source frame where the roots have spread along the ground
  const key = (i) => ROOTS + (film.last - ROOTS) * (i + 1) / N; // frame where chapter i rests (key(-1) is the roots)
  const span = (END - START) / N;
  const aboutLayer = $('.about-layer'), brainCanvas = $('.brain-canvas');
  const navAbout = $('.nav a[href="#about"]'), navTl = $('.nav a[href="#timeline"]');
  const journey = { lift: 0, seedK: 0, fall: 0, root: 0, alpha: 0, train: 0 };
  let manTween = null, countsDone = false;
  const counts = () => {
    if (countsDone) return; countsDone = true;
    $$('.about-layer [data-count]').forEach(el => {
      const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
      if (reduce) { el.textContent = end.toFixed(dec) + suf; return; }
      const o = { v: 0 }; gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec) + suf; } });
    });
  };
  const years = chs.map(li => +li.dataset.year);
  const dimEl = $('.story-dim');
  let storyST = ScrollTrigger.create({ trigger: story, start: 'top top', end: 'bottom bottom' });
  let curYear = yearBox.textContent.trim(), curCh = -1;
  const setYear = (y) => {
    if (y === curYear) return;
    const down = +y > +curYear; curYear = y;
    const spans = [...yearBox.querySelectorAll('span')];
    const old = spans.pop(); spans.forEach(sp => { gsap.killTweensOf(sp); sp.remove(); });
    const nu = document.createElement('span'); nu.textContent = y; yearBox.appendChild(nu);
    if (reduce) { old?.remove(); return; }
    gsap.fromTo(nu, { yPercent: down ? 100 : -100 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' });
    if (old) { gsap.to(old, { yPercent: down ? -100 : 100, duration: 0.7, ease: 'expo.out', onComplete: () => old.remove() }); setTimeout(() => old.isConnected && old.remove(), 900); }
  };
  let pSmooth = 0;
  // hello: on arrival he waves (source frames 0 to the end of the wave), then scrolling grows the tree from there
  const hello = { f: reduce ? film.hello : 0, done: reduce };
  function renderStory(dt) {
    const p = storyST.progress;
    pSmooth = reduce ? p : pSmooth + (p - pSmooth) * (1 - Math.exp(-dt * 9));
    const q = pSmooth;
    // the film: him at the opening, hidden while the brain has the stage, back with the roots, then the tree grows
    // and rests while each chapter is read
    const ci = clamp(Math.floor((q - START) / span), 0, N - 1);
    const ct = (q - START - span * ci) / span;
    const fScroll = q < P.root[0] - 0.03 ? film.hello : q < START ? ROOTS : key(ci - 1) + (key(ci) - key(ci - 1)) * smooth(0, MOVE, ct);
    const f = hello.done || q > 0.02 ? fScroll : hello.f;
    film.draw(f);
    // the journey of the light, read by the brain each frame
    journey.lift = smooth(P.lift[0], P.lift[1], q);
    journey.seedK = smooth(P.seed[0], P.seed[1], q);
    journey.fall = smooth(P.fall[0], P.fall[1], q);
    journey.root = smooth(P.root[0], P.root[1], q);
    journey.alpha = smooth(P.show[0], P.show[1], q) * (1 - smooth(P.hide[0], P.hide[1], q));
    const manP = clamp((q - P.read[0]) / (P.read[1] - P.read[0]));
    journey.train = manP > 0.985 ? 1 : manP;
    if (manTween) manTween.progress(manP);
    // about: the words sit on the left while the brain learns on the right
    const aIn = smooth(P.aboutIn[0], P.aboutIn[1], q), aOut = smooth(P.aboutOut[0], P.aboutOut[1], q), ao = aIn * (1 - aOut);
    aboutLayer.style.opacity = String(ao);
    aboutLayer.style.transform = `translateY(${((1 - aIn) * 28 - aOut * 28).toFixed(1)}px)`;
    aboutLayer.classList.toggle('on', ao > 0.01);
    brainCanvas.classList.toggle('is-live', ao > 0.6);
    if (ao > 0.6) counts();
    // the opening fades out first, then the film dims to black as the light lifts off the lion
    const out = smooth(P.heroOut[0], P.heroOut[1], q);
    heroLayer.style.opacity = String(1 - out);
    heroLayer.style.transform = `translateY(${(-out * 60).toFixed(1)}px)`;
    heroLayer.style.visibility = out > 0.99 ? 'hidden' : 'visible';
    // chapters
    const inC = smooth(START - 0.03, START + 0.01, q) * (1 - smooth(0.975, 1, q));
    chapters.style.opacity = String(inC);
    rail.style.opacity = String(inC);
    rail.style.setProperty('--p', clamp((q - START) / (END - START)).toFixed(4));
    shade.style.setProperty('--shade', String(Math.max(inC, 0)));
    chs.forEach((li, i) => {
      const t = (q - START - span * i) / span;
      const fin = smooth(MOVE - 0.03, MOVE + 0.09, t), fout = i < N - 1 ? smooth(0.92, 1, t) : 0;
      const o = fin * (1 - fout);
      li.style.opacity = String(o);
      li.style.transform = `translateY(${((1 - fin) * 18 - fout * 18).toFixed(1)}px)`;
      li.classList.toggle('on', o > 0.5);
    });
    // the year ticks through every year in between while the film moves
    if (q > START - 0.02) {
      const y0 = ci > 0 ? years[ci - 1] : years[0], y1 = years[ci];
      setYear(String(Math.round(y0 + (y1 - y0) * smooth(0, MOVE, ct))));
    }
    // the film dims while the brain has the stage, comes back with the roots, and dims again at the end
    dimEl.style.opacity = String(Math.max(smooth(P.dim[0], P.dim[1], q) * (1 - smooth(P.filmIn[0], P.filmIn[1], q)), smooth(0.955, 1, q) * 0.85));
    // nav underline for the two parts that live on this stage
    const onStage = story.getBoundingClientRect().bottom > innerHeight * 0.5;
    navAbout?.classList.toggle('is-on', onStage && q > P.aboutIn[0] && q < P.aboutOut[1]);
    navTl?.classList.toggle('is-on', onStage && q > P.root[0]);
  }

  // nav "Timeline" scrolls to the first chapter, not the top of the film
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    e.preventDefault();
    history.replaceState(null, '', id);
    const stageAt = (qq) => story.getBoundingClientRect().top + scrollY + (story.offsetHeight - innerHeight) * qq;
    if (id === '#timeline') { scrollToTarget(stageAt(START + span * 0.6)); return; }
    if (id === '#about') { scrollToTarget(stageAt(P.read[1] + 0.012)); return; }
    if (id === '#top') { scrollToTarget(0); return; }
    const el = $(id); if (el) scrollToTarget(el);
  }));

  /* ----- about: words light up as you read (driven by the stage, above) ----- */
  const mm = gsap.matchMedia();
  let workTween = null;
  mm.add('(min-width: 900px)', () => {
    const track = $('.work-track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    workTween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: reduce ? true : 0.8, invalidateOnRefresh: true } });
    return () => { workTween = null; };
  });
  SplitText.create($('.manifesto'), {
    type: 'words', wordsClass: 'word', autoSplit: true,
    onSplit(self) { manTween = gsap.fromTo(self.words, { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1, paused: true }); return manTween; },
  });

  /* ----- about: a brain that learns as the manifesto is read ----- */
  let brain = null;
  const pct = $('.brain-pct');
  let shownPct = -1;
  const brainLayout = (w, h) => isNarrow()
    ? { cx: w * 0.5, cy: h * 0.27, sc: Math.min(w * 0.36, h * 0.2) }
    : { cx: w * 0.745, cy: h * 0.48, sc: Math.min(w * 0.19, h * 0.42) };
  mountBrain(brainCanvas, { reduce: false, host: $('.story-pin'), layout: brainLayout }).then(async (b) => {
    brain = b;
    try { const t = await journeyTargets(film, b.count, ROOTS); b.setTargets(t.lion, t.root, t.land); }
    catch (err) { console.warn('journey targets unavailable', err); }
  }).catch((err) => { console.warn('brain unavailable', err); brainCanvas.hidden = true; });

  /* ----- projects: each card opens the full story ----- */
  // the brain, the project films and the games are things people choose to interact with, so they run even when the system asks for reduced motion
  mountProjects({ lenis, reduce: false });
  const off = mountOff(false);

  /* ----- headings, reveals, numbers ----- */
  // with reduced motion the headings and blocks simply show, so nothing can stay hidden
  if (!reduce) $$('[data-split]').forEach(el => SplitText.create(el, {
    type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
    onSplit(self) { return gsap.from(self.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%', once: true } }); },
  }));
  if (!reduce) gsap.set('[data-reveal]', { opacity: 0 });
  if (!reduce) ScrollTrigger.batch('[data-reveal]', { start: 'top 88%', once: true, onEnter: (b) => gsap.fromTo(b, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08, overwrite: true }) });
  ScrollTrigger.batch('.card', { start: 'top 90%', once: true, onEnter: (b) => isNarrow() && gsap.fromTo(b, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out' }) });
  $$('[data-count]').forEach(el => {
    if (el.closest('.about-layer')) return; // counted when About comes on stage
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = end.toFixed(dec) + suf; return; }
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec) + suf; } }); } });
  });

  // nav underline
  ['#work', '#toolkit', '#contact'].forEach(href => {
    const a = $(`.nav a[href="${href}"]`);
    if (a && $(href)) ScrollTrigger.create({ trigger: href, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-on', s.isActive) });
  });

  // contact: the tree loop plays only while it is on screen
  const vid = $('.contact-video');
  if (vid) {
    ScrollTrigger.create({ trigger: '#contact', start: 'top bottom', end: 'bottom top', onToggle: (s) => { if (s.isActive) { vid.preload = 'auto'; vid.play().catch(() => {}); } else vid.pause(); } });
  }

  /* ----- resize ----- */
  let rw = innerWidth;
  addEventListener('resize', () => {
    film.resize();
    if (brain) brain.resize();
    if (Math.abs(innerWidth - rw) > 2) { rw = innerWidth; fitName(); ScrollTrigger.refresh(); }
  });

  /* ----- render loop ----- */
  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    renderStory(dt);
    if (brain) {
      // the brain learns in step with the words: the last word lit is the moment it is fully trained
      const t = journey.train;
      brain.setTrain(t);
      brain.setJourney(journey);
      brain.setGeo(film.geo.x, film.geo.y, film.geo.w, film.geo.h);
      brain.setVisible(journey.alpha > 0.002);
      brain.scroll(lenis ? lenis.velocity : (scrollY - (window.__lastY ?? scrollY)));
      window.__lastY = scrollY;
      brain.tick(dt);
      const k = Math.round(t * 100);
      if (pct && k !== shownPct) { shownPct = k; pct.textContent = k >= 100 ? 'Trained. Every neuron is firing.' : `Learning as you read, ${k}%`; }
    }
    if (!reduce) motifs.tick(now / 1000);
    off.tick(now);
  });
  if (reduce) motifs.still();

  /* ----- intro ----- */
  progress(1);
  await new Promise(r => setTimeout(r, 350));
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  root.classList.add('is-ready');
  window.__ready = true;
  const chars = [];
  $$('.hero-name .w').forEach(w => { const t = w.textContent; w.textContent = ''; for (const ch of t) { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; w.appendChild(s); chars.push(s); } });
  if (!reduce) {
    const tl = gsap.timeline({ delay: 0.15 });
    tl.from('.story-canvas', { opacity: 0, scale: 1.06, duration: 2.2, ease: 'power3.out' }, 0)
      .to(hello, { f: film.hello, duration: Math.max(0.01, film.hello / 24), ease: 'none', onComplete: () => { hello.done = true; } }, 0.5)
      .from(chars, { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: 0.045 }, 0.4)
      .from('[data-rise]', { y: 28, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 }, 0.8)
      .from('.top', { opacity: 0, duration: 1 }, 1);
  }
}

/* ---------- small interactions ---------- */
const toast = $('.toast');
let toastT;
const say = (msg) => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 2200); };
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); say('Email copied'); }
  catch { say('Copy failed. The address is ' + b.dataset.copy); }
}));
const clock = $('.local time');
const tick = () => {
  const d = new Date();
  clock.textContent = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(d).replace(/\s?(am|pm)$/i, (m) => ' ' + m.trim().toLowerCase());
  clock.dateTime = d.toISOString();
};
if (clock) { tick(); setInterval(tick, 15000); }

if (finePointer && !reduce) {
  const c = $('.cursor');
  root.classList.add('has-cursor');
  const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; c.classList.remove('is-out'); xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.add('is-out'));
  document.addEventListener('pointerover', (e) => c.classList.toggle('is-big', !!e.target.closest('a, button')));
  $$('.btn, [data-magnet]').forEach(el => {
    const xm = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' }), ym = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xm((e.clientX - r.left - r.width / 2) * 0.22); ym((e.clientY - r.top - r.height / 2) * 0.3); });
    el.addEventListener('pointerleave', () => { xm(0); ym(0); });
  });
}

boot().catch((e) => { console.error(e); root.classList.add('is-ready'); window.__ready = true; });
