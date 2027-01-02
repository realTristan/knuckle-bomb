// Picks how sharp to draw from how long frames take. Nothing else in the game is touched here (main/picture.ts applies it).
// A browser only tells us when frames arrive, so every change is a trial: when fewer pixels do not make frames faster
// (a slow processor, a 30 Hz battery mode) the old sharpness comes back and we wait a good while. On top of that a ladder
// of detail: a level down when frames stay late, a level up only after a long calm. No browser needed, so it is testable.
// Careful: after a pause, a new screen or a resize call rest(), or the pause is judged as slowness.
import type { Pace } from './types/core.ts';
export const SCALES = [1, 0.85, 0.72, 0.6, 0.5];
// one level each: effects and particles (q, null = they watch themselves), below how many pixels a mesh is light
// (lim) or loses its outline (ink), low detail (weather, water, monkes, plants), how far you see, shadow size
export const LEVELS = [
  { q: null, lim: 34, ink: 0, low: false, far: 420, shadow: 2048 },
  { q: 0.75, lim: 46, ink: 0, low: false, far: 420, shadow: 1024 },
  { q: 0.55, lim: 60, ink: 8, low: false, far: 420, shadow: 1024 },
  { q: 0.35, lim: 90, ink: 12, low: true, far: 330, shadow: 1024 },
  { q: 0.25, lim: 120, ink: 18, low: true, far: 330, shadow: 512 },
];
// start where this computer was last time
export function makePace(tier = 0, extra = 0): Pace {
  const p = {
    tier,
    scale: SCALES[tier],
    ms: 16.7,
    beat: 16.7,
    help: extra > 0,
    extra,
    level: Math.max(tier, extra),
  } as Pace;
  let bad = 0,
    fine = 0,
    calm = 20,
    eased = -1e9;
  const rung = () => {
    p.level = Math.max(p.tier, p.extra);
  };
  // what the sharpness cannot fix: the processor is slow, or it is already as soft as it goes
  const ladder = (late, steady) => {
    if (p.help && !p.extra) {
      p.extra = 2;
      bad = fine = 0;
    } else if (p.help && late) {
      fine = 0;
      if (++bad > 2 && p.extra < LEVELS.length - 1) {
        p.extra++;
        bad = 0;
        if (now - eased < 30) {
          calm = Math.min(600, calm * 2);
        }
      }
    } else {
      bad = 0;
      if (p.extra && steady && ++fine > calm) {
        p.extra--;
        fine = 0;
        eased = now;
        if (!p.extra) {
          p.help = false;
        }
      }
    }
    rung();
  };
  // start again from full detail, when somebody picks a setting
  p.clear = () => {
    p.extra = bad = fine = 0;
    p.help = false;
    rung();
  };
  let sum = 0,
    n = 0,
    own = 0,
    list = [],
    slow = 0,
    good = 0,
    now = 0,
    hold = 0,
    wait = 10,
    stalls = 0,
    skip = 20,
    trial = null,
    raised = 0;
  const go = (t) => {
    p.tier = Math.max(0, Math.min(SCALES.length - 1, t));
    p.scale = SCALES[p.tier];
    skip = 6;
    slow = good = 0;
    rung();
  };
  // forget the last moments after a pause, a new screen or a resize
  p.rest = (k = 20) => {
    if (trial) {
      go(trial.tier);
      trial = null;
    }
    skip = k;
    sum = n = slow = good = 0;
    list = [];
  };
  // one frame took ms, and our own code was busy for some of that. Returns true when the sharpness changed
  p.feed = (ms, busy = 0) => {
    now += ms / 1000;
    // one very long frame is a hitch. One after another is a very slow computer, and that one needs help most
    if (ms > 250) {
      if (++stalls < 3) {
        p.rest(2);
        return false;
      }
      ms = 250;
    } else {
      stalls = 0;
    }
    if (skip > 0) {
      skip--;
      return false;
    }
    sum += ms;
    n++;
    list.push(ms);
    own += (busy - own) * 0.05;
    if (sum < 1000 || n < 10) {
      return false;
    }
    const avg = (p.ms = sum / n),
      was = p.tier;
    list.sort((a, b) => a - b);
    // the beat of the screen: the quickest frames seen lately
    // While our own code fills the frames, the processor sets that pace and not the screen, so the beat may only go down
    const q = Math.max(4, list[(n * 0.1) | 0]);
    if (q < p.beat) {
      p.beat = q;
    } else if (own < p.beat * 0.7) {
      p.beat = Math.min(34, p.beat + (q - p.beat) * 0.03);
    }
    sum = n = 0;
    list = [];
    // fast screens do not need every beat, sixty a second is enough. A slow screen is not a slow computer
    const want = Math.max(16.7, p.beat),
      late = avg > want * 1.2;
    if (trial) {
      if (avg > trial.ms * 0.92) {
        go(trial.tier);
        hold = now + trial.hold;
        trial.hold = 0;
        if (own > want * 0.7) {
          p.help = true;
        } // the processor is the slow part
        wait2 = Math.min(600, wait2 * 2);
      } else {
        p.help = p.help || (p.tier == SCALES.length - 1 && avg > want * 1.35);
      }
      trial = null;
    } else if (late) {
      good = 0;
      if (raised && now - raised < 6) {
        raised = 0;
        wait = Math.min(300, wait * 2);
        hold = 0;
        go(p.tier + 1);
        raiseAt = now + wait;
      } else if (++slow > 1 && now > hold && p.tier < SCALES.length - 1) {
        trial = { tier: p.tier, ms: avg, hold: wait2 };
        go(p.tier + (avg > want * 1.6 ? 2 : 1));
        raiseAt = now + wait;
      } else if (slow > 3 && p.tier == SCALES.length - 1) {
        p.help = true;
      }
    } else {
      slow = 0;
      if (avg < want * 1.08 && ++good > 5 && p.tier && now > raiseAt) {
        raised = now;
        go(p.tier - 1);
        raiseAt = now + wait;
      }
    }
    if (!trial) {
      ladder(late, avg < want * 1.08);
    }
    return p.tier != was;
  };
  let wait2 = 30,
    raiseAt = 0;
  return p;
}
