// The floating items, their glow and the shields, pooled meshes redrawn every frame. Only looks, on every screen.
import * as THREE from 'three';
import { G, rr, clamp } from '../core.ts';
import { X, S, Q, B, on, items, meshes, A, hidden, haze, has, SOAK } from './state.ts';
import { KINDS, POWERS } from '../powers.ts';

let glow;

let shells;

// ---------- looks ----------
// one draw call for all soft glows, and one for all shields
export function buildLooks() {
  const many = (geo, mat, n, order) => {
    const o = new THREE.InstancedMesh(geo, mat, n);
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    const glow = o as THREE.InstancedMesh & { k?: THREE.InstancedBufferAttribute };
    geo.setAttribute('k', (glow.k = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)));
    o.frustumCulled = false;
    o.count = 0;
    o.renderOrder = order;
    G.scene.add(o);
    return o;
  };
  glow = many(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float k; varying vec2 U; varying vec3 C; varying float K;
      void main() {
        U = position.xy; C = instanceColor; K = k;
        vec4 m = viewMatrix * vec4(instanceMatrix[3].xyz, 1.);
        m.xy += position.xy * instanceMatrix[0].x; m.z -= .9;
        gl_Position = projectionMatrix * m;
      }`,
      fragmentShader: `varying vec2 U; varying vec3 C; varying float K;
      void main() {
        float r = length(U);
        if (r > 1.) discard;
        gl_FragColor = vec4(mix(C, vec3(1.), (1. - smoothstep(0., .45, r)) * .55), pow(1. - r, 1.6) * K);
      }`,
    }),
    24,
    5,
  );
  shells = many(
    new THREE.SphereGeometry(1.95, 28, 20),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: `attribute float k; varying vec3 N, W, L; varying float K;
      void main() {
        vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; W = m.xyz; L = position / 1.95; K = k;
        gl_Position = projectionMatrix * m;
      }`,
      // K: whole part 0 to 10 = just hit, the rest = strength left. A honeycomb that fades as it gets weaker
      fragmentShader: `uniform float t; varying vec3 N, W, L; varying float K;
      float hex(vec2 p) { p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }
      void main() {
        float shock = floor(K) / 10., left = fract(K), e = 1. - abs(dot(normalize(N), normalize(-W)));
        vec2 u = vec2(atan(L.z, L.x) * 2.3873, L.y * 4.6), r = vec2(1., 1.7320508), h = r * .5;
        vec2 a = mod(u, r) - h, b = mod(u - h, r) - h, c = dot(a, a) < dot(b, b) ? a : b;
        float line = smoothstep(.41, .47, hex(c)) * (1. - abs(L.y) * .8), rim = smoothstep(.62, .68, e);
        float wave = 1. - smoothstep(0., .12, abs(fract(t * .45) * 2.4 - 1.2 - L.y));
        float o = mix(.05, .1, left) + line * mix(.2, .42, left) + rim * mix(.28, .72, left) + wave * .22 + shock * .5;
        gl_FragColor = vec4(mix(vec3(.22, .55, 1.), vec3(.86, .95, 1.), clamp(line * .5 + rim * .3 + shock + wave * .3, 0., 1.)), min(.92, o));
      }`,
    }),
    16,
    6,
  );
}

function put(o, x, y, z, s, c, k) {
  if (o.count >= o.instanceMatrix.count) {
    return;
  }
  const i = o.count++;
  o.setMatrixAt(i, X.compose(S.set(x, y, z), Q, B.setScalar(s)));
  o.instanceColor.setXYZ(i, c.r, c.g, c.b);
  o.k.setX(i, k);
}

const sent = (o) => {
  o.visible = o.count > 0;
  if (o.visible) {
    o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.k.needsUpdate = true;
  }
};

// these shaders write straight to the screen, so the colours go in as they are seen
const COL = Object.fromEntries(KINDS.map((k) => [k, new THREE.Color(POWERS[k].c).convertLinearToSRGB()]));

const bounceIn = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

function thing() {
  const m = G.assets.mesh('pwHeal');
  m.castShadow = false;
  G.scene.add(m);
  return m;
}

function spark(x, y, z, vx, vy, vz, s, c, life, line) {
  G.fx?.spark?.({ p: S.set(x, y, z), v: B.set(vx, vy, vz), s, c, life, g: 0, line });
}

export function draw(dt, raw) {
  const t = G.time;
  let n = 0;
  glow.count = shells.count = 0;
  if (on()) {
    for (const o of items.values()) {
      if (t < o.at) {
        continue;
      }
      const D = POWERS[o.k],
        m = (meshes[n] ||= thing());
      if (!o.t && t > 1) {
        A.copy(o.p).y += 1.2;
        G.fx?.ring?.(A, 1.8, 0.3, D.c, 0);
      }
      o.t += raw;
      const s = bounceIn(Math.min(1, o.t * 2.6)),
        y = o.p.y + 1.25 + Math.sin(t * 2.1 + o.i * 1.7) * 0.16;
      n++;
      if (m.k != o.k) {
        G.assets.swap(m, D.mesh);
        m.k = o.k;
      }
      m.visible = true;
      m.position.set(o.p.x, y, o.p.z);
      m.rotation.set(Math.sin(t * 1.3 + o.i) * 0.1, t * 1.5 + o.i, 0);
      m.scale.setScalar(1.25 * s);
      put(glow, o.p.x, y, o.p.z, (1.75 + Math.sin(t * 3 + o.i) * 0.12) * s, COL[o.k], 0.8);
      if (dt && Math.random() < raw * 5) {
        spark(o.p.x + rr(-0.8, 0.8), y + rr(-0.9, 0.2), o.p.z + rr(-0.8, 0.8), 0, rr(1, 2.4), 0, 0.28, D.c, 0.5, 0.35);
      }
    }
  }
  for (; n < meshes.length; n++) {
    meshes[n].visible = false;
  }
  // in the play of the match the stand-ins wear what the tape recorded
  if (G.replay?.on) {
    for (const { p, m } of G.replay.cast()) {
      if (m.g.visible) {
        aura(p, dt, raw);
      }
    }
  } else if (on()) {
    for (const p of G.players.values()) {
      if (p.alive && p.up) {
        aura(p, dt, raw);
      }
    }
  }
  sent(glow);
  sent(shells);
  shells.material.uniforms.t.value = t;
}

// what others see on somebody who has one
function aura(p, dt, raw) {
  const t = G.time,
    want = hidden(p) ? 0.13 + 0.05 * Math.sin(t * 5) : 1,
    was = haze(p);
  p.haze = Math.abs(was - want) < 0.01 ? want : was + (want - was) * Math.min(1, raw * 8);
  p.shockT = Math.max(0, (p.shockT || 0) - raw * 5);
  const m = G.monkes?.get(p.id);
  if (p.id == G.me && !m?.g.visible) {
    return;
  }
  const { x, y, z } = m?.vis || p.p,
    sc = p.scale || 1,
    some = (k) => dt && Math.random() < raw * k;
  // nothing round an invisible one, the shield neither
  if (hidden(p) || p.faint) {
    return;
  }
  if (has(p, 'shield')) {
    const end = p.up.shield - t,
      blink = end < 2 && (t * 6) % 1 < 0.4 ? 0.3 : 1;
    put(
      shells,
      x,
      y + 1.5 * sc,
      z,
      sc * (1 + 0.05 * p.shockT),
      COL.shield,
      Math.round(p.shockT * 10) + clamp((p.soak / SOAK) * blink, 0.02, 0.98),
    );
  }
  if (has(p, 'rage')) {
    put(glow, x, y + 1.5 * sc, z, sc * (2.9 + 0.3 * Math.sin(t * 11)), COL.rage, 0.85);
    if (some(22)) {
      spark(
        x + rr(-0.9, 0.9),
        y + rr(0.3, 2.6),
        z + rr(-0.9, 0.9),
        0,
        rr(3, 6),
        0,
        rr(0.4, 0.8),
        Math.random() < 0.4 ? '#ffb02e' : '#ff4438',
        0.35,
        0.6,
      );
    }
  }
  if (has(p, 'speed') && Math.hypot(p.v.x, p.v.z) > 5 && some(34)) {
    spark(
      x + rr(-0.6, 0.6),
      y + rr(0.3, 2.5),
      z + rr(-0.6, 0.6),
      p.v.x * -0.25,
      0,
      p.v.z * -0.25,
      rr(0.9, 1.7),
      Math.random() < 0.3 ? '#fff' : '#ffcb1f',
      0.28,
      0.5,
    );
  }
  if (has(p, 'fuel')) {
    put(glow, x, y + 1.7 * sc, z, sc * (p.jet ? 2 : 1.5), COL.fuel, 0.7);
    if (dt && p.jet) {
      A.set(x, y + 1.2 * sc, z);
      G.fx?.trail?.('flame', A);
    }
  }
  if (has(p, 'jump')) {
    put(glow, x, y + 0.25, z, sc * 1.35, COL.jump, 0.8);
    if (p.v.y > 9 && some(24)) {
      G.fx?.ring?.(A.set(x, y + 0.1, z), 0.9, 0.3, '#3fe06a', 1);
    }
  }
}
