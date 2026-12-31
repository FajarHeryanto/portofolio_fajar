import { describe, expect, it } from 'vitest';
import { countBy, filterProjects, type Project } from '../../src/lib/finder';
import { nextMemoji } from '../../src/lib/memoji';
import { fold } from '../../src/lib/peel';
import { topWin, wm, type Win } from '../../src/lib/wm';
import { dict, fmtDate, CERT_TYPES } from '../../src/lib/i18n';
import { focusOf, LINES } from '../../src/components/Verb';
import { existsSync } from 'node:fs';
import data from '../../src/content/projects.json';
import certs from '../../src/content/certificates.json';

const projects = data as Project[];
describe('pencarian Finder', () => {
  it('menggabungkan kategori dan kata kunci tanpa peduli huruf besar', () => {
    expect(filterProjects(projects, 'All', '  NEXORA ', 'id').map((p) => p.id)).toEqual(['nexora-erp']);
    expect(filterProjects(projects, 'Web', 'wedding', 'en')).toEqual([]);
    expect(filterProjects(projects, 'Dev', '', 'en')).toHaveLength(2); expect(filterProjects(projects, 'All', 'cobol', 'id').map((p) => p.id)).toEqual(['pos-system']);
  });
  it('jumlah dihitung dari data', () => { expect(countBy(projects, 'All')).toBe(projects.length); expect(countBy(projects, 'Mobile')).toBe(2); });
});
describe('state Memoji', () => {
  it('satu siklus per hover', () => { expect(nextMemoji('idle', 'enter')).toBe('playing'); expect(nextMemoji('playing', 'ended')).toBe('finished'); expect(nextMemoji('finished', 'enter')).toBe('finished'); });
  it('leave mereset lalu bisa diputar lagi', () => { expect(nextMemoji('playing', 'leave')).toBe('idle'); expect(nextMemoji('finished', 'leave')).toBe('idle'); expect(nextMemoji('idle', 'enter')).toBe('playing'); });
  it('gagal play kembali netral', () => expect(nextMemoji('playing', 'fail')).toBe('idle'));
});
describe('lipatan stiker', () => {
  it('titik pada garis lipat tidak berpindah', () => {
    const f = fold(100, 100, 1, 0, 30); const [a, b, c, d, e, g] = f.matrix.slice(7, -1).split(',').map(Number);
    const x = 20, y = 7; expect(a * x + c * y + e).toBeCloseTo(20); expect(b * x + d * y + g).toBeCloseTo(7);
  });
});
describe('window manager', () => {
  const s: Win[] = [{ id: 'work', min: false, max: false }];
  it('buka, kecilkan, pulihkan, tutup', () => {
    let w = wm(s, { t: 'open', id: 'music' }); expect(topWin(w)?.id).toBe('music');
    w = wm(w, { t: 'min', id: 'music' }); expect(topWin(w)?.id).toBe('work');
    w = wm(w, { t: 'open', id: 'music' }); expect(topWin(w)).toMatchObject({ id: 'music', min: false });
    w = wm(w, { t: 'closeTop' }); expect(w.map((x) => x.id)).toEqual(['work']);
  });
});
describe('teks hero', () => {
  it('tiga bidang punya kata fokus dan kalimat wajar di ID dan EN', () => {
    const read = (l: 'id' | 'en', c: 'develop' | 'cyber' | 'sql') => Object.values(LINES[l][c]).filter(Boolean).join(' ').replace(/[[\]]/g, '');
    expect(['develop', 'cyber', 'sql'].map((c) => read('en', c as 'sql'))).toEqual(['develop apps and websites.', 'explore cybersecurity.', 'work with SQL databases.']);
    expect(['develop', 'cyber', 'sql'].map((c) => read('id', c as 'sql'))).toEqual(['membuat aplikasi dan situs web.', 'mendalami keamanan siber.', 'mengelola database SQL.']);
    expect((['develop', 'cyber', 'sql'] as const).map((c) => focusOf('en', c))).toEqual(['develop', 'cyber', 'SQL']);
  });
});
describe('data', () => {
  it('setiap sertifikat terhubung ke berkas gambarnya sendiri, tanpa nomor pribadi', () => {
    certs.forEach((c) => { expect(c.image).toBe(`cert-${c.id}.webp`); expect(existsSync(`public/assets/approved/${c.image}`)).toBe(true); expect(existsSync(`public/assets/approved/${c.thumb}`)).toBe(true); });
    expect(certs.filter((c) => c.partial).map((c) => c.id).sort()).toEqual(['ai-foundations', 'junior-graphic-design-operator']); expect(certs.filter((c) => c.redacted)).toHaveLength(3); expect(JSON.stringify(certs)).not.toMatch(/HV-CORE|IFSN|credential_id/);
  });
  it('14 sertifikat unik dari 9 penerbit, semua jenis punya label', () => {
    expect(new Set(certs.map((c) => c.id)).size).toBe(14); expect(new Set(certs.map((c) => c.issuer)).size).toBe(9);
    certs.forEach((c) => expect(CERT_TYPES[c.type]).toBeDefined());
  });
  it('tanggal bulan saja tidak ditambah hari, kosong tidak dikarang', () => { expect(fmtDate('2026-12', 'en', '-')).toBe('Dec 2026'); expect(fmtDate(null, 'id', 'Tidak tercantum')).toBe('Tidak tercantum'); });
  it('kunci bahasa ID dan EN sama', () => expect(Object.keys(dict.id)).toEqual(Object.keys(dict.en)));
});
