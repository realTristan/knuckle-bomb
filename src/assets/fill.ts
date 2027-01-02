// Turns the bytes of one mesh into the attributes the shader reads. aM = gloss, paint (which part a skin covers),
// unlit; the colour's alpha says how high a point is, for frost and snow on top and for furs.
// Careful: the marks written here (JET_*, paint on flying things) must agree with tools/bodies.js and toon.ts.
import * as THREE from 'three';
import { unpack } from '../unpack.ts';
import { ASSETS as A } from '../assets.data.js';
import { at16 } from './packs.ts';

const half = THREE.DataUtils.toHalfFloat,
  FLIES = new Set(['warhead', 'boomerangB', 'jamB', 'nukeB', 'bee', 'toast', 'plungerB', 'discoB', 'fistB']);
// the marks of tools/bodies.js for the jetpack's three parts (aM.y times 255)
const JET_BODY = 26,
  JET_BAND = 76,
  JET_FIN = 102;
// runs once per mesh when its pack arrives
export function fill(kit, b) {
  const { n, mx } = kit,
    u = unpack(b, kit.at, kit),
    P = new Uint16Array(n * 4),
    at = (a, norm?) => new THREE.BufferAttribute(a, 4, norm);
  // half floats on the graphics card: 8 bytes for a place instead of 12
  for (let i = 0; i < n * 4; i++) {
    P[i] = i % 4 == 3 ? 15360 : half((u.p[i] / 32767) * mx);
  }
  // things that are fired wear the skin of their gun, but were baked without saying where the paint goes: all but ink and lights
  const flies = !A.boxes[kit.k] && (kit.k.includes('.') || FLIES.has(kit.k));
  if (flies) {
    for (let i = 0; i < n * 4; i += 4) {
      if (u.m[i + 2] < 128 && u.c[i] + u.c[i + 1] + u.c[i + 2] > 330) {
        u.m[i + 1] = 255;
      }
    }
  }
  // guns: the unused alpha says how high a point is, 0 lowest to 255 highest painted one, for icing and snow on top
  if (flies || A.boxes[kit.k]) {
    let lo = 1e9,
      hi = -1e9;
    const paint = (i) => u.m[i * 4 + 1] > 127,
      y = (i) => u.p[i * 4 + 1];
    for (let i = 0; i < n; i++) {
      if (paint(i)) {
        lo = Math.min(lo, y(i));
        hi = Math.max(hi, y(i));
      }
    }
    if (hi > lo) {
      for (let i = 0; i < n; i++) {
        u.c[i * 4 + 3] = Math.max(0, Math.min(255, ((y(i) - lo) / (hi - lo)) * 255));
      }
    }
  }
  // monkes: the same from the ground up, for the furs. An arm is as high as a hand hangs
  if (/^[mt]\d+_|^jet$/.test(kit.k)) {
    for (let i = 0; i < n; i++) {
      u.c[i * 4 + 3] = Math.max(0, Math.min(255, (((u.p[i * 4 + 1] / 32767) * mx) / 3.2) * 255));
    }
  } else if (/^arm[LR]r/.test(kit.k)) {
    for (let i = 0; i < n; i++) {
      u.c[i * 4 + 3] = 90;
    }
  }
  // the jetpack is marked as the clothes of tools/bodies.js are, so a fur leaves it plain: body, white bands, yellow fins
  if (kit.k == 'jet') {
    for (let i = 0; i < n * 4; i += 4) {
      const [r, g, b] = [u.c[i], u.c[i + 1], u.c[i + 2]];
      if (u.m[i + 1] > 127) {
        u.m[i + 1] = JET_BODY;
      } else if (r > 190 && g > 190 && b > 180) {
        u.m[i + 1] = JET_BAND;
      } else if (r > 190 && g > 130 && b < 130) {
        u.m[i + 1] = JET_FIN;
      }
    }
  }
  const list: Record<string, THREE.BufferAttribute> = {
    position: new THREE.Float16BufferAttribute(P, 4),
    normal: at(u.N, true),
    color: at(u.c, true),
    aM: at(u.m, true),
  };
  list.position.array = P;
  if (u.si) {
    list.skinIndex = at(u.si);
    list.skinWeight = at(u.sw, true);
  }
  const set = (pair, index, outlined) =>
    pair.forEach((g, i) => {
      for (const k in list) {
        if (!i || k != 'color') {
          g.setAttribute(k, list[k]);
        } else {
          g.deleteAttribute(k);
        }
      }
      g.setIndex(index);
      if (i) {
        g.setDrawRange(0, outlined);
      }
      g.boundingBox = null;
    });
  set(kit.g, at16(u.i), kit.ti);
  if (kit.l) {
    set(kit.far, at16(u.far), kit.li);
  }
  kit.has = true;
}
