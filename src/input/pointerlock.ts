// Holding the mouse (pointer lock). Losing it opens the pause screen. If the browser refuses for good (some trackpads,
// embedded pages) the view is steered by where the pointer is near the edges (edgeX, edgeY).
import { G } from '../core.ts';
import { clear, S } from './state.ts';

/** Open the pause screen if a match is being played. */
export function pause() {
  clear();
  if (G.canPlay()) {
    G.setScreen('pause');
  }
}

// pointer lock
export function lock() {
  if (G.input.touch || G.input.locked || G.input.free || S.refused || S.trying) {
    return;
  }
  if (!S.canvas.requestPointerLock) {
    S.refused = true;
    return;
  }
  clearTimeout(S.retry);
  S.trying = true;
  try {
    S.canvas.requestPointerLock()?.catch?.(lockFailed);
  } catch (e) {
    lockFailed(e);
  }
}

/** Give the mouse back to the browser, on purpose (no pause). */
export function unlock() {
  clearTimeout(S.retry);
  if (document.pointerLockElement) {
    S.leaving = true;
    document.exitPointerLock();
  }
}

// something in the game that wants the arrow of the mouse for a while, as the shop in Zombies does
/** Something in the game wants the mouse arrow for a while (the shop in Zombies): true frees it, false takes it back. */
export function cursor(on) {
  const I = G.input;
  if (I.free == on) {
    return;
  }
  I.free = on;
  clear();
  S.canvas.style.cursor = !on && S.refused ? 'none' : '';
  if (on) {
    unlock();
  } else if (G.canPlay()) {
    lock();
  }
}

/** The browser refused the lock: try once more or steer without it. */
export function lockFailed(e?) {
  if (!S.trying) {
    return;
  } // the promise and the event both report the same failure
  S.trying = false;
  S.fails++;
  const never = e?.name == 'NotSupportedError' || e?.name == 'SecurityError';
  if (S.fails > 3 || (!S.everLocked && (never || S.fails > 1))) {
    S.refused = true;
  }
  // browsers refuse for about a second after Esc, so ask once more
  else {
    S.retry = setTimeout(() => {
      if (G.canPlay()) {
        lock();
      }
    }, 1350);
  }
  S.canvas.style.cursor = S.refused && !G.input.free ? 'none' : '';
}

/** The lock came or went; losing it unasked opens the pause screen. */
export function lockChange() {
  S.trying = false;
  const on = document.pointerLockElement == S.canvas,
    was = G.input.locked;
  const ours = S.leaving;
  S.leaving = false;
  G.input.locked = on;
  if (on) {
    S.everLocked = true;
    S.lockedAt = performance.now();
    S.refused = false;
    S.fails = 0;
    S.canvas.style.cursor = '';
    if (!G.canPlay() || G.input.free) {
      unlock();
    }
  } else if (was && ours) {
    if (G.canPlay()) {
      lock();
    } // back in the game before the browser had let go
  } else if (was && !G.input.free && performance.now() - S.lockedAt > 350) {
    pause();
  } // lost at once: the browser took it back, nobody asked for the menu
}
