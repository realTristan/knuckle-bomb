// Key presses while playing. Esc and P pause. Browser shortcuts stay with the browser.
// Careful: typing in a text field must never move the monke.
import { G } from '../core.ts';
import { actionOf, boundTo } from '../keys.ts';
import { pause } from './pointerlock.ts';
import { S, down, tap } from './state.ts';
import { CTRL_OK, TAPS } from './tables.ts';
import { pickWeapon } from './weapons.ts';

// keys
const typing = (e) => {
  const t = e.target;
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};

/** The key listener of playing: remember held keys, turn fresh presses into actions. */
export function keydown(e) {
  if (!G.canPlay() || typing(e)) {
    return;
  }
  if (e.code == 'Escape' || e.code == 'KeyP') {
    e.preventDefault();
    if (e.repeat) {
      return;
    }
    e.stopImmediatePropagation(); // or the pause screen would see the same key and close again
    pause();
    return;
  }
  if (e.ctrlKey) {
    S.ctrlAt = performance.now();
  }
  // browser shortcuts stay browser shortcuts, but a finger resting on Ctrl must not save the page or drop a key
  if (e.metaKey || (e.ctrlKey && !CTRL_OK.test(e.code) && !actionOf(e.code))) {
    return;
  }
  if (/^F\d+$/.test(e.code)) {
    return;
  }
  e.preventDefault();
  if (e.repeat && !down[e.code] && actionOf(e.code)) {
    return;
  } // still held from the menu
  const fresh = !e.repeat && !down[e.code];
  down[e.code] = true;
  if (!fresh) {
    return;
  }
  press(e.code);
  // the find from a crate sits on 4, and on whatever digit nothing else was put
  const n = /^(?:Digit|Numpad)([4-9])$/.exec(e.code);
  if (n && !actionOf(e.code)) {
    pickWeapon(Number(n[1]) - 1);
  }
}

/** What one fresh key or mouse button means. */
export function press(code) {
  const a = actionOf(code);
  if (!a) {
    return;
  }
  if (TAPS[a]) {
    tap[TAPS[a]] = true;
  } else if (a == 'zoom') {
    // V keeps doing what it did. A button or a key you chose counts as a press too
    if (code == boundTo('zoom')) {
      tap.alt = true;
    }
    if (!code.startsWith('Mouse')) {
      tap.zoom = true;
    }
  } else if (a[0] == 'w') {
    pickWeapon(Number(a[1]) - 1);
  }
}
