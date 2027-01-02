// Photo mode, from the pause menu, offline only: the game stands still, the camera flies, the monke poses, filters,
// and the picture can be saved. G.photo is made here; player.ts asks camera() before using its own.
// Parts in photo/: tables (filters, poses), scene (enter, leave, poses), camera, save, controls (the buttons).
// Careful: leave() must undo everything (stand-in, canvas filter, me.third, body class).

import { G, setG } from './photo/ctx.ts';
import { back, enter, leave, may, on } from './photo/scene.ts';
import { camera, held, touches } from './photo/camera.ts';
import { build } from './photo/controls.ts';

export function init(g) {
  setG(g);
  G.photo = {
    get on() {
      return on;
    },
    camera,
    enter,
  };
  build();
  // registered before ui.js, which would take Esc for the way home
  addEventListener(
    'keydown',
    (e) => {
      // a pad's made up keys walk the buttons (src/ui.ts), its sticks fly
      if (!on || (!e.isTrusted && e.code != 'Escape')) {
        return;
      }
      e.stopImmediatePropagation();
      if (e.code == 'Escape' || e.code == 'KeyP') {
        e.preventDefault();
        if (!e.repeat) {
          G.audio?.ui?.('back');
          back();
        }
        return;
      }
      if (e.code == 'Tab' || e.code == 'Enter' || e.ctrlKey || e.metaKey) {
        return;
      }
      if ((e.target as HTMLInputElement).type == 'range' && e.code.startsWith('Arrow')) {
        return;
      }
      if ((e.target as HTMLElement).tagName != 'BUTTON' || e.code != 'Space') {
        e.preventDefault();
      }
      held.add(e.code);
    },
    true,
  );
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => {
    held.clear();
    touches.clear();
  });
  let button = null;
  G.on('screen', ({ s }) => {
    if (on && s != 'photo') {
      leave();
    }
    if (s != 'pause') {
      return;
    }
    if (!button) {
      const before = document.querySelector('.pmain [data-act=leave]');
      if (!before) {
        return;
      }
      button = document.createElement('button');
      button.className = 'btn white';
      button.dataset.snd = 'open';
      button.dataset.act = 'photo';
      button.textContent = 'Photo';
      button.onclick = enter;
      before.before(button);
    }
    button.hidden = !may();
  });
}
export function reset() {
  leave();
}
export function update() {
  if (!on) {
    return;
  }
  const vm = G.cam.getObjectByName('viewmodel');
  if (vm) {
    vm.visible = false;
  }
}
