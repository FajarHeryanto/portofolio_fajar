import { expect, test, type Page } from '@playwright/test';
import Axe from '@axe-core/playwright';
import { PNG } from 'pngjs';
const errors: string[] = [];
test.use({ locale: 'en-US', timezoneId: 'Asia/Jakarta' });
// Pembukaan Phase 2 diuji di phase2.spec.ts; di sini sesi dianggap sudah pernah melihatnya.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { sessionStorage.setItem('fp.intro', 'seen'); } catch { /* about:blank */ } }); errors.length = 0; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => expect(errors).toEqual([]));
const desk = async (p: Page) => { await p.goto('/#work'); await expect(p.locator('.w-work')).toBeVisible(); await p.waitForTimeout(900); };
const vid = (p: Page, s: string) => p.locator(s).evaluate((v: HTMLVideoElement) => ({ paused: v.paused, t: v.currentTime, muted: v.muted, loop: v.loop }));

test('T02 Memoji diam selama pointer di luar wajah', async ({ page }) => {
  await page.goto('/'); await page.mouse.move(300, 320);
  for (const [x, y] of [[420, 320], [800, 320], [700, 450], [610, 470]]) { await page.mouse.move(x, y); await page.waitForTimeout(700); expect(await vid(page, '.memoji video')).toMatchObject({ paused: true, t: 0 }); }
});
test('T03 Memoji: sekali putar, reset, ulang', async ({ page }) => {
  await page.goto('/'); const f = (await page.locator('.face').boundingBox())!; const c: [number, number] = [f.x + f.width / 2, f.y + f.height / 2];
  const before = await page.locator('.memoji').evaluate((e: HTMLElement) => e.offsetLeft);
  await page.mouse.move(...c); await page.waitForTimeout(700);
  const a = await vid(page, '.memoji video'); expect(a.paused).toBe(false); expect(a.t).toBeGreaterThan(0.2); expect(a.muted).toBe(true); expect(a.loop).toBe(false);
  await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'finished', { timeout: 6000 });
  await page.waitForTimeout(600); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'finished');
  await page.mouse.move(100, 600); await page.waitForTimeout(500); expect(await vid(page, '.memoji video')).toMatchObject({ paused: true, t: 0 });
  await page.mouse.move(...c); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'playing');
  await page.mouse.move(100, 600); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'idle');
  expect(await page.locator('.memoji').evaluate((e: HTMLElement) => e.offsetLeft)).toBe(before);
});
test('T04a Memoji lewat keyboard', async ({ page }) => { await page.goto('/'); await page.locator('.face').focus(); await page.keyboard.press('Enter'); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'playing'); });
test('T05 tiga bidang berputar berurutan tanpa overflow', async ({ page }) => {
  await page.goto('/'); const seen: string[] = [], modes = new Set<string>(), t0 = Date.now();
  while (Date.now() - t0 < 26000 && seen.length < 4) { const [c, m, over] = await page.evaluate(() => [document.querySelector<HTMLElement>('.head')!.dataset.cycle!, document.querySelector<HTMLElement>('[data-slot=verb]')!.dataset.verb!, document.documentElement.scrollWidth > innerWidth] as const); if (seen.at(-1) !== c) seen.push(c); modes.add(m); expect(over).toBe(false); await page.waitForTimeout(25); }
  expect(seen).toEqual(['develop', 'cyber', 'sql', 'develop']); for (const m of ['code', 'uncode', 'scramble', 'select', 'erase', 'show']) expect([...modes]).toContain(m);
});
test('T06 stiker digeser, terkelupas, menempel', async ({ page }) => {
  await page.goto('/'); const s = page.locator('[data-sticker=shield]'); const b = (await s.boundingBox())!;
  await page.mouse.move(b.x + 50, b.y + 50); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(b.x + 50 + i * 9, b.y + 50 + i * 6); await page.waitForTimeout(16); }
  await expect(s.locator('.flap')).toBeVisible(); await page.mouse.up(); await page.mouse.move(700, 850); await expect(s.locator('.flap')).toBeHidden({ timeout: 4000 });
  const n = (await s.boundingBox())!; expect(n.x - b.x).toBeGreaterThan(90); await page.click('.primary'); await expect(page.locator('.w-work')).toBeVisible();
});
test('T07 hero ke Work ke hero, tombol kembali browser', async ({ page }) => {
  await page.goto('/'); await page.click('.primary'); await expect(page.locator('.app')).toHaveAttribute('data-scene', 'desktop');
  await page.goBack(); await expect(page.locator('.app')).toHaveAttribute('data-scene', 'hero'); await page.goForward(); await expect(page.locator('.app')).toHaveAttribute('data-scene', 'desktop');
  await page.click('.me'); await expect(page.locator('.app')).toHaveAttribute('data-scene', 'hero');
});
test('T08 wallpaper bergerak di desktop, berhenti di hero dan saat gerakan dimatikan', async ({ page }) => {
  await page.goto('/'); expect((await vid(page, '.wall video')).paused).toBe(true); await page.click('.primary'); await page.waitForTimeout(1200);
  const a = await vid(page, '.wall video'); await page.waitForTimeout(800); const b = await vid(page, '.wall video'); expect(b.t).toBeGreaterThan(a.t); expect(b).toMatchObject({ muted: true, loop: true });
  await page.waitForFunction(() => !document.querySelector<HTMLElement>('.app')!.dataset.busy); /* menu bar selesai meluncur turun */
  await page.click('[data-pop=cc]'); await page.getByRole('switch', { name: 'Motion' }).click(); expect((await vid(page, '.wall video')).paused).toBe(true);
});
test('T08b video gagal dimuat, poster tetap tampil', async ({ page }) => { await page.route('**/wallpaper-*.mp4', (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: 'rusak' })); await desk(page); await expect(page.locator('.wall video')).toHaveCount(0); expect(await page.locator('.wall').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('poster'); });
test('T09 tema dan bahasa tersimpan', async ({ page }) => {
  await page.goto('/'); await page.click('.sun'); await page.getByRole('button', { name: 'ID', exact: true }).first().click(); await expect(page.locator('.primary')).toContainText('Lihat karya');
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await expect(page.locator('html')).toHaveAttribute('lang', 'id'); await expect(page.locator('.primary')).toContainText('Lihat karya');
});
for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844], [360, 800]]) test(`T10/T22-24 tata letak ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  for (const u of ['/', '/#work']) {
    await page.goto('about:blank'); await page.goto(u); await page.waitForTimeout(1100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const r = await page.evaluate(() => { const g = (s: string) => { const e = document.querySelector(s); if (!e || getComputedStyle(e).display === 'none') return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }; return { notch: g('.notch'), nav: g('.nav nav'), left: g('.mbl'), right: g('.mbr'), win: g('.w-work'), dock: g('.dock'), cta: g('.primary'), me: g('.me'), tail: g('.mini') ?? g('.tools') }; });
    expect(r.nav!.l).toBeGreaterThanOrEqual(r.me!.r); expect(r.nav!.r).toBeLessThanOrEqual(r.tail!.l + 0.5);
    if (w >= 900) { expect(r.notch!.t).toBe(0); expect((r.notch!.l + r.notch!.r) / 2).toBeCloseTo(w / 2, 0); expect(r.nav!.t).toBeGreaterThanOrEqual(r.notch!.b); if (u !== '/') { expect(r.left!.r).toBeLessThanOrEqual(r.notch!.l); expect(r.right!.l).toBeGreaterThanOrEqual(r.notch!.r); expect(r.win!.b).toBeLessThanOrEqual(r.dock!.t); } } else expect(r.notch).toBeNull();
    if (u === '/') { expect(r.cta!.b).toBeLessThan(h); expect(r.cta!.r).toBeLessThan(w); } else { expect(r.dock!.l).toBeGreaterThanOrEqual(0); expect(r.dock!.r).toBeLessThanOrEqual(w); }
  }
});
test('T11 hotspot cursor paket', async ({ page }) => { await page.goto('/'); expect(await page.evaluate(() => getComputedStyle(document.documentElement).cursor)).toMatch(/cursor\.svg.*4 3/); await desk(page); expect(await page.locator('#work-search').evaluate((e) => getComputedStyle(e).cursor)).toBe('text'); });
test('T12 dock: membesar, buka, titik aktif, tutup', async ({ page }) => {
  await desk(page); const m = page.locator('.dock [data-app=music]'); const w0 = (await m.boundingBox())!.width; await m.hover(); await page.waitForTimeout(300); expect((await m.boundingBox())!.width).toBeGreaterThan(w0 * 1.2);
  await m.click(); await expect(page.locator('.w-music')).toBeVisible(); await expect(m.locator('.dotr')).toHaveCount(1); await expect(page.locator('.w-music')).toContainText('Artist');
  await page.keyboard.press('Escape'); await expect(page.locator('.w-music')).toHaveCount(0); await expect(page.locator('.w-work')).toBeVisible();
});
test('T13a tombol jendela: kecilkan, pulihkan, penuh, tutup', async ({ page }) => {
  await desk(page); const w = page.locator('.w-work'); await w.getByRole('button', { name: 'Fill the screen' }).click(); await page.waitForTimeout(600); expect((await w.boundingBox())!.width).toBeGreaterThan(1380); await w.getByRole('button', { name: 'Restore size' }).click(); await page.waitForTimeout(600);
  await w.getByRole('button', { name: 'Minimize' }).click(); await expect(w).toBeHidden(); await page.click('.dock [data-app=work]'); await expect(w).toBeVisible(); await page.waitForTimeout(500); await w.getByRole('button', { name: 'Close' }).click(); await expect(w).toHaveCount(0);
});
test('T14 Finder: kategori, cari, kosong, hapus', async ({ page }) => {
  await desk(page); const cards = page.locator('.card'); await expect(cards).toHaveCount(9); await page.click('[data-cat=Dev]'); await expect(cards).toHaveCount(2); await page.keyboard.press('/'); await page.waitForTimeout(150); await page.keyboard.type('GRAFANA'); await expect(cards).toHaveCount(1);
  await page.keyboard.type('zzz'); await expect(page.locator('.empty')).toContainText('No projects found'); await page.getByRole('button', { name: 'Clear search' }).click(); await expect(cards).toHaveCount(2); await page.click('[data-cat=Video]'); await expect(page.locator('.empty')).toBeVisible();
});
test('T15a pratinjau proyek lewat spasi, fokus kembali', async ({ page }) => { await desk(page); await page.locator('[data-project=nexora-erp]').focus(); await page.keyboard.press('Space'); await expect(page.getByRole('dialog', { name: 'Nexora ERP' })).toContainText('Interactive prototype, Phase 1'); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.locator('[data-project=nexora-erp]')).toBeFocused(); });
test('T16 14 sertifikat dan data pengalaman asli', async ({ page }) => {
  await desk(page); await expect(page.locator('.crt h3 b')).toHaveText('14'); await expect(page.locator('.exp')).toContainText('Gunadarma University'); await expect(page.locator('.wg .demo')).toHaveCount(0); await page.click('.crt h3 button'); await expect(page.locator('[data-cert]')).toHaveCount(14);
  for (const id of ['ai-foundations', 'junior-graphic-design-operator', 'introduction-to-iot']) { await page.click(`[data-cert=${id}]`); await expect(page.locator('.cinfo')).toContainText('Not independently verified'); }
});
test('T19a audio hanya diputar setelah diklik', async ({ page }) => { test.skip(!process.env.LOCAL, 'situs publik tidak membawa berkas lagu'); await desk(page); await expect(page.locator('.np .disc')).toHaveAttribute('data-spin', 'false'); await page.click('.np .round'); await expect(page.locator('.np .disc')).toHaveAttribute('data-spin', 'true', { timeout: 9000 }); await expect(page.locator('.eq')).toHaveAttribute('data-on', 'true'); await page.click('.np .round'); await expect(page.locator('.np .disc')).toHaveAttribute('data-spin', 'false'); });
test('Menu bar: keyboard dan aksi', async ({ page }) => { await desk(page); await page.click('[data-pop=go]'); await page.locator('.menu button').first().focus(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await expect(page.locator('.w-certificates')).toBeVisible(); await page.click('[data-pop=view]'); await page.keyboard.press('Escape'); await expect(page.locator('.menu')).toHaveCount(0); await expect(page.locator('.w-certificates')).toBeVisible(); });
for (const theme of ['light', 'dark'] as const) for (const u of ['/', '/#work']) test(`T25 axe ${theme} ${u}`, async ({ page }) => { await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' }); await page.goto(u); await page.waitForTimeout(900); const r = await new Axe({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]); });
test.describe('gerakan dikurangi', () => { test.use({ reducedMotion: 'reduce' } as object); test('T04b/T25 statis', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await page.locator('.face').hover(); await page.waitForTimeout(500); expect((await vid(page, '.memoji video')).paused).toBe(true); await page.waitForTimeout(3500); await expect(page.locator('.head')).toHaveAttribute('data-cycle', 'develop'); await expect(page.locator('[data-slot=verb]')).toHaveAttribute('data-verb', 'show'); await page.click('.primary'); expect((await vid(page, '.wall video')).paused).toBe(true); }); });
test.describe('sentuh', () => { test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }); test('T04c tap Memoji', async ({ page }) => { await page.goto('/'); await page.locator('.face').tap(); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'playing'); await expect(page.locator('.memoji')).toHaveAttribute('data-state', 'finished', { timeout: 6000 }); }); });
for (const lang of ['en', 'id']) for (const [w, h] of [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844], [360, 800]]) test(`T05b/T21 kalimat hero ${lang} ${w}x${h}: tidak menabrak, terpotong, atau bergeser`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.addInitScript((l) => localStorage.setItem('fp.lang', l), lang); await page.goto('/'); await page.waitForTimeout(500); const bad = new Set<string>(), t0 = Date.now(), pos = new Set<string>();
  while (Date.now() - t0 < 21000) {
    const r = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect(), out: string[] = [], head = document.querySelector<HTMLElement>('.head')!, tag = head.dataset.cycle + ':' + document.querySelector<HTMLElement>('[data-slot=verb]')!.dataset.verb;
      const faint = (e: Element) => { const g = e.querySelector('.v-line > :last-child i:last-child'); return !!g && +getComputedStyle(g).opacity < .1; }, hidden = faint(document.querySelector('[data-slot=last]')!); const items = [...document.querySelectorAll<HTMLElement>('.head p > :not(.l3), .l3 > *, .cta > *')].filter((t) => t.dataset.empty !== 'true' && !(t.dataset.slot && faint(t)));
      for (const t of items) { const a = box(t.querySelector('.verb-in') ?? t), n = `${tag} ${t.className || t.textContent}`; if (a.right > innerWidth || a.left < 0) out.push(`${n} keluar layar`);
        for (const s of document.querySelectorAll('.sticker')) { const b = box(s); if (a.left < b.right - 14 && a.right > b.left + 14 && a.top + a.height * .2 < b.bottom - 14 && a.bottom - a.height * .2 > b.top + 14) out.push(`${n} x ${s.getAttribute('data-sticker')}`); } }
      const pill = box(document.querySelector('.sayhi')!), last = box(document.querySelector('[data-slot=last] .verb-in')!); if (!hidden && last.right > pill.left && last.bottom - last.height * .25 > pill.top && innerWidth > 640) out.push(`${tag} teks x tombol sapa`);
      return { out, pos: ['.memoji', '.primary', '.sayhi', '.head p:nth-child(2)', '.head p:nth-child(3)'].map((q) => { const e = document.querySelector<HTMLElement>(q)!; const b = box(e.offsetParent && q === '.memoji' ? e.parentElement! : e); return `${Math.round(b.left)},${Math.round(b.top)}`; }).join(' ') };
    }); r.out.forEach((x) => bad.add(x)); pos.add(r.pos); await page.waitForTimeout(90); }
  expect([...bad]).toEqual([]); expect([...pos]).toHaveLength(1);
});

// ---------- Phase 1.1 ----------
const strip = async (p: Page, clip: { x: number; y: number; width: number; height: number }) => PNG.sync.read(await p.screenshot({ clip }));
test('A Liquid Glass: tembus pandang, ikut wallpaper, teks terbaca, notch hitam pekat', async ({ page }) => {
  await desk(page); await page.waitForTimeout(1500); await page.addStyleTag({ content: '.mbl,.mbr{visibility:hidden}' });
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') { await page.click('.sun'); await page.mouse.move(700, 600); await page.waitForTimeout(1800); }
    const a = await strip(page, { x: 0, y: 0, width: 600, height: 33 }); await page.waitForTimeout(2500); const b = await strip(page, { x: 0, y: 0, width: 600, height: 33 });
    let diff = 0, worst = 99; for (let i = 0; i < a.data.length; i += 4) { diff += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]); const l = [0, 1, 2].map((k) => { const v = a.data[i + k] / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); const y = Math.floor(i / 4 / 600); if (y > 6 && y < 26) worst = Math.min(worst, 1.05 / (0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] + .05)); }
    console.log(`kontras teks putih terendah (${theme}): ${worst.toFixed(2)}`); expect(diff / (a.data.length / 4)).toBeGreaterThan(0.5); expect(worst).toBeGreaterThan(4);
    const n = await strip(page, { x: 632, y: 0, width: 176, height: 28 }); for (let i = 0; i < n.data.length; i += 4) expect(n.data[i] + n.data[i + 1] + n.data[i + 2]).toBe(0);
  }
  expect(await page.locator('.menubar').evaluate((e) => (e as HTMLElement).offsetHeight)).toBe(33); expect(await page.locator('.glass').evaluate((e) => getComputedStyle(e).backdropFilter)).toContain('blur');
  expect(await page.evaluate(() => +getComputedStyle(document.querySelector('.notch')!).zIndex > +getComputedStyle(document.querySelector('.menubar')!).zIndex)).toBe(true);
});
test('B 14 gambar sertifikat asli: termuat, rasio benar, cocok, bertanda', async ({ page }) => {
  await desk(page); expect(await page.locator('.crt img').evaluateAll((e) => (e as HTMLImageElement[]).map((i) => i.naturalWidth))).toEqual([112, 112, 112, 112]); await page.click('.crt h3 button'); const ids = await page.locator('[data-cert]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.cert!)); expect(ids).toHaveLength(14);
  for (const id of ids) { await page.click(`[data-cert="${id}"]`); const img = page.locator('.shot img'); await expect(img).toHaveAttribute('src', new RegExp(`cert-${id}\\.webp$`)); await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
    const r = await img.evaluate((i: HTMLImageElement) => { const b = i.getBoundingClientRect(); return { d: Math.abs(b.width / b.height / (i.naturalWidth / i.naturalHeight) - 1), up: b.width / i.naturalWidth }; }); expect(r.d).toBeLessThan(0.01); expect(r.up).toBeLessThanOrEqual(1.001);
    await expect(page.locator(`[data-cert="${id}"] img`)).toHaveAttribute('src', new RegExp(`thumb-${id}\\.webp$`)); await expect(page.locator('.shot figcaption')).toHaveCount(['ai-foundations', 'junior-graphic-design-operator'].includes(id) ? 1 : 0); }
});
test('C enam stiker bertahan setelah reload, tema, bahasa, navigasi, dan ubah ukuran', async ({ page }) => {
  const ok = async () => { expect(await page.locator('.sticker').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.sticker))).toEqual(['code', 'shield', 'terminal', 'tag', 'db', 'chip']); for (const s of await page.locator('.sticker').all()) await expect(s).toBeInViewport(); };
  await page.goto('/'); await ok(); await page.reload(); await ok(); await page.click('.sun'); await ok(); await page.click('.tools .seg button:first-child'); await ok(); await page.click('.primary'); await page.waitForTimeout(900); await page.click('.me'); await page.waitForTimeout(700); await ok(); await page.setViewportSize({ width: 820, height: 1100 }); await ok(); await page.setViewportSize({ width: 1440, height: 900 }); await ok();
  const s = page.locator('[data-sticker=chip]'), b = (await s.boundingBox())!; await page.mouse.move(b.x + 50, b.y + 50); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(b.x + 50 - i * 9, b.y + 50 - i * 8); await page.waitForTimeout(16); } await expect(s.locator('.flap')).toBeVisible(); await page.mouse.up(); expect((await s.boundingBox())!.x).toBeLessThan(b.x - 50);
});
test('E ikon HP dan browser tetap miring mengikuti kursor dan membuka filter', async ({ page }) => { for (const [k, c] of [['phone', 'Mobile'], ['web', 'Web']]) { await page.goto('about:blank'); await page.goto('/'); const e = page.locator(`.key.${k}`), b = (await e.boundingBox())!; await page.mouse.move(b.x + 15, b.y + 15); await page.mouse.move(b.x + 20, b.y + 20); await page.waitForTimeout(250); expect(await e.locator('.kbody').evaluate((x) => (x as HTMLElement).style.transform)).toMatch(/rotateY\(-\d/); await e.click(); await expect(page.locator(`[data-cat=${c}]`)).toHaveAttribute('aria-pressed', 'true'); } });
