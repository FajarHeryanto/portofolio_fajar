import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { allowed, entries, FOLDER, group } from '../../tools/rights.mjs';
/** Izin aset: rilis hanya boleh memakai berkas yang disetujui satu per satu, lengkap dengan bukti dan isi yang sama. */
const made: string[] = [], sha = (s: string) => createHash('sha256').update(s).digest('hex');
const site = (over: object[], files: Record<string, string>) => { const r = mkdtempSync(join(tmpdir(), 'fajar-izin-')); made.push(r); const base = ['a', 'b'].map((n) => ({ file: `dock/${n}.webp`, sha256: sha(n), approved: true, evidence: 'surat izin uji' })); writeFileSync(join(r, 'assets-licensed.json'), JSON.stringify({ icons: base.map((b, i) => ({ ...b, ...over[i] })), music: [] })); mkdirSync(join(r, FOLDER, 'dock'), { recursive: true }); for (const [f, s] of Object.entries(files)) writeFileSync(join(r, FOLDER, f), s); return r; };
afterEach(() => { for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true }); });
describe('izin aset kiriman', () => {
  it('daftarnya lengkap: 5 ikon, 7 MP3, 7 sampul, semua dengan sidik jari', () => { const e = entries(); expect(e.filter((x) => x.group === 'icons')).toHaveLength(5); expect(e.filter((x) => x.kind === 'audio')).toHaveLength(7); expect(e.filter((x) => x.kind === 'cover')).toHaveLength(7); expect(new Set(e.map((x) => x.sha256)).size).toBe(19); for (const x of e) expect(x.sha256).toMatch(/^[0-9a-f]{64}$/); });
  it('semua disetujui dan berkasnya cocok: dipakai', () => { const r = site([], { 'dock/a.webp': 'a', 'dock/b.webp': 'b' }); expect(group('icons', r)).toMatchObject({ ok: true, wait: [] }); expect(allowed(r).size).toBe(2); });
  it('satu saja belum disetujui, atau tanpa bukti: seluruh kelompok memakai pengganti', () => { for (const o of [{ approved: false }, { evidence: null }, { evidence: '  ' }, { approved: 'ya' }]) expect(group('icons', site([o], { 'dock/a.webp': 'a', 'dock/b.webp': 'b' }))).toMatchObject({ ok: false, wait: ['dock/a.webp'] }); });
  it('disetujui tetapi berkasnya hilang atau diganti: build berhenti', () => { expect(() => group('icons', site([], { 'dock/a.webp': 'a' }))).toThrow(/dock\/b\.webp/); expect(() => group('icons', site([], { 'dock/a.webp': 'a', 'dock/b.webp': 'lain' }))).toThrow(/berbeda/); });
  it('keputusan pemilik membuka ikon dan sampul, tetapi tidak pernah lagu', () => { const own = { approved: false, evidence: null, owner_decision: 'keputusan uji' }; expect(group('icons', site([own], { 'dock/a.webp': 'a', 'dock/b.webp': 'b' })).ok).toBe(true); const r = site([], {}), one = (n: string) => ({ file: n, sha256: sha(n), ...own }); writeFileSync(join(r, 'assets-licensed.json'), JSON.stringify({ icons: [], music: [{ id: 'x', audio: one('x.mp3'), cover: one('x.webp') }] })); writeFileSync(join(r, FOLDER, 'x.webp'), 'x.webp'); writeFileSync(join(r, FOLDER, 'x.mp3'), 'x.mp3'); expect(group('covers', r).ok).toBe(true); expect(group('music', r)).toMatchObject({ ok: false, wait: ['x.mp3'] }); expect([...allowed(r)]).toEqual([sha('x.webp')]); });
  it('rilis memakai 5 ikon dan 7 sampul kiriman; ketujuh MP3 tidak boleh terbit', () => { expect(group('icons').files).toHaveLength(5); expect(group('covers').files).toHaveLength(7); const ok = allowed(); expect(entries().filter((x) => x.kind === 'audio' && ok.has(x.sha256))).toEqual([]); });
  it('daftar lagu publik memakai urutan yang sama dengan daftar izin', () => { const m = JSON.parse(readFileSync('src/content/music.json', 'utf8')) as { id: string }[]; expect(m.map((x) => x.id)).toEqual(entries().filter((x) => x.kind === 'audio').map((x) => x.id)); });
});
