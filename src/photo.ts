// Photo mode, from the pause screen of a game on my own: everything stands still, the camera flies, my monke strikes
// a pose, and the picture is saved as a PNG.
import { V, clamp, skinOf } from './core.ts';
import { showMonke } from './locker.ts';
import { icon } from './icons.ts';

// each filter as CSS functions, so the screen and the saved picture can do the very same
const FILTERS = [
  ['None', []],
  [
    'Comic',
    [
      ['saturate', 1.7],
      ['contrast', 1.3],
    ],
  ],
  [
    'Noir',
    [
      ['grayscale', 1],
      ['contrast', 1.4],
    ],
  ],
  [
    'Old film',
    [
      ['sepia', 0.85],
      ['contrast', 0.92],
      ['brightness', 1.06],
    ],
  ],
  [
    'Candy',
    [
      ['hue-rotate', -20],
      ['saturate', 1.5],
      ['brightness', 1.1],
    ],
  ],
  [
    'Frost',
    [
      ['sepia', 0.5],
      ['hue-rotate', 170],
      ['saturate', 1.3],
    ],
  ],
  [
    'Toxic',
    [
      ['hue-rotate', 75],
      ['saturate', 1.9],
      ['contrast', 1.15],
    ],
  ],
];
const css = (ops) => ops.map(([k, v]) => `${k}(${v}${k == 'hue-rotate' ? 'deg' : ''})`).join(' ');
// name, emote of js/anim.js or how to stand, and with the gun or without
const POSES = [
  ['Stand', {}, true],
  ['Wave', { emote: 'wave' }],
  ['Flex', { emote: 'flex' }],
  ['Point', { emote: 'point' }],
  ['Laugh', { emote: 'laugh' }],
  ['Floss', { emote: 'floss' }],
  ['Disco', { emote: 'disco' }],
  ['Cheer', { play: 'victory' }],
  ['Sad', { play: 'sad' }],
  ['Jump', { move: 'air' }, true],
  ['Gone', null],
];
const RAD = Math.PI / 180;
const held = new Set(),
  touches = new Map(),
  at = V(),
  fwd = V();
let G,
  box,
  E = {},
  on = false,
  bare = false,
  framed = false,
  rig = null,
  filter = 0,
  pose = 0,
  third = false;
const S = { p: V(), yaw: 0, pitch: 0, roll: 0, fov: 60 };

const may = () => !G.online && G.mode != 'menu' && G.phase == 'play';

