// What only Zombies and Horror give: the pets Crawling hand and Cursed doll, the entrances Grave rise and Dead channel.
// Sculpted in tools/things/won.js. They join the lists in grand.js, so they are made and moved the same way.
// Imported for its side effect of adding to grand.ts lists. A new won piece also goes into trophies.ts.
import * as THREE from 'three';
import { G } from '../core.ts';
import { thing } from '../world/build.ts';
import { GRAND_PETS, GRAND_ENTRIES, group, glow } from './grand.ts';

const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, max, min, abs } = Math;
const at = (o, x = 0, y = 0, z = 0) => {
  o.position.set(x, y, z);
  return o;
};
const named = (o, name, x?, y?, z?) => {
  o.name = name;
  return at(o, x, y, z);
};
const mesh = (id, size = 1) => {
  const m = thing('won_' + id);
  m.scale.setScalar(size);
  return m;
};
const flat = (colour, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const blood = () => G.save?.data.set.blood;
const pulse = (k) => (k > 0 && k < 1 ? sin(k * PI) : 0);

// ---------- crawling hand: the palm, and four fingers and a thumb with two joints each
function hand() {
  const palm = mesh('hand_palm'),
    body = group(palm),
    all = group(body),
    g = group(all);
  const digit = (x, z, thick, long, first) => {
    const knuckle = group(),
      one = mesh(first),
      two = group(mesh('hand_tip'));
    knuckle.rotation.order = 'YXZ';
    knuckle.position.set(x, 0.012, z);
    knuckle.scale.set(thick, thick, long);
    two.position.z = 0.245;
    knuckle.add(one, two);
    body.add(knuckle);
    return { knuckle, two };
  };
  // from the little finger to the first. The ring finger was sewn back on
  const fingers = [-0.18, -0.063, 0.063, 0.18].map((x, i) =>
    digit(x, 0.19 - abs(x) * 0.2, [0.86, 0.98, 1, 1][i], [0.86, 1.02, 1.12, 1][i], i == 1 ? 'hand_stitch' : 'hand_seg'),
  );
  const thumb = digit(0.22, -0.01, 1.18, 0.82, 'hand_seg');
  const drip = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), flat('#a00c22'));
  const drips = group(
    ...[
      [0.07, 0.02, -0.47, 0.03],
      [-0.08, 0.04, -0.46, 0.022],
      [0, -0.02, -0.46, 0.036],
    ].map(([x, y, z, r]) => {
      const d = drip.clone();
      d.scale.set(r, r * 2.1, r);
      return at(d, x, y, z);
    }),
  );
  body.add(drips);
  all.scale.setScalar(1.3);
  const bend = (d, a, b, yaw = 0) => {
    d.knuckle.rotation.set(a, yaw, 0);
    d.two.rotation.x = b;
  };
  let tap = 0;
  g.userData.own = true;
  g.userData.pack = 'won';
  g.userData.move = (t, s) => {
    drips.visible = !!blood();
    drips.children.forEach((d, i) => {
      d.position.y = [0.02, 0.04, -0.02][i] - ((t * 0.9 + i * 0.37) % 1) ** 2 * 0.16;
    });
    body.position.set(0, 0.225, 0);
    body.rotation.set(0, 0, 0);
    body.scale.setScalar(1);
    const splay = (i) => (i - 1.5) * 0.17;
    if (s.near) {
      // leaps, palm first, and slaps
      const k = (t * 1.9) % 1,
        up = pulse(k / 0.7),
        rear = k < 0.55 ? min(1, k * 3) : max(-0.35, 1 - (k - 0.55) * 11);
      body.position.y += up * 0.95;
      body.position.z = up * 0.25;
      body.rotation.x = -1.35 * rear;
      fingers.forEach((f, i) => bend(f, -0.12, 0.18, splay(i) * 1.5));
      bend(thumb, -0.05, 0.15, 1.15);
    } else if (s.cheer > 0) {
      // thumbs up
      body.position.y = 0.5 + abs(sin(s.cheer * 9)) * 0.1;
      body.rotation.set(0, -PI / 2, PI / 2, 'YXZ');
      fingers.forEach((f) => bend(f, 0.5, 2.35));
      thumb.knuckle.position.set(0.2, 0.03, 0.09);
      bend(thumb, -0.08, -0.12, PI / 2);
      return;
    } else if (s.taunt > 0) {
      // tut tut: the first finger up, wagging
      body.position.y = 0.33;
      body.rotation.x = -0.42;
      fingers.forEach((f, i) =>
        i == 3 ? bend(f, -1.15, 0.06, sin(t * 14) * 0.55) : bend(f, i == 0 ? 0.35 : 0.25, 2.25, splay(i)),
      );
      bend(thumb, 0.5, 1.1, 0.5);
    } else if (s.go) {
      const w = t * 17;
      body.position.y += abs(sin(w)) * 0.045;
      body.rotation.z = sin(w) * 0.07;
      fingers.forEach((f, i) => {
        const up = max(0, sin(w + i * 1.75));
        bend(f, -0.5 - up * 0.42, 1.98 - up * 0.3, splay(i) + cos(w + i * 1.75) * 0.08);
      });
      bend(thumb, -0.25 - max(0, sin(w + 3.6)) * 0.3, 1.55, 1);
    } else {
      // drums its fingers
      const k = t % 2.6,
        busy = s.idle > 0.3 && k < 1.3;
      fingers.forEach((f, i) => {
        const up = busy ? pulse((((k * 2) % 1.3) - (3 - i) * 0.16) / 0.42) : 0;
        bend(f, -0.5 - up * 0.65, 1.95 - up * 0.45, splay(i));
      });
      bend(thumb, -0.2, 1.5, 1);
      if (busy && (tap -= s.dt) <= 0) {
        tap = 0.65;
        s.play?.('ex_drum');
      }
    }
    thumb.knuckle.position.set(0.22, 0.012, -0.01);
  };
  g.userData.move(0, { cheer: 0, taunt: 0, idle: 0, dt: 0 });
  return g;
}

