// The wall blocks round a base as instanced meshes. A wall is a bit mask (12 bits twice over), setMask draws the change.
import { V } from '../../core.ts';
import { G, base, wall, COLS, N, made, COL, X, M4, T, Q, S, HP } from './state.ts';

// Where the blocks of a wall stand
export function cells(t) {
  const W = G.world,
    at = base[t],
    C = wall[t].cells;
  C.length = 0;
  for (const [x, z] of COLS) {
    const wx = Math.floor(at.x + x) + 0.5,
      wz = Math.floor(at.z + z) + 0.5,
      y = W.ground(wx, wz, at.y + 1.2);
    // not where the map has no floor, or something already stands
    const ok = Math.abs(y - at.y) < 1.3 && !W.solid(wx, y + 0.5, wz) && !W.solid(wx, y + 1.5, wz);
    for (let h = 0; h < 2; h++) {
      C.push(ok ? V(wx, y + h + 0.5, wz) : null);
    }
  }
  for (let i = 0; i < N; i++) {
    const k = t * N + i;
    made.blocks.setColorAt(k, COL.set(X.TEAMC[t]).multiplyScalar(i % 4 < 2 ? 1 : 0.82));
  }
  made.blocks.instanceColor.needsUpdate = true;
}
// Places one block, k counts over both walls
export function drawBlock(k, s) {
  const t = k < N ? 0 : 1,
    c = wall[t].cells[k % N];
  made.blocks.setMatrixAt(
    k,
    M4.compose(c || T.set(0, -99, 0), Q.identity(), S.setScalar(c ? Math.max(0.001, s) : 0.001)),
  );
  made.blocks.instanceMatrix.needsUpdate = true;
}
// which blocks stand: collision goes with the look
export function setMask(t, mask, quiet) {
  const w = wall[t];
  if (!made) {
    w.mask = mask;
    return;
  }
  const posts = (made.map ||= G.world.map).posts;
  let built = 0,
    broke = null;
  for (let i = 0; i < N; i++) {
    const bit = 2 ** i,
      on = !!(mask & bit) && !!w.cells[i],
      c = w.cells[i];
    if (on && !w.posts[i]) {
      posts.push((w.posts[i] = { x: c.x, z: c.z, r: 0.56, y: c.y - 0.5, h: c.y + 0.5 }));
      w.hp[i] = HP;
      made.pop[t * N + i] = quiet ? 1 : -(i % 7) * 0.04;
      drawBlock(t * N + i, quiet ? 1 : 0);
      built++;
    } else if (!on) {
      if (w.posts[i]) {
        const j = posts.indexOf(w.posts[i]);
        if (j >= 0) {
          posts.splice(j, 1);
        }
        w.posts[i] = null;
        broke = c;
        if (!quiet) {
          crumble(t, c);
        }
      }
      made.pop[t * N + i] = 1;
      drawBlock(t * N + i, 0);
    }
  }
  w.mask = mask;
  if (!quiet && broke) {
    smash(broke);
  } else if (!quiet && built) {
    X.sound('rebuild', base[t]);
  }
}
const vel = V();
function crumble(t, c) {
  G.fx?.puff?.({ p: c, s: 0.8, c: '#fff3c0', c2: X.TEAMC[t], grow: 0.3, life: 0.45 });
  for (let i = 0; i < 6; i++) {
    vel.set(Math.random() * 12 - 6, 3 + Math.random() * 9, Math.random() * 12 - 6);
    G.fx?.cube?.({
      p: c,
      v: vel,
      s: 0.12 + Math.random() * 0.2,
      c: i % 3 ? X.TEAMC[t] : '#fff6e6',
      g: 24,
      b: 0.4,
      life: 1.4,
      fl: c.y - 1.4,
    });
  }
}
function smash(at) {
  X.sound('crack', at);
  G.fx?.ring?.(at, 2.6, 0.25, '#fff3c0', 0);
  const me = G.self();
  if (me && me.p.distanceTo(at) < 18) {
    G.fx?.shake?.(0.22);
  }
}
