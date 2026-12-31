import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from '../lib/asset';
import { prefersReduced, useApp, useClock } from '../lib/ctx';
import { filmHeld } from '../lib/film';
import { APP, Battery, Bubble, DOCK, Find, FolderO, Mark, Pause, Person, Play, PlayRing, Sliders, Wifi } from './icons';
import { Disc } from './art';
import { MiniPlayer } from './MiniPlayer';
import { player, useNow } from '../lib/player';
import type { Scene } from '../lib/intro';
import { topWin, type AppId, type Win } from '../lib/wm';

const replay = () => dispatchEvent(new Event('fp:replay'));
export function Wallpaper({ on }: { on: boolean }) {
  const { motion } = useApp(); const v = useRef<HTMLVideoElement>(null); const [ok, setOk] = useState(true), [still, setStill] = useState(false);
  useEffect(() => {
    const el = v.current; if (!el) return;
    // Browser boleh menolak atau menjeda video kapan saja (mode hemat daya, tab dilepas, perangkat suara berganti). Dulu sekali ditolak videonya dibuang dan wallpaper mati selamanya.
    // Sekarang niatnya disimpan: selama wallpaper memang harus bergerak, ia dicoba lagi pada sentuhan berikutnya dan setiap 1,2 detik.
    let last = -1, stuck = 0; const want = () => on && motion && !document.hidden && !filmHeld();
    const sync = () => { if (want()) { if (el.paused) el.play().catch(() => {}); } else el.pause(); };
    const beat = () => { if (!want()) { stuck = 0; last = -1; return; } if (el.paused || el.currentTime === last) stuck++; else { stuck = 0; setStill(false); } last = el.currentTime; if (el.paused) sync(); if (stuck > 1) setStill(true); if (stuck === 6 && !el.paused) { el.load(); sync(); } };
    const id = setInterval(beat, 1200), hand = ['pointerdown', 'keydown', 'touchend', 'wheel']; sync(); document.addEventListener('visibilitychange', sync); addEventListener('fp:film', sync); addEventListener('focus', sync); addEventListener('pageshow', sync); hand.forEach((e) => addEventListener(e, sync, { passive: true }));
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', sync); removeEventListener('fp:film', sync); removeEventListener('focus', sync); removeEventListener('pageshow', sync); hand.forEach((e) => removeEventListener(e, sync)); };
  }, [on, motion, ok]);
  const [big] = useState(() => innerWidth * devicePixelRatio > 1300);
  return <div className="wall" aria-hidden="true" data-still={(still || !ok) && motion || undefined} style={{ backgroundImage: `url("${asset(big ? 'wallpaper-poster.webp' : 'wallpaper-poster-720.webp')}")` }}>{ok && <video ref={v} src={asset(big ? 'wallpaper-1080.mp4' : 'wallpaper-720.mp4')} muted loop playsInline preload="metadata" onError={() => setOk(false)} />}<i /></div>;
}

export const Notch = () => <div className="notch" aria-hidden="true"><svg viewBox="0 0 200 33"><path d="M0 0H200Q193 0 193 7V22Q193 33 182 33H18Q7 33 7 22V7Q7 0 0 0Z" fill="#000" /></svg></div>;

