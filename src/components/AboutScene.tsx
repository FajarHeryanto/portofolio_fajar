import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useApp } from '../lib/ctx';
import { layout, lit, pack } from '../lib/story';
import data from '../content/about.json';
import profile from '../content/profile.json';
import { certs } from './Windows';
import { Arrow } from './icons';

const G: Record<string, React.ReactNode> = {
  dev: <path d="M9 8 4.500 12 9 16M15 8l4.500 4L15 16M13.200 6.500l-2.400 11" />, sec: <path d="M12 3.500c2.400 1.900 4.700 2.600 7 2.700v5.300c0 4.400-2.900 7.400-7 9-4.100-1.600-7-4.600-7-9V6.200c2.300-.1 4.600-.8 7-2.700ZM9 12l2.200 2.200L15.300 10" />,
  sql: <path d="M5 6.500C5 4.800 8.100 3.500 12 3.500s7 1.300 7 3-3.100 3-7 3-7-1.300-7-3Zm0 0v11c0 1.700 3.100 3 7 3s7-1.300 7-3v-11M5 12c0 1.700 3.100 3 7 3s7-1.300 7-3" />, web: <path d="m14.500 5.500 4 4L8.700 19.300l-5 1 1-5zM12.500 7.500l4 4" />,
};
const Sky = ({ k }: { k: string }) => <svg viewBox="0 0 24 24" aria-hidden="true">{k !== 'rain' && <g transform={k === 'part' ? 'translate(5 -3) scale(.8)' : ''}><circle cx="12" cy="12" r="4.600" fill="#ffd60a" /><path d="M12 3v2.400M12 18.600V21M3 12h2.400M18.600 12H21M5.600 5.600l1.700 1.700M16.700 16.700l1.700 1.700M5.600 18.400l1.700-1.700M16.700 7.300l1.700-1.700" stroke="#ffd60a" strokeWidth="1.800" strokeLinecap="round" /></g>}{k !== 'sun' && <path d="M7 17.500a4 4 0 0 1-.3-8 5 5 0 0 1 9.600.8 3.600 3.600 0 0 1 .7 7.200Z" fill="#fff" />}{k === 'rain' && <path d="M8 19.500l-.7 2M12 19.500l-.7 2M16 19.500l-.7 2" stroke="#8fd0ff" strokeWidth="1.600" strokeLinecap="round" />}</svg>;
const MESS = [[-24, .1], [16, -.12], [-9, .05], [30, .16], [-20, -.1], [14, .08], [-28, .02]];

