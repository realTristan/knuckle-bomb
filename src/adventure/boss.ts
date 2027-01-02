// The big ones: they walk up to me, wind up and attack. Three batteries circle each of them: pop one and it hurts a lot,
// it stands there dizzy and then comes back angrier. Also the marks and falling bananas that the twists use.
// Everything here runs on my page only, the missions are offline.
//
// Called by goals.ts (the boss missions and the twists). The state lives in the objects makeBoss and pool return,
// which the running mission (variants/adventure.ts) throws away when it ends.
// Careful: a boss is a thing with hit() that goes with the things of the mission, not a player. Its meshes are on the layer.
import * as THREE from 'three';
import { G, V, arr, rr } from '../core.ts';
import { monke, banana, hoop, mark, weakSpot } from './models.ts';
import type { HitInfo } from '../types/adventure.ts';

const KIND = {
  nut: { name: 'Nut', hp: 1300, size: 1.5, r: 1.5, speed: 6, rest: 2.2, moves: ['charge', 'throw'] },
  bolt: { name: 'Bolt', hp: 1300, size: 1.5, r: 1.5, speed: 4.5, rest: 2.4, moves: ['throw', 'pound'] },
  baron1: {
    name: 'The Silverback',
    look: 'baron',
    hp: 3200,
    size: 2.2,
    r: 2.2,
    speed: 4.5,
    rest: 2,
    moves: ['throw', 'pound', 'charge'],
  },
  baron2: {
    name: 'The Silverback',
    look: 'baron',
    hp: 5500,
    size: 3.1,
    r: 3,
    speed: 5,
    rest: 1.6,
    moves: ['throw', 'charge', 'pound', 'throw'],
  },
};
const STRONG = { easy: [0.65, 0.6, 1.3], medium: [1, 1, 1], hard: [1.3, 1.35, 0.8] }; // health, harm, warning time
const SPOTS = 3,
  SPOT_HP = 0.08,
  SPOT_BONUS = 0.1; // shares of the health of the boss
const dir = V(),
  tmp = V(),
  go = V();

// the warnings and the bananas, shared by all bosses of a mission
export function pool(layer) {
  const marks = [],
    shots = [];
  for (let i = 0; i < 16; i++) {
    const m = mark();
    layer.add(m);
    marks.push(m);
  }
  for (let i = 0; i < 10; i++) {
    const b = banana();
    b.visible = false;
    b.scale.setScalar(1.6);
    layer.add(b);
    shots.push({ mesh: b, from: V(), to: V(), t: 0, on: false });
  }
  const wave = hoop(1, '#fff3c0');
  wave.rotation.x = Math.PI / 2;
  wave.visible = false;
  layer.add(wave);
  return { marks, shots, wave: { mesh: wave, r: 0, at: V(), on: false, hit: false, dmg: 0 } };
}
function show(P, at, r, t) {
  const m = P.marks.find((q) => !q.visible);
  if (!m) {
    return;
  }
  m.position.copy(at).y += 0.12;
  m.scale.setScalar(r);
  m.userData.t = t;
  m.visible = true;
}
// a banana that comes down on `to`, with a ring where it lands
export function lob(P, from, to, dmg, delay = 0, r = 2.6) {
  const s = P.shots.find((q) => !q.on);
  if (!s) {
    return;
  }
  s.from.copy(from);
  s.to.copy(to);
  const y = G.world.ground(s.to.x, s.to.z, to.y + 2);
  if (isFinite(y)) {
    s.to.y = y;
  }
  Object.assign(s, { t: -delay, on: true, dmg });
  show(P, s.to, r, 1.1 + delay);
}
// a barrage around somebody: the first one where they are going
export function bombs(P, me, n, dmg) {
  for (let i = 0; i < n; i++) {
    tmp.copy(me.p);
    tmp.x += i ? rr(-8, 8) : me.v.x * 0.5;
    tmp.z += i ? rr(-8, 8) : me.v.z * 0.5;
    go.copy(tmp).y += 24;
    lob(P, go, tmp, dmg, 0.25 + i * 0.18);
  }
  G.audio?.play?.('whistle', { p: me.p });
}
function hurt(me, dmg, from, push) {
  if (!me?.alive) {
    return;
  }
  dir.set(me.p.x - from.x, 0, me.p.z - from.z).normalize();
  G.rules.hit(me, dmg, { w: 'boom', dir: arr(dir), knock: [dir.x * push, push * 0.7, dir.z * push] });
}
// Every frame: move them and hurt me where they land.
export function stepPool(P, me, dt) {
  for (const m of P.marks) {
    if (!m.visible) {
      continue;
    }
    m.material.opacity = 0.55 + 0.35 * Math.sin(G.time * 14);
    if ((m.userData.t -= dt) <= 0) {
      m.visible = false;
    }
  }
  for (const s of P.shots) {
    if (!s.on) {
      continue;
    }
    const k = (s.t += dt) / 1.1;
    s.mesh.visible = k >= 0;
    if (k < 0) {
      continue;
    }
    s.mesh.position.lerpVectors(s.from, s.to, Math.min(1, k));
    s.mesh.position.y += Math.sin(Math.min(1, k) * Math.PI) * 9;
    s.mesh.rotation.z += dt * 9;
    if (k < 1) {
      continue;
    }
    s.on = s.mesh.visible = false;
    G.weapons?.explode?.(s.to, 2.4, 0, null, 'mechwreck');
    if (me && me.p.distanceTo(s.to) < 3) {
      hurt(me, s.dmg, s.to, 9);
    }
  }
  const w = P.wave;
  if (w.on) {
    w.r += dt * 15;
    w.mesh.scale.set(w.r, w.r, 1);
    // jumped over: nothing happens
    if (
      !w.hit &&
      me &&
      Math.abs(Math.hypot(me.p.x - w.at.x, me.p.z - w.at.z) - w.r) < 1 &&
      Math.abs(me.p.y - w.at.y) < 1.1
    ) {
      w.hit = true;
      hurt(me, w.dmg, w.at, 10);
    }
    if (w.r > 20) {
      w.on = w.mesh.visible = false;
    }
  }
}

