import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { asset } from '../lib/asset';
import { prefersReduced, useApp } from '../lib/ctx';
import type { Project } from '../lib/finder';
import { beats, pace, typing, type Item, type Section, type ShotRef } from '../lib/talk';
import casesJson from '../content/cases.json';
import { CAT, FolderO, Pause, Play, X } from './icons';
import { Thumb } from './art';
import { Shot, SHOTS, tall } from './shots';

export const CASES = casesJson as unknown as Record<string, Section[]>;
const Dots = () => <span className="dots" aria-hidden="true"><i /><i /><i /></span>;

/** Rekaman tanpa suara. Berputar hanya saat terlihat, dan berhenti saat gerakan dikurangi. */
function Clip({ src, name }: { src: string; name: string }) {
  const { t, motion } = useApp(), v = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false), held = useRef(false);
  useEffect(() => { const e = v.current!, calm = !motion || prefersReduced(), o = new IntersectionObserver(([x]) => { if (x.isIntersecting && !calm && !held.current) e.play().catch(() => {}); else if (!x.isIntersecting) e.pause(); }, { threshold: 0.55 }); o.observe(e); return () => o.disconnect(); }, [motion]);
  return <button type="button" className="clip" aria-pressed={on} aria-label={`${t.video}: ${name}`} onClick={() => { const e = v.current!; held.current = !e.paused; if (e.paused) e.play().catch(() => {}); else e.pause(); }}><video ref={v} src={asset(src)} poster={asset('nexora-dashboard.webp')} muted loop playsInline preload="none" width="1280" height="720" onPlay={() => setOn(true)} onPause={() => setOn(false)} /><i>{on ? <Pause /> : <Play />}</i></button>;
}
function Body({ it, p, zoom }: { it: Item; p: Project; zoom: (s: ShotRef, el: HTMLElement) => void }) {
  const { t, lang } = useApp();
  if (it.text) return <p className="bub">{it.text[lang]}</p>;
  if (it.list) return <div className="bub"><ul>{it.list.map((x) => <li key={x.en}>{x[lang]}</li>)}</ul></div>;
  if (it.stack) return <div className="bub stk"><small>{t.stack}</small><span className="chips">{p.stack.map((x) => <span key={x}>{x}</span>)}</span></div>;
  if (it.video) return <figure className="shots" data-n="1"><Clip src={it.video.src} name={it.video.caption[lang]} /><figcaption>{it.video.caption[lang]}<span>{p.title}</span></figcaption></figure>;
  if (it.shots) return <div className="shots" data-n={it.shots.length} data-tall={tall(it.shots[0].id)}>{it.shots.map((s) => <figure key={s.id}><button type="button" data-shot={s.id} aria-label={`${t.openShot}: ${s.caption[lang]}`} onClick={(e) => zoom(s, e.currentTarget)}><Shot id={s.id} alt={s.caption[lang]} /></button><figcaption>{s.caption[lang]}<span>{t.shotKind[SHOTS[s.id].kind]}</span></figcaption></figure>)}</div>;
  return <div className="bub lnk">{p.links.map((l, i) => { const name = l.type === 'demo' ? t.live : l.label ? `${t.repo} (${l.label[lang]})` : t.repo; return l.url ? <a key={i} href={l.url} target="_blank" rel="noreferrer noopener">{name}</a> : <span key={i} className="off">{name}<small>{l.note?.[lang] ?? t.none}</small></span>; })}</div>;
}

/** Studi kasus sebagai percakapan. Semua isi sudah menempati ruangnya sejak awal, jadi balasan yang muncul tidak menggeser gulungan. */
export function Case({ p, back, zoom }: { p: Project; back: () => void; zoom: (s: ShotRef, el: HTMLElement) => void }) {
  const { t, lang, motion } = useApp(); const calm = !motion || prefersReduced(), box = useRef<HTMLDivElement>(null);
  const talk = CASES[p.id], queue = useMemo(() => beats(talk), [talk]); const [n, setN] = useState(calm ? queue.length : 0), [busy, setBusy] = useState(false);
  const I = CAT[p.category], shown = calm ? queue.length : n, at = (s: number, i: number) => queue.findIndex((b) => b.s === s && (i < 0 ? b.q : !b.q && b.i === i));
  useEffect(() => {
    if (calm || n >= queue.length) return; const root = box.current!, el = root.querySelector<HTMLElement>(`[data-beat="${n}"]`)!, b = queue[n]; let id: ReturnType<typeof setTimeout> | undefined, off = false;
    const step = () => { if (!off) { setBusy(false); setN(n + 1); } };
    const look = () => { // mulai saat balasan berikutnya masuk layar; yang sudah terlewat langsung tampil
      if (id || off) return; const v = scroller(root), r = el.getBoundingClientRect(); if (r.height === 0 || r.top > v.bottom - 70) return;
      if (r.bottom < v.top + 40) { id = setTimeout(step, 0); return; }
      const wait = [...root.querySelectorAll<HTMLElement>('.msg')].slice(n).filter((m) => m.getBoundingClientRect().top < v.bottom - 70).length, k = pace(wait); // gulungan cepat: balasan mengejar, layar tidak dibiarkan kosong
      if (b.q) id = setTimeout(step, (n ? 420 : 260) * k); else { setBusy(true); id = setTimeout(step, typing(talk[b.s].items[b.i], b.i === 0) * k); }
    };
    const w = setInterval(look, 120); look(); return () => { off = true; clearInterval(w); clearTimeout(id); };
  }, [n, calm, queue, talk]);
  const st = (k: number) => (k < shown ? 'on' : k === n && busy && !queue[k].q ? 'typing' : 'off');
  return (
    <article className="case" ref={box} aria-label={p.title} data-case={p.id} tabIndex={-1}>
      <div className="cbar"><button type="button" className="cback" onClick={back} aria-label={t.backWork}><FolderO /><span>{t.work}</span></button><span className="ctab"><b>{p.title}</b><button type="button" onClick={back} aria-label={`${t.close} ${p.title}`}><X /></button></span></div>
      <div className="cscroll" tabIndex={0} role="group" aria-label={t.caseChat}>
        <div className="chero"><Thumb id={p.id} title={p.title} big /></div>
        <div className="ccol">
          <header className="chead"><h2>{p.title}</h2><p>{p.description[lang]}</p><span className="chips"><span>{I()}{t.cats[p.category as 'Web']}</span><span className="tag">{p.status[lang]}</span></span></header>
          {talk.map((s, k) => <section key={s.key} className="talk" data-sec={s.key}>
            <div className="msg me2" data-beat={at(k, -1)} data-st={st(at(k, -1))}><h3 className="bub"><span className="sr">{t.visitor}: </span>{s.q[lang]}</h3></div>
            {s.items.map((it, i) => { const b = at(k, i), last = i === s.items.length - 1; return <div key={i} className="msg" data-beat={b} data-st={st(b)} data-last={last} style={{ '--k': i } as CSSProperties}><img className="cav" src={asset('memoji-poster.webp')} alt="" width="34" height="34" /><Dots /><Body it={it} p={p} zoom={zoom} /></div>; })}
          </section>)}
        </div>
        <p className="sr" role="status">{busy ? t.typing : ''}</p>
      </div>
    </article>
  );
}
/** Di desktop yang menggulung adalah isi jendela, di ponsel seluruh lembar. Keduanya elemen yang sama. */
const scroller = (root: HTMLElement) => root.querySelector('.cscroll')!.getBoundingClientRect();
