import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { prefersReduced, useApp } from '../lib/ctx';
import { CAT, Eye, Find, Pause, Play, X } from './icons';
import { CATEGORIES, countBy, filterProjects, step, type Category, type Project } from '../lib/finder';
import { CERT_TYPES, fmtDate } from '../lib/i18n';
import { grab, inset, roomy } from '../lib/drag';
import type { AppId, Edge, Geo, Win } from '../lib/wm';
import type { ShotRef } from '../lib/talk';
import { Shot, SHOTS } from './shots';
import { player, useNow } from '../lib/player';
import { period, STEPS } from '../lib/life';
import { asset } from '../lib/asset';
import projectsJson from '../content/projects.json';
import certsJson from '../content/certificates.json';
import profile from '../content/profile.json';
import { CityMap, Disc, Thumb } from './art';

export const projects = projectsJson as Project[];
export const certs = certsJson;
const FEATURED = ['junior-graphic-design-operator', 'building-with-claude-api', 'certified-cybersecurity-foundations', 'gemini-certified-student'];
export const sorted = [...FEATURED.map((id) => certs.find((c) => c.id === id)!), ...certs.filter((c) => !FEATURED.includes(c.id))];
/** Thumbnail diambil dari gambar sertifikat aslinya. */
const Mark = ({ c }: { c: (typeof certs)[number] }) => <img className="mono" src={asset(c.thumb)} alt="" width="28" height="28" draggable={false} fetchPriority="low" />;
const short = (s: string) => s.replace('Claude Academy: ', '').replace(' (BNSP Certified)', '').replace(' (CORE)', '');
const issuerShort = (s: string) => (s.includes('BNSP') ? 'BNSP' : s.startsWith('Google Developer') ? 'GDGoC Gunadarma' : s);

export function Lights({ w, act }: { w: Win; act: (t: 'close' | 'min' | 'max') => void }) {
  const { t } = useApp();
  return <div className="lights"><button type="button" className="lr" aria-label={t.close} onClick={() => act('close')}><svg viewBox="0 0 12 12"><path d="m3.600 3.600 4.800 4.800M8.400 3.600 3.600 8.400" /></svg></button><button type="button" className="ly" aria-label={t.minimize} onClick={() => act('min')}><svg viewBox="0 0 12 12"><path d="M3 6h6" /></svg></button><button type="button" className="lg" aria-label={w.max ? t.restore : t.fill} onClick={() => act('max')}><svg viewBox="0 0 12 12"><path d="M4 7.600V4h3.600M8 4.400V8H4.400" /></svg></button></div>;
}
const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
/** Bingkai jendela. Isinya baru bisa dipakai saat jendela ada di depan; menekan jendela di belakang membawanya ke depan. */
export function Frame({ w, z, top, act, front, live, commit, children, label }: { w: Win; z: number; top: boolean; act: (id: AppId, t: 'close' | 'min' | 'max') => void; front: (id: AppId) => void; live: (id: AppId, g: Geo) => void; commit: (id: AppId, g: Geo) => void; children: ReactNode; label: string }) {
  const el = useRef<HTMLElement>(null);
  const down = (e: React.PointerEvent, edge: Edge | null = null) => {
    if (!top) front(w.id); if (e.button || w.max || !roomy()) return; const t = e.target as HTMLElement;
    if (!edge && (t.closest('button, input, a, label, .rz') || e.clientY - el.current!.getBoundingClientRect().top > 53)) return;
    e.preventDefault(); if (edge) e.stopPropagation(); grab(e.nativeEvent, el.current!, w, edge, (g) => live(w.id, g), (g) => commit(w.id, g));
  };
  return <section ref={el} className={`win w-${w.id}`} data-win={w.id} data-min={w.min} data-max={w.max} data-top={top} tabIndex={-1} inert={w.min} aria-label={label} style={{ zIndex: z, ...(w.geo && !w.max ? inset(w.geo) : {}) }} onPointerDown={down}>
    <div className="wb" inert={!top}><Lights w={w} act={(k) => act(w.id, k)} />{children}</div>
    {!w.max && <div className="rzs" aria-hidden="true">{EDGES.map((k) => <i key={k} className={`rz rz-${k}`} onPointerDown={(e) => down(e, k)} />)}</div>}
  </section>;
}

