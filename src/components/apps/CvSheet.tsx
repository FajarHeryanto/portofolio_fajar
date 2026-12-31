import certs from '../../content/certificates.json';
import profile from '../../content/profile.json';
import { reach, REACHES } from '../../lib/contact';
import { useApp } from '../../lib/ctx';
import { STEPS } from '../../lib/life';
/** CV untuk build publik: disusun dari data profil di situs ini, tanpa nomor telepon. PDF lengkapnya tidak ikut di build publik. */
export function CvSheet({ z }: { z: number }) {
  const { t, lang } = useApp(), step = (k: string[]) => STEPS.filter((s) => k.includes(s.kind)).reverse().map((s) => <li key={s.id}><b>{s.role[lang]}</b><em>{s.label.from ? `${s.label.from.slice(0, 4)}${s.label.from.slice(0, 4) === s.label.to.slice(0, 4) ? '' : `–${s.label.to.slice(0, 4)}`}` : s.label.to}</em><span>{s.at[lang]}</span>{s.points.length > 0 && <ul>{s.points.map((p) => <li key={p.id}>{p[lang]}</li>)}</ul>}</li>);
  return <article className="cvd" style={{ '--z': z } as React.CSSProperties} aria-label={t.cvw.sheet}><h3>{profile.name}</h3><p>{profile.headline[lang]}. {profile.location.label[lang]}.</p><p className="cvl">{REACHES.map((r) => <a key={r.id} href={reach(r.id)} {...(r.id === 'email' ? {} : { target: '_blank', rel: 'noreferrer noopener' })}>{r.id === 'email' ? r.handle : `${r.name}: ${r.handle}`}</a>)}</p><p>{profile.about[lang]}</p>
    <h4>{t.education}</h4><ol>{step(['education'])}</ol><h4>{t.experience}</h4><ol>{step(['work', 'organization'])}</ol>
    <h4>{t.no.skills}</h4><dl>{profile.skills.map((s) => <div key={s.id}><dt>{s.label[lang]}</dt><dd>{s.items[lang].join(', ')}</dd></div>)}</dl>
    <h4>{t.certificates} ({certs.length})</h4><ul className="cvc">{certs.map((c) => <li key={c.id}>{c.title} <span>{c.issuer}</span></li>)}</ul></article>;
}
