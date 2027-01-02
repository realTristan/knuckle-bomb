// A 'die' arrives: every page counts it, writes the feed and streaks; the host alone gives the score.
// Careful: dummies (practice) never count for assists, grudges or splats.

import * as fights from '../fights.ts';
import { PAL } from '../core.ts';
import { P, isPos, fromOwner, playing, G, R, inHorror, inMatch, say, over, inDuel } from './common.ts';
import { dropGold } from './golden.ts';
import { HELPED, addScore, PAY } from './score.ts';
import { addMeter } from './items.ts';

// Everybody, once per fall: counts, feed, streaks, grudges; the host alone pays the score.
export function onDie(d, from) {
  const p = P(d.id);
  if (!p || !p.alive || !isPos(d.p) || !fromOwner(p, from) || !playing()) {
    return;
  }
  const k = d.by != null && d.by !== d.id ? P(d.by) : null;
  const crowned = p.crown;
  p.alive = false;
  p.hp = 0;
  p.deaths++;
  p.streak = p.multi = 0;
  p.respawnAt = G.time + G.variants.delay;
  p.st = {};
  p.firing = false;
  p.lastHit = null;
  if (p.golden) {
    dropGold(d.p);
  }
  R.feed.unshift({ by: k?.id ?? null, id: p.id, w: d.w, head: !!d.head, t: G.time });
  if (R.feed.length > 6) {
    R.feed.length = 6;
  }
  if (!p.dummy && G.variants.normal) {
    for (const id in p.harm) {
      if (id !== k?.id && id !== p.id && p.harm[id] >= HELPED) {
        addScore(id, PAY.assist, 'assist');
      }
    }
  }
  p.harm = {};
  if (!k) {
    return;
  }
  if (inHorror()) {
    k.splats++;
    if (k.id == G.me) {
      R.mySplats++;
    }
    return;
  }
  // three in a row without an answer and the splatter is marked. Getting even pays double
  let even = false;
  if (inMatch() && (!G.variant || G.variant.plain) && !p.dummy && !k.dummy) {
    even = (k.grudge?.[p.id] | 0) >= fights.OWED;
    if (k.grudge) {
      delete k.grudge[p.id];
    }
    const owed = ((p.grudge ||= {})[k.id] = (p.grudge[k.id] | 0) + 1);
    if (owed == fights.OWED && p.id == G.me) {
      G.ui?.toast?.('Get even with ' + k.name, PAL.pink);
      G.audio?.play?.('siren', { own: 1 });
    }
  }
  if (G.variant && !G.variant.plain) {
    k.streak++;
    if (!p.dummy) {
      k.splats++;
    }
    if (k.id == G.me) {
      R.mySplats++;
      say('Kill!', over(d.p, 3.2), 38, PAL.yel, 1);
    }
    addMeter(k, 20);
    return;
  }
  const revenge = k.nemesis == p.id;
  if (revenge) {
    k.nemesis = null;
  }
  p.nemesis = k.id;
  k.streak++;
  k.multi = G.time - k.multiT < 4 ? k.multi + 1 : 1;
  k.multiT = G.time;
  if (!p.dummy) {
    k.splats++;
  }
  if ((inMatch() || inDuel()) && !p.dummy && k.id == G.me) {
    R.mySplats++;
  }
  addMeter(k, 20);
  // two at once, and every third without falling
  const bounty = crowned && inMatch(),
    more = (k.multi > 1 ? PAY.double : 0) + (k.streak % 3 ? 0 : PAY.streak);
  if (k.id == G.me) {
    cheer(p, k, d, revenge, bounty, more, even);
  }
  const worth = 5 + (d.head ? 2 : 0) + (bounty ? 10 : 0) + more;
  if (G.isHost && inMatch()) {
    addScore(k.id, worth, 'splat', d.p);
  }
  // said apart, so no single score is more than a splat can be
  if (G.isHost && even) {
    addScore(k.id, worth, 'revenge', d.p);
  }
}

function cheer(p, k, d, revenge, bounty, more, even) {
  const plus = (n) => (inMatch() ? ' +' + n : '');
  // the words keep their size on screen, so far away they need more room between them
  const gap = Math.max(0.75, G.cam.position.distanceTo(over(d.p, 3)) * 0.085);
  let y = 2.8 + gap;
  const line = (txt, size, colour, big?) => {
    say(txt, over(d.p, y), size, colour, big);
    y += gap;
  };
  // fx writes the streak names, this is the moment that goes with them
  if (k.multi > 2) {
    G.slowmo(0.25, 0.32);
  }
  line('Kill!' + plus(5), 38, PAL.yel, 1);
  if (d.head) {
    line('Bonk' + plus(2), 26, PAL.cream);
  }
  if (more && inMatch()) {
    line('Streak' + plus(more), 26, PAL.cyan);
  }
  if (bounty) {
    line('Crown' + plus(10), 30, PAL.orange, 1);
  }
  if (even) {
    line('Got even' + plus(5 + (d.head ? 2 : 0) + (bounty ? 10 : 0) + more), 40, PAL.pink, 1);
    G.audio?.play?.('crown', { own: 1 });
    G.fx?.confetti?.(over(d.p, 2), 30);
  } else if (revenge) {
    line('Revenge', 28, PAL.pink, 1);
  }
}
