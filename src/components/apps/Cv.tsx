import { useEffect, useRef, useState } from 'react';
import { own } from '../../lib/asset';
import { reach } from '../../lib/contact';
import { useApp } from '../../lib/ctx';
import profile from '../../content/profile.json';
import { CvSheet } from './CvSheet';
import { Down, Mail, Minus, Plus } from '../icons';

const FILE = 'CV_ATS_Fajar_Heryanto_Saputra_Revisi.pdf', W = 1820, H = 2573, STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
export const zoomTo = (z: number, d: 1 | -1) => (d > 0 ? STEPS.find((s) => s > z + 0.01) ?? 3 : [...STEPS].reverse().find((s) => s < z - 0.01) ?? 0.5);
/** Halaman ditampilkan dari gambar yang dibuat dari PDF aslinya, jadi sama di semua peramban. Tombol unduh memberi berkas PDF asli tanpa perubahan. */
export function Cv() {
  const { t, lang } = useApp(), [z, setZ] = useState(1), box = useRef<HTMLDivElement>(null), mid = useRef<{ x: number; y: number } | null>(null);
  const zoom = (n: number) => { const b = box.current; if (b) mid.current = { x: (b.scrollLeft + b.clientWidth / 2) / b.scrollWidth, y: (b.scrollTop + b.clientHeight / 2) / b.scrollHeight }; setZ(n); };
  useEffect(() => { const b = box.current, m = mid.current; if (b && m) { b.scrollLeft = m.x * b.scrollWidth - b.clientWidth / 2; b.scrollTop = m.y * b.scrollHeight - b.clientHeight / 2; mid.current = null; } }, [z]);
  return <div className="cvw"><header><h2 className="ttl">{t.cvw.title}</h2><div className="cvt" role="group" aria-label={t.cvw.title}><button type="button" aria-label={t.cvw.zoomOut} disabled={z <= 0.5} onClick={() => zoom(zoomTo(z, -1))}><Minus /></button><button type="button" className="cvz" aria-label={`${Math.round(z * 100)}%. ${t.cvw.fit}`} onClick={() => zoom(1)}>{Math.round(z * 100)}%</button><button type="button" aria-label={t.cvw.zoomIn} disabled={z >= 3} onClick={() => zoom(zoomTo(z, 1))}><Plus /></button>{__FULL__.cv ? <a href={own(FILE)} download={FILE}><Down /><span>{t.cvw.download}</span></a> : reach('email') !== 'mailto:' && <a href={`${reach('email')}?subject=${encodeURIComponent(t.cvw.subject)}`} aria-label={t.cvw.ask}><Mail /><span>{t.cvw.ask}</span></a>}</div></header>
    <div className="cvs" ref={box} tabIndex={0} role="group" aria-label={__FULL__.cv ? t.cvw.page : t.cvw.sheet} onKeyDown={(e) => { if (e.key === '+' || e.key === '=') zoom(zoomTo(z, 1)); if (e.key === '-') zoom(zoomTo(z, -1)); }} onWheel={(e) => { if (e.ctrlKey) zoom(Math.max(0.5, Math.min(3, z * Math.exp(-e.deltaY / 300)))); }}>{__FULL__.cv ? <img src={own('cv-page.webp')} width={W} height={H} alt={`${t.cvw.page}. ${profile.headline[lang]}`} style={{ '--z': z } as React.CSSProperties} draggable={false} /> : <CvSheet z={z} />}</div><p className="cvp">{__FULL__.cv ? t.cvw.priv : t.cvw.note}</p></div>;
}
