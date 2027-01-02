// The messages that run the room (CONTROL, handled in ../control.ts) and the flat list of one player inside a frame
// (ST and STATE, made by pack() in ../move.ts).
// Careful: CONTROL.sync and CONTROL.lobby drop fields they do not name, and list the kinds of game that exist.

import { KEYS as VARIANTS } from '../../variants/list.ts';
import { GOALS, RULE_IDS } from '../../options.ts';
import { SKIES, DRAWN } from '../../weather.list.ts';
import { MAPS } from '../../maps/list.ts';
import {
  num,
  int,
  bool,
  one,
  nul,
  or,
  opt,
  list,
  tuple,
  shape,
  text,
  WKEYS,
  id,
  time,
  SIZES,
  look,
  name,
  MOVES,
} from './check.ts';

const score3 = [num(-1000, 10000), int(0, 10000), int(0, 10000)];
const row = tuple(id, bool, name, look, ...score3); // id, bot, name, look, score, splats, deaths
const json = (max) => (x) => plain(x, { n: max }, 0);
const mapId = one([...MAPS, 'den']);
// How good the bots of a room can be.
export const LEVELS = ['easy', 'medium', 'hard']; // how good the bots of a room are
const opts = shape({
  ups: bool,
  pows: bool,
  strk: bool,
  wild: bool,
  goal: (x: number) => (GOALS.includes(x) ? x : undefined),
  sky: opt(one(SKIES)),
  kind: opt(one(['', ...VARIANTS])),
  rule: opt(one(RULE_IDS)),
  hardcore: opt(bool),
  rand: opt(bool),
}); // see src/options.ts
export const CONTROL = {
  hi: shape({
    v: int(0, 999),
    n: name,
    look,
    rank: opt(int(0, 7)),
    pr: opt(int(0, 10)),
    view: opt(bool),
    side: opt(int(0, 1)),
  }), // view: only watching, see net.js. side: picked in a 2v2 lobby
  look,
  // my rank changed while in the room: a prestige
  rank: shape({ rank: int(0, 7), pr: int(0, 10) }),
  sync: shape({
    vs: opt(int(0, 1e7)),
    wx: opt(one(DRAWN)),
    t: time,
    end: time,
    phase: one(['play', 'results']),
    rows: list(row, 12),
    golden: nul(id),
    round: int(0, 1e6),
    bots: bool,
    opts,
    level: one(LEVELS),
    map: mapId,
    want: one(['', ...MAPS]),
    size: one(SIZES),
    game: opt(one(['horror', 'zombie', 'cup', 'den'])),
  }),
  lobby: shape({
    bots: bool,
    opts,
    level: one(LEVELS),
    map: one(['', ...MAPS]),
    size: one(SIZES),
    game: opt(one(['horror', 'zombie', 'cup', 'den'])),
  }),
  // the room goes back to its lobby, and who is ready for the next one
  back: shape({}),
  ready: shape({ r: bool }),
  init: shape({ world: nul(text(/^[\x20-\x7e]*$/, 60000)), mods: json(6000) }),
};
// one player in a frame, as a flat list: id (0 = the sender), p, v, yaw, pitch, hp, weapon, move, flags, then maybe the grab point
const ST = [
  or(id, int(0, 0)),
  num(-100, 100),
  num(-30, 160),
  num(-100, 100),
  num(-90, 90),
  num(-90, 90),
  num(-90, 90),
  num(-10, 10),
  num(-2, 2),
  num(-1000, 1000),
  int(0, WKEYS.length - 1),
  int(0, MOVES.length - 1),
  int(0, 4095),
  num(-100, 100),
  num(-30, 160),
  num(-100, 100),
];
// Up to 12 players of one frame, or undefined.
export const STATE = list((x) => {
  if (!Array.isArray(x) || (x.length !== 13 && x.length !== 16)) {
    return;
  }
  for (let i = 0; i < x.length; i++) {
    if (ST[i](x[i]) === undefined) {
      return;
    }
  }
  return [
    x[0],
    [x[1], x[2], x[3]],
    [x[4], x[5], x[6]],
    x[7],
    x[8],
    x[9],
    x[10],
    x[11],
    x[12],
    x.length === 16 ? [x[13], x[14], x[15]] : null,
  ];
}, 12);

// small, shallow, plain data for other modules: no odd keys, no long strings, a limited number of values
function plain(x, left, deep) {
  if (--left.n < 0 || deep > 8) {
    return;
  }
  if (x === null || typeof x === 'boolean') {
    return x;
  }
  if (typeof x === 'number') {
    return Number.isFinite(x) && Math.abs(x) < 1e10 ? x : undefined;
  }
  if (typeof x === 'string') {
    return /^[A-Za-z0-9_]{0,24}$/.test(x) ? x : undefined;
  }
  if (typeof x !== 'object') {
    return;
  }
  if (Array.isArray(x)) {
    const out = [];
    for (const y of x) {
      const v = plain(y, left, deep + 1);
      if (v === undefined) {
        return;
      }
      out.push(v);
    }
    return out;
  }
  const out: Record<string, any> = {};
  for (const k of Object.keys(x)) {
    if (k === 'name') {
      continue;
    } // names are looked up here, never taken from others
    if (!/^[A-Za-z0-9]{1,24}$/.test(k) || k in Object.prototype) {
      return;
    }
    const v = plain(x[k], left, deep + 1);
    if (v === undefined) {
      return;
    }
    out[k] = v;
  }
  return out;
}
