// Team match, 4 against 4: every banana counts for the team, first team to GOAL.
// Kills fill the team meter, a full one is a frenzy for the whole side. At the end everything counts double.
// The host adds every banana to the team score and runs the meters, the kit tells everybody and late joiners.
import { V, clamp } from '../core.ts';
import { pic } from '../locker.ts';

const GOAL = 500,
  NEAR = 10,
  BEHIND = 60,
  CAUGHT = 35;
const FILL = 14,
  DRAIN = 4,
  FRENZY = 12,
  RUSH_TIME = 60,
  RUSH_AT = 0.8,
  WIPE = 20,
  WIPE_EVERY = 20;
// what everybody in a frenzy finds on Q
const GIFTS = ['airstrike', 'bigboy', 'meteor', 'tornado'];
let X,
  G,
  hud = null,
  low = -1,
  rush = false,
  lead = -1,
  wipeT = 0,
  sparkT = 0;
const meter = [0, 0],
  until = [0, 0],
  spot = V();

const total = (t) => X.score[t] | 0;
const mineTeam = () => {
  const me = G.self(),
    t = me ? X.team(me) : -1;
  return t < 0 ? 0 : t;
};
const fromHost = (from) => from === G.me || G.net?.hostId == null || from === G.net.hostId;
const wild = (t) => until[t] > G.time;
// what a banana is worth to the team right now: 1, 2 or 3
const worth = (t) => 1 + (rush ? 1 : 0) + (wild(t) ? 1 : 0);
function friendNear(k) {
  for (const p of G.players.values()) {
    if (p !== k && p.alive && !p.dummy && X.team(p) === X.team(k) && p.p.distanceTo(k.p) < NEAR) {
      return true;
    }
  }
  return false;
}

// ---------- callouts, worked out on every page from the score ----------
// one side is far behind: it gets a hand until it has nearly caught up
function comeback(dt) {
  const d = total(0) - total(1),
    was = low;
  if (low < 0 && Math.abs(d) >= BEHIND) {
    low = d > 0 ? 1 : 0;
  } else if (low >= 0 && (low ? d : -d) < CAUGHT) {
    low = -1;
  }
  if (low >= 0 && was < 0) {
    X.say('Comeback time', low == mineTeam() ? 'Your kills pay more' : 'Their kills pay more');
  }
  if (low < 0 || G.net?.opts.strk === false) {
    return;
  }
  // the banana meter creeps up for them. It still takes a hit to fill it
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && G.mine(p) && !p.power && X.team(p) === low && p.meter < 98) {
      p.meter = Math.min(98, p.meter + dt * 2);
    }
  }
}
// only a clear lead counts, so that it does not flip all the time
function leadChange() {
  const d = total(0) - total(1);
  if (Math.abs(d) < 15) {
    return;
  }
  const now = d > 0 ? 0 : 1;
  if (now === lead) {
    return;
  }
  if (lead >= 0) {
    X.sound(now == mineTeam() ? 'crown' : 'siren');
  }
  lead = now;
}
function finalRush() {
  if (rush || G.time < 5 || (G.endsAt - G.time > RUSH_TIME && Math.max(total(0), total(1)) < GOAL * RUSH_AT)) {
    return;
  }
  rush = true;
  X.say('Double bananas', 'Finish them!');
  X.sound('siren');
  G.fx?.shake?.(0.4);
}

// ---------- the host ----------
function tellMeter(t) {
  X.send('tm', { i: t, n: Math.round(meter[t]) });
}
function fill(t, n) {
  if (wild(t)) {
    return;
  }
  meter[t] = clamp(meter[t] + n, 0, 100);
  if (meter[t] < 100) {
    return tellMeter(t);
  }
  meter[t] = 0;
  tellMeter(t);
  X.send('tfz', { i: t, n: FRENZY });
}
// the whole other side down at once
function wiped(t) {
  if (G.time < wipeT) {
    return;
  }
  let n = 0;
  for (const p of G.players.values()) {
    if (!p.dummy && X.team(p) === 1 - t) {
      if (p.alive) {
        return;
      }
      n++;
    }
  }
  if (n < 3) {
    return;
  }
  wipeT = G.time + WIPE_EVERY;
  X.point(t, WIPE * worth(t));
  X.send('tw', { i: t });
}
let hooked = null;
function hook() {
  if (hooked === G) {
    return;
  }
  hooked = G;
  G.on('score', (d, from) => {
    if (G.variant !== mode || !X.host || !fromHost(from) || d.why == 'played') {
      return;
    }
    const p = G.players.get(d.id),
      t = p ? X.team(p) : -1;
    if (t >= 0 && Number.isFinite(d.n)) {
      X.point(t, d.n * worth(t));
    }
  });
}

