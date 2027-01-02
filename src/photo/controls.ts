// The buttons and sliders of photo mode, built once.

import { clamp } from '../core.ts';
import { PH } from './state.ts';
import { CROSS, FILTERS, POSES, RAD } from './tables.ts';
import { S, back, bare, frameIt, framed, hide, pick, stand } from './scene.ts';
import { save } from './save.ts';
import { move, touches } from './camera.ts';

export function build() {
  PH.box = document.createElement('div');
  PH.box.id = 'ph-box';
  PH.box.hidden = true;
  const chips = (list, k) =>
    list.map((x, i) => `<button class="btn ph-chip" data-snd="press" data-${k}="${i}">${x[0]}</button>`).join('');
  PH.box.innerHTML = `<div class="ph-frame" aria-hidden="true"><b>Monke Madness</b></div><i class="ph-light"></i>
    <button class="btn white sq ph-x" data-snd="back" aria-label="Done">${CROSS}</button>
    <div class="ph-panel">
      <p class="ph-hint"></p>
      <div class="ph-row" role="group" aria-label="Filter">${chips(FILTERS, 'f')}</div>
      <div class="ph-row ph-poses" role="group" aria-label="Pose">${chips(POSES, 'p')}</div>
      <label class="ph-slide"><span>View</span><input type="range" class="ph-fov" min="18" max="110" step="1"></label>
      <label class="ph-slide"><span>Tilt</span><input type="range" class="ph-roll" min="-45" max="45" step="1"></label>
      <div class="ph-acts"><button class="btn white ph-fr" data-snd="press" aria-pressed="false">Frame</button><button class="btn white ph-hide" data-snd="press" data-tip="Hide the buttons. Esc or a tap brings them back">Hide</button><button class="btn yel ph-save" data-snd="equip">Save</button></div>
    </div>`;
  document.body.append(PH.box);
  const q = (s) => PH.box.querySelector(s);
  PH.E = {
    hint: q('.ph-hint'),
    fov: q('.ph-fov'),
    roll: q('.ph-roll'),
    frame: q('.ph-fr'),
    poserow: q('.ph-poses'),
    filters: [...PH.box.querySelectorAll('[data-f]')],
    poses: [...PH.box.querySelectorAll('[data-p]')],
  };
  PH.E.filters.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  PH.E.poses.forEach((b, i) => b.addEventListener('click', () => stand(i)));
  PH.E.fov.addEventListener('input', () => {
    S.fov = +PH.E.fov.value;
  });
  PH.E.roll.addEventListener('input', () => {
    S.roll = PH.E.roll.value * RAD;
  });
  PH.E.frame.addEventListener('click', () => frameIt(!framed));
  q('.ph-hide').addEventListener('click', () => hide(true));
  q('.ph-save').addEventListener('click', save);
  q('.ph-x').addEventListener('click', back);
  // a pressed button must not keep Space, which flies up
  PH.box.addEventListener('click', (e) => {
    if (e.detail) {
      e.target.closest?.('button')?.blur();
    }
  });

  // drag to look. Two fingers: pinch to go, slide to step aside
  let spread = 0,
    moved = 0;
  PH.box.addEventListener('pointerdown', (e) => {
    if (e.target !== PH.box && !e.target.closest('.ph-frame')) {
      return;
    }
    PH.box.setPointerCapture?.(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    spread = 0;
    moved = 0;
  });
  PH.box.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) {
      return;
    }
    const dx = e.clientX - t.x,
      dy = e.clientY - t.y;
    t.x = e.clientX;
    t.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (touches.size == 1) {
      const k = (0.0036 * S.fov) / 60;
      S.yaw -= dx * k;
      S.pitch = clamp(S.pitch - dy * k, -1.5, 1.5);
    } else {
      const [a, b] = [...touches.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y);
      move(spread ? (d - spread) * 0.03 : 0, -dx * 0.01, dy * 0.01);
      spread = d;
    }
  });
  const up = (e) => {
    // with the controls away, a tap brings them back
    if (touches.delete(e.pointerId) && bare && !touches.size && moved < 6) {
      hide(false);
    }
    spread = 0;
  };
  PH.box.addEventListener('pointerup', up);
  PH.box.addEventListener('pointercancel', (e) => touches.delete(e.pointerId));
  PH.box.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      S.fov = clamp(S.fov + Math.sign(e.deltaY) * 3, 18, 110);
      PH.E.fov.value = S.fov;
    },
    { passive: false },
  );
}
