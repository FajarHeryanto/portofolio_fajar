import { useCallback, useEffect, useRef, useState } from 'react';
import { asset } from '../lib/asset';
import { nextMemoji, type MemojiEvent, type MemojiState } from '../lib/memoji';
import { useApp } from '../lib/ctx';

/** Diam sampai pointer masuk area wajah (elips), satu siklus per hover, kembali netral saat pointer pergi. */
export function Memoji() {
  const { t, motion } = useApp();
  const [st, set] = useState<MemojiState>('idle');
  const v = useRef<HTMLVideoElement>(null), run = useRef(0);
  const send = useCallback((e: MemojiEvent) => set((s) => nextMemoji(s, e)), []);
  useEffect(() => {
    const el = v.current; if (!el) return;
    const mine = ++run.current;
    if (st === 'playing') { el.currentTime = 0; el.play().catch(() => { if (run.current === mine) send('fail'); }); return; }
    const id = setTimeout(() => { if (run.current === mine) { el.pause(); el.currentTime = 0; } }, 300); // tunggu poster menutup dulu
    return () => clearTimeout(id);
  }, [st, send]);
  const go = (e: MemojiEvent) => { if (motion || e === 'leave') send(e); };
  return (
    <span className="memoji" data-state={st}>
      <video ref={v} src={asset('memoji-tile.mp4')} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" onEnded={() => send('ended')} />
      <img src={asset('memoji-poster.webp')} alt="" width="520" height="520" draggable={false} />
      <button type="button" className="face" aria-label={t.memoji}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') go('enter'); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') go('leave'); }} onClick={() => go('tap')} />
    </span>
  );
}
