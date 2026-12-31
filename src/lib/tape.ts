import type { Run } from './director';
/** Pita animasi: susunan gerak dengan posisi yang bisa dicari maju dan mundur. Gulir memanggil `seek`, tombol memanggil `roll`; keduanya memakai susunan yang sama persis. */
interface Clip { a: Animation; from: number; to: number }
export interface Cue { at: number; on: () => void; off: () => void }
/** Tanda yang terlewati dari `t0` ke `t1`, urut sesuai arah. Maju menyalakan (at <= t), mundur mematikan. */
export const crossed = (cues: Cue[], t0: number, t1: number) => (t1 >= t0 ? cues.filter((c) => c.at > t0 && c.at <= t1).sort((a, b) => a.at - b.at) : cues.filter((c) => c.at <= t0 && c.at > t1).sort((a, b) => b.at - a.at));
export class Tape {
  len = 0; t = -1; alive = true;
  private clips: Clip[] = []; private cues: Cue[] = []; private undo: (() => void)[] = []; private seen = new Map<Element, Set<string>>();
  /** `at` = waktu mulai. Animasi pertama untuk satu sifat mengisi ke belakang; yang berikutnya tidak, supaya tidak menimpa yang sebelumnya. */
  play(at: number, el: Element | null | undefined, frames: Keyframe[], o: { duration: number; delay?: number; easing?: string }) {
    if (!el) return; const from = at + (o.delay ?? 0), done = this.seen.get(el) ?? new Set<string>(), props = frames.flatMap((f) => Object.keys(f)).filter((k) => k !== 'offset' && k !== 'easing'), first = props.every((k) => !done.has(k));
    props.forEach((k) => done.add(k)); this.seen.set(el, done);
    const a = el.animate(frames, { duration: o.duration, delay: from, easing: o.easing ?? 'linear', fill: first ? 'both' : 'forwards' }); a.pause(); a.currentTime = 0; this.clips.push({ a, from, to: from + o.duration }); this.len = Math.max(this.len, from + o.duration);
  }
  cue(at: number, on: () => void, off: () => void) { this.cues.push({ at, on, off }); this.len = Math.max(this.len, at); }
  on(f: () => void) { this.undo.push(f); }
  seek(ms: number) {
    const t = Math.max(0, Math.min(this.len, ms)), p = this.t; if (t === p || !this.alive) return; this.t = t;
    crossed(this.cues, p, t).forEach((c) => (t >= p ? c.on() : c.off())); if (!this.alive) return;
    const lo = Math.min(p, t), hi = Math.max(p, t); for (const c of this.clips) if (p < 0 || (c.from <= hi && c.to >= lo)) c.a.currentTime = t;
  }
  /** Diputar dengan waktu, untuk tombol. Animasinya dijalankan peramban, bukan digeser tiap frame. */
  async roll(run: Run) {
    this.seek(0); for (const c of this.clips) { run.adopt(c.a); } const cues = crossed(this.cues, 0, this.len); let at = 0;
    for (const c of cues) { if (c.at > at) await run.wait(c.at - at); at = c.at; if (!run.alive) return; this.t = c.at; c.on(); }
    await run.wait(this.len - at); this.t = this.len;
  }
  /** Lepas semuanya. Halaman kembali ke keadaan diam milik CSS. */
  end() { if (!this.alive) return; this.alive = false; this.clips.forEach((c) => c.a.cancel()); this.clips = []; this.undo.splice(0).reverse().forEach((f) => f()); }
}
