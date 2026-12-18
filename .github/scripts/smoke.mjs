// Opens the live site in a real browser, as a visitor, on a laptop and a phone size, and fails on anything broken.
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'https://abdul-2002.github.io/ABDUL.github.io/';
const problems = [];
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});

async function visit(name, viewport, mobile) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  const fail = (msg) => problems.push(`[${name}] ${msg}`);

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60e3 });
  try { await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, { timeout: 60e3 }); }
  catch { fail('the site never finished loading (stuck on the loading screen)'); }
  const s = await page.evaluate(() => ({
    boot: !!window.__aasBoot,
    plain: !document.documentElement.classList.contains('js'),
    name: document.querySelector('h1')?.textContent || '',
    film: (() => { const c = document.querySelector('.story-canvas'); if (!c) return false;
      try { const g = c.getContext('2d'); const d = g.getImageData(c.width / 2, c.height / 3, 40, 40).data; return d.some((v, i) => i % 4 !== 3 && v > 12); } catch { return true; } })(),
  }));
  if (!s.boot) fail('the scripts did not start');
  if (s.plain) fail('the safety net had to fall back to the plain view');
  if (!/Abdul/i.test(s.name)) fail('the name is missing from the page');
  if (!s.film) fail('the opening film did not draw');

  // the first project opens and its video loads
  await page.evaluate(() => document.querySelector('#work')?.scrollIntoView());
  await page.waitForTimeout(1500);
  const opened = await page.evaluate(async () => {
    const b = document.querySelector('.card-open'); if (!b) return 'no project button';
    b.click(); await new Promise((r) => setTimeout(r, 1500));
    const d = document.querySelector('dialog.pm'); if (!d?.open) return 'project popup did not open';
    const v = d.querySelector('video'); if (!v) return 'no video in the popup';
    for (let i = 0; i < 40 && v.readyState < 1; i++) await new Promise((r) => setTimeout(r, 500));
    return v.readyState >= 1 ? '' : 'project video did not load';
  });
  if (opened) fail(opened);

  // the résumé is there
  const cv = await page.evaluate(async () => { const a = document.querySelector('a[href$="resume.pdf"]'); if (!a) return 'no résumé link';
    const r = await fetch(a.href); return r.ok && (await r.arrayBuffer()).byteLength > 10000 ? '' : 'résumé does not download'; });
  if (cv) fail(cv);

  for (const e of errors) fail(`browser error: ${e}`);
  console.log(`[${name}] checked: ${problems.filter((p) => p.startsWith(`[${name}]`)).length ? 'PROBLEMS' : 'ok'}`);
  await ctx.close();
}

await visit('laptop', { width: 1440, height: 900 }, false);
await visit('phone', { width: 390, height: 844 }, true);
await browser.close();
if (problems.length) { console.error('LIVE SITE PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
console.log('The live site opens and works on laptop and phone sizes.');
