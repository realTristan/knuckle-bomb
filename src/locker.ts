// The locker: where you dress your monke and your guns, with a 3D stage where both can be thrown about and shot.
// This file is the front door: G.locker, the life of the screen (open, every frame, leave) and what other files import.
// The parts are in src/locker/:
//   state.ts    the choices of the open page (S), shared by all of them
//   panel.ts    builds the page and opens a tab      cards.ts, name.ts, weapons.ts, upgrades.ts  what is on the tabs
//   refresh.ts  marks the page after every press     choose.ts  what a press saves and wears
//   things.ts   the stage and its two things (ST)    stage.ts   builds and dresses it
//   hands.ts    drag and throw   motion.ts  springs and flight   fire.ts  the Fire button and hits on your monke
//   monke.ts    the models on show, used by many screens        pictures.ts  every card picture in the game
// locker.fire.ts is the weapon that really shoots on the stage, extras/locker.ts the Extras tab.
//
// Called by: main.ts (init, update every frame), ui.ts and many screens (pictures, monkes, G.locker).
// Everything runs on the own screen only. It reads and writes G.save.data (load, skin, skins, fit, char, tag, title,
// streaksOff) and through choose.ts the look of your own player in a running match.
//
// Careful: the page and the stage are built once and reused. stop() must put back everything a visit changed, and the
// renderer's viewport, or the next visit (or the game) starts wrong.
import { G, GUNS, V } from './core.ts';
import { HEAT } from './toon.ts';
import { MORE } from './guns/index.ts';
import { owns } from './road.ts';
import { demo } from './skins/i.live.ts';
import { pic, setPic, request, snapSome } from './locker/pictures.ts';
import { showMonke } from './locker/monke.ts';
import { ST, view, FIRE, smoke } from './locker/things.ts';
import { build, layout, dress, guns } from './locker/stage.ts';
import { step, bump, monkeState } from './locker/motion.ts';
import {
  track,
  fireStep,
  stepHits,
  armStep,
  endDue,
  endStep,
  stopEnd,
  trigger,
  release,
  calmDown,
} from './locker/fire.ts';
import { dom, openTab } from './locker/panel.ts';
import { wear, tryOn } from './locker/choose.ts';
import { showUps } from './locker/upgrades.ts';
import { S, LONG, hold } from './locker/state.ts';
import type { LockerApi } from './types/shop.ts';

export { showMonke, showGun } from './locker/monke.ts';
export { pic, setPic, lazy, here, made, snapSome } from './locker/pictures.ts';
export { LOCK, TICK, BANANA } from './locker/state.ts';

/** longest slice of time the springs are moved by, in seconds */
const SLICE = 0.0125;
const tmp = V();

// Esc is one step back: out of the upgrades first. Added as this file loads, so it comes before the keys of the menu.
// An open question has Esc for itself
addEventListener(
  'keydown',
  (e) => {
    if (e.code != 'Escape' || !G?.locker?.active || !S.upping || document.querySelector('.popover:not([hidden])')) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) {
      return;
    }
    G.audio?.ui?.('back');
    showUps(false);
  },
  true,
);

