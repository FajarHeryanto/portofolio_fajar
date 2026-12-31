// Klik gambar kecil mengganti gambar besar. Tanpa JavaScript, tautannya membuka berkas gambar.
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('.pilihan a');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const besar = a.closest('[data-galeri]')!.querySelector<HTMLImageElement>('.utama-galeri')!;
  besar.removeAttribute('srcset');
  besar.src = a.href;
  besar.alt = a.dataset.alt ?? '';
  a.parentElement!.querySelectorAll('a').forEach((x) => x.toggleAttribute('aria-current', x === a));
  a.setAttribute('aria-current', 'true');
});
