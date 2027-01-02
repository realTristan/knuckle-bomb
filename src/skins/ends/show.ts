// One running show: it moves, paints and hides the real monke of whoever was knocked out and gives everything back in
// stop(). The methods are what the scripts in shows.ts are written with (at, rate, bend, paint, crumble, twin, burst...).
// Careful: whatever a script changes on the monke has to be undone in stop(), bodies are reused for the next life.
import type { Dict } from '../../types/game.ts';
import { E, floor, min, sin, cos, max, TAU, exp, A, D, C, H, PI } from './math.ts';
import * as THREE from 'three';
import { ENDS } from './shows.ts';
import { V, rng, rr, pick, clamp } from '../../core.ts';
import { G, tie, hue, copyMats, prop } from './props.ts';
import { plain } from './shader.ts';

export class Show {
  // `declare` only names the fields for the type checker, they are all set in the constructor
  declare a: any;
  declare slot: any;
  declare name: string;
  declare cols: string[];
  declare more: Dict;
  declare cam: any;
  declare E: any;
  declare sc: number;
  declare yaw: number;
  declare top: number;
  declare mine: string;
  declare t: number;
  declare was: any;
  declare still: boolean;
  declare fade: number;
  declare pivot: number;
  declare down: number;
  declare copy: any;
  declare done: boolean;
  declare bits: any[];
  declare bones: Map<any, any>;
  declare p: THREE.Vector3;
  declare off: THREE.Vector3;
  declare rot: THREE.Vector3;
  declare size: THREE.Vector3;
  declare c: THREE.Vector3;
  declare f: THREE.Vector3;
  declare r: THREE.Vector3;
  declare push: THREE.Vector3;
  declare fx: any;
  declare say: (name: string, opt?: any) => any;
  declare rand: () => number;
  declare mem: Dict;
  declare floor: number;
  declare slid: number;
  declare sgn: number;
  declare st: any;
  declare solid: any[];
  declare lines: any[];
  declare culled: any[];
  declare hold: any[];

