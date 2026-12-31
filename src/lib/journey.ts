import type { Scene, Stage } from './intro';
import type { Tape } from './tape';
/** Perjalanan halaman, dalam satuan tinggi layar. Satu gulungan asli peramban menentukan posisi; tidak ada gulir yang dicegat. */
export type Seg = 'open' | 'about' | 'work';
export const MAP = { open: [0, 2.1], about: [2.4, 3.1], text: [3.16, 4.96], work: [5.12, 6.6], end: 6.88 } as const;
export const REST: Record<Scene, number> = { hero: 2.2, about: 3.12, desktop: MAP.end };
/** Gerakan dikurangi: tiga halaman diam, jarak gulirnya pendek, tanpa ruang kosong. */
export const CALM: Record<Scene, number> = { hero: 0, about: 0.55, desktop: 1.1 };
export const segAt = (p: number): Seg | null => (p < MAP.open[1] ? 'open' : p > MAP.about[0] && p < MAP.about[1] ? 'about' : p > MAP.work[0] && p < MAP.work[1] ? 'work' : null);
/** Adegan saat diam pada posisi ini. Di tengah peralihan dipakai adegan asalnya; pitanya yang memindahkan. */
export const sceneAt = (p: number, calm = false): Scene => calm ? (p < 0.3 ? 'hero' : p < 0.85 ? 'about' : 'desktop') : p < MAP.about[1] ? 'hero' : p < MAP.work[1] ? 'about' : 'desktop';
export const textAt = (p: number) => Math.max(0, Math.min(1, (p - MAP.text[0]) / (MAP.text[1] - MAP.text[0])));
export const STAGES: [Stage, number][] = [['lock', 0], ['notification', 0.3], ['chat', 0.62], ['hero', 1.5]];
export const stageAt = (p: number): Stage | null => (p >= MAP.open[1] ? null : STAGES.filter(([, a]) => p >= a).at(-1)![0]);
const SPEED = 5.2, EASE = 15; // layar per detik; batas supaya lompatan besar tetap terlihat berurutan
/** Satu langkah menuju posisi gulir: mendekat halus, dengan batas kecepatan. */
export function follow(pos: number, to: number, dt: number) { const d = (to - pos) * (1 - Math.exp(-dt * EASE)), m = SPEED * dt, n = pos + Math.max(-m, Math.min(m, d)); return Math.abs(to - n) < 0.0008 ? to : n; }
/** Titik-titik perhentian di antara dua posisi, supaya satu frame yang jauh tidak melompati awal atau akhir sebuah peralihan. */
export const stops = (a: number, b: number) => { const e = [MAP.open[1], ...MAP.about, ...MAP.work]; return b > a ? [...e.filter((x) => x > a && x < b), b] : [...e.filter((x) => x < a && x > b).reverse(), b]; };

