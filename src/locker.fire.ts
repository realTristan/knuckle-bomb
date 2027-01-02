// The locker's Fire button is a very small match: the game's own trigger, hands, flying things and effects run
// against your monke on the stage. For one step at a time G looks like that match, then everything is put back.
//
// Called by: src/locker/stage.ts (makeStage) and fire.ts (press, step). Own screen only.
// Careful: while a step runs, fields of G are swapped for stage ones. Every swap must be undone even when a weapon
// throws, or the real match goes on with the locker's world. A new thing a weapon reads from G belongs in that swap.
import * as THREE from 'three';
import { G, V, makePlayer } from './core.ts';
import { update as arsenal, later } from './weapons.ts';
import { spareView } from './weapons/view.ts';
import { live, owners, pool, clearShots, tip, onBlast } from './weapons/shots.ts';
import { onBoom, effects, forget } from './weapons/combat.ts';
import { borrow, stageStep } from './fx.ts';
import { AMMO } from './skins/ammo.ts';

const ME = 'lk',
  IT = 'lkt',
  FLOOR = -0.3,
  TAIL = 5,
  PACE = 0.45;
const shotsHeld = [],
  poolHeld = {},
  laterHeld = [];
// take the contents of a list out and put others in
const trade = (list, other) => {
  const out = list.splice(0, list.length, ...other);
  other.length = 0;
  other.push(...out);
};
function tradePool() {
  const was = { ...pool };
  for (const k in pool) {
    delete pool[k];
  }
  Object.assign(pool, poolHeld);
  for (const k in poolHeld) {
    delete poolHeld[k];
  }
  Object.assign(poolHeld, was);
}

// ---------- walls round the stage, so nothing flies off for ever
const box = { x: 6, top: 6, back: -3.5, front: 5 };
const hit = { t: 0, p: V(), n: V(), kind: 'block', b: null };
const world = {
  ray(o, d, max) {
    let t = max,
      axis = null,
      side = 0;
    const wall = (a, lo, hi) => {
      if (Math.abs(d[a]) < 1e-6) {
        return;
      }
      const at = d[a] > 0 ? hi : lo,
        u = Math.max(0, (at - o[a]) / d[a]);
      if (u < t) {
        t = u;
        axis = a;
        side = d[a] > 0 ? -1 : 1;
      }
    };
    wall('x', -box.x, box.x);
    wall('y', FLOOR, box.top);
    wall('z', box.back, box.front);
    if (!axis) {
      return null;
    }
    hit.t = t;
    hit.p.copy(o).addScaledVector(d, t);
    hit.n.set(0, 0, 0)[axis] = side;
    hit.kind = axis == 'y' && side > 0 ? 'floor' : 'block';
    return hit;
  },
  ground: () => FLOOR,
  solid: (x, y, z) => y < FLOOR || y > box.top || Math.abs(x) > box.x || z < box.back || z > box.front,
  collide(p, r, h, v) {
    const ground = p.y <= FLOOR;
    if (ground) {
      p.y = FLOOR;
      if (v.y < 0) {
        v.y = 0;
      }
    }
    p.x = Math.max(-box.x, Math.min(box.x, p.x));
    return { ground, wallN: null, ceil: false };
  },
  chip() {},
  blast: () => 0,
};

