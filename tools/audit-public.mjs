// Memastikan hasil build publik tidak membawa berkas atau data yang belum boleh dipublikasikan.
// npm run audit:public            -> memeriksa dist/
// node tools/audit-public.mjs a b -> memeriksa folder atau berkas lain (termasuk satu berkas offline)
// Nama lagu dan artis boleh tampil. Berkas suara apa pun tidak boleh ada: lagunya diputar lewat pemutar resmi YouTube.
// Bila folder private/ ada, sidik jari setiap berkasnya dan nomor telepon di CV ikut dicari.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
const args = process.argv.slice(2), roots = args.length ? args : ['dist'], sha = (b) => createHash('sha256').update(b).digest('hex'), walk = (p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((f) => walk(path.join(p, f))) : [p]);
const RULES = [['kunci API', /\b(?:sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}|xox[abpr]-[A-Za-z0-9-]{10,})/], ['kunci privat', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['kata sandi tertulis', /\b(?:password|passwd|kata_sandi)["']?\s*[:=]\s*["'][^"'\s]{6,}["']/i], ['alamat database', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s"']+:[^\s"']+@/], ['nomor telepon Indonesia', /(?<![\d.])(?:\+62|62|0)[\s-]?8\d{2}[\s-]?\d{3,4}[\s-]?\d{3,5}(?!\d)/], ['PDF', /%PDF-1/], ['catatan internal', /not_independently_verified|pending_public_asset_review|provided_screenshot/], ['peta kode', /sourceMappingURL=/], ['folder privat', /private\/(?:music|CV_ATS|cv-page)|private-review/]];
const own = fs.existsSync('private') ? new Map(walk('private').filter((f) => !f.endsWith('.json')).map((f) => [sha(fs.readFileSync(f)), f])) : new Map(); let phone = null;
try { const cv = [...own.values()].find((f) => f.endsWith('.pdf')); if (cv) phone = execFileSync('pdftotext', [cv, '-']).toString().match(/(?:\+?62|0)[\s-]?8[\d\s-]{7,16}/)?.[0].replace(/\D/g, '').slice(-9) ?? null; } catch { /* pdftotext tidak terpasang: aturan nomor telepon umum tetap berlaku */ }
let n = 0; const bad = [];
for (const r of roots) for (const f of walk(r)) { const b = fs.readFileSync(f), text = /\.(?:js|css|html|json|svg|md|txt|ts|tsx|mjs|py|log)$/.test(f); n++;
  if (own.has(sha(b))) bad.push(`${f}: sama dengan ${own.get(sha(b))}`); if (/\.(?:pdf|zip|map|env|sql|key|pem|mp3|m4a|ogg|wav|flac|aac)$/.test(f)) bad.push(`${f}: jenis berkas ini tidak boleh ikut`);
  if (phone && b.toString('latin1').replace(/(?<=\d)[\s-](?=\d)/g, '').includes(phone)) bad.push(`${f}: nomor telepon dari CV`);
  if (!text) continue; let s = b.toString('utf8'); if (f.endsWith('.html') && s.includes('window.__A={}')) { const j = s.indexOf('Object.entries({') + 15, k = s.indexOf('})){if(', j) + 1; for (const [name, [, v]] of Object.entries(JSON.parse(s.slice(j, k)))) { n++; const h = sha(Buffer.from(v, 'base64')); if (own.has(h)) bad.push(`${f}: ${name} sama dengan ${own.get(h)}`); } s = s.slice(0, j) + s.slice(k); }
  for (const [name, re] of RULES) { const m = s.match(re); if (m) bad.push(`${f}: ${name} (${m[0].slice(0, 28)})`); } }
console.log(`${n} berkas diperiksa, ${own.size} sidik jari privat dibandingkan${phone ? ', termasuk nomor telepon di CV' : ''}.`); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('Bersih.');
