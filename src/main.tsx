import { createRoot } from 'react-dom/client';
import { AppProvider } from './lib/ctx';
import { App } from './App';
import { asset } from './lib/asset';
import { loadKit } from './lib/kit';
import './styles/tokens.css';
import './styles/app.css';
import './styles/apps.css';
// alamat mutlak: url() di dalam variabel CSS dibaca relatif terhadap berkas CSS yang memakainya, bukan halaman
const abs = (n: string) => new URL(asset(n), document.baseURI).href;
const s = document.createElement('style');
s.textContent = `${window.__A ? `@font-face{font-family:Inter;src:url("${abs('inter-latin.woff2')}") format("woff2");font-weight:400 800;font-display:swap}` : ''}
@media(hover:hover) and (pointer:fine){:root{--cur:url("${abs('cursor.svg')}") 4 3,url("${abs('cursor.png')}") 4 3,auto}}`;
document.head.append(s);
// tautan langsung ke studi kasus: isinya diambil dulu, jadi halaman pertama yang terlihat sudah lengkap
if (location.hash.startsWith('#work/')) await loadKit().catch(() => {});
// layar kunci dari HTML sudah tampil: gerak masuk jamnya diteruskan dari titik yang sama
if (window.__boot) document.documentElement.style.setProperty('--boot', `${Math.round(window.__boot - performance.now())}ms`);
createRoot(document.getElementById('root')!).render(<AppProvider><App /></AppProvider>);
