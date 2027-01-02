// For the kinds that hold something with both hands or at a set place: the arm angles that put a hand there.
// x, y, z from the zombie's feet (at scale 1, +x its left). side 1 left, -1 right. sh: build.sh, hip: build.hip, len: build.arms[1]
export function reach(P, side, x, y, z, sh, hip = 0.95, len = 1) {
  const L = 1.13 * len,
    dx = x - side * sh[0],
    dy = y - (hip + P.y + sh[1] * Math.cos(P.lean)),
    dz = z - sh[1] * Math.sin(P.lean);
  const o = Math.asin(Math.max(-0.95, Math.min(0.95, dx / L)));
  let a = Math.atan2(dz, dy) - Math.atan2(0.17 * len, -L * Math.cos(o));
  a -= Math.PI * 2 * Math.round(a / (Math.PI * 2));
  if (side > 0) {
    P.aL = a;
    P.oL = o;
  } else {
    P.aR = a;
    P.oR = o;
  }
}
