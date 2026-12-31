import { asset } from '../lib/asset';
import meta from '../content/shots.json';
/** Semua gambar studi kasus adalah tangkapan layar, golden test, atau cuplikan video dari proyeknya sendiri. Jenisnya selalu ditulis di bawah gambar. */
export type Kind = 'screen' | 'golden' | 'frame' | 'evidence' | 'local';
export const SHOTS = meta as Record<string, { w: number; h: number; kind: Kind }>;
export const tall = (id: string) => SHOTS[id].h > SHOTS[id].w;
export function Shot({ id, alt }: { id: string; alt: string }) { const m = SHOTS[id]; return <img className="pic" src={asset(`${id}.webp`)} alt={alt} width={m.w} height={m.h} loading="lazy" decoding="async" draggable={false} style={{ aspectRatio: `${m.w}/${m.h}` }} />; }
