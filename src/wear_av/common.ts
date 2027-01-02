// Small motions that several outfits share: blinking, hanging and trailing cloth, swinging things, blood.
// m = how the body moves (b back and front, s sideways, w speed 0 to 1, vy), t = seconds.
import { clamp } from '../core.ts';

export const { sin, cos, max, min, PI } = Math;
export const cl = clamp;
export const SHUT = 0.001;
// blood shows only with the blood switch on
export const gore = (B) => {
  const on = globalThis.G?.save?.data.set.blood ? 1 : SHUT;
  B.gore.scale.setScalar(on);
  B.gorh.scale.setScalar(on);
  B.gorc.scale.setScalar(on);
};
export const wink = (B, t) => B.lid.scale.setScalar(t % 3.7 < 0.12 ? 1 : SHUT);
// hangs down, and trails out behind when he moves
export const trail = (a, b, m, t, q = 0) => {
  const fly = 0.06 + m.w * 0.8 + cl(-m.vy * 0.05, -0.1, 0.9);
  a.rotation.set(
    max(-0.05, fly + 0.05 * sin(t * 2 + q) + 0.14 * m.w * sin(t * 9 + q)),
    0,
    m.s * 0.6 + 0.06 * sin(t * 1.7 + q),
  );
  if (b) {
    b.rotation.set(fly * 0.4 + (0.08 + 0.16 * m.w) * sin(t * 9 + q - 1.3), 0, m.s * 0.4);
  }
};
export const swing = (o, m, k = 1) => o.rotation.set(m.b * k, 0, m.s * k);
