// The prestige pets and entrances: sculpted meshes (tools/things/pres.js) with their light, and how the pets move.
// Used by models.ts, pets.ts and entries.ts. A pet or entrance number here matches LISTS in list.ts.
import * as THREE from 'three';
import { thing } from '../world/build.ts';

const TAU = Math.PI * 2;
const at = (o, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z);
  return o;
};
const named = (o, name, x?, y?, z?) => {
  o.name = name;
  return at(o, x, y, z);
};
/** A group of these. */
export const group = (...l) => {
  const g = new THREE.Group();
  if (l.length) {
    g.add(...l);
  }
  return g;
};
const mesh = (id, size = 1) => {
  const m = thing('pres_' + id);
  m.scale.setScalar(size);
  return m;
};
// light: adds to what is behind, never hides it
export const glow = (colour, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
const flat = (colour, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
// its own opacity is kept, so a whole part can fade by one number
export const fade = (o, k) =>
  o.traverse((c) => {
    const m = c.material;
    if (!m?.transparent) {
      return;
    }
    if (m.uniforms?.uA) {
      m.uniforms.uA.value = k * (m.userData.a ?? 1);
    } else {
      m.opacity = k * (m.userData.a ??= m.opacity);
    }
  });
const VERT = `varying vec3 N, V; varying vec2 U; void main() { U = uv; vec4 m = modelViewMatrix * vec4(position, 1.); N = normalMatrix * normal; V = -m.xyz; gl_Position = projectionMatrix * m; }`;
type ShadeOpts = { side?: THREE.Side; blending?: THREE.Blending };
const shade = (frag, colour, o: ShadeOpts = {}) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: o.side ?? THREE.DoubleSide,
    blending: o.blending ?? THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(colour) }, uA: { value: 1 }, uT: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: `uniform vec3 uC; uniform float uA, uT; varying vec3 N, V; varying vec2 U; void main() { ${frag} \n#include <colorspace_fragment>\n}`,
  });
// a soft ball of light
const halo = (r, colour) =>
  new THREE.Mesh(
    new THREE.SphereGeometry(r, 24, 16),
    shade(`float k = abs(dot(normalize(N), normalize(V))); gl_FragColor = vec4(uC, uA * pow(k, 2.2) * .75);`, colour, {
      side: THREE.FrontSide,
    }),
  );
const disc = (r, colour, frag, o?: ShadeOpts) =>
  new THREE.Mesh(new THREE.CircleGeometry(r, 48), shade(frag, colour, o));
const ring = (r, t, colour) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 56).rotateX(Math.PI / 2), glow(colour));

const soft = (m, a) => {
  m.material.uniforms.uA.value = a;
  m.material.userData.a = a;
  return m;
};

