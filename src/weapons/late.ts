// What lasts, for somebody who joins late (and so for whoever he is when he becomes host): every shot that stays in the
// world, field by field as the host has it now, and what a pack keeps for itself. Nothing is played again.
// For a new weapon this is free: a shot with more than a moment to live, or stays, goes along; start() builds it on the
// newcomer's page and the host's numbers, vectors and ids go over it. Opt out with local: true (made again by itself).
// A pack with its own list (the wall gun's bricks) has save() and load(data).
// Careful: this once was a list of ten names, and traps, portals and walls were invisible to whoever came later. A new
// kind of value a shot keeps for long must be understood by pack() and unpack(). The net takes strings of letters,
// digits and _ only, and drops the whole 'init' if something is too deep (net/schema/control.ts).
import { G, V, arr, vec } from '../core.ts';
import * as THREE from 'three';
import { live, add, stepShots } from './shots.ts';
import { TYPES } from './shots.ts';
import { MORE } from '../guns/index.ts';

// what add() makes by itself or the newcomer must not take over
const OWN = new Set(['type', 'by', 'mine', 'g', 'f', 'seed', 'dye', 'born', 'done', 'x0', 'o0', 'd0', 'burstT']);
const LASTS = 1.5, // seconds still to live that are worth sending
  MOST = 3500; // values in all, the whole 'init' may have 6000
const word = (s) => typeof s === 'string' && /^[A-Za-z0-9_]{0,24}$/.test(s);
const num = (n) => Number.isFinite(n) && Math.abs(n) < 1e10;
const cut = (n) => Math.round(n * 1000) / 1000;

// a value as the net can carry it, undefined for what stays behind (meshes, functions, maps)
function pack(v, deep = 0) {
  if (v === null || typeof v === 'boolean') {
    return v;
  }
  if (typeof v === 'number') {
    return num(v) ? cut(v) : undefined;
  }
  if (typeof v === 'string') {
    return word(v) ? v : undefined;
  }
  if (typeof v !== 'object' || deep > 1) {
    return;
  }
  if (v.isVector3) {
    return ['V', cut(v.x), cut(v.y), cut(v.z)];
  }
  if (v.isQuaternion) {
    return ['Q', cut(v.x), cut(v.y), cut(v.z), cut(v.w)];
  }
  if (typeof v.id === 'string' && G.target(v.id) === v) {
    return ['P', v.id];
  }
  const car = G.vehicles?.list?.indexOf(v) ?? -1;
  if (car >= 0) {
    return ['C', car];
  }
  if (Array.isArray(v)) {
    const out = v.map((x) => pack(x, deep + 1));
    return out.includes(undefined) ? undefined : ['L', ...out];
  }
  if (Object.getPrototypeOf(v) !== Object.prototype) {
    return;
  }
  const out: any[] = ['O'];
  for (const k in v) {
    const x = pack(v[k], deep + 1);
    if (x === undefined || !word(k)) {
      return;
    }
    out.push(k, x);
  }
  return out;
}
function unpack(v) {
  if (!Array.isArray(v)) {
    return v;
  }
  const [tag, ...l] = v;
  if (tag === 'V') {
    return V(...l);
  }
  if (tag === 'Q') {
    return new THREE.Quaternion(...l);
  }
  if (tag === 'P') {
    return G.target(l[0]) || undefined;
  }
  if (tag === 'C') {
    return G.vehicles?.list?.[l[0]];
  }
  if (tag === 'L') {
    return l.map(unpack);
  }
  const out: Record<string, any> = {};
  for (let i = 0; i + 1 < l.length; i += 2) {
    if (!(l[i] in Object.prototype)) {
      out[l[i]] = unpack(l[i + 1]);
    }
  }
  return out;
}
const size = (v) => (Array.isArray(v) ? v.reduce((n, x) => n + size(x), 1) : 1);

const lasting = (s) => !TYPES[s.type].local && (TYPES[s.type].stays || s.life - s.t > LASTS);

export function snapshot() {
  const packs: Record<string, any> = {};
  let left = MOST;
  for (const k in MORE) {
    const v = MORE[k].save?.();
    if (v?.length) {
      packs[k] = v;
      left -= size(v);
    }
  }
  const shots = [];
  // the ones with the longest still to live first, should it ever be too much
  for (const s of live.filter(lasting).sort((a, b) => b.life - b.t - (a.life - a.t))) {
    const fields: any[] = [];
    for (const k in s) {
      const v = OWN.has(k) || !word(k) ? undefined : pack(s[k]);
      if (v !== undefined) {
        fields.push(k, v);
      }
    }
    const e = [
      s.type,
      s.by,
      arr(s.o0),
      arr(s.d0),
      s.seed,
      pack(s.x0 || null) ?? null,
      cut(G.time - s.born),
      fields,
      s.g.quaternion.toArray().map(cut),
    ];
    if ((left -= size(e)) < 0) {
      break;
    }
    shots.push(e);
  }
  return shots.length || Object.keys(packs).length ? { s: shots, k: packs } : null;
}

const three = (a) => Array.isArray(a) && a.length == 3 && a.every(num);

function one([type, by, o, d, seed, x, age, fields, q]) {
  if (live.some((s) => s.type === type && s.by === by && s.seed === seed)) {
    return;
  }
  const who = G.players.get(by),
    hp = who?.hp;
  const s = add(type, by, false, vec(o), vec(d), seed | 0, x ? unpack(x) : undefined);
  s.born = G.time - age;
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const k = fields[i],
      v = unpack(fields[i + 1]);
    if (!OWN.has(k) && !(k in Object.prototype) && v !== undefined) {
      s[k] = s[k]?.isVector3 && v?.isVector3 ? s[k].copy(v) : v;
    }
  }
  if (Array.isArray(q) && q.length == 4 && q.every(num)) {
    s.g.quaternion.fromArray(q);
  }
  // a giant's own health is what the match says, not full again
  if (who && who.giantS === s) {
    who.hp = hp;
    who.giantT = G.time + s.life - s.t + 0.3;
  }
}

export function restore(data) {
  if (G.isHost || !data || typeof data !== 'object') {
    return;
  }
  // without the noise of everything appearing at once
  const play = G.audio?.play;
  if (play) {
    G.audio.play = () => {};
  }
  try {
    for (const k in data.k || {}) {
      if (Object.hasOwn(MORE, k)) {
        MORE[k].load?.(data.k[k]);
      }
    }
    const todo = (Array.isArray(data.s) ? data.s : []).filter(
      (e) =>
        Array.isArray(e) &&
        Object.hasOwn(TYPES, e[0]) &&
        three(e[2]) &&
        three(e[3]) &&
        e[6] >= 0 &&
        Array.isArray(e[7]),
    );
    // oldest first: the second door looks for the first
    for (const e of todo.sort((a, b) => b[6] - a[6])) {
      one(e);
    }
    stepShots(0);
  } finally {
    if (play) {
      G.audio.play = play;
    }
  }
}

// the host changed, and with it who runs the bots: their traps go on working
export function reown() {
  for (const s of live) {
    const p = G.players.get(s.by);
    if (p) {
      s.mine = G.mine(p);
    }
  }
}
