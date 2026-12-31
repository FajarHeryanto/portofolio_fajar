import { useSyncExternalStore } from 'react';
import list from '../content/music.json';
import { file, own } from './asset';
import { clips } from './clips';
import { Decoded } from './decoded';
export interface Track { id: string; title: string; artist: string; album: string; year: number; src?: string; cover: string; disc?: string; duration: number; /** Nomor lagu di katalog Apple dan halamannya; hanya dipakai situs publik. */ apple?: number; link?: string }
export type Repeat = 'off' | 'all' | 'one';
export interface Now { i: number; on: boolean; load: boolean; err: boolean; t: number; dur: number; vol: number; mute: boolean; shuffle: boolean; repeat: Repeat }
export const TRACKS = list as Track[];
/** Alamat berkas di playlist relatif terhadap private/ (isi lengkap di komputer sendiri) atau assets/ (isi publik, termasuk lagu yang sudah berizin). */
const at = __FULL__.music && !__FULL__.licensed ? own : file;
/** Gambar bundar di permukaan CD. Isi lengkap memakai olahan sampul aslinya (tools/disc-art.py); bila belum dibuat, sampul aslinya langsung. */
export const face = (t: Track) => at(t.disc ?? t.cover);
/** Urutan acak yang dimulai dari lagu sekarang, tanpa mengulang sebelum semua terputar. */
export function deal(n: number, first: number, rnd: () => number = Math.random) { const a = [...Array(n).keys()].filter((x) => x !== first); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return [first, ...a]; }
/** Lagu berikutnya dalam sebuah urutan. null = selesai (hanya saat habis sendiri dan ulangan mati). */
export function step(order: number[], i: number, d: 1 | -1, repeat: Repeat, ended: boolean): number | null { const k = order.indexOf(i) + d; if (ended && repeat === 'one') return i; if (k >= 0 && k < order.length) return order[k]; return ended && repeat === 'off' ? null : order[(k + order.length) % order.length]; }
export const clock = (s: number) => { const n = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0; return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

/** Satu-satunya sumber suara. Jendela Music, widget, menu bar, dan navigasi semuanya membaca dan menekan tombol di sini. */
export class Player {
  now: Now; private el: HTMLAudioElement | null = null; private subs = new Set<() => void>(); private order: number[]; private turn = 0; private at = -1; private want = false; private alt: HTMLAudioElement | null = null; // niat pengguna: tetap benar selama lagu baru masih dimuat
  constructor(private tracks: Track[], private make: () => HTMLAudioElement = () => new Audio()) { this.order = tracks.map((_, i) => i); this.now = { i: 0, on: false, load: false, err: false, t: 0, dur: tracks[0]?.duration ?? 0, vol: 0.7, mute: false, shuffle: false, repeat: 'off' }; }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.now;
  private set(p: Partial<Now>) { this.now = { ...this.now, ...p }; this.subs.forEach((f) => f()); }
  private audio() { return this.el ??= this.wire(this.make()); }
  private wire(a: HTMLAudioElement) {
    a.preload = 'metadata'; a.volume = this.now.vol; a.muted = this.now.mute;
    // Firefox bisa mengirim `error` saat perangkat suara hilang walau lagunya terus berjalan, jadi yang menentukan adalah waktunya masih bergerak atau tidak
    a.ontimeupdate = () => { if (!a.paused && !a.ended && !this.now.on && a.currentTime > this.now.t) this.set({ on: true, load: false, err: false }); if (Math.abs(a.currentTime - this.now.t) > 0.12) this.set({ t: a.currentTime }); };
    a.ondurationchange = () => { if (Number.isFinite(a.duration) && a.duration > 0) this.set({ dur: a.duration }); };
    a.onplaying = () => this.set({ on: true, load: false, err: false }); a.onwaiting = () => { if (!a.paused) this.set({ load: true }); };
    a.onpause = () => { if (!a.ended && !this.now.load && a.paused) { this.want = false; this.set({ on: false }); } }; a.onended = () => this.after();
    a.onerror = () => { if (!a.getAttribute('src') || this.el !== a) return; if (this.swap(a)) return; if (this.alt) { this.el = this.alt; this.alt = null; this.at = -1; } // berkasnya sendiri yang rusak: lagu berikutnya mulai dari jalur biasa lagi
      const fail = () => this.set({ on: false, load: false, err: true }), t = a.currentTime; if (a.paused || a.readyState < 2) fail(); else setTimeout(() => { if (!a.paused && a.currentTime <= t) fail(); }, 900); }; return a;
  }
  /** Browser menolak elemen audio (dilarang, atau formatnya tidak dibaca): sekali saja, pindah ke jalur Web Audio dengan lagu yang sama. */
  private swap(a: HTMLAudioElement) { if (__FULL__.titles || this.alt || a.readyState > 0 || typeof AudioContext === 'undefined') return false; this.alt = a; const go = this.want; a.removeAttribute('src'); this.el = this.wire(new Decoded() as unknown as HTMLAudioElement); this.at = -1; if (go) void this.play(); else this.cue(); return true; }
  /** Muat lagu tanpa memutar, supaya durasi aslinya terbaca saat Music dibuka. */
  cue() { const a = this.audio(); if (this.at !== this.now.i) { this.at = this.now.i; const f = this.tracks[this.now.i].src; if (f) { a.src = f.startsWith('https:') ? f : at(f); a.load(); } else if (__FULL__.titles) void this.fetch(); } return a; }
  /** Situs publik: alamat cuplikan datang dari Apple. Setelah tiba, lagu yang sedang dipilih dimuat, dan diputar bila sudah diminta. */
  private async fetch() { await clips(this.tracks); this.at = -1; if (!this.tracks[this.now.i].src) { const w = this.want; this.want = false; this.set({ on: false, load: false, err: w }); return; } if (this.want) void this.play(); else { this.cue(); this.set({}); } }
  async play() { // penekanan beruntun: hanya permintaan terakhir yang berlaku
    const a = this.cue(); this.want = true; if (!this.tracks[this.now.i].src) { a.load(); this.set({ load: true, err: false }); return; } // `fetch` meneruskannya begitu alamatnya tiba
    const mine = ++this.turn; this.set({ load: a.readyState < 3, err: false });
    try { await a.play(); } catch (e) { if (mine === this.turn && (e as DOMException).name !== 'AbortError' && !((e as DOMException).name === 'NotSupportedError' && this.swap(a))) { this.want = false; this.set({ on: false, load: false, err: (e as DOMException).name !== 'NotAllowedError' }); } }
  }
  pause() { this.want = false; this.turn++; this.el?.pause(); this.set({ on: false, load: false }); }
  toggle = () => { if (this.now.on || this.now.load) this.pause(); else void this.play(); };
  select(i: number, play = this.want) {
    if (i === this.now.i && this.at === i) { if (play && !this.now.on) void this.play(); return; }
    this.turn++; this.el?.pause(); this.set({ i, t: 0, dur: this.tracks[i].duration ?? 0, on: false, load: play, err: false }); if (play) void this.play(); else if (this.el) this.cue();
  }
  next = () => this.move(1); prev = () => { if (this.now.t > 3 && this.at === this.now.i) this.seek(0); else this.move(-1); };
  private move(d: 1 | -1) { const n = step(this.order, this.now.i, d, this.now.repeat, false); if (n === null) return; if (n === this.now.i) { this.seek(0); return; } this.select(n); }
  private after() { const n = step(this.order, this.now.i, 1, this.now.repeat, true); if (n === null) { this.want = false; this.set({ on: false, load: false }); return; } if (n === this.now.i) { this.seek(0); void this.play(); return; } this.select(n, true); }
  seek(t: number) { const a = this.cue(), v = Math.max(0, Math.min(this.now.dur, t)); if (a.readyState >= 1) a.currentTime = v; else a.addEventListener('loadedmetadata', () => { a.currentTime = v; }, { once: true }); this.set({ t: v }); }
  volume(v: number) { const vol = Math.max(0, Math.min(1, v)); if (this.el) { this.el.volume = vol; this.el.muted = false; } this.set({ vol, mute: false }); }
  mute = () => { const m = !this.now.mute; if (this.el) this.el.muted = m; this.set({ mute: m }); };
  shuffle = () => { const s = !this.now.shuffle; this.order = s ? deal(this.tracks.length, this.now.i) : this.tracks.map((_, i) => i); this.set({ shuffle: s }); };
  repeat = () => this.set({ repeat: ({ off: 'all', all: 'one', one: 'off' } as const)[this.now.repeat] });
}
export const player = new Player(TRACKS);
export const useNow = () => { const now = useSyncExternalStore(player.sub, player.get); return { ...now, track: TRACKS[now.i] }; };

/** Putaran CD. Semua piringan memakai satu sudut yang sama: dipercepat saat suara benar-benar keluar, melambat sampai berhenti, dan lanjut dari sudut terakhir. */
const FULL = 72; // derajat per detik
/** Waktu bingkai bisa lebih awal daripada jam saat tombol ditekan, jadi selisih negatif dianggap nol. Laju negatif membuat peramban menolak memutar. */
export const ease = (v: number, on: boolean, dt: number) => { const g = on ? FULL : 0, n = v + (g - v) * (1 - Math.exp(-Math.max(0, dt) * (on ? 2.6 : 3.4))); return Math.abs(g - n) < 0.4 ? g : n; };
/** Selama mempercepat dan melambat, sudutnya ditulis tiap bingkai. Begitu lajunya tetap, putaran diserahkan ke peramban (Web Animations), jadi tidak membebani halaman.
 *  Mengubah playbackRate tiap bingkai justru membuat animasinya terus memulai ulang dan CD tampak diam. */
const TURN = 360_000 / FULL, discs = new Map<HTMLElement, Animation>(); let base = 0, stamp = 0, vel = 0, raf = 0, last = 0;
const spot = () => { const a = vel === FULL ? discs.values().next().value : undefined; return (a ? +(a.currentTime ?? 0) : base + (performance.now() - stamp) * (vel / FULL)) % TURN; };
const set = (a: Animation) => { if (vel !== FULL && a.playState !== 'paused') a.pause(); a.currentTime = base; if (vel === FULL) a.play(); };
const pace = (v: number) => { base = spot(); stamp = performance.now(); vel = v; discs.forEach(set); };
const goal = () => player.now.on && !player.now.load && document.documentElement.dataset.motion !== 'off';
const tick = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000), on = goal(), v = ease(vel, on, dt); last = n; if (v !== vel) pace(v); raf = v !== (on ? FULL : 0) ? requestAnimationFrame(tick) : 0; };
const wake = () => { if (!raf && vel !== (goal() ? FULL : 0)) { last = performance.now(); raf = requestAnimationFrame(tick); } };
player.sub(wake);
/** Lagu berganti: CD yang baru selalu mulai tegak supaya judul di sampulnya langsung terbaca. Sudut CD lama diingat agar bisa diluruskan dengan halus. */
const left = new WeakMap<HTMLElement, number>(); let song = player.now.i;
player.sub(() => { if (player.now.i === song) return; song = player.now.i; const a = spot() / TURN * 360; discs.forEach((_, e) => left.set(e, a)); base = 0; stamp = performance.now(); discs.forEach(set); });
/** CD yang tidak aktif: diam dan tegak. */
export const rest = (e: HTMLElement) => { const a = left.get(e) ?? 0; left.delete(e); if (a < 1 || a > 359 || document.documentElement.dataset.motion === 'off') return () => {}; const g = e.animate([{ transform: `rotate(${a}deg)` }, { transform: `rotate(${a > 180 ? 360 : 0}deg)` }], { duration: 620, easing: 'cubic-bezier(.22,.9,.24,1)' }); return () => g.cancel(); };
export const turn = (e: HTMLElement) => { const a = e.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: TURN, iterations: Infinity }); base = spot(); stamp = performance.now(); set(a); discs.set(e, a); wake(); return () => { base = spot(); stamp = performance.now(); discs.delete(e); a.cancel(); }; };
