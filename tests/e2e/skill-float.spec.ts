import { expect, test, type Page } from '@playwright/test';

/** Empat ikon keahlian di About: mengapung, bereaksi pada kursor, bisa diseret, dan tidak pernah menabrak kalimat. */
test.use({ locale: 'en-US' });
const errs: string[] = [];
test.beforeEach(async ({ page }) => { errs.length = 0; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); await page.addInitScript(() => sessionStorage.setItem('fp.intro', 'seen')); });
test.afterEach(() => expect(errs).toEqual([]));
const about = async (page: Page) => { await page.goto('/#about'); await expect(page.locator('.abtool[data-free]')).toHaveCount(4); await page.waitForTimeout(700); };
const mid = (page: Page) => page.locator('.abtool b').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }));
const scale = (page: Page, i: number) => page.locator('.abtool b').nth(i).evaluate((e) => +e.style.transform.match(/scale\(([\d.]+)\)/)![1]);
/** Luas tumpang tindih ubin dan label dengan kotak huruf (tanpa ruang kosong di atas huruf). */
const clash = (page: Page) => page.evaluate(() => { const words = [...document.querySelectorAll('.abtext p > span')].map((w) => { const r = w.getBoundingClientRect(), c = w.firstElementChild!.classList.contains('abt') ? 0 : r.height * .16; return { l: r.left, r: r.right, t: r.top + c, b: r.bottom - (c ? r.height * .04 : 0) }; }); let n = 0; document.querySelectorAll('.abtool').forEach((e) => { const b = e.querySelector('b')!.getBoundingClientRect(), i = b.width * .09; for (const w of words) n = Math.max(n, Math.min(Math.min(b.right - i, w.r) - Math.max(b.left + i, w.l), Math.min(b.bottom - i, w.b) - Math.max(b.top + i, w.t))); }); return n; });

