// Deep water, for every map that sets `deep` (the height of its surface). How a body swims in it, the same for people
// and for bots, and what it looks like: splashes, rings, bubbles, the blue below.
import * as THREE from 'three';
import { G, V, clamp, rr } from '../core.ts';
import { TIME, torchlit } from '../toon.ts';
import { Plan, fix, U } from './build.ts';

// a body at rest hangs this deep, with the eyes and the gun above the water. Less deep than WADE it stands
export const FLOAT = 1.5,
  WADE = 1.25;
/** Height of the water here. */
export const surface = () => G.world?.map?.deep || 0;
const SWIM = { fast: 9.6, under: 8.6, up: 7.5, acc: 34, rise: 3.2, leap: 11.8 };

// Is this body swimming? c.out: seconds for which the water does not hold it, after a jump out or a throw
export const wet = (p, c) => {
  const s = p.scale || 1,
    d = surface();
  return d > 0 && !(c.out > 0) && d - p.p.y > (c.swim ? WADE : WADE + 0.1) * s;
};
// One step. x, z: where to, up to 1 long. up: -1 dives, 1 rises, 0 drifts to the surface. hurry: a power up makes legs faster
export function swim(p, c, dt, x, z, up, hurry = 1) {
  const v = p.v,
    s = p.scale || 1,
    over = surface() - FLOAT * s - p.p.y,
    top = over < 0.3,
    go = Math.hypot(x, z);
  // a fall is caught within a few metres
  if (v.y < -8) {
    v.y += Math.min(-8 - v.y, 75 * dt);
  }
  const most = (top ? SWIM.fast : SWIM.under) * hurry,
    h = Math.hypot(v.x, v.z),
    keep = Math.max(most, h - 14 * dt);
  const dx = x * (go > 0.2 ? keep : most) - v.x,
    dz = z * (go > 0.2 ? keep : most) - v.z,
    l = Math.hypot(dx, dz),
    k = Math.min(1, (SWIM.acc * (go ? 1 : 0.35) * dt) / (l || 1));
  v.x += dx * k;
  v.z += dz * k;
  let want = up * SWIM.up;
  if (!up) {
    want = clamp(over * 5, -4, SWIM.rise);
  }
  // with the legs going it pops a little out of the water, without them it sinks back
  else if (up > 0 && over < 0.9) {
    want = Math.min(want, Math.max(0, over * 9));
  }
  v.y += clamp(want - v.y, -46 * dt, 46 * dt);
  return top;
}
export const LEAP = SWIM.leap;

// ------------------------------------------------------------------ what it looks like

const at = V(),
  side = V(),
  bodies = new Map();
let frame = 0;
const fast = (v) => Math.hypot(v.x, v.z);
const play = (n, p, vol, pitch = 1) =>
  G.audio?.play?.(n, p === G.self() ? { own: true, vol, pitch } : { p: V(p.p.x, surface(), p.p.z), vol, pitch });
