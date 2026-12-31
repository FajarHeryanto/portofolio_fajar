// Avatar bergaya figur mainan, dibangun dari bentuk dasar supaya mudah diubah.
import * as T from 'three';

export const GAYA = { kulit: '#d09a72', rambut: '#17120f', jaket: '#2450d8', kaus: '#e9e6df', celana: '#23262e', sepatu: '#ece9e2', sol: '#2450d8' };

export function buatAvatar(gaya = GAYA) {
  const bahan = (c, r = .62, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .25, clearcoatRoughness: .5, ...o });
  const kulit = bahan(gaya.kulit, .55), rambut = bahan(gaya.rambut, .42), jaket = bahan(gaya.jaket, .8, { clearcoat: 0 });
  const kaus = bahan(gaya.kaus, .8, { clearcoat: 0 }), celana = bahan(gaya.celana, .85, { clearcoat: 0 }), sepatu = bahan(gaya.sepatu, .5), sol = bahan(gaya.sol, .5);
  const mata = bahan('#0d0b0b', .12, { clearcoat: 1 }), putih = new T.MeshBasicMaterial({ color: '#fff' }), logam = bahan('#aeb4c0', .4, { metalness: .5 });
  const akar = new T.Group();
  const tambah = (geo, m, x, y, z, p = akar, s) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const bola = (r, m, x, y, z, p, s) => tambah(new T.SphereGeometry(r, 40, 28), m, x, y, z, p, s);
  const batang = (r, a, b, m, p = akar, r2 = r) => { // batang berujung bulat dari a ke b
    const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), n = d.length(), t = [];
    for (let i = 0; i <= 10; i++) { const s = i / 10 * Math.PI / 2; t.push(new T.Vector2(Math.sin(s) * r, -Math.cos(s) * r)); }
    for (let i = 0; i <= 10; i++) { const s = i / 10 * Math.PI / 2; t.push(new T.Vector2(Math.max(Math.cos(s) * r2, 0), n + Math.sin(s) * r2)); }
    const o = tambah(new T.LatheGeometry(t, 28), m, ...a, p); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o;
  };
  const putar = (titik, m, p, sz) => { const k = new T.SplineCurve(titik.map(t => new T.Vector2(...t))).getPoints(40).map(q => new T.Vector2(Math.max(q.x, 0), q.y)); return tambah(new T.LatheGeometry(k, 48), m, 0, 0, 0, p, [1, 1, sz]); };

  // kaki
  for (const s of [-1, 1]) {
    batang(.088, [s * .125, .15, 0], [s * .1, .74, 0], celana, akar, .112);
    const k = new T.Group(); k.position.set(s * .135, 0, 0); k.rotation.y = s * .2; akar.add(k);
    bola(.1, sol, 0, .035, .05, k, [.88, .35, 1.55]); bola(.095, sepatu, 0, .075, .045, k, [.86, .7, 1.5]); bola(.07, sepatu, 0, .12, -.02, k, [1, .9, 1.1]);
  }
  // badan
  const badan = new T.Group(); akar.add(badan);
  putar([[0, .66], [.17, .665], [.215, .7], [.212, .74], [.232, .84], [.238, .98], [.232, 1.1], [.2, 1.2], [.13, 1.27], [.08, 1.29], [0, 1.295]], jaket, badan, .74);
  putar([[.2, .668], [.222, .68], [.222, .715], [.206, .73]], jaket, badan, .76);
  tambah(new T.TorusGeometry(.125, .05, 18, 40), jaket, 0, 1.275, -.03, badan).rotation.x = Math.PI / 2 - .32;
  bola(.13, jaket, 0, 1.2, -.14, badan, [1, .85, .6]);
  tambah(new T.CylinderGeometry(.068, .078, .12, 24), kulit, 0, 1.31, 0, badan);
  bola(.09, kaus, 0, 1.262, .045, badan, [1, .5, .8]);
  for (const s of [-1, 1]) { batang(.007, [s * .048, 1.235, .152], [s * .054, 1.09, .186], kaus, badan); bola(.011, logam, s * .054, 1.085, .187, badan); }
  bola(.15, jaket, 0, .83, .108, badan, [1.02, .56, .5]);
  // lengan kanan santai
  const bahu = new T.Group(), siku = new T.Group(); bahu.position.set(-.235, 1.165, 0); siku.position.set(-.075, -.235, .01); badan.add(bahu); bahu.add(siku);
  batang(.075, [0, 0, 0], [-.075, -.235, .01], jaket, bahu, .068); batang(.068, [0, 0, 0], [.01, -.19, .06], jaket, siku, .06);
  bola(.058, kulit, .012, -.255, .075, siku, [.85, 1.15, 1]); batang(.019, [.042, -.24, .1], [.055, -.28, .115], kulit, siku);
  // lengan kiri mengapit laptop
  batang(.075, [.235, 1.165, 0], [.335, .95, -.01], jaket, badan, .068); batang(.068, [.335, .95, -.01], [.33, .82, .16], jaket, badan, .06);
  bola(.056, kulit, .305, .785, .215, badan, [1, .85, 1.1]);
  const r = .02, A = .2, B = .14, pelat = new T.Shape();
  pelat.moveTo(-A + r, -B); pelat.lineTo(A - r, -B); pelat.quadraticCurveTo(A, -B, A, -B + r); pelat.lineTo(A, B - r); pelat.quadraticCurveTo(A, B, A - r, B); pelat.lineTo(-A + r, B); pelat.quadraticCurveTo(-A, B, -A, B - r); pelat.lineTo(-A, -B + r); pelat.quadraticCurveTo(-A, -B, -A + r, -B);
  tambah(new T.ExtrudeGeometry(pelat, { depth: .016, bevelSize: .004, bevelThickness: .004, bevelSegments: 3 }), logam, .25, .9, .12, badan).rotation.y = Math.PI / 2;

  // kepala
  const kepala = new T.Group(); kepala.position.set(0, 1.36, .01); badan.add(kepala);
  const g = new T.SphereGeometry(.2, 64, 48), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { let x = q.getX(i), z = q.getZ(i); const y = q.getY(i), b = Math.max(0, -y / .2); x *= 1 - .24 * b * b; z *= 1 - .12 * b; if (z > 0) z *= .95; q.setXYZ(i, x, y * 1.08, z); }
  g.computeVertexNormals(); tambah(g, kulit, 0, .175, 0, kepala);
  const mataKiriKanan = [], kilau = [];
  for (const s of [-1, 1]) {
    bola(.042, kulit, s * .196, .155, -.005, kepala, [.5, 1.05, .8]);
    const e = bola(.0235, mata, s * .072, .165, .176, kepala, [.86, 1.25, .5]); e.castShadow = false; mataKiriKanan.push(e);
    kilau.push(bola(.0062, putih, s * .072 + .008, .177, .189, kepala));
    tambah(new T.CapsuleGeometry(.0085, .04, 6, 12), rambut, s * .074, .222, .173, kepala).rotation.set(0, s * .35, Math.PI / 2 - s * .1);
  }
  bola(.022, kulit, 0, .122, .19, kepala, [.9, .8, .9]);
  const mulut = tambah(new T.TorusGeometry(.036, .0058, 10, 24, Math.PI * .62), bahan('#5b2a20'), 0, .098, .171, kepala); mulut.rotation.set(.22, 0, Math.PI * 1.19); mulut.castShadow = false;
  // rambut: tempurung belakang dan helai depan
  const h = new T.SphereGeometry(.216, 64, 48), w = h.attributes.position;
  for (let i = 0; i < w.count; i++) { let x = w.getX(i), y = w.getY(i), z = w.getZ(i); const batas = T.MathUtils.lerp(-.09, .085, T.MathUtils.smoothstep(z, -.13, .03)); const m = T.MathUtils.smoothstep(batas - y, -.012, .05); x *= 1 - .2 * m; z *= 1 - .2 * m; y = Math.max(y, batas - .035); w.setXYZ(i, x, y * 1.09, z - .008); }
  h.computeVertexNormals(); tambah(h, rambut, 0, .185, -.006, kepala);
  [[-.13, .315, .1, .5, .62], [-.075, .35, .125, .35, .74], [-.01, .365, .13, .15, .8], [.06, .358, .125, -.1, .76], [.122, .325, .1, -.4, .62], [-.03, .395, .05, .3, .9], [.05, .395, .03, -.1, .9], [-.09, .37, .02, .5, .85]].forEach(([x, y, z, k, s]) => bola(.078, rambut, x, y, z, kepala, [1.15 * s, .62 * s, 1.1 * s]).rotation.set(.35, 0, k));

  let angkat = 0;
  const gerak = (t, arah, sapa = 0) => {
    const ayun = sapa * (t % 7 < 3.6 ? 1 : 0); angkat += (ayun - angkat) * .06; // menyapa beberapa detik, lalu istirahat
    bahu.rotation.set(-.15 * angkat, 0, -1.75 * angkat + .02 * Math.sin(t * 1.7)); siku.rotation.z = angkat * (-.95 + .38 * Math.sin(t * 7.5));
    badan.scale.y = 1 + .006 * Math.sin(t * 1.7); badan.rotation.z = .012 * Math.sin(t * .6);
    kepala.rotation.y += (arah.x * .5 - kepala.rotation.y) * .07; kepala.rotation.x += (arah.y * .22 - kepala.rotation.x) * .07;
    const buka = t % 4.3 >= .12; mataKiriKanan.forEach(o => { o.scale.y = buka ? 1.25 : .12; }); kilau.forEach(o => { o.visible = buka; });
  };
  return { akar, gerak };
}
