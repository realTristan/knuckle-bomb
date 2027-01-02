// The duel arena: 32 by 42 m, two ends that are exact half turns of each other.
// Only the south half is written down, `both` puts every block on the other side too.
import { Group } from 'three';
import { G, V } from '../core.ts';
import { Plan, Batch, newMap, land, palm, spot, mats } from './build.ts';

const W = 16,
  L = 21,
  WALL = 10;
const INK = '#1c1230',
  YEL = '#ffcb1f',
  CREAM = '#fff6e6';
// one colour for the south end, one for the north end, so you always know where you are
const USUAL = {
  wall: ['#ff7fa6', '#5f9dff'],
  shield: ['#ff8a1e', '#7c3df0'],
  pane: ['#f5547f', '#2f6df6'],
  tower: ['#ffa94a', '#23a99b'],
  low: ['#ffc94d', '#4fd0b0'],
  glass: ['#ffe27a', '#8ff0ff'],
};

/** Builds the duel arena of a map. */
export const duel = () => arena({ kind: 'duel' });

// o.skin: other colours, as above. mid: three for the stand in the middle, tiles: [floor, south, north, ring, disc]
// cover(both, hole, capped, skin): other covers in place of the usual ones. ground(m, g): another floor around it.
// out(m, b, twice): what looks over the wall, twice(f) calls f(x => x side, turn) for both ends. lamps: no corner lights when 0
export function arena(o) {
  const SKIN = { ...USUAL, ...o.skin },
    MID = o.mid || ['#ffb52e', YEL, '#ffd968'],
    [T0, T1, T2, T3, T4] = o.tiles || ['#fff1dc', '#ffe0e6', '#dceaff', INK, '#ffe7b8'];
  const m = newMap(o.kind, W, L, Infinity);
  m.roof = 10;
  m.land = o.land || [25, 30];

  // walls nobody can break or leave. The bound runs along their inner face, the blocks sit just outside it.
  const wall = new Plan('walls', { hard: 1 });
  for (let y = 0; y < WALL; y++) {
    for (let x = -W - 1; x <= W; x++) {
      for (let z = -L - 1; z <= L; z++) {
        const side = x == -W - 1 || x == W,
          end = z == -L - 1 || z == L;
        if (!side && !end) {
          continue;
        }
        let c;
        if (side) {
          if (z < 0) {
            c = -1 - z;
          } else {
            c = z;
          }
        } else if (x < 0) {
          c = -1 - x;
        } else {
          c = x;
        }
        const post = c % 6 == 5 || (side && end);

        let colour2;
        if (y == WALL - 1 || y == 0) {
          colour2 = CREAM;
        } else if (y == 1) {
          colour2 = INK;
        } else if (post) {
          colour2 = CREAM;
        } else {
          colour2 = SKIN.wall[z < 0 ? 1 : 0];
        }
        wall.set(x, y, z, colour2);
      }
    }
  }

  const cover = new Plan('cover');
  const both = (x, y, z, w, h, d, c, o: { bx?: number; bz?: number; [more: string]: any } = {}) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          const a = x + i,
            b = z + k,
            q = typeof c === 'function' ? c(i, j, k) : c,
            [s, n] = Array.isArray(q) ? q : [q, q];
          cover.set(a, y + j, b, s, o);
          cover.set(-1 - a, y + j, -1 - b, n, { ...o, bx: -(o.bx || 0), bz: -(o.bz || 0) });
        }
      }
    }
  };
  const hole = (x, y, z, w, h, d) => {
    for (let j = 0; j < h; j++) {
      for (let k = 0; k < d; k++) {
        for (let i = 0; i < w; i++) {
          cover.del(x + i, y + j, z + k);
          cover.del(-1 - x - i, y + j, -1 - z - k);
        }
      }
    }
  };
  const capped = (c, top) => (i, j) => (j == top ? CREAM : c);

  // middle: a stand you can run through, with a stub on top so nobody owns it
  both(-4, 0, 2, 8, 3, 1, (i) => (i % 7 ? MID[0] : INK));
  hole(-1, 1, 2, 2, 2, 1);
  both(-4, 3, 0, 8, 1, 3, (i, j, k) => {
    if (k == 2) {
      return CREAM;
    }
    if ((i + k) % 2) {
      return MID[1];
    }
    return MID[2];
  });
  both(-1, 4, 0, 2, 2, 1, (i, j) => (j ? CREAM : '#ee2f78'));
  // the way up, solid underneath
  for (let i = 0; i < 4; i++) {
    if (i) {
      both(-7 + i, 0, 3, 1, i, 2, SKIN.low);
    }
    both(-7 + i, i, 3, 1, 1, 2, i % 2 ? MID[2] : MID[1], { a: 0.5, bx: 1 });
  }
  both(-3, 0, 3, 2, 4, 2, capped(SKIN.low, 3));
  // in front of the spawn: a shield, and a gate on the right of it
  // with a banana grin on it, as that is what you look at during the countdown
  const grin = ['..YYYY..', '.YY..YY.', '.Y....Y.'];
  both(-4, 0, 15, 8, 4, 1, (i, j) => {
    if (j == 3) {
      return CREAM;
    }
    if (grin[j][i] == 'Y') {
      return YEL;
    }
    return SKIN.shield;
  });
  both(4, 3, 15, 3, 1, 1, CREAM);
  both(7, 0, 15, 1, 5, 1, capped(SKIN.shield, 4));
  (o.cover || usual)(both, hole, capped, SKIN);
  m.plans = [wall, cover];

  const g = new Batch(),
    b = new Batch();
  if (o.ground) {
    o.ground(m, g);
  } else {
    land(g, ...m.land);
  }
  const flat = (c, w, d, x, z, y) => g.box(c, w, 0.04, d, x, y - 0.02, z, 0);
  flat(T0, W * 2, L * 2, 0, 0, 0.03);
  for (let i = 0; i < W; i++) {
    for (let k = 0; k < L; k++) {
      if ((i + k) % 2) {
        flat(k * 2 < L - 1 ? T2 : T1, 2, 2, i * 2 - W + 1, k * 2 - L + 1, 0.045);
      }
    }
  }
  for (const s of [1, -1]) {
    flat(s > 0 ? SKIN.wall[0] : SKIN.wall[1], 5, 0.4, 0, s * 16.9, 0.06);
    flat(CREAM, 0.5, 26, s * 14.9, 0, 0.06);
  }
  g.cyl(T3, 7.6, 7.6, 0.04, 0, 0.045, 0, 0, 48);
  g.cyl(T4, 7.3, 7.3, 0.04, 0, 0.06, 0, 0, 48);

  // things that look over the wall
  const twice = (f) => {
    f(1, 0);
    f(-1, Math.PI);
  };
  (o.out || palms)(m, b, twice);
  if (o.lamps !== 0) {
    for (const x of [-W - 0.5, W + 0.5]) {
      for (const z of [-L - 0.5, L + 0.5]) {
        // the post leans back from its own foot, the lamp hangs towards the arena
        const a = Math.atan2(-x, -z);
        b.thing('match_lamp', x + Math.sin(a) * 0.25, WALL, z + Math.cos(a) * 0.25, a);
      }
    }
  }
  m.root.add(g.mesh(mats.ground), b.mesh(mats.decor, true));
  const geo = !o.out && G.assets?.geo?.banana;
  if (geo) {
    for (const s of [1, -1]) {
      geo.computeBoundingBox();
      const o = G.assets.mesh('banana'),
        z = geo.boundingBox.getSize(V()),
        c = geo.boundingBox.getCenter(V()),
        k = 5 / Math.max(z.x, z.y, z.z),
        q = new Group();
      o.scale.setScalar(k);
      o.position.copy(c).multiplyScalar(-k);
      q.add(o);
      q.position.set(0, WALL + 1.6, s * (L + 0.5));
      m.root.add(q);
    }
  }

  m.spots = { duel: [spot(0, 0, 19.4, 0), spot(0, 0, -19.4, Math.PI)], banana: V(0, 4, 2) };
  m.spawns = m.spots.duel;
  for (const k of ['sky', 'hemi', 'sea', 'stars', 'air', 'tick', 'slick', 'own']) {
    if (o[k] !== undefined) {
      m[k] = o[k];
    }
  }
  return m;
}
function palms(m, b) {
  const out = { posts: [] };
  for (const [x, z, h, a] of [
    [-20, 11, 12.5, 1],
    [20.5, 3, 13.5, 4],
    [-11, -25, 13, 3],
    [10, 25, 12.6, 0],
  ]) {
    palm(b, out, x, z, h, a);
    palm(b, out, -x, -z, h, a + Math.PI);
  }
}
function usual(both, hole, capped, SKIN) {
  // between the middle and the spawn: a low wall to slide behind on one side, a pillar on the other
  both(-3, 0, 9, 4, 2, 1, capped(SKIN.low, 1));
  both(5, 0, 9, 2, 5, 2, capped(SKIN.tower, 4));
  // left lane: a wall with a window to peek through
  both(-14, 0, 9, 6, 4, 1, capped(SKIN.pane, 3));
  hole(-13, 1, 9, 4, 2, 1);
  // right lane: a tall wall close to the side, good for wall jumps, with glass in the middle
  both(11, 0, 3, 1, 5, 7, capped(SKIN.tower, 4));
  both(11, 1, 5, 1, 2, 3, SKIN.glass, { glass: 1 });
  // low things to slide to
  both(5, 0, 5, 3, 2, 1, capped(SKIN.low, 1));
  both(-10, 0, 16, 2, 2, 2, capped(SKIN.low, 1));
  both(-15, 0, -1, 4, 2, 1, capped(SKIN.low, 1));
  both(-15, 0, 0, 4, 2, 1, capped(SKIN.low, 1));
  both(-12, 0, 4, 1, 3, 2, capped(SKIN.pane, 2));
}