const near = (p) => G.cam.position.distanceToSquared(p) < 2500;
// a crown of drops and a ring. k: 0 a foot goes in, 1 a belly flop from a mast
export function splash(x, z, k, y = surface()) {
  const fx = G.fx;
  if (!fx?.puff || !near(at.set(x, y, z))) {
    return;
  }
  const n = Math.round(6 + k * 12),
    up = 2.5 + k * 9,
    out = 1.6 + k * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rr(-0.2, 0.2),
      c = Math.cos(a),
      s = Math.sin(a),
      e = rr(0.6, 1.1);
    fx.puff({
      p: V(x + c * 0.5, y + 0.1, z + s * 0.5),
      v: V(c * out * e, up * e, s * out * e),
      g: 16,
      drag: 0.6,
      s: rr(0.14, 0.24) + k * 0.22,
      grow: 0.05,
      c: '#ffffff',
      c2: '#9be4ff',
      op: 0.9,
      life: rr(0.4, 0.6) + k * 0.25,
      fl: y - 0.3,
    });
  }
  // the spout in the middle comes a moment later than the crown, so it reads as one
  if (k > 0.35) {
    for (let i = 0; i < 5; i++) {
      fx.puff({
        p: V(x + rr(-0.2, 0.2), y, z + rr(-0.2, 0.2)),
        v: V(rr(-0.6, 0.6), up * rr(1.1, 1.5), rr(-0.6, 0.6)),
        g: 15,
        s: rr(0.3, 0.5) * (0.6 + k),
        grow: 0.16,
        c: '#ffffff',
        c2: '#7fdcff',
        op: 0.9,
        life: 0.6 + k * 0.4,
        fl: y - 0.3,
      });
    }
  }
  fx.ring?.(at.set(x, y + 0.06, z), 1.6 + k * 4, 0.5 + k * 0.3, '#ffffff');
}
const drop = (p, v, s, life) =>
  G.fx?.puff?.({ p, v, g: 15, s, grow: 0.03, c: '#ffffff', c2: '#a9ecff', op: 0.95, life });
function bubbles(p, n, wide = 0.3) {
  for (let i = 0; i < n; i++) {
    G.fx?.puff?.({
      p: V(p.x + rr(-wide, wide), p.y + rr(-0.2, 0.3), p.z + rr(-wide, wide)),
      v: V(rr(-0.3, 0.3), rr(1.4, 2.6), rr(-0.3, 0.3)),
      drag: 0.2,
      s: rr(0.05, 0.13),
      grow: 0.04,
      c: '#eafcff',
      c2: '#8fe3ff',
      op: 0.7,
      life: rr(0.5, 1),
    });
  }
}
// Everybody on this page, people from elsewhere too: nobody has to be told about a splash
function wash(p, dt) {
  let b = bodies.get(p.id);
  if (!b) {
    bodies.set(p.id, (b = { in: false, t: 0, ring: 0, air: 0, drip: 0, vy: 0, seen: 0 }));
  }
  const y = surface(),
    s = p.scale || 1,
    d = y - p.p.y,
    was = b.in,
    vy = Math.abs(p.v.y) > Math.abs(b.vy) ? p.v.y : b.vy;
  b.vy = p.v.y;
  if (!p.alive || p.move == 'ride' || b.seen < frame - 30) {
    b.in = p.alive && d > 0.5 * s;
    b.drip = 0;
    b.seen = frame;
    return;
  }
  b.seen = frame;
  b.in = d > (was ? 0.35 : 0.6) * s;
  if (!near(p.p)) {
    return;
  }
  if (b.in && !was && vy < -2.5) {
    const k = clamp((-vy - 3) / 26, 0, 1);
    splash(p.p.x, p.p.z, k);
    play('splash', p, 0.35 + k * 0.65, 1.25 - k * 0.5);
  } else if (!b.in && was) {
    b.drip = 1.3;
    if (vy > 4) {
      splash(p.p.x, p.p.z, 0.12);
      play('splash', p, 0.3, 1.5);
    }
  }
  if (!b.in) {
    // it runs off you for a moment
    if (b.drip > 0) {
      b.drip -= dt;
      if ((b.t -= dt) < 0) {
        b.t = 0.05;
        const a = rr(0, 6.28),
          e = b.drip > 0.9 ? 3 : 0.4;
        drop(
          V(p.p.x + Math.cos(a) * 0.5 * s, p.p.y + rr(0.6, 2.2) * s, p.p.z + Math.sin(a) * 0.5 * s),
          V(Math.cos(a) * e, rr(-0.5, 1), Math.sin(a) * e),
          rr(0.06, 0.11),
          0.45,
        );
      }
    }
    return;
  }
  const v = fast(p.v),
    under = d > (p.h + 0.1) * s;
  if (under) {
    if ((b.air -= dt) < 0) {
      b.air = rr(0.1, 0.45);
      bubbles(at.set(p.p.x, p.p.y + 2.1 * s, p.p.z), v > 4 ? 3 : 1);
    }
    return;
  }
  // rings round whoever treads water, a wake behind whoever swims
  if ((b.ring -= dt) < 0) {
    b.ring = v > 3 ? 0.22 : 0.75;
    G.fx?.ring?.(at.set(p.p.x, y + 0.05, p.p.z), v > 3 ? 1.5 : 1.9, v > 3 ? 0.55 : 0.9, '#d8fbff');
  }
  if (v > 3 && (b.t -= dt) < 0) {
    b.t = 0.07;
    side.set(-p.v.z / v, 0, p.v.x / v);
    for (let e = -1; e < 2; e += 2) {
      drop(
        V(p.p.x + side.x * e * 0.6 - (p.v.x / v) * 0.5, y + 0.05, p.p.z + side.z * e * 0.6 - (p.v.z / v) * 0.5),
        V(side.x * e * 1.6 + p.v.x * 0.15, rr(1, 2.4), side.z * e * 1.6 + p.v.z * 0.15),
        rr(0.1, 0.2),
        0.35,
      );
    }
    // and the feet
    drop(
      V(p.p.x - (p.v.x / v) * 1.9 + rr(-0.3, 0.3), y, p.p.z - (p.v.z / v) * 1.9 + rr(-0.3, 0.3)),
      V(0, rr(2.2, 4), 0),
      rr(0.16, 0.28),
      0.4,
    );
  }
}

