// A pad with the standard layout: sticks and buttons in the game, and in menus it presses keys for you.
// rumble() is how others shake the pad (G.input.rumble).
import { G, clamp } from '../core.ts';
import { pad, S, tap } from './state.ts';
import { cycle } from './weapons.ts';
import { letters } from '../ui/padkeys.ts';
import { pause } from './pointerlock.ts';

// gamepad, standard layout
const PADTAP = {
  0: 'jump',
  1: 'slide',
  2: 'use',
  4: 'fling',
  5: 'power',
  6: 'alt',
  7: 'fire',
  10: 'slide',
  11: 'emote',
  12: 'emote',
};

const dead = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);

// the d-pad button the left stick stands for right now, 0 when it rests
function stickButton() {
  if (Math.abs(pad.x) > 0.6) {
    return pad.x > 0 ? 15 : 14;
  }
  if (Math.abs(pad.y) > 0.6) {
    return pad.y > 0 ? 12 : 13;
  }
  return 0;
}

/** Every frame: read the pad, press buttons for the game or for the menu. */
export function pollPad(play) {
  if (pad.i < 0) {
    return;
  }
  // until the first pad has done something, the one that is pressed is the one in the hand (a phantom, a spare)
  if (!pad.on) {
    const other = [...(navigator.getGamepads?.() || [])].find((q) => q?.buttons.some((b) => b.pressed));
    if (other) {
      pad.i = other.index;
    }
  }
  const g = navigator.getGamepads?.()[pad.i];
  if (!g) {
    return;
  }
  pad.x = dead(g.axes[0] || 0);
  pad.y = -dead(g.axes[1] || 0);
  pad.lx = dead(g.axes[2] || 0);
  pad.ly = dead(g.axes[3] || 0);
  let any: number | boolean = pad.x || pad.y || pad.lx || pad.ly;
  for (let i = 0; i < g.buttons.length; i++) {
    const on = g.buttons[i].pressed || g.buttons[i].value > 0.4,
      hit = on && !pad.was[i];
    pad.was[i] = on;
    any ||= on;
    if (hit) {
      pad.on = G.input.pad = true;
      G.local('padkey', { i });
    }
    if (!on && i == 0 && S.held0) {
      key(S.held0, 'keyup', 'Enter');
      S.held0 = null;
    }
    // the play of the match: A, B or Start goes on
    if (hit && G.replay?.on && (i == 0 || i == 1 || i == 9)) {
      G.replay.skip?.();
      continue;
    }
    if (hit && i == 9 && G.screen == 'pause') {
      G.setScreen(null);
      return;
    }
    if (hit && !play && G.screen) {
      padMenu(i);
      continue;
    }
    if (!hit || !play) {
      continue;
    }
    if (G.zombies?.shopPad?.(i)) {
      continue;
    }
    if (PADTAP[i]) {
      tap[PADTAP[i]] = true;
    }
    if (i == 2) {
      tap.reload = true;
    }
    if (i == 3 || i == 15) {
      cycle(1);
    }
    if (i == 14) {
      cycle(-1);
    }
    if (i == 9) {
      pause();
      play = false;
    }
  }
  // where the sticks fly a camera, only the d-pad picks buttons
  if (!play && G.screen && G.screen != 'photo' && G.screen != 'den') {
    const push = stickButton();
    if (push && push != pad.push) {
      padMenu(push);
    }
    pad.push = push;
  }
  if (any) {
    pad.on = G.input.pad = true;
  }
}

// menus listen to keys, so a pad presses those
const PADKEY = { 1: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };

function padMenu(i) {
  const e = (document.activeElement || document.body) as any,
    none = e == document.body;
  // a button that is held, like Fire in the locker, stays down as long as A does
  if (i == 0 && e.dataset.hold) {
    S.held0 = e;
    key(e, 'keydown', 'Enter');
    return;
  }
  // a pad cannot type: A on a room code or the name brings up letters
  if (i == 0 && !none && e.matches('input[type=text],input:not([type])')) {
    return letters(e);
  }
  if (i == 0 && !none) {
    return e.click();
  }
  const code = i == 0 ? 'ArrowDown' : PADKEY[i];
  if (!code) {
    return;
  }
  // a slider does not move for a made up key
  if (e.type == 'range' && (i == 14 || i == 15)) {
    if (i == 15) {
      e.stepUp();
    } else {
      e.stepDown();
    }
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  key(e, 'keydown', code);
  // let go at once, or whoever listens for a held key keeps it for ever
  key(e, 'keyup', code);
}

const key = (e, type, code) =>
  e.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));

/** Shake the pad, if one is in use. strength 0..1, time in ms. */
export function rumble(v = 0.5, ms = 120) {
  if (!pad.on || pad.i < 0) {
    return;
  }
  const a = navigator.getGamepads?.()[pad.i]?.vibrationActuator,
    k = clamp(v, 0, 1);
  a?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.6 })?.catch?.(() => {});
}
