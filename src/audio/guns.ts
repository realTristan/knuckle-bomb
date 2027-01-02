// What a weapon skin adds to its gun's sound, which recipe a gun uses (ofGun, dressed), the limit on how often one sound
// may start, and perform(), which makes the voice and runs the recipe.

import { WEAPONS, rr, pick } from '../core.ts';
import { MORE } from '../guns/index.ts';
import { ALL } from '../skins/index.ts';
import CORE from '../guns/core.ts';
import RIDES from '../guns/rides.ts';
import HORROR from '../horror/sound.ts';
import ZOMBIE from '../zombies/sound.ts';
import PROPS from '../world/props.sound.ts';
import TRAINS from '../maps/subway.sound.ts';
import { SOUNDS as ENDS } from '../skins/ends.ts';
import {
  air,
  beat,
  bell,
  blast,
  crack,
  dip,
  drop,
  drops,
  noise,
  notes,
  part,
  pluck,
  say,
  spring,
  streak,
  struck,
  tail,
  take,
  throat,
  thump,
  ticks,
  tone,
  whirr,
} from './blocks.ts';
import { makeRoom, release, semi, sweep, voice } from './engine.ts';
import { S } from './recipes.ts';
import { FAR, LIM, LOUD, PRIO, REACH, TRIM } from './levels.ts';
import { st } from './state.ts';

const GROUP = { Shotguns: 'heavy', Launchers: 'heavy', 'Throw and punch': 'blunt', Sprayers: 'wet' };
// what has no gun behind it: slams, being thrown, being run over
const ROUGH = new Set(['slam', 'fling', 'buggy', 'tank', 'chopper', 'boat', 'mech', 'kart', 'ride']);
/** The family of hit sounds of a weapon. */
const feelOf = (w) => (ROUGH.has(w) ? 'heavy' : SHOTS[w]?.limits?.feel || GROUP[WEAPONS[w]?.g] || 'shot');
const pick5 = [0, 4, 7, 11, 14],
  PAINTED = { take, struck, pluck, say, air, drop, blast, spring, drops, part },
  SYNTH = { tone, noise, notes, semi, pick5, rr, bell, ticks, ...PAINTED };
// quick guns get the short extra, the quickest only on every second shot, or it would only be a buzz
const QUICK = { minigun: 2, flame: 2 };
// All weapons: sound is the shot, sounds are others, played as pistol_name. They get the building blocks.
// limits: lim, prio, loud, reach, each as in the tables above
const TOOLS = {
  tone,
  noise,
  notes,
  dip,
  throat,
  semi,
  rr,
  pick,
  crack,
  thump,
  bell,
  ticks,
  tail,
  whirr,
  streak,
  beat,
  ...PAINTED,
};
export const ARMS = { ...CORE, ...MORE },
  SHOTS = { ...ARMS, ...RIDES, ...ENDS, ...HORROR, ...ZOMBIE, ...PROPS, ...TRAINS }; // SHOTS: everything that goes through the channels for guns
for (const k in SHOTS) {
  const D = SHOTS[k],
    L = D.limits || {};
  S[k] = () => D.sound(TOOLS);
  for (const n in D.sounds) {
    S[k + '_' + n] = () => D.sounds[n](TOOLS);
  }
  REACH[k + '_boom'] = 26;
  LIM[k] = L.lim || [D.cd ? Math.min(0.05, D.cd * 0.7) : 0.05, 4];
  for (const [n, t] of [
    ['prio', PRIO],
    ['loud', LOUD],
    ['reach', REACH],
  ]) {
    if (L[n]) {
      t[k] = L[n];
    }
  }
  REACH[k] ||= 16;
  PRIO[k] ||= 1 / (LOUD[k] || 1); // a quiet recipe is not a less important gun
  if (ARMS[k] && D.cd < 0.24) {
    QUICK[k] = D.cd > 0.1 ? 1 : 2;
  }
}
for (const k in FAR) {
  [REACH[k], PRIO[k]] = FAR[k];
}
// reloading, hitting and blowing up in this weapon's own way, where it has one
export const ofGun = (name, w) => {
  const more = S[w + '_' + name],
    base = name == 'hit' || name == 'head' || name == 'ko' ? () => S[name](feelOf(w)) : S[name];
  if (!more) {
    return base;
  }
  if (name == 'reload') {
    return more;
  }
  return () => {
    base();
    more();
  };
};
/** The recipe of a gun with what its skin adds. */
export const dressed = (base, name, skin) => {
  const D = ALL[skin],
    more = D?.sound,
    q = QUICK[name];
  if (name == 'hit' && D?.hit) {
    return () => {
      base();
      st.mul = 0.45;
      try {
        D.hit(SYNTH);
      } finally {
        st.mul = 1;
      }
    };
  }
  if (!more || !WEAPONS[name] || WEAPONS[name].power) {
    return base;
  }
  return () => {
    try {
      st.mul = q ? 0.32 : 0.53;
      base();
      const n = streak(2, st.cur.key + '$');
      st.mul = (0.4 * D.loud[q ? 1 : 0]) / (LOUD[name] || 1); // as loud on every gun
      if (!q) {
        st.mul *= Math.min(1, (2 * (SHOTS[name].cd || 0.5)) ** 0.5);
      } // and when the long ones overlap
      if (!q || n % q == 0) {
        more(SYNTH, !!q, n / (q || 1));
      }
    } finally {
      st.mul = 1;
    }
  };
};

export const lastAt = new Map();

function allowed(key, name, count) {
  const [gap, most] = LIM[name] || [0.05, 3],
    t = st.X.ctx.currentTime;
  if (t - (lastAt.get(key) ?? -9) < gap) {
    return false;
  }
  let n = 0;
  if (count) {
    for (const v of st.X.voices) {
      if (v.key === key) {
        n++;
      }
    }
  }
  if (n >= most) {
    const old = st.X.voices.find((v) => v.key === key);
    release(old, true);
  }
  lastAt.set(key, t);
  return true;
}
/** The one way a recipe is played: limits, voice, then the recipe. */
export function perform(recipe, key, name, vol, pan, cutoff, pitch, bus, own = true) {
  sweep();
  if (!allowed(key, name, true) || !makeRoom(vol * (PRIO[name] || 1))) {
    return;
  }
  st.cur = voice(name, vol, pan, cutoff, pitch, bus);
  st.cur.key = key;
  st.cur.near = vol;
  st.cur.own = own;
  // turned down after the priority is set: a quieter shout is not a less important one
  st.cur.out.gain.value *= TRIM[name] ?? 1;
  st.cur.send.gain.value *= TRIM[name] ?? 1;
  st.X.voices.push(st.cur);
  try {
    recipe();
  } catch (e) {
    // a broken sound must never stop the shot, the kill show or the bite that asked for it
    console.error('sound', name, e);
  } finally {
    if (!st.cur.src.length) {
      release(st.cur);
    }
    st.cur = null;
  }
}
/** Sound is unlocked, running and the page is visible. */
export const ready = () => st.X && st.X.ctx.state === 'running' && !document.hidden;
