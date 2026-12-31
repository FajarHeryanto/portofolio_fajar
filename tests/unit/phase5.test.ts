import { describe, expect, it } from 'vitest';
import cases from '../../src/content/cases.json';
import certs from '../../src/content/certificates.json';
import profile from '../../src/content/profile.json';
import projects from '../../src/content/projects.json';
import shots from '../../src/content/shots.json';
import { dict } from '../../src/lib/i18n';
import type { Project } from '../../src/lib/finder';
import { focus } from '../../src/lib/life';
import { brief, builtIn } from '../../src/lib/notes';

describe('Phase 5: isi dan bahasa', () => {
  it('tiga bidang terbaca sebagai satu kalimat', () => { expect(focus('id')).toBe('Pengembangan aplikasi, keamanan siber, database SQL'); expect(focus('en')).toBe('Development, cybersecurity, SQL databases'); });
  it('cuplikan catatan memisahkan judul dan isi', () => { const n = builtIn(dict.id, 'id', projects as Project[], certs); expect(brief(n.find((x) => x.id === 'skills')!)).toMatch(/^Pemrograman dan database: HTML, CSS, Java, MySQL\. Desain grafis: /); for (const x of n) expect(brief(x)).not.toMatch(/\.\.|undefined/); });
  it('istilah Indonesia seragam dan tidak ada catatan internal', () => { const all = JSON.stringify([dict.id, cases, profile, projects]); for (const w of ['basis data', 'peramban', 'mengintip', 'Lagi diputar', 'develop aplikasi', 'menunggu keputusan', 'awaits your decision', 'TODO', 'lorem']) expect(all).not.toContain(w); });
  it('sembilan proyek: dua bahasa lengkap, studi kasus, gambar, dan tautan milik Fajar', () => {
    expect(projects).toHaveLength(9);
    for (const p of projects) { for (const l of ['id', 'en'] as const) expect([p.description[l], p.status[l], p.tag[l]].every(Boolean)).toBe(true); expect(p.stack.length).toBeGreaterThan(0); expect(cases).toHaveProperty(p.id); for (const k of p.links) if (k.url) expect(k.url).toMatch(/^https:\/\/(github\.com\/FajarHeryanto\/|webpos-system\.vercel\.app|web-online-shop-chi\.vercel\.app)/); }
    const used = [...JSON.stringify(cases).matchAll(/"id":"([a-z]+-[a-z0-9-]+)","caption"/g)].map((m) => m[1]); expect(used).toHaveLength(41); for (const u of used) expect((shots as Record<string, { kind: string }>)[u]?.kind).toBeTruthy();
  });
});
