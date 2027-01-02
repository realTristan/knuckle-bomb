// The name tags and health bars of everybody: names are painted once on one canvas, and one shader draws all of them.
// draw.ts puts one every frame, body.ts frees the place when a monke is dropped.
// Careful: names come from strangers. take() strips control characters and cuts them at 16; only canvas text, no HTML.
import * as THREE from 'three';
import { PAL, clamp } from '../core.ts';
import { STYLES } from '../names.ts';
import { MAX_TAG, G } from './common.ts';

export let tags;
export const startTags = () => {
  tags = makeTags();
};
// ---------- name tags: one picture, one draw call for everybody ----------
const LOOKS = [...STYLES, ...['#5aa8ff', '#ffa043'].map((c) => ['', 0, 1, c, c, c])];
// the last two are the teams
function makeTags() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d'),
    W = 256,
    H = 64,
    used = new Array(MAX_TAG).fill(null);
  cv.width = 1024;
  cv.height = 2048;
  c.scale(2, 2);
  const tex = new THREE.CanvasTexture(cv),
    g = new THREE.InstancedBufferGeometry();
  tex.premultiplyAlpha = true;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const many = () =>
    new THREE.InstancedBufferAttribute(new Float32Array(MAX_TAG * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iP = many(),
    iH = many();
  g.setAttribute('iP', iP);
  g.setAttribute('iH', iH);
  const raw = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: tex },
      k: { value: 1 },
      t: { value: 0 },
      uH: { value: ['#35c46a', '#ffcc1f', '#f2334d'].map(raw) },
      cb: { value: 0 },
      uC: {
        value: LOOKS.flatMap((s) =>
          s.slice(3).map((c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)),
        ),
      },
      uK: { value: LOOKS.map((s) => s[2]) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // iP = place and slot, iH = health, lagging health, fade. and how the name is painted. From the bottom:
    // the bar .435, the name 1.015, the title .6. In the picture a name is white and a title green
    vertexShader: `attribute vec4 iP, iH; uniform float k; uniform vec3 uC[${LOOKS.length * 3}]; uniform float uK[${LOOKS.length}]; varying vec2 U, L; varying vec3 B; varying vec3 C0, C1, C2; varying float K;
      void main() {
        vec4 m = viewMatrix * vec4(iP.xyz, 1.);
        m.xy += vec2(position.x * 3.2, position.y * 2.05) * clamp(-m.z, 5., 34.) * k;
        L = vec2(position.x, position.y * 2.05); B = iH.xyz;
        int s = int(iH.w + .5); K = uK[s]; C0 = uC[s * 3]; C1 = uC[s * 3 + 1]; C2 = uC[s * 3 + 2];
        float c = mod(iP.w, 2.), r = floor(iP.w / 2.);
        U = vec2((position.x * .5 + .5 + c) * .5, 1. - (r + 1. - (L.y - .435) / 1.615) * ${(H / 1024).toFixed(6)});
        gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float t, cb; uniform vec3 uH[3]; varying vec2 U, L; varying vec3 B, C0, C1, C2; varying float K;
      vec3 three(float x) { x = fract(x) * 3.; return x < 1. ? mix(C0, C1, x) : x < 2. ? mix(C1, C2, x - 1.) : mix(C2, C0, x - 2.); }
      vec3 nick() {
        float x = L.x * 1.6, y = clamp((L.y - .62) / .6, 0., 1.);
        if (K < 1.5) return y > .5 ? mix(C1, C0, y * 2. - 1.) : mix(C2, C1, y * 2.);
        if (K < 2.5) return three(x * .45 - t * .25);
        if (K < 3.5) return mix(C0, C1, .5 + .5 * sin(t * 3.));
        if (K < 4.5) return mix(mix(C0, C1, y), C2, 1. - smoothstep(.05, .22, abs(mod(x + y * .3 - t * 1.3, 4.) - 2.)));
        if (K < 5.5) { float s = abs(fract((x + y * .35) * 2.2 - t * .6) - .5), w = fwidth(s) + .01; return mix(C0, C1, smoothstep(.25 - w, .25 + w, s)); }
        if (K < 6.5) return .62 + .38 * cos(6.283 * (x * .3 - t * .25 + vec3(0., .33, .67)));
        // the ten of the prestiges
        float shine = 1. - smoothstep(.04, .2, abs(mod(x + y * .35 - t * 1.6, 3.) - 1.5));
        vec2 g = vec2(x * 3.2 + y, y * 2.2 - t * 1.4); vec2 f = fract(g) - .5; float h = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 437.5);
        float dot1 = (1. - smoothstep(.1, .22, length(f))) * step(.55, h);
        if (K < 7.5) return mix(y > .5 ? mix(C1, C0, y * 2. - 1.) : mix(C2, C1, y * 2.), vec3(1.), dot1 * .85);
        if (K < 8.5) return mix(three(x * .7 + y * .3 - t * .8), vec3(1.), shine);
        float tw = dot1 * (.5 + .5 * sin(t * 9. + h * 40.));
        if (K < 9.5) return mix(three(x * .5 - t * .35), vec3(1.), tw);
        return mix(three(x * .8 - t * .6), vec3(1.), max(shine, tw));
      }
      void main() {
        vec4 c;
        vec4 m = texture2D(map, U);
        vec2 q = abs(vec2(L.x * 3.2, L.y - .2175)) - vec2(1.05, 0.);
        float d = length(max(q, 0.)), w = fwidth(d) + .001;
        float mk = clamp(m.b - m.r, 0., 1.);
        if (L.y > .435) c = vec4(vec3(.11, .07, .19) * max(0., m.a - m.g - mk) + nick() * m.r + vec3(1., .8, .12) * max(0., m.g - m.r) + vec3(.94, .14, .18) * mk, m.a); else {
          float a = 1. - smoothstep(.18, .18 + w, d), i = 1. - smoothstep(.1, .1 + w, d), x = (L.x * 3.2 + 1.15) / 2.3;
          // colour blind: low health is striped too, not only another colour
          vec3 f = x < B.x ? (B.x > .5 ? uH[0] : B.x > .25 ? uH[1] : uH[2] * (cb > .5 && fract((L.x * 3.2 + L.y) * 4.) > .6 ? .4 : 1.)) : x < B.y ? vec3(1.) : vec3(.3, .24, .42);
          c = vec4(mix(vec3(.11, .07, .19), f, i) * a, a);
        }
        c *= B.z;
        if (c.a < .01) discard;
        gl_FragColor = c;
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  G.scene.add(mesh);
  // the colours of comfort.js: health, and the two team names
  G.on('colours', () => {
    const u = mat.uniforms;
    u.cb.value = PAL.blind ? 1 : 0;
    PAL.health?.forEach((c, i) => u.uH.value[i].copy(raw(c)));
    const teams = PAL.blind ? PAL.team : ['#5aa8ff', '#ffa043'];
    teams.forEach((c, t) => {
      for (let i = 0; i < 3; i++) {
        u.uC.value[(LOOKS.length - 2 + t) * 3 + i].copy(raw(t && i && PAL.blind ? '#ffffff' : c));
      }
    });
    // and the second team's names are striped, so colour is not the only sign
    u.uK.value[LOOKS.length - 1] = PAL.blind ? 5 : 1;
  });
  const draw = (i) => {
    const x = (i % 2) * W,
      y = (i >> 1) * H,
      [name, title, cre] = used[i];
    // a creator's play button stands left of the name, both together in the middle
    const MARK = 28,
      room = cre ? MARK + 6 : 0;
    let mid = W / 2;
    const line = (text, at, s, w, fill) => {
      do {
        c.font = `${s}px Bungee, Impact, sans-serif`;
      } while (c.measureText(text).width > W - 20 - (at > 20 ? room : 0) && --s > 10);
      c.lineWidth = w;
      c.strokeStyle = '#000';
      c.strokeText(text, x + mid, y + at);
      c.fillStyle = fill;
      c.fillText(text, x + mid, y + at);
    };
    c.clearRect(x, y, W, H);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    if (title) {
      line(title, 13, 16, 6, '#0f0');
    }
    mid = W / 2 + room / 2;
    line(name, 45, 27, 7, '#fff');
    if (cre) {
      // blue marks it for the shader, which paints it red; white takes the colour of the name
      const left = x + mid - c.measureText(name).width / 2 - room;
      c.beginPath();
      c.roundRect(left, y + 35, MARK, 20, 6);
      c.lineWidth = 7;
      c.stroke();
      c.fillStyle = '#00f';
      c.fill();
      c.beginPath();
      c.moveTo(left + 10, y + 39);
      c.lineTo(left + 21, y + 45);
      c.lineTo(left + 10, y + 51);
      c.fillStyle = '#fff';
      c.fill();
    }
    tex.needsUpdate = true;
  };
  // asked for by name: 'ready' can come before the font was ever wanted, and the names kept a strange one
  document.fonts?.load?.('27px Bungee').then(
    () => used.forEach((n, i) => n && draw(i)),
    () => {},
  );
  let n = 0;
  return {
    mesh,
    // plain text only, control characters removed
    take(name, title, slot, cre?) {
      if (slot < 0) {
        slot = used.indexOf(null);
      }
      if (slot < 0) {
        return -1;
      }
      used[slot] = [
        String(name ?? '')
          .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')
          .slice(0, 16) || ' ',
        title,
        cre,
      ];
      draw(slot);
      return slot;
    },
    free(i) {
      used[i] = null;
    },
    begin() {
      n = 0;
      mat.uniforms.t.value = (performance.now() / 1000) % 1000;
      mat.uniforms.k.value = ((0.05 * Math.tan((G.cam.fov * Math.PI) / 360)) / 0.9) * clamp(720 / G.H, 1, 1.5);
    },
    put(x, y, z, slot, hp, lag, a, style) {
      if (n >= MAX_TAG) {
        return;
      }
      iP.setXYZW(n, x, y, z, slot);
      iH.setXYZW(n++, hp, lag, a, style);
    },
    end() {
      g.instanceCount = n;
      mesh.visible = n > 0;
      iP.needsUpdate = iH.needsUpdate = true;
    },
  };
}
