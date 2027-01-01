// Horror on the screen: who is left and how long, what is in the bag or the hands, how much the monster still takes, who it is,
// dark edges that close in with the fear. The head of the monster and the fright are js/horror/fright.js. The look is at the end of style.css.
import { fear } from './fear.js';
import { cap } from '../ui.js';
import { pic } from '../locker.js';
import { WEAPONS, skinOf } from '../core.js';
import * as face from './fright.js';
export { draw as after } from './fright.js';
let G, E = null, sig = '', bagSig = '';
const svg = (d, c = '', box = '0 0 24 24') => `<svg class="${c}" viewBox="${box}" fill="currentColor" aria-hidden="true">${d}</svg>`;
const HEAD = svg('<path d="M12 3c4 0 7 2.8 7.3 6.4A3.2 3.2 0 0 1 19 15.700c-1 3-3.700 5.300-7 5.300s-6-2.300-7-5.300a3.200 3.200 0 0 1-.3-6.300C5 5.800 8 3 12 3Z"/><path fill="#1c1230" d="M8.300 10.500a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0Zm4.600 0a1.400 1.700 0 1 1 2.800 0 1.400 1.700 0 1 1-2.800 0ZM8.500 15.200h7c-.6 2-1.900 3-3.500 3s-2.900-1-3.500-3Z"/>');
const GHOST = svg('<path d="M12 2.500c4.300 0 7 3.200 7 7.500v11l-2.300-1.800-2.400 1.800-2.300-1.800-2.300 1.800-2.400-1.800L5 21V10c0-4.300 2.700-7.500 7-7.500Z"/><path fill="#1c1230" d="M8.200 10a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0Zm5 0a1.300 1.800 0 1 1 2.600 0 1.300 1.800 0 1 1-2.600 0ZM10.500 14.500a1.500 1.600 0 1 1 3 0 1.500 1.600 0 1 1-3 0Z"/>');
const SAWS = svg('<path d="M2 9l3-3h4l2 2h10l1.500 3-1.500 3H11l-2 3H4l-2-2Z"/><path d="M11 6.800l1-1.800 1.200 1.800 1.200-1.800 1.200 1.800L16.800 5 18 6.800 19.200 5l1 1.800ZM12 15.200l1 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800 1.200-1.800 1.200 1.800.8-1.800Z"/>');
const ICON = {
  bat: svg('<path d="M9.500 2h5v2H17a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 17 22H7a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 7 4h2.500Z"/><path fill="#1c1230" d="M13.300 7 8.500 13.800h3L10.700 19l4.800-6.800h-3Z"/>'),
  peel: svg('<path d="M10.800 2h2.400l.5 4.600c1.300 3.600 4 6.500 8.300 8.400-.2 1.900-1.600 2.900-3.300 2.700-2-.3-3.600-1.400-4.800-3l-.4 6c-.9 1.700-2.700 1.700-3.400 0l-.2-6c-1.400 1.700-3 2.800-5 3-1.700.2-3-.9-3-2.800 4.400-1.800 7.200-4.700 8.400-8.300Z"/>'),
  lunge: svg('<path d="M12 3l9 9-9 9v-5.500H8.500v-7H12ZM5 8.500h2v7H5Zm-3 1.500h1.700v4H2Z"/>'),
  boo: GHOST,
  saw: SAWS,
  lamp: svg('<path d="M1.500 9.500h8v5h-8zM10.500 9l4-2.500v11l-4-2.500z"/><path d="M17 8l4-3M18 12h5M17 16l4 3" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>'),
};
const set = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };
const hide = (e, v) => { if (e.hidden !== v) e.hidden = v; };

