// A coarse map of places to stand, built once per arena from the world's own floor samples.
// Links are walked, dropped down, jumped up with the jetpack, or leapt from roof to roof.
// makeNav(world) is called by bots/manager.ts (ready) and zombies; the result has nodes, nearest, path and block.
// State: per map, inside the returned object. Only whoever runs the bots or zombies (the host) needs it.
// Careful: it measures the map once. Doors and areas that open later go through map.shut/rev; a map where the floor
// changes otherwise needs a new nav. Reach upwards depends on gravity (G.air), tuned to the jetpack in player/tuning.ts.
import { G, V } from '../core.ts';
import { FLOAT, WADE, surface } from '../world/water.ts';

/** How path() should go: lava = low places cost much, high = any place above `over`, drive = streets only, now = match time. */
interface PathWish {
  lava?: boolean;
  high?: boolean;
  drive?: boolean;
  now?: number;
  over?: number;
}

const GAP = 3,
  MAX = 9000;
export const WALK = 0,
  DROP = 1,
  UP = 2,
  LEAP = 3;
const q = V(),
  DIRS = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];

// a map with closed areas (maps/areas.js) is measured with all of them open, path() and nearest() leave out what is closed
export const makeNav = (W) => (W.map?.whole ? W.map.whole(() => measure(W)) : measure(W));
function measure(W) {
  const nx = Math.floor((W.bounds.x - 1) / GAP),
    nz = Math.floor((W.bounds.z - 1) / GAP),
    wide = nx * 2 + 1,
    deep = nz * 2 + 1;
  // with less gravity they get up higher
  const REACH_UP = Math.min(16, 11 / Math.sqrt(G.air)),
    wet = !!W.map?.hazard,
    nodes = [],
    cols = Array.from({ length: wide * deep }, () => []);
  // in deep water they swim at the surface, the sand below is no place to stand
  const swim = surface() - FLOAT,
    shore = surface() - WADE,
    sea = surface() > 0,
    floor = (x, z, y) => {
      const g = W.ground(x, z, y);
      return sea && g < shore && y > swim - 0.1 ? swim : g;
    };
  const free = (x, y, z) => W.free(q.set(x, y + 0.02, z));
  const col = (i, k) => (i < 0 || k < 0 || i >= wide || k >= deep ? null : cols[i + k * wide]);

  for (let k = 0; k < deep; k++) {
    for (let i = 0; i < wide; i++) {
      const x0 = (i - nx) * GAP,
        z0 = (k - nz) * GAP;
      for (let top = 60, n = 0; n < 40 && nodes.length < MAX; n++) {
        const y0 = floor(x0, z0, top);
        // the middle first, then a step to each side
        for (const [dx, dz] of [
          [0, 0],
          [0.9, 0],
          [-0.9, 0],
          [0, 0.9],
          [0, -0.9],
        ]) {
          const x = x0 + dx,
            z = z0 + dz,
            y = floor(x, z, y0 + 0.6);
          if (Math.abs(y - y0) > 1 || W.hazard?.(x, y, z) || !free(x, y, z)) {
            continue;
          }
          const a = { i: nodes.length, x, y, z, c: i, k, wet: sea && y == swim, to: [], kind: [], cost: [] };
          nodes.push(a);
          cols[i + k * wide].push(a);
          break;
        }
        if (y0 <= 0 || (sea && y0 == swim)) {
          break;
        }
        top = y0 - 1;
      }
    }
  }
  const link = (a, b, kind, cost) => {
    a.to.push(b.i);
    a.kind.push(kind);
    a.cost.push(cost);
  };
  // follow the floor from a to b without a step that is too high or a drop
  function walk(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(d / 0.6);
    let y = a.y;
    for (let i = 1; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n,
        g = floor(x, z, y + 1);
      if (y - g > 1.1 || W.hazard?.(x, g, z) || !free(x, g, z)) {
        return false;
      }
      y = g;
    }
    return Math.abs(y - b.y) < 0.6;
  }
  const lane = (a, b, y) => {
    const d = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(d / 0.9);
    for (let i = 0; i <= n; i++) {
      if (!free(a.x + ((b.x - a.x) * i) / n, y, a.z + ((b.z - a.z) * i) / n)) {
        return false;
      }
    }
    return true;
  };
  const shaft = (a, y) => {
    for (let h = a.y + 1.2; h < y; h += 1.5) {
      if (!free(a.x, h, a.z)) {
        return false;
      }
    }
    return true;
  };
  for (const a of nodes) {
    DIRS.forEach(([dx, dz], dir) => {
      const list = col(a.c + dx, a.k + dz);
      if (!list) {
        return;
      }
      if (dir < 4) {
        for (const b of list) {
          const d = Math.hypot(b.x - a.x, b.z - a.z),
            dy = b.y - a.y;
          if (Math.abs(dy) < 3.4 && (walk(a, b) || walk(b, a))) {
            link(a, b, WALK, d);
            link(b, a, WALK, d);
            continue;
          }
          const up = dy > 0 ? b : a,
            low = dy > 0 ? a : b,
            h = Math.abs(dy);
          if (h > 20 || !lane(up, low, up.y + 0.4) || !shaft(low, up.y)) {
            continue;
          }
          link(up, low, h < 1.2 ? LEAP : DROP, d + 1 + h * 0.3);
          if (h < REACH_UP) {
            link(low, up, h < 1.2 ? LEAP : UP, d + 3 + h * 1.6);
          }
        }
      }
      // over a street, from one roof to the next
      // or over water, from one deck to the next
      if ((a.y > 4 && dir % 2 == 0) || wet) {
        for (let n = 2; n < (wet && dir % 2 == 0 ? 6 : 5) / (wet && dir % 2 ? 1.25 : 1); n++) {
          const far = col(a.c + dx * n, a.k + dz * n);
          if (!far) {
            break;
          }
          const b = far.find((t) => (t.y > 3 || wet) && a.y - t.y < 10 && t.y - a.y < 2.5);
          if (!b) {
            continue;
          }
          const gap = col(a.c + dx, a.k + dz).every((t) => t.y < a.y - 2);
          if (gap && lane(a, b, Math.max(a.y, b.y) + 1.2)) {
            link(a, b, LEAP, n * GAP * (dir % 2 ? 1.7 : 1.2) + 4);
          }
          break;
        }
      }
    });
  }

  // ---------- search
  const N = nodes.length,
    g = new Float32Array(N),
    from = new Int32Array(N),
    via = new Int8Array(N),
    seen = new Int32Array(N),
    shut = new Int32Array(N);
  const heap = new Int32Array(N * 12),
    f = new Float32Array(N * 12),
    bad = new Map();
  let run = 0,
    size = 0;
  const M = W.map,
    off = new Uint8Array(N),
    open = [...nodes];
  let rev = -1;
  function look() {
    if (!M?.shut || rev == M.rev) {
      return;
    }
    rev = M.rev;
    open.length = 0;
    for (const n of nodes) {
      if (!(off[n.i] = M.shut(n.x, n.z) ? 1 : 0)) {
        open.push(n);
      }
    }
  }
  function push(i, v) {
    if (size >= heap.length) {
      return;
    }
    let k = size++;
    while (k > 0) {
      const u = (k - 1) >> 1;
      if (f[u] <= v) {
        break;
      }
      heap[k] = heap[u];
      f[k] = f[u];
      k = u;
    }
    heap[k] = i;
    f[k] = v;
  }
  function pull() {
    const out = heap[0],
      i = heap[--size],
      v = f[size];
    let k = 0;
    for (;;) {
      let c = k * 2 + 1;
      if (c >= size) {
        break;
      }
      if (c + 1 < size && f[c + 1] < f[c]) {
        c++;
      }
      if (f[c] >= v) {
        break;
      }
      heap[k] = heap[c];
      f[k] = f[c];
      k = c;
    }
    heap[k] = i;
    f[k] = v;
    return out;
  }
  function nearest(p, low) {
    look();
    const i = Math.round(p.x / GAP) + nx,
      k = Math.round(p.z / GAP) + nz;
    let best = null,
      bs = 1e9;
    for (let r = 1; r < 5 && !best; r += 2) {
      for (let a = -r; a <= r; a++) {
        for (let b = -r; b <= r; b++) {
          const list = col(i + a, k + b);
          if (list) {
            for (const n of list) {
              if ((low && n.y > 1.2) || off[n.i]) {
                continue;
              }
              const dy = n.y - p.y,
                s = Math.hypot(n.x - p.x, n.z - p.z) + (dy > 1.2 ? dy * 4 : -dy * 1.5);
              if (s < bs) {
                bs = s;
                best = n;
              }
            }
          }
        }
      }
    }
    return best;
  }
  // fills out with node * 4 + kind. lava: low places cost a lot. high: any place above the lava will do. drive: streets only
  function path(a, b, out, { lava, high, drive, now, over }: PathWish = {}) {
    out.length = 0;
    if (!a || (!b && !high)) {
      return false;
    }
    look();
    run++;
    size = 0;
    seen[a.i] = run;
    g[a.i] = 0;
    from[a.i] = -1;
    push(a.i, 0);
    let end = -1;
    while (size) {
      const i = pull(),
        n = nodes[i];
      if (shut[i] == run) {
        continue;
      }
      shut[i] = run;
      if (high ? n.y > (over ? over + 0.3 : 3.5) : n === b) {
        end = i;
        break;
      }
      for (let e = 0; e < n.to.length; e++) {
        const j = n.to[e],
          t = nodes[j];
        if (shut[j] == run || off[j] || (drive && (n.kind[e] != WALK || t.y > 1.2))) {
          continue;
        }
        let c = g[i] + n.cost[e];
        if (lava && !high && t.y < (over || 1.5)) {
          c += 40;
        }
        if (bad.size && bad.get(i * MAX + j) > now) {
          c += 60;
        }
        if (seen[j] == run && g[j] <= c) {
          continue;
        }
        seen[j] = run;
        g[j] = c;
        from[j] = i;
        via[j] = n.kind[e];
        push(j, c + (high ? 0 : Math.hypot(t.x - b.x, t.y - b.y, t.z - b.z)));
      }
    }
    if (end < 0) {
      return false;
    }
    for (let i = end; i >= 0; i = from[i]) {
      out.push(i * 4 + (from[i] < 0 ? 0 : via[i]));
    }
    out.reverse();
    return true;
  }
  return {
    nodes,
    nearest,
    path,
    // the places of the areas that are open
    get open() {
      look();
      return open;
    },
    // this link did not work out: avoid it for a while
    block(a, b, until) {
      if (bad.size > 300) {
        bad.clear();
      }
      bad.set(a * MAX + b, until);
    },
  };
}
