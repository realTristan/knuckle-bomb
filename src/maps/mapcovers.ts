// What the kitchen, studio, ship, sky, space and mall build out of blocks but is meant to be a thing gets its shape
// over its blocks (tools/things/mapthings.js). Every piece holds the blocks behind it and goes when one of them goes.
// Careful: the sizes here and in the tool file belong together, move one and the other has to follow.
import { put, type Cover } from './cover.ts';
import type { Plan } from '../world/build.ts';

const PI = Math.PI,
  HALF_PI = Math.PI / 2;
type Span = [number, number];

// the blocks of a plan seen from a thing at (px, pz) turned by yaw: u to its right, w out of its front, y up
function held(plan: Plan, px, pz, yaw, u: Span, y: Span, w: Span = [-1, 0]) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    got: number[][] = [];
  for (const q of plan.cells.values()) {
    const dx = q.x + 0.5 - px,
      dz = q.z + 0.5 - pz,
      a = dx * c - dz * s,
      b = dx * s + dz * c,
      h = q.y + 0.5;
    if (a > u[0] && a < u[1] && h > y[0] && h < y[1] && b > w[0] && b < w[1]) {
      got.push([q.x, q.y, q.z]);
    }
  }
  return got;
}
const where = (plan: Plan, test: (x: number, y: number, z: number) => boolean) =>
  [...plan.cells.values()].filter((q) => test(q.x, q.y, q.z)).map((q) => [q.x, q.y, q.z]);

// ---------------------------------------- kitchen
// a cereal box at x, z, w by d, 9 high: the sides 10 long have the way in
export function cereal(hang: Cover, plan: Plan, x, z, w, d, tint: string) {
  const alongX = w > d,
    cx = x + w / 2,
    cz = z + d / 2;
  const face = (yaw, off) => [cx + Math.sin(yaw) * off, cz + Math.cos(yaw) * off];
  const piece = (name, yaw, off, u: Span, y: Span, colour = tint) => {
    const [px, pz] = face(yaw, off);
    put(hang, 'mapthings_' + name, px, 0, pz, yaw, held(plan, px, pz, yaw, u, y), colour);
  };
  // a thing painted on a side, at (u, y) on it
  const art = (name, yaw, off, u, y, span: Span, high: Span) => {
    const [px, pz] = face(yaw, off),
      hold = held(plan, px, pz, yaw, span, high);
    put(hang, 'mapthings_' + name, px + Math.cos(yaw) * u, y, pz - Math.sin(yaw) * u, yaw, hold);
  };
  for (const yaw of alongX ? [0, PI] : [HALF_PI, -HALF_PI]) {
    const off = (alongX ? d : w) / 2;
    piece('jambl', yaw, off, [-5, -2], [0, 5]);
    piece('jambr', yaw, off, [2, 5], [0, 5]);
    piece('flankl', yaw, off, [-5, -2], [5, 9]);
    piece('flankr', yaw, off, [2, 5], [5, 9]);
    piece('brow', yaw, off, [-2, 2], [5, 9]);
    for (const s of [-1, 1]) {
      art(plan.name, yaw, off, s * 3.5, 2.5, s < 0 ? [-5, -2] : [2, 5], [0, 5]);
    }
  }
  for (const yaw of alongX ? [HALF_PI, -HALF_PI] : [0, PI]) {
    const off = (alongX ? w : d) / 2;
    piece('side', yaw, off, [-3, 3], [0, 5]);
    piece('sidetop', yaw, off, [-3, 3], [5, 9]);
    art(plan.name, yaw, off, 0, 4.1, [-3, 3], [0, 5]);
  }
  for (const s of [-1, 1]) {
    const yaw = alongX ? HALF_PI : 0,
      px = cx + (alongX ? s * 2.5 : 0),
      pz = cz + (alongX ? 0 : s * 2.5);
    put(hang, 'mapthings_lid', px, 9, pz, yaw, held(plan, px, pz, yaw, [-3, 3], [8, 9], [-2.5, 2.5]), tint);
  }
}

// a mug of blocks round (cx, cz), radius 4. handle: which way it sticks out, +x or +z
export function mug(hang: Cover, plan: Plan, cx, cz, tint: string) {
  const handleX = plan.name != 'cup',
    face = handleX ? -HALF_PI : PI;
  const piece = (name, y: Span, yaw = face, colour = '') =>
    put(hang, 'mapthings_' + name, cx, 0, cz, yaw, held(plan, cx, cz, yaw, [-2.2, 2.2], y, [2.6, 6]), colour);
  put(
    hang,
    'mapthings_handle',
    cx + (handleX ? 0 : 1),
    0,
    cz,
    handleX ? 0 : -HALF_PI,
    where(plan, (x, _, z) => (handleX ? x - cx : z - cz) >= 4),
    tint,
  );
  piece('mugeyes', [3, 5]);
  piece('mugmouth', [0, 3]);
  if (plan.name == 'jug') {
    piece('spout', [4, 6], face, tint);
  }
  if (plan.name == 'cup') {
    piece('teabag', [3, 6], face + 0.85);
  }
}

