// Keahlian: ribuan balok yang menyusun diri menjadi tiga bentuk di sekitar avatar.
// 0 = antarmuka (jendela, kubus, cincin), 1 = tabung database, 2 = kubah perisai.
import * as T from 'three';
import { TEMA } from './tema.js';

const { smoothstep, clamp } = T.MathUtils, TAU = Math.PI * 2;
const PALET = [TEMA.kobalt, TEMA.es, TEMA.putih, TEMA.nila, '#7f9dff', TEMA.langit, '#cfdcff', '#4a78ff'];
export const PUNCAK = 1.62; // tinggi permukaan tabung, tempat avatar berdiri
const KUBUS = [-1.6, .98, 1.05], CINCIN = [1.66, .86, .95], PUSAT = .92, RK = 1.86;
const JANGKAR = [ // titik label: urutannya sama dengan daftar keahlian
  [[-1.55, 2.62, -1.5], [1.6, 2.62, -1.4], [-1.5, .5, 1.05], [1.6, .5, .95]],
  [[1.25, 1.36, .5], [-1.25, .82, .4], [1.25, .24, .5], [-2.0, 1.75, .5]],
  [[.1, 2.9, 0], [-1.75, 1.75, .3], [1.72, 1.7, .4], [-1.5, .22, .9]],
];

