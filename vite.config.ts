import { createHash } from 'node:crypto';
import { cpSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { entries, FOLDER, group } from './tools/rights.mjs';

/* Satu situs, dua isi. Yang membedakan hanya content.config.json:
   - "public" dipakai oleh build, preview, dan dev:public. Tidak pernah membaca folder private/.
   - "release" dipakai oleh build:release (vite --mode release). Nilai "licensed" berarti: pakai ikon, sampul, dan MP3 kiriman bila izinnya tercatat di assets-licensed.json; bila belum, pakai ikon buatan sendiri dan cuplikan resmi Apple. Alasannya selalu ditulis di terminal.
   - "local" dipakai oleh dev:local dan build:local (vite --mode full; Vite melarang nama mode "local"), dan oleh dev bila folder private/ ada. Yang hilang dari private/ disebut di terminal dan bagian itu memakai isi publik. */
interface Choice { music: 'titles' | 'demo' | 'full' | 'licensed'; cv: 'summary' | 'full'; contact: string[]; icons?: 'own' | 'licensed' }
interface Track { src: string; cover: string; disc?: string }
const ROOT = dirname(fileURLToPath(import.meta.url)), OWN = join(ROOT, 'private'), DEMO = join(ROOT, 'assets-source', 'demo'), CV = ['CV_ATS_Fajar_Heryanto_Saputra_Revisi.pdf', 'cv-page.webp'];
const ICONS = ['messages', 'notes', 'music', 'terminal', 'photos'].map((n) => `dock/${n}.webp`), CLEARED = join(ROOT, FOLDER), ORIGINAL = join(ROOT, 'assets-source', 'dock-original');
const read = <T,>(...f: string[]): T => JSON.parse(readFileSync(join(ROOT, ...f), 'utf8')) as T;
const has = (files: string[]) => files.filter((f) => !existsSync(join(OWN, f)));

/** Berkas yang benar-benar dipakai build ini. Hanya daftar inilah yang disalin ke hasil build. */
export function plan(mode: string, dev = false) {
  if (dev && mode === 'development' && existsSync(OWN)) mode = 'full';
  const want = read<Record<string, Choice>>('content.config.json')[mode === 'full' ? 'local' : mode === 'release' ? 'release' : 'public'], miss: string[] = []; let tracks: Track[] | null = null, cv = false;
  if (want.music === 'full') { if (!existsSync(join(OWN, 'playlist.json'))) miss.push('private/playlist.json'); else { const l = read<Track[]>('private', 'playlist.json'), gone = has(l.flatMap((t) => [t.src, t.cover])); if (gone.length) miss.push(...gone.map((f) => `private/${f}`)); else { tracks = l.map((t) => { const d = t.cover.replace('/covers/', '/discs/'); return d !== t.cover && !has([d]).length ? { ...t, disc: d } : t; }); } } }
  if (want.cv === 'full') { const gone = has(CV); if (gone.length) miss.push(...gone.map((f) => `private/${f}`)); else cv = true; }
  // rilis: ikon dan musik dinilai terpisah, masing-masing harus lengkap izinnya. Berkas berizin yang hilang atau berubah menghentikan build (lihat tools/rights.mjs).
  const wait: string[] = []; let covers: Record<string, string> | null = null, icons: 'own' | 'licensed' | 'original' | null = null, licensed: string[] = [];
  if (want.icons === 'own') { const gone = has(ICONS); if (gone.length) miss.push(...gone.map((f) => `private/${f}`)); else icons = 'own'; }
  if (want.icons === 'licensed') { const r = group('icons', ROOT); icons = r.ok ? 'licensed' : 'original'; wait.push(...r.wait); }
  if (want.music === 'licensed') { const r = group('music', ROOT); wait.push(...r.wait); if (r.ok) { licensed = r.files.map((f) => f.file); const e = entries(ROOT);
    tracks = read<(Track & { id: string })[]>('src', 'content', 'music.json').map(({ id, ...t }) => { const mine = (k: string) => e.find((x) => x.id === id && x.kind === k)!; return { ...t, id, apple: undefined, link: undefined, src: `licensed/${mine('audio').file}`, cover: `licensed/${mine('cover').file}`, duration: mine('audio').duration }; }); }
    else { const c = group('covers', ROOT); if (c.ok) { licensed = c.files.map((f) => f.file); covers = Object.fromEntries(c.files.map((f) => [f.id!, `licensed/${f.file}`])); } } } // sampul asli, sementara suaranya tetap cuplikan resmi Apple
  const full = want.music === 'full' ? tracks ?? [] : [];
  return { tracks, demo: want.music === 'demo', titles: !tracks && want.music !== 'demo', cv, contact: want.contact, icons, licensed, covers, wait, miss, files: [...full.flatMap((t) => [t.src, t.cover, ...(t.disc ? [t.disc] : [])]), ...(cv ? CV : [])] };
}

const MIME: Record<string, string> = { '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.pdf': 'application/pdf' };
const content = (p: ReturnType<typeof plan>): Plugin => {
  let out = '', building = false, warn = (s: string) => console.warn(s);
  return {
    name: 'fajar-content', enforce: 'pre',
    configResolved: (c) => { building = c.command === 'build'; out = resolve(c.root, c.build.outDir); warn = (s) => c.logger.warn(s); if (c.command === 'serve' && !c.isProduction) c.logger.info(`\n  Isi: ${p.tracks ? `LENGKAP (LOCAL FULL-CONTENT). Musik ${p.tracks.length} lagu asli dari private/` : p.demo ? 'CONTOH. Musik contoh orisinal' : 'PUBLIK (PUBLIC-SAFE). 7 lagu pilihan lewat cuplikan resmi Apple, tanpa berkas lagu'}, CV ${p.cv ? 'PDF asli' : 'ringkasan'}. ${p.tracks || p.cv ? 'Hanya untuk komputer ini; jangan dibagikan.' : ''}`.trimEnd()); if (building && p.wait.length) warn(`\n[izin aset] Rilis ini memakai ${[p.icons === 'original' && 'ikon Dock pengganti', p.titles && `${p.covers ? '' : 'sampul pengganti dan '}cuplikan Apple 30 detik`].filter(Boolean).join(', serta ')}, karena izin ${p.wait.length} berkas kiriman belum tercatat di assets-licensed.json.\n`); if (p.miss.length) warn(`\n[isi lokal] ${p.miss.length} berkas belum ada, jadi bagian itu memakai isi publik:\n  ${p.miss.slice(0, 4).join('\n  ')}${p.miss.length > 4 ? '\n  ...' : ''}\n`); },
    // music.json dan profile.json selalu ada di src/content. Isinya diganti atau disaring di sini, sebelum masuk ke bundel.
    load(id) {
      const f = id.split('?')[0].replaceAll('\\', '/');
      if (p.tracks && f.endsWith('/src/content/music.json')) return JSON.stringify(p.tracks);
      if (p.covers && f.endsWith('/src/content/music.json')) return JSON.stringify(read<{ id: string }[]>('src', 'content', 'music.json').map((t) => ({ ...t, cover: p.covers![t.id] })));
      if (p.demo && f.endsWith('/src/content/music.json')) return readFileSync(join(ROOT, 'src', 'content', 'music-demo.json'), 'utf8');
      if (f.endsWith('/src/content/profile.json')) { const o = read<{ contact: Record<string, string> }>('src', 'content', 'profile.json'); o.contact = Object.fromEntries(p.contact.filter((k) => o.contact[k]).map((k) => [k, o.contact[k]])); return JSON.stringify(o); }
      // catatan kerja (status verifikasi, status tinjauan) tetap di sumber, tidak ikut ke bundle
      if (f.endsWith('/src/content/certificates.json')) return JSON.stringify(read<Record<string, unknown>[]>('src', 'content', 'certificates.json').map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !NOTES.includes(k)))));
      return null;
    },
    configureServer: (s) => { if (p.icons === 'own') s.middlewares.use('/assets/dock', (q, r, next) => { const f = `dock${(q.url ?? '').split('?')[0]}`; if (!ICONS.includes(f)) { next(); return; } r.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'no-cache' }); createReadStream(join(OWN, f)).pipe(r); });
      if (p.demo) s.middlewares.use('/assets/demo', (q, r, next) => { const f = join(DEMO, (q.url ?? '').split('?')[0].replace(/^\//, '')); if (!f.startsWith(DEMO) || !existsSync(f)) { next(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] }); createReadStream(f).pipe(r); }); if (p.files.length) s.middlewares.use('/private', (q, r, next) => {
      const name = decodeURIComponent((q.url ?? '').split('?')[0]).replace(/^\//, ''); if (!p.files.includes(name)) { next(); return; }
      const f = join(OWN, ...name.split('/')), n = statSync(f).size, m = q.headers.range?.match(/bytes=(\d+)-(\d*)/), a = m ? +m[1] : 0, b = m?.[2] ? Math.min(+m[2], n - 1) : n - 1;
      r.writeHead(m ? 206 : 200, { 'content-type': MIME[extname(f)], 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m ? { 'content-range': `bytes ${a}-${b}/${n}` } : {}) }); createReadStream(f, { start: a, end: b }).pipe(r);
    }); },
    // server dev juga memanggil closeBundle saat ditutup; tanpa pemeriksaan ini berkas privat akan tersalin ke dist/
    closeBundle: () => { if (!building || !existsSync(out)) return; for (const f of p.files) { const to = join(out, 'private', ...f.split('/')); mkdirSync(to.slice(0, to.lastIndexOf(sep)), { recursive: true }); cpSync(join(OWN, ...f.split('/')), to); }
      if (p.demo) cpSync(DEMO, join(out, 'assets', 'demo'), { recursive: true });
      for (const f of p.licensed) { const to = join(out, 'assets', 'licensed', ...f.split('/')); mkdirSync(dirname(to), { recursive: true }); cpSync(join(CLEARED, ...f.split('/')), to); }
      if (p.icons) for (const f of ICONS) cpSync(p.icons === 'original' ? join(ORIGINAL, f.slice(5)) : join(p.icons === 'own' ? OWN : CLEARED, f), join(out, 'assets', f)); },
  };
};

