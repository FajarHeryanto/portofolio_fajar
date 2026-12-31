import { expect, test, type Page } from '@playwright/test';
import Axe from '@axe-core/playwright';
const errors: string[] = [];
test.use({ locale: 'en-US', timezoneId: 'Asia/Jakarta' });
test.beforeEach(({ page }) => { errors.length = 0; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => expect(errors).toEqual([]));
const seen = (p: Page) => p.addInitScript(() => { try { sessionStorage.setItem('fp.intro', 'seen'); } catch { /* about:blank */ } });
const app = (p: Page) => p.locator('.app'), idle = (p: Page) => expect(app(p)).not.toHaveAttribute('data-busy', /./, { timeout: 15000 });
const pose = (p: Page, k: string) => p.locator(`.key.${k} .kbody`).evaluate((e) => { const m = (e as HTMLElement).style.transform.match(/rotateX\((-?[\d.]+)deg\) rotateY\((-?[\d.]+)deg/)!; return { rx: +m[1], ry: +m[2] }; });
const clean = async (p: Page) => { expect(await p.locator('.fx > *').count()).toBe(0); expect(await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect as KeyframeEffect)?.target && !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length)).toBe(0); };

const still = async (p: Page) => { await p.waitForTimeout(60); await expect(app(p)).not.toHaveAttribute('data-rolling', /.*/, { timeout: 9000 }); };
/** Pembukaan dan About sekarang mengikuti gulir halaman. Satuan: tinggi layar. */
const to = async (p: Page, u: number) => { await p.evaluate((x) => scrollTo(0, x * innerHeight), u); await still(p); };
const read = async (p: Page) => { await to(p, 5); await expect(p.locator('.abfoot')).toHaveAttribute('data-on', 'true'); };

