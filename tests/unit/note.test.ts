import { describe, expect, it } from 'vitest';
import { plan } from '../../src/lib/intro';
import { arrival, calmBy } from '../../src/lib/note';

describe('notifikasi layar kunci', () => {
  it('ukurannya 470 x 96 di layar lebar dan selebar layar di ponsel, selalu di tengah', () => {
    for (const [w, h] of [[1920, 1080], [1920, 945], [1440, 900], [1366, 768], [1024, 768], [768, 1024]]) { const p = plan(w, h, 234); expect([p.card.w, p.card.h, p.face.w]).toEqual([470, 96, 54]); expect(p.msg.s).toBe(1); expect(p.card.x * 2 + p.card.w).toBe(w); }
    for (const [w, h] of [[390, 844], [360, 800]]) { const p = plan(w, h, 308); expect([p.card.x, p.card.w, p.card.h, p.face.w]).toEqual([12, w - 24, 84, 46]); expect(p.msg.x + 308 * p.msg.s).toBeLessThanOrEqual(p.card.x + p.card.w - 10); expect(p.msg.s * 17).toBeGreaterThan(13.5); }
  });
  it('gulir mempercepat kedatangan, tidak pernah memundurkannya', () => { expect(arrival(0, 0, 0, .016)).toBe(0); expect(arrival(0, 1200, 0, .016)).toBeCloseTo(.5); expect(arrival(.4, 0, 180, .045)).toBeCloseTo(.5); expect(arrival(.8, 0, 0, .016)).toBe(.8); expect(arrival(0, 9e3, 0, .016)).toBe(1); let g = 0, n = 0; while (g < 1) { g = arrival(g, 0, 600, 1 / 60); n++; } expect(n).toBeGreaterThan(24); expect(n).toBeLessThan(30); });
  it('gerak diam penuh sebelum digulir dan habis sebelum kartu berubah bentuk', () => { expect(calmBy(0)).toBe(1); expect(calmBy(75)).toBeCloseTo(.5); expect(calmBy(150)).toBe(0); expect(calmBy(600)).toBe(0); });
});
