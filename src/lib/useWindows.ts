import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { base, push, refit, roomy } from './drag';
import { aim } from './fx';
import { dockTarget, Genie } from './genie';
import { topWin, wm, type AppId, type Geo, type Win, type WmAction } from './wm';

export const winEl = (id: string) => document.querySelector<HTMLElement>(`.stage > .win[data-win="${id}"]`);
const EXIT = { duration: 190, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' as const };
/** Pengelola jendela: satu sumber keadaan, Genie, tutup, urutan depan-belakang, posisi, dan fokus. */
export function useWindows(first: Win[], lively: boolean, layer: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>) {
  const now = useRef(first), [wins, set] = useState(first), [going, setGoing] = useState<AppId[]>([]), out = useRef(new Map<AppId, Animation>()), was = useRef<Geo | null>(null), from = useRef(new Map<AppId, HTMLElement>());
  const [genie] = useState(() => new Genie(() => layer.current!, dockTarget));
  const act = useCallback((a: WmAction) => { now.current = wm(now.current, a); set(now.current); }, []);
  const shove = useCallback((id?: AppId, g?: Geo) => {
    const st = stage.current, d = st?.parentElement; if (!st || !d) return; const all = roomy() ? now.current.filter((w) => !w.min && !w.max).map((w) => (w.id === id && g ? g : w.geo)).filter((v): v is Geo => !!v) : [];
    const col = parseFloat(getComputedStyle(d).gridTemplateColumns) || 209, [l, r] = push(all, st.offsetWidth, col, 24); d.style.setProperty('--pl', l.toFixed(3)); d.style.setProperty('--pr', r.toFixed(3));
  }, [stage]);
  useEffect(() => shove(), [wins, shove]);
  useEffect(() => { // ukuran layar berubah: jendela tidak pernah tertinggal di luar layar
    const st = stage.current!; was.current = base(st);
    const f = () => { const b = was.current!; if (!roomy()) { shove(); return; } now.current = now.current.map((w) => (w.geo ? { ...w, geo: refit(w.geo, b, st) } : w)); was.current = base(st); set(now.current); };
    addEventListener('resize', f); return () => removeEventListener('resize', f);
  }, [stage, shove]);
  useEffect(() => { const f = () => (document.hidden ? genie.hold() : genie.resume()); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); genie.finish(); }; }, [genie]);

  const settle = useCallback(() => { genie.finish(); out.current.forEach((a) => a.finish()); }, [genie]);
  const undoClose = (id: AppId) => { const a = out.current.get(id); if (a) { out.current.delete(id); a.onfinish = null; a.cancel(); } };
  const focus = (id: AppId) => { const el = winEl(id); if (el && !el.contains(document.activeElement)) aim(el); };
  const live = () => topWin(now.current.filter((w) => !out.current.has(w.id)));
  const ret = useCallback((id: AppId) => { // fokus kembali ke jendela berikutnya, ke pembukanya, atau ke ikon Dock
    const f = live(), el = from.current.get(id); from.current.delete(id);
    if (f && roomy()) { focus(f.id); return; } aim(el?.isConnected && !el.closest('[inert]') ? el : document.querySelector<HTMLElement>(`[data-app="${id}"], [data-tile="${id}"]`) ?? document.querySelector<HTMLElement>('.dock button'));
  }, []);
  /** Membuka, memulihkan, atau membawa ke depan. Tidak pernah membuat jendela kedua untuk aplikasi yang sama. */
  const open = useCallback((id: AppId, via: 'dock' | 'other' = 'other') => new Promise<void>((ready) => {
    const w = now.current.find((x) => x.id === id), was = document.activeElement as HTMLElement | null; undoClose(id);
    if (!w && was && was !== document.body && !was.closest('.menubar, .nav')) from.current.set(id, was);
    const state = () => flushSync(() => { act({ t: 'open', id }); if (w?.min) setGoing((g) => [...g.filter((x) => x !== id), id]); }), done = () => { setGoing((g) => (g.includes(id) ? g.filter((x) => x !== id) : g)); focus(id); ready(); };
    if (lively && (genie.busy(id) || w?.min || (!w && via === 'dock')) && genie.go(id, 0, () => winEl(id), state, done)) return;
    state(); done();
  }), [act, genie, lively]);
  const min = useCallback((id: AppId) => {
    const w = now.current.find((x) => x.id === id); if (!w || w.min || out.current.has(id)) return;
    const state = () => flushSync(() => act({ t: 'min', id }));
    if (!lively || !genie.go(id, 1, () => winEl(id), state, () => {})) state(); ret(id);
  }, [act, genie, lively, ret]);
  const close = useCallback((id: AppId, after?: () => void) => {
    if (!now.current.some((x) => x.id === id) || out.current.has(id)) return; genie.finish(id); const el = winEl(id), end = () => { out.current.delete(id); flushSync(() => { act({ t: 'close', id }); after?.(); }); };
    if (!el || !lively || !el.offsetWidth) { end(); ret(id); return; }
    const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.93)' }], EXIT); out.current.set(id, a); a.onfinish = end; ret(id);
  }, [act, genie, lively, ret]);
  const max = useCallback((id: AppId, on?: boolean) => { genie.finish(id); act({ t: 'max', id, on }); }, [act, genie]);
  const commit = useCallback((id: AppId, geo: Geo) => flushSync(() => act({ t: 'geo', id, geo })), [act]);
  return { wins, going, now, act, open, min, close, max, commit, shove, settle, genie, front: topWin(wins), live };
}
