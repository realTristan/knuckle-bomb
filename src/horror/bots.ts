// Computer players in Horror. src/bots.ts walks, climbs and finds the way, here is what they want.
// The monster only knows what it sees and hears. Runners keep out of sight, hide, do the jobs, get out, and shoot back.
// How good they are comes from level() of src/bots.ts: see, lunge, hides, pace, rest, turn, aim, bolt, sneak.
//
// Called by bots.ts of the game (think, act) for computer players and by horror.ts update (ghosts). Runs on the host only.
// They press the same things as people, through G.horror.use, so the host checks them like anybody.
// Careful: its memory is per bot and per round; reset() clears it between matches.
import { V, clamp, rr, pick } from '../core.ts';
import { level } from '../bots.ts';
import { MONSTERS, aimStep } from './monsters.ts';
import * as noise from './noise.ts';
let G, kit;
const mind = new Map(); // id -> what it remembers
const SEE = 24,
  BACK = 6,
  BLIND = 7; // the Howler only knows what is right by it
const WANT = 30,
  SHOOT = [4, 25],
  MISS = 0.11; // how far a gun is worth the walk, between which distances it shoots, how far off it aims
const HURT = 0.35,
  DUCK: [number, number] = [3, 5]; // health left when the monster starts to get out of sight, and for how many seconds
const A = V(),
  B = V(),
  AT = V();
const now = () => G.time,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const reach = (p, b) => flat(p.p, b.goalP) < 1.7 && Math.abs(p.p.y - b.goalP.y) < 2;
function mem(id) {
  const n = G.horror.s.n;
  let h = mind.get(id);
  if (h?.n !== n) {
    mind.set(
      id,
      (h = {
        n,
        prey: null,
        seenT: -99,
        seen: V(),
        act: now() + rr(0.3, 0.7),
        shy: rr(0, 1),
        rest: 0,
        calm: 0,
        flash: 0,
        fight: false,
        next: 0,
        fire: 0,
        off: 0,
        lift: 0,
        duck: 0,
        peek: 0,
        been: [],
        swing: 0,
        boo: now() + rr(4, 9),
        turn: rr(0, 6),
        ear: 0,
        ability: now() + rr(3, 8),
        check: -1,
        given: 0,
        out: 0,
        nohide: 0,
        peep: 0,
        pulse: 0,
        slip: 0,
        start: now() + rr(8, 24),
      }),
    );
  }
  return h;
}
// how much of q is before the eyes of p, 1: straight ahead
const ahead = (p, q) => {
  const x = q.p.x - p.p.x,
    z = q.p.z - p.p.z;
  return (x * -Math.sin(p.yaw) + z * -Math.cos(p.yaw)) / (Math.hypot(x, z) || 1);
};

