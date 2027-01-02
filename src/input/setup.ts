// Once at start: creates G.input (InputState in types/body.ts) and registers every listener (keys, mouse, wheel, blur,
// pointer lock, pad plugged in, screen changes). Nothing else adds listeners for playing.
// Careful: closing a menu with Esc makes the browser refuse the mouse lock for about a second, hence the retry.
import type { Game } from '../types/game.ts';
import type { InputState } from '../types/body.ts';
import { G } from '../core.ts';
import { keyOf } from '../keys.ts';
import { S, clear, pad, tap, down } from './state.ts';
import { lock, unlock, cursor, pause, lockChange, lockFailed } from './pointerlock.ts';
import { rumble } from './gamepad.ts';
import { HITS } from './tables.ts';
import { keydown } from './keyboard.ts';
import { mousedown, button, mousemove, onWheel } from './mouse.ts';
import { showTouch } from './touch-buttons.ts';
import { buildTouch } from './touch-build.ts';

/** Called once by main.ts. Creates G.input. */
export function init(_g: Game) {
  S.canvas = document.getElementById('gl');
  const I: InputState = (G.input = {
    fwd: 0,
    strafe: 0,
    jet: false,
    lookX: 0,
    lookY: 0,
    locked: false,
    score: false,
    pad: false,
    assist: 0,
    touch: matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches,
    keyOf,
    lock,
    unlock,
    cursor,
    free: false,
    rumble,
    clear,
    unzoom: () => {
      S.zoomed = false;
    },
    stick: pad,
    peek: () => {
      S.peek = !S.peek;
    },
  });
  for (const k of HITS) {
    I[k] = I[k + 'Hit'] = tap[k] = false;
  }

  addEventListener('keydown', keydown);
  // the words on the screen follow what was used last
  const unpad = (e) => {
    if (e.isTrusted && (e.type != 'mousemove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 3)) {
      I.pad = false;
    }
  };
  for (const t of ['keydown', 'mousedown', 'mousemove', 'touchstart']) {
    addEventListener(t, unpad, { capture: true, passive: true });
  }
  addEventListener('keyup', (e) => {
    down[e.code] = false;
    // while Cmd is held macOS never reports other keys going up
    if (e.code == 'MetaLeft' || e.code == 'MetaRight') {
      clear();
    }
  });
  addEventListener('mousedown', mousedown);
  addEventListener('mouseup', (e) => {
    button(e.button, false);
    if (e.button > 2 && G.canPlay()) {
      e.preventDefault();
    } // side buttons go back a page
  });
  addEventListener('mousemove', mousemove);
  document.addEventListener('mouseleave', () => {
    S.edgeX = S.edgeY = 0;
  });
  addEventListener('contextmenu', (e) => {
    if (G.canPlay() || e.target == S.canvas) {
      e.preventDefault();
    }
  });
  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('blur', pause);
  // Ctrl and W close the tab and no page can stop that, but it can ask first
  addEventListener('beforeunload', (e) => {
    if (G.canPlay() && performance.now() - S.ctrlAt < 1500) {
      e.preventDefault();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
    }
  });
  addEventListener(
    'keydown',
    (e) => {
      if (e.code == 'Escape') {
        S.escAt = performance.now();
      }
    },
    true,
  );
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', () => lockFailed());
  // a second one that connects later does not take the game away from the first
  addEventListener('gamepadconnected', (e) => {
    if (pad.i < 0) {
      pad.i = e.gamepad.index;
    }
  });
  addEventListener('gamepaddisconnected', (e) => {
    if (e.gamepad.index != pad.i) {
      return;
    }
    pad.i = -1;
    pad.x = pad.y = pad.lx = pad.ly = 0;
    pad.was.fill(false);
    if (pad.on) {
      pause();
    }
    pad.on = I.pad = false;
  });

  G.on('screen', (d) => {
    clear();
    if (d.s) {
      I.free = false;
    }
    if (d.s || G.mode == 'menu') {
      unlock();
    } else {
      (document.activeElement as HTMLElement)?.blur?.(); // or Space would press the button that started the game again
      if (S.everLocked) {
        S.refused = false;
      }
      // the browser counts the Esc that closed the menu as letting go of the mouse, so ask when that is over
      if (performance.now() - S.escAt < 400) {
        clearTimeout(S.retry);
        S.retry = setTimeout(() => {
          if (G.canPlay()) {
            lock();
          }
        }, 1350);
      } else if (navigator.userActivation?.isActive !== false) {
        lock();
      }
    }
    showTouch();
  });
  if (I.touch) {
    buildTouch();
  }
}
