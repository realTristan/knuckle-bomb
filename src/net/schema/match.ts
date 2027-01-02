// Events of a match, a 1v1, a hideout, vehicles, props, and what all rooms share. Who may send each is in rooms.ts,
// whether it is likely in ../guard/checks.ts.
// Careful: the numbers are limits (damage 400, positions 100 m). A bigger map or a stronger gun must fit or the event
// is refused and counted against the sender.

import { RULE_IDS } from '../../options.ts';
import { MAPS } from '../../maps/list.ts';
import { KINDS } from '../../powers.ts';
import { RANGE as DEN, MOST as DEN_MOST, WALLS, FLOORS } from '../../hideout/items.ts';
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
  id,
  weapon,
  key,
  pos,
  dir,
  push,
  seed,
  time,
  look,
  why,
  STATUS,
} from './check.ts';

// events. by, id and who may send them are checked in guard.js
// what the kinds of a match say to each other, see js/variants.js
const vmsg = shape({
  a: opt(nul(id)),
  b: opt(nul(id)),
  i: opt(int(0, 1e6)),
  n: opt(int(0, 1e6)),
  p: opt(pos),
  q: opt(pos),
  v: opt(list(num(-1e6, 1e6), 24)),
  k: opt(key),
  l: opt(list(id, 8)),
});
export const MATCH_EVENTS = {
  shot: shape({ id, w: weapon, o: pos, d: dir, s: opt(seed), x: opt(or(num(-1000, 1000), bool, id)) }),
  hit: shape({
    to: id,
    by: id,
    dmg: num(0, 400),
    w: opt(nul(key)),
    head: opt(bool),
    dir: opt(nul(dir)),
    k: opt(nul(or(num(-90, 90), push))),
    st: opt(one(STATUS)),
    stT: opt(num(0, 20)),
  }),
  hurt: shape({
    id,
    by: opt(nul(id)),
    dmg: num(0, 1000),
    head: opt(bool),
    hp: num(-1000, 1000),
    p: opt(nul(pos)),
    w: opt(nul(key)),
    s: opt(num(0, 100)),
  }),
  die: shape({
    id,
    by: opt(nul(id)),
    w: opt(nul(key)),
    head: opt(bool),
    p: opt(nul(pos)),
    dir: opt(nul(push)),
    f: opt(nul(or(num(-200, 200), push, bool))),
  }),
  spawn: shape({ id, p: pos, yaw: opt(num(-1000, 1000)) }),
  boom: shape({ p: pos, r: num(0, 30), w: opt(nul(key)), by: opt(nul(id)), s: opt(seed) }),
  status: shape({ id, k: one(STATUS), t: num(0, 20), by: opt(nul(id)) }),
  take: shape({ i: int(0, 1e6), id }),
  brings: shape({ id, l: list(key, 24) }),
  pow: shape({ i: int(0, 4), id: nul(id), g: nul(one(KINDS)), k: one(KINDS), p: pos, t: num(0, 30) }),
  emote: shape({ id, k: or(int(0, 15), key) }),
  // a reload or a drawn bow, so others see and hear it: t = seconds it takes, or may be held
  act: shape({ id, w: weapon, k: one(['reload', 'pull']), t: num(0, 10) }),
  // js/guns/h.js: a block put by the wall gun (c = its cell), one shot to bits, and a decoy that somebody (id) popped
  hput: shape({ id, c: int(0, 999999) }),
  hbrk: shape({ id, c: int(0, 999999) }),
  hpop: shape({ id, o: id, s: seed }),
  // things on the map that react, see js/world/props.js
  prop: shape({ i: int(0, 254), e: int(0, 3), by: opt(nul(id)), s: opt(seed), p: opt(pos), d: opt(dir) }),
  phit: shape({ id, i: int(0, 254), dmg: num(0, 400) }),
  // the gun lying in a shop of js/maps/mall.js is taken. No id: only that it is gone
  shopgun: shape({ i: int(0, 3), id: nul(id) }),
  score: shape({ id, n: num(-20, 300), why: opt(nul(why)), p: opt(nul(pos)), total: opt(num(-1000, 10000)) }),
  rebuild: shape({ b: or(int(0, 65535), list(int(0, 65535), 400)), s: opt(seed) }),
  chaos: shape({ k: key, at: opt(time), s: opt(seed), m: opt(seed) }),
  chaosgo: shape({ k: key, s: opt(or(seed, nul(id))), id: opt(nul(id)) }),
  nana: shape({ i: int(0, 255), id }),
  slap: shape({ p: pos }),
  slam: shape({ id, p: pos, k: num(0, 10), r: num(0, 30) }),
  chaosend: shape({ k: key }),
  // a hideout (js/hideout): the whole layout as numbers, and somebody using a thing in it
  den: shape({
    w: int(0, WALLS.length - 1),
    f: int(0, FLOORS.length - 1),
    p: list(tuple(...DEN.map(([a, b]) => int(a, b))), DEN_MOST),
  }),
  denuse: shape({ id, i: int(0, DEN_MOST - 1) }),
  brk: shape({ i: list(int(0, 65535), 64), e: opt(int(0, 1023)) }),
  crate: shape({ i: int(0, 1e6), p: pos, k: weapon }),
  golden: shape({ id: nul(id), p: opt(nul(pos)) }),
  over: shape({
    win: opt(list(id, 8)),
    team: opt(int(-1, 1)),
    ranks: list(
      shape({
        id,
        score: num(-1000, 10000),
        splats: int(0, 10000),
        deaths: int(0, 10000),
        bot: opt(bool),
        look: opt(look),
      }),
      8,
    ),
  }),
  vteam: shape({ a: list(id, 8), b: list(id, 8) }),
  vpoint: shape({ t: int(0, 1), n: int(0, 9999) }),
  vx: shape({ w: key, d: vmsg }),
  vq: shape({ w: key, d: vmsg }),
  rematch: shape({ s: opt(seed) }),
  duelround: shape({ n: int(1, 40), seed, at: time, rule: opt(one(RULE_IDS)), hardcore: opt(bool) }),
  // a 1v1 is over and this one wants another
  dagain: shape({ id }),
  // where a remote duck is, ten times a second, see js/guns/i.js
  drone: shape({ id, p: pos, y: num(-1e4, 1e4), s: seed }),
  duelend: shape({ n: int(1, 40), win: nul(id), why: one(['splat', 'time', 'draw', 'coin', 'left']) }),
  veh: shape({
    i: opt(or(int(0, 63), key)),
    id: opt(nul(id)),
    k: opt(key),
    p: opt(pos),
    v: opt(push),
    yaw: opt(num(-1000, 1000)),
    pitch: opt(num(-10, 10)),
    by: opt(nul(id)),
    hp: opt(num(-1000, 5000)),
    soft: opt(int(0, 1)),
  }),
  // quick chat and stickers: only a number, see js/wheel.js
  say: shape({ id, i: int(0, 19) }),
  // the next map, see js/party.js: three places in MAPS, and a vote for one of them
  ballot: shape({ l: list(int(0, MAPS.length - 1), 3) }),
  vote: shape({ id, i: int(0, 2) }),
  // a tournament, see js/cup.js: who was drawn where, who won so far, and what happens now
  cup: shape({ l: list(id, 8), w: list(id, 7), k: one(['draw', 'fight', 'done']), at: time, n: int(0, 1e6) }),
  // the train map: wagon i was unhooked at that second, see js/maps/train.js
  wagon: shape({ i: int(0, 7), at: time, by: opt(nul(id)) }),
};
