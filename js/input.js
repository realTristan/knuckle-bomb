// Keyboard, mouse, gamepad and touch. Fills G.input once per frame.
// lookX and lookY are radians for this frame, already scaled by the settings. + = right, + = up.
import { clamp } from './core.js';
import { clipOf } from './upgrades.js';
import { actionOf, boundTo, held, keyOf } from './keys.js';
import { SHAPE } from './icons.js';

const BASE = .0022; // radians per pixel at sensitivity 1
const HITS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];
// what a press counts as for one frame, by action (js/keys.js says which key does which)
const TAPS = { jump: 'jump', slide: 'slide', fire: 'fire', fling: 'fling', use: 'use', power: 'power', reload: 'reload', emote: 'emote' };
const CTRL_OK = /^(Key[ADSEQFGJV]|Enter|Space|Shift|Digit|Arrow|Tab)/;
const down = {};                       // e.code or Mouse0 to Mouse4 -> held
let zoomed = false;                    // V on a trackpad and the touch button switch it on and off
const tap = {};                        // pressed since the last frame
const pad = { x: 0, y: 0, lx: 0, ly: 0, was: [], on: false, i: -1 };
const touch = { x: 0, y: 0, el: null, jump: false, slide: false, fire: false, alt: false, use: false, free: null };
let mx = 0, my = 0;                    // mouse pixels since the last frame
let edgeX = 0, edgeY = 0;              // steering by mouse position when the lock is refused
let refused = false, everLocked = false, fails = 0, trying = false, leaving = false, retry = 0;
const LEVEL = { off: 0, low: .4, medium: .7, high: 1 };
let device = 'mouse';                  // what turned the view last: mouse, keys, pad or touch
let zoomW = '';
let keyX = 0, keyY = 0;                // turning speed of the arrow keys, they speed up softly
let wheel = 0, wheelAt = 0, wheelSeen = 0, wheelWas = 0, ctrlAt = -9e9, G, canvas;

