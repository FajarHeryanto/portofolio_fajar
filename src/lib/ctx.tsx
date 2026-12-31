import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dict, type Dict } from './i18n';
import type { Lang } from './finder';
import { sweep } from './sweep';

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* penyimpanan diblokir: abaikan */ } };
export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Ctx {
  lang: Lang; setLang: (l: Lang) => void; t: Dict; dark: boolean; setDark: (d: boolean) => void; motion: boolean; setMotion: (m: boolean) => void;
}
const C = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(C); if (!c) throw new Error('AppProvider belum dipasang'); return c; };

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => { const s = read('fp.lang'); return s === 'id' || s === 'en' ? s : navigator.language.startsWith('id') ? 'id' : 'en'; });
  const [dark, setD] = useState(() => document.documentElement.dataset.theme === 'dark');
  const [motion, setM] = useState(() => { const s = read('fp.motion'); return s ? s === 'on' : !prefersReduced(); });
  useEffect(() => { document.documentElement.lang = lang; document.querySelector('meta[name=description]')?.setAttribute('content', dict[lang].meta); }, [lang]);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => { document.documentElement.dataset.motion = motion ? 'on' : 'off'; }, [motion]);
  const setLang = useCallback((l: Lang) => { save('fp.lang', l); setL(l); }, []);
  const want = useRef(dark);
  const setDark = useCallback((ask: boolean) => { // klik beruntun lebih cepat dari gambar layar tetap dihitung satu per satu
    const d = ask === want.current ? !ask : ask; want.current = d; save('fp.theme', d ? 'dark' : 'light'); sweep(d, motion, () => { document.documentElement.dataset.theme = d ? 'dark' : 'light'; setD(d); }); }, [motion]);
  const setMotion = useCallback((m: boolean) => { save('fp.motion', m ? 'on' : 'off'); setM(m); }, []);
  const v = useMemo<Ctx>(() => ({ lang, setLang, t: dict[lang], dark, setDark, motion, setMotion }), [lang, dark, motion, setLang, setDark, setMotion]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useClock(lang: Lang) {
  const [now, set] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => set(new Date()), 5000); return () => clearInterval(i); }, []);
  const loc = lang === 'id' ? 'id-ID' : 'en-GB';
  const p = (o: Intl.DateTimeFormatOptions) => now.toLocaleDateString(loc, o);
  return { date: `${p({ weekday: 'short' })} ${p({ day: 'numeric' })} ${p({ month: 'short' })}`, time: `${String(now.getHours()).padStart(2, '0')}${lang === 'id' ? '.' : ':'}${String(now.getMinutes()).padStart(2, '0')}`, iso: now.toISOString() };
}
