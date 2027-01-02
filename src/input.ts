// Keyboard, mouse, gamepad and touch. Fills G.input once per frame.
// lookX and lookY are radians for this frame, already scaled by the settings. + = right, + = up.
import { clamp } from './core.ts';
import { clipOf } from './upgrades.ts';
import { actionOf, boundTo, held, keyOf } from './keys.ts';
import { SHAPE } from './icons.ts';
import type { InputState } from './types/body.ts';

const BASE = 0.0022; // radians per pixel at sensitivity 1
const HITS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];
// what a press counts as for one frame, by action (js/keys.js says which key does which)
const TAPS = {
  jump: 'jump',
  slide: 'slide',
  fire: 'fire',
  fling: 'fling',
  use: 'use',
  power: 'power',
  reload: 'reload',
  emote: 'emote',
};
const CTRL_OK = /^(Key[ADSEQFGJV]|Enter|Space|Shift|Digit|Arrow|Tab)/;
const down: Record<string, any> = {}; // e.code or Mouse0 to Mouse4 -> held
let zoomed = false; // V on a trackpad and the touch button switch it on and off
const tap: Record<string, any> = {}; // pressed since the last frame
const pad = { x: 0, y: 0, lx: 0, ly: 0, was: [] as boolean[], on: false, i: -1, push: 0 };
let held0 = null,
  peek = false; // what pad A holds down in a menu, and the scores a finger opened
const touch = {
  x: 0,
  y: 0,
  el: null,
  jump: false,
  slide: false,
  fire: false,
  alt: false,
  use: false,
  free: null,
  fireEl: null as HTMLElement,
};
let mx = 0,
  my = 0; // mouse pixels since the last frame
let edgeX = 0,
  edgeY = 0; // steering by mouse position when the lock is refused
let refused = false,
  everLocked = false,
  fails = 0,
  trying = false,
  leaving = false,
  retry = 0,
  escAt = -1e4,
  lockedAt = -1e4;
const LEVEL = { off: 0, low: 0.4, medium: 0.7, high: 1 };
let device = 'mouse'; // what turned the view last: mouse, keys, pad or touch
let zoomW = '';
let keyX = 0,
  keyY = 0; // turning speed of the arrow keys, they speed up softly
let wheel = 0,
  wheelAt = 0,
  wheelSeen = 0,
  wheelWas = 0,
  ctrlAt = -9e9,
  G,
  canvas;

