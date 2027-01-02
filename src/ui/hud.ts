// hudFrame: everything on the screen during play, every frame on every screen: clock, health, fuel, weapons, ride
// bars, the "what E does here" line at the bottom (#hint, from G.ui.hint or what stands close by) and the death box.
// Careful: duel, horror and zombie hide parts of this (see the classes on #hud); horror and zombie add their own HUD.
// Write elements only through T/H/C/B (ui/dom.ts).

import { downed } from '../status/traits.ts';
import * as options from '../options.ts';
import * as hints from '../hints.ts';
import * as holds from '../status.ts';
import * as hold from './hold.ts';
import { calm } from '../comfort.ts';
import { clamp, WEAPONS, skinOf } from '../core.ts';
import { clipOf } from '../upgrades.ts';
import { setPic } from '../locker.ts';
import { G, hud, me, setMe } from './ctx.ts';
import { B, C, H, T, cap, clockTxt, ico, kick } from './dom.ts';
import { E } from './build.ts';
import { duelFrame } from './duel.ts';
import { UI } from './state.ts';
import { board, still } from './scoreboard.ts';
import { ending, placeToast } from './messages.ts';
import { ARM, nearby, rideFrame, teaching, tipFrame } from './ride.ts';
import { KEY, POW, short } from './tables.ts';

