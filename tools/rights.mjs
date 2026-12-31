// Izin publikasi aset kiriman: 5 ikon Dock, 7 MP3, dan 7 sampul. Sumbernya assets-licensed.json.
// Sebuah kelompok (icons, covers, atau music = lagu beserta sampulnya) baru dipakai build rilis bila SEMUA berkasnya boleh terbit dan ada di assets-licensed/ dengan SHA-256 yang sama.
// Boleh terbit = approved: true dengan evidence. Ikon dan sampul juga boleh lewat owner_decision: tetap tanpa lisensi, diterbitkan atas keputusan pemilik situs. Lagu selalu butuh izin yang sebenarnya.
// Belum disetujui  -> rilis memakai pengganti yang aman, dan alasannya ditulis di terminal.
// Disetujui, tetapi berkasnya hilang atau berbeda -> build berhenti.
// node tools/rights.mjs          -> ringkasan status
// node tools/rights.mjs --repo   -> menolak berkas belum berizin yang terlacak Git, di folder mana pun (dipakai CI)
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
export const FOLDER = 'assets-licensed';
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export const entries = (root = '.') => { const l = JSON.parse(fs.readFileSync(path.join(root, 'assets-licensed.json'), 'utf8')); return [...l.icons.map((e) => ({ ...e, group: 'icons' })), ...l.music.flatMap((t) => [{ ...t.audio, id: t.id, kind: 'audio', group: 'music' }, { ...t.cover, id: t.id, kind: 'cover', group: 'music' }])]; };
const said = (s) => typeof s === 'string' && s.trim().length > 0, cleared = (e) => (e.approved === true && said(e.evidence)) || (e.kind !== 'audio' && said(e.owner_decision));
/** Sidik jari yang boleh terbit. Izin per berkas, bukan per jenis berkas. */
export const allowed = (root = '.') => new Set(entries(root).filter(cleared).map((e) => e.sha256));
/** Status satu kelompok. `ok` hanya bila lengkap; kelompok yang izinnya baru sebagian tetap memakai pengganti. */
export function group(name, root = '.') {
  const all = entries(root).filter((e) => (name === 'covers' ? e.kind === 'cover' : e.group === name)), wait = all.filter((e) => !cleared(e)).map((e) => e.file); if (!all.length || wait.length) return { ok: false, wait, files: [] };
  const bad = all.filter((e) => { const f = path.join(root, FOLDER, e.file); return !fs.existsSync(f) || sha(f) !== e.sha256; }).map((e) => e.file);
  if (bad.length) throw new Error(`[izin aset] ${name} sudah ditandai boleh terbit, tetapi berkas ini tidak ada di ${FOLDER}/ atau isinya berbeda dari yang tercatat:\n  ${bad.join('\n  ')}`);
  return { ok: true, wait: [], files: all };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = entries();
  if (process.argv[2] === '--repo') { const ok = allowed(), known = new Map(all.map((e) => [e.sha256, e.file])), bad = [];
    for (const f of execFileSync('git', ['ls-files', '-z'], { maxBuffer: 1 << 26 }).toString().split('\0').filter((x) => x && fs.existsSync(x))) { const h = sha(f); if ((known.has(h) || f.startsWith(`${FOLDER}/`)) && !ok.has(h)) bad.push(`${f}${known.has(h) ? ` (${known.get(h)})` : ''}`); }
    if (bad.length) { console.error(`Belum berizin untuk repo publik:\n${bad.join('\n')}`); process.exit(1); } console.log('Tidak ada aset tanpa izin di repo.'); }
  else for (const g of ['icons', 'covers', 'music']) { const s = group(g); console.log(`${g}: ${s.ok ? `boleh terbit (${s.files.every((e) => e.approved) ? 'berizin' : 'keputusan pemilik, tanpa lisensi'}), ${s.files.length} berkas dipakai rilis` : `belum berizin (${s.wait.length} berkas), rilis memakai pengganti`}`); }
}
