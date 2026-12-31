/** Geometri lipatan stiker: garis lipat tegak lurus n, sejauh d dari pusat. */
export interface Fold { front: string; flap: string; matrix: string; shade: string }
const px = (v: number) => `${v.toFixed(1)}px`;
export function fold(w: number, h: number, nx: number, ny: number, depth: number): Fold {
  const e = (Math.abs(nx) * w + Math.abs(ny) * h) / 2, d = e - depth, L = w + h;
  const pt = (a: number, b: number) => `${px(w / 2 + nx * a - ny * b)} ${px(h / 2 + ny * a + nx * b)}`;
  const poly = (a: number, b: number) => `polygon(${pt(a, -L)}, ${pt(a, L)}, ${pt(b, L)}, ${pt(b, -L)})`;
  const len = Math.abs(nx) * w + Math.abs(ny) * h, s = (v: number) => `${(50 + (v / len) * 100).toFixed(1)}%`;
  return {
    front: poly(-L, d), flap: poly(d, L),
    matrix: `matrix(${[1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * d * nx, 2 * d * ny].map((v) => v.toFixed(4)).join(',')})`,
    shade: `linear-gradient(${((Math.atan2(nx, -ny) * 180) / Math.PI).toFixed(1)}deg, #a9adb8 ${s(d)}, #fff ${s(d + depth * 0.28)}, #e3e5ea ${s(d + depth * 0.62)}, #f7f7f9 ${s(e)})`,
  };
}
