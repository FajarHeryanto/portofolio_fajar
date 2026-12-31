export const SITUS = {
  nama: 'Fajar Heryanto Saputra',
  namaPendek: 'Fajar Heryanto',
  profesi: 'Frontend & 3D Web Developer, Cybersecurity & Database',
  profesiBergantian: ['Frontend & 3D Web Developer', 'Cybersecurity', 'Database'],
  pengantar: 'Merancang antarmuka interaktif, sistem database, dan fondasi keamanan web yang terukur',
  email: 'fajarheryantosaputra@gmail.com',
  sosial: [
    { nama: 'GitHub', url: 'https://github.com/FajarHeryanto' },
    { nama: 'LinkedIn', url: 'https://www.linkedin.com/in/fajar-heryanto-saputra-321022388' },
  ],
  tentang: {
    judul: 'Dari tampilan sampai data di baliknya',
    isi: 'Saya Fajar, pengembang web yang mengerjakan antarmuka 3D, database, dan keamanan sebagai satu kesatuan. Tampilan yang menarik perlu data yang tersusun rapi, dan data yang rapi perlu dijaga sejak awal.',
    catatan: 'Teks draf, menunggu cerita dari Fajar', // kosongkan setelah teks asli masuk
  },
};

export const CATATAN_KEAHLIAN = 'Daftar draf, menunggu konfirmasi dari Fajar'; // kosongkan setelah dikonfirmasi

// Adegan 3D memakai tepat 3 kelompok dengan 4 keahlian. Isi `karya` dengan nama berkas di src/content/karya.
export const KEAHLIAN = [
  { nama: 'Frontend & 3D', isi: ['HTML & CSS', 'TypeScript', 'React', 'Three.js'], karya: ['ruang-tenun', 'kopi-lereng'] },
  { nama: 'Database', isi: ['Pemodelan data', 'SQL', 'PostgreSQL', 'Optimasi kueri'], karya: ['skema-gudang', 'jadwal-klinik'] },
  { nama: 'Keamanan web', isi: ['Autentikasi', 'Kontrol akses', 'OWASP Top 10', 'Audit dependensi'], karya: ['pantau-arus', 'kunci-ganda'] },
];

const PRATINJAU = import.meta.env.PUBLIC_PRATINJAU === 'ya';
export const alamat = (jalur: string) => (PRATINJAU ? '.' + jalur : jalur);
