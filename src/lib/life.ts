import type { L10n, Lang } from './finder';
import { fmtDate, type Dict } from './i18n';
import profile from '../content/profile.json';
/** Tiga bidang dalam satu kalimat: hanya kata pertama yang berhuruf besar, kecuali singkatan. */
export const focus = (l: Lang) => profile.focus.map((x, i) => (i && /^[A-Z][a-z]/.test(x[l]) ? x[l][0].toLowerCase() + x[l].slice(1) : x[l])).join(', ');
export interface Step { id: string; kind: 'work' | 'organization' | 'education'; role: L10n; at: L10n; from: number | null; to: number; label: { from: string | null; to: string }; expected?: boolean; points: L10n[] }
/** "2025-04" menjadi 2025,25. Bulan akhir dihitung sampai habis. */
export const num = (s: string, end = false) => { const [y, m] = s.split('-').map(Number); return m ? y + (m - (end ? 0 : 1)) / 12 : y + (end ? 1 : 0); };
export const STEPS: Step[] = [
  ...profile.education.map((e): Step => ({ id: e.id, kind: 'education', role: e.program, at: e.institution, from: e.from ? num(e.from) : null, to: num(e.to, !!e.from), label: { from: e.from, to: e.to }, expected: e.expected, points: [] })),
  ...profile.experience.map((e): Step => ({ id: e.id, kind: e.kind as 'work', role: e.role, at: e.organization, from: num(e.from), to: num(e.to, true), label: { from: e.from, to: e.to }, points: e.points })),
].sort((a, b) => a.to - (a.from ? 0 : 1) - (b.to - (b.from ? 0 : 1)) || 0).sort((a, b) => (a.from ?? a.to - 1) - (b.from ?? b.to - 1));
export const Y0 = 2024, Y1 = 2030;
export const x = (v: number) => ((v - Y0) / (Y1 - Y0)) * 100;
const mon = (s: string, lang: Lang) => (s.includes('-') ? fmtDate(s, lang, s) : s);
export function period(s: Step, lang: Lang, t: Dict) { if (!s.label.from) return `${t.ex.graduated} ${s.label.to}`; if (s.label.from === s.label.to) return mon(s.label.from, lang); return `${mon(s.label.from, lang)} ${t.ex.until} ${mon(s.label.to, lang)}${s.expected ? ` (${t.ex.expected})` : ''}`; }
