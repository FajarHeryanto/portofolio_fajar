/** Jalur kedua bila browser melarang elemen <audio> memutar berkasnya, misalnya di jendela pratinjau yang dibatasi. MP3 yang sama diurai sendiri lewat Web Audio.
 *  Bentuknya sama dengan elemen audio yang dipakai Player, jadi kartu, jendela Music, dan widget tidak tahu bedanya. Tetap hanya satu suara. */
type Hook = (() => void) | null;
export class Decoded {
  preload = ''; paused = true; ended = false; readyState = 0; duration = NaN; ontimeupdate: Hook = null; ondurationchange: Hook = null; onplaying: Hook = null; onwaiting: Hook = null; onpause: Hook = null; onended: Hook = null; onerror: Hook = null;
  private url = ''; private ctx: AudioContext | null = null; private gain: GainNode | null = null; private node: AudioBufferSourceNode | null = null; private buf: AudioBuffer | null = null; private job: Promise<void> = Promise.resolve(); private turn = 0; private at = 0; private from = 0; private beat = 0; private vol = 1; private mut = false; private meta: (() => void)[] = [];
  get src() { return this.url; } set src(u: string) { this.url = u; }
  getAttribute() { return this.url || null; }
  addEventListener(_: string, f: () => void) { this.meta.push(f); }
  get volume() { return this.vol; } set volume(v: number) { this.vol = v; this.level(); }
  get muted() { return this.mut; } set muted(m: boolean) { this.mut = m; this.level(); }
  private level() { if (this.gain) this.gain.gain.value = this.mut ? 0 : this.vol; }
  private open() { if (!this.ctx) { this.ctx = new AudioContext(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); this.level(); } return this.ctx; }
  get currentTime() { return this.node && this.ctx ? Math.min(this.duration, this.from + this.ctx.currentTime - this.at) : this.from; }
  set currentTime(s: number) { this.from = s; this.ended = false; if (this.node) { this.cut(); this.start(); } this.ontimeupdate?.(); }
  load() {
    this.cut(); const mine = ++this.turn, url = this.url; this.buf = null; this.paused = true; this.ended = false; this.from = 0; this.readyState = 0; this.duration = NaN;
    this.job = (async () => { const raw = window.__B?.[url]?.slice().buffer ?? await (await fetch(url)).arrayBuffer(), b = await this.open().decodeAudioData(raw as ArrayBuffer); if (mine !== this.turn) return; this.buf = b; this.duration = b.duration; this.readyState = 4; this.ondurationchange?.(); this.meta.splice(0).forEach((f) => f()); })();
    this.job.catch(() => { if (mine === this.turn) this.onerror?.(); });
  }
  private start() { const c = this.open(), n = c.createBufferSource(); n.buffer = this.buf; n.connect(this.gain!); n.onended = () => { if (this.node !== n) return; this.cut(); this.from = this.duration; this.paused = true; this.ended = true; this.onended?.(); }; this.at = c.currentTime; n.start(0, Math.min(this.from, this.duration)); this.node = n; clearInterval(this.beat); this.beat = window.setInterval(() => this.ontimeupdate?.(), 200); }
  private cut() { clearInterval(this.beat); const n = this.node; this.node = null; if (n) { n.onended = null; n.stop(); n.disconnect(); } }
  async play() {
    const mine = this.turn; this.paused = false; void this.open().resume(); if (!this.buf) this.onwaiting?.(); await this.job; await this.open().resume();
    if (mine !== this.turn || this.paused) throw new DOMException('diganti', 'AbortError'); if (this.ended) { this.ended = false; this.from = 0; } if (!this.node) this.start(); this.onplaying?.();
  }
  pause() { if (this.paused) return; this.from = this.currentTime; this.cut(); this.paused = true; this.onpause?.(); }
}
