// Special matches (Team match, Banana heist, Kart chaos and so on): the modes that are a kind of the normal match.
// This file picks the module of the chosen kind, gives it its kit and runs it. Which kind comes with the rules of the
// room, see options.ts; the table of kinds is variants/list.ts. Each kind is variants/<id>.ts, loaded when needed.
// G.variant is the module that runs, or null. Everybody else asks G.variants, never the module itself.
// Called by: main.ts (init, reset, update); rules.ts asks allow, home, end, weapon, snapshot, restore via G.variants.
// Parts in variants/shared/: state, teams, places, kit. Kinds keep theirs in variants/<id>/.
// Host only: sort(), steps(), end(), and asks coming in (`vq`). Every page: everything else.
// Careful: a new kind needs a line in variants/list.ts, asks: [] for what guests may ask, snapshot()/restore() for late
// joiners and host changes, and a stop() that undoes everything it changed on players, G and the HUD.
// Careful: reset() must clear every piece of shared/state.ts, or a second match starts with the first one still in it.
import { KINDS, CROWD, MOST } from './variants/list.ts';
import { need } from './things.ts';
import { tries } from './loading.ts';
import { forMode } from './options.ts';
import {
  got,
  call,
  X,
  G,
  over,
  score,
  setOver,
  P,
  was,
  walked,
  id,
  root,
  setRoot,
  setXState,
  setId,
  want,
  setWant,
  setWantData,
  setGState,
  TEAMC,
  TEAMN,
  facts,
  team,
  fromHost,
  errs,
  oops,
  setTold,
  setTellT,
  sortT,
  setSortT,
} from './variants/shared/state.ts';
import { foe, teamOf, people, onTeam, sort } from './variants/shared/teams.ts';
import { sidesOf, place, setHomes } from './variants/shared/places.ts';
import { kit } from './variants/shared/kit.ts';

async function code(k) {
  if (k && !got[k] && (Object.hasOwn(KINDS, k) || k == 'adventure')) {
    try {
      got[k] = (await tries(() => import(`./variants/${facts(k).file || k}.ts`))).default;
    } catch (e) {
      console.warn('variant ' + k, e.message);
    }
  }
  return !k || !!got[k];
}
// with the sculpted things it brings, see src/things.ts: `sculpts: ['heist']` in its module
async function load(k) {
  await code(k);
  await need(got[k]?.sculpts);
  return !k || !!got[k];
}

// ---------- what the rules ask ----------
function allow(to, by, d) {
  return !by || by === to ? true : foe(to, by) && call('allow', to, by, d) !== false;
}
// where somebody comes back: false is not yet, undefined as always
function home(p) {
  const o = call('respawn', p);
  if (o === false) {
    return false;
  }
  if (o?.p) {
    return { p: o.p, yaw: +o.yaw || 0 };
  }
  const t = X?.sides ? teamOf(p) : -1;
  if (t < 0) {
    return undefined;
  }
  let best = null,
    top = -1e9;
  for (const s of sidesOf()[t]) {
    const q = place(s);
    if (
      !isFinite(q.y) ||
      G.world.hazard?.(q.x, q.y, q.z, G.time) ||
      G.world.solid?.(q.x, q.y + 1.5, q.z) ||
      call('avoid', q)
    ) {
      continue;
    }
    let n = Math.random() * 6;
    for (const e of G.players.values()) {
      if (e.alive && e !== p) {
        n += Math.min(20, e.p.distanceTo(q)) * (foe(p, e) ? 1 : 0.2);
      }
    }
    if (n > top) {
      top = n;
      best = q;
    }
  }
  // no yaw: src/rules.ts turns them to where it is open, not nose first into a wall
  return best ? { p: best } : undefined;
}
// host, each frame: null, or how it ended
function end() {
  if (over) {
    return null;
  }
  const late = G.time >= G.endsAt;
  let o = call('over', late);
  if (!o && late && (!G.variant?.over || G.time > G.endsAt + 5)) {
    o = X.sides ? { team: score[0] == score[1] ? -1 : +(score[1] > score[0]) } : { win: [G.rules.ranks()[0]?.id] };
  }
  if (!o) {
    return null;
  }
  setOver(true);
  thank();
  const t = o.team === 0 || o.team === 1 ? o.team : -1;
  return {
    team: t,
    win: (
      o.win ||
      people()
        .filter((p) => teamOf(p) == t)
        .map((p) => p.id)
    )
      .filter((i) => P(i))
      .slice(0, MOST),
  };
}
function steps() {
  for (const p of G.players.values()) {
    if (p.bot || p.dummy) {
      continue;
    }
    let q = was.get(p.id);
    if (!q) {
      was.set(p.id, (q = p.p.clone()));
    }
    const d = Math.hypot(p.p.x - q.x, p.p.z - q.z);
    // a jump this long is a spawn, not a walk
    if (p.alive && d < 3) {
      walked.set(p.id, (walked.get(p.id) || 0) + d);
    }
    q.copy(p.p);
  }
}
// win or lose, whoever took part gets a few bananas, and with them the pay for finishing (src/rules.ts)
function thank() {
  if (G.time < 40 || id == 'adventure') {
    return;
  }
  for (const p of people()) {
    if (!p.bot && walked.get(p.id) > 60) {
      G.rules.addScore(p.id, 5, 'played');
    }
  }
}
function weapon(p) {
  const w = call('weapon', p);
  // a streak item in the hand stays until it is used
  if (w == null || p.w === w || (p.power && p.w === p.power)) {
    return;
  }
  if (w && !G.weapons.defs?.[w]) {
    return;
  }
  if (w) {
    p.load = [w];
  }
  p.w = w;
  p.power = null;
  if (p.ammo && w) {
    delete p.ammo[w];
  }
}

