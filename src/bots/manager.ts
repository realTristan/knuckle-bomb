// The life cycle: init once, reset at every match (fills the seats on the host), update every frame on the host.
// Careful: reset must forget everything of the last match, including the map of places when going to the menu.
import { MOST } from '../variants/list.ts';
import { G, clamp, pick } from '../core.ts';
import { move } from './body.ts';
import type { Game } from '../types/game.ts';
import type { BotsApi } from '../types/body.ts';
import { newSpecials } from '../guns/index.ts';
import { makeNav } from './nav.ts';
import { EMOTES } from '../anim.ts';
import { brain, fresh } from './brain.ts';
import { A, turn, dummies, S, brains, isBot, dueling, closet, visible, chaosKind, flat } from './state.ts';
import { fill, remove, addDummies } from './roster.ts';
import { level, THINK } from './table.ts';
import { wheel, drive } from './drive.ts';
import { think } from './think.ts';
import { feel, steer } from './move.ts';
import { heed } from './path.ts';
import { shoot } from './shoot.ts';

// ---------- dummies ----------
function tickDummy(p, dt) {
  const b = brain(p),
    c = b.body,
    r = p.rail;
  if (!p.alive) {
    p.respawnAt = Math.min(p.respawnAt, G.time + 1.5);
    c.on = false;
    return;
  }
  const to = A.copy(p.home);
  if (r) {
    r.t += dt;
    to.lerpVectors(r.a, r.b, 0.5 - Math.cos(r.t * 0.55) * 0.5);
  }
  const x = to.x - p.p.x,
    z = to.z - p.p.z,
    l = Math.hypot(x, z),
    go = clamp(l * 1.3, 0, r ? 0.5 : 0.35);
  const k = l > 0.15 ? go / l : 0;
  c.x = x * k;
  c.z = z * k;
  const me = G.self();
  if (me) {
    p.yaw += turn(p.yaw, Math.atan2(p.p.x - me.p.x, p.p.z - me.p.z)) * Math.min(1, dt * 3);
  }
  // somebody blew it far away
  if (l > 14 && p.ground) {
    p.p.copy(p.home);
    p.v.set(0, 0, 0);
  }
  move(p, c, dt);
}

// ---------- the module ----------
/** Called once by main.ts. */
export function init(_g: Game) {
  const api: BotsApi = {
    fill,
    remove,
    sparring: fill,
    prepare() {
      S.W = G.world;
      ready();
    },
    dummies,
    map: () => (ready() ? S.nav : null),
    get skill() {
      return S.skill;
    },
    get rays() {
      return S.ray;
    },
    brain: (id) => brains.get(id),
  };
  G.bots = api;
  G.on('gone', (d) => {
    brains.delete(d.id);
    for (const b of brains.values()) {
      b.seen.delete(d.id);
      if (b.target == d.id) {
        b.target = null;
      }
    }
  });
  G.on('spawn', (d) => {
    const p = G.players.get(d.id),
      b = brains.get(d.id);
    if (b) {
      fresh(b);
    }
    if (p && isBot(p) && G.mine(p) && p.load.length) {
      p.w = dueling() ? p.load[0] : pick(p.load);
    }
  });
  // the next round is a little harder or easier
  G.on('duelend', (d) => {
    const win = G.players.get(d.win),
      data = G.save.data;
    if (!win || ![...G.players.values()].some(isBot)) {
      return;
    }
    data.duelSkill = clamp((data.duelSkill ?? 0.35) + (win.bot ? -0.07 : 0.06), 0.05, 0.95);
    G.save.write();
  });
  G.on('hurt', (d) => {
    const b = brains.get(d.id);
    if (!b || !d.by || d.by == d.id) {
      return;
    }
    b.hurtBy = d.by;
    b.hurtT = G.time;
    // the good ones change direction when hit
    if (level().dodge > 1 && Math.random() < 0.5) {
      b.side = -b.side;
      b.sideT = G.time + 0.4;
    }
  });
  G.on('die', (d) => {
    const k = G.players.get(d.by),
      p = G.players.get(d.id);
    if (!k || !p || k === p || p.dummy) {
      return;
    }
    // play a little softer after beating a person, a little sharper after losing to one
    if (G.mode == 'match') {
      if (isBot(k) && !p.bot) {
        S.skill -= 0.03;
      }
      if (isBot(p) && !k.bot) {
        S.skill += 0.014;
      }
      S.skill = clamp(S.skill, 0.04, 0.88);
    }
    const b = brains.get(k.id);
    if (!b || !isBot(k) || !G.mine(k) || G.vehicles?.of?.(k.id)) {
      return;
    }
    b.cheer = G.time + (dueling() ? 0.1 : 0.35);
  });
}

