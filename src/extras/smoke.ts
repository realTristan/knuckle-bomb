// The trails of the prestiges: each is a few layers at once. Fire and fumes are lumpy puffs that change colour as they
// age and break up at the end, the solid bits are sculpted (tools/things/pres.js).
// Used by trails.ts for trails 7 to 12. Each layer is a ring of instances that is reused, nothing is allocated per frame.
// Careful: clear() between matches. Red pieces (gore) only with the blood setting on.
import * as THREE from 'three';
import { G, rr } from '../core.ts';
import { geo } from '../things.ts';
import { mats } from '../world/build.ts';
import type { TrailLayer } from '../types/shop.ts';

/** what every trail is asked to let out: place, drift, which way its monke looks and how big he is */
type Emit = [x: number, y: number, z: number, vx: number, vz: number, yaw: number, size: number];

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = new THREE.Vector3(),
  P = new THREE.Vector3();
const MAX = 80;
// a puff: lumps that boil, three flat bands of light, holes that eat it at the end. line: the same, a bit bigger and inside out
const LUMP = `attribute float iAge, iSeed; uniform float uT, uLump, uOut; varying vec3 N, V, L; varying float A, R;
  void main() {
    vec3 p = position, q = p * 9. + iSeed * 40.;
    float n = sin(q.x + uT * 3.) * sin(q.y * 1.3 - uT * 4.) + .6 * sin(q.z * 1.7 + q.x + uT * 2.);
    p *= 1. + n * uLump; p += normalize(position) * uOut;
    vec4 m = modelViewMatrix * instanceMatrix * vec4(p, 1.);
    N = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); V = -m.xyz; L = position * 11. + iSeed * 17.; A = iAge; R = iSeed;
    gl_Position = projectionMatrix * m;
  }`;