// o: scene, cam (the locker's), mount (what the gun hangs from), monke() = {p, away}, struck(h), status(kind, seconds), late()
export function makeStage(o) {
  const vs = new THREE.Group();
  vs.rotation.y = Math.PI;
  vs.visible = false;
  o.mount.add(vs);
  const view = spareView(vs);
  const eyes = new THREE.PerspectiveCamera(62, 1.6, 0.1, 100);
  const me = makePlayer({ id: ME, owner: ME }),
    it = makePlayer({ id: IT, owner: ME }),
    list = [it];
  const players = new Map([
      [ME, me],
      [IT, it],
    ]),
    myTip = { on: false, p: V(), q: V() };
  const input = { fire: false, alt: false, powerHit: false, reloadHit: false };
  const body = { view: {}, knock() {}, teleport() {}, zoom: 0 };
  let fx = null,
    real = null,
    home = null,
    clock = 1000,
    since = 99,
    last = -9,
    busy = false,
    gun = '';
  const S: Record<string, any> = {};
  const count = { shots: 0, hits: 0 };

  const rules = {
    hit(t, dmg, h) {
      if (t !== it || !it.alive) {
        return;
      }
      count.hits++;
      const k = Math.max(0.1, Math.min(1, 0.08 + dmg * 0.012 + (h.knock > 24 ? 0.2 : 0)));
      const e = AMMO[me.look.skin];
      o.struck({ d: h.dir, k, c: e ? e.pal : ['#fff3a0', '#ff9a1f'] });
      effects(it, { to: IT, by: ME, w: h.w, dmg }, me);
    },
    status(p, k, t) {
      if (p === it) {
        it.st[k] = G.time + t;
        o.status(k, t);
      }
    },
    smashed() {},
  };
  function send(t, d) {
    if (t == 'boom') {
      const p = V(...d.p);
      onBlast(p, d);
      onBoom(p, { ...d, r: Math.min(d.r, 34) });
    }
    if (t == 'status' && d.id === IT) {
      delete it.st[d.k];
    }
  }
  // the real effects, kept small enough for the stage and without what moves the whole screen
  function effectsFor(f) {
    if (!f) {
      return null;
    }
    const none = () => {};
    return Object.assign({}, f, {
      spread: 0,
      shake: none,
      punch: none,
      pop: none,
      hitmark: none,
      flash: none,
      scope: none,
      banana: none,
      camera: none,
      // Careful: a nuke's mushroom is drawn at its own size whatever r says, and once covered the title and the tabs
      explode: (p, r = 3.5, q = {}) => f.explode(p, Math.min(r, 1.7), { ...q, nuke: 0 }),
      blast: (p, r) => f.blast(p, Math.min(r, 1.7)),
      ring: (p, R, d, c, flat) => f.ring(p, Math.min(R, 3), d, c, flat),
      splat: (p, c, s = 3) => f.splat(p, c, Math.min(s, 2)),
    });
  }
  // your own ears: nothing is far away in here
  const sounds = {
    play: (n, q: { own?: boolean; pitch?: number; [k: string]: any } = {}) =>
      real?.play?.(n, { ...q, p: undefined, own: q.own ?? true, pitch: (q.pitch || 1) * (n === gun ? o.late() : 1) }),
    ui: (n) => real?.ui?.(n),
    get beat() {
      return real?.beat;
    },
    get intensity() {
      return real?.intensity || 0;
    },
  };

  function inside(f) {
    if (G.fx !== fx?.of) {
      fx = G.fx ? { of: G.fx, mine: effectsFor(G.fx) } : null;
    }
    real = G.audio;
    Object.assign(S, {
      me: ME,
      mode: 'practice',
      phase: 'play',
      screen: null,
      online: false,
      isHost: true,
      time: clock,
      grav: 1,
      air: 1,
      shotPace: PACE,
      scene: o.scene,
      cam: eyes,
      world,
      players,
      targets: () => list,
      target: (id) => players.get(id),
      rules,
      send,
      input,
      player: body,
      fx: fx?.mine,
      audio: real && sounds,
      hitstop() {},
      thirdPerson: false,
      vehicles: undefined,
      monkes: undefined,
      chaos: undefined,
      horror: undefined,
      zombies: undefined,
      powers: undefined,
      props: undefined,
      net: undefined,
      ui: undefined,
    });
    const was: Record<string, any> = {};
    for (const k in S) {
      was[k] = G[k];
      G[k] = S[k];
    }
    trade(live, shotsHeld);
    trade(later, laterHeld);
    tradePool();
    const t = { on: tip.on, p: tip.p.clone(), q: tip.q.clone() };
    tip.on = myTip.on;
    tip.p.copy(myTip.p);
    tip.q.copy(myTip.q);
    try {
      return view.run(f, AMMO[me.look.skin]?.pal);
    } finally {
      myTip.on = tip.on;
      myTip.p.copy(tip.p);
      myTip.q.copy(tip.q);
      tip.on = t.on;
      tip.p.copy(t.p);
      tip.q.copy(t.q);
      trade(live, shotsHeld);
      trade(later, laterHeld);
      tradePool();
      for (const k in was) {
        G[k] = was[k];
      }
    }
  }
  const state = () => owners.get(ME);

  // aim = way the barrel points, at = where the gun is
  function frame(dt, firing, at, aim) {
    const m = o.monke();
    it.p.set(m.p.x, m.p.y - 1.5, m.p.z);
    it.alive = !m.away;
    it.v.set(0, 0, 0);
    it.hp = 100;
    me.yaw = Math.atan2(-aim.x, -aim.z);
    me.pitch = Math.asin(Math.max(-1, Math.min(1, aim.y)));
    me.p.copy(at).addScaledVector(aim, 0.8).y -= me.eye;
    me.v.set(0, 0, 0);
    me.ground = true;
    me.hp = 100;
    o.cam.updateMatrixWorld();
    eyes.position.copy(o.cam.position);
    eyes.quaternion.copy(o.cam.quaternion);
    eyes.updateMatrixWorld();
    vs.updateWorldMatrix(true, false);
    inside(() => {
      G.raw = dt;
      G.dt = dt;
      const k = state();
      // streak items are used up by one go. Here there is always another
      if (G.weapons.defs[me.w]?.power && !(k?.back > 0)) {
        me.power = me.w;
      }
      input.fire = firing;
      arsenal(G, dt);
      stageStep(dt, o.cam);
      view.place();
    });
    // what a pull or a push does to him
    m.nudge(it.v, dt);
    const k = state();
    if (k && k.fired !== last) {
      last = k.fired;
      count.shots++;
      since = 0;
      return k.fired;
    }
    return null;
  }

  return {
    count,
    // the stage's own effects, for what is put on here from outside
    get fx() {
      return fx?.mine;
    },
    get busy() {
      return busy;
    },
    // the hands hold the gun (rather than it being on show)
    get held() {
      return vs.visible;
    },
    get charging() {
      return !!state()?.pull;
    },
    get flying() {
      return shotsHeld.length;
    },
    bounds(hw, top, d) {
      box.x = Math.max(4.4, hw * 0.92);
      box.top = Math.max(4.5, top);
      box.front = Math.max(3, Math.min(6, d * 0.45));
    },
    // w, look = what is on show. shown = its model there, to line the held one up with it
    arm(w, look, shown) {
      gun = w;
      me.w = w;
      me.load = [w];
      Object.assign(me.look, { char: look.char, fit: look.fit, skin: look.skin, skins: { [w]: look.skin } });
      const W = view.looks(w),
        f = shown.f;
      // no model here yet: about the size of most
      const r = ((f?.s || 0.4) * 3.5) / W.s;
      vs.scale.setScalar(r);
      vs.position.set(view.two(w) ? 0 : W.p[0], -W.p[1], W.p[2]).multiplyScalar(r);
      if (f) {
        vs.position.addScaledVector(f.c, -f.s * 3.5);
      }
    },
    // the button went down: a full clip, and the first shot at once
    press(at, aim) {
      if (!G.weapons) {
        return null;
      }
      if (!busy) {
        borrowFx();
        busy = true;
      }
      me.ammo = {};
      const k = state();
      if (k) {
        k.rel = {};
      }
      since = 0;
      vs.visible = true;
      frame(0, false, at, aim);
      return frame(0.001, true, at, aim);
    },
    step(dt, firing, at, aim) {
      if (!busy) {
        return null;
      }
      since += dt;
      clock += dt;
      const fired = frame(dt, firing, at, aim),
        k = state();
      vs.visible =
        firing ||
        since < 1.4 ||
        !!k?.pull ||
        (k?.rel[me.w] > 0 && since < 3) ||
        shotsHeld.some((s) => s.type == me.w && s.t < 2.5);
      if (!firing && !vs.visible && since > TAIL && !shotsHeld.length && !laterHeld.length) {
        this.clear();
      }
      return fired;
    },
    // everything gone and the pools handed back to the game
    clear() {
      if (!busy) {
        return;
      }
      inside(() => {
        clearShots();
        later.length = 0;
        G.weapons.view.reset();
        owners.delete(ME);
        forget(IT);
        forget(ME);
      });
      borrow(home);
      busy = false;
      vs.visible = false;
      last = -9;
      since = 99;
      it.st = {};
      me.power = null;
      myTip.on = false;
    },
  };
  function borrowFx() {
    home = G.scene;
    borrow(o.scene);
  }
}
