import type { Lang, Project } from './finder';
import type { Dict } from './i18n';
import { reach, REACHES } from './contact';
import { focus } from './life';
import profile from '../content/profile.json';
/** Terminal simulasi: tabel perintah tetap. Tidak ada eval, shell, atau jaringan; masukan yang tidak dikenal hanya ditampilkan kembali sebagai teks. */
export const COMMANDS = ['help', 'about', 'projects', 'skills', 'certificates', 'contact', 'clear'] as const;
export type Cmd = (typeof COMMANDS)[number];
export interface Out { a: string; b?: string; href?: string; tone?: 'dim' | 'bad' }
export function run(input: string, o: { t: Dict; lang: Lang; projects: Project[]; certs: { title: string; issuer: string }[] }): Out[] | 'clear' {
  const word = input.trim(), cmd = word.toLowerCase().split(/\s+/)[0] as Cmd, { t, lang } = o;
  switch (cmd) {
    case 'clear': return 'clear';
    case 'help': return COMMANDS.map((k) => ({ a: k, b: t.te.help[k] }));
    case 'about': return [{ a: profile.name }, { a: profile.headline[lang] }, { a: profile.location.label[lang] }, { a: focus(lang) }];
    case 'projects': return o.projects.map((p) => ({ a: p.title, b: p.status[lang] }));
    case 'skills': return profile.skills.map((s) => ({ a: s.label[lang], b: s.items[lang].join(', ') }));
    case 'certificates': return [...o.certs.map((x) => ({ a: x.title, b: x.issuer })), { a: `${o.certs.length} ${t.certCount}`, tone: 'dim' as const }];
    case 'contact': return REACHES.map((r) => ({ a: r.name, b: r.url, href: reach(r.id) }));
    default: return word ? [{ a: `${t.te.unknown}: ${word.slice(0, 80)}`, tone: 'bad' }, { a: t.te.tryHelp, tone: 'dim' }] : [];
  }
}
/** Riwayat seperti shell: naik = lebih lama, turun = lebih baru, paling bawah kembali ke baris kosong. */
export const recall = (hist: string[], at: number, d: 1 | -1) => { const i = Math.max(0, Math.min(hist.length, at + d)); return { at: i, text: hist[i] ?? '' }; };