/** Every match start and back to the menu. */
export function reset(g, mode) {
  newSpecials();
  brains.clear();
  dummies.length = closet.length = 0;
  S.W = G.world;
  S.tuneT = 0;
  if (mode == 'menu') {
    S.nav = S.navMap = null;
  }
  // whoever takes over as the host needs the paths at once
  if (mode == 'zombie' && !G.isHost && S.W?.collide) {
    ready();
  }
  if (mode == 'menu' || !G.isHost || !S.W?.collide) {
    return;
  }
  if (mode == 'den') {
    return;
  } // a hideout is for people
  if (mode == 'practice') {
    return addDummies();
  }
  // in Zombies they only fill up to four in all. src/duel.ts asks for its one bot
  if (mode != 'duel') {
    fill(mode == 'zombie' ? 4 - [...G.players.values()].filter((p) => !p.bot).length : MOST);
  }
  ready();
}

function ready() {
  if (S.nav && S.navMap === S.W.map && S.nav.size == S.W.bounds.x) {
    return true;
  }
  S.navMap = S.W.map;
  S.nav = S.W.free && S.W.map ? makeNav(S.W) : null;
  if (S.nav) {
    S.nav.size = S.W.bounds.x;
  }
  G.bots.nav = S.nav;
  return !!S.nav;
}

// keep the match close: compare the best person with the best bot
function tune() {
  let me = -1,
    bot = -1;
  for (const p of G.players.values()) {
    if (p.dummy) {
      continue;
    }
    if (p.bot) {
      bot = Math.max(bot, p.score);
    } else {
      me = Math.max(me, p.score);
    }
  }
  if (me >= 0 && bot >= 0) {
    S.skill = clamp(S.skill + clamp((me - bot + 4) / 450, -0.04, 0.03), 0.04, 0.88);
  }
}

function cheer(p, b) {
  b.cheer = 0;
  if (!p.ground || Math.random() > b.taunts * 0.7 || p.golden) {
    return;
  }
  for (const q of G.players.values()) {
    if (q !== p && q.alive && !q.dummy && visible(b, q.id, 1)) {
      return;
    }
  }
  if (chaosKind() == 'lava') {
    return;
  }
  b.taunt = G.time + 1.3;
  G.send('emote', { id: p.id, k: pick(EMOTES) });
}

// the match is over: put the controls down, land and stand there
function rest(dt) {
  for (const p of G.players.values()) {
    if (!p.bot || !p.alive || !G.mine(p)) {
      continue;
    }
    p.firing = p.jet = false;
    if (G.vehicles?.of?.(p.id)) {
      Object.assign(wheel, { fwd: 0, strafe: 0, up: 0, fire: false, alt: false, boost: false, drift: false });
      G.vehicles.drive(p, wheel);
      continue;
    }
    // the clock stands still now, so nothing would wear off
    if (G.phase != 'play') {
      for (const k in p.st) {
        p.st[k] = 0;
      }
    }
    const b = brain(p),
      c = b.body;
    b.from = G.time;
    if (b.cheer && G.time > b.cheer) {
      b.cheer = 0;
      G.send('emote', { id: p.id, k: pick(EMOTES) });
    }
    c.x = c.z = 0;
    c.jump = c.jet = c.slide = c.slam = false;
    move(p, c, dt);
  }
}

/** Every frame; does something only for bots this client owns. */
export function update(g, dt) {
  if (G.mode == 'menu' || !dt || !S.W?.collide) {
    return;
  }
  const round = dueling() ? G.rules?.duel?.phase : G.variant?.rounds?.();
  if (G.phase != 'play' || round == 'ready' || round == 'end') {
    return rest(dt);
  }
  S.paths = 0;
  if (G.mode == 'match' && G.isHost && (S.tuneT += dt) > 5) {
    S.tuneT = 0;
    tune();
  }
  for (const p of G.players.values()) {
    if (!p.bot || !G.mine(p)) {
      continue;
    }
    if (p.dummy) {
      tickDummy(p, dt);
      continue;
    }
    if (!p.alive || !ready()) {
      continue;
    }
    // down: lie still
    if (G.zombies?.isDown(p)) {
      const c = brain(p).body;
      c.x = c.z = 0;
      c.jump = c.jet = c.slide = p.firing = false;
      move(p, c, dt);
      continue;
    }
    const b = brain(p),
      v = G.vehicles?.of?.(p.id);
    if ((b.think -= dt) <= 0) {
      b.think += THINK;
      if (b.think < 0) {
        b.think = THINK;
      }
      think(p, b);
      if (!v) {
        feel(p, b, b.body);
      }
    }
    if (b.cheer && G.time > b.cheer) {
      cheer(p, b);
    }
    const foe = G.target(b.target);
    if (v) {
      p.move = 'ride';
      b.body.on = false;
      b.anchor.copy(p.p);
      b.anchorT = G.time;
      drive(p, b, v, dt, foe?.alive ? foe : null);
      continue;
    }
    if (b.goal == 'car' && flat(b.goalP, p.p) < 4.3 && Math.abs(b.goalP.y - p.p.y) < 3) {
      b.goal = '';
      b.rideT = b.backT = 0;
      G.vehicles?.enter?.(p);
    }
    const H = G.horror?.on;
    steer(p, b, dt, !H && foe?.alive ? foe : null);
    heed(p, b.body);
    if (H) {
      G.horror.act(p, b, dt);
    } else if (G.time < b.taunt) {
      p.firing = false;
    } else {
      shoot(p, b, dt, foe?.alive ? foe : null);
    }
    move(p, b.body, dt);
  }
}
