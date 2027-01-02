// Once a frame, before the player moves: poll the pad, then build G.input from keys, pad, touch and mouse.
// A press shorter than a frame still counts as held for that frame. With a screen open everything is zero.
import { clamp } from '../core.ts';
import { held, boundTo } from '../keys.ts';
import { S, clear, touch, down, pad, tap } from './state.ts';
import { LEVEL, HITS, BASE } from './tables.ts';
import { pollPad } from './gamepad.ts';
import { touchLook, showTouch } from './touch-buttons.ts';

// aim help when the setting says auto: none with a real mouse, most with fingers
function autoAssist(pointer: boolean) {
  if (pointer) {
    return 0;
  }
  return S.device == 'touch' ? LEVEL.high : LEVEL.medium;
}

// turning speed of the arrow keys after `raw` more seconds: softly up to `to`, quickly back to zero
function keySpeed(v: number, to: number, raw: number) {
  if (to) {
    return v + (to - v) * (1 - Math.exp(-raw / (v * to < 0 ? 0.04 : 0.2)));
  }
  return Math.abs(v) < 0.02 ? 0 : v * Math.exp(-raw / 0.035);
}

/** Every frame before the player moves: fills G.input. */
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
    S.device = 'touch';
  } else if (pad.x || pad.y || pad.lx || pad.ly) {
    S.device = 'pad';
  } else if (ax || ay) {
    S.device = 'keys';
  } else if (Math.abs(S.mx) + Math.abs(S.my) > 3) {
    S.device = 'mouse';
  }
  const pointer = S.device == 'mouse' && s.pad != 'trackpad';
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
      S.zoomed = !S.zoomed;
    }
    tap.zoom = false;
  }
  const w = G.self()?.w;
  if (w != S.zoomW || riding) {
    S.zoomW = w;
    S.zoomed = false;
  }
  // a mouse button is held. On a trackpad a key switches the zoom instead
  I.alt ||=
    touch.alt ||
    S.zoomed ||
    (held(d, 'zoom') &&
      (riding || s.pad != 'trackpad' || (!!d[boundTo('zoom')] && boundTo('zoom').startsWith('Mouse')))) ||
    !!pad.was[6];
  I.fling ||= held(d, 'fling') || !!pad.was[4];
  I.use ||= held(d, 'use') || touch.use || !!pad.was[2];
  I.power ||= held(d, 'power') || !!pad.was[5];
  I.reload ||= held(d, 'reload');
  I.emote ||= held(d, 'emote');
  I.jet = I.jump;
  I.score = held(d, 'score') || !!pad.was[8] || S.peek;

  const gain = BASE * (s.pad == 'trackpad' && !I.touch ? 1.6 : 1);
  let x = S.mx * gain,
    y = -S.my * gain;
  S.mx = S.my = 0;
  if (S.refused && !I.locked) {
    x += S.edgeX * Math.abs(S.edgeX) * 3.2 * raw;
    y -= S.edgeY * Math.abs(S.edgeY) * 1.6 * raw;
  }
  x += pad.lx * Math.abs(pad.lx) * 3.6 * raw;
  y -= pad.ly * Math.abs(pad.ly) * 2.4 * raw;
  // a tap moves a little, holding speeds up
  S.keyX = keySpeed(S.keyX, ax * 3, raw);
  S.keyY = keySpeed(S.keyY, ay * 1.7, raw);
  x += S.keyX * raw;
  y += S.keyY * raw;
  I.lookX = x * sens;
  I.lookY = y * sens * (s.invert ? -1 : 1);
}

/** At a match start: let go of everything and show or hide the touch buttons. */
export function reset() {
  clear();
  showTouch();
}
