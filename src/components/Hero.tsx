import { useApp } from '../lib/ctx';
import { Key3D } from './Key3D';
import { Memoji } from './Memoji';
import { Part, useCycle } from './Verb';
import { Sticker } from './Sticker';
import { STICKERS } from './stickers';
import { Arrow } from './icons';
import type { Category } from '../lib/finder';

export function Hero({ active, ready, live, onWork, onChat }: { active: boolean; ready: boolean; live: boolean; onWork: (c?: Category) => void; onChat: () => void }) {
  const { t, motion, lang } = useApp(); const s = useCycle(lang, motion, active && live);
  return (
    <section className="hero" inert={!active || !ready} aria-label={t.heroLabel}>
      <h1 className="sr">{t.h1}</h1>
      <div className="stickers">{STICKERS.map((d) => <Sticker key={d.id} s={d} motion={motion} />)}</div>
      <div className="hero-in">
        <div className="head" data-cycle={s.c} data-typing={s.m === 'code' && s.n > 1}>
          <p><span>{t.hi}</span><span>{t.im}</span><Memoji /><span>Fajar.</span></p>
          <p><span className="dim">{t.i}</span><Part s={s} lang={lang} slot="verb" />
            <Key3D kind="phone" label={t.apps} motion={motion} onClick={() => onWork('Mobile')} /><Part s={s} lang={lang} slot="after" /></p>
          <p><span className="l3"><Part s={s} lang={lang} slot="lead" />
            <Key3D kind="web" label={t.websites} motion={motion} onClick={() => onWork('Web')} /><Part s={s} lang={lang} slot="last" /></span>
            <button type="button" className="sayhi" onClick={onChat}><i />{t.sayHi}</button></p>
        </div>
        <div className="cta"><button type="button" className="primary" onClick={() => onWork()}>{t.seeWork}<Arrow /></button><p>{t.tagline[0]}<br />{t.tagline[1]}</p></div>
      </div>
    </section>
  );
}