function stand(i) {
  pose = i;
  E.poses.forEach((b, j) => b.setAttribute('aria-pressed', j == i));
  if (!rig) {
    return;
  }
  const [, how, armed] = POSES[i],
    a = rig.m.anim;
  rig.m.g.visible = !!how;
  if (!how) {
    return;
  }
  a.revive();
  if (rig.gun) {
    rig.gun.visible = !!armed;
  }
  if (rig.second) {
    rig.second.visible = !!armed;
  }
  const state = {
    v: V(0, how.move == 'air' ? 5 : 0, 0),
    yaw: rig.yaw,
    pitch: 0,
    move: how.move || 'ground',
    fire: false,
    gun: armed ? rig.w : null,
    scale: rig.scale,
    steer: 0,
    fx: null,
    play: how.play || (how.emote || how.move ? null : 'rest'),
  };
  if (how.emote) {
    a.emote(how.emote);
  }
  // run the pose on to a good moment, then leave it there
  for (let n = 0; n < (how.emote ? 20 : 45); n++) {
    a.update(1 / 30, state);
  }
}
function makeRig(me) {
  const m = showMonke(me.look),
    scale = me.scale || 1;
  m.g.position.copy(me.p);
  m.g.rotation.y = me.yaw + Math.PI;
  m.g.scale.setScalar(scale);
  G.scene.add(m.g);
  const r = { m, w: me.w, yaw: me.yaw, scale, gun: null, second: null };
  if (me.w) {
    const o = (r.gun = G.assets.gun(me.w, skinOf(me.look, me.w)));
    m.anim.hold.add(o);
    if (o.second) {
      r.second = o.second;
      m.anim.hold2.add(o.second);
      o.second.position.set(0, 0, 0);
      o.second.rotation.set(0, 0, 0);
    }
  }
  return r;
}
function enter() {
  if (on || !may()) {
    return;
  }
  const me = G.self(),
    cam = G.cam;
  on = true;
  bare = false;
  held.clear();
  touches.clear();
  S.p.copy(cam.position);
  S.yaw = cam.rotation.y;
  S.pitch = cam.rotation.x;
  S.roll = 0;
  S.fov = 55;
  if (me?.alive && !G.vehicles?.of?.(me.id)) {
    rig = makeRig(me);
    third = !!me.third;
    me.third = false;
    // step out in front of my monke and look back at him
    at.copy(me.p).y += 2.2;
    fwd.set(-Math.sin(me.yaw), 0.12, -Math.cos(me.yaw)).normalize();
    const hit = G.world.ray?.(at, fwd, 8),
      d = hit ? Math.max(1.5, hit.t - 0.5) : 7.5;
    S.p.copy(at).addScaledVector(fwd, d);
    S.yaw = me.yaw + Math.PI;
    S.pitch = -0.12;
  }
  box.hidden = false;
  box.classList.remove('ph-bare');
  document.body.classList.add('ph-on');
  E.fov.value = S.fov;
  E.roll.value = 0;
  pick(0);
  stand(0);
  E.poserow.hidden = !rig;
  E.hint.textContent = G.input?.touch
    ? 'Drag to look, pinch to fly'
    : G.input?.pad
      ? 'Sticks to fly and look, triggers for height'
      : 'Drag to look. WASD, Q and E to fly';
  G.setScreen('photo');
}
function leave() {
  if (!on) {
    return;
  }
  on = false;
  if (rig) {
    rig.m.drop();
    rig = null;
    const me = G.self();
    if (me) {
      me.third = third;
    }
  }
  G.gl.domElement.style.filter = '';
  box.hidden = true;
  document.body.classList.remove('ph-on');
}
// one step back: first the controls come back, then the pause screen
function back() {
  G.audio?.ui?.('back');
  if (bare) {
    return hide(false);
  }
  leave();
  G.setScreen('pause');
}
function hide(v) {
  bare = v;
  box.classList.toggle('ph-bare', v);
}
function pick(i) {
  filter = i;
  G.gl.domElement.style.filter = css(FILTERS[i][1]);
  E.filters.forEach((b, j) => b.setAttribute('aria-pressed', j == i));
}
function frameIt(v) {
  framed = v;
  box.classList.toggle('ph-framed', v);
  E.frame.setAttribute('aria-pressed', v);
}

// ---------- the camera, called by player.update in place of its own ----------
function move(f, s, u) {
  const c = Math.cos(S.pitch),
    sn = Math.sin(S.yaw),
    cs = Math.cos(S.yaw),
    b = G.world.bounds;
  S.p.x = clamp(S.p.x - sn * c * f + cs * s, -b.x - 8, b.x + 8);
  S.p.z = clamp(S.p.z - cs * c * f - sn * s, -b.z - 8, b.z + 8);
  S.p.y = clamp(S.p.y + Math.sin(S.pitch) * f + u, 0.3, 80);
}
function camera(raw) {
  if (!on) {
    return false;
  }
  const k = (...c) => (c.some((x) => held.has(x)) ? 1 : 0),
    v = 8 * raw;
  // sticks: left flies, right looks, the triggers go up and down
  const s = G.input?.pad && G.input.stick,
    up = s ? !!s.was[7] - !!s.was[6] : 0;
  if (s) {
    S.yaw -= s.lx * 2 * raw;
    S.pitch = clamp(S.pitch - s.ly * 1.6 * raw, -1.5, 1.5);
  }
  move(
    (k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + (s ? s.y : 0)) * v,
    (k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + (s ? s.x : 0)) * v,
    (k('KeyE', 'Space') - k('KeyQ', 'ShiftLeft', 'ShiftRight') + up) * v,
  );
  const cam = G.cam;
  cam.position.copy(S.p);
  cam.rotation.set(S.pitch, S.yaw, S.roll, 'YXZ');
  if (cam.view) {
    cam.clearViewOffset();
  }
  if (Math.abs(cam.fov - S.fov) > 0.01) {
    cam.fov = S.fov;
    cam.updateProjectionMatrix();
  }
  G.fx?.camera?.(cam);
  return true;
}

