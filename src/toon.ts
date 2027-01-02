// The look of the game: one cel shading material for everything, ink outlines, the smoke and fire particles, and the few
// numbers all materials share (TIME for skins, HEAT, TORCH in Horror, GORE for blood).
//
// Used by assets, world, fx, maps and more, on every screen. Shared uniforms: TIME is set by main.ts every step, HEAT by
// the weapons, TORCH by horror, GORE by fx.ts.
// Careful:
// - Every skin is a shader program of its own (codeOf). customProgramCacheKey must stay in step with what differs in the
//   code, or a material gets the program of another.
// - Blood and torch cost nothing while their numbers are 0: whoever raises them must lower them when the match ends.
import * as THREE from 'three';
import { PATTERNS } from './skins/index.ts';
import type { Skin } from './types/core.ts';
const ALL = PATTERNS as Skin[];
// one cel material for everything: vertex colour + aM(gloss, skinnable, unlit); skins are animated in the shader
// Each skin is a program of its own with only its own code in it, so 50 skins cost no more than the ones being worn.
// js/skins/README.md lists what a skin's code can use. #rrggbb in it becomes a colour
const HELP = `#define INKC #1c1230
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float ms(float a){return sin(a)*.5+.5;}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec4 vor(vec2 p,float t){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;vec2 id=n;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=h2(n+g);o=.5+.4*sin(t+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}return vec4(a,b-a,id);}
`,
  MORE = `float cut(float d){float w=max(fwidth(d),.0005);return 1.-smoothstep(-w,w,d);}
vec2 side(vec3 p,vec3 o){o=abs(o);return o.y>o.x&&o.y>o.z?p.zx:o.x>=o.z?p.zy:p.xy;}
vec3 inked(vec3 c,float d,float w){return mix(c,INKC,cut(abs(d)-w*.5));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float box(vec2 p,vec2 h,float r){p=abs(p)-h+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
`;
const paint = (s) =>
  s.replace(/#[0-9a-f]{6}\b/gi, (c) => {
    const k = new THREE.Color(c);
    return `vec3(${[k.r, k.g, k.b].map((v) => v.toFixed(4))})`;
  });
// a fur pattern leaves the clothes alone: they take its four plain colours, by how tools/bodies.js marked them (.1 to .4)
const worn = (w) =>
  w
    ? paint(`else if(vM.y>.05&&vM.y<.45)diffuseColor.rgb=vM.y<.15?${w[0]}:vM.y<.25?${w[1]}:vM.y<.35?${w[2]}:${w[3]};`)
    : '';
const CODE = [],
  codeOf = (s) =>
    CODE[s] ||
    (CODE[s] = (() => {
      const d = ALL[s],
        k = d.color + (d.help || '') + (d.metal || '');
      return {
        wear: worn(d.wear),
        relief: /\brelief\b/.test(k),
        see: /\bsee\b/.test(k),
        shine: /\bshine\b/.test(k),
        frag: paint(
          HELP +
            (d.own ? '' : MORE) +
            `float relief=0.,shine=-1.,see=1.;\n${d.help || ''}\nvec4 skinC(vec3 p,vec3 no,vec3 base,float t,float heat,vec2 sc,float hi,float rim){vec2 q=vec2(p.z,p.y+p.x*.35);${d.own ? '' : 'vec2 u=side(p,no);'}${d.color}}\nvec3 metalC(vec3 p,vec3 base,float t){return ${d.metal || 'base'};}\n`,
        ),
        // what a skin moves: the baked weight on the guns sculpted for it, the painted parts on all others
        vert: d.move
          ? `float ms(float a){return sin(a)*.5+.5;}\nfloat h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nvec3 mv(vec3 p,vec3 n,vec4 m,float t){float w=m.${d.own ? 'w' : 'y'};if(w<=0.)return p;${d.move}return p;}\n`
          : '',
      };
    })());
