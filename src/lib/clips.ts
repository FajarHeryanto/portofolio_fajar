import type { Track } from './player';
/** Situs publik: cuplikan resmi 30 detik dari Apple, dialirkan langsung dari server Apple ke elemen audio yang sama. Tidak ada berkas lagu di hosting.
 *  Alamatnya diminta sekali, baru saat pengunjung membuka pemutar atau menekan putar, tidak pernah saat halaman dimuat. */
const API = 'https://itunes.apple.com/lookup?country=US&id=', HOST = /^https:\/\/[a-z0-9-]+\.itunes\.apple\.com\//;
interface Hit { trackId?: number; previewUrl?: string; trackViewUrl?: string }
let job: Promise<void> | null = null;
export const clips = (tracks: Track[]) => (job ??= (async () => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(API + tracks.map((x) => x.apple).join(','), { signal: stop.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }), hits = ((await r.json()) as { results: Hit[] }).results;
    for (const x of tracks) { const h = hits.find((y) => y.trackId === x.apple); if (h?.previewUrl && HOST.test(h.previewUrl)) x.src = h.previewUrl; if (h?.trackViewUrl?.startsWith('https://music.apple.com/')) x.link = h.trackViewUrl; }
  } catch { job = null; /* boleh dicoba lagi pada tekanan berikutnya */ } finally { clearTimeout(t); }
})());
