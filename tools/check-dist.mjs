// Memastikan folder hasil build siap menjadi akar situs: index.html ada, dan setiap alamat aset relatif di HTML, CSS, dan JS menunjuk ke berkas yang benar-benar ada.
// Huruf besar dan kecil ikut dibandingkan, karena GitHub Pages membedakannya.
// node tools/check-dist.mjs dist-release
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(process.argv[2] ?? 'dist-release'), bad = [], walk = (p) => fs.readdirSync(p, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(p, f.name)) : [path.join(p, f.name)]));
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('index.html tidak ada di akar folder build.'); process.exit(1); }
const files = new Set(walk(root).map((f) => path.relative(root, f).split(path.sep).join('/'))); let n = 0;
const need = (from, to) => { n++; if (!files.has(to)) bad.push(`${from}: ${to} tidak ada`); };
for (const f of files) { if (!/\.(html|css|js)$/.test(f)) continue; const s = fs.readFileSync(path.join(root, f), 'utf8');
  if (f.endsWith('.html')) for (const m of s.matchAll(/(?:src|href)=["'](\.?\/[^"'#?]+)["']/g)) need(f, path.posix.normalize(m[1].replace(/^\//, '')));
  if (f.endsWith('.css')) for (const m of s.matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^(data|blob|https?|#)/.test(m[1])) need(f, path.posix.normalize(m[1].startsWith('/') ? m[1].slice(1) : path.posix.join(path.posix.dirname(f), m[1])));
  for (const m of s.matchAll(/["'`(]\.?\/?(assets\/[\w./-]+\.(?:webp|png|jpg|svg|mp4|woff2|js|css))["'`)]/g)) need(f, m[1]); }
for (const p of ['robots.txt', 'favicon.svg', 'assets/approved/wallpaper-1080.mp4', 'assets/approved/wallpaper-720.mp4', 'assets/approved/wallpaper-poster.webp', 'assets/approved/inter-latin.woff2']) need('wajib', p);
if (process.env.SITE_URL) { const u = process.env.SITE_URL.replace(/\/$/, ''), h = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); if (!h.includes(`rel="canonical" href="${u}/"`)) bad.push(`canonical bukan ${u}/`); need('wajib', 'sitemap.xml'); need('wajib', 'assets/og.jpg'); }
console.log(`${files.size} berkas, ${n} rujukan aset diperiksa.`); if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); } console.log('index.html ada di akar dan semua aset lengkap.');
