// True shapes for blocks with bent corners (bend.ts): a Plan made with { shape } has its rim corners moved onto it.
// A Shape is a signed distance in metres, in map coordinates: below 0 inside, above 0 outside. It only has to be right
// near the surface. Outlines (disc, oval, rrect) are endless in y, so floors and tops stay as the blocks have them.
// Same answer on every screen: plain arithmetic only, nothing random.
import type { Plan } from './build.ts';

export type Shape = ((x: number, y: number, z: number) => number) & { level?: boolean };

const { abs, hypot, max, min, sqrt } = Math;

/** Layer by layer: corners only move sideways, so floors and ledges stay flat and at their height. For hills and
 * hulls that are stepped on. y is then the middle of the layer of blocks whose outline is asked for. */
export const level = (s: Shape): Shape => Object.assign((x, y, z) => s(x, y, z), { level: true });
/** The shape only where test says so: the rest of the plan stays square. */
export const where = (test: (x: number, y: number, z: number) => boolean, s: Shape): Shape =>
  Object.assign((x, y, z) => (test(x, y, z) ? s(x, y, z) : 99), { level: s.level });
/** A round outline: a tower, a tank, a round deck. */
export const disc =
  (cx: number, cz: number, r: number): Shape =>
  (x, _, z) =>
    hypot(x - cx, z - cz) - r;
/** An ellipse, half widths rx and rz. */
export const oval =
  (cx: number, cz: number, rx: number, rz: number): Shape =>
  (x, _, z) =>
    (hypot((x - cx) / rx, (z - cz) / rz) - 1) * min(rx, rz);
/** A rectangle hx by hz to each side, corners rounded with radius r. */
export const rrect =
  (cx: number, cz: number, hx: number, hz: number, r: number): Shape =>
  (x, _, z) => {
    const u = abs(x - cx) - hx + r,
      v = abs(z - cz) - hz + r;
    return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - r;
  };
/** A ball, or a dome when the blocks start at its middle. sy below 1 flattens it. */
export const ball =
  (cx: number, cy: number, cz: number, r: number, sy = 1): Shape =>
  (x, y, z) =>
    (hypot(x - cx, (y - cy) / sy, z - cz) - r) * min(1, sy);
/** A box from (x0, y0, z0) to (x1, y1, z1) with edges rounded with radius r. */
export const rbox =
  (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number): Shape =>
  (x, y, z) => {
    const u = abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r,
      v = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r,
      w = abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r;
    return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r;
  };
/** An upright cone or a straight sided tower: radius r0 at y0, r1 at y1. */
export const cone =
  (cx: number, cz: number, r0: number, y0: number, r1: number, y1: number): Shape =>
  (x, y, z) => {
    const s = (r1 - r0) / (y1 - y0),
      t = max(y0, min(y1, y));
    return (hypot(x - cx, z - cz) - r0 - s * (t - y0)) / sqrt(1 + s * s);
  };
/** A cylinder lying down, along x or z. The axis runs through (at, cy), at being z or x. */
export const tube =
  (along: 'x' | 'z', cy: number, at: number, r: number): Shape =>
  (x, y, z) =>
    hypot((along == 'x' ? z : x) - at, y - cy) - r;
/** Everything on the side of a plane that (nx, ny, nz) points away from: a slanted wall or roof. */
export const slant = (px: number, py: number, pz: number, nx: number, ny: number, nz: number): Shape => {
  const l = hypot(nx, ny, nz);
  return (x, y, z) => ((x - px) * nx + (y - py) * ny + (z - pz) * nz) / l;
};
/** A wall of the given thickness around a shape, on its inside. For hollow things whose inside is round too. */
export const shell =
  (s: Shape, thick: number): Shape =>
  (x, y, z) =>
    abs(s(x, y, z) + thick / 2) - thick / 2;
export const union =
  (...l: Shape[]): Shape =>
  (x, y, z) =>
    min(...l.map((s) => s(x, y, z)));
export const both =
  (...l: Shape[]): Shape =>
  (x, y, z) =>
    max(...l.map((s) => s(x, y, z)));

/** Fills a plan with the cells whose middle is inside the shape, looking from lo to hi. colour gives '' to leave a hole. */
export function carve(
  p: Plan,
  s: Shape,
  lo: number[],
  hi: number[],
  colour: string | ((x: number, y: number, z: number) => string | null),
) {
  for (let y = lo[1]; y < hi[1]; y++) {
    for (let z = lo[2]; z < hi[2]; z++) {
      for (let x = lo[0]; x < hi[0]; x++) {
        if (s(x + 0.5, y + 0.5, z + 0.5) <= 0) {
          p.set(x, y, z, typeof colour === 'function' ? colour(x, y, z) : colour);
        }
      }
    }
  }
}
