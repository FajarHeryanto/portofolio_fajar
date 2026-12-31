import { describe, expect, it } from 'vitest';
import { drift, reach, soft, spring } from '../../src/lib/float';

describe('ikon keahlian yang mengapung', () => {
  const beat = { ax: .12, ay: .13, tx: 9.1, ty: 6.7, r: 4.2, tr: 8.3 };
  it('ayunan terbatas dan tidak pernah diam', () => { let far = 0; for (let t = 0; t < 120; t += .05) { const d = drift(t, 1, beat); expect(Math.abs(d.x)).toBeLessThanOrEqual(.12); expect(Math.abs(d.y)).toBeLessThanOrEqual(.13); expect(Math.abs(d.r)).toBeLessThanOrEqual(4.2); far = Math.max(far, Math.abs(d.y)); } expect(far).toBeGreaterThan(.08); });
  it('batas lembut tidak pernah terlewati, arah tanpa ruang tetap nol', () => { for (const v of [-1e5, -50, -1, 0, 1, 50, 1e5]) { const s = soft(v, 20, 60); expect(s).toBeGreaterThanOrEqual(-20); expect(s).toBeLessThanOrEqual(60); } expect(soft(3, 20, 60)).toBeCloseTo(3, 1); expect(soft(40, 20, 0)).toBe(0); });
  it('pegas kembali ke tujuan, juga saat frame lambat', () => { for (const [k, c] of [[52, 7.5], [420, 34], [260, 15]]) for (const dt of [.008, .033]) { let x = 200, v = 900; for (let t = 0; t < 4; t += dt) [x, v] = spring(x, v, 0, k, c, dt); expect(Math.abs(x)).toBeLessThan(.5); } });
  it('ruang gerak berhenti sebelum teks dan tepi layar', () => {
    const r = reach([{ x: 100, y: 100, w: 80, h: 80 }], [{ x: 0, y: 200, w: 500, h: 60 }], { x: 0, y: 60, w: 1000, h: 800 }, 160);
    expect(r).toEqual({ l: 100, r: 160, u: 40, d: 20 });
  });
  it('yang sejak awal menyentuh teks tidak didorong makin dalam', () => { const r = reach([{ x: 100, y: 100, w: 80, h: 80 }], [{ x: 0, y: 176, w: 500, h: 60 }], { x: 0, y: 0, w: 1000, h: 800 }, 80); expect(r.d).toBe(0); expect(r.u).toBeGreaterThan(0); });
});
