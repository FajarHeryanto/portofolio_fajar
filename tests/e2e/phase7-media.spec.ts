import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
/** Lagu dan sampul asli pada isi lengkap. LOCAL=1 menguji build:local; dengan BASE=<alamat> bisa juga menguji `npm run dev`. */
interface Track { title: string; artist: string; album: string; year: number; src: string; cover: string; duration: number }
const OWN = !!process.env.LOCAL && existsSync('private/playlist.json'), list = OWN ? JSON.parse(readFileSync('private/playlist.json', 'utf8')) as Track[] : [], errors: string[] = [];
/** Permukaan CD adalah olahan bundar dari sampul aslinya, dengan nama berkas yang sama (tools/disc-art.py). */
const disc = (t: Track) => t.cover.replace('/covers/', '/discs/');
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex'), time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
test.use({ locale: 'en-US', timezoneId: 'Asia/Jakarta' }); test.skip(!OWN, 'butuh folder private');
test.beforeEach(async ({ page }) => { errors.length = 0; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.addInitScript(() => { try { sessionStorage.setItem('fp.intro', 'seen'); } catch { /* about:blank */ } const w = window as unknown as { A: HTMLAudioElement[] }; w.A = []; const O = window.Audio; window.Audio = function (...a: [string?]) { const e = new O(...a); w.A.push(e); return e; } as unknown as typeof Audio; }); });
test.afterEach(() => expect(errors).toEqual([]));
const snd = (p: Page) => p.evaluate(() => { const a = (window as unknown as { A: HTMLAudioElement[] }).A; return { n: a.length, on: a.filter((x) => !x.paused && !x.ended).length, t: a[0]?.currentTime ?? 0, dur: a[0]?.duration ?? 0, src: a[0]?.src ?? '' }; });
const still = async (p: Page) => { await p.waitForTimeout(150); await expect(p.locator('.gmesh')).toHaveCount(0, { timeout: 9000 }); await p.waitForTimeout(150); };
const pics = (p: Page, s: string) => p.locator(s).first().evaluate((e: HTMLImageElement) => ({ src: decodeURIComponent(new URL(e.currentSrc || e.src).pathname), ok: e.complete && e.naturalWidth > 0, w: e.naturalWidth, h: e.naturalHeight, fit: getComputedStyle(e).objectFit, sq: Math.abs(e.offsetWidth - e.offsetHeight) }));
const ORDER = [0, 1, 2, 3, 4, 5, 6];

