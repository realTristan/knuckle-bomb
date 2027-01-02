// Help lines of the HUD: what stands close by, the keys of a ride (first three rides; "Get out" always), and the
// one-at-a-time tips of the very first match (gone for good once save.taught is set).

import * as hints from '../hints.ts';
import { V } from '../core.ts';
import { G, me } from './ctx.ts';
import { KEY } from './tables.ts';
import { UI } from './state.ts';
import { E } from './build.ts';
import { H, cap } from './dom.ts';

export const startP = V();
let rideT = 0;
// what the keys do in the thing you sit in, for the first seconds of every ride
const wasd = () => (G.input?.pad ? [KEY('fwd')] : ['fwd', 'left', 'back', 'right'].map(KEY));
const up = () => [KEY('jump')];
const low = () => [KEY('slide')];
// the big gun of a ride: name, picture, its timer and how long that takes
export const ARM = {
  mech: ['Missiles', 'M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4', 'bombT', 5],
  tank: ['Shell', 'M8 21V9c0-3 1.500-5 4-7 2.500 2 4 4 4 7v12zM8 16h8', 'gunT', 1.25],
  chopper: ['Bomb', 'M11 7a7 7 0 100 14 7 7 0 000-14zM15 8l3-3M18 5l3 1M18 5l-1-3', 'bombT', 0.9],
};
const RIDE = {
  buggy: () => [
    [wasd(), 'Drive'],
    [up(), 'Boost'],
    [low(), 'Drift'],
    [trig(), 'Fire'],
  ],
  tank: () => [
    [wasd(), 'Drive'],
    [trig(), 'Fire'],
  ],
  mech: () => [
    [wasd(), 'Walk'],
    [up(), 'Jets'],
    [low(), 'Dash or slam'],
    [trig(), 'Smash'],
    [[KEY('zoom')], 'Missiles'],
  ],
  boat: () => [
    [wasd(), 'Steer'],
    [up(), 'Boost'],
    [low(), 'Sharp turn'],
    [trig(), 'Fire'],
  ],
  chopper: () => [
    [wasd(), 'Fly'],
    [up(), 'Up'],
    [low(), 'Down'],
    [trig(), 'Fire'],
    [[KEY('zoom')], 'Bomb'],
  ],
};
const trig = () => [KEY('fire')];
export function rideFrame(car) {
  const now = performance.now();
  if (car !== UI.rideOf) {
    UI.rideOf = car;
    rideT = 0;
    // the first three rides of a kind show its keys, one after the other. How to get out stays up for good.
    // Kart chaos teaches its own (src/variants/kart.ts)
    E.ride.innerHTML = '';
    tips = 0;
    if (car && !G.surface) {
      const keys = hints.upTo('ride_' + car.kind, 3)
        ? [...(RIDE[car.kind]?.() || []), [[G.input?.pad ? 'Y' : KEY('reload')], 'Horn']]
        : [];
      const out = G.variant?.locked ? [] : [[[KEY('use')], 'Get out']];
      tips = keys.length;
      rideT = now;
      E.ride.innerHTML = [...keys, ...out]
        .map(([k, n]) => `<span hidden>${k.map(cap).join('')}<b>${n}</b></span>`)
        .join('');
    }
  }
  if (car) {
    startP.copy(me.p);
  }
  const at = Math.floor((now - rideT) / 2200),
    on = !!car && E.ride.children.length > (at < tips ? 0 : tips);
  teaching = on && at < tips;
  H(E.ride, !on);
  if (on) {
    for (const [i, s] of [...E.ride.children].entries()) {
      H(s, i != at && i < tips);
    }
  }
}
/** True while the keys of a ride are being shown; the lone "Get out" keeps nothing else waiting. */
export let teaching = false;
let tips = 0;
// what stands close by: its name and what it does. Only a vehicle has a key, the rest (key '') is walked into
export function nearby() {
  if (G.vehicles?.of?.(me.id)) {
    return null;
  }
  const h = G.vehicles?.label?.(me) || G.powers?.near?.(me) || G.rules?.near?.(me) || G.world?.map?.near?.(me) || null;
  if (!h || h.key !== '') {
    return h;
  }
  // a line with no key only says what a thing is: twice, then the thing speaks for itself
  const k = String(h.text || h).replace(/\d+/g, ''),
    now = performance.now();
  let s = told.get(k);
  if (!s) {
    told.set(k, (s = { n: 0, last: -1e9, from: 0 }));
  }
  if (now - s.last > 1000) {
    s.n++;
    s.from = now;
  }
  s.last = now;
  return s.n <= 2 && now - s.from < 3500 ? h : null;
}
const told = new Map();
// the first tips: one at a time, each at its moment. One that was done is never shown again. One that was let go comes
// back in a later match, three times at most.
// Careful: they vanished after 7 s for good, done or not, and a first match in Horror meant none at all.
const SHOWN = 12;
const lowClip = () => {
  const c = G.weapons?.defs?.[me.w]?.clip;
  return !!c && (me.ammo?.[me.w] ?? c) < c * 0.4;
};
// not before: seconds into the match, or what has to be so
const WHEN: Record<string, () => boolean> = {
  fling: () => !!G.player?.atWall,
  reload: lowClip,
  swap: () => tipTime > 20 && me.load.length > 1 && !G.variant?.weapon,
  score: () => tipTime > 35,
  chat: () => tipTime > 55,
  emote: () => tipTime > 75,
};
const ALL = ['move', 'look', 'fly', 'zoom', 'fling', 'fire', 'reload', 'swap', 'score', 'chat', 'emote'];
let tipTime = 0,
  tipShown = 0,
  tipLast = 0,
  held = '';