// the loaf: a face on the end that looks to the middle, cuts in the crust
export function bread(hang: Cover, plan: Plan, x, z, w, d) {
  const zc = z + d / 2;
  put(hang, 'mapthings_loafface', x, 0, zc, -HALF_PI, held(plan, x, zc, -HALF_PI, [-2, 2], [0, 4], [-1.5, 0]));
  for (const i of [-3, 0, 3]) {
    const xc = x + w / 2 + i;
    put(hang, 'mapthings_slash', xc, 5, zc, 0, held(plan, xc, zc, 0, [-1, 1], [4, 5], [-2, 2]));
  }
}
// front: where its face is, on the side that looks to -z
export function bun(hang: Cover, plan: Plan, xc, front, zc) {
  put(hang, 'mapthings_bunface', xc, 0, front, PI, held(plan, xc, front, PI, [-2, 2], [1, 4], [-1.5, 0]));
  put(hang, 'mapthings_seeds', xc, 5, zc, 0, held(plan, xc, zc, 0, [-2, 2], [4, 5], [-1.5, 1.5]));
}

// ---------------------------------------- studio
export function rocket(hang: Cover, plan: Plan) {
  put(
    hang,
    'mapthings_nose',
    0,
    0,
    -34,
    0,
    where(plan, (_, y) => y >= 18),
  );
  put(hang, 'mapthings_porthole', 0, 0, -34, 0, held(plan, 0, -34, 0, [-2, 2], [10, 13], [3, 6]));
  for (const s of [1, -1]) {
    put(
      hang,
      'mapthings_fin',
      0,
      0,
      -33.5,
      s > 0 ? 0 : PI,
      where(plan, (x, y, z) => x == (s > 0 ? 5 : -6) && z == -34 && y < 6),
    );
  }
}
export function dome(hang: Cover, plan: Plan) {
  const [x, z] = [-5.5, -12.5];
  for (let i = 0; i < 4; i++) {
    const a = i * HALF_PI,
      b = a + PI / 4;
    put(hang, 'mapthings_arch', x, 0, z, a, held(plan, x, z, a, [-2.5, 2.5], [0, 6], [3.4, 7]));
    put(hang, 'mapthings_domeport', x, 0, z, b, held(plan, x, z, b, [-1, 1], [2, 3.5], [3.5, 7]));
  }
  put(hang, 'mapthings_dish', x, 5.85, z, 0, held(plan, x, z, 0, [-1.5, 1.5], [5, 7], [-1.5, 1.5]));
}

// ---------------------------------------- ship: the funnel, its foot at y
export function funnel(hang: Cover, plan: Plan, y) {
  const [x, z] = [-29.5, -0.5];
  const layer = (a, b) => where(plan, (_, j) => j >= y + a && j < y + b);
  put(hang, 'mapthings_funnelrim', x, y, z, 0, layer(3, 4));
  put(hang, 'mapthings_funnelband', x, y + 0.08, z, 0, layer(0, 1));
  put(hang, 'mapthings_funnelband', x, y + 2, z, 0, layer(1, 3));
  put(hang, 'mapthings_funnelface', x, y, z, HALF_PI, held(plan, x, z, HALF_PI, [-1.5, 1.5], [y, y + 2], [0.5, 2]));
}

// ---------------------------------------- sky: the mill, its foot at (x, y, z)
export function mill(hang: Cover, plan: Plan, x, y, z) {
  const piece = (name, yaw, u: Span, high: Span) =>
    put(hang, 'mapthings_' + name, x, y, z, yaw, held(plan, x, z, yaw, u, [y + high[0], y + high[1]], [1, 3]));
  put(
    hang,
    'mapthings_millroof',
    x,
    y,
    z,
    0,
    where(plan, (_, j) => j >= y + 7),
  );
  piece('milleye', PI, [-0.6, 0.6], [5, 6]);
  piece('millwindow', HALF_PI, [-0.6, 0.6], [5, 6]);
  piece('millwindow', -HALF_PI, [-0.6, 0.6], [5, 6]);
  piece('millfront', 0, [-2.5, 2.5], [0, 5]);
  piece('millback', PI, [-1.5, 1.5], [0, 5]);
  put(hang, 'mapthings_millshaft', x, y + 5.5, z + 2.65, 0, held(plan, x, z, 0, [-0.6, 0.6], [y + 5, y + 6], [1, 3]));
}

// ---------------------------------------- space: the top of the greenhouse, y is where its glass ends
export function crown(hang: Cover, plan: Plan, x, y, z) {
  put(hang, 'mapthings_crown', x, y, z, 0, held(plan, x, z, 0, [-2.5, 2.5], [y - 2, y], [-2.5, 2.5]));
}

// ---------------------------------------- mall
export type Ware = { name: string; x: number; y: number; z: number; yaw: number; tint?: string; hold: number[][] };
export const wares = (hang: Cover, list: Ware[]) => {
  for (const q of list) {
    put(hang, 'mapthings_' + q.name, q.x, q.y, q.z, q.yaw, q.hold, q.tint);
  }
};