function susun(N) {
  let bibit = 11; const rnd = () => (bibit = bibit * 16807 % 2147483647) / 2147483647, E = new T.Euler(), Q = new T.Quaternion(), M = new T.Matrix4(), v = new T.Vector3(), atas = new T.Vector3(0, 1, 0);
  const hadap = (x, y, z) => { M.lookAt(v.set(x, y, z), NOL, Math.abs(y) > .98 ? SAMPING : atas); return Q.setFromRotationMatrix(M).toArray(); }; // sumbu z balok mengikuti arah normal
  const balok = (p, s, q, w, g = 0) => ({ p, s, q, w, g }), kecil = N < 2000;

  // --- 0. antarmuka ---
  const A = [], kol = kecil ? 42 : 62, R = 2.35, busur = 1.95, sel = R * busur / kol, br = Math.round(2.45 / sel);
  for (let r = 0; r < br; r++) for (let k = 0; k < kol; k++) {
    const x = k / (kol - 1), y = r / (br - 1), th = (x - .5) * busur; let w = 3, tebal = 1;
    if (y > .91) { w = 2; if (x > .02 && x < .12) w = [4, 6, 5][Math.min(2, Math.floor((x - .02) / .034))]; }
    else if (x < .2) w = y > .2 && Math.round(y * 30) % 4 === 0 && x > .03 && x < .16 ? 1 : 3;
    else if (y > .38) { const b = .56 + .1 * Math.sin(x * 11) + .06 * Math.sin(x * 23), m = Math.hypot((x - .74) * 1.75, y - .76); w = m < .09 ? 6 : y < b - .1 ? 0 : y < b ? 7 : 1; }
    else if (y > .32 || y < .05) w = 3;
    else { const c = (x - .22) / .26, i = Math.floor(c); w = c - i > .88 || i > 2 ? 3 : [5, 6, 4][i]; if (w !== 3 && y > .2 && y < .25 && c - i > .12 && c - i < .6) w = 2; }
    A.push(balok([Math.sin(th) * R, .34 + y * 2.4, -Math.cos(th) * R + .35], sel * .9, hadap(-Math.sin(th), 0, Math.cos(th)), w));
  }
  const sisa = N - A.length, nk = Math.floor(sisa * .42), rusuk = Math.max(4, Math.round(nk / 12 / 2) * 2), u = .42;
  for (let i = 0; i < nk; i++) { const e = i % 12, a = ((Math.floor(i / 12) % rusuk) / (rusuk - 1) * 2 - 1) * u, s = [(e & 1 ? u : -u), (e & 2 ? u : -u)], ax = Math.floor(e / 4), p = ax === 0 ? [a, s[0], s[1]] : ax === 1 ? [s[0], a, s[1]] : [s[0], s[1], a]; A.push(balok([p[0] + KUBUS[0], p[1] + KUBUS[1], p[2] + KUBUS[2]], .058, [0, 0, 0, 1], e % 3 ? 7 : 1, 1)); }
  while (A.length < N) { const i = A.length, a = i * 2.39996, b = i * .0917 * TAU, r = .4 + .16 * Math.cos(b); E.set(0, a, b); A.push(balok([Math.sin(a) * r + CINCIN[0], .16 * Math.sin(b) + CINCIN[1], Math.cos(a) * r + CINCIN[2]], kecil ? .062 : .05, Q.setFromEuler(E).toArray(), i % 7 === 0 ? 6 : i % 3 ? 4 : 2, 2)); }

  // --- 1. database ---
  const B = [], RT = 1.24, per = kecil ? 46 : 72, s1 = TAU * RT / per, lap = Math.max(3, Math.round(.43 / s1));
  for (let d = 0; d < 3; d++) {
    const y0 = d * .54;
    for (let l = 0; l < lap; l++) for (let k = 0; k < per; k++) { const a = (k + (l % 2) * .5) / per * TAU; B.push(balok([Math.sin(a) * RT, y0 + (l + .5) * .47 / lap, Math.cos(a) * RT], s1 * .86, hadap(Math.sin(a), 0, Math.cos(a)), l === lap - 1 ? 1 : (k * 7 + d * 5 + l * 3) % 11 === 0 ? 2 : d === 1 ? 7 : 0, 1 + d)); }
    if (d === 2) for (let r = RT - s1; r > 0; r -= s1) { const m = Math.max(1, Math.round(TAU * r / s1)); for (let k = 0; k < m; k++) { const a = k / m * TAU; B.push(balok([Math.sin(a) * r, y0 + .47, Math.cos(a) * r], s1 * .86, hadap(0, 1, 0), Math.abs(r - .72) < s1 * .6 ? 1 : 3, 3)); } }
  }
  const nb = B.length; while (B.length < N) { const i = B.length - nb, j = i % 4, a = rnd() * TAU, r = 1.72 + j * .22 + (rnd() - .5) * .07; B.push(balok([Math.sin(a) * r, .22 + j * .5 + (rnd() - .5) * .06, Math.cos(a) * r], .028 + .034 * rnd(), hadap(Math.sin(a), 0, Math.cos(a)), [1, 0, 7, 4][rnd() < .12 ? 3 : j % 3], 4 + j % 2)); }
  B.length = N;

  // --- 2. perisai ---
  const C = [], nk2 = Math.floor(N * .62), y1 = -PUSAT / RK + .03, s2 = Math.sqrt(TAU * RK * RK * (1 - y1) / nk2);
  for (let i = 0; i < nk2; i++) { const y = 1 - (i + .5) / nk2 * (1 - y1), r = Math.sqrt(1 - y * y), a = i * 2.399963; C.push(balok([Math.sin(a) * r * RK, y * RK + PUSAT, Math.cos(a) * r * RK], s2 * .84, hadap(Math.sin(a) * r, y, Math.cos(a) * r), i % 9 === 0 ? 1 : i % 4 === 0 ? 7 : 0)); }
  while (C.length < N) { const i = C.length, j = i % 2, a = i * 2.39996, l = Math.floor(rnd() * 3), r = 2.2 + j * .26; C.push(balok([Math.sin(a) * r, (l - 1) * .062, Math.cos(a) * r], .046, hadap(Math.sin(a), 0, Math.cos(a)), l === 1 ? 2 : j ? 1 : 5, 1 + j)); }
  return [A, B, C].map(x => x.sort((a, b) => a.p[1] - b.p[1]));
}
const NOL = new T.Vector3(), SAMPING = new T.Vector3(0, 0, -1);

