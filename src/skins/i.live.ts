// What the skins of set I show: worked out on every screen from what it sees anyway, and put into four numbers of the
// gun's own material (gun.live, see src/assets.ts). Nothing is sent and no texture is made.
import { G } from '../core.ts';
import { ALL } from './index.ts';
import { splatsOf } from './i.gold.ts';

const now = () => performance.now() / 1000;
const who = new Map();
const of = (id) => who.get(id) || (who.set(id, { life: 0, last: -99, won: false, w: {} }), who.get(id));
function splat(by, w) {
  const r = of(by);
  r.life++;
  r.last = now();
  r.w[w] = (r.w[w] | 0) + 1;
}
G.on('die', ({ id, by, w }) => {
  of(id).life = 0;
  if (by != null && by !== id) {
    splat(by, w);
  }
});
G.on('zdie', ({ by, w }) => {
  if (by != null) {
    splat(by, w);
  }
});
G.on('zdown', ({ id }) => {
  of(id).life = 0;
});
G.on('spawn', ({ id }) => {
  of(id).life = 0;
});
G.on('over', (d) => {
  const id = d?.ranks?.[0]?.id;
  if (id != null) {
    of(id).won = true;
  }
});
G.on('started', () => who.clear());

// one state for everybody, filled anew each time
const S = { life: 0, hp: 1, fire: false, reload: -1, count: 0, cheer: 99, won: false };
function write(gun, t) {
  // a stand in for a gun that is still on the way has a second one of its own
  for (const o of [gun, gun.second]) {
    const L = o?.live;
    if (!L) {
      continue;
    }
    // the first look jumps straight to where things are
    const dt = L.t ? Math.min(0.1, t - L.t) : 1;
    L.t = t;
    ALL[L.skin].live?.(L.v, S, dt);
  }
}
// in the locker one thing after the other happens, so one can see what it does
export function demo(gun, w, reload = -1, fire = false) {
  const t = now(),
    k = t % 11;
  S.life = Math.floor(k / 1.2);
  S.hp = 0.5 + 0.5 * Math.cos(t * 0.75);
  S.fire = fire || t % 5 > 3.6;
  let picked;
  if (reload >= 0) {
    picked = reload;
  } else if (t % 6 < 2.2) {
    picked = (t % 6) / 2.2;
  } else {
    picked = -1;
  }
  S.reload = picked;
  S.cheer = t % 5;
  S.count = splatsOf(G.save.data, w) + Math.floor((t % 25) / 5);
  S.won = false;
  write(gun, t);
}
// p: who holds it. reload 0..1 or -1, fire: the trigger is held
export function feed(gun, p, reload = -1, fire = false) {
  // the locker's own little match
  if (!p || p.id == 'lk') {
    return demo(gun, p?.w, reload, fire);
  }
  const r = of(p.id),
    t = now();
  S.life = r.life;
  S.hp = p.alive ? Math.max(0, Math.min(1, p.hp / (p.maxHp || 100))) : 0;
  S.fire = fire;
  S.reload = reload;
  S.count = p.id === G.me ? splatsOf(G.save.data, p.w) : r.w[p.w] | 0;
  S.cheer = t - r.last;
  S.won = r.won;
  write(gun, t);
}
