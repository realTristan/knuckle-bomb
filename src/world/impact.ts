// What a hit on the map looks and sounds like: bits in the colour of what was hit and a knock of its material. Every shot,
// swing and thrown thing that reaches the map comes through world.chip (damage.ts) or, for the floor, weapons/hitscan.ts.
// Blocks knock one way and break another (impact_block, impact_break in audio/impacts.ts). Sculpted things are found by
// place: index() lists them once when a map is made, as the welded scenery no longer knows its parts.
// Looks only, every screen for itself; nothing is sent and nothing is harmed here.
// Careful: many weapons, melee ones above all, have a sound of their own for a wall. heard() notes those, and the knock
// waits a moment and then stays silent, or both sound at once. A new name for a thing that is not hard needs its word in MADE.

import * as THREE from 'three';
import type { RayHit } from '../types/body.ts';
import { G, V, rr } from '../core.ts';
import { shape } from '../things.ts';

export type Stuff = 'metal' | 'wood' | 'stone' | 'glass' | 'rubber' | 'soft' | 'plant' | 'plastic' | 'ground';

// the first that fits. What fits none is metal or stone, by its pack
const MADE: [RegExp, Stuff][] = [
  [
    /palm|bush|leaves|fir$|firface|cactus|kelp|ivy|bouquet|bonsai|shelfplant|mushroom|toadstool|corn|deadpalm|straw|bale|scarecrow|pumpkin|planter/,
    'plant',
  ],
  [
    /tyre|tire|wheel$|floatduck|floatflamingo|duckling|duck|lifering|balloon|boot|beanbag|bumper|ball$|canopy_rubber|raft|glove/,
    'rubber',
  ],
  [
    /curtain|sail$|flag|pennant|banner|parasol|awning|valance|towel|cloth|shirt|pants|socks?$|sofa|bed$|hammock|cushion|teddy|dummy|sheeted|rag|wig|bag$|satchel|net$|canopy|gazebo|suitcases|luggage|clothes|patient|hands$|toast|burger|cow|bull|dog|pig|penguin|crab|fish|shark|croc|puffin|crow|bat|monke|granny|baby|acrobat|athlete|bather|bouncer|kraken|imp/,
    'soft',
  ],
  [
    /glass|window|mirror|aquarium|tv|screen|bulb|lamp|bottle|flask|tank$|xray|disco|lens|skylight|icicle|ice|globe|porthole|cocktail|vat|neon|crystal|gem|lava|chandelier|paperlantern|lantern/,
    'glass',
  ],
  [
    /crate|plank|wood|trunk|log|table|chair|stool|bench|shelf|bookcase|book|door|cask|barrel|chest|cupboard|board|wardrobe|picket|fence|pole|post|mast|piano|guitar|clock|coffin|counter|sign|timber|beam|cabinet|desk|oar|cart|stage|swing|seesaw|rocking|snag|box|tiki|horse|carousel|mount|frame|perch|stilts|sails|winch|signpost|totem/,
    'wood',
  ],
  [
    /rock|boulder|stone|grave|statue|column|pillar|plinth|skull|bone|skel|idol|gargoyle|angel|tablet|urn|reef|coral|mesa|brick|capital|pedestal|mound|knuckle|fangs|jaw|stalac|cross$|baluster|coping|head$|floe|crest|finial|hearth|sink|tub|toilet|bath|basin/,
    'stone',
  ],
  [
    /clown|face|toy|arcade|popcorn|prize|crayon|trolley|cone|pet|sweets|cup|mug|chute|jukebox|sign|ruler|shoe|blob|slide|tube|eye|star|hat|banana/,
    'plastic',
  ],
];
const known = new Map<string, Stuff>();
const stuffOf = (name: string): Stuff => {
  let s = known.get(name);
  if (!s) {
    known.set(name, (s = MADE.find(([r]) => r.test(name))?.[1] || 'metal'));
  }
  return s;
};

// ---------- where the sculpted things of a map stand
interface Placed {
  name: string;
  tint: string;
  /** set: it moves, its place is asked for anew */
  o: THREE.Object3D | null;
  m: THREE.Matrix4;
  i: THREE.Matrix4 | null;
}
const X = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler();