export function init(g) {
  G = g;
  canvas = document.getElementById('gl');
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
      zoomed = false;
    },
    stick: pad,
    peek: () => {
      peek = !peek;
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
    edgeX = edgeY = 0;
  });
  addEventListener('contextmenu', (e) => {
    if (G.canPlay() || e.target == canvas) {
      e.preventDefault();
    }
  });
  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('blur', pause);
  // Ctrl and W close the tab and no page can stop that, but it can ask first
  addEventListener('beforeunload', (e) => {
    if (G.canPlay() && performance.now() - ctrlAt < 1500) {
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
        escAt = performance.now();
      }
    },
    true,
  );
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', () => lockFailed());
  addEventListener('gamepadconnected', (e) => {
    pad.i = e.gamepad.index;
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
      if (everLocked) {
        refused = false;
      }
      // the browser counts the Esc that closed the menu as letting go of the mouse, so ask when that is over
      if (performance.now() - escAt < 400) {
        clearTimeout(retry);
        retry = setTimeout(() => {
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

// aim help when the setting says auto: none with a real mouse, most with fingers
function autoAssist(pointer: boolean) {
  if (pointer) {
    return 0;
  }
  return device == 'touch' ? LEVEL.high : LEVEL.medium;
}

// turning speed of the arrow keys after `raw` more seconds: softly up to `to`, quickly back to zero
function keySpeed(v: number, to: number, raw: number) {
  if (to) {
    return v + (to - v) * (1 - Math.exp(-raw / (v * to < 0 ? 0.04 : 0.2)));
  }
  return Math.abs(v) < 0.02 ? 0 : v * Math.exp(-raw / 0.035);
}

export function update(G, dt) {
  const I = G.input,
    play = G.canPlay(),
    raw = G.raw || dt;
  pollPad(play);
  if (!play) {
    clear();
    I.fwd = I.strafe = I.lookX = I.lookY = 0;
    I.jet = I.score = false;
    for (const k of HITS) {
      I[k] = I[k + 'Hit'] = false;
    }
    return;
  }
  if (touch.el) {
    touchLook();
  }
  const d = down,
    s = G.save.data.set,
    sens = s.sens || 1;
  const ax = (d.ArrowRight ? 1 : 0) - (d.ArrowLeft ? 1 : 0),
    ay = (d.ArrowUp ? 1 : 0) - (d.ArrowDown ? 1 : 0);
  if (I.touch) {
    device = 'touch';
  } else if (pad.x || pad.y || pad.lx || pad.ly) {
    device = 'pad';
  } else if (ax || ay) {
    device = 'keys';
  } else if (Math.abs(mx) + Math.abs(my) > 3) {
    device = 'mouse';
  }
  const pointer = device == 'mouse' && s.pad != 'trackpad';
  I.assist = s.aim == 'auto' || !(s.aim in LEVEL) ? autoAssist(pointer) : LEVEL[s.aim];
  I.strafe = clamp((held(d, 'right') ? 1 : 0) - (held(d, 'left') ? 1 : 0) + pad.x + touch.x, -1, 1);
  I.fwd = clamp((held(d, 'fwd') ? 1 : 0) - (held(d, 'back') ? 1 : 0) + pad.y + touch.y, -1, 1);
  for (const k of HITS) {
    // a press shorter than one frame still counts as held for that frame
    I[k] = I[k + 'Hit'] = tap[k];
    tap[k] = false;
  }
  I.jump ||= held(d, 'jump') || touch.jump || !!pad.was[0];
  I.slide ||= held(d, 'slide') || touch.slide || !!(pad.was[1] || pad.was[10]);
  I.fire ||= held(d, 'fire') || touch.fire || !!pad.was[7];
  // in a ride the zoom key drops bombs and fires missiles: never left switched on
  const riding = !!G.vehicles?.of?.(G.me);
  if (tap.zoom) {
    if (riding) {
      I.alt = true;
    } else if (s.pad == 'trackpad') {
      zoomed = !zoomed;
    }
    tap.zoom = false;
  }
  const w = G.self()?.w;
  if (w != zoomW || riding) {
    zoomW = w;
    zoomed = false;
  }
  // a mouse button is held. On a trackpad a key switches the zoom instead
  I.alt ||=
    touch.alt ||
    zoomed ||
    (held(d, 'zoom') &&
      (riding || s.pad != 'trackpad' || (!!d[boundTo('zoom')] && boundTo('zoom').startsWith('Mouse')))) ||
    !!pad.was[6];
  I.fling ||= held(d, 'fling') || !!pad.was[4];
  I.use ||= held(d, 'use') || touch.use || !!pad.was[2];
  I.power ||= held(d, 'power') || !!pad.was[5];
  I.reload ||= held(d, 'reload');
  I.emote ||= held(d, 'emote');
  I.jet = I.jump;
  I.score = held(d, 'score') || !!pad.was[8] || peek;

  const gain = BASE * (s.pad == 'trackpad' && !I.touch ? 1.6 : 1);
  let x = mx * gain,
    y = -my * gain;
  mx = my = 0;
  if (refused && !I.locked) {
    x += edgeX * Math.abs(edgeX) * 3.2 * raw;
    y -= edgeY * Math.abs(edgeY) * 1.6 * raw;
  }
  x += pad.lx * Math.abs(pad.lx) * 3.6 * raw;
  y -= pad.ly * Math.abs(pad.ly) * 2.4 * raw;
  // a tap moves a little, holding speeds up
  keyX = keySpeed(keyX, ax * 3, raw);
  keyY = keySpeed(keyY, ay * 1.7, raw);
  x += keyX * raw;
  y += keyY * raw;
  I.lookX = x * sens;
  I.lookY = y * sens * (s.invert ? -1 : 1);
}

export function reset() {
  clear();
  showTouch();
}

// let go of everything, so nothing sticks after a menu, alt tab or lost focus
function clear() {
  for (const k in down) {
    down[k] = false;
  }
  for (const k in tap) {
    tap[k] = false;
  }
  zoomed = peek = false;
  touch.x = touch.y = mx = my = edgeX = edgeY = wheel = keyX = keyY = 0;
  touch.jump = touch.slide = touch.fire = touch.alt = touch.use = false;
}
function pause() {
  clear();
  if (G.canPlay()) {
    G.setScreen('pause');
  }
}

// pointer lock
function lock() {
  if (G.input.touch || G.input.locked || G.input.free || refused || trying) {
    return;
  }
  if (!canvas.requestPointerLock) {
    refused = true;
    return;
  }
  clearTimeout(retry);
  trying = true;
  try {
    canvas.requestPointerLock()?.catch?.(lockFailed);
  } catch (e) {
    lockFailed(e);
  }
}
function unlock() {
  clearTimeout(retry);
  if (document.pointerLockElement) {
    leaving = true;
    document.exitPointerLock();
  }
}
// something in the game that wants the arrow of the mouse for a while, as the shop in Zombies does
function cursor(on) {
  const I = G.input;
  if (I.free == on) {
    return;
  }
  I.free = on;
  clear();
  canvas.style.cursor = !on && refused ? 'none' : '';
  if (on) {
    unlock();
  } else if (G.canPlay()) {
    lock();
  }
}
function lockFailed(e?) {
  if (!trying) {
    return;
  } // the promise and the event both report the same failure
  trying = false;
  fails++;
  const never = e?.name == 'NotSupportedError' || e?.name == 'SecurityError';
  if (fails > 3 || (!everLocked && (never || fails > 1))) {
    refused = true;
  }
  // browsers refuse for about a second after Esc, so ask once more
  else {
    retry = setTimeout(() => {
      if (G.canPlay()) {
        lock();
      }
    }, 1350);
  }
  canvas.style.cursor = refused && !G.input.free ? 'none' : '';
}
function lockChange() {
  trying = false;
  const on = document.pointerLockElement == canvas,
    was = G.input.locked;
  const ours = leaving;
  leaving = false;
  G.input.locked = on;
  if (on) {
    everLocked = true;
    lockedAt = performance.now();
    refused = false;
    fails = 0;
    canvas.style.cursor = '';
    if (!G.canPlay() || G.input.free) {
      unlock();
    }
  } else if (was && ours) {
    if (G.canPlay()) {
      lock();
    } // back in the game before the browser had let go
  } else if (was && !G.input.free && performance.now() - lockedAt > 350) {
    pause();
  } // lost at once: the browser took it back, nobody asked for the menu
}

// keys
const typing = (e) => {
  const t = e.target;
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};
function keydown(e) {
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
    ctrlAt = performance.now();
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
function press(code) {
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

// mouse
function button(b, on) {
  if (b < 0 || b > 4) {
    return;
  }
  const code = 'Mouse' + b;
  down[code] = on;
  if (on) {
    press(code);
  }
}
function mousedown(e) {
  if (!G.canPlay() || G.input.touch || e.target.closest?.('button, a, input, select, textarea')) {
    return;
  }
  e.preventDefault(); // no text selection, no middle click scroll
  if (G.input.free) {
    return;
  }
  if (!G.input.locked && !refused) {
    const first = fails == 0;
    lock();
    if (first) {
      return;
    } // the click that grabs the mouse does not shoot
  } else if (refused && everLocked) {
    refused = false; // it worked before, so it was only the pause after Esc
    fails = 1;
    lock();
  }
  button(e.button, true);
}
function mousemove(e) {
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
    mx += x;
    my += y;
  } // some browsers report wild jumps
  if (!G.input.locked) {
    edgeX = edge(e.clientX / innerWidth);
    edgeY = edge(e.clientY / innerHeight);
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

function onWheel(e) {
  if (!G.canPlay()) {
    return;
  }
  e.preventDefault();
  if ((e.ctrlKey && !down.ControlLeft && !down.ControlRight) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    return;
  } // a pinch, or sideways
  const t = performance.now(),
    y = e.deltaMode ? e.deltaY * 40 : e.deltaY,
    quiet = t - wheelSeen,
    pad = G.save.data.set.pad;
  // a wheel sends the same big step again and again, two fingers send a long stream that fades out
  const notch =
    pad == 'mouse' ||
    (pad != 'trackpad' &&
      (e.deltaMode > 0 || (Math.abs(y) >= 50 && (quiet > 90 || Math.abs(y) == Math.abs(wheelWas)))));
  wheelSeen = t;
  wheelWas = y;
  if (quiet > 250 || wheel * y < 0) {
    wheel = 0;
  }
  // one swipe is one weapon, a long one goes on slowly
  if (!notch && t - wheelAt < (quiet < 120 ? 650 : 250)) {
    wheel = 0;
    return;
  }
  wheel += y;
  if (Math.abs(wheel) < (notch ? 40 : 90) || t - wheelAt < 110) {
    return;
  }
  wheelAt = t;
  cycle(Math.sign(wheel));
  wheel = 0;
}
function pickWeapon(i) {
  const me = G.self(),
    k = me?.load[i];
  // one weapon or an empty hand: whoever holds it that way says why
  if (me && (me.load.length < 2 || !me.w)) {
    G.local('noswap');
  }
  if (k) {
    G.weapons?.select?.(k);
  }
}
function cycle(n) {
  const p = G.self();
  // nothing to swap in a ride: these buttons are its horn
  if (G.vehicles?.of?.(G.me)) {
    tap.reload = true;
    return;
  }
  if (!p?.load.length) {
    return;
  }
  const at = Math.max(0, p.load.indexOf(p.w));
  pickWeapon((at + n + p.load.length) % p.load.length);
}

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
function pollPad(play) {
  if (pad.i < 0) {
    return;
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
    if (!on && i == 0 && held0) {
      key(held0, 'keyup', 'Enter');
      held0 = null;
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
    held0 = e;
    key(e, 'keydown', 'Enter');
    return;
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
function rumble(v = 0.5, ms = 120) {
  if (!pad.on || pad.i < 0) {
    return;
  }
  const a = navigator.getGamepads?.()[pad.i]?.vibrationActuator,
    k = clamp(v, 0, 1);
  a?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * 0.6 })?.catch?.(() => {});
}

// touch: left thumb moves, right thumb looks, a few round buttons
const ICON = {
  fire: '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  jump: '<path d="M5 13l7-8 7 8M5 20l7-8 7 8"/>',
  fling:
    '<path d="M7 13V7a1.5 1.5 0 013 0v4V5a1.5 1.5 0 013 0v6V6a1.5 1.5 0 013 0v5V8a1.5 1.5 0 013 0v6c0 4-2 7-6 7-3.5 0-5-2-8-6.5 0-1.5 1.5-2 3-.5z"/>',
  slide: '<path d="M3 21h18M5 16l8-3 6 3M13 13l-2-5"/><circle cx="10" cy="5" r="1.6"/>',
  power: `<path d="${SHAPE.bolt}"/>`,
  use: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 11h7M14 11h7M12 14v7"/>',
  alt: '<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M10 7v6M7 10h6"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};
const LABEL = {
  fire: 'Fire',
  jump: 'Jump',
  fling: 'Fling',
  slide: 'Slide',
  power: 'Power weapon',
  use: 'Get in or out',
  alt: 'Zoom',
  swap: 'Swap weapon',
  pause: 'Pause',
};
function showTouch() {
  if (!touch.el) {
    return;
  }
  touch.el.hidden = !G.canPlay();
  if (touch.el.hidden) {
    touch.free();
  }
}
// the picture on a round button, for the hints
export const touchIcon = (k) => (ICON[k] ? `<svg viewBox="0 0 24 24">${ICON[k]}</svg>` : '');
// these only show up when they would do something
const some: Record<string, any> = {};
let horn = false,
  fill = '',
  lit = false,
  altAs = 'alt',
  lampAs: string | false = false;
const HORN = '<path d="M3 10v4h4l8 5V5l-8 5zM18 9q2 3 0 6M20.500 6q4 6 0 12"/>';
const ALT = {
  bomb: ['Drop a bomb', '<circle cx="11" cy="14" r="7"/><path d="M15 8l3-3M18 5l3 1M18 5l-1-3"/>'],
  swarm: ['Missiles', '<path d="M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4"/>'],
  lunge: ['Lunge', '<path d="M4 12h13M11 5l7 7-7 7"/>'],
  step: [
    'Step',
    '<path d="M5 20c-2-4 0-9 3-9s3 5 2 9c-1 2.500-4 2.500-5 0zM14 12c-1-5 1-10 4-10s4 5 2 9c-1 3-5.500 3.500-6 1z"/>',
  ],
  scream: ['Scream', '<path d="M3 8c4 0 7 1.500 7 4s-3 4-7 4zM14 9q2 3 0 6M18 6q4 6 0 12"/>'],
  string: ['String', '<path d="M4 20V7M20 20V7M4 11q8 5 16 0"/><circle cx="12" cy="14" r="2.500"/>'],
  giant: ['Slam', '<path d="M12 3v10M7 8l5 5 5-5M4 20h16M7 16l-3 2M17 16l3 2"/>'],
  peel: ['Drop a peel', '<path d="M12 3c0 5 3 8 8 10M12 3c0 5-3 8-8 10M12 3v17"/>'],
};
const LAMP = '<path d="M2 9.500h8v5H2zM10 9.500l4-3v11l-4-3zM17 8l4-3M18 12h4M17 16l4 3"/>';
const PUPPET =
  '<circle cx="12" cy="9" r="4"/><path d="M8.5 14h7l1.5 7h-3l-1-3h-2l-1 3H7zM5 2h14M7 2l1.5 11M17 2l-1.5 11"/>';
let sneakAs = false,
  sneaked = false;
// how full the ring on the fire button is (1 = full) when not in a tank: the reload, else the clip
function ammoLeft(p, ride: boolean, D, rel: number) {
  if (ride || !D) {
    return 1;
  }
  if (rel >= 0) {
    return rel;
  }
  return D.clip ? (p.ammo[p.w] ?? clipOf(p)) / clipOf(p) : 1;
}
// the word under the use button: the hint on screen if it is about it, else what a press would do
function useWord(p, hint, ride: boolean, near: boolean) {
  if (hint) {
    return hint.short || hint.text || hint;
  }
  if (ride && !G.variant?.locked) {
    return 'Get out';
  }
  if (!near) {
    return '';
  }
  return G.vehicles?.reach?.(p)?.kind == 'chopper' ? 'Fly' : 'Drive';
}
// what the second round button does right now: a key of ALT, or 'alt' for plain zoom
function altAction(p, ride: boolean, kind: string) {
  if (kind == 'mech') {
    return 'swarm';
  }
  if (ride) {
    return 'bomb';
  }
  const role = G.horror?.on && G.horror.role(G.me);
  if (role == 'monster') {
    return { stalk: 'step', howl: 'scream', puppet: 'string' }[G.horror.s?.kind] || 'lunge';
  }
  if (role == 'runner') {
    return 'peel';
  }
  return p?.giantT > G.time ? 'giant' : 'alt';
}
// the third round button is a lamp for runners and a puppet for the puppeteer in Horror
function dressPower(as: string | false) {
  const b = part('power'),
    look = { lamp: [LAMP, 'Light on or off'], puppet: [PUPPET, 'Puppet'] }[as || ''] || [ICON.power, LABEL.power];
  (b.firstChild as HTMLElement).innerHTML = look[0];
  b.setAttribute('aria-label', look[1]);
}
function touchLook() {
  const p = G.self(),
    ride = !!G.vehicles?.of?.(G.me);
  const near = ride
    ? !G.variant?.locked
    : !!p?.alive && !(p.stun > 0) && !G.vehicles?.why?.(p) && !!G.vehicles?.reach?.(p);
  const D = G.weapons?.defs?.[p?.w],
    rel = p ? (G.weapons?.reloading?.(p) ?? -1) : -1;
  const tank = ride && G.vehicles.of(G.me).kind == 'tank' && G.vehicles.of(G.me);
  const left = tank ? clamp(1 - (tank.gunT || 0) / 1.25, 0, 1) : ammoLeft(p, ride, D, rel);
  const k = left.toFixed(2);
  if (k != fill) {
    fill = k;
    touch.fireEl.style.setProperty('--k', k);
  }
  // a hint about another button is not for this one, and a kart holds on to its driver
  const h = G.ui?.now,
    use = !!h && !h.act && h.key !== '' && !G.vehicles?.of?.(G.me);
  show('use', !(ride && G.variant?.locked) && (near || use || !!G.horror?.prompt?.()));
  // no keys to read here, so the button says its word
  word('use', useWord(p, use ? h : null, ride, near));
  // the word under the button until it was used once
  sneaked ||= !!p?.sneak;
  word('slide', !sneaked && G.horror?.on && G.horror.role(G.me) == 'runner' ? 'Sneak' : '');
  const lamp = G.horror?.on && G.horror.role(G.me) == 'runner';
  show('power', !ride && !!p?.alive && (lamp || !!p.power || !!G.horror?.puppeteer?.()));
  const puppeteer = G.horror?.puppeteer?.() ? 'puppet' : false,
    as2 = lamp ? 'lamp' : puppeteer;
  if (as2 != lampAs) {
    lampAs = as2;
    dressPower(as2);
  }
  // the slide button sneaks there
  if (lamp != sneakAs) {
    sneakAs = lamp;
    const b = part('slide');
    (b.firstChild as HTMLElement).innerHTML = lamp ? ALT.step[1] : ICON.slide;
    b.setAttribute('aria-label', lamp ? 'Sneak' : LABEL.slide);
  }
  const car = ride && G.vehicles.of(G.me),
    kind = car && car.kind;
  if (ride != horn) {
    horn = ride;
    const b = part('swap');
    (b.firstChild as HTMLElement).innerHTML = ride ? HORN : ICON.swap;
    b.setAttribute('aria-label', ride ? 'Horn' : LABEL.swap);
  }
  // how far along the big gun is: the tank on the fire button, bomb and missiles on the other one
  const reload = { chopper: 0.9, mech: 5 }[kind],
    ready = reload ? 1 - (car.bombT || 0) / reload : null;
  const alt = part('alt');
  alt.classList.toggle('holdfill', ready != null);
  if (ready != null) {
    alt.style.setProperty('--k', clamp(ready, 0, 1).toFixed(2));
  }
  // a ghost has the one button, Boo
  show('alt', ride ? kind == 'chopper' || kind == 'mech' : !(G.horror?.on && G.horror.role(G.me) == 'ghost'));
  // the zoom button does other things in Horror and in the chopper
  const as = altAction(p, ride, kind);
  if (as != altAs) {
    altAs = as;
    const b = part('alt');
    (b.firstChild as HTMLElement).innerHTML = ALT[as]?.[1] || ICON.alt;
    b.setAttribute('aria-label', ALT[as]?.[0] || LABEL.alt);
  }
  const on = !ride && !!G.player?.zoom;
  if (on != lit) {
    lit = on;
    part('alt').classList.toggle('on', on);
  }
}
// one of the round buttons on the screen, by its data-k
const part = (k: string) => touch.el.querySelector(`[data-k=${k}]`) as TouchButton;
/** A round button of the touch screen. pid: the finger on it. at: when the zoom press began, -1 for a tap that switched it off. */
type TouchButton = HTMLElement & { pid?: number; at?: number };
const said: Record<string, any> = {};
function word(k, w) {
  if (said[k] === w) {
    return;
  }
  said[k] = w;
  const b = part(k),
    t = b.querySelector('b') || b.appendChild(document.createElement('b'));
  t.textContent = w;
  t.hidden = !w;
}
function show(k, on) {
  if (some[k] === on) {
    return;
  }
  some[k] = on;
  part(k).hidden = !on;
  if (!on && k in touch) {
    touch[k] = false;
  }
}
function buildTouch() {
  const { ink, panel, pink, yel } = G.PAL;
  const css = document.createElement('style');
  css.textContent = `#touch{position:absolute;inset:0;touch-action:none}
#touch button{position:absolute;width:60px;height:60px;padding:0;border-radius:50%;border:4px solid ${ink};
background:${panel}cc;color:#fff;touch-action:none}
#touch button.on{background:${pink}}
#touch svg{width:30px;height:30px;display:block;margin:auto;fill:none;stroke:currentColor;stroke-width:2.4;
stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
#touch [data-k=fire]{right:20px;bottom:112px;width:80px;height:80px}
#touch [data-k=jump]{right:112px;bottom:96px}
#touch [data-k=slide]{right:112px;bottom:24px}
#touch [data-k=fling]{right:30px;bottom:204px}
#touch [data-k=power]{right:112px;bottom:168px;background:${yel};color:${ink}}
#touch [data-k=use]{right:112px;bottom:240px}
#touch [data-k=alt]{right:184px;bottom:96px}
@media(orientation:portrait){#touch [data-k=use]{right:30px;bottom:276px}#touch [data-k=power]{right:30px;bottom:348px}}
#touch [hidden]{display:none}
#touch button b{position:absolute;right:100%;top:50%;translate:0 -50%;margin-right:6px;white-space:nowrap;pointer-events:none;
font:400 14px/1 var(--big);background:#231a3aed;color:#fff;border-radius:10px;padding:7px 10px}
#touch [data-k=slide] b{right:auto;left:50%;top:auto;bottom:-14px;translate:-50% 0;margin:0;padding:3px 7px;font-size:12px}
#touch [data-k=swap]{right:30px;bottom:24px}
#touch [data-k=pause]{right:16px;top:16px;width:48px;height:48px}
#stick{position:absolute;width:110px;height:110px;margin:-55px;box-sizing:border-box;border-radius:50%;
border:4px solid ${ink};background:#fff3;pointer-events:none}
#stick i{position:absolute;left:27px;top:27px;width:48px;height:48px;border-radius:50%;background:${yel};
box-shadow:0 0 0 4px ${ink}}`;
  document.head.append(css);
  const el = (touch.el = document.createElement('div'));
  el.id = 'touch';
  el.hidden = true;
  el.innerHTML =
    '<div id="stick" hidden><i></i></div>' +
    Object.keys(ICON)
      .map((k) => `<button data-k="${k}" aria-label="${LABEL[k]}"><svg viewBox="0 0 24 24">${ICON[k]}</svg></button>`)
      .join('');
  document.body.append(el);
  touch.fireEl = el.querySelector('[data-k=fire]');
  touch.fireEl.classList.add('holdfill');
  const stick = el.querySelector('#stick') as HTMLElement,
    knob = stick.firstChild as HTMLElement;
  let move = -1,
    look = -1,
    sx = 0,
    sy = 0,
    px = 0,
    py = 0;
  // the buttons can vanish under a finger, then nobody says it went up
  touch.free = () => {
    move = look = -1;
    stick.hidden = true;
    for (const b of el.querySelectorAll<TouchButton>('button.on')) {
      b.classList.remove('on');
    }
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    const b = (e.target as HTMLElement).closest('button') as TouchButton,
      k = b?.dataset.k;
    // phones have no reload button: a tap on the ammo box is it
    const r = !k && document.querySelector('#hud .h-br')?.getBoundingClientRect();
    if (r && r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      tap.reload = true;
      G.audio?.ui?.('press');
      return;
    }
    if (k) {
      b.classList.add('on');
      b.pid = e.pointerId;
      if (k == 'pause') {
        pause();
      } else if (k == 'swap') {
        cycle(1);
      } else {
        // zoom: a tap switches it, a longer press holds it
        if (k == 'alt' && !G.vehicles?.of?.(G.me)) {
          b.at = zoomed ? -1 : performance.now();
          zoomed = !zoomed;
          return;
        }
        tap[k] = true;
        if (k in touch) {
          touch[k] = true;
        }
      }
      if (k != 'fire') {
        return;
      } // the fire thumb can also drag to aim
    }
    if (!k && e.clientX < innerWidth * 0.45) {
      if (move >= 0) {
        return;
      }
      move = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      stick.style.left = sx + 'px';
      stick.style.top = sy + 'px';
      knob.style.transform = '';
      stick.hidden = false;
    } else if (look < 0) {
      look = e.pointerId;
      px = e.clientX;
      py = e.clientY;
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId == move) {
      let x = (e.clientX - sx) / 48,
        y = (e.clientY - sy) / 48;
      const l = Math.max(1, Math.hypot(x, y));
      x /= l;
      y /= l;
      touch.x = Math.abs(x) < 0.15 ? 0 : x;
      touch.y = Math.abs(y) < 0.15 ? 0 : -y;
      knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (e.pointerId == look) {
      mx += (e.clientX - px) * 2.4;
      my += (e.clientY - py) * 2.4;
      px = e.clientX;
      py = e.clientY;
    }
  });
  const up = (e) => {
    if (e.pointerId == move) {
      move = -1;
      touch.x = touch.y = 0;
      stick.hidden = true;
    }
    if (e.pointerId == look) {
      look = -1;
    }
    for (const b of el.querySelectorAll<TouchButton>('button.on')) {
      if (b.pid == e.pointerId) {
        b.classList.remove('on');
        if (b.dataset.k in touch) {
          touch[b.dataset.k] = false;
        }
        if (b.dataset.k == 'alt') {
          lit = null;
          if (b.at > 0 && performance.now() - b.at > 320) {
            zoomed = false;
          }
        }
      }
    }
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    el.addEventListener(t, up);
  }
}
