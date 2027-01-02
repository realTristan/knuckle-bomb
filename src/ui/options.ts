// Match settings (the dials button next to Play): rules, weather, goal, match code. Outside a room they are my own
// (save.set), in a room the host's (room.opts); guests and public rooms see them fixed.

import * as options from '../options.ts';
import * as fights from '../fights.ts';
import * as matchcode from '../matchcode.ts';
import { SKY_NAMES, SKY_ICONS, nextSky } from '../weather.list.ts';
import { lobby, now, setup, withWho } from './screens.ts';
import { G, menu } from './ctx.ts';
import { $, C, H, el } from './dom.ts';
import { UI } from './state.ts';
import { MODES } from './tables.ts';
import { choose } from './settings.ts';

// ---------- match settings: one button next to Play, in the same panel. The cross, Done and Esc all just go back ----------
export let optOpen = false;
let optKey = '';
const optNow = () => {
  const r = lobby() && G.net?.room,
    mode = r ? roomMode(r) : now(),
    pub = r ? r.random : withWho() == 'online';
  return {
    box: r ? $('#room .side') : $('.home .side'),
    mode,
    fixed: pub || (!!r && !r.host),
    pub,
    o: r ? r.opts : ownOpts(pub, mode),
  };
};
export function optSheet(open) {
  if (open == optOpen) {
    return;
  }
  const { box } = optNow();
  optOpen = open;
  optKey = '';
  UI.openedAt = performance.now();
  drawOpts();
  if (open) {
    $('.opts [data-o=done]', box)?.focus({ preventScroll: true });
  } else if (UI.keys) {
    $('.optb', box)?.focus({ preventScroll: true });
  }
}
export function setOpt(k, v) {
  if (optNow().fixed) {
    return;
  }
  G.save.data.set[k] = v;
  G.save.write();
  G.net?.setOpts?.({ [k]: v });
  drawOpts();
  if (k == 'hardcore' && UI.cur == 'home') {
    setup();
  }
}
// a match code brings its mode and its rules. In a lobby the mode is the room's own
function useCode({ mode, o }) {
  const now = optNow(),
    room = lobby() && G.net?.room,
    plain = Object.hasOwn(MODES, mode);
  // a kind of normal match is a rule of it, not a mode of its own
  if (!plain) {
    o = { ...o, kind: mode };
    mode = 'match';
  }
  if (now.fixed || (room && mode != now.mode)) {
    return false;
  }
  if (!room) {
    choose('mode', mode);
  }
  Object.assign(G.save.data.set, o);
  G.save.write();
  G.net?.setOpts?.(o);
  if (room) {
    drawOpts();
  } else {
    setup();
    optKey = '';
    drawOpts();
  }
  return true;
}
export function drawOpts() {
  const { box, mode, fixed, pub, o } = optNow(),
    any = options.has(mode);
  if (!any && optOpen) {
    optOpen = false;
  }
  for (const s of menu.querySelectorAll('.side')) {
    const on = optOpen && s == box;
    C(s, 'setting', on);
    H($('.opts', s), !on);
  }
  H($('.optb', box), !any || (lobby() && !!G.net?.room?.random));
  const key = optOpen ? JSON.stringify([mode, fixed, pub, o]) : '';
  if (key == optKey) {
    return;
  }
  optKey = key;
  if (!optOpen) {
    return;
  }
  const host = $('.opts', box),
    at = host.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.o : '',
    top = el('header'),
    done = el('button', 'btn yel big', 'Done'),
    rows = el('div', 'rows'),
    // a switch pressed down the list must not send you back to its top
    scrolled = $('.rows', host)?.scrollTop || 0;
  done.type = 'button';
  done.dataset.act = 'noopts';
  done.dataset.snd = 'back';
  done.dataset.o = 'done';
  top.append(el('h3', '', 'Match settings'));
  for (const [k, [name, modes, line]] of Object.entries(options.SWITCHES)) {
    if (modes.includes(mode) && (!o.kind || options.KINDS[o.kind].has.includes(k))) {
      const l = el('label', 'slide tog'),
        i = el('input');
      i.type = 'checkbox';
      i.setAttribute('role', 'switch');
      i.checked = o[k];
      i.disabled = fixed;
      i.dataset.o = k;
      i.onchange = () => setOpt(k, i.checked);
      if (line) {
        l.dataset.tip = line;
      }
      l.append(el('span', '', name), i);
      rows.append(l);
    }
  }
  if (mode == 'match' && !o.kind) {
    const s = el('div', 'seg goals'),
      d = el('div');
    for (const n of options.GOALS) {
      const b = el('button', '', n);
      b.type = 'button';
      b.dataset.act = 'goal';
      b.dataset.v = n;
      b.dataset.o = 'g' + n;
      b.dataset.snd = 'press';
      b.disabled = fixed;
      b.setAttribute('aria-pressed', n == o.goal);
      d.append(b);
    }
    d.setAttribute('role', 'group');
    d.setAttribute('aria-label', 'Bananas to win');
    s.append(el('span', '', 'First to'), d);
    rows.append(s);
  }
  // the weather: one button that steps to the next. Every mode has it
  {
    const w = el('div', 'wx-row'),
      b = el('button', 'btn wx-btn'),
      k = o.sky || 'mix';
    b.type = 'button';
    b.dataset.o = 'sky';
    b.dataset.snd = 'press';
    b.disabled = fixed;
    b.setAttribute('aria-label', 'Weather: ' + SKY_NAMES[k]);
    if (!fixed) {
      b.dataset.tip = 'Press for the next one';
    }
    b.innerHTML = SKY_ICONS[k];
    b.append(el('span', '', SKY_NAMES[k]));
    b.onclick = () => setOpt('sky', nextSky(k, lobby() && G.net?.room ? G.net.room.map : G.maps[mode], mode));
    w.append(el('span', '', 'Weather'), b);
    rows.append(w);
  }
  if ((mode == 'duel' && !pub) || options.KINDS[o.kind]?.rounds) {
    rows.prepend(fights.ruleRow(o.rule, fixed, (v) => setOpt('rule', v)));
  }
  rows.append(matchcode.field(mode, o, fixed, useCode));
  if (fixed) {
    rows.append(el('p', '', pub ? 'Same for everyone online' : 'The host picks these'));
  }
  host.replaceChildren(top, rows, done);
  rows.scrollTop = scrolled;
  if (at) {
    $(`[data-o=${at}]`, host)?.focus({ preventScroll: true });
  }
}

// the mode of the room I am in
function roomMode(r) {
  if (r.zombie) {
    return 'zombie';
  }
  if (r.horror) {
    return 'horror';
  }
  return r.duel || r.cup ? 'duel' : 'match';
}

// outside a room: online everybody gets the same, else what I chose for this mode
function ownOpts(pub, mode) {
  return pub ? { ...options.FULL, ups: mode != 'duel' } : options.forMode(G.save.data.set, mode);
}