// G.locker. The parts after fire are for the tests
function api(): LockerApi {
  return {
    active: false,
    pic,
    setPic,
    showMonke,
    wear,
    // where the two things are and what the Fire button does
    state: () =>
      [ST.M, ST.N].map((o) => ({ mode: o.mode, x: o.p.x, y: o.p.y, hw: view.hw, top: 1.8 + view.hh, back: o.back })),
    get fire() {
      return { on: FIRE.on, k: FIRE.k, shots: FIRE.shots };
    },
    // any weapon by key, the button, and what is going on on the stage
    arm(k) {
      hold(k);
      dress('gun');
    },
    press(on) {
      if (on) {
        trigger();
      } else {
        release();
      }
    },
    get stage() {
      return { held: ST.arm.held, busy: ST.arm.busy, flying: ST.arm.flying, hits: ST.arm.count.hits };
    },
    open() {
      G.setScreen('locker');
    },
    // straight to one page of it
    tab(k) {
      S.tab = k;
      G.setScreen('locker');
    },
    // the beta tester rewards, on the outfit page
    beta() {
      S.tab = 'fit';
      S.toBeta = true;
      G.setScreen('locker');
    },
    preview(i) {
      S.tab = 'skin';
      G.setScreen('locker');
      if (!owns('skin', i)) {
        tryOn(i);
      }
      const c = S.cards.find((b) => b._i == i);
      if (c) {
        const list = S.els.cards;
        list.scrollTop = c.offsetTop - (list.clientHeight - c.offsetHeight) / 2;
      }
    },
    close() {
      if (G.ui?.back) {
        G.ui.back();
      } else {
        G.setScreen('home');
      }
    },
  };
}
export function init(_g) {
  const L = api();
  G.locker = L;
  // warm up the pictures the menus and the HUD need first
  const d = G.save.data;
  for (const k of [...d.load, ...GUNS.slice(0, LONG)]) {
    if (!MORE[k]) {
      request(`gun:${k}:0`);
    }
  }
  G.on('screen', ({ s }) => {
    if (s == 'locker') {
      start();
    } else if (L.active) {
      stop();
    }
  });
  G.on('resize', () => {
    if (L.active) {
      layout();
    }
  });
}
function start() {
  if (!ST.scene) {
    build();
  }
  if (!S.root) {
    dom();
  }
  S.slot = 0;
  G.locker.active = true;
  openTab(S.tab);
  layout();
  G.fx?.clear?.();
  // the words and marks of the game left on the overlay canvas go
  const c = document.getElementById('fx') as HTMLCanvasElement,
    x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, c.width, c.height);
}
// back on their stands, still and unsquashed
function standStill() {
  for (const o of [ST.M, ST.N]) {
    o.mode = 'rest';
    o.p.copy(o.home);
    o.v.set(0, 0, 0);
    o.yawV = o.ax = o.axv = o.ay = o.ayv = o.kick = o.back = 0;
  }
}
function stop() {
  const { M } = ST;
  G.locker.active = false;
  if (ST.ending) {
    stopEnd();
  }
  ST.due = null;
  calmDown();
  ST.arm.clear();
  ST.gun.g.visible = true;
  FIRE.k = 1;
  M.small = M.up = M.flip = 0;
  M.show.g.rotation.z = 0;
  ST.grab = null;
  ST.el.classList.remove('grab', 'over');
  standStill();
  M.actT = 0;
  ST.puffs.length = 0;
  S.extras?.leave();
  M.show.g.position.set(0, -M.half, 0);
  M.show.g.visible = true;
  // only the gun on show is kept for the next visit
  for (const [k, v] of guns) {
    if (v != ST.gun) {
      guns.delete(k);
    }
  }
  G.gl.setScissorTest(false);
  G.gl.setViewport(0, 0, G.W, G.H);
}
// draws the monke: what anim.js plays, changed by what the Extras tab shows off
function moveMonke(raw: number) {
  const { M } = ST,
    ex = S.extras.tick(raw, ST.scene, tmp.set(M.p.x, M.p.y - M.half, M.p.z)),
    st = monkeState(),
    still = M.mode == 'rest';
  st.dance = null;
  if (still && ex.dance) {
    st.play = 'dance';
    st.dance = ex.dance;
  }
  if (still && ex.fly) {
    st.play = null;
    st.move = 'jet';
  }
  if (ex.kneel) {
    st.play = 'dance';
    st.dance = 'kneel';
  }
  if (ex.crawl) {
    st.play = null;
    st.move = 'climb';
    st.v = tmp.set(0, 5, 0);
    st.pitch = ex.look;
  }
  endDue();
  if (ST.ending) {
    endStep(raw);
    return;
  }
  const g = M.show.g;
  g.position.set(ex.x, ex.y - M.half, ex.z);
  g.visible = !ex.hide;
  g.rotation.y = ex.turn;
  g.rotation.order = 'YXZ';
  g.rotation.x = ex.lean;
  g.scale.set(ex.thin, ex.tall, ex.thin);
  M.show.tick(raw, st);
}
function moveGun(raw: number) {
  // its mesh was still on the way
  if (!ST.gun.m && G.assets.has(S.gunKey)) {
    ST.N.body.remove(ST.gun.g);
    guns.delete(ST.gun.id);
    ST.gun = null;
    dress();
  }
  const gun = ST.gun;
  if (gun.m?.live) {
    demo(gun.m, S.gunKey);
  }
  gun.animate(performance.now() / 1000);
  if (gun.m?.spin) {
    gun.m.spin.rotation.z += raw * (FIRE.on ? 34 : 1 + ST.N.kick * 30);
  }
}
/** Every frame. raw: real seconds, not slowed by hit stop. Draws the stage itself while the locker is open. */
export function update(_g, raw: number) {
  if (!G.locker.active) {
    return;
  }
  HEAT.value = 0.5 + 0.5 * Math.sin(performance.now() * 0.0015);
  track(raw);
  fireStep(raw);
  stepHits(raw);
  // short fixed steps keep the springs steady on slow machines
  const n = Math.max(1, Math.ceil(raw / SLICE));
  for (let i = 0; i < n; i++) {
    step(ST.M, raw / n);
    step(ST.N, raw / n);
    bump();
  }
  moveMonke(raw);
  moveGun(raw);
  smoke(raw);
  armStep(raw);
  ST.fx.write(ST.puffs, ST.cam);
  snapSome();
  G.gl.render(ST.scene, ST.cam);
}
