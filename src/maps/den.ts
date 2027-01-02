// The hideout: a tree house on a cliff over the sea, with a loft, a slide, a cave and a corner to shoot in.
// Not one of the maps a match can be played on, js/hideout loads the room into it.
import * as THREE from 'three';
import { Plan, Batch, newMap, fix, spot, mats, INK, YEL, CREAM, PINK, CYAN } from '../world/build.ts';
import { G } from '../core.ts';

export const SCULPTS = ['extra', 'sea', 'train'];

// a box with round edges and smooth shading, for the room and the pieces in it
export function rounded(w, h, d, r = 0.08) {
  r = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const n = r < 0.08 ? 3 : 5,
    g = new THREE.BoxGeometry(w, h, d, n, n, n),
    P = g.attributes.position,
    N = g.attributes.normal,
    half = [w / 2, h / 2, d / 2];
  const p = [0, 0, 0],
    q = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    p[0] = P.getX(i);
    p[1] = P.getY(i);
    p[2] = P.getZ(i);
    for (let j = 0; j < 3; j++) {
      // the cuts of the box move to where the edge bends
      const H = half[j],
        k = Math.round(((p[j] / H + 1) * n) / 2),
        m = Math.min(k, n - k);
      let choice;
      if (m == 0) {
        choice = 0;
      } else if (m == 1 && n == 5) {
        choice = r * 0.3;
      } else {
        choice = r;
      }
      p[j] = (2 * k < n ? -1 : 1) * (H - choice);
      q[j] = p[j] - Math.max(r - H, Math.min(H - r, p[j]));
    }
    const l = Math.hypot(q[0], q[1], q[2]) || 1;
    for (let j = 0; j < 3; j++) {
      p[j] += (q[j] / l) * r - q[j];
      q[j] /= l;
    }
    P.setXYZ(i, p[0], p[1], p[2]);
    N.setXYZ(i, q[0], q[1], q[2]);
  }
  return g;
}
const bev = (b, c, w, h, d, x, y, z, ink = 0.05, r = 0.08, turn = [0, 0, 0]) =>
  b.add(rounded(w, h, d, r), c, b.at(x, y, z, ...turn), ink);

// faces things can hang on. ax: the way the wall runs, at: where its face is, a to b along it, n: which side it looks to
const F = (ax, at, a, b, y1, n, look, y0 = 0) => ({ ax, at, a, b, y0, y1, n, look });
export const FACES = [
  F('x', -10, -12, 4, 9, 1, 'house'),
  F('z', -12, -10, 6, 9, 1, 'house'),
  F('z', 4, -10, -5, 6, -1, 'house'),
  F('z', 4, -1, 6, 6, -1, 'house'),
  F('z', 4, -5, -1, 6, -1, 'house', 5),
  F('x', 6, -12, -5, 4, -1, 'house'),
  F('x', 6, -1, 4, 4, -1, 'house'),
  F('x', 7, -12, -5, 4, 1, 'house'),
  F('x', 7, -1, 5, 4, 1, 'house'),
  F('x', -10, 5, 14, 6, 1, 'rock'),
  F('z', 5, -10, -5, 6, 1, 'rock'),
  F('z', 5, -1, 2, 6, 1, 'rock'),
  F('z', 5, -5, -1, 6, 1, 'rock', 5),
  F('x', 2, 5, 14, 6, -1, 'rock'),
  F('z', 14, -10, 2, 6, -1, 'rock'),
  F('x', 3, 5, 14, 6, 1, 'wood'),
  F('z', 14, 3, 14, 6, -1, 'wood'),
  F('x', 14, 5, 14, 5, -1, 'wood'),
];
// where things can stand. l: downstairs 0, the loft 1. top: where a thing hangs from
const R = (l, x0, z0, x1, z1, top?) => ({ l, x0, z0, x1, z1, y: l * 5, top: top || (l ? 9 : 7.5) });
export const FLOORS = [
  R(0, -12, -10, 4, -4, 4),
  R(0, -10, -4, 1, 6),
  R(0, 3, -4, 4, 6),
  R(0, -12, -4, -10, -4),
  R(0, 5, -10, 14, 2),
  R(0, 5, 3, 14, 8),
  R(0, -12, 7, 5, 14),
  R(1, -12, -10, 4, -4),
];
// where you may hold a gun, and the targets
export const RANGE = { x0: 5, x1: 14, z0: 3, z1: 8.6 };
export const SLIDE = { x0: 1, x1: 3, z0: -4, z1: 6 };

