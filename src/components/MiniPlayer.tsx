import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useApp } from '../lib/ctx';
import { clock, player, useNow } from '../lib/player';
import { Disc } from './art';
import { Expand, Loop, Next, Pause, Play, Prev } from './icons';

const EDGE = 12, GAP = 10;
/** Tombol Music lain boleh ditekan tanpa menutup panel, supaya keduanya terlihat berubah bersama. Selain itu, klik di mana pun di luar panel menutupnya. */
const PEER = '.mbar, .mstage .cd, .wg.np .round, .pop.np .round';

/** Pil musik di bilah atas dan kartu pemutar di bawahnya. Tidak punya suara sendiri: semua angka dan tombolnya milik `player`, sama seperti jendela Music dan widget. */
export function MiniPlayer({ off, openMusic }: { off: boolean; openMusic: () => void }) {
  const { t, motion } = useApp(), m = useNow(), k = m.track, on = m.on || m.load, [st, setSt] = useState<'shut' | 'open' | 'bye'>('shut');
  const pill = useRef<HTMLButtonElement>(null), card = useRef<HTMLDivElement>(null), main = useRef<HTMLButtonElement>(null);
  const shut = useCallback((back = false) => { setSt((s) => (s === 'open' ? 'bye' : s)); if (back) pill.current?.focus({ preventScroll: true }); }, []);
  /** Tepat di bawah pil, digeser secukupnya supaya tidak pernah keluar layar. Titik asal gerakannya selalu tengah pil. */
  const place = useCallback(() => {
    const p = pill.current?.getBoundingClientRect(), c = card.current; if (!p || !c) return;
    const w = c.offsetWidth, h = c.offsetHeight, x = p.left + p.width / 2, left = Math.max(EDGE, Math.min(x - w / 2, innerWidth - w - EDGE)), top = Math.max(EDGE, Math.min(p.bottom + GAP, innerHeight - h - EDGE));
    c.style.left = `${left}px`; c.style.top = `${top}px`; c.style.setProperty('--ox', `${x - left}px`);
  }, []);
  useLayoutEffect(() => { if (st !== 'open') return; place(); main.current?.focus({ preventScroll: true }); player.cue(); const r = new ResizeObserver(place); r.observe(pill.current!.parentElement!); addEventListener('resize', place); return () => { r.disconnect(); removeEventListener('resize', place); }; }, [st, place]);
  useEffect(() => {
    if (st !== 'open') return;
    const away = (e: PointerEvent) => { const n = e.target as Element; if (!card.current?.contains(n) && !pill.current?.contains(n) && !n.closest?.(PEER)) shut(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(true); } };
    document.addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true); return () => { document.removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); };
  }, [st, shut]);
  useEffect(() => { if (st !== 'bye') return; const id = setTimeout(() => setSt('shut'), motion ? 190 : 0); return () => clearTimeout(id); }, [st, motion]);
  useEffect(() => { if (off) setSt('shut'); }, [off]);
  const pct = m.dur ? (m.t / m.dur) * 100 : 0;
  return <>
    <button ref={pill} type="button" className="now" aria-label={`${t.nowPlaying}: ${k.title}, ${k.artist}`} aria-haspopup="dialog" aria-expanded={st === 'open'} onClick={() => (st === 'open' ? shut() : setSt('open'))}><Disc small t={k} spin={m.on} /><span className="eq" data-on={m.on}><i /><i /><i /><i /><i /></span></button>
    {st !== 'shut' && <div ref={card} className="mcard" data-state={st} role="dialog" aria-label={t.nowPlaying} inert={st === 'bye'}>
      <div className="mch"><Disc small t={k} spin={m.on} /><div className="mct"><strong>{k.title}</strong>{m.err ? <span role="alert" className="mce">{__FULL__.titles ? t.mu.none : t.mu.error}</span> : <span>{k.artist}</span>}</div><button type="button" className="mb2 mcx" aria-label={t.mu.open} title={t.mu.open} onClick={openMusic}><Expand /></button></div>
      <div className="mcp"><span className="mtime">{clock(m.t)}</span><input id="mini-seek" type="range" className="mrange" min="0" max={m.dur || 1} step="0.1" value={Math.min(m.t, m.dur || 1)} disabled={!m.dur} aria-label={t.mu.seek} aria-valuetext={`${clock(m.t)} / ${clock(m.dur)}`} style={{ '--p': `${pct}%` } as CSSProperties} onChange={(e) => player.seek(+e.target.value)} /><span className="mtime" data-dur>{m.dur ? clock(m.dur) : '–:––'}</span></div>
      <div className="mcb"><button type="button" className="mb2" aria-label={t.mu.prev} onClick={player.prev}><Prev /></button><button ref={main} type="button" className="mb2 mcplay" aria-label={on ? t.pause : t.play} onClick={player.toggle}>{m.load ? <i className="mload" title={t.mu.loading} /> : m.on ? <Pause /> : <Play />}</button><button type="button" className="mb2" aria-label={t.mu.next} onClick={player.next}><Next /></button>
        <button type="button" className="mb2 mcr" aria-label={t.mu.repeat[m.repeat]} data-mode={m.repeat} aria-pressed={m.repeat !== 'off'} onClick={player.repeat}><Loop one={m.repeat === 'one'} /></button></div>
      {__FULL__.titles && <p className="mca"><a href={k.link} target="_blank" rel="noopener noreferrer">{t.mu.apple}</a><span>{t.mu.clip}</span></p>}
    </div>}
  </>;
}
