// Opens the built site as a visitor would and clicks everything, at desktop and phone sizes.
// Usage: npm run build && npm run preview & npm test        (BASE_URL and CHROME are optional)
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';

const base = process.env.BASE_URL ?? 'http://localhost:4321';
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const sizes = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};
mkdirSync('tests/out', { recursive: true });
writeFileSync('tests/out/not-a-pdf.txt', 'hello');
let passed = 0; const failed = [], external = new Set();
const check = (ok, what) => { ok ? passed++ : (failed.push(what), console.log('FAIL', what)); };

async function run(size) {
  const ctx = await browser.newContext({ ...sizes[size], permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true });
  const page = await ctx.newPage();
  let where = '';
  page.on('console', (m) => m.type() === 'error' && !where.includes('nope') && check(false, `${size} ${where} console: ${m.text()}`));
  page.on('pageerror', (e) => check(false, `${size} ${where} script: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && !where.includes('nope') && check(false, `${size} ${r.status()} ${r.url()}`));
  const press = (loc) => (size === 'phone' ? loc.tap() : loc.click());
  const text = (sel) => page.locator(sel).first().innerText();
  const open = async (p) => { where = p; await page.goto(base + p, { waitUntil: 'networkidle' }); };

  // 1. Every page: loads, fits the screen, one h1, and every internal link is clicked for real.
  const queue = ['/'], seen = new Set();
  let clicks = 0;
  while (queue.length) {
    const p = queue.shift(); if (seen.has(p)) continue; seen.add(p);
    await open(p);
    check((await page.locator('h1').count()) === 1, `${size} ${p} has one h1`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(over <= 0, `${size} ${p} scrolls sideways by ${over}px`);
    const small = await page.evaluate(() => [...document.querySelectorAll('.btn, nav a.plain')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent));
    check(!small.length, `${size} ${p} small targets: ${small}`);
    await page.screenshot({ path: `tests/out/${size}${p.replace(/\//g, '_')}.png`, fullPage: true });
    const n = await page.locator('a:visible').count();
    for (let i = 0; i < n; i++) {
      const a = page.locator('a:visible').nth(i), href = await a.getAttribute('href');
      if (/^https?:/.test(href)) { external.add(href); continue; }
      if (href.startsWith('mailto:')) { check(href === 'mailto:jeevanankith.p@gmail.com', `mailto ${href}`); continue; }
      if (href.startsWith('#') || href.endsWith('.pdf')) continue;
      const moved = page.waitForEvent('framenavigated', { timeout: 5000 }).catch(() => {}); await press(a); await moved; await page.waitForLoadState('load'); clicks++;
      const got = new URL(page.url()).pathname;
      check(got === href && (await page.locator('h1').count()) === 1, `${size} ${p} link ${href} went to ${got}`);
      if (!seen.has(href)) queue.push(href);
      if (got !== p) await open(p);
    }
  }
  console.log(`${size}: ${seen.size} pages, ${clicks} links clicked`);

  await open('/');
  check((await text('header a')) === 'Jeevan Ankith P' && (await text('footer p')).startsWith('Made by Seimei') && (await text('main p')).startsWith("I'm Jeevan, a master's"), `${size} name, intro and footer`);

  // 2. Hero: the walker follows the pointer, scores appear, pause and reset work.
  await open('/');
  const hero = page.locator('[data-crossing]'), box = async () => hero.boundingBox();
  await hero.scrollIntoViewIfNeeded();
  const cv = () => text('[data-score-cv]'), still = () => text('[data-score-still]');
  const shot = async () => (await hero.screenshot()).toString('base64');
  let b = await box();
  if (size === 'phone') await page.touchscreen.tap(b.x + b.width * 0.8, b.y + b.height * 0.15); else await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.3);
  await page.waitForTimeout(5000);
  check(/^\d\.\d\d m$/.test(await cv()) && /^\d\.\d\d m$/.test(await still()), `${size} hero scores: ${await cv()} / ${await still()}`);
  await press(page.locator('[data-crossing-pause]'));
  check((await text('[data-crossing-pause]')) === 'Play', `${size} pause label`);
  await page.waitForTimeout(150); const s1 = await shot(); await page.waitForTimeout(700);
  check(s1 === (await shot()), `${size} pause freezes the scene`);
  await press(page.locator('[data-crossing-reset]'));
  check((await cv()) === 'measuring', `${size} reset clears the score`);
  await press(page.locator('[data-crossing-pause]')); const s2 = await shot(); await page.waitForTimeout(900);
  check(s2 !== (await shot()) && (await text('[data-crossing-pause]')) === 'Pause', `${size} play resumes`);
  if (size === 'desktop') {
    await page.mouse.move(5, 5); await hero.focus(); const s = await shot();
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(800); await page.keyboard.up('ArrowLeft');
    check(s !== (await shot()), 'arrow keys move the walker');
  }

  // 3. Noise chart: every button and every slider stop, against the source numbers.
  const data = JSON.parse(readFileSync('src/data/noise.json'));
  await open('/work/noise-resilience/');
  for (const c of ['gaussian', 'dropout', 'ood']) {
    await press(page.locator(`[data-corruption=${c}]`));
    for (const k of ['svm', 'knn', 'gnb']) {
      await press(page.locator(`[data-classifier=${k}]`));
      for (const l of [0, 3, 5]) {
        await page.locator('#noise-level').fill(String(l));
        const row = await page.locator('[data-noise] tbody tr', { hasText: 'PCA then LDA' }).innerText();
        check(row.includes(data[c][k]['pca100-lda5'][l].toFixed(1) + '%') && (await text('[data-level]')) === `${l * 10}%`, `${size} noise ${c} ${k} ${l}: ${row}`);
      }
    }
  }
  await page.locator('#noise-level').focus(); await page.keyboard.press('ArrowLeft');
  check((await text('[data-level]')) === '40%', `${size} slider by keyboard`);

  // 3b. Signal replay: figures match the recorded data, playback moves, the end stops cleanly.
  const rec = JSON.parse(readFileSync('src/data/signals.json')), sum = (r) => r.reduce((a, c) => a + c, 0);
  await open('/work/safe-and-swift/');
  const tm = page.locator('#signal-time');
  for (const i of [0, 40, 119]) {
    await tm.fill(String(i));
    const got = [await text('[data-total=timer]'), await text('[data-total=dqn]')].map((t) => parseInt(t));
    check(got[0] === sum(rec.timer[i]) && got[1] === sum(rec.dqn[i]), `${size} replay at ${i}: ${got}`);
  }
  const cut = await page.evaluate(() => {
    const t = document.querySelector('#signal-time'), bad = [];
    for (let i = 0; i < 120; i++) {
      t.value = i; t.dispatchEvent(new Event('input'));
      for (const svg of document.querySelectorAll('[data-map]')) for (const r of svg.querySelectorAll(':scope > rect, :scope > text')) {
        const b = r.getBBox(); if (b.x < -0.5 || b.x + b.width > svg.clientWidth + 0.5 || b.y + b.height > svg.clientHeight) bad.push(i);
      }
    }
    return [...new Set(bad)];
  });
  check(!cut.length, `${size} replay labels cut off at ${cut}`);
  check((await text('[data-clock]')) === '9:00', `${size} replay clock ${await text('[data-clock]')}`);
  await press(page.locator('[data-play]')); await page.waitForTimeout(900);
  const v = Number(await tm.inputValue()); check(v > 0 && v < 30 && (await text('[data-play]')) === 'Pause', `${size} replay restarts and plays (${v})`);
  await press(page.locator('[data-play]')); const held = await tm.inputValue(); await page.waitForTimeout(400);
  check(held === (await tm.inputValue()) && (await text('[data-play]')) === 'Play the hour', `${size} replay pauses`);
  await tm.fill('117'); await press(page.locator('[data-play]')); await page.waitForTimeout(1200);
  check((await tm.inputValue()) === '119' && (await text('[data-play]')) === 'Play the hour', `${size} replay ends`);

  // 4. Digit network: samples match the Python forward pass, drawing and clearing work.
  await open('/work/parity-network/');
  const digits = JSON.parse(readFileSync('public/data/parity.json')).samples.map((s) => s.digit);
  let right = /right\.$/.test(await text('[data-detail]')) ? 1 : 0;
  for (let i = 1; i < digits.length; i++) {
    await press(page.locator('[data-parity] [data-sample]'));
    const d = await text('[data-detail]'); check(d.includes(`is a ${digits[i]},`), `${size} sample ${i}: ${d}`); if (/right\.$/.test(d)) right++;
  }
  console.log(`${size}: network right on ${right} of ${digits.length} test digits`);
  await press(page.locator('[data-parity] [data-clear]'));
  check((await text('[data-answer]')) === 'Draw a digit', `${size} clear`);
  const pad = page.locator('[data-pad]'); await pad.scrollIntoViewIfNeeded(); b = await pad.boundingBox();
  const draw = async (pts) => { const P = pts.map(([x, y]) => [b.x + x * b.width, b.y + y * b.height]); await page.mouse.move(...P[0]); await page.mouse.down(); for (const p of P.slice(1)) await page.mouse.move(...p, { steps: 6 }); await page.mouse.up(); };
  const ring = (cx, cy, rx, ry) => Array.from({ length: 25 }, (_, i) => [cx + rx * Math.sin(i / 24 * 6.283), cy - ry * Math.cos(i / 24 * 6.283)]);
  await draw([[0.52, 0.2], [0.48, 0.8]]); const one = await text('[data-answer]');
  await pad.screenshot({ path: `tests/out/${size}-draw-1.png` });
  await press(page.locator('[data-parity] [data-clear]')); await pad.scrollIntoViewIfNeeded(); b = await pad.boundingBox();
  await draw(ring(0.5, 0.5, 0.2, 0.3)); const zero = await text('[data-answer]');
  check(one === 'Odd' && zero === 'Even', `${size} drew 1 -> ${one}, drew 0 -> ${zero}`);

  // 5. PDF bytes: sample, own file, wrong file.
  await open('/work/pdf-forensics/');
  await press(page.locator('[data-bytes] [data-sample]')); await page.waitForFunction(() => document.querySelector('[data-out]').textContent.includes('bytes'));
  check((await text('[data-out]')).startsWith('My resume:') && (await page.locator('[data-bytes] canvas').isVisible()), `${size} resume bytes`);
  const chooser = page.waitForEvent('filechooser'); await press(page.locator('label[for=pdf-file], label:has(#pdf-file)'));
  await (await chooser).setFiles('public/Jeevan_Ankith_Resume.pdf'); await page.waitForTimeout(300);
  check((await text('[data-out]')).startsWith('Jeevan_Ankith_Resume.pdf:'), `${size} chosen pdf`);
  await page.setInputFiles('#pdf-file', 'tests/out/not-a-pdf.txt'); await page.waitForTimeout(200);
  check((await text('[data-out]')).includes('is not a PDF'), `${size} rejects non-PDF`);

  // 6. Summarizer.
  await open('/work/mian/');
  for (const n of [1, 2, 4]) { await press(page.locator(`[data-keep="${n}"]`)); check((await text('[data-count]')).startsWith(`Kept ${n} of 8`), `${size} summary ${n}: ${await text('[data-count]')}`); }
  await page.fill('#notes', ''); check((await text('[data-summary] [data-out]')).startsWith('Paste'), `${size} empty text`);
  await page.fill('#notes', '<b>One</b> only.'); check((await text('[data-summary] [data-out]')) === '<b>One</b> only.', `${size} text is not treated as markup`);
  await press(page.locator('[data-restore]')); check((await text('[data-count]')).includes('of 8'), `${size} restore`);

  // 7. Work filters.
  await open('/work/');
  for (const f of await page.locator('[data-filters] button').all()) {
    await press(f); const v = await f.getAttribute('value');
    const want = await page.locator(v ? `[data-areas*="${v}"]` : '[data-areas]').count(), got = await page.locator('[data-areas]:visible').count();
    check(want === got && want > 0 && (await text('[data-shown]')).startsWith(`${want} `) && (await f.getAttribute('aria-pressed')) === 'true', `${size} filter ${v || 'All'}: ${got} of ${want}`);
  }

  // 8. Contact copy, resume download, 404, skip link.
  await open('/contact/'); await press(page.locator('[data-copy]')); await page.waitForTimeout(150);
  check((await text('[data-copy]')) === 'Copied' && (await page.evaluate(() => navigator.clipboard.readText())) === 'jeevanankith.p@gmail.com', `${size} copy address`);
  await page.waitForTimeout(2600); check((await text('[data-copy]')) === 'Copy address', `${size} copy label returns`);
  await open('/resume/'); const dl = page.waitForEvent('download'); await press(page.locator('a[download]'));
  check((await dl).suggestedFilename() === 'Jeevan_Ankith_Resume.pdf', `${size} resume download`);
  const saved = readFileSync(await (await dl).path()); check(saved.equals(readFileSync('public/Jeevan_Ankith_Resume.pdf')), `${size} downloaded file is the resume`);
  check(await page.evaluate(() => { const i = document.querySelector('img[src$="resume.png"]'); return i.complete && i.naturalWidth > 0; }), `${size} resume shows on the page`);
  const pdf = await ctx.request.get(base + (await page.locator('[data-open]').getAttribute('href')));
  check(pdf.ok() && pdf.headers()['content-type'].includes('pdf'), `${size} resume opens`);
  where = '/nope/'; const r = await page.goto(base + '/nope/'); check(r.status() === 404 && (await text('h1')).includes('does not exist'), `${size} 404`);
  if (size === 'desktop') { await open('/'); await page.keyboard.press('Tab'); check((await page.evaluate(() => document.activeElement.textContent)) === 'Skip to content', 'skip link first'); await page.keyboard.press('Enter'); check(page.url().endsWith('#main'), 'skip link'); }
  await ctx.close();
}
await Promise.all(Object.keys(sizes).map(run));

// 9. Someone who asked for less motion gets a still scene until they press Play.
const calm = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
await calm.goto(base + '/'); check((await calm.locator('[data-crossing-pause]').innerText()) === 'Play', 'reduced motion starts paused');
await browser.close();
console.log(`${passed} checks passed, ${failed.length} failed`);
console.log('External links:\n' + [...external].sort().join('\n'));
process.exit(failed.length ? 1 : 0);