// ---------- heard by everybody ----------
function gift(p, i) {
  const k = GIFTS[(X.seed + i) % GIFTS.length];
  p.fuel = 1;
  p.hp = p.maxHp;
  if (!p.power && G.net?.opts.strk !== false && G.weapons.defs?.[k]) {
    G.rules.give(p, k);
  }
}
function frenzy(d) {
  const t = d.i;
  if (t !== 0 && t !== 1) {
    return;
  }
  until[t] = G.time + clamp(d.n | 0, 0, FRENZY);
  let i = 0;
  for (const p of G.players.values()) {
    if (p.dummy || X.team(p) !== t) {
      continue;
    }
    if (p.alive) {
      if (G.mine(p)) {
        gift(p, i);
      }
      G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 25);
      G.fx?.ring?.(V(p.p.x, p.p.y + 0.3, p.p.z), 5, 0.5, X.TEAMC[t]);
    }
    i++;
  }
  fireworks(t);
  const ours = t == mineTeam();
  X.say(ours ? 'Team frenzy!' : 'Enemy frenzy!', ours ? 'Fast, armed, double bananas' : 'Watch out');
  X.sound('chaos');
  if (ours) {
    G.fx?.shake?.(0.6);
  }
}
function fireworks(t) {
  const at = X.side(t);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    G.fx?.explode?.(V(at.x + Math.sin(a) * 6, at.y + 9 + i, at.z + Math.cos(a) * 6), 4, {
      c: X.TEAMC[t],
      c2: '#ffcb1f',
      quiet: i > 0,
    });
  }
}
function onWipe(d) {
  const t = d.i;
  if (t !== 0 && t !== 1) {
    return;
  }
  X.say(t == mineTeam() ? 'Team wiped!' : 'Your team is down', t == mineTeam() ? 'Bonus bananas' : '');
  X.sound(t == mineTeam() ? 'win' : 'lose');
  G.fx?.shake?.(0.5);
  for (const p of G.players.values()) {
    if (p.alive && !p.dummy && X.team(p) === t) {
      G.fx?.confetti?.(V(p.p.x, p.p.y + 2, p.p.z), 30);
    }
  }
}
// gold sparks on the feet of everybody in a frenzy, so both sides can tell
function sparks(dt) {
  if ((sparkT -= dt) > 0) {
    return;
  }
  sparkT = 0.15;
  for (const p of G.players.values()) {
    if (!p.alive || p.dummy || p.id === G.me || !wild(X.team(p))) {
      continue;
    }
    G.fx?.puff?.({ p: spot.set(p.p.x, p.p.y + 0.4, p.p.z), s: 0.3, c: '#fff3c0', c2: '#ffcb1f', life: 0.5 });
  }
}

// ---------- on the screen ----------
const SIDE = (n) =>
  `<div class="tm-side"><div class="tm-head"><i><b></b><small>of ${GOAL}</small></i><em hidden></em><span>${n ? 'Them' : 'Us'}</span></div><div class="tm-bar"><i></i></div><div class="tm-rage"><i></i></div><div class="tm-out"></div></div>`;
