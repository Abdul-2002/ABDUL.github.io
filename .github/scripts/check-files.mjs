// Downloads every file of the live site, exactly as a visitor would, and compares it with the repo.
// Waits out the CDN after a publish; if files stay wrong, asks GitHub Pages to publish again and checks once more.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const BASE = process.env.BASE || 'https://abdul-2002.github.io/ABDUL.github.io/';
const sha = (b) => createHash('sha256').update(b).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n')
  .filter((f) => f && !f.startsWith('.') && f !== 'README.md');
const want = Object.fromEntries(files.map((f) => [f, sha(readFileSync(f))]));

async function bad(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(list.slice(i, i + 8).map(async (f) => {
      try {
        const r = await fetch(BASE + f.split('/').map(encodeURIComponent).join('/'));
        const b = Buffer.from(await r.arrayBuffer());
        if (r.status !== 200 || sha(b) !== want[f]) out.push(`${f} (status ${r.status}, ${b.length} bytes)`);
      } catch (e) { out.push(`${f} (${e.message})`); }
    }));
  }
  return out;
}

async function settle(list, minutes) {
  let left = list;
  const until = Date.now() + minutes * 60e3;
  for (;;) {
    left = (await bad(left)).map((s) => s.split(' (')[0]);
    if (!left.length || Date.now() > until) return left;
    console.log(`${left.length} file(s) not right yet, waiting for the CDN: ${left.slice(0, 5).join(', ')}`);
    await sleep(60e3);
  }
}

async function republish() {
  const r = await fetch(`https://api.github.com/repos/${process.env.REPO}/pages/builds`, {
    method: 'POST', headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
  });
  console.log(`Republish request: ${r.status} ${r.ok ? 'accepted' : await r.text()}`);
  return r.ok;
}
if (process.env.FORCE_REPUBLISH === 'true') {
  if (!(await republish())) { console.error('GitHub refused the republish request.'); process.exit(1); }
  await sleep(120e3);
}
console.log(`Checking ${files.length} files at ${BASE}`);
let left = await settle(files, process.env.SETTLE_MIN ? +process.env.SETTLE_MIN : 12); // GitHub's CDN may keep an old copy for up to 10 minutes
if (left.length && process.env.GH_TOKEN && process.env.REPO) {
  console.log(`Still wrong after waiting: ${left.join(', ')}\nAsking GitHub Pages to publish again.`);
  await republish();
  await sleep(120e3);
  left = await settle(left, 14);
}
if (left.length) {
  console.error(`LIVE SITE BROKEN: these files do not match the repo:\n${(await bad(left)).join('\n')}`);
  process.exit(1);
}
console.log(`All ${files.length} files match the repo.`);
