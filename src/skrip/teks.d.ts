export interface TeksHidup { ukur(): void; langkah(t: number, mx: number, my: number): void }
export function hidupkanTeks(opsi: { judul: HTMLElement; peran: HTMLElement; daftar: string[] }): TeksHidup;
