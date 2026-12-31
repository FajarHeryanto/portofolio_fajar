// Karya pilihan: panel kaca yang mengitari menara pelat terpuntir, dengan judul yang meninggalkan jejak saat berputar.
import * as T from 'three';
import { gambarKaca, KARYA } from './gambar.js';
import { TEMA, WARNAI } from './tema.js';

const WARNA = ['#5f8bff', '#7fa6ff', '#4a78ff', '#8fb4ff', '#6b95ff', '#a9c6ff'];
const { clamp, smoothstep, lerp } = T.MathUtils;

function kotak(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}

export function lingkungan(R) { // pantulan buatan: biru kobalt dan es
  const s = new T.Scene(), lampu = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#030715');
  lampu('#2f5bff', 7, -5, 1, 2, 4, 7); lampu('#a9c6ff', 6, 4, 4, 3, 2, 4); lampu('#7fa6ff', 4, 5, -2, 0, 2, 4); lampu('#ffffff', 5, 0, 5, 4, 5, .7); lampu('#2f5bff', 5, 2, -4, -5, 6, 3); lampu('#c9d6ff', 4, -3, -3, 5, .6, 4);
  const p = new T.PMREMGenerator(R), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

export function buatInti(R, S, { ponsel, YS, env }) {
  const LEBAR = ponsel ? 1.95 : 2.9, TINGGI = LEBAR * .66, RADIUS = ponsel ? 1.55 : 2.55, SUDUT = ponsel ? 1.15 : 1.08, TURUN = ponsel ? 1.3 : 1.02;
  const sasaran = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
  const grup = new T.Group(); S.add(grup);
  const bawah = -(4.2 + TURUN * 5), atas = 4.2, skala = ponsel ? .74 : 1;

  // ---------- menara ----------
  const logam = new T.MeshPhysicalMaterial({ color: '#aebcf2', metalness: 1, roughness: .2, envMap: env, envMapIntensity: 1.25, iridescence: .08, iridescenceIOR: 1.5, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420 });
  const jarak = .215, n = Math.ceil((atas - bawah) / jarak), pelat = new T.InstancedMesh(new T.ExtrudeGeometry(kotak(.86, .86, .2), { depth: .07, bevelSize: .035, bevelThickness: .035, bevelSegments: 4, curveSegments: 10 }).rotateX(-Math.PI / 2), logam, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const b = .8 + .26 * Math.sin(i * .37) + .1 * Math.sin(i * 1.1 + 2); o.position.set(Math.sin(i * .21) * .06, bawah + i * jarak, Math.cos(i * .21) * .06); o.rotation.set(Math.sin(i * .5) * .05, i * .17, 0); o.scale.set(b * skala, 1, b * skala); o.updateMatrix(); pelat.setMatrixAt(i, o.matrix); }
  grup.add(pelat);
  for (let k = 0; k < 2; k++) { // dua kabel yang melilit
    const t = []; for (let i = 0; i <= 90; i++) { const y = lerp(bawah, atas, i / 90), a = y * 1.15 + k * Math.PI, r = (.86 + .12 * Math.sin(y * 2.1 + k)) * skala; t.push(new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
    grup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(t), 360, .022, 8), logam));
  }

  // ---------- kabut butiran yang ikut berpilin ----------
  const nb = ponsel ? 2200 : 7000, pos = new Float32Array(nb * 3), wrn = new Float32Array(nb * 3), acak = new Float32Array(nb); let bibit = 7; const rnd = () => (bibit = bibit * 16807 % 2147483647) / 2147483647, gs = () => (rnd() + rnd() + rnd() + rnd() - 2) * .9;
  const palet = ['#2f5bff', '#4f86ff', TEMA.es, '#2f5bff', TEMA.putih].map(c => new T.Color(c)), gumpal = 26;
  for (let i = 0; i < nb; i++) {
    const g = Math.floor(rnd() * gumpal), y = lerp(bawah, atas, (g + .5) / gumpal), a = g * 2.4, r = (1.05 + (g % 3) * .35) * skala, s = .34 + (g % 4) * .09;
    if (i % 5) pos.set([Math.sin(a) * r + gs() * s, y + gs() * s * 1.1, Math.cos(a) * r + gs() * s], i * 3); else { const b = rnd() * 6.28, q = 1.4 + rnd() * 3.4; pos.set([Math.sin(b) * q, lerp(bawah, atas, rnd()), Math.cos(b) * q], i * 3); }
    const c = palet[i % 5 ? g % 5 : 2]; wrn.set([c.r, c.g, c.b], i * 3); acak[i] = rnd();
  }
  const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.BufferAttribute(pos, 3)); gb.setAttribute('color', new T.BufferAttribute(wrn, 3)); gb.setAttribute('acak', new T.BufferAttribute(acak, 1));
  const butir = new T.Points(gb, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, w: { value: 0 } },
    vertexShader: 'attribute vec3 color; attribute float acak; uniform float t,px; varying vec3 c; varying float o; void main(){ vec3 p=position; float f=t*.35+acak*6.28; p+=vec3(sin(f+p.y*1.7),cos(f*.8+p.x*2.),sin(f*.7+p.z*2.))*.07; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*(.012+.03*acak*acak)/-m.z; c=color; o=.35+.65*acak; }',
    fragmentShader: 'uniform float w; varying vec3 c; varying float o; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*1.5,o*w*smoothstep(.5,.1,d));\n#include <colorspace_fragment>\n}' }));
  butir.frustumCulled = pelat.frustumCulled = false; grup.add(butir); grup.traverse(m => m.layers.enable(1));

  // ---------- cahaya latar ----------
  const latar = new T.Mesh(new T.PlaneGeometry(44, 26), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { w: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform float w; void main(){ vec2 a=(u-vec2(.34,.4))*vec2(1.7,1.); vec2 b=(u-vec2(.7,.6))*vec2(1.7,1.); vec3 c=vec3(.004,.012,.075)*exp(-dot(a,a)*16.)+vec3(.003,.009,.05)*exp(-dot(b,b)*22.); float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(g-.5)*.0025,w*.9);\n#include <colorspace_fragment>\n}' }));
  latar.position.set(0, YS, -9); latar.renderOrder = -5; latar.layers.enable(1); S.add(latar);

  // ---------- panel kaca dan judul ----------
  const tekstur = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; R.initTexture(t); return t; };
  const bentuk = new T.ExtrudeGeometry(kotak(LEBAR - .05, TINGGI - .05, .13), { depth: .05, bevelSize: .025, bevelThickness: .025, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -.05);
  const layar = new T.Vector2(1, 1);
  const kaca = KARYA.map((k, i) => {
    const peta = [0, 1, 2, 3].map(v => tekstur(gambarKaca(i, v)));
    const m = new T.Mesh(bentuk, new T.ShaderMaterial({
      transparent: true, uniforms: { a: { value: peta[0] }, b: { value: peta[1] }, m: { value: 0 }, inti: { value: sasaran.texture }, layar: { value: layar }, uk: { value: new T.Vector2(LEBAR, TINGGI) }, sudut: { value: 0 }, asli: { value: 0 }, terang: { value: 1 }, alfa: { value: 0 }, t: { value: 0 }, warna: { value: new T.Color(WARNA[i]) } },
      vertexShader: 'varying vec3 l,nl,n,v; void main(){ l=position; nl=normal; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; gl_Position=projectionMatrix*p; }',
      fragmentShader: `uniform sampler2D a,b,inti; uniform vec2 layar,uk; uniform float m,sudut,terang,alfa,t; uniform vec3 warna; varying vec3 l,nl,n,v; uniform float asli; ${WARNAI}
        vec3 lihat(vec2 s,vec2 o){ return vec3(texture2D(inti,s+o*1.25).r,texture2D(inti,s+o).g,texture2D(inti,s+o*.75).b); }
        void main(){
          vec2 q=l.xy/uk, u=q+.5; float muka=smoothstep(.6,.95,abs(nl.z));
          vec2 e=abs(l.xy)-uk*.5+.13; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.13, tepi=exp(d*17.);
          vec2 gel=vec2(sin(u.y*9.+u.x*4.+t*.35),cos(u.x*8.-u.y*5.+t*.3));
          vec2 s=gl_FragCoord.xy/layar, o=gel*.009+q*(.02+tepi*.09);
          vec3 r=(lihat(s,o)*2.+lihat(s+vec2(.007,.004),o)+lihat(s-vec2(.007,-.005),o)+lihat(s+vec2(-.003,.009),o)+lihat(s-vec2(.002,.009),o))/6.;
          r=r/(r+.8)*1.35;
          if(nl.z<0.) u.x=1.-u.x;
          vec2 c=(u-.5)*vec2(.9,.9*uk.y/uk.x*1.7778)+.5+vec2(sudut*.06,0.);
          float x=smoothstep(0.,1.,clamp(m*1.7-.35-gel.x*.18-gel.y*.18,0.,1.));
          vec3 g=mix(texture2D(a,c+gel*x*.03).rgb,texture2D(b,c+gel*(1.-x)*.03).rgb,x);
          g=warnai(g,asli); float tg=dot(g,vec3(.3,.6,.1)); g=mix(vec3(tg),g,1.12)*mix(vec3(.6-.45*tg),vec3(.3,.47,.8)*(1.-.55*tg),1.-asli);
          vec3 N=normalize(n),V=normalize(v); float f=pow(1.-abs(dot(N,V)),2.5);
          vec3 h=g*terang*(nl.z<0.?.45:1.)+r*(.62-.4*tg)*terang;
          h+=warna*(tepi*.34+f*.3)*terang; h=mix(warna*.42*terang+r*.7+f*.35,h,muka);
          h+=vec3(1.)*pow(max(dot(reflect(-V,N),normalize(vec3(-.4,.75,.55))),0.),34.)*.22*terang;
          gl_FragColor=vec4(h,alfa*smoothstep(2.,4.2,length(v)));
          #include <colorspace_fragment>
        }` }));
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 676; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '500 142px Onest, system-ui, sans-serif'; k.judul.split(' ').forEach((x, j) => g.fillText(x, 512, 266 + j * 144));
    const judul = new T.Mesh(new T.PlaneGeometry(LEBAR * 2, TINGGI, 48, 1), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { teks: { value: tekstur(cv) }, jejak: { value: 0 }, geser: { value: 0 }, alfa: { value: 0 }, warna: { value: new T.Color(WARNA[i]) } },
      vertexShader: 'uniform float jejak; varying vec2 u; void main(){ u=vec2((uv.x-.5)*2.+.5,uv.y); vec3 p=position; p.z-=p.x*p.x*.13*abs(jejak); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `uniform sampler2D teks; uniform float jejak,geser,alfa; uniform vec3 warna; varying vec2 u;
        float ambil(float x){ return x<0.||x>1.?0.:texture2D(teks,vec2(x,u.y)).a; }
        void main(){ vec3 c=vec3(0.); float o=0.; for(int i=0;i<11;i++){ float k=float(i)/10., w=i==0?1.-abs(jejak)*.35:abs(jejak)*pow(1.-k,1.15)*.72; float x=u.x-geser-jejak*k*.5, s=ambil(x)*w; vec3 h=mix(vec3(1.),warna,k*.8); c=max(c,h*s); o=max(o,s); }
          if(o<.004) discard; gl_FragColor=vec4(c/max(o,.001),o*alfa);
          #include <colorspace_fragment>
        }` }));
    judul.position.z = .2; judul.renderOrder = 3; m.add(judul); m.visible = false; m.userData = { i, karya: i, v: 0, kaca: true, peta, judul, sorot: 1, tampil: 0 }; S.add(m); return m;
  });

  let ada = 0;
  return {
    kaca, LEBAR,
    ukur(w, h, d) { layar.set(Math.round(w * d), Math.round(h * d)); const s = ponsel ? .4 : .5; sasaran.setSize(Math.max(2, Math.round(layar.x * s)), Math.max(2, Math.round(layar.y * s))); butir.material.uniforms.px.value = h * d * 1.15; },
    pose(i, u, o) { const j = i - u, a = j * SUDUT; o.p.set(Math.sin(a) * RADIUS, YS - j * TURUN, Math.cos(a) * RADIUS); o.q.setFromAxisAngle(SUMBU, a); o.s = LEBAR; },
    dalam(k, v, u, o) { o.p.set(0, YS - (k - u) * TURUN + (v - 2) * .5, 0); o.q.setFromAxisAngle(SUMBU, v * 2 + k); o.s = .35; },
    perbarui(w, u, waktu, sorot) {
      ada = w; const tampil = w > .002; grup.visible = latar.visible = tampil; if (!tampil) { kaca.forEach(m => { m.visible = false; }); return; }
      const g = smoothstep(w, .1, 1); grup.position.y = YS + u * TURUN; grup.rotation.y = -u * SUDUT * .8 + waktu * .035; grup.scale.set(g, 1, g); latar.material.uniforms.w.value = g;
      butir.material.uniforms.t.value = waktu; butir.material.uniforms.w.value = smoothstep(w, .45, 1);
      for (const m of kaca) {
        const d = m.userData, j = d.i - u, a = j * SUDUT, U = m.material.uniforms, J = d.judul.material.uniforms, dekat = Math.exp(-j * j * 1.5);
        const al = d.tampil * (1 - smoothstep(Math.abs(j), 2.1, 2.9)); m.visible = al > .005; if (!m.visible) continue;
        d.sorot += ((sorot === m ? 1.22 : 1) - d.sorot) * .1;
        const w4 = waktu / 4.2 + d.i * .37, s = Math.floor(w4) % 4, f = waktu === 1 ? 0 : smoothstep(w4 % 1, .62, 1); U.a.value = d.peta[waktu === 1 ? 0 : s]; U.b.value = d.peta[(s + 1) % 4]; U.m.value = f;
        U.t.value = waktu; U.alfa.value = al; U.sudut.value = clamp(a, -1.6, 1.6); U.asli.value += ((sorot === m ? 1 : 0) - U.asli.value) * .14; U.terang.value = (.42 + .62 * dekat) * d.sorot;
        const x = clamp(a / 1.25, -1, 1), jj = Math.sign(x) * smoothstep(Math.abs(x), .06, .72); J.jejak.value = jj; J.geser.value = x * .2 * Math.abs(x) ** .5; J.alfa.value = al * (1 - smoothstep(Math.abs(a), 1.0, 1.75)); d.judul.visible = J.alfa.value > .01;
      }
    },
    pantulkan(K) { if (ada < .3) return; const l = K.layers.mask, au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; K.layers.set(1); R.setRenderTarget(sasaran); R.render(S, K); R.setRenderTarget(null); K.layers.mask = l; R.shadowMap.autoUpdate = au; },
  };
}
const SUMBU = new T.Vector3(0, 1, 0);
