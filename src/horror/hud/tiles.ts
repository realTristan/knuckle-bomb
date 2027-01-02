// Horror HUD: the row of runners, the tiles of what I carry or can do (with their keys) and the jobs to do.
import { HUD, EXIT, GHOST, HEAD, keyOf, HEART, EAR, ICON, set, JOBI, EYE } from './shared.ts';
import { WEAPONS, skinOf } from '../../core.ts';
import { MONSTERS } from '../monsters.ts';
import { cap } from '../../ui.ts';
import { pic } from '../../locker.ts';
import { fear } from '../fear.ts';
import * as noise from '../noise.ts';
import { done } from '../jobs.ts';

// one runner in the row at the top: got out, caught, cut once, or fine
export function dot(D, id) {
  const mine = id === HUD.G.me ? ' me' : '';
  if (id in D.out) {
    return `<i class="h2-safe${mine}">${EXIT}</i>`;
  }
  if (id in D.free) {
    return `<i class="out${mine}">${GHOST}</i>`;
  }
  return `<i class="${D.hits[id] ? 'hurt' : ''}${mine}">${HEAD}</i>`;
}
// Is somebody looking at me as the Stalker.
export const watched = (D) => D.kind == 'stalk' && D.monster === HUD.G.me && D.watched && D.phase == 'hunt';
// [tile, name, action] of the tools of the monster: on its tiles and on the card before the hunt. The puppeteer's two are
// on other keys, its fire button still has hands
export function toolsOf(D) {
  const keys = D.kind == 'puppet' ? ['zoom', 'power'] : ['fire', 'zoom'];
  const l = MONSTERS[D.kind].tools.map(([k, n], i) => [k, n, keys[i]]);
  return D.kind == 'puppet' ? [['claw', 'Claw', 'fire'], ...l] : l;
}
// one small tile for each thing the hands can do, with its key under it
export function bag(D, r, t) {
  const touch = HUD.G.input?.touch,
    key = keyOf,
    b = D.bag[HUD.G.me] || {};
  const dazed = D.dazed[HUD.G.me] > t;
  const wait = (k) => Math.max(0, Math.ceil((D.used[HUD.G.me + k] || 0) - t));
  // with a gun the left button shoots: its picture, its name and the shots left
  const me = HUD.G.self(),
    gun = r == 'runner' && D.gun[HUD.G.me];
  // [class, name, count, key, lit]
  let l;
  if (r == 'runner') {
    l = [
      gun
        ? ['gun', WEAPONS[gun.w].n, '', key('fire'), `gun:${gun.w}:${skinOf(me.look, gun.w)}`]
        : ['bat', 'Flash', b.bat | 0, key('fire')],
      ['peel', 'Peel', b.peel | 0, key('zoom')],
      ['lamp', 'Light', '', key('power'), !D.off[HUD.G.me]],
      ['step', 'Sneak', '', key('slide'), !!me.sneak],
    ];
  } else if (r == 'monster') {
    l = toolsOf(D).map(([k, n, a]) => [k, n, k != 'claw' && wait(k) > 1 ? wait(k) : '', key(a)]);
  } else {
    // a ghost can boo once it has come to itself, and flies up and down
    const out = D.out[HUD.G.me] != null,
      early = Math.max(0, Math.ceil((D.free[HUD.G.me] ?? -9) + 2 - t));
    l = [
      ...(out ? [] : [['boo', 'Boo', Math.max(wait('boo'), early) || '', key('fire')]]),
      ...(touch
        ? []
        : [
            ['up', 'Up', '', key('jump')],
            ['down', 'Down', '', key('slide')],
          ]),
    ];
  }
  if (touch) {
    l = l.filter((q) => q[0] != 'lamp' && q[0] != 'step');
  }
  const s = JSON.stringify(l) + touch + r + dazed;
  if (s != HUD.bagSig) {
    HUD.bagSig = s;
    // heart and ear for who runs, then a tile with its picture, how many are left in the corner, and the key with the name under it
    HUD.E.bag.innerHTML =
      (r == 'runner' ? `<div class="h2-me"><i class="h2-heart">${HEART}</i><i class="h2-ear">${EAR}</i></div>` : '') +
      l
        .map(
          ([k, n, c, key, lit]) =>
            `<div class="hact ${k}${c === 0 || (dazed && (k == 'bat' || k == 'lamp')) ? ' no' : ''}${r != 'runner' && c ? ' wait' : ''}${lit === true ? ' lit' : ''}"><div class="face">${ICON[n == 'Bite' ? 'bite' : k] || ''}<b>${c}</b></div><span>${touch ? '' : cap(key)}<em>${n}</em></span></div>`,
        )
        .join('');
    if (gun) {
      HUD.E.bag.querySelector('.gun .face').prepend(pic(l[0][4], 116, 1));
    }
    if (gun) {
      HUD.E.bag.querySelector('.gun .face').title = l[0][1];
    }
    HUD.E.shots = gun ? HUD.E.bag.querySelector('.gun b') : null;
    HUD.E.heart = HUD.E.bag.querySelector('.h2-heart');
    HUD.E.ear = HUD.E.bag.querySelector('.h2-ear');
  }
  if (gun) {
    set(HUD.E.shots, String(me.ammo[gun.w] ?? gun.n));
  }
  if (r != 'runner' || !HUD.E.heart) {
    return;
  }
  // the heart goes with the fear, the ear lights up while I can be heard
  const f = fear(),
    beat = f > 0.12 ? 1.15 - f * 0.72 : 0;
  const k = beat ? 1 + Math.max(0, Math.sin((t * 6.283) / beat)) ** 6 * 0.35 : 1;
  HUD.E.heart.style.transform = `scale(${k.toFixed(2)})`;
  HUD.E.heart.classList.toggle('h2-on', f > 0.12);
  HUD.E.ear.classList.toggle('h2-on', noise.since(HUD.G.me) < 0.8);
  HUD.E.ear.classList.toggle('h2-quiet', !!me?.sneak);
}
// The list of jobs with their bars.
export function jobs(D, r) {
  const seen = watched(D),
    s = D.jobs.map((j) => j.k + (j.done ? 1 : 0)).join() + D.need + D.open + seen + r;
  if (s == HUD.jobSig) {
    return;
  }
  HUD.jobSig = s;
  HUD.E.jobs.innerHTML =
    (D.open
      ? `<b class="h2-out">${EXIT}Way out</b>`
      : D.jobs.map((j) => `<i class="${j.done ? 'h2-done' : ''}">${JOBI[j.k]}</i>`).join('') +
        `<b>${Math.min(done(D), D.need)}/${D.need}</b>`) + (seen ? `<b class="h2-eye" title="Watched">${EYE}</b>` : '');
}
