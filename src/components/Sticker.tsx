import { useEffect, useRef } from 'react';
import type { StickerDef } from './stickers';
import { fold } from '../lib/peel';

/** Stiker bisa diseret; ujung yang tertinggal di belakang gerakan terkelupas lalu menempel lagi. */
export function Sticker({ s, motion }: { s: StickerDef; motion: boolean }) {
  const root = useRef<HTMLButtonElement>(null), front = useRef<HTMLSpanElement>(null), flap = useRef<HTMLSpanElement>(null);
  const kick = useRef<() => void>(() => {});
  const m = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, nx: 0.6, ny: 0.8, p: 0, pv: 0, lift: 0, tilt: 0, down: false, hover: false, ox: 0, oy: 0, raf: 0, last: 0 });
  useEffect(() => {
    const q = m.current, rad = (s.r * Math.PI) / 180;
    const paint = () => {
      if (!root.current || !front.current || !flap.current) return;
      root.current.style.transform = `translate(-50%,-50%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) rotate(${(s.r + q.tilt).toFixed(2)}deg) scale(${(1 + q.lift * 0.09).toFixed(3)})`;
      root.current.style.setProperty('--lift', q.lift.toFixed(3));
      if (q.p < 1) { front.current.style.clipPath = 'none'; flap.current.style.display = 'none'; return; }
      const c = Math.cos(-rad), n = Math.sin(-rad), lx = q.nx * c - q.ny * n, ly = q.nx * n + q.ny * c;
      const f = fold(s.w, s.h, lx, ly, q.p);
      front.current.style.clipPath = f.front;
      Object.assign(flap.current.style, { display: 'block', clipPath: f.flap, transform: f.matrix, backgroundImage: f.shade });
    };
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - q.last) / 1000 || 0.016); q.last = now;
      const px = q.x, py = q.y, k = motion ? 1 - Math.exp(-dt * 24) : 1;
      q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k;
      const vx = (q.x - px) / dt, vy = (q.y - py) / dt, a = 1 - Math.exp(-dt * 12);
      q.vx += (vx - q.vx) * a; q.vy += (vy - q.vy) * a;
      const sp = Math.hypot(q.vx, q.vy), size = Math.min(s.w, s.h);
      if (sp > 60) { const b = 1 - Math.exp(-dt * 9); q.nx += (-q.vx / sp - q.nx) * b; q.ny += (-q.vy / sp - q.ny) * b; const l = Math.hypot(q.nx, q.ny) || 1; q.nx /= l; q.ny /= l; }
      const goal = !motion ? 0 : q.down ? size * Math.min(0.72, 0.2 + sp / 1300) : q.hover ? size * 0.1 : 0;
      q.pv += ((goal - q.p) * 210 - q.pv * 21) * dt; q.p = Math.max(0, q.p + q.pv * dt);
      const lg = q.down ? 1 : q.hover ? 0.55 : 0; q.lift += (lg - q.lift) * (1 - Math.exp(-dt * 13));
      q.tilt += ((q.down ? Math.max(-14, Math.min(14, q.vx * 0.012)) : 0) - q.tilt) * (1 - Math.exp(-dt * 10));
      paint();
      const still = !q.down && Math.abs(goal - q.p) < 0.3 && Math.abs(q.pv) < 1 && Math.abs(lg - q.lift) < 0.004 && Math.hypot(q.tx - q.x, q.ty - q.y) < 0.2 && Math.abs(q.tilt) < 0.05;
      q.raf = still ? 0 : requestAnimationFrame(step);
    };
    kick.current = () => { if (!q.raf) { q.last = performance.now(); q.raf = requestAnimationFrame(step); } };
    paint();
    return () => { cancelAnimationFrame(q.raf); q.raf = 0; };
  }, [s, motion]);
  // Saat menempel di akhir pembukaan, ujungnya terkelupas sebentar lalu melekat. Mesin kelupasnya sama dengan saat diseret.
  useEffect(() => { const el = root.current; if (!el || !motion) return; const f = () => { const q = m.current; q.p = Math.min(s.w, s.h) * 0.7; q.pv = 0; q.lift = 1; kick.current(); }; el.addEventListener('peel', f); return () => el.removeEventListener('peel', f); }, [motion, s]);
  const move = (dx: number, dy: number) => {
    const q = m.current, me = root.current, el = me?.parentElement; if (!me || !el) return;
    const w = el.clientWidth, h = el.clientHeight, bx = me.offsetLeft, by = me.offsetTop;
    q.tx = Math.max(30 - bx, Math.min(w - 30 - bx, dx)); q.ty = Math.max(70 - by, Math.min(h - 30 - by, dy)); kick.current();
  };
  return (
    <button ref={root} type="button" className="sticker" data-sticker={s.id} aria-label={`Sticker ${s.id}`} style={{ '--x': `${s.x}%`, '--y': `${s.y}%`, '--mx': `${s.mx}%`, '--my': `${s.my}%`, width: s.w, height: s.h } as React.CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { m.current.hover = true; kick.current(); } }}
      onPointerLeave={() => { m.current.hover = false; kick.current(); }}
      onPointerDown={(e) => { const q = m.current; e.currentTarget.setPointerCapture(e.pointerId); q.down = true; q.ox = e.clientX - q.tx; q.oy = e.clientY - q.ty; kick.current(); }}
      onPointerMove={(e) => { const q = m.current; if (q.down) move(e.clientX - q.ox, e.clientY - q.oy); }}
      onPointerUp={() => { m.current.down = false; kick.current(); }} onPointerCancel={() => { m.current.down = false; kick.current(); }}
      onKeyDown={(e) => { const d = ({ ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); move(m.current.tx + d[0], m.current.ty + d[1]); } }}>
      <span ref={front} style={{ backgroundImage: `url("${s.front}")` }} />
      <span ref={flap} className="flap" style={{ maskImage: `url("${s.back}")`, WebkitMaskImage: `url("${s.back}")` }} />
    </button>
  );
}
