import { holdFilm } from './film';
import { type Box } from './fx';

/** Genie Effect. Salinan hidup jendela dipotong menjadi baris mendatar; tiap baris dipetakan ke trapesium dengan matriks proyektif,
 *  jadi tepinya menyambung tanpa jenjang dan isi jendela benar-benar ikut melengkung dan memadat. */
export interface Target { x: number; y: number; w: number }
export interface Row { y: number; l: number; r: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (u: number) => u * u * (3 - 2 * u);
/** Bentuk corong: tetap lebar di atas, menyempit cepat, lalu menjadi leher selebar ikon. */
export const funnel = (u: number) => { const s = smooth(clamp(u)); return smooth(s) * 0.55 + s * 0.45; };
/** p 0 = jendela utuh, 1 = seluruhnya di ikon Dock. Tiga gerak saling menyusul, seperti di referensi: tepi melengkung, dasar menyentuh Dock, lalu puncak tersedot. */
export function shape(p: number, win: Box, t: Target, v: number): Row {
  const bend = smooth(clamp(p / 0.42)), drop = smooth(clamp(p / 0.36)), k = clamp((p - 0.2) / 0.8), suck = k * k * (1.9 - 0.9 * k);
  const bottom = win.y + win.h + (t.y - win.y - win.h) * drop, top = win.y + (t.y - win.y) * suck, y = top + (bottom - top) * v;
  const f = funnel((y - win.y) / Math.max(1, t.y - win.y)) * bend;
  return { y, l: win.x + (t.x - t.w / 2 - win.x) * f, r: win.x + win.w + (t.x + t.w / 2 - win.x - win.w) * f };
}
/** Memetakan persegi panjang W×h ke trapesium dengan sisi atas dan bawah sejajar. */
export function matrix(a: Row, b: Row, W: number, h: number): number[] {
  const wa = Math.max(0.5, a.r - a.l), wb = Math.max(0.5, b.r - b.l), k = wa / wb, g = (k - 1) / h;
  return [wa / W, 0, 0, 0, (b.l * k - a.l) / h, (b.y * k - a.y) / h, 0, g, 0, 0, 1, 0, a.l, a.y, 0, 1];
}
/** Kepudaran hanya di ujung, saat jendela hampir seluruhnya masuk. */
export const fade = (p: number) => 1 - smooth(clamp((p - 0.8) / 0.2));

const ROWS = 28;
/** Bagian isi yang disembunyikan pada baris yang tidak menampilkannya, jadi tiap potongan hanya melukis isinya sendiri. */
const PART = 'img, .cell, .certs aside button, .cinfo, .msg, .mel, .mqr, .nlist > button, .npage section, .trow > p, .phgrid > button, .phtabs, .cd, .mbar, .minfo, .exs, .exd, .mps2 > :not(.mpc)';
/** Kotak yang ukurannya bisa dipatok: di baris yang tidak menampilkannya isinya dibuang, jadi halaman tidak perlu menata ribuan elemen yang tidak terlihat. */
const BOX = '.cell, .phgrid > button, .certs aside button, .nlist > button';
interface Crop { y: number; h: number }
interface Job { id: string; p: number; to: 0 | 1; raf: number; last: number; el: HTMLElement; box: Box; size: [number, number]; at: Target; root: HTMLElement; rows: HTMLElement[]; shade: HTMLElement; done: () => void; off: () => void }
export class Genie {
  private jobs = new Map<string, Job>(); private held = false;
  constructor(private layer: () => HTMLElement, private target: (id: string) => Target | null, private ms = 540) {}
  busy(id?: string) { return id ? this.jobs.has(id) : this.jobs.size > 0; }
  /** Membuat jaring dari jendela apa adanya: isi, kategori, pencarian, dan posisi gulir ikut. Hanya bagian yang ada di layar yang dibuat. */
  private build(id: string, el: HTMLElement, at: Target): Job {
    const host = (el.offsetParent as HTMLElement).getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight, x = host.left + el.offsetLeft, y = host.top + el.offsetTop;
    const cut: Crop = { y: Math.max(0, -y), h: 0 }; cut.h = Math.min(H, innerHeight - y) - cut.y; const box = { x, y: y + cut.y, w: W, h: Math.max(40, cut.h) }, h = box.h / ROWS;
    const root = document.createElement('div'); root.className = 'gmesh'; root.dataset.genieId = id;
    const shade = document.createElement('div'); shade.className = 'gshade'; Object.assign(shade.style, { width: `${W}px`, height: `${box.h}px`, transform: `translate(${x}px,${box.y}px)` }); root.append(shade);
    const marks = [...el.querySelectorAll(PART)].map((n) => { const r = n.getBoundingClientRect(); return [r.top - y, r.bottom - y, (n as HTMLElement).offsetWidth, (n as HTMLElement).offsetHeight]; });
    const rolls = [...el.querySelectorAll<HTMLElement>('*')].map((n, i) => [i, n.scrollTop, n.scrollLeft]).filter((v) => v[1] || v[2]), values = [...el.querySelectorAll('input')].map((n) => n.value);
    const base = (el.cloneNode(true) as HTMLElement); { const all = base.querySelectorAll<HTMLElement>('*'); rolls.forEach(([i], k) => { all[i].dataset.rolled = String(k); }); } base.className = `win g-${id}`; base.querySelectorAll('img').forEach((n) => { n.decoding = 'sync'; n.loading = 'eager'; }); for (const k of ['win', 'project', 'cat', 'cert', 'case', 'id']) base.querySelectorAll(`[data-${k}]`).forEach((n) => n.removeAttribute(`data-${k}`)); delete base.dataset.win; base.dataset.top = 'true'; base.dataset.min = 'false'; base.dataset.genie = 'copy'; base.querySelectorAll('[inert]').forEach((n) => n.removeAttribute('inert')); base.querySelectorAll('[id]:not(svg *)').forEach((n) => n.removeAttribute('id'));
    Object.assign(base.style, { left: '0', right: 'auto', bottom: 'auto', width: `${W}px`, height: `${H}px`, minHeight: '0', transform: 'none', translate: 'none', zIndex: 'auto' });
    const rows = Array.from({ length: ROWS }, (_, i) => {
      const row = document.createElement('div'); row.className = i > 1 && i < ROWS - 3 ? 'grow gmid' : 'grow'; const y0 = cut.y + i * h; Object.assign(row.style, { width: `${W}px`, height: `${Math.min(h + 4, box.h - i * h)}px` });
      const c = base.cloneNode(true) as HTMLElement; c.style.top = `${-y0}px`;
      // gambar di luar baris ini tidak perlu dilukis; ukurannya tetap karena diatur CSS
      c.querySelectorAll<HTMLElement>(PART).forEach((n, j) => { const [a, b, w, t] = marks[j]; if (b < y0 - 2 || a > y0 + h + 6) { if (n.classList.contains('cd')) n.style.display = 'none'; else { n.style.visibility = 'hidden'; if (n.matches(BOX)) { n.replaceChildren(); Object.assign(n.style, { width: `${w}px`, height: `${t}px`, minHeight: '0', padding: '0', flex: 'none' }); } } } });
      row.append(c); root.append(row); return row;
    });
    this.layer().append(root);
    rows.forEach((r) => { r.querySelectorAll<HTMLElement>('[data-rolled]').forEach((n) => { const [, t, l] = rolls[+n.dataset.rolled!]; n.scrollTop = t; n.scrollLeft = l; }); r.querySelectorAll('input').forEach((n, i) => { n.value = values[i]; }); });
    const fit = () => { const j = this.jobs.get(id); if (j && (j.el.offsetWidth !== W || j.el.offsetHeight !== H)) this.finish(id); }; addEventListener('resize', fit); const roll = holdFilm();
    return { id, p: 0, to: 1, raf: 0, last: 0, el, box, size: [W, H], at, root, rows, shade, done: () => {}, off: () => { removeEventListener('resize', fit); roll(); } };
  }
  private paint(j: Job) {
    const t = (j.at = this.target(j.id) ?? j.at), n = j.rows.length, h = j.box.h / n; let a = shape(j.p, j.box, t, 0);
    for (let i = 0; i < n; i++) { const q = shape(j.p, j.box, t, (i + 1) / n), b = q.y - a.y < 0.02 ? { ...q, y: a.y + 0.02 } : q; j.rows[i].style.transform = `matrix3d(${matrix(a, b, j.size[0], h).map((v) => +v.toFixed(7)).join(',')})`; a = b; }
    j.root.style.opacity = String(fade(j.p)); j.shade.style.opacity = String(clamp(1 - j.p / 0.16));
  }
  /** Menuju Dock (1) atau kembali (0). Dipanggil lagi di tengah jalan = berbalik dari bentuk saat itu, memakai jaring yang sama.
   *  `state` memasang keadaan akhir, `done` dipanggil sekali setelah sampai. Mengembalikan false bila tidak ada titik tujuan. */
  go(id: string, to: 0 | 1, find: () => HTMLElement | null, state: () => void, done: () => void) {
    let j = this.jobs.get(id);
    if (j) { state(); j.to = to; j.done = done; if (j.raf || this.held) return true; }
    else if (to) { const el = find(); if (!el) return false; const guess = this.target(id); j = this.build(id, el, guess ?? { x: innerWidth / 2, y: innerHeight - 40, w: 42 }); el.dataset.genie = 'on'; this.jobs.set(id, j); state(); }
    else { const at = this.target(id); if (!at) return false; state(); const el = find(); if (!el) return false; el.dataset.genie = 'on'; j = this.build(id, el, at); j.p = 1; this.jobs.set(id, j); }
    j.to = to; j.done = done; this.paint(j); if (!this.held) this.roll(j); return true;
  }
  private roll(j: Job) {
    j.last = 0;
    const step = (now: number) => {
      const dt = j.last ? Math.min(50, now - j.last) : 0; j.last = now; j.p = clamp(j.p + ((j.to ? 1 : -1) * dt) / this.ms); this.paint(j);
      if (dt && j.p === j.to) { j.raf = 0; this.finish(j.id); } else j.raf = requestAnimationFrame(step);
    };
    j.raf = requestAnimationFrame(step);
  }
  /** Tab disembunyikan: jaring ditahan, lalu dilanjutkan. */
  hold() { this.held = true; this.jobs.forEach((j) => { cancelAnimationFrame(j.raf); j.raf = 0; }); }
  resume() { if (!this.held) return; this.held = false; this.jobs.forEach((j) => this.roll(j)); }
  /** Lompat ke akhir dan buang semua sisa: jaring, pendengar, dan penanda. */
  finish(id?: string) { for (const j of id ? [this.jobs.get(id)] : [...this.jobs.values()]) { if (!j) continue; cancelAnimationFrame(j.raf); this.jobs.delete(j.id); j.off(); j.el.dataset.still = ''; delete j.el.dataset.genie; j.root.remove(); j.done(); } }
}
/** Titik jatuh = ikon di Dock pada posisi istirahatnya, walau Dock sedang bergeser atau ikonnya sedang membesar. Diukur ulang tiap frame. */
export function dockTarget(id: string): Target | null {
  const wrap = document.querySelector<HTMLElement>('.dockwrap'), ic = wrap?.querySelector<HTMLElement>(`[data-app="${id}"], [data-tile="${id}"]`); if (!wrap || !ic) return null;
  const size = Math.min(58, ic.offsetHeight), r = ic.getBoundingClientRect(), gap = parseFloat(getComputedStyle(wrap).bottom) || 0;
  return { x: r.left + r.width / 2, y: innerHeight - gap - 11.5 - size * 0.4, w: size * 0.72 };
}
