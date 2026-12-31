import { describe, expect, it } from 'vitest';
import { clampGeo, MIN_H, MIN_W, resizeGeo, topWin, wm, type Area, type Win } from '../../src/lib/wm';
import { fade, funnel, matrix, shape } from '../../src/lib/genie';
import { push } from '../../src/lib/drag';
import { projOf, sceneOf, shouldIntro } from '../../src/lib/intro';
import { countBy, filterProjects, step, type Category, type Project } from '../../src/lib/finder';
import { beats, pace, typing, type Section } from '../../src/lib/talk';
import { radius, track } from '../../src/lib/sweep';
import casesJson from '../../src/content/cases.json';
import projectsJson from '../../src/content/projects.json';

const W: Win[] = [{ id: 'work', min: false, max: false }];
const A: Area = { x: 249, y: 110, vw: 1440, vh: 900, top: 33 };
describe('jendela', () => {
  it('membuka dua kali tidak membuat jendela kedua', () => { let s = wm(W, { t: 'open', id: 'notes' }); s = wm(s, { t: 'open', id: 'notes' }); expect(s.filter((w) => w.id === 'notes')).toHaveLength(1); expect(topWin(s)?.id).toBe('notes'); });
  it('kecilkan lalu buka menjaga posisi, ukuran, dan status penuh', () => { const geo = { x: 40, y: 20, w: 700, h: 400 }; let s = wm(W, { t: 'geo', id: 'work', geo }); s = wm(s, { t: 'max', id: 'work' }); s = wm(s, { t: 'min', id: 'work' }); expect(topWin(s)).toBeUndefined(); s = wm(s, { t: 'open', id: 'work' }); expect(s[0]).toEqual({ id: 'work', min: false, max: true, geo }); s = wm(s, { t: 'max', id: 'work', on: false }); expect(s[0].geo).toEqual(geo); });
  it('tindakan untuk jendela yang tidak ada diabaikan', () => { expect(wm(W, { t: 'min', id: 'cv' })).toBe(W); expect(wm(W, { t: 'max', id: 'cv' })).toBe(W); });
  it('geser tidak pernah keluar layar', () => { for (const [x, y] of [[-9999, -9999], [9999, 9999], [0, 0]]) { const g = clampGeo({ x, y, w: 942, h: 599 }, A); expect(g.x + A.x).toBeGreaterThanOrEqual(8); expect(g.y + A.y).toBeGreaterThanOrEqual(41); expect(g.x + A.x + g.w).toBeLessThanOrEqual(1432); expect(g.y + A.y + g.h).toBeLessThanOrEqual(892); } });
  it('ubah ukuran: sisi seberang diam, ukuran terkecil dijaga', () => { const g = { x: 0, y: 0, w: 942, h: 599 }; const w = resizeGeo(g, 'w', 2000, 0, A); expect(w.w).toBe(MIN_W); expect(w.x + w.w).toBe(942); const n = resizeGeo(g, 'nw', 2000, 2000, A); expect(n.h).toBe(MIN_H); expect(n.y + n.h).toBe(599); const s = resizeGeo(g, 'se', 60, -50, A); expect(s).toEqual({ x: 0, y: 0, w: 1002, h: 549 }); });
  it('widget minggir hanya sejauh tertimpa', () => { expect(push([{ x: 0, y: 0, w: 942, h: 599 }], 942, 209, 24)).toEqual([0, 0]); const [l, r] = push([{ x: 125, y: 0, w: 942, h: 599 }], 942, 209, 24); expect(l).toBe(0); expect(r).toBeCloseTo((125 - 24) / 209, 5); });
});
describe('Genie', () => {
  const win = { x: 249, y: 110, w: 942, h: 599 }, t = { x: 500, y: 849, w: 42 };
  it('awal = jendela utuh, akhir = titik di ikon', () => { for (const v of [0, 0.5, 1]) { const a = shape(0, win, t, v); expect([a.l, a.r]).toEqual([249, 1191]); expect(a.y).toBeCloseTo(110 + 599 * v, 6); const z = shape(1, win, t, v); expect(z.y).toBeCloseTo(849, 6); expect(z.l).toBeCloseTo(479, 6); expect(z.r).toBeCloseTo(521, 6); } });
  it('dasar tiba di Dock lebih dulu, puncak menyusul', () => { const top = shape(0.36, win, t, 0), bot = shape(0.36, win, t, 1); expect(bot.y).toBeCloseTo(849, 4); expect(top.y).toBeLessThan(110 + 0.12 * 739); expect(bot.r - bot.l).toBeLessThan(0.2 * win.w); expect(top.r - top.l).toBeGreaterThan(0.93 * win.w); });
  it('tepinya melengkung, bukan garis lurus', () => { const p = 0.42, a = shape(p, win, t, 0), b = shape(p, win, t, 1), m = shape(p, win, t, 0.5), k = (m.y - a.y) / (b.y - a.y), lurus = a.r + (b.r - a.r) * k, q = shape(p, win, t, 0.2), kq = (q.y - a.y) / (b.y - a.y); expect(Math.abs(q.r - (a.r + (b.r - a.r) * kq))).toBeGreaterThan(30); expect(m.r).not.toBeCloseTo(lurus, 0); });
  it('lebar corong hanya menyempit ke bawah, dan gerakannya tidak pernah mundur', () => { let f = -1; for (let u = 0; u <= 1; u += 0.05) { expect(funnel(u)).toBeGreaterThanOrEqual(f); f = funnel(u); } for (const v of [0, 0.3, 0.7, 1]) { let y = 0; for (let p = 0; p <= 1.0001; p += 0.02) { const s = shape(p, win, t, v); expect(s.y).toBeGreaterThanOrEqual(y - 1e-9); y = s.y; } } });
  it('baris bersebelahan menyambung tepat', () => { // titik bawah baris i = titik atas baris i+1, dihitung lewat matriksnya
    const n = 28, h = win.h / n, at = (m: number[], x: number, y: number) => { const w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };
    for (const p of [0.1, 0.3, 0.6, 0.85]) for (let i = 0; i < n - 1; i++) { const a = shape(p, win, t, i / n), b = shape(p, win, t, (i + 1) / n), c = shape(p, win, t, (i + 2) / n), M = matrix(a, b, win.w, h), N = matrix(b, c, win.w, h); for (const x of [0, win.w]) { const [q, r] = [at(M, x, h), at(N, x, 0)]; expect(q[0]).toBeCloseTo(r[0], 4); expect(q[1]).toBeCloseTo(r[1], 4); } } });
  it('memudar hanya di ujung', () => { expect(fade(0.79)).toBe(1); expect(fade(1)).toBe(0); });
});
describe('Finder dan alamat', () => {
  const P = projectsJson as Project[], ids = P.map((p) => p.id);
  it('tepat sembilan proyek dengan urutan dan kategori yang disepakati', () => { expect(ids).toEqual(['nexora-erp', 'cinevault', 'tetes-attendance', 'vps-monitoring', 'pos-system', 'online-shop', 'web-fajar', 'web-anniversary', 'mbg-python']); const n = (['Mobile', 'Web', 'Dev', 'Graphic', 'Video'] as Category[]).map((c) => countBy(P, c)); expect(n).toEqual([2, 5, 2, 0, 0]); expect(n.reduce((a, b) => a + b)).toBe(countBy(P, 'All')); expect(filterProjects(P, 'Web', 'wedding', 'en')).toHaveLength(0); });
  it('tombol panah di grid', () => { expect(step(0, 'ArrowRight', 3, 3)).toBe(1); expect(step(2, 'ArrowRight', 3, 3)).toBe(2); expect(step(0, 'ArrowDown', 3, 2)).toBe(2); expect(step(1, 'ArrowDown', 3, 2)).toBe(1); expect(step(0, 'End', 3, 2)).toBe(2); expect(step(1, 'x', 3, 2)).toBe(1); });
  it('alamat studi kasus, alamat rusak, dan pembukaan', () => { expect(projOf('#work/nexora-erp', ids)).toBe('nexora-erp'); for (const h of ['#work', '#work/', '#work/tidak-ada', '#home', '#work/<x>', '#work/nexora-erp/x']) expect(projOf(h, ids)).toBeNull(); expect(sceneOf('#work/tidak-ada')).toBe('desktop'); expect(sceneOf('#workshop')).toBe('hero'); expect(shouldIntro({ seen: false, hash: '#work/nexora-erp', motion: true })).toBe(false); });
});
describe('studi kasus', () => {
  const C = casesJson as unknown as Record<string, Section[]>, P = projectsJson as Project[];
  const KEYS = ['intro', 'goal', 'see', 'how', 'features', 'limits', 'status', 'links'];
  it('setiap proyek punya alur lengkap dalam dua bahasa', () => { expect(Object.keys(C)).toEqual(P.map((p) => p.id)); for (const s of Object.values(C)) { const k = s.map((x) => x.key); expect(k).toEqual(KEYS.filter((x) => k.includes(x))); expect(k).toEqual(expect.arrayContaining(['intro', 'goal', 'see', 'how', 'links'])); for (const x of s) { expect(x.q.id && x.q.en).toBeTruthy(); for (const i of x.items) for (const l of [i.text, ...(i.list ?? []), ...(i.shots ?? []).map((q) => q.caption)]) if (l) expect(l.id && l.en).toBeTruthy(); } } });
  it('tautan hanya dari daftar pemilik, tanpa angka hasil atau instruksi internal', () => { const raw = JSON.stringify(C); expect(raw).not.toMatch(/https?:|www\.|%|\bRp|\$\d|admin123|kasir123|[Jj]angan|Do not /); const url = P.flatMap((p) => p.links.map((l) => l.url)).filter(Boolean) as string[]; expect(url).toHaveLength(9); for (const u of url) expect(u).toMatch(/^https:\/\/(github\.com\/FajarHeryanto\/[\w-]+|webpos-system\.vercel\.app\/|web-online-shop-chi\.vercel\.app\/)$/); expect(P.find((p) => p.id === 'pos-system')!.links.filter((l) => l.type === 'repository')).toHaveLength(2); for (const id of ['web-anniversary', 'cinevault']) { const l = P.find((p) => p.id === id)!.links; expect(l[0].url).toBeNull(); expect(l[0].note!.id && l[0].note!.en).toBeTruthy(); } });
  it('antrean balasan berurutan', () => { const b = beats(C['nexora-erp']); expect(b[0]).toEqual({ s: 0, q: true }); expect(b).toHaveLength(C['nexora-erp'].reduce((n, x) => n + 1 + x.items.length, 0)); for (const s of Object.values(C)) for (const x of s) for (const i of x.items) { const t = typing(i, true); expect(t).toBeGreaterThan(300); expect(t).toBeLessThanOrEqual(1140); } expect([1, 2, 3, 4, 9].map(pace)).toEqual([1, 1, 0.6, 0.3, 0.3]); });
});
describe('gerhana tema', () => { it('deretan titik mengikuti kurva aslinya', () => { const R = 1600; for (const open of [true, false]) { const t = track(R, open), at = (k: number) => { const i = Math.min(47, Math.floor(k * 48)), f = k * 48 - i, v = (n: number) => parseFloat(String(t[n]['--sweep-r'])); return v(i) + (v(i + 1) - v(i)) * f; }; for (let k = 0; k <= 1; k += 0.013) expect(Math.abs(at(k) - radius(k, R, open))).toBeLessThan(3); } }); });
