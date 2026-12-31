import { useEffect, useMemo, useRef, useState } from 'react';
import { asset } from '../../lib/asset';
import { useApp } from '../../lib/ctx';
import type { L10n, Project } from '../../lib/finder';
import { SHOTS } from '../shots';
import { ChevL, ChevR } from '../icons';

export interface Photo { id: string; src: string; w: number; h: number; name: string; note: string; album: 'memoji' | 'projects' }
type Cases = Record<string, { items: { shots?: { id: string; caption: L10n }[] }[] }[]>;
export function Photos({ projects, cases }: { projects: Project[]; cases: Cases }) {
  const { t, lang } = useApp(), [album, setAlbum] = useState<'all' | 'memoji' | 'projects'>('all'), [at, setAt] = useState<number | null>(null), grid = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), touch = useRef(0), was = useRef(0);
  const all = useMemo<Photo[]>(() => [...([['senyum', t.ph.smile], ['netral', t.ph.neutral], ['transparan', t.ph.clear]] as const).map(([f, name]): Photo => ({ id: `memoji-${f}`, src: asset(`portrait-${f}.webp`), w: 512, h: 512, name, note: t.ph.portrait, album: 'memoji' })),
    ...projects.flatMap((p) => cases[p.id].flatMap((s) => s.items.flatMap((i) => i.shots ?? []))).map((s): Photo => { const m = SHOTS[s.id]; return { id: s.id, src: asset(`${s.id}.webp`), w: m.w, h: m.h, name: `${projects.find((p) => cases[p.id].some((c) => c.items.some((i) => i.shots?.some((x) => x.id === s.id))))!.title}, ${s.caption[lang]}`, note: t.shotKind[m.kind], album: 'projects' }; })], [t, lang, projects, cases]);
  const list = album === 'all' ? all : all.filter((p) => p.album === album), cur = at === null ? null : list[at];
  useEffect(() => { if (at !== null) view.current?.focus({ preventScroll: true }); }, [at]);
  const shut = () => { was.current = at ?? 0; setAt(null); setTimeout(() => grid.current?.querySelectorAll<HTMLElement>('button')[was.current]?.focus(), 20); }, move = (d: number) => setAt((at! + d + list.length) % list.length);
  const cols = () => { const b = [...(grid.current?.querySelectorAll<HTMLElement>('button') ?? [])]; return b.filter((x) => x.offsetTop === b[0]?.offsetTop).length || 1; };
  const walk = (e: React.KeyboardEvent) => { const b = [...grid.current!.querySelectorAll<HTMLElement>('button')], i = b.indexOf(document.activeElement as HTMLElement), j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols(), ArrowUp: i - cols(), Home: 0, End: b.length - 1 }[e.key]; if (i < 0 || j === undefined) return; e.preventDefault(); b[Math.max(0, Math.min(b.length - 1, j))]?.focus(); };
  return <div className="phs" data-view={!!cur}><h2 className="ttl">{t.appNames.photos}</h2>
    <div className="phg" inert={!!cur} tabIndex={-1}><header><h3>{t.ph.title}</h3><small>{list.length}</small></header><div className="phgrid" ref={grid} onKeyDown={walk}>{list.map((p, i) => <button key={p.id} type="button" data-photo={p.id} aria-label={p.name} data-clear={p.id === 'memoji-transparan'} onClick={() => setAt(i)}><img src={p.src} alt="" width={p.w} height={p.h} loading="lazy" decoding="async" draggable={false} /></button>)}</div></div>
    <div className="phtabs" role="group" aria-label={t.ph.title} inert={!!cur}>{(['all', 'memoji', 'projects'] as const).map((a) => <button key={a} type="button" aria-pressed={album === a} onClick={() => setAlbum(a)}>{t.ph[a]}</button>)}</div>
    {cur && <div className="phv" ref={view} tabIndex={-1} role="group" aria-label={cur.name} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); } }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1); }}>
      <button type="button" className="round phb" aria-label={t.ph.back} onClick={shut}><ChevL /></button><button type="button" className="round php" aria-label={t.ph.prev} onClick={() => move(-1)}><ChevL /></button><button type="button" className="round phn" aria-label={t.ph.next} onClick={() => move(1)}><ChevR /></button>
      <figure><img key={cur.id} src={cur.src} alt={cur.name} width={cur.w} height={cur.h} data-clear={cur.id === 'memoji-transparan'} style={{ '--r': cur.w / cur.h } as React.CSSProperties} draggable={false} /><figcaption aria-live="polite"><strong>{cur.name}</strong><span>{cur.note}</span><span>{at! + 1} {t.ph.of} {list.length}</span></figcaption></figure></div>}
  </div>;
}
