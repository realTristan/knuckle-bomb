// Mouse buttons, movement and the wheel (a wheel notch or one trackpad swipe = one weapon).
import { G, clamp } from '../core.ts';
import { down, S } from './state.ts';
import { press } from './keyboard.ts';
import { lock } from './pointerlock.ts';
import { cycle } from './weapons.ts';

// mouse
export function button(b, on) {
  if (b < 0 || b > 4) {
    return;
  }
  const code = 'Mouse' + b;
  down[code] = on;
  if (on) {
    press(code);
  }
}

/** The first click grabs the mouse, later ones press. */
export function mousedown(e) {
  if (!G.canPlay() || G.input.touch || e.target.closest?.('button, a, input, select, textarea')) {
    return;
  }
  e.preventDefault(); // no text selection, no middle click scroll
  if (G.input.free) {
    return;
  }
  if (!G.input.locked && !S.refused) {
    const first = S.fails == 0;
    lock();
    if (first) {
      return;
    } // the click that grabs the mouse does not shoot
  } else if (S.refused && S.everLocked) {
    S.refused = false; // it worked before, so it was only the pause after Esc
    S.fails = 1;
    lock();
  }
  button(e.button, true);
}

/** Collect movement for the next frame. */
export function mousemove(e) {
  if (!G.canPlay() || G.input.touch || G.input.free) {
    return;
  }
  // a release outside the window never arrives
  for (let b = 0; b < 5; b++) {
    if (down[BUTTONS[b][0]] && !(e.buttons & BUTTONS[b][1])) {
      down[BUTTONS[b][0]] = false;
    }
  }
  const x = e.movementX || 0,
    y = e.movementY || 0;
  if (Math.abs(x) < 600 && Math.abs(y) < 600) {
    S.mx += x;
    S.my += y;
  } // some browsers report wild jumps
  if (!G.input.locked) {
    S.edgeX = edge(e.clientX / innerWidth);
    S.edgeY = edge(e.clientY / innerHeight);
  }
}

const BUTTONS: [code: string, bit: number][] = [
  ['Mouse0', 1],
  ['Mouse1', 4],
  ['Mouse2', 2],
  ['Mouse3', 8],
  ['Mouse4', 16],
];

function edge(k: number) {
  if (k < 0.22) {
    return clamp((k - 0.22) / 0.2, -1, 0);
  }
  return k > 0.78 ? clamp((k - 0.78) / 0.2, 0, 1) : 0;
}

/** Wheel or trackpad swipe: one weapon on. */
export function onWheel(e) {
  if (!G.canPlay()) {
    return;
  }
  e.preventDefault();
  if ((e.ctrlKey && !down.ControlLeft && !down.ControlRight) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    return;
  } // a pinch, or sideways
  const t = performance.now(),
    y = e.deltaMode ? e.deltaY * 40 : e.deltaY,
    quiet = t - S.wheelSeen,
    pad = G.save.data.set.pad;
  // a wheel sends the same big step again and again, two fingers send a long stream that fades out
  const notch =
    pad == 'mouse' ||
    (pad != 'trackpad' &&
      (e.deltaMode > 0 || (Math.abs(y) >= 50 && (quiet > 90 || Math.abs(y) == Math.abs(S.wheelWas)))));
  S.wheelSeen = t;
  S.wheelWas = y;
  if (quiet > 250 || S.wheel * y < 0) {
    S.wheel = 0;
  }
  // one swipe is one weapon, a long one goes on slowly
  if (!notch && t - S.wheelAt < (quiet < 120 ? 650 : 250)) {
    S.wheel = 0;
    return;
  }
  S.wheel += y;
  if (Math.abs(S.wheel) < (notch ? 40 : 90) || t - S.wheelAt < 110) {
    return;
  }
  S.wheelAt = t;
  cycle(Math.sign(S.wheel));
  S.wheel = 0;
}
