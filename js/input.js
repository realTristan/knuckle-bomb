// Keyboard, mouse, gamepad and touch. Fills G.input once per frame.
// lookX and lookY are radians for this frame, already scaled by the settings. + = right, + = up.
import { clamp } from './core.js';

const BASE = .0022; // radians per pixel at sensitivity 1
const HITS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];
const KEYS = {
  Space: 'jump', ShiftLeft: 'slide', ShiftRight: 'slide', KeyC: 'slide', KeyF: 'fling',
  KeyE: 'use', KeyQ: 'power', KeyR: 'reload', KeyG: 'emote',
};
const down = {};                       // e.code -> held
const mouse = { fire: false, alt: false, fling: false };
const tap = {};                        // pressed since the last frame
const pad = { x: 0, y: 0, lx: 0, ly: 0, was: [], on: false, i: -1 };
const touch = { x: 0, y: 0, el: null, jump: false, slide: false, fire: false };
let mx = 0, my = 0;                    // mouse pixels since the last frame
let edgeX = 0, edgeY = 0;              // steering by mouse position when the lock is refused
let refused = false, everLocked = false, fails = 0, trying = false, retry = 0;
let wheel = 0, wheelAt = 0, G, canvas;

export function init(g) {
  G = g;
  canvas = document.getElementById('gl');
  const I = G.input = {
    fwd: 0, strafe: 0, jet: false, lookX: 0, lookY: 0, locked: false, score: false, pad: false,
    touch: matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches,
    lock, unlock, rumble, clear,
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
  const d = down, s = G.save.data.set, sens = s.sens || 1;
  I.strafe = clamp((d.KeyD || d.ArrowRight ? 1 : 0) - (d.KeyA || d.ArrowLeft ? 1 : 0) + pad.x + touch.x, -1, 1);
  I.fwd = clamp((d.KeyW || d.ArrowUp ? 1 : 0) - (d.KeyS || d.ArrowDown ? 1 : 0) + pad.y + touch.y, -1, 1);
  for (const k of HITS) {
    // a press shorter than one frame still counts as held for that frame
    I[k] = I[k + 'Hit'] = tap[k];
    tap[k] = false;
  }
  I.jump ||= !!d.Space || touch.jump || !!pad.was[0];
  I.slide ||= !!(d.ShiftLeft || d.ShiftRight || d.KeyC) || touch.slide || !!(pad.was[1] || pad.was[10]);
  I.fire ||= mouse.fire || touch.fire || !!pad.was[7];
  I.alt ||= mouse.alt || !!pad.was[6];
  I.fling ||= mouse.fling || !!d.KeyF || !!pad.was[4];
  I.use ||= !!d.KeyE || !!pad.was[2];
  I.power ||= !!d.KeyQ || !!pad.was[5];
  I.reload ||= !!d.KeyR;
  I.emote ||= !!d.KeyG;
  I.jet = I.jump;
  I.score = !!d.Tab || !!pad.was[8];

  let x = mx * BASE, y = -my * BASE;
  mx = my = 0;
  if (refused && !I.locked) {
    x += edgeX * Math.abs(edgeX) * 3.2 * raw;
    y -= edgeY * Math.abs(edgeY) * 1.6 * raw;
  }
  x += pad.lx * Math.abs(pad.lx) * 3.6 * raw;
  y -= pad.ly * Math.abs(pad.ly) * 2.4 * raw;
  I.lookX = x * sens;
  I.lookY = y * sens * (s.invert ? -1 : 1);
}

export function reset() { clear(); showTouch(); }

// let go of everything, so nothing sticks after a menu, alt tab or lost focus
function clear() {
  for (const k in down) down[k] = false;
  for (const k in tap) tap[k] = false;
  mouse.fire = mouse.alt = mouse.fling = false;
  touch.x = touch.y = mx = my = edgeX = edgeY = wheel = 0;
  touch.jump = touch.slide = touch.fire = false;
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
  if (document.pointerLockElement) document.exitPointerLock();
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
  G.input.locked = on;
  if (on) {
    everLocked = true;
    refused = false;
    fails = 0;
    canvas.style.cursor = '';
    if (!G.canPlay()) unlock();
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
  if (e.ctrlKey || e.metaKey) return; // browser shortcuts stay browser shortcuts
  if (/^F\d+$/.test(e.code)) return;
  e.preventDefault();
  const fresh = !e.repeat && !down[e.code];
  down[e.code] = true;
  if (!fresh) return;
  const k = KEYS[e.code];
  if (k) tap[k] = true;
  const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (n) pickWeapon(n[1] - 1);
}

// mouse
function button(b, on) {
  const k = b == 0 ? 'fire' : b == 2 ? 'alt' : b == 1 || b == 3 || b == 4 ? 'fling' : null;
  if (!k) return;
  mouse[k] = on;
  if (on) tap[k] = true;
}
function mousedown(e) {
  if (!G.canPlay() || G.input.touch || e.target.closest?.('button, a, input, select, textarea')) return;
  e.preventDefault(); // no text selection, no middle click scroll
  if (!G.input.locked && !refused) {
    const first = fails == 0;
    lock();
    if (first) return; // the click that grabs the mouse does not shoot
  }
  button(e.button, true);
}
function mousemove(e) {
  if (!G.canPlay() || G.input.touch) return;
  // a release outside the window never arrives
  if (!(e.buttons & 1)) mouse.fire = false;
  if (!(e.buttons & 2)) mouse.alt = false;
  const x = e.movementX || 0, y = e.movementY || 0;
  if (Math.abs(x) < 600 && Math.abs(y) < 600) { mx += x; my += y; } // some browsers report wild jumps
  if (!G.input.locked) {
    edgeX = edge(e.clientX / innerWidth);
    edgeY = edge(e.clientY / innerHeight);
  }
}
const edge = k => k < .22 ? clamp((k - .22) / .2, -1, 0) : k > .78 ? clamp((k - .78) / .2, 0, 1) : 0;

function onWheel(e) {
  if (!G.canPlay()) return;
  e.preventDefault();
  const t = performance.now();
  if (t - wheelAt > 250) wheel = 0;
  wheel += e.deltaMode ? e.deltaY * 40 : e.deltaY;
  if (Math.abs(wheel) < 40 || t - wheelAt < 110) return;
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
    if (!hit || !play) continue;
    if (PADTAP[i]) tap[PADTAP[i]] = true;
    if (i == 2) tap.reload = true;
    if (i == 3 || i == 15) cycle(1);
    if (i == 14) cycle(-1);
    if (i == 9) { pause(); play = false; }
  }
  if (any) pad.on = G.input.pad = true;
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
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
};
const LABEL = { fire: 'Fire', jump: 'Jump', fling: 'Fling', slide: 'Slide', swap: 'Swap weapon', pause: 'Pause' };
function showTouch() {
  if (touch.el) touch.el.hidden = !G.canPlay();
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
  const stick = el.querySelector('#stick'), knob = stick.firstChild;
  let move = -1, look = -1, sx = 0, sy = 0, px = 0, py = 0;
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
    }
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, up);
}