/* ---------- Phase 1.2 ---------- */
for (const k of ['phone', 'web']) {
  // Kursor yang ditahan diperiksa lebih dulu, sebelum kata di hero berganti lebar dan menggeser ikon HP.
  test(`1.2 ikon ${k}: diam, mengikuti kursor, kembali`, async ({ page }) => {
    await seen(page); await page.goto('/'); await page.waitForTimeout(500); expect(await pose(page, k)).toEqual({ rx: 26, ry: 0 });
    const b = (await page.locator(`.key.${k}`).boundingBox())!, cx = b.x + b.width / 2, cy = b.y + b.height / 2, box = () => page.locator(`.key.${k}`).evaluate((e: HTMLElement) => [e.offsetTop, e.offsetWidth, e.offsetHeight]);
    const was = await box(); const at = async (x: number, y: number) => { await page.mouse.move(cx + x, cy + y); await page.waitForTimeout(420); return pose(page, k); };
    const l = await at(-38, -34); await page.waitForTimeout(350); expect(await pose(page, k)).toEqual(l); const r = await at(38, -34), d = await at(38, 34), c = await at(0, 0);
    expect(l.ry).toBeLessThan(-7); expect(r.ry).toBeGreaterThan(7); expect(l.rx).toBeGreaterThan(31); expect(d.rx).toBeLessThan(21); expect(Math.abs(c.ry)).toBeLessThan(1); expect(Math.abs(c.rx - 26)).toBeLessThan(1);
    expect(await box()).toEqual(was);
    await page.mouse.move(cx, 880); await page.waitForTimeout(450); expect(await pose(page, k)).toEqual({ rx: 26, ry: 0 });
  });
  test(`1.2 ikon ${k}: masuk keluar cepat, ditekan, fokus keyboard, klik ke filter`, async ({ page }) => {
    await seen(page); await page.goto('/'); const e = page.locator(`.key.${k}`), b = (await e.boundingBox())!;
    for (let i = 0; i < 12; i++) { await page.mouse.move(b.x + 20 + (i % 3) * 30, b.y + 40); await page.mouse.move(b.x + 20, b.y - 60 - (i % 2) * 400); } await page.waitForTimeout(500); expect(await pose(page, k)).toEqual({ rx: 26, ry: 0 });
    await page.mouse.move(b.x + 50, b.y + 50); await page.mouse.down(); await page.waitForTimeout(160); expect(await e.evaluate((x: HTMLElement) => +x.style.getPropertyValue('--sq'))).toBeLessThan(0.7); await page.mouse.move(b.x + 50, b.y - 200); await page.mouse.up(); await page.waitForTimeout(400); expect(await e.evaluate((x: HTMLElement) => +x.style.getPropertyValue('--sq'))).toBe(1); await expect(app(page)).toHaveAttribute('data-scene', 'hero');
    await page.locator('.face').focus(); while (!(await e.evaluate((x) => x === document.activeElement))) await page.keyboard.press('Tab'); await page.waitForTimeout(350); expect((await pose(page, k)).rx).toBeLessThan(24);
    await page.keyboard.press('Enter'); await expect(page.locator(`[data-cat=${k === 'phone' ? 'Mobile' : 'Web'}]`)).toHaveAttribute('aria-pressed', 'true'); await expect(app(page)).toHaveAttribute('data-scene', 'desktop');
  });
}
/* ---------- Pembukaan ---------- */
test('P2 pembukaan lengkap: kunci, notifikasi, chat, hero', async ({ page }) => {
  await page.goto('/'); const s = page.locator('.open'); await expect(s).toHaveAttribute('data-stage', 'lock'); expect(await page.locator('.wall video, .memoji video').count()).toBe(2); // satu wallpaper, satu Memoji
  await page.waitForTimeout(1000); const t = await page.evaluate(() => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }); expect(await page.locator('.otime').textContent()).toBe(t);
  await to(page, 0.5); await expect(s).toHaveAttribute('data-stage', 'notification'); expect(await page.locator('.wall video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(false); await expect(page.locator('.omsg')).toHaveText('Hey! Welcome to my portfolio.');
  await to(page, 1.4); await expect(s).toHaveAttribute('data-stage', 'chat'); await expect(page.locator('.ohead')).toContainText('Fajar'); for (const q of ['.oreply', '.otyping', '.ohead']) expect(await page.locator(q).evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await to(page, 2.2); await expect(s).toHaveCount(0); await expect(page.locator('.hero')).toHaveCount(1); await page.waitForTimeout(900); expect(await page.locator('.sticker').evaluateAll((e) => e.map((x) => getComputedStyle(x).opacity))).toEqual(Array(6).fill('1')); await clean(page);
  expect(await page.locator('.wall video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true); const top = await page.evaluate(() => { const r = document.querySelector('.primary')!.getBoundingClientRect(); return document.elementFromPoint(r.left + 20, r.top + 20)?.closest('button')?.className; }); expect(top).toBe('primary');
});
test('P2 kartu, avatar, dan teks tetap satu benda selama morph', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(500); await to(page, 0.6);
  await page.evaluate(() => { const w = window as unknown as { L: number[][]; N: Element[] }; w.L = []; w.N = ['.ocard', '.omsg', '.oav'].map((s) => document.querySelector(s)!); const f = () => { if (scrollY > innerHeight * 1.45) return; const [c, m, a] = w.N.map((e) => e.getBoundingClientRect()); w.L.push([c.left, c.top, c.width, c.height, m.left, m.top, m.right, a.left, a.top]); requestAnimationFrame(f); }; f(); });
  for (let u = 0.62; u < 1.3; u += 0.02) { await page.evaluate((x) => scrollTo(0, x * innerHeight), u); await page.waitForTimeout(28); } await still(page); const { L, same } = await page.evaluate(() => { const w = window as unknown as { L: number[][]; N: Element[] }; return { L: w.L, same: w.N.every((e) => e.isConnected) }; }); expect(same).toBe(true); expect(L.length).toBeGreaterThan(10);
  for (const [x, y, w, h, mx, my, mr] of L) { expect(mx).toBeGreaterThanOrEqual(x - 0.5); expect(mr).toBeLessThanOrEqual(x + w + 0.5); expect(my).toBeGreaterThanOrEqual(y - 0.5); expect(my).toBeLessThan(y + h); }
  for (let i = 1; i < L.length; i++) expect(L[i][1]).toBeLessThanOrEqual(L[i - 1][1] + 0.5); // naik terus, tidak pernah meloncat balik
});
// Tombol Skip dihapus di Phase 3.1. Yang diuji sekarang: dari tahap mana pun pengunjung bisa langsung terus ke Work, dan tidak ada sisa pembukaan.
for (const [stage, u] of [['lock', 0], ['notification', 0.5], ['chat', 1.1], ['hero', 1.8]] as const) for (const via of ['gulir', 'Escape'] as const) test(`P2 lanjut dari ${stage} lewat ${via}`, async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(500); await to(page, u); await expect(page.locator('.open')).toHaveAttribute('data-stage', stage); if (via === 'Escape') await page.keyboard.press('Escape'); else await to(page, 2.2); await expect(page.locator('.open')).toHaveCount(0); await page.waitForTimeout(900); await clean(page);
  expect(await page.evaluate(() => [...document.querySelectorAll('.head p > *, .cta > *, .nav, .memoji')].every((e) => getComputedStyle(e).opacity === '1' && getComputedStyle(e).visibility === 'visible'))).toBe(true); await page.click('.primary'); await expect(app(page)).toHaveAttribute('data-scene', 'desktop');
});
test('P2 sekali per sesi, bisa diputar ulang', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(400); await to(page, 2.2); await page.waitForTimeout(400); await page.reload(); await page.waitForTimeout(600); await expect(page.locator('.open')).toHaveCount(0); await page.click('.cap button >> nth=1'); await idle(page); await page.click('.me'); await expect(app(page)).toHaveAttribute('data-scene', 'hero'); await page.waitForTimeout(400); await expect(page.locator('.open')).toHaveCount(0);
  await page.goto('/#work'); await page.click('[data-pop=view]'); await page.getByRole('menuitem', { name: 'Replay the opening' }).click(); await expect(page.locator('.open')).toHaveAttribute('data-stage', 'lock', { timeout: 6000 }); await expect(page.locator('.open')).toHaveAttribute('data-stage', 'chat', { timeout: 9000 }); await page.keyboard.press('Escape'); await expect(page.locator('.open')).toHaveCount(0);
});
test('P2 reload di tengah, tautan langsung, ubah ukuran', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(500); await to(page, 0.55); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(700); const c = (await page.locator('.ocard').boundingBox())!, a = (await page.locator('.oav').boundingBox())!; expect(c.x).toBeGreaterThanOrEqual(0); expect(c.x + c.width).toBeLessThanOrEqual(390); expect(a.x).toBeGreaterThan(c.x); expect(a.y).toBeGreaterThan(c.y);
  await page.reload(); await expect(page.locator('.open')).toHaveCount(1); await page.goto('about:blank'); await page.goto('/#work'); await expect(page.locator('.w-work')).toBeVisible(); await expect(page.locator('.open')).toHaveCount(0);
});
test('P2 dipakai lewat keyboard dan dalam bahasa Indonesia', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('fp.lang', 'id'); } catch { /* about:blank */ } }); await page.goto('/'); await page.waitForTimeout(500); await to(page, 0.5); await expect(page.locator('.omsg')).toHaveText('Halo! Selamat datang di portofolio saya.'); await page.locator('.ocard').focus(); await page.keyboard.press('Enter'); await expect(page.locator('.open')).toHaveAttribute('data-stage', 'chat', { timeout: 4000 }); await expect(page.locator('.open')).toHaveCount(0, { timeout: 9000 });
});
/* ---------- About ---------- */
test('P2 About: tersedot, menggelap saat digulir, kontrol menyala, lanjut ke Work', async ({ page }) => {
  await seen(page); await page.goto('/'); await page.click('.cap button >> nth=0'); await expect(app(page)).toHaveAttribute('data-scene', 'about'); await idle(page); await clean(page); await expect(page.locator('.cap button').first()).toHaveAttribute('aria-current', 'page'); expect(await page.evaluate(() => location.hash)).toBe('#about');
  const dark = () => page.locator('.abl').evaluateAll((e) => e.filter((x) => (x as HTMLElement).style.getPropertyValue('--o') === '1.00').length), n = await page.locator('.abl').count(); expect(await dark()).toBe(0);
  await page.mouse.move(700, 450); await page.mouse.wheel(0, 700); await page.waitForTimeout(1100); const mid = await dark(); expect(mid).toBeGreaterThan(5); expect(mid).toBeLessThan(n); await expect(page.locator('.wx')).toHaveAttribute('data-wide', 'true'); await page.waitForTimeout(700); expect(await dark()).toBe(mid);
  await page.mouse.wheel(0, 1000); await still(page); await expect(page.locator('.tog')).toHaveAttribute('aria-checked', 'true'); await expect(page.locator('.sqb b')).toContainText('14'); await expect(page.locator('.abfoot')).toHaveAttribute('data-on', 'true'); await expect.poll(dark).toBe(n);
  await page.waitForTimeout(1100); const f = (await page.locator('.fold').boundingBox())!; for (const b of await page.locator('.abtool b').all()) { const r = (await b.boundingBox())!; expect(r.x).toBeGreaterThanOrEqual(f.x - 1); expect(r.y).toBeGreaterThanOrEqual(f.y - 1); expect(r.x + r.width).toBeLessThanOrEqual(f.x + f.width + 1); expect(r.y + r.height).toBeLessThanOrEqual(f.y + f.height + 1); }
  await page.locator('.tog').click(); await expect(page.locator('.tog')).toHaveAttribute('aria-checked', 'false'); await page.locator('.fold').click(); await expect(page.locator('.fold')).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(700, 700); await page.mouse.wheel(0, 2200); await still(page); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); await clean(page); await expect(page.locator('.w-work')).toBeVisible();
});
test('P2 About tidak berjalan sendiri, gulir balik ke hero, cuaca ditandai contoh', async ({ page }) => {
  await seen(page); await page.goto('/#about'); await page.waitForTimeout(3500); expect(await page.locator('.abl').evaluateAll((e) => e.every((x) => (x as HTMLElement).style.getPropertyValue('--o') === '0.00'))).toBe(true); await read(page); await expect(page.locator('.wxa')).toContainText('Demo'); await expect(page.locator('.wxa')).toContainText('Depok'); await expect(page.locator('.abfoot')).toContainText('Gunadarma'); await expect(page.locator('.abfoot')).toContainText('Alfamart'); expect(await page.locator('.abs').textContent()).not.toMatch(/Bogor|Farhan|Example|contoh institusi/);
  await page.mouse.move(700, 700); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -500); await page.waitForTimeout(90); } await still(page); await expect(app(page)).toHaveAttribute('data-scene', 'hero');
});
test('P2 satu gulungan panjang melewati About berurutan, bukan melompatinya', async ({ page }) => { await seen(page); await page.goto('/#about'); await page.waitForTimeout(600); await page.mouse.move(700, 700); const log = new Set<string>(); for (let i = 0; i < 50; i++) { await page.mouse.wheel(0, 80); await page.waitForTimeout(40); log.add(await page.evaluate(() => ['.abtools|data-packed', '.tog|aria-checked', '.app|data-scene'].map((x) => { const [q, a] = x.split('|'); return document.querySelector(q)!.getAttribute(a); }).join(''))); } await still(page); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); expect([...log]).toEqual(expect.arrayContaining(['falsefalseabout', 'truefalseabout', 'truetrueabout', 'truetruedesktop'])); });
test('P2 gulir dari hero membuka About', async ({ page }) => { await seen(page); await page.goto('/'); await page.waitForTimeout(900); await page.mouse.move(700, 700); await page.mouse.wheel(0, 850); await still(page); await expect(app(page)).toHaveAttribute('data-scene', 'about'); });
/* ---------- Folder ke Work ---------- */
test('P2 folder: kartu mendarat tepat, tanpa duplikat, tata letak akhir sama dengan tautan langsung', async ({ page }) => {
  await seen(page); await page.goto('/#work'); await page.waitForTimeout(1300); const map = () => page.evaluate(() => ['.w-work', '.left', '.right', '.dock', ...[...document.querySelectorAll('.card')].map((_, i) => `.grid > :nth-child(${i + 1}) .thumb`)].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })); const want = await map();
  await page.goto('about:blank'); await page.goto('/'); await page.click('.primary'); await expect(page.locator('.folder')).toHaveCount(1); await expect(page.locator('.fcard')).toHaveCount(6); await idle(page); await page.waitForTimeout(900); expect(await map()).toEqual(want); await clean(page); await expect(page.locator('[data-project]')).toHaveCount(9); expect(await page.locator('.thumb').evaluateAll((e) => e.every((x) => getComputedStyle(x).visibility === 'visible'))).toBe(true); await page.locator('[data-cat=Web]').click(); await expect(page.locator('[data-cat=Web]')).toHaveAttribute('aria-pressed', 'true');
});
test('P2 folder: dipotong klik, Escape, dan tombol kembali', async ({ page }) => {
  await seen(page); await page.goto('/'); await page.click('.primary'); await page.waitForTimeout(900); await page.keyboard.press('Escape'); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); await idle(page); await page.waitForTimeout(700); await clean(page); await expect(page.locator('.w-work')).toBeVisible(); await expect(app(page)).not.toHaveAttribute('data-fold', /./);
  await page.click('.me'); await page.waitForTimeout(500); await page.click('.primary'); await page.waitForTimeout(300); await page.mouse.click(720, 700); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); await idle(page);
  await page.click('.me'); await page.waitForTimeout(500); await page.click('.primary'); await page.waitForTimeout(1200); await page.goBack(); await expect(app(page)).toHaveAttribute('data-scene', 'hero'); await idle(page); await page.waitForTimeout(600); await clean(page); await expect(page.locator('.primary')).toBeVisible();
});
test('P2 navigasi sangat cepat tidak meninggalkan sisa', async ({ page }) => {
  await seen(page); await page.goto('/'); await page.waitForTimeout(300); const nav = (i: number) => page.locator('.cap button').nth(i).evaluate((e: HTMLElement) => e.click()), me = () => page.locator('.me').evaluate((e: HTMLElement) => e.click());
  for (const [i, ms] of [[0, 60], [1, 200], [0, 90], [1, 700], [2, 40], [0, 500], [1, 1500], [0, 30], [1, 10]]) { await nav(i); await page.waitForTimeout(ms); if (ms === 90 || ms === 500) await me(); } await idle(page); await page.waitForTimeout(900); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); await clean(page); await expect(page.locator('.w-work')).toHaveAttribute('data-top', 'true');
  await me(); await page.waitForTimeout(700); expect(await page.evaluate(() => [...document.querySelectorAll('.head p > *, .sticker, .memoji')].filter((e) => (e as HTMLElement).offsetWidth).every((e) => getComputedStyle(e).opacity === '1' && getComputedStyle(e).visibility === 'visible'))).toBe(true);
});
/* ---------- Tema ---------- */
for (const u of ['/', '/#work', '/#about']) test(`P2 gerhana tema ${u}`, async ({ page }) => {
  await seen(page); await page.goto(u); await page.waitForTimeout(1300); const t0 = await page.locator('.wall video').evaluate((v: HTMLVideoElement) => { (window as unknown as { v: Element }).v = v; return v.currentTime; });
  await page.click('.sun'); await expect(page.locator('.sunring')).toHaveCount(1); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await expect(page.locator('.sunring')).toHaveCount(0, { timeout: 6000 }); await expect(page.locator('html')).not.toHaveAttribute('data-sweep', /./); expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { v: Element }).v === document.querySelector('.wall video'))).toBe(true); if (u === '/#work') expect(await page.locator('.wall video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(t0);
  for (let i = 0; i < 5; i++) await page.locator('.sun').evaluate((e: HTMLElement) => e.click()); await expect(page.locator('.sunring')).toHaveCount(0, { timeout: 8000 }); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light'); await expect(page.locator('.sticker')).toHaveCount(6);
});
/* ---------- Gerakan dikurangi, sentuh, ukuran, aksesibilitas ---------- */
test('P2 gerakan dikurangi: tanpa pembukaan, tanpa folder, tanpa gerhana', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await expect(page.locator('.open')).toHaveCount(0); await expect(page.locator('.primary')).toBeVisible(); const b = (await page.locator('.key.phone').boundingBox())!; await page.mouse.move(b.x + 10, b.y + 10); await page.waitForTimeout(250); expect(await pose(page, 'phone')).toEqual({ rx: 26, ry: 0 });
  await page.click('.cap button >> nth=0'); await expect(app(page)).toHaveAttribute('data-scene', 'about'); await expect(page.locator('.abfoot')).toHaveAttribute('data-on', 'true'); await page.click('.sun'); await expect(page.locator('.sunring')).toHaveCount(0); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await page.locator('.abgo').click(); await expect(app(page)).toHaveAttribute('data-scene', 'desktop'); await expect(page.locator('.folder')).toHaveCount(0);
});
test.describe('sentuh', () => { test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); test('P2 ponsel: tap notifikasi, tap ikon, target cukup besar', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(500); await to(page, 0.5); expect((await page.locator('.ocard').boundingBox())!.height).toBeGreaterThanOrEqual(44); await page.tap('.ocard'); await expect(page.locator('.open')).toHaveCount(0, { timeout: 14000 }); await page.waitForTimeout(1300); await page.tap('.key.web'); await expect(page.locator('[data-cat=Web]')).toHaveAttribute('aria-pressed', 'true'); await idle(page); await clean(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}); });
for (const lang of ['en', 'id']) for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [390, 844], [360, 800]]) test(`P2 About muat ${lang} ${w}x${h}`, async ({ page }) => {
  await seen(page); await page.addInitScript((l) => { try { localStorage.setItem('fp.lang', l); } catch { /* about:blank */ } }, lang); await page.setViewportSize({ width: w, height: h }); await page.goto('/#about'); await page.waitForTimeout(400); await read(page); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const g = (s: string) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()); const t = g('.abw, .abt'), f = g('.abfoot > *'), n = document.querySelector('.nav nav')!.getBoundingClientRect(); return { l: Math.min(...t.map((b) => b.left), ...f.map((b) => b.left)), r: Math.max(...t.map((b) => b.right), ...f.map((b) => b.right)), top: Math.min(...t.map((b) => b.top)), nav: n.bottom, bot: Math.max(...t.map((b) => b.bottom)), ft: Math.min(...f.map((b) => b.top)), fb: Math.max(...f.map((b) => b.bottom)), over: document.documentElement.scrollWidth > innerWidth }; });
  expect(r.l).toBeGreaterThanOrEqual(8); expect(r.r).toBeLessThanOrEqual(w - 8); expect(r.top).toBeGreaterThan(r.nav); expect(r.bot).toBeLessThanOrEqual(r.ft); expect(r.fb).toBeLessThanOrEqual(h); expect(r.over).toBe(false);
});
for (const theme of ['light', 'dark'] as const) test(`P2 axe ${theme}`, async ({ page }) => {
  const bad = async () => (await new Axe({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`);
  await page.emulateMedia({ colorScheme: theme }); await page.goto('/#about'); await page.waitForTimeout(400); await read(page); await page.waitForTimeout(900); expect(await bad()).toEqual([]);
  await page.goto('about:blank'); await page.goto('/'); await page.waitForTimeout(500); await to(page, 0.5); await page.waitForTimeout(300); expect(await bad()).toEqual([]);
});
