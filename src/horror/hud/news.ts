// Horror HUD: the news of a round. Called by rounds.ts, finale.ts and events.ts through hud.ts.
// HOW is the one line about each monster. Its buttons are shown as keys with pictures (showKeys): change them together
// with controls.ts.
import { HUD, set, hide, ICON, JOBI } from './shared.ts';
import { build } from '../hud.ts';
import * as face from '../fright.ts';
import { KINDS, MONSTERS } from '../monsters.ts';
import { keyed } from './cue.ts';
import { toolsOf } from './tiles.ts';

// A new round: names, who I am, the choice of monster.
export function round() {
  if (!HUD.E && !build()) {
    return;
  }
  HUD.sig = HUD.bagSig = HUD.jobSig = HUD.useSig = HUD.pickSig = HUD.cueSig = HUD.keySig = '';
  HUD.got = null;
  HUD.told = HUD.hunted = 0;
  face.show(false);
}
// who it is and what it is, while it is announced. It may still change its mind
// the key to press for the i-th monster. A pad only has the two shoulder buttons, shown at both ends
function keyCap(i, pad, touch) {
  if (touch) {
    return '';
  }
  if (!pad) {
    return `<kbd>${i + 1}</kbd>`;
  }
  if (i == 0) {
    return '<kbd>LB</kbd>';
  }
  return i == KINDS.length - 1 ? '<kbd>RB</kbd>' : '';
}

// The line and the choice while the monster is announced.
export function announce(D, r) {
  const p = HUD.G.players.get(D.monster),
    mine = D.monster === HUD.G.me,
    kind = MONSTERS[D.kind].name;
  set(HUD.E.name, mine ? `You are the ${kind}` : `${p?.name || 'Somebody'} is the ${kind}`);
  const task = mine ? HOW[D.kind] || '' : `Fix ${D.need} or hide`;
  set(HUD.E.say, r == 'ghost' ? 'You watch this round' : task);
  hide(HUD.E.pick, !mine);
  HUD.E.cover.classList.toggle('h2-picking', mine);
  showKeys(D, r, mine);
  const pad = !!HUD.G.input?.pad;
  if (!mine || HUD.pickSig == D.kind + pad) {
    return;
  }
  HUD.pickSig = D.kind + pad;
  const touch = HUD.G.input?.touch;
  HUD.E.pick.innerHTML = KINDS.map(
    (k, i) =>
      `<button class="btn h2-kind" data-snd="press" data-i="${i}" data-tip="${MONSTERS[k].say}" aria-pressed="${k == D.kind}">${ICON[MONSTERS[k].tools[1][0]]}<b>${MONSTERS[k].name}</b>${keyCap(i, pad, touch)}</button>`,
  ).join('');
}
// the buttons of the hunt, as keys with pictures: what I will hold in my hands
function showKeys(D, r, mine) {
  hide(HUD.E.keys, r == 'ghost');
  const I = HUD.G.input,
    sig = [D.kind, mine, r, I?.pad, I?.touch].join();
  if (r == 'ghost' || HUD.keySig == sig) {
    return;
  }
  HUD.keySig = sig;
  const l = mine
    ? [...toolsOf(D).map(([k, n, a]) => [a, ICON[n == 'Bite' ? 'bite' : k]]), ['use', ICON.open]]
    : [
        ['fire', ICON.bat],
        ['zoom', ICON.peel],
        ['use', JOBI.gen],
        ...(I?.touch ? [] : [['slide', ICON.step]]),
      ];
  HUD.E.keys.innerHTML = l.map(([a, icon]) => keyed(a, icon)).join('');
}
// how to be this one, said on the card
const HOW = {
  saw: 'Cut them all down',
  howl: 'Blind. Follow the rings',
  stalk: 'Slow while they look',
  puppet: 'Set strings, send the puppet',
};
// The hunt begins.
export function hunt() {
  const D = HUD.G.horror.s,
    mine = D.monster === HUD.G.me;
  HUD.hunted = HUD.G.time;
  if (HUD.G.horror.role(HUD.G.me) != 'ghost') {
    HUD.G.ui?.banner?.(mine ? 'Hunt' : 'It is coming');
  }
}
// The last half minute.
export function panic() {
  const r = HUD.G.horror.role(HUD.G.me);
  if (r == 'ghost') {
    return;
  }
  HUD.G.ui?.banner?.(r == 'monster' ? 'Finish them' : 'Get out now');
  HUD.G.fx?.shake?.(0.5);
  HUD.jobSig = '';
}
// The round is over.
export function ended() {
  const D = HUD.G.horror.s,
    n = Object.keys(D.out).length + HUD.G.horror.runners().length;
  HUD.G.ui?.banner?.(
    {
      monster: 'The monster wins',
      runners: 'The runners win',
      slain: 'The monster is down',
      left: 'The monster is gone',
    }[D.win],
    { monster: 'Nobody got away', runners: `${n} got away`, slain: 'The runners win' }[D.win],
  );
}
// It got me.
export const fright = () => face.play();
// The gate opened.
export const wayOut = () => {
  HUD.G.ui?.banner?.(HUD.G.horror.s.monster === HUD.G.me ? 'They can get out' : 'The way out is open');
  HUD.jobSig = '';
};
// nothing is written over the fright
export const clear = (on) => {
  const v = on ? 'hidden' : '';
  if (HUD.E.hud.style.visibility != v) {
    HUD.E.hud.style.visibility = v;
  }
};