// ---------- saving ----------
const matrix = (k, v) => {
  if (k == 'hue-rotate') {
    const c = Math.cos(v * RAD),
      s = Math.sin(v * RAD);
    return [
      0.213 + c * 0.787 - s * 0.213,
      0.715 - c * 0.715 - s * 0.715,
      0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143,
      0.715 + c * 0.285 + s * 0.14,
      0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787,
      0.715 - c * 0.715 + s * 0.715,
      0.072 + c * 0.928 + s * 0.072,
    ];
  }
  if (k == 'sepia') {
    const a = 1 - v;
    return [
      0.393 + 0.607 * a,
      0.769 - 0.769 * a,
      0.189 - 0.189 * a,
      0.349 - 0.349 * a,
      0.686 + 0.314 * a,
      0.168 - 0.168 * a,
      0.272 - 0.272 * a,
      0.534 - 0.534 * a,
      0.131 + 0.869 * a,
    ];
  }
  const a = k == 'grayscale' ? 1 - v : v;
  return [
    0.213 + 0.787 * a,
    0.715 - 0.715 * a,
    0.072 - 0.072 * a,
    0.213 - 0.213 * a,
    0.715 + 0.285 * a,
    0.072 - 0.072 * a,
    0.213 - 0.213 * a,
    0.715 - 0.715 * a,
    0.072 + 0.928 * a,
  ];
};
// not every browser can filter a canvas, so the pixels are worked out here
function apply(c, w, h, ops) {
  if (!ops.length) {
    return;
  }
  const img = c.getImageData(0, 0, w, h),
    d = img.data;
  for (const [k, v] of ops) {
    if (k == 'contrast' || k == 'brightness') {
      const add = k == 'contrast' ? 127.5 * (1 - v) : 0;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * v + add;
        d[i + 1] = d[i + 1] * v + add;
        d[i + 2] = d[i + 2] * v + add;
      }
    } else {
      const m = matrix(k, v);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2];
        d[i] = m[0] * r + m[1] * g + m[2] * b;
        d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
        d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
      }
    }
  }
  c.putImageData(img, 0, 0);
}
function drawFrame(c, w, h) {
  const u = Math.min(w, h) / 100;
  c.lineJoin = 'round';
  c.strokeStyle = '#fff6e6';
  c.lineWidth = u * 5;
  c.strokeRect(0, 0, w, h);
  c.strokeStyle = '#1c1230';
  c.lineWidth = u * 0.9;
  c.strokeRect(u * 2.5, u * 2.5, w - u * 5, h - u * 5);
  c.save();
  c.translate(w - u * 6, h - u * 7);
  c.rotate(-0.06);
  c.font = `${u * 6.5}px Bungee, Impact, sans-serif`;
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.lineWidth = u * 2.2;
  c.strokeText('KNUCKLE BOMB', 0, 0);
  c.fillStyle = '#ffcb1f';
  c.fillText('KNUCKLE BOMB', 0, 0);
  c.restore();
}
function save() {
  const gl = G.gl,
    src = gl.domElement;
  // the picture is only there to be read right after it was drawn
  gl.render(G.scene, G.cam);
  G.horror?.after?.(gl, 0);
  const out = document.createElement('canvas'),
    w = (out.width = src.width),
    h = (out.height = src.height);
  const c = out.getContext('2d', { willReadFrequently: true });
  c.drawImage(src, 0, 0);
  apply(c, w, h, FILTERS[filter][1]);
  if (framed) {
    drawFrame(c, w, h);
  }
  box.classList.remove('ph-flash');
  void box.offsetWidth;
  box.classList.add('ph-flash');
  out.toBlob((b) => {
    if (!b) {
      return G.ui?.toast?.('Could not save');
    }
    const a = document.createElement('a'),
      d = new Date();
    a.href = URL.createObjectURL(b);
    a.download = `knuckle-bomb-${d.toISOString().slice(0, 10)}-${d.getTime() % 100000}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }, 'image/png');
}

// ---------- controls ----------
const CROSS = icon('cross', '');
function build() {
  box = document.createElement('div');
  box.id = 'ph-box';
  box.hidden = true;
  const chips = (list, k) =>
    list.map((x, i) => `<button class="btn ph-chip" data-snd="press" data-${k}="${i}">${x[0]}</button>`).join('');
  box.innerHTML = `<div class="ph-frame" aria-hidden="true"><b>Knuckle Bomb</b></div><i class="ph-light"></i>
    <button class="btn white sq ph-x" data-snd="none" aria-label="Done">${CROSS}</button>
    <div class="ph-panel">
      <p class="ph-hint"></p>
      <div class="ph-row" role="group" aria-label="Filter">${chips(FILTERS, 'f')}</div>
      <div class="ph-row ph-poses" role="group" aria-label="Pose">${chips(POSES, 'p')}</div>
      <label class="ph-slide"><span>View</span><input type="range" class="ph-fov" min="18" max="110" step="1"></label>
      <label class="ph-slide"><span>Tilt</span><input type="range" class="ph-roll" min="-45" max="45" step="1"></label>
      <div class="ph-acts"><button class="btn white ph-fr" data-snd="press" aria-pressed="false">Frame</button><button class="btn white ph-hide" data-snd="press" data-tip="Hide the buttons. Esc or a tap brings them back">Hide</button><button class="btn yel ph-save" data-snd="equip">Save</button></div>
    </div>`;
  document.body.append(box);
  const q = (s) => box.querySelector(s);
  E = {
    hint: q('.ph-hint'),
    fov: q('.ph-fov'),
    roll: q('.ph-roll'),
    frame: q('.ph-fr'),
    poserow: q('.ph-poses'),
    filters: [...box.querySelectorAll('[data-f]')],
    poses: [...box.querySelectorAll('[data-p]')],
  };
  E.filters.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  E.poses.forEach((b, i) => b.addEventListener('click', () => stand(i)));
  E.fov.addEventListener('input', () => {
    S.fov = +E.fov.value;
  });
  E.roll.addEventListener('input', () => {
    S.roll = E.roll.value * RAD;
  });
  E.frame.addEventListener('click', () => frameIt(!framed));
  q('.ph-hide').addEventListener('click', () => hide(true));
  q('.ph-save').addEventListener('click', save);
  q('.ph-x').addEventListener('click', back);
  // a pressed button must not keep Space, which flies up
  box.addEventListener('click', (e) => {
    if (e.detail) {
      e.target.closest?.('button')?.blur();
    }
  });

  // drag to look. Two fingers: pinch to go, slide to step aside
  let spread = 0,
    moved = 0;
  box.addEventListener('pointerdown', (e) => {
    if (e.target !== box && !e.target.closest('.ph-frame')) {
      return;
    }
    box.setPointerCapture?.(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    spread = 0;
    moved = 0;
  });
  box.addEventListener('pointermove', (e) => {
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
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', (e) => touches.delete(e.pointerId));
  box.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      S.fov = clamp(S.fov + Math.sign(e.deltaY) * 3, 18, 110);
      E.fov.value = S.fov;
    },
    { passive: false },
  );
}

export function init(g) {
  G = g;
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
      // a pad's made up keys walk the buttons (js/ui.js), its sticks fly
      if (!on || (!e.isTrusted && e.code != 'Escape')) {
        return;
      }
      e.stopImmediatePropagation();
      if (e.code == 'Escape' || e.code == 'KeyP') {
        e.preventDefault();
        if (!e.repeat) {
          back();
        }
        return;
      }
      if (e.code == 'Tab' || e.code == 'Enter' || e.ctrlKey || e.metaKey) {
        return;
      }
      if (e.target.type == 'range' && e.code.startsWith('Arrow')) {
        return;
      }
      if (e.target.tagName != 'BUTTON' || e.code != 'Space') {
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
