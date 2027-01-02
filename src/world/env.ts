// What surrounds every map and is made once: sky, sea, clouds, lava, the fence at the edge, sun and sky light, the blob
// shadows and jump pad rings. makeEnv runs from world init, bake redraws the shadow picture (only the map casts into it,
// never players) and is asked for by setting st.shadowDirty. Looks only, every screen for itself.

import * as THREE from 'three';
import { G, V, rng } from '../core.ts';
import { TIME } from '../toon.ts';
import * as water from './water.ts';
import { U, INK } from './build.ts';
import { st } from './state.ts';

// ------------------------------------------------------------------ shared surroundings

function gradientSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: { a: U.top, b: U.low },
    vertexShader:
      'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p;}',
    fragmentShader: `uniform vec3 a,b;varying vec3 vD;void main(){float h=normalize(vD).y;
      gl_FragColor=vec4(mix(b,a,smoothstep(.0,.55,h)),1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  o.scale.setScalar(20); // past any near edge
  return o;
}
function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME, uL: U.land, low: U.low, hot: U.hot, dark: U.dark },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,hot,dark;uniform vec4 uL;uniform vec3 low;varying vec3 vW;
      float box(vec2 p){vec2 q=abs(p)-uL.xy+uL.z;return length(max(q,0.))+min(max(q.x,q.y),0.)-uL.z;}
      void main(){vec2 p=vW.xz;float d=box(p);float wob=sin(p.x*.35+uT*.7)*.5+sin(p.y*.42-uT*.6)*.5;
      vec3 c=mix(vec3(.02,.42,.78),vec3(.03,.62,.86),step(d+wob*1.6,22.));c=mix(c,vec3(.1,.8,.92),step(d+wob,11.));
      float f=d-4.-.45*sin(uT*.9)-wob*.35;float foam=step(abs(f),.38)+step(abs(f-2.6-.4*sin(uT*.6)),.14);
      float gl=step(.978,sin(p.x*.21+sin(p.y*.13+uT*.3)*2.)*sin(p.y*.5+uT*.5))*step(14.,d);
      c=mix(c,vec3(.95,1.,1.),clamp(foam+gl*.6,0.,1.));c=mix(c,vec3(.9,.16,.03),hot*.55);
      c=mix(c,low,smoothstep(70.,300.,length(p)));c=mix(c,mix(c*.14,low,smoothstep(4.,30.,length(vW-cameraPosition))),dark);
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(390, 48), m);
  o.rotation.x = -Math.PI / 2;
  o.position.y = -0.78;
  return o;
}
function clouds() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d'),
    r = rng(11);
  for (let q = 0; q < 2; q++) {
    const L = [];
    for (let i = 0; i < 15; i++) {
      const t = (i / 14) * 2 - 1,
        s = 30 + (1 - t * t) * 42 * (0.6 + r() * 0.6);
      L.push([q * 512 + 256 + t * 180, 168 - (1 - t * t) * 48 * r(), s]);
    }
    for (const [dy, k, fill] of [
      [0, 1, '#d3e0f5'],
      [-9, 0.93, '#ffffff'],
    ] as [number, number, string][]) {
      x.fillStyle = fill;
      for (const [a, b, s] of L) {
        x.beginPath();
        x.arc(a, b + dy, s * k, 0, 7);
        x.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const p = [],
    uv = [],
    ix = [],
    n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.3,
      d = 250,
      y = 22 + r() * 85,
      w = 34 + r() * 26,
      h = w * 0.5,
      s = p.length / 3,
      o = (i % 2) * 0.5;
    const tx = -Math.sin(a),
      tz = Math.cos(a),
      cx = Math.cos(a) * d,
      cz = Math.sin(a) * d;
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(cx + tx * w * u, y + h * 2 * v, cz + tz * w * u);
      uv.push(o + (u + 1) / 4, v);
    }
    ix.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  m.renderOrder = -5;
  m.frustumCulled = false;
  return m;
}
function lavaPlane() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: TIME },
    vertexShader:
      'varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT;varying vec2 vW;
      vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      void main(){vec2 p=vW*.2+vec2(sin(uT*.25+vW.y*.08),cos(uT*.2+vW.x*.07))*.35;vec2 n=floor(p),f=fract(p);float a=8.,b=8.;vec2 id=n;
      for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=.5+.42*sin(uT*.55+6.283*h2(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}
      float e=b-a,r=h2(id).x;vec3 c=vec3(1.,.14,.015);c=mix(c,vec3(.72,.05,.02),step(.34+.05*sin(uT*2.+r*6.),e)*step(.45,r));
      c=mix(c,vec3(1.,.36,.02),step(e,.17));c=mix(c,vec3(1.,.78,.1),step(e,.075));
      float q=fract(uT*.35+r);c=mix(c,vec3(1.,.72,.1),step(abs(a-q*.34),.03)*step(r,.4)*step(q,.9));
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.rotation.x = -Math.PI / 2;
  o.visible = false;
  return o;
}
// the edge of the arena only shows itself when you get close
function fence() {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: TIME, eye: { value: V() }, all: { value: 0 } },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,all;uniform vec3 eye;varying vec3 vW;void main(){float d=distance(vW,eye);float s=fract((vW.x+vW.z+vW.y)*.55-uT*.5);
      float a=smoothstep(5.5,.8,d)*(.1+.5*step(s,.4));a=max(a,all*smoothstep(24.,2.,vW.y)*(.1+.16*step(s,.4)));if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.3,.88,1.),vec3(1.),step(s,.08)),a);}`,
  });
  // no floor: the stripes would lie on the ground. Group 3 is the underside
  const g = new THREE.BoxGeometry(1, 1, 1),
    ix = [...g.index.array];
  ix.splice(g.groups[3].start, g.groups[3].count);
  g.setIndex(ix);
  g.clearGroups();
  const o = new THREE.Mesh(g, m);
  o.visible = false;
  o.renderOrder = 4;
  return o;
}
/** Made once by world init: everything around the maps, kept in st.env. */
export function makeEnv() {
  st.env = { root: new THREE.Group() };
  st.env.sky = gradientSky();
  st.env.sea = sea();
  st.env.clouds = clouds();
  st.env.lava = lavaPlane();
  st.env.fence = fence();
  st.env.hemi = new THREE.HemisphereLight();
  const s = (st.env.sun = new THREE.DirectionalLight('#fff0d0', 3));
  s.position.set(40, 70, 35);
  s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048);
  Object.assign(s.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 170 });
  s.shadow.bias = -0.0008;
  s.shadow.normalBias = 0.06;
  s.shadow.autoUpdate = false; // baked by bake(), the city casts no moving shadows
  // soft round shadows under everyone who moves
  const disc = new THREE.CircleGeometry(1, 20);
  disc.rotateX(-Math.PI / 2);
  st.env.blobs = new THREE.InstancedMesh(
    disc,
    new THREE.MeshBasicMaterial({
      color: INK,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    32,
  );
  st.env.blobs.frustumCulled = false;
  st.env.blobs.count = 0;
  const ring = new THREE.RingGeometry(0.84, 1, 28);
  ring.rotateX(-Math.PI / 2);
  st.env.rings = new THREE.InstancedMesh(
    ring,
    new THREE.MeshBasicMaterial({ color: '#c8f8ff', side: THREE.DoubleSide }),
    16,
  );
  st.env.rings.frustumCulled = false;
  st.env.root.add(st.env.hemi, s, s.target);
  water.init(U.low);
  G.scene.add(
    st.env.root,
    st.env.sky,
    st.env.sea,
    st.env.clouds,
    st.env.lava,
    st.env.fence,
    st.env.blobs,
    st.env.rings,
  );
  G.scene.fog = new THREE.Fog('#ffd9b0', 90, 330);
  st.env.tiny = new THREE.WebGLRenderTarget(1, 1);
  st.env.tinyCam = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02);
  st.env.tinyCam.position.set(0, -500, 0);
  st.env.tinyCam.layers.enableAll(); // the shadow picture has also the squares that are out of sight, see still.ts
}
// Draw the shadow map with only the city in it. Rendering the env group on its own keeps players out of it.
export function bake() {
  const s = st.env.sun.shadow,
    gl = G.gl,
    old = gl.getRenderTarget();
  s.needsUpdate = true;
  gl.setRenderTarget(st.env.tiny);
  gl.render(st.env.root, st.env.tinyCam);
  gl.setRenderTarget(old);
  st.shadowDirty = false;
  st.shadowT = 0;
}
