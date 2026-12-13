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
  return { count, last, hello, loadAll, resize, draw, mobile, geo };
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
  // where each chapter sits on the scroll (0..1 across the story), and the film frame for each moment
  const START = 0.1, END = 0.94;
  const MOVE = 0.35; // share of each chapter spent moving the film; the rest is a rest for reading
  const key = (i) => film.hello + (film.last - film.hello) * (0.06 + 0.94 * (i + 1) / N); // frame where chapter i rests
  const years = chs.map(li => +li.dataset.year);
  const dimEl = $('.story-dim'), detect = $('.detect');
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
    // the film moves between chapters and rests while a chapter is read
    const span = (END - START) / N;
    const ci = clamp(Math.floor((q - START) / span), 0, N - 1);
    const ct = (q - START - span * ci) / span;
    const fScroll = q < START ? key(-1) * smooth(0.04, START, q) + film.hello * (1 - smooth(0.04, START, q))
      : key(ci - 1) + (key(ci) - key(ci - 1)) * smooth(0, MOVE, ct);
    const f = hello.done || q > 0.02 ? fScroll : hello.f;
    film.draw(f);
    // opening fades and lifts away
    const out = smooth(0.02, 0.09, q);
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
    // the film dims at the end, handing over to the brain
    dimEl.style.opacity = String(smooth(0.955, 1, q) * 0.85);
    if (q > 0.03 && detect) detect.classList.remove('on');
  }

  // hero: when the cursor is over him, a detection box finds his face, the way his own vision models label people
  if (finePointer && detect) {
    // from face detection on the first frame of each film (normalised to the frame), widened to take in hair and chin
    const FACE = film.mobile ? [0.461, 0.096, 0.249, 0.19] : [0.5965, 0.099, 0.0922, 0.19];
    const BODY = film.mobile ? [0.257, 0.075, 0.893, 1] : [0.515, 0.08, 0.759, 1];
    const score = detect.querySelector('b');
    let shown = false, jitter = 0;
    const pin = $('.story-pin');
    pin.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const gm = film.geo;
      const live = pSmooth < 0.02 && gm.w > 0 && !e.target.closest('a, button');
      const bx = gm.x + BODY[0] * gm.w, by = gm.y + BODY[1] * gm.h, bx2 = gm.x + BODY[2] * gm.w, by2 = gm.y + BODY[3] * gm.h;
      const over = live && e.clientX > bx && e.clientX < bx2 && e.clientY > by && e.clientY < by2;
      if (over && !shown) {
        detect.style.left = (gm.x + FACE[0] * gm.w).toFixed(1) + 'px';
        detect.style.top = (gm.y + FACE[1] * gm.h).toFixed(1) + 'px';
        detect.style.width = (FACE[2] * gm.w).toFixed(1) + 'px';
        detect.style.height = (FACE[3] * gm.h).toFixed(1) + 'px';
        jitter = setInterval(() => { score.textContent = (0.95 + Math.random() * 0.04).toFixed(2); }, 420);
      }
      if (!over && shown) clearInterval(jitter);
      shown = over; detect.classList.toggle('on', over);
    });
    pin.addEventListener('pointerleave', () => { shown = false; clearInterval(jitter); detect.classList.remove('on'); });
  }

  // nav "Timeline" scrolls to the first chapter, not the top of the film
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    e.preventDefault();
    history.replaceState(null, '', id);
    if (id === '#timeline') { const top = story.getBoundingClientRect().top + scrollY; scrollToTarget(top + (story.offsetHeight - innerHeight) * (START + 0.02)); return; }
    if (id === '#top') { scrollToTarget(0); return; }
    const el = $(id); if (el) scrollToTarget(el);
  }));

  /* ----- about: words light up as you read ----- */
  const aboutST = ScrollTrigger.create({ trigger: '#about', start: 'top top', end: '+=110%', pin: true });
  const mm = gsap.matchMedia();
  let workTween = null;
  mm.add('(min-width: 900px)', () => {
    const track = $('.work-track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    workTween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '#work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: reduce ? true : 0.8, invalidateOnRefresh: true } });
    return () => { workTween = null; };
  });
  let manTween = null, manP = 0;
  SplitText.create($('.manifesto'), {
    type: 'words', wordsClass: 'word', autoSplit: true,
    onSplit(self) { manTween = gsap.fromTo(self.words, { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1, paused: true }); manTween.progress(aboutST.progress); return manTween; },
  });

  /* ----- about: a brain that learns as the manifesto is read ----- */
  let brain = null;
  const pct = $('.brain-pct');
  let shownPct = -1;
  mountBrain($('.brain-canvas'), { reduce: false, host: $('#about') }).then((b) => {
    brain = b;
    const box = $('.about-brain');
    new IntersectionObserver(([en]) => b.setVisible(en.isIntersecting), { rootMargin: '10% 0px' }).observe(box);
  }).catch((err) => { console.warn('brain unavailable', err); $('.about-brain').hidden = true; });

  /* ----- projects: each card opens the full story ----- */
  // the brain, the project films and the games are things people choose to interact with, so they run even when the system asks for reduced motion
  mountProjects({ lenis, reduce: false });
  const off = mountOff(false);

  /* ----- handovers between sections ----- */
  gsap.fromTo('.brain-canvas', { opacity: 0.08, scale: 0.94 }, { opacity: 1, scale: 1, ease: 'none', scrollTrigger: { trigger: '#about', start: 'top 85%', end: 'top top', scrub: true } });
  mm.add('(min-width: 900px)', () => {
    gsap.fromTo('.about-brain', { opacity: 1 }, { opacity: 0.1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#work', start: 'top bottom', end: 'top 25%', scrub: true } });
  });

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
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
    if (reduce) { el.textContent = end.toFixed(dec) + suf; return; }
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = o.v.toFixed(dec) + suf; } }); } });
  });

  // nav underline
  const navMap = { '#timeline': () => [story, START], '#about': '#about', '#work': '#work', '#toolkit': '#toolkit', '#contact': '#contact' };
  $$('.nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === '#timeline') ScrollTrigger.create({ trigger: story, start: () => 'top+=' + Math.round((story.offsetHeight - innerHeight) * START) + ' 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-on', s.isActive) });
    else if (navMap[href]) ScrollTrigger.create({ trigger: href, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-on', s.isActive) });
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
    if (manTween) { const p = aboutST.progress; manP = reduce ? p : manP + (p - manP) * 0.12; manTween.progress(manP); }
    if (brain) {
      // the brain learns in step with the words: the last word lit is the moment it is fully trained
      const t = Math.min(1, manP > 0.985 ? 1 : manP);
      brain.setTrain(t);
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
