/** Matematika kemajuan About: huruf menggelap berurutan mengikuti gulir. */
export const SPREAD = 7;
export const lit = (p: number, i: number, n: number) => Math.max(0, Math.min(1, (p * (n + SPREAD) - i) / SPREAD));
export type Tok = { k: 'word'; text: string; mess: boolean } | { k: 'weather' | 'folder' | 'toggle' | 'sql' };
export const parse = (line: string): Tok[] => line.split(' ').map((w) => { const c = w.match(/^\[(\w+)\]$/); return c ? { k: c[1] as 'weather' } : { k: 'word', text: w.replace(/\*/g, ''), mess: w.includes('*') }; });
/** Titik nyala tiap kontrol = posisi huruf terakhir sebelum kontrol itu. */
export function layout(lines: string[]) { let n = 0; const at: Record<string, number> = {}; const rows = lines.map((l) => parse(l).map((tok) => { if (tok.k !== 'word') { at[tok.k] = n; return { tok, i: n }; } const i = n; n += tok.text.length; return { tok, i }; })); return { rows, n, at }; }
/** Empat keahlian masuk ke folder satu per satu, tepat sebelum kalimat sampai di folder itu. */
export const pack = (p: number, i: number, at: number, n: number) => { const x = p * (n + SPREAD) - (at - 14 + i * 3), k = Math.max(0, Math.min(1, x / 10)); return k * k * (3 - 2 * k); };