const BENTUK = `
  attribute vec4 p0,p1,p2,q0,q1,q2,g; attribute vec3 w;
  uniform float t,masuk,keluar,umur; uniform vec3 f,palet[8],arahKena,mataK; varying vec3 vW; varying float vN;
  vec4 kali(vec4 a,vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz)); }
  vec3 putar(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
  vec4 poros(vec3 k,float a){ return vec4(k*sin(a*.5),cos(a*.5)); }
  float S(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
  void hitung(out vec3 P,out vec4 Q,out vec3 U,out vec3 W,out float N){
    float s=g.x, a=S(f.x*1.55-s*.55), b=S(f.y*1.55-s*.55); N=0.;
    vec3 A=p0.xyz; vec4 qa=q0; vec3 ua=vec3(p0.w);
    if(g.y<.5){ float h=sin(A.x*2.6+t*.9)*.5+sin(A.y*4.-t*.7+A.x)*.5; A+=putar(q0,vec3(0.,0.,1.))*(h*.07); ua.z*=1.3; N+=(1.-a)*.22*smoothstep(.45,1.,h); }
    else { vec3 c=g.y<1.5?vec3(${KUBUS}):vec3(${CINCIN}); vec4 r=g.y<1.5?kali(poros(vec3(0.,1.,0.),t*.45),poros(normalize(vec3(1.,0.,.6)),.6)):kali(poros(vec3(0.,1.,0.),-t*.35),poros(vec3(1.,0.,0.),1.05)); A=c+putar(r,A-c); A.y+=sin(t*.9+g.y*2.)*.05; qa=kali(r,q0); }
    float k=g.z; vec3 B=p1.xyz; float jalan=k<1.5?t*.16:k<2.5?-t*.2:k<3.5?t*.16:k<4.5?t*.5:-t*.4; vec4 r1=poros(vec3(0.,1.,0.),jalan); B=putar(r1,B); vec4 qb=kali(r1,q1); vec3 ub=vec3(p1.w);
    if(k>3.5){ B.y+=sin(atan(B.x,B.z)*2.+t*.6+k)*.13; ub.x*=2.2; N+=a*(1.-b)*.5; } else { float d=fract(t*.22+k*.31), y=abs(p1.y-d*1.7); float ny=exp(-y*y*90.); N+=a*(1.-b)*ny*.7; ub.z*=1.+ny*1.4; }
    vec3 C=p2.xyz; vec4 qc=q2; vec3 uc=vec3(p2.w,p2.w,p2.w*.4); float kena=0.;
    if(g.w<.5){ vec3 n=putar(q2,vec3(0.,0.,1.)); float d=acos(clamp(dot(n,arahKena),-1.,1.)); kena=exp(-pow((d-umur*1.25)*5.,2.))*exp(-umur*1.1); C+=n*(sin(t*1.1+C.y*3.)*.015-kena*.13);
      float depan=smoothstep(.1,.8,dot(n,normalize(mataK-C))); uc*=max(1.-depan,kena*.9)*(1.+kena*.4); float y=abs(C.y-(2.9-fract(t*.16)*3.4)); N+=b*(exp(-y*y*60.)*.5+kena); }
    else { vec4 r=kali(poros(vec3(0.,0.,1.),g.w<1.5?.42:-.3),poros(vec3(0.,1.,0.),g.w<1.5?t*.3:-t*.24)); C=putar(r,C)+vec3(0.,${PUSAT.toFixed(2)},0.); qc=kali(r,q2); uc=vec3(p2.w*1.5,p2.w*.7,p2.w*.7); }
    P=mix(mix(A,B,a),C,b); if(dot(qa,qb)<0.) qb=-qb; vec4 q=normalize(mix(qa,qb,a)); if(dot(q,qc)<0.) qc=-qc; Q=normalize(mix(q,qc,b)); U=mix(mix(ua,ub,a),uc,b);
    float l=sin(3.14159*a)*step(b,0.)+sin(3.14159*b); vec4 pt=poros(vec3(0.,1.,0.),l*(.35+.5*s)); P.xz*=1.+l*(.14+.3*fract(s*7.)); P=putar(pt,P); Q=kali(pt,Q); P.y+=l*.22*sin(s*40.); U*=1.-l*.25;
    W=mix(mix(palet[int(w.x)],palet[int(w.y)],a),palet[int(w.z)],b); W=mix(W,vec3(1.,.42,.25),b*kena*.9*step(g.w,.5));
    float m=S(masuk*1.6-s*.6), z=S(keluar*1.6-s*.6); vec3 asal=normalize(P+vec3(.01,-.4,.01))*(6.+4.*fract(s*13.)); P=mix(asal,P,m); vec4 pm=poros(vec3(0.,1.,0.),(1.-m)*1.5); P=putar(pm,P); P=mix(P,vec3(P.x*2.1,P.y+2.+3.*s,P.z*2.1),z); U*=m*(1.-z);
  }`;

