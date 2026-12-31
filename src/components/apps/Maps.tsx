import { useRef, useState } from 'react';
import { useApp } from '../../lib/ctx';
import profile from '../../content/profile.json';
import { CityMap } from '../art';
import { Minus, Pin2, Plus } from '../icons';

const cap = (v: number, z: number) => Math.max(-(z - 1) * 50, Math.min((z - 1) * 50, v));
/** Ilustrasi kota. Tidak ada lokasi perangkat, alamat, kunci API, atau peta sungguhan. */
export function Maps() {
  const { t, lang } = useApp(), [v, set] = useState({ x: 0, y: 0, z: 1.3 }), el = useRef<HTMLDivElement>(null), g = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const to = (p: Partial<typeof v>) => set((o) => { const n = { ...o, ...p }, z = Math.max(1, Math.min(3, n.z)); return { z, x: cap(n.x, z), y: cap(n.y, z) }; });
  return <div className="mps2" ref={el} role="group" aria-label={t.ma.drag} tabIndex={0}
    onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); g.current = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y }; }} onPointerMove={(e) => { const d = g.current; if (!d) return; const b = el.current!; to({ x: d.vx + ((e.clientX - d.x) / b.clientWidth) * 100, y: d.vy + ((e.clientY - d.y) / b.clientHeight) * 100 }); }} onPointerUp={() => { g.current = null; }} onPointerCancel={() => { g.current = null; }}
    onKeyDown={(e) => { const k = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]; if (k && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); to({ x: v.x + k[0], y: v.y + k[1] }); } if (e.key === '+' || e.key === '=') to({ z: v.z * 1.25 }); if (e.key === '-') to({ z: v.z / 1.25 }); }}>
    <div className="mpc" style={{ transform: `translate(${v.x}%, ${v.y}%) scale(${v.z})` }}><CityMap wide /><i className="pin" style={{ scale: `${1.4 / v.z}` }} /></div>
    <h2 className="mpl"><Pin2 />{profile.location.label[lang]}</h2><p className="mpn">{t.ma.city}. {t.ma.note}.</p>
    <div className="mpz"><button type="button" className="round" aria-label={t.ma.zoomIn} disabled={v.z >= 3} onClick={() => to({ z: v.z * 1.4 })}><Plus /></button><button type="button" className="round" aria-label={t.ma.zoomOut} disabled={v.z <= 1} onClick={() => to({ z: v.z / 1.4 })}><Minus /></button><button type="button" className="round" aria-label={t.ma.reset} onClick={() => to({ x: 0, y: 0, z: 1.3 })}><Pin2 /></button></div>
  </div>;
}