/** Called once for a new map, before its scenery is welded: every sculpted thing with its place. */
export function index(m) {
  const all: Placed[] = (m.placed = []),
    look = (top: THREE.Object3D) => {
      top.updateMatrixWorld(true);
      top.traverse((o) => {
        for (const [name, x, y, z, yaw, size, tint] of o.userData.things || []) {
          const [a, b, c] = Array.isArray(yaw) ? yaw : [0, yaw, 0];
          X.compose(V(x, y, z), Q.setFromEuler(E.set(a, b, c)), V(size, size, size)).premultiply(o.matrixWorld);
          all.push({ name, tint, o: null, m: X.clone(), i: null });
        }
        const q = o as THREE.InstancedMesh,
          name = q.geometry?.userData.thing;
        if (!name || (o.parent as THREE.Mesh)?.geometry?.userData.thing === name) {
          return; // not sculpted, or the outline of the one above
        }
        if (!q.isInstancedMesh) {
          all.push({ name, tint: '', o, m: X, i: null });
          return;
        }
        for (let k = 0; k < q.count; k++) {
          q.getMatrixAt(k, X);
          all.push({ name, tint: '', o: null, m: X.clone().premultiply(o.matrixWorld), i: null });
        }
      });
    };
  look(m.root);
  for (const o of m.still || []) {
    look(o);
  }
}
const box = (s) => {
  if (!s.size && s.n && !s.box) {
    s.size = new THREE.Box3().setFromArray(s.P);
    s.wide = Math.max(...s.size.min.toArray().map(Math.abs), ...s.size.max.toArray().map(Math.abs)) * 1.8;
  }
  return s.size as THREE.Box3 | undefined;
};
const at = V(),
  GAP = 0.45, // metres between the solid edge of a thing and what is drawn of it
  CELL = 8;
// the things near a place. Those that stand still are sorted into squares once, as soon as their shape is here
function near(m, p): Placed[] {
  m.nooks ||= {
    at: new Map<string, Placed[]>(),
    moving: m.placed.filter((q) => q.o),
    wait: m.placed.filter((q) => !q.o),
  };
  const { at, moving, wait } = m.nooks;
  for (let i = wait.length; i--;) {
    const q = wait[i],
      s = shape(q.name);
    if (!box(s)) {
      continue;
    }
    const e = q.m.elements,
      r = s.wide * Math.hypot(e[0], e[1], e[2]) + GAP;
    for (let x = Math.floor((e[12] - r) / CELL); x <= (e[12] + r) / CELL; x++) {
      for (let z = Math.floor((e[14] - r) / CELL); z <= (e[14] + r) / CELL; z++) {
        const k = x + ',' + z;
        if (!at.has(k)) {
          at.set(k, []);
        }
        at.get(k).push(q);
      }
    }
    wait.splice(i, 1);
  }
  return [...moving, ...(at.get(Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL)) || [])];
}
function found(m, p): Placed | null {
  let best: Placed = null,
    small = Infinity;
  for (const q of m.placed ? near(m, p) : []) {
    const s = shape(q.name),
      b = box(s);
    if (!b) {
      continue;
    }
    const w = q.o ? q.o.matrixWorld : q.m,
      e = w.elements,
      k = Math.hypot(e[0], e[1], e[2]) || 1,
      r = s.wide * k + GAP;
    if (Math.abs(e[12] - p.x) > r || Math.abs(e[13] - p.y) > r || Math.abs(e[14] - p.z) > r) {
      continue;
    }
    if (q.o && !(q.o.visible && q.o.parent)) {
      continue;
    }
    at.copy(p).applyMatrix4(q.o ? X.copy(w).invert() : (q.i ||= w.clone().invert()));
    if (b.distanceToPoint(at) * k > GAP) {
      continue;
    }
    const size = (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z) * k ** 3;
    if (size < small) {
      small = size;
      best = q;
    }
  }
  return best;
}

// ---------- the sound
const own: { p: THREE.Vector3; t: number }[] = [],
  due: { n: string; p: THREE.Vector3; t: number; vol: number }[] = [];
