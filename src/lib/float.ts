/** Matematika ikon keahlian yang mengapung: ayunan, pegas, dan ruang gerak yang tidak pernah menyentuh teks. */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Room { l: number; r: number; u: number; d: number }
export interface Beat { ax: number; ay: number; tx: number; ty: number; r: number; tr: number }
/** Dua gelombang dengan lama berbeda, jadi jalurnya tidak terasa berulang. x, y dalam em; r, tx, ty dalam derajat. */
export function drift(t: number, i: number, c: Beat) {
  const w = (s: number, o: number) => Math.sin((t / s) * Math.PI * 2 + i * 1.900 + o), two = (s: number, o: number) => w(s, o) * .74 + w(s * .53, o + 1.300) * .26;
  return { x: c.ax * two(c.tx, .4), y: c.ay * two(c.ty, 0), r: c.r * two(c.tr, 2.100), tx: 5 * w(c.ty * 1.300, 1), ty: 6 * w(c.tx * 1.100, 2.600) };
}
export const spring = (x: number, v: number, to: number, k: number, c: number, dt: number): [number, number] => { const n = v + ((to - x) * k - v * c) * dt; return [x + n * dt, n]; };
/** Batas lembut: bergerak bebas di tengah, makin berat ke tepi, dan tidak pernah melewatinya. */
export const soft = (v: number, lo: number, hi: number) => { const m = v < 0 ? lo : hi; return m <= 0 ? 0 : m * Math.tanh(v / m); };
const hit = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** Lebarkan ruang ke empat arah sampai menyentuh penghalang atau tepi layar. `parts` = ubin dan labelnya. */
export function reach(parts: Rect[], walls: Rect[], edge: Rect, max: number, by = 4): Room {
  const g: Room = { l: 0, r: 0, u: 0, d: 0 }, open = { l: true, r: true, u: true, d: true };
  const grow = (q: Room) => parts.map((p) => ({ x: p.x - q.l, y: p.y - q.u, w: p.w + q.l + q.r, h: p.h + q.u + q.d }));
  const cost = (q: Room) => { let n = 0; for (const p of grow(q)) { for (const w of walls) n += hit(p, w); n += p.w * p.h - hit(p, edge); } return n; };
  let now = cost(g);
  for (let s = by; s <= max; s += by) for (const k of ['l', 'r', 'u', 'd'] as const) { if (!open[k]) continue; const n = { ...g, [k]: g[k] + by }, c = cost(n); if (c > now + .01) open[k] = false; else { g[k] = n[k]; now = c; } }
  return g;
}
