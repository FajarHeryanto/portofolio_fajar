import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Lang } from '../lib/finder';

export type Cycle = 'develop' | 'cyber' | 'sql';
type Mode = 'code' | 'uncode' | 'show' | 'select-in' | 'select' | 'scramble' | 'erase';
export interface Beat { c: Cycle; m: Mode; n: number }
/** Kalimat tiap siklus. Bagian [kurung siku] adalah kata fokus yang dianimasikan. */
export const LINES: Record<Lang, Record<Cycle, { verb: string; after: string; lead: string; last: string }>> = {
  en: { develop: { verb: '[develop]', after: 'apps', lead: 'and', last: 'websites.' }, cyber: { verb: 'explore', after: '', lead: '', last: '[cyber]security.' }, sql: { verb: 'work with', after: '[SQL]', lead: '', last: 'databases.' } },
  id: { develop: { verb: '[membuat]', after: 'aplikasi', lead: 'dan', last: 'situs web.' }, cyber: { verb: 'mendalami', after: '', lead: '', last: 'keamanan [siber].' }, sql: { verb: 'mengelola', after: '', lead: '', last: 'database [SQL].' } },
};
export const focusOf = (l: Lang, c: Cycle) => Object.values(LINES[l][c]).join(' ').match(/\[(.+?)\]/)![1];
export const QUERY = 'SELECT * FROM projects;';

/** Urutan waktu dan efeknya sama dengan Phase 1: ketik 95 ms, hapus 48 ms, kotak seleksi, kursor berkedip. */
export function useCycle(lang: Lang, motion: boolean, active: boolean): Beat {
  const [s, set] = useState<Beat>({ c: 'develop', m: 'show', n: 7 });
  useEffect(() => {
    const still: Beat = { c: 'develop', m: 'show', n: 7 };
    if (!motion || !active) { set(still); return; }
    let on = true; const timers = new Set<ReturnType<typeof setTimeout>>();
    const wait = (ms: number) => new Promise<void>((r) => { const id = setTimeout(() => { timers.delete(id); if (on) r(); }, ms); timers.add(id); });
    const go = (c: Cycle, m: Mode, n: number) => set({ c, m, n });
    const type = async (c: Cycle, len: number) => { for (let n = 0; n <= len; n++) { go(c, 'code', n); await wait(95); } await wait(c === 'sql' ? 1100 : 550); go(c, 'uncode', len); await wait(520); };
    const select = async (c: Cycle, len: number, hold: number) => { go(c, 'select-in', len); await wait(850); go(c, 'select', len); await wait(hold); for (let n = len - 1; n >= 0; n--) { go(c, 'erase', n); await wait(48); } };
    (async () => {
      const L = (c: Cycle) => focusOf(lang, c).length;
      go('develop', 'show', L('develop')); await wait(1700);
      for (;;) {
        await select('develop', L('develop'), 900);
        go('cyber', 'scramble', 0); await wait(260); for (let n = 1; n <= L('cyber') * 3; n++) { go('cyber', 'scramble', n); await wait(62); }
        await select('cyber', L('cyber'), 2500);
        await type('sql', L('sql')); go('sql', 'show', L('sql')); await wait(1900); await select('sql', L('sql'), 700);
        await type('develop', L('develop')); go('develop', 'show', L('develop')); await wait(1900);
      }
    })();
    return () => { on = false; timers.forEach(clearTimeout); };
  }, [lang, motion, active]);
  return s;
}

/** Slot yang lebarnya mengikuti isi dengan halus, sama seperti kata bergerak di Phase 1. */
function Slot({ children, empty, k, cls = '', mode }: { children: ReactNode; empty: boolean; k: string; cls?: string; mode?: string }) {
  const box = useRef<HTMLSpanElement>(null), [w, setW] = useState<number>();
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => setW(el.offsetWidth); read();
    const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);
  return <span className={`verb ${cls}`} data-empty={empty} data-verb={mode} data-slot={k} style={{ width: w }}><span ref={box} className="verb-in">{children}</span></span>;
}
const GLYPHS = '#$%&01<>/*+=?';
const letters = (x: string) => [...x].map((c, i) => <i key={i} style={{ '--i': i } as CSSProperties}>{c === ' ' ? '\u00a0' : c}</i>);

function Focus({ s, word }: { s: Beat; word: string }) {
  const { m, n, c } = s;
  if (m === 'code' || m === 'uncode') return <span className="v-code" data-out={m === 'uncode'}>{c === 'develop' && <u>&lt;</u>}{letters(word.slice(0, n))}<s className="caret" />{c === 'develop' && <u>/&gt;</u>}{c === 'sql' && m === 'code' && <em className="query">{QUERY.slice(0, Math.ceil((QUERY.length * (n + 1)) / (word.length + 1)))}</em>}</span>;
  if (m === 'scramble') return <span className="v-scr">{[...word].map((ch, i) => { const done = n >= (i + 1) * 3; return <i key={i} data-done={done}><span>{ch}</span>{!done && <b>{GLYPHS[(n * 5 + i * 7) % GLYPHS.length]}</b>}</i>; })}</span>;
  if (m === 'show') return <span className="v-dev">{word}<s className="caret" /></span>;
  return <span className="v-design" data-in={m === 'select-in'}>{m === 'erase' ? word.slice(0, n) || '\u200b' : word}<b /><b /><b /><b />{m === 'select-in' && c === 'cyber' && <em>secured</em>}</span>;
}
/** Satu potongan kalimat: teks biasa naik per huruf, kata fokus memakai efeknya sendiri. */
export function Part({ s, lang, slot }: { s: Beat; lang: Lang; slot: 'verb' | 'after' | 'lead' | 'last' }) {
  const text = LINES[lang][s.c][slot], m = text.match(/^(.*?)\[(.+?)\](.*)$/);
  return <Slot k={slot} empty={!text} cls={slot === 'lead' ? 'dim' : ''} mode={slot === 'verb' ? s.m : undefined}>
    <span className="v-line" key={s.c + lang}>{m ? <>{m[1] && <span className="v-anim">{letters(m[1])}</span>}<Focus s={s} word={m[2]} />{m[3] && <span className="v-anim">{letters(m[3])}</span>}</> : text && <span className="v-anim">{letters(text)}</span>}</span>
  </Slot>;
}
