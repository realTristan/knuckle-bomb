// Passing messages of the HUD: toast, banner, kill feed and death box, countdown near the end of a match.
// G.ui.toast and G.ui.banner are these; any mode may call them, the last call wins.

import { WEAPONS } from '../core.ts';
import { pic } from '../locker.ts';
import { calm } from '../comfort.ts';
import { G, hud, me } from './ctx.ts';
import { UI } from './state.ts';
import { C, H, T, el, ico, kick, nick, tint } from './dom.ts';
import { E } from './build.ts';
import { POW } from './tables.ts';

// what splats besides weapons: a picture, and the words for when nobody did it
const CAUSES = (() => {
  const o: Record<string, any> = {},
    set = (ic, keys) => {
      for (const [k, n] of Object.entries(keys)) {
        o[k] = [ic, n];
      }
    };
  set('car', {
    buggy: 'Run over',
    tank: 'Tank shell',
    chopper: 'Chopper',
    boat: 'Run over',
    mech: 'Mech',
    train: 'Hit by a train',
    rails: 'Hit by a train',
    tunnel: 'Hit by a train',
  });
  set('flame', {
    lava: 'Melted',
    magma: 'Melted',
    flame: 'Burnt',
    meteor: 'Meteor',
    pump: 'Blown up',
    barrel: 'Blown up',
    gas: 'Blown up',
    boom: 'Blown up',
    bomb: 'Blown up',
    tower: 'Blown up',
  });
  set('jump', {
    piano: 'Flattened',
    slam: 'Flattened',
    fall: 'Fell',
    fling: 'Flung',
    spike: 'Spiked',
    boulder: 'Flattened',
    icicle: 'Iced',
    duck: 'Stomped',
    zsmash: 'Flattened',
  });
  set('flame', { nuke: 'Nuked' });
  set('head', {
    shark: 'Eaten',
    croc: 'Eaten',
    void: 'Lost in space',
    zombie: 'Eaten',
    claws: 'Clawed',
    bite: 'Eaten',
    strings: 'Strung up',
  });
  return o;
})();
export function splat({ id, by, w, head }) {
  const a = G.players.get(by),
    b = G.players.get(id);
  if (!b) {
    return;
  }
  if (id == G.me) {
    UI.killer = by;
    T(E.dt, by == G.me || !a ? 'Killed' : 'Killed by');
    T(E.dn, deathName(a, by, w));
    nick(E.dn, by == G.me ? null : a, a && by != G.me ? tint(a) : '#fff');
    E.dk.querySelector('canvas')?.remove();
    if (a && WEAPONS[w]) {
      E.dk.append(pic(`gun:${w}:0`, 116, 1));
    }
    E.dk.querySelector('.ico')?.remove();
    if ((!a || !WEAPONS[w]) && CAUSES[w]) {
      E.dk.insertAdjacentHTML('beforeend', ico(CAUSES[w][0]));
    }
  }
  if (G.mode == 'duel') {
    return;
  }
  // my own kill pops where it happened and my death has its box. The list is for what happens between friends
  const friend = (p) => p && p.id != G.me && !p.bot && !p.dummy;
  if (id == G.me || (!friend(a) && !friend(b))) {
    return;
  }
  const li = el('li', by == G.me ? 'me' : ''),
    N = (p) => {
      const s = el('span', 'nm', p.id == G.me ? 'You' : p.name);
      nick(s, p, p.id == G.me ? '' : tint(p));
      return s;
    };
  if (a && a != b) {
    li.append(N(a));
  }
  if (WEAPONS[w] && (a || !CAUSES[w])) {
    li.append(pic(`gun:${w}:0`, 116, 1));
  } else if (CAUSES[w]) {
    li.insertAdjacentHTML('beforeend', ico(CAUSES[w][0]));
  }
  if (head) {
    li.insertAdjacentHTML('beforeend', ico('head'));
  }
  li.append(N(b));
  E.feed.append(li);
  UI.feed.push({ e: li, t: performance.now() + 3500 });
  if (UI.feed.length > 2) {
    UI.feed.shift().e.remove();
  }
}
// go: a tap on the toast does this, and it stays long enough to be tapped
export function toast(t, c?, go?: () => void) {
  T(E.toast, String(t));
  E.toast.style.color = c || '';
  H(E.toast, false);
  UI.toastT = performance.now() + (go ? 7000 : 2200);
  C(E.toast, 'go', !!go);
  E.toast.onclick = go
    ? () => {
        H(E.toast, true);
        G.audio?.play?.('open');
        go();
      }
    : null;
  placeToast();
  if (!calm) {
    kick(E.toast, 'in');
  }
}
// one toast that is always seen: over a menu when the HUD is away, inside the death box when the column under it is
export function placeToast() {
  // watching hides the death box by its style, and a 1v1 has none
  const box = !E.dead.hidden && E.dead.offsetWidth > 0,
    away = hud.hidden || (!box && UI.$low.hidden),
    to = toastPlace(away, box);
  C(E.toast, 'loose', away);
  if (E.toast.parentElement != to) {
    if (to == UI.$low) {
      to.insertBefore(E.toast, E.ride);
    } else {
      to.append(E.toast);
    }
  }
}
// Q with nothing to give: a sound, a shake, and why
export function noPower(t) {
  const d = E.slots[POW].d;
  if (d.hidden) {
    return;
  }
  G.audio?.ui?.('error');
  if (!calm) {
    d.animate({ translate: ['0', '-7px', '7px', '0'] }, 250);
  }
  if (t) {
    toast(t);
  }
}
export function banner(t, sub) {
  T(E.banner.firstChild, String(t));
  T(E.banner.lastChild, sub ? String(sub) : '');
  H(E.banner.lastChild, !sub);
  // somebody who is out still hears how a special match goes
  H(E.banner, !!G.self() && !G.self().alive && !G.variant && !['duel', 'horror', 'zombie'].includes(G.mode));
  UI.bannerT = performance.now() + 2600;
  UI.early = true;
  if (!calm) {
    kick(E.banner, 'in');
  }
}
export function ending(on, left) {
  const sec = on && left > 0 && left <= 5 ? Math.ceil(left) : 0;
  H(E.count, !sec || !me.alive);
  if (sec && sec != UI.nearSec) {
    T(E.countS, '');
    T(E.countN, String(sec));
    G.audio?.play?.('countdown', { own: 1 });
    if (!calm) {
      kick(E.countN, 'in');
    }
  }
  UI.nearSec = sec;
  if (!on) {
    return;
  }
  // the clock turns pink and the siren says it
  if (!UI.nearSaid.time && left <= 30 && left > 5) {
    UI.nearSaid.time = true;
    G.audio?.play?.('siren', { own: 1 });
  }
  const top = G.rules?.leader?.();
  if (!UI.nearSaid.goal && top && top.score >= G.goal - 20 && top.score < G.goal) {
    UI.nearSaid.goal = true;
    const n = Math.ceil(G.goal - top.score);
    banner(top == me ? `You need ${n}` : `${top.name} needs ${n}`, 'To win');
    G.audio?.play?.('siren', { own: 1 });
  }
}

// who or what got me
function deathName(a, by, w) {
  if (G.variants?.id == 'lava' && (!a || by == G.me)) {
    return 'Melted';
  }
  return by == G.me || !a ? CAUSES[w]?.[1] || 'Your own fault' : a.name;
}

// the parent the toast can be seen in right now
function toastPlace(away, box) {
  if (away) {
    return document.body;
  }
  return box ? E.dead : UI.$low;
}
