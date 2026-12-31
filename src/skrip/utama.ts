import { KARYA, PROFESI, muatGambar } from '../adegan/gambar.js';
import type { Keadaan } from '../adegan/adegan.js';
import { hidupkanTeks } from './teks.js';
import './galeri';

const $ = <E extends Element = HTMLElement>(s: string, d: ParentNode = document) => d.querySelector<E>(s)!;
const $$ = <E extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<E>(s)];
const jepit = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const PRATINJAU = import.meta.env.PUBLIC_PRATINJAU === 'ya';
const akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
const ponsel = matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1000px)').matches;
const kanvas = $<HTMLCanvasElement>('#dunia'), bagian = $$('main > section'), navA = $$('#orbit a'), menu = $<HTMLDetailsElement>('#menu'), status = $('#status');
const artikelKarya = $$('#daftar-karya article'), artikelAhli = $$('#daftar-keahlian article'), label = $$('#label-ahli span'), jejak = $('#jejak');
let labelTampil = 0;

// ---------- jendela detail: setiap karya punya alamat sendiri, tombol kembali menutup jendela ----------
const detail = $<HTMLDialogElement>('#detail'), semua = $<HTMLDialogElement>('#semua'), isiDetail = $('#isi-detail');
const cetakan = $$<HTMLTemplateElement>('template[data-karya]'), judulHalaman = document.title;
let kini = 0, dariSemua = false;
const alamatKarya = (i: number) => (PRATINJAU ? '#karya-' + cetakan[i].dataset.karya : `/karya/${cetakan[i].dataset.karya}/`);

function tampilkan(i: number, v = 0) {
  kini = (i + cetakan.length) % cetakan.length;
  isiDetail.replaceChildren(cetakan[kini].content.cloneNode(true));
  if (v) isiDetail.querySelectorAll<HTMLElement>('.pilihan a')[v]?.click();
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0;
  document.title = `${cetakan[kini].dataset.judul} · ${judulHalaman}`;
}
function buka(i: number, v = 0) {
  if (i < 0) return;
  if (semua.open) { dariSemua = true; semua.close(); }
  const baru = !detail.open;
  tampilkan(i, v);
  history[baru ? 'pushState' : 'replaceState']({ karya: kini }, '', alamatKarya(kini));
}
const geserKarya = (n: number) => buka((kini + n + cetakan.length) % cetakan.length);
detail.addEventListener('close', () => {
  document.title = judulHalaman;
  if (history.state?.karya !== undefined) history.back(); // ditutup lewat tombol atau Esc
  if (dariSemua) { dariSemua = false; semua.showModal(); }
});
addEventListener('popstate', () => {
  const i = history.state?.karya;
  if (i !== undefined) { if (semua.open) semua.close(); tampilkan(i); } else if (detail.open) detail.close();
});
$('#mundur').onclick = () => geserKarya(-1);
$('#maju').onclick = () => geserKarya(1);
detail.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') geserKarya(-1); if (e.key === 'ArrowRight') geserKarya(1); });

document.addEventListener('click', (e) => {
  const s = e.target as Element, biasa = !(e.ctrlKey || e.metaKey || e.shiftKey);
  const b = s.closest<HTMLElement>('[data-buka]');
  if (b && biasa) { e.preventDefault(); buka(cetakan.findIndex((c) => c.dataset.karya === b.dataset.buka)); }
  if (s.closest('[data-semua]') && biasa) { e.preventDefault(); menu.open = false; semua.showModal(); }
  if (s.closest('[data-tutup]')) s.closest('dialog')!.close();
  const a = s.closest<HTMLAnchorElement>('a[href^="#"]'), i = a ? bagian.findIndex((x) => '#' + x.id === a.getAttribute('href')) : -1;
  if (i >= 0) { e.preventDefault(); menu.open = false; ke(i); }
  if (menu.open && !s.closest('#menu')) menu.open = false;
});
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });

const teks = tenang.matches ? null : hidupkanTeks({ judul: $('#pembuka h1'), peran: $('#peran'), daftar: PROFESI });

