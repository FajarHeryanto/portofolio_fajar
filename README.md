# Portofolio Fajar Heryanto Saputra

Situs satu halaman dengan satu dunia 3D yang mengikuti scroll, ditambah halaman biasa untuk tiap karya. Dibuat dengan Astro 7, TypeScript, dan Three.js.

## Menjalankan di komputer

Perlu Node.js 22.23.4 atau lebih baru.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # memeriksa tipe, lalu membuat folder dist
npm run preview  # melihat hasil build
```

## Memasang di Vercel

1. Unggah folder ini ke repositori GitHub.
2. Di Vercel pilih **Add New > Project**, lalu impor repositori itu. Pengaturan Astro terbaca otomatis.
3. Tekan **Deploy**.

Setelah domain final siap, tambahkan domain di pengaturan proyek Vercel, isi variabel `SITE_URL` dengan alamat lengkapnya, lalu deploy ulang.

| Variabel | Isi |
| --- | --- |
| `SITE_URL` | Domain final, misalnya `https://nama-domain.com`. Kosong berarti memakai alamat Vercel |
| `PUBLIC_INDEKS` | `ya` setelah karya contoh diganti. Selama kosong, situs meminta mesin pencari tidak menampilkannya |

## Mengganti isi

- **Nama, email, tautan, teks Tentang, keahlian:** `src/data/situs.ts`
- **Karya:** satu berkas Markdown per karya di `src/content/karya`. Nama berkas menjadi alamatnya, misalnya `ruang-tenun.md` menjadi `/karya/ruang-tenun/`
- **Gambar karya:** folder `src/assets/karya`, rasio 16:9, lebar minimal 1.600 px, tepat 4 gambar per karya

Karya diurutkan menurut `urutan`, dan enam yang pertama tampil di adegan 3D. Hapus `contoh: true` untuk karya asli. `panel` berisi versi gambar tanpa tulisan untuk panel kaca dan boleh dihapus, sehingga gambar biasa yang dipakai. Isi `tautan` menampilkan tombol Buka situs.

Kalau judul atau teks bagian Masuk orbit berubah, sesuaikan di `src/pages/index.astro`. Gambar pratinjau tautan ada di `public/og.jpg`.

## Susunan kode

- `src/adegan`: seluruh dunia 3D. Warna temanya ada di `tema.js`
- `src/skrip/utama.ts`: posisi scroll, jendela detail, dan kursor
- `vercel.json`: header keamanan. Kalau menambah layanan luar seperti statistik, alamatnya perlu diizinkan di `Content-Security-Policy`

## Catatan `npm audit`

`npm audit` melaporkan celah pada `svgo` dan pustaka turunannya, yang dibawa oleh Astro. Pustaka itu hanya berjalan saat build dan tidak ikut terkirim ke pengunjung. Jangan jalankan `npm audit fix --force`, karena perintah itu menurunkan Astro ke versi 5. Perbarui Astro saat versi perbaikannya keluar.