test('P7 berkas yang dilayani sama persis dengan 7 lagu dan 7 sampul asli', async ({ page }) => {
  await page.goto('/#work'); for (const t of list) for (const f of [t.src, t.cover]) { const r = await page.request.get(`/private/${f}`); expect(r.status(), f).toBe(200); expect(sha(await r.body()), f).toBe(sha(readFileSync(`private/${f}`))); }
});
for (const theme of ['light', 'dark'] as const) test(`P7 tujuh lagu asli, ${theme}: judul, artis, album, tahun, sampul, durasi, widget, dan pemutar kecil`, async ({ page }) => {
  test.setTimeout(150000); await page.addInitScript((d) => localStorage.setItem('fp.theme', d), theme); await page.goto('/#work'); await expect(page.locator('.w-work')).toBeVisible(); await page.waitForTimeout(900); await page.click('[data-app=music]'); await still(page); if (theme === 'dark') await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).not.toContainText('Ambient Demo'); await expect(page.locator('body')).not.toContainText('Original demo audio');
  for (const [k, i] of ORDER.entries()) { const t = list[i];
    // lewat widget atau tombol berikutnya, ke CD yang dituju; CD jauh dicapai dengan tombol panah di daftar
    for (let g = 0; g < 7 && await page.locator('.minfo h3').textContent() !== t.title; g++) await page.getByRole('button', { name: 'Next song' }).click();
    if (!k) await page.click('.mplay'); await expect.poll(async () => { const s = await snd(page); return s.src.endsWith(t.src) && s.on === 1 && s.t > .25; }, { timeout: 9000 }).toBe(true); const s = await snd(page); expect(s.n).toBe(1);
    await expect(page.locator('.minfo h3')).toHaveText(t.title); await expect(page.locator('.minfo dd')).toHaveText([t.artist, t.album, String(t.year)]); expect(Math.abs(s.dur - t.duration)).toBeLessThan(.2); await expect(page.locator('.mtime[data-dur]')).toHaveText(time(s.dur));
    for (const where of ['.cd[data-cur=true] .dface img', '.wg.np .disc img']) { const c = await pics(page, where); expect(c.src, where).toContain(`/private/${disc(t)}`); expect(c, where).toMatchObject({ ok: true, fit: 'cover', sq: 0 }); }
    await expect(page.locator('.wg.np h3 em')).toHaveText('Playing'); await expect(page.locator('.mtags')).toHaveText('PlayingLocal full-content'); await expect(page.locator('.wg.np > strong')).toHaveText(t.title); await expect(page.locator('.wg.np > span').first()).toHaveText(t.artist);
    await page.click('[data-pop=np]'); await expect(page.locator('.pop.np strong')).toHaveText(t.title); await expect(page.locator('.pop.np small').first()).toHaveText(t.artist); expect((await pics(page, '.pop.np .disc img')).src).toContain(`/private/${disc(t)}`); await page.click('[data-pop=np]'); await expect(page.locator('.pop.np')).toHaveCount(0);
  }
});
test('P7 Genie: lagu dan sampul asli tetap ikut saat jendela dikecilkan lalu dibuka lagi', async ({ page }) => {
  await page.goto('/#work'); await expect(page.locator('.w-work')).toBeVisible(); await page.waitForTimeout(900); await page.click('[data-app=music]'); await still(page); await page.getByRole('button', { name: 'Next song' }).click(); await page.click('.mplay'); await expect.poll(async () => (await snd(page)).t).toBeGreaterThan(.3); const a = (await snd(page)).t;
  await page.locator('.w-music .ly').click(); await still(page); await expect(page.locator('.wg.np > strong')).toHaveText('End of Beginning'); await page.click('[data-app=music]'); await still(page); await expect(page.locator('.minfo h3')).toHaveText('End of Beginning'); expect((await pics(page, '.cd[data-cur=true] .dface img')).src).toContain('03-end-of-beginning.webp'); const b = await snd(page); expect(b.t).toBeGreaterThan(a); expect(b).toMatchObject({ n: 1, on: 1 });
});
test.describe('ponsel', () => { test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  test('P7 ponsel: tujuh lagu asli dengan sampul dan durasinya', async ({ page }) => {
    await page.goto('/#work'); await page.waitForTimeout(1200); await page.tap('[data-app=music]'); await still(page); await page.tap('.mplay');
    for (let k = 0; k < 7; k++) { const t = list[k]; if (k) await page.getByRole('button', { name: 'Next song' }).tap(); await expect(page.locator('.minfo h3')).toHaveText(t.title); await expect.poll(async () => { const s = await snd(page); return s.src.endsWith(t.src) && s.t > .25; }, { timeout: 9000 }).toBe(true); await expect(page.locator('.mtime[data-dur]')).toHaveText(time(t.duration)); const c = await pics(page, '.cd[data-cur=true] .dface img'); expect(c.src).toContain(disc(t)); expect(c).toMatchObject({ ok: true, sq: 0 }); }
  });
});
test('P7 semua gambar asli termuat, tidak gepeng, dan bukan pengganti', async ({ page }) => {
  test.setTimeout(150000); await page.goto('/#work'); await expect(page.locator('.w-work')).toBeVisible(); await page.waitForTimeout(900); const seen = new Set<string>();
  const check = async (where: string) => { await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => { (i as HTMLImageElement).loading = 'eager'; })); await expect.poll(() => page.evaluate(() => [...document.images].every((i) => i.complete)), { timeout: 9000 }).toBe(true);
    const all = await page.evaluate(() => [...document.images].filter((i) => i.offsetWidth > 4).map((i) => ({ src: new URL(i.currentSrc || i.src).pathname, w: i.naturalWidth, r: i.naturalWidth / i.naturalHeight, b: i.offsetWidth / i.offsetHeight, fit: getComputedStyle(i).objectFit })));
    for (const i of all) { seen.add(i.src); expect(i.w, `${where} ${i.src}`).toBeGreaterThan(0); if (i.fit === 'fill') expect(Math.abs(i.r / i.b - 1), `gepeng: ${where} ${i.src}`).toBeLessThan(.03); } };
  await check('desktop'); for (const a of ['chat', 'notes', 'music', 'terminal', 'photos', 'cv']) { await page.click(`.dock [data-app=${a}]`); await still(page); await check(a); } await page.goto('about:blank'); await page.goto('/#work/nexora-erp'); await page.waitForTimeout(1500); await check('studi kasus'); await page.goto('about:blank'); await page.goto('/#home'); await page.waitForTimeout(1500); await check('hero');
  expect([...seen].filter((s) => /demo|placeholder/i.test(s))).toEqual([]); expect(seen.size).toBeGreaterThan(25);
});