// ---------- cursed doll. Its spine tips over when it scuttles
function doll() {
  const spine = group(),
    all = group(spine),
    g = group(all),
    LOW = 0.45;
  const head = group(mesh('doll_head')),
    body = mesh('doll_body');
  head.rotation.order = 'YXZ';
  const arms = [-1, 1].map((s) => {
    const a = group(mesh('doll_arm'));
    a.rotation.order = 'ZXY';
    return at(a, s * 0.165, 0.63 - LOW, 0);
  });
  const legs = [-1, 1].map((s) => at(group(mesh('doll_leg')), s * 0.085, 0.29 - LOW, 0.01));
  const knife = at(group(mesh('knife')), 0, -0.36, 0.04);
  arms[1].add(knife);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), glow('#3ab8ff', 0.3));
  head.add(at(light, 0.105, 0.288, 0.24));
  spine.add(at(body, 0, -LOW, 0), at(head, 0, 0.72 - LOW, 0), ...arms, ...legs);
  all.scale.setScalar(1.12);
  let turn = 0,
    wait = 0.6,
    creak = false;
  g.userData.own = true;
  g.userData.pack = 'won';
  g.userData.fx = light;
  const pose = (arm, leg) => {
    arms.forEach((a, i) => a.rotation.set(arm[i], 0, (i ? 1 : -1) * 0.55));
    legs.forEach((l, i) => l.rotation.set(leg[i], 0, 0));
  };
  g.userData.move = (t, s) => {
    const crawl = s.near || s.taunt > 0.9;
    light.scale.setScalar(1 + sin(t * 3.1) * 0.12);
    knife.visible = !!crawl;
    spine.position.set(0, LOW, 0);
    spine.rotation.set(0, 0, 0);
    head.position.y = 0.72 - LOW;
    if (crawl) {
      // down on all fours, quick and jerky
      const w = Math.floor(t * 24) * 1.15;
      spine.position.y = 0.36 + abs(sin(w)) * 0.05;
      spine.rotation.set(1.32, 0, sin(w) * 0.1);
      pose([-1.32 + sin(w) * 0.75, -2.5 + sin(t * 24) * 0.8], [-1.32 - sin(w) * 0.75, -1.32 + sin(w) * 0.75]);
      arms.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * 0.3;
      });
      knife.rotation.x = 1.2;
      head.rotation.set(-1.2, sin(w * 0.5) * 0.25, sin(w) * 0.2);
      turn = 0;
      return;
    }
    knife.rotation.x = 0;
    if (s.cheer > 0) {
      spine.position.y = LOW + pulse(s.cheer / 1.3) * 0.35;
      head.rotation.set(0, s.cheer * 14, 0);
      head.position.y += 0.05;
      pose([-2.7, -2.7], [0, 0]);
      return;
    }
    if (s.go) {
      // glides: nothing moves but what hangs
      spine.position.y = LOW + 0.09 + sin(t * 2.2) * 0.02;
      spine.rotation.x = 0.16;
      pose([0.5, 0.5], [0.4, 0.45]);
      head.rotation.set(-0.14, 0, 0.18);
      turn = 0;
      return;
    }
    pose([0.06, 0.06], [0, 0]);
    // dead still while looked at. Looked away from, the head goes all the way round
    if (s.seen) {
      turn = 0;
      wait = 0.5;
      head.rotation.set(0, 0, 0.14);
      creak = false;
      return;
    }
    if ((wait -= s.dt) <= 0) {
      if (!creak) {
        creak = true;
        s.play?.('ex_creak');
      }
      turn = min(1, turn + s.dt / 2.6);
      if (turn >= 1) {
        turn = 0;
        wait = 1.6;
        creak = false;
      }
    }
    head.rotation.set(0, turn * turn * (3 - 2 * turn) * TAU, 0.14 + sin(turn * PI) * 0.16);
  };
  g.userData.move(0, { seen: true, cheer: 0, taunt: 0, dt: 0 });
  return g;
}
Object.assign(GRAND_PETS, { 10: hand, 11: doll });