// ---------- the surface, the sand, and the blue below
const BLUE = {
  top: { value: new THREE.Color('#1aa7d8') },
  low: { value: new THREE.Color('#0b6fae') },
  air: [90, 330],
  water: [-9, 44],
};
let sea = null,
  veil = null;
/** Are the eyes under water. */
export const below = () => {
  const d = surface();
  return d > 0 && G.mode != 'menu' && G.cam.position.y < d - 0.06;
};
// the net of light: how close a place is to the border between two wandering cells
const NET = `
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float net(vec2 p,float t){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(float(i),float(j)),o=.5+.4*sin(t+6.283*h2(n+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}\n`;
// seen from above it is clear close by and deep blue far out, seen from below it is a bright ceiling
function makeSea(low) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uT: TIME, half_: { value: new THREE.Vector2(44, 44) }, low, hot: { value: 0 }, dark: U.dark },
    vertexShader:
      'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,dark;uniform vec2 half_;uniform vec3 low;varying vec3 vW;
      ${NET}
      void main(){vec2 p=vW.xz+vec2(sin(uT*.5+vW.z*.3),cos(uT*.45+vW.x*.27))*.35;float far=length(vW-cameraPosition),e=max(abs(vW.x)-half_.x,abs(vW.z)-half_.y);
      vec3 v=normalize(cameraPosition-vW);float up=step(0.,v.y),flat_=1.-abs(v.y);
      float w=net(p*.3,uT*.8),line=1.-smoothstep(.03,.05+far*.0012,w),lace=line*(1.-smoothstep(26.,60.,far));
      vec3 c=mix(vec3(.05,.74,.82),vec3(.02,.5,.8),smoothstep(-6.,16.,e));c=mix(c,vec3(.02,.36,.7),smoothstep(14.,60.,e));
      float patch_=step(.35,sin(p.x*.17+uT*.15)*sin(p.y*.21-uT*.12)+.35*sin(p.x*.43+p.y*.31));c=mix(c,c*1.14+vec3(.0,.03,.03),patch_*.6);
      float sun=step(.93,sin(p.x*.9+uT*1.1+sin(p.y*.8)*2.)*sin(p.y*1.1-uT*.8))*smoothstep(8.,30.,far);
      float a=mix(.46,.86,pow(flat_,2.2));a=mix(a,1.,smoothstep(0.,26.,e));
      c=mix(c,vec3(.93,1.,1.),lace*.5+sun*.75);a=max(a,lace*.55+sun);
      if(up<.5){c=mix(vec3(.3,.86,.98),vec3(.85,1.,1.),line*.8);a=mix(.5,.94,pow(flat_,1.4));}
      c=mix(c,low,smoothstep(70.,300.,length(p))*up);c=mix(c,mix(c*.14,low,smoothstep(4.,30.,far)),dark);
      gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}`,
  });
  const o = new THREE.Mesh(new THREE.CircleGeometry(390, 48), m);
  o.rotation.x = -Math.PI / 2;
  o.renderOrder = 2;
  o.visible = false;
  return o;
}
// what blue water does to everything, also to what is right in front of the eyes
function makeVeil() {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
      uniforms: { uT: TIME },
      vertexShader: 'varying vec2 U;void main(){U=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform float uT;varying vec2 U;void main(){float r=length(U*vec2(.8,1.));
      float ray=smoothstep(.55,1.,sin(U.x*5.+U.y*1.6+sin(uT*.6+U.x*2.)*1.3))*smoothstep(-.7,1.,U.y);
      vec3 c=mix(vec3(.03,.5,.74),vec3(.5,.95,1.),ray*.8);gl_FragColor=vec4(c,.16+ray*.1+smoothstep(.75,1.5,r)*.5);\n#include <colorspace_fragment>\n}`,
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = 40;
  o.visible = false;
  return o;
}
/** Made once: splashes, rings and bubbles. */
export function init(low) {
  sea = makeSea(low);
  veil = makeVeil();
  G.scene.add(sea, veil);
}
/** A new map: takes its water depth. */
export function use(m) {
  bodies.clear();
  sea.visible = !!m.deep;
  sea.position.y = m.deep || 0;
  veil.visible = false;
  sea.material.uniforms.half_.value.set(m.reef || m.bx, m.reef || m.bz);
}
// called each frame, after the sky has its colours. sky: its two uniforms, which are lent to the water while the eyes are in it
let dived = false;
/** Each frame: swimmers, splashes and the blue below. */
export function tick(sky, home, dt) {
  const d = surface(),
    under = below(),
    fog = G.scene.fog;
  sky.a = under ? BLUE.top : home.top;
  sky.b = under ? BLUE.low : home.low;
  if (fog) {
    [(fog as THREE.Fog).near, (fog as THREE.Fog).far] = under ? BLUE.water : BLUE.air;
    if (under) {
      fog.color.copy(BLUE.low.value);
    }
  }
  veil.visible = under;
  if (!d) {
    return;
  }
  frame++;
  sea.position.y = d + Math.sin(TIME.value * 0.9) * 0.04;
  if (under != dived) {
    dived = under;
    if (G.self()?.alive && G.mode != 'menu') {
      G.audio?.play?.(under ? 'dive' : 'splash', { own: true, vol: under ? 0.8 : 0.25, pitch: under ? 1 : 1.6 });
    }
    if (under) {
      bubbles(at.copy(G.cam.position).addScaledVector(G.cam.getWorldDirection(side), 1.4), 9, 0.8);
    }
  }
  if (dt > 0) {
    for (const p of G.players.values()) {
      wash(p, dt);
    }
  }
  if (bodies.size > 40) {
    for (const id of bodies.keys()) {
      if (!G.players.has(id)) {
        bodies.delete(id);
      }
    }
  }
}