  constructor(a, slot, [name, cols, more = {} as Dict], o, cam) {
    Object.assign(this, {
      a,
      slot,
      name,
      cols,
      more,
      cam,
      E: ENDS[name],
      sc: o.sc || 1,
      yaw: o.yaw || 0,
      top: o.top || 3.2,
      mine: o.colour || cols[0],
    });
    Object.assign(this, {
      t: -1e-6,
      was: -1,
      still: false,
      fade: 1,
      pivot: 0,
      down: 0,
      copy: null,
      done: false,
      bits: [],
      bones: new Map(),
    });
    this.p = o.p.clone();
    this.off = V();
    this.rot = V();
    this.size = V(1, 1, 1);
    this.c = V();
    this.fx = o.fx || G.fx;
    this.say = o.play || ((n, q) => G.audio?.play?.(n, q));
    this.rand = rng((Math.random() * 1e9) | 0);
    this.mem = {};
    // what it stands on. Nothing for a long way down: it stays where it is, as cartoons do
    const y = o.floor ?? G.world?.ground?.(o.p.x, o.p.z, o.p.y + 0.5);
    this.floor = Number.isFinite(y) && o.p.y - y < 5 ? min(y, o.p.y) : o.p.y;
    this.push = V(o.dir?.x || 0, 0, o.dir?.z || 0).multiplyScalar(0.5 * (o.force || 0));
    this.slid = 0;
    this.f = V(-sin(this.yaw), 0, -cos(this.yaw));
    cam.updateMatrixWorld();
    this.r = V().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
    this.sgn = this.push.dot(this.f) < 0 ? -1 : 1;
    this.st = {
      v: V(),
      yaw: this.yaw,
      pitch: 0,
      move: 'ground',
      fire: false,
      gun: null,
      scale: this.sc,
      steer: 0,
      fx: null,
      play: null,
      dance: undefined,
    };
    slot.busy = true;
    const b = a.body,
      [i0, i1] = slot.inks;
    this.solid = [b.mesh, b.hat, b.jet].filter(Boolean);
    this.lines = [
      [b.line, i0],
      [b.hat?.children[0], i1],
      [b.jet?.children[0], i1],
    ]
      .filter((l) => l[0])
      .map(([m, i]) => {
        const was = m.material;
        m.material = i;
        return [m, was];
      });
    this.culled = [...this.solid, ...this.lines.map((l) => l[0])].map((m) => {
      const was = m.frustumCulled;
      m.frustumCulled = false;
      return [m, was];
    });
    for (const i of slot.inks) {
      i.color.set('#1c1230');
      tie(i.userData.u, a.u);
    }
    a.anim.stopEmote?.();
    a.anim.pop(6);
    // the gun flies out of its hands. Nobody else moves these while the hands are empty
    this.hold = [a.anim.hold, a.anim.hold2].map((h, i) => ({ h, v: V(i ? 2 : -2, 5, 1.5) }));
    for (const n of [more.bits, more.rocks, more.mark, this.E.props].flat()) {
      if (n && G.assets.geo[n]) {
        G.assets.want(n);
      }
    }
    // Careful: the slot is busy by now. Were this to throw, the show would be lost half built and the slot never free again
    try {
      this.say('end_' + name, { p: this.p });
    } catch (e) {
      console.error('kill show sound', name, e);
    }
  }
  // true once, when the clock passes t
  at(t) {
    return this.was < t && this.t >= t;
  }
  // how many to make this frame, n a second
  rate(n) {
    n *= max(0, this.t - this.was) * (0.4 + 0.6 * (this.fx?.q ?? 1));
    return floor(n) + (Math.random() < n % 1 ? 1 : 0);
  }
  // ---- the monke
  bend(k, x, y, z, much, e0 = 0, e1 = 0, e2 = 0, e3 = 0, u = this.a.u) {
    u.eM.value.x = k == 2 && !much ? 0 : k;
    u.eD.value.set(x, y, z, much);
    u.eE.value.set(e0, e1, e2, e3);
  }
  paint(c, much, shine = 0, glow = 0) {
    const u = this.a.u,
      k = hue(c);
    u.eM.value.y = 1;
    u.eS.value.set(k.r, k.g, k.b, much);
    u.eK.value.x = shine;
    u.eZ.value.y = glow;
  }
  edge(c, w = 0, u = this.a.u) {
    const k = hue(c);
    u.eM.value.y = 1;
    u.eV.value.set(k.r, k.g, k.b, w);
  }
  // falls into crumbs of that size from the top down
  crumble(k, size) {
    const u = this.a.u;
    u.eM.value.y = 1;
    u.eZ.value.x = k * 1.06;
    u.eZ.value.z = this.p.y + this.off.y;
    u.eZ.value.w = this.top * this.sc;
    u.eK.value.w = size * this.sc;
  }
  // only what is above y can be seen
  above(y) {
    const u = this.a.u;
    u.eM.value.y = 1;
    u.eL.value.set(0, 1, 0, y);
  }
  hide() {
    this.a.body.visible = false;
  }
  bone(n) {
    const b = this.a.body.bones[n];
    if (b && !this.bones.has(b)) {
      this.bones.set(b, [b.position.clone(), b.scale.clone()]);
    }
    return b;
  }
  // a second monke in the same pose, with uniforms of its own
  twin() {
    const b = this.a.body,
      skin = b.mat.defines?.SKIN || 0,
      m = (this.slot.copies[skin] ||= copyMats(skin)),
      list = [];
    plain(m.u);
    m.u.eM.value.y = 1;
    for (const [src, mat] of [
      [b.mesh, m.a],
      [b.line, m.inks[0]],
    ]) {
      const o = new THREE.SkinnedMesh(src.geometry, mat);
      b.add(o);
      o.bind(b.skeleton, src.bindMatrix);
      list.push(o);
    }
    for (const src of [b.hat, b.jet]) {
      if (src) {
        for (const [q, mat] of [
          [src, m.b],
          [src.children[0], m.inks[1]],
        ]) {
          const o = new THREE.Mesh(q.geometry, mat);
          o.position.copy(src.position);
          o.quaternion.copy(src.quaternion);
          o.scale.copy(src.scale);
          src.parent.add(o);
          list.push(o);
        }
      }
    }
    for (const o of list) {
      o.frustumCulled = false;
    }
    return (this.copy = { u: m.u, list, m });
  }
  // ---- things that fly about
  // o: p from, wide how far around it, out speed to the sides, up speed, s size, g how heavy, c colours, spin, drag, v extra speed, b bounce
  toss(name, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        w = (o.wide ?? 0.4) * this.sc,
        d = rr(0.3, 1) * (o.out ?? 4);
      this.bits.push({
        name: Array.isArray(name) ? pick(name) : name,
        x: o.p.x + cos(a) * w * Math.random(),
        y: o.p.y + rr(-1, 1) * (o.tall ?? 0.3) * this.sc,
        z: o.p.z + sin(a) * w * Math.random(),
        vx: cos(a) * d + (o.v?.x || 0),
        vy: rr(0.5, 1) * (o.up ?? 7) + (o.v?.y || 0),
        vz: sin(a) * d + (o.v?.z || 0),
        rx: rr(0, 6),
        ry: rr(0, 6),
        rz: rr(0, 6),
        w: rr(-1, 1) * (o.spin ?? 12),
        s: (o.s ?? 1.6) * this.sc * rr(0.8, 1.2),
        c: o.c ? pick(o.c) : null,
        g: o.g ?? 24,
        drag: o.drag || 0,
        b: o.b ?? 0.4,
        t: 0,
      });
    }
  }
  fly(dt) {
    const left = this.E.T - this.t;
    for (const q of this.bits) {
      q.t += dt;
      q.vy -= q.g * dt;
      if (q.drag) {
        const k = exp(-q.drag * dt);
        q.vx *= k;
        q.vy *= k;
        q.vz *= k;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.rx += q.w * dt;
      q.rz += q.w * 0.7 * dt;
      const low = this.floor + 0.09 * q.s;
      if (q.y < low && q.vy < 0) {
        q.y = low;
        q.vy *= -q.b;
        q.vx *= 0.6;
        q.vz *= 0.6;
        q.w *= 0.5;
      }
      prop(q.name, q.x, q.y, q.z, q.rx, q.ry, q.rz, q.s * min(1, q.t * 14, left * 6), q.c);
    }
  }
  puffs(p, n, c, c2, s = 0.5, v = 4, more) {
    for (let i = this.few(n); i--;) {
      const a = rr(0, TAU),
        y = rr(-0.3, 1);
      this.fx?.puff?.({
        p: A.set(p.x + cos(a) * 0.4, p.y + y * 0.4, p.z + sin(a) * 0.4),
        v: D.set(cos(a) * v, y * v, sin(a) * v),
        s: s * rr(0.7, 1.2) * this.sc,
        life: rr(0.35, 0.7),
        c,
        c2,
        grow: 0.06,
        drag: 5,
        thin: 0.5,
        ...more,
      });
    }
  }
  cubes(p, n, cols, s = 0.16, v = 6) {
    for (let i = this.few(n); i--;) {
      this.fx?.cube?.({
        p: A.set(p.x + rr(-0.5, 0.5), p.y + rr(-0.4, 0.4), p.z + rr(-0.5, 0.5)),
        v: D.set(rr(-v, v), rr(0.3, 1.2) * v, rr(-v, v)),
        s: s * rr(0.6, 1.3) * this.sc,
        life: rr(0.7, 1.3),
        c: pick(cols),
        g: 24,
        b: 0.4,
        fl: this.floor + 0.08,
        w: C.set(rr(-9, 9), rr(-9, 9), rr(-9, 9)),
      });
    }
  }
  sparks(p, n, cols, v = 14, s = 1.3) {
    for (let i = this.few(n); i--;) {
      D.set(rr(-1, 1), rr(-0.5, 1), rr(-1, 1)).normalize();
      this.fx?.spark?.({
        p: A.copy(p).addScaledVector(D, 0.5),
        v: D.multiplyScalar(v * rr(0.6, 1.2)),
        s: s * rr(0.7, 1.3),
        life: rr(0.15, 0.32),
        c: pick(cols),
        drag: 3,
        line: 1.1,
      });
    }
  }
  few(n) {
    return max(1, Math.round(n * (0.4 + 0.6 * (this.fx?.q ?? 1))));
  }
  ring(p, r, t, c, flat) {
    this.fx?.ring?.(H.copy(p).setY(p.y + (flat ? 0.1 : 0)), r * this.sc, t, c, flat);
  }
  spot(p, c, r) {
    this.fx?.splat?.(p, c, r * this.sc);
  }
  shake(v) {
    this.fx?.shake?.(v * clamp(1.1 - this.cam.position.distanceTo(this.p) / 30, 0, 1));
  }
  facing(p) {
    const e = this.cam.matrixWorld.elements;
    return Math.atan2(e[12] - p.x, e[14] - p.z);
  }
  // ---- every frame. false when it is over
  // near: how much of it there is when the camera comes close, 0 to 1
  step(dt, near = 1) {
    if (this.done) {
      return false;
    }
    const { a, E: K, p, off, size, rot, sc } = this,
      g = a.g;
    this.was = this.t;
    this.t += dt;
    const t = this.t;
    if (t >= K.T) {
      return false;
    }
    if (!K.air && p.y > this.floor) {
      this.down += 34 * dt;
      p.y = max(this.floor, p.y - this.down * dt);
    }
    const slide = 1 - exp(-7 * t);
    p.addScaledVector(this.push, slide - this.slid);
    this.slid = slide;
    this.c.copy(p).y += 1.45 * sc;
    off.set(0, 0, 0);
    rot.set(0, 0, 0);
    size.set(1, 1, 1);
    K.go.call(this, t, dt);
    E.set(rot.x, this.yaw + PI + rot.y, rot.z);
    const h = this.pivot * sc;
    g.rotation.copy(E);
    g.position.copy(p).add(off);
    if (h) {
      g.position.y += h;
      g.position.sub(A.set(0, h * size.y, 0).applyEuler(E));
    }
    g.scale.copy(size).multiplyScalar(sc);
    if (!this.still) {
      a.anim.update(dt, this.st);
    }
    for (const q of this.hold) {
      q.v.y -= 14 * dt;
      q.h.position.addScaledVector(q.v, dt);
      q.h.rotation.x -= 11 * dt;
      q.h.rotation.z += 7 * dt;
      q.h.scale.setScalar(max(0.001, 0.8 * (1 - t / 0.4)));
      q.h.visible = t < 0.4;
    }
    if (K.late) {
      g.updateWorldMatrix(true, true);
      K.late.call(this, t, dt);
    }
    this.fly(dt);
    const see = (a.u.uA.value = this.fade * near);
    for (const i of this.slot.inks) {
      i.userData.u.uA.value = see;
    }
    if (this.copy) {
      this.copy.u.uA.value = see;
      for (const i of this.copy.m.inks) {
        i.userData.u.uA.value = see;
      }
    }
    return true;
  }
  // the monke is whole again, whatever happened to it
  stop() {
    if (this.done) {
      return;
    }
    this.done = true;
    const { a } = this,
      b = a.body;
    for (const [m, was] of this.lines) {
      m.material = was;
    }
    for (const [m, was] of this.culled) {
      m.frustumCulled = was;
    }
    for (const m of this.solid) {
      m.visible = true;
    }
    for (const [q, [p, s]] of this.bones) {
      q.position.copy(p);
      q.scale.copy(s);
    }
    for (const q of this.hold) {
      q.h.visible = true;
      q.h.position.set(0, 0, 0);
      q.h.rotation.set(0, 0, 0);
      q.h.scale.setScalar(1);
    }
    if (this.copy) {
      for (const o of this.copy.list) {
        o.removeFromParent();
      }
    }
    plain(a.u);
    a.u.uA.value = 1;
    b.visible = true;
    a.g.rotation.set(0, this.yaw + PI, 0, 'XYZ');
    a.g.scale.setScalar(this.sc);
    this.slot.busy = false;
    this.bits.length = 0;
  }
}