// A few times a second per bot: where to go and what to do.
export function think(p, b, k) {
  kit = k;
  const H = G.horror,
    D = H.s,
    h = mem(p.id);
  b.hid = 0;
  p.zoom = 0;
  const i = D.in[p.id];
  if (i != null) {
    // inside: comes out after a while, when the monster is not at the door
    const m = G.players.get(D.monster);
    if (!h.out) {
      h.out = now() + rr(5, 11);
    }
    if ((now() > h.out && (!m || m.p.distanceTo(p.p) > 9 || D.blind > now())) || now() > h.out + 12) {
      if (H.use(p, 'hide')) {
        h.out = 0;
        h.nohide = now() + rr(14, 22);
      }
    }
  } else {
    h.out = 0;
  }
  if (D.phase == 'wait' || H.frozen(p)) {
    b.goal = '';
    b.path.length = 0;
    b.at = -1;
    b.hid = now();
    return;
  }
  if (H.role(p.id) == 'monster') {
    hunt(p, b, h);
  } else {
    run(p, b, h);
  }
}
function hunt(p, b, h) {
  const L = level(),
    H = G.horror,
    D = H.s,
    t = now();
  // badly hurt: now and then it gets out of sight for a moment
  if (D.hp < D.hpMax * HURT && D.sore > t && t > h.peek) {
    h.peek = t + rr(9, 14);
    if (Math.random() < 0.6) {
      h.duck = t + rr(...DUCK);
      b.goalT = 0;
    }
  }
  if (t < h.duck) {
    h.prey = null;
    if (t > b.goalT || reach(p, b)) {
      const q = G.players.get(D.last) || p,
        from = A.copy(q.p).setY(q.p.y + 1.6);
      kit.wander(
        p,
        b,
        'flee',
        (n) => {
          const to = B.set(n.x, n.y + 1.6, n.z).sub(from),
            l = to.length() || 1;
          return (
            (G.world.ray(from, to.divideScalar(l), l - 0.5) ? 20 : 0) + Math.min(30, flat(n, q.p)) - flat(n, p.p) * 0.5
          );
        },
        h.duck - t,
      );
    }
    return;
  }
  const M = MONSTERS[D.kind];
  let best = null,
    top = 99;
  for (const q of H.runners()) {
    if (!q.alive || D.in[q.id] != null) {
      continue;
    }
    const d = q.p.distanceTo(p.p),
      a = ahead(p, q);
    const far = L.see * (D.off[q.id] ? 0.6 : 1); // no light, harder to see
    // who hides is only found close up; the Howler has no eyes at all
    const seeing = D.hid[q.id] ? d < 2.6 : d < BACK * far || (d < SEE * far && a > 0.3);
    if (D.kind == 'howl' ? d < BLIND : seeing) {
      if (d < top && kit.sees(p, q)) {
        top = d;
        best = q;
      }
    }
    // a string, the puppet or a scream told on it
    if (D.seen[q.id] > t && t - h.seenT > 0.5) {
      h.seen.copy(q.p);
      h.seenT = t - 0.4;
      b.goalT = 0;
    }
  }
  // what it heard since it last listened, about where. The Howler is surest of it
  for (const q of noise.list) {
    if (q.n <= h.ear) {
      continue;
    }
    h.ear = q.n;
    if (
      q.id === p.id ||
      flat(q.p, p.p) > M.hear * L.see * (q.loud > 1 ? 1.5 : 0.65) ||
      t - h.seenT < (D.kind == 'howl' ? 0.4 : 2)
    ) {
      continue;
    }
    const off = D.kind == 'howl' ? 1.5 : 4;
    h.seen.set(q.p.x + rr(-off, off), q.p.y, q.p.z + rr(-off, off));
    h.seenT = t - 1;
  }
  abilities(p, h, best);
  // it saw somebody vanish about here: one of the doors
  const door = D.hides[h.check];
  if (door && !best) {
    if (flat(door.p, p.p) < door.r + 2 && Math.abs(door.p.y - p.p.y) < 2.5) {
      H.use(p, 'open', null, p.p, { i: h.check });
      h.check = -1;
      h.rest = t + 0.8;
    } else if (t > h.given) {
      h.check = -1;
    } else if (b.goalP.distanceTo(door.p) > 1) {
      kit.aimFor(p, b, 'gold', door.p.x, door.p.y, door.p.z, 7);
    }
    return;
  }
  if (best) {
    if (h.prey !== best.id && t - h.seenT > 3) {
      h.act = t + 0.35 * L.react;
    }
    h.prey = best.id;
    h.seenT = t;
    h.check = -1;
    h.seen.copy(best.p).addScaledVector(best.v, 0.35);
    if (b.goal != 'run' || t > b.goalT || b.goalP.distanceTo(h.seen) > 3) {
      kit.aimFor(p, b, 'run', h.seen.x, best.p.y, h.seen.z, 1);
    }
    return;
  }
  h.prey = null;
  // where it was last
  if (t - h.seenT < 7) {
    if (flat(p.p, h.seen) < 2.5) {
      h.seenT = -99;
      h.rest = t + rr(0.6, 1.2) * L.rest;
      b.goalT = 0;
      if (Math.random() < 0.55 * Math.min(1, L.hides)) {
        h.check = D.hides.findIndex((q) => flat(q.p, h.seen) < 8);
        h.given = t + 8;
      }
    } else if (b.goal != 'flee' || b.goalP.distanceTo(h.seen) > 1) {
      kit.aimFor(p, b, 'flee', h.seen.x, h.seen.y, h.seen.z, 7);
    }
    return;
  }
  if (t < h.rest) {
    b.hid = t;
    b.goal = '';
    b.path.length = 0;
    b.at = -1;
    return;
  }
  if (t < b.goalT && !reach(p, b) && b.goal == 'gold') {
    return;
  }
  h.been.push(p.p.clone());
  if (h.been.length > 6) {
    h.been.shift();
  }
  // a door on the way, just to see
  const near = D.hides.findIndex((q) => flat(q.p, p.p) < 6);
  if (near >= 0 && Math.random() < 0.12 * L.hides) {
    h.check = near;
    h.given = t + 8;
    return;
  }
  // the way out, once it is open, or work that is not done
  if (D.open && D.exit && Math.random() < 0.5) {
    const s = D.exit.p;
    return kit.aimFor(p, b, 'gold', s.x + rr(-6, 6), s.y, s.z + rr(-6, 6), 12);
  }
  const job = D.jobs.filter((q) => !q.done && h.been.every((e) => flat(e, q.p) > 9));
  if (job.length && Math.random() < 0.4) {
    const s = pick<any>(job).p;
    return kit.aimFor(p, b, 'gold', s.x, s.y, s.z, 11);
  }
  // or somewhere it has not been lately
  kit.wander(
    p,
    b,
    'gold',
    (n) => Math.min(...h.been.map((q) => flat(q, n)), 34) - Math.max(0, flat(p.p, n) - 40) * 0.6,
    10,
  );
}
// what each of them does besides running and biting
function abilities(p, h, best) {
  const H = G.horror,
    D = H.s,
    t = now(),
    L = level();
  if (D.kind == 'saw' || t < h.ability || D.blind > t) {
    return;
  }
  h.ability = t + rr(0.8, 1.6) / Math.min(1, L.lunge || 0.5);
  const knows = t - h.seenT < 3,
    l = flat(h.seen, p.p);
  if (D.kind == 'stalk') {
    if (!H.able(p.id, 'step') || !(knows ? l > 14 : Math.random() < 0.12)) {
      return;
    }
    const to = knows ? h.seen : pick<any>(D.jobs)?.p,
      q = to && aimStep(D, p, to);
    if (q && flat(q, to) < flat(p.p, to) - 5) {
      H.use(p, 'step', null, p.p, { q: [q.x, q.y, q.z] });
    }
  } else if (D.kind == 'howl') {
    if (knows && l < 15) {
      H.use(p, 'scream');
    }
  } else {
    if (knows && l > 8 && l < 40 && H.able(p.id, 'puppet')) {
      H.use(p, 'puppet', V(h.seen.x - p.p.x, 0, h.seen.z - p.p.z).normalize());
    } else if (
      !best &&
      H.able(p.id, 'string') &&
      (D.jobs.some((q) => !q.done && flat(q.p, p.p) < 6) || Math.random() < 0.2) &&
      !D.strings.some((s) => flat(s.p, p.p) < 9)
    ) {
      H.use(p, 'string', dir(p));
    }
  }
}
function run(p, b, h) {
  const L = level(),
    D = G.horror.s,
    t = now(),
    m = G.players.get(D.monster);
  if (!m) {
    return;
  }
  const d = m.p.distanceTo(p.p),
    close = D.phase == 'hunt' && (d < 8 || (d < 17 && kit.sees(p, m))),
    arm = D.gun[p.id];
  // a gun and the monster in the open: stand up to it, see act()
  h.fight = !!arm && arm.n > 0 && D.phase == 'hunt' && m.alive && d > SHOOT[0] && d < SHOOT[1] && kit.sees(p, m);
  if (h.fight) {
    b.hid = t;
    b.goal = '';
    b.path.length = 0;
    b.at = -1;
    h.rest = 0;
    return;
  }
  // a gun close by is worth leaving the bush for
  const gun =
    !arm && !close && D.items.find((q) => q.k == 'gun' && t >= q.back && flat(q.p, p.p) < WANT && flat(q.p, m.p) > 10);
  if (gun) {
    h.rest = 0;
    if (b.goal != 'gold' || t > b.goalT || b.goalP.distanceTo(gun.p) > 1) {
      kit.aimFor(p, b, 'gold', gun.p.x, gun.p.y, gun.p.z, 9);
    }
    return;
  }
  // into a wardrobe or a bin when it is near and the monster is not looking
  if (D.phase == 'hunt' && t > h.peep && t > h.nohide && (close ? d > 5 : d < 16) && (D.blind > t || !kit.sees(p, m))) {
    h.peep = t + rr(1, 2);
    const i = freeHide(D, p, 2.2);
    if (
      i >= 0 &&
      Math.random() < (close ? 0.6 : 0.2) * Math.min(1, L.hides) &&
      G.horror.use(p, 'hide', null, p.p, { i })
    ) {
      return;
    }
  }
  // the way is open: out
  if (D.open && D.exit && (d > 7 || flat(p.p, D.exit.p) < flat(m.p, D.exit.p))) {
    const s = D.exit.p;
    h.rest = 0;
    h.scared = close;
    if (b.goal != 'flee' || t > b.goalT || b.goalP.distanceTo(s) > 1) {
      kit.aimFor(p, b, 'flee', s.x, s.y, s.z, 9);
    }
    return;
  }
  // quiet in the bush, until it almost steps on one
  if (D.hid[p.id] && d > 3.4 * L.bolt && !(t < h.calm && d < 7 && ahead(m, p) > 0.8)) {
    b.hid = t;
    b.goal = '';
    b.path.length = 0;
    b.at = -1;
    h.scared = false;
    if (t > h.rest) {
      h.rest = t + rr(6, 14) / L.bolt;
    }
    if (h.rest - t > 0.3 || d < 14) {
      return;
    }
  }
  if (close) {
    h.scared = true;
    h.calm = t + 3;
    if (t > b.goalT || reach(p, b) || b.goal != 'flee' || flat(b.goalP, m.p) < flat(b.goalP, p.p)) {
      const x = (m.p.x - p.p.x) / d,
        z = (m.p.z - p.p.z) / d;
      kit.wander(
        p,
        b,
        'flee',
        (n) => {
          const l = flat(n, p.p) || 1,
            to = ((n.x - p.p.x) * x + (n.z - p.p.z) * z) / l;
          return (
            Math.min(40, flat(n, m.p)) - to * 22 - Math.abs(l - 20) * 0.5 + Math.min(4, Math.abs(n.y - m.p.y)) * 1.5
          );
        },
        3,
      );
    }
    return;
  }
  if (t < h.calm && b.goal == 'flee' && !reach(p, b)) {
    return;
  }
  h.scared = false;
  // the nearest job that is not done, unless the monster is by it. Not all are in a hurry, and now and then one slips
  let j = -1,
    best = 1e9;
  if (D.phase == 'hunt' && !D.open && t > h.start) {
    for (let i = 0; i < D.jobs.length; i++) {
      const q = D.jobs[i],
        l = flat(q.p, p.p);
      if (!q.done && l < best && flat(q.p, m.p) > 11) {
        best = l;
        j = i;
      }
    }
  }
  if (j >= 0 && h.shy < 0.8) {
    const q = D.jobs[j];
    h.rest = 0;
    if (best < 2.6 && Math.abs(q.p.y - p.p.y) < 2) {
      b.hid = t;
      b.goal = '';
      b.path.length = 0;
      b.at = -1;
      if (t > h.pulse) {
        h.pulse = t + 0.75;
        G.horror.use(p, 'work', null, p.p, { i: j });
      }
      if (t > h.slip) {
        h.slip = t + rr(2, 3.5);
        if (Math.random() < 0.12 * L.aim) {
          G.horror.use(p, 'miss', null, p.p, { i: j });
        }
      }
    } else if (b.goal != 'gold' || t > b.goalT || b.goalP.distanceTo(q.p) > 1) {
      kit.aimFor(p, b, 'gold', q.p.x, q.p.y, q.p.z, 12);
    }
    return;
  }
  if (t < h.rest) {
    b.hid = t;
    b.goal = '';
    b.path.length = 0;
    b.at = -1;
    return;
  }
  if (b.goal && t < b.goalT && !reach(p, b)) {
    return;
  }
  if (b.goal == 'gold' && reach(p, b) && Math.random() < 0.55) {
    b.goal = '';
    h.rest = t + rr(2, 7);
    return;
  }
  const bag = D.bag[p.id],
    q = D.items
      .filter((q) => t > q.back && (bag?.[q.k] ?? 2) < 2 && flat(q.p, p.p) < 28 && flat(q.p, m.p) > 12)
      .sort((a, b) => flat(a.p, p.p) - flat(b.p, p.p))[0];
  if (q && Math.random() > h.shy * 0.6) {
    return kit.aimFor(p, b, 'gold', q.p.x, q.p.y, q.p.z, 9);
  }
  const others = G.horror.runners(),
    l = D.hides.filter((q) => flat(q.p, p.p) < 32 && others.every((o) => o === p || flat(o.p, q.p) > 3));
  if (l.length && Math.random() < (0.35 + h.shy * 0.5) * Math.min(1, L.hides)) {
    const s = pick<any>(l).p;
    return kit.aimFor(p, b, 'hide', s.x, s.y, s.z, 12);
  }
  kit.wander(
    p,
    b,
    'gold',
    (n) =>
      Math.min(26, flat(n, m.p)) * 0.6 +
      Math.min(14, ...others.filter((o) => o !== p).map((o) => flat(o.p, n))) -
      Math.abs(flat(n, p.p) - 16) * 0.6,
    9,
  );
}

