import { useEffect, useRef, useState, type RefObject } from 'react';
import { prefersReduced, useApp } from '../lib/ctx';
import { drift, reach, soft, spring, type Rect, type Room } from '../lib/float';
import data from '../content/about.json';

/** Gambar keempat stiker, digambar sendiri. Tiap bentuk punya sisi gelap di bawah dan kilap tipis di atas supaya terasa tebal. */
const ART: Record<string, React.ReactNode> = {
  dev: <><defs><linearGradient id="fa1" x2=".6" y2="1"><stop stopColor="#ffb36b" /><stop offset=".5" stopColor="#ff6a5e" /><stop offset="1" stopColor="#e8347f" /></linearGradient><linearGradient id="fa2" x2=".6" y2="1"><stop stopColor="#7ff0ff" /><stop offset=".5" stopColor="#3fa9ff" /><stop offset="1" stopColor="#4a5bff" /></linearGradient><linearGradient id="fa3" x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#c3c6da" /></linearGradient></defs>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round"><g stroke="#000" strokeOpacity=".5" strokeWidth="11.500" transform="translate(0 3.600)"><path d="M32 33 15 50l17 17M68 33l17 17-17 17M56 25 44 75" /></g><g strokeWidth="11.500"><path d="M32 33 15 50l17 17" stroke="#8d1a4d" transform="translate(0 1.600)" /><path d="M68 33l17 17-17 17" stroke="#2230a0" transform="translate(0 1.600)" /><path d="M56 25 44 75" stroke="#7d8098" transform="translate(0 1.600)" /><path d="M32 33 15 50l17 17" stroke="url(#fa1)" /><path d="M68 33l17 17-17 17" stroke="url(#fa2)" /><path d="M56 25 44 75.010" stroke="url(#fa3)" /></g><g stroke="#fff" strokeWidth="2.400" strokeOpacity=".6" transform="translate(-1.600 -2.200)"><path d="M31 34 16.500 48.500M68.500 34 82 47.500M55.800 27l-3.600 15" /></g></g></>,
  sec: <><defs><linearGradient id="fb1" x2=".5" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#b9e8d0" /></linearGradient><linearGradient id="fb2" x2="0" y2="1"><stop stopColor="#4ff0ae" /><stop offset="1" stopColor="#14b574" /></linearGradient><linearGradient id="fb3" x2="0" y2="1"><stop stopColor="#1fc484" /><stop offset="1" stopColor="#067a4d" /></linearGradient></defs>
    <path d="M50 12c10 7.500 20 10.500 31 11.200v23.300C81 66 68 80.500 50 88 32 80.500 19 66 19 46.500V23.200C30 22.500 40 19.500 50 12Z" fill="#003d27" fillOpacity=".55" transform="translate(0 4)" /><path d="M50 12c10 7.500 20 10.500 31 11.200v23.300C81 66 68 80.500 50 88 32 80.500 19 66 19 46.500V23.200C30 22.500 40 19.500 50 12Z" fill="url(#fb1)" stroke="url(#fb1)" strokeWidth="3" strokeLinejoin="round" />
    <path d="M50 20.500v58.700C35 72.300 26 61 26 46.500V29.600c8.600-1 16.500-3.800 24-9.100Z" fill="url(#fb2)" /><path d="M50 20.500v58.700C65 72.300 74 61 74 46.500V29.600c-8.600-1-16.500-3.800-24-9.100Z" fill="url(#fb3)" /><path d="M29 32.500c7.500-1 14-3.200 20-7" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="2.200" strokeLinecap="round" />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="9"><path d="m37 50 9.500 9.500L64 41" stroke="#003d27" strokeOpacity=".5" transform="translate(0 3.200)" /><path d="m37 50 9.500 9.500L64 41" stroke="#fff" /></g></>,
  sql: <><defs><linearGradient id="fc1"><stop stopColor="#4a93e6" /><stop offset=".28" stopColor="#dff4ff" /><stop offset=".62" stopColor="#7cc4fb" /><stop offset="1" stopColor="#2a68c4" /></linearGradient><linearGradient id="fc2" x2=".8" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#9bd6ff" /></linearGradient></defs>
    <ellipse cx="50" cy="80" rx="31" ry="10" fill="#041a4a" fillOpacity=".5" />{[63, 44.500, 26].map((y, i) => <g key={y}><path d={`M19 ${y}v10.500c0 5.500 13.900 10 31 10s31-4.500 31-10V${y}Z`} fill="url(#fc1)" /><path d={`M19 ${y + 10.500}c0 5.500 13.900 10 31 10s31-4.500 31-10`} fill="none" stroke="#0d3a86" strokeOpacity=".55" strokeWidth="1.800" /><ellipse cx="50" cy={y} rx="31" ry="10" fill={i === 2 ? 'url(#fc2)' : '#1c56ab'} />{i === 2 && <ellipse cx="50" cy={y} rx="21" ry="6" fill="#5fb2f5" fillOpacity=".55" />}<circle cx="70" cy={y + 13.500} r="2.700" fill={['#ffd60a', '#5dffb0', '#5dffb0'][i]} stroke="#0d3a86" strokeOpacity=".5" /></g>)}</>,
  web: <><defs><linearGradient id="fd1" x2="1" y2=".7"><stop stopColor="#fff" /><stop offset=".5" stopColor="#f3ecff" /><stop offset=".51" stopColor="#d9c9ff" /><stop offset="1" stopColor="#bda3f7" /></linearGradient><linearGradient id="fd2" x2="1" y2="0"><stop stopColor="#ffd36b" /><stop offset="1" stopColor="#ff9a3d" /></linearGradient></defs>
    <path d="M13 34C18 67 40 86 78 84" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3.400" strokeLinecap="round" /><g transform="rotate(45 52 46)"><g fill="#2c0a72" fillOpacity=".45" transform="translate(3 3)"><path d="M52 90C46 74 36 66 35 50l6-22h22l6 22C68 66 58 74 52 90Z" /><rect x="38" y="10" width="28" height="16" rx="5" /></g><path d="M52 90C46 74 36 66 35 50l6-22h22l6 22C68 66 58 74 52 90Z" fill="url(#fd1)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /><rect x="38" y="10" width="28" height="16" rx="5" fill="url(#fd2)" /><path d="M43 14.500h12" stroke="#fff" strokeOpacity=".8" strokeWidth="2.400" strokeLinecap="round" /><path d="M52 86V56" stroke="#5a2fc0" strokeWidth="3" strokeLinecap="round" /><circle cx="52" cy="51" r="5.600" fill="#5a2fc0" /></g>
    {[[13, 34], [78, 84]].map(([x, y]) => <g key={x}><rect x={x - 5.500} y={y - 4} width="11" height="11" rx="2.800" fill="#2c0a72" fillOpacity=".45" /><rect x={x - 5.500} y={y - 5.500} width="11" height="11" rx="2.800" fill="#fff" /><rect x={x - 2.500} y={y - 2.500} width="5" height="5" rx="1.200" fill="#ff5ea8" /></g>)}</>,
};
/** Irama tiap ikon: jangkauan ayun (em), lama ayun (detik), putaran (derajat), dan kedalaman. Angkanya sengaja tidak seirama. */
const BEAT = [{ ax: .12, ay: .13, tx: 9.1, ty: 6.7, r: 4.200, tr: 8.300, z: 1 }, { ax: .16, ay: .1, tx: 10.700, ty: 7.900, r: 3.600, tr: 9.700, z: .62 }, { ax: .11, ay: .14, tx: 8.300, ty: 7.300, r: 4, tr: 10.900, z: 1.250 }, { ax: .13, ay: .15, tx: 11.300, ty: 6.100, r: 4.600, tr: 7.700, z: .85 }];
const body = () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, s: 1, vs: 0, tx: 0, ty: 0, f: 1, hover: false, down: false, drag: false, px: 0, py: 0, ox: 0, oy: 0, home: { x: 0, y: 0, w: 1, h: 1 } as Rect, room: { l: 0, r: 0, u: 0, d: 0 } as Room });
const rel = (e: Element, p: DOMRect): Rect => { const r = e.getBoundingClientRect(); return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height }; };

