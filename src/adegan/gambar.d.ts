export interface Karya { id: string; judul: string; keterangan: string; alamat: string }
export const KARYA: Karya[];
export const PROFESI: string[];
export function muatGambar(ponsel: boolean): Promise<void>;
