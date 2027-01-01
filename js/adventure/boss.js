// The big ones: they walk up to me, wind up and attack. Everything here runs on my page only, the missions are offline.
import * as THREE from 'three';
import { G, V, arr, rr, pick } from '../core.js';
import { monke, banana, hoop, mark } from './models.js';

const KIND = {
  nut: { name: 'Nut', hp: 1300, size: 1.5, r: 1.5, speed: 6, rest: 2.2, moves: ['charge', 'throw'] },
  bolt: { name: 'Bolt', hp: 1300, size: 1.5, r: 1.5, speed: 4.5, rest: 2.4, moves: ['throw', 'pound'] },
  baron1: { name: 'The Silverback', look: 'baron', hp: 3200, size: 2.2, r: 2.2, speed: 4.5, rest: 2, moves: ['throw', 'pound', 'charge'] },
  baron2: { name: 'The Silverback', look: 'baron', hp: 5500, size: 3.1, r: 3, speed: 5, rest: 1.6, moves: ['throw', 'charge', 'pound', 'throw'] },
};
const STRONG = { easy: [.65, .6, 1.3], medium: [1, 1, 1], hard: [1.3, 1.35, .8] };   // health, harm, warning time
const dir = V(), tmp = V(), go = V();

// the warnings and the bananas, shared by all bosses of a mission
export function pool(layer) {
  const marks = [], shots = [];
  for (let i = 0; i < 16; i++) { const m = mark(); layer.add(m); marks.push(m); }
  for (let i = 0; i < 10; i++) { const b = banana(); b.visible = false; b.scale.setScalar(1.6); layer.add(b); shots.push({ mesh: b, from: V(), to: V(), t: 0, on: false }); }
  const wave = hoop(1, '#fff3c0');
  wave.rotation.x = Math.PI / 2; wave.visible = false;
  layer.add(wave);
  return { marks, shots, wave: { mesh: wave, r: 0, at: V(), on: false, hit: false, dmg: 0 } };
}
function show(P, at, r, t) {
  const m = P.marks.find(q => !q.visible);
  if (!m) return;
  m.position.copy(at).y += .12;
  m.scale.setScalar(r);
  m.userData.t = t;
  m.visible = true;
}
function hurt(me, dmg, from, push) {
  if (!me?.alive) return;
  dir.set(me.p.x - from.x, 0, me.p.z - from.z).normalize();
  G.rules.hit(me, dmg, { w: 'boom', dir: arr(dir), knock: [dir.x * push, push * .7, dir.z * push] });
}
export function stepPool(P, me, dt) {
  for (const m of P.marks) {
    if (!m.visible) continue;
    m.material.opacity = .55 + .35 * Math.sin(G.time * 14);
    if ((m.userData.t -= dt) <= 0) m.visible = false;
  }
  for (const s of P.shots) {
    if (!s.on) continue;
    const k = (s.t += dt) / 1.1;
    s.mesh.position.lerpVectors(s.from, s.to, Math.min(1, k));
    s.mesh.position.y += Math.sin(Math.min(1, k) * Math.PI) * 9;
    s.mesh.rotation.z += dt * 9;
    if (k < 1) continue;
    s.on = s.mesh.visible = false;
    G.fx?.explode?.(s.to, 2.4);
    if (me && me.p.distanceTo(s.to) < 3) hurt(me, s.dmg, s.to, 9);
  }
  const w = P.wave;
  if (w.on) {
    w.r += dt * 15;
    w.mesh.scale.set(w.r, w.r, 1);
    // jumped over: nothing happens
    if (!w.hit && me && Math.abs(Math.hypot(me.p.x - w.at.x, me.p.z - w.at.z) - w.r) < 1 && Math.abs(me.p.y - w.at.y) < 1.1) { w.hit = true; hurt(me, w.dmg, w.at, 10); }
    if (w.r > 20) w.on = w.mesh.visible = false;
  }
}

