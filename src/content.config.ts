import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const karya = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/karya' }),
  schema: ({ image }) =>
    z.object({
      judul: z.string(),
      urutan: z.number(), // enam karya pertama tampil di adegan 3D
      bidang: z.string(),
      tahun: z.string(),
      ringkas: z.string(),
      peran: z.string(),
      tautan: z.url().optional(),
      contoh: z.boolean().default(false), // true menampilkan label "Karya contoh"
      gambar: z.array(z.object({ berkas: image(), alt: z.string() })).length(4), // yang pertama adalah sampul
      panel: z.array(image()).length(4).optional(), // versi tanpa tulisan untuk panel kaca, boleh dikosongkan
    }),
});

export const collections = { karya };
