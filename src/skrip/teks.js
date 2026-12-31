// Teks pembuka: huruf naik satu per satu, lalu bergelombang pelan dan bereaksi pada kursor.
const ACAK = '01<>/{}[]#*+=?';
export function hidupkanTeks({ judul, peran, daftar }) {
  const isi = judul.textContent; judul.setAttribute('aria-label', isi); let n = 0;
  judul.innerHTML = isi.split(' ').map(k => `<span class="kata" aria-hidden="true">${[...k].map(h => `<span class="huruf" style="--n:${n++}"><i>${h}</i></span>`).join('')}</span>`).join(' ');
  const huruf = [...judul.querySelectorAll('i')], geser = huruf.map(() => 0); let kotak = null, kini = 0, sejak = 0;
  const tulis = document.createElement('span'); tulis.setAttribute('aria-hidden', 'true'); tulis.className = 'berganti'; tulis.textContent = daftar[0]; const penuh = document.createElement('span'); penuh.className = 'hanya-pembaca'; penuh.textContent = peran.textContent; peran.replaceChildren(penuh, tulis);
  return {
    ukur() { huruf.forEach(h => { h.style.transform = ''; }); kotak = huruf.map(h => { const r = h.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + scrollY]; }); },
    langkah(t, mx, my) {
      if (t < 2.2) return; if (!kotak) this.ukur();
      const pusat = ((t - 2.2) % 5.5) / 5.5 * (huruf.length + 26) - 6;
      huruf.forEach((h, i) => { const g = Math.exp(-((i - pusat) ** 2) / 5) * -.13, dx = kotak[i][0] - mx, dy = kotak[i][1] - my, k = Math.exp(-(dx * dx + dy * dy) / 5200) * -.2; geser[i] += (g + k - geser[i]) * .16; h.style.transform = `translateY(${geser[i].toFixed(4)}em)`; });
      const s = t - 2.2, ke = Math.floor(s / 3.2) % daftar.length; if (ke !== kini) { kini = ke; sejak = t; }
      const x = (t - sejak) / .75, w = daftar[kini]; if (sejak && x < 1.1) { const jadi = Math.floor(x * w.length); tulis.textContent = [...w].map((c, i) => i < jadi || c === ' ' ? c : i < jadi + 5 ? ACAK[(i * 7 + Math.floor(t * 24)) % ACAK.length] : '\u00a0').join(''); } else if (tulis.textContent !== w) tulis.textContent = w;
    },
  };
}
