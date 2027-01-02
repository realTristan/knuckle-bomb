// How a flying thing looks: make() builds its group of meshes, wear() puts the animated skin of its gun on it (and takes
// it off again, groups are pooled and reused). Only looks, nothing here changes the game.
// LOOK[type] = [mesh name, toy stand in, size]; the packs add theirs when shots.ts loads.
// Careful: a pooled group keeps whatever was set on it, so anything make() does not reset has to be reset in add().
import * as THREE from 'three';
import { dyed, dye } from '../../skins/ammo.ts';
import type { ShotGroup } from '../../types/arms.ts';
import { G, V } from '../../core.ts';
import { TYPES } from '../shots.ts';
import { TOYS, B } from './toys.ts';

const geos: Record<string, any> = {};

const mats = {};

// type -> [baked key, toy stand in, size]
export const LOOK = {
  rpg: ['warhead', 'bomb', 0.75],
  boomerang: ['boomerangB', 'slice', 0.62],
  jam: ['jamB', 'jamjar', 0.72],
  nuke: ['nukeB', 'bomb', 1.5],
  blackhole: ['blackhole', 'hole', 0.85],
  piano: ['piano', 'jamjar', 1.7],
  bees: ['bee', 'bee', 0.75],
  toaster: ['toast', 'slice', 1],
  freeze: ['iceB', 'scoop', 1],
  plunger: ['plungerB', 'plunge', 1],
  disco: ['discoB', 'ball8', 0.8],
  glove: ['fistB', 'fist', 1],
};

const PARTY = ['#ffe14a', '#4be1ff', '#ff4f93', '#7cf08a'];

const BUBBLE = new THREE.MeshBasicMaterial({ color: '#ffb3f2', transparent: true, opacity: 0.32, depthWrite: false });

export const EDGE = new THREE.MeshBasicMaterial({ color: '#1c1230', side: THREE.BackSide });

const SHINE = new THREE.MeshBasicMaterial({ color: '#fff' });

// made while a skinned shot starts, it is in the colours of that skin
export const basic = (c) => mats[(c = dyed(c))] || (mats[c] = new THREE.MeshBasicMaterial({ color: c }));

export const shared = (k, f) => geos[k] || (geos[k] = f());

