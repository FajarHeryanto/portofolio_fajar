import type { Run } from './director';
import { roomy } from './drag';
import { boxOf, div, EASE, type Box } from './fx';

const CLEAR = (els: HTMLElement[], k: 'transition' | 'visibility', v: string) => els.forEach((e) => { e.style[k] = v; });
/** Gambar terbang. Dibuat seukuran sampul akhirnya, lalu hanya digeser, diskalakan, dan dipotong, jadi tidak dilukis ulang tiap frame. */
function flyer(layer: HTMLElement, src: Element, big: Box) {
  const el = div('cfly'), th = (src.cloneNode(true) as HTMLElement), h = Math.max(big.h, (big.w * 156) / 213); th.removeAttribute('style'); Object.assign(el.style, { width: `${big.w}px`, height: `${h}px` }); el.append(th); layer.append(el);
  const at = (b: Box, r: number) => { const k = Math.max(b.w / big.w, b.h / h), cx = Math.max(0, (big.w - b.w / k) / 2), cy = Math.max(0, (h - b.h / k) / 2); return [{ transform: `translate(${b.x + b.w / 2 - big.w / 2}px, ${b.y + b.h / 2 - h / 2}px) scale(${k})` }, { clipPath: `inset(${cy}px ${cx}px round ${r / k}px)` }]; };
  return { el, at };
}
const inset = (b: Box, host: Box) => ({ left: `${b.x - host.x}px`, top: `${b.y - host.y}px`, right: `${host.x + host.w - b.x - b.w}px`, bottom: `${host.y + host.h - b.y - b.h}px` });
const win = () => document.querySelector<HTMLElement>('.stage > .w-work')!;

export async function openCase(r: Run, layer: HTMLElement, card: Element, set: () => void) {
  const w = win(), host = boxOf(w.parentElement!), a = boxOf(w), from = boxOf(card); r.on(() => layer.replaceChildren());
  w.style.transition = 'none'; r.on(() => { w.style.transition = ''; }); const picture = card.cloneNode(true) as Element; set();
  const b = boxOf(w), c = w.querySelector<HTMLElement>('.case')!, hero = c.querySelector<HTMLElement>('.chero')!, H = boxOf(hero), wide = roomy();
  const thumb = w.querySelector<HTMLElement>('.finder .card[data-sel=true] .thumb'), under = w.querySelector<HTMLElement>('.under')!, hidden = [hero, ...(thumb ? [thumb] : [])]; CLEAR(hidden, 'visibility', 'hidden'); r.on(() => CLEAR(hidden, 'visibility', ''));
  const f = flyer(layer, picture, H);
  // jendela dan gambar bergerak dengan waktu dan lengkung yang sama
  if (wide) r.play(w, [inset(a, host), inset(b, host)], { duration: 500, easing: EASE.soft }); else r.play(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  under.style.visibility = 'visible'; r.on(() => { under.style.visibility = ''; }); r.play(under, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'linear' });
  r.play(c.querySelector('.cbar'), [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 160 });
  c.querySelectorAll('.chead > *').forEach((e, i) => r.play(e, [{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay: 270 + i * 60, easing: EASE.out }));
  const [m0, c0] = f.at(from, 13), [m1, c1] = f.at(H, wide ? 26 : 22);
  r.play(f.el, [c0, c1], { duration: 130, easing: EASE.out }); // potongan selesai lebih dulu, jadi gambar tidak pernah keluar dari jendela
  await r.play(f.el, [m0, m1], { duration: 500, easing: EASE.soft });
  hero.style.visibility = ''; f.el.remove(); await r.wait(260);
}
export async function closeCase(r: Run, layer: HTMLElement, id: string, set: () => void) {
  const w = win(), host = boxOf(w.parentElement!), a = boxOf(w), hero = w.querySelector<HTMLElement>('.chero')!, H = boxOf(hero), wide = roomy(), seen = H.y + H.h > 90 && H.y < innerHeight; r.on(() => layer.replaceChildren());
  const picture = hero.querySelector('.thumb')!.cloneNode(true) as Element, copy = w.querySelector<HTMLElement>('.case')!.cloneNode(true) as HTMLElement, at = w.querySelector<HTMLElement>('.cscroll')!.scrollTop, C = boxOf(w.querySelector('.case')!);
  const old = div('ccopy'); Object.assign(old.style, { left: `${C.x}px`, top: `${C.y}px`, width: `${C.w}px`, height: `${C.h}px` }); (copy.querySelector('.chero') as HTMLElement).style.visibility = seen ? 'hidden' : ''; old.append(copy); layer.append(old); copy.querySelector('.cscroll')!.scrollTop = at;
  r.play(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'linear' });
  w.style.transition = 'none'; r.on(() => { w.style.transition = ''; }); set();
  const b = boxOf(w), th = w.querySelector<HTMLElement>(`[data-project="${id}"] .thumb`), T = th && boxOf(th), under = w.querySelector<HTMLElement>('.under')!;
  if (wide) r.play(w, [inset(a, host), inset(b, host)], { duration: 460, easing: EASE.soft });
  r.play(under, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 120, easing: 'linear' });
  if (seen && T && T.w) { th!.style.visibility = 'hidden'; r.on(() => { th!.style.visibility = ''; }); const f = flyer(layer, picture, H); const [m0, c0] = f.at(H, wide ? 26 : 22), [m1, c1] = f.at(T, 13); r.play(f.el, [c0, c1], { duration: 230, delay: 60, easing: EASE.io }); await r.play(f.el, [m0, m1], { duration: 460, easing: EASE.soft }); }
  else await r.wait(460);
}