/** Material Liquid Glass untuk menu bar. Pembiasan tepi hanya di Chromium (filter SVG pada backdrop); browser lain memakai blur biasa. */
const LENS = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="33" preserveAspectRatio="none"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="rgb(128,150,128)"/><stop offset=".16" stop-color="rgb(128,128,128)"/><stop offset=".62" stop-color="rgb(128,128,128)"/><stop offset="1" stop-color="rgb(128,20,128)"/></linearGradient></defs><rect width="64" height="33" fill="url(#g)"/></svg>')}`;
function Glass({ on }: { on: boolean }) {
  const r = useRef<HTMLDivElement>(null); const [lens] = useState(() => 'chrome' in window && !/iPhone|iPad/.test(navigator.userAgent));
  useEffect(() => {
    if (!on) return;
    const c = document.createElement('canvas'); c.width = 24; c.height = 2; const g = c.getContext('2d', { willReadFrequently: true });
    const tint = () => { // tint adaptif: ambil sampel kecil strip atas wallpaper tiap 1,5 detik
      const v = document.querySelector<HTMLVideoElement>('.wall video'); if (!g || !v || v.readyState < 2 || document.hidden || document.querySelector('.app[data-rolling], .gmesh, [data-sweep]')) return; // jangan membaca video di tengah gerakan
      try { g.drawImage(v, 0, 0, v.videoWidth, v.videoHeight * 0.05, 0, 0, 24, 2); const d = g.getImageData(0, 0, 24, 2).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; r.current?.style.setProperty('--dim', Math.min(0.35, Math.max(0.1, (s / 48 / 255 - 0.12) * 1.15)).toFixed(3)); } catch { /* biarkan nilai bawaan */ }
    };
    const a = setTimeout(tint, 400), b = setInterval(tint, 1500); return () => { clearTimeout(a); clearInterval(b); };
  }, [on]);
  return <><svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><filter id="bar-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feImage href={LENS} x="0" y="0" width="4000" height="33" preserveAspectRatio="none" result="m" /><feDisplacementMap in="SourceGraphic" in2="m" scale="26" xChannelSelector="R" yChannelSelector="G" /></filter></svg><div className="glass" ref={r} data-lens={lens} aria-hidden="true" /></>;
}

interface Item { label: string; run?: () => void; hint?: string; off?: boolean; sep?: boolean }
export interface MenuApi { wins: Win[]; open: (a: AppId) => void; close: () => void; min: () => void; restore: () => void; home: () => void; focusSearch: () => void; peekFirst: () => void; flash: (s: string) => void }
type Pop = string | null;

