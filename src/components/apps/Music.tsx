import { useEffect, useRef } from 'react';
import { useApp } from '../../lib/ctx';
import { clock, player, TRACKS, useNow } from '../../lib/player';
import { Disc } from '../art';
import { Loop, Next, Pause, Play, Prev, Shuffle, Sound } from '../icons';

const N = TRACKS.length;
/** Jarak terpendek mengelilingi daftar, jadi selalu ada CD di kedua sisi. */
export const ring = (i: number, cur: number, n: number) => { const d = (((i - cur) % n) + n) % n; return d > n / 2 ? d - n : d; };
export function Music() {
  const { t } = useApp(), m = useNow(), k = m.track, drag = useRef({ x: 0, on: false, moved: false }), stage = useRef<HTMLDivElement>(null);
  useEffect(() => { player.cue(); }, []);
  const pick = (i: number) => { if (drag.current.moved) return; if (i === m.i) player.toggle(); else player.select(i); };
  const key = (e: React.KeyboardEvent) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const i = (m.i + d + N) % N; player.select(i); stage.current?.querySelector<HTMLElement>(`[data-disc="${i}"]`)?.focus(); } };
  const pct = m.dur ? (m.t / m.dur) * 100 : 0, busy = m.load, tap = m.on || busy ? t.pause : t.play;
  return <div className="mus" data-on={m.on} data-load={busy}>
    <h2 className="mtitle">{t.appNames.music}</h2>
    <div className="minfo"><h3 aria-live="polite">{k.title}</h3><dl><dt>{t.mu.artist}</dt><dd>{k.artist}</dd><dt>{t.mu.album}</dt><dd>{k.album}</dd><dt>{t.mu.year}</dt><dd>{k.year}</dd></dl><p className="mtags"><span data-on={m.on}>{m.on ? t.mu.on : t.mu.off}</span>{__FULL__.titles ? <a data-mode="public" href={k.link} target="_blank" rel="noopener noreferrer" aria-label={`${t.mu.apple}: ${k.title}. ${t.mu.clip}`}>{t.mu.apple}</a> : <span data-mode={__FULL__.music && !__FULL__.licensed ? 'local' : 'public'}>{__FULL__.licensed ? t.mu.whole : __FULL__.music ? t.mu.local : t.mu.demo}</span>}</p>{m.err && <p className="merr" role="alert">{__FULL__.titles ? t.mu.none : t.mu.error}</p>}</div>
    <div className="mstage" ref={stage} role="group" aria-label={t.mu.list} onKeyDown={key}
      onPointerDown={(e) => { drag.current = { x: e.clientX, on: true, moved: false }; }} onPointerMove={(e) => { const g = drag.current, d = e.clientX - g.x; if (!g.on || Math.abs(d) < 56 || N < 2) return; g.moved = true; g.x = e.clientX; player.select((m.i + (d < 0 ? 1 : -1) + N) % N); }} onPointerUp={() => { drag.current.on = false; setTimeout(() => { drag.current.moved = false; }, 0); }} onPointerCancel={() => { drag.current.on = false; }}>
      {TRACKS.map((x, i) => { const d = ring(i, m.i, N), a = Math.abs(d); return <button key={x.id} type="button" className="cd" data-disc={i} data-cur={d === 0} aria-current={d === 0} aria-label={`${x.title}, ${x.artist}${d === 0 ? `. ${tap}` : ''}`} tabIndex={d === 0 ? 0 : -1} style={{ '--d': d, '--a': a, zIndex: 20 - a, visibility: a > 3 ? 'hidden' : undefined } as React.CSSProperties} onClick={() => pick(i)}><Disc t={x} spin={d === 0 && m.on} idle={d !== 0} /></button>; })}
    </div>
    <div className="mbar" role="group" aria-label={t.nowPlaying}>
      <button type="button" className="mb2" aria-label={t.mu.shuffle} aria-pressed={m.shuffle} onClick={player.shuffle}><Shuffle /></button>
      <button type="button" className="mb2" aria-label={t.mu.prev} onClick={player.prev}><Prev /></button>
      <button type="button" className="mb2 mplay" aria-label={tap} onClick={player.toggle}>{busy ? <i className="mload" title={t.mu.loading} /> : m.on ? <Pause /> : <Play />}</button>
      <button type="button" className="mb2" aria-label={t.mu.next} onClick={player.next}><Next /></button>
      <button type="button" className="mb2" aria-label={t.mu.repeat[m.repeat]} data-mode={m.repeat} aria-pressed={m.repeat !== 'off'} onClick={player.repeat}><Loop one={m.repeat === 'one'} /></button>
      <span className="mtime">{clock(m.t)}</span>
      <input id="mus-seek" type="range" className="mrange" min="0" max={m.dur || 1} step="0.1" value={Math.min(m.t, m.dur || 1)} aria-label={t.mu.seek} aria-valuetext={`${clock(m.t)} / ${clock(m.dur)}`} style={{ '--p': `${pct}%` } as React.CSSProperties} onChange={(e) => player.seek(+e.target.value)} />
      <span className="mtime" data-dur>{m.dur ? clock(m.dur) : '–:––'}</span>
      <span className="mvol"><button type="button" className="mb2" aria-label={m.mute ? t.mu.unmute : t.mu.mute} aria-pressed={m.mute} onClick={player.mute}><Sound off={m.mute || m.vol === 0} /></button><input id="mus-vol" type="range" className="mrange" min="0" max="1" step="0.05" value={m.mute ? 0 : m.vol} aria-label={t.volume} style={{ '--p': `${(m.mute ? 0 : m.vol) * 100}%` } as React.CSSProperties} onChange={(e) => player.volume(+e.target.value)} /></span>
    </div>
    <p className="sr" role="status">{busy ? t.mu.loading : m.on ? `${t.nowPlaying}: ${k.title}` : ''}</p>
  </div>;
}