export function makeBoss(kind, layer, home, done) {
  const K = KIND[kind], [hpK, harm, warn] = STRONG[G.save.data.set.bots] || STRONG.medium;
  const mesh = monke(K.look || kind), { anim, act } = mesh.userData, still = V(), stars = new THREE.Group();
  mesh.scale.setScalar(K.size);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.16), new THREE.MeshBasicMaterial({ color: '#ffcb1f' })); s.position.set(Math.cos(i * 2.09) * .8, 0, Math.sin(i * 2.09) * .8); stars.add(s); }
  stars.position.y = 3.7; stars.visible = false;
  mesh.add(stars);
  layer.add(mesh);
  const hp = Math.round(K.hp * hpK);
  const b = {
    id: 'adv-' + kind, extra: true, name: K.name, p: home.clone(), v: V(), yaw: 0, pitch: 0, alive: true, hp, maxHp: hp, scale: K.size * .9, r: .7, h: 3.2, ball: K.r,
    eye: 2.3, st: {}, look: { char: 0, fit: 0, skin: 0 }, bot: false, dummy: false, owner: null, safe: 0, mesh,
    mode: 'rest', t: 2.5, face: 0, hurtT: 0, n: 0, aim: V(), struck: false, sink: 0,
    hit(dmg, o = {}) {
      const by = typeof o.by == 'object' ? o.by?.id : o.by;
      if (!this.alive || by !== G.me || !(dmg > 0)) return;
      if (this.mode == 'dizzy') dmg *= 2;
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtT = .12;
      G.local('zhurt', { id: this.id, dmg, by, head: !!o.head });
      if (this.hp) return;
      this.alive = false;
      G.fx?.explode?.(tmp.copy(this.p).setY(this.p.y + 1.5 * K.size), 5);
      G.fx?.confetti?.(tmp, 90);
      done?.(this);
    },
    step(P, me, dt) {
      if (!this.alive) {
        if (!this.sink) anim.die();
        if (this.sink < 1) { this.sink = Math.min(1, this.sink + dt * .8); act(dt, { v: still, scale: K.size }); mesh.scale.setScalar(K.size * (1 - Math.max(0, this.sink - .6) * 2.5)); if (this.sink >= 1) mesh.visible = false; }
        return;
      }
      let walk = 0;
      this.t -= dt;
      const d = me ? Math.hypot(me.p.x - this.p.x, me.p.z - this.p.z) : 0, to = me ? Math.atan2(me.p.x - this.p.x, me.p.z - this.p.z) : this.face;
      if (this.mode == 'rest') {
        this.face = to;
        if (me && d > K.r + 5) walk = this.move(K.speed, dt) ? 1 : 0;
        if (this.t <= 0 && me) this.begin(K.moves[this.n++ % K.moves.length], P, me, warn, harm);
      } else if (this.mode == 'throw') {
        this.face = to;
        if (this.t <= 0) this.rest(K.rest);
      } else if (this.mode == 'pound') {
        if (this.t <= 0) {
          Object.assign(P.wave, { r: K.r, on: true, hit: false, dmg: 30 * harm });
          P.wave.at.copy(this.p); P.wave.mesh.position.copy(this.p).y += .6; P.wave.mesh.visible = true;
          G.fx?.explode?.(tmp.copy(this.p).setY(this.p.y + .5), 3.2);
          anim.pop?.(1.4);
          this.rest(K.rest + .6);
        }
      } else if (this.mode == 'aim') {
        this.face = Math.atan2(this.aim.x - this.p.x, this.aim.z - this.p.z);
        if (this.t <= 0) { this.mode = 'charge'; this.t = 1.5; this.struck = false; }
      } else if (this.mode == 'charge') {
        walk = 2;
        const went = this.move(19, dt);
        if (me && !this.struck && d < K.r + 1.2 && me.p.y - this.p.y < K.size * 2.5) { this.struck = true; hurt(me, 35 * harm, this.p, 14); }
        if (!went || this.t <= 0) { this.mode = 'dizzy'; this.t = 2.6; G.audio?.play?.('crate', { p: this.p }); }
      } else if (this.t <= 0) this.rest(.6);
      stars.visible = this.mode == 'dizzy';
      stars.rotation.y += dt * 6;
      this.hurtT -= dt;
      go.set(Math.sin(this.face), 0, Math.cos(this.face)).multiplyScalar(walk == 2 ? 13 * K.size : walk ? K.speed * 1.2 : 0);
      act(dt, { v: go, yaw: this.face, scale: K.size, move: this.mode == 'pound' ? 'jet' : 'ground', fx: this.mode == 'dizzy' ? 'stun' : null });
      mesh.position.copy(this.p);
      if (this.mode == 'pound') mesh.position.y += Math.min(1, (1 - this.t) * 2) * K.size * .8;
      mesh.rotation.y = this.face;
      mesh.scale.setScalar(K.size * (this.hurtT > 0 ? 1.05 : 1));
      this.yaw = this.face + Math.PI;
    },
    rest(t) { this.mode = 'rest'; this.t = t; },
    begin(what, P, me, warn, harm) {
      const wait = warn * (this.hp < this.maxHp / 2 ? .85 : 1);
      if (what == 'throw') {
        this.mode = 'throw'; this.t = .7; anim.toss();
        const n = kind == 'baron2' ? 6 : kind == 'baron1' ? 5 : 3;
        for (let i = 0; i < n; i++) {
          const s = P.shots.find(q => !q.on);
          if (!s) break;
          s.to.set(me.p.x + (i ? rr(-7, 7) : 0), me.p.y, me.p.z + (i ? rr(-7, 7) : 0));
          const y = G.world.ground(s.to.x, s.to.z, me.p.y + 2);
          if (isFinite(y)) s.to.y = y;
          s.from.copy(this.p).y += 3 * K.size;
          Object.assign(s, { t: -i * .12, on: true, dmg: 22 * harm });
          s.mesh.position.copy(s.from); s.mesh.visible = true;
          show(P, s.to, 2.6, 1.1 + i * .12);
        }
        G.audio?.play?.('siren', { p: this.p, vol: .4 });
      } else if (what == 'pound') {
        this.mode = 'pound'; this.t = .9 * wait;
        show(P, this.p, K.r + 2, this.t);
      } else {
        this.mode = 'aim'; this.t = 1 * wait; anim.emote('point');
        this.aim.copy(me.p);
        // a row of marks along the way
        tmp.set(me.p.x - this.p.x, 0, me.p.z - this.p.z).normalize();
        for (let i = 1; i <= 4; i++) show(P, dir.copy(this.p).addScaledVector(tmp, K.r + i * 3), 1.4, this.t);
      }
    },
    // one step the way it faces, through walls that break. False: something stopped it
    move(speed, dt) {
      const W = G.world, fx = Math.sin(this.face), fz = Math.cos(this.face), x = this.p.x + fx * speed * dt, z = this.p.z + fz * speed * dt;
      if (Math.abs(x) > W.bounds.x - K.r || Math.abs(z) > W.bounds.z - K.r) return false;
      const y = W.ground(x, z, this.p.y + 2.5);
      if (!isFinite(y) || y < this.p.y - 6 || W.hazard?.(x, y, z)) return false;
      const ax = x + fx * K.r * .7, az = z + fz * K.r * .7;
      if (W.solid(ax, y + 2.2, az)) {
        W.blast(tmp.set(ax, y + 2.4, az), 2.4, this.n + 1);
        if (W.solid(ax, y + 2.2, az)) return false;
      }
      this.p.x = x; this.p.z = z;
      this.p.y += (y - this.p.y) * Math.min(1, dt * 10);
      return true;
    },
  };
  mesh.position.copy(b.p);
  return b;
}
