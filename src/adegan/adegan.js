// Satu dunia 3D: 24 panel yang berpindah di antara enam formasi mengikuti posisi scroll.
import * as T from 'three';
import { gambarPanel } from './gambar.js';
import { buatAvatar } from './avatar.js';
import { buatInti, lingkungan } from './inti.js';
import { buatWujud } from './wujud.js';
import { buatSuasana } from './pembuka.js';
import { TEMA, KABUT, WARNAI, buatLangit } from './tema.js';

const { clamp, lerp, smoothstep } = T.MathUtils;
const halus = t => t * t * t * (t * (t * 6 - 15) + 10);
const COBALT = new T.Color(TEMA.kobalt);

export function buatAdegan(kanvas, { ponsel }) {
  const R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  R.setClearColor(TEMA.dasar); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  R.shadowMap.enabled = !ponsel; R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(); S.fog = new T.Fog(TEMA.dasar, 11, 30); const angkasa = buatLangit(S);
  const K = new T.PerspectiveCamera(60, 1, .1, 80); K.rotation.order = 'YXZ';

  // ---------- cahaya ----------
  const langit = new T.HemisphereLight('#8ea4ff', '#0a0d18', 0), utama = new T.DirectionalLight('#f3f3ff', 0), tepi = new T.SpotLight('#3f68ff', 0, 14, .7, .8, 1.2), tepi2 = new T.PointLight('#5f82ff', 0, 7, 1.4);
  utama.position.set(-1.6, 3, 4.6); tepi.position.set(1.6, 4.4, -3.4); tepi.target.position.set(0, .9, 0); tepi2.position.set(-1.9, 1.7, -1.4);
  utama.castShadow = true; utama.shadow.mapSize.set(1024, 1024); Object.assign(utama.shadow.camera, { left: -1.4, right: 1.4, top: 2.2, bottom: -1.2, near: 1, far: 10 }); utama.shadow.bias = -.0006; utama.shadow.normalBias = .02; utama.shadow.radius = 4;
  S.add(langit, utama, utama.target, tepi, tepi.target, tepi2);

  // ---------- lantai dengan garis orbit ----------
  const lantai = new T.Mesh(new T.CircleGeometry(26, 96), new T.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 }, buka: { value: 0 }, cincin: { value: 1 }, kursor: { value: new T.Vector2(99, 99) }, warna: { value: COBALT } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float t,buka,cincin; uniform vec3 warna; uniform vec2 kursor;
${KABUT}
      void main(){ float r=length(p), th=atan(p.y,p.x); vec3 c=vec3(0.);
        float kolam=exp(-r*r/3.2)*.2*buka;
        float f=abs(fract(r/1.05-t*.05)-.5)*1.05, w=fwidth(r)*1.1;
        float garis=(1.-smoothstep(0.,w,f))*(.5*buka*exp(-r*.2)+.13*cincin*smoothstep(4.,8.,r)*exp(-max(r-8.,0.)*.3));
        float bayang=1.-.8*buka*exp(-r*r*9.);
        float ramai=cincin+.5*buka;
        {
          float s=th+log(r+.4)*1.7-t*.16; vec2 q=vec2(cos(s),sin(s))*(1.4+r*.32); // kabut berpilin
          float k=kabut(q*1.6+t*.07)*.6+kabut(q*3.7-t*.1)*.4;
          float luar=exp(-pow((r-9.)/4.6,2.));
          c+=(warna*luar*(.05+.27*k*k)+vec3(.05,.42,.62)*luar*pow(k,4.)*.34)*ramai;
        if(cincin>.01){ vec3 dasar=c; c=vec3(0.);
          c+=warna*exp(-pow((r-3.7)/.75,2.))*(.1+.3*k*k);
          for(int i=0;i<4;i++){ float u=fract(t*.075+float(i)*.25), g=2.6+u*13.; float d=r-g; c+=warna*(exp(-d*d*(d>0.?16.:1.6))*.3)*smoothstep(0.,.12,u)*pow(1.-u,1.4); } // riak merambat keluar
          for(int i=0;i<6;i++){ float n=float(i), g=6.4+n*1.55, a=mod((th-(t*(.34-.035*n)*(mod(n,2.)<.5?1.:-1.)+n*2.1))*(mod(n,2.)<.5?-1.:1.),6.28318); float l=1.-smoothstep(0.,fwidth(r)*1.6,abs(r-g)); float b=exp(-length(vec2(a*g,r-g))*7.)+exp(-length(vec2((6.28318-a)*g,r-g))*7.); c+=mix(warna,vec3(.75,.87,1.),.6)*(l*exp(-a*1.5)*.75+b*1.1); } // satelit di garis orbit
          float h=length(p-kursor); c+=warna*exp(-h*h/5.)*.24+warna*exp(-pow((h-1.9-.25*sin(t*1.6))*3.,2.))*.09;
          c=dasar+c*cincin;
        }}
        c+=warna*(kolam*bayang)+mix(warna,vec3(1.),.35)*garis;
        gl_FragColor=vec4(c+vec3(.0021,.0032,.0085),1.);
        gl_FragColor.a=1.-smoothstep(15.,25.,r);
        #include <colorspace_fragment>
      }` }));
  lantai.rotation.x = -Math.PI / 2; S.add(lantai);

  // ---------- avatar ----------
  const { akar, gerak } = buatAvatar(); S.add(akar);

  // ---------- debu ----------
  const nd = ponsel ? 160 : 420, pd = new Float32Array(nd * 3);
  for (let i = 0; i < nd; i++) { const a = i * 2.39996, r = 3 + 13 * Math.sqrt((i * .618) % 1); pd.set([Math.cos(a) * r, ((i * .7548) % 1) * 15, Math.sin(a) * r], i * 3); }
  const gd = new T.BufferGeometry(); gd.setAttribute('position', new T.BufferAttribute(pd, 3));
  const debu = new T.Points(gd, new T.PointsMaterial({ color: '#a9b8f5', size: .028, transparent: true, opacity: 0, depthWrite: false })); S.add(debu);

  // ---------- panel ----------
  const baris = ponsel ? 2 : 3, kolom = ponsel ? 6 : 8, N = baris * kolom, varian = N / 6, RC = ponsel ? 3.3 : 4.2;
  const lebarP = 2 * Math.PI * RC / kolom * .9, tinggiP = lebarP * 9 / 16;
  const geo = new T.PlaneGeometry(1, 9 / 16, 28, 1), panel = [], peta = [];
  for (let i = 0; i < N; i++) {
    const b = Math.floor(i / kolom), k = i % kolom, karya = i % 6, v = Math.floor(i / 6);
    const tex = new T.CanvasTexture(gambarPanel(karya, v)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    const m = new T.Mesh(geo, new T.ShaderMaterial({
      side: T.DoubleSide, transparent: true, uniforms: { peta: { value: tex }, asli: { value: 0 }, k: { value: 0 }, terang: { value: 1 }, bintang: { value: 0 }, alfa: { value: 1 } },
      vertexShader: 'uniform float k; varying vec2 u; varying float j; void main(){ u=uv; vec3 p=position; if(abs(k)>.001){ p.x=sin(position.x*k)/k; p.z=(1.-cos(position.x*k))/k; } vec4 w=modelViewMatrix*vec4(p,1.); j=length(w.xyz); gl_Position=projectionMatrix*w; }',
      fragmentShader: `uniform sampler2D peta; uniform float terang,bintang,alfa,asli; varying vec2 u; varying float j; ${WARNAI}
        void main(){ vec2 q=abs((u-.5)*vec2(1.,.5625))-vec2(.5,.28125)+.018; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.018;
          float a=1.-smoothstep(-fwidth(d),0.,d); if(a*alfa<.01) discard;
          vec3 c=gl_FrontFacing?warnai(texture2D(peta,u).rgb,asli)*terang:warnai(texture2D(peta,vec2(1.-u.x,u.y)).rgb,asli)*terang*.2+vec3(.004,.006,.018);
          c=mix(c,vec3(.62,.72,1.),bintang); gl_FragColor=vec4(c,a*alfa*smoothstep(2.,4.2,j)); // memudar saat melintas dekat kamera
          #include <colorspace_fragment>
        }` }));
    m.userData = { i, b, k, karya, v, sorot: 1, balik: 0, gambar: v }; S.add(m); panel.push(m); peta.push(tex);
  }

  const suasana = buatSuasana(S, { ponsel, RC, celah: Array.from({ length: baris + 1 }, (_, i) => .25 + tinggiP * (i ? 1.1 * i - .05 : -.05)) });

  // ---------- balok keahlian ----------
  const env = lingkungan(R), W = buatWujud(S, { ponsel, env });

  // ---------- pose panel per formasi ----------
  const pose = () => ({ p: new T.Vector3(), q: new T.Quaternion(), s: 1, k: 0, terang: 1, bintang: 0, alfa: 1 });
  const A = pose(), B = pose(), eul = new T.Euler(), YS = 11.5, I = buatInti(R, S, { ponsel, YS, env });
  let putar = 0, geser = 0, laju = 0;
  const formasi = {
    cincin(d, o, s) {
      const a = (d.k + d.b * .5 / 1.5) / kolom * Math.PI * 2 + (putar * (d.b === 1 ? -1 : 1)) + geser * (d.b === 1 ? .7 : 1);
      o.p.set(Math.sin(a) * RC, .25 + tinggiP * .5 + d.b * tinggiP * 1.1, Math.cos(a) * RC); o.q.setFromEuler(eul.set(0, a + Math.PI, 0)); o.s = lebarP; o.k = lebarP / RC; o.terang = s.terangCincin; o.bintang = 0; o.alfa = 1;
    },
    spiral(d, o, s) {
      if (d.v) I.dalam(d.karya, d.v, s.u, o); else I.pose(d.karya, s.u, o);
      o.k = 0; o.bintang = 0; o.terang = 1; o.alfa = 0;
    },
    bintang(d, o) {
      const a = d.i * 2.39996 + putar * .15, y = .6 + ((d.i * .618) % 1) * 6.4, r = 6.5 + (d.i * .37 % 1) * 4;
      o.p.set(Math.sin(a) * r, y, Math.cos(a) * r - 1); o.q.setFromEuler(eul.set(0, a + Math.PI, 0)); o.s = .085; o.k = 0; o.terang = 1; o.bintang = .85; o.alfa = 1;
    },
    planet(d, o) { const a = d.i * 2.39996; o.p.set(Math.sin(a) * 2, .4 + (d.i % 8) * .3, Math.cos(a) * 2 - .4); o.q.identity(); o.s = .02; o.k = 0; o.terang = 1; o.bintang = 1; o.alfa = 0; }, // melebur menjadi balok
  };
  const URUT = ['cincin', 'cincin', 'spiral', 'bintang', 'planet', 'cincin'];

  // ---------- kamera: r dan y mengitari titik ty, sehingga pandangan tepat dari atas tidak patah ----------
  let KAM, KEAHLIAN3;
  function aturKamera(w, h) {
    const asp = w / h, tegak = asp < .85, puncak = .25 + tinggiP * (1.1 * baris), atas = tegak ? puncak + 7.2 : 10.9;
    const jari = RC / (atas - puncak) * 1.06, fovAtas = T.MathUtils.radToDeg(2 * Math.atan(tegak ? jari / asp : Math.max(jari, jari / asp)));
    const x = tegak ? 0 : 1;
    KAM = [
      { r: 0, y: atas, ty: 0, yaw: 0, fov: fovAtas, sx: 0, sy: 0 },
      { r: tegak ? 3.05 : 3.5, y: 1.55, ty: 1.42, yaw: 0, fov: tegak ? 62 : 52, sx: 0, sy: tegak ? .13 : 0 },
      { r: tegak ? 6.7 : 7.1, y: YS + .3, ty: YS, yaw: 0, fov: tegak ? 52 : 46, sx: -.035 * x, sy: tegak ? .1 : 0 },
      { r: tegak ? 3.1 : 2.3, y: 1.5, ty: tegak ? 1.2 : 1.17, yaw: .38, fov: tegak ? 44 : 38, sx: -.2 * x, sy: tegak ? .19 : 0 },
      null,
      { r: 0, y: atas, ty: 0, yaw: 0, fov: fovAtas, sx: 0, sy: 0 },
    ];
    KEAHLIAN3 = [
      { r: 7.3, y: 1.95, ty: 1.3, yaw: -.24 }, { r: 7.7, y: 3.1, ty: 1.5, yaw: .22 }, { r: 7.5, y: 1.75, ty: 1.2, yaw: -.12 },
    ].map(k => ({ ...k, r: tegak ? k.r * 1.68 : k.r, y: tegak ? k.y * 1.12 : k.y, fov: tegak ? 48 : 42, sx: -.17 * x, sy: tegak ? .17 : 0 })); KAM[4] = { ...KEAHLIAN3[0] };
  }
  let lebar = 1, tinggi = 1, dpr = 1;
  function ukur(w, h, d = Math.min(devicePixelRatio || 1, ponsel ? 1.5 : 1.75)) { lebar = w; tinggi = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); K.aspect = w / h; I.ukur(w, h, d); suasana.ukur(h, d); aturKamera(w, h); }

  // ---------- satu bingkai ----------
  const sinar = new T.Raycaster(), penunjuk = new T.Vector2(9, 9), arah = new T.Vector2(), v3 = new T.Vector3();
  let sorot = null;
  let jedaBalik = .6, nomor = 0;
  const st = { terangCincin: 1, u: 0 };
  function gambar(waktu, dt, s) { // s: { dari, ke, t, u, grup, masuk }
    st.u = s.u;
    const diam = sorot ? .12 : 1; laju *= Math.pow(.05, dt); geser += laju * dt;
    putar += dt * (.055 * diam + 1.6 * Math.pow(1 - s.masuk, 2));
    { const i = s.f < 1 ? 0 : 1, x = s.f - i; for (const n in KAM[4]) KAM[4][n] = lerp(KEAHLIAN3[i][n], KEAHLIAN3[i + 1][n], x); }
    const t = halus(s.t), a = KAM[s.dari], b = KAM[s.ke];

    // kamera, jari-jari dibuat menyusul supaya kamera turun lewat bukaan cincin
    const turun = s.dari <= 1 && s.ke <= 1, naik = s.ke === 5 && s.dari !== 5;
    const tr = turun ? halus(clamp((s.t - .3) / .7, 0, 1)) : t, ty = turun ? 1 - Math.pow(1 - s.t, 2.2) : naik ? halus(clamp(s.t * 1.05, 0, 1)) : t;
    const r = lerp(a.r, b.r, tr), y = lerp(a.y, b.y, turun ? halus(ty) * .35 + ty * .65 : ty), tgt = lerp(a.ty, b.ty, t), wi = (s.dari === 2 ? 1 - t : 0) + (s.ke === 2 ? t : 0), w4 = (s.dari === 4 ? 1 - t : 0) + (s.ke === 4 ? t : 0), yaw = lerp(a.yaw, b.yaw, t) + arah.x * .09 * Math.max(wi, w4);
    K.position.set(Math.sin(yaw) * r, y + arah.y * .18 * wi, Math.cos(yaw) * r); K.rotation.set(-Math.atan2(y - tgt, Math.max(r, 1e-4)), yaw, 0);
    const atas = (s.dari === 0 ? 1 - t : 0) + (s.ke === 5 ? t : 0) + (s.ke === 0 ? t : 0); // kamera melayang pelan dan miring mengikuti kursor
    if (atas > .001) { const dx = (Math.sin(waktu * .37) * .55 + arah.x * 1.5) * atas, dz = (Math.cos(waktu * .29) * .45 - arah.y * 1.2) * atas; K.position.x += dx; K.position.z += dz; K.rotateY(Math.atan2(dx, y)); K.rotateX(Math.atan2(dz, y)); }
    K.fov = lerp(a.fov, b.fov, t); K.setViewOffset(lebar, tinggi, lerp(a.sx, b.sx, t) * lebar, lerp(a.sy, b.sy, t) * tinggi, lebar, tinggi); K.updateMatrixWorld();

    // cahaya
    const nyala = [0, 1, .15, 1, .9, 0], n = lerp(nyala[s.dari], nyala[s.ke], turun ? smoothstep(s.t, .25, .9) : t);
    const dekat = (s.dari === 3 ? 1 - t : 0) + (s.ke === 3 ? t : 0);
    langit.intensity = .9 * n; utama.intensity = (3 + .4 * dekat) * n; tepi.intensity = 60 * n; tepi2.intensity = 9 * n; akar.visible = n > .01;
    const L = lantai.material.uniforms; L.t.value = waktu; angkasa.material.uniforms.t.value = waktu; angkasa.position.copy(K.position); angkasa.visible = atas < .999; if (atas > .01) { sinar.setFromCamera(arah, K); const k = -sinar.ray.origin.y / sinar.ray.direction.y; L.kursor.value.set(sinar.ray.origin.x + sinar.ray.direction.x * k, -(sinar.ray.origin.z + sinar.ray.direction.z * k)); }
    const wc = (URUT[s.dari] === 'cincin' ? 1 - t : 0) + (URUT[s.ke] === 'cincin' ? t : 0); suasana.perbarui((1 - n) * s.masuk * Math.min(1, atas * 1.5), wc * s.masuk, waktu);
    if (dt && atas > .9 && s.masuk >= 1 && !sorot && (jedaBalik -= dt) < 0) { jedaBalik = .85; const m = panel[(nomor = nomor + 7) % N]; if (!m.userData.balik) m.userData.balik = .001; } // panel berbalik bergantian
    const sapu = waktu * .55; L.buka.value = n; L.cincin.value = (1 - n) * s.masuk; debu.material.opacity = .75 * Math.max(n, 1 - Math.min(1, atas * 1.5)); debu.rotation.y = waktu * .008;
    st.terangCincin = lerp(1, .5, n);

    // balok keahlian; avatar ikut naik saat tabung database tersusun di bawahnya
    const wm = s.ke === 4 ? s.t : s.dari === 4 ? 1 : 0, wk = s.dari === 4 && s.ke !== 4 ? s.t : 0;
    akar.position.y = W.perbarui(clamp(wm * 1.15 - .15, 0, 1), clamp(wk * 1.5, 0, 1), s.f, waktu, K); utama.target.position.y = akar.position.y * .8; utama.position.y = 3 + akar.position.y; utama.target.updateMatrixWorld();

    // panel
    for (const m of panel) {
      const d = m.userData, tunda = d.i / N, tt = halus(clamp(s.t * 1.45 - tunda * .45, 0, 1)), fa = URUT[s.dari], fb = URUT[s.ke];
      formasi[fa](d, A, st);
      if (fa !== fb) { formasi[fb](d, B, st); A.p.lerp(B.p, tt); A.q.slerp(B.q, tt); for (const x of ['s', 'k', 'terang', 'bintang', 'alfa']) A[x] = lerp(A[x], B[x], tt); }
      const msk = halus(clamp(s.masuk * 1.8 - tunda * .8, 0, 1));
      d.sorot += ((sorot ? (sorot === m ? 1 : .35) : 1) - d.sorot) * .14;
      m.position.copy(A.p); m.position.y -= (1 - msk) * 2.2; m.quaternion.copy(A.q); m.scale.setScalar(A.s);
      if (atas > .01) { // gelombang dan sapuan cahaya di sepanjang cincin
        const a = Math.atan2(A.p.x, A.p.z), g = Math.sin(waktu * 1.1 + a * 3 + d.b * 1.4) * atas; m.position.y += g * .13; m.position.x *= 1 + g * .014; m.position.z *= 1 + g * .014;
        A.terang *= lerp(1, .74 + .5 * Math.exp(-4.5 * (1 - Math.cos(a - sapu - d.b * .35))), atas);
      }
      if (d.balik) { d.balik += dt / 1.5; const e = halus(clamp(d.balik, 0, 1)); if (e > .25 && !d.ganti) { d.ganti = true; d.gambar = (d.gambar + 1) % varian; m.material.uniforms.peta.value = peta[d.karya + d.gambar * 6]; } m.rotateX(e * Math.PI * 2); if (d.balik >= 1) { d.balik = 0; d.ganti = false; } }
      const U = m.material.uniforms; U.k.value = A.k; U.asli.value += ((sorot === m ? 1 : 0) - U.asli.value) * .14; U.terang.value = (sorot === m ? 1.05 : A.terang * d.sorot) * msk; U.bintang.value = A.bintang; U.alfa.value = A.alfa * msk; m.visible = U.alfa.value > .01;
      if (d.i < 6) { // sampul berubah menjadi panel kaca di tengah perjalanan
        const w = fb === 'spiral' ? (fa === 'spiral' ? 1 : tt) : fa === 'spiral' ? 1 - tt : 0, g = I.kaca[d.i]; g.userData.tampil = smoothstep(w, .35, .85); U.alfa.value = 1 - smoothstep(w, .5, .95); m.visible = U.alfa.value > .01; g.position.copy(A.p); g.position.y += Math.sin(waktu * .8 + d.i) * .025 * w; g.quaternion.copy(A.q); g.scale.setScalar(A.s / I.LEBAR);
      }
    }
    arah.lerp(penunjuk.x > 5 ? NOL : penunjuk, .1); if (akar.visible) gerak(waktu, { x: arah.x, y: -arah.y }, (s.dari === 0 ? smoothstep(s.t, .75, 1) : 0) + (s.dari === 1 ? 1 - smoothstep(s.t, 0, .4) : 0));
    I.perbarui(wi, s.u, waktu, sorot); I.pantulkan(K); R.render(S, K);
  }
  const NOL = new T.Vector2();

  function hangatkan() { // unggah semua tekstur dan susun shader sebelum scroll pertama
    panel.forEach(m => R.initTexture(m.material.uniforms.peta.value)); const v = []; S.traverse(o => { v.push([o, o.visible]); o.visible = true; }); R.compile(S, K); R.render(S, K); v.forEach(([o, x]) => { o.visible = x; });
  }

  return {
    hangatkan, ukur, gambar, panel,
    turunkanMutu() { if (dpr > .8) { ukur(lebar, tinggi, Math.max(.75, dpr * .8)); return true; } return false; },
    arahkan(x, y, boleh) { // x,y dalam -1..1; mengembalikan karya di bawah kursor
      penunjuk.set(x, y); sorot = null;
      if (boleh) { sinar.setFromCamera(penunjuk, K); const h = sinar.intersectObjects([...panel, ...I.kaca].filter(p => p.visible && (!p.userData.kaca || p.userData.tampil > .9)), false)[0]; if (h && (h.object.userData.kaca || h.object.material.uniforms.bintang.value < .1)) sorot = h.object; }
      return sorot && sorot.userData;
    },
    lepas() { sorot = null; }, dorong(v) { laju = clamp(v, -5, 5); }, geserkan(v) { geser += v; },
    labelKeahlian() { return W.label(K, lebar, tinggi); },
  };
}
