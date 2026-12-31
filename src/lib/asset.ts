/** Pada paket satu-file, isi aset disuntikkan ke window.__A. */
declare global { interface Window { __A?: Record<string, string>; /** Isi mentah lagu pada paket satu-file, per alamat blob-nya. */ __B?: Record<string, Uint8Array>; __boot?: number } }
const packed = typeof window === 'undefined' ? undefined : window.__A;
/** Berkas di bawah public/assets/, misalnya file('dock/notes.webp'). */
export const file = (path: string) => packed?.[path] ?? `${import.meta.env.BASE_URL}assets/${path}`;
export const asset = (name: string) => packed?.[name] ?? `${import.meta.env.BASE_URL}assets/approved/${name}`;
/** Lagu, sampul, dan CV untuk tinjauan lokal. Folder ini tidak ada pada build publik. */
export const own = (path: string) => packed?.[`private/${path}`] ?? `${import.meta.env.BASE_URL}private/${path}`;
