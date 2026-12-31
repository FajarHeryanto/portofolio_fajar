export type Lang = 'id' | 'en';
export type L10n = Record<Lang, string>;
export interface Link { type: string; url: string | null; label?: L10n; note?: L10n }
export interface Project { id: string; title: string; category: string; label: string; tag: L10n; status: L10n; featured: boolean; stack: string[]; description: L10n; links: Link[] }
export const CATEGORIES = ['All', 'Mobile', 'Web', 'Dev', 'Graphic', 'Video'] as const;
export type Category = (typeof CATEGORIES)[number];

export function filterProjects(list: Project[], cat: Category, query: string, lang: Lang): Project[] {
  const q = query.trim().toLowerCase();
  return list.filter((p) => (cat === 'All' || p.category === cat)
    && (!q || [p.title, p.category, p.label, p.description[lang], p.tag[lang], ...p.stack].some((s) => s.toLowerCase().includes(q))));
}
export const countBy = (list: Project[], cat: Category) => (cat === 'All' ? list.length : list.filter((p) => p.category === cat).length);
/** Tombol panah pada grid: posisi berikutnya, tetap di tempat bila sudah di tepi. */
export function step(i: number, key: string, n: number, cols: number) {
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: n - 1 }[key];
  return to === undefined || to < 0 || to >= n ? i : to;
}