// ---------- the papers and boards of walls and floors ----------
const tiles: Record<string, any> = {};
export function tile(kind, i) {
  const key = kind + i;
  if (tiles[key]) {
    return tiles[key];
  }
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 128;
  const fill = (col, a = 0, b = 0, w = 128, h = 128) => {
    x.fillStyle = col;
    x.fillRect(a, b, w, h);
  };
  const dot = (col, a, b, r) => {
    x.fillStyle = col;
    x.beginPath();
    x.arc(a, b, r, 0, 6.3);
    x.fill();
  };
  const boards = (l, n, h) => {
    for (let k = 0; k < n; k++) {
      fill(l[k % l.length], 0, k * h, 128, h);
      fill('#1c123055', 0, k * h, 128, 2);
      fill('#1c123055', (k * 53 + 20) % 128, k * h, 2, h);
    }
  };
  if (kind == 'wall') {
    [
      () => boards(['#c98a52', '#bd7c48', '#d29560', '#c4844e'], 8, 16),
      () => {
        fill('#ffefd2');
        for (let k = 0; k < 16; k++) {
          dot('#f5dfb8', (k * 47) % 128, (k * 71) % 128, 2);
        }
      },
      () => {
        for (let k = 0; k < 8; k++) {
          fill(k % 2 ? '#3d7bd9' : '#5a96ee', k * 16, 0, 16);
        }
      },
      () => {
        fill('#f3d9c4');
        for (let k = 0; k < 8; k++) {
          for (let j = -1; j < 4; j++) {
            fill((k * 7 + j) & 1 ? '#c8503f' : '#d8624a', j * 32 + (k % 2) * 16 + 1, k * 16 + 1, 30, 14);
          }
        }
      },
      () => {
        for (let k = 0; k < 4; k++) {
          fill('#6b3f24', 0, k * 32, 128, 32);
          fill('#8f5a33', 0, k * 32 + 4, 128, 22);
          fill('#a96f40', 0, k * 32 + 7, 128, 7);
        }
      },
      () => {
        fill('#ff9ccb');
        for (let k = 0; k < 5; k++) {
          for (let j = 0; j < 5; j++) {
            dot('#fff6e6', j * 32 + (k % 2) * 16, k * 32, 6);
          }
        }
      },
      () => {
        fill('#1f6b45');
        for (let k = 0; k < 40; k++) {
          x.fillStyle = ['#35a862', '#2b8a52', '#57c872'][k % 3];
          x.beginPath();
          x.ellipse((k * 53) % 128, (k * 37) % 128, 12, 6, k, 0, 6.3);
          x.fill();
        }
      },
      () => {
        fill('#241a5c');
        for (let k = 0; k < 24; k++) {
          dot(k % 5 ? '#fff6e6' : '#ffcb1f', (k * 59 + 7) % 128, (k * 83 + 11) % 128, k % 5 ? 1.5 : 3);
        }
      },
    ][i]();
  } else if (kind == 'floor') {
    [
      () => boards(['#a8693a', '#9a5d32', '#b27442', '#a16438'], 6, 128 / 6),
      () => {
        fill('#fff6e6');
        fill('#3a2a66', 0, 0, 64, 64);
        fill('#3a2a66', 64, 64, 64, 64);
      },
      () => {
        fill('#6b3fc4');
        for (let k = 0; k < 220; k++) {
          dot(k % 2 ? '#7c4fd8' : '#5a32ac', (k * 61) % 128, (k * 97 + k) % 128, 2);
        }
      },
      () => {
        fill('#5b7f86');
        for (let k = 0; k < 4; k++) {
          for (let j = 0; j < 4; j++) {
            fill((j + k) % 2 ? '#8fd8d2' : '#a6e6de', j * 32 + 2, k * 32 + 2, 28, 28);
          }
        }
      },
      () => {
        fill('#4fae4a');
        x.strokeStyle = '#6fd058';
        x.lineWidth = 3;
        for (let k = 0; k < 60; k++) {
          const a = (k * 53) % 128,
            b = (k * 31) % 128;
          x.beginPath();
          x.moveTo(a - 4, b);
          x.lineTo(a, b - 9);
          x.lineTo(a + 4, b);
          x.stroke();
        }
      },
      () => {
        fill('#ffc01f');
        for (let k = 0; k < 2; k++) {
          for (let j = 0; j < 2; j++) {
            fill('#ffd452', j * 64 + 3, k * 64 + 3, 58, 58);
            fill('#fff2b0', j * 64 + 10, k * 64 + 10, 18, 7);
          }
        }
      },
    ][i]();
  } else if (kind == 'rock') {
    fill('#6d6187');
    for (let k = 0; k < 26; k++) {
      dot(['#7b6f97', '#5f5478', '#867aa3'][k % 3], (k * 53) % 128, (k * 89) % 128, 8 + (k % 9));
    }
  } else {
    boards(['#7c5236', '#86593b'], 4, 32);
  }
  const t = (tiles[key] = new THREE.CanvasTexture(c));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// one flat face with the pattern laid out in metres: 4 m each time
function sheet(pos, uv, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      uv.map((v) => v / 4),
      2,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat);
  o.receiveShadow = true;
  return o;
}
const flat = (mat, x0, z0, x1, z1, y) =>
  sheet([x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0], [x0, z0, x0, z1, x1, z1, x1, z0], mat);