function ammoOf(p) {
  let a = p.ammo?.[p.w];
  if (a && typeof a === 'object') {
    a = a.n ?? a.mag ?? a.left;
  }
  return typeof a === 'number' && isFinite(a) ? Math.max(0, Math.ceil(a)) : null;
}
export function hudFrame(raw) {
  setMe(G.self());
  if (!me) {
    return;
  }
  const now = performance.now(),
    I = G.input || {};
  const duel = G.mode == 'duel',
    horror = G.mode == 'horror',
    zombie = G.mode == 'zombie'; // those two have a hud.js of their own on top
  H(E.hard, !(zombie && G.zombies?.hardcore));
  C(hud, 'haunted', horror);
  C(hud, 'undead', zombie);
  C(hud, 'duelling', duel);
  H(E.duel, !duel);
  if (duel) {
    duelFrame(raw);
  }
  H(E.tab, !I.score || duel);
  C(hud, 'tabbed', I.score && !duel);
  if ((!duel && (UI.lbT -= raw) < 0) || (I.score && E.tab._was != I.score)) {
    UI.lbT = 0.2;
    board();
  }
  E.tab._was = I.score;
  const match = G.mode == 'match',
    left = Math.max(0, G.endsAt - G.time);
  const other = match && !G.variants.normal;
  C(hud, 'other', other);
  H(E.goalBox, !match);
  // a plain match has one box: the clock stands in it. Other kinds count for themselves, the clock comes for the last minute
  const home = match && !other ? E.goalClock : E.tr;
  if (UI.$clock.parentElement != home) {
    if (home == E.tr) {
      E.chaos.before(UI.$clock);
    } else {
      home.append(UI.$clock);
    }
  }
  H(UI.$clock, !match || (other && !I.touch && left >= 60));
  if (match) {
    T(E.clockT, clockTxt(left));
    C(UI.$clock, 'hot', left < 30);
    T(E.goal, '/' + G.goal);
  }
  if (!duel) {
    ending(match && !other && G.phase == 'play', left);
  }
  // what is coming is said once by its banner. The box is only for how long it still runs
  const on = G.chaos?.active,
    ends = on ? Math.ceil(on.end - G.time) : 999;
  H(E.chaos, !on || ends >= 200);
  if (on && ends < 200) {
    T(E.chaosN, on.n);
    T(E.chaosT, String(Math.max(0, ends)));
  }
  // body
  const hp = Math.max(0, Math.ceil(me.hp));
  B(E.hpb, hp / me.maxHp);
  T(E.hpn, String(hp));
  C(E.hpBox, 'low', me.alive && hp < me.maxHp * 0.3);
  if (hp < UI.lastHp - 1 && !calm) {
    kick(E.hpBox, 'hit');
  }
  UI.lastHp = hp;
  const car = (me.alive && G.vehicles?.of?.(me.id)) || null;
  // on a wall the lower bar is the strength left in the arms
  const arms = !car && me.move == 'climb' ? G.player.arms : -1;
  B(E.fub, lowerBar(car, arms));
  C(hud, 'driving', car);
  C(hud, 'arms', arms >= 0);
  still(E.hpBox, hp, !me.alive || car || arms >= 0 || hp < me.maxHp * 0.6 || me.fuel < 0.98);
  // what the mech, the tank and the chopper have ready
  const arm = car && ARM[car.kind],
    ready = (e, k) => {
      e.style.setProperty('--k', k.toFixed(2));
      C(e, 'on', k >= 1);
    };
  H(E.ab, !arm);
  C(hud, 'nofuel', car && (car.kind == 'tank' || car.kind == 'chopper'));
  if (arm) {
    const [dash, big] = E.ab.children,
      mech = car.kind == 'mech';
    if (E.ab._k !== car.kind) {
      E.ab._k = car.kind;
      big.querySelector('svg').innerHTML = `<path d="${arm[1]}"/>`;
      big.querySelector('b').textContent = arm[0];
    }
    H(dash, !mech);
    if (mech) {
      ready(dash, 1 - clamp((car.dashCd || 0) / 2.6, 0, 1));
    }
    ready(big, 1 - clamp((car[arm[2]] || 0) / arm[3], 0, 1));
  }
  // weapons
  // in a car the ammo box shows what the car can still take
  const a = ammoShown(car);
  T(E.wn, car ? car.kind[0].toUpperCase() + car.kind.slice(1) : WEAPONS[me.w]?.n || '');
  if (a == null) {
    if (E.am._t !== 'inf') {
      E.am._t = 'inf';
      E.am.innerHTML = ico('inf');
    }
  } else {
    T(E.am, String(a));
  }
  // in Hardcore Zombies also what is left to load
  const spare = car ? null : (G.zombies?.reserve?.(me) ?? null);
  H(E.res, spare == null);
  if (spare != null) {
    T(E.res, `/ ${spare}`);
  }
  C(E.br, 'low', car ? car.hp < car.maxHp * 0.3 : a === 0);
  // nearly empty: on a phone the box then shows that it is the reload button
  C(E.br, 'few', !car && WEAPONS[me.w]?.clip > 0 && a < clipOf(me) * 0.35 && (G.weapons?.reloading?.(me) ?? 1) < 0);
  for (let i = 0; i < POW; i++) {
    const s = E.slots[i],
      k = me.load[i];
    H(s.d, !k);
    C(s.d, 'on', k == me.w);
    if (k) {
      setPic(s.p, `gun:${k}:${skinOf(me.look, k)}`, 1);
    }
  }
  const P = E.slots[POW],
    m = Math.round(clamp(me.power ? 100 : me.meter, 0, 100));
  // a kind without streak items has no box for one
  H(P.d, !!G.variant && options.KINDS[G.variants.id]?.has.includes('strk') === false);
  H(P.d, !me.power && (G.net?.opts.strk === false || G.variants.streaks?.() === false));
  C(P.d, 'full', m >= 100);
  C(P.d, 'has', me.power);
  C(P.d, 'on', !!me.power && me.w == me.power);
  if (P.v !== m) {
    P.v = m;
    P.m.style.transform = `scaleY(${m / 100})`;
  }
  if (me.power) {
    setPic(P.p, `gun:${me.power}:0`, 1);
  }
  still(E.bm, me.w + me.load.join() + me.power + m + E.bm.childElementCount, m >= 100 || I.touch);
  still(E.br, me.w + a + spare, car || a === 0);
  still(E.wn, car ? car.kind : me.w);
  // messages
  if (UI.bannerT && now > UI.bannerT) {
    UI.bannerT = 0;
    H(E.banner, true);
  }
  while (UI.feed.length && now > UI.feed[0].t) {
    UI.feed.shift().e.remove();
  }
  // what E does here
  const h = me.alive && !I.score ? G.ui.hint || nearby() : null;
  // anything to do with a key stands under the crosshair (hold.ts), only what names another action stays low
  const mid = !!h && (h.mid || (h.key !== '' && !h.act));
  H(E.hint, !h || mid);
  G.ui.now = h;
  if (mid && G.phase == 'play' && !G.screen) {
    // a hint that is held says how far it is, and its one word
    const key = h.key === '' ? '' : hintKey(h);
    hold.show(key, h.hold ? h.short || h.text : h.text || h, h.hold ? h.f || 0 : null, 'hint', h.state);
  } else {
    hold.clear();
  }
  // a hint may name another action than Use
  if (h && !mid) {
    T(E.hintK, hintKey(h));
    T(E.hintT, h.text || h);
    H(E.hintK, h.key === '');
    C(E.hint, 'nokey', h.key === '');
  }
  // waiting to come back
  const own = horror || zombie; // they say themselves what it means to be out
  H(E.dead, me.alive || duel || own);
  H(UI.$low, !me.alive && !own);
  H(E.banner, (!me.alive && !duel && !own && !G.variant) || !UI.bannerT);
  if (!me.alive) {
    const s = Math.max(0, me.respawnAt - G.time);
    // a mode that keeps me out says so, no countdown that starts over and over
    T(E.ds, (G.variant && G.variants.deadText(me)) || (s > 0.05 ? 'Back in ' + Math.ceil(s) : 'Here we go'));
  } else {
    UI.killer = null;
  }
  if (UI.toastT) {
    placeToast();
  }
  rideFrame(car);
  if (UI.tips && !car) {
    tipFrame(I, !!h || !E.toast.hidden);
  }
  // what the weapon in hand does, the first time. Only one line at a time over the weapons
  const down = downed(me); // nothing in the hands: no bar, no ammo, no lesson
  H(E.bm, down);
  H(E.br, down);
  if (down) {
    H(E.tips, true);
  }
  hints.frame(UI.$low, me, down || !!h || teaching || !E.ride.hidden || !E.toast.hidden || !E.tips.hidden, cap);
  holds.frame(me, cap);
}

// the lower bar is the ride's fuel, the arms on a wall, or the jet
function lowerBar(car, arms) {
  if (car) {
    return car.fuel;
  }
  return arms >= 0 ? arms : me.fuel;
}

// the number in the ammo box; null is endless
function ammoShown(car) {
  if (car) {
    return Math.max(0, Math.ceil(car.hp));
  }
  return WEAPONS[me.w]?.power ? 1 : ammoOf(me);
}

// the cap in front of a hint: its action's real key, its own, or Use
function hintKey(h) {
  if (h.act) {
    return short(KEY(h.act));
  }
  return h.key && h.key != 'E' ? h.key : short(KEY('use'));
}
