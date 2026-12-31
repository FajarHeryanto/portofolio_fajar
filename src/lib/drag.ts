import { clampGeo, resizeGeo, type Area, type Edge, type Geo, type Win } from './wm';

/** Tata letak desktop. Ponsel besar yang direbahkan lebarnya lewat 900 px, tetapi tingginya di bawah 500 px, jadi tetap tata letak ponsel. Sama dengan batas di CSS. */
export const roomy = () => innerWidth >= 900 && innerHeight > 500;
export const base = (st: HTMLElement): Geo => { const r = st.getBoundingClientRect(); return { x: 0, y: 0, w: r.width, h: r.height }; };
export const areaOf = (st: HTMLElement): Area => { const r = st.getBoundingClientRect(); return { x: r.left, y: r.top, vw: innerWidth, vh: innerHeight, top: 33 }; };
/** Empat sisi, bukan lebar dan tinggi, supaya bergerak halus juga saat jendela memenuhi layar lalu kembali. */
export const inset = (g: Geo) => ({ left: `${g.x}px`, top: `${g.y}px`, right: `calc(100% - ${g.x + g.w}px)`, bottom: `calc(100% - ${g.y + g.h}px)` });

/** Geser (edge null) atau ubah ukuran. Selama ditarik hanya gaya elemen yang berubah; keadaan disimpan sekali saat dilepas. */
export function grab(e: PointerEvent, el: HTMLElement, w: Win, edge: Edge | null, live: (g: Geo) => void, commit: (g: Geo) => void) {
  const st = el.parentElement!, a = areaOf(st), g0 = w.geo ?? base(st), x0 = e.clientX, y0 = e.clientY; let g = g0, on = false;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return; const dx = m.clientX - x0, dy = m.clientY - y0; if (!on && Math.hypot(dx, dy) < 3) return;
    if (!on) { on = true; el.dataset.drag = edge ?? 'move'; el.setPointerCapture(e.pointerId); }
    g = edge ? resizeGeo(g0, edge, dx, dy, a) : clampGeo({ ...g0, x: g0.x + dx, y: g0.y + dy }, a);
    if (edge) Object.assign(el.style, inset(g)); else el.style.translate = `${g.x - g0.x}px ${g.y - g0.y}px`; live(g);
  };
  const up = (m: PointerEvent) => { if (m.pointerId !== e.pointerId) return; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return; commit(g); el.style.translate = ''; void el.offsetWidth; delete el.dataset.drag; };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
/** Setelah ukuran layar berubah: jendela yang belum pernah diubah ukurannya mengikuti ukuran bawaan baru, sisanya ditarik kembali ke dalam layar. */
export function refit(g: Geo, was: Geo, st: HTMLElement): Geo { const b = base(st); return clampGeo({ x: g.x, y: g.y, w: g.w === was.w ? b.w : g.w, h: g.h === was.h ? b.h : g.h }, areaOf(st)); }
/** Widget minggir dan mengecil saat jendela menimpanya, seperti di referensi. 0 = tidak tertimpa, 1 = tertimpa penuh. */
export function push(gs: Geo[], stageW: number, col: number, gap: number): [number, number] {
  const k = (v: number) => Math.max(0, Math.min(1, (v - gap) / col));
  return [k(Math.max(0, ...gs.map((g) => -g.x))), k(Math.max(0, ...gs.map((g) => g.x + g.w - stageW)))];
}
