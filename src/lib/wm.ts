export type AppId = 'work' | 'certificates' | 'about' | 'chat' | 'notes' | 'music' | 'terminal' | 'photos' | 'cv' | 'experience' | 'maps';
/** Posisi terhadap area jendela bawaan, dalam piksel. Kosong = posisi dan ukuran bawaan. */
export interface Geo { x: number; y: number; w: number; h: number }
export interface Win { id: AppId; min: boolean; max: boolean; geo?: Geo }
export type WmAction = { t: 'open' | 'close' | 'min'; id: AppId } | { t: 'max'; id: AppId; on?: boolean } | { t: 'geo'; id: AppId; geo?: Geo } | { t: 'closeTop' };
/** Elemen terakhir = jendela paling depan. */
export function wm(s: Win[], a: WmAction): Win[] {
  if (a.t === 'closeTop') { const top = topWin(s); return top ? s.filter((w) => w.id !== top.id) : s; }
  const cur = s.find((w) => w.id === a.id), rest = s.filter((w) => w.id !== a.id);
  switch (a.t) {
    case 'open': return [...rest, { ...cur, id: a.id, max: cur?.max ?? false, min: false }];
    case 'close': return rest;
    case 'min': return cur ? [{ ...cur, min: true }, ...rest] : s;
    case 'max': return cur ? [...rest, { ...cur, max: a.on ?? !cur.max }] : s;
    case 'geo': return cur ? s.map((w) => (w.id === a.id ? { ...w, geo: a.geo } : w)) : s;
  }
}
export const topWin = (s: Win[]) => s.filter((w) => !w.min).at(-1);

export const MIN_W = 560, MIN_H = 340;
export interface Area { x: number; y: number; vw: number; vh: number; top: number }
/** Jendela selalu utuh di dalam layar: di bawah menu bar, dan ukurannya mengecil bila layarnya mengecil. */
export function clampGeo(g: Geo, a: Area, pad = 8): Geo {
  const w = Math.min(Math.max(g.w, Math.min(MIN_W, a.vw - 2 * pad)), a.vw - 2 * pad), h = Math.min(Math.max(g.h, MIN_H), a.vh - a.top - 2 * pad);
  const X = Math.min(Math.max(g.x + a.x, pad), a.vw - pad - w), Y = Math.min(Math.max(g.y + a.y, a.top + pad), a.vh - pad - h);
  return { x: X - a.x, y: Y - a.y, w, h };
}
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
/** Sisi yang tidak ditarik tetap diam, juga saat ukuran terkecil atau tepi layar tercapai. */
export function resizeGeo(g: Geo, e: Edge, dx: number, dy: number, a: Area, pad = 8): Geo {
  let { x, y, w, h } = g; const lim = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  if (e.includes('e')) w = lim(w + dx, MIN_W, a.vw - pad - a.x - x);
  if (e.includes('s')) h = lim(h + dy, MIN_H, a.vh - pad - a.y - y);
  if (e.includes('w')) { const r = x + w; w = lim(w - dx, MIN_W, r + a.x - pad); x = r - w; }
  if (e.includes('n')) { const b = y + h; h = lim(h - dy, MIN_H, b + a.y - a.top - pad); y = b - h; }
  return { x, y, w, h };
}
