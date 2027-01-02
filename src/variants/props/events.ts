// Every page: the noises, the blast, the boo, being found and the end of a round.
import { V, G, clamp } from '../../core.ts';
import {
  world,
  NAMES,
  SIZE,
  X,
  S,
  TAUNT_EVERY,
  NOISES,
  BLAST_EVERY,
  BLAST_R,
  hider,
  BOO_EVERY,
  BOO_R,
  HEAL,
} from './state.ts';
import { ahead, WIDE, sight, mind } from './bots.ts';

// the wrong guess goes off in their face and throws them on their back
export function backfire(p, k, at) {
  const thing = world.list.find((q) => q.k == k && Math.hypot(q.x - at[0], q.z - at[2]) < 0.5);
  if (thing) {
    thing.wob = 1;
  }
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw),
    face = V(p.p.x + fx * 1.6, p.p.y + 2.3 * p.scale, p.p.z + fz * 1.6);
  G.fx?.explode?.(face, 1.6, { quiet: true });
  G.fx?.confetti?.(face, 24);
  G.fx?.pop?.(
    'Only a ' + NAMES[k].toLowerCase(),
    V(at[0], at[1] + SIZE(k).h + 0.8, at[2]),
    p.id == G.me ? 30 : 22,
    '#ff8a1e',
    p.id == G.me,
  );
  X.sound('boing', p);
  X.sound('boom', p);
  shove(p, V(-fx, 0, -fz), 9);
}
// throws somebody I run that way
function shove(p, dir, power) {
  if (!G.mine(p) || !p.alive) {
    return;
  }
  const v = V(dir.x, 0, dir.z)
    .setLength(power)
    .setY(power * 0.75);
  if (p.id == G.me) {
    G.player?.knock?.(v);
  } else {
    p.v.copy(v);
    p.ground = false;
  }
}

// ---------- noise, boo and the last one ----------
// a loud silly noise from where they stand: bananas, and more of them under a hunter's nose
export function noise(p, n) {
  const at = V(p.p.x, p.p.y + 1.6, p.p.z);
  S.heard.set(p.id, { t: G.time, p: p.p.clone() });
  S.cool.set(p.id, G.time + TAUNT_EVERY);
  G.audio?.play?.(NOISES[n % NOISES.length], p.id == G.me ? { own: 1 } : { p: at, vol: 1.5 });
  for (const r of [2, 4, 6]) {
    G.fx?.ring?.(at, r, 0.25 + r * 0.07, '#ffcb1f', 0);
  }
  G.fx?.confetti?.(at, 12);
  G.fx?.pop?.('Yoo hoo', V(at.x, at.y + 1.4, at.z), 30, '#ffcb1f', true);
}
// The last hider's bang that throws hunters
export function blast(p) {
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  S.cool.set(p.id, G.time + BLAST_EVERY);
  S.heard.set(p.id, { t: G.time, p: p.p.clone() });
  G.fx?.explode?.(at, 5.5);
  G.fx?.ring?.(at, BLAST_R, 0.45, '#ee2f78', 0);
  G.fx?.confetti?.(at, 60);
  G.fx?.shake?.(clamp(1 - G.cam.position.distanceTo(at) / 30, 0, 0.8));
  G.audio?.play?.('bigboom', { p: at });
  for (const q of G.players.values()) {
    if (!hider(q) && q.p.distanceTo(p.p) < BLAST_R) {
      shove(q, V().subVectors(q.p, p.p), 20);
    }
  }
}
// everything near jumps with fright: hiders for sure, and some plain things so it proves nothing
export function boo(p, seed) {
  const at = V(p.p.x, p.p.y + 0.2, p.p.z),
    f = X.rng(seed),
    spots = [];
  S.cool.set(p.id, G.time + BOO_EVERY);
  for (const r of [BOO_R * 0.5, BOO_R]) {
    G.fx?.ring?.(at, r, 0.5, '#4be1ff');
  }
  G.fx?.pop?.('Boo', V(at.x, at.y + 3.4, at.z), 40, '#4be1ff', true);
  X.sound('yell', p);
  const jump = (v, who, thing) => {
    spots.push({ at: v.clone(), who, thing });
    G.fx?.pop?.('Eek', V(v.x, v.y + 2, v.z), 22, '#fff');
    X.sound('boing', v);
  };
  for (const q of G.players.values()) {
    if (q.alive && hider(q) && q.p.distanceTo(p.p) < BOO_R) {
      S.hop.set(q.id, G.time);
      jump(q.p, q, null);
    }
  }
  let fakes = 3;
  for (const q of world.list) {
    if (Math.hypot(q.x - p.p.x, q.z - p.p.z) >= BOO_R || f() > 0.35 || fakes <= 0) {
      continue;
    }
    fakes--;
    q.hop = 1;
    jump(V(q.x, q.y, q.z), null, q);
  }
  // a hunting bot goes for something it saw jump, true or not
  if (!X.host || !p.bot) {
    return;
  }
  const seen = spots.filter((e) => ahead(p, e.at) > WIDE && sight(p, e.at));
  if (seen.length) {
    mind(p).check = seen[(Math.random() * seen.length) | 0];
  }
}
// One hider left: words and a refill
export function lastOne(p) {
  S.last = p.id;
  S.cool.delete(p.id);
  if (G.mine(p)) {
    p.hp = p.maxHp;
  }
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  G.fx?.confetti?.(at, 60);
  X.say(p.id == G.me ? 'Last one standing' : 'One hider left', p.id == G.me ? 'Run and blast' : 'Get ' + p.name);
  X.sound('chaos');
}
// confetti, a bang and the name: being found is everybody's business
export function found(p, by) {
  const at = V(p.p.x, p.p.y + 1, p.p.z);
  G.fx?.explode?.(at, 3, { quiet: true });
  G.fx?.confetti?.(at, 70);
  G.fx?.pop?.('Found', V(at.x, at.y + 2, at.z), 44, '#ff8a1e', true);
  X.sound('pop', p.p);
  X.sound('siren');
  const left = S.hide.filter((id) => !S.out.has(id) && G.players.has(id)).length;
  const found = by?.id == G.me ? 'You found ' + p.name : p.name + ' is found';
  const title = p.id == G.me ? 'Found you' : found;
  const count = left ? left + ' left' : '';
  X.say(title, p.id == G.me ? 'Now you hunt' : count);
  if (!by) {
    return;
  }
  if (by.id == G.me) {
    G.fx?.shake?.(0.5);
  }
  if (G.mine(by) && by.alive) {
    by.hp = Math.min(by.maxHp, by.hp + HEAL);
  }
}
// the end of a round: whoever is still a thing pops out of it
export function reveal(won) {
  for (const id of S.hide) {
    const p = G.players.get(id);
    if (!p?.alive || S.out.has(id)) {
      continue;
    }
    const at = V(p.p.x, p.p.y + 1, p.p.z);
    G.fx?.explode?.(at, 2.5, { quiet: true });
    G.fx?.confetti?.(at, won ? 90 : 30);
    X.sound('pop', p.p);
  }
}