// ---------- grave rise: broken earth, a stone with a banana, a fist
const wedge = (a, L, colour) => {
  const pts = [],
    side = [];
  for (let k = 0; k <= 5; k++) {
    const r = 0.45 + (k / 5) * L,
      zig = k & 1 ? 0.15 : -0.12,
      j = k && k < 5 ? zig : 0,
      w = 0.1 * (1 - k / 5);
    pts.push([r, j + w]);
    side.push([r, j - w]);
  }
  const s = new THREE.Shape([...pts, ...side.reverse()].map(([x, y]) => new THREE.Vector2(x, y)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-PI / 2), flat(colour));
  m.rotation.y = a;
  return m;
};
const light = (frag, colour, geo) =>
  new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uC: { value: new THREE.Color(colour) }, uA: { value: 1 }, uT: { value: 0 } },
      vertexShader: `varying vec2 U; void main() { U = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform vec3 uC; uniform float uA, uT; varying vec2 U; void main() { ${frag}\n#include <colorspace_fragment>\n}`,
    }),
  );
// the glass: snow, rolling bands, and a face that is nearly there
const glass = () =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.4),
    new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 1 } },
      vertexShader: `varying vec2 U; void main() { U = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uT, uA; varying vec2 U;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      float t = floor(uT * 24.), n = h(floor(U * vec2(86., 70.)) + t * 7.31), band = smoothstep(.75, 1., sin(U.y * 9. - uT * 7.)), line = .85 + .15 * step(.5, fract(U.y * 35.));
      vec2 p = (U - .5) * vec2(1.23, 1.);
      float eyes = 1. - smoothstep(.045, .085, min(length((p - vec2(-.17, .09)) * vec2(1., 1.5)), length((p - vec2(.17, .09)) * vec2(1., 1.5)))),
        mouth = 1. - smoothstep(.05, .09, length((p - vec2(0., -.17)) * vec2(.8, 1.))), face = (eyes + mouth) * step(.55, h(vec2(floor(uT * 5.), 3.)));
      vec3 c = mix(vec3(.08, .13, .22), vec3(.72, .86, .95), n * .8 + band * .35) * line * (1. - face * .85) * (1. - dot(p, p) * .9);
      gl_FragColor = vec4(mix(vec3(.02, .03, .06), c, uA), 1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
Object.assign(GRAND_ENTRIES, {
  10: () => {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28).rotateX(-PI / 2), flat('#14081c'));
    const cracks = group(
      ...Array.from({ length: 9 }, (_, i) =>
        wedge((i / 9) * TAU + (i % 3) * 0.2, 1.6 + ((i * 7) % 5) * 0.3, '#a8ff3d'),
      ),
    );
    const shaft = light(
      `float k = (1. - U.y); gl_FragColor = vec4(uC, uA * .55 * k * k * (.75 + .25 * sin(U.x * 75. + uT * 6.)));`,
      '#7cff2e',
      new THREE.CylinderGeometry(1.25, 0.85, 2.6, 32, 1, true),
    );
    const clods = Array.from({ length: 16 }, (_, i) =>
      named(mesh('grave_clod', 0.8 + (i % 4) * 0.3), 'c' + i, 0, -9, 0),
    );
    const stone = group(mesh('grave_stone'));
    return group(
      named(group(hole), 'hole', 0, 0.025, 0),
      named(cracks, 'cracks', 0, 0.04, 0),
      named(group(mesh('grave_earth')), 'earth'),
      named(shaft, 'shaft', 0, 1.3, 0),
      named(stone, 'stone', 0, 0, -1.4),
      named(group(mesh('grave_fist', 1.1)), 'fist', 0, -2, 0.1),
      ...clods,
    );
  },
  11: () => {
    const screen = at(glass(), -0.2, 1.17, 0.475),
      set = group(mesh('tv'), screen);
    screen.name = 'screen';
    const beam = light(
      `float k = 1. - U.y; gl_FragColor = vec4(uC, uA * .16 * U.y * U.y * (.8 + .2 * sin(U.x * 50. + uT * 11.)));`,
      '#8ac8ff',
      new THREE.CylinderGeometry(0.62, 1.7, 2.6, 24, 1, true).rotateX(-PI / 2).scale(1.15, 0.85, 1),
    );
    const pool = light(
      `float r = length(U - .5) * 2.; gl_FragColor = vec4(uC, uA * .45 * (1. - smoothstep(.2, 1., r)));`,
      '#6ab0ff',
      new THREE.CircleGeometry(2.1, 32).rotateX(-PI / 2),
    );
    const bit = new THREE.TetrahedronGeometry(0.17).scale(1, 1.6, 0.25),
      ice = glow('#bfe4ff', 0.85);
    const bits = Array.from({ length: 22 }, (_, i) =>
      named(i < 10 ? mesh('tv_shard', 1.3 + (i % 3) * 0.5) : new THREE.Mesh(bit, ice), 's' + i, 0, -9, 0),
    );
    return group(
      named(set, 'tv', 0, 0, -2.4),
      named(beam, 'beam', -0.2, 1.05, -0.62),
      named(pool, 'pool', 0, 0.04, -0.9),
      ...bits,
    );
  },
});
// a still of one for its card
export function wonStill(i, o) {
  const part = (n) => o.getObjectByName(n);
  if (i == 10) {
    for (const n of ['hole', 'cracks', 'shaft']) {
      part(n).removeFromParent();
    }
    part('stone').position.set(0, 0, -0.55);
    part('fist').position.set(0.1, 0.55, 0.55);
    part('fist').rotation.set(0.1, -0.3, -0.12);
    part('fist').scale.setScalar(1.15);
    for (let k = 0; k < 16; k++) {
      const c = part('c' + k),
        a = k * 2.4;
      if (k < 6) {
        c.position.set(cos(a) * 0.9, 0.5 + k * 0.18, 0.5 + sin(a) * 0.3);
      } else {
        c.removeFromParent();
      }
    }
  }
  if (i == 11) {
    for (const n of ['beam', 'pool']) {
      part(n).removeFromParent();
    }
    for (let k = 0; k < 22; k++) {
      part('s' + k).removeFromParent();
    }
    part('tv').position.z = 0;
  }
  return o;
}
