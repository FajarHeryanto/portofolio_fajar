import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { asset } from '../lib/asset';
import { face, rest, turn, type Track } from '../lib/player';
/** Sampul proyek disusun dari tangkapan layar aslinya (tools/media.mjs). */
export const Thumb = ({ id, title, big }: { id: string; title: string; big?: boolean }) => <img className="thumb" src={asset(`${big ? 'thumb' : 'card'}-${id}.webp`)} alt={title} width="640" height="469" decoding="async" draggable={false} />;
/** Peta kota isometrik fiktif. Bukan lokasi nyata. Digambar sebagai satu gambar SVG per tema: dulu 2.000 lebih bentuk ikut di halaman, dan gayanya dihitung ulang di setiap ganti tema dan adegan. */
const HUE = { light: { g: '#efe9dc', rd: '#fdfbf5', t: '#f8efe0', lf: '#e6d8c1', rt: '#d5c5ab', wt: '#edc9a6', wa: '#8cc7ec', pk: '#cbe5a4', tr: '#7fb562', wn: '#bcd3e4' }, dark: { g: '#333c55', rd: '#414b68', t: '#58627f', lf: '#454e6b', rt: '#373f59', wt: '#6b6880', wa: '#2c5a94', pk: '#2f5148', tr: '#3c6b56', wn: '#ffd98a' } };
type Hue = keyof typeof HUE; let shapes = ''; const urls = new Map<string, string>();
function city() {
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const P = (x: number, y: number, z = 0) => `${(300 + (x - y) * 15.6).toFixed(1)},${(20 + (x + y) * 9 - z).toFixed(1)}`;
  const poly = (c: string, ...p: string[]) => `<polygon class="${c}" points="${p.join(' ')}"/>`;
  let o = '';
  o += poly('m-ground', P(-12, -12), P(44, -12), P(44, 44), P(-12, 44));
  for (let i = -12; i < 44; i += 5) { o += poly('m-road', P(i, -12), P(i + 0.9, -12), P(i + 0.9, 44), P(i, 44)) + poly('m-road', P(-12, i), P(44, i), P(44, i + 0.9), P(-12, i + 0.9)); }
  o += poly('m-bank', P(-12, 3.900), P(44, 7.900), P(44, 13.100), P(-12, 9.100)) + poly('m-water', P(-12, 4.500), P(44, 8.500), P(44, 12.500), P(-12, 8.500));
  for (const x of [8.200, 23.200]) { const y = 4.500 + ((x + 12) * 4) / 56; o += poly('m-bridge', P(x, y - 0.8, 3), P(x + 1.500, y - 0.7, 3), P(x + 1.500, y + 4.900, 3), P(x, y + 4.800, 3)); }
  const [a, b] = [13.900, 17.900]; o += poly('m-park', P(a, b), P(a + 8.800, b), P(a + 8.800, b + 8.800), P(a, b + 8.800));
  o += `<ellipse class="m-water" cx="${P(18, 21.500).split(',')[0]}" cy="${P(18, 21.500).split(',')[1]}" rx="30" ry="16"/>`;
  const items: [number, string][] = [];
  for (let i = -11; i < 43; i += 2.500) for (let j = -11; j < 43; j += 2.500) {
    const gx = ((i + 12) % 5), gy = ((j + 12) % 5); if (gx < 0.9 && gx > 4.500) continue; if (gy > 4.800) continue;
    const y0 = 4.500 + ((i + 12) * 4) / 56; if (j + 1.900 > y0 - 0.9 && j < y0 + 4.900) continue;
    if (i + 1.700 > a && i < a + 8.800 && j + 1.700 > b && j < b + 8.800) { if (r() < 0.75) items.push([i + j, tree(i + r() * 1.5, j + r() * 1.5)]); continue; }
    const k = r(); if (k < 0.16) { items.push([i + j, tree(i + 0.6, j + 0.7) + tree(i + 1.500, j + 1.300)]); continue; }
    const w = 1.350 + r() * 0.35, d = 1.350 + r() * 0.35, h = 7 + r() * r() * 34, c = r() < 0.22 ? ' warm' : '';
    const x = i, y = j; let g = poly('m-l' + c, P(x, y + d), P(x + w, y + d), P(x + w, y + d, h), P(x, y + d, h)) + poly('m-r' + c, P(x + w, y), P(x + w, y + d), P(x + w, y + d, h), P(x + w, y, h)) + poly('m-t' + c, P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h));
    if (h > 14) for (let q = 5; q < h - 4; q += 6) if (r() < 0.6) g += poly('m-win', P(x + 0.3, y + d, q), P(x + w - 0.3, y + d, q), P(x + w - 0.3, y + d, q + 2.400), P(x + 0.3, y + d, q + 2.400));
    items.push([i + j, g]);
  }
  function tree(x: number, y: number) { const [cx, cy] = P(x, y, 5).split(','); return `<circle class="m-tree2" cx="${cx}" cy="${+cy + 1.5}" r="4.600"/><circle class="m-tree" cx="${cx}" cy="${cy}" r="4.200"/>`; }
  return o + items.sort((p, q) => p[0] - q[0]).map((x) => x[1]).join('');
}
function cityUrl(hue: Hue, wide: boolean) {
  const k = `${hue}${wide}`, had = urls.get(k); if (had) return had; const h = HUE[hue], [x, y, w, t] = wide ? [60, 90, 480, 420] : [190, 196, 220, 280]; shapes ||= city();
  const url = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${t}" width="${w}" height="${t}"><style>.m-ground{fill:${h.g}}.m-road,.m-bank,.m-bridge{fill:${h.rd}}.m-bridge{stroke:#0001}.m-water{fill:${h.wa}}.m-park{fill:${h.pk}}.m-t{fill:${h.t}}.warm.m-t{fill:${h.wt}}.m-l{fill:${h.lf}}.m-r{fill:${h.rt}}.m-win{fill:${h.wn};opacity:.75}.m-tree{fill:${h.tr}}.m-tree2{fill:#0002}</style>${shapes}</svg>`], { type: 'image/svg+xml' })); urls.set(k, url); return url;
}
/** Kedua tema disiapkan saat peramban senggang, jadi pergantian tema tidak menunggu gambar. */
export function CityMap({ wide = false }: { wide?: boolean }) {
  const [src, set] = useState<[Hue, string][]>([]);
  useEffect(() => { const go = () => set([['light', cityUrl('light', wide)], ['dark', cityUrl('dark', wide)]]); if (wide || typeof requestIdleCallback !== 'function') { go(); return; } const id = requestIdleCallback(go, { timeout: 1200 }); return () => cancelIdleCallback(id); }, [wide]);
  return <>{src.map(([hue, url]) => <img key={hue} className="city" data-hue={hue} src={url} alt="" draggable={false} decoding="sync" />)}</>;
}
/** CD: sampul berputar, kilau cahaya tetap di tempat seperti pantulan lampu sungguhan. */
export function Disc({ t, spin, small, idle }: { t: Track; spin: boolean; small?: boolean; idle?: boolean }) {
  const r = useRef<HTMLSpanElement>(null), src = face(t); useLayoutEffect(() => (idle ? rest : turn)(r.current!), [idle]);
  return <span className="disc" data-spin={spin} data-track={t.id} aria-hidden="true"><span className="dface" data-raw={__FULL__.covers && !t.disc || undefined} ref={r}><img src={src} alt="" width="512" height="512" draggable={false} decoding="async" fetchPriority={small ? 'low' : undefined} /></span><img className="dgloss" src={asset(small ? 'disc-gloss-256.webp' : 'disc-gloss.webp')} alt="" width="256" height="256" draggable={false} decoding="async" fetchPriority="low" /></span>;
}