const RAMP = (() => {
  const t = new THREE.DataTexture(
    new Uint8Array([118, 118, 118, 255, 172, 172, 172, 255, 255, 255, 255, 255, 255, 255, 255, 255]),
    4,
    1,
  );
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();
// the torch in Horror: how bright, 0 everywhere else. Seen from the camera: a round spot ahead and a little warmth close by. One number, no light
const TORCH = { value: 0 },
  TORCHED =
    'if(uTorch>0.){float tz=vViewPosition.z,tr=length(vViewPosition.xy+vec2(-.25,.1))/max(.1,tz),td=length(vViewPosition);outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.6)*uTorch*smoothstep(.3,1.4,tz)*((smoothstep(.62,.5,tr)*.45+smoothstep(.34,.26,tr)*.5)*smoothstep(21.,3.,td)+.3*smoothstep(7.,1.,td));}';
const torchlit = (s) => {
  s.uniforms.uTorch = TORCH;
  s.fragmentShader =
    'uniform float uTorch;\n' +
    s.fragmentShader.replace('#include <opaque_fragment>', TORCHED + '\n#include <opaque_fragment>');
};
// blood on whoever got some (js/fx.js): up to six places, seen from the camera, with how much. uMine is for what I hold, close to the camera.
// uGoreN is 0 with the switch off and outside the match, then it costs nothing
const GORE = {
  n: { value: 0 },
  at: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
  mine: { value: 0 },
};
const GORED = `uniform int uGoreN;uniform vec4 uGore[6];uniform float uMine;
float gh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float gore(vec3 p,float a){float d=1.;p+=.03*sin(p.yzx*23.)+.012*sin(p.zxy*61.);
 for(int i=0;i<2;i++){float s=i==0?3.1:8.3;vec3 q=p*s+float(i)*7.7,c=floor(q),f=q-c;float r=.2+.25*gh(c+3.1);
  if(gh(c)<a)d=min(d,(length((f-.5-(vec3(gh(c+5.),gh(c+9.),gh(c+2.))-.5)*(1.-2.*r))*vec3(1.,f.y<.5?.62:1.,1.))-r)/s);}
 return 1.-smoothstep(-.004,.004,d);}
`,
  SMEAR = `if(uGoreN>0){float ga=length(vViewPosition)<1.9?uMine:0.;for(int i=0;i<uGoreN;i++){vec3 gd=vViewPosition+uGore[i].xyz;if(dot(gd,gd)<2.9)ga=max(ga,uGore[i].w);}
 if(ga>.02){float gm=gore(vP,ga);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.006,.022),gm);glo=max(glo,gm);sk.a*=1.-gm;}}`;
const TIME = { value: 0 },
  HEAT = { value: 0 },
  plain = (s) => (ALL[s]?.color ? s : 0);
// the cel material. skin = number in SKINS, op = see through, live = own uL of a skin that changes in a match
function toon(o: { op?: number; skin?: number; live?: THREE.Vector4 } = {}) {
  const m = new THREE.MeshToonMaterial({
      vertexColors: true,
      gradientMap: RAMP,
      transparent: !!o.op,
      opacity: o.op ?? 1,
    }),
    S = plain(o.skin),
    K = S ? codeOf(S) : null;
  if (K?.see) {
    m.transparent = true;
  }
  if (S) {
    m.defines = { SKIN: S };
  }
  const u: Record<string, { value: any }> = (m.userData.u = {
    uF: { value: 0 },
    uC: { value: new THREE.Color('#fff') },
    uT: TIME,
    uH: HEAT,
    uTorch: TORCH,
    uGoreN: GORE.n,
    uGore: GORE.at,
    uMine: GORE.mine,
  });
  if (S && ALL[S].idle) {
    u.uL = { value: o.live || new THREE.Vector4(...ALL[S].idle) };
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'attribute vec4 aM;varying vec4 vM;varying vec3 vP,vO;uniform float uT;\n' +
      (K ? K.vert : '') +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvM=aM;vP=position;' +
            (K ? 'vO=normal;' : '') +
            (K?.vert ? 'transformed=mv(position,normal,aM,uT);' : ''),
        )
        // baked meshes carry an alpha channel, and their colours are stored as square roots
        .replace(
          '#include <color_vertex>',
          '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\nvColor.rgb*=color.rgb;\n#endif',
        );
    s.fragmentShader =
      GORED +
      'varying vec4 vM;varying vec3 vP,vO;uniform float uF,uT,uH,uTorch;uniform vec3 uC;\n' +
      (K ? K.frag : '') +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nvec4 sk=vec4(0.);float glo=vM.x;\n' +
            (K
              ? 'if(vM.y>.5){sk=skinC(vP,normalize(vO),diffuseColor.rgb,uT,vM.y<.8?9.:uH,vViewPosition.xy/max(.1,vViewPosition.z),vColor.a,1.-abs(dot(normalize(vNormal),normalize(vViewPosition))));diffuseColor.rgb=sk.rgb;' +
                (K.shine ? 'if(shine>=0.)glo=shine;' : '') +
                '}' +
                K.wear +
                'else if(vM.x>.8&&vM.z<.5)diffuseColor.rgb=metalC(vP,diffuseColor.rgb,uT);' +
                (K.see ? 'diffuseColor.a=see;' : '')
              : ''),
        )
        // a height in metres becomes real light and shadow
        .replace('#include <alphamap_fragment>', SMEAR)
        .replace(
          '#include <normal_fragment_maps>',
          K?.relief
            ? '#include <normal_fragment_maps>\nif(vM.y>.5){vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition),A=cross(Y,normal),B=cross(normal,X);float D=dot(X,A),k=length(X)/max(1e-6,length(dFdx(vP)));vec3 e=sign(D)*(dFdx(relief)*A+dFdy(relief)*B)*k/max(1e-9,abs(D));normal=normalize(normal+e*min(1.,1.6/max(1e-4,length(e))));}'
            : '#include <normal_fragment_maps>',
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 vd=normalize(vViewPosition);float ndv=dot(normal,vd);
 float rim=smoothstep(.66,.7,1.-ndv)*smoothstep(-.1,.25,normal.y);outgoingLight+=diffuseColor.rgb*rim*.55+vec3(rim*.06);
 float sp=max(dot(normal,normalize(vd+normalize(vec3(-.35,.8,.45)))),0.);outgoingLight+=vec3(1.)*smoothstep(.965,.972,sp)*glo*.75+vec3(1.)*smoothstep(.86,.875,sp)*glo*.14;
 ${TORCHED}
 outgoingLight=mix(outgoingLight,diffuseColor.rgb,max(vM.z,sk.a));outgoingLight=mix(outgoingLight,uC,uF);\n#include <opaque_fragment>`,
        );
  };
  m.customProgramCacheKey = () => 'toon' + !!o.op;
  return m;
}
// an outline lies a little behind its own shape, or it shows through wherever the shape is thin, folded or has small parts.
// Only the depth moves: at the rim, with nothing behind, it is as wide as ever
const BACK = 0.06,
  setBack = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\nvec4 bk=projectionMatrix*(mvPosition-vec4(0.,0.,${BACK},0.));gl_Position.z=bk.z/bk.w*gl_Position.w;`,
    );
  };
// the outline moves along with what it outlines, and a few skins give it a colour
const inkMat = (w, skin?) => {
  const S = plain(skin),
    V = S ? codeOf(S).vert : '',
    m = new THREE.MeshBasicMaterial({ color: ALL[S].line || '#1c1230', side: 1 });
  if (S && codeOf(S).see) {
    Object.assign(m, { transparent: true, opacity: 0.8 });
  }
  if (V) {
    m.defines = { SKIN: S };
  }
  const u = (m.userData.u = { uW: { value: w }, uT: TIME });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'attribute vec4 aM;uniform float uT,uW;\n' +
      V +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `\nvec3 transformed=${V ? 'mv(position,normal,aM,uT)' : 'vec3(position)'};\ntransformed+=normal*uW;`,
      );
    setBack(s);
  };
  m.customProgramCacheKey = () => 'ink';
  return m;
};
// cartoon smoke and fire: lumpy puffs with flat colour bands. Each band is drawn for every puff before the next, so puffs merge into one bold shape.
const FXTEX = (() => {
  const N = 256,
    A = N * 2,
    d = new Uint8Array(A * A * 4);
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const G = Float32Array.from({ length: 4096 }, r);
  const vn = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const q = (a, b) => G[(a & 63) + (b & 63) * 64];
    return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v;
  };
  for (let t = 0; t < 4; t++) {
    const n = 5 + (t % 3),
      o = r() * 6.28,
      L = [[0, 0, 0.5]];
    for (let i = 0; i < n; i++) {
      const a = o + (i / n) * 6.28 + (r() - 0.5) * 0.45,
        R = 0.24 + r() * 0.17,
        c = 0.9 - R - r() * 0.1;
      L.push([Math.cos(a) * c, Math.sin(a) * c, R]);
    }
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const u = (x / N) * 2 - 1,
          v = (y / N) * 2 - 1;
        let m = 9,
          g = 0;
        for (const l of L) {
          const e = Math.hypot(u - l[0], v - l[1]) - l[2];
          if (e < m) {
            m = e;
            g = ((v - l[1]) * 0.85 - (u - l[0]) * 0.5) / l[2];
          }
        }
        const i = ((t & 1) * N + x + ((t >> 1) * N + y) * A) * 4;
        d[i] = Math.max(0, Math.min(255, 128 - m * 240));
        d[i + 1] = Math.max(0, Math.min(255, 128 + (g * 0.5 + (v * 0.85 - u * 0.5) * 0.75) * 100));
        d[i + 2] = Math.max(
          0,
          Math.min(
            255,
            (vn((x / N) * 5 + t * 9, (y / N) * 5) * 0.7 + vn((x / N) * 11 + t * 9, (y / N) * 11 + 20) * 0.3 - 0.18) *
              1.55 *
              255,
          ),
        );
        d[i + 3] = 255;
      }
    }
  }
  const T_ = new THREE.DataTexture(d, A, A);
  T_.minFilter = THREE.LinearFilter;
  T_.magFilter = THREE.LinearFilter;
  T_.needsUpdate = true;
  return T_;
})();
// n particles drawn as puffs. write(list, camera) every frame, m is the group to add to the scene
function FX(n) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (
    [
      ['iA', 4],
      ['iB', 4],
      ['iC', 4],
      ['iD', 4],
    ] as [string, number][]
  ).map(([k, z]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * z), z);
    a.setUsage(35048);
    g.setAttribute(k, a);
    return a;
  });
  const M = new THREE.Group();
  for (let p = 0; p < 4; p++) {
    const m = new THREE.ShaderMaterial({
      defines: { PASS: p },
      uniforms: { t: { value: FXTEX } },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iA,iB,iC,iD;varying vec2 U;varying vec4 B,D,C;varying float Z;void main(){vec4 m=modelViewMatrix*vec4(iA.xyz,1.);m.xyz*=max(.3,1.-iA.w*.45/max(.01,length(m.xyz)));float c=cos(iB.x),s=sin(iB.x);m.xy+=mat2(c,s,-s,c)*position.xy*iA.w;float q=mod(iB.z,4.);U=(position.xy*.49+.5+vec2(mod(floor(q),2.),floor(q/2.)))*.5;B=iB;C=iC;D=iD;Z=-m.z;gl_Position=projectionMatrix*m;
 if(PASS>1&&iB.w*(1.2-iB.y*1.7)<.15||PASS==0&&iC.w<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `uniform sampler2D t;varying vec2 U;varying vec4 B,D,C;varying float Z;float st(float e,float x){float w=max(fwidth(x),.004);return smoothstep(e-w,e+w,x);}void main(){vec3 k=texture2D(t,U).rgb;float r=(k.r-.502)*1.0625,age=B.y;
 float hole=1.-st(k.b,clamp((age-.42)*1.9,0.,1.)*1.05-.02);float h=B.w*(1.2-age*1.7)+(k.b-.5)*.35;float near=smoothstep(.5,2.6,Z);float a;vec3 c;
 #if PASS==0
 a=st(0.,r)*hole*C.w*(1.-smoothstep(.45,.75,age));c=mix(D.rgb*.42,vec3(.36,.05,.09),step(.4,B.w));
 #elif PASS==1
 a=st(.045*C.w,r)*hole*D.a*(1.-smoothstep(.55,1.,age)*.85);c=mix(mix(D.rgb,C.rgb,.25),C.rgb,st(.34,k.g));c=mix(c,vec3(1.,.27,.07),st(.3,h));
 #elif PASS==2
 a=st(.13+max(0.,1.-h)*.34,r)*st(.3,h)*hole;c=vec3(1.,.62,.08);
 #else
 a=st(.27+max(0.,1.1-h)*.42,r)*st(.45,h)*hole;c=vec3(1.,.94,.55);
 #endif
 a*=near;if(a<.004)discard;gl_FragColor=vec4(c*a,a);}`,
    });
    const q = new THREE.Mesh(g, m);
    q.frustumCulled = false;
    q.renderOrder = 5 + p;
    M.add(q);
  }
  const col: Record<string, any> = {};
  const rgb = (c) =>
    col[c] ||
    (col[c] = (() => {
      const q = new THREE.Color(c).convertLinearToSRGB();
      return [q.r, q.g, q.b];
    })());
  return {
    m: M,
    write(L, cam) {
      const p = cam.position;
      for (const o of L) {
        o._d = (o.p.x - p.x) ** 2 + (o.p.y - p.y) ** 2 + (o.p.z - p.z) ** 2;
      }
      L.sort((a, b) => b._d - a._d);
      const k = Math.min(n, L.length),
        [A, B, C, D] = at.map((a) => a.array);
      for (let i = 0; i < k; i++) {
        const o = L[i],
          l = rgb(o.cl || '#b9aebc'),
          d = rgb(o.cd || '#4a3f55');
        A.set([o.p.x, o.p.y, o.p.z, o.sz], i * 4);
        B.set([o.rot || 0, o.age || 0, o.seed || 0, o.heat || 0], i * 4);
        C.set([l[0], l[1], l[2], o.ink ?? 1], i * 4);
        D.set([d[0], d[1], d[2], o.op ?? 0.85], i * 4);
      }
      g.instanceCount = k;
      at.forEach((a) => (a.needsUpdate = true));
    },
  };
}

export { RAMP, TIME, HEAT, TORCH, GORE, torchlit, toon, inkMat, setBack, FXTEX, FX };