// The sand under it, with the net of sunlight that runs over it. o.h(x, z): how high the land lies inside o.size (half a side), finely
// drawn, and o.paint(x, z, h) its colour there or nothing for sand. Hollow under everything, so it can be as wide as the eye goes
type Seabed = {
  h?: (x: number, z: number) => number;
  size?: number;
  paint?: (x: number, z: number, h: number) => any;
  half?: number;
  colours?: string[];
};
/** The sand under the water of a map. */
export function seabed(m, { h, size = 0, paint, half = 62, colours = ['#f8e6b8', '#e6cb95', '#4fa9b5'] }: Seabed = {}) {
  const [c0, c1, c2] = colours.map((c) => new THREE.Color(c)),
    t = new THREE.Color(),
    deep = m.deep;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    torchlit(s);
    s.uniforms.uT = TIME;
    s.vertexShader =
      'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader =
      `varying vec3 vW;uniform float uT;${NET}` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float ripple=sin(vW.x*1.9+sin(vW.z*.7)*1.4+vW.z*.5),wet=1.-step(${deep.toFixed(2)},vW.y);diffuseColor.rgb*=1.-.07*smoothstep(.55,.75,ripple)*wet;
      float line=1.-smoothstep(.03,.12,net(vW.xz*.42,uT*.9));diffuseColor.rgb+=vec3(.2,.3,.26)*line*.55*wet;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.86,(1.-smoothstep(${deep.toFixed(2)}+.1,${deep.toFixed(2)}+.45+.12*sin(uT*.9+vW.x*.4),vW.y))*(1.-wet));`,
      );
  };
  (m.own ||= []).push(mat);
  const sheet = (r, n, hole, at) => {
    const g = new THREE.PlaneGeometry(r * 2, r * 2, n, n).rotateX(-Math.PI / 2),
      P = g.attributes.position,
      C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        z = P.getZ(i),
        e = Math.hypot(Math.max(0, Math.abs(x) - m.bx + 3), Math.max(0, Math.abs(z) - m.bz + 3)),
        y = at(x, z, e);
      P.setY(i, y);
      const own = paint?.(x, z, y);
      t.copy(c0)
        .lerp(c1, clamp(Math.sin(x * 0.31 + z * 0.12) * Math.cos(z * 0.27 - x * 0.09) * 0.5 + 0.35, 0, 1))
        .lerp(c2, clamp(e / 15, 0, 1));
      if (own) {
        t.set(own);
      }
      t.toArray(C, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeVertexNormals();
    if (hole) {
      const ix = g.index.array,
        keep = [];
      for (let i = 0; i < ix.length; i += 3) {
        const a = [ix[i], ix[i + 1], ix[i + 2]];
        if (!a.every((q) => Math.abs(P.getX(q)) < hole - 1e-3 && Math.abs(P.getZ(q)) < hole - 1e-3)) {
          keep.push(...a);
        }
      }
      g.setIndex(keep);
    }
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    m.root.add(o);
  };
  // it falls away outside the fence, so the play area looks like the top of a sandbank
  sheet(half, 62, size, (x, z, e) => (e ? -0.06 - Math.min(14, e * e * 0.09) : -0.06));
  if (size) {
    sheet(size, size * 4, 0, (x, z) => Math.max(-0.02, h(x, z) + 0.03));
  }
}
// Land you can walk on, out of the same h: a Plan with sloped tops, hard, over solid cells. The map hides its blocks, as the sheet above is drawn
export function ground(m, h, size) {
  const s = new Plan('sand', { hard: 1 });
  for (let x = -size; x < size; x++) {
    for (let z = -size; z < size; z++) {
      const y = h(x + 0.5, z + 0.5);
      if (y < 0.2) {
        continue;
      }
      const j = Math.max(0, Math.ceil(y - 0.001) - 1),
        bx = clamp(h(x + 1, z + 0.5) - h(x, z + 0.5), -0.95, 0.95),
        bz = clamp(h(x + 0.5, z + 1) - h(x + 0.5, z), -0.95, 0.95),
        flat = y - j > 0.999 && Math.abs(bx) + Math.abs(bz) < 0.01;
      s.set(x, j, z, '#f8e6b8', flat ? {} : { a: y - j, bx, bz });
      if (j) {
        fix(m, x, 0, z, 1, j, 1);
      }
    }
  }
  return s;
}
