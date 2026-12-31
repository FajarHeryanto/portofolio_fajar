import { asset } from './asset';
export interface Box { x: number; y: number; w: number; h: number }
export const EASE = { out: 'cubic-bezier(.2,.8,.2,1)', io: 'cubic-bezier(.5,0,.15,1)', in: 'cubic-bezier(.5,0,.9,.5)', soft: 'linear(0,.012,.048 4%,.19 9%,.62 21%,.82 29%,.94 38%,1.004 50%,1.014 58%,1.008 72%,1)' };
export const boxOf = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
/** Kotak asli elemen tanpa pengaruh rotate/scale-nya sendiri (dipakai untuk Memoji yang miring 5°). */
export const flatBox = (el: HTMLElement): Box => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - el.offsetWidth / 2, y: r.top + r.height / 2 - el.offsetHeight / 2, w: el.offsetWidth, h: el.offsetHeight }; };
/** Posisi lewat `translate`, bukan left/top, supaya tidak dihitung sebagai pergeseran tata letak. */
export const css = (b: Box, r?: string): Record<string, string> => ({ left: '0', top: '0', translate: `${b.x}px ${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, ...(r ? { borderRadius: r } : {}) });
export const div = (cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
export const tileSkin = (src: string) => { const d = div('skin memo'); const i = new Image(); i.width = i.height = 520; i.src = src; i.alt = ''; i.decoding = 'sync'; d.append(i); return d; };
const Q = '.head p > *:not(.l3):not(.memoji), .head .l3 > *, .cta > *, .sticker';
export const heroBits = () => [...document.querySelectorAll('.hero')].flatMap((h) => [...h.querySelectorAll(Q)]).filter((e) => (e as HTMLElement).offsetWidth > 0);
/** Sampul kartu dan sampul besar dimuat lebih awal supaya kartu terbang dan studi kasus tidak pernah kosong. */
const kept: HTMLImageElement[] = [];
export function preload(ids: string[]) { if (kept.length) return; ids.forEach((id) => { const i = new Image(); i.src = asset(`card-${id}.webp`); void i.decode().catch(() => {}); kept.push(i); }); }
/** Fokus sekarang; bila elemennya baru akan terlihat beberapa frame lagi, coba lagi di sana, kecuali pengunjung sudah memilih yang lain. */
export function aim(el: HTMLElement | null | undefined, tries = 5) { if (!el?.isConnected) return; el.focus({ preventScroll: true }); if (document.activeElement !== el && tries) requestAnimationFrame(() => { if (document.activeElement === document.body || !document.activeElement) aim(el, tries - 1); }); }
