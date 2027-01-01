// Picks how sharp to draw from how long frames take. Nothing else in the game is touched here.
// A browser only tells us when frames arrive, so every change is a trial: when fewer pixels do not make
// frames faster (a slow processor, a 30 Hz battery mode) the old sharpness comes back and we wait a good while.
export const SCALES = [1, .85, .72, .6, .5];
export function makePace(tier = 0) {
  const p = { tier, scale: SCALES[tier], ms: 16.7, beat: 16.7, help: false };
  let sum = 0, n = 0, own = 0, list = [], slow = 0, good = 0, now = 0, hold = 0, wait = 10, skip = 20, trial = null, raised = 0;
  const go = t => { p.tier = Math.max(0, Math.min(SCALES.length - 1, t)); p.scale = SCALES[p.tier]; skip = 6; slow = good = 0; };
  // forget the last moments after a pause, a new screen or a resize
  p.rest = (k = 20) => { skip = k; sum = n = slow = good = 0; list = []; if (trial) { go(trial.tier); trial = null; } };
  // one frame took ms, and our own code was busy for some of that. Returns true when the sharpness changed
  p.feed = (ms, busy = 0) => {
    now += ms / 1000;
    if (ms > 250) { p.rest(); return false; }
    if (skip > 0) { skip--; return false; }
    sum += ms; n++; list.push(ms); own += (busy - own) * .05;
    if (sum < 1000 || n < 10) return false;
    const avg = p.ms = sum / n, was = p.tier;
    list.sort((a, b) => a - b);
    // the beat of the screen: the quickest frames seen lately
    const q = Math.max(4, list[n * .1 | 0]);
    p.beat = q < p.beat ? q : Math.min(34, p.beat + (q - p.beat) * .03);
    sum = n = 0; list = [];
    // fast screens do not need every beat, sixty a second is enough. A slow screen is not a slow computer
    const want = Math.max(16.7, p.beat), late = avg > want * 1.2;
    if (trial) {
      if (avg > trial.ms * .92) {
        go(trial.tier); hold = now + trial.hold; trial.hold = 0;
        if (own > want * .7) p.help = true; // the processor is the slow part
        wait2 = Math.min(600, wait2 * 2);
      } else p.help = p.help || p.tier == SCALES.length - 1 && avg > want * 1.35;
      trial = null;
    } else if (late) {
      good = 0;
      if (raised && now - raised < 6) { raised = 0; wait = Math.min(300, wait * 2); hold = 0; go(p.tier + 1); raiseAt = now + wait; }
      else if (++slow > 1 && now > hold && p.tier < SCALES.length - 1) { trial = { tier: p.tier, ms: avg, hold: wait2 }; go(p.tier + (avg > want * 1.6 ? 2 : 1)); raiseAt = now + wait; }
      else if (slow > 3 && p.tier == SCALES.length - 1) p.help = true;
    } else {
      slow = 0;
      if (avg < want * 1.08 && ++good > 5 && p.tier && now > raiseAt) { raised = now; go(p.tier - 1); raiseAt = now + wait; }
    }
    return p.tier != was;
  };
  let wait2 = 30, raiseAt = 0;
  return p;
}
