import { describe, expect, it } from 'vitest';
import { CALM, follow, MAP, REST, near, sceneAt, segAt, stageAt, stops, textAt } from '../../src/lib/journey';
import { crossed } from '../../src/lib/tape';
import { pack } from '../../src/lib/story';
describe('perjalanan gulir', () => {
  it('peta berurutan, titik diam berada di luar semua peralihan', () => { const e = [...MAP.open, ...MAP.about, ...MAP.text, ...MAP.work, MAP.end]; for (let i = 1; i < e.length; i++) expect(e[i]).toBeGreaterThan(e[i - 1]); for (const r of Object.values(REST)) expect(segAt(r)).toBeNull(); expect(segAt(0)).toBe('open'); });
  it('adegan dan tahap ditentukan posisi saja', () => { expect(sceneAt(2.2)).toBe('hero'); expect(sceneAt(4)).toBe('about'); expect(sceneAt(6.8)).toBe('desktop'); expect([0, 0.4, 1, 1.8, 2.2].map(stageAt)).toEqual(['lock', 'notification', 'chat', 'hero', null]); for (const s of ['hero', 'about', 'desktop'] as const) expect(sceneAt(CALM[s], true)).toBe(s); expect(textAt(0)).toBe(0); expect(textAt(5)).toBe(1); });
  it('penghalus: mendekat tanpa lewat, berhenti tepat, dan berbatas kecepatan', () => { let p = 0; for (let i = 0; i < 90; i++) { const n = follow(p, 1, 1 / 60); expect(n).toBeGreaterThanOrEqual(p); expect(n).toBeLessThanOrEqual(1); expect(n - p).toBeLessThanOrEqual(5.2 / 60 + 1e-9); p = n; } expect(p).toBe(1); expect(follow(3, 3, 0.016)).toBe(3); });
  it('satu frame yang jauh tetap berhenti di setiap batas, dua arah', () => { expect(stops(0, 6.88)).toEqual([MAP.open[1], ...MAP.about, ...MAP.work, 6.88]); expect(stops(6.88, 0)).toEqual([...[MAP.open[1], ...MAP.about, ...MAP.work].reverse(), 0]); expect(stops(1, 1.2)).toEqual([1.2]); });
  it('hanya sisa kecil di ujung yang diselesaikan', () => { expect(near('work', 6.58)).toBeGreaterThan(MAP.work[1]); expect(near('work', 5.9)).toBeNull(); expect(near('about', 2.45)).toBeLessThan(MAP.about[0]); expect(near('open', 0.05)).toBeNull(); expect(segAt(near('work', 6.58)!)).toBeNull(); });
  it('tanda pada pita menyala maju dan mati mundur dengan urutan terbalik', () => { const c = [5, 1, 3].map((at) => ({ at, on() {}, off() {} })); expect(crossed(c, 0, 4).map((x) => x.at)).toEqual([1, 3]); expect(crossed(c, 5, 1).map((x) => x.at)).toEqual([5, 3]); expect(crossed(c, 2, 2)).toEqual([]); });
  it('keahlian masuk folder satu per satu', () => { const k = (p: number) => [0, 1, 2, 3].map((i) => pack(p, i, 20, 90)); expect(k(0)).toEqual([0, 0, 0, 0]); expect(k(1)).toEqual([1, 1, 1, 1]); const m = k(0.16); for (let i = 1; i < 4; i++) expect(m[i]).toBeLessThanOrEqual(m[i - 1]); });
});