/** At the start of a match: the tips this player still needs. mine: which of them fit the hands. */
export function startTips(mine: Record<string, boolean>) {
  const need = ALL.filter((k) => mine[k] !== false && !hints.seen('t_' + k));
  UI.tips = need.length ? Object.fromEntries(need.map((k) => [k, 1])) : null;
  UI.tipNow = '';
  UI.tipNext = 0;
  tipTime = tipShown = 0;
  held = '';
  if (UI.tips) {
    drawTips();
    for (const k in E.tipEl) {
      H(E.tipEl[k], true);
      E.tipEl[k].classList.remove('bye');
    }
  }
}
export function drawTips() {
  const tip = (k, keys, word) => {
    E.tipEl[k].innerHTML = keys.map(cap).join('') + `<b>${word}</b>`;
  };
  const pad = !!G.input?.pad;
  tip('move', wasd(), 'Move');
  tip('fly', up(), 'Hold to fly');
  tip('fling', [KEY('fling')], 'Fling off walls');
  tip('zoom', [KEY('zoom')], 'Zoom');
  tip('fire', trig(), 'Fire');
  tip('reload', [KEY('reload')], 'Reload');
  tip('swap', pad ? ['Y'] : [KEY('w1'), KEY('w2'), KEY('w3')], 'Change weapon');
  tip('score', [pad ? 'View' : KEY('score')], 'Scores');
  tip('chat', [pad ? 'down' : 'T'], 'Quick chat');
  tip('emote', [pad ? 'up' : KEY('emote')], 'Emote');
}
// has the player just done what a tip says
function did(k, I) {
  return {
    move: () => me.p.distanceToSquared(startP) > 16,
    zoom: () => G.player?.zoom > 0,
    look: () => (UI.looked += Math.abs(I.lookX || 0) + Math.abs(I.lookY || 0)) > 0.8,
    fly: () => me.jet,
    fling: () => I.flingHit,
    fire: () => I.fireHit,
    reload: () => I.reloadHit,
    swap: () => !!held && me.w !== held,
    score: () => I.score,
    chat: () => !!document.querySelector('#wheel:not([hidden])'),
    emote: () => I.emoteHit,
  }[k]();
}
export function tipFrame(I, busy) {
  if (!UI.tips) {
    return;
  }
  const now = performance.now(),
    dt = Math.min(0.1, (now - tipLast) / 1000);
  tipLast = now;
  tipTime += dt;
  for (const k in UI.tips) {
    // changing weapon only counts once the tip asks for it: dying and picking up change it too
    if ((k != 'swap' || UI.tipNow == 'swap') && did(k, I)) {
      done(k, true);
    }
    if (!UI.tips) {
      return;
    }
  }
  // one key at a time, when its moment comes. It goes when used, or after a while
  if (UI.tipNow && !busy) {
    tipShown += dt;
    if (tipShown > SHOWN && UI.tips[UI.tipNow]) {
      done(UI.tipNow, false);
    }
  }
  if (!UI.tips) {
    return;
  }
  if (UI.tipNow && !UI.tips[UI.tipNow]) {
    UI.tipNow = '';
    UI.tipNext = now + 3000;
  }
  if (!UI.tipNow && now > UI.tipNext) {
    UI.tipNow = Object.keys(UI.tips).find((k) => !WHEN[k] || WHEN[k]()) || '';
    tipShown = 0;
    held = UI.tipNow == 'swap' ? me.w : '';
  }
  for (const k in UI.tips) {
    H(E.tipEl[k], k != UI.tipNow);
  }
  H(E.tips, busy || (!UI.tipNow && !(now < UI.tipNext - 2500)));
}
function done(k, used) {
  delete UI.tips[k];
  E.tipEl[k].classList.add('bye');
  setTimeout(() => {
    E.tipEl[k].hidden = true;
  }, 350);
  const t = 't_' + k;
  if (used || hints.seen(t + '_2')) {
    hints.learn(t);
  } else {
    hints.learn(hints.seen(t + '_1') ? t + '_2' : t + '_1');
  }
  if (!Object.keys(UI.tips).length) {
    UI.tips = null;
    if (ALL.every((x) => hints.seen('t_' + x))) {
      G.save.data.taught = true;
      G.save.write();
    }
    setTimeout(() => H(E.tips, true), 360);
  }
}
