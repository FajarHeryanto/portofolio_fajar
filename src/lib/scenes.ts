import { asset } from './asset';
import { boxOf, css, div, EASE, flatBox, heroBits, tileSkin, type Box } from './fx';
import { plan } from './intro';
import { ARRIVE, type Note } from './note';
import { Tape } from './tape';
/** Tiga peralihan besar halaman, masing-masing satu pita. Satuannya milidetik saat diputar tombol, dan sekadar jarak saat digulir. */
const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const all = (s: string, r: ParentNode = document) => [...r.querySelectorAll<HTMLElement>(s)];
const hide = (tp: Tape, els: (HTMLElement | null)[]) => els.forEach((e) => { if (!e) return; e.style.visibility = 'hidden'; tp.on(() => { e.style.visibility = ''; }); });
const vis = (e: HTMLElement | null, on: boolean) => { if (e) e.style.visibility = on ? 'visible' : 'hidden'; };
const memoSkin = () => tileSkin(asset('memoji-poster.webp'));

/** Satu benda yang berpindah dan berubah ukuran, sementara kulitnya berganti di tengah jalan. */
function morph(tp: Tape, at: number, layer: Element, a: Box, b: Box, o: { r0: string; r1: string; skins: [HTMLElement, HTMLElement]; dur: number; turn?: [number, number] }) {
  const el = div('fly'), t = o.turn ?? [0, 0]; el.append(...o.skins); layer.append(el);
  tp.play(at, o.skins[0], [{ opacity: 1 }, { opacity: 0 }], { duration: o.dur * 0.55, delay: o.dur * 0.1 }); tp.play(at, o.skins[1], [{ opacity: 0 }, { opacity: 1 }], { duration: o.dur * 0.4 });
  tp.play(at, el, [{ ...css(a, o.r0), rotate: `${t[0]}deg` }, { ...css(b, o.r1), rotate: `${t[1]}deg` }], { duration: o.dur, easing: EASE.soft }); return el;
}
/** Semua potongan tersedot ke satu titik, yang dekat lebih dulu. */
function suck(tp: Tape, at: number, bits: Element[], to: Box) {
  const cx = to.x + to.w / 2, cy = to.y + to.h / 2, d = bits.map((el) => { const r = el.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2); return { el, dx, dy, l: Math.hypot(dx, dy), s: parseFloat(getComputedStyle(el).scale) || 1 }; }).filter((x) => x.l < 4000), max = Math.max(1, ...d.map((x) => x.l));
  d.forEach(({ el, dx, dy, l, s }) => tp.play(at, el, [{ translate: '0 0', scale: s, opacity: 1, rotate: '0deg' }, { opacity: 1, offset: 0.55 }, { translate: `${dx}px ${dy}px`, scale: 0.12 * s, rotate: `${dx > 0 ? 24 : -24}deg`, opacity: 0 }], { duration: 330, delay: (l / max) * 130, easing: EASE.in }));
}
/** Layar kunci, notifikasi, percakapan, lalu hero. 1000 = satu tinggi layar gulir. */
export function openTape(root: HTMLElement, layer: HTMLElement, note: Note): Tape {
  const tp = new Tape(), q = (s: string) => $(s, root), p = plan(innerWidth, innerHeight, q('.omsg')?.offsetWidth ?? 240), wall = $('.wall'), av = q('.oav'), card = q('.ocard'), memo = $('.memoji')!;
  Object.assign(q('.ohead')!.style, { top: `${p.head.y + p.head.h + 9}px` }); Object.assign(q('.oreply')!.style, { top: `${p.replyY}px`, right: `${p.col.x}px` }); Object.assign(q('.otyping')!.style, css(p.typing));
  const msg = (m: { x: number; y: number; s: number }) => ({ translate: `${m.x}px ${m.y}px`, scale: `${m.s}` }), fade = (at: number, s: string, a: number, b: number, duration: number) => tp.play(at, q(s), [{ opacity: a }, { opacity: b }], { duration });
  const hold = q('.onote')!, R = `${p.r}px`; for (const [k, v] of [['--npad', p.pad], ['--ntx', p.tx], ['--ntop', p.top], ['--nlh', p.lh]] as const) hold.style.setProperty(k, `${v}px`); hold.style.transformOrigin = `${innerWidth / 2}px ${p.card.y + p.card.h / 2}px`;
  // 1. gulir pertama langsung mengangkat notifikasi (0 sampai T), lalu 2. kartu menjadi gelembung sementara layar kunci tergulung ke atas. Satu klip per benda, jadi tidak ada sambungan di tengah jalan.
  const T = 600, D = 480, L = Math.round(innerHeight * 0.05), up = <P extends { y: number }>(b: P) => ({ ...b, y: b.y - L }), k1 = 'cubic-bezier(.45,.2,.8,.75)', k2 = 'cubic-bezier(.4,.22,.2,1)', on = { offset: T / (T + D), easing: k2 }, whole = { duration: T + D };
  tp.play(0, av, [{ ...css(p.face, `${p.face.w / 2}px`), easing: k1 }, { ...css(up(p.face), `${p.face.w / 2}px`), ...on }, css(p.head, `${p.head.w / 2}px`)], whole);
  tp.play(0, card, [{ ...css(p.card, R), easing: k1 }, { ...css(up(p.card), R), ...on }, css(p.bubble, '22px 22px 22px 7px')], whole);
  tp.play(0, q('.omsg'), [{ ...msg(p.msg), easing: k1 }, { ...msg(up(p.msg)), ...on }, msg(p.line)], whole);
  const roll = [{ transform: 'translateY(0)', borderRadius: '0px' }, { borderRadius: '0 0 38px 38px', offset: 0.18 }, { transform: 'translateY(-102%)', borderRadius: '0 0 38px 38px' }], m = { duration: D, easing: EASE.io };
  tp.play(T, wall, roll, m); tp.play(T, q('.olock'), roll, m);
  fade(T + 50, '.ofill', 0, 1, 300); for (const s of ['.osender', '.owhen', '.obadge']) fade(T - 40, s, 1, 0, 170);
  tp.play(T + 400, q('.ohead'), [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: EASE.out });
  // 3. jawaban dan "sedang mengetik"
  const pop = (at: number, s: string) => tp.play(at, q(s), [{ opacity: 0, transform: 'translateY(16px) scale(.62)' }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE.soft });
  pop(1130, '.oreply'); pop(1310, '.otyping');
  // 4. "sedang mengetik" menjadi Memoji, jawabannya adalah hero
  const H = 1500; for (const [s, x, y] of [['.ocard', -14, -16], ['.omsg', -14, -16], ['.ohead', 0, -26], ['.oav', 0, -26], ['.oreply', 12, -10]] as const) tp.play(H, q(s), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${x}px,${y}px)` }], { duration: 130, easing: EASE.in });
  fade(H, '.otyping', 1, 0, 20); hide(tp, [memo]);
  const fly = morph(tp, H, layer, p.typing, flatBox(memo), { r0: '22px', r1: `${memo.offsetHeight * 0.264}px`, skins: [div('skin grey'), memoSkin()], dur: 300, turn: [0, 5] }); vis(fly, false); tp.cue(H, () => vis(fly, true), () => vis(fly, false)); tp.cue(H + 300, () => { vis(memo, true); vis(fly, false); }, () => { vis(memo, false); vis(fly, true); });
  reveal(tp, H + 110); tp.on(() => layer.replaceChildren());
  // kedatangan: avatar di tengah layar turun dan melebar menjadi notifikasi. Hanya titik awalnya yang ditulis; titik akhirnya adalah posisi pita gulir saat itu juga, jadi menggulir lebih awal pun tidak membuat loncatan.
  const from: Keyframe[] = [{ ...css(p.tile, `${p.tile.w * 0.27}px`), offset: 0 }], ms = ARRIVE.ms, go = (el: Element | null, f: Keyframe[], o: KeyframeAnimationOptions = {}) => el!.animate(f, { duration: ms, fill: 'both', easing: EASE.soft, ...o }), late = (s: string, from: number) => go(q(s), [{ opacity: 0 }, { opacity: 0, offset: from }, { opacity: 1, offset: from + 0.2 }, { opacity: 1 }], { easing: 'linear' });
  note.attach(hold, tp, () => [go(av, from), go(card, from), go(card, [{ opacity: 0 }, { opacity: 0, offset: 0.03 }, { opacity: 1, offset: 0.16 }, { opacity: 1 }], { easing: 'linear' }), late('.osender', 0.22), late('.omsg', 0.27), late('.owhen', 0.32), late('.obadge', 0.3), go(q('.obadge'), [{ scale: 0.3 }, { scale: 0.3, offset: 0.3 }, { scale: 1 }], { easing: 'linear' })]);
  return tp;
}
/** Hero muncul bertahap: kata tajam dari kabur, dua tombol jatuh dari atas, stiker menempel, lalu ajakan dan navigasi. */
function reveal(tp: Tape, at: number) {
  const bits = heroBits(), keys = bits.filter((e) => e.classList.contains('key')), stick = bits.filter((e) => e.classList.contains('sticker')), words = bits.filter((e) => !keys.includes(e) && !stick.includes(e));
  words.forEach((el, i) => { const late = el.closest('.cta') || el.classList.contains('sayhi'); tp.play(at, el, [{ opacity: 0, filter: 'blur(14px)', translate: '0 .16em' }, { opacity: 1, filter: 'blur(0px)', translate: '0 0' }], { duration: 190, delay: late ? 270 + i * 5 : i * 26, easing: EASE.out }); });
  keys.forEach((el, i) => { const y = el.getBoundingClientRect().bottom + 40; tp.play(at + 90 + i * 90, el, [{ translate: `${14 - i * 26}px ${-y}px`, rotate: `${i ? 34 : -38}deg` }, { translate: '0 .1em', rotate: '3deg', offset: 0.62, easing: EASE.out }, { translate: '0 -.05em', rotate: '-1.5deg', offset: 0.8 }, { translate: '0 0', rotate: '0deg' }], { duration: 270, easing: 'cubic-bezier(.45,.1,.75,.9)' }); });
  stick.forEach((el, i) => { const s = parseFloat(getComputedStyle(el).scale) || 1, a = at + 200 + i * 32; tp.play(a, el, [{ opacity: 0, scale: s * 1.55, rotate: `${i % 2 ? 16 : -16}deg` }, { opacity: 1, offset: 0.4 }, { opacity: 1, scale: s, rotate: '0deg' }], { duration: 120, easing: EASE.out }); tp.cue(a + 70, () => el.dispatchEvent(new Event('peel')), () => {}); });
  tp.play(at + 340, $('.nav'), [{ opacity: 0, transform: 'translateY(-26px)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: EASE.out });
}
/** Hero tersedot ke Memoji, Memoji menjadi tile cuaca, kalimat About muncul. */
export function aboutTape(layer: HTMLElement, flip: (on: boolean) => void): Tape {
  const tp = new Tape(), memo = $('.memoji')!, wx = $('.wx')!, a = flatBox(memo), w = boxOf(wx), sk = div('skin'); sk.append(wx.cloneNode(true)); const r1 = getComputedStyle(wx).borderRadius;
  hide(tp, [memo, wx]); suck(tp, 0, heroBits(), a);
  const fly = morph(tp, 400, layer, a, w, { r0: `${a.h * 0.264}px`, r1, skins: [memoSkin(), sk], dur: 640, turn: [5, 0] }); tp.cue(400, () => flip(true), () => flip(false)); tp.cue(1040, () => { vis(wx, true); vis(fly, false); }, () => { vis(wx, false); vis(fly, true); });
  all('.abw, .abk > *:not(.wx), .abtool').forEach((el, i) => tp.play(520, el, [{ opacity: 0, filter: 'blur(12px)', translate: '0 .2em' }, { opacity: 1, filter: 'blur(0px)', translate: '0 0' }], { duration: 460, delay: i * 30, easing: EASE.out }));
  tp.on(() => layer.replaceChildren()); return tp;
}
/** About ditekan langsung dari desktop: hanya kalimatnya yang muncul. */
export function wordsTape(): Tape { const tp = new Tape(); all('.abw, .abk > *, .abtool').forEach((el, i) => tp.play(0, el, [{ opacity: 0, filter: 'blur(12px)', translate: '0 .2em' }, { opacity: 1, filter: 'blur(0px)', translate: '0 0' }], { duration: 460, delay: 60 + i * 30, easing: EASE.out })); return tp; }

/** Folder digambar sendiri: punggung bertab, muka yang bisa merebah, dan ruang kartu di antaranya. */
const back = () => div('fback', '<svg viewBox="0 0 240 190" preserveAspectRatio="none"><defs><linearGradient id="fb" x2="0" y2="1"><stop stop-color="#4fb0e3"/><stop offset="1" stop-color="#3a98d2"/></linearGradient></defs><path d="M0 18Q0 2 16 2H78Q88 2 94 9L99 15Q103 19 110 19H224Q240 19 240 35V174Q240 190 224 190H16Q0 190 0 174Z" fill="url(#fb)"/></svg>');
const folderSkin = () => { const s = div('skin fsk'); s.append(back(), div('ffront')); return s; };
/** Isi halaman menjadi folder, folder terbuka, kartunya terbang dan mendarat di Finder. Jendela Karya harus sudah terbuka di balik layar. */
export function workTape(layer: HTMLElement, o: { hero: boolean; label: string; flip: (on: boolean) => void }): Tape {
  const tp = new Tape(), src = $(o.hero ? '.memoji' : '.wx')!, from = flatBox(src), r0 = o.hero ? `${from.h * 0.264}px` : getComputedStyle(src).borderRadius, skin = o.hero ? memoSkin() : div('skin'); if (!o.hero) skin.append(src.cloneNode(true));
  const bits = o.hero ? heroBits() : all('.abl, .abk > *:not(.wx), .abtool, .abfoot > *').filter((e) => getComputedStyle(e).opacity !== '0');
  const vw = innerWidth, vh = innerHeight, fw = Math.min(248, vw * 0.52), fh = fw * 0.79, F: Box = { x: (vw - fw) / 2, y: vh * 0.52 - fh / 2, w: fw, h: fh };
  const win = $('.stage > .w-work'), desk = $('.desk')!, quiet = win ? [win, ...all('.grid > *', win)] : []; quiet.forEach((e) => { e.style.animation = 'none'; });
  const W = win ? boxOf(win) : { x: vw * 0.2, y: vh * 0.14, w: vw * 0.6, h: vh * 0.7 }, clipB = Math.min(vh, W.y + W.h), clipR = W.x + W.w;
  const real = win ? all('.card .thumb', win).filter((e) => { const b = boxOf(e); return b.y < clipB - 24 && b.y + b.h > W.y + 40 && b.w > 0; }).slice(0, vw < 700 ? 4 : 6) : [], n = real.length;
  // 1. isi halaman tersedot, bendanya menjadi folder
  suck(tp, 0, bits, from); hide(tp, [src]); const A = 620, fly = morph(tp, 0, layer, from, F, { r0, r1: '18px', skins: [skin, folderSkin()], dur: A });
  const box = div('fset'), bg = div('fbg'), folder = div('folder'), front = div('ffront'), cards = div('fcards'), label = div('flabel'), pane = div('fpane'), blue = div('fpblue'); label.textContent = o.label; folder.append(back()); pane.append(blue);
  Object.assign(folder.style, css(F)); Object.assign(label.style, { left: `${F.x}px`, width: `${F.w}px`, top: `${F.y + F.h + 12}px` }); Object.assign(front.style, css({ x: F.x, y: F.y + F.h * 0.16, w: F.w, h: F.h * 0.84 }, '16px')); box.append(bg, folder, cards, pane, front, label); layer.append(box); vis(box, false); vis(pane, false);
  // 2. desktop dipasang di bawah latar yang sama
  const wall = $('.wall'); hide(tp, [win]); tp.cue(A, () => { o.flip(true); vis(fly, false); vis(box, true); vis(pane, false); vis(wall, false); }, () => { o.flip(false); vis(fly, true); vis(box, false); vis(pane, false); vis(wall, false); }); tp.on(() => { if (wall) wall.style.visibility = ''; });
  const ends = real.map(boxOf), round = real.map((el) => getComputedStyle(el).borderRadius); // semua ukuran dibaca dulu, baru halaman diubah
  const spots = real.map((el, i): { el: HTMLElement; to: Box; up: Box; rot: number; c: HTMLElement } => {
    const to = ends[i], k = n > 1 ? i / (n - 1) : 0.5, a = Math.PI * (0.5 + Math.min(1.12, 0.26 + n * 0.22) * (0.5 - k)), rx = Math.min(vw * 0.36, 470), ry = vh * 0.29, w = Math.min(230, vw * 0.36), h = (w * to.h) / to.w;
    const up = { x: vw / 2 + Math.cos(a) * rx - w / 2, y: vh * 0.55 - Math.sin(a) * ry - h / 2, w, h }, c = div('fcard'); c.append((el.cloneNode(true) as Element)); cards.append(c);
    return { el, to, up: { ...up, x: Math.max(8, Math.min(vw - w - 8, up.x)), y: Math.max(56, up.y) }, rot: (k - 0.5) * 34, c };
  });
  // Kartu selalu seukuran akhirnya dan hanya digeser, diputar, dan diskalakan, jadi gambarnya tidak perlu dilukis ulang tiap frame.
  const pos = (s: (typeof spots)[number], b: Box, rot: number) => ({ translate: `${b.x + b.w / 2 - s.to.w / 2}px ${b.y + b.h / 2 - s.to.h / 2}px`, scale: `${b.w / s.to.w}`, rotate: `${rot}deg` });
  const nest = spots.map((s, i): [Box, number] => { const w = F.w * 0.42; return [{ x: F.x + F.w * (0.08 + 0.23 * (i % 3)), y: F.y + F.h * 0.34, w, h: (w * s.to.h) / s.to.w }, ((i % 3) - 1) * 5]; });
  spots.forEach((s, i) => Object.assign(s.c.style, { left: '0', top: '0', width: `${s.to.w}px`, height: `${s.to.h}px`, borderRadius: round[i] }));
  tp.play(A, label, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
  // 3. muka folder merebah, kartu mengintip
  const flat = { transform: 'perspective(900px) rotateX(0deg)' }, tilt = { transform: 'perspective(900px) rotateX(-30deg)' }, B = A + 110; tp.play(B, front, [flat, tilt], { duration: 330, easing: EASE.soft });
  const lifted = nest.map(([b, rot], i): [Box, number] => [{ ...b, y: b.y - F.h * (0.3 + (i % 3 === 1 ? 0.08 : 0)) }, rot]); spots.forEach((s, i) => tp.play(B, s.c, [pos(s, ...nest[i]), pos(s, ...lifted[i])], { duration: 340, delay: 60 + (i % 3) * 30, easing: EASE.soft }));
  // 4. wallpaper terlihat, kartu terbang membentuk busur
  const C = B + 380; tp.cue(C, () => vis(wall, true), () => vis(wall, false)); tp.play(C, bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 560 }); tp.play(C, label, [{ color: getComputedStyle(label).color }, { color: '#ffffff' }], { duration: 400 });
  spots.forEach((s, i) => tp.play(C, s.c, [pos(s, ...lifted[i]), pos(s, s.up, s.rot)], { duration: 620, delay: i * 42, easing: EASE.soft }));
  // 5. muka folder membesar menjadi jendela Finder
  const E = C + 650 + n * 42; tp.cue(E - 90, () => { cards.style.zIndex = '4'; }, () => { cards.style.zIndex = ''; });
  tp.play(E, folder, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); tp.play(E + 60, label, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 }); tp.cue(E, () => { vis(pane, true); front.style.opacity = '0'; }, () => { vis(pane, false); front.style.opacity = ''; });
  tp.play(E, blue, [{ opacity: 1 }, { opacity: 0 }], { duration: 380 }); tp.play(E, pane, [{ ...css({ x: F.x, y: F.y + F.h * 0.16, w: F.w, h: F.h * 0.84 }, '16px'), ...tilt }, { ...css(W, '26px'), ...flat }], { duration: 520, easing: EASE.io });
  // 6. Finder asli mengambil alih di posisi yang sama, kartu mendarat, widget dan Dock menyusul
  const G = E + 520; spots.forEach((s) => { s.el.style.visibility = 'hidden'; }); tp.on(() => spots.forEach((s) => { s.el.style.visibility = ''; })); tp.cue(G, () => { if (win) win.style.visibility = ''; }, () => vis(win, false)); tp.play(G, pane, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
  spots.forEach((s, i) => {
    const cut = Math.max(0, s.to.y + s.to.h - clipB), side = Math.max(0, s.to.x + s.to.w - clipR), d = i * 48, x = { duration: 560, delay: d, easing: EASE.out };
    if (cut || side) tp.play(G, s.c, [{ clipPath: 'inset(-30px round 14px)' }, { clipPath: 'inset(-30px round 14px)', offset: 0.6 }, { clipPath: `inset(-1px ${side || -1}px ${cut || -1}px -1px round 14px)` }], x);
    tp.play(G, s.c, [pos(s, s.up, s.rot), pos(s, s.to, 0)], x); tp.cue(G + d + 560, () => { s.el.style.visibility = ''; s.c.style.visibility = 'hidden'; }, () => { s.el.style.visibility = 'hidden'; s.c.style.visibility = ''; });
  });
  if (desk.dataset.big !== 'true') {
    for (const [s, x] of [['.left', 'calc(100% + 20px)) rotate(-4deg'], ['.right', 'calc(-100% - 20px)) rotate(4deg']]) tp.play(G, $(s, desk), [{ transform: `translateX(${x}) scale(.86)`, opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'translateX(0) rotate(0deg) scale(1)', opacity: 1 }], { duration: 680, easing: EASE.out });
    tp.play(G, $('.dockwrap'), [{ transform: 'translateY(140%)' }, { transform: 'translateY(0)' }], { duration: 620, delay: 60, easing: EASE.out }); all('.dock button').forEach((e, i) => tp.play(G + 90, e, [{ translate: '0 46px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 360, delay: i * 24, easing: EASE.soft }));
  }
  tp.play(G, $('.menubar'), [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], { duration: 480, delay: 120, easing: EASE.out }); all('.stage > .win:not(.w-work)').forEach((e) => tp.play(G, e, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }));
  tp.on(() => { layer.replaceChildren(); if (win) win.style.visibility = ''; }); return tp;
}