export function buatWujud(S, { ponsel, env }) {
  const N = ponsel ? 1900 : 3200, bentuk = susun(N), dasar = ponsel ? new T.BoxGeometry(1, 1, 1) : balokHalus(), geo = new T.InstancedBufferGeometry();
  geo.index = dasar.index; geo.setAttribute('position', dasar.attributes.position); geo.setAttribute('normal', dasar.attributes.normal); geo.instanceCount = N;
  const att = (nama, n, isi) => { const d = new Float32Array(N * n); for (let i = 0; i < N; i++) d.set(isi(i), i * n); geo.setAttribute(nama, new T.InstancedBufferAttribute(d, n)); };
  bentuk.forEach((b, k) => { att('p' + k, 4, i => [...b[i].p, b[i].s]); att('q' + k, 4, i => b[i].q); });
  att('w', 3, i => bentuk.map(b => b[i].w)); att('g', 4, i => [(i * .61803) % 1, ...bentuk.map(b => b[i].g)]);
  const U = { t: { value: 0 }, masuk: { value: 0 }, keluar: { value: 0 }, umur: { value: 9 }, f: { value: new T.Vector3() }, arahKena: { value: new T.Vector3(0, 0, 1) }, mataK: { value: new T.Vector3() }, palet: { value: PALET.map(c => new T.Color(c)) } };
  const bahan = new T.MeshStandardMaterial({ color: '#fff', roughness: .34, metalness: .35, envMap: env, envMapIntensity: .55 });
  bahan.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BENTUK)
      .replace('#include <beginnormal_vertex>', 'vec3 bP,bU,bW; vec4 bQ; float bN; hitung(bP,bQ,bU,bW,bN); vW=bW; vN=bN; vec3 objectNormal=putar(bQ,normalize(normal/max(bU,vec3(1e-4))));')
      .replace('#include <begin_vertex>', 'vec3 transformed=bP+putar(bQ,position*bU);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vN;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vW;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vW*(.1+vN*1.5);');
  };
  const m = new T.Mesh(geo, bahan); m.frustumCulled = false; m.visible = false; S.add(m);

  // paket yang ditangkis perisai
  const paket = new T.Mesh(new T.IcosahedronGeometry(.04, 2), new T.MeshBasicMaterial({ color: TEMA.hangat })); paket.visible = false; S.add(paket);
  const v = new T.Vector3(), jeda = 2.6;

  return {
    N, perbarui(masuk, keluar, f, waktu, K) {
      m.visible = masuk > .002 && keluar < .998; if (!m.visible) { paket.visible = false; return 0; }
      U.t.value = waktu; U.masuk.value = masuk; U.keluar.value = keluar; U.f.value.set(clamp(f, 0, 1), clamp(f - 1, 0, 1), 0); U.mataK.value.copy(K.position);
      const n = Math.floor(waktu / jeda), x = (waktu / jeda - n) * jeda, a = Math.sin(n * 12.9) * 1.25 + K.rotation.y, y = .25 + .35 * Math.sin(n * 7.3); // datang dari sisi yang terlihat
      U.arahKena.value.set(Math.sin(a), y, Math.cos(a)).normalize(); U.umur.value = x > .9 ? x - .9 : 9;
      paket.visible = f > 1.9 && x < .9 && masuk > .9 && keluar < .05; paket.position.copy(U.arahKena.value).multiplyScalar(RK + (1 - x / .9) * 2.2); paket.position.y += PUSAT; paket.scale.setScalar(smoothstep(x, 0, .3) + .001);
      return PUNCAK * smoothstep(1 - Math.abs(f - 1), .12, .9) * smoothstep(masuk, .6, 1) * (1 - smoothstep(keluar, 0, .5)); // tinggi avatar
    },
    label(K, w, h) { return JANGKAR.flatMap((b, o) => b.map((p, j) => { v.set(...p).project(K); return { o, j, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }; })); },
  };
}

function balokHalus() { // kubus satuan dengan tepi miring kecil supaya menangkap cahaya
  const h = .5, c = .41, s = new T.Shape([[-c, -h], [c, -h], [h, -c], [h, c], [c, h], [-c, h], [-h, c], [-h, -c]].map(p => new T.Vector2(p[0] * .92, p[1] * .92)));
  return new T.ExtrudeGeometry(s, { depth: .9, bevelSize: .04, bevelThickness: .05, bevelSegments: 1 }).translate(0, 0, -.45);
}
