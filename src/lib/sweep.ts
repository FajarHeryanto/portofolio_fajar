import { flushSync } from 'react-dom';
import { prefersReduced } from './ctx';
import { holdFilm } from './film';
/** Pergantian tema seperti gerhana: lingkaran gelap membesar dari tombol matahari, atau menyusut kembali ke sana. */
let last: { x: number; y: number } | null = null, live: ViewTransition | null = null;
if (typeof addEventListener === 'function') addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
const T = 720;
/** Jeda redup singkat, lalu lingkaran membuka atau menutup dengan awal dan akhir yang lembut. */
export const radius = (k: number, R: number, open: boolean) => { const q = Math.max(0, Math.min(1, open ? (k - 0.16) / 0.84 : k / 0.8)), e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2; return R * (open ? e : 1 - e); };
export function origin(vw: number, sun: DOMRect | null, p: typeof last) {
  if (sun && sun.width) return { x: sun.left + sun.width / 2, y: sun.top + sun.height / 2 };
  return p ?? { x: vw - 60, y: 60 };
}
export const reach = (x: number, y: number, w: number, h: number) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 8;
/** Kurva jari-jari dan redup sebagai deretan titik. 48 titik untuk 720 ms: selisih dari kurva aslinya di bawah satu piksel. */
export function track(R: number, open: boolean, n = 48): Keyframe[] {
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return { offset: k, '--sweep-r': `${radius(k, R, open).toFixed(1)}px`, '--sweep-b': (open ? 1 - 0.26 * Math.min(1, k / 0.3) : k < 0.72 ? 0.74 : 0.74 + (0.26 * (k - 0.72)) / 0.28).toFixed(3) }; });
}
export function sweep(toDark: boolean, motion: boolean, apply: () => void) {
  const root = document.documentElement;
  if (!motion || prefersReduced() || document.hidden || typeof document.startViewTransition !== 'function') { apply(); return; }
  live?.skipTransition(); const film = holdFilm(); // ditahan di frame yang sama selama sapuan, bukan diulang
  const { x, y } = origin(innerWidth, document.querySelector('.sun')?.getBoundingClientRect() ?? null, last), R = reach(x, y, innerWidth, innerHeight), B = 320, D = B / 1.06; // cincin digambar kecil lalu diperbesar: tekstur 640 px, bukan selayar penuh
  const ring = document.createElement('div'); ring.className = 'sunring'; Object.assign(ring.style, { left: `${x - B}px`, top: `${y - B}px`, width: `${2 * B}px`, height: `${2 * B}px` });
  root.dataset.sweep = toDark ? 'dark' : 'light';
  const vt = document.startViewTransition(() => { flushSync(apply); document.body.append(ring); }); live = vt;
  // Potongan lingkaran, cincin cahaya, dan redup memakai deretan titik yang sama. `outlineOffset` membuat ketiganya dihitung di utas yang sama, jadi tidak mungkin terpisah walau perangkat lambat.
  // Animasinya langsung pada pohon transisi: tidak ada stylesheet yang dipasang dan dilepas, jadi gaya seluruh halaman tidak dihitung ulang di awal dan akhir.
  const pts = track(R, toDark), run: Animation[] = [], play = (pseudoElement: string, f: (k: Keyframe, r: number) => Keyframe) => { run.push(root.animate(pts.map((k) => ({ offset: k.offset, outlineOffset: `${k.offset}px`, ...f(k, parseFloat(String(k['--sweep-r']))) })), { duration: T, pseudoElement, fill: 'both' })); };
  vt.ready.then(() => { play(`::view-transition-${toDark ? 'new' : 'old'}(root)`, (_, r) => ({ clipPath: `circle(${r}px at ${x}px ${y}px)` })); play(`::view-transition-${toDark ? 'old' : 'new'}(root)`, (k) => ({ opacity: k['--sweep-b'] as string })); play('::view-transition-new(sunring)', (_, r) => ({ scale: String(r / D) })); }).catch(() => {});
  vt.finished.finally(() => { film(); ring.remove(); run.forEach((q) => q.cancel()); if (live === vt) { live = null; delete root.dataset.sweep; } }).catch(() => {});
}
