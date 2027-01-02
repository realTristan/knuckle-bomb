// The trails of the prestiges: each is a few layers at once. Fire and fumes are lumpy puffs that change colour as they
// age and break up at the end, the solid bits are sculpted (tools/things/pres.js).
import * as THREE from 'three';
import { rr } from '../core.js';
import { geo } from '../things.js';
import { mats } from '../world/build.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
const MAX = 80;
// a puff: lumps that boil, three flat bands of light, holes that eat it at the end. line: the same, a bit bigger and inside out
const LUMP = `attribute float iAge, iSeed; uniform float uT, uLump, uOut; varying vec3 N, V, L; varying float A, R;
  void main() {
    vec3 p = position, q = p * 9. + iSeed * 40.;
    float n = sin(q.x + uT * 3.) * sin(q.y * 1.3 - uT * 4.) + .6 * sin(q.z * 1.7 + q.x + uT * 2.);
    p *= 1. + n * uLump; p += normalize(position) * uOut;
    vec4 m = modelViewMatrix * instanceMatrix * vec4(p, 1.);
    N = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); V = -m.xyz; L = position * 11. + iSeed * 17.; A = iAge; R = iSeed;
    gl_Position = projectionMatrix * m;
  }`;
const HOLES = `float h = sin(L.x + L.y * .7) * sin(L.y * 1.3 + L.z) * sin(L.z * .9 - L.x); if (h < (A - .66) * 3. - .95) discard;`;
function puff(hot, mid, cold, line, lump, glow) {
  const u = { uT: { value: 0 }, uLump: { value: lump }, uOut: { value: 0 }, c0: { value: new THREE.Color(hot) }, c1: { value: new THREE.Color(mid) }, c2: { value: new THREE.Color(cold) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, vertexShader: LUMP, fragmentShader: `uniform vec3 c0, c1, c2; uniform float uT; varying vec3 N, V, L; varying float A, R;
    void main() { ${HOLES}
      vec3 n = normalize(N), v = normalize(V); float f = max(dot(n, v), 0.), lit = dot(n, normalize(vec3(-.4, .75, .5)));
      vec3 c = A < .4 ? mix(c0, c1, smoothstep(.04, .4, A)) : mix(c1, c2, smoothstep(.4, .9, A));
      c *= .68 + .34 * step(-.1, lit) + .24 * step(.62, lit);
      c = mix(c, c0, step(${glow.toFixed(2)}, f) * (1. - smoothstep(.15, .6, A)));
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
  });
  const ink = line && new THREE.ShaderMaterial({
    uniforms: { ...u, uOut: { value: .035 }, uC: { value: new THREE.Color(line) } }, side: THREE.BackSide, vertexShader: LUMP,
    fragmentShader: `uniform vec3 uC; varying vec3 L; varying float A; void main() { ${HOLES} gl_FragColor = vec4(uC, 1.);
      #include <colorspace_fragment>
    }`,
  });
  return { mat, ink, u };
}
const ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d + 1);
// a tongue of fire: round below, pointed and bent above
const tongue = () => {
  const g = new THREE.LatheGeometry([[0, -.24], [.13, -.21], [.22, -.1], [.22, .03], [.16, .18], [.09, .34], [.04, .47], [0, .56]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = Math.max(0, p.getY(i)); p.setX(i, p.getX(i) + y * y * .45); }
  g.computeVertexNormals();
  return g;
};
const shine = colour => new THREE.MeshBasicMaterial({ color: colour });
// a green bubble: clear in the middle, bright rim, one spot of light
const bubble = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 N, P; void main() { vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); N = mat3(modelViewMatrix) * mat3(instanceMatrix) * normal; P = m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying vec3 N, P; void main() { vec3 n = normalize(N), v = normalize(-P); float e = smoothstep(.5, .6, 1. - abs(dot(n, v))), g = step(.9, dot(n, normalize(v + vec3(-.5, .8, .3))));
    gl_FragColor = vec4(mix(vec3(.4, 1., .05), vec3(1., 1., .75), g), .3 + e * .6 + g * .7);
    #include <colorspace_fragment>
  }`,
});
const shell = () => {
  const g = new THREE.LatheGeometry([[0, -.15], [.07, -.15], [.07, -.12], [.055, -.11], [.062, -.09], [.062, .08], [.045, .11], [.045, .15], [.025, .15], [0, .1]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  return g.toNonIndexed();
};

// one layer. o: on(every nth puff), n at once, life, fall, drag, size(k), vy [from, to], spread, and how it turns
function layer(scene, o) {
  const made = o.thing ? null : o.geo(), pair = o.thing ? geo('pres_' + o.thing) : null;
  const look = o.puff ? puff(...o.puff) : null;
  const g = pair ? pair[0] : made, count = MAX * (o.n || 1);
  const age = new THREE.InstancedBufferAttribute(new Float32Array(count), 1), seed = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  if (look) { g.setAttribute('iAge', age); g.setAttribute('iSeed', seed); }
  const meshes = [new THREE.InstancedMesh(g, look ? look.mat : pair ? mats.decor : o.mat(), count)];
  if (pair) meshes.push(new THREE.InstancedMesh(pair[1], mats.ink, count));
  if (look?.ink) meshes.push(new THREE.InstancedMesh(g, look.ink, count));
  for (const m of meshes) {
    m.instanceMatrix = meshes[0].instanceMatrix; m.frustumCulled = false; m.count = 0; scene.add(m);
  }
  meshes[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const bits = Array.from({ length: count }, () => ({ t: 99, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, r: 0, s: 1 }));
  let next = 0, live = 0, beat = 0, clock = 0, shown = 0;
  return {
    emit(x, y, z, vx, vz, yaw, size) {
      if (beat++ % (o.on || 1)) return;
      for (let n = 0; n < (o.n || 1); n++) {
        const b = bits[next], w = o.spread ?? .2;
        next = (next + 1) % count;
        b.t = 0; b.x = x + rr(-w, w); b.y = y + rr(-w, w) * .6 + (o.lift || 0) * size; b.z = z + rr(-w, w);
        b.vx = vx * (o.carry ?? 1) + rr(-.8, .8) * (o.wide || 1); b.vy = rr(...(o.vy || [-3, -1.4])); b.vz = vz * (o.carry ?? 1) + rr(-.8, .8) * (o.wide || 1);
        b.yaw = yaw; b.r = Math.random() * 6.283; b.s = size * rr(.75, 1.2);
      }
      live = o.life;
    },
    update(dt) {
      if (live <= 0 && !shown) return;
      live -= dt; clock += dt;
      if (look) look.u.uT.value = clock;
      const keep = Math.exp(-dt * o.drag);
      let n = 0;
      for (const b of bits) {
        if (b.t >= o.life) continue;
        b.t += dt; b.vx *= keep; b.vz *= keep; b.vy = b.vy * keep - o.fall * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const k = Math.min(1, b.t / o.life), s = Math.max(0, o.size(k)) * b.s;
        let x = b.x, y = b.y;
        if (o.tumble) E.set(b.r + b.t * o.tumble * .6, b.r, b.r + b.t * o.tumble);
        else if (o.face) { E.set(Math.sin(b.t * 5 + b.r) * .2, b.yaw + (o.back ? 0 : Math.PI) + Math.sin(b.t * 4 + b.r) * .35, Math.sin(b.t * 6 + b.r) * .25); y += Math.sin(b.t * 7 + b.r) * .22 * k; x += Math.cos(b.t * 5 + b.r) * .14 * k; }
        else if (o.upright) E.set(Math.sin(b.r + b.t * 7) * .22, b.r + b.t * 2, Math.sin(b.r * 2 + b.t * 9) * .28);
        else E.set(b.r, b.r * 2 + b.t * .8, b.r * 3);
        meshes[0].setMatrixAt(n, M.compose(P.set(x, y, b.z), Q.setFromEuler(E), S.setScalar(s)));
        age.array[n] = k; seed.array[n] = b.r / 6.283;
        n++;
      }
      shown = n;
      for (const m of meshes) m.count = n;
      meshes[0].instanceMatrix.needsUpdate = age.needsUpdate = seed.needsUpdate = true;
    },
    clear() { for (const b of bits) b.t = 99; live = shown = 0; for (const m of meshes) m.count = 0; },
  };
}
const many = (every, layers) => ({
  every,
  make(scene) {
    const l = layers.map(o => layer(scene, o));
    return {
      emit(...a) { for (const q of l) q.emit(...a); },
      update(dt) { for (const q of l) q.update(dt); },
      clear() { for (const q of l) q.clear(); },
    };
  },
});
// grows fast, then holds
const swell = (from, to) => k => Math.min(1, k * 9 + .35) * (from + (to - from) * Math.sqrt(k)) * (k > .85 ? (1 - k) / .15 * .4 + .6 : 1);
const pop = k => Math.min(1, k * 8, (1 - k) * 4);

export const GRAND = {
  // Toxic cloud: boiling green fumes, bubbles that float up, grinning green skulls riding over them
  7: many(.045, [
    { geo: () => ball(.2, 3), puff: ['#f4ff7a', '#5fd81e', '#146a3a', '#0c2a14', .22, .9], life: 1.2, fall: -.8, drag: 2.6, spread: .25, wide: 1.8, size: swell(.6, 1.7) },
    { geo: () => ball(.11), mat: bubble, n: 2, on: 2, life: 1.3, fall: -2.6, drag: 2, spread: .7, wide: 3, size: k => (.5 + k) * (k > .92 ? (1 - k) * 12 : 1) },
    { thing: 'skull', on: 5, life: 1.5, fall: -1.6, drag: 2.1, spread: .2, lift: .45, wide: 2.6, face: true, back: true, size: k => pop(k) * (1.3 + k * .4) },
  ]),
  // Hellfire: tall tongues of flame, black smoke off them, horned skulls, sparks
  8: many(.032, [
    { geo: tongue, puff: ['#fff08a', '#ff5a0a', '#9a0a1e', '#3a0612', .11, .82], life: .7, fall: -6, drag: 3.4, spread: .24, upright: true, size: k => Math.min(1, k * 7 + .5) * (1.5 - k * 1.25) },
    { geo: () => ball(.17, 3), puff: ['#c01a16', '#2e1420', '#170c16', '#0a0408', .24, .96], on: 4, life: 1.2, fall: -2.4, drag: 2.4, wide: 2, size: swell(.5, 1.5) },
    { thing: 'imp', on: 8, life: 1.4, fall: -2, drag: 2.2, spread: .2, lift: .5, wide: 2.6, face: true, back: true, size: k => pop(k) * 1.3 },
    { geo: () => new THREE.OctahedronGeometry(.06).scale(1, 1.8, 1), mat: () => shine('#ffd23a'), n: 2, life: .9, fall: 5, drag: 1.5, wide: 5, vy: [-2, 4], tumble: 11, size: k => 1.4 * (1 - k) },
  ]),
  // War smoke: fire in thick grey smoke, brass shells raining out, hot sparks
  9: many(.045, [
    { geo: () => ball(.21, 3), puff: ['#ffd23a', '#8a7f74', '#34302e', '#161210', .24, .88], life: 1.25, fall: -.9, drag: 2.5, spread: .25, wide: 1.8, size: swell(.6, 1.75) },
    { geo: () => ball(.17, 3), puff: ['#fff6a8', '#ff7a14', '#8a1a10', '', .26, .75], on: 2, life: .35, fall: 0, drag: 3, size: k => 1.2 * (1 - k * k) },
    { geo: shell, mat: () => new THREE.MeshToonMaterial({ color: '#ffc232', emissive: '#3a2400' }), n: 2, life: 1, fall: 13, drag: .7, wide: 4.5, vy: [-1, 3.5], tumble: 9, size: k => 1.15 * Math.min(1, (1 - k) * 5) },
    { geo: () => new THREE.OctahedronGeometry(.05).scale(1, 3, 1), mat: () => shine('#ffb31a'), n: 2, life: .55, fall: 9, drag: 1, wide: 8, vy: [-4, 3], tumble: 6, size: k => 1.4 * (1 - k) },
  ]),
  // Lost souls: wailing ghosts weaving after you out of a cold violet mist
  10: many(.05, [
    { geo: () => ball(.18, 3), puff: ['#8afff0', '#4a4a9c', '#1a1440', '', .24, .95], on: 2, life: .9, fall: -.5, drag: 2.8, size: k => swell(.5, 1.5)(k) * (1 - k * .5) },
    { thing: 'soul', on: 3, life: 1.6, fall: -1.4, drag: 1.5, spread: .35, wide: 4.5, vy: [-3.6, .4], face: true, size: k => pop(k) * (.95 + k * .4) },
    { geo: () => new THREE.OctahedronGeometry(.075).scale(1, 1.7, 1), mat: () => shine('#8afff0'), n: 2, life: 1.2, fall: -2.5, drag: 2, wide: 3.5, spread: .5, tumble: 3, size: k => pop(k) },
  ]),
};