test('mengapung sendiri: keempatnya bergerak halus, tidak serempak, dan tetap di sekitar tempatnya', async ({ page }) => {
  await about(page); const a: Awaited<ReturnType<typeof mid>>[] = []; for (let i = 0; i < 24; i++) { a.push(await mid(page)); await page.waitForTimeout(150); }
  const span = [0, 1, 2, 3].map((i) => Math.max(...a.map((s) => Math.hypot(s[i].x - a[0][i].x, s[i].y - a[0][i].y)))); for (const s of span) { expect(s).toBeGreaterThan(1.5); expect(s).toBeLessThan(34); }
  for (let n = 1; n < a.length; n++) for (let i = 0; i < 4; i++) expect(Math.hypot(a[n][i].x - a[n - 1][i].x, a[n][i].y - a[n - 1][i].y)).toBeLessThan(9);
  const go = [0, 1, 2, 3].map((i) => Math.atan2(a[12][i].y - a[0][i].y, a[12][i].x - a[0][i].x).toFixed(1)); expect(new Set(go).size).toBeGreaterThan(1);
});
test('hover membesar dan miring, lalu kembali; kursor jauh hanya menggeser sedikit', async ({ page }) => {
  await about(page); const m = (await mid(page))[2]; expect(await scale(page, 2)).toBeCloseTo(1, 1);
  await page.mouse.move(m.x - 160, m.y + 10); await page.mouse.move(m.x + 14, m.y - 10, { steps: 12 }); await expect.poll(() => scale(page, 2)).toBeGreaterThan(1.08); expect(await page.locator('.abtool b').nth(2).evaluate((e) => { const [, x, y] = e.style.transform.match(/rotateX\((-?[\d.]+)deg\) rotateY\((-?[\d.]+)deg\)/)!; return Math.hypot(+x, +y); })).toBeGreaterThan(2);
  await page.mouse.move(700, 800); await expect.poll(() => scale(page, 2)).toBeLessThan(1.02);
  const shift = async (x: number) => { await page.mouse.move(x, 830); await page.waitForTimeout(1500); let s = 0; for (let i = 0; i < 6; i++) { s += (await mid(page))[0].x; await page.waitForTimeout(40); } return s / 6; }; const l = await shift(20), r = await shift(1420); expect(l - r).toBeGreaterThan(4); expect(l - r).toBeLessThan(60);
});
test('bisa diseret pendek, lalu kembali mengapung di tempatnya', async ({ page }) => {
  await about(page); const m = (await mid(page))[3]; await page.mouse.move(m.x, m.y); await page.mouse.down(); await page.mouse.move(m.x - 90, m.y + 60, { steps: 10 }); await page.waitForTimeout(350); const d = (await mid(page))[3]; expect(m.x - d.x).toBeGreaterThan(35); expect(d.y - m.y).toBeGreaterThan(25);
  await page.mouse.move(m.x - 900, m.y - 500, { steps: 12 }); await page.waitForTimeout(400); expect(await clash(page)).toBeLessThanOrEqual(3); await page.mouse.up(); await page.mouse.move(700, 860);
  await expect.poll(async () => { const q = (await mid(page))[3]; return Math.hypot(q.x - m.x, q.y - m.y); }, { timeout: 5000 }).toBeLessThan(32); expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
});
for (const [w, h, lang] of [[1440, 900, 'en'], [1440, 900, 'id'], [1024, 768, 'id'], [768, 1024, 'en'], [390, 844, 'id'], [360, 800, 'en'], [844, 390, 'en']] as const) test(`tidak menabrak kalimat ${w}x${h} ${lang}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.addInitScript((l) => localStorage.setItem('fp.lang', l), lang); await about(page); let worst = await clash(page); const home = await mid(page);
  for (let i = 0; i < 4; i++) { const m = (await mid(page))[i]; await page.mouse.move(m.x, m.y); await page.mouse.down(); for (const [x, y] of [[w / 2, h / 2], [0, h / 2], [w / 2, 0]]) { await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(260); worst = Math.max(worst, await clash(page)); } await page.mouse.up(); }
  expect(worst).toBeLessThanOrEqual(3); for (const m of home) { expect(m.x - m.w / 2).toBeGreaterThanOrEqual(0); expect(m.x + m.w / 2).toBeLessThanOrEqual(w); } expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.abtool small').evaluateAll((e) => e.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }))).toBe(true);
});
test('gulir: ikon tertinggal lalu menyusul, masuk folder dengan pas, dan mesinnya berhenti', async ({ page }) => {
  await about(page); await page.mouse.move(700, 800); const y = () => page.locator('.abfl').nth(3).evaluate((e) => parseFloat(e.style.translate.split(' ')[1] ?? '0')); const was = await y(); await page.mouse.wheel(0, 160); let far = 0; for (let i = 0; i < 14; i++) { far = Math.max(far, Math.abs(await y() - was)); await page.waitForTimeout(30); } expect(far).toBeGreaterThan(3);
  for (let i = 0; i < 12 && await page.locator('.abtools').getAttribute('data-packed') !== 'true'; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(160); } await page.waitForTimeout(1300);
  const f = (await page.locator('.fold').boundingBox())!; for (const b of await mid(page)) { expect(b.x).toBeGreaterThan(f.x); expect(b.x).toBeLessThan(f.x + f.width); expect(b.y).toBeGreaterThan(f.y); expect(b.y).toBeLessThan(f.y + f.height); }
  const still = await page.evaluate(async () => { let n = 0; const o = new MutationObserver((m) => { n += m.length; }); document.querySelectorAll('.abfl, .abfl b').forEach((e) => o.observe(e, { attributes: true })); await new Promise((r) => setTimeout(r, 500)); o.disconnect(); return n; }); expect(still).toBe(0);
  await page.click('.fold'); await expect(page.locator('.abtool[data-free]')).toHaveCount(4); await page.waitForTimeout(900); const a = await mid(page); await page.waitForTimeout(900); const c = await mid(page); expect(Math.max(...a.map((p, i) => Math.hypot(p.x - c[i].x, p.y - c[i].y)))).toBeGreaterThan(.8);
});
test('gerakan dikurangi: ikon tetap tampil, tetapi diam', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#about'); await page.waitForTimeout(900); const a = await mid(page); await page.mouse.move(a[0].x, a[0].y); await page.waitForTimeout(700); expect(await mid(page)).toEqual(a); await expect(page.locator('.abtool')).toHaveCount(4); });
test.describe('ponsel', () => { test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('ketukan memantulkan ikon, geseran di atas ikon tetap menggulir halaman', async ({ page }) => {
    await about(page); const m = (await mid(page))[1]; expect(m.w).toBeGreaterThanOrEqual(44); await page.touchscreen.tap(m.x, m.y); let top = 0; for (let i = 0; i < 12; i++) { top = Math.max(top, await scale(page, 1)); await page.waitForTimeout(25); } expect(top).toBeGreaterThan(1.03); await expect.poll(() => scale(page, 1)).toBeLessThan(1.02);
    const n = (await mid(page))[3], c = await page.context().newCDPSession(page), y0 = await page.evaluate(() => scrollY); const f = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) => c.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: n.x, y }] }); await f('touchStart', n.y); for (let i = 1; i <= 13; i++) { await f('touchMove', n.y - i * 20); await page.waitForTimeout(16); } await f('touchEnd'); expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 100);
  });
});
