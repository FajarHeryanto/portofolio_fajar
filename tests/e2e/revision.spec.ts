import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
/** Revisi setelah rilis: ikon Dock kiriman, kaca pada kapsul dan kartu musik, sampul asli, dan lagu penuh. LOCAL=1 menguji isi lengkap; tanpa itu, build publik atau rilis yang izinnya belum tercatat. */
interface Song { id: string; audio: { file: string; sha256: string; duration: number }; cover: { file: string; sha256: string } }
const LOCAL = !!process.env.LOCAL, RELEASE = !!process.env.RELEASE /* build:release: ikon dan sampul kiriman, suara cuplikan Apple */, list = JSON.parse(readFileSync('assets-licensed.json', 'utf8')) as { icons: { file: string; sha256: string }[]; music: Song[] }, errors: string[] = [], out: string[] = [];
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex'), titles = (JSON.parse(readFileSync('src/content/music.json', 'utf8')) as { title: string }[]).map((x) => x.title);
test.use({ locale: 'en-US' });
test.beforeEach(async ({ page }) => { errors.length = 0; out.length = 0; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`)); page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost')) out.push(r.url()); });
  if (!LOCAL) await page.route('https://itunes.apple.com/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { results: [] } }));
  await page.addInitScript(() => { try { sessionStorage.setItem('fp.intro', 'seen'); } catch { /* about:blank */ } const w = window as unknown as { A: HTMLAudioElement[] }; w.A = []; const O = window.Audio; window.Audio = function () { const e = new O(); w.A.push(e); return e; } as unknown as typeof Audio; }); });
test.afterEach(() => expect(errors).toEqual([]));
const desk = async (p: Page) => { await p.goto('/#work'); await expect(p.locator('.w-work')).toBeVisible(); await p.waitForTimeout(900); }, still = async (p: Page) => { await p.waitForTimeout(200); await expect(p.locator('.gmesh')).toHaveCount(0, { timeout: 9000 }); await p.waitForTimeout(250); };
const snd = (p: Page) => p.evaluate(() => { const l = (window as unknown as { A: HTMLAudioElement[] }).A, a = l[0]; return { n: l.length, on: l.filter((x) => !x.paused && !x.ended).length, t: a?.currentTime ?? 0, dur: a?.duration ?? 0, src: a?.src ?? '' }; });

test('Dock: lima ikon tepat, urutannya tetap, Finder dan CV tidak berubah', async ({ page }) => {
  await desk(page); expect(await page.locator('.dock [data-app]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.app))).toEqual(['work', 'chat', 'notes', 'music', 'terminal', 'photos', 'cv']);
  for (const [app, n] of [['chat', 'messages'], ['notes', 'notes'], ['music', 'music'], ['terminal', 'terminal'], ['photos', 'photos']]) { const src = await page.locator(`.dock [data-app=${app}] .dpic`).evaluate((e: HTMLImageElement) => (e.complete && e.naturalWidth ? e.src : 'rusak')); expect(src, app).toContain(`dock/${n}.webp`); const got = sha(await (await page.request.get(src)).body());
    expect(got, app).toBe(LOCAL || RELEASE ? list.icons.find((x) => x.file === `dock/${n}.webp`)!.sha256 : sha(readFileSync(`assets-source/dock-original/${n}.webp`))); }
  for (const a of ['work', 'cv']) await expect(page.locator(`.dock [data-app=${a}] svg`)).toHaveCount(1);
});
for (const theme of ['light', 'dark'] as const) test(`kaca: kapsul dan kartu musik tembus pandang, isinya tetap pekat, ${theme}`, async ({ page }) => {
  await page.addInitScript((d) => localStorage.setItem('fp.theme', d), theme); await desk(page); await page.click('.now'); await expect(page.locator('.mcard')).toBeVisible(); await page.waitForTimeout(400);
  for (const s of ['.now', '.mcard']) { const g = await page.locator(s).evaluate((e) => { const c = getComputedStyle(e), x = document.createElement('canvas').getContext('2d')!, stops = (c.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g) ?? [c.backgroundColor]).map((k) => { x.clearRect(0, 0, 1, 1); x.fillStyle = k; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data[3] / 255; }); return { blur: +(c.backdropFilter.match(/blur\(([\d.]+)px/)?.[1] ?? 0), most: Math.max(...stops), opacity: c.opacity, hit: getComputedStyle(e, '::before').pointerEvents + getComputedStyle(e, '::after').pointerEvents }; }); expect(g.blur, s).toBeGreaterThanOrEqual(12); expect(g.most, s).toBeLessThan(.7); expect(g).toMatchObject({ opacity: '1', hit: 'nonenone' }); }
  await page.keyboard.press('Escape'); await expect(page.locator('.mcard')).toHaveCount(0); await expect(page.locator('.now')).toBeFocused(); await page.click('.now'); await expect(page.locator('.mcard')).toBeVisible(); await page.mouse.click(300, 860); await expect(page.locator('.mcard')).toHaveCount(0);
});
test('rilis: sampul asli di semua CD, Messages hijau di notifikasi', async ({ page }) => { test.skip(!RELEASE, 'khusus build rilis');
  await desk(page); await page.click('.dock [data-app=music]'); await still(page); const src = await page.locator('.cd .dface img').evaluateAll((e) => (e as HTMLImageElement[]).map((x) => (x.complete && x.naturalWidth ? x.src : 'rusak'))); expect(src).toHaveLength(7); const got = []; for (const u of src) got.push(sha(await (await page.request.get(u)).body())); expect(got.sort()).toEqual(list.music.map((t) => t.cover.sha256).sort());
  for (const s of ['.now .dface', '.wg.np .dface']) { expect(await page.locator(`${s} img`).evaluate((e: HTMLImageElement) => e.src)).toContain('licensed/music/covers/'); await expect(page.locator(s)).toHaveAttribute('data-raw', 'true'); }
  await page.addInitScript(() => { try { sessionStorage.clear(); } catch { /* about:blank */ } }); await page.goto('about:blank'); await page.goto('/'); const b = page.locator('.opening img[src*="dock/messages"], .open img[src*="dock/messages"]'); await expect(b.first()).toBeAttached(); expect(sha(await (await page.request.get(await b.first().evaluate((e: HTMLImageElement) => e.src))).body())).toBe(list.icons.find((x) => x.file === 'dock/messages.webp')!.sha256);
});
test('tanpa putar otomatis; lagu pertama Die With a Smile', async ({ page }) => { await desk(page); await page.waitForTimeout(1500); expect((await snd(page)).on).toBe(0); await expect(page.locator('.wg.np > strong')).toHaveText('Die With a Smile'); });
for (const [i, t] of list.music.entries()) test(`lagu penuh ${i + 1}: ${t.id}`, async ({ page }) => { test.skip(!LOCAL, 'butuh berkas lagu');
  await desk(page); for (const f of [t.audio, t.cover]) expect(sha(await (await page.request.get(`/private/${f.file}`)).body()), f.file).toBe(f.sha256);
  const part = await page.request.get(`/private/${t.audio.file}`, { headers: { range: 'bytes=1000-1999' } }); expect(part.status()).toBe(206); expect((await part.body()).length).toBe(1000);
  await page.click('.dock [data-app=music]'); await still(page); const next = page.locator('.mbar').getByRole('button', { name: 'Next song' }); for (let k = 0; k < i; k++) await next.click(); await page.click('.mplay'); await expect.poll(async () => (await snd(page)).t, { timeout: 9000 }).toBeGreaterThan(.3);
  let s = await snd(page); expect(s.src).toContain(t.audio.file); expect(Math.abs(s.dur - t.audio.duration)).toBeLessThan(1); await expect(page.locator('.minfo h3')).toHaveText(titles[i]); const label = `${Math.floor(s.dur / 60)}:${String(Math.floor(s.dur % 60)).padStart(2, '0')}`; await expect(page.locator('.mbar [data-dur]')).toHaveText(label);
  for (const w of ['.cd[data-cur=true]', '.wg.np', '.now']) expect(await page.locator(`${w} .dface img`).first().evaluate((e: HTMLImageElement) => (e.naturalWidth ? e.src : 'rusak')), w).toContain(t.cover.file);
  // melewati detik ke-30 dengan berjalan sendiri, bukan dilompati
  await page.locator('#mus-seek').fill('28.5'); await expect.poll(async () => (await snd(page)).t, { timeout: 9000 }).toBeGreaterThan(31); expect((await snd(page)).on).toBe(1);
  // mendekati akhir, lalu habis sendiri dan lagu berikutnya mulai (lagu terakhir: berhenti)
  await page.locator('#mus-seek').fill((s.dur - 2).toFixed(1)); if (i < 6) { await expect(page.locator('.minfo h3')).toHaveText(titles[i + 1], { timeout: 9000 }); await expect.poll(async () => (await snd(page)).on, { timeout: 9000 }).toBe(1); } else await expect.poll(async () => (await snd(page)).on, { timeout: 9000 }).toBe(0);
  s = await snd(page); expect(s.n).toBe(1); expect(out).toEqual([]);
});