// One boss with its three batteries.
export function makeBoss(kind, layer, home) {
  const K = KIND[kind],
    [hpK, harm, warn] = STRONG[G.save.data.set.bots] || STRONG.medium;
  const mesh = monke(K.look || kind),
    { anim, act } = mesh.userData,
    still = V(),
    stars = new THREE.Group();
  mesh.scale.setScalar(K.size);
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#ffcb1f' }));
    s.position.set(Math.cos(i * 2.09) * 0.8, 0, Math.sin(i * 2.09) * 0.8);
    stars.add(s);
  }
  stars.position.y = 3.7;
  stars.visible = false;
  mesh.add(stars);
  layer.add(mesh);
  const hp = Math.round(K.hp * hpK);
  const b = {
    id: 'adv-' + kind,
    extra: true,
    name: K.name,
    p: home.clone(),
    v: V(),
    yaw: 0,
    pitch: 0,
    alive: true,
    hp,
    maxHp: hp,
    scale: K.size * 0.9,
    r: 0.7,
    h: 3.2,
    ball: K.r,
    eye: 2.3,
    st: {},
    look: { char: 0, fit: 0, skin: 0 },
    bot: false,
    dummy: false,
    owner: null,
    safe: 0,
    mesh,
    mode: 'rest',
    t: 2.5,
    face: 0,
    hurtT: 0,
    n: 0,
    aim: V(),
    from: V(),
    struck: false,
    sink: 0,
    popT: 0,
    rage: 0,
    y: 0,
    spots: [],
    hit(dmg, o: HitInfo = {}) {
      const by = typeof o.by === 'object' ? o.by?.id : o.by;
      if (!this.alive || by !== G.me || !(dmg > 0)) {
        return;
      }
      // the body is armoured unless he is dizzy
      dmg *= this.mode == 'dizzy' ? 2 : 0.7;
      G.local('zhurt', { id: this.id, dmg, by, head: !!o.head });
      this.damage(dmg);
    },
    damage(dmg) {
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtT = 0.12;
      if (this.hp) {
        return;
      }
      this.alive = false;
      for (const q of this.spots) {
        q.alive = false;
        q.mesh.visible = false;
      }
      G.fx?.explode?.(tmp.copy(this.p).setY(this.p.y + 1.5 * K.size), 5);
      G.fx?.shake?.(0.5);
    },
    // one battery is gone: a big bang, a moment of stars, then worse than before
    popped(q) {
      this.rage++;
      G.weapons?.explode?.(tmp.copy(q.p).setY(q.p.y + 1.35), 3.5, 0, null, 'mechwreck');
      G.fx?.confetti?.(tmp, 40);
      this.damage(this.maxHp * SPOT_BONUS);
      if (!this.alive) {
        return;
      }
      this.daze(2.4);
      this.y = 0;
      G.ui?.banner?.(this.rage < SPOTS ? `${K.name} is cross` : `${K.name} lost it`);
    },
    // batteries circle above the shoulders, clear of the body
    circle(dt) {
      this.spots.forEach((q, i) => {
        if (!q.alive) {
          return;
        }
        const a = G.time * (1 + this.rage * 0.5) + (i / SPOTS) * Math.PI * 2,
          r = K.r + 0.7;
        const y = this.p.y + K.size * 2.6 + this.y + Math.sin(G.time * 3 + i) * 0.25;
        q.p.set(this.p.x + Math.sin(a) * r, y - 1.35, this.p.z + Math.cos(a) * r);
        q.mesh.position.set(q.p.x, y, q.p.z);
        q.mesh.rotation.y += dt * 4;
        q.mesh.scale.setScalar(1 + 0.08 * Math.sin(G.time * 12 + i) + (G.time < q.flash ? 0.3 : 0));
      });
    },
    step(P, me, dt) {
      if (!this.alive) {
        return this.fall(dt);
      }
      let walk = 0;
      this.t -= dt;
      const d = me ? Math.hypot(me.p.x - this.p.x, me.p.z - this.p.z) : 0,
        to = me ? Math.atan2(me.p.x - this.p.x, me.p.z - this.p.z) : this.face;
      if (this.mode == 'rest') {
        this.face = to;
        if (me && d > K.r + 5) {
          walk = this.move(K.speed, dt) ? 1 : 0;
        }
        if (this.t <= 0 && me) {
          // each battery gone adds something to what he does
          const moves = [...K.moves, ...(this.rage ? ['leap'] : []), ...(this.rage > 1 ? ['barrage'] : [])];
          this.begin(moves[this.n++ % moves.length], P, me, warn, harm);
        }
      } else if (this.mode == 'throw') {
        this.face = to;
        if (this.t <= 0) {
          this.rest(K.rest);
        }
      } else if (this.mode == 'leap') {
        const k = Math.max(0, 1 - this.t);
        this.p.lerpVectors(this.from, this.aim, Math.min(1, k));
        this.y = Math.sin(Math.min(1, k) * Math.PI) * 9;
        if (this.t <= 0) {
          this.y = 0;
          G.fx?.shake?.(0.6);
          G.weapons?.explode?.(tmp.copy(this.p).setY(this.p.y + 0.5), K.r + 2.5, 0, null, 'mechwreck');
          if (me && me.p.distanceTo(this.p) < K.r + 3) {
            hurt(me, 35 * harm, this.p, 14);
          }
          Object.assign(P.wave, { r: K.r + 2, on: true, hit: false, dmg: 20 * harm });
          P.wave.at.copy(this.p);
          P.wave.mesh.position.copy(this.p).y += 0.6;
          P.wave.mesh.visible = true;
          this.rest(K.rest);
        }
      } else if (this.mode == 'pound') {
        if (this.t <= 0) {
          Object.assign(P.wave, { r: K.r, on: true, hit: false, dmg: 30 * harm });
          P.wave.at.copy(this.p);
          P.wave.mesh.position.copy(this.p).y += 0.6;
          P.wave.mesh.visible = true;
          G.weapons?.explode?.(tmp.copy(this.p).setY(this.p.y + 0.5), 3.2, 0, null, 'mechwreck');
          anim.pop?.(1.4);
          this.rest(K.rest + 0.6);
        }
      } else if (this.mode == 'aim') {
        this.face = Math.atan2(this.aim.x - this.p.x, this.aim.z - this.p.z);
        if (this.t <= 0) {
          this.mode = 'charge';
          this.t = 1.5;
          this.struck = false;
          G.audio?.play?.('mechdrop_dash', { p: this.p });
        }
      } else if (this.mode == 'charge') {
        walk = 2;
        const went = this.move(19, dt);
        if (Math.random() < dt * 30) {
          G.fx?.puff?.({
            p: tmp.copy(this.p).add(dir.set(rr(-K.r, K.r), 0.3, rr(-K.r, K.r))),
            v: dir.set(rr(-2, 2), rr(1, 3), rr(-2, 2)),
            s: rr(0.4, 0.9),
            c: '#fff6e8',
            c2: '#c9b199',
            life: 0.5,
          });
        }
        if (me && !this.struck && d < K.r + 1.2 && me.p.y - this.p.y < K.size * 2.5) {
          this.struck = true;
          G.fx?.explode?.(tmp.copy(me.p).setY(me.p.y + 1.4), 1.8);
          hurt(me, 35 * harm, this.p, 14);
        }
        if (!went || this.t <= 0) {
          this.daze(2.6);
          G.audio?.play?.('punch', { p: this.p });
        }
      } else if (this.t <= 0) {
        this.rest(0.6);
      }
      stars.visible = this.mode == 'dizzy';
      stars.rotation.y += dt * 6;
      this.hurtT -= dt;
      // 2: charging, 1: walking, 0: standing
      const stride = walk ? K.speed * 1.2 : 0;
      go.set(Math.sin(this.face), 0, Math.cos(this.face)).multiplyScalar(walk == 2 ? 13 * K.size : stride);
      act(dt, {
        v: go,
        yaw: this.face,
        scale: K.size,
        move: this.mode == 'pound' ? 'jet' : 'ground',
        fx: this.mode == 'dizzy' ? 'stun' : null,
      });
      this.circle(dt);
      mesh.position.copy(this.p).y += this.y;
      if (this.mode == 'pound') {
        mesh.position.y += Math.min(1, (1 - this.t) * 2) * K.size * 0.8;
      }
      mesh.rotation.y = this.face;
      mesh.scale.setScalar(K.size * (this.hurtT > 0 ? 1.05 : 1));
      this.yaw = this.face + Math.PI;
    },
    // bang after bang while he goes over, and one to finish
    fall(dt) {
      if (!this.sink) {
        anim.die();
      }
      if (this.sink >= 1) {
        return;
      }
      this.sink = Math.min(1, this.sink + dt * 0.5);
      act(dt, { v: still, scale: K.size });
      mesh.scale.setScalar(K.size * (1 + Math.sin(this.sink * 40) * 0.05));
      if ((this.popT -= dt) <= 0) {
        this.popT = 0.14;
        G.fx?.explode?.(
          tmp.copy(this.p).add(dir.set(rr(-1, 1), rr(0.3, 2.5), rr(-1, 1)).multiplyScalar(K.size)),
          rr(1.5, 3),
        );
      }
      if (this.sink < 1) {
        return;
      }
      mesh.visible = false;
      G.fx?.explode?.(tmp.copy(this.p).setY(this.p.y + 2), kind == 'baron2' ? 16 : 7);
      G.fx?.confetti?.(tmp, 90);
      G.fx?.banana?.(tmp, 16, G.me);
    },
    // now he takes double
    daze(t) {
      this.mode = 'dizzy';
      this.t = t;
      G.fx?.pop?.('Dizzy! Hit him', V(this.p.x, this.p.y + K.size * 2, this.p.z), 30, '#ffcb1f', true);
    },
    rest(t) {
      this.mode = 'rest';
      this.t = t;
      this.y = 0;
    },
    begin(what, P, me, warn, harm) {
      const wait = warn * (1 - this.rage * 0.1);
      if (what == 'throw') {
        this.mode = 'throw';
        this.t = 0.7;
        anim.toss();
        const n = { baron2: 6, baron1: 5 }[kind] || 3; // how many bananas he throws
        go.copy(this.p).y += 3 * K.size;
        for (let i = 0; i < n; i++) {
          tmp.set(me.p.x + (i ? rr(-7, 7) : 0), me.p.y, me.p.z + (i ? rr(-7, 7) : 0));
          lob(P, go, tmp, 22 * harm, i * 0.12);
        }
        G.audio?.play?.('zombie_throw', { p: this.p, vol: 0.9 });
      } else if (what == 'leap') {
        this.mode = 'leap';
        this.t = 1 + wait;
        anim.pop?.(1.3);
        this.from.copy(this.p);
        const W = G.world,
          x = Math.max(K.r - W.bounds.x, Math.min(W.bounds.x - K.r, me.p.x)),
          z = Math.max(K.r - W.bounds.z, Math.min(W.bounds.z - K.r, me.p.z));
        const y = W.ground(x, z, me.p.y + 2);
        this.aim.set(x, isFinite(y) ? y : this.p.y, z);
        show(P, this.aim, K.r + 3, this.t);
      } else if (what == 'barrage') {
        this.mode = 'throw';
        this.t = 1;
        anim.emote('point');
        bombs(P, me, 6, 20 * harm);
      } else if (what == 'pound') {
        this.mode = 'pound';
        this.t = 0.9 * wait;
        show(P, this.p, K.r + 2, this.t);
      } else {
        this.mode = 'aim';
        this.t = 1 * wait;
        anim.emote('point');
        this.aim.copy(me.p);
        // a row of marks along the way
        tmp.set(me.p.x - this.p.x, 0, me.p.z - this.p.z).normalize();
        for (let i = 1; i <= 4; i++) {
          show(P, dir.copy(this.p).addScaledVector(tmp, K.r + i * 3), 1.4, this.t);
        }
      }
    },
    // one step the way it faces, through walls that break. False: something stopped it
    move(speed, dt) {
      const W = G.world,
        fx = Math.sin(this.face),
        fz = Math.cos(this.face),
        x = this.p.x + fx * speed * dt,
        z = this.p.z + fz * speed * dt;
      if (Math.abs(x) > W.bounds.x - K.r || Math.abs(z) > W.bounds.z - K.r) {
        return false;
      }
      const y = W.ground(x, z, this.p.y + 2.5);
      if (!isFinite(y) || y < this.p.y - 6 || W.hazard?.(x, y, z)) {
        return false;
      }
      const ax = x + fx * K.r * 0.7,
        az = z + fz * K.r * 0.7;
      if (W.solid(ax, y + 2.2, az)) {
        W.blast(tmp.set(ax, y + 2.4, az), 2.4, this.n + 1);
        if (W.solid(ax, y + 2.2, az)) {
          return false;
        }
      }
      this.p.x = x;
      this.p.z = z;
      this.p.y += (y - this.p.y) * Math.min(1, dt * 10);
      return true;
    },
  };
  mesh.position.copy(b.p);
  for (let i = 0; i < SPOTS; i++) {
    b.spots.push(spot(b, i, layer, kind == 'nut' ? '#ffcb1f' : '#4be1ff'));
  }
  b.circle(0);
  return b;
}
function spot(boss, i, layer, colour) {
  const mesh = weakSpot(colour),
    hp = Math.round(boss.maxHp * SPOT_HP);
  layer.add(mesh);
  return {
    id: boss.id + '-' + i,
    extra: true,
    name: '',
    p: boss.p.clone(),
    v: V(),
    yaw: 0,
    pitch: 0,
    alive: true,
    hp,
    maxHp: hp,
    scale: 1,
    r: 0.6,
    h: 2.9,
    ball: 0.7,
    eye: 1.35,
    st: {},
    look: { char: 0, fit: 0, skin: 0 },
    bot: false,
    dummy: false,
    owner: null,
    safe: 0,
    flash: 0,
    mesh,
    hit(dmg, o: HitInfo = {}) {
      const by = typeof o.by === 'object' ? o.by?.id : o.by;
      if (!this.alive || by !== G.me || !(dmg > 0)) {
        return;
      }
      const took = Math.min(dmg, this.hp);
      this.hp -= took;
      this.flash = G.time + 0.08;
      G.local('zhurt', { id: this.id, dmg: took, by, head: true });
      boss.damage(took);
      if (this.hp > 0 || !boss.alive) {
        return;
      }
      this.alive = false;
      mesh.visible = false;
      boss.popped(this);
    },
  };
}