/** Titik diam terdekat bila posisi sudah di 14% terakhir sebuah peralihan. */
export function near(s: Seg, p: number): number | null { const [a, b] = MAP[s], k = (p - a) / (b - a); return k > 0.86 ? b + 0.004 : k < 0.14 && s !== 'open' ? a - 0.004 : null; }
export interface Host { build: (s: Seg) => Tape | null; show: (scene: Scene, stage: Stage | null) => void; text: (p: number) => void; seg: (s: Seg | null) => void; rest: (p: number, scene: Scene) => void; user: () => boolean; roll: (on: boolean) => void }
export class Journey {
  pos = 0; to = 0; calm = false; held = false;
  private unit = 1; private raf = 0; private last = 0; private seg: { name: Seg; tape: Tape } | null = null; private idle: ReturnType<typeof setTimeout> | undefined; private want = -99; private auto: { a: number; b: number; t: number; ms: number } | null = null;
  constructor(private h: Host, private track: () => HTMLElement | null, private probe: () => number) {}
  get max() { return this.calm ? CALM.desktop : MAP.end; }
  home(s: Scene) { return (this.calm ? CALM : REST)[s]; }
  scene() { return sceneAt(this.pos, this.calm); }
  /** Pasang ruang gulir. Dipanggil saat mulai, ukuran layar berubah, dan pengaturan gerak berubah. */
  fit() { const el = this.track(); if (!el) return; this.unit = Math.max(320, this.probe()); el.style.height = `${Math.round(this.max * this.unit + innerHeight)}px`; this.place(this.pos); }
  private place(p: number) { this.want = Math.round(p * this.unit); if (Math.abs(scrollY - this.want) > 0.5) scrollTo({ top: this.want, behavior: 'instant' as ScrollBehavior }); }
  private drop() { const s = this.seg; if (!s) return; this.seg = null; s.tape.end(); this.h.seg(null); }
  private put(name: Seg, p: number) {
    if (this.seg?.name !== name) { this.drop(); this.h.seg(name); const tape = this.h.build(name); if (!tape) { this.h.seg(null); return; } this.seg = { name, tape }; }
    const [a, b] = MAP[name], s = this.seg; if (s) s.tape.seek(((p - a) / (b - a)) * s.tape.len);
  }
  private walk(p: number) {
    if (this.calm) { this.pos = p; this.h.show(sceneAt(p, true), null); this.h.text(1); return; }
    for (const x of stops(this.pos, p)) {
      const up = x > this.pos; this.pos = x; const s = segAt(x);
      if (this.seg && this.seg.name !== s) { const [a, b] = MAP[this.seg.name], t = this.seg.tape; t.seek(x <= a ? 0 : x >= b ? t.len : up ? t.len : 0); this.h.show(sceneAt(x), stageAt(x)); this.h.text(textAt(x)); this.drop(); }
      if (s) { if (!this.seg) { this.h.show(up ? sceneAt(MAP[s][0]) : s === 'open' ? 'hero' : sceneAt(MAP[s][1]), s === 'open' ? stageAt(x) : null); this.h.text(textAt(x)); } this.put(s, x); if (s === 'open') this.h.show('hero', stageAt(x)); }
      else { this.h.show(sceneAt(x), stageAt(x)); this.h.text(textAt(x)); }
    }
  }
  /** Lompat tanpa animasi: tautan, tombol kembali, muat ulang. */
  jump(p: number) {
    this.auto = null; const x = Math.max(0, Math.min(this.max, p)); this.drop(); this.pos = this.to = x; this.place(x);
    if (this.calm) { this.walk(x); return; }
    const s = segAt(x); this.h.show(s === 'open' ? 'hero' : s ? sceneAt(MAP[s][0]) : sceneAt(x), stageAt(x)); this.h.text(textAt(x)); if (s) this.put(s, x);
  }
  /** Tombol sedang memutar peralihannya sendiri: gulungan dipindah ke tujuan, lalu menunggu. */
  hold(s: Scene) { this.auto = null; this.stop(); this.drop(); this.held = true; this.pos = this.to = this.home(s); this.place(this.pos); this.h.text(textAt(this.pos)); }
  free() { this.held = false; if (Math.abs(this.to - this.pos) > 0.0008) this.go(); }
  /** Berjalan sendiri (klik notifikasi, putar ulang). Gulir, sentuhan, atau tombol apa pun mengambil alih. */
  glide(p: number, ms: number) { this.auto = { a: this.pos, b: p, t: 0, ms }; this.go(); }
  cancel = () => { this.auto = null; };
  get gliding() { return !!this.auto; }
  get still() { return !this.raf && !this.auto && !this.held; }
  scrolled = () => {
    const y = scrollY; if (Math.abs(y - this.want) <= 1.5) return; this.want = -99; const t = Math.max(0, Math.min(this.max, y / this.unit));
    if (this.held) { this.to = t; if (!this.h.user()) return; } this.auto = null; this.to = t; this.go();
  };
  private go() { if (this.raf) return; clearTimeout(this.idle); this.h.roll(true); this.last = performance.now(); this.raf = requestAnimationFrame(this.step); }
  private stop() { cancelAnimationFrame(this.raf); this.raf = 0; clearTimeout(this.idle); this.h.roll(false); }
  private step = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)); this.last = now; this.raf = 0;
    const g = this.auto; if (g) { g.t = Math.min(1, g.t + (dt * 1000) / g.ms); this.to = g.a + (g.b - g.a) * g.t; this.place(this.to); if (g.t >= 1) this.auto = null; this.walk(this.to); } else this.walk(this.calm ? this.to : follow(this.pos, this.to, dt));
    if (this.raf || this.held) return; if (this.pos !== this.to || this.auto) { this.raf = requestAnimationFrame(this.step); return; }
    this.h.roll(false); this.rested();
  };
  private rested() { clearTimeout(this.idle); this.idle = setTimeout(() => this.h.rest(this.pos, this.scene()), 220); }
  /** Pengunjung berhenti hampir di ujung peralihan lalu menggerakkan kursor atau menekan Tab: selesaikan sisa kecilnya, supaya tombol di sana langsung bisa dipakai. Di tengah peralihan tidak ada yang bergerak sendiri. */
  settle = () => { const s = this.seg; if (!s || this.held || this.raf || this.auto || this.calm) return; const e = near(s.name, this.pos); if (e === null) return; this.to = e; this.place(e); this.go(); };
  /** Susun ulang peralihan yang sedang terbuka di posisi yang sama (ukuran layar atau bahasa berubah). */
  redo() { const s = this.seg; if (!s || this.held) return; this.drop(); const p = this.pos; this.jump(p); }
  dispose() { this.stop(); this.auto = null; this.drop(); }
}
