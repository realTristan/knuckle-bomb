// The boats of blocks: which of their blocks lose the lines between them (the curved sides, so they read as one hull)
// and the rail cap that follows the curve. The sculpted pieces are tools/things/mapthingsb.js, hung by herd.ts.
import { cells } from './cover.ts';
import type { Bit } from './herd.ts';

export type Hull = { half: (u: number) => number };

/** For a Plan's `smooth`: the blocks along the sides. The shape of the hull is the one hull() gave the plan. */
export const shipshape = (s, x, y, z) => !!s.o.shape && s.o.shape(x + 0.5, y + 0.5, z + 0.5) > -1.8;

/** The cap of the rail, two metres a piece. y: where the rail blocks stand. Pieces whose blocks are gone are left out. */
export function hullbits(o, h: Hull, y: number, [from, to]: number[], shape: (t: number) => number): Bit[] {
  const W = o.wide >> 1,
    L = o.len >> 1,
    along = o.along == 'x',
    at = (a) => W * shape(Math.max(-1, Math.min(1, (a - 0.5) / L))),
    bits: Bit[] = [];
  for (let u = from; u <= to; u += 2) {
    const end = Math.min(u + 2, to + 1);
    for (const s of [-1, 1]) {
      // from a point on the curve to the next, half a block in from the outside
      const a = s * at(u),
        b = s * at(end),
        dx = along ? end - u : b - a,
        dz = along ? b - a : end - u,
        c = (a + b) / 2 + 0.5,
        m = (u + end) / 2;
      const hold = [];
      for (let q = u; q < end; q++) {
        const v = s * h.half(q);
        hold.push(...cells([along ? o.x + q : o.x + v, y, along ? o.z + v : o.z + q, 1, 1, 1]));
      }
      bits.push({
        n: 'bulwark',
        at: [along ? o.x + m : o.x + c, y, along ? o.z + c : o.z + m],
        yaw: Math.atan2(-dz, dx),
        s: [Math.hypot(dx, dz), 1, 1],
        hold,
      });
    }
  }
  return bits;
}
