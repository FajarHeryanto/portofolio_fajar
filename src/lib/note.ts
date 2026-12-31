import { spring } from './float';
import type { Tape } from './tape';
/** Notifikasi di layar kunci: datang sendiri, lalu tetap hidup selama belum digulir.
 *  Angkanya diukur dari situs referensi pada 1920 x 945: avatar menjadi kartu dalam sekitar 0,6 detik lalu mengendap (EASE.soft selama 1 detik memberi kurva yang sama), naik turun 3 px tiap 4,3 detik,
 *  getaran pegas sekitar 6 detik setelah tiba, dan hanya membesar 1,02 kali saat didekati kursor. Jeda antar getaran berikutnya (9 detik) dan angkatan 2 px saat hover pilihan sendiri. */
export const ARRIVE = { lead: 700, ms: 1000 }, IDLE = { y: 3.2, s: 4.35, r: .16, sr: 7.100 }, NUDGE = { first: 5, every: 9, vx: 190, vr: 34, k: 109, c: 12.100 }, HOVER = { scale: .02, lift: 2 };
/** Bobot gerak diam: penuh sebelum digulir, habis sebelum kartu berpindah jauh. `t` = posisi pita gulir. */
export const calmBy = (t: number) => { const k = Math.max(0, Math.min(1, 1 - t / 150)); return k * k * (3 - 2 * k); };
/** Kemajuan kedatangan. Gulir boleh mempercepatnya (paling cepat 0,45 detik, supaya tidak meloncat), tidak pernah memundurkannya. */
export const arrival = (g: number, ms: number, t: number, dt: number) => Math.min(1, Math.max(g, (ms - ARRIVE.lead) / ARRIVE.ms, Math.min(t / 180, g + dt / .45)));

export class Note {
  hover = false; private g = 0; private ms = 0; private lived = 0; private wait = NUDGE.first; private raf = 0; private last = 0; private s = { x: 0, vx: 0, r: 0, vr: 0, h: 0, vh: 0 };
  private el: HTMLElement | null = null; private tape: Tape | null = null; private come: Animation[] = [];
  constructor(public done: boolean, private arrived: () => void) {}
  /** Dipasang tiap kali pita dibuat (mulai, ubah ukuran, ganti bahasa). `come` = gerak kedatangan, dijeda dan dicari dari sini. */
  attach(el: HTMLElement, tape: Tape, come: () => Animation[]) {
    this.el = el; this.tape = tape; this.come = this.done ? [] : come(); this.come.forEach((a) => { a.pause(); a.currentTime = this.g * ARRIVE.ms; });
    tape.cue(150, () => {}, this.kick); tape.on(() => this.detach()); this.kick();
  }
  detach() { cancelAnimationFrame(this.raf); this.raf = 0; this.come.forEach((a) => a.cancel()); this.come = []; if (this.el) this.el.style.transform = ''; this.el = this.tape = null; }
  kick = () => { if (this.raf || !this.el) return; this.last = performance.now(); this.raf = requestAnimationFrame(this.step); };
  private step = (now: number) => {
    this.raf = 0; const el = this.el, tape = this.tape; if (!el || !tape) return; const dt = Math.min(.033, Math.max(.001, (now - this.last) / 1000)), t = Math.max(0, tape.t), q = this.s; this.last = now;
    if (!this.done) { this.ms += dt * 1000; this.g = arrival(this.g, this.ms, t, dt); if (this.g < 1) this.come.forEach((a) => { a.currentTime = this.g * ARRIVE.ms; }); else { this.done = true; this.come.forEach((a) => a.cancel()); this.come = []; this.arrived(); } }
    else this.lived += dt;
    const w = this.done ? calmBy(t) : 0, up = Math.min(1, this.lived / 1.200), hot = this.hover && w > .5;
    if (w === 1 && !hot && (this.wait -= dt) <= 0) { this.wait = NUDGE.every; q.vx += NUDGE.vx; q.vr += NUDGE.vr; }
    [q.x, q.vx] = spring(q.x, q.vx, 0, NUDGE.k, NUDGE.c, dt); [q.r, q.vr] = spring(q.r, q.vr, 0, NUDGE.k, NUDGE.c, dt); [q.h, q.vh] = spring(q.h, q.vh, hot ? 1 : 0, 210, 23, dt);
    const y = -IDLE.y * Math.sin(this.lived / IDLE.s * Math.PI * 2) * up - HOVER.lift * q.h, r = IDLE.r * Math.sin(this.lived / IDLE.sr * Math.PI * 2) * up + q.r;
    el.style.transform = w ? `translate3d(${(q.x * w).toFixed(2)}px,${(y * w).toFixed(2)}px,0) rotate(${(r * w).toFixed(3)}deg) scale(${(1 + HOVER.scale * q.h * w).toFixed(4)})` : '';
    if (this.done && !w) return; // kartu sudah milik gulir: berhenti sampai layar kunci terlihat lagi
    this.raf = requestAnimationFrame(this.step);
  };
}
