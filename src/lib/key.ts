/** Pose tombol 3D. Angka dari audit referensi: miring dasar 26°, naik turun ±10,5° dan menoleh ±12,5° mengikuti kursor. */
export const REST = { rx: 26, ry: 0, lift: 0, press: 0 };
/** Referensi: sampai dalam 70 sampai 130 ms, kembali 130 sampai 200 ms, tanpa pantulan yang terlihat. */
export const K = { k: 700, d: 46 };
export type Pose = typeof REST;
export function keyPose(nx: number, ny: number, on: boolean, press: boolean): Pose {
  if (!on) return { ...REST, press: press ? 1 : 0 };
  const c = (v: number) => Math.max(-1, Math.min(1, v));
  return { rx: 26 - 10.5 * c(ny), ry: 12.5 * c(nx), lift: 1, press: press ? 1 : 0 };
}
/** Satu langkah pegas; dipakai bersama oleh semua sumbu. */
export function spring(x: number, v: number, to: number, dt: number, k: number, d: number): [number, number] {
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { v += ((to - x) * k - v * d) * h; x += v * h; }
  return [x, v];
}
