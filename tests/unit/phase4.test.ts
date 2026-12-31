import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { clock, deal, ease, Player, step, TRACKS, type Track } from '../../src/lib/player';
import { COMMANDS, recall, run } from '../../src/lib/term';
import { builtIn, findNotes, titled } from '../../src/lib/notes';
import { num, STEPS, x } from '../../src/lib/life';
import { ring } from '../../src/components/apps/Music';
import { script } from '../../src/components/apps/Messages';
import { zoomTo } from '../../src/components/apps/Cv';
import { dict } from '../../src/lib/i18n';
import type { Project } from '../../src/lib/finder';
import data from '../../src/content/projects.json';
import cases from '../../src/content/cases.json';
import shots from '../../src/content/shots.json';
import certs from '../../src/content/certificates.json';
import profile from '../../src/content/profile.json';

const P = data as Project[], MINE = existsSync('private/playlist.json');
/** Audio tiruan: cukup untuk menguji keputusan pemutar tanpa suara sungguhan. */
class Fake { src = ''; currentTime = 0; duration = 200; volume = 1; muted = false; paused = true; ended = false; readyState = 4; preload = ''; plays = 0; [k: string]: unknown;
  getAttribute() { return this.src; } load() { this.currentTime = 0; } addEventListener() {} play() { this.paused = false; this.plays++; return Promise.resolve().then(() => { if (!this.paused) (this.onplaying as () => void)(); }); } pause() { if (this.paused) return; this.paused = true; (this.onpause as () => void)(); } end() { this.ended = true; this.paused = true; (this.onended as () => void)(); this.ended = false; } }
const T = Array.from({ length: 7 }, (_, i): Track => ({ id: `t${i}`, title: `T${i}`, artist: 'A', album: 'B', year: 2020, src: `t${i}.mp3`, cover: '', duration: 200 }));
const make = () => { const els: Fake[] = [], p = new Player(T, () => { const f = new Fake(); els.push(f); return f as unknown as HTMLAudioElement; }); return { p, els, tick: () => new Promise((r) => setTimeout(r, 0)) }; };

