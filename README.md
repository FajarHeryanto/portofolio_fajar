# Portofolio Fajar Heryanto Saputra

Portofolio interaktif bergaya macOS. Dibuat dengan React, TypeScript, dan Vite. Alamatnya https://fajarheryantosaputra.cv

## Menjalankan

Perlu Node.js 22.13 atau lebih baru.

```bash
npm ci
npm run dev             # http://localhost:5173
npm run build:release   # build publik ke dist-release, langsung diaudit
npm run preview:release # melihat hasil build
npm run lint
npm test
```

## Deployment

Setiap push ke `main` menjalankan `.github/workflows/deploy.yml`: menolak berkas privat, lint, tes, build publik, audit, memeriksa aset, lalu mengirim `dist-release` ke GitHub Pages.

Di **Settings > Pages**, Source harus **GitHub Actions** dan Custom domain `fajarheryantosaputra.cv`. Berkas `CNAME` tidak diperlukan. Kalau domainnya berganti, ubah juga `SITE_URL` di workflow.

## Mengganti isi

| Isi | Berkas |
|---|---|
| Profil, kontak, pendidikan, pengalaman | `src/content/profile.json` |
| Proyek dan studi kasus | `src/content/projects.json`, `src/content/cases.json` |
| Sertifikat | `src/content/certificates.json` |
| Lagu | `src/content/music.json` |

Repo ini publik. Jangan masukkan CV lengkap, nomor telepon, atau berkas lagu yang belum berizin.

## Isi lengkap di komputer sendiri

Ikon Dock, sampul, dan lagu kiriman disimpan di `private/`, yang tidak pernah masuk Git:

```
private/playlist.json
private/dock/{messages,notes,music,terminal,photos}.webp
private/music/audio/*.mp3
private/music/covers/*.webp
```

```bash
npm run dev:local                               # server dev, isi lengkap
npm run build:local && npm run preview:local    # hasil build, isi lengkap (dist-local)
```

`npm run dev` memakai isi lengkap bila `private/` ada, dan isi publik bila tidak ada. Berkas yang kurang disebut di terminal. Jangan unggah `dist-local`.

## Izin aset

Selama izinnya belum tercatat, `npm run build:release` memakai ikon dan sampul pengganti serta cuplikan resmi Apple 30 detik, dan mengatakannya di terminal. Tautan Apple Music dan keterangan sumbernya harus tetap tampil di mode itu.

Setelah izinnya benar-benar ada:

1. Di `assets-licensed.json`, ubah `approved` menjadi `true` dan isi `evidence` (pemberi izin, tanggal, nomor lisensi) untuk setiap berkas dalam kelompoknya: 5 ikon, atau 7 lagu beserta 7 sampul.
2. Salin berkasnya dari `private/` ke `assets-licensed/` dengan jalur yang sama, misalnya `assets-licensed/music/audio/02-dear-god.mp3`.
3. Jalankan `npm run rights`, lalu `npm run build:release`.

Rilis lalu memakai ikon, sampul, dan lagu penuh itu tanpa mengubah kode. Berkas yang belum disetujui atau isinya berbeda ditolak oleh build, audit, dan CI. Rinciannya di `docs/ASSET_REGISTER.md`.
