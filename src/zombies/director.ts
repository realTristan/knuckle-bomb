// The director of a run: when a break and a wave begin, how many come and which kinds, and when it is over. lead() runs on
// the host only (from update); onBreak, onWave and onOver run on every page when the host's message arrives.
// Owns D.phase, D.wave, D.todo, D.boss.
// Careful: anything new that happens once per wave goes into onBreak, which also calls the onBreak of areas, shop,
// hardcore, secret and the way out. The run ends when nobody stands and nobody has a spare life (shop) or got away.
import { arr, V, pick } from '../core.ts';
import { specials } from '../guns/index.ts';
import { KINDS } from './kinds.ts';
import * as bosses from './bosses.ts';
import * as shop from './shop.ts';
import * as hard from './hardcore.ts';
import * as secret from './secret.ts';
import * as escape from './escape.ts';
import * as waves from './waves.ts';
import * as areas from './areas.ts';
import { allowed } from '../weather.list.ts';
import {
  A,
  BREAK,
  D,
  FIRST,
  G,
  HORDE,
  MOST,
  fromHost,
  isDown,
  list,
  on,
  people,
  rules,
  st,
  standing,
} from './state.ts';
import { rise } from './downed.ts';
import { pay } from './deaths.ts';
import { alive, gate, gates, hold, make, refresh, spot } from './horde.ts';

// ---------- waves ----------
const count = (n) => Math.round(9 + 3.5 * n + 2 * (people().length - 1));
/** Which kind comes out next at this gate; a boss takes one slot. */
export function choose(g) {
  if (D.boss && D.todo <= count(D.wave) / 2) {
    D.boss = false;
    return bosses.pickFor(D.wave);
  }
  const out: Record<string, any> = {};
  for (const z of list) {
    if (z.alive) {
      out[z.k] = (out[z.k] || 0) + 1;
    }
  }
  // a wave of dogs is dogs, however many are out
  const room = (k) =>
    (k == 'dog' && !!waves.theme(D.wave)) || (out[k] || 0) < (KINDS[k].most ?? (k == 'brute' ? 3 : 99));
  let k = areas.kind(g, D.wave);
  if (!k || !room(k)) {
    const open = waves.mix(D.wave).filter(room);
    let r = Math.random() * open.reduce((s, k) => s + KINDS[k].weight, 0);
    k = open.find((k) => (r -= KINDS[k].weight) < 0) || open[0] || 'walker';
  }
  // those that bring others take their places too (the caller takes one)
  if (KINDS[k].costs && D.todo > 1) {
    D.todo = Math.max(1, D.todo - KINDS[k].costs + 1);
  }
  return k;
}
/** A break begins: lifts and heals everybody, and tells areas, shop, hardcore, secret. */
export function onBreak(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || (d.n <= D.wave && D.phase != 'wait')) {
    return;
  }
  Object.assign(D, { phase: 'break', wave: d.n, at: G.time, until: d.until, todo: 0 });
  if (d.wx) {
    G.weather.set(d.wx);
  }
  D.shots.length = 0;
  D.lobs = [];
  D.patches = [];
  D.used = {};
  for (const p of people()) {
    if (escape.gone(p.id)) {
      continue;
    }
    if (isDown(p)) {
      rise(p, hard.on() ? p.maxHp / 2 : p.maxHp);
    }
    p.backAt = 0;
    // Hardcore: whoever bled out comes back hurt, or that would beat being lifted
    if (!p.alive) {
      if (G.mine(p)) {
        G.rules.respawn(p);
        if (hard.on()) {
          p.hp = p.maxHp / 2;
        }
      }
    } else if (!hard.on()) {
      p.hp = p.maxHp;
    }
    if (d.n > 1 && rules()) {
      pay(p.id, 'zwave');
    }
  }
  if (!areas.onBreak(D, rules()) && d.n > 1 && rules()) {
    supply(d.n);
  }
  shop.onBreak(d.n);
  hard.onBreak(d.n);
  secret.onBreak();
  if (d.n == 1 && rules()) {
    secret.start();
    escape.start();
  }
}
// something to run for while nothing bites
function supply(wave) {
  const h = hold(),
    a = Math.random() * 6.28;
  let x = h.x + Math.cos(a) * 7,
    z = h.z + Math.sin(a) * 7;
  if (G.world.free?.(A.set(x, h.y + 0.05, z)) === false) {
    x = h.x;
    z = h.z;
  }
  G.send('crate', { i: 400 + wave, p: arr(V(x, G.world.ground(x, z, h.y + 1), z)), k: pick(specials()) });
}
/** The wave begins: how many are to come. */
export function onWave(d, from) {
  if (!on() || !fromHost(from) || G.phase != 'play' || D.phase != 'break') {
    return;
  }
  Object.assign(D, {
    phase: 'wave',
    wave: d.n,
    at: G.time,
    todo: count(d.n),
    spawnT: G.time + 0.5,
    boss: d.n % 5 == 0,
  });
}
/** The run is lost. */
export function onOver(d, from) {
  if (!on() || !fromHost(from) || D.phase == 'over') {
    return;
  }
  Object.assign(D, { phase: 'over', at: G.time, survived: d.n });
}
// the host runs the game
export function lead(raw) {
  const t = G.time;
  if (D.phase == 'wait') {
    // others need a moment to get here
    if ((D.waitT += raw) > (G.online ? 1.5 : 0.2)) {
      G.send('zbreak', { n: 1, until: +(t + FIRST).toFixed(3) });
    }
    return;
  }
  if (D.phase == 'over') {
    return;
  }
  const all = people();
  const dead = !all.some((p) => standing(p) || shop.saved(p.id)) || escape.allGone(all);
  if (all.length && t - D.at > 0.5 && !escape.holds() && dead) {
    return G.send('zover', { n: Math.max(0, D.wave - 1) });
  }
  if (escape.away()) {
    return;
  }
  // the ride is being held: they never stop coming, from every side, and there is no break
  if (escape.horde()) {
    if (D.phase == 'break') {
      G.send('zwave', { n: D.wave });
    } else if (alive() < HORDE && t >= D.spawnT) {
      D.spawnT = t + 0.3;
      const g = escape.gate(gates());
      make(st.next, choose(g), spot(g), g.yaw);
      if (D.todo > 0) {
        D.todo--;
      }
      refresh();
    }
    return;
  }
  if (D.phase == 'break') {
    if (t >= D.until) {
      G.send('zwave', { n: D.wave });
    }
    return;
  }
  const n = alive();
  if (D.todo > 0) {
    if (n < MOST && t >= D.spawnT) {
      D.spawnT = t + Math.max(0.25, 0.95 - D.wave * 0.06);
      const g = gate();
      const z = make(st.next, choose(g), spot(g), g.yaw);
      D.todo--;
      // dogs never come alone
      const [lo, hi] = KINDS[z.k].pack || [1, 1];
      for (let i = Math.round(lo + Math.random() * (hi - lo)); i > 1 && D.todo > 0 && alive() < MOST; i--) {
        make(st.next, z.k, spot(g), g.yaw);
        D.todo--;
      }
      refresh();
    }
  } else if (!n) {
    // a themed wave may bring its own sky, where the map can have it
    let wx = waves.theme(D.wave + 1)?.wx;
    if (!wx || !allowed(G.mapId, G.world.map, 'zombie').includes(wx)) {
      wx = waves.theme(D.wave)?.wx ? 'day' : Math.random() < 0.5 && G.weather.next();
    }
    G.send('zbreak', { n: D.wave + 1, until: +(t + BREAK).toFixed(3), ...(wx && { wx }) });
  }
}
