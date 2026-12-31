import { getCollection } from 'astro:content';

export const JUMLAH_DI_ADEGAN = 6;

export async function semuaKarya() {
  const daftar = (await getCollection('karya')).sort((a, b) => a.data.urutan - b.data.urutan);
  if (daftar.length < JUMLAH_DI_ADEGAN) throw new Error(`Adegan 3D memerlukan minimal ${JUMLAH_DI_ADEGAN} karya, baru ada ${daftar.length}`);
  return daftar;
}
export const keterangan = (k: { contoh: boolean }, isi: string) => (k.contoh ? `Karya contoh, ${isi}` : isi);