export function make(type) {
  const g: THREE.Group & ShotGroup = new THREE.Group(),
    A = G.assets,
    L = LOOK[type],
    own = TYPES[type].make;
  if (own) {
    own(g);
  } else if (type == 'bubble') {
    const ball = shared('ball', () => new THREE.SphereGeometry(1, 24, 16));
    g.add(new THREE.Mesh(ball, BUBBLE));
    const rim = new THREE.Mesh(
      shared('rim', () => new THREE.TorusGeometry(1, 0.045, 8, 40)),
      basic('#ee5ac8'),
    );
    g.add(rim);
    g.rim = rim;
    const s = new THREE.Mesh(ball, SHINE);
    s.scale.set(0.16, 0.1, 0.05);
    s.position.set(-0.45, 0.5, 0.72);
    rim.add(s);
  } else if (type == 'wave') {
    const hoops: [string, number, number][] = [
      ['#1c1230', 1, 0.15],
      ['#4be1ff', 1, 0.085],
    ];
    for (const [c, r, w] of hoops) {
      g.add(
        new THREE.Mesh(
          shared('wave' + w, () => new THREE.TorusGeometry(r, w, 6, 36)),
          w > 0.1 ? EDGE : basic(c),
        ),
      );
    }
  } else if (type == 'puddle') {
    const d = shared('disc', () => {
      const s = new THREE.Shape(),
        n = 36;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 6.283,
          r = 1 + 0.16 * Math.sin(a * 5) + 0.1 * Math.sin(a * 3 + 1);
        s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
    });
    const layers: [string, number, number][] = [
      ['#1c1230', 1.08, 0],
      ['#ff4a12', 1, 0.012],
      ['#ffb01f', 0.66, 0.024],
      ['#fff0a0', 0.3, 0.036],
    ];
    for (const [c, s, y] of layers) {
      const m = new THREE.Mesh(d, basic(c));
      m.scale.set(s, 1, s);
      m.position.y = y;
      m.rotation.y = y * 60;
      g.add(m);
    }
  } else {
    const baked = A.has(L[0]),
      key = baked ? L[0] : 'toy_' + L[1];
    if (!A.geo[key]) {
      A.geo[key] = A.ink[key] = (TOYS[L[1]] || TOYS.bomb)();
    }
    g.toy = !baked;
    if (!baked) {
      A.want?.(L[0]);
    }
    const m = A.mesh(key);
    m.castShadow = type == 'piano' || type == 'nuke' || type == 'jam';
    m.receiveShadow = false;
    const holder = new THREE.Group();
    holder.scale.setScalar(L[2]);
    if (baked && type != 'piano') {
      const q = A.geo[key];
      if (!q.boundingBox) {
        q.computeBoundingBox();
      }
      q.boundingBox.getCenter(m.position).negate();
    }
    holder.add(m);
    g.add(holder);
    g.m = holder;
  }
  if (type == 'piano') {
    const s = new THREE.Mesh(
      shared('dot', () => new THREE.CircleGeometry(2.3, 32).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({ color: '#1c1230', transparent: true, opacity: 0.2, depthWrite: false }),
    );
    g.shadow = s;
    g.extra = s;
    // keys that light up when it lands
    const keys = (g.keys = new THREE.Group()),
      bar = shared('key', () => B(0.28, 0.09, 0.13));
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(bar, basic(PARTY[i % 4]));
      m.position.set(0.8, 0.18, -0.25 + i * 0.19);
      keys.add(m);
    }
    g.m.add(keys);
  }
  if (type == 'plunger' || type == 'glove') {
    const r = new THREE.Group(),
      k = type == 'glove';
    if (k && A.has('spring')) {
      const m = A.mesh('spring');
      m.castShadow = false;
      r.add(m);
    } else if (k) {
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        pts.push(V(Math.cos(i * 0.7) * 0.2, Math.sin(i * 0.7) * 0.2, i / 90));
      }
      r.add(
        new THREE.Mesh(
          shared('coil', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.045, 5)),
          basic('#c6cde0'),
        ),
      );
    } else {
      const strands: [string, number][] = [
        ['#1c1230', 0.075],
        ['#ffcb1f', 0.04],
      ];
      for (const [c, w] of strands) {
        r.add(
          new THREE.Mesh(
            shared('rope' + w, () => new THREE.CylinderGeometry(w, w, 1, 7).rotateX(Math.PI / 2).translate(0, 0, 0.5)),
            w > 0.05 ? EDGE : basic(c),
          ),
        );
      }
    }
    g.rope = r;
    g.extra = r;
  }
  g.visible = false;
  return g;
}

// A thing that flies wears the animated skin of its gun, and takes it off again for the next owner. s = number of the skin.
// What warns or freezes keeps its look. Plain coloured parts, such as bubbles and ropes, take the colours instead
const SAME = new Set(['freeze', 'puddle', 'blackhole', 'lift_shaft', 'tongue']);

const dips = new Map();

function dip(m, s) {
  const c = '#' + m.color.getHexString(),
    q = dyed(c);
  if (q === c) {
    return m;
  }
  const k = m.uuid + s;
  let n = dips.get(k);
  if (!n) {
    n = m.clone();
    n.color.set(q);
    dips.set(k, n);
  }
  return n;
}

export function wear(g, type, s) {
  const A = G.assets,
    e = s && !SAME.has(type) && A.fitted(s, G.scene) ? A.gunMat(s) : null,
    own = e?.m || null;
  if ((g.wore || null) === own) {
    return;
  }
  g.wore = own;
  const was = dye(e ? s : 0);
  for (const r of [g, g.extra]) {
    r?.traverse((o) => {
      if (!o.isMesh) {
        return;
      }
      const m = (o.userData.m0 ||= o.material);
      if (o.kit) {
        let picked;
        if (e) {
          if (o.line) {
            picked = e.i;
          } else {
            picked = e.m;
          }
        } else {
          picked = m;
        }
        o.material = picked;
        if (o.line) {
          o.renderOrder = e?.i.transparent ? 1 : 0;
        }
      }
      // a streak fades by itself, so its material is its own already
      else if (type.endsWith('_arc')) {
        const c = (o.userData.c0 ||= '#' + m.color.getHexString());
        m.color.set(dyed(c));
      } else if (m.isMeshBasicMaterial) {
        o.material = e ? dip(m, s) : m;
      }
    });
  }
  dye(was);
}
