// Things many monkes share, each drawn in one call: jet flames, team rings, ice blocks, bubbles, and the crown.
// draw.ts fills them every frame (put), monkes.ts zeroes the counts first and shows what was filled.
// flameGeometry is also used by hero.ts for the monke on the home page.
import * as THREE from 'three';
import { thing } from '../world/build.ts';
import { G, TEAM } from './common.ts';

export let rings, flames, ices, bubbles, crown;
// ---------- shared extras, each one draw call ----------
function makeMany(geo, mat, n, order = 0) {
  const o = new THREE.InstancedMesh(geo, mat, n);
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  o.count = 0;
  o.visible = false;
  o.renderOrder = order;
  G.scene.add(o);
  return o;
}
export const put = (o, m) => {
  if (o.count < o.instanceMatrix.count) {
    o.setMatrixAt(o.count++, m);
  }
};
// jet flame: three cones in one, tip down, biggest first so the hot core shows through
export function flameGeometry() {
  const pos = [],
    col = [],
    ix = [],
    k = new THREE.Color();
  for (const [c, r, l] of [
    ['#ff6a1e', 0.2, 1.3],
    ['#ffb01f', 0.14, 0.95],
    ['#fff3b0', 0.075, 0.6],
  ] as [string, number, number][]) {
    const g = new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(Math.PI).translate(0, -l / 2, 0),
      o = pos.length / 3;
    pos.push(...g.attributes.position.array);
    k.set(c);
    for (let i = g.attributes.position.count; i--;) {
      col.push(k.r, k.g, k.b);
    }
    for (const i of g.index.array) {
      ix.push(i + o);
    }
    g.dispose();
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  fg.setIndex(ix);
  return fg;
}
export function makeShared() {
  flames = makeMany(
    flameGeometry(),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, transparent: true }),
    48,
    3,
  );

  const shell = (geo, c, lo, hi, shine) =>
    makeMany(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new THREE.Color(c).convertLinearToSRGB() } },
        vertexShader: `varying vec3 N, P;
      void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; P = m.xyz; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `uniform vec3 c; varying vec3 N, P;
      void main() {
        vec3 n = normalize(N), v = normalize(-P);
        float e = smoothstep(.66, .7, 1. - abs(dot(n, v))), g = step(${shine}, dot(n, normalize(v + normalize(vec3(-.5, .9, .4)))));
        gl_FragColor = vec4(mix(c, vec3(1.), max(e * .55, g)), mix(${lo}, ${hi}, e) + g * .5);
      }`,
      }),
      16,
      6,
    );
  rings = makeMany(
    new THREE.RingGeometry(0.82, 1.02, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }),
    16,
    2,
  );
  for (let i = 0; i < 16; i++) {
    rings.setColorAt(i, TEAM[0]);
  }
  ices = shell(new THREE.BoxGeometry(1.9, 3.1, 1.9).translate(0, 1.5, 0), '#8fe6ff', '.42', '.75', '.985');
  bubbles = shell(new THREE.SphereGeometry(1.95, 28, 20), '#a8ecff', '.16', '.6', '.975');

  // the gold crown of the modes (tools/things/modes.js), its foot where one puts it
  const gold = thing('modes_crown');
  gold.scale.setScalar(0.7);
  gold.position.y = 0.15;
  crown = new THREE.Group().add(gold);
  crown.visible = false;
  G.scene.add(crown);
}
