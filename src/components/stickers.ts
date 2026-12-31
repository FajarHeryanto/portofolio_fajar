import { DEVELOPER, DEVELOPER_W, SQL } from './lettering';
/** Stiker orisinal bertema informatika. `edge` = siluet untuk tepi putih, `art` = gambar garis. */
interface Art { w: number; h: number; edge: string; art: string }
const S = `fill="none" stroke="#0a0a0a" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"`;
const B = `stroke="#0a0a0a" stroke-width="5.5" stroke-linejoin="round"`;
const CODE = 'M42 28 19 51l23 23M88 28l23 23-23 23M75 18 55 84';
const SHIELD = 'M56 13C67 22 80 26 95 27V56C95 80 79 96 56 105 33 96 17 80 17 56V27C32 26 45 22 56 13Z';
const DB = 'M17 27C17 19 32 13 52 13S87 19 87 27V84C87 92 72 98 52 98S17 92 17 84Z';
const pins = (c: string[]) => [36, 49, 62, 75].map((p, i) => `<path d="M${p + 0.5} 25V14M${p + 0.5} 87v11" stroke="${c[i]}"/><path d="M25 ${p + 0.5}H14M87 ${p + 0.5}h11" stroke="${c[3 - i]}"/>`).join('');
const arts: Record<string, Art> = {
  code: { w: 130, h: 102, edge: `<path d="${CODE}" fill="none" stroke-width="31"/>`, art: `<path d="${CODE}" fill="none" stroke="#0a0a0a" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>` },
  shield: { w: 112, h: 118, edge: `<path d="${SHIELD}"/>`,
    art: `<path d="${SHIELD}" fill="#fff" ${B}/><path d="M56 22C65 29 75 32 87 33.500V56C87 75 75 88 56 96Z" fill="#0a0a0a" opacity=".12"/><path d="M45 55v-8a11 11 0 0 1 22 0v8" fill="none" stroke="#0a0a0a" stroke-width="6.500"/><rect x="36" y="53" width="40" height="30" rx="7" fill="#0a0a0a"/><circle cx="56" cy="65" r="4.300" fill="#fff"/><path d="M56 66v8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M27 40v13" stroke="#0a0a0a" stroke-width="4" stroke-linecap="round"/>` },
  db: { w: 104, h: 112, edge: `<path d="${DB}"/>`,
    art: `<path d="${DB}" fill="#fff" ${B}/><path d="M17 27c0 8 15 14 35 14s35-6 35-14v13c0 8-15 14-35 14S17 48 17 40z" fill="#0a0a0a"/><ellipse cx="52" cy="27" rx="35" ry="14" fill="#fff" ${B}/><path d="${SQL}" transform="translate(28.500 76)" fill="#0a0a0a"/><path d="M17 72v12c0 8 15 14 35 14s35-6 35-14V72" fill="none" ${B}/><path d="M30 88.500h.1M40 91h.1" ${S}/>` },
  terminal: { w: 122, h: 104, edge: '<rect x="15" y="16" width="92" height="72" rx="14"/>',
    art: `<rect x="15" y="16" width="92" height="72" rx="14" fill="#0a0a0a"/><path d="M20.500 34V30a8.500 8.500 0 0 1 8.500-8.500H93a8.500 8.500 0 0 1 8.500 8.500v4z" fill="#fff"/><g fill="#0a0a0a"><circle cx="31" cy="28" r="2.500"/><circle cx="39.500" cy="28" r="2.500"/><circle cx="48" cy="28" r="2.500"/></g><path d="m32 48 13 11-13 11M54 71h22" fill="none" stroke="#fff" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>` },
  // Aksen warna: chip orisinal, bukan merek apa pun
  chip: { w: 112, h: 112, edge: '<path d="M36.500 14v84M49.500 14v84M62.500 14v84M75.500 14v84M14 36.500h84M14 49.500h84M14 62.500h84M14 75.500h84" stroke-width="22"/><rect x="25" y="25" width="62" height="62" rx="12"/>',
    art: `<g stroke-width="7" stroke-linecap="round" fill="none">${pins(['#7a5cff', '#ff5c93', '#12b5a6', '#ff8a3d'])}</g><rect x="25" y="25" width="62" height="62" rx="12" fill="#0a0a0a"/><rect x="38" y="38" width="36" height="36" rx="7" fill="#7a5cff"/><rect x="45.500" y="48.500" width="9.500" height="15" rx="4.700" fill="none" stroke="#fff" stroke-width="4.200"/><path d="m61.500 51 4.500-2.500v15" fill="none" stroke="#fff" stroke-width="4.200" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="33" r="2.600" fill="#ff8a3d"/>` },
  tag: { w: DEVELOPER_W, h: 82, edge: `<path d="${DEVELOPER}"/>`, art: `<path d="${DEVELOPER}" fill="#0a0a0a"/>` },
};
const uri = (a: Art, inner: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${a.w * 2}" height="${a.h * 2}" viewBox="0 0 ${a.w} ${a.h}">${inner}</svg>`)}`;
const edge = (a: Art) => `<g fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round" stroke-linecap="round">${a.edge}</g>`;
export interface StickerDef { id: string; w: number; h: number; front: string; back: string; x: number; y: number; mx: number; my: number; r: number }
const at: [string, number, number, number, number, number, number][] = [ // id, x%, y%, rotasi, skala, x% dan y% di ponsel; posisi mengikuti komposisi hero referensi
  ['code', 19.9, 16.4, -9, 1, 16, 17], ['shield', 9.3, 38.5, 4, 1, 84, 27], ['terminal', 9.9, 79.5, -7, 1, 16, 86], ['tag', 85.6, 27, 6, 0.86, 62, 17], ['db', 83.8, 52.7, 9, 0.9, 82, 61], ['chip', 83.6, 80.3, 8, 1, 80, 86]];
export const STICKERS: StickerDef[] = at.map(([id, x, y, r, k, mx, my]) => { const a = arts[id]; return { id, x, y, mx, my, r, w: Math.round(a.w * k), h: Math.round(a.h * k), front: uri(a, edge(a) + a.art), back: uri(a, edge(a)) }; });
