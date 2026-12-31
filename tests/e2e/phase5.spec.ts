import { expect, test, type Page } from '@playwright/test';
/** Phase 5: bahasa, metadata, dan koreksi tampilan di lebar tertentu. */
test.use({ timezoneId: 'Asia/Jakarta' });
const go = async (page: Page, lang: string, hash: string) => { await page.addInitScript((l) => { sessionStorage.setItem('fp.intro', 'seen'); localStorage.setItem('fp.lang', l); }, lang); await page.goto(`/${hash}`); await page.waitForTimeout(1200); };
const box = async (page: Page, s: string) => (await page.locator(s).first().boundingBox())!;

test('P5 bahasa Indonesia: hero, nama aplikasi, judul jendela, dan metadata', async ({ page }) => {
  await go(page, 'id', '#home'); await expect(page.locator('[data-slot=verb]')).toContainText('membuat'); await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  expect(await page.locator('meta[name=description]').getAttribute('content')).toContain('Portofolio Fajar'); await page.goto('about:blank'); await page.goto('/#work'); await page.waitForTimeout(900);
  for (const [id, name] of [['notes', 'Catatan'], ['music', 'Musik'], ['photos', 'Foto'], ['terminal', 'Terminal']]) await expect(page.locator(`.dock [data-app=${id}]`)).toHaveAttribute('aria-label', name);
  await page.click('.dock [data-app=photos]'); await expect(page.locator('.gmesh')).toHaveCount(0, { timeout: 9000 }); await expect(page.locator('.phs .ttl')).toHaveText('Foto'); const all = await page.locator('body').innerText(); for (const w of ['develop aplikasi', 'mengintip', 'basis data', 'peramban', 'Lagi diputar']) expect(all).not.toContain(w);
});
test('P5 bahasa Inggris tetap: hero, nama aplikasi, dan metadata', async ({ page }) => {
  await go(page, 'en', '#home'); await expect(page.locator('[data-slot=verb]')).toContainText('develop'); expect(await page.locator('meta[name=description]').getAttribute('content')).toContain('Portfolio of Fajar'); await page.goto('about:blank'); await page.goto('/#work'); await expect(page.locator('.dock [data-app=photos]')).toHaveAttribute('aria-label', 'Photos');
});
test('P5 tidak ada catatan internal yang terlihat pengunjung', async ({ page }) => {
  await go(page, 'en', '#work'); const text = await page.evaluate(() => [...document.querySelectorAll('*')].flatMap((e) => [e.getAttribute('title'), e.getAttribute('aria-label')]).join(' ') + document.body.innerText); expect(text).not.toMatch(/temporary|awaits|placeholder|sementara|menunggu keputusan/i);
});
for (const [w, h] of [[1440, 900], [1366, 768], [1280, 720], [1024, 768], [768, 1024], [390, 844], [375, 667], [360, 800]]) for (const lang of ['id', 'en']) test(`P5 kalimat pertama hero ${lang} ${w}x${h}: jarak kata benar, tidak keluar layar, stiker tidak menutupi`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await go(page, lang, '#home'); await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const B = (e: Element) => e.getBoundingClientRect(), row = [...document.querySelectorAll('.head p')[1].children].filter((e) => B(e).width > 4), fs = parseFloat(getComputedStyle(document.querySelector('.head')!).fontSize); const words = [...document.querySelectorAll('.head .v-line, .head p:first-child > span, .primary, .cta p')];
    return { gaps: row.slice(1).map((e, i) => (B(e).left - B(row[i]).right) / fs), right: Math.max(...row.map((e) => B(e).right)), hit: [...document.querySelectorAll<HTMLElement>('.sticker')].filter((s) => { const a = B(s), x = a.width * 0.12, y = a.height * 0.12; return words.some((e) => { const b = B(e), p = b.height * 0.14; return a.left + x < b.right && a.right - x > b.left && a.top + y < b.bottom - p && a.bottom - y > b.top + p; }); }).map((s) => s.dataset.sticker) }; });
  for (const g of r.gaps) expect(g).toBeGreaterThan(0.1); expect(r.right).toBeLessThanOrEqual(w - 4); expect(r.hit).toEqual([]);
});
test('P5 Musik di tablet: tombol tidak tertutup Dock, dan durasi sebaris di lebar 1024', async ({ page }) => { test.skip(!process.env.LOCAL, 'durasi hanya ada bila berkas lagunya ada');
  await page.setViewportSize({ width: 768, height: 1024 }); await go(page, 'id', '#work'); await page.click('.dock [data-app=music]'); await page.waitForTimeout(1300); const bar = await box(page, '.mbar'), dock = await box(page, '.dock'); expect(bar.y + bar.height).toBeLessThanOrEqual(dock.y);
  await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(500); const a = await box(page, '.mbar .mtime'), d = await box(page, '.mbar .mtime[data-dur]'); expect(Math.abs(a.y - d.y)).toBeLessThan(2);
});
test('P5 lebar 1024: tanggal utuh, garis waktu tidak mencoret nama', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 }); await go(page, 'id', '#home'); const now = await box(page, '.now'), clock = await box(page, '.tools .clock'); expect(clock.x).toBeGreaterThan(now.x + now.width);
  await page.goto('about:blank'); await page.goto('/#work'); await page.waitForTimeout(900); await page.click('.wg.exp .cover'); await page.waitForTimeout(1300);
  expect(await page.evaluate(() => { const q = [...document.querySelectorAll('.exs')].map((e) => [e.querySelector('i')!.getBoundingClientRect(), e.querySelector('span')!.getBoundingClientRect()]); return q.every(([, t], k) => !q[k + 1] || t.bottom <= q[k + 1][0].top + 2); })).toBe(true);
});
