import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import config, { plan } from '../../vite.config';
import { group } from '../../tools/rights.mjs';
const own = existsSync('private/playlist.json');
describe('isi publik, rilis, dan lengkap', () => {
  it('build publik dan rilis tidak pernah meminta berkas privat', () => { for (const m of ['production', 'public', 'release']) expect(plan(m)).toMatchObject({ files: [], cv: false }); for (const m of ['production', 'public']) expect(plan(m).tracks).toBe(null); expect(!!plan('release').tracks).toBe(group('music').ok); expect(plan('development', false).files).toEqual([]); });
  it.runIf(own)('server dev memakai 7 lagu dan 5 ikon kiriman bila folder private ada; CV hanya bila berkasnya ada', () => { const p = plan('development', true), cv = existsSync('private/cv-page.webp'); expect(p.tracks).toHaveLength(7); expect(p.icons).toBe('own'); expect(p.cv).toBe(cv); expect(p.miss.filter((f) => !/cv/i.test(f))).toEqual([]); });
  it('repo publik hanya membawa ikon Dock buatan sendiri, dan kelima gambarnya lengkap', () => { expect(plan('release').icons).toBe(group('icons').ok ? 'licensed' : 'original'); expect(plan('production').icons).toBe(null); expect(readdirSync('assets-source/dock-original').filter((f) => f.endsWith('.webp')).sort()).toEqual(readdirSync('public/assets/dock').sort()); for (const f of readdirSync('public/assets/dock')) expect(readFileSync(`assets-source/dock-original/${f}`).equals(readFileSync(`public/assets/dock/${f}`))).toBe(true); });
  it('server dev yang ditutup tidak menyalin apa pun ke folder hasil build', () => { const root = mkdtempSync(join(tmpdir(), 'fajar-dev-')), out = join(root, 'dist'); mkdirSync(out); const c = (config as unknown as (e: object) => { plugins: Plugin[] })({ mode: 'full', command: 'serve' }), pl = c.plugins[0] as unknown as { configResolved: (c: object) => void; closeBundle: () => void };
    pl.configResolved({ command: 'serve', root, build: { outDir: 'dist' }, logger: { info: () => {}, warn: () => {} } }); pl.closeBundle(); expect(readdirSync(out)).toEqual([]); });
});
