// Runs once at start: puts the markup into the page, collects the HUD elements into E and wires the settings
// controls. E is what the HUD files write to.

import * as rewards from '../rewards.ts';
import * as comfort from '../comfort.ts';
import { G, hud, menu } from './ctx.ts';
import { HTML, HUD } from './markup.ts';
import { $, cap, el, ico } from './dom.ts';
import { POW, SLOT, fixedKeys } from './tables.ts';
import { applySet, choose, relabel, showPicks, showSet } from './settings.ts';
import { setup } from './screens.ts';
import { secret } from './secret.ts';
import { joinCode } from './online.ts';
import { UI } from './state.ts';
import { sparring } from './pause.ts';

export const E: Record<string, any> = {};
export function build() {
  menu.innerHTML = HTML;
  hud.innerHTML = HUD;
  for (const i of [
    'hi',
    'my',
    'hib',
    'myb',
    'lb',
    'banner',
    'toast',
    'clock',
    'chaos',
    'feed',
    'hint',
    'dead',
    'tips',
    'ride',
    'hpb',
    'hpn',
    'fub',
    'wn',
    'am',
    'res',
    'tab',
  ]) {
    E[i] = $('#' + i);
  }
  E.duel = $('.h-duel');
  E.tr = $('.h-tr');
  E.dclock = $('.dclock');
  E.dtime = $('.dclock b');
  E.count = $('#count');
  E.countS = $('#count span');
  E.countN = $('#count b');
  E.men = [...E.duel.querySelectorAll('.fighter')].map((d) => ({
    d,
    face: $('.face', d),
    n: $('.nm', d),
    rb: $('.nr i', d),
    pips: [...d.querySelectorAll('.pips i')],
    hp: $('.bar', d),
    bar: $('.bar i', d),
  }));
  E.lead = $('.lead');
  E.mine = $('.goal .mine');
  E.goal = $('.gn');
  E.goalBox = $('.goal');
  E.goalClock = $('.gc');
  E.bm = $('.h-bm');
  E.clockT = $('#clock b');
  E.chaosN = $('#chaos span');
  E.chaosT = $('#chaos b');
  E.room = $('#roomtag');
  E.roomT = $('#roomtag b');
  E.hintK = $('#hint kbd');
  E.hintT = $('#hint b');
  E.dt = $('.dt');
  E.dk = $('.dk');
  E.dn = $('.dn');
  E.ds = $('.ds');
  E.hard = $('#hud .hcmark');
  E.hpBox = $('.h-bl');
  E.br = $('.h-br');
  E.ab = $('.h-ab');
  E.rows = [0, 1, 2, 3, 4].map(() => {
    const li = el('li'),
      r = el('b', 'rk'),
      n = el('span', 'nm'),
      c = el('span', 'cr'),
      s = el('b', 'sc');
    c.innerHTML = ico('crown');
    li.append(r, n, c, s);
    E.lb.append(li);
    return { li, r, n, c, s };
  });
  E.slots = [...SLOT, POW].map((i) => {
    const d = el('div', i < POW ? 'sl' : 'sl pow'),
      k = el('b', '', i < POW ? i + 1 : 'Q');
    const p = document.createElement('canvas');
    p.width = 116;
    p.height = 95;
    p.className = 'pic';
    const m = el('i', 'meter');
    if (i == POW) {
      d.append(m);
    }
    d.append(p, k);
    if (i == POW) {
      const b = el('span', 'mb');
      b.innerHTML = rewards.icon('streak');
      d.append(b);
    }
    $('.h-bm').append(d);
    return { d, p, m, k };
  });
  comfort.keysPage({ box: $('.settings .keys'), reset: $('.cfk-reset'), cap, fixed: fixedKeys, changed: relabel });
  E.tipEl = Object.fromEntries([...E.tips.children].map((e) => [e.dataset.tip, e]));
  for (const i of menu.querySelectorAll('input[data-set]')) {
    i.addEventListener('input', () => {
      const k = i.dataset.set;
      G.save.data.set[k] = i.type == 'checkbox' ? i.checked : +i.value;
      showSet(i);
      applySet(k);
      if (k == 'autofire') {
        comfort.draw();
      }
    });
    i.addEventListener('change', () => G.save.write());
  }
  for (const b of menu.querySelectorAll('[data-pick]')) {
    b.addEventListener('click', () => {
      choose(b.dataset.pick, b.dataset.v);
      showPicks();
      if (b.dataset.pick == 'bots') {
        G.net?.setLevel?.();
      }
      if (b.dataset.pick == 'size') {
        G.net?.setSize?.();
        setup();
      }
    });
  }
  $('.secret').addEventListener('submit', (e) => {
    e.preventDefault();
    secret(e.target);
  });
  for (const f of menu.querySelectorAll('.codes')) {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      joinCode($('input', f));
    });
  }
  for (const i of menu.querySelectorAll('.codes input')) {
    i.addEventListener('input', (e) => {
      // a pasted link works too
      const raw = e.target.value,
        v = (/room=([a-z]{5})/i.exec(raw)?.[1] || raw)
          .toUpperCase()
          .replace(/[^A-Z]/g, '')
          .slice(0, 5);
      if (v != e.target.value) {
        e.target.value = v;
      }
    });
  }
  $('#bots').addEventListener('change', (e) => {
    UI.botsOn = e.target.checked;
    sparring();
  });
}
