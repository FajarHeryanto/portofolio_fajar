import { describe, expect, it, vi } from 'vitest';
import { K, keyPose, REST, spring } from '../../src/lib/key';
import { Director, Run } from '../../src/lib/director';
import { plan, rollClock, sceneOf, shouldIntro } from '../../src/lib/intro';
import { layout, lit, parse } from '../../src/lib/story';
import { origin, radius, reach } from '../../src/lib/sweep';
import about from '../../src/content/about.json';
import chat from '../../src/content/chat.json';

describe('ikon 3D', () => {
  it('menghadap kursor di empat sudut dan netral saat keluar', () => {
    expect(keyPose(-1, -1, true, false)).toMatchObject({ rx: 36.5, ry: -12.5, lift: 1 }); expect(keyPose(1, 1, true, false)).toMatchObject({ rx: 15.5, ry: 12.5 }); expect(keyPose(9, -9, true, false)).toMatchObject({ rx: 36.5, ry: 12.5 }); expect(keyPose(1, 1, false, false)).toEqual(REST);
  });
  it('pegas tenang tanpa lewat batas lebih dari 6% dan 90% tercapai < 150 ms', () => {
    let x = 0, v = 0, max = 0, t90 = 0; for (let i = 1; i <= 60; i++) { [x, v] = spring(x, v, 1, 1 / 60, K.k, K.d); max = Math.max(max, x); if (!t90 && x >= 0.9) t90 = (i * 1000) / 60; } expect(max).toBeLessThan(1.06); expect(t90).toBeLessThan(150); expect(Math.abs(x - 1)).toBeLessThan(0.01);
  });
});
describe('pengendali transisi', () => {
  it('hanya satu rangkaian; yang lama dipasang ke keadaan akhir dulu', async () => {
    vi.useFakeTimers(); const log: string[] = [], d = new Director();
    d.start('a', async (r) => { await r.wait(100); log.push('a1'); await r.wait(100); log.push('a2'); }, () => log.push('akhir-a')); await vi.advanceTimersByTimeAsync(120);
    d.start('b', async (r) => { await r.wait(50); log.push('b1'); }, () => log.push('akhir-b')); await vi.advanceTimersByTimeAsync(500);
    expect(log).toEqual(['a1', 'akhir-a', 'b1', 'akhir-b']); expect(d.run).toBeNull(); vi.useRealTimers();
  });
  it('keadaan akhir dipanggil sekali walau stop berulang, timer dan pembersih habis', async () => {
    vi.useFakeTimers(); let end = 0, off = 0; const d = new Director(); let run!: Run; d.start('x', async (r) => { run = r; r.on(() => off++); await r.wait(1000); }, () => end++); d.stop(); d.stop(); await vi.advanceTimersByTimeAsync(2000); expect([end, off, run.size]).toEqual([1, 1, 0]); vi.useRealTimers();
  });
  it('berhenti saat tab tersembunyi dan lanjut dari sisa waktunya', async () => {
    vi.useFakeTimers(); let ok = false; const r = new Run(); void r.wait(300).then(() => { ok = true; }); await vi.advanceTimersByTimeAsync(200); r.hold(); await vi.advanceTimersByTimeAsync(5000); expect(ok).toBe(false); r.resume(); await vi.advanceTimersByTimeAsync(90); expect(ok).toBe(false); await vi.advanceTimersByTimeAsync(20); expect(ok).toBe(true); vi.useRealTimers();
  });
});
describe('pembukaan', () => {
  it('hanya untuk sesi baru, beranda, dan gerakan aktif', () => {
    expect(shouldIntro({ seen: false, hash: '', motion: true })).toBe(true); expect(shouldIntro({ seen: true, hash: '', motion: true })).toBe(false); expect(shouldIntro({ seen: false, hash: '#work', motion: true })).toBe(false); expect(shouldIntro({ seen: false, hash: '#about', motion: true })).toBe(false); expect(shouldIntro({ seen: false, hash: '', motion: false })).toBe(false); expect(sceneOf('#about')).toBe('about');
  });
  it('jam berakhir pada waktu asli', () => { expect(rollClock('09:41', 11, 11)).toBe('09:41'); expect(rollClock('09.41', 0, 11)).toMatch(/^\d\d\.\d\d$/); });
  it('semua kotak ada di dalam layar dan teks muat di gelembungnya', () => { for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1366, 768], [1440, 900], [1920, 1080]]) for (const tw of [230, 310]) { const p = plan(w, h, tw); for (const b of [p.tile, p.card, p.head, p.bubble, p.typing]) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(w); expect(b.y).toBeGreaterThan(30); expect(b.y + b.h).toBeLessThan(h); } expect(tw * p.line.s + 36).toBeLessThanOrEqual(p.bubble.w + 0.5); expect(p.msg.x + tw * p.msg.s).toBeLessThanOrEqual(p.card.x + p.card.w - 10); } });
  it('percakapan lengkap dua bahasa dan diakui berskrip', () => { expect(chat.is_live_chat).toBe(false); for (const m of chat.opening) if (m.text) { expect(m.text.id).toBeTruthy(); expect(m.text.en).toBeTruthy(); } });
});
describe('About', () => {
  it('huruf menyala berurutan dari 0 sampai 1', () => { expect(lit(0, 0, 90)).toBe(0); expect(lit(1, 89, 90)).toBe(1); expect(lit(0.5, 10, 90)).toBe(1); expect(lit(0.5, 80, 90)).toBe(0); });
  it('kedua bahasa punya empat kontrol yang sama', () => { for (const l of ['en', 'id'] as const) expect(Object.keys(layout(about.lines[l]).at).sort()).toEqual(['folder', 'sql', 'toggle', 'weather']); expect(parse('*kusut* [sql]')).toEqual([{ k: 'word', text: 'kusut', mess: true }, { k: 'sql' }]); });
});
describe('gerhana tema', () => {
  it('menutup seluruh layar dan bergerak satu arah', () => { expect(reach(1300, 60, 1440, 900)).toBeGreaterThan(Math.hypot(1300, 840)); expect(radius(0, 100, true)).toBe(0); expect(radius(1, 100, true)).toBe(100); expect(radius(0, 100, false)).toBe(100); expect(radius(1, 100, false)).toBe(0); let a = -1; for (let k = 0; k <= 1; k += 0.05) { const r = radius(k, 100, true); expect(r).toBeGreaterThanOrEqual(a); a = r; } expect(origin(1440, null, { x: 5, y: 6 })).toEqual({ x: 5, y: 6 }); });
});