export function MenuBar({ api, on }: { api: MenuApi; on: boolean }) {
  const { t, dark, setDark, motion, setMotion, lang } = useApp(); const { date, time } = useClock(lang);
  const [pop, setPop] = useState<Pop>(null); const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pop) return;
    const off = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setPop(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setPop(null); bar.current?.querySelector<HTMLElement>(`[data-pop="${pop}"]`)?.focus(); } };
    addEventListener('pointerdown', off); addEventListener('keydown', esc, true); return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', esc, true); };
  }, [pop]);
  const front = topWin(api.wins), any = !!front;
  const copy = () => { navigator.clipboard?.writeText(location.href).then(() => api.flash(t.copied)).catch(() => api.flash(location.href)); };
  const M: Record<string, Item[]> = {
    sys: [{ label: t.aboutFajar, run: () => api.open('about') }, { label: '', sep: true }, { label: t.backHome, run: api.home }],
    finder: [{ label: t.aboutFajar, run: () => api.open('about') }, { label: t.openWork, run: () => api.open('work') }],
    file: [{ label: t.openWork, run: () => api.open('work') }, { label: t.openProject, run: api.peekFirst }, { label: t.openCv, run: () => api.open('cv') }],
    edit: [{ label: t.copyLink, run: copy }, { label: t.find, run: api.focusSearch, hint: '/' }],
    view: [{ label: t.dark, run: () => setDark(!dark), hint: dark ? '✓' : '' }, { label: t.motion, run: () => setMotion(!motion), hint: motion ? '✓' : '' }, { label: '', sep: true }, { label: t.replay, run: replay, off: !motion }],
    go: [{ label: t.about, run: () => api.open('about') }, { label: t.work, run: () => api.open('work') }, { label: t.chat, run: () => api.open('chat') }, { label: t.certificates, run: () => api.open('certificates') }],
    window: [{ label: t.minimize, run: api.min, off: !any }, { label: t.restore, run: api.restore, off: !api.wins.some((w) => w.min) }, { label: t.closeWin, run: api.close, off: !any, hint: 'Esc' }],
    help: t.shortcuts.map((label) => ({ label, off: true })),
  };
  const Menu = ({ k, children, cls = '' }: { k: string; children: ReactNode; cls?: string }) => (
    <div className={`mb ${cls}`}>
      <button type="button" data-pop={k} aria-haspopup="menu" aria-expanded={pop === k} title={k === 'sys' ? t.aboutFajar : undefined} aria-label={k === 'sys' ? t.aboutFajar : undefined} onClick={() => setPop(pop === k ? null : k)} onPointerEnter={(e) => { if (pop && e.pointerType === 'mouse') setPop(k); }}>{children}</button>
      {pop === k && <div className="menu" role="menu" onKeyDown={(e) => {
        const b = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], i = b.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
      }}>{M[k].map((it, i) => it.sep ? <hr key={i} /> : <button key={i} type="button" role="menuitem" disabled={it.off} onClick={() => { setPop(null); it.run?.(); }}><span>{it.label}</span><kbd>{it.hint}</kbd></button>)}</div>}
    </div>);
  return (
    <div className="menubar" ref={bar} inert={!on} role="navigation" aria-label={t.menuBar}>
      <Glass on={on} />
      <div className="mbl">{Menu({ k: 'sys', children: <Mark /> })}{Menu({ k: 'finder', children: <strong>Finder</strong> })}
        {(['file', 'edit', 'view', 'go', 'window', 'help'] as const).map((k) => <div key={k} style={{ display: 'contents' }}>{Menu({ k, children: t.menus[k], cls: 'opt' })}</div>)}</div>
      <div className="mbr"><span className="deco" title={t.statusDemo}><Wifi /></span><span className="deco bat" title={t.statusDemo}><Battery /></span>
        <button type="button" aria-label={t.find} onClick={() => { setPop(null); api.focusSearch(); }}><Find /></button>
        <div className="mb r"><button type="button" data-pop="np" aria-expanded={pop === 'np'} aria-label={t.nowPlaying} onClick={() => setPop(pop === 'np' ? null : 'np')}><PlayRing /></button>{pop === 'np' && <NowPop open={() => { setPop(null); api.open('music'); }} />}</div>
        <div className="mb r"><button type="button" data-pop="cc" aria-expanded={pop === 'cc'} aria-label={t.controls} onClick={() => setPop(pop === 'cc' ? null : 'cc')}><Sliders /></button>{pop === 'cc' && <Controls />}</div>
        <time>{date}&nbsp; {time}</time></div>
    </div>
  );
}
function NowPop({ open }: { open: () => void }) { const { t } = useApp(), m = useNow(), on = m.on || m.load; return <div className="pop np" role="dialog" aria-label={t.nowPlaying}><button type="button" className="npo" aria-label={t.mu.open} onClick={open}><Disc small t={m.track} spin={m.on} /></button><div><strong>{m.track.title}</strong><small>{m.track.artist}</small><span className="bar"><i style={{ width: `${m.dur ? (m.t / m.dur) * 100 : 0}%` }} /></span></div><button type="button" className="round" aria-label={on ? t.pause : t.play} onClick={player.toggle}>{on ? <Pause /> : <Play />}</button></div>; }
export function Controls() {
  const { t, dark, setDark, lang, setLang, motion, setMotion } = useApp(), m = useNow();
  return <div className="pop cc" role="dialog" aria-label={t.controls}>
    <button type="button" role="switch" aria-checked={dark} onClick={() => setDark(!dark)}><span>{t.dark}</span><i className="sw" /></button>
    <button type="button" role="switch" aria-checked={motion} onClick={() => setMotion(!motion)}><span>{t.motion}</span><i className="sw" /></button>
    <div className="row"><span>{t.language}</span><LangSeg lang={lang} setLang={setLang} label={t.language} /></div>
    <label><span>{t.volume}</span><input id="cc-volume" type="range" min="0" max="1" step=".05" value={m.mute ? 0 : m.vol} onChange={(e) => player.volume(+e.target.value)} /></label>
    <button type="button" className="rep" disabled={!motion} onClick={replay}><span>{t.replay}</span></button></div>;
}
const LangSeg = ({ lang, setLang, label }: { lang: string; setLang: (l: 'id' | 'en') => void; label: string }) => <span className="seg" role="group" aria-label={label}>{(['id', 'en'] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</span>;

export function Nav({ scene, off, front, open, home }: { scene: Scene; off: boolean; front?: AppId; open: (a: AppId) => void; home: () => void }) {
  const { t, lang, setLang, dark, setDark } = useApp(); const { date, time } = useClock(lang); const [cc, setCc] = useState(false);
  const items = [['about', t.about, Person], ['work', t.work, FolderO], ['chat', t.chat, Bubble]] as const;
  return (
    <header className="nav" inert={off}>
      <button type="button" className="me" onClick={home} aria-label={t.home}><img src={asset('memoji-poster.webp')} alt="" width="520" height="520" /><span>Fajar</span></button>
      <nav aria-label="Menu"><div className="cap">{items.map(([id, label, I]) => <button key={id} type="button" aria-label={label} aria-current={(id === 'about' ? scene === 'about' : scene === 'desktop' && front === id) ? 'page' : undefined} onClick={() => open(id)}><span className="ic"><I /></span><span className="lb">{label}</span></button>)}</div>
        <MiniPlayer off={off} openMusic={() => open('music')} /></nav>
      <div className="tools"><time className="clock">{date}&nbsp; {time}</time><button type="button" className="sun" data-dark={dark} aria-label={t.dark} aria-pressed={dark} onClick={() => setDark(!dark)}><i /></button><LangSeg lang={lang} setLang={setLang} label={t.language} /></div>
      <div className="mini"><button type="button" aria-label={t.controls} aria-expanded={cc} onClick={() => setCc(!cc)}><Sliders /></button>{cc && <Controls />}</div>
    </header>
  );
}

const Tile = () => <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="10" width="58" height="44" rx="8" fill="#fff" /><path d="M3 18a8 8 0 0 1 8-8h42a8 8 0 0 1 8 8v3H3z" fill="#e4e7ee" /><circle cx="11" cy="15.500" r="2" fill="#ff5f57" /><circle cx="17" cy="15.500" r="2" fill="#febc2e" /><circle cx="23" cy="15.500" r="2" fill="#28c840" /><rect x="9" y="27" width="15" height="21" rx="3" fill="#cfd8e6" /><rect x="29" y="27" width="26" height="15" rx="3" fill="#9fc3ea" /><path d="M29 47h18" stroke="#cfd8e6" strokeWidth="3" strokeLinecap="round" /></svg>;
export function Dock({ wins, going, open, on, names }: { wins: Win[]; going: AppId[]; open: (a: AppId) => void; on: boolean; names: Record<AppId, string> }) {
  const { motion } = useApp(); const ref = useRef<HTMLDivElement>(null); const [boing, setBoing] = useState<AppId | null>(null);
  const mag = (x: number | null) => {
    const el = [...(ref.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const c = el.map((e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; });
    el.forEach((e, i) => e.style.setProperty('--m', x === null || !motion || prefersReduced() ? '1' : (1 + 0.42 * Math.exp(-(((x - c[i]) / 72) ** 2))).toFixed(3)));
  };
  return (
    <div className="dockwrap" inert={!on}><div className="dock" ref={ref} role="navigation" aria-label="Dock" onPointerMove={(e) => e.pointerType === 'mouse' && mag(e.clientX)} onPointerLeave={() => mag(null)}>
      {DOCK.map((id) => { const I = APP[id]; const has = wins.some((w) => w.id === id); return <div key={id} style={{ display: 'contents' }}>{id === 'cv' && <hr />}
        <button type="button" data-app={id} data-boing={boing === id} aria-label={names[id]} onAnimationEnd={() => setBoing(null)} onClick={() => { if (!has) setBoing(id); open(id); }}><span className="tip">{names[id]}</span><span className="ai"><I /></span>{has && <i className="dotr" />}</button></div>; })}
      {/* jendela tanpa ikon sendiri disimpan sebagai ubin sementara, seperti macOS */}
      {wins.filter((w) => (w.min || going.includes(w.id)) && !DOCK.includes(w.id)).map((w) => <button key={w.id} type="button" className="dtile" data-tile={w.id} aria-label={names[w.id]} onClick={() => open(w.id)}><span className="tip">{names[w.id]}</span><span className="ai"><Tile /></span><i className="dotr" /></button>)}
    </div></div>
  );
}
/** Label "you/kamu" menempel pada kursor tanpa jeda. */
export function CursorLabel() {
  const { t } = useApp(); const r = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const mv = (e: PointerEvent) => { const el = r.current; if (!el || e.pointerType !== 'mouse') return; el.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 24}px)`; el.style.opacity = '1'; };
    const out = () => { if (r.current) r.current.style.opacity = '0'; };
    addEventListener('pointermove', mv, { passive: true }); document.documentElement.addEventListener('mouseleave', out);
    return () => { removeEventListener('pointermove', mv); document.documentElement.removeEventListener('mouseleave', out); };
  }, []);
  return <span ref={r} className="you" aria-hidden="true">{t.tagLabel}</span>;
}