export function init(g) { G = g; face.init(g); }
// ui.js makes the page after this file has started, so these wait for the first round
function build() {
  const top = document.querySelector('#hud .h-top'), hud = document.querySelector('#hud');
  if (!top) return false;
  const make = (c, html) => { const d = document.createElement('div'); d.className = c; d.innerHTML = html; d.hidden = true; return d; };
  E = {
    top: make('box h-hunt', '<span class="hr"></span><div class="heads"></div><b class="ht"></b>'),
    hp: make('box h-hp', '<span>Monster</span><div><i></i></div>'), bag: make('h-bag', ''), edge: make('h-edge', ''), blind: make('h-blind', ''), cover: make('h-cover', '<b class="hn"></b><span class="hs"></span><b class="hc"></b>'),
  };
  for (const e of [E.top, E.hp]) top.insertBefore(e, top.querySelector('#banner'));
  hud.prepend(E.edge, E.blind);
  hud.append(E.bag, E.cover);
  E.hud = hud;
  const q = s => hud.querySelector(s);
  Object.assign(E, { round: q('.hr'), heads: q('.heads'), time: q('.ht'), name: q('.hn'), say: q('.hs'), count: q('.hc'), life: q('.h-hp i') });
  return true;
}
export function round() {
  if (!E && !build()) return;
  const D = G.horror.s, p = G.players.get(D.monster), mine = D.monster === G.me, r = G.horror.role(G.me);
  sig = bagSig = '';
  set(E.name, mine ? 'You are the monster' : `${p?.name || 'Somebody'} is the monster`);
  set(E.say, mine ? 'Catch them all' : r == 'ghost' ? 'You are a ghost until the next round' : 'Run and hide');
  face.show(false);
}
export function hunt() { if (G.horror.role(G.me) != 'ghost') G.ui?.banner?.(G.horror.s.monster === G.me ? 'Hunt' : 'It is coming', ''); }
export function ended() {
  const D = G.horror.s, n = G.horror.runners().length;
  G.ui?.banner?.({ monster: 'The monster wins', runners: 'The runners win', slain: 'The monster is down', left: 'The monster is gone' }[D.win],
    { monster: 'Nobody got away', runners: `${n} got away`, slain: 'The runners win', left: 'Next round' }[D.win]);
}
export const fright = () => face.play();
// nothing is written over the fright
const clear = on => { const v = on ? 'hidden' : ''; if (E.hud.style.visibility != v) E.hud.style.visibility = v; };
export function update() {
  if (!E && !build()) return;
  const D = G.horror.s, play = G.phase == 'play', me = G.self(), r = D.phase == 'wait' || !me ? '' : G.horror.role(G.me), t = G.time;
  hide(E.top, !r); hide(E.edge, !r); hide(E.cover, D.phase != 'reveal' || !play); hide(E.bag, !r || !play || D.phase == 'end');
  // its health shows once it has been hurt
  hide(E.hp, !r || D.hp >= D.hpMax);
  if (!E.hp.hidden && E.life._v !== D.hp) { E.life._v = D.hp; E.life.style.transform = `scaleX(${(D.hp / D.hpMax).toFixed(3)})`; }
  face.show(!E.cover.hidden, D.monster === G.me);
  clear(face.busy());
  if (!r) { E.blind.hidden = true; return; }
  if (!E.cover.hidden) set(E.count, String(Math.max(1, Math.ceil(D.at - t))));
  const left = Math.ceil(G.horror.left);
  set(E.round, `Round ${D.n} of ${D.of}`);
  set(E.time, `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`);
  E.top.classList.toggle('hot', left < 20 && D.phase == 'hunt');
  const s = [D.n, D.monster, ...D.ids.map(id => id + G.horror.role(id) + G.players.has(id) + (D.hits[id] || 0))].join();
  if (s != sig) {
    sig = s;
    E.heads.innerHTML = D.ids.filter(id => id !== D.monster && G.players.has(id)).map(id => `<i class="${id in D.free ? 'out' : D.hits[id] ? 'hurt' : ''}${id === G.me ? ' me' : ''}">${id in D.free ? GHOST : HEAD}</i>`).join('') + `<i class="saw">${SAWS}</i>`;
  }
  bag(D, r, t);
  const f = r == 'runner' ? fear() : 0;
  E.edge.style.opacity = (r == 'monster' ? .55 : .5 + f * .5).toFixed(2);
  E.edge.classList.toggle('red', r == 'monster');
  E.edge.classList.toggle('bush', !!D.hid[G.me]);
  const k = r == 'monster' && D.blind > t ? Math.min(1, (D.blind - t) * 1.6) : 0;
  hide(E.blind, k <= 0);
  if (k > 0) E.blind.style.opacity = k.toFixed(2);
}
// one button for the left hand of the mouse, one for the right, with what they do now
function bag(D, r, t) {
  const pad = G.save.data.set.pad == 'trackpad', touch = G.input?.touch, keys = pad ? ['J', 'V'] : ['lmb', 'rmb'], b = D.bag[G.me] || {};
  const wait = k => Math.max(0, Math.ceil((D.used[G.me + k] || 0) - t));
  // with a gun the left button shoots: its picture, its name and the shots left
  const me = G.self(), gun = r == 'runner' && D.gun[G.me];
  const l = r == 'runner' ? [gun ? ['gun', WEAPONS[gun.w].n, '', keys[0], `gun:${gun.w}:${skinOf(me.look, gun.w)}`] : ['bat', 'Flash', b.bat | 0, keys[0]], ['peel', 'Peel', b.peel | 0, keys[1]], ['lamp', 'Light', '', 'Q', !D.off[G.me]]] : r == 'monster' ? [['saw', 'Saw', '', keys[0]], ['lunge', 'Lunge', wait('lunge') || '', keys[1]]] : [['boo', 'Boo', wait('boo') || '', keys[0]]];
  const s = JSON.stringify(l) + touch;
  if (s != bagSig) {
    bagSig = s;
    // a tile with its picture, how many are left in the corner, and the key with the name under it. A wait counts down on top
    E.bag.innerHTML = l.map(([k, n, c, key, lit]) => `<div class="hact ${k}${c === 0 ? ' no' : ''}${r != 'runner' && c ? ' wait' : ''}${lit === true ? ' lit' : ''}"><div class="face">${ICON[k] || ''}<b>${c}</b></div><span>${touch ? '' : cap(key)}${n}</span></div>`).join('');
    if (gun) E.bag.querySelector('.face').prepend(pic(l[0][4], 116, 1));
    E.shots = gun ? E.bag.querySelector('.gun b') : null;
  }
  if (gun) set(E.shots, String(me.ammo[gun.w] ?? gun.n));
}
export function reset() {
  face.stop();
  if (!E) return;
  clear(false);
  for (const k of ['top', 'hp', 'bag', 'edge', 'blind', 'cover']) E[k].hidden = true;
}
