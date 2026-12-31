/** Wallpaper ditahan di bingkai yang sama selama gerakan singkat selayar penuh (Genie, ganti tema, gulir folder), lalu lanjut dari situ.
 *  Tanpa ini setiap bingkai video memaksa seluruh layar, termasuk semua kaca buram di atasnya, digambar ulang. Yang memutar dan menjeda videonya hanya Wallpaper di Shell.tsx. */
let held = 0;
const tell = () => dispatchEvent(new Event('fp:film'));
export const filmHeld = () => held > 0;
export function holdFilm() { if (!held++) tell(); let open = true; return () => { if (!open) return; open = false; if (!--held) tell(); }; }