function build(root) {
  // the bars stay put, banners come below them
  document.getElementById('banner')?.before(root);
  root.innerHTML = `<div class="tm-team">${SIDE(0)}${SIDE(1)}</div>`;
  hud = [...root.querySelectorAll('.tm-side')].map((d) => ({
    d,
    num: d.querySelector('b'),
    times: d.querySelector('em'),
    bar: d.querySelector('.tm-bar i'),
    rage: d.querySelector('.tm-rage i'),
    out: d.querySelector('.tm-out'),
    t: -1,
    n: -1,
    x: 1,
    r: -1,
    ids: [],
    faces: new Map(),
  }));
  hud.root = root;
}
function face(s, p) {
  let f = s.faces.get(p.id);
  const look = `fit:${p.look.fit | 0}:${p.look.char | 0}`;
  if (!f || f.look !== look) {
    f = document.createElement('span');
    f.look = look;
    f.append(pic(look, 116, 1));
    s.faces.set(p.id, f);
  }
  return f;
}
function drawScore(s, t) {
  const v = total(t);
  if (s.n == v) {
    return;
  }
  if (s.n >= 0 && v > s.n) {
    s.num.classList.remove('tm-pop');
    requestAnimationFrame(() => s.num.classList.add('tm-pop'));
  }
  s.num.textContent = s.n = v;
  s.bar.style.transform = `scaleX(${clamp(v / GOAL, 0, 1)})`;
  s.d.classList.toggle('tm-close', v >= GOAL * RUSH_AT);
}
// the meter under the score, which runs down during a frenzy
function drawRage(s, t) {
  const on = wild(t),
    r = Math.round(on ? ((until[t] - G.time) / FRENZY) * 50 : meter[t] / 2),
    x = worth(t);
  if (s.r != r) {
    s.r = r;
    s.rage.style.transform = `scaleX(${r / 50})`;
  }
  s.d.classList.toggle('tm-wild', on);
  if (s.x == x) {
    return;
  }
  s.x = x;
  s.times.hidden = x == 1;
  s.times.textContent = x == 3 ? 'Triple' : 'Double';
}
// who is out just now
function drawOut(s, t) {
  let i = 0,
    same = true;
  for (const p of G.players.values()) {
    if (!p.alive && !p.dummy && X.team(p) === t) {
      if (s.ids[i] !== p.id) {
        s.ids[i] = p.id;
        same = false;
      }
      i++;
    }
  }
  if (same && i == s.ids.length) {
    return;
  }
  s.ids.length = i;
  s.out.replaceChildren(...s.ids.slice(0, 4).map((id) => face(s, G.players.get(id))));
}
function draw() {
  if (!hud) {
    return;
  }
  const us = mineTeam();
  for (let n = 0; n < 2; n++) {
    const s = hud[n],
      t = n ? 1 - us : us;
    if (s.t != t) {
      s.t = t;
      s.n = s.r = -1;
      s.d.style.setProperty('--team', X.TEAMC[t]);
    }
    drawScore(s, t);
    drawRage(s, t);
    drawOut(s, t);
  }
}

function clear() {
  low = lead = -1;
  rush = false;
  wipeT = sparkT = 0;
  meter.fill(0);
  until.fill(0);
}
const mode = {
  plain: true,
  start(x) {
    X = x;
    G = x.G;
    hook();
    clear();
    X.say('Team match', 'First team to ' + GOAL + ' wins');
  },
  stop() {
    hud?.root.replaceChildren();
    hud = null;
    clear();
  },
  update(dt) {
    if (G.phase != 'play' || !dt) {
      return;
    }
    comeback(dt);
    leadChange();
    finalRush();
    sparks(dt);
  },
  pace: (p) => (X && wild(X.team(p)) ? 1.25 : 1),
  onDie(d) {
    const p = G.players.get(d.id),
      k = d.by != null && d.by !== d.id ? G.players.get(d.by) : null;
    if (!p || p.dummy) {
      return;
    }
    const t = X.team(p);
    if (X.host && t >= 0) {
      if (!wild(t) && meter[t]) {
        fill(t, -DRAIN);
      }
      wiped(1 - t);
    }
    if (!k || !X.foe(k, p)) {
      return;
    }
    const kt = X.team(k);
    if (X.host && kt >= 0) {
      fill(kt, FILL * (kt === low ? 1.5 : 1));
    }
    const together = friendNear(k),
      more = (together ? 1 : 0) + (kt === low ? 2 : 0);
    if (!more) {
      return;
    }
    if (k.id === G.me && Array.isArray(d.p)) {
      G.fx?.pop?.((together ? 'Together +' : 'Comeback +') + more, V(d.p[0], d.p[1] + 1.8, d.p[2]), 24, X.TEAMC[kt]);
    }
    if (X.host) {
      X.add(k.id, more, d.p);
    }
  },
  over(late) {
    const a = total(0),
      b = total(1);
    if (!late && a < GOAL && b < GOAL) {
      return null;
    }
    return { team: a == b ? -1 : a > b ? 0 : 1 };
  },
  hud: build,
  draw,
  snapshot: () => ({ v: [...meter.map(Math.round), ...until.map((t) => Math.max(0, Math.ceil(t - G.time)))] }),
  restore(s) {
    const v = s?.v;
    if (!Array.isArray(v) || v.length != 4 || !v.every(Number.isFinite)) {
      return;
    }
    for (let t = 0; t < 2; t++) {
      meter[t] = clamp(v[t], 0, 100);
      until[t] = G.time + clamp(v[t + 2], 0, FRENZY);
    }
  },
  on: {
    tm(d) {
      if (d.i === 0 || d.i === 1) {
        meter[d.i] = clamp(d.n | 0, 0, 100);
      }
    },
    tfz: frenzy,
    tw: onWipe,
  },
};
export default mode;
