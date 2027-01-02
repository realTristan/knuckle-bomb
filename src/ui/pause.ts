// The pause menu, the practice toys (all weapons, chaos, sparring bots) and the "picture stopped" overlay.
// Online the game does not stop while this is open.

import { lazy } from '../locker.ts';
import { WEAPONS } from '../core.ts';
import { G, menu } from './ctx.ts';
import { $, C, H, T, el } from './dom.ts';
import { netLook } from './online.ts';
import { UI } from './state.ts';

// online the match goes on behind this page: say what is happening to you (ui.ts, every frame)
export function goesOn() {
  const me = G.self();
  if (G.screen != 'pause' || !G.online || !me) {
    return;
  }
  const hp = Math.max(0, Math.ceil(me.hp)),
    line = $('.goeson');
  T(line, me.alive ? `The game goes on. Health ${hp}` : 'The game goes on. You are out');
  C(line, 'hurt', !me.alive || hp < 50);
}

// ---------- pause and the practice toys ----------
export function pause() {
  const prac = G.mode == 'practice',
    sec = $('[data-s=pause]');
  C(sec, 'prac', prac);
  netLook();
  // online nothing waits for me
  T($('.pmain h2'), G.online ? 'Menu' : 'Paused');
  H($('.goeson'), !G.online);
  // the locker stops the game loop, which the others in an online match would notice
  const lk = $('.pmain [data-act=locker]');
  lk.disabled = G.online;
  T(lk, G.online ? 'Locker: solo only' : 'Locker');
  $('.toys').hidden = !prac;
  $('.pmain [data-act=restart]').hidden = G.variants?.id != 'adventure';
  if (!prac) {
    return;
  }
  const grid = $('.gungrid'),
    chips = $('.chips');
  const shots = !grid.children.length && lazy($('.pause .scroll'));
  if (shots) {
    for (const k in WEAPONS) {
      const b = el('button', 'gun');
      b.dataset.snd = 'equip';
      b.dataset.k = k;
      b.append(shots.pic(`gun:${k}:0`, 116), el('span', '', WEAPONS[k].n));
      b.onclick = () => {
        arm(k);
        marks();
      };
      grid.append(b);
    }
  }
  marks();
  const list = chaosList();
  if (chips.children.length != list.length) {
    chips.replaceChildren(
      ...list.map(([k, n]) => {
        const b = el('button', 'btn white', n);
        b.dataset.snd = 'start';
        b.onclick = () => {
          G.setScreen(null);
          G.chaos.start(k);
        };
        return b;
      }),
    );
  }
  $('.chips').previousElementSibling.hidden = !list.length;
  $('#bots').checked = UI.botsOn;
}
function chaosList() {
  const l = G.chaos?.list || [];
  return Array.isArray(l)
    ? l.map((x) => (typeof x === 'string' ? [x, x] : [x.k, x.n]))
    : Object.entries(l as Record<string, { n?: string }>).map(([k, x]) => [k, x.n || k]);
}
function marks() {
  const p = G.self();
  for (const b of $('.gungrid').children) {
    b.setAttribute('aria-pressed', !!p && (p.w == b.dataset.k || p.power == b.dataset.k));
  }
}
function arm(k) {
  const p = G.self();
  if (!p) {
    return;
  }
  if (WEAPONS[k].power) {
    if (G.weapons?.give) {
      G.weapons.give(p, k);
    } else {
      p.power = k;
    }
    return;
  }
  if (!p.load.includes(k)) {
    p.load[Math.max(0, p.load.indexOf(p.w))] = k;
  }
  if (G.weapons?.select) {
    G.weapons.select(k);
  } else {
    p.w = k;
  }
}
export function sparring() {
  const bots = [...G.players.values()].filter((p) => p.bot && !p.dummy);
  if (UI.botsOn) {
    if (!bots.length) {
      G.bots?.fill?.(3);
    }
  } else {
    for (const b of bots) {
      G.bots?.remove?.(b.id);
    }
  }
}
export function lostPicture() {
  const c = G.gl.domElement;
  UI.overlay.innerHTML =
    '<section class="screen lost" role="alertdialog" aria-label="The picture stopped"><h2>The picture stopped</h2><button class="btn yel big">Reload</button></section>';
  $('button', UI.overlay).onclick = () => location.reload();
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (G.canPlay()) {
      G.setScreen('pause');
    }
    G.input?.unlock?.();
    UI.overlay.hidden = false;
    menu.inert = true;
    $('button', UI.overlay).focus({ preventScroll: true });
  });
  c.addEventListener('webglcontextrestored', () => {
    UI.overlay.hidden = true;
    menu.inert = false;
  });
}
