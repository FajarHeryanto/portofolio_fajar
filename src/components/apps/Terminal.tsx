import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../lib/ctx';
import type { Project } from '../../lib/finder';
import { COMMANDS, recall, run, type Out } from '../../lib/term';

interface Row { cmd: string; out: Out[] }
let rows0: Row[] = [], hist0: string[] = [];
export function Terminal({ projects, certs }: { projects: Project[]; certs: { title: string; issuer: string }[] }) {
  const { t, lang } = useApp(), [rows, setRows] = useState(rows0), [hist, setHist] = useState(hist0), [at, setAt] = useState(hist0.length), [v, setV] = useState(''), box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useEffect(() => { rows0 = rows; hist0 = hist; const b = box.current!; b.scrollTop = b.scrollHeight; }, [rows, hist]);
  const go = (cmd: string) => { const out = run(cmd, { t, lang, projects, certs }), h = cmd.trim() && hist.at(-1) !== cmd ? [...hist, cmd].slice(-100) : hist; setHist(h); setAt(h.length); setV(''); setRows(out === 'clear' ? [] : [...rows, { cmd, out }].slice(-200)); };
  const key = (e: React.KeyboardEvent) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key] as 1 | -1 | undefined; if (d) { e.preventDefault(); const r = recall(hist, at, d); setAt(r.at); setV(r.text); } if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setRows([]); } };
  const Prompt = () => <span className="tpr" aria-hidden="true">guest@fajar <b>~</b> %</span>;
  return <div className="trm" onClick={(e) => { if (!getSelection()?.toString() && !(e.target as HTMLElement).closest('a, button')) input.current?.focus({ preventScroll: true }); }}>
    <h2 className="ttl">Terminal</h2>
    <div className="tout" ref={box} tabIndex={0} role="log" aria-label="Terminal"><p className="tdim">{t.te.hello}</p>
      {rows.map((r, i) => <div key={i} className="trow"><p><Prompt /> {r.cmd}</p>{r.out.map((o, j) => <p key={j} className={o.tone === 'bad' ? 'tbad' : o.tone === 'dim' ? 'tdim' : 'tln'} data-two={!!o.b}><span>{o.a}</span>{o.b && (o.href ? <a href={o.href} {...(o.href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>{o.b}</a> : <span>{o.b}</span>)}</p>)}</div>)}
      <form onSubmit={(e) => { e.preventDefault(); go(v); }}><Prompt /><input ref={input} id="term-in" aria-label={t.te.input} title={t.te.hint} value={v} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={200} onChange={(e) => setV(e.target.value)} onKeyDown={key} /></form></div>
    <div className="tchips">{COMMANDS.map((c) => <button key={c} type="button" onClick={() => { go(c); input.current?.focus({ preventScroll: true }); }}>{c}</button>)}</div>
  </div>;
}
