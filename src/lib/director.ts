/** Satu-satunya pengendali transisi. Paling banyak satu rangkaian berjalan; rangkaian baru selalu menutup yang lama ke keadaan akhirnya. */
export class Run {
  alive = true; private held = false;
  private jobs = new Map<object, { left: number; at: number; id: ReturnType<typeof setTimeout>; go: () => void }>();
  private anims = new Set<Animation>(); private off: (() => void)[] = [];
  /** Janji yang dibatalkan sengaja tidak pernah selesai, jadi langkah sesudahnya tidak akan jalan. */
  wait(ms: number) { return new Promise<void>((done) => { const k = {}; const go = () => { this.jobs.delete(k); if (this.alive) done(); }; this.jobs.set(k, { left: ms, at: Date.now(), id: this.held ? (0 as never) : setTimeout(go, ms), go }); }); }
  play(el: Element | null | undefined, frames: Keyframe[], o: KeyframeAnimationOptions) {
    return new Promise<void>((done) => { if (!el || !this.alive) { if (this.alive) done(); return; } const a = el.animate(frames, { fill: 'both', ...o }); this.anims.add(a); if (this.held) a.pause(); a.onfinish = () => { if (this.alive) done(); }; });
  }
  on(f: () => void) { this.off.push(f); }
  /** Animasi yang disusun di luar ikut dijeda dan dilepas bersama rangkaian ini. */
  adopt(a: Animation) { this.anims.add(a); if (!this.held) a.play(); }
  /** Lepas animasi yang sudah selesai supaya gaya inline (mis. setelah ukuran layar berubah) berlaku lagi. */
  release(els: (Element | null)[]) { this.anims.forEach((a) => { if (a.playState === 'finished' && els.includes((a.effect as KeyframeEffect).target)) { a.cancel(); this.anims.delete(a); } }); }
  hold() { if (this.held) return; this.held = true; for (const j of this.jobs.values()) { clearTimeout(j.id); j.left -= Date.now() - j.at; } this.anims.forEach((a) => { if (a.playState === 'running') a.pause(); }); }
  resume() { if (!this.held) return; this.held = false; for (const j of this.jobs.values()) { j.at = Date.now(); j.id = setTimeout(j.go, Math.max(0, j.left)); } this.anims.forEach((a) => { if (a.playState === 'paused') a.play(); }); }
  end() { if (!this.alive) return; this.alive = false; this.jobs.forEach((j) => clearTimeout(j.id)); this.jobs.clear(); this.anims.forEach((a) => { a.onfinish = null; a.cancel(); }); this.anims.clear(); this.off.splice(0).forEach((f) => f()); }
  get size() { return this.jobs.size + this.anims.size; }
}
export class Director {
  run: Run | null = null; name = ''; private settle: (() => void) | null = null;
  constructor(private notify: (name: string) => void = () => {}) {}
  start(name: string, script: (r: Run) => Promise<void>, settle: () => void) {
    this.stop(); const r = new Run(); this.run = r; this.name = name; this.settle = settle; this.notify(name);
    script(r).then(() => { if (this.run === r) this.stop(); }).catch((e) => { console.error(e); if (this.run === r) this.stop(); });
  }
  /** Lompat ke keadaan akhir. Keadaan akhir dipasang dulu, baru animasinya dilepas, supaya tidak ada kedipan. */
  stop() { const r = this.run, s = this.settle; if (!r) return; this.run = null; this.settle = null; this.name = ''; s?.(); r.end(); this.notify(''); }
}
