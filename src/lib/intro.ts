/** Siklus pembukaan. Hanya diputar sekali per sesi, tidak pada tautan langsung, dan tidak saat gerakan dikurangi. */
export type Stage = 'lock' | 'notification' | 'chat' | 'hero';
export type Scene = 'hero' | 'about' | 'desktop';
export const sceneOf = (hash: string): Scene => (/^#work(\/|$)/.test(hash) ? 'desktop' : hash === '#about' ? 'about' : 'hero');
/** Tautan studi kasus: #work/<id proyek>. Id yang tidak dikenal membuka Karya biasa, bukan halaman kosong. */
export const projOf = (hash: string, ids: string[]) => { const id = hash.match(/^#work\/([\w-]+)$/)?.[1]; return id && ids.includes(id) ? id : null; };
export const shouldIntro = (o: { seen: boolean; hash: string; motion: boolean }) => !o.seen && o.motion && sceneOf(o.hash) === 'hero';
const K = 'fp.intro';
export const seen = () => { try { return sessionStorage.getItem(K) === 'seen'; } catch { return false; } };
export const markSeen = () => { try { sessionStorage.setItem(K, 'seen'); } catch { /* penyimpanan diblokir: pembukaan tampil lagi, tidak apa-apa */ } };
/** Digit jam teracak lalu mengunci dari kiri ke kanan. */
export function rollClock(final: string, k: number, steps: number) {
  const n = final.replace(/\D/g, '').length; let d = 0;
  return [...final].map((c) => { if (!/\d/.test(c)) return c; const i = d++; const lockAt = steps * (0.45 + (0.55 * (i + 1)) / n); return k >= lockAt ? c : String((k * 7 + i * 3 + 8) % 10); }).join('');
}
export interface Plan { tile: Rect; card: Rect; face: Rect; msg: Pt; head: Rect; bubble: Rect; line: Pt; col: { x: number; w: number }; replyY: number; typing: Rect }
interface Rect { x: number; y: number; w: number; h: number } interface Pt { x: number; y: number; s: number }
/** Seluruh posisi pembukaan dari satu fungsi, supaya notifikasi dan gelembung chat berbagi sistem koordinat yang sama. `tw` = lebar teks pesan pada 17 px. */
export function plan(vw: number, vh: number, tw: number): Plan {
  const s = Math.min(150, vw * 0.34), cw = Math.min(384, vw - 28), card = { x: (vw - cw) / 2, y: Math.round(vh * 0.68 - 39), w: cw, h: 78 };
  const w = Math.min(600, vw - 36), x = (vw - w) / 2, hy = Math.max(52, vh * 0.09), av = 76, by = hy + av + 78, ls = Math.min(1, (w - 36) / tw), cs = Math.min(15 / 17, (cw - 92) / tw), bw = tw * ls + 36;
  return { tile: { x: (vw - s) / 2, y: (vh - s) / 2, w: s, h: s }, card, face: { x: card.x + 15, y: card.y + 16, w: 46, h: 46 }, msg: { x: card.x + 74, y: card.y + 49 - 10.5 * cs, s: cs },
    head: { x: (vw - av) / 2, y: hy, w: av, h: av }, bubble: { x, y: by, w: bw, h: 44 }, line: { x: x + 18, y: by + 22 - 10.5 * ls, s: ls }, col: { x, w }, replyY: by + 60, typing: { x, y: by + 120, w: 66, h: 44 } };
}