const NOTES = ['verification_status', 'data_status', 'verification_url', 'preview_status', 'internal_preview_available'];

/** Layar kunci langsung dari HTML pada kunjungan pertama, dengan kelas CSS yang sama seperti komponennya (Opening.tsx), jadi jam sudah tampil selagi JavaScript diunduh.
 *  React lalu mengganti isinya di posisi yang sama; `--boot` dan `__boot` membuat gerak masuk dan acakan digit jamnya diteruskan, bukan diulang. Syaratnya sama dengan shouldIntro di src/lib/intro.ts. */
const SHELL = `try{(function(){var g=function(k){try{return localStorage.getItem(k)}catch(e){return null}},s=0,m=g('fp.motion'),h=history.state;try{s=sessionStorage.getItem('fp.intro')==='seen'}catch(e){}
if(s||/^#(work|about)/.test(location.hash)||(h&&h.p)||(m?m!=='on':0)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var l=g('fp.lang'),id=l?l==='id':navigator.language.indexOf('id')===0,d=new Date(),z=function(n){return(n<10?'0':'')+n};
document.getElementById('root').innerHTML='<div class="app" data-scene="hero" data-intro="lock"><div class="wall" style="background-image:url(&quot;'+W+'&quot;)"><i></i></div><section class="open" data-stage="lock"><div class="olock"><div class="oclock"><p class="odate">'+d.toLocaleDateString(id?'id-ID':'en-GB',{weekday:'long',day:'numeric',month:'long'})+'</p><p class="otime"><span>'+z(d.getHours())+(id?'.':':')+z(d.getMinutes())+'</span></p></div></div></section></div>';window.__boot=performance.now();
var o=document.querySelector('.otime'),f=o.textContent,n=f.replace(/\\D/g,'').length,k=0,q=setInterval(function(){var c=0;if(k>11||!o.isConnected){clearInterval(q);o.removeAttribute('data-roll');return}o.setAttribute('data-roll',f.replace(/\\d/g,function(x){var i=c++;return k>=11*(.45+.55*(i+1)/n)?x:String((k*7+i*3+8)%10)}));k++},58)})()}catch(e){}`;

