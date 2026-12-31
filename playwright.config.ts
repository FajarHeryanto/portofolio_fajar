import { defineConfig } from '@playwright/test';
/** FIREFOX=<jalur firefox> menjalankan tes yang sama di Firefox asli (WebDriver BiDi). */
const ff = process.env.FIREFOX;
/** Bawaan: menguji build publik (dist). LOCAL=1 menguji build:local (dist-local). BASE=<alamat> menguji server yang sudah berjalan. */
const local = !!process.env.LOCAL, port = local ? 4184 : 4183;
export default defineConfig({ testDir: 'tests/e2e', timeout: 60000, workers: 1, reporter: [['list'], ['json', { outputFile: `artifacts/qa/test-results/e2e${ff ? '-firefox' : ''}.json` }]],
  use: { baseURL: process.env.BASE ?? `http://localhost:${port}`, viewport: { width: 1440, height: 900 }, ...(ff ? { browserName: 'firefox' as const, channel: 'moz-firefox' } : {}), launchOptions: ff ? { executablePath: ff } : { executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] }, trace: 'retain-on-failure' },
  webServer: process.env.BASE ? undefined : { command: `node tools/serve.mjs ${local ? 'dist-local' : 'dist'} ${port}`, port, reuseExistingServer: true } });