export interface AboutApi { paint: (p: number) => void }
export function AboutScene({ on, next, openCerts, api }: { on: boolean; next: () => void; openCerts: () => void; api: RefObject<AboutApi | null> }) {
  const { t, lang } = useApp(); const L = useMemo(() => layout(data.lines[lang]), [lang]);
  const root = useRef<HTMLElement>(null), bar = useRef<HTMLElement>(null), at = useRef(0);
  const [wide, setWide] = useState(false), [packed, setPacked] = useState(false), [safe, setSafe] = useState(false), [asked, setAsked] = useState(false), [done, setDone] = useState(false);
  /** Kemajuan 0 sampai 1 datang dari gulir halaman. Huruf dan keahlian mengikutinya langsung; kontrol menyala saat kalimatnya sampai di sana. */
  const paint = useCallback((p: number) => {
    const el = root.current; if (!el) return; at.current = p;
    el.querySelectorAll<HTMLElement>('.abl').forEach((e) => { const o = lit(p, +e.dataset.i!, L.n), s = o.toFixed(2); if (e.dataset.o === s) return; e.dataset.o = s; e.style.setProperty('--o', s); });
    el.querySelectorAll<HTMLElement>('.abtool').forEach((e, i) => { const s = pack(p, i, L.at.folder, L.n).toFixed(3); if (e.dataset.k !== s) { e.dataset.k = s; e.style.setProperty('--k', s); delete e.parentElement!.dataset.hand; } });
    if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    const hit = (k: string) => lit(p, L.at[k] + 1, L.n) >= 1;
    setWide(hit('weather')); setPacked(hit('folder')); setSafe(hit('toggle')); setAsked(hit('sql')); setDone(p > 0.97);
  }, [L]);
  useLayoutEffect(() => { api.current = { paint }; paint(at.current); return () => { api.current = null; }; }, [api, paint]);

  const w = data.weather, now = wide ? w.sun : w.rain, ex = profile.experience[0], ed = profile.education[0];
  const tile = (k: string) => k === 'weather' ? <button type="button" className="abt wx" data-wide={wide} onClick={() => setWide(!wide)}><span className="sr">{`${t.weather} (${t.demo}): ${now.label[lang]}, ${now.t}°`}</span><span className="wxa" aria-hidden="true"><small className="pl">{w.place[lang]}</small><b>{now.t}°</b><Sky k={wide ? 'sun' : 'rain'} /><small>{now.label[lang]} · {t.demo}</small></span><span className="wxh" aria-hidden="true">{w.hours.map(([h, k2, d]) => <span key={h}><small>{h}</small><Sky k={String(k2)} /><small>{d}°</small></span>)}</span><s /></button>
    : k === 'folder' ? <button type="button" className="abt fold" data-packed={packed} aria-expanded={!packed} aria-label={`${t.skillFolder}: ${data.skills.map((s) => `${s.label[lang]}${s.sub ? ` (${s.sub})` : ''}`).join(', ')}`} onClick={() => { const box = root.current!.querySelector<HTMLElement>('.abtools')!; box.dataset.hand = 'on'; box.querySelectorAll<HTMLElement>('.abtool').forEach((e) => { e.dataset.k = 'hand'; e.style.setProperty('--k', packed ? '0' : '1'); }); setPacked(!packed); }} />
    : k === 'toggle' ? <button type="button" className="abt tog" role="switch" aria-checked={safe} aria-label={data.toggle[lang]} onClick={() => setSafe(!safe)}><i /></button>
    : <button type="button" className="abt sql" data-asked={asked} onClick={() => setAsked(!asked)}><span className="sr">{`SQL: ${certs.length} ${t.certCount}`}</span><span className="sqa"><svg viewBox="0 0 24 24">{G.sql}</svg></span><span className="sqb" aria-hidden="true"><code>SELECT COUNT(*)</code><b>{certs.length}<small>{t.records}</small></b></span></button>;
  return (
    <section ref={root} className="abs" inert={!on} aria-label={t.aboutLabel}>
      <i className="abbar" ref={bar} aria-hidden="true" />
      <h2 className="sr">{t.aboutLabel}. {data.lines[lang].join(' ').replace(/\[\w+\] |\*/g, '')}</h2>
      <div className="abin"><div className="abtext" key={lang}>
        {L.rows.map((row, r) => <p key={r}>{row.map(({ tok, i }, c) => tok.k === 'word' ? <span key={c} className="abw" aria-hidden="true">{[...tok.text].map((ch, j) => <i key={j} className="abl" data-i={i + j} style={tok.mess ? { '--mr': `${MESS[j % 7][0]}deg`, '--my': `${MESS[j % 7][1]}em` } as React.CSSProperties : undefined}>{ch}</i>)}</span> : <span key={c} className="abk">{tile(tok.k)}</span>)}</p>)}
      </div></div>
      <Tools packed={packed} on={on} lang={lang} />
      <div className="abfoot" data-on={done}>
        <p><small>{t.education}</small><strong>{ed.program[lang]}</strong><span>{ed.institution[lang]}</span></p>
        <p><small>{t.experience}</small><strong>{ex.role[lang]}</strong><span>{ex.organization[lang]}</span></p>
        <p className="absk"><small>{t.skills}</small><strong>{profile.skills[0].items[lang].join(', ')}</strong><span>{profile.skills[1].items[lang].map((x) => x.replace('Adobe ', '')).join(', ')}</span></p>
        <button type="button" onClick={openCerts}><small>{t.certificates}</small><strong>{certs.length}</strong><span>{t.certCount}</span></button>
        <button type="button" className="abgo" onClick={next}>{t.seeWork}<Arrow /></button>
      </div>
    </section>
  );
}
/** Empat keahlian mengambang seperti stiker, lalu masuk ke folder di dalam kalimat. */
function Tools({ packed, on, lang }: { packed: boolean; on: boolean; lang: 'id' | 'en' }) {
  const box = useRef<HTMLDivElement>(null); const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { // hitung jalur ke folder dari posisi asli; lebar tile cuaca bisa masih bergerak, jadi diukur ulang setelah tenang
    const go = () => { const el = box.current, f = el?.parentElement?.querySelector<HTMLElement>('.fold'); if (!el || !f) return; const r = f.getBoundingClientRect(); el.querySelectorAll<HTMLElement>('.abtool').forEach((e, i) => { const p = el.getBoundingClientRect(), s = r.width * 0.36 / e.offsetWidth; const x = r.left - p.left + r.width * (i % 2 ? 0.7 : 0.3), y = r.top - p.top + r.height * (i > 1 ? 0.7 : 0.3); for (const [k, v] of [['--tx', `${Math.round(x - e.offsetLeft - e.offsetWidth / 2)}px`], ['--ty', `${Math.round(y - e.offsetTop - e.offsetWidth / 2)}px`], ['--ts', s.toFixed(3)]]) if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); }); };
    go(); const o = new ResizeObserver(go); box.current?.parentElement?.querySelectorAll('.abt').forEach((e) => o.observe(e)); return () => o.disconnect(); // selama tile melebar, titik tujuannya ikut diukur ulang
  });
  return <div className="abtools" ref={box} data-packed={packed} data-on={on} aria-hidden="true">{data.skills.map((s, i) => <span key={s.id} className={`abtool at${i}`}><b className={`k-${s.id}`}><svg viewBox="0 0 24 24">{G[s.id]}</svg></b><small>{s.label[lang]}</small></span>)}</div>;
}
