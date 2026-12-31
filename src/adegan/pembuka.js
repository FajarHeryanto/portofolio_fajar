// Kehidupan di sekitar cincin: butiran yang tersedot ke orbit dan komet di sela barisan panel.
import * as T from 'three';

export function buatSuasana(S, { ponsel, RC, celah }) {
  // butiran berputar masuk dari tepi, lalu naik di bibir cincin
  const n = ponsel ? 700 : 2200, a = new Float32Array(n * 4), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([(i * .61803) % 1, (i * .75488) % 1, (i * .56984) % 1, (i * .32471) % 1], i * 4);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 4));
  const butir = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, w: { value: 0 }, px: { value: 1 }, rc: { value: RC } },
    vertexShader: `attribute vec4 a; uniform float t,px,rc; varying float o; varying vec3 c;
      void main(){ float l=fract(a.x+t*(.022+.03*a.y)), r=mix(rc*3.4,rc*.74,pow(l,.72)), th=a.z*6.2832+l*(3.2+a.y*2.2)+t*.04;
        float y=.15+a.w*.9+smoothstep(.82,1.,l)*2.6+sin(t*.8+a.x*40.)*.12;
        vec4 m=modelViewMatrix*vec4(sin(th)*r,y,cos(th)*r,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*(.02+.05*a.y*a.y*a.y)/-m.z*(.8+.4*sin(t*2.+a.w*30.));
        o=smoothstep(0.,.12,l)*(1.-smoothstep(.88,1.,l)); c=mix(vec3(.2,.38,1.),vec3(.7,.86,1.),a.y); }`,
    fragmentShader: 'uniform float w; varying float o; varying vec3 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*1.4,o*w*smoothstep(.5,.05,d));\n#include <colorspace_fragment>\n}' }));
  butir.frustumCulled = false; S.add(butir);

  // komet berekor di sela barisan
  const komet = celah.map((y, i) => {
    const m = new T.Mesh(new T.CylinderGeometry(RC, RC, .085, 220, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, w: { value: 0 }, arah: { value: i % 2 ? -1 : 1 }, i: { value: i }, c: { value: new T.Color(['#a9c6ff', '#5f8bff', '#7f9dff', '#eef3ff'][i % 4]) } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float t,w,arah,i; uniform vec3 c;
        void main(){ float o=0., k=0.; for(int j=0;j<2;j++){ float d=fract((u.x*arah-t*(.075+.014*i))*-1.+float(j)*.5+i*.23); float e=exp(-d*11.)*smoothstep(0.,.004,d); o+=e; k+=exp(-d*130.)*smoothstep(0.,.004,d); }
          float b=1.-abs(u.y-.5)*2.; gl_FragColor=vec4(c*o+vec3(k*1.6),(o+k)*w*smoothstep(0.,.7,b));
          #include <colorspace_fragment>
        }` }));
    m.position.y = y; m.frustumCulled = false; S.add(m); return m;
  });
  return {
    ukur(h, d) { butir.material.uniforms.px.value = h * d * 1.1; },
    perbarui(w, wc, waktu) {
      butir.visible = w > .01; butir.material.uniforms.t.value = waktu; butir.material.uniforms.w.value = w;
      komet.forEach(m => { m.visible = wc > .01; m.material.uniforms.t.value = waktu; m.material.uniforms.w.value = wc; });
    },
  };
}
