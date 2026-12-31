import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset } from '../../lib/asset';
import { prefersReduced, useApp } from '../../lib/ctx';
import type { Project } from '../../lib/finder';
import { focus } from '../../lib/life';
import { reach, REACHES } from '../../lib/contact';
import type { AppId } from '../../lib/wm';
import profile from '../../content/profile.json';
import { Thumb } from '../art';
import { Cam, Case2, Code, Mail } from '../icons';

export type Topic = 'about' | 'projects' | 'skills' | 'contact';
const TOPICS: Topic[] = ['about', 'projects', 'skills', 'contact'];
type Line = { me: true; k: Topic } | { me?: false; k: Topic | 'start' | 'more' | 'all'; n: number };
/** Isi tiap topik dalam jumlah gelembung. Dipakai untuk urutan muncul dan untuk tes. */
export const SIZE: Record<Topic | 'start' | 'more' | 'all', number> = { start: 2, about: 3, projects: 2, skills: 2, contact: 2, more: 1, all: 1 };
export const script = (done: Topic[]): Line[] => { const say = (k: Topic | 'start' | 'more' | 'all'): Line[] => Array.from({ length: SIZE[k] }, (_, n) => ({ k, n })); return [...say('start'), ...done.flatMap((k, i): Line[] => [{ me: true, k }, ...say(k), ...say(i === TOPICS.length - 1 ? 'all' : 'more')])]; };
let kept: Topic[] = [], read = 0; // percakapan tetap ada saat jendelanya ditutup, hilang saat halaman dimuat ulang
const REACH = [['linkedin', 'LinkedIn', Case2, 'linkedin.com', 'a'], ['github', 'GitHub', Code, 'github.com', 'b'], ['instagram', 'Instagram', Cam, 'instagram.com', 'c'], ['email', 'Email', Mail, '', 'd']] as const;
export function LinkCards() { return <div className="lcs">{REACH.filter(([k]) => reach(k) && REACHES.some((r) => r.id === k)).map(([k, name, I, host, tone]) => <a key={k} className="lc" href={reach(k)} {...(k === 'email' ? {} : { target: '_blank', rel: 'noreferrer noopener' })} data-link={k}><span className={`lcp lc-${tone}`}><img src={asset('portrait-transparan.webp')} alt="" width="64" height="64" /><i><I /></i></span><strong>{name}</strong><small>{REACHES.find((r) => r.id === k)!.handle}</small><em>{host || 'mailto'}</em></a>)}</div>; }

export function Messages({ projects, openCase, open }: { projects: Project[]; openCase: (p: Project) => void; open: (a: AppId) => void }) {
  const { t, lang, motion } = useApp(), calm = !motion || prefersReduced(), [done, setDone] = useState(kept), lines = script(done), [n, setN] = useState(Math.min(read, lines.length)), end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const shown = calm ? lines.length : n, next = lines[shown], busy = !!next && !next.me;
  useEffect(() => { kept = done; read = calm ? lines.length : n; });
  useEffect(() => { if (calm || n >= lines.length) return; const l = lines[n], id = setTimeout(() => setN(n + 1), l.me ? 120 : l.n || l.k === 'more' || l.k === 'all' ? 820 : 640); return () => clearTimeout(id); }, [n, calm, lines]);
  useEffect(() => { const b = box.current; b?.scrollTo({ top: b.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); }, [shown, busy, done, calm]);
  const say = (l: Line): ReactNode => { if (l.me) return t.me.topics[l.k]; const { k, n: i } = l;
    if (k === 'start') return t.me.start[i]; if (k === 'more') return t.me.more; if (k === 'all') return t.me.all;
    if (k === 'about') return i === 0 ? `${profile.headline[lang]}.` : i === 1 ? <>{t.me.focus}: {focus(lang)}. {profile.about[lang]}</> : <button type="button" className="mgo" onClick={() => open('about')}>{t.me.openAbout}</button>;
    if (k === 'projects') return i === 0 ? `${t.me.count[0]} ${projects.length} ${t.me.count[1]}` : <div className="mps">{projects.filter((p) => p.featured).slice(0, 5).map((p) => <button key={p.id} type="button" data-case={p.id} onClick={() => openCase(p)}><Thumb id={p.id} title="" /><span><strong>{p.title}</strong><small>{p.description[lang]}</small></span></button>)}<button type="button" className="mgo" onClick={() => open('work')}>{t.me.openWork}</button></div>;
    if (k === 'skills') return i === 0 ? t.me.skillsIn : <dl className="msk">{profile.skills.map((s) => <div key={s.id}><dt>{s.label[lang]}</dt><dd>{s.items[lang].join(', ')}</dd></div>)}</dl>;
    return i === 0 ? t.me.reach : <LinkCards />; };
  const left = TOPICS.filter((k) => !done.includes(k)), ready = shown >= lines.length;
  return <div className="mes"><header className="mesh"><img src={asset('portrait-senyum.webp')} alt="" width="76" height="76" /><strong>Fajar</strong><small>{t.scripted}</small></header>
    <div className="mesl" ref={box} role="log" aria-label={t.me.log} tabIndex={0}>
      {lines.slice(0, shown).map((l, i) => { const wide = !l.me && ((l.k === 'contact' || l.k === 'projects' || l.k === 'skills') && l.n === 1), tail = l.me || !lines[i + 1] || !!lines[i + 1].me || i === shown - 1; return <div key={i} className="mel" data-me={!!l.me} data-tail={tail} data-wide={wide}><span className="sr">{l.me ? t.visitor : 'Fajar'}: </span><div className="mbub">{say(l)}</div></div>; })}
      {busy && <div className="mel" data-tail="true" aria-hidden="true"><div className="mbub mdots"><i /><i /><i /></div></div>}<div ref={end} />
    </div>
    <footer className="mesf"><div className="mqr" role="group" aria-label={t.me.choose}>{left.map((k) => <button key={k} type="button" data-topic={k} disabled={!ready} onClick={() => setDone([...done, k])}>{t.me.topics[k]}</button>)}{!left.length && <button type="button" data-topic="again" disabled={!ready} onClick={() => { setN(0); setDone([]); }}>{t.me.again}</button>}</div><p>{t.me.note}</p></footer>
  </div>;
}
