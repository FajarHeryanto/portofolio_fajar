import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { prefersReduced, useApp } from './lib/ctx';
import { Director } from './lib/director';
import { aim, preload } from './lib/fx';
import { CALM, Journey, REST, sceneAt, stageAt, textAt, type Host, type Seg } from './lib/journey';
import { aboutTape, wordsTape, workTape } from './lib/scenes';
import type { Tape } from './lib/tape';
import { markSeen, projOf, sceneOf, seen, shouldIntro, type Scene, type Stage } from './lib/intro';
import type { AppId } from './lib/wm';
import { useWindows } from './lib/useWindows';
import { closeCase, openCase } from './lib/case';
import { holdFilm } from './lib/film';
import { kit, loadKit } from './lib/kit';
import type { Category, Project } from './lib/finder';
import { AboutScene, type AboutApi } from './components/AboutScene';
import { Hero } from './components/Hero';
import { Opening, type OpeningApi } from './components/Opening';
import { CursorLabel, Dock, MenuBar, Nav, Notch, Wallpaper } from './components/Shell';
import { Certificates, certs, Finder, Frame, projects, QuickLook, sorted, Widgets, type Peek } from './components/Windows';

const FULL = 4, IDS = projects.map((p) => p.id), TITLE = document.title, HASH: Record<Scene, string> = { hero: '#home', about: '#about', desktop: '#work' };
/** Posisi awal: dari riwayat (muat ulang, tombol kembali), dari alamat, atau layar kunci pada kunjungan pertama. */
const saved = (calm: boolean): number | null => { const s = history.state as { p?: number; c?: boolean } | null; return typeof s?.p === 'number' && !!s.c === calm ? s.p : null; };
const start = (calm: boolean) => { const s = sceneOf(location.hash), id = projOf(location.hash, IDS); return id ? (calm ? CALM : REST).desktop : saved(calm) ?? (shouldIntro({ seen: seen(), hash: location.hash, motion: !calm }) ? 0 : (calm ? CALM : REST)[s]); };

