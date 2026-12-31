import { useCallback, useEffect, useRef } from 'react';
import { K, keyPose, REST, spring, type Pose } from '../lib/key';

const N = 16, AX = ['rx', 'ry', 'lift', 'press'] as const;
const LAYERS = Array.from({ length: N }, (_, i) => i / (N - 1));
/** Tombol 3D: tumpukan irisan tipis membentuk badan yang mengecil ke atas, jadi sisi sampingnya nyata saat menoleh. */
export function Key3D({ kind, label, motion, onClick }: { kind: 'phone' | 'web'; label: string; motion: boolean; onClick: () => void }) {
  const btn = useRef<HTMLButtonElement>(null), body = useRef<HTMLSpanElement>(null);
  const q = useRef({ cur: { ...REST }, vel: { rx: 0, ry: 0, lift: 0, press: 0 }, nx: 0, ny: 0, on: false, down: false, raf: 0, last: 0 });
  const paint = useCallback((p: Pose) => {
    const el = btn.current; if (!el || !body.current) return;
    body.current.style.transform = `translateY(${(-0.026 * p.lift).toFixed(4)}em) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg)`;
    const s = el.style; s.setProperty('--sq', (1 - 0.5 * p.press).toFixed(3)); s.setProperty('--lift', p.lift.toFixed(3));
    s.setProperty('--sx', `${(-p.ry * 0.0035).toFixed(4)}em`); s.setProperty('--lx', `${(50 + p.ry * 2.6).toFixed(1)}%`); s.setProperty('--ly', `${(8 + (26 - p.rx) * 2.4).toFixed(1)}%`);
  }, []);
  const kick = useCallback(() => {
    const m = q.current; if (m.raf) return; m.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - m.last) / 1000)); m.last = now; let still = true;
      const to = keyPose(m.nx, m.ny, m.on, m.down);
      for (const a of AX) { [m.cur[a], m.vel[a]] = spring(m.cur[a], m.vel[a], to[a], dt, a === 'press' ? 1100 : K.k, a === 'press' ? 56 : K.d); const e = a[0] === 'r' ? 0.03 : 0.003; if (Math.abs(to[a] - m.cur[a]) > e || Math.abs(m.vel[a]) > e * 12) still = false; }
      if (still) { m.cur = to; m.vel = { rx: 0, ry: 0, lift: 0, press: 0 }; }
      paint(m.cur); m.raf = still ? 0 : requestAnimationFrame(step);
    };
    m.raf = requestAnimationFrame(step);
  }, [paint]);
  useEffect(() => { const m = q.current; paint(m.cur); return () => { cancelAnimationFrame(m.raf); m.raf = 0; }; }, [paint]);
  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(), m = q.current; m.nx = ((e.clientX - r.left) / r.width) * 2 - 1; m.ny = ((e.clientY - r.top) / r.height) * 2 - 1; };
  const set = (on: boolean, down = false) => { const m = q.current; m.on = on && motion; m.down = down && motion; if (motion) kick(); };
  return (
    <button ref={btn} type="button" className={`key ${kind}`} aria-label={label} onClick={onClick}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { at(e); set(true); } }} onPointerMove={(e) => { if (e.pointerType === 'mouse' || q.current.down) { at(e); set(true, q.current.down); } }}
      onPointerLeave={() => set(false)} onPointerCancel={() => set(false)} onPointerDown={(e) => { at(e); set(true, true); }} onPointerUp={(e) => set(e.pointerType === 'mouse')}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { q.current.nx = 0; q.current.ny = 0.35; set(true); } }} onBlur={() => set(false)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') set(true, true); }} onKeyUp={() => set(true)}>
      <span className="kshadow" /><span className="kbody" ref={body}>{LAYERS.map((t) => <i key={t} style={{ '--t': t } as React.CSSProperties} />)}<span className="kface"><span className="glyph" /></span></span>
    </button>
  );
}
