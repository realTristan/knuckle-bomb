// Host only run(): who takes, returns and scores. Below it what every page does when told (`hb`, `hscore`, slap, fix).
import { arr, V } from '../../core.ts';
import {
  wallT,
  setWallT,
  WALLS,
  N,
  ban,
  HELD,
  G,
  X,
  near,
  base,
  BASE,
  DOWN,
  BACK,
  TAKE,
  carried,
  WIN,
  setSirenT,
  made,
  FLY,
  isPos,
  HOME,
  setWaveT,
  fixed,
} from './state.ts';
import { fix } from './damage.ts';
import { fall, goHome, send } from './banana.ts';
import { mineTeam } from './base.ts';

// The host's frame: pick up, return, score
export function run(dt) {
  if (setWallT(wallT + dt) > WALLS) {
    setWallT(0);
    fix(0, N);
    fix(1, N);
  }
  for (let t = 0; t < 2; t++) {
    const b = ban[t];
    b.air -= dt;
    if (b.s == HELD) {
      const p = G.players.get(b.id);
      if (!p || !p.alive || X.team(p) != 1 - t) {
        fall(t, p ? p.p : b.p);
        continue;
      }
      const c = 1 - t;
      // home with it is enough, wherever your own banana is
      if (near(p.p, base[c], BASE + 0.4, 12)) {
        X.point(c, 1);
        X.add(p.id, 15, arr(p.p), 'capture');
        X.send('hscore', { i: c, a: p.id });
        goHome(t);
        setWallT(0);
        fix(0, N);
        fix(1, N);
      }
      continue;
    }
    if (b.s == DOWN && (b.t > BACK || G.world.hazard?.(b.p.x, b.p.y, b.p.z) || b.p.y < (G.world.map?.flood?.() || 0))) {
      goHome(t);
      continue;
    }
    if (b.s == DOWN && b.air > 0) {
      continue;
    }
    for (const p of G.players.values()) {
      // from a ride too: own() makes them climb out
      if (!p.alive || p.dummy || !near(p.p, b.p, TAKE + p.r * p.scale - 0.6, 5)) {
        continue;
      }
      const team = X.team(p);
      if (team == t && b.s == DOWN) {
        X.add(p.id, 3, arr(p.p), 'assist');
        goHome(t);
        break;
      }
      if (team != 1 - t || carried(p) >= 0) {
        continue;
      }
      send(t, HELD, p.id, p.p);
      break;
    }
  }
}

// ---------- heard by everybody ----------
const matchPoint = (t) => (X.score[t] | 0) == WIN - 1;
function onTaken(t, id, by) {
  const mine = t == mineTeam(),
    at = by ? by.p : ban[t].p;
  if (id === G.me) {
    X.say('You got it', 'Run home');
  } else if (mine) {
    X.say(matchPoint(1 - t) ? 'Stop them!' : 'They have your banana', 'Chase the thief');
  } else if (by) {
    X.say('Your team has theirs', 'Cover them');
  }
  X.sound(mine ? 'siren' : 'crown');
  G.fx?.ring?.(V(at.x, at.y + 0.3, at.z), 5, 0.4, X.TEAMC[1 - t]);
  setSirenT(0);
}
function onDropped(t, from) {
  const o = made?.bases[t],
    mine = t == mineTeam();
  if (o) {
    o.from.copy(from);
    o.fly = FLY;
  }
  X.say(mine ? 'Your banana is loose' : 'Their banana is loose', mine ? 'Touch it!' : 'Grab it!');
  X.sound('clank', from);
  X.sound('pop', from);
  G.fx?.confetti?.(V(from.x, from.y + 1, from.z), 30);
  G.fx?.ring?.(V(from.x, from.y + 1.5, from.z), 4, 0.3, '#ffcb1f', 0);
}
// The banana changed hands or place (`hb`)
export function onBanana(d) {
  const t = d.i;
  if ((t !== 0 && t !== 1) || !isPos(d.p) || ![HOME, HELD, DOWN].includes(d.n)) {
    return;
  }
  const b = ban[t],
    was = b.s,
    from = V().copy(b.p),
    by = d.n == HELD ? G.players.get(d.a) : null;
  Object.assign(b, { s: d.n, id: d.n == HELD ? (d.a ?? null) : null, t: 0 });
  b.p.fromArray(d.p);
  if (d.n == HELD) {
    onTaken(t, d.a, by);
  } else if (d.n == DOWN) {
    onDropped(t, from);
  } else if (was != HOME) {
    X.say(t == mineTeam() ? 'Your banana is back' : 'Their banana is back', '');
    X.sound('coin', b.p);
  }
}
function scoreWords(c, p, id) {
  const ours = c == mineTeam();
  if (matchPoint(0) && matchPoint(1)) {
    return X.say('Next one wins', '');
  }
  if (matchPoint(c)) {
    return X.say('Match point', ours ? 'One more!' : 'Guard your banana');
  }
  const team = ours ? 'Your team scores' : 'They score';
  X.say(id === G.me ? 'Banana stolen' : team, id === G.me ? '+1 for your team' : p?.name || '');
}
// The fireworks and words for a steal
export function onScored(d) {
  const c = d.i;
  if (c !== 0 && c !== 1) {
    return;
  }
  const at = base[c],
    ours = c == mineTeam();
  // it is home already: the message that follows says nothing more
  ban[1 - c].s = HOME;
  setWaveT(G.time);
  scoreWords(c, G.players.get(d.a), d.a);
  if (d.a === G.me) {
    G.fx?.pop?.('Stolen!', V(at.x, at.y + 4, at.z), 44, '#ffcb1f', 1);
  }
  G.fx?.shake?.(0.5);
  G.fx?.explode?.(V(at.x, at.y + 7, at.z), 4.5, { c: X.TEAMC[c], c2: '#ffcb1f' });
  G.fx?.confetti?.(V(at.x, at.y + 3, at.z), 110);
  G.fx?.ring?.(V(at.x, at.y + 0.3, at.z), 9, 0.6, X.TEAMC[c]);
  X.sound(ours ? 'win' : 'lose');
}
// the slap of a thief, seen by everybody
export function onSlap(d) {
  const by = G.players.get(d.by),
    at = G.players.get(d.id);
  if (d.w != 'slam' || !by || !at || carried(by) < 0 || !isPos(d.p)) {
    return;
  }
  const p = V(d.p[0], d.p[1] + 1.8, d.p[2]);
  G.fx?.pop?.('Smack!', V(p.x, p.y + 1, p.z), 34, '#ffcb1f', 1);
  G.fx?.ring?.(p, 3.5, 0.25, '#fff', 0);
  G.fx?.puff?.({ p, s: 1, c: '#fff3c0', c2: '#ff9a1f', grow: 0.3, life: 0.35 });
  X.sound('head', p);
  if (d.id === G.me || d.by === G.me) {
    G.fx?.shake?.(0.5);
  }
}
// hold use at home, one block at a time
export function onFix(d, from) {
  const p = G.players.get(d.a),
    t = d.i;
  if (!X.host || !p || p.owner !== from || !p.alive || X.team(p) !== t || !near(p.p, base[t], BASE + 2.5)) {
    return;
  }
  if (G.time < (fixed.get(p.id) || 0)) {
    return;
  }
  fixed.set(p.id, G.time + 0.3);
  fix(t, 1);
}
