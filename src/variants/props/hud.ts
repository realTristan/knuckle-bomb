// Every screen: role, clock, who is left and the buttons. The buttons also work by click and touch.
import { icon } from '../../icons.ts';
import { G } from '../../core.ts';
import { once } from '../../hints.ts';
import { E, setEState, S, X, world, hider, hunting, NAMES } from './state.ts';
import { act, cover, aimed } from './keys.ts';
import { standing } from './rounds.ts';

const CLOCK = icon('clock', '', '#4be1ff');
const TIPS = {
  lock: 'Hold still, so you can look around without moving',
  Unlock: 'Move again',
  copy: 'Look at a thing to become it',
  taunt: 'Make noise for bananas',
  Blast: 'Blow the hunters away',
  boo: 'Nearby hiders jump',
};
const clock = (s) => ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0');
const BUTTONS = [
  ['lock', 'ink', 'press'],
  ['copy', 'yel', 'equip'],
  ['taunt', 'white', 'start'],
  ['boo', 'yel', 'start'],
];
// Builds box and buttons
export function hud(root) {
  const box = document.createElement('div');
  box.className = 'm3-props';
  box.innerHTML =
    '<div class="m3-pill"><span class="m3-role"></span><span class="m3-when">' +
    CLOCK +
    '<b></b></span><i></i><em hidden></em></div><div class="m3-btns">' +
    BUTTONS.map(
      ([k, c, snd]) =>
        `<button type="button" class="btn ${c} m3-${k}" data-snd="${snd}" hidden><span></span><kbd></kbd></button>`,
    ).join('') +
    '</div><small></small>';
  root.append(box);
  const q = (s) => box.querySelector(s);
  setEState({
    box,
    role: q('.m3-role'),
    when: q('.m3-when'),
    time: q('b'),
    left: q('i'),
    wins: q('em'),
    soon: q('small'),
    btn: {},
  });
  for (const [k] of BUTTONS) {
    const b = q('.m3-' + k);
    E.btn[k] = { e: b, text: b.querySelector('span'), key: b.querySelector('kbd') };
    // let go of it, or the next jump on Space would press it again
    b.onclick = () => {
      b.blur();
      act(G.self(), k);
    };
  }
}
const set = (e, v) => {
  if (e._t !== v) {
    e._t = v;
    e.textContent = v;
  }
};
const show = (e, v) => {
  if (e.hidden == v) {
    e.hidden = !v;
  }
};
// one button: what it says, which key, and whether it can be pressed now
function button(k, on, text, key, can = true, tip = TIPS[k]) {
  const b = E.btn[k];
  show(b.e, on);
  if (!on) {
    return;
  }
  set(b.text, text);
  if (b.e.dataset.tip !== tip) {
    b.e.dataset.tip = tip;
  }
  b.e.setAttribute('aria-disabled', !can);
  set(b.key, G.input?.keyOf?.(G.input.pad && k == 'lock' ? 'zoom' : key) || '');
  b.e.classList.toggle('m3-off', !can);
}
// Seconds until taunt or boo again
export const wait = (id) => Math.max(0, Math.ceil((S.cool.get(id) ?? 0) - G.time));
// the word on the left of the box on top
function roleWord(waiting, back, mine) {
  if (waiting) {
    return X.people().length < 2 ? 'Waiting for players' : 'Get ready';
  }
  if (back) {
    return 'Back in';
  }
  if (S.phase == 'end') {
    return 'Next round';
  }
  return mine ? 'Hide' : 'Hunt';
}
// Updates them each frame
export function draw() {
  if (!E || !S || !world) {
    return;
  }
  const me = G.self(),
    mine = !!me && hider(me),
    t = Math.max(0, Math.ceil(S.until - G.time)),
    form = me && S.forms.get(me.id);
  const playing = !!me?.alive && G.phase == 'play' && (S.phase == 'hide' || S.phase == 'hunt'),
    thing = playing && mine && !!form;
  const hunter = playing && !mine && hunting();
  cover(!!me && !mine && S.phase == 'hide' && G.phase == 'play', t);
  // a thing holds no gun, so the weapon boxes go (variants3.css)
  E.box.classList.toggle('m3-hiding', thing);
  const back = me && !me.alive ? Math.max(0, Math.ceil((S.back.get(me.id) ?? 0) - G.time)) : 0;
  const waiting = S.phase == 'wait';
  set(E.role, roleWord(waiting, back, mine));
  show(E.when, !waiting);
  set(E.time, clock(back || t));
  set(E.left, S.round ? S.hide.filter((id) => !S.out.has(id) && G.players.has(id)).length + ' still hidden' : '');
  const tally = S.phase == 'hide' || S.phase == 'hunt' ? '' : standing();
  set(E.wins, tally);
  show(E.wins, !!tally);
  const last = thing && S.last === me.id,
    cd = me ? wait(me.id) : 0,
    what = thing && form.left > 0 ? aimed : null;
  button(
    'lock',
    thing,
    form?.lock == null ? 'Hold still' : 'Move',
    'reload',
    true,
    form?.lock == null ? TIPS.lock : TIPS.Unlock,
  );
  button('copy', thing, (what ? 'Be ' + NAMES[what.k] : 'Copy') + ', ' + form?.left + ' left', 'use', !!what);
  button(
    'taunt',
    thing && hunting(),
    (last ? 'Blast' : 'Taunt') + (cd ? ' ' + cd + 's' : ''),
    'emote',
    !cd,
    last ? TIPS.Blast : TIPS.taunt,
  );
  button('boo', hunter, 'Boo' + (cd ? ' ' + cd + 's' : ''), 'use', !cd);
  // how it goes, for the first round of each side. After that the buttons say it
  const hunts = hunter ? 'props_hunt' : '';
  const side = thing ? 'props_hide' : hunts;
  if (side && S.taught?.[side] === undefined) {
    (S.taught ||= {})[side] = once(side) ? S.round : -1;
  }
  let note = '';
  if (side && S.taught[side] === S.round) {
    const hide = form?.lock == null ? 'Copy a thing, hold still' : 'Look around freely';
    note = thing ? hide : 'Wrong things explode';
  }
  set(E.soon, note);
}
