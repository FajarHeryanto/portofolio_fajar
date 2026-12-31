// Data karya dan gambar panel. Gambar dimuat dulu, lalu adegan mengambilnya secara langsung.
const isi = JSON.parse(document.getElementById('data-adegan').textContent);
export const KARYA = isi.karya, PROFESI = isi.profesi;
const siap = new Map();

export async function muatGambar(ponsel) {
  await Promise.all(KARYA.flatMap((k, i) => {
    const g = ponsel ? k.kecil : k.besar;
    return ['panel', 'kaca'].flatMap(jenis => g[jenis].map(async (src, v) => { const m = new Image(); m.src = src; await m.decode(); siap.set(`${jenis}-${i}-${v}`, m); }));
  }));
}
export const gambarPanel = (i, v) => siap.get(`panel-${i}-${v}`), gambarKaca = (i, v) => siap.get(`kaca-${i}-${v}`);
