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

Repo ini publik. Jangan masukkan CV lengkap, nomor telepon, atau berkas lagu.

Lagu diputar dari cuplikan resmi yang dialirkan dari Apple. Tautan Apple Music dan keterangan sumbernya harus tetap tampil.
