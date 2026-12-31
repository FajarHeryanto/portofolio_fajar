import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../lib/ctx';
import { period, STEPS, x, Y0, Y1 } from '../../lib/life';
import { ChevL, ChevR } from '../icons';

export function Experience() {
  const { t, lang } = useApp(), [i, setI] = useState(() => STEPS.findIndex((s) => s.id === 'gunadarma')), cur = STEPS[i], line = useRef<HTMLDivElement>(null), go = (n: number) => setI(Math.max(0, Math.min(STEPS.length - 1, n)));
  useEffect(() => { const l = line.current, e = l?.querySelector<HTMLElement>('[aria-current=true]'); if (l && e) l.scrollTo({ left: e.offsetLeft - l.clientWidth / 2 + 60, behavior: 'smooth' }); }, [i]);
  const key = (e: React.KeyboardEvent) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(i + d); line.current?.querySelectorAll<HTMLElement>('.exs')[Math.max(0, Math.min(STEPS.length - 1, i + d))]?.focus(); } };
  return <div className="exw"><header><h2>{t.ex.title}</h2><div><button type="button" className="round" aria-label={t.ex.prev} disabled={i === 0} onClick={() => go(i - 1)}><ChevL /></button><button type="button" className="round" aria-label={t.ex.next} disabled={i === STEPS.length - 1} onClick={() => go(i + 1)}><ChevR /></button></div></header>
    <div className="exl" ref={line} onKeyDown={key}><div className="exr" role="group" aria-label={t.ex.line}>
      {Array.from({ length: Y1 - Y0 }, (_, k) => <span key={k} className="exy" style={{ left: `${x(Y0 + k)}%` }}>{Y0 + k}</span>)}<i className="ext" aria-hidden="true" />
      {STEPS.map((s, k) => { const a = Math.max(0, x(s.from ?? s.to - 0.04)), b = x(s.from ? s.to : s.to + 0.04); return <button key={s.id} type="button" className="exs" data-kind={s.kind} data-step={s.id} aria-current={k === i} tabIndex={k === i ? 0 : -1} style={{ left: `${a}%`, width: `${Math.max(1.2, b - a)}%`, '--row': k } as React.CSSProperties} onClick={() => go(k)}><i /><span><strong>{s.role[lang]}</strong><small>{s.at[lang]}</small></span></button>; })}
    </div></div>
    <article className="exd" key={cur.id} aria-live="polite"><p className="exk" data-kind={cur.kind}>{t.ex.kinds[cur.kind]}</p><h3>{cur.role[lang]}</h3><p className="exo">{cur.at[lang]}</p><p className="exp2">{period(cur, lang, t)}</p>{!!cur.points.length && <ul>{cur.points.map((p) => <li key={p.en}>{p[lang]}</li>)}</ul>}</article>
  </div>;
}