export function init(g) {
  G = g;
  canvas = document.getElementById('gl');
  const I = G.input = {
    fwd: 0, strafe: 0, jet: false, lookX: 0, lookY: 0, locked: false, score: false, pad: false, assist: 0,
    touch: matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches,
    keyOf, lock, unlock, rumble, clear, unzoom: () => { zoomed = false; },
  };
  for (const k of HITS) I[k] = I[k + 'Hit'] = tap[k] = false;

  addEventListener('keydown', keydown);
  addEventListener('keyup', e => {
    down[e.code] = false;
    // while Cmd is held macOS never reports other keys going up
    if (e.code == 'MetaLeft' || e.code == 'MetaRight') clear();
  });
  addEventListener('mousedown', mousedown);
  addEventListener('mouseup', e => {
    button(e.button, false);
    if (e.button > 2 && G.canPlay()) e.preventDefault(); // side buttons go back a page
  });
  addEventListener('mousemove', mousemove);
  document.addEventListener('mouseleave', () => { edgeX = edgeY = 0; });
  addEventListener('contextmenu', e => { if (G.canPlay() || e.target == canvas) e.preventDefault(); });
  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('blur', pause);
  // Ctrl and W close the tab and no page can stop that, but it can ask first
  addEventListener('beforeunload', e => { if (G.canPlay() && performance.now() - ctrlAt < 1500) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', () => lockFailed());
  addEventListener('gamepadconnected', e => { pad.i = e.gamepad.index; });
  addEventListener('gamepaddisconnected', e => {
    if (e.gamepad.index != pad.i) return;
    pad.i = -1;
    pad.x = pad.y = pad.lx = pad.ly = 0;
    pad.was.fill(false);
    if (pad.on) pause();
    pad.on = I.pad = false;
  });

  G.on('screen', d => {
    clear();
    if (d.s || G.mode == 'menu') unlock();
    else {
      document.activeElement?.blur?.(); // or Space would press the button that started the game again
      if (everLocked) refused = false;
      if (navigator.userActivation?.isActive !== false) lock();
    }
    showTouch();
  });
  if (I.touch) buildTouch();
}

export function update(G, dt) {
  const I = G.input, play = G.canPlay(), raw = G.raw || dt;
  pollPad(play);
  if (!play) {
    clear();
    I.fwd = I.strafe = I.lookX = I.lookY = 0;
    I.jet = I.score = false;
    for (const k of HITS) I[k] = I[k + 'Hit'] = false;
    return;
  }
  if (touch.el) touchLook();
  const d = down, s = G.save.data.set, sens = s.sens || 1;
  const ax = (d.ArrowRight ? 1 : 0) - (d.ArrowLeft ? 1 : 0), ay = (d.ArrowUp ? 1 : 0) - (d.ArrowDown ? 1 : 0);
  if (I.touch) device = 'touch';
  else if (pad.x || pad.y || pad.lx || pad.ly) device = 'pad';
  else if (ax || ay) device = 'keys';
  else if (Math.abs(mx) + Math.abs(my) > 3) device = 'mouse';
  const pointer = device == 'mouse' && s.pad != 'trackpad';
  I.assist = s.aim == 'auto' || !(s.aim in LEVEL) ? (pointer ? 0 : device == 'touch' ? LEVEL.high : LEVEL.medium) : LEVEL[s.aim];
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
  if (tap.zoom) {
    if (s.pad == 'trackpad') zoomed = !zoomed;
    tap.zoom = false;
  }
  const w = G.self()?.w;
  if (w != zoomW) { zoomW = w; zoomed = false; }
  // a mouse button is held. On a trackpad a key switches the zoom instead
  I.alt ||= touch.alt || zoomed || held(d, 'zoom') && (s.pad != 'trackpad' || !!d[boundTo('zoom')] && boundTo('zoom').startsWith('Mouse')) || !!pad.was[6];
  I.fling ||= held(d, 'fling') || !!pad.was[4];
  I.use ||= held(d, 'use') || touch.use || !!pad.was[2];
  I.power ||= held(d, 'power') || !!pad.was[5];
  I.reload ||= held(d, 'reload');
  I.emote ||= held(d, 'emote');
  I.jet = I.jump;
  I.score = held(d, 'score') || !!pad.was[8];

  const gain = BASE * (s.pad == 'trackpad' && !I.touch ? 1.6 : 1);
  let x = mx * gain, y = -my * gain;
  mx = my = 0;
  if (refused && !I.locked) {
    x += edgeX * Math.abs(edgeX) * 3.2 * raw;
    y -= edgeY * Math.abs(edgeY) * 1.6 * raw;
  }
  x += pad.lx * Math.abs(pad.lx) * 3.6 * raw;
  y -= pad.ly * Math.abs(pad.ly) * 2.4 * raw;
  // a tap moves a little, holding speeds up
  const ease = (v, to) => to ? v + (to - v) * (1 - Math.exp(-raw / (v * to < 0 ? .04 : .2))) : Math.abs(v) < .02 ? 0 : v * Math.exp(-raw / .035);
  keyX = ease(keyX, ax * 3);
  keyY = ease(keyY, ay * 1.7);
  x += keyX * raw;
  y += keyY * raw;
  I.lookX = x * sens;
  I.lookY = y * sens * (s.invert ? -1 : 1);
}

export function reset() { clear(); showTouch(); }

// let go of everything, so nothing sticks after a menu, alt tab or lost focus
function clear() {
  for (const k in down) down[k] = false;
  for (const k in tap) tap[k] = false;
  zoomed = false;
  touch.x = touch.y = mx = my = edgeX = edgeY = wheel = keyX = keyY = 0;
  touch.jump = touch.slide = touch.fire = touch.alt = touch.use = false;
}
function pause() {
  clear();
  if (G.canPlay()) G.setScreen('pause');
}

// pointer lock
function lock() {
  if (G.input.touch || G.input.locked || refused || trying) return;
  if (!canvas.requestPointerLock) { refused = true; return; }
  clearTimeout(retry);
  trying = true;
  try {
    canvas.requestPointerLock()?.catch?.(lockFailed);
  } catch (e) { lockFailed(e); }
}
function unlock() {
  clearTimeout(retry);
  if (document.pointerLockElement) { leaving = true; document.exitPointerLock(); }
}
function lockFailed(e) {
  if (!trying) return; // the promise and the event both report the same failure
  trying = false;
  fails++;
  const never = e?.name == 'NotSupportedError' || e?.name == 'SecurityError';
  if (fails > 3 || !everLocked && (never || fails > 1)) refused = true;
  // browsers refuse for about a second after Esc, so ask once more
  else retry = setTimeout(() => { if (G.canPlay()) lock(); }, 1350);
  canvas.style.cursor = refused ? 'none' : '';
}
function lockChange() {
  trying = false;
  const on = document.pointerLockElement == canvas, was = G.input.locked;
  const ours = leaving;
  leaving = false;
  G.input.locked = on;
  if (on) {
    everLocked = true;
    refused = false;
    fails = 0;
    canvas.style.cursor = '';
    if (!G.canPlay()) unlock();
  } else if (was && ours) {
    if (G.canPlay()) lock(); // back in the game before the browser had let go
  } else if (was) pause();
}

// keys
const typing = e => {
  const t = e.target;
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};
function keydown(e) {
  if (!G.canPlay() || typing(e)) return;
  if (e.code == 'Escape' || e.code == 'KeyP') {
    e.preventDefault();
    if (e.repeat) return;
    e.stopImmediatePropagation(); // or the pause screen would see the same key and close again
    pause();
    return;
  }
  if (e.ctrlKey) ctrlAt = performance.now();
  // browser shortcuts stay browser shortcuts, but a finger resting on Ctrl must not save the page or drop a key
  if (e.metaKey || e.ctrlKey && !CTRL_OK.test(e.code) && !actionOf(e.code)) return;
  if (/^F\d+$/.test(e.code)) return;
  e.preventDefault();
  if (e.repeat && !down[e.code] && actionOf(e.code)) return; // still held from the menu
  const fresh = !e.repeat && !down[e.code];
  down[e.code] = true;
  if (!fresh) return;
  press(e.code);
  // the find from a crate sits on 4, and on whatever digit nothing else was put
  const n = /^(?:Digit|Numpad)([4-9])$/.exec(e.code);
  if (n && !actionOf(e.code)) pickWeapon(n[1] - 1);
}
function press(code) {
  const a = actionOf(code);
  if (!a) return;
  if (TAPS[a]) tap[TAPS[a]] = true;
  else if (a == 'zoom') {
    // V keeps doing what it did. A button or a key you chose counts as a press too
    if (code == boundTo('zoom')) tap.alt = true;
    if (!code.startsWith('Mouse')) tap.zoom = true;
  } else if (a[0] == 'w') pickWeapon(a[1] - 1);
}

// mouse
function button(b, on) {
  if (b < 0 || b > 4) return;
  const code = 'Mouse' + b;
  down[code] = on;
  if (on) press(code);
}
function mousedown(e) {
  if (!G.canPlay() || G.input.touch || e.target.closest?.('button, a, input, select, textarea')) return;
  e.preventDefault(); // no text selection, no middle click scroll
  if (!G.input.locked && !refused) {
    const first = fails == 0;
    lock();
    if (first) return; // the click that grabs the mouse does not shoot
  } else if (refused && everLocked) {
    refused = false; // it worked before, so it was only the pause after Esc
    fails = 1;
    lock();
  }
  button(e.button, true);
}
function mousemove(e) {
  if (!G.canPlay() || G.input.touch) return;
  // a release outside the window never arrives
  for (let b = 0; b < 5; b++) if (down[BUTTONS[b][0]] && !(e.buttons & BUTTONS[b][1])) down[BUTTONS[b][0]] = false;
  const x = e.movementX || 0, y = e.movementY || 0;
  if (Math.abs(x) < 600 && Math.abs(y) < 600) { mx += x; my += y; } // some browsers report wild jumps
  if (!G.input.locked) {
    edgeX = edge(e.clientX / innerWidth);
    edgeY = edge(e.clientY / innerHeight);
  }
}
const BUTTONS = [['Mouse0', 1], ['Mouse1', 4], ['Mouse2', 2], ['Mouse3', 8], ['Mouse4', 16]];
const edge = k => k < .22 ? clamp((k - .22) / .2, -1, 0) : k > .78 ? clamp((k - .78) / .2, 0, 1) : 0;

function onWheel(e) {
  if (!G.canPlay()) return;
  e.preventDefault();
  if (e.ctrlKey && !down.ControlLeft && !down.ControlRight || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // a pinch, or sideways
  const t = performance.now(), y = e.deltaMode ? e.deltaY * 40 : e.deltaY, quiet = t - wheelSeen, pad = G.save.data.set.pad;
  // a wheel sends the same big step again and again, two fingers send a long stream that fades out
  const notch = pad == 'mouse' || pad != 'trackpad' && (e.deltaMode > 0 || Math.abs(y) >= 50 && (quiet > 90 || Math.abs(y) == Math.abs(wheelWas)));
  wheelSeen = t;
  wheelWas = y;
  if (quiet > 250 || wheel * y < 0) wheel = 0;
  // one swipe is one weapon, a long one goes on slowly
  if (!notch && t - wheelAt < (quiet < 120 ? 650 : 250)) { wheel = 0; return; }
  wheel += y;
  if (Math.abs(wheel) < (notch ? 40 : 90) || t - wheelAt < 110) return;
  wheelAt = t;
  cycle(Math.sign(wheel));
  wheel = 0;
}
function pickWeapon(i) {
  const k = G.self()?.load[i];
  if (k) G.weapons?.select?.(k);
}
function cycle(n) {
  const p = G.self();
  if (!p?.load.length) return;
  const at = Math.max(0, p.load.indexOf(p.w));
  pickWeapon((at + n + p.load.length) % p.load.length);
}

// gamepad, standard layout
const PADTAP = { 0: 'jump', 1: 'slide', 2: 'use', 4: 'fling', 5: 'power', 6: 'alt', 7: 'fire', 10: 'slide', 11: 'emote', 12: 'emote' };
const dead = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
function pollPad(play) {
  if (pad.i < 0) return;
  const g = navigator.getGamepads?.()[pad.i];
  if (!g) return;
  pad.x = dead(g.axes[0] || 0);
  pad.y = -dead(g.axes[1] || 0);
  pad.lx = dead(g.axes[2] || 0);
  pad.ly = dead(g.axes[3] || 0);
  let any = pad.x || pad.y || pad.lx || pad.ly;
  for (let i = 0; i < g.buttons.length; i++) {
    const on = g.buttons[i].pressed || g.buttons[i].value > .4, hit = on && !pad.was[i];
    pad.was[i] = on;
    any ||= on;
    if (hit && i == 9 && G.screen == 'pause') { G.setScreen(null); return; }
    if (hit && !play && G.screen) { padMenu(i); continue; }
    if (!hit || !play) continue;
    if (PADTAP[i]) tap[PADTAP[i]] = true;
    if (i == 2) tap.reload = true;
    if (i == 3 || i == 15) cycle(1);
    if (i == 14) cycle(-1);
    if (i == 9) { pause(); play = false; }
  }
  if (!play && G.screen) {
    const push = Math.abs(pad.x) > .6 ? (pad.x > 0 ? 15 : 14) : Math.abs(pad.y) > .6 ? (pad.y > 0 ? 12 : 13) : 0;
    if (push && push != pad.push) padMenu(push);
    pad.push = push;
  }
  if (any) pad.on = G.input.pad = true;
}
// menus listen to keys, so a pad presses those
const PADKEY = { 1: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
function padMenu(i) {
  const e = document.activeElement || document.body, none = e == document.body;
  if (i == 0 && !none) return e.click();
  const code = i == 0 ? 'ArrowDown' : PADKEY[i];
  if (!code) return;
  // a slider does not move for a made up key
  if (e.type == 'range' && (i == 14 || i == 15)) {
    i == 15 ? e.stepUp() : e.stepDown();
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  e.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
}
function rumble(v = .5, ms = 120) {
  if (!pad.on || pad.i < 0) return;
  const a = navigator.getGamepads?.()[pad.i]?.vibrationActuator, k = clamp(v, 0, 1);
  a?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * .6 })?.catch?.(() => {});
}

// touch: left thumb moves, right thumb looks, a few round buttons
const ICON = {
  fire: '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  jump: '<path d="M5 13l7-8 7 8M5 20l7-8 7 8"/>',
  fling: '<path d="M7 13V7a1.5 1.5 0 013 0v4V5a1.5 1.5 0 013 0v6V6a1.5 1.5 0 013 0v5V8a1.5 1.5 0 013 0v6c0 4-2 7-6 7-3.5 0-5-2-8-6.5 0-1.5 1.5-2 3-.5z"/>',
  slide: '<path d="M3 21h18M5 16l8-3 6 3M13 13l-2-5"/><circle cx="10" cy="5" r="1.6"/>',
  power: `<path d="${SHAPE.bolt}"/>`,
  use: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 11h7M14 11h7M12 14v7"/>',
  alt: '<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M10 7v6M7 10h6"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};
const LABEL = { fire: 'Fire', jump: 'Jump', fling: 'Fling', slide: 'Slide', power: 'Power weapon', use: 'Get in or out', alt: 'Zoom', swap: 'Swap weapon', pause: 'Pause' };
function showTouch() {
  if (!touch.el) return;
  touch.el.hidden = !G.canPlay();
  if (touch.el.hidden) touch.free();
}
// these only show up when they would do something
const some = {};
let fill = '', lit = false, altAs = 'alt', lampAs = false;
const ALT = {
  bomb: ['Drop a bomb', '<circle cx="11" cy="14" r="7"/><path d="M15 8l3-3M18 5l3 1M18 5l-1-3"/>'],
  swarm: ['Missiles', '<path d="M12 2c3 3 4 6 4 10v3H8v-3c0-4 1-7 4-10zM8 12l-3 5h3M16 12l3 5h-3M12 18v4"/>'],
  lunge: ['Lunge', '<path d="M4 12h13M11 5l7 7-7 7"/>'],
  peel: ['Drop a peel', '<path d="M12 3c0 5 3 8 8 10M12 3c0 5-3 8-8 10M12 3v17"/>'],
};
function touchLook() {
  const p = G.self(), ride = !!G.vehicles?.of?.(G.me);
  const near = ride || !!p?.alive && !!G.vehicles?.list?.some(v => !v.driver && !v.dead
    && Math.hypot(v.p.x - p.p.x, v.p.z - p.p.z) < 4.6 && Math.abs(v.p.y - p.p.y) < 4);
  const D = G.weapons?.defs?.[p?.w], rel = p ? G.weapons?.reloading?.(p) ?? -1 : -1;
  const left = ride || !D ? 1 : rel >= 0 ? rel : D.clip ? (p.ammo[p.w] ?? clipOf(p)) / clipOf(p) : 1;
  const k = left.toFixed(2);
  if (k != fill) { fill = k; touch.fireEl.style.setProperty('--k', k); }
  show('use', near || !!G.ui?.hint || !!G.horror?.prompt?.());
  const lamp = G.horror?.on && G.horror.role(G.me) == 'runner';
  show('power', !ride && !!p?.alive && (lamp || !!p.power || !!G.horror?.puppeteer?.()));
  if (lamp != lampAs) { lampAs = lamp; const b = touch.el.querySelector('[data-k=power]'); b.firstChild.innerHTML = lamp ? '<path d="M2 9.500h8v5H2zM10 9.500l4-3v11l-4-3zM17 8l4-3M18 12h4M17 16l4 3"/>' : ICON.power; b.setAttribute('aria-label', lamp ? 'Light on or off' : LABEL.power); }
  const kind = ride && G.vehicles.of(G.me).kind;
  show('alt', !ride || kind == 'chopper' || kind == 'mech');
  // the zoom button does other things in Horror and in the chopper
  const H = G.horror?.on && G.horror.role(G.me), as = kind == 'mech' ? 'swarm' : ride ? 'bomb' : H == 'monster' ? 'lunge' : H == 'runner' ? 'peel' : 'alt';
  if (as != altAs) { altAs = as; const b = touch.el.querySelector('[data-k=alt]'); b.firstChild.innerHTML = ALT[as]?.[1] || ICON.alt; b.setAttribute('aria-label', ALT[as]?.[0] || LABEL.alt); }
  const on = !ride && !!G.player?.zoom;
  if (on != lit) { lit = on; touch.el.querySelector('[data-k=alt]').classList.toggle('on', on); }
}
function show(k, on) {
  if (some[k] === on) return;
  some[k] = on;
  touch.el.querySelector(`[data-k=${k}]`).hidden = !on;
  if (!on && k in touch) touch[k] = false;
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
#touch [data-k=swap]{right:30px;bottom:24px}
#touch [data-k=pause]{right:16px;top:16px;width:48px;height:48px}
#stick{position:absolute;width:110px;height:110px;margin:-55px;box-sizing:border-box;border-radius:50%;
border:4px solid ${ink};background:#fff3;pointer-events:none}
#stick i{position:absolute;left:27px;top:27px;width:48px;height:48px;border-radius:50%;background:${yel};
box-shadow:0 0 0 4px ${ink}}`;
  document.head.append(css);
  const el = touch.el = document.createElement('div');
  el.id = 'touch';
  el.hidden = true;
  el.innerHTML = '<div id="stick" hidden><i></i></div>' + Object.keys(ICON).map(k =>
    `<button data-k="${k}" aria-label="${LABEL[k]}"><svg viewBox="0 0 24 24">${ICON[k]}</svg></button>`).join('');
  document.body.append(el);
  touch.fireEl = el.querySelector('[data-k=fire]');
  touch.fireEl.classList.add('holdfill');
  const stick = el.querySelector('#stick'), knob = stick.firstChild;
  let move = -1, look = -1, sx = 0, sy = 0, px = 0, py = 0;
  // the buttons can vanish under a finger, then nobody says it went up
  touch.free = () => {
    move = look = -1;
    stick.hidden = true;
    for (const b of el.querySelectorAll('button.on')) b.classList.remove('on');
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch {}
    const b = e.target.closest('button'), k = b?.dataset.k;
    if (k) {
      b.classList.add('on');
      b.pid = e.pointerId;
      if (k == 'pause') pause();
      else if (k == 'swap') cycle(1);
      else {
        // zoom: a tap switches it, a longer press holds it
        if (k == 'alt' && !G.vehicles?.of?.(G.me)) {
          b.at = zoomed ? -1 : performance.now();
          zoomed = !zoomed;
          return;
        }
        tap[k] = true;
        if (k in touch) touch[k] = true;
      }
      if (k != 'fire') return; // the fire thumb can also drag to aim
    }
    if (!k && e.clientX < innerWidth * .45) {
      if (move >= 0) return;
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
  el.addEventListener('pointermove', e => {
    if (e.pointerId == move) {
      let x = (e.clientX - sx) / 48, y = (e.clientY - sy) / 48;
      const l = Math.max(1, Math.hypot(x, y));
      x /= l;
      y /= l;
      touch.x = Math.abs(x) < .15 ? 0 : x;
      touch.y = Math.abs(y) < .15 ? 0 : -y;
      knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (e.pointerId == look) {
      mx += (e.clientX - px) * 2.4;
      my += (e.clientY - py) * 2.4;
      px = e.clientX;
      py = e.clientY;
    }
  });
  const up = e => {
    if (e.pointerId == move) { move = -1; touch.x = touch.y = 0; stick.hidden = true; }
    if (e.pointerId == look) look = -1;
    for (const b of el.querySelectorAll('button.on')) if (b.pid == e.pointerId) {
      b.classList.remove('on');
      if (b.dataset.k in touch) touch[b.dataset.k] = false;
      if (b.dataset.k == 'alt') { lit = null; if (b.at > 0 && performance.now() - b.at > 320) zoomed = false; }
    }
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, up);
}
