import type { Lang, Project } from './finder';
import type { Dict } from './i18n';
import { reach, REACHES } from './contact';
import profile from '../content/profile.json';
export type Tone = 'yellow' | 'blue' | 'pink' | 'green';
export interface Block { h?: string; p?: string; list?: { text: string; sub?: string; project?: string; href?: string }[] }
export interface Note { id: string; title: string; tone: Tone; blocks?: Block[]; body?: string; own?: boolean }
const AREA: [number, string[]][] = [[0, ['building-with-claude-api', 'build-an-mcp-server', 'claude-code-in-action']], [1, ['certified-cybersecurity-foundations', 'cybersecurity-and-cloud-fundamentals']], [2, []]];
/** Catatan bawaan disusun dari profil, proyek, dan sertifikat, jadi tidak ada cerita yang dikarang di sini. */
export function builtIn(t: Dict, lang: Lang, projects: Project[], certs: { id: string; title: string }[]): Note[] {
  const ed = profile.education[0];
  return [
    { id: 'about', tone: 'yellow', title: t.aboutFajar, blocks: [{ p: `${profile.name}. ${profile.headline[lang]}.` }, { p: profile.about[lang] }, { h: t.education, list: profile.education.map((e) => ({ text: e.program[lang], sub: `${e.institution[lang]}, ${e.expected ? `${e.from} ${t.ex.until} ${e.to} (${t.ex.expected})` : `${t.ex.graduated} ${e.to}`}` })) }, { h: t.experience, list: profile.experience.map((e) => ({ text: e.role[lang], sub: e.organization[lang] })) }] },
    { id: 'learning', tone: 'blue', title: t.no.focus, blocks: [{ p: `${ed.program[lang]}, ${ed.institution[lang]}.` }, ...AREA.map(([f, ids]): Block => ({ h: profile.focus[f][lang], ...(ids.length ? { p: `${ids.length} ${t.no.certs}`, list: ids.map((x) => ({ text: certs.find((y) => y.id === x)!.title.replace('Claude Academy: ', '') })) } : { p: 'MySQL' }) }))] },
    { id: 'projects', tone: 'green', title: `${t.no.projects} (${projects.length})`, blocks: [{ list: projects.map((p) => ({ text: p.title, sub: p.status[lang], project: p.id })) }] },
    { id: 'skills', tone: 'pink', title: t.no.skills, blocks: profile.skills.map((s) => ({ h: s.label[lang], p: s.items[lang].join(', ') })) },
    { id: 'contact', tone: 'yellow', title: t.no.contact, blocks: [{ list: REACHES.map((r) => ({ text: r.name, sub: r.handle, href: reach(r.id) })) }] },
  ];
}
export const plain = (n: Note) => (n.body ?? (n.blocks ?? []).flatMap((b) => [b.h, b.p, ...(b.list ?? []).flatMap((l) => [l.text, l.sub])]).filter(Boolean).join(' '));
/** Cuplikan di daftar: judul bagian diikuti isinya, supaya tidak terbaca sebagai satu kalimat yang menyambung. */
export const brief = (n: Note) => (n.body ?? (n.blocks ?? []).map((b) => `${b.h ? `${b.h}: ` : ''}${[b.p, ...(b.list ?? []).map((l) => (n.id === 'contact' ? l.sub! : l.text))].filter(Boolean).join(', ').replace(/\.$/, '')}`).join('. ')).slice(0, 320);
export const findNotes = (list: Note[], q: string) => { const s = q.trim().toLowerCase(); return s ? list.filter((n) => `${n.title} ${plain(n)}`.toLowerCase().includes(s)) : list; };
/** Judul catatan sendiri = baris pertamanya. */
export const titled = (body: string, empty: string) => body.trim().split('\n')[0].slice(0, 60) || empty;
const K = 'fp.notes'; export interface Mine { id: string; body: string; tone: Tone }
export const load = (): Mine[] => { try { const v = JSON.parse(localStorage.getItem(K) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is Mine => typeof (x as Mine)?.id === 'string' && typeof (x as Mine)?.body === 'string').slice(0, 50) : []; } catch { return []; } };
export const store = (m: Mine[]) => { try { localStorage.setItem(K, JSON.stringify(m)); } catch { /* penyimpanan diblokir: catatan hanya bertahan selama halaman terbuka */ } };
export const TONES: Tone[] = ['yellow', 'blue', 'pink', 'green'];