// ---------- module ----------
function off() {
  if (!X) {
    return;
  }
  call('stop');
  const kill = (o) => {
    o.geometry?.dispose?.();
    for (const m of [o.material].flat()) {
      m?.dispose?.();
    }
  };
  X.layer.traverse((o) => {
    if (!o.userData.shared) {
      kill(o);
    }
  });
  X.layer.removeFromParent();
  X.layer.clear();
  G.extra.length = 0;
  root?.remove();
  setRoot(null);
  setXState(null);
  G.variant = null;
  setId('');
}
// the kind of the match that starts next. Without a word of somebody: what the room, or my own settings say
// alone it is my own pick, also from the menu, where there is no mode yet
const kindNow = () => want || (G.net?.busy ? G.net.opts : forMode(G.save.data.set, 'match')).kind || '';
// the kinds that are played without a room, such as the missions
async function play(k, data = {}, map) {
  // a module that does not arrive is said by the curtain of G.maps.go, with Try again
  setWant(k);
  setWantData(data);
  await G.maps.go('match', map);
}
// Sets up G.variants and the room messages, once
export function init(g) {
  setGState(g);
  G.variant = null;
  G.variants = {
    load,
    code,
    all: () => Promise.all(Object.keys(KINDS).map(code)),
    has: (k) => !k || !!got[k],
    here: () => Object.keys(KINDS).every((k) => got[k]),
    call,
    play,
    allow,
    foe: (a, b) => !X || foe(a, b),
    team: teamOf,
    home,
    end,
    weapon,
    TEAMC,
    TEAMN,
    score,
    seed: 1,
    begin,
    get sides() {
      return !!X?.sides;
    },
    get id() {
      return id;
    },
    get name() {
      return facts(id).name || '';
    },
    kindNow,
    // scoring of the normal match, with its golden banana, crates and crown
    get normal() {
      return !G.variant || !!G.variant.plain;
    },
    get delay() {
      return G.variant ? (G.variant.delay ?? 3) : 2.5;
    },
    bot: (p) => call('bot', p),
    // down or out: the words for the death box, whether I am back soon (no need to watch), whether fire is taken
    deadText: (p) => call('deadText', p) || '',
    soon: (p) => !!call('soon', p),
    fireTaken: (p) => !!call('fireTaken', p),
    // how many take part, when a kind wants less than a full match
    // false in a kind without streak items
    streaks: () => !X || id == 'adventure' || !!X.facts.has?.includes('strk'),
    seats() {
      const all = G.mode == 'zombie' ? 8 : G.cup?.on ? 8 : CROWD[G.mapSize] || MOST;
      return G.mode == 'match' ? Math.min(all, facts(kindNow()).bots ?? 99) : all;
    },
    forget() {
      setWant('');
      setWantData(null);
    },
    snapshot: () => (X ? { id, team: [...team], score: [...score], s: call('snapshot') ?? null } : null),
    restore(s) {
      if (!X || !s || s.id !== id) {
        return;
      }
      if (Array.isArray(s.team)) {
        onTeam(
          {
            a: s.team.filter((e) => e?.[1] === 0).map((e) => String(e[0])),
            b: s.team.filter((e) => e?.[1] === 1).map((e) => String(e[0])),
          },
          G.me,
        );
      }
      for (const t of [0, 1]) {
        if (Number.isInteger(s.score?.[t])) {
          score[t] = s.score[t];
        }
      }
      if (s.s) {
        call('restore', s.s);
      }
    },
  };
  G.on('vteam', onTeam);
  // colour blind settings push the two team colours apart (src/comfort.ts)
  G.on('colours', () =>
    G.PAL.team?.forEach((c, t) => {
      TEAMC[t] = c;
    }),
  );
  G.on('vpoint', (d, from) => {
    if (X && fromHost(from)) {
      score[d.t] = d.n;
      G.local('points', d);
    }
  });
  G.on('vx', (d, from) => {
    const f = X && fromHost(from) && Object.hasOwn(G.variant.on || {}, d.w) && G.variant.on[d.w];
    if (f) {
      try {
        f.call(G.variant.on, d.d, from);
      } catch (e) {
        oops(d.w, e);
      }
    }
  });
  G.on('vq', (d, from) => {
    const f = X && G.isHost && G.phase == 'play' && G.variant.asks?.includes(d.w) && G.variant.on?.[d.w];
    if (f) {
      try {
        f.call(G.variant.on, d.d, from);
      } catch (e) {
        oops(d.w, e);
      }
    }
  });
  G.on('gone', (d) => {
    team.delete(d.id);
  });
  // a match that turns into a room gives me another id, and my side stays with me
  G.on('renamed', (d) => {
    if (team.has(d.from)) {
      team.set(d.to, team.get(d.from));
      team.delete(d.from);
    }
  });
  G.on('left', () => {
    setWant('');
    setWantData(null);
  });
}
// Called for every new match, also without a special kind
export function reset(g, mode) {
  off();
  team.clear();
  walked.clear();
  was.clear();
  score[0] = score[1] = 0;
  setOver(false);
  setHomes(null);
  setTold('');
  setTellT(0);
  setSortT(0);
  errs.clear();
  const k = mode == 'match' ? kindNow() : '';
  if (!k || !got[k]) {
    return;
  }
  // a guest was told by the sync that started this
  if (G.isHost) {
    G.variants.seed = 1 + Math.floor(Math.random() * 1e6);
  }
  setId(k);
  G.variant = got[k];
  setXState(kit(k));
  if (facts(k).time) {
    G.endsAt = facts(k).time;
  }
  G.goal = 150;
  if (G.isHost) {
    sort();
  }
}
// after the rules have made everybody fresh, and before anybody is put somewhere
export function begin() {
  if (!X) {
    return;
  }
  call('start', X);
  setRoot(document.createElement('div'));
  root.className = 'vhud v-' + id;
  document.querySelector('.h-top')?.append(root);
  call('hud', root);
}
// Every frame of a match
export function update(g, dt) {
  if (!X || G.mode != 'match') {
    return;
  }
  if (G.phase == 'play') {
    if (G.isHost && setSortT(sortT - dt) < 0) {
      setSortT(0.5);
      sort();
    }
    if (G.isHost) {
      steps();
    }
    call('update', dt);
    if (!X) {
      return;
    }
    // a mode without streak items hands none out: the meter stays empty
    const noStreaks = id != 'adventure' && !X.facts.has?.includes('strk');
    for (const p of G.players.values()) {
      if (G.mine(p) && p.alive && !p.dummy) {
        if (noStreaks) {
          p.meter = 0;
        }
        if (G.variant.weapon) {
          weapon(p);
        }
        if (G.variant.move) {
          call('move', p, p.v, dt);
        }
      }
    }
  }
  call('draw', dt);
}
