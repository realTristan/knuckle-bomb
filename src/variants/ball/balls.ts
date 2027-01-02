// One ball: its record and the round body the weapons see in G.extra (a hit becomes a push, see push.ts).
import { V, G } from '../../core.ts';
import { R, X, S } from './state.ts';
import { struck } from './push.ts';

// ---------- the balls ----------
// what the weapons see of a ball: a thing with one round body
function thing(b) {
  return {
    id: 'ball' + b.i,
    name: 'Ball',
    extra: true,
    ghost: true,
    ball: R,
    scale: R / 0.66,
    r: 0.62,
    h: 2.9,
    eye: 1.35,
    p: V(),
    v: b.v,
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    alive: false,
    owner: null,
    bot: false,
    dummy: false,
    king: false,
    safe: 0,
    st: {},
    look: { char: 0, fit: 0, skin: 0 },
    w: null,
    load: [],
    move: 'ground',
    firing: false,
    hit(dmg, o) {
      struck(b, dmg, o);
    },
  };
}
// ball 0 is the one that is always there, ball 1 the golden one that comes late
export function makeBall(i) {
  const b = {
    i,
    on: false,
    p: V(),
    v: V(),
    at: V(),
    av: V(),
    mark: V(),
    push: V(),
    by: null,
    wait: 0,
    send: 0,
    still: 0,
    hop: 0,
    last: null,
    cheer: 0,
    into: -1,
    bump: 0,
    trail: 0,
    mine: 0,
    t: null as ReturnType<typeof thing> | null,
  };
  b.t = thing(b);
  return b;
}
// Whether the ball is in play and can be pushed or hit right now
export const live = (b) => X && S && b.on && b.into < 0 && G.phase == 'play' && G.time >= b.wait;
