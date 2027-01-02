// A flock of sculpted bats (tools/things/extra.js) that flap. One instanced shape for the bodies and one for each wing,
// however many there are. set(i, [x, y, z], yaw, size, flap): flap is the angle of the wings, up is positive
import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three';
import { crowd } from '../world/build.ts';

export function bats(n) {
  const root = new Group(),
    all = Array.from({ length: n }, () => [0, 0, 0, 0, 0]);
  const [body, right, left] = ['body', 'wing', 'wing_l'].map((q) => {
    const o = crowd('extra_bat_' + q, all);
    // they move, so the outline shares their places, and nothing is left out by where they were at first
    o.children[0].instanceMatrix = o.instanceMatrix;
    o.frustumCulled = o.children[0].frustumCulled = o.castShadow = false;
    root.add(o);
    return o;
  });
  const whole = new Matrix4(),
    wing = new Matrix4(),
    q = new Quaternion(),
    e = new Euler(),
    p = new Vector3(),
    s = new Vector3();
  return {
    root,
    set(i, at, yaw, size, flap) {
      whole.compose(p.set(...(at as [number, number, number])), q.setFromEuler(e.set(0, yaw, 0)), s.setScalar(size));
      body.setMatrixAt(i, whole);
      for (const [o, side] of [
        [right, 1],
        [left, -1],
      ]) {
        o.setMatrixAt(
          i,
          wing
            .makeRotationZ(side * flap)
            .setPosition(side * 0.1, 0, -0.03)
            .premultiply(whole),
        );
      }
      body.instanceMatrix.needsUpdate = right.instanceMatrix.needsUpdate = left.instanceMatrix.needsUpdate = true;
    },
  };
}
