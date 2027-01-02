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
    // Kart chaos teaches its own (js/variants/kart.js)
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
export function drawTips() {
  const tip = (k, keys, word) => {
    E.tipEl[k].innerHTML = keys.map(cap).join('') + `<b>${word}</b>`;
  };
  tip('move', wasd(), 'Move');
  tip('fly', up(), 'Hold to fly');
  tip('fling', [KEY('fling')], 'Fling off walls');
  tip('zoom', [KEY('zoom')], 'Zoom');
  tip('fire', trig(), 'Fire');
}
let tipFrom = 0;
export function tipFrame(I, busy) {
  if (UI.tips?.move && me.p.distanceToSquared(startP) > 16) {
    done('move');
  }
  if (UI.tips?.zoom && G.player?.zoom > 0) {
    done('zoom');
  }
  if (UI.tips?.look && (UI.looked += Math.abs(I.lookX || 0) + Math.abs(I.lookY || 0)) > 0.8) {
    done('look');
  }
  if (UI.tips?.fly && me.jet) {
    done('fly');
  }
  if (UI.tips?.fling && I.flingHit) {
    done('fling');
  }
  if (UI.tips?.fire && I.fireHit) {
    done('fire');
  }
  if (!UI.tips) {
    return;
  }
  // one key at a time, when its moment comes. It goes when used, or after a while
  const now = performance.now();
  if (busy) {
    tipFrom = now;
  }
  if (UI.tipNow && UI.tips[UI.tipNow] && now - tipFrom > 7000) {
    done(UI.tipNow);
  }
  if (!UI.tips) {
    return;
  }
  if (UI.tipNow && !UI.tips[UI.tipNow]) {
    UI.tipNow = '';
    UI.tipNext = now + 3000;
  }
  if (!UI.tipNow && now > UI.tipNext) {
    UI.tipNow = Object.keys(UI.tips).find((k) => k != 'fling' || G.player?.atWall) || '';
    tipFrom = now;
  }
  for (const k in UI.tips) {
    H(E.tipEl[k], k != UI.tipNow);
  }
  H(E.tips, busy || (!UI.tipNow && now > UI.tipNext - 2500));
}
function done(k) {
  delete UI.tips[k];
  E.tipEl[k].classList.add('bye');
  setTimeout(() => {
    E.tipEl[k].hidden = true;
  }, 350);
  if (!Object.keys(UI.tips).length) {
    UI.tips = null;
    G.save.data.taught = true;
    G.save.write();
    setTimeout(() => H(E.tips, true), 360);
  }
}