// ---------- posisi scroll ke keadaan adegan ----------
let awal: number[] = [], vh = 1, aktif = 0, halusY = 0, lajuY = 0, px = -999, py = -999, dirender = -1;
const ukurBagian = () => { vh = innerHeight; awal = bagian.map((s) => s.offsetTop / vh); };
const istirahat = (i: number) => (i === 0 ? 0 : awal[i] + (i === 2 ? 0.12 : 0.3));
function ke(i: number) {
  if (akar.classList.contains('tanpa3d')) bagian[i].scrollIntoView();
  else scrollTo({ top: istirahat(i) * vh, behavior: tenang.matches ? 'auto' : 'smooth' });
  history.replaceState(null, '', '#' + bagian[i].id);
}
function keadaan(y: number): Omit<Keadaan, 'masuk'> { // y dalam satuan tinggi layar
  let i = 0;
  for (let j = 1; j < 6; j++) if (y >= awal[j] - 1) i = j;
  const akhir = awal[2] + bagian[2].offsetHeight / vh - 1, p = jepit((y - awal[2] - 0.1) / (akhir - awal[2] - 0.35)) * 5;
  const u = p - (Math.sin(p * Math.PI * 2) / (Math.PI * 2)) * 0.6; // melambat halus di tiap karya, tidak pernah berhenti mendadak
  const pj = bagian[4].offsetHeight / vh - 1, q = jepit((y - awal[4] - 0.1) / (pj - 0.1));
  const ss = (a: number, b: number) => { const x = jepit((q - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const f = ss(0.2, 0.46) + ss(0.56, 0.82);
  return { dari: Math.max(0, i - 1), ke: i, t: i ? jepit((y - awal[i] + 1) / 1.12) : 0, u, f, grup: Math.round(f) };
}
function redam(y: number, dt: number) { // pegas teredam kritis: kecepatan berubah tanpa patahan walau roda tetikus melompat
  const w = 2 / 0.2, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = halusY - y, q = (lajuY + w * d) * dt;
  lajuY = (lajuY - w * q) * e;
  halusY = y + (d + q) * e;
}
function tata(y: number) {
  const s = keadaan(y), n = Math.round(s.u);
  aktif = bagian.findIndex((_, i) => y < (awal[i + 1] ?? 1e9) - 0.5);
  navA.forEach((a, i) => (i === aktif ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  jejak.style.strokeDashoffset = String(1 - jepit(y / (awal[5] + bagian[5].offsetHeight / vh - 1)));
  bagian.forEach((b, i) => {
    const m = awal[i], k = awal[i + 1] ?? 1e9;
    (b.firstElementChild as HTMLElement).style.opacity = String(tenang.matches ? 1 : jepit(i ? (y - m + 0.45) / 0.4 : 1) * jepit((k - 0.62 - y) / 0.3));
  });
  artikelKarya.forEach((a, i) => {
    a.style.opacity = String(jepit(1 - (Math.abs(s.u - i) - 0.1) * 3.2));
    a.style.transform = `translateY(${(i - s.u) * 28}px)`;
    a.inert = i !== n;
  });
  artikelAhli.forEach((a, i) => a.classList.toggle('aktif', i === s.grup));
}

// ---------- mulai ----------
function tanpa3D(e: unknown) {
  console.warn('3D tidak tersedia', e);
  akar.classList.remove('siap');
  akar.classList.add('tanpa3d');
  status.textContent = 'Perangkat ini menampilkan versi tanpa 3D';
  bagian.forEach((b) => (b.firstElementChild as HTMLElement).removeAttribute('style'));
  artikelKarya.forEach((a) => { a.inert = false; a.removeAttribute('style'); });
}
function dukungWebGL() { return !!document.createElement('canvas').getContext('webgl2'); }

async function mulai() {
  if (!dukungWebGL()) throw new Error('WebGL 2 tidak tersedia');
  const tunggu = setTimeout(() => { status.textContent = 'Memuat adegan 3D'; }, 600);
  const huruf = Promise.race([document.fonts.load('500 40px Onest'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  const [modul] = await Promise.all([import('../adegan/adegan.js'), muatGambar(ponsel), huruf]);
  const A = modul.buatAdegan(kanvas, { ponsel });
  clearTimeout(tunggu);
  status.textContent = '';
  akar.classList.add('siap');
  let hidup = true;
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); hidup = false; tanpa3D('konteks WebGL hilang'); });

  let lebarLama = 0;
  const atur = () => {
    if (ponsel && innerWidth === lebarLama && Math.abs(innerHeight - vh) < 140) return; // bilah alamat ponsel muncul atau hilang
    lebarLama = innerWidth;
    ukurBagian(); teks?.ukur(); A.ukur(innerWidth, innerHeight);
  };
  atur();
  A.hangatkan();
  addEventListener('resize', atur);
  halusY = scrollY / vh;
  const t0 = performance.now();
  let lalu = t0, lambat = 0, bingkai = 0, uji = '__uji' in window;

  function langkah(waktu: number, dt: number, y: number, masuk: number) {
    let s = keadaan(y);
    if (tenang.matches) { // adegan diam yang berganti dengan pemudaran
      const ke = s.t < 0.5 ? s.dari : s.ke;
      s = { ...s, dari: ke, ke, t: 1, u: Math.round(s.u), f: s.grup };
      const kunci = s.ke * 100 + s.u * 10 + s.f;
      if (kunci !== dirender) { kanvas.classList.add('ganti'); setTimeout(() => kanvas.classList.remove('ganti'), 60); dirender = kunci; }
      dt = 0; waktu = 1; masuk = 1;
    }
    A.gambar(waktu, dt, { ...s, masuk });
    const tampil = s.ke === 4 ? jepit(s.t * 5 - 4) * jepit(1 - Math.abs(s.f - s.grup) * 7) : s.ke === 5 ? jepit(1 - s.t * 5) : 0;
    if (tampil > 0 || labelTampil) {
      labelTampil = tampil;
      A.labelKeahlian().forEach((p, i) => {
        const e = label[i];
        e.style.transform = `translate(${p.x}px, ${p.y}px)`;
        e.style.opacity = String(tampil * (p.o === s.grup && !ponsel ? 1 : 0));
        e.classList.toggle('aktif', p.o === s.grup);
        e.classList.toggle('balik', p.x > innerWidth - (ponsel ? 150 : 250));
      });
    }
  }
  function putaran(kini: number) {
    if (!hidup) return;
    requestAnimationFrame(putaran);
    if (uji || document.hidden || detail.open || semua.open) { lalu = kini; return; }
    const dt = Math.min(0.05, (kini - lalu) / 1000), y = scrollY / vh, t = (kini - t0) / 1000;
    if (++bingkai > 60 && kini - lalu < 400) { // turunkan resolusi bila perangkat kewalahan
      lambat = kini - lalu > 26 ? lambat + 1 : Math.max(0, lambat - 0.5);
      if (lambat > 45) { A.turunkanMutu(); lambat = 0; }
    }
    lalu = kini;
    if (tenang.matches) halusY = y; else redam(y, dt);
    tata(halusY);
    langkah(t, dt, halusY, jepit(t / 2.6));
    tunjuk();
    if (teks && aktif === 0) teks.langkah(t, px, py + scrollY);
  }

  // ---------- kursor ----------
  let mx = 9, my = 9, tahan = false, pindah = 0;
  const kartu = $('#kartu'), [kartuJudul, kartuKet] = [...kartu.children];
  const bebas = (e: Event) => !(e.target instanceof Element && e.target.closest('a,button,dialog,summary,details'));
  function tunjuk() {
    const d = A.arahkan(mx, my, mx < 5 && aktif < 3 && !tahan && !ponsel);
    document.body.style.cursor = tahan ? 'grabbing' : d ? 'pointer' : '';
    kartu.hidden = !d || !!d.kaca;
    if (!d || kartu.hidden) return;
    kartuJudul.textContent = KARYA[d.karya].judul;
    kartuKet.textContent = KARYA[d.karya].keterangan;
    kartu.style.transform = `translate(${Math.min(((mx + 1) / 2) * innerWidth + 18, innerWidth - 250)}px, ${Math.min(((1 - my) / 2) * innerHeight + 18, innerHeight - 90)}px)`;
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    px = e.clientX; py = e.clientY;
    const nx = (e.clientX / innerWidth) * 2 - 1;
    if (tahan) { const d = (nx - mx) * 1.5; pindah += Math.abs(nx - mx); A.geserkan(d); A.dorong(d * 40); }
    mx = bebas(e) || tahan ? nx : 9;
    my = 1 - (e.clientY / innerHeight) * 2;
  });
  akar.addEventListener('pointerleave', () => { mx = 9; });
  addEventListener('pointerdown', (e) => { pindah = 0; if (e.pointerType !== 'touch' && e.button === 0 && aktif < 2 && bebas(e)) { tahan = true; e.preventDefault(); } });
  addEventListener('pointerup', () => { tahan = false; });
  addEventListener('click', (e) => {
    if (!hidup || !bebas(e) || pindah > 0.02 || aktif > 2 || detail.open || semua.open) return;
    const d = A.arahkan((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, true);
    A.lepas();
    if (d) buka(cetakan.findIndex((c) => c.dataset.karya === KARYA[d.karya].id), d.gambar ?? d.v);
  });

  if (import.meta.env.DEV || PRATINJAU || location.hostname === 'localhost') { // untuk pemeriksaan otomatis: menggambar satu bingkai tertentu
    Object.assign(window, { __bingkai: (y: number, w = 3) => { uji = true; scrollTo(0, y * vh); tata(y); for (let i = 0; i < 25; i++) langkah(w, 0, y, 1); } });
  }
  tata(scrollY / vh);
  requestAnimationFrame(putaran);
}

ukurBagian();
if (history.state?.karya !== undefined) history.replaceState(null, ''); // halaman dimuat ulang dari jendela detail
mulai().catch(tanpa3D).then(() => {
  const h = location.hash.slice(1), k = cetakan.findIndex((c) => 'karya-' + c.dataset.karya === h), b = bagian.findIndex((x) => x.id === h);
  if (k >= 0) { history.replaceState(null, '', location.pathname + location.search); buka(k); }
  else if (b > 0) { if (akar.classList.contains('tanpa3d')) bagian[b].scrollIntoView(); else scrollTo(0, istirahat(b) * vh); }
});
