import type { APIRoute } from 'astro';

// Selama PUBLIC_INDEKS kosong, halaman memakai noindex. Perayap tetap boleh membaca supaya tanda itu terlihat.
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`);
