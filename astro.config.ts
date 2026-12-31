import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Domain final diisi lewat SITE_URL. Sebelum itu dipakai alamat bawaan Vercel.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:4321');
const pratinjau = process.env.PUBLIC_PRATINJAU === 'ya'; // versi satu halaman dengan alamat berkas relatif

export default defineConfig({
  site,
  trailingSlash: pratinjau ? 'ignore' : 'always',
  integrations: [sitemap()],
  build: { inlineStylesheets: 'never', ...(pratinjau ? { assetsPrefix: '.' } : {}) },
  vite: { build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 800 } },
});
