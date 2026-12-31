import { expect, test, type Page } from '@playwright/test';

/** Notifikasi layar kunci: datang sendiri, tetap hidup saat diam, bereaksi pada kursor, lalu menyatu dengan gulir maju dan mundur. */
test.use({ locale: 'en-US' });
const errs: string[] = [];
test.beforeEach(({ page }) => { errs.length = 0; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); });
test.afterEach(() => expect(errs).toEqual([]));
type F = { t: number; s: number; x: number; y: number; w: number; h: number; ax: number; ay: number; tr: string };
/** Catat posisi kartu dan avatar di setiap frame sejak elemennya ada. */
const spy = (p: Page) => p.addInitScript(() => { const w = window as unknown as { F: unknown[] }; w.F = []; const f = () => { const c = document.querySelector('.onote .ocard'), a = document.querySelector('.oav'), o = document.querySelector<HTMLElement>('.onote'); if (c && a && o) { const r = c.getBoundingClientRect(), q = a.getBoundingClientRect(); w.F.push({ t: performance.now(), s: scrollY, x: r.x, y: r.y, w: r.width, h: r.height, ax: q.x + q.width / 2, ay: q.y + q.height / 2, tr: o.style.transform }); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
const log = (p: Page) => p.evaluate(() => (window as unknown as { F: F[] }).F), wipe = (p: Page) => p.evaluate(() => { (window as unknown as { F: F[] }).F.length = 0; });
const came = (p: Page) => expect(p.locator('.onote')).toHaveAttribute('data-came', 'true', { timeout: 6000 });
const to = async (p: Page, u: number) => { await p.evaluate((x) => scrollTo(0, x * innerHeight), u); await p.waitForTimeout(60); await expect(p.locator('.app')).not.toHaveAttribute('data-rolling', /.*/, { timeout: 9000 }); };

test('datang sendiri tanpa gulir atau klik: avatar menjadi kartu, lewat sedikit, lalu mengendap', async ({ page }) => {
  await spy(page); await page.goto('/'); await came(page); await page.waitForTimeout(300); const f = await log(page); expect(f.every((x) => x.s === 0)).toBe(true); expect(f[0].w).toBeLessThan(160);
  const top = Math.max(...f.map((x) => x.w)); expect(top).toBeGreaterThan(472); expect(top).toBeLessThan(480); expect(f.at(-1)!.w).toBeGreaterThan(469); expect(f.at(-1)!.w).toBeLessThan(472);
  const i0 = f.findIndex((x) => x.w > 160), i1 = f.findIndex((x) => x.w >= 470), ms = f[i1].t - f[i0].t; expect(ms).toBeGreaterThan(300); expect(ms).toBeLessThan(900); expect(i1 - i0).toBeGreaterThan(10);
  for (let i = 1; i < f.length; i++) { const dt = Math.max(1, (f[i].t - f[i - 1].t) / 16.7); expect(Math.abs(f[i].ay - f[i - 1].ay) / dt, `lompat di frame ${i}`).toBeLessThan(40); }
});
test('saat diam kartunya mengambang pelan dan sesekali bergetar, tanpa pindah tempat', async ({ page }) => {
  await spy(page); await page.goto('/'); await came(page); await wipe(page); await page.waitForTimeout(6600); const f = await log(page), y = f.map((x) => x.y + x.h / 2), x = f.map((q) => q.x + q.w / 2), calm = f.filter((q) => q.t < f[0].t + 4600).map((q) => q.y + q.h / 2);
  const span = Math.max(...calm) - Math.min(...calm); expect(span).toBeGreaterThan(4); expect(span).toBeLessThan(9); expect(Math.max(...x) - 720).toBeGreaterThan(4); expect(Math.max(...x) - 720).toBeLessThan(16); expect(Math.max(...y) - Math.min(...y)).toBeLessThan(12); expect(f.every((q) => q.s === 0)).toBe(true);
});
test('kursor: membesar 1,02 kali dan terangkat, kembali saat pergi, tidak mengejar kursor', async ({ page }) => {
  await page.goto('/'); await came(page); const k = () => page.locator('.onote').evaluate((e: HTMLElement) => +(e.style.transform.match(/scale\(([\d.]+)\)/)?.[1] ?? 1)); expect(await k()).toBe(1); await page.mouse.move(600, 640, { steps: 6 }); await expect.poll(k).toBeGreaterThan(1.018); const cx = () => page.locator('.ocard').evaluate((e) => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }); await page.mouse.move(920, 640, { steps: 6 }); await page.waitForTimeout(250); expect(Math.abs(await cx() - 720)).toBeLessThan(3); await page.mouse.move(300, 200); await expect.poll(k).toBeLessThan(1.002);
});
test('gulir maju lalu mundur: satu gerak menerus, diam bila berhenti, kembali menjadi notifikasi', async ({ page }) => {
  await spy(page); await page.goto('/'); await came(page); await page.waitForTimeout(900); await wipe(page); await page.mouse.move(200, 300); for (let i = 0; i < 26; i++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(45); } await page.waitForTimeout(500);
  await expect(page.locator('.open')).toHaveAttribute('data-stage', 'chat'); const a = await log(page); expect(a.at(-1)!.w).toBeLessThan(330); expect(a.at(-1)!.tr).toBe('');
  const at = () => page.locator('.ocard').evaluate((e) => JSON.stringify(e.getBoundingClientRect())), s0 = await at(); await page.waitForTimeout(700); expect(await at()).toBe(s0);
  await wipe(page); for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, -40); await page.waitForTimeout(45); } await page.waitForTimeout(600); const b = await log(page); expect(b.at(-1)!.w).toBeGreaterThan(469); expect(b.at(-1)!.s).toBe(0); await expect(page.locator('.open')).toHaveAttribute('data-stage', 'lock');
  for (const f of [a, b]) for (let i = 1; i < f.length; i++) { const dt = Math.max(1, (f[i].t - f[i - 1].t) / 16.7); expect(Math.abs(f[i].y - f[i - 1].y) / dt).toBeLessThan(45); expect(Math.abs(f[i].w - f[i - 1].w) / dt).toBeLessThan(30); }
  await wipe(page); await page.waitForTimeout(1600); const c = (await log(page)).map((q) => q.y); expect(Math.max(...c) - Math.min(...c)).toBeGreaterThan(.8); // hidup lagi setelah kembali
});
test('gulir sebelum notifikasi tiba tidak tertahan dan tidak meloncat', async ({ page }) => {
  await spy(page); await page.goto('/'); await expect(page.locator('.onote')).toHaveCount(1); await page.waitForTimeout(150); await to(page, .3); await came(page); const f = await log(page); expect(await page.locator('.ocard').evaluate((e) => Math.round(e.getBoundingClientRect().width))).toBe(470); for (let i = 1; i < f.length; i++) { const dt = Math.max(1, (f[i].t - f[i - 1].t) / 16.7); expect(Math.abs(f[i].ay - f[i - 1].ay) / dt).toBeLessThan(75); }
  await to(page, 2.2); await expect(page.locator('.open')).toHaveCount(0); expect(await page.evaluate(() => document.getAnimations().filter((x) => x.playState === 'paused' && !(x instanceof CSSAnimation) && !(x.effect as KeyframeEffect).target?.classList.contains('dface') /* putaran CD memang dijeda */).length)).toBe(0); await to(page, 1.4); await to(page, 0); expect(await page.locator('.ocard').evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(465); // digulir balik dari hero: sudah berupa kartu
});
for (const [w, h, lang] of [[1920, 1080, 'id'], [1440, 900, 'en'], [1366, 768, 'id'], [1024, 768, 'en'], [768, 1024, 'id'], [390, 844, 'id'], [360, 800, 'id'], [360, 800, 'en'], [844, 390, 'id']] as const) test(`ukuran dan teks muat ${w}x${h} ${lang}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.addInitScript((l) => localStorage.setItem('fp.lang', l), lang); await page.goto('/'); await came(page); const r = await page.evaluate(() => { const g = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return { c: g('.ocard'), m: g('.omsg'), s: g('.osender'), n: g('.owhen'), t: g('.otime'), a: g('.oav'), over: document.documentElement.scrollWidth - innerWidth }; });
  expect(r.over).toBe(0); expect(r.c.left).toBeGreaterThanOrEqual(10); expect(r.c.right).toBeLessThanOrEqual(w - 10); expect(r.c.bottom).toBeLessThan(h - 10); expect(r.c.top).toBeGreaterThan(r.t.bottom); expect(r.m.right).toBeLessThan(r.c.right - 9); expect(r.s.right).toBeLessThan(r.n.left); expect(r.m.left).toBeGreaterThan(r.a.right + 6); expect(r.s.bottom).toBeLessThanOrEqual(r.m.top + 3);
});