/** Empat keahlian mengambang seperti stiker, lalu masuk ke folder di dalam kalimat.
    Lapisan luar (.abtool) hanya mengurus jalur ke folder; lapisan dalam (.abfl) mengapung, jadi keduanya tidak berebut transform. */
export function SkillFloat({ packed, on, at, wake }: { packed: boolean; on: boolean; at: RefObject<number>; wake: RefObject<() => void> }) {
  const { lang, motion } = useApp(), live = motion && !prefersReduced();
  const box = useRef<HTMLDivElement>(null), dirty = useRef(true); const [B] = useState(() => data.skills.map(body)), [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useEffect(() => { // hitung jalur ke folder dari posisi asli; lebar tile cuaca bisa masih bergerak, jadi diukur ulang setelah tenang
    const go = () => { dirty.current = true; const el = box.current, f = el?.parentElement?.querySelector<HTMLElement>('.fold'); if (!el || !f) return; const r = f.getBoundingClientRect(); el.querySelectorAll<HTMLElement>('.abtool').forEach((e, i) => { const p = el.getBoundingClientRect(), s = r.width * 0.36 / e.offsetWidth; const x = r.left - p.left + r.width * (i % 2 ? 0.7 : 0.3), y = r.top - p.top + r.height * (i > 1 ? 0.7 : 0.3); for (const [k, v] of [['--tx', `${Math.round(x - e.offsetLeft - e.offsetWidth / 2)}px`], ['--ty', `${Math.round(y - e.offsetTop - e.offsetWidth / 2)}px`], ['--ts', s.toFixed(3)]]) if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); }); };
    go(); const o = new ResizeObserver(go); box.current?.parentElement?.querySelectorAll('.abt').forEach((e) => o.observe(e)); return () => o.disconnect(); // selama tile melebar, titik tujuannya ikut diukur ulang
  });
  useEffect(() => {
    const el = box.current; if (!el || !on || !live) return;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches, root = el.parentElement!;
    const T = [...el.querySelectorAll<HTMLElement>('.abtool')].map((e) => ({ e, fl: e.querySelector<HTMLElement>('.abfl')!, b: e.querySelector<HTMLElement>('b')!, g: e.querySelector<SVGElement>('svg')!, sh: e.querySelector<HTMLElement>('.absh')!, lb: e.querySelector<HTMLElement>('small')! }));
    let raf = 0, last = 0, seen = -1e9, lastP = at.current, pv = 0, mx = 0, my = 0, u = 76; const m = { x: 0, y: 0, vx: 0, vy: 0, t: 0, in: false };
    /** Ruang gerak tiap ikon diukur dari teks, bilah atas, dan tepi layar yang sebenarnya, jadi ikon tidak pernah menabrak kalimat. */
    const measure = () => {
      dirty.current = false; const p = el.getBoundingClientRect(); u = parseFloat(getComputedStyle(el).fontSize);
      const words = [...root.querySelectorAll('.abtext p > span')].map((w) => { const r = rel(w, p), cut = w.firstElementChild?.classList.contains('abt') ? 0 : r.h * .12; return { x: r.x, y: r.y + cut, w: r.w, h: r.h - cut }; });
      const nav = document.querySelector('.cap'), top = nav ? rel(nav, p) : null, foot = root.querySelector<HTMLElement>('.abfoot[data-on=true]');
      const homes = T.map(({ e, lb }, i) => { const w = e.offsetWidth, h = w * 1.140, a = Math.abs(parseFloat(getComputedStyle(e).getPropertyValue('--r'))) * Math.PI / 180, lw = lb.offsetWidth * Math.cos(a) + lb.offsetHeight * Math.sin(a), lh = lb.offsetHeight * Math.cos(a) + lb.offsetWidth * Math.sin(a) * .5, cx = e.offsetLeft + w / 2, cy = e.offsetTop + w / 2; B[i].home = { x: e.offsetLeft, y: e.offsetTop, w, h: w }; return [{ x: cx - h / 2, y: cy - h / 2, w: h, h }, { x: cx - lw / 2, y: cy + w / 2, w: lw, h: lh + w * .08 }]; });
      T.forEach((_, i) => { const walls = [...words, ...(foot ? [rel(foot, p)] : []), ...homes.filter((_, j) => j !== i).flat()]; B[i].room = reach(homes[i], walls, { x: 6, y: top ? top.y + top.h + 4 : 6, w: p.width - 12, h: p.height - (top ? top.y + top.h + 4 : 6) - 6 }, u * 2.200); });
    };
    const step = (now: number) => {
      const dt = Math.min(.033, (now - last) / 1000 || .016), t = now / 1000; last = now;
      if (dirty.current && now - seen > 120) { seen = now; measure(); }
      const p = at.current; pv += ((p - lastP) / dt - pv) * (1 - Math.exp(-dt * 9)); lastP = p; // laju gulir: ikon tertinggal sebentar lalu menyusul
      const e5 = 1 - Math.exp(-dt * 5); mx += ((m.in ? m.x / innerWidth * 2 - 1 : 0) - mx) * e5; my += ((m.in ? m.y / innerHeight * 2 - 1 : 0) - my) * e5;
      let busy = false;
      T.forEach(({ e, fl, b, g, sh }, i) => {
        const q = B[i], c = BEAT[i], k = +e.style.getPropertyValue('--k') || 0, goal = Math.max(0, 1 - k * 1.500);
        if (goal <= 0 && q.f === 0) return; busy = true;
        q.f += (goal - q.f) * (1 - Math.exp(-dt * 16)); if (goal <= 0 && q.f < .004) q.f = 0; e.toggleAttribute('data-free', q.f > .6);
        const w = q.home.w, d = drift(t, i, c); let gx = d.x * u - mx * c.z * u * .17, gy = d.y * u - my * c.z * u * .12 + Math.max(-.55, Math.min(.55, -pv * .9)) * c.z * u, lx = 0, ly = 0;
        if (m.in && fine) { const dx = m.x - (q.home.x + w / 2 + q.x), dy = m.y - (q.home.y + w / 2 + q.y), n = Math.max(0, 1 - Math.hypot(dx, dy) / (w * 2)); gx += dx * n * .14; gy += dy * n * .14; const l = q.hover || q.drag ? 1 : n; lx = Math.max(-1, Math.min(1, dx / w * 1.700)) * l; ly = Math.max(-1, Math.min(1, dy / w * 1.700)) * l; }
        if (q.drag) { gx = q.px; gy = q.py; }
        [q.x, q.vx] = spring(q.x, q.vx, gx, q.drag ? 420 : 52, q.drag ? 34 : 7.500, dt); [q.y, q.vy] = spring(q.y, q.vy, gy, q.drag ? 420 : 52, q.drag ? 34 : 7.500, dt);
        [q.r, q.vr] = spring(q.r, q.vr, d.r + Math.max(-15, Math.min(15, q.vx * .022)) + lx * 4, 90, 9, dt); [q.s, q.vs] = spring(q.s, q.vs, q.drag ? 1.140 : q.down ? .92 : q.hover ? 1.110 : 1, 260, 15, dt);
        const e9 = 1 - Math.exp(-dt * 10); q.tx += (-ly * 17 + d.tx - q.tx) * e9; q.ty += (lx * 19 + d.ty - q.ty) * e9;
        const f = q.f, X = soft(q.x, q.room.l, q.room.r) * f, Y = soft(q.y, q.room.u, q.room.d) * f, up = (q.s - 1) * f, lift = up * 6 + (d.y / c.ay) * -.12 * f;
        fl.style.translate = `${X.toFixed(2)}px ${Y.toFixed(2)}px`; fl.style.transform = `rotate(${(q.r * f).toFixed(2)}deg)`;
        b.style.transform = `perspective(${(w * 5).toFixed(0)}px) rotateX(${(q.tx * f).toFixed(2)}deg) rotateY(${(q.ty * f).toFixed(2)}deg) scale(${(1 + up).toFixed(4)})`;
        g.style.transform = `translate(${(q.ty * f * w * .0022).toFixed(2)}px,${(-q.tx * f * w * .0022).toFixed(2)}px)`; // simbol bergeser sedikit di atas ubinnya, jadi terasa punya jarak
        sh.style.transform = `translate(${(-q.ty * f * w * .005).toFixed(2)}px,${(w * .07 * lift).toFixed(2)}px) scale(${(1 + lift * .1).toFixed(3)})`; sh.style.opacity = Math.max(.3, Math.min(1, .8 - lift * .3)).toFixed(3);
      });
      raf = busy ? requestAnimationFrame(step) : 0; // sudah tersimpan di folder: berhenti total sampai dibuka lagi
    };
    const kick = () => { if (!raf) { last = performance.now(); lastP = at.current; raf = requestAnimationFrame(step); } };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; const dt = Math.max(8, e.timeStamp - m.t) / 1000; if (m.in) { m.vx = (e.clientX - m.x) / dt; m.vy = (e.clientY - m.y) / dt; } m.t = e.timeStamp; m.x = e.clientX; m.y = e.clientY; m.in = true;
      B.forEach((q) => { if (!q.down) return; const dx = m.x - q.ox, dy = m.y - q.oy; if (!q.drag && Math.hypot(dx, dy) < 4) return; if (!q.drag) { q.drag = true; q.ox -= q.x; q.oy -= q.y; } q.px = m.x - q.ox; q.py = m.y - q.oy; });
    };
    const away = () => { m.in = false; }, cap = (v: number, n: number) => Math.max(-n, Math.min(n, v));
    const off = T.map(({ b }, i) => {
      const q = B[i], s = new AbortController(), o = { signal: s.signal };
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; q.hover = true; if (!q.drag) { q.vx += cap(m.vx * .22, u * 3.200); q.vy += cap(m.vy * .22, u * 3.200); q.vr += cap(m.vx * .12, 90); } }, o); // kursor yang lewat ikut mendorong
      b.addEventListener('pointerleave', () => { q.hover = false; }, o);
      b.addEventListener('mousedown', (e) => e.preventDefault(), o); // menyeret tidak ikut menyorot teks
      b.addEventListener('pointerdown', (e) => { if (e.button) return; q.down = true; q.ox = e.clientX; q.oy = e.clientY; if (e.pointerType !== 'touch') b.setPointerCapture(e.pointerId); }, o);
      const end = (e: PointerEvent, tap: boolean) => { if (!q.down) return; if (tap && !q.drag) { const r = b.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; q.vx -= dx * u * 7; q.vy -= (dy + .55) * u * 5; q.vr += (dx < 0 ? -1 : 1) * 110; q.vs += 2.600; } q.down = q.drag = false; };
      b.addEventListener('pointerup', (e) => end(e, true), o); b.addEventListener('pointercancel', (e) => end(e, false), o); b.addEventListener('lostpointercapture', (e) => end(e, false), o); return () => s.abort();
    });
    addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', away); wake.current = kick; dirty.current = true; el.dataset.live = ''; kick();
    return () => { cancelAnimationFrame(raf); raf = 0; removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', away); off.forEach((f) => f()); wake.current = () => {}; delete el.dataset.live; B.forEach((q) => { q.hover = q.down = q.drag = false; }); T.forEach(({ e }) => e.removeAttribute('data-free')); };
  }, [on, live, lang, B, at, wake]);
  useEffect(() => { if (live) return; box.current?.querySelectorAll<HTMLElement>('.abfl, .abfl b, .abfl svg, .absh').forEach((e) => { e.style.translate = e.style.transform = e.style.opacity = ''; }); }, [live]);
  return <div className="abtools" ref={box} data-packed={packed} data-on={on} aria-hidden="true">{data.skills.map((s, i) => <span key={s.id} className={`abtool at${i}`}><span className={`abfl k-${s.id}`}><i className="absh" /><b><svg viewBox="0 0 100 100">{ART[s.id]}</svg></b><small>{s.label[lang]}</small></span></span>)}</div>;
}