export interface FinderProps { cat: Category; setCat: (c: Category) => void; q: string; setQ: (q: string) => void; sel: string | null; pick: (id: string | null) => void; peek: (p: Project, el: HTMLElement) => void; openCase: (p: Project) => void; roll: React.RefObject<number> }
export const Finder = forwardRef<HTMLInputElement, FinderProps>(function Finder({ cat, setCat, q, setQ, sel, pick, peek, openCase, roll }, search) {
  const { t, lang, motion } = useApp(); const main = useRef<HTMLDivElement>(null), side = useRef<HTMLElement>(null), grid = useRef<HTMLDivElement>(null), seen = useRef<Map<string, { r: DOMRect; el: HTMLElement }>>(new Map());
  const list = useMemo(() => filterProjects(projects, cat, q, lang), [cat, q, lang]), keys = list.map((p) => p.id).join();
  useLayoutEffect(() => { if (main.current) main.current.scrollTop = roll.current; }, [roll]);
  // Penanda kategori meluncur ke pilihan baru
  useLayoutEffect(() => {
    const put = () => { const b = side.current?.querySelector<HTMLElement>('[aria-pressed=true]'), i = side.current?.querySelector<HTMLElement>('.pill'); if (!b || !i || !b.offsetWidth) return; Object.assign(i.style, { translate: `${b.offsetLeft}px ${b.offsetTop}px`, width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px` }); side.current!.dataset.pill = 'on'; };
    put(); const o = new ResizeObserver(put); o.observe(side.current!); return () => o.disconnect();
  }, [cat, lang]);
  // Kartu yang tetap ada meluncur ke tempat barunya, yang hilang memudar, yang baru masuk berurutan (CSS)
  useLayoutEffect(() => {
    const g = grid.current!, now = new Map<string, { r: DOMRect; el: HTMLElement }>(), host = g.getBoundingClientRect(), old = seen.current;
    g.querySelectorAll<HTMLElement>(':scope > [data-id]').forEach((el) => now.set(el.dataset.id!, { r: new DOMRect(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight), el })); seen.current = now;
    if (!old.size || !motion || prefersReduced() || !host.width) return;
    const ghosts: HTMLElement[] = [];
    old.forEach(({ r, el }, id) => {
      const n = now.get(id); if (n) { const dx = r.x - n.r.x, dy = r.y - n.r.y; if (dx || dy) n.el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); return; }
      const c = document.createElement('div'); c.className = 'ghost'; c.setAttribute('aria-hidden', 'true'); const th = el.querySelector('.thumb'); if (!th) return; c.append(th.cloneNode(true)); Object.assign(c.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px` }); g.append(c); ghosts.push(c);
      c.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px) scale(.94)' }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).onfinish = () => c.remove();
    });
    return () => ghosts.forEach((x) => x.remove());
  }, [keys, motion]);
  const move = (e: React.KeyboardEvent) => {
    const cards = [...grid.current!.querySelectorAll<HTMLElement>('.card')], i = cards.indexOf(document.activeElement as HTMLElement); if (i < 0) return;
    const cols = cards.filter((c) => Math.abs(c.getBoundingClientRect().top - cards[0].getBoundingClientRect().top) < 4).length, to = step(i, e.key, cards.length, cols);
    if (to !== i) cards[to].focus(); if (/^(Arrow|Home$|End$)/.test(e.key)) e.preventDefault();
  };
  return (
    <div className="finder">
      <aside role="group" aria-label={t.work} ref={side}><i className="pill" aria-hidden="true" />{CATEGORIES.map((c) => { const I = CAT[c]; return <button key={c} type="button" aria-pressed={cat === c} data-cat={c} onClick={() => setCat(c)}><I /><span>{t.cats[c]}</span><b>{countBy(projects, c)}</b></button>; })}</aside>
      <div className="fmain" ref={main} onScroll={(e) => { roll.current = e.currentTarget.scrollTop; }} onClick={(e) => { if (!(e.target as HTMLElement).closest('.cell, .search')) pick(null); }}>
        <header><h2>{t.work}</h2><label className="search"><Find /><input ref={search} id="work-search" type="search" autoComplete="off" placeholder={t.search} aria-label={t.search} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); grid.current?.querySelector<HTMLElement>('.card')?.focus(); } }} />{q && <button type="button" aria-label={t.clear} onClick={() => setQ('')}><X /></button>}</label></header>
        <div className="grid" role="list" ref={grid} onKeyDown={move}>
          {list.map((p, i) => <div role="listitem" className="cell" key={p.id} data-id={p.id} style={{ '--i': i } as React.CSSProperties}><a className="card" href={`#work/${p.id}`} data-project={p.id} data-sel={sel === p.id} draggable={false} onFocus={() => pick(p.id)}
            onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); openCase(p); }}><span className="tw"><Thumb id={p.id} title={p.title} /><span className="spc" aria-hidden="true">{t.peek}</span></span><strong>{p.title}</strong><span className="ds">{p.description[lang]}</span><span className="chips"><span>{CAT[p.category]()}{t.cats[p.category as 'Web']}</span><span className="tag">{p.tag[lang]}</span></span></a>
            <button type="button" className="tpeek" aria-label={`${t.peekTouch}: ${p.title}`} onClick={(e) => peek(p, e.currentTarget.parentElement!.querySelector<HTMLElement>('.card')!)}><Eye /></button></div>)}
        </div>
        {!list.length && <div className="empty" role="status"><Find /><strong>{t.empty}</strong><span>{t.emptyHint}</span></div>}
        {!!list.length && <p className="hint">{t.peek}</p>}
      </div>
    </div>
  );
});