describe('pemutar', () => {
  it('tidak berputar sendiri, dan hanya memakai satu elemen suara', async () => { const { p, els, tick } = make(); expect(p.now.on).toBe(false); p.cue(); expect(els[0].plays).toBe(0); p.toggle(); await tick(); expect(p.now.on).toBe(true); for (let i = 0; i < 12; i++) p.next(); await tick(); expect(els).toHaveLength(1); expect(p.now.on).toBe(true); });
  it('ganti lagu bertubi-tubi: yang terakhir yang berlaku', async () => { const { p, els, tick } = make(); p.toggle(); await tick(); for (const i of [3, 1, 5, 2, 6]) p.select(i); await tick(); expect(p.now.i).toBe(6); expect(els[0].src).toContain('t6.mp3'); expect(p.now.on).toBe(true); expect(p.now.err).toBe(false); });
  it('memilih lagu saat dijeda tidak memulai suara', async () => { const { p, els, tick } = make(); p.select(4); await tick(); expect(p.now).toMatchObject({ i: 4, on: false, load: false }); expect(els.every((e) => e.plays === 0)).toBe(true); });
  it('jeda lalu putar lagi melanjutkan posisi yang sama', async () => { const { p, els, tick } = make(); p.toggle(); await tick(); els[0].currentTime = 42; (els[0].ontimeupdate as () => void)(); p.toggle(); expect(p.now.on).toBe(false); p.toggle(); await tick(); expect(els[0].currentTime).toBe(42); });
  it('sebelumnya kembali ke awal lagu bila sudah lewat tiga detik', async () => { const { p, tick } = make(); p.select(2); p.seek(10); p.prev(); expect(p.now).toMatchObject({ i: 2, t: 0 }); p.prev(); await tick(); expect(p.now.i).toBe(1); });
  it('akhir lagu: lanjut, berhenti di lagu terakhir, ulangi semua, ulangi satu', async () => { const { p, els, tick } = make(); p.toggle(); await tick(); els[0].end(); await tick(); expect(p.now).toMatchObject({ i: 1, on: true }); p.select(6); await tick(); els[0].end(); await tick(); expect(p.now).toMatchObject({ i: 6, on: false }); p.repeat(); expect(p.now.repeat).toBe('all'); p.toggle(); await tick(); els[0].end(); await tick(); expect(p.now).toMatchObject({ i: 0, on: true }); p.repeat(); expect(p.now.repeat).toBe('one'); els[0].end(); await tick(); expect(p.now).toMatchObject({ i: 0, on: true }); });
  it('volume, bisu, dan gagal putar', async () => { const { p, els, tick } = make(); p.cue(); p.volume(2); expect(els[0].volume).toBe(1); p.mute(); expect(els[0].muted).toBe(true); p.volume(0.3); expect([els[0].volume, els[0].muted]).toEqual([0.3, false]); els[0].play = () => Promise.reject(Object.assign(new Error('x'), { name: 'NotSupportedError' })); p.toggle(); await tick(); expect(p.now).toMatchObject({ on: false, load: false, err: true }); els[0].play = () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); p.toggle(); await tick(); expect(p.now.err).toBe(false); });
  it('acak: semua lagu sekali, dimulai dari yang sekarang', () => { for (let k = 0; k < 20; k++) { const d = deal(7, 3); expect(d[0]).toBe(3); expect([...d].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]); } expect(step([3, 0, 5], 5, 1, 'off', false)).toBe(3); expect(step([3, 0, 5], 5, 1, 'off', true)).toBeNull(); expect(step([3, 0, 5], 3, -1, 'off', false)).toBe(5); });
  it('selisih waktu negatif tidak membuat CD berputar mundur', () => { expect(ease(0, true, -0.01)).toBe(0); expect(ease(72, false, -0.01)).toBe(72); });
  it('waktu dan putaran CD', () => { expect([0, 59.9, 289.463, NaN].map(clock)).toEqual(['0:00', '0:59', '4:49', '0:00']); let v = 0; for (let i = 0; i < 200; i++) v = ease(v, true, 1 / 60); expect(v).toBe(72); const w = ease(v, false, 1 / 60); expect(w).toBeGreaterThan(60); for (let i = 0; i < 200; i++) v = ease(v, false, 1 / 60); expect(v).toBe(0); });
  it('deretan CD selalu punya tetangga di kedua sisi', () => { expect([0, 1, 2, 3, 4, 5, 6].map((i) => ring(i, 0, 7))).toEqual([0, 1, 2, 3, -3, -2, -1]); expect(ring(0, 6, 7)).toBe(1); });
});
describe('daftar lagu', () => {
  it('build publik: tujuh lagu pilihan dengan urutan dan artis yang benar, tanpa berkas suara, dengan nomor lagu resminya', () => { expect(TRACKS.map((t) => `${t.title} | ${t.artist}`)).toEqual(['Dear God | Avenged Sevenfold', 'End of Beginning | Djo', 'Birds of a Feather | Billie Eilish', 'So Far Away | Avenged Sevenfold', 'Die With a Smile | Lady Gaga & Bruno Mars', 'Heat Waves | Glass Animals', 'The Reason | Hoobastank']); for (const t of TRACKS) { expect(t.src).toBeUndefined(); expect(t.apple).toBeGreaterThan(1e8); expect(t.link).toBe(`https://music.apple.com/us/song/${t.id}/${t.apple}`); expect(existsSync(`public/assets/${t.cover}`)).toBe(true); } });
  it('mode contoh: tujuh audio orisinal berlabel, disimpan di luar folder publik', () => { const l = JSON.parse(readFileSync('src/content/music-demo.json', 'utf8')) as Track[]; expect(l).toHaveLength(7); for (const t of l) { expect(t.artist).toBe('Original demo audio'); expect(existsSync(`assets-source/${t.src}`)).toBe(true); expect(existsSync(`assets-source/${t.cover}`)).toBe(true); } });
  it.runIf(MINE)('build privat: tujuh lagu, urutan dan pasangan sampul benar, berkasnya ada', () => { const l = JSON.parse(readFileSync('private/playlist.json', 'utf8')) as Track[]; expect(l.map((t) => t.title)).toEqual(['Dear God', 'End of Beginning', 'Birds of a Feather', 'So Far Away', 'Die With a Smile', 'Heat Waves', 'The Reason']); const NO = ['die-with-a-smile', 'dear-god', 'end-of-beginning', 'birds-of-a-feather', 'so-far-away', 'heat-waves', 'the-reason']; l.forEach((t) => { const n = `0${NO.indexOf(t.id) + 1}-${t.id}`; expect(t.src).toBe(`music/audio/${n}.mp3`); expect(t.cover).toBe(`music/covers/${n}.webp`); expect(statSync(`private/${t.src}`).size).toBeGreaterThan(1e6); expect(existsSync(`private/${t.cover}`)).toBe(true); }); });
});
describe('Terminal', () => {
  const o = { t: dict.id, lang: 'id' as const, projects: P, certs };
  it('semua perintah menjawab dari data', () => { expect(run('help', o)).toHaveLength(COMMANDS.length); expect(run('  PROJECTS ', o)).toHaveLength(9); expect(run('certificates', o)).toHaveLength(15); expect(run('clear', o)).toBe('clear'); expect(JSON.stringify(run('contact', o))).toContain(profile.contact.email); expect(JSON.stringify(run('skills', o))).toContain('MySQL'); });
  it('masukan asing hanya menjadi teks', () => { const spy = vi.fn(); (globalThis as unknown as { pwn: () => void }).pwn = spy; for (const c of ['rm -rf /', 'pwn()', '$(pwn)', '<img src=x onerror=pwn()>', 'constructor', '__proto__']) expect(run(c, o)).toMatchObject([{ tone: 'bad' }, { tone: 'dim' }]); expect(spy).not.toHaveBeenCalled(); expect(run('   ', o)).toEqual([]); });
  it('riwayat naik dan turun', () => { const h = ['a', 'b']; expect(recall(h, 2, -1)).toEqual({ at: 1, text: 'b' }); expect(recall(h, 0, -1)).toEqual({ at: 0, text: 'a' }); expect(recall(h, 1, 1)).toEqual({ at: 2, text: '' }); });
});
describe('Notes, Messages, Pengalaman, CV', () => {
  it('catatan bawaan berasal dari data dan bisa dicari', () => { for (const l of ['id', 'en'] as const) { const n = builtIn(dict[l], l, P, certs); expect(n.map((x) => x.id)).toEqual(['about', 'learning', 'projects', 'skills', 'contact']); expect(findNotes(n, 'cinevault').map((x) => x.id)).toEqual(['projects']); expect(findNotes(n, 'zzz')).toEqual([]); } expect(titled('\n  Halo dunia\nbaris dua', '-')).toBe('Halo dunia'); expect(titled('  ', 'Baru')).toBe('Baru'); });
  it('percakapan penutup: tiap topik satu pertanyaan dan jawabannya, ditutup setelah semua terbaca', () => { expect(script([]).every((l) => !l.me)).toBe(true); const a = script(['about', 'projects', 'skills', 'contact']); expect(a.filter((l) => l.me)).toHaveLength(4); expect(a.at(-1)).toMatchObject({ k: 'all' }); expect(script(['skills']).at(-1)).toMatchObject({ k: 'more' }); });
  it('garis waktu sesuai CV', () => { expect(STEPS.map((s) => s.id)).toEqual(['smk', 'gunadarma', 'alfamart', 'pkkmb']); expect(STEPS.find((s) => s.id === 'pkkmb')!.kind).toBe('organization'); const a = STEPS.find((s) => s.id === 'alfamart')!; expect([a.from, a.to]).toEqual([2025.25, 2025.75]); expect(num('2029', true)).toBe(2030); expect([x(2024), x(2030)]).toEqual([0, 100]); });
  it('zoom CV bertahap dan berbatas', () => { expect(zoomTo(1, 1)).toBe(1.25); expect(zoomTo(3, 1)).toBe(3); expect(zoomTo(0.5, -1)).toBe(0.5); });
});
describe('gambar dan privasi', () => {
  it('setiap gambar studi kasus ada, berjenis, dan dipakai', () => { const used = new Set(Object.values(cases).flatMap((c) => c.flatMap((s) => s.items.flatMap((i) => ('shots' in i ? (i.shots as { id: string }[]) : []).map((q) => q.id))))); expect([...used].sort()).toEqual(Object.keys(shots).sort()); for (const id of used) expect(existsSync(`public/assets/approved/${id}.webp`)).toBe(true); for (const p of P) for (const k of ['card', 'thumb']) expect(existsSync(`public/assets/approved/${k}-${p.id}.webp`)).toBe(true); });
  it('tidak ada nomor telepon atau berkas privat di konten publik', () => { const all = ['profile', 'projects', 'cases', 'about', 'chat', 'music', 'certificates', 'shots'].map((f) => readFileSync(`src/content/${f}.json`, 'utf8')).join(''); expect(all).not.toMatch(/(\+62|\b0)8\d{2}[\s-]?\d{3,}/); expect(all).not.toMatch(/private-review|\.pdf|\.mp3/); });
  it('kunci teks dua bahasa sama sampai ke dalam', () => { const keys = (o: object, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [p + k])); expect(keys(dict.id)).toEqual(keys(dict.en)); });
});
