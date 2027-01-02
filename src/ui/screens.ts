// Moving between menu pages: which mode and with whom, the home panel, what Back or Esc does, leaving a lobby, and
// starting a game. G.setScreen (main.ts) changes the page; onScreen (ui/onscreen.ts) then shows it.

import * as options from '../options.ts';
import * as pop from '../pop.ts';
import * as rewards from '../rewards.ts';
import * as road from '../road.ts';
import { fits } from '../variants/list.ts';
import { chip as trophyChip } from '../trophyui.ts';
import { G, menu } from './ctx.ts';
import { UI } from './state.ts';
import { MODES, RANKED, tag } from './tables.ts';
import { $, C, H, T } from './dom.ts';
import { hero } from './behind.ts';
import { mapName } from './lobby.ts';
import { drawOpts } from './options.ts';
import { choose, keysOpen } from './settings.ts';
import { sparring } from './pause.ts';
import { net } from './online.ts';

// the other kinds of a match, see src/variants.ts
export const kind = () => (now() == 'match' && options.KINDS[G.save.data.set.kind] ? G.save.data.set.kind : '');
export const lobby = () => ['join', 'duel', 'horror', 'zombie'].includes(UI.cur);
// the screen of the kind of room I asked for last
// the bar on top of the menu pages, and the page for picking a mode
export const barOn = (s) => G.mode == 'menu' && ['home', 'locker', 'road', 'rank', 'settings'].includes(s);
export let pickMode = false;
export const now = () => G.save.data.set.mode;
const whoList = () => (kind() ? ['bots', 'friends'] : MODES[now()][2]);
export const withWho = () => {
  const l = whoList(),
    w = G.save.data.set.who;
  return l.includes(w) ? w : l[0] || '';
};
export function picking(on) {
  if (on != pickMode) {
    UI.openedAt = performance.now();
  }
  pickMode = on;
  C($('.home'), 'picking', on);
  H($('.tiles'), !on);
  if (UI.keys) {
    $(on ? '.tiles [aria-pressed=true]' : '.home .btn.yel.big').focus({ preventScroll: true });
  }
}
// the panel on the right of the home page
export function setup() {
  if (hero) {
    hero.w = 0;
  }
  const m = now(),
    w = withWho(),
    kd = kind(),
    l = whoList(),
    n = kd ? options.KINDS[kd].name : MODES[m][0],
    side = $('.home .side'),
    img = $('.now img');
  const src = `art/${kd || m}.webp`;
  if (img.getAttribute('src') != src) {
    img.src = src;
  }
  const about = kd ? options.KINDS[kd].text : MODES[m][1];
  T($('.now b'), n);
  T($('.now small'), about);
  $('.now').dataset.tip = about;
  T($('.now em'), modeTag(kd, m));
  C($('.now em'), 'no', kd ? !options.KINDS[kd].ranked : !RANKED.includes(m));
  for (const b of menu.querySelectorAll('.tiles .mode')) {
    b.setAttribute('aria-pressed', b.dataset.mode == m && (b.dataset.kind || '') == kd);
  }
  H($('.with', side), !l.length);
  for (const b of side.querySelectorAll('[data-who]')) {
    H(b, !l.includes(b.dataset.who));
    b.setAttribute('aria-pressed', b.dataset.who == w);
  }
  const lvl = $('[data-pick=bots]', side).closest('.seg');
  H(lvl, w != 'bots');
  T(lvl.firstElementChild, m == 'zombie' ? 'Difficulty' : 'Bots'); // it sets how tough the zombies are
  const map = $('.mapb', side);
  H(map, w != 'bots');
  const id = G.maps?.[m] || '';
  mapName(
    map,
    m != 'match' || fits(kd, id) ? id : '',
    true,
    (m == 'match' && !options.KINDS[kd]?.rounds) || m == 'horror' ? G.save.data.set.size : 'l',
  );
  drawOpts();
  trophyChip($('.zh-chip', side), !kd && (m == 'zombie' || m == 'horror') ? m : '');
  H($('.codes', side), w != 'friends');
  const go = $('[data-act=go]');
  T(go, w == 'friends' ? 'Host a lobby' : 'Play');
  C(go, 'long', w == 'friends');
  C(go, 'shut', G.noNet && w && w != 'bots');
}
export const roomScreen = () => (['duel', 'horror', 'zombie'].includes(G.net?.last) ? G.net.last : 'join');
export function back() {
  if (UI.cur == 'den') {
    return G.den.back();
  } // decorating, see js/hideout
  if (lobby()) {
    const r = G.net?.room;
    if (!r?.host || r.random || r.people.length < 2) {
      return leaveLobby();
    }
    return void pop
      .sure($(`[data-s=${UI.cur}] [data-act=back]`, menu), {
        title: 'Leave the lobby?',
        text: 'Your friends are in it.',
        yes: 'Leave',
        no: 'Stay',
        bad: true,
      })
      .then((yes) => {
        if (yes && lobby()) {
          leaveLobby();
        }
      });
  }
  if (UI.cur == 'home') {
    return picking(false);
  }
  // one step at a time: out of the keys page first
  if (UI.cur == 'settings' && !$('.settings .cfk').hidden) {
    return keysOpen(false);
  }
  // Esc on the prestige show is the same as Done
  if (UI.cur == 'prestige') {
    return G.setScreen('rank');
  }
  // with the bar on top, back is always home
  if (barOn(UI.cur)) {
    return G.setScreen('home');
  }
  if (UI.cur == 'unlocked') {
    return rewards.on();
  }
  if (UI.cur == 'road') {
    return rewards.back();
  }
  if (UI.cur == 'rank') {
    return G.setScreen(UI.rankFrom);
  }
  G.setScreen(screenBefore());
}
function leaveLobby() {
  leaveNet();
  return G.mode != 'menu' ? G.leave() : G.setScreen('home');
}
export const play = (mode) => {
  if (mode != 'practice') {
    return G.maps.go(mode);
  }
  G.start(mode);
  sparring();
};
export function quick(kind = 'match') {
  net(() => G.net.quick(kind));
}
// the bananas I can spend, on top of every menu page
export function bunch() {
  const n = road.wallet(),
    t = n < 1e5 ? n.toLocaleString('en-US') : Math.floor(n / 1000).toLocaleString('en-US') + 'K';
  T($('.bunch b'), t);
  $('.bunch').setAttribute('aria-label', n + ' bananas');
}
export function leaveNet() {
  UI.made = UI.asking = false;
  UI.note = '';
  try {
    G.net?.leave?.();
  } catch (e) {
    console.warn(e);
  }
}

// the first time: what are you playing with? Then on to what you pressed
let then = null;
export function ask(f) {
  if (G.save.data.set.pad || G.input?.touch || G.input?.pad) {
    return f();
  }
  then = f;
  G.setScreen('pad');
}
export function padIs(v) {
  choose('pad', v);
  const f = then || (() => G.setScreen('home'));
  then = null;
  f();
}

// the small sticker on the picked mode
function modeTag(kd, m) {
  if (kd) {
    return options.KINDS[kd].ranked ? 'Ranked' : 'Not ranked';
  }
  return m == 'zombie' && G.save.data.set.hardcore ? 'Hardcore' : tag(m);
}

// where Esc leads from a screen without a rule of its own
function screenBefore() {
  if (UI.cur == 'locker' || UI.cur == 'settings') {
    return UI.from;
  }
  return UI.cur == 'pause' ? null : 'home';
}