export interface Peek { p: Project; el: HTMLElement; shot?: ShotRef }
/** Pratinjau cepat. Panel tumbuh dari gambar asalnya dan menyusut kembali ke sana saat ditutup. */
export function QuickLook({ peek: { p, el, shot }, close, openCase }: { peek: Peek; close: () => void; openCase: (p: Project) => void }) {
  const { t, lang, motion } = useApp(); const box = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null), out = useRef(false);
  const src = () => el.querySelector('.thumb, .pic') ?? el;
  const shape = () => { const a = src().getBoundingClientRect(), b = box.current!.getBoundingClientRect(), m = box.current!.querySelector('.qm')!.getBoundingClientRect(), k = a.width / b.width, cut = Math.max(0, b.height - a.height / k); if (!a.width) return null;
    return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2 + (cut / 2) * k}px) scale(${k})`, clipPath: `inset(0 0 ${m.height ? Math.min(cut, b.height - m.height) : 0}px round ${14 / k}px)` }; };
  const calm = !motion || prefersReduced();
  useLayoutEffect(() => {
    const b = box.current!; b.querySelector<HTMLElement>('button')!.focus({ preventScroll: true }); if (calm) return; const f = shape(); if (!f) return;
    b.animate([f, { transform: 'none', clipPath: 'inset(0 0 0 round 24px)' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); veil.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const leave = () => {
    if (out.current) return; out.current = true; const f = calm ? null : shape(); if (!f) { close(); return; }
    const o = { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' as const }; veil.current!.animate([{ opacity: 1 }, { opacity: 0 }], o); box.current!.animate([{ transform: 'none', clipPath: 'inset(0 0 0 round 24px)' }, { ...f, offset: 0.9, opacity: 1 }, { ...f, opacity: 0 }], o).onfinish = close;
  };
  const name = shot ? shot.caption[lang] : p.title;
  return <div className="ql" onClick={(e) => { if (e.target === e.currentTarget || e.target === veil.current) leave(); }} data-shot={!!shot}><div className="qveil" ref={veil} /><div ref={box} className="qbox" role="dialog" aria-modal="true" aria-label={name} onKeyDown={(e) => {
    if (e.key === 'Tab') { const b = [...box.current!.querySelectorAll<HTMLElement>('button')], i = b.indexOf(document.activeElement as HTMLElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
    if (e.key === 'Escape' || (e.key === ' ' && !(e.target as HTMLElement).matches('.qgo'))) { e.preventDefault(); e.stopPropagation(); leave(); } }}>
    <button type="button" className="round" aria-label={t.close} onClick={leave}><X /></button><div className="qm">{shot ? <Shot id={shot.id} alt={name} /> : <Thumb id={p.id} title={p.title} big />}</div>
    <div className="qi"><h3>{name}</h3>{shot ? <p>{p.title}. {t.shotKind[SHOTS[shot.id].kind]}.</p> : <><p>{p.description[lang]}</p><div className="qf"><span className="chips"><span>{CAT[p.category]()}{t.cats[p.category as 'Web']}</span><span className="tag">{p.status[lang]}</span></span><button type="button" className="qgo" onClick={() => openCase(p)}>{t.openCase}</button></div></>}</div></div></div>;
}
export function Certificates({ sel, setSel }: { sel: string; setSel: (s: string) => void }) {
  const { t, lang } = useApp(); const c = certs.find((x) => x.id === sel) ?? sorted[0]; const pane = useRef<HTMLDivElement>(null);
  useEffect(() => { document.querySelector(`[data-cert="${sel}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [sel]);
  return <div className="certs"><aside><h2>{t.certificates}<b>{certs.length}</b></h2>{sorted.map((x) => <button key={x.id} type="button" data-cert={x.id} aria-pressed={x.id === c.id} onClick={() => setSel(x.id)}><Mark c={x} /><span><strong>{short(x.title)}</strong><small>{issuerShort(x.issuer)}</small></span></button>)}</aside>
    <div className="cmain" ref={pane} key={c.id}><figure className="shot"><img src={asset(c.image)} width={c.width} height={c.height} alt={`${t.certImage}: ${c.title}`} draggable={false} />{c.partial && <figcaption>{t.partial}</figcaption>}</figure>
      <div className="cinfo"><h3>{c.title}</h3><dl><dt>{t.issuer}</dt><dd>{c.issuer}</dd><dt>{t.type}</dt><dd>{CERT_TYPES[c.type][lang]}</dd><dt>{t.issued}</dt><dd>{fmtDate(c.issued, lang, t.unknown)}</dd><dt>{t.expires}</dt><dd>{fmtDate(c.expires, lang, t.unknown)}</dd></dl><h4>{t.topics}</h4><p className="chips">{c.topics_from_visible_screenshots.map((x) => <span key={x}>{x}</span>)}</p><p className="fine">{t.notVerified}.{c.redacted && ` ${t.redacted}`}{c.partial && ` ${t.partialNote}`}</p></div></div></div>;
}
export function Widgets({ open, on }: { open: (a: AppId, cert?: string) => void; on: boolean }) {
  const { t, lang } = useApp(), m = useNow(), play = m.on || m.load, life = ['gunadarma', 'pkkmb', 'alfamart'].map((k) => STEPS.find((s) => s.id === k)!), pct = m.dur ? (m.t / m.dur) * 100 : 0;
  return <><div className="col left" inert={!on}>
    <section className="wg exp" aria-label={t.experience}><h3>{t.experience}</h3><ol>{life.map((s, i) => <li key={s.id} data-now={i === 0 || undefined}><strong>{s.role[lang]}</strong><span>{s.at[lang]}</span>{i === 0 && <em aria-hidden="true">{s.label.from}–{s.label.to}</em>}<span className="sr">{period(s, lang, t)}</span></li>)}</ol><button type="button" className="cover" aria-label={t.experience} onClick={() => open('experience')} /></section>
    <section className="wg crt" aria-label={t.certificates}><h3><button type="button" onClick={() => open('certificates')}>{t.certificates}</button><b>{certs.length}</b></h3>{sorted.slice(0, 4).map((c) => <button key={c.id} type="button" onClick={() => open('certificates', c.id)}><Mark c={c} /><span><strong>{short(c.title)}</strong><small>{issuerShort(c.issuer)}</small></span></button>)}</section></div>
    <div className="col right" inert={!on}>
      <section className="wg np" aria-label={t.nowPlaying}><h3><b>{t.nowPlaying}</b><em data-on={m.on} aria-hidden="true">{m.on ? t.mu.on : t.mu.off}</em></h3><strong>{m.track.title}</strong><span>{m.track.artist}</span><Disc small t={m.track} spin={m.on} /><button type="button" className="cover" aria-label={t.mu.open} onClick={() => open('music')} /><button type="button" className="round" aria-label={play ? t.pause : t.play} style={{ '--p': `${pct}%` } as React.CSSProperties} onClick={player.toggle}>{play ? <Pause /> : <Play />}</button></section>
      <section className="wg map" aria-label={profile.location.label[lang]}><CityMap /><i className="pin" /><h3>{profile.location.label[lang]}</h3><button type="button" className="cover" aria-label={profile.location.label[lang]} onClick={() => open('maps')} /></section></div></>;
}
