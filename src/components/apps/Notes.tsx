import { useMemo, useRef, useState } from 'react';
import { useApp } from '../../lib/ctx';
import type { Project } from '../../lib/finder';
import { builtIn, findNotes, brief, load, store, titled, TONES, type Mine, type Note } from '../../lib/notes';
import { Bin, ChevL, Find, Plus, X } from '../icons';

export function Notes({ projects, certs, openCase }: { projects: Project[]; certs: { id: string; title: string }[]; openCase: (p: Project) => void }) {
  const { t, lang } = useApp(), [mine, put] = useState<Mine[]>(load), setMine = (m: Mine[]) => { store(m); put(m); }, [sel, setSel] = useState('about'), [q, setQ] = useState(''), [open, setOpen] = useState(false), list = useRef<HTMLDivElement>(null), text = useRef<HTMLTextAreaElement>(null);
  const all = useMemo<Note[]>(() => [...mine.map((m) => ({ id: m.id, title: titled(m.body, t.no.fresh), tone: m.tone, body: m.body, own: true })), ...builtIn(t, lang, projects, certs)], [mine, t, lang, projects, certs]);
  const found = findNotes(all, q), cur = found.find((n) => n.id === sel) ?? found[0];
  const add = () => { const id = `n${Date.now()}`; setQ(''); setMine([{ id, body: '', tone: TONES[mine.length % 4] }, ...mine]); setSel(id); setOpen(true); setTimeout(() => text.current?.focus(), 30); };
  const drop = (id: string) => { setMine(mine.filter((m) => m.id !== id)); setSel('about'); setOpen(false); setTimeout(() => list.current?.querySelector<HTMLElement>('[aria-current=true]')?.focus(), 30); };
  const key = (e: React.KeyboardEvent) => { const i = found.findIndex((n) => n.id === cur?.id), j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: found.length - 1 }[e.key]; if (j === undefined) return; e.preventDefault(); const n = found[Math.max(0, Math.min(found.length - 1, j))]; if (n) { setSel(n.id); list.current?.querySelector<HTMLElement>(`[data-note="${n.id}"]`)?.focus(); } };
  return <div className="nts" data-open={open}>
    <aside><header><h2>{t.no.list}</h2><button type="button" className="nadd" aria-label={t.no.add} onClick={add}><Plus /></button></header>
      <label className="search"><Find /><input id="note-search" type="search" autoComplete="off" placeholder={t.search} aria-label={t.no.find} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); list.current?.querySelector<HTMLElement>('button')?.focus(); } }} />{q && <button type="button" aria-label={t.clear} onClick={() => setQ('')}><X /></button>}</label>
      <div className="nlist" ref={list} role="group" aria-label={t.no.list} onKeyDown={key}>{found.map((n) => <button key={n.id} type="button" data-note={n.id} data-tone={n.tone} aria-current={n.id === cur?.id} tabIndex={n.id === cur?.id ? 0 : -1} onClick={() => { setSel(n.id); setOpen(true); }}><i /><span><strong>{n.title}</strong><small>{brief(n) || t.no.write}</small></span></button>)}
        {!found.length && <div className="empty" role="status"><Find /><strong>{t.no.none}</strong><span>{t.no.noneHint}</span></div>}</div></aside>
    {cur && <article className="npage" data-tone={cur.tone} key={cur.id} aria-label={cur.title} tabIndex={0}><button type="button" className="nback" onClick={() => setOpen(false)}><ChevL />{t.no.list}</button>
      {cur.own ? <><textarea ref={text} id="note-body" aria-label={t.no.mine} placeholder={t.no.write} value={cur.body} maxLength={4000} onChange={(e) => setMine(mine.map((m) => (m.id === cur.id ? { ...m, body: e.target.value } : m)))} /><footer><span>{t.no.kept}</span><button type="button" onClick={() => drop(cur.id)}><Bin />{t.no.del}</button></footer></>
        : <><h2>{cur.title}</h2>{cur.blocks!.map((b, i) => <section key={i}>{b.h && <h3>{b.h}</h3>}{b.p && <p>{b.p}</p>}{b.list && <ul>{b.list.map((l) => <li key={l.text}>{l.project ? <button type="button" onClick={() => openCase(projects.find((p) => p.id === l.project)!)}>{l.text}</button> : l.href ? <a href={l.href} {...(l.href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>{l.text}</a> : <span>{l.text}</span>}{l.sub && <small>{l.sub}</small>}</li>)}</ul>}</section>)}</>}
    </article>}
  </div>;
}
