import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { asset } from '../lib/asset';
import { useApp, useClock } from '../lib/ctx';
import { rollClock, type Stage } from '../lib/intro';
import { openTape } from '../lib/scenes';
import type { Tape } from '../lib/tape';
import chat from '../content/chat.json';
import { Bubble } from './icons';

export interface OpeningApi { build: () => Tape }
/** Layar kunci, notifikasi, dan percakapan. Posisinya sepenuhnya ditentukan gulir; di sini hanya ada benda dan teksnya. Avatar, latar kartu, dan teks pesan adalah elemen yang sama sampai menjadi gelembung chat. */
export function Opening({ stage, api, layer, go }: { stage: Stage; api: RefObject<OpeningApi | null>; layer: RefObject<HTMLDivElement | null>; go: () => void }) {
  const { t, lang, motion } = useApp(), { time } = useClock(lang), now = new Date(), root = useRef<HTMLElement>(null), digits = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => { api.current = { build: () => openTape(root.current!, layer.current!) }; return () => { api.current = null; }; }, [api, layer]);
  useEffect(() => { // hiasan sekali saat dibuka: digit jam mengunci. Tidak menahan gulir dan tidak memindahkan apa pun.
    const el = digits.current; if (!el || !motion || scrollY > 4) return; const b = window.__boot; window.__boot = 0; let k = b ? Math.floor((performance.now() - b) / 58) : 0; if (k > 11) return; let id = 0; const tick = () => { el.dataset.roll = rollClock(el.dataset.t ?? '', k, 11); if (++k > 11) { clearInterval(id); delete el.dataset.roll; } }; id = window.setInterval(tick, 58); if (b) tick(); return () => { clearInterval(id); delete el.dataset.roll; };
  }, [motion]);
  useEffect(() => { const id = setTimeout(() => document.documentElement.style.removeProperty('--boot'), 1000); return () => clearTimeout(id); }, []); // bila pembukaan diputar ulang, jam masuk seperti biasa
  const clock = time, m = chat.opening;
  return (
    <section ref={root} className="open" data-stage={stage} aria-label={t.introLabel}>
      <div className="olock"><div className="oclock"><p className="odate">{now.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><p className="otime" ref={digits} data-t={clock}><span>{clock}</span></p></div></div>
      <button type="button" className="ocard" disabled={stage !== 'notification'} onClick={go}><span className="sr">{`Fajar: ${m[0].text![lang]} ${t.openMsg}`}</span><span className="ofill" /><span className="osender" aria-hidden="true">Fajar</span><span className="owhen" aria-hidden="true">{t.now}</span></button>
      <p className="omsg" aria-hidden={stage !== 'chat'}>{m[0].text![lang]}</p>
      <div className="oav"><div className="oavi"><img src={asset('memoji-poster.webp')} alt="" width="520" height="520" /></div><span className="obadge"><Bubble /></span></div>
      <p className="ohead"><strong>Fajar</strong><span>{t.online}</span><small className="sr">{t.scripted}</small></p>
      <p className="oreply" aria-hidden={stage !== 'chat'}>{m[1].text![lang]}</p>
      <p className="otyping" aria-hidden="true"><i /><i /><i /></p>
    </section>
  );
}