export function match() {
  const m = newMap('den', 20, 20, 4);
  m.sky = ['#3a62c9', '#ffb98a', '#ffe0ae', 2.6];
  m.sea = -14;
  m.roof = 26;
  const lam = (kind, i) => new THREE.MeshLambertMaterial({ map: tile(kind, i), side: THREE.DoubleSide });
  const mat = { house: lam('wall', 0), floor: lam('floor', 0), rock: lam('rock', 0), wood: lam('wood', 0) };
  m.own = Object.values(mat);
  m.paint = (w, f) => {
    mat.house.map = tile('wall', w);
    mat.floor.map = tile('floor', f);
  };

  // solid, never drawn: the edge all round, the walls, the counter of the range
  fix(m, -13, 0, -11, 28, 27, 1);
  fix(m, -13, 0, -10, 1, 27, 25);
  fix(m, 14, 0, -10, 1, 27, 25);
  fix(m, -12, 0, 14, 26, 27, 1);
  fix(m, 4, 0, -10, 1, 6, 5);
  fix(m, 4, 0, -1, 1, 6, 8);
  fix(m, 4, 5, -5, 1, 1, 4);
  fix(m, -12, 0, 6, 7, 4, 1);
  fix(m, -1, 0, 6, 5, 4, 1);
  fix(m, 5, 0, 2, 9, 6, 1);
  fix(m, 6, 0, 8, 8, 1, 1);
  // the loft, the stairs and the slide are blocks nobody sees, drawn smooth below
  const up = new Plan('up', { hard: 1 });
  up.fill(-12, 4, -10, 16, 1, 6, '#a8693a');
  up.ramp(-12, -4, 10, 2, 'n', 2, () => '#a8693a');
  up.ramp(1, -4, 10, 2, 'n', 2, () => '#a8693a');
  m.plans = [up];
  m.after = () => {
    for (const q of m.builds) {
      q.mesh.visible = false;
    }
  };

  // walls: a sheet of paper in front of a thick board, one group each so the decorator can look past it
  m.faces = FACES.map((s) => {
    const g = new THREE.Group(),
      b = new Batch(),
      along = s.ax == 'x',
      len = s.b - s.a,
      mid = (s.a + s.b) / 2,
      t = 0.45,
      back = s.at - s.n * (t / 2 + 0.02),
      h = s.y1 - s.y0;
    const at = (u, y, v) => (along ? [u, y, v] : [v, y, u]) as [number, number, number];
    const box = (c, u, y, v, w, hh, d, ink) => {
      const p = at(u, y, v);
      bev(b, c, along ? w : d, hh, along ? d : w, p[0], p[1], p[2], ink, 0.07);
    };
    const trim = s.look == 'rock' ? '#4c4266' : '#6b3f24';
    box(trim, mid, s.y0 + h / 2, back, len - 0.02, h, t, 0.05);
    box(s.look == 'rock' ? '#8a7fa8' : '#e0a463', mid, s.y1 + 0.1, back + s.n * 0.04, len + 0.1, 0.28, t + 0.22, 0.05);
    if (!s.y0) {
      box(trim, mid, 0.14, s.at + s.n * 0.05, len - 0.04, 0.28, 0.1, 0.03);
    }
    // a frame of thick timber round the two ways out, a banana over each
    const post = (u, v, top, deep) => {
      const p = at(u, top / 2, v),
        e = at(u, 0.16, v),
        slabAt = (c, w, h, d, q, ink) => bev(b, c, along ? w : d, h, along ? d : w, q[0], q[1], q[2], ink, 0.11);
      slabAt('#8f5a33', 0.34, top, deep, p, 0.045);
      slabAt('#6b3f24', 0.46, 0.32, deep + 0.12, e, 0.04);
    };
    const over = (u, y, v) => {
      if (!G.assets?.geo.banana) {
        return;
      }
      const o = G.assets.mesh('banana');
      o.position.set(...at(u, y, v));
      o.rotation.y = along ? 0 : Math.PI / 2;
      o.scale.setScalar(0.6);
      g.add(o);
    };
    if (s.ax == 'z' && s.y0 == 5 && s.at == 4) {
      const v = s.at + s.n * 0.04;
      for (const [u, k] of [
        [s.a + 0.1, 1],
        [s.b - 0.1, -1],
      ] as [any, number][]) {
        post(u, v, s.y0 - 0.04, 0.34);
        const p = at(u, s.y0 - 0.45, v),
          q = at(u + k * 0.65, s.y0 - 0.02, v);
        b.beam('#a96f40', 0.11, p, q, 0.04, 8);
      }
      over(mid, s.y0 + 0.42, s.at + s.n * 0.12);
    }
    if (s.ax == 'x' && s.at == 6 && s.a == -1) {
      const v = 6.5,
        l = -5,
        r = -1,
        arch = (i) => at(l + ((r - l) * i) / 8, s.y1 + 0.25 + Math.sin((i / 8) * Math.PI) * 0.85, v);
      for (const u of [l + 0.06, r - 0.06]) {
        post(u, v, s.y1 + 0.25, 1.06);
        b.ball(YEL, 0.22, ...at(u, s.y1 + 0.45, v), 0.045, 0.85, 10);
      }
      for (let i = 0; i < 8; i++) {
        b.beam('#a96f40', 0.17, arch(i), arch(i + 1), 0.045, 10);
        b.ball('#a96f40', 0.17, ...(arch(i + 1) as [number, number, number]), 0, 1, 8);
      }
      over((l + r) / 2, s.y1 + 1.45, v);
    }
    const c = s.at + s.n * 0.001,
      y0 = s.y0,
      y1 = s.y1;
    g.add(
      b.mesh(mats.decor),
      sheet(
        [...at(s.a, y0, c), ...at(s.b, y0, c), ...at(s.b, y1, c), ...at(s.a, y1, c)],
        [s.a, y0, s.b, y0, s.b, y1, s.a, y1],
        mat[s.look],
      ),
    );
    m.root.add(g);
    return { ...s, g };
  });

  const b = new Batch(),
    ground = new Batch(),
    loft = new Batch(),
    top = new Batch();
  // floors: boards in the house, rock in the cave, planks on the range
  m.root.add(
    flat(mat.floor, -12, -10, 4, 6, 0.012),
    flat(mat.floor, -12, 6, 5, 14, 0.012),
    flat(mat.rock, 4, -10, 14, 2, 0.01),
    flat(mat.wood, 5, 2, 14, 14, 0.011),
  );
  bev(ground, '#5d3a26', 26.6, 0.7, 24.6, 1, -0.36, 2, 0.09, 0.22);
  // the cliff it all sits on
  for (const [y, r0, r1, c] of [
    [-2.4, 15.5, 13, '#8a6f8f'],
    [-6.4, 13, 12, '#765c80'],
    [-11.5, 12, 15, '#654d70'],
  ] as [number, number, number, string][]) {
    ground.cyl(c, r0, r1, y == -11.5 ? 6 : 4.2, 1, y, 2, 0.14, 11);
  }
  // the loft
  const lm = new THREE.Group();
  bev(loft, '#6b3f24', 16, 0.7, 6, -4, 4.62, -7, 0.06, 0.16);
  for (let x = -12; x <= 4; x += 2) {
    if (x != -12 && x != 2) {
      loft.cyl('#8f5a33', 0.09, 0.13, 1.1, x, 5.55, -4.1, 0.04, 8);
      loft.cyl('#6b3f24', 0.14, 0.14, 0.1, x, 6.03, -4.1, 0.03, 8);
      loft.ball(YEL, 0.15, x, 6.18, -4.1, 0.04);
    }
  }
  loft.beam('#a96f40', 0.09, [-10, 6, -4.1], [1, 6, -4.1]);
  loft.beam('#a96f40', 0.09, [3, 6, -4.1], [4, 6, -4.1]);
  loft.cyl('#6b3f24', 0.22, 0.26, 4.3, -4.5, 2.15, -4.2, 0.05, 10);
  lm.add(loft.mesh(mats.decor, true), flat(mat.floor, -12, -10, 4, -4, 4.985));
  m.loft = lm;
  m.root.add(lm);
  m.posts.push({ x: -4.5, z: -4.2, r: 0.28, h: 4.3 });
  // stairs and the slide, both from the floor to the loft
  const wedge = (x0, x1, c) => {
    const s = new THREE.Shape();
    s.moveTo(-6, 0);
    s.lineTo(4, 0);
    s.lineTo(4, 5);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false });
    b.add(g, c, b.at(x0, 0, 0, 0, Math.PI / 2, 0), 0.06);
  };
  wedge(-12, -10, '#6b3f24');
  for (let i = 0; i < 10; i++) {
    bev(b, i % 2 ? '#e0a463' : '#c98a52', 1.9, 0.18, 0.98, -11, (i + 0.5) / 2, 5.5 - i, 0.035, 0.07);
  }
  wedge(1, 3, '#7c3df0');
  const tilt = Math.atan(0.5),
    long = Math.hypot(10, 5);
  b.box(CYAN, 1.5, 0.1, long, 2, 2.56, 1, 0.03, [tilt, 0, 0]);
  for (const x of [1.12, 2.88]) {
    b.beam(PINK, 0.17, [x, 5.25, -4], [x, 0.25, 6], 0.05, 10);
    b.ball(YEL, 0.24, x, 5.3, -4, 0.05);
    b.ball(YEL, 0.24, x, 0.3, 6, 0.05);
  }
  // rails of the balcony and the range
  const rail = (x0, z0, x1, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        z = z0 + ((z1 - z0) * i) / n;
      b.cyl('#8f5a33', 0.1, 0.13, 1.15, x, 0.58, z, 0.04, 8);
      b.ball(YEL, 0.16, x, 1.22, z, 0.04);
    }
    b.beam('#a96f40', 0.09, [x0, 1.05, z0], [x1, 1.05, z1]);
    b.beam('#a96f40', 0.05, [x0, 0.55, z0], [x1, 0.55, z1]);
  };
  rail(-11.9, 7.4, -11.9, 13.9);
  rail(-11.9, 13.9, 4.9, 13.9);
  // the range: a counter to lean on, a mat to stand on and three targets
  for (let i = 0; i < 8; i++) {
    bev(b, i % 2 ? CREAM : PINK, 0.99, 0.85, 0.5, 6.5 + i, 0.43, 8.5, 0.04, 0.14);
  }
  bev(b, '#a96f40', 8.2, 0.18, 0.85, 10, 0.93, 8.5, 0.05, 0.08);
  b.box(YEL, 7, 0.03, 0.2, 9.5, 0.02, 7.4, 0);
  m.targets = [6.8, 9.4, 12].map((x, i) => {
    const t = new Batch(),
      face = (c, r, z) => t.cyl(c, r, r, 0.1, 0, 1.5, z, r > 0.6 ? 0.05 : 0, 22, [Math.PI / 2, 0, 0]);
    bev(t, '#6b3f24', 0.18, 1, 0.14, 0, 0.5, 0, 0.04, 0.05);
    face(CREAM, 0.85, 0);
    face(PINK, 0.62, -0.03);
    face(CREAM, 0.4, -0.06);
    face(YEL, 0.18, -0.09);
    const o = t.mesh(mats.decor);
    o.position.set(x, 0.2 + (i == 1 ? 0.8 : 0), 13.2);
    m.root.add(o);
    bev(b, '#4c4266', 1.2, o.position.y, 0.6, x, o.position.y / 2, 13.2, 0.05, 0.12);
    return { o, x, y: o.position.y + 1.5, z: 13.2, r: 0.85, down: 0 };
  });
  // in the cave: crystals and toadstools in the corners
  for (const [x, z, k, c] of [
    [13.3, -9.2, 1.15, CYAN],
    [12.35, -9.5, 0.6, '#b98cff'],
    [13.45, -8.15, 0.55, PINK],
    [5.6, 1.4, 0.8, '#b98cff'],
  ] as [number, number, number, string][]) {
    b.thing('sea_gems', x, 0, z, x * 5, k, c);
  }
  for (const [x, z, r] of [
    [13.3, 1.3, 0.5],
    [12.6, 1.6, 0.3],
    [5.6, -9.4, 0.42],
  ]) {
    b.thing('extra_mushroom', x, 0, z, x * 3, r * 2.5, PINK);
  }
  for (let i = 0; i < 9; i++) {
    top.thing(
      'shared_rock2',
      5.8 + i,
      5.8 - (i % 3) * 0.25 + (1 + (i % 3) * 0.5) / 2,
      -9.6,
      [0, i * 1.9, Math.PI],
      (1 + (i % 3) * 0.5) / 2.3,
      '#6f6294',
    );
  }
  // the tree: big trunks outside, beams over the room and leaves up high
  for (const [x, z, r, k] of [
    [-14.2, -11.6, 1.5, 1.7],
    [15.6, -11.4, 1.2, 1.55],
    [-13.6, 15, 0.8, 1.5],
  ]) {
    b.thing('shared_trunk_tall', x, -14.5, z, Math.atan2(-x, -z), k, '#6b4030');
    ground.cyl('#7d4d38', r * 0.35, r * 0.5, 5, x + Math.sign(-x) * 1.5, 12, z + 0.4, 0.08, 8, [
      0,
      0,
      Math.sign(x) * 0.7,
    ]);
  }
  [
    [-14, 13.5, -11, 4],
    [-10, 14.5, -14, 3],
    [15, 13, -11, 3.5],
    [11, 14.5, -13, 2.6],
    [-15, 12, -5, 2.4],
    [-13, 11, 16, 2.4],
  ].forEach(([x, y, z, r], i) => {
    top.thing(i % 3 ? 'shared_leaves' : 'shared_leaves_fruit', x, y, z, i * 2.1, r / 3, i & 1 ? '#57c872' : '#35a862');
  });
  for (const z of [-6, 0]) {
    top.beam('#6b3f24', 0.24, [-12.2, 9.2, z], [4.4, 9.2, z], 0.05, 9);
  }
  top.rope(INK, 0.03, [-12, 9, 0], [4, 9, -6], 0.8, 10);
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    top.ball([YEL, PINK, CYAN][i % 3], 0.16, -12 + 16 * t, 8.75 - Math.sin(t * Math.PI) * 0.8, -6 * t, 0.03);
  }
  // far off, over the sea
  for (const [x, z, r, h] of [
    [-75, 40, 14, 9],
    [-40, 90, 10, 14],
    [55, 75, 18, 7],
    [90, -20, 12, 12],
    [-80, -55, 16, 10],
    [20, -95, 11, 13],
  ]) {
    ground.cyl('#e9c98f', r, r * 1.25, 3, x, -13.5, z, 0, 14);
    ground.cyl('#4f9a6a', r * 0.25, r * 0.8, h, x, -12 + h / 2, z, 0, 9);
    ground.ball('#35a862', r * 0.3, x, -12 + h, z, 0, 0.8, 8);
  }
  m.canopy = top.mesh(mats.decor);
  m.root.add(ground.mesh(mats.ground), b.mesh(mats.decor, true), m.canopy);
  m.spawns = [
    spot(-4, 0, 3, 0),
    spot(-7, 0, 1, 0),
    spot(-2, 0, 0, 0),
    spot(-6, 0, 10, 0),
    spot(-1, 0, 10, 0),
    spot(-8, 0, 3, 0),
    spot(-6, 0, -2, Math.PI),
    spot(-9, 0, 4, 0),
  ];
  m.crates = [];
  m.spots = { banana: spot(0, 0, 10, 0), power: [], dummies: [] };
  return m;
}
