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
export interface Plan { tile: Rect; card: Rect; face: Rect; r: number; pad: number; tx: number; top: number; lh: number; msg: Pt; head: Rect; bubble: Rect; line: Pt; col: { x: number; w: number }; replyY: number; typing: Rect }
interface Rect { x: number; y: number; w: number; h: number } interface Pt { x: number; y: number; s: number }
/** Seluruh posisi pembukaan dari satu fungsi, supaya notifikasi dan gelembung chat berbagi sistem koordinat yang sama. `tw` = lebar teks pesan pada 17 px. */
export function plan(vw: number, vh: number, tw: number): Plan {
  // ukuran notifikasi: 470 x 96 di layar lebar, 84 px tinggi dan selebar layar (sisa 12 px) di ponsel. Jarak dalam, avatar, dan hurufnya ikut mengecil bersama.
  const sm = vw < 500 || vh < 500, s = Math.min(150, vw * 0.34), cw = Math.min(470, vw - 24), ch = sm ? 84 : 96, card = { x: (vw - cw) / 2, y: Math.round(Math.min(vh * 0.704 - ch / 2, vh - ch - 22)), w: cw, h: ch }, fa = sm ? 46 : 54, pad = sm ? 15 : 20, tx = pad + fa + (sm ? 12 : 14), lh = sm ? 21 : 22.5, top = ch / 2 - lh;
  const w = Math.min(600, vw - 36), x = (vw - w) / 2, hy = Math.max(52, vh * 0.09), av = 76, by = hy + av + 78, ls = Math.min(1, (w - 36) / tw), cs = Math.min(sm ? 16 / 17 : 1, (cw - tx - pad + 2) / tw), bw = tw * ls + 36;
  return { tile: { x: (vw - s) / 2, y: (vh - s) / 2, w: s, h: s }, card, face: { x: card.x + pad, y: card.y + (ch - fa) / 2, w: fa, h: fa }, r: sm ? 28 : 32, pad, tx, top, lh, msg: { x: card.x + tx, y: card.y + ch / 2 + lh / 2 - 10.5 * cs, s: cs },
    head: { x: (vw - av) / 2, y: hy, w: av, h: av }, bubble: { x, y: by, w: bw, h: 44 }, line: { x: x + 18, y: by + 22 - 10.5 * ls, s: ls }, col: { x, w }, replyY: by + 60, typing: { x, y: by + 120, w: 66, h: 44 } };
}
