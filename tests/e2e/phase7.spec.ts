import { expect, test, type Page } from '@playwright/test';
const errors: string[] = [];
test.use({ locale: 'en-US', timezoneId: 'Asia/Jakarta' });
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { sessionStorage.setItem('fp.intro', 'seen'); } catch { /* about:blank */ } }); errors.length = 0; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => expect(errors).toEqual([]));
const desk = async (p: Page) => { await p.goto('/#work'); await expect(p.locator('.w-work')).toBeVisible(); await p.waitForTimeout(900); };
const still = async (p: Page) => { await expect(p.locator('.gmesh')).toHaveCount(0, { timeout: 8000 }); await expect(p.locator('.app')).not.toHaveAttribute('data-busy', /./, { timeout: 8000 }); };

/* ---------- media ---------- */
test('P7 wallpaper tetap hidup bila dijeda sebelum videonya sempat mulai', async ({ page }) => {
  await page.addInitScript(() => { // koneksi lambat: play() pertama belum selesai saat Genie menjeda video, jadi ditolak dengan AbortError
    const play = HTMLMediaElement.prototype.play; let slow = true;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { if (!slow || !this.closest?.('.wall')) return play.call(this); return new Promise((_, no) => { const t = setInterval(() => { if (!document.querySelector('.gmesh')) return; clearInterval(t); slow = false; no(new DOMException('dijeda', 'AbortError')); }, 10); }); };
  });
  await desk(page); await page.click('.dock [data-app=notes]'); await still(page); await expect(page.locator('.wall video')).toHaveCount(1); await expect.poll(() => page.locator('.wall video').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { timeout: 8000 }).toBe(true);
});
test('P7 status pemutar mengikuti suaranya: error sesaat dari peramban tidak menghentikan CD', async ({ page }) => {
  test.skip(!process.env.LOCAL, 'situs publik tidak membawa berkas lagu');
  await page.addInitScript(() => { const w = window as unknown as { au?: HTMLAudioElement }; const A = window.Audio; window.Audio = function (...a: ConstructorParameters<typeof Audio>) { return (w.au = new A(...a)); } as unknown as typeof Audio; });
  await desk(page); await page.click('.dock [data-app=music]'); await still(page); await page.click('.mplay'); const disc = page.locator('.w-music .cd[data-cur=true] .disc'); await expect(disc).toHaveAttribute('data-spin', 'true', { timeout: 9000 }); await page.waitForTimeout(400);
  await page.evaluate(() => (window as unknown as { au: HTMLAudioElement }).au.dispatchEvent(new Event('error'))); await page.waitForTimeout(1300); await expect(disc).toHaveAttribute('data-spin', 'true'); await expect(page.locator('.merr')).toHaveCount(0); await page.click('.mplay'); await expect(disc).toHaveAttribute('data-spin', 'false'); expect(await page.evaluate(() => (window as unknown as { au: HTMLAudioElement }).au.paused)).toBe(true);
});
/* ---------- ponsel direbahkan ---------- */
for (const [w, h] of [[844, 390], [800, 360], [667, 375], [932, 430]]) test(`P7 lanskap ${w}x${h}: kartu About, stiker, dan bar pemutar tidak menutupi teks`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.goto('/#home'); await page.waitForTimeout(900);
  const hit = (a: string, b: string, pad = 0) => page.evaluate(([a, b, pad]) => { const box = (q: string) => [...document.querySelectorAll(q)].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.getBoundingClientRect()).filter((r) => r.width > 1 && r.height > 1), P = +pad; return box(a as string).some((x) => box(b as string).some((y) => x.left < y.right - P && x.right > y.left + P && x.top < y.bottom - P && x.bottom > y.top + P)); }, [a, b, pad] as const);
  expect(await hit('.sticker', '.head p > *, .cta > *', 10), 'stiker x teks hero').toBe(false);
  await page.goto('about:blank'); await page.goto('/#about'); await page.waitForTimeout(900); for (let i = 0, y = await page.evaluate(() => scrollY / innerHeight); i < 60 && (await page.locator('.abfoot').getAttribute('data-on')) !== 'true'; i++) { y += 0.05; await page.evaluate((v) => scrollTo(0, v * innerHeight), y); await page.waitForTimeout(50); }
  await page.waitForTimeout(1200); await expect(page.locator('.abfoot')).toBeVisible(); expect(await hit('.abfoot > *', '.abw, .abt'), 'kartu x kalimat').toBe(false); expect(await page.locator('.abfoot').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
  await desk(page); await page.click('.dock [data-app=music]'); await still(page); await page.waitForTimeout(300); expect(await hit('.mbar', '.minfo h3, .minfo dt, .minfo dd'), 'bar x info lagu').toBe(false); expect(await hit('.mbar', '.dock'), 'bar x Dock').toBe(false); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
/* ---------- papan tombol ---------- */
for (const [w, h] of [[1440, 900], [390, 844]]) test(`P7 fokus tidak masuk ke bagian yang tertutup studi kasus (${w})`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.goto('/#work/nexora-erp'); await expect(page.locator('.case')).toBeVisible(); await page.waitForTimeout(1500); for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const lost = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return ''; return e.closest('.col, .dockwrap') ? e.outerHTML.slice(0, 120) : ''; }); expect(lost).toBe(''); }
  await page.keyboard.press('Escape'); await expect(page.locator('.case')).toHaveCount(0, { timeout: 8000 }); await still(page); await page.waitForTimeout(900); await expect(page.locator('.dock [data-app=music]')).toBeVisible(); await expect(page.locator('.crt h3 button')).toBeVisible();
});
/* ---------- isi publik ---------- */
test('P7 tidak ada catatan internal, peta kode, manifest, atau service worker di versi publik', async ({ page }) => {
  test.skip(!!process.env.LOCAL, 'khusus versi publik'); const files: string[] = []; page.on('response', (r) => { if (/\.(js|css)(\?|$)/.test(r.url())) files.push(r.url()); }); await desk(page); await page.waitForTimeout(1600); expect(files.length).toBeGreaterThan(3);
  for (const u of new Set(files)) { const r = await page.request.get(u), t = await r.text(); expect(t, u).not.toMatch(/sourceMappingURL|serviceWorker|not_independently_verified|pending_public_asset_review|provided_screenshot|private\/music|\/home\/|C:\\\\/); expect((await page.request.get(`${u}.map`)).status()).toBe(404); expect(r.headers().sourcemap).toBeUndefined(); }
  expect(await page.evaluate(async () => [(await navigator.serviceWorker?.getRegistrations?.())?.length ?? 0, (await caches?.keys?.())?.length ?? 0])).toEqual([0, 0]);
  for (const p of ['private', 'private/playlist.json', 'private/cv-page.webp', 'private/CV_ATS_Fajar_Heryanto_Saputra_Revisi.pdf', 'private/music/audio/01-die-with-a-smile.mp3', 'content.config.json', 'package.json', '.env', '.git/config', '%2e%2e/private/playlist.json']) expect((await page.request.get(`/${p}`)).status(), p).toBe(404);
});
