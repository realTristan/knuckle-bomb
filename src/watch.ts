// Watching: follow somebody or fly about, for a viewer of a room (net.ts calls joining) and for whoever is out.
// G.watch = { on, viewer, id, follow(id), stop(), camera(raw), joining, ghost }. A viewer has a stand-in for self
// that takes no part (ghost() after every G.start). player.ts asks camera() before using its own.
// Also the Watch button next to every Join, and "Room is full". Runs only on the watcher's screen.
// Careful: a viewer must never help to find hiders (Horror runners, props): see secret() and hides(). A new hide and
// seek mode must be added there.

import { V, clamp } from './core.ts';
import { paint } from './names.ts';
import { icon } from './icons.ts';

const OUT = 4.5,
  DIST = 6.5,
  RAD = Math.PI / 180;
const S = {
  on: false,
  viewer: false,
  free: false,
  id: null,
  yaw: 0,
  off: 0,
  pitch: -0.22,
  pos: V(),
  at: V(),
  snap: true,
  lost: 0,
  out: 0,
  side: 0,
};
const eye = V(),
  dir = V();
let G,
  box,
  E: Record<string, any> = {},
  ask,
  shown = false,
  cls = '',
  name = null,
  clock = '';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const svg = (d, extra = '') =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}${extra}</svg>`;
const EYE = svg(
  '<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/>',
  '<circle cx="12" cy="12" r="3" fill="currentColor"/>',
);
const LEFT = icon('prev', ''),
  RIGHT = icon('next', '');
const FLY = svg('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>');

// somebody only watching must not show anybody where the hiders are: no flying about, and only the hunting side
const secret = () => S.viewer && (G.mode === 'horror' || G.variants?.id === 'props');
const hides = (p) => (G.mode === 'horror' ? G.horror?.role(p.id) === 'runner' : !!G.variant?.hider?.(p));
const targets = () => {
  const l = [...G.players.values()].filter((p) => !p.dummy && p.alive && p.id !== G.me && !(secret() && hides(p)));
  // 2v2 and 3v3: down means watching a team mate, as long as one stands
  const mine = !S.viewer && G.variant?.rounds ? l.filter((p) => !G.variants.foe(G.self(), p)) : [];
  return mine.length ? mine : l;
};
function step(d) {
  const l = targets();
  S.lost = 0;
  if (!l.length) {
    S.id = null;
    return;
  }
  const i = l.findIndex((p) => p.id === S.id);
  // nobody yet: whoever leads
  S.id = (i < 0 ? l.reduce((a, b) => (b.score > a.score ? b : a)) : l[(i + d + l.length) % l.length]).id;
  S.off = 0;
}
function follow(id?) {
  if (!S.on) {
    S.snap = true;
  }
  S.on = true;
  S.free = false;
  S.lost = 0;
  S.off = 0;
  if (targets().some((p) => p.id === id)) {
    S.id = id;
  } else {
    step(0);
  }
}
function stop() {
  S.on = S.free = false;
  S.id = null;
  show(false);
}
function free() {
  if (!S.free && secret()) {
    return;
  }
  S.free = !S.free;
  if (S.free) {
    S.pos.copy(G.cam.position);
    S.yaw = G.cam.rotation.y;
    S.pitch = G.cam.rotation.x;
  } else {
    S.off = 0;
    S.pitch = -0.22;
    S.snap = true;
  }
  E.fly.setAttribute('aria-pressed', S.free);
}
// the same setting of the view as in src/player.ts
function view() {
  const cam = G.cam,
    set = clamp(G.save.data.set.fov || 85, 50, 120);
  let v = (2 * Math.atan(Math.tan((set * RAD) / 2) * 0.75)) / RAD;
  if (cam.aspect < 1) {
    v = Math.min(92, v / Math.sqrt(cam.aspect));
  }
  if (Math.abs(v - cam.fov) > 0.01) {
    cam.fov = v;
    cam.updateProjectionMatrix();
  }
}
// called by player.update in place of its own camera
function camera(raw) {
  if (!S.on) {
    return false;
  }
  const cam = G.cam,
    I = G.input,
    play = G.canPlay(),
    lx = play ? I.lookX : 0,
    ly = play ? I.lookY : 0;
  if (S.free) {
    S.yaw -= lx;
    S.pitch = clamp(S.pitch + ly, -1.5, 1.5);
    if (play) {
      const f = I.fwd * 16 * raw,
        s = I.strafe * 16 * raw,
        up = ((I.jump ? 1 : 0) - (I.slide ? 1 : 0)) * 11 * raw,
        c = Math.cos(S.pitch),
        sn = Math.sin(S.yaw),
        cs = Math.cos(S.yaw);
      const b = G.world.bounds;
      S.pos.x = clamp(S.pos.x - sn * c * f + cs * s, -b.x - 6, b.x + 6);
      S.pos.z = clamp(S.pos.z - cs * c * f - sn * s, -b.z - 6, b.z + 6);
      S.pos.y = clamp(S.pos.y + Math.sin(S.pitch) * f + up, 0.4, 80);
    }
    cam.position.copy(S.pos);
    cam.rotation.set(S.pitch, S.yaw, 0, 'YXZ');
  } else {
    let p = G.players.get(S.id);
    if (p && secret() && hides(p)) {
      p = null;
      step(1);
    }
    if (p) {
      S.off = wrap(S.off - lx);
      S.pitch = clamp(S.pitch + ly, -1.2, 0.5);
      const to = p.yaw + S.off;
      eye.copy(p.p).y += 2.5 * (p.scale || 1);
      if (S.snap) {
        S.yaw = to;
        S.at.copy(eye);
        S.snap = false;
      }
      S.yaw = wrap(S.yaw + wrap(to - S.yaw) * (1 - Math.exp(-9 * raw)));
      S.at.lerp(eye, 1 - Math.exp(-18 * raw));
      const c = Math.cos(S.pitch);
      dir.set(Math.sin(S.yaw) * c, -Math.sin(S.pitch), Math.cos(S.yaw) * c);
      let far = DIST * Math.max(1, (p.scale || 1) * 0.8);
      const hit = G.world.ray?.(S.at, dir, far + 0.4);
      if (hit) {
        far = Math.max(0.6, hit.t - 0.4);
      }
      cam.position.copy(S.at).addScaledVector(dir, far);
      cam.position.y = Math.max(0.4, cam.position.y);
      cam.rotation.set(S.pitch, S.yaw, 0, 'YXZ');
    } else {
      // nobody to follow: round the map
      S.yaw += raw * 0.12;
      cam.position.set(Math.sin(S.yaw) * 30, 20, Math.cos(S.yaw) * 30);
      cam.lookAt(0, 3, 0);
      S.snap = true;
    }
  }
  view();
  G.fx?.camera?.(cam);
  return true;
}

// ---------- a viewer ----------
// net.js: before a match is made for one (true), and when the room is left (false)
function joining(on) {
  S.viewer = on;
  if (!on) {
    stop();
  }
}
// after every G.start: my own monke stands aside. It belongs to nobody, so nothing runs or sends it
function ghost() {
  const p = G.self();
  if (p) {
    Object.assign(p, { owner: '', dummy: true, alive: false, watcher: true, respawnAt: 1e9, crown: false });
  }
  S.id = null;
  follow();
}

// ---------- the screen ----------
function build() {
  box = document.createElement('div');
  box.id = 'wa-box';
  box.hidden = true;
  box.innerHTML = `<div class="wa-top">${EYE}<b></b></div><div class="wa-bar">
    <button class="btn white sq wa-prev" data-snd="press" aria-label="Previous" data-tip="Previous player ({left})">${LEFT}</button>
    <div class="wa-who"><b></b></div>
    <button class="btn white sq wa-next" data-snd="press" aria-label="Next" data-tip="Next player ({right})">${RIGHT}</button>
    <button class="btn ink sq wa-fly" data-snd="press" aria-label="Free camera" aria-pressed="false">${FLY}</button></div>`;
  document.body.append(box);
  E = {
    top: box.querySelector('.wa-top'),
    clock: box.querySelector('.wa-top b'),
    who: box.querySelector('.wa-who b'),
    chip: box.querySelector('.wa-who'),
    fly: box.querySelector('.wa-fly'),
  };
  const press = (q, f) =>
    box.querySelector(q).addEventListener('click', (e) => {
      e.currentTarget.blur();
      f();
    });
  press('.wa-prev', () => {
    if (S.free) {
      free();
    }
    step(-1);
  });
  press('.wa-next', () => {
    if (S.free) {
      free();
    }
    step(1);
  });
  press('.wa-fly', free);
}
function show(on) {
  if (!box || shown === on) {
    return;
  }
  shown = on;
  box.hidden = !on;
  if (on) {
    name = null;
  }
}
function draw() {
  E.fly.hidden = secret();
  const p = S.free ? null : G.players.get(S.id),
    n = S.free ? 'Free camera' : p?.name || 'Nobody';
  if (n !== name) {
    name = n;
    E.who.textContent = n;
    if (p) {
      paint(E.who, p.look, '');
    } else {
      E.who.removeAttribute('style');
      E.who.className = '';
    }
    E.chip.classList.remove('wa-pop');
    void E.chip.offsetWidth;
    E.chip.classList.add('wa-pop');
  }
  E.top.hidden = !S.viewer;
  const left = G.mode == 'match' && G.endsAt < 1e8 ? Math.max(0, Math.ceil(G.endsAt - G.time)) : -1;
  const t = left < 0 ? '' : ((left / 60) | 0) + ':' + String(left % 60).padStart(2, '0');
  if (t !== clock) {
    clock = t;
    E.clock.textContent = t;
  }
}

// ---------- joining to watch ----------
function watchRoom(code) {
  const go = () => G.net.watch(code);
  if (G.ui?.ask) {
    G.ui.ask(go);
  } else {
    go();
  }
}
// a Watch button next to every Join
function buttons() {
  for (const form of document.querySelectorAll('.codes')) {
    const i = form.querySelector('input'),
      b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn white wa-watch';
    b.dataset.snd = 'start';
    b.textContent = 'Watch';
    b.dataset.tip = 'Watch this room without playing';
    b.onclick = () => {
      // too short: the form says so, as Join does
      if (i.value.length < 5) {
        return (form as HTMLFormElement).requestSubmit();
      }
      watchRoom(i.value);
    };
    form.append(b);
  }
}
// the room had no seat for me
function offer(code) {
  ask = document.createElement('div');
  ask.id = 'wa-ask';
  ask.innerHTML = `<div role="alertdialog" aria-modal="true" aria-label="Room is full"><h3>Room is full</h3><button class="btn yel big" data-snd="start">Watch</button><button class="btn white" data-snd="back">Back</button></div>`;
  const [yes, no] = ask.querySelectorAll('button');
  yes.onclick = () => {
    close();
    watchRoom(code);
  };
  no.onclick = close;
  document.body.append(ask);
  yes.focus({ preventScroll: true });
}
function close() {
  ask?.remove();
  ask = null;
}

export function init(g) {
  G = g;
  G.watch = {
    get on() {
      return S.on;
    },
    get viewer() {
      return S.viewer;
    },
    get id() {
      return S.id;
    },
    follow,
    stop,
    camera,
    joining,
    ghost,
  };
  build();
  // registered before ui.js, so Esc closes the question first
  addEventListener(
    'keydown',
    (e) => {
      if (!ask || (e.code != 'Escape' && e.code != 'Tab')) {
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      // Tab stays with the two answers
      if (e.code == 'Tab') {
        const [a, b] = ask.querySelectorAll('button');
        return void (document.activeElement === a ? b : a).focus();
      }
      G.audio?.ui?.('back');
      close();
    },
    true,
  );
  G.on('shown', buttons);
  G.on('net', ({ status, why }) => {
    const code = G.net?.offer;
    if (status == 'failed' && why == 'full' && code && !ask) {
      G.net.offer = '';
      offer(code);
    } else if (status != 'failed' && status != 'off') {
      close();
    }
  });
  G.on('started', close);
}
export function reset(g, mode) {
  if (mode == 'menu') {
    S.viewer = false;
  }
  S.on = S.free = false;
  S.id = null;
  S.out = 0;
  S.snap = true;
  show(false);
}
export function update(g, dt) {
  const raw = G.raw || dt,
    playing = G.mode != 'menu' && G.phase == 'play';
  const me = G.self(),
    c = bodyClass();
  if (c !== cls) {
    if (cls) {
      document.body.classList.remove(cls);
    }
    if (c) {
      document.body.classList.add(c);
    }
    cls = c;
  }
  if (!playing) {
    if (S.on) {
      stop();
    }
    return;
  }
  if (S.viewer) {
    if (!S.on && me?.watcher) {
      follow();
    }
  } else {
    // out for good, or for long: lava, potato, bled out. Horror has its ghosts
    const out = !!me && !me.alive && (G.mode == 'zombie' || (G.mode == 'match' && !!G.variant && !G.variants.soon(me)));
    S.out = out ? S.out + raw : 0;
    if (S.out > OUT && !S.on) {
      follow();
    }
    if (S.on && me?.alive) {
      stop();
    }
  }
  if (!S.on) {
    return show(false);
  }
  const p = G.players.get(S.id);
  // stay a moment where somebody fell, then move on
  if (!S.free && (!p || !p.alive) && (S.lost += raw) > (p ? 2 : 0.2)) {
    step(1);
  } else if (p?.alive) {
    S.lost = 0;
  }
  const I = G.input;
  if (I && G.canPlay()) {
    const side = stepOf(I);
    if (I.flingHit) {
      free();
    }
    // in a Boss raid fire still calls the rocket while I am down
    else if (!S.free && ((I.fireHit && !(G.variant && G.variants.fireTaken(G.self()))) || (side > 0 && S.side <= 0))) {
      step(1);
      G.audio?.ui?.('press');
    } else if (!S.free && (I.altHit || (side < 0 && S.side >= 0))) {
      step(-1);
      G.audio?.ui?.('press');
    }
    S.side = side;
  }
  if (S.viewer && G.cam) {
    const rig = G.cam.getObjectByName('viewmodel');
    if (rig) {
      rig.visible = false;
    }
  }
  show(!G.screen);
  if (shown) {
    draw();
  }
}

// what the page's body is marked with while not playing
function bodyClass() {
  if (G.mode == 'menu') {
    return '';
  }
  if (S.viewer) {
    return 'watching';
  }
  return S.on ? 'following' : '';
}

// the stick or A and D as one step to the next player
function stepOf(I) {
  if (S.free || Math.abs(I.strafe || 0) <= 0.5) {
    return 0;
  }
  return Math.sign(I.strafe);
}