// ---------- pets. userData.move(time, { go, near, cheer, asleep }) makes it live, userData.fx is light that stays out of its picture
export const GRAND_PETS = {
  // viper: sways, looks about, strikes far forward, rears up
  7: () => {
    const body = mesh('viper'),
      head = group(mesh('viper_head')),
      all = group(body, at(head, 0, 1.02, 0.2));
    all.scale.setScalar(1.12);
    const g = group(all);
    g.userData.move = (t, s) => {
      const lunge = s.near ? Math.max(0, Math.sin(t * 10)) ** 4 : 0,
        sway = Math.sin(t * (s.go ? 11 : 2.1));
      head.position.set(
        s.asleep ? 0.16 : sway * 0.03 * (1 - lunge),
        1.02 - lunge * 0.22 + (s.cheer > 0 ? 0.06 : 0),
        0.2 + lunge * 0.55,
      );
      head.rotation.set(
        s.asleep ? 0.6 : lunge * 0.35 - (s.cheer > 0 ? 0.35 : 0),
        s.asleep ? 0.5 : Math.sin(t * 0.9) * 0.28 * (1 - lunge),
        sway * 0.08 + (s.cheer > 0 ? Math.sin(t * 14) * 0.3 : 0),
      );
      head.scale.setScalar(1 + lunge * 0.18);
      body.rotation.z = s.go ? sway * 0.05 : 0;
      body.scale.set(1, 1 + lunge * 0.04, 1 + lunge * 0.22);
    };
    return g;
  },
  // baby kraken: floats, its arms swim one after the other, flare out when it goes for somebody
  8: () => {
    const head = mesh('kraken'),
      arms = [],
      all = group(at(head, 0, 0.98, 0));
    for (let i = 0; i < 8; i++) {
      const hang = group(mesh('kraken_arm')),
        a = group(hang);
      a.rotation.y = ((i + 0.5) / 8) * TAU;
      a.position.y = 0.76;
      all.add(a);
      arms.push(hang);
    }
    const wheel = mesh('kraken_wheel');
    arms[1].add(at(wheel, 0.02, -0.1, 0.84));
    const g = group(all);
    g.userData.move = (t, s) => {
      const keen = s.go || s.cheer > 0 ? 8 : 2.6,
        fast = s.near ? 13 : keen,
        wide = s.near || s.cheer > 0 ? 1 : 0;
      arms.forEach((a, i) => {
        a.rotation.x = Math.sin(t * fast - i * 0.8) * (wide ? 0.38 : 0.17) - wide * 0.32;
        a.rotation.y = Math.sin(t * fast * 0.6 + i * 2) * 0.1;
      });
      head.rotation.set(s.near ? 0.16 : Math.sin(t * 1.3) * 0.06, Math.sin(t * 0.7) * 0.12, Math.sin(t * 1.9) * 0.05);
      const beat = Math.sin(t * fast * 0.8);
      head.scale.set(1 - beat * 0.025, 1 + beat * 0.04 - (s.asleep ? 0.08 : 0), 1 - beat * 0.025);
      wheel.rotation.z = t * (s.cheer > 0 ? 9 : 1.2);
    };
    return g;
  },
  // pocket sun: its fire turns two ways, two worlds go round it, it swells to burn
  9: () => {
    const core = mesh('sun'),
      f1 = mesh('sun_flare'),
      f2 = mesh('sun_flare2'),
      p1 = mesh('sun_planet', 1.1),
      p2 = mesh('sun_planet2', 1.1);
    const light = group(soft(halo(0.86, '#ff9a2a'), 0.6), soft(halo(0.62, '#ffd21f'), 0.6));
    f1.position.z = -0.07;
    f2.position.z = -0.02;
    const all = at(group(light, f1, f2, core, p1, p2), 0, 0.92, 0),
      g = group(all);
    g.userData.fx = light;
    const orbit = (p, a, r, tilt) => p.position.set(Math.cos(a) * r, Math.sin(a) * r * tilt, Math.sin(a) * r * 0.8);
    orbit(p1, 0.5, 0.86, 0.45);
    orbit(p2, 3.5, 0.8, -0.4);
    g.userData.move = (t, s) => {
      const glad = s.cheer > 0 ? 1 : 0,
        hot = s.near ? 0.5 + Math.sin(t * 18) * 0.5 : glad,
        k = s.asleep ? 0.3 : 1 + hot * 2;
      f1.rotation.z = t * 0.9 * k;
      f2.rotation.z = -t * 1.4 * k;
      f1.scale.setScalar(s.asleep ? 0.78 : 1 + Math.sin(t * 7) * 0.04 + hot * 0.3);
      f2.scale.setScalar(s.asleep ? 0.78 : 1 + Math.sin(t * 9 + 2) * 0.06 + hot * 0.22);
      core.scale.setScalar(1 + Math.sin(t * 3) * 0.02 + hot * 0.08);
      core.rotation.set(
        Math.sin(t * 1.1) * 0.06,
        Math.sin(t * 0.8) * 0.2,
        Math.sin(t * 1.7) * 0.08 + (s.asleep ? 0.2 : 0),
      );
      orbit(p1, t * 2.1 * k, 0.86 + hot * 0.16, 0.45);
      orbit(p2, t * 1.4 * k + 3, 0.8 + hot * 0.12, -0.4);
      p1.rotation.y = t * 3;
      p2.rotation.y = t * 2;
      light.scale.setScalar(1 + Math.sin(t * 5) * 0.05 + hot * 0.35);
    };
    return g;
  },
};

