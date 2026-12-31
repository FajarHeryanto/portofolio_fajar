import type { L10n } from './finder';
export interface ShotRef { id: string; caption: L10n }
export interface Item { text?: L10n; shots?: ShotRef[]; video?: { src: string; caption: L10n }; list?: L10n[]; stack?: boolean; links?: boolean }
export interface Section { key: string; q: L10n; items: Item[] }
export type Beat = { s: number; q: true } | { s: number; i: number; q?: false; last: boolean };
/** Percakapan diratakan menjadi satu antrean, jadi balasan selalu muncul berurutan. */
export const beats = (list: Section[]): Beat[] => list.flatMap((x, s): Beat[] => [{ s, q: true }, ...x.items.map((_, i): Beat => ({ s, i, last: i === x.items.length - 1 }))]);
/** Lama mengetik mengikuti panjang balasan, dibatasi supaya tidak membuat orang menunggu. */
export const typing = (it: Item, first: boolean) => (it.shots || it.video ? 420 : Math.min(980, 380 + (it.text?.en.length ?? 60) * 4.5)) + (first ? 160 : 0);
/** Makin banyak balasan yang sudah menunggu di layar, makin cepat munculnya. */
export const pace = (waiting: number) => (waiting > 3 ? 0.3 : waiting > 2 ? 0.6 : 1);
