// Satu tema untuk seluruh halaman: malam kobalt. Semua warna adegan 3D diambil dari sini.
import * as T from 'three';

export const TEMA = {
  dasar: '#050a1f', kobalt: '#2f5bff', langit: '#5f8bff', es: '#a9c6ff', putih: '#eef3ff', nila: '#16236b',
  hangat: '#ff8a66', // hanya untuk tanda bahaya: paket serangan yang ditangkis perisai
};

export const KABUT = `
  float acak(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
  float kabut(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(acak(i),acak(i+vec2(1.,0.)),f.x),mix(acak(i+vec2(0.,1.)),acak(i+vec2(1.,1.)),f.x),f.y); }`;

// Gambar karya diwarnai ke tangga warna kobalt. asli = 1 mengembalikan warna aslinya, misalnya saat disorot.
export const WARNAI = `
  vec3 warnai(vec3 c,float asli){ float l=pow(dot(c,vec3(.3,.59,.11)),.62);
    vec3 r=mix(vec3(.011,.04,.27),vec3(.02,.085,.62),smoothstep(0.,.42,l)); r=mix(r,vec3(.11,.34,1.),smoothstep(.36,.68,l)); r=mix(r,vec3(.4,.64,1.),smoothstep(.66,.86,l)); r=mix(r,vec3(.74,.85,1.),smoothstep(.84,.99,l));
    return mix(r,c,asli); }`;

export function buatLangit(S) { // kabut yang sama dengan lantai pembuka, melingkupi semua bagian
  const m = new T.Mesh(new T.SphereGeometry(18, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { t: { value: 0 }, warna: { value: new T.Color(TEMA.kobalt) } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t; uniform vec3 warna; ${KABUT}
      void main(){ vec3 n=normalize(d); float e=n.y, s=atan(n.x,n.z)+e*1.5-t*.012; vec2 q=vec2(cos(s),sin(s))*(2.4+e*.5);
        float k=(kabut(q*1.7+vec2(e*1.3,t*.02))*.55+kabut(q*5.+vec2(-t*.025,e*2.4))*.45)*1.12;
        float pita=.45+.55*exp(-e*e*5.);
        vec3 c=vec3(.0021,.0032,.0085)+warna*pita*(.02+.24*k*k*k)+vec3(.05,.3,.62)*pita*pow(k,4.)*.3;
        gl_FragColor=vec4(c+(acak(gl_FragCoord.xy)-.5)*.002,1.);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -10; m.frustumCulled = false; m.layers.enable(1); S.add(m); return m;
}
