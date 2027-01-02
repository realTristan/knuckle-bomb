// What a jetpack leaves behind. One pool and one draw call (two with the outline) per kind, made when first seen.
// Used by game.ts (matches) and extras/locker.ts. Numbers are places in LISTS.trail.
import * as THREE from 'three';
import { G, PAL, rr } from '../core.ts';
import { paint } from '../rules.ts';
import { ball, star, slab, skin } from './models.ts';
import { geo as sculpted } from '../things.ts';
import { mats } from '../world/build.ts';
import { GRAND } from './smoke.ts';

const MAX = 90,
  MANY = ['#ff3d7f', '#ffcb1f', '#4be1ff', '#7cf08a', '#b58cff', '#ff8a1e'];
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = new THREE.Vector3(),
  P = new THREE.Vector3(),
  C = new THREE.Color();
// every: seconds between two, life, fall: metres a second squared, size(k) over its life 0..1
const KINDS = [
  null,
  {
    every: 0.09,
    life: 1.4,
    fall: -1.2,
    drag: 2.5,
    size: (k) => (0.5 + k * 0.7) * (k > 0.92 ? (1 - k) * 12 : 1),
    spin: 0,
  },
  { every: 0.05, life: 0.9, fall: 11, drag: 0.5, size: (k) => 1.2 * (1 - k * k), spin: 5, tint: true },
  { every: 0.14, life: 1.5, fall: 2.5, drag: 2, size: (k) => Math.min(1, k * 8, (1 - k) * 4), spin: 0 },
  { every: 0.08, life: 1, fall: 2, drag: 2, size: (k) => Math.min(1, k * 10) * (1 - k * k), spin: 4 },
  { every: 0.03, life: 1.3, fall: 4, drag: 3, size: (k) => Math.min(1, (1 - k) * 4), spin: 9, tint: true },
  {
    every: 0.13,
    life: 1.1,
    fall: -0.8,
    drag: 3,
    size: (k) => (0.4 + k * 1.5) * Math.min(1, (1 - k) * 3),
    spin: 0,
    tint: true,
    flat: true,
  },
];
// 13, for creators: hearts and play buttons that float up like on a stream
KINDS[13] = {
  every: 0.11,
  life: 1.4,
  fall: -2.2,
  drag: 2.4,
  size: (k) => Math.min(1, k * 9, (1 - k) * 3),
  spin: 0,
};
function likes(): any[] {
  const shape = (pts: (s: THREE.Shape) => void) => {
    const s = new THREE.Shape();
    pts(s);
    return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04);
  };
  const heart = shape((s) => {
    s.moveTo(0, -0.2);
    s.bezierCurveTo(-0.34, 0.02, -0.2, 0.27, 0, 0.1);
    s.bezierCurveTo(0.2, 0.27, 0.34, 0.02, 0, -0.2);
  });
  const tri = shape((s) => {
    s.moveTo(-0.05, -0.065);
    s.lineTo(0.08, 0);
    s.lineTo(-0.05, 0.065);
    s.closePath();
  });
  return [
    [heart, '#ff3d7f', -0.16, 0.08, 0],
    [slab(0.34, 0.24, 0.06, 0.06), '#f0232f', 0.2, -0.14, 0],
    [tri, '#ffffff', 0.2, -0.14, 0.02],
    [tri.clone(), '#ffffff', 0.2, -0.14, -0.02],
  ];
}
/** Seconds between two puffs of trail i. */
export const everyOf = (i) => KINDS[i]?.every || GRAND[i]?.every || 1;
function shape(i) {
  if (i == 1) {
    return {
      geo: ball(0.22),
      mat: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec3 N, P; void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; P = m.xyz; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `varying vec3 N, P; void main() {
        vec3 n = normalize(N), v = normalize(-P); float e = smoothstep(.55, .62, 1. - abs(dot(n, v))), g = step(.93, dot(n, normalize(v + vec3(-.5, .8, .3))));
        gl_FragColor = vec4(mix(vec3(.6, .9, 1.) + .25 * n, vec3(1.), g), .18 + e * .65 + g * .8); }`,
      }),
    };
  }
  if (i == 3) {
    const [geo, ink] = sculpted('bits_duckling');
    return { geo, ink, mat: mats.decor, line: mats.ink };
  }
  const g = paint(solid(i));
  return { geo: g.geo, ink: g.ink, mat: skin() };
}
// the painted pieces of the solid trails: paint drops (2), ducks (3), stars (4), confetti (5), smoke rings (6)
function solid(i: number): any[] {
  const white = '#ffffff';
  if (i == 13) {
    return likes();
  }
  if (i == 2) {
    return [
      [ball(0.16, 1, 0.85, 1, 9), white],
      [ball(0.08, 1, 1, 1, 7), white, 0.14, 0.08, 0],
      [ball(0.06, 1, 1, 1, 7), white, -0.1, -0.13, 0.05],
    ];
  }
  if (i == 4) {
    return [[star(0.26, 0.12, 0.08), PAL.yel]];
  }
  return i == 5 ? [[slab(0.2, 0.13, 0.04, 0.02), white]] : [[new THREE.TorusGeometry(0.26, 0.075, 7, 16), white]];
}
/** The pools of one scene: emit, update, clear. */
export function makeTrails(scene) {
  const pools = [],
    grand = [];
  function pool(i) {
    const { geo, ink, mat, line } = shape(i),
      mesh = new THREE.InstancedMesh(geo, mat, MAX);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (KINDS[i].tint) {
      for (let n = 0; n < MAX; n++) {
        mesh.setColorAt(n, C.set(MANY[0]));
      }
    }
    if (ink) {
      const o = new THREE.InstancedMesh(ink, line || G.assets.INK, MAX);
      o.instanceMatrix = mesh.instanceMatrix;
      o.frustumCulled = false;
      o.count = 0;
      mesh.userData.ink = o;
      scene.add(o);
    }
    scene.add(mesh);
    const bits = Array.from({ length: MAX }, () => ({
      t: 9,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      r: 0,
      s: 1,
      c: 0,
    }));
    return { k: KINDS[i], mesh, bits, next: 0, live: 0 };
  }
  let colour = 0;
  return {
    // yaw: which way the one who leaves it looks. size: of that one
    emit(i, x, y, z, vx, vz, yaw, size = 1) {
      // the prestige ones are several things at once
      if (GRAND[i]) {
        return (grand[i] ||= GRAND[i].make(scene)).emit(x, y, z, vx, vz, yaw, size);
      }
      if (!KINDS[i]) {
        return;
      }
      const q = (pools[i] ||= pool(i)),
        b = q.bits[q.next];
      q.next = (q.next + 1) % MAX;
      b.t = 0;
      b.x = x + rr(-0.18, 0.18);
      b.y = y + rr(-0.1, 0.1);
      b.z = z + rr(-0.18, 0.18);
      b.vx = vx + rr(-0.8, 0.8);
      b.vy = rr(-3.2, -1.4);
      b.vz = vz + rr(-0.8, 0.8);
      b.yaw = yaw;
      b.r = rr(0, 6.28);
      b.s = size * rr(0.8, 1.15);
      b.c = colour = (colour + 1) % MANY.length;
      q.live = q.k.life;
    },
    update(dt) {
      for (const g of grand) {
        g?.update(dt);
      }
      for (const q of pools) {
        if (!q || (q.live <= 0 && !q.mesh.count)) {
          continue;
        }
        q.live -= dt;
        const k = q.k,
          keep = Math.exp(-dt * k.drag);
        let n = 0;
        for (const b of q.bits) {
          if (b.t >= k.life) {
            continue;
          }
          b.t += dt;
          b.vx *= keep;
          b.vz *= keep;
          b.vy = b.vy * keep - k.fall * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          const at = Math.min(1, b.t / k.life),
            s = Math.max(0, k.size(at)) * b.s;
          if (k.flat) {
            E.set(Math.PI / 2 + Math.sin(b.r + b.t * 2) * 0.3, 0, 0);
          } else if (k.spin) {
            E.set(b.r + b.t * k.spin * 0.6, b.yaw + Math.sin(b.r) * 0.6, b.r + b.t * k.spin);
          } else {
            E.set(0, b.yaw + Math.PI, Math.sin(b.r + b.t * 9) * 0.25);
          }
          q.mesh.setMatrixAt(n, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E), S.setScalar(s)));
          if (k.tint) {
            q.mesh.setColorAt(n, C.set(MANY[b.c]));
          }
          n++;
        }
        q.mesh.count = n;
        if (q.mesh.userData.ink) {
          q.mesh.userData.ink.count = n;
        }
        q.mesh.instanceMatrix.needsUpdate = true;
        if (k.tint) {
          q.mesh.instanceColor.needsUpdate = true;
        }
      }
    },
    clear() {
      for (const g of grand) {
        g?.clear();
      }
      for (const q of pools) {
        if (q) {
          for (const b of q.bits) {
            b.t = 9;
          }
          q.live = 0;
          q.mesh.count = 0;
          if (q.mesh.userData.ink) {
            q.mesh.userData.ink.count = 0;
          }
        }
      }
    },
  };
}
