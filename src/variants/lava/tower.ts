// The tower of discs and ropes, built the same on every page from the seed, and the lava height (level()).
// Careful: level() follows the clock (S.t0) plus what the host added (S.extra).
import * as THREE from 'three';
import { G, rng, V, rr } from '../../core.ts';
import { Batch, mats } from '../../world/build.ts';
import { S, PAUSE, CALM, RING, tower, STEP, setTower, DISC, X, A, B } from './state.ts';

// how high the lava stands. extra: seconds the host has hurried it along
export const level = () => {
  if (!S?.round) {
    return -1;
  }
  const s = Math.max(0, (S.phase == 'end' ? S.end - PAUSE : G.time) - S.t0 - CALM) + S.extra;
  return -0.6 + 0.5 * s + 0.003 * s * s;
};

// ---------- the tower ----------
// the clearest place near the middle
function clearest() {
  let best = [0, 0],
    top = 1e9;
  const b = G.world.bounds;
  for (let x = -14; x <= 14; x += 7) {
    for (let z = -14; z <= 14; z += 7) {
      if (Math.abs(x) + RING + 3 > b.x || Math.abs(z) + RING + 3 > b.z) {
        continue;
      }
      let n = Math.hypot(x, z) * 0.6;
      for (let a = 0; a < 16; a++) {
        for (let y = 1; y < 36; y += 3) {
          if (G.world.solid(x + Math.cos(a * 0.393) * RING, y, z + Math.sin(a * 0.393) * RING)) {
            n++;
          }
        }
      }
      if (n < top) {
        top = n;
        best = [x, z];
      }
    }
  }
  return best;
}
function discMesh(r, c, spring) {
  const b = new Batch();
  b.cyl(c, r, r * 0.92, 0.34, 0, -0.17, 0, 0.07, 18);
  b.cyl('#fff6e6', r * 0.82, r * 0.82, 0.06, 0, 0.01, 0, 0, 18);
  b.cyl('#3b2b66', r * 0.6, r * 0.3, 0.34, 0, -0.5, 0, 0.05, 12);
  for (let i = 0; i < 6; i++) {
    b.box(
      '#ffcb1f',
      0.22,
      0.16,
      0.22,
      Math.cos(i * 1.047) * r * 0.93,
      -0.18,
      Math.sin(i * 1.047) * r * 0.93,
      0.03,
      -i * 1.047,
    );
  }
  if (spring) {
    b.thing('common_pad', 0, 0.03, 0, 0, 0.5);
  }
  return b.mesh(mats.decor, true);
}
// where a disc is at this moment. Sideways, in and out, or up and down: never far enough to get out of reach
export function where(d, t, out) {
  const k = Math.sin(t * d.w + d.ph);
  const a = d.a + (d.kind == 0 ? k * 0.2 : 0);
  // the ones under the top only swing outwards, or heads would hit it
  const slide = d.high ? Math.abs(k) : k;
  const r = d.out + (d.kind == 1 ? slide : 0);
  const y = d.base + (d.kind == 2 ? k * 0.18 : 0);
  return out.set(tower.cx + Math.cos(a) * r, y, tower.cz + Math.sin(a) * r);
}
// Makes discs, ropes, flag and lava from the seed; at: a centre a late joiner was told
export function build(seed, at?) {
  drop();
  const f = rng(seed ^ 0x1a7a),
    map = G.world.map,
    [cx, cz] = at || clearest(),
    lid = (map.roof || 58) - 5;
  const levels = Math.max(5, Math.min(18, Math.floor((lid - STEP) / STEP))),
    a0 = f() * 6.28;
  setTower({ cx, cz, discs: [], ropes: [], top: STEP + levels * STEP, map });
  // the way up is kept free: a roof or a wall among the discs would make the climb a dead end
  G.world.keepFree?.((x, y, z) => y > 0.5 && y < lid + 5 && Math.hypot(x - cx, z - cz) < RING + DISC + 1.5);
  const COL = ['#ee2f78', '#ff8a1e', '#ffcb1f', '#35c46a', '#2f6df6', '#7c3df0'];
  const add = (o, size, spring) => {
    const d = { i: tower.discs.length, r: size, hp: 2, until: 0, fuse: 0, sunk: false, pad: null, ...o };
    const q = where(d, 0, V());
    Object.assign(d, {
      x: q.x,
      y: q.y,
      z: q.z,
      post: { x: q.x, z: q.z, r: size, y: q.y - 0.55, h: q.y },
      mesh: discMesh(size, COL[d.i % 6], spring),
    });
    d.mesh.position.copy(q);
    X.layer.add(d.mesh);
    map.posts.push(d.post);
    if (spring) {
      d.pad = { p: q.clone(), r: 0.9, up: 17.5 * Math.sqrt(G.air) };
      map.pads.push(d.pad);
    }
    tower.discs.push(d);
    return d;
  };
  // two ways round, opposite each other
  const ways = [[], []];
  for (let i = 0; i < levels; i++) {
    for (let w = 0; w < 2; w++) {
      const spring = i % 6 == 3 + w,
        o = {
          a: a0 + i * 0.86 + w * Math.PI,
          out: RING + (f() - 0.5) * 0.6,
          base: STEP + i * STEP,
          kind: spring ? 2 : (i + w) % 3,
          w: 0.8 + f() * 0.7,
          ph: f() * 6.28,
          high: i >= levels - 2,
        };
      ways[w].push(add(o, DISC + (f() - 0.5) * 0.3, spring));
    }
  }
  add({ a: 0, out: 0, base: tower.top, kind: 3, w: 0, ph: 0 }, 4.4, false).hp = 1e9;
  // ropes are the short cut: they hang still from balloons between the two ways
  const b = new Batch();
  for (let j = 4; j < levels; j += 3) {
    const w = ((j / 3) | 0) % 2,
      up = ways[w][j],
      low = ways[1 - w][j - 3];
    const x = (up.x + low.x) / 2,
      z = (up.z + low.z) / 2,
      y0 = low.base - 0.4,
      y1 = up.base + 1.6;
    tower.ropes.push({ x, z, y0, y1 });
    b.beam('#c9935a', 0.11, [x, y0, z], [x, y1 + 1.4, z], 0.04, 6);
    for (let y = y0 + 0.5; y < y1; y += 1.1) {
      b.ball('#8d5a2e', 0.22, x, y, z, 0.035, 0.7, 8);
    }
    b.thing('extra_balloon', x, y1 + 1.1, z, j * 2.4, 1.05, COL[j % 6]);
  }
  tower.rig = b.mesh(mats.decor, true);
  // the flag on top, what everybody is after
  const g = new Batch();
  g.cyl('#fff6e6', 0.12, 0.16, 5, cx, tower.top + 2.5, cz, 0.05, 8);
  g.thing('common_flag', cx, tower.top + 4.2, cz, 0, 1, '#ee2f78').thing('common_flagtop', cx, tower.top + 5, cz);
  g.cyl('#ffcb1f', 2, 2.2, 0.1, cx, tower.top + 0.04, cz, 0.03, 20);
  tower.flag = g.mesh(mats.decor, true);
  tower.lava = lavaMesh();
  X.layer.add(tower.rig, tower.flag, tower.lava);
}
function lavaMesh() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d'),
    f = rng(7);
  cv.width = cv.height = 128;
  c.fillStyle = '#ff5a1f';
  c.fillRect(0, 0, 128, 128);
  const blobs: [colour: string, count: number, radius: number][] = [
    ['#ff8a1e', 22, 15],
    ['#ffcb1f', 13, 8],
    ['#c81f3a', 14, 9],
  ];
  for (const [col, n, r] of blobs) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = f() * 128,
        y = f() * 128,
        s = r * (0.5 + f() * 0.7);
      for (const dx of [-128, 0, 128]) {
        for (const dy of [-128, 0, 128]) {
          c.beginPath();
          c.ellipse(x + dx, y + dy, s, s * 0.65, 0, 0, 6.3);
          c.fill();
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(cv),
    b = G.world.bounds;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(b.x / 7, b.z / 7);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(b.x * 2 + 8, b.z * 2 + 8).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }),
  );
  m.position.y = -1;
  m.frustumCulled = false;
  return m;
}
// Puts a disc into or out of the world's ground
export function standing(d, on) {
  const L = tower.map.posts,
    i = L.indexOf(d.post);
  if (on && i < 0) {
    L.push(d.post);
  } else if (!on && i >= 0) {
    L.splice(i, 1);
  }
  if (d.pad) {
    const P = tower.map.pads,
      j = P.indexOf(d.pad);
    if (on && j < 0) {
      P.push(d.pad);
    } else if (!on && j >= 0) {
      P.splice(j, 1);
    }
  }
}
// Removes the tower
export function drop() {
  if (!tower) {
    return;
  }
  for (const d of tower.discs) {
    standing(d, false);
    d.mesh.removeFromParent();
    d.mesh.traverse((m) => m.geometry?.dispose());
  }
  for (const o of [tower.rig, tower.flag, tower.lava]) {
    o.removeFromParent();
    o.traverse((m) => m.geometry?.dispose());
  }
  tower.lava.material.map.dispose();
  tower.lava.material.dispose();
  setTower(null);
}
// A disc goes with a bang
export function blowUp(d) {
  standing(d, false);
  d.mesh.visible = false;
  d.fuse = 0;
  A.set(d.x, d.y - 0.2, d.z);
  G.fx?.explode?.(A, 2.4);
  for (let i = 14; i--;) {
    G.fx?.cube?.({
      p: A.clone().add(B.set(rr(-d.r, d.r), 0, rr(-d.r, d.r))),
      v: V(rr(-8, 8), rr(1, 10), rr(-8, 8)),
      s: rr(0.15, 0.4),
      c: i % 2 ? '#fff6e6' : '#ee2f78',
      life: 1.2,
      g: 22,
    });
  }
}
// All discs back, before a round
export function mend() {
  for (const d of tower.discs) {
    d.until = d.fuse = 0;
    d.sunk = false;
    if (d.r < 4) {
      d.hp = 2;
    }
    d.mesh.visible = true;
    d.mesh.scale.setScalar(1);
    standing(d, true);
  }
}