/** Kepala halaman dan isi untuk mesin pencari, disusun dari src/content. Alamat situs, canonical, dan gambar Open Graph mutlak baru ada bila SITE_URL diisi (Phase 8), jadi tidak pernah ada domain karangan. */
const head = (mode: string, site = process.env.SITE_URL?.replace(/\/$/, '')): Plugin => ({
  name: 'fajar-head',
  transformIndexHtml: { order: 'post', handler: (_html, ctx) => {
    type L = { id: string; en: string };
    const me = read<{ name: string; headline: L; about: L; focus: L[]; contact: Record<string, string>; location: { label: L }; education: { institution: L; program: L; to: string }[]; experience: { role: L; organization: L; from: string; to: string }[] }>('src', 'content', 'profile.json');
    const work = read<{ id: string; title: string; description: L; stack: string[]; links: { url: string | null; type: string }[] }[]>('src', 'content', 'projects.json'), certs = read<{ title: string; issuer: string }[]>('src', 'content', 'certificates.json');
    const e = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), title = `${me.name} | Developer`, about = `${me.name}, ${me.headline.en}. ${me.about.en}`;
    const og = (property: string, content: string) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const });
    const person = { '@context': 'https://schema.org', '@type': 'Person', name: me.name, description: me.about.en, jobTitle: 'Developer', affiliation: { '@type': 'CollegeOrUniversity', name: me.education[0].institution.en }, knowsAbout: me.focus.map((f) => f.en), sameAs: [me.contact.github, me.contact.linkedin].filter(Boolean), ...(site ? { url: `${site}/` } : {}) };
    const list = (h: string, items: string[]) => `<h2>${h}</h2><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
    const plain = `<main><h1>${e(me.name)}</h1><p>${e(me.headline.en)}. ${e(me.about.en)} ${e(me.location.label.en)}.</p>${list('Work', work.map((p) => `<h3>${e(p.title)}</h3><p>${e(p.description.en)} ${e(p.stack.join(', '))}.</p>${p.links.filter((l) => l.url).map((l) => `<a href="${e(l.url!)}">${e(p.title)}, ${l.type}</a>`).join(' ')}`))}${list('Education and experience', [...me.education.map((s) => `${e(s.program.en)}, ${e(s.institution.en)}, ${s.to}`), ...me.experience.map((s) => `${e(s.role.en)}, ${e(s.organization.en)}, ${s.from} to ${s.to}`)])}${list('Certificates', certs.map((c) => `${e(c.title)}, ${e(c.issuer)}`))}<p>The animated version of this portfolio needs JavaScript.</p></main>`;
    return [
      { tag: 'meta', attrs: { name: 'fajar-content', content: mode }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: './assets/approved/inter-latin.woff2', crossorigin: '' }, injectTo: 'head-prepend' },
      // poster yang sama dengan pilihan di Shell.tsx (WALL)
      { tag: 'script', attrs: { 'data-preload': '' }, children: "var l=document.createElement('link'),W='./assets/approved/wallpaper-poster'+(innerWidth*devicePixelRatio>1300?'':'-720')+'.webp';l.rel='preload';l.as='image';l.href=W;document.head.append(l)", injectTo: 'head-prepend' },
      { tag: 'style', attrs: { 'data-preload': '' }, children: '@font-face{font-family:Inter;src:url("./assets/approved/inter-latin.woff2") format("woff2");font-weight:400 800;font-display:swap}', injectTo: 'head' },
      // hanya pada hasil build: di mode dev CSS baru datang bersama JavaScript, jadi jamnya akan tampil tanpa gaya
      ...(ctx.server ? [] : [{ tag: 'script', attrs: { 'data-preload': '' }, children: SHELL, injectTo: 'body' as const }]),
      og('og:type', 'profile'), og('og:title', title), og('og:description', about), og('og:locale', 'en_GB'), og('og:locale:alternate', 'id_ID'), og('profile:first_name', 'Fajar'), og('profile:last_name', 'Heryanto Saputra'),
      { tag: 'meta', attrs: { name: 'twitter:card', content: site ? 'summary_large_image' : 'summary' }, injectTo: 'head' },
      ...(site ? [og('og:url', `${site}/`), og('og:image', `${site}/assets/og.jpg`), { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' as const }] : []),
      { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(person).replace(/</g, '\\u003c'), injectTo: 'head' },
      { tag: 'noscript', children: plain, injectTo: 'body' },
    ];
  } },
});

/** Berkas untuk hosting, hanya pada build:release: header keamanan dan cache (_headers dibaca Cloudflare Pages dan Netlify), robots.txt, dan sitemap.xml.
 *  CSP hanya mengizinkan skrip dari situs sendiri, pemutar resmi YouTube, dan skrip sebaris yang sidik jarinya dihitung dari index.html build ini. Sitemap baru ada bila SITE_URL diisi. */
const deploy = (site = process.env.SITE_URL?.replace(/\/$/, '')): Plugin => { let out = '', building = false; return {
  name: 'fajar-deploy', apply: 'build', configResolved: (c) => { building = c.command === 'build'; out = resolve(c.root, c.build.outDir); if (!site) c.logger.warn('\n[rilis] SITE_URL belum diisi, jadi canonical, gambar Open Graph, dan sitemap belum dibuat.\n'); },
  closeBundle: { order: 'post', sequential: true, handler: () => { if (!building) return; const html = readFileSync(join(out, 'index.html'), 'utf8'), hash = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter((m) => !/ld\+json/.test(m[1])).map((m) => `'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
    const csp = ["default-src 'self'", `script-src 'self' ${hash.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob: https://audio-ssl.itunes.apple.com", "font-src 'self'", "connect-src 'self' https://itunes.apple.com", "frame-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"].join('; ');
    writeFileSync(join(out, '_headers'), `/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n  X-Frame-Options: DENY\n  Cross-Origin-Opener-Policy: same-origin\n\n/assets/*.js\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/*.css\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/approved/*\n  Cache-Control: public, max-age=604800\n\n/assets/cd/*\n  Cache-Control: public, max-age=604800\n\n/assets/dock/*\n  Cache-Control: public, max-age=604800\n\n/assets/licensed/*\n  Cache-Control: public, max-age=604800\n`);
    writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`); if (site) writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>\n`); } } }; };

export default defineConfig(({ mode, command, isPreview }) => { const p = plan(mode, command === 'serve' && !isPreview); return {
  plugins: [content(p), head(p.files.length ? 'LOCAL FULL-CONTENT' : 'PUBLIC-SAFE'), ...(mode === 'release' ? [deploy()] : []), react()], base: './', define: { '__FULL__.music': String(!!p.tracks), '__FULL__.licensed': String(!!p.tracks && p.licensed.length > 0), '__FULL__.covers': String(!!p.tracks || !!p.covers), '__FULL__.titles': String(p.titles), '__FULL__.cv': String(p.cv), '__FULL__.dev': String(command === 'serve' && !isPreview) },
  build: { target: 'es2022', assetsInlineLimit: 0, outDir: mode === 'full' ? 'dist-local' : mode === 'release' ? 'dist-release' : 'dist' }, // server dev melayani folder proyek; folder private hanya boleh dibaca lewat jalur khusus di atas, pada mode full
  server: { port: 5173, fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/private/**'] } }, preview: { port: 4173 },
}; });
