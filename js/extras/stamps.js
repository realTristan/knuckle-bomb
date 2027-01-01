// The mark left where somebody you splat went down. All of them are one draw call.
import * as THREE from 'three';
import { STAMPS } from './list.js';

const MAX = 32, STAY = 20, FADE = 2, COLS = 4, ROWS = 2, T = 128;
let atlas = null;
function texture() {
  if (atlas) return atlas;
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = T * COLS; c.height = T * ROWS;
  STAMPS.slice(1).forEach(([colour, d], i) => {
    const p = new Path2D(d);
    x.setTransform(1.08, 0, 0, 1.08, i % COLS * T + 10, (i / COLS | 0) * T + 10);
    x.lineJoin = 'round'; x.strokeStyle = '#1c1230'; x.lineWidth = 11; x.stroke(p);
    x.fillStyle = colour; x.fill(p, 'evenodd');
  });
  atlas = new THREE.CanvasTexture(c);
  atlas.anisotropy = 4;
  return atlas;
}
export function makeStamps(scene) {
  let mesh = null, next = 0, look = 0;
  const marks = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function build() {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2).setUsage(THREE.DynamicDrawUsage));
    mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: { map: { value: texture() } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `attribute vec2 iT; varying vec2 U; varying float A;
        void main() { float i = iT.x; U = (uv + vec2(mod(i, ${COLS}.), ${ROWS - 1}. - floor(i / ${COLS}.))) / vec2(${COLS}., ${ROWS}.); A = iT.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 U; varying float A;
        void main() { vec4 c = texture2D(map, U); if (c.a * A < .03) discard; gl_FragColor = vec4(c.rgb, c.a * A); }`,
    }), MAX);
    mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 2;
    scene.add(mesh);
  }
  return {
    // i: which stamp, from 1
    add(i, x, y, z, yaw) {
      if (!STAMPS[i]) return;
      if (!mesh) build();
      marks[next] = { i: i - 1, x, y, z, yaw, t: 0 };
      next = (next + 1) % MAX;
    },
    // floor(x, z, y) says where the ground is now: a mark goes with the block under it
    update(dt, floor) {
      if (!mesh) return;
      const check = marks[look = (look + 1) % MAX];
      if (check && floor && Math.abs(floor(check.x, check.z, check.y + .3) - check.y) > .2) check.t = STAY;
      const a = mesh.geometry.attributes.iT;
      let n = 0;
      for (const m of marks) {
        if (!m || m.t >= STAY) continue;
        m.t += dt;
        const s = 2 * (m.t < .18 ? 1.7 - m.t / .18 * .7 : 1);
        mesh.setMatrixAt(n, M.compose(P.set(m.x, m.y + .03, m.z), Q.setFromAxisAngle(UP, m.yaw), S.set(s, 1, s)));
        a.setXY(n++, m.i, Math.max(0, Math.min(1, m.t * 12, (STAY - m.t) / FADE)));
      }
      if (n || mesh.count) mesh.instanceMatrix.needsUpdate = a.needsUpdate = true;
      mesh.count = n;
    },
    clear() { marks.length = 0; next = 0; if (mesh) mesh.count = 0; },
  };
}