/** A weapon made its own sound of landing here. */
export function heard(p) {
  own.push({ p: V(p.x, p.y, p.z), t: performance.now() });
  if (own.length > 12) {
    own.shift();
  }
}
function say(n: string, p, vol: number) {
  if (due.length < 8 && !due.some((q) => q.n == n && q.p.distanceToSquared(p) < 4)) {
    due.push({ n, p: V(p.x, p.y, p.z), t: performance.now() + 45, vol });
  }
}
/** Each frame: the knocks whose moment has come and that no weapon has drowned. */
export function tick() {
  const now = performance.now();
  left = Math.min(14, left + 2);
  while (due.length && due[0].t <= now) {
    const q = due.shift();
    if (!own.some((o) => now - o.t < 170 && o.p.distanceToSquared(q.p) < 16)) {
      G.audio?.play?.('impact_' + q.n, { p: q.p, vol: q.vol });
    }
  }
}

// ---------- the bits
let left = 14; // pieces this moment may still throw
const c = new THREE.Color();
function bits(p, n, many: number, hue: () => string, s: number) {
  const far = G.cam ? G.cam.position.distanceToSquared(p) : 0;
  // fewer from afar, none from very far
  if (far > 1600) {
    return;
  }
  many = Math.min(left, far > 400 ? Math.ceil(many / 2) : many);
  left -= many;
  for (let i = 0; i < many; i++) {
    G.fx?.cube?.({
      p: V(p.x + (n?.x || 0) * 0.1, p.y + (n?.y || 0) * 0.1, p.z + (n?.z || 0) * 0.1),
      v: V((n?.x || 0) * rr(2, 5) + rr(-2, 2), (n?.y || 0) * 3 + rr(1.5, 5), (n?.z || 0) * rr(2, 5) + rr(-2, 2)),
      s: rr(s * 0.6, s * 1.4),
      c: hue(),
      life: rr(0.5, 1),
      g: 20,
      b: 0.35,
    });
  }
}
const SPARK = ['#ffffff', '#ffe27a', '#ffb02e'];
function sparks(p, n, many: number) {
  for (let i = 0; i < many; i++) {
    G.fx?.spark?.({
      p: V(p.x, p.y, p.z),
      v: V((n?.x || 0) * 6 + rr(-5, 5), (n?.y || 0) * 6 + rr(0, 5), (n?.z || 0) * 6 + rr(-5, 5)),
      s: rr(0.5, 0.9),
      line: 0.7,
      c: SPARK[i % 3],
      life: rr(0.12, 0.25),
      g: 14,
    });
  }
}
const loud = (dmg: number) => Math.min(1, 0.45 + dmg / 90),
  some = (dmg: number) => Math.min(5, 2 + Math.floor(dmg / 25));

/** A block was hit, or broke. hue: its colour. */
export function block(p, n, dmg: number, hue: string, broke = false) {
  bits(p, n, broke ? 6 : some(dmg), () => hue, broke ? 0.3 : 0.17);
  say(broke ? 'break' : 'block', p, broke ? 1 : loud(dmg));
}
/** The floor was hit. */
export const ground = (p, dmg: number) => say('ground', p, loud(dmg));
/** Something that does not break was hit. */
export function solid(m, hit: RayHit, dmg: number, kind = '') {
  const q = found(m, hit.p),
    name = kind || q?.name,
    what: Stuff = name ? stuffOf(name) : 'stone';
  let hue = () => '#b9b0c8';
  if (q) {
    const s = shape(q.name);
    hue = () => {
      const i = (Math.random() * s.n) | 0;
      if (q.tint && s.G[i * 4 + 3] > 127) {
        return q.tint;
      }
      return '#' + c.setRGB(s.C[i * 3], s.C[i * 3 + 1], s.C[i * 3 + 2]).getHexString();
    };
  }
  bits(hit.p, hit.n, some(dmg), hue, what == 'plant' || what == 'soft' ? 0.14 : 0.11);
  if (what == 'metal') {
    sparks(hit.p, hit.n, 3);
  }
  say(what, hit.p, loud(dmg));
}
export function clear() {
  due.length = own.length = 0;
}
