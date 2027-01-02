// Events of Zombies (src/zombies.ts). They exist only in a Zombies room, see rooms.ts.
// Careful: zs is the zombie list the host sends, its tuple must match pack() in src/zombies (count, order, ranges).

import { DRAWN } from '../../weather.list.ts';
import { IDS, ACTS } from '../../zombies/kinds.ts';
import { num, int, bool, one, nul, opt, list, tuple, shape, id, weapon, key, pos, dir, time } from './check.ts';

export const ZOMBIE_EVENTS = {
  // Zombies, see src/zombies.ts. A zombie goes by a number: see pack() there
  zbreak: shape({ n: int(1, 999), until: time, wx: opt(one(DRAWN)) }),
  zwave: shape({ n: int(1, 999) }),
  zover: shape({ n: int(0, 999) }),
  zdown: shape({ id }),
  zup: shape({ id, by: opt(nul(id)) }),
  zdie: shape({ id, k: one(IDS), p: pos, by: opt(nul(id)), w: opt(nul(key)) }),
  zbite: shape({ id, dmg: num(0, 150), d: dir, k: num(0, 30) }),
  zhit: shape({
    id,
    z: id,
    dmg: num(0, 1000),
    w: opt(nul(key)),
    head: opt(bool),
    d: opt(nul(dir)),
    k: num(0, 45),
    x: opt(num(-3, 3)),
    y: opt(num(-2, 6)),
  }),
  zs: shape({
    t: int(0, 5000),
    l: list(
      tuple(
        int(1, 1e6),
        int(0, IDS.length - 1),
        num(-100, 100),
        num(-30, 160),
        num(-100, 100),
        num(-7, 7),
        int(0, ACTS.length - 1),
        int(0, 100),
        int(0, 63),
        int(0, 8191),
        int(0, 7),
      ),
      48,
    ),
  }),
  zspit: shape({ id, p: pos, aim: pos, t: num(0, 8), rock: bool }),
  zpop: shape({ p: pos }),
  zstock: shape({
    c: list(int(0, 9), 40),
    l: list(list(num(-1000, 10000), 5), 12),
    got: opt(shape({ id, k: int(0, 2) })),
  }),
  zneed: shape({ id, v: int(0, 2) }),
  zstomp: shape({ p: pos }),
  zbag: shape({ p: pos, aim: pos, t: num(0, 8) }),
  zpull: shape({ id, to: id }),
  zzap: shape({ p: pos, ids: list(id, 8) }),
  // what a zombie throws, and what one does that has to be seen
  zlob: shape({
    k: one(['tnt', 'bundle', 'gas', 'pie', 'needle', 'ball']),
    p: pos,
    aim: pos,
    t: num(0, 8),
    by: opt(nul(id)),
  }),
  zfx: shape({
    k: one(['fire', 'slime', 'pie', 'jam', 'heal', 'honk', 'leap', 'thud', 'whip']),
    id: opt(id),
    p: opt(pos),
    l: opt(list(id, 8)),
  }),
  // the shop, the secret and the boss tricks of a run, see src/zombies/shop.ts, secret.js and bosses.js
  zbuy: shape({ id, i: int(0, 15) }),
  zbought: shape({ id, i: int(0, 15), t: int(0, 1e6), c: int(0, 999), k: opt(weapon), s: opt(int(0, 11)) }),
  zuse: shape({ id }),
  // the way out, see src/zombies/escape.ts: something done (fit, start, get on, pump, spill), and the whole state
  zride: shape({ id, k: int(0, 4) }),
  zesc: shape({
    s: int(0, 1e6),
    trip: int(0, 999),
    n: int(0, 5),
    q: list(tuple(int(0, 5), int(0, 15), nul(id), nul(pos), int(0, 1e6), num(0, 1)), 3),
    r: nul(tuple(num(-90, 90), num(-30, 160), num(-90, 90), num(-7, 7))),
    hp: num(0, 2e4),
    max: num(0, 2e4),
    t: time,
    left: num(0, 100),
    boss: bool,
    ab: list(id, 8),
    out: list(tuple(id, int(0, 999)), 32),
  }),
  zsec: shape({ s: int(0, 1e6), n: int(0, 4), i: int(0, 7), j: int(0, 4), l: list(int(0, 2), 4), e: int(0, 4) }),
  zboss: shape({
    id,
    k: one(['copy', 'car', 'lob', 'shot', 'raise']),
    w: opt(weapon),
    p: opt(pos),
    aim: opt(pos),
    t: opt(num(0, 8)),
    l: opt(list(pos, 4)),
  }),
};