export function App() {
  const { t, motion, lang } = useApp(), lively = motion && !prefersReduced();
  const [p0] = useState(() => start(!lively)), [scene, setScene] = useState<Scene>(() => sceneAt(p0, !lively)), at = useRef<Scene>(scene);
  const [intro, setIntro] = useState<Stage | null>(() => (lively ? stageAt(p0) : null)), stage = useRef(intro), [seg, setSeg] = useState<Seg | null>(null), born = useRef(true);
  const [busy, setBusy] = useState(''), [dir] = useState(() => new Director(setBusy)), fx = useRef<HTMLDivElement>(null), opening = useRef<OpeningApi>(null), about = useRef<AboutApi>(null), track = useRef<HTMLDivElement>(null), ruler = useRef<HTMLDivElement>(null), appEl = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<Category>('All'), [cert, setCert] = useState(sorted[0].id), [toast, setToast] = useState('');
  const [peek, setPeek] = useState<Peek | null>(null), [q, setQ] = useState(''), [sel, setSel] = useState<string | null>(() => projOf(location.hash, IDS)), roll = useRef(0);
  const [proj, setProj] = useState<string | null>(() => projOf(location.hash, IDS)), cur = useRef(proj), before = useRef(false);
  // Muat awal bertahap: yang terlihat lebih dulu, lalu About, widget, jendela, dan Dock, masing-masing di gilirannya sendiri. Bila pengunjung lebih cepat, sisanya dipasang saat itu juga.
  const [lvl, setLvl] = useState(() => (scene === 'hero' ? 0 : FULL)), full = useRef(lvl);
  const search = useRef<HTMLInputElement>(null), stageEl = useRef<HTMLDivElement>(null), mesh = useRef<HTMLDivElement>(null);
  const desk = scene === 'desktop';
  const wm = useWindows([{ id: 'work', min: false, max: !!proj }], lively, mesh, stageEl), { wins, front } = wm, { act, settle } = wm;
  const putCase = useCallback((id: string | null) => { cur.current = id; setProj(id); if (id) setSel(id); }, []);
  const sync = useCallback((f: () => void) => { if (born.current) f(); else flushSync(f); }, []);
  useLayoutEffect(() => { full.current = lvl; }, [lvl]);
  const fill = useCallback(() => { if (full.current < FULL) sync(() => setLvl(FULL)); }, [sync]);
  useEffect(() => { if (lvl >= FULL) return; let id = 0; const f = requestAnimationFrame(() => { id = window.setTimeout(() => startTransition(() => setLvl((n) => Math.min(FULL, n + 1))), lvl ? 30 : 120); }); return () => { cancelAnimationFrame(f); clearTimeout(id); }; }, [lvl]);
  const show = useCallback((s: Scene, st: Stage | null) => { if (s !== 'hero') fill(); if (at.current === s && stage.current === st) return; if (!st) markSeen(); at.current = s; stage.current = st; sync(() => { setScene(s); setIntro(st); }); }, [fill, sync]);
  /** Selama gulir menggerakkan folder, wallpaper diam di bingkainya. Begitu gulir berhenti, juga di tengah jalan, wallpaper bergerak lagi. */
  const film = useRef<(() => void) | null>(null), freeze = useCallback((on: boolean) => { if (on) film.current ??= holdFilm(); else { film.current?.(); film.current = null; } }, []);
  /** Karya terbuka di grid, di balik layar, sebelum folder mulai bergerak. */
  const ready = useCallback(() => { if (!cur.current && wm.live()?.id === 'work') return; sync(() => { setPeek(null); if (cur.current) { putCase(null); act({ t: 'max', id: 'work', on: before.current }); } act({ t: 'open', id: 'work' }); }); }, [act, putCase, sync, wm]);

  // Perjalanan: satu gulungan halaman menentukan posisi semua adegan.
  const host = useRef<Host>(null!); const [trip] = useState(() => new Journey({ build: (s) => host.current.build(s), show: (s, st) => host.current.show(s, st), text: (p) => host.current.text(p), seg: (s) => host.current.seg(s), rest: (p, s) => host.current.rest(p, s), user: () => host.current.user(), roll: (on) => host.current.roll(on) }, () => track.current, () => ruler.current?.offsetHeight || innerHeight));
  useLayoutEffect(() => { host.current = {
    build: (s) => { if (s === 'open') return opening.current?.build() ?? null; fill(); if (s === 'about') return aboutTape(fx.current!, (on) => show(on ? 'about' : 'hero', null)); if (at.current === 'about') ready(); return workTape(fx.current!, { hero: false, label: t.work, flip: (on) => show(on ? 'desktop' : 'about', null) }); },
    show, text: (p) => { if (about.current) sync(() => about.current!.paint(p)); }, seg: (s) => { appEl.current!.toggleAttribute('data-seg', false); if (s) appEl.current!.dataset.seg = s; freeze(s === 'work' && appEl.current!.hasAttribute('data-rolling')); sync(() => setSeg(s)); },
    rest: (p, s) => { if (dir.run || (s === 'desktop' && cur.current)) return; const same = sceneOf(location.hash) === s; history.replaceState({ ...(history.state as object), p, c: trip.calm }, '', same ? undefined : HASH[s]); },
    user: () => { if (!trip.held) return false; dir.stop(); return true; }, roll: (on) => { appEl.current?.toggleAttribute('data-rolling', on); freeze(on && appEl.current?.dataset.seg === 'work'); },
  }; });
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'; trip.calm = !lively; trip.pos = trip.to = born.current ? p0 : trip.home(at.current); trip.fit(); trip.jump(trip.pos); born.current = false;
    let w = innerWidth, h = innerHeight, id = 0; const size = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => { trip.fit(); if (w !== innerWidth || h !== innerHeight) { w = innerWidth; h = innerHeight; trip.redo(); } }); };
    const hand = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Tab' : (e as PointerEvent).pointerType === 'mouse') trip.settle(); }; addEventListener('pointermove', hand, { passive: true }); addEventListener('keydown', hand);
    addEventListener('scroll', trip.scrolled, { passive: true }); addEventListener('resize', size); for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, trip.cancel, { passive: true });
    return () => { removeEventListener('pointermove', hand); removeEventListener('keydown', hand); cancelAnimationFrame(id); removeEventListener('scroll', trip.scrolled); removeEventListener('resize', size); for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) removeEventListener(e, trip.cancel); trip.dispose(); };
  }, [trip, lively, p0]);
  // Daftar karya yang baru sampai di atas menahan gulirnya sebentar; gerakan gulir berikutnya baru membawa halaman kembali ke folder.
  useEffect(() => { let id = 0, top: HTMLElement | null = null; const arm = () => { clearTimeout(id); id = window.setTimeout(go, 420); }, go = () => { clearTimeout(id); delete top?.dataset.stay; top = null; }, more = () => { if (top) arm(); };
    const f = (e: Event) => { const el = e.target as HTMLElement; if (!el.matches?.('.fmain, .desk')) return; if (el.scrollTop > 0) { clearTimeout(id); top = null; el.dataset.stay = ''; } else { top = el; arm(); } }, o = { capture: true, passive: true }; document.addEventListener('scroll', f, o); addEventListener('wheel', more, o); addEventListener('touchmove', more, o); addEventListener('touchstart', go, o); /* sentuhan baru = gerakan baru */
    return () => { clearTimeout(id); document.removeEventListener('scroll', f, o); removeEventListener('wheel', more, o); removeEventListener('touchmove', more, o); removeEventListener('touchstart', go, o); }; }, []);
  const said = useRef(lang); useLayoutEffect(() => { if (said.current !== lang) { said.current = lang; const id = requestAnimationFrame(() => trip.redo()); return () => cancelAnimationFrame(id); } }, [lang, trip]);
  const put = useCallback((s: Scene) => { if (s !== 'hero') fill(); trip.jump(trip.home(s)); }, [fill, trip]);
  const link = useCallback((s: Scene, id?: string | null) => { const h = s === 'desktop' && id ? `#work/${id}` : HASH[s]; if (location.hash === h) return; history.replaceState({ ...(history.state as object), p: trip.pos, c: trip.calm }, ''); history.pushState({ in: 1, p: trip.home(s), c: trip.calm }, '', h); }, [trip]);
  useEffect(() => { document.title = desk && proj ? `${projects.find((p) => p.id === proj)!.title} | Fajar` : TITLE; }, [desk, proj]);
  // Studi kasus dan pratinjau punya gulirannya sendiri; halaman di belakangnya diam di tempat.
  const inner = desk && ((!!proj && front?.id === 'work') || !!peek); useLayoutEffect(() => { document.documentElement.toggleAttribute('data-lock', inner); return () => document.documentElement.removeAttribute('data-lock'); }, [inner]);

  // Studi kasus: jendela Karya melebar, gambar kartu menjadi sampul. Alamatnya sendiri, jadi bisa dibagikan dan dimuat ulang.
  const retry = useRef<(id: string, from?: Element | null) => void>(null!);
  const showCase = useCallback((id: string, from?: Element | null) => {
    if (!kit()) { void loadKit().then(() => { if (projOf(location.hash, IDS) === id) retry.current(id, from); }, () => {}); return; } fill();
    if (cur.current === id && at.current === 'desktop') return; dir.stop(); settle(); if (!cur.current) before.current = !!wm.now.current.find((w) => w.id === 'work')?.max;
    const set = () => flushSync(() => { setPeek(null); putCase(id); act({ t: 'open', id: 'work' }); act({ t: 'max', id: 'work', on: true }); }), done = () => aim(document.querySelector<HTMLElement>('.case'));
    const card = from ?? document.querySelector(`[data-project="${id}"] .thumb`); if (!lively || at.current !== 'desktop' || seg || !card) { set(); put('desktop'); done(); return; }
    dir.start('case', (r) => openCase(r, fx.current!, card, set), done);
  }, [act, dir, fill, lively, put, putCase, seg, settle, wm.now]); useLayoutEffect(() => { retry.current = showCase; });
  const hideCase = useCallback((instant = false) => {
    const id = cur.current; if (!id) return; dir.stop(); settle(); const set = () => flushSync(() => { setPeek(null); putCase(null); act({ t: 'max', id: 'work', on: before.current }); }), done = () => aim(document.querySelector<HTMLElement>(`[data-project="${id}"]`));
    if (instant || !lively || !document.querySelector('.case')) { set(); if (!instant) done(); return; }
    dir.start('case', (r) => closeCase(r, fx.current!, id, set), done);
  }, [act, dir, lively, putCase, settle]);
  const goCase = useCallback((p: Project, from?: Element | null) => { link('desktop', p.id); showCase(p.id, from); }, [link, showCase]);
  const backCase = useCallback(() => { if (history.state?.in) history.back(); else { history.replaceState(null, '', '#work'); hideCase(); } }, [hideCase]);

  useEffect(() => { const id = setTimeout(() => { preload(IDS); void loadKit().catch(() => {}); }, 900); return () => clearTimeout(id); }, []);

  // Navigasi browser: keadaan akhir langsung, tanpa rangkaian.
  useEffect(() => { const f = () => {
    const s = sceneOf(location.hash), id = projOf(location.hash, IDS); const p = saved(trip.calm); if (s === at.current && id === cur.current) { if (s !== 'desktop') { dir.stop(); if (p !== null) trip.jump(p); } return; }
    if (s === 'desktop' && at.current === 'desktop') { if (id) showCase(id); else hideCase(); return; }
    dir.stop(); settle(); setPeek(null); if (s === 'desktop' && id) showCase(id); else { hideCase(true); if (p !== null && !id) trip.jump(p); else put(s); } }; addEventListener('popstate', f); addEventListener('hashchange', f); return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f); }; }, [dir, put, settle, showCase, hideCase, trip]);
  useEffect(() => { const f = () => (document.hidden ? dir.run?.hold() : dir.run?.resume()); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [dir]);

  // Putar ulang pembukaan, dan klik notifikasi: halaman berjalan sendiri, gulir kapan saja mengambil alih.
  const again = useRef(0); useEffect(() => () => clearTimeout(again.current), []);
  useEffect(() => { const f = () => { if (!lively) return; dir.stop(); settle(); link('hero'); flushSync(() => setPeek(null)); trip.jump(0); clearTimeout(again.current); again.current = window.setTimeout(() => { if (trip.pos === 0 && trip.to === 0) trip.glide(REST.hero, 6500); }, 900); }; addEventListener('fp:replay', f); return () => removeEventListener('fp:replay', f); }, [dir, lively, link, settle, trip]);

  // Tombol dan menu memutar pita yang sama dengan waktu
  const playTape = useCallback((name: string, as: Seg, to: Scene, build: () => Tape, skip = false) => {
    let tape: Tape | null = null; fill(); trip.hold(to); host.current.seg(as);
    dir.start(name, async (r) => {
      r.on(() => { tape?.end(); host.current.seg(null); });
      if (skip) { const stop = (e: Event) => { if (e instanceof KeyboardEvent) { if (e.key !== 'Escape') return; e.stopImmediatePropagation(); } dir.stop(); }, id = setTimeout(() => { addEventListener('pointerdown', stop, true); addEventListener('keydown', stop, true); }, 0); r.on(() => { clearTimeout(id); removeEventListener('pointerdown', stop, true); removeEventListener('keydown', stop, true); }); }
      tape = build(); await tape.roll(r);
    }, () => { tape?.seek(tape.len); show(to, null); host.current.text(textAt(trip.pos)); trip.free(); });
  }, [dir, fill, show, trip]);
  const home = useCallback(() => { dir.stop(); settle(); link('hero'); put('hero'); }, [dir, link, put, settle]);
  const toAbout = useCallback(() => {
    dir.stop(); settle(); if (at.current === 'about' && !seg) return; link('about'); if (!lively) { put('about'); return; } const from = seg ? null : at.current; host.current.text(0);
    if (from === 'hero') { playTape('about', 'about', 'about', () => aboutTape(fx.current!, (on) => show(on ? 'about' : 'hero', null))); return; }
    trip.jump(REST.about); playTape('about', 'about', 'about', wordsTape);
  }, [dir, link, lively, playTape, put, seg, settle, show, trip]);
  const fly = useCallback((c: Category) => {
    dir.stop(); settle(); const prep = () => flushSync(() => { setPeek(null); setCat(c); setQ(''); if (cur.current) { putCase(null); act({ t: 'max', id: 'work', on: before.current }); } act({ t: 'open', id: 'work' }); }); link('desktop');
    if (at.current === 'desktop' || !lively || seg) { prep(); if (at.current !== 'desktop' || seg) put('desktop'); return; }
    const from = at.current; roll.current = 0; fill(); prep(); document.querySelector('.fmain')?.scrollTo(0, 0); playTape('folder', 'work', 'desktop', () => workTape(fx.current!, { hero: from === 'hero', label: t.work, flip: (on) => show(on ? 'desktop' : from, null) }), true);
  }, [act, dir, fill, link, lively, playTape, put, putCase, seg, settle, show, t.work]);
  const { open: raise, close: shut, min, max, live, now } = wm;
  const open = useCallback((id: AppId, c?: string, via: 'dock' | 'other' = 'other'): Promise<void> => {
    if (id === 'about') { toAbout(); return Promise.resolve(); } if (id === 'work' && at.current !== 'desktop') { fly('All'); return Promise.resolve(); }
    dir.stop(); if (c) setCert(c); if (at.current !== 'desktop' || seg) { settle(); link('desktop', cur.current); put('desktop'); }
    return kit() || id === 'work' || id === 'certificates' ? raise(id, via) : loadKit().then(() => raise(id, via), () => {});
  }, [dir, fly, link, put, raise, seg, settle, toAbout]);
  /** Menutup Karya saat studi kasus terbuka: alamatnya ikut kembali ke #work, dan Karya berikutnya terbuka di grid. */
  const close = useCallback((id: AppId) => { dir.stop(); shut(id, () => { if (id === 'work' && cur.current) { cur.current = null; setProj(null); history.replaceState(history.state, '', '#work'); } }); }, [dir, shut]);
  const actOn = useCallback((id: AppId, k: 'close' | 'min' | 'max') => { dir.stop(); if (k === 'close') close(id); else if (k === 'min') min(id); else max(id); }, [close, dir, max, min]);
  const focusSearch = useCallback(() => { if (cur.current && at.current === 'desktop') { history.replaceState(null, '', '#work'); hideCase(true); } void open('work').then(() => setTimeout(() => search.current?.focus(), 60)); }, [hideCase, open]);
  const quick = useCallback((p: Project, el: HTMLElement) => { setSel(p.id); setPeek({ p, el }); }, []);
  const hide = useCallback(() => { flushSync(() => setPeek(null)); aim(peek?.el); }, [peek]);
  const flash = useCallback((s: string) => { setToast(s); setTimeout(() => setToast(''), 1800); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage.current) { put('hero'); return; }
      if (scene !== 'desktop' || seg) return;
      const typing = /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName);
      if (peek) return; // pratinjau mengurus tombolnya sendiri
      const top = live(), inCase = top?.id === 'work' && !!cur.current;
      if (e.key === 'Escape') { if (typing) (e.target as HTMLElement).blur(); else if (inCase) backCase(); else if (top) close(top.id); }
      if (e.key === '/' && !typing) { e.preventDefault(); focusSearch(); }
      if (e.key === ' ' && !typing && top?.id === 'work' && !inCase) { // kartu yang sedang difokus, atau yang ditunjuk kursor
        const a = document.activeElement as HTMLElement, el = a?.closest<HTMLElement>('.card') ?? (a === document.body || !a?.matches(':focus-visible') || a.matches('.win') ? document.querySelector<HTMLElement>('.w-work .card:hover') ?? (a?.matches('.win, body') ? document.querySelector<HTMLElement>('.card[data-sel=true]') : null) : null);
        const p = projects.find((x) => x.id === el?.dataset.project); if (el && p) { e.preventDefault(); if (!e.repeat) quick(p, el); }
      }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [scene, seg, peek, focusSearch, put, backCase, close, live, quick]);
  const names: Record<AppId, string> = { work: t.work, certificates: t.certificates, about: t.about, chat: t.chat, ...t.appNames, cv: 'CV', experience: t.experience };
  const jump = (p: Project) => goCase(p), K = kit(), APPS: Partial<Record<AppId, () => React.ReactNode>> = !K ? {} : { music: () => <K.Music />, chat: () => <K.Messages projects={projects} openCase={jump} open={(a) => void open(a)} />, notes: () => <K.Notes projects={projects} certs={certs} openCase={jump} />, terminal: () => <K.Terminal projects={projects} certs={certs} />, photos: () => <K.Photos projects={projects} cases={K.CASES} />, cv: () => <K.Cv />, experience: () => <K.Experience />, maps: () => <K.Maps /> };
  const body = (id: AppId) => id === 'work' ? <><div className="under" inert={!!proj}><Finder ref={search} cat={cat} setCat={setCat} q={q} setQ={setQ} sel={sel} pick={setSel} peek={quick} openCase={goCase} roll={roll} /></div>{proj && K && <K.Case key={proj} p={projects.find((p) => p.id === proj)!} back={backCase} zoom={(shot, el) => setPeek({ p: projects.find((p) => p.id === proj)!, el, shot })} />}</> : id === 'certificates' ? <Certificates sel={cert} setSel={setCert} /> : APPS[id]?.();
  const order = useMemo(() => [...wins].sort((a, b) => (a.id < b.id ? -1 : 1)), [wins]); // urutan DOM tetap, yang berubah hanya z-index, jadi gulungan dan animasi tidak terulang
  return (
    <><div className="track" ref={track} aria-hidden="true"><div ref={ruler} /></div>
    <div className="app" ref={appEl} data-scene={scene} data-case={desk && front?.id === 'work' && proj ? '' : undefined} data-intro={intro ?? undefined} data-busy={busy || undefined}>
      <Wallpaper on={desk || seg === 'work' || (!!intro && intro !== 'hero')} />
      <main>
        <Hero active={scene === 'hero'} ready={!intro && !seg} live={!intro || intro === 'hero'} onWork={(c) => fly(c ?? 'All')} onChat={() => open('chat')} />
        {lvl > 0 && <AboutScene on={scene === 'about' && !seg} next={() => fly('All')} openCerts={() => open('certificates')} api={about} />}
        <div className="desk" data-front={front?.id ?? 'none'} data-big={!!front?.max}>
          {lvl > 1 && <Widgets on={desk && !seg && !peek} open={open} />}
          <div className="stage" ref={stageEl} inert={!desk || !!seg || !!peek}>{lvl > 2 && order.map((w) => <Frame key={w.id} w={w} z={wins.indexOf(w)} top={w.id === front?.id} label={names[w.id]} act={actOn} front={(id) => void raise(id)} live={wm.shove} commit={wm.commit}>{body(w.id)}</Frame>)}</div>
        </div>
      </main>
      <div className="genie" ref={mesh} aria-hidden="true" inert />
      {lvl > 3 && <Dock wins={wins} going={wm.going} names={names} on={desk && !seg && !peek} open={(id) => void open(id, undefined, 'dock')} />}
      <Nav scene={scene} off={!!intro} front={front?.id} open={(id) => { if (id === 'work' && at.current === 'desktop' && cur.current && live()?.id === 'work') backCase(); else void open(id); }} home={home} />
      <MenuBar on={desk} api={{ wins, open, close: () => front && close(front.id), min: () => front && min(front.id), restore: () => { const m = now.current.filter((w) => w.min).at(-1); if (m) void raise(m.id); }, home, focusSearch,
        peekFirst: () => { void open('work').then(() => goCase(projects[0])); }, flash }} />
      <Notch />
      <div className="fx" ref={fx} aria-hidden="true" />
      {intro && <Opening stage={intro} api={opening} layer={fx} go={() => trip.glide(REST.hero, 4600)} refit={() => { if (trip.still) trip.redo(); return trip.still; }} />}
      {peek && <QuickLook key={peek.shot?.id ?? peek.p.id} peek={peek} close={hide} openCase={(p) => goCase(p, document.querySelector('.ql .thumb'))} />}
      <div className="toast" role="status" data-on={!!toast}>{toast}</div>
      <CursorLabel />
    </div></>
  );
}
