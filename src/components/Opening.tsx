import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { asset, file } from '../lib/asset';
import { useApp, useClock } from '../lib/ctx';
import { rollClock, type Stage } from '../lib/intro';
import { Note } from '../lib/note';
import { openTape } from '../lib/scenes';
import type { Tape } from '../lib/tape';
import chat from '../content/chat.json';

export interface OpeningApi { build: () => Tape }
/** Layar kunci, notifikasi, dan percakapan. Posisinya sepenuhnya ditentukan gulir; di sini hanya ada benda dan teksnya. Avatar, latar kartu, dan teks pesan adalah elemen yang sama sampai menjadi gelembung chat. */
export function Opening({ stage, api, layer, go, refit }: { stage: Stage; api: RefObject<OpeningApi | null>; layer: RefObject<HTMLDivElement | null>; go: () => void; refit: () => boolean }) {
  const { t, lang, motion } = useApp(), { time } = useClock(lang), now = new Date(), root = useRef<HTMLElement>(null), digits = useRef<HTMLParagraphElement>(null);
  const [came, setCame] = useState(stage !== 'lock'), [note] = useState(() => new Note(stage !== 'lock', () => setCame(true))); // digulir balik dari hero: notifikasinya sudah ada, tidak datang dua kali
  useLayoutEffect(() => { api.current = { build: () => openTape(root.current!, layer.current!, note) }; return () => { api.current = null; }; }, [api, layer, note]);
  const again = useRef(refit); useEffect(() => { again.current = refit; });
  useEffect(() => { // font sampai setelah pita dibuat: lebar teksnya berubah, jadi letaknya dihitung ulang begitu gulir diam
    const el = root.current!.querySelector<HTMLElement>('.omsg')!; let w = el.offsetWidth, id = 0; const go = () => { if (!again.current()) id = window.setTimeout(go, 120); }, o = new ResizeObserver(() => { if (Math.abs(el.offsetWidth - w) < 1) return; w = el.offsetWidth; clearTimeout(id); go(); }); o.observe(el); return () => { clearTimeout(id); o.disconnect(); };
  }, []);
  const point = (on: boolean) => (e: React.PointerEvent) => { if (e.pointerType === 'mouse' || !on) { note.hover = on; note.kick(); } };
  useEffect(() => { // hiasan sekali saat dibuka: digit jam mengunci. Tidak menahan gulir dan tidak memindahkan apa pun.
    const el = digits.current; if (!el || !motion || scrollY > 4) return; const b = window.__boot; window.__boot = 0; let k = b ? Math.floor((performance.now() - b) / 58) : 0; if (k > 11) return; let id = 0; const tick = () => { el.dataset.roll = rollClock(el.dataset.t ?? '', k, 11); if (++k > 11) { clearInterval(id); delete el.dataset.roll; } }; id = window.setInterval(tick, 58); if (b) tick(); return () => { clearInterval(id); delete el.dataset.roll; };
  }, [motion]);
  useEffect(() => { const id = setTimeout(() => document.documentElement.style.removeProperty('--boot'), 1000); return () => clearTimeout(id); }, []); // bila pembukaan diputar ulang, jam masuk seperti biasa
  const clock = time, m = chat.opening;
  return (
    <section ref={root} className="open" data-stage={stage} aria-label={t.introLabel}>
      <div className="olock"><div className="oclock"><p className="odate">{now.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><p className="otime" ref={digits} data-t={clock}><span>{clock}</span></p></div></div>
      <div className="onote" data-came={came}>
      <button type="button" className="ocard" disabled={!(stage === 'notification' || (stage === 'lock' && came))} onClick={go} onPointerEnter={point(true)} onPointerLeave={point(false)}><span className="sr">{`Fajar: ${m[0].text![lang]} ${t.openMsg}`}</span><span className="ofill" /><span className="osender" aria-hidden="true">Fajar</span><span className="owhen" aria-hidden="true">{t.now}</span></button>
      <p className="omsg" aria-hidden={stage !== 'chat'}>{m[0].text![lang]}</p>
      <div className="oav"><div className="oavi"><img src={asset('memoji-poster.webp')} alt="" width="520" height="520" /></div><img className="obadge" src={file('dock/messages.webp')} alt="" width="192" height="192" /></div>
      </div>
      <p className="ohead"><strong>Fajar</strong><span>{t.online}</span><small className="sr">{t.scripted}</small></p>
      <p className="oreply" aria-hidden={stage !== 'chat'}>{m[1].text![lang]}</p>
      <p className="otyping" aria-hidden="true"><i /><i /><i /></p>
    </section>
  );
}