// a hiding place with nobody in it, close enough to get into
function freeHide(D, p, more) {
  const taken = Object.values(D.in);
  return D.hides.findIndex(
    (q, i) => !taken.includes(i) && flat(q.p, p.p) < q.r + more - 0.8 && Math.abs(q.p.y - p.p.y) < 2.5,
  );
}

// every frame, after src/bots.ts has set where the feet want to go (b.body)
export function act(p, b, dt) {
  const L = level(),
    H = G.horror,
    D = H.s,
    h = mem(p.id),
    c = b.body,
    t = now(),
    r = H.role(p.id);
  p.firing = false;
  const still = () => {
    c.x = c.z = 0;
    c.jump = c.jet = c.slide = false;
  };
  if (D.phase == 'wait' || H.frozen(p) || p.stun > 0) {
    still();
    return face(p, p.yaw, 0, dt);
  }
  let yaw = Math.hypot(c.x, c.z) > 0.2 ? Math.atan2(-c.x, -c.z) : p.yaw,
    pitch = 0,
    quick = 7;
  if (r == 'monster') {
    if (D.blind > t) {
      still();
      return face(p, p.yaw + Math.sin(t * 5), 0.2, dt);
    }
    const q = G.players.get(h.prey),
      d = q ? q.p.distanceTo(p.p) : 99;
    if (q?.alive && H.role(q.id) == 'runner' && D.in[q.id] == null && d < 13 && t - h.seenT < 0.5) {
      const x = q.p.x - p.p.x,
        z = q.p.z - p.p.z,
        l = Math.hypot(x, z) || 1;
      yaw = Math.atan2(-x, -z);
      pitch = Math.atan2(q.p.y - p.p.y - 0.5, l);
      // straight at it when nothing is in between
      if (
        Math.abs(q.p.y - p.p.y) < 1.6 &&
        !G.world.ray(A.copy(p.p).setY(p.p.y + 0.6), B.set(x / l, 0, z / l), Math.min(l, 4))
      ) {
        const s = l > 1.6 ? 1 : 0.2;
        c.x = (x / l) * s;
        c.z = (z / l) * s;
        c.slide = false;
      } else if (q.p.y - p.p.y > 2.2 && l < 5) {
        c.jet = c.jump = true;
      }
      const on = Math.abs(kit?.turn(p.yaw, yaw) ?? 1) < 0.35;
      if (D.kind != 'saw') {
        if (d < MONSTERS[D.kind].reach + 0.2 && t > h.act && on) {
          H.use(p, 'claw', dir(p));
        }
      } else {
        if (on && d > 5 && d < 12 && t > h.act && Math.random() < dt * 2 * L.lunge) {
          H.use(p, 'lunge', dir(p));
        }
        if (d < 4.4 && t > h.act) {
          p.firing = true;
          G.weapons.fire?.(p, dir(p));
        }
      }
    } else if (t >= h.duck) {
      // looks left and right while it walks
      yaw += Math.sin(t * 1.3 + h.turn) * 0.7;
      if (t > h.rest) {
        c.x *= 0.74;
        c.z *= 0.74;
      } else {
        yaw = p.yaw + Math.sin(t * 2) * 1.2;
      }
    }
    const w = Math.hypot(c.x, c.z);
    if (w > 0.3) {
      H.bump(p, c.x / w, c.z / w);
    }
    // stuck: cut the way out
    if (b.tries > 0) {
      p.firing = D.kind == 'saw';
      H.saw(p);
    }
    c.x *= 0.93 * L.pace;
    c.z *= 0.93 * L.pace;
    quick *= L.turn;
  } else {
    const m = G.players.get(D.monster),
      d = m ? m.p.distanceTo(p.p) : 99,
      arm = D.gun[p.id];
    if (h.fight && arm && m) {
      // short bursts, never quite on it, and backwards all the while
      const W = G.weapons.defs[arm.w],
        x = m.p.x - p.p.x,
        z = m.p.z - p.p.z,
        l = Math.hypot(x, z) || 1,
        lead = isFinite(W.speed) ? l / W.speed : 0;
      if (t > h.next) {
        h.next = t + rr(1.3, 2);
        h.fire = t + (W.charge ? W.charge.full + 0.1 : rr(0.3, 0.6));
        h.off = rr(-MISS, MISS) * L.aim;
        h.lift = rr(-MISS, MISS) * 0.5 * L.aim;
      }
      yaw = Math.atan2(-(x + m.v.x * lead), -(z + m.v.z * lead)) + h.off;
      pitch = Math.atan2(m.p.y + 1.3 - p.p.y - p.eye, l) + h.lift;
      quick = 14;
      const k = G.world.hazard?.(p.p.x - (x / l) * 2, p.p.y, p.p.z - (z / l) * 2) ? 0 : 0.5;
      c.x = (-x / l) * k;
      c.z = (-z / l) * k;
      c.jump = c.jet = c.slide = false;
      if (t < h.fire && t > h.act && Math.abs(kit.turn(p.yaw, yaw)) < 0.25) {
        p.firing = true;
        G.weapons.fire?.(p, dir(p));
      }
    } else if (h.scared && m) {
      const sees = d < 12 && d > 2.2 && ahead(m, p) > 0.5;
      if (sees && H.able(p.id, 'bat') && !h.flash && Math.random() < dt * 1.4) {
        h.flash = t + 0.55;
      }
      if (h.flash) {
        // turn round, and into its eyes
        yaw = Math.atan2(p.p.x - m.p.x, p.p.z - m.p.z);
        pitch = Math.atan2(m.p.y - p.p.y - 0.4, flat(m.p, p.p));
        quick = 15;
        if (t > h.flash) {
          h.flash = 0;
          if (d < 14) {
            H.use(p, 'bat', dir(p));
          }
        }
      } else if (d > 3 && d < 9 && H.able(p.id, 'peel') && p.ground && ahead(p, m) < -0.5 && Math.random() < dt * 1.6) {
        H.use(p, 'peel', null, AT.set(p.p.x + Math.sin(p.yaw) * 0.9, p.p.y, p.p.z + Math.cos(p.yaw) * 0.9));
      }
    } else {
      h.flash = 0;
      // slow feet make no noise
      c.slide = false;
      if (p.ground && L.sneak) {
        c.x *= 0.66;
        c.z *= 0.66;
      }
      if (Math.hypot(c.x, c.z) < 0.1) {
        yaw = p.yaw + Math.sin(t * 0.9 + h.turn) * 0.5;
      }
    }
  }
  face(p, yaw, pitch, dt, quick);
}
const dir = (p) => {
  const k = Math.cos(p.pitch);
  return V(-Math.sin(p.yaw) * k, Math.sin(p.pitch), -Math.cos(p.yaw) * k);
};
function face(p, yaw, pitch, dt, quick = 7) {
  const k = 1 - Math.exp(-quick * dt),
    off = kit ? kit.turn(p.yaw, yaw) : 0;
  p.yaw = Math.atan2(Math.sin(p.yaw + off * k), Math.cos(p.yaw + off * k));
  p.pitch = clamp(p.pitch + (pitch - p.pitch) * k, -1.4, 1.4);
}
// caught ones float round the monster and say boo
export function ghosts(dt) {
  const H = G.horror,
    D = H.s,
    m = G.players.get(D.monster);
  if (!m || D.phase != 'hunt') {
    return;
  }
  for (const p of G.players.values()) {
    if (
      !p.bot ||
      p.dummy ||
      !G.mine(p) ||
      H.role(p.id) != 'ghost' ||
      p.id in D.out ||
      now() - (D.free[p.id] ?? -9) < 1.5
    ) {
      continue;
    }
    const h = mem(p.id),
      near = h.boo - now() < 1.5,
      a = now() * 0.4 + h.turn,
      d = near ? 4 : 13;
    A.set(m.p.x + Math.sin(a) * d, m.p.y + (near ? 1 : 3), m.p.z + Math.cos(a) * d).sub(p.p);
    const l = A.length();
    p.v.lerp(A.multiplyScalar(Math.min(11, l * 1.5) / (l || 1)), 1 - Math.exp(-2 * dt));
    H.drift(p, dt);
    if (Math.hypot(p.v.x, p.v.z) > 1) {
      face(p, Math.atan2(-p.v.x, -p.v.z), 0, dt, 3);
    }
    if (now() > h.boo && m.p.distanceTo(p.p) < 6) {
      h.boo = now() + rr(13, 24);
      H.use(p, 'boo');
    }
  }
}
// Once, from horror.ts.
export function init(g) {
  G = g;
}
// Before every match.
export function reset() {
  mind.clear();
}