// ---------- entrances, with the parts that move by name
const CROSS = () => {
  const g = group(),
    red = flat('#ff1830'),
    hot = glow('#ff3a50', 0.55);
  const bar = (w, l, m, y) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m);
    p.position.y = y;
    return p;
  };
  for (const turn of [0, Math.PI / 2]) {
    for (const s of [-1, 1]) {
      const arm = group(at(bar(0.09, 1.5, red, 0), 0, 0, s * 1.15), at(bar(0.3, 1.6, hot, 0.005), 0, 0, s * 1.15));
      arm.rotation.y = turn;
      g.add(arm);
    }
  }
  for (const [r, t] of [
    [1.25, 0.03],
    [0.5, 0.025],
  ]) {
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r, t, 5, 56).rotateX(Math.PI / 2), red), 0, 0.02, 0));
  }
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.14, 20).rotateX(-Math.PI / 2), red), 0, 0.03, 0));
  return g;
};
const boltGeo = () => {
  const g = new THREE.BufferGeometry(),
    n = 12;
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 4 * 3), 3));
  const ix = [];
  for (let s = 0; s < 2; s++) {
    for (let i = 0; i < n - 1; i++) {
      const a = s * n * 2 + i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  g.setIndex(ix);
  return g;
};
// a new jagged way from a to b: two ribbons crossed, thick at the top
export function strike(m, a, b, w) {
  const p = m.geometry.attributes.position,
    n = 12;
  let x = 0,
    z = 0;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1),
      mid = i && i < n - 1 ? 1 : 0;
    x = (Math.random() - 0.5) * 0.7 * mid;
    z = (Math.random() - 0.5) * 0.7 * mid;
    const px = a.x + (b.x - a.x) * k + x,
      py = a.y + (b.y - a.y) * k,
      pz = a.z + (b.z - a.z) * k + z,
      h = w * (1 - k * 0.8);
    p.setXYZ(i * 2, px - h, py, pz);
    p.setXYZ(i * 2 + 1, px + h, py, pz);
    p.setXYZ(n * 2 + i * 2, px, py, pz - h);
    p.setXYZ(n * 2 + i * 2 + 1, px, py, pz + h);
  }
  p.needsUpdate = true;
}
/** Entrances by number. */
export const GRAND_ENTRIES = {
  // dark round the spot, a red cross, casings
  7: () => {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 40, 20, 0, TAU, 0, Math.PI / 2),
      shade(`gl_FragColor = vec4(uC, uA * mix(.94, .0, smoothstep(.08, .85, U.y)));`, '#04020c', {
        side: THREE.BackSide,
        blending: THREE.NormalBlending,
      }),
    );
    const floor = disc(
      5.2,
      '#04020c',
      `float r = length(U - .5) * 2.; gl_FragColor = vec4(uC, uA * .88 * (1. - smoothstep(.6, 1., r)));`,
      { blending: THREE.NormalBlending },
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 9, 8, 1, true), glow('#ff2038', 0.9));
    const shells = Array.from({ length: 14 }, (_, i) => named(mesh('casing', 1.7), 'c' + i, 0, -9, 0));
    return group(
      named(group(dome, floor), 'dark'),
      named(CROSS(), 'cross', 0, 0.06, 0),
      named(beam, 'beam', 0, 4.5, 0),
      ...shells,
    );
  },
  // a clock in the air behind the spot
  8: () => {
    const swirl = disc(
      1.45,
      '#3df5ff',
      `vec2 p = U - .5; float r = length(p) * 2., a = atan(p.y, p.x);
      float arm = smoothstep(.2, .9, sin(a * 5. + r * 11. - uT * 9.)), core = 1. - smoothstep(0., .5, r);
      vec3 c = mix(vec3(.05, .01, .16), uC, arm * (.25 + r * .6)); c = mix(c, vec3(1.), core * core);
      gl_FragColor = vec4(c, uA);`,
      { blending: THREE.NormalBlending },
    );
    const rim = disc(
      2.7,
      '#ffb845',
      `float r = length(U - .5) * 2.; gl_FragColor = vec4(uC, uA * .55 * smoothstep(1., .72, r) * smoothstep(.55, .72, r));`,
    );
    const motes = group(
      ...Array.from({ length: 16 }, () => new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow('#ffe6a0'))),
    );
    const hm = mesh('hand_long'),
      hh = mesh('hand_short');
    const gate = group(
      named(rim, 'rim', 0, 0, -0.12),
      named(swirl, 'swirl', 0, 0, 0.06),
      mesh('clock'),
      named(hh, 'hh', 0, 0, 0.2),
      named(hm, 'hm', 0, 0, 0.27),
      named(motes, 'motes'),
    );
    const echo = ring(1, 0.035, '#3df5ff');
    return group(named(gate, 'gate', 0, 2.1, -1.5), named(echo, 'echo', 0, 0.1, 0));
  },
  // the sky opens and a hand comes down
  9: () => {
    const cloud = mesh('cloud'),
      rays = disc(
        2.3,
        '#ffd45a',
        `vec2 p = U - .5; float r = length(p) * 2., a = atan(p.y, p.x);
      float k = .65 + .35 * sin(a * 12. + uT * 3.) * sin(a * 7. - uT * 5.);
      gl_FragColor = vec4(mix(uC, vec3(1.), 1. - smoothstep(0., .6, r)), uA * k * (1. - smoothstep(.55, 1., r)));`,
      );
    rays.rotation.x = Math.PI / 2;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 2.1, 6.2, 40, 1, true),
      shade(
        `float k = abs(dot(normalize(N), normalize(V))); gl_FragColor = vec4(uC, uA * .26 * k * k * smoothstep(0., .25, U.y) * smoothstep(1., .6, U.y) * (.8 + .2 * sin(U.x * 90. + uT * 7.)));`,
        '#ffd45a',
      ),
    );
    const hand = group(mesh('godhand', 1.1), at(soft(halo(1.5, '#ff9a14'), 0.3), 0, 0.5, 0));
    const waves = [0, 1, 2].map((i) =>
      named(ring(1, 0.09 - i * 0.02, i == 1 ? '#ffffff' : '#ffd45a'), 'w' + i, 0, 0.15 + i * 0.12, 0),
    );
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1, 48, 1, true),
      shade(`gl_FragColor = vec4(uC, uA * .8 * (1. - U.y) * (1. - U.y));`, '#ffd45a'),
    );
    const bolts = [0, 1, 2, 3, 4].map((i) =>
      named(new THREE.Mesh(boltGeo(), glow(i & 1 ? '#ffffff' : '#ffe680')), 'b' + i, 0, 0, 0),
    );
    const cracks = group();
    for (let i = 0; i < 9; i++) {
      // a crack: a thin jagged wedge on the floor
      const a = (i / 9) * TAU + (i % 3) * 0.2,
        L = 2.2 + ((i * 7) % 5) * 0.35,
        pts = [],
        side = [];
      for (let k = 0; k <= 5; k++) {
        const r = 0.5 + (k / 5) * L,
          zig = (i + k) & 1 ? 0.14 : -0.12,
          j = k && k < 5 ? zig : 0,
          w = 0.09 * (1 - k / 5);
        pts.push([r, j + w]);
        side.push([r, j - w]);
      }
      const s = new THREE.Shape([...pts, ...side.reverse()].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), flat('#ffc21f'));
      m.rotation.y = a;
      cracks.add(m);
    }
    const sky = group(cloud, named(rays, 'rays', 0, -0.05, 0));
    return group(
      named(sky, 'sky', 0, 6.2, 0),
      named(shaft, 'shaft', 0, 3.1, 0),
      named(hand, 'hand', 0, 6, 0),
      ...waves,
      named(wall, 'wall'),
      ...bolts,
      named(cracks, 'cracks', 0, 0.05, 0),
    );
  },
};
// a still of an entrance for its card: only what tells it apart, nothing dark or huge
export function grandStill(i, o) {
  const part = (n) => o.getObjectByName(n);
  if (i == 7) {
    part('dark').removeFromParent();
    part('beam').scale.y = 0.3;
    part('beam').position.y = 1.35;
    for (let k = 0; k < 14; k++) {
      const c = part('c' + k),
        a = k * 2.4,
        r = 0.45 + (k % 5) * 0.2;
      if (k < 5) {
        c.position.set(Math.cos(a) * r, 0.5 + k * 0.33, Math.sin(a) * r * 0.5);
        c.rotation.set(k, k * 2, k * 0.7);
        c.scale.setScalar(2);
      } else {
        c.position.set(Math.cos(a) * r, 0.13, Math.sin(a) * r);
        c.rotation.set(0, a, Math.PI / 2);
        c.scale.setScalar(2);
      }
    }
  }
  if (i == 8) {
    part('echo').removeFromParent();
    part('gate').position.set(0, 2.1, 0);
    part('hm').rotation.z = -1;
    part('hh').rotation.z = 1;
    part('rim').removeFromParent();
    part('motes').removeFromParent();
  }
  if (i == 9) {
    for (const n of ['shaft', 'w0', 'w1', 'w2', 'wall', 'cracks']) {
      part(n).removeFromParent();
    }
    part('sky').position.y = 3.5;
    part('sky').scale.setScalar(0.8);
    part('rays').removeFromParent();
    part('hand').position.y = 0.9;
    part('hand').rotation.x = -0.35;
    part('hand').children[1].removeFromParent();
    strike(part('b0'), { x: -1.5, y: 3.4, z: 0.4 }, { x: -1.9, y: 0.1, z: 0.6 }, 0.12);
    strike(part('b1'), { x: 1.5, y: 3.4, z: 0.4 }, { x: 1.8, y: 0.4, z: 0.6 }, 0.11);
    for (const n of ['b2', 'b3', 'b4']) {
      part(n).removeFromParent();
    }
  }
  return o;
}