const HOLES = `float h = sin(L.x + L.y * .7) * sin(L.y * 1.3 + L.z) * sin(L.z * .9 - L.x); if (h < (A - .66) * 3. - .95) discard;`;
function puff(hot, mid, cold, line, lump, glow) {
  const u = {
    uT: { value: 0 },
    uLump: { value: lump },
    uOut: { value: 0 },
    c0: { value: new THREE.Color(hot) },
    c1: { value: new THREE.Color(mid) },
    c2: { value: new THREE.Color(cold) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: LUMP,
    fragmentShader: `uniform vec3 c0, c1, c2; uniform float uT; varying vec3 N, V, L; varying float A, R;
    void main() { ${HOLES}
      vec3 n = normalize(N), v = normalize(V); float f = max(dot(n, v), 0.), lit = dot(n, normalize(vec3(-.4, .75, .5)));
      vec3 c = A < .4 ? mix(c0, c1, smoothstep(.04, .4, A)) : mix(c1, c2, smoothstep(.4, .9, A));
      c *= .68 + .34 * step(-.1, lit) + .24 * step(.62, lit);
      c = mix(c, c0, step(${glow.toFixed(2)}, f) * (1. - smoothstep(.15, .6, A)));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const ink =
    line &&
    new THREE.ShaderMaterial({
      uniforms: { ...u, uOut: { value: 0.035 }, uC: { value: new THREE.Color(line) } },
      side: THREE.BackSide,
      vertexShader: LUMP,
      fragmentShader: `uniform vec3 uC; varying vec3 L; varying float A; void main() { ${HOLES} gl_FragColor = vec4(uC, 1.);
      #include <colorspace_fragment>
    }`,
    });
  return { mat, ink, u };
}
const ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d + 1);
// a tongue of fire: round below, pointed and bent above
const tongue = () => {
  const g = new THREE.LatheGeometry(
    [
      [0, -0.24],
      [0.13, -0.21],
      [0.22, -0.1],
      [0.22, 0.03],
      [0.16, 0.18],
      [0.09, 0.34],
      [0.04, 0.47],
      [0, 0.56],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    16,
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = Math.max(0, p.getY(i));
    p.setX(i, p.getX(i) + y * y * 0.45);
  }
  g.computeVertexNormals();
  return g;
};
const shine = (colour) => new THREE.MeshBasicMaterial({ color: colour });
// a green bubble: clear in the middle, bright rim, one spot of light
const bubble = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 N, P; void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; P = m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 N, P; void main() { vec3 n = normalize(N), v = normalize(-P); float e = smoothstep(.5, .6, 1. - abs(dot(n, v))), g = step(.9, dot(n, normalize(v + vec3(-.5, .8, .3))));
    gl_FragColor = vec4(mix(vec3(.4, 1., .05), vec3(1., 1., .75), g), .3 + e * .6 + g * .7);
    #include <colorspace_fragment>
  }`,
  });
const shell = () => {
  const g = new THREE.LatheGeometry(
    [
      [0, -0.15],
      [0.07, -0.15],
      [0.07, -0.12],
      [0.055, -0.11],
      [0.062, -0.09],
      [0.062, 0.08],
      [0.045, 0.11],
      [0.045, 0.15],
      [0.025, 0.15],
      [0, 0.1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    14,
  );
  return g.toNonIndexed();
};

// one layer. o: on(every nth puff), n at once, life, fall, drag, size(k), vy [from, to], spread, and how it turns
function layer(scene, o: TrailLayer) {
  const made = o.thing ? null : o.geo(),
    pair = o.thing ? geo((o.pack || 'pres') + '_' + o.thing) : null;
  const look = o.puff ? puff(...o.puff) : null;
  const g = pair ? pair[0] : made,
    count = MAX * (o.n || 1);
  const age = new THREE.InstancedBufferAttribute(new Float32Array(count), 1),
    seed = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  if (look) {
    g.setAttribute('iAge', age);
    g.setAttribute('iSeed', seed);
  }
  const plain = () => (pair ? mats.decor : o.mat());
  const meshes = [new THREE.InstancedMesh(g, look ? look.mat : plain(), count)];
  if (pair) {
    meshes.push(new THREE.InstancedMesh(pair[1], mats.ink, count));
  }
  if (look?.ink) {
    meshes.push(new THREE.InstancedMesh(g, look.ink, count));
  }
  for (const m of meshes) {
    m.instanceMatrix = meshes[0].instanceMatrix;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  meshes[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const bits = Array.from({ length: count }, () => ({
    t: 99,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    r: 0,
    s: 1,
    floor: 0,
  }));
  let next = 0,
    live = 0,
    beat = 0,
    clock = 0,
    shown = 0;
  return {
    emit(x, y, z, vx, vz, yaw, size) {
      if (o.gore && !G.save?.data.set.blood) {
        return;
      }
      if (beat++ % (o.on || 1)) {
        return;
      }
      // where what bounces comes down
      let floor = 0;
      if (o.bounce) {
        const world = G.mode != 'menu' && G.world?.ground;
        floor = world ? Math.max(y - 9, G.world.ground(x, z, y)) : y - o.bounce * size;
      }
      for (let n = 0; n < (o.n || 1); n++) {
        const b = bits[next],
          w = o.spread ?? 0.2;
        next = (next + 1) % count;
        b.t = 0;
        b.x = x + rr(-w, w);
        b.y = y + rr(-w, w) * 0.6 + (o.lift || 0) * size;
        b.z = z + rr(-w, w);
        b.vx = vx * (o.carry ?? 1) + rr(-0.8, 0.8) * (o.wide || 1);
        b.vy = rr(...(o.vy || [-3, -1.4]));
        b.vz = vz * (o.carry ?? 1) + rr(-0.8, 0.8) * (o.wide || 1);
        b.yaw = yaw;
        b.r = Math.random() * 6.283;
        b.s = size * rr(0.75, 1.2);
        b.floor = floor + 0.12 * b.s;
      }
      live = o.life;
    },
    update(dt) {
      if (live <= 0 && !shown) {
        return;
      }
      live -= dt;
      clock += dt;
      if (look) {
        look.u.uT.value = clock;
      }
      const keep = Math.exp(-dt * o.drag);
      let n = 0;
      for (const b of bits) {
        if (b.t >= o.life) {
          continue;
        }
        b.t += dt;
        b.vx *= keep;
        b.vz *= keep;
        b.vy = b.vy * keep - o.fall * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        if (o.bounce && b.y < b.floor) {
          b.y = b.floor;
          b.vy = Math.abs(b.vy) * 0.62;
          b.vx *= 0.8;
          b.vz *= 0.8;
        }
        const k = Math.min(1, b.t / o.life),
          s = Math.max(0, o.size(k)) * b.s;
        let x = b.x,
          y = b.y;
        if (o.tumble) {
          E.set(b.r + b.t * o.tumble * 0.6, b.r, b.r + b.t * o.tumble);
        } else if (o.face) {
          E.set(
            Math.sin(b.t * 5 + b.r) * 0.2,
            b.yaw + (o.back ? 0 : Math.PI) + Math.sin(b.t * 4 + b.r) * 0.35,
            Math.sin(b.t * 6 + b.r) * 0.25,
          );
          y += Math.sin(b.t * 7 + b.r) * 0.22 * k;
          x += Math.cos(b.t * 5 + b.r) * 0.14 * k;
        } else if (o.upright) {
          E.set(Math.sin(b.r + b.t * 7) * 0.22, b.r + b.t * 2, Math.sin(b.r * 2 + b.t * 9) * 0.28);
        } else {
          E.set(b.r, b.r * 2 + b.t * 0.8, b.r * 3);
        }
        meshes[0].setMatrixAt(n, M.compose(P.set(x, y, b.z), Q.setFromEuler(E), S.setScalar(s)));
        age.array[n] = k;
        seed.array[n] = b.r / 6.283;
        n++;
      }
      shown = n;
      for (const m of meshes) {
        m.count = n;
      }
      meshes[0].instanceMatrix.needsUpdate = age.needsUpdate = seed.needsUpdate = true;
    },
    clear() {
      for (const b of bits) {
        b.t = 99;
      }
      live = shown = 0;
      for (const m of meshes) {
        m.count = 0;
      }
    },
  };
}

// long black hands: each comes out of the smoke, reaches back and away, claws at the air and dissolves.
// Then the white eyes that blink in there
function reachers(scene) {
  const N = 36,
    look = () => puff('#241238', '#120a1e', '#07040e', '#5a58c8', 0, 2);
  const kinds = ['won_shand', 'won_sfist'].map((name) => {
    const g = geo(name)[0],
      l = look(),
      age = new THREE.InstancedBufferAttribute(new Float32Array(N), 1),
      seed = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
    g.setAttribute('iAge', age);
    g.setAttribute('iSeed', seed);
    const meshes = [new THREE.InstancedMesh(g, l.mat, N), new THREE.InstancedMesh(g, l.ink, N)];
    meshes[1].instanceMatrix = meshes[0].instanceMatrix;
    for (const m of meshes) {
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
    }
    return { meshes, age, seed, u: l.u, n: 0 };
  });
  const eye = new THREE.SphereGeometry(0.07, 10, 7).scale(1, 0.72, 0.5),
    white = new THREE.MeshBasicMaterial({ color: '#f4fbff' });
  // two eyes in one shape
  const two = [eye.clone().rotateZ(0.25).translate(-0.1, 0, 0), eye.clone().rotateZ(-0.25).translate(0.1, 0, 0)],
    off = two[0].attributes.position.count,
    pair = new THREE.BufferGeometry();
  pair.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      two.flatMap((g) => [...g.attributes.position.array]),
      3,
    ),
  );
  pair.setIndex(two.flatMap((g, i) => [...g.index.array].map((n) => n + i * off)));
  const eyes = new THREE.InstancedMesh(pair, white, N);
  eyes.frustumCulled = false;
  eyes.count = 0;
  scene.add(eyes);
  const bit = () => ({
    t: 99,
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    s: 1,
    r: 0,
    yaw: 0,
  });
  const hands = Array.from({ length: N }, bit),
    peeks = Array.from({ length: N }, bit);
  const up = new THREE.Vector3(0, 1, 0),
    d = new THREE.Vector3(),
    turn = new THREE.Quaternion();
  let next = 0,
    seen = 0,
    beat = 0,
    clock = 0,
    live = 0,
    shown = 0;
  return {
    emit(x, y, z, vx, vz, yaw, size) {
      const i = beat++;
      live = 1.3;
      if (!(i % 4)) {
        const b = hands[(next = (next + 1) % N)],
          back = Math.hypot(vx, vz) || 1,
          side = next & 1 ? 1 : -1;
        d.set(
          (vx / back) * 0.5 + rr(-0.3, 0.3),
          side * rr(0.45, 1.1) + 0.25,
          (vz / back) * 0.5 + side * rr(-0.2, 0.5),
        ).normalize();
        b.q.setFromUnitVectors(up, d).multiply(turn.setFromAxisAngle(up, rr(-1.3, 1.3)));
        b.p.set(x + rr(-0.15, 0.15), y + rr(-0.2, 0.3), z + rr(-0.15, 0.15));
        b.v.set(vx * 0.45, rr(-2.2, -0.8), vz * 0.45);
        b.t = 0;
        b.s = size * rr(1.1, 1.4);
        b.r = Math.random();
      }
      if (!(i % 6)) {
        const b = peeks[(seen = (seen + 1) % N)];
        b.p.set(x + rr(-0.4, 0.4), y + (seen & 1 ? rr(0.25, 0.8) : rr(-0.65, -0.25)), z + rr(0.1, 0.6));
        b.v.set(vx * rr(0.3, 0.75), rr(-1.6, -0.5), vz * 0.35);
        b.t = 0;
        b.s = size * rr(1.05, 1.6);
        b.r = rr(-0.3, 0.3);
        b.yaw = yaw;
      }
    },
    update(dt) {
      if (live <= 0 && !shown) {
        return;
      }
      live -= dt;
      clock += dt;
      const keep = Math.exp(-dt * 2.6),
        step = (b) => {
          b.t += dt;
          b.v.multiplyScalar(keep);
          b.p.addScaledVector(b.v, dt);
        };
      for (const k of kinds) {
        k.n = 0;
        k.u.uT.value = clock;
      }
      for (const b of hands) {
        if (b.t >= 1.15) {
          continue;
        }
        step(b);
        const a = b.t / 1.15,
          k = kinds[a < 0.52 || (a > 0.68 && a < 0.76) ? 0 : 1];
        // it shoots out long, then draws back a little
        const grow = Math.min(1, a * 4.5),
          reach = grow * (1.3 + Math.sin(grow * Math.PI) * 0.25 - Math.max(0, a - 0.55) * 0.35);
        turn
          .copy(b.q)
          .multiply(
            Q.setFromEuler(E.set(Math.sin(clock * 9 + b.r * 9) * 0.16, 0, Math.sin(clock * 7 + b.r * 5) * 0.16)),
          );
        k.meshes[0].setMatrixAt(
          k.n,
          M.compose(b.p, turn, S.set(b.s * (0.4 + grow * 0.6), b.s * Math.max(0.01, reach), b.s * (0.4 + grow * 0.6))),
        );
        k.age.array[k.n] = a;
        k.seed.array[k.n] = b.r;
        k.n++;
      }
      let n = 0;
      for (const b of peeks) {
        if (b.t >= 1.25) {
          continue;
        }
        step(b);
        const a = b.t / 1.25,
          open = Math.min(1, a * 9, (1 - a) * 5) * (a > 0.42 && a < 0.52 ? 0.08 : 1);
        eyes.setMatrixAt(
          n++,
          M.compose(b.p, Q.setFromEuler(E.set(0, b.yaw, b.r)), S.set(b.s, b.s * Math.max(0.05, open), b.s)),
        );
      }
      eyes.count = n;
      eyes.instanceMatrix.needsUpdate = true;
      shown = n;
      for (const k of kinds) {
        for (const m of k.meshes) {
          m.count = k.n;
        }
        shown += k.n;
        k.meshes[0].instanceMatrix.needsUpdate = k.age.needsUpdate = k.seed.needsUpdate = true;
      }
    },
    clear() {
      for (const b of [...hands, ...peeks]) {
        b.t = 99;
      }
      live = shown = 0;
      eyes.count = 0;
      for (const k of kinds) {
        for (const m of k.meshes) {
          m.count = 0;
        }
      }
    },
  };
}
const many = (every: number, layers: TrailLayer[]) => ({
  every,
  make(scene) {
    const l = layers.map((o) => layer(scene, o));
    return {
      emit(...a: Emit) {
        for (const q of l) {
          q.emit(...a);
        }
      },
      update(dt) {
        for (const q of l) {
          q.update(dt);
        }
      },
      clear() {
        for (const q of l) {
          q.clear();
        }
      },
    };
  },
});
// grows fast, then holds
const swell = (from, to) => (k) =>
  Math.min(1, k * 9 + 0.35) * (from + (to - from) * Math.sqrt(k)) * (k > 0.85 ? ((1 - k) / 0.15) * 0.4 + 0.6 : 1);
const pop = (k) => Math.min(1, k * 8, (1 - k) * 4);

/** The trails by number. */
export const GRAND = {
  // Toxic cloud: boiling green fumes, bubbles that float up, grinning green skulls riding over them
  7: many(0.045, [
    {
      geo: () => ball(0.2, 3),
      puff: ['#f4ff7a', '#5fd81e', '#146a3a', '#0c2a14', 0.22, 0.9],
      life: 1.2,
      fall: -0.8,
      drag: 2.6,
      spread: 0.25,
      wide: 1.8,
      size: swell(0.6, 1.7),
    },
    {
      geo: () => ball(0.11),
      mat: bubble,
      n: 2,
      on: 2,
      life: 1.3,
      fall: -2.6,
      drag: 2,
      spread: 0.7,
      wide: 3,
      size: (k) => (0.5 + k) * (k > 0.92 ? (1 - k) * 12 : 1),
    },
    {
      thing: 'skull',
      on: 5,
      life: 1.5,
      fall: -1.6,
      drag: 2.1,
      spread: 0.2,
      lift: 0.45,
      wide: 2.6,
      face: true,
      back: true,
      size: (k) => pop(k) * (1.3 + k * 0.4),
    },
  ]),
  // Hellfire: tall tongues of flame, black smoke off them, horned skulls, sparks
  8: many(0.032, [
    {
      geo: tongue,
      puff: ['#fff08a', '#ff5a0a', '#9a0a1e', '#3a0612', 0.11, 0.82],
      life: 0.7,
      fall: -6,
      drag: 3.4,
      spread: 0.24,
      upright: true,
      size: (k) => Math.min(1, k * 7 + 0.5) * (1.5 - k * 1.25),
    },
    {
      geo: () => ball(0.17, 3),
      puff: ['#c01a16', '#2e1420', '#170c16', '#0a0408', 0.24, 0.96],
      on: 4,
      life: 1.2,
      fall: -2.4,
      drag: 2.4,
      wide: 2,
      size: swell(0.5, 1.5),
    },
    {
      thing: 'imp',
      on: 8,
      life: 1.4,
      fall: -2,
      drag: 2.2,
      spread: 0.2,
      lift: 0.5,
      wide: 2.6,
      face: true,
      back: true,
      size: (k) => pop(k) * 1.3,
    },
    {
      geo: () => new THREE.OctahedronGeometry(0.06).scale(1, 1.8, 1),
      mat: () => shine('#ffd23a'),
      n: 2,
      life: 0.9,
      fall: 5,
      drag: 1.5,
      wide: 5,
      vy: [-2, 4],
      tumble: 11,
      size: (k) => 1.4 * (1 - k),
    },
  ]),
  // War smoke: fire in thick grey smoke, brass shells raining out, hot sparks
  9: many(0.045, [
    {
      geo: () => ball(0.21, 3),
      puff: ['#ffd23a', '#8a7f74', '#34302e', '#161210', 0.24, 0.88],
      life: 1.25,
      fall: -0.9,
      drag: 2.5,
      spread: 0.25,
      wide: 1.8,
      size: swell(0.6, 1.75),
    },
    {
      geo: () => ball(0.17, 3),
      puff: ['#fff6a8', '#ff7a14', '#8a1a10', '', 0.26, 0.75],
      on: 2,
      life: 0.35,
      fall: 0,
      drag: 3,
      size: (k) => 1.2 * (1 - k * k),
    },
    {
      geo: shell,
      mat: () => new THREE.MeshToonMaterial({ color: '#ffc232', emissive: '#3a2400' }),
      n: 2,
      life: 1,
      fall: 13,
      drag: 0.7,
      wide: 4.5,
      vy: [-1, 3.5],
      tumble: 9,
      size: (k) => 1.15 * Math.min(1, (1 - k) * 5),
    },
    {
      geo: () => new THREE.OctahedronGeometry(0.05).scale(1, 3, 1),
      mat: () => shine('#ffb31a'),
      n: 2,
      life: 0.55,
      fall: 9,
      drag: 1,
      wide: 8,
      vy: [-4, 3],
      tumble: 6,
      size: (k) => 1.4 * (1 - k),
    },
  ]),
  // Lost souls: wailing ghosts weaving after you out of a cold violet mist
  10: many(0.05, [
    {
      geo: () => ball(0.18, 3),
      puff: ['#8afff0', '#4a4a9c', '#1a1440', '', 0.24, 0.95],
      on: 2,
      life: 0.9,
      fall: -0.5,
      drag: 2.8,
      size: (k) => swell(0.5, 1.5)(k) * (1 - k * 0.5),
    },
    {
      thing: 'soul',
      on: 3,
      life: 1.6,
      fall: -1.4,
      drag: 1.5,
      spread: 0.35,
      wide: 4.5,
      vy: [-3.6, 0.4],
      face: true,
      size: (k) => pop(k) * (0.95 + k * 0.4),
    },
    {
      geo: () => new THREE.OctahedronGeometry(0.075).scale(1, 1.7, 1),
      mat: () => shine('#8afff0'),
      n: 2,
      life: 1.2,
      fall: -2.5,
      drag: 2,
      wide: 3.5,
      spread: 0.5,
      tumble: 3,
      size: (k) => pop(k),
    },
  ]),
  // Guts: ropes of insides, eyeballs, bones and lumps flopping out and bouncing, green goo. Red only with blood on
  11: many(0.052, [
    {
      geo: () => ball(0.16, 3),
      puff: ['#eaff6a', '#7ed81e', '#2c6a1a', '#163008', 0.3, 0.86],
      on: 2,
      life: 0.8,
      fall: 3,
      drag: 2.6,
      spread: 0.2,
      wide: 2,
      bounce: 2.4,
      size: (k) => swell(0.45, 1.15)(k) * (1 - k * k * 0.6),
    },
    {
      pack: 'won',
      thing: 'gut_loop',
      on: 3,
      life: 1.5,
      fall: 15,
      drag: 0.9,
      wide: 4,
      vy: [-1, 3.5],
      bounce: 2.6,
      tumble: 5,
      size: (k) => pop(k) * 1.15,
    },
    {
      pack: 'won',
      thing: 'gut_eye',
      on: 5,
      life: 1.6,
      fall: 16,
      drag: 0.7,
      wide: 5,
      vy: [0, 4.5],
      bounce: 2.7,
      tumble: 7,
      size: (k) => pop(k) * 1.15,
    },
    {
      pack: 'won',
      thing: 'gut_bone',
      on: 4,
      life: 1.5,
      fall: 16,
      drag: 0.7,
      wide: 5.5,
      vy: [0, 5],
      bounce: 2.7,
      tumble: 9,
      size: (k) => pop(k) * 1.1,
    },
    {
      pack: 'won',
      thing: 'gut_organ',
      on: 6,
      life: 1.5,
      fall: 14,
      drag: 0.9,
      wide: 3.5,
      vy: [-1, 3],
      bounce: 2.5,
      tumble: 4,
      size: (k) => pop(k) * 1.15,
    },
    {
      geo: () => ball(0.06, 1).scale(1, 1.5, 1),
      mat: () => shine('#9dff2e'),
      n: 2,
      life: 0.9,
      fall: 14,
      drag: 1,
      wide: 6,
      vy: [-2, 3.5],
      bounce: 2.8,
      size: (k) => 1.3 * (1 - k),
    },
    {
      geo: () => ball(0.07, 1).scale(1, 1.6, 1),
      mat: () => shine('#a00c22'),
      gore: true,
      n: 2,
      life: 0.9,
      fall: 15,
      drag: 1,
      wide: 5,
      vy: [-2, 3],
      bounce: 2.8,
      size: (k) => 1.4 * (1 - k),
    },
  ]),
  // Shadow hands: black smoke, long hands that claw out of it, white eyes
  12: (() => {
    const mist = many(0.05, [
      {
        geo: () => ball(0.19, 3),
        puff: ['#4a2a6e', '#221438', '#0e0a1c', '#5a58c8', 0.26, 0.97],
        life: 0.85,
        fall: -0.7,
        drag: 2.7,
        spread: 0.18,
        wide: 1.5,
        size: swell(0.45, 1.05),
      },
    ]);
    return {
      every: 0.056,
      make(scene) {
        const a = mist.make(scene),
          b = reachers(scene);
        return {
          emit(...q: Emit) {
            a.emit(...q);
            b.emit(...q);
          },
          update(dt) {
            a.update(dt);
            b.update(dt);
          },
          clear() {
            a.clear();
            b.clear();
          },
        };
      },
    };
  })(),
};
