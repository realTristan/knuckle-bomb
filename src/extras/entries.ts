// How somebody arrives: about a second of show around the spot, with a bang when it lands. It moves only the picture of a
// monke, never the player.
//
// Used by game.ts (matches) and locker.ts (the Extras tab). Every page plays its own from the spawn event.
// Entry number i indexes MOVE, SOUND, BANG here, ENTRIES/GRAND_ENTRIES (models.ts, grand.ts) and LISTS.entry: add to all.
// Careful: drop(id) when a player leaves and clear() between uses.
import { entry } from './models.ts';
import { fade, strike } from './grand.ts';
import { G } from '../core.ts';

export const LONG = 1.25;
// the prestige ones are longer shows
const LENS = { 7: 1.9, 8: 2.1, 9: 2.3, 10: 2.7, 11: 2.7 },
  lenOf = (i) => LENS[i] || LONG;
const clamp = (k) => Math.min(1, Math.max(0, k));
const ease = (k) => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
const SOUND = [
  null,
  ['whistle', 'piano', 0.36],
  ['rebuild', 'pop', 0.45],
  ['fling', 'land', 0.7],
  ['tap', 'pop', 0.25],
  ['jet', 'land', 0.4],
  ['swell', 'pop', 0.35],
  ['ex_dark', 'ex_casings', 0.5],
  ['ex_rift', 'ex_lock', 1.3],
  ['ex_sky', 'ex_smite', 0.62],
  ['ex_grave', 'ex_burst', 0.52],
  ['ex_static', 'ex_smash', 2.08],
];
// more noises along the way
const CUES = {
  10: [[1.96, 'ex_kick']],
  11: [
    [0.68, 'ex_crawl'],
    [1.52, 'ex_snap'],
  ],
};
// t = seconds since it began. off: where the monke is drawn from its real place, turned with its yaw, and whether it shows
const MOVE = [
  null,
  (o, t, off) => {
    const p = o.all,
      k = clamp(t / 0.36),
      out = ease((t - 0.45) / 0.6);
    p.position.y = (1 - k * k) * 11;
    const squash = t > 0.36 ? Math.sin(clamp((t - 0.36) / 0.25) * Math.PI) : 0;
    // it lands on the spot, then hops away behind and is gone
    p.scale.set(1 + squash * 0.25, 1 - squash * 0.35, 1 + squash * 0.25).multiplyScalar(1 - ease((t - 0.8) / 0.4));
    p.position.z = -out * 2.4;
    p.position.y += Math.sin(out * Math.PI) * 1.6;
    p.rotation.x = -out * 1.2;
    off.hide = t < 0.42;
    off.y = Math.sin(clamp((t - 0.42) / 0.35) * Math.PI) * 1.4;
  },
  (o, t, off) => {
    const open = ease((t - 0.45) / 0.35),
      shake = t < 0.45 ? Math.sin(t * 55) * 0.06 : 0;
    for (let i = 0; i < 4; i++) {
      o['w' + i].children[0].rotation.x = open * 1.55;
      o['w' + i].rotation.z = shake;
    }
    o.lid.position.y = 3.05 + Math.sin(clamp((t - 0.45) / 0.7) * Math.PI) * 2.6;
    o.lid.rotation.set(open * 2.4, 0, shake + open);
    o.lid.position.z = -open * 2;
    off.hide = t < 0.45;
    off.y = Math.sin(clamp((t - 0.45) / 0.35) * Math.PI) * 0.8;
  },
  (o, t, off) => {
    const k = clamp(t / 0.75),
      gone = ease((t - 0.75) / 0.45),
      sway = Math.sin(t * 7) * (1 - k);
    off.y = (1 - k) * (1 - k * 0.4) * 7;
    off.x = sway * 0.6;
    o.chute.position.set(off.x - gone * 1.5, 4.4 + off.y - gone * 3.4, -gone);
    o.chute.rotation.z = sway * 0.25 + gone * 1.1;
    o.chute.scale.setScalar(Math.max(0.01, 1 - gone * gone));
  },
  (o, t, off) => {
    const open = ease((t - 0.15) / 0.25),
      walk = ease((t - 0.35) / 0.45),
      shut = ease((t - 0.8) / 0.2);
    o.leaf.rotation.y = open * 1.9 * (1 - shut);
    off.z = -1.6 + walk * 1.6;
    off.hide = t < 0.3;
    off.y = Math.abs(Math.sin(walk * Math.PI * 2)) * 0.25;
  },
  (o, t, off) => {
    const down = ease(t / 0.42),
      up = clamp((t - 0.6) / 0.6);
    o.all.position.set(0, (1 - down) * 9 + up * up * 16, -up * 1.5);
    o.all.rotation.set(-up * 0.3, t < 0.6 ? 0 : up * 6, t < 0.6 ? Math.sin(t * 40) * 0.02 : 0);
    o.fire.scale.set(1, t > 0.42 && t < 0.6 ? 0.2 : 0.8 + Math.sin(t * 70) * 0.3, 1);
    off.hide = t < 0.55;
    off.y = Math.sin(clamp((t - 0.55) / 0.4) * Math.PI) * 1.2;
    off.z = (ease((t - 0.55) / 0.3) - 1) * 0.4;
  },
  (o, t, off) => {
    const open = ease((t - 0.35) / 0.4),
      wig = t < 0.35 ? Math.sin(t * 40) * 0.05 : 0;
    for (let i = 0; i < 4; i++) {
      o['w' + i].children[0].children[0].rotation.x = open * 1.9;
      o['w' + i].rotation.z = wig;
    }
    o.lid.position.y = 4 + open * 3;
    o.lid.rotation.z = open * 5;
    off.hide = t < 0.38;
    off.y = Math.sin(clamp((t - 0.38) / 0.4) * Math.PI) * 1;
  },
  // Blackout: dark for a blink, the cross finds the spot, a silent drop to one knee, casings round it
  (o, t, off) => {
    const dark = ease(t / 0.12) * (1 - ease((t - 0.95) / 0.35)),
      aim = ease(t / 0.45),
      out = ease((t - 1.55) / 0.35);
    fade(o.dark, dark);
    o.cross.scale.setScalar(1 + (1 - aim) * 2.2);
    o.cross.rotation.y = (1 - aim) * 2.4;
    fade(o.cross, Math.min(1, t * 9) * (1 - out) * (t > 0.5 ? 1 : 0.6 + Math.sin(t * 60) * 0.4));
    o.beam.visible = t < 0.52;
    const wide = t > 0.42 ? 4 : 1;
    o.beam.scale.set(wide, 1, wide);
    for (let i = 0; i < 14; i++) {
      const c = o['c' + i],
        from = 0.3 + (i % 7) * 0.07,
        s = t - from,
        a = i * 2.4,
        r = 0.65 + (i % 5) * 0.22;
      // falls, jumps once, lies still
      const fall = Math.max(0, 4 - 30 * s * s),
        hit = Math.sqrt(4 / 30),
        hop = s > hit ? Math.max(0, (s - hit) * 3.2 - (s - hit) ** 2 * 15) : 0;
      c.visible = s > 0;
      c.position.set(Math.cos(a) * r, 0.08 + (s < hit ? fall : hop), Math.sin(a) * r);
      if (s < hit + 0.21) {
        c.rotation.set(s * 14 + i, a, s * 9);
      } else {
        c.rotation.set(0, a * 3, Math.PI / 2);
      }
    }
    off.hide = t < 0.34;
    off.y = Math.max(0, 1 - ((t - 0.34) / 0.16) ** 2) * 4.5;
    off.kneel = t > 0.44 && t < 1.5;
  },
  // Time rift: the clock opens, he backs out of it, time rewinds, runs again, and he locks in facing front
  (o, t, off) => {
    const open = ease(t / 0.28),
      shut = ease((t - 1.6) / 0.4);
    o.gate.scale.setScalar(Math.max(0.01, open * (1 - shut) * (1 + Math.sin(clamp((t - 0.2) / 0.2) * Math.PI) * 0.12)));
    o.gate.rotation.z = (1 - open) * -2;
    // forward, back, forward
    let run = t < 1.05 ? 0.8 - (t - 0.8) * 2.6 : t - 0.9;
    if (t < 0.8) {
      run = t;
    }
    o.hm.rotation.z = -run * 13;
    o.hh.rotation.z = -run * 2.6 + 1;
    o.swirl.material.uniforms.uT.value = run * (t > 0.8 && t < 1.05 ? 2.5 : 1);
    o.motes.children.forEach((m, i) => {
      const k = (i / 16 + run * 0.8) % 1,
        a = i * 2.4 + run * 2,
        r = 1.3 + k * 1.4;
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.2 + k * 0.6);
      m.scale.setScalar(Math.max(0.01, Math.sin(k * Math.PI) * 1.4));
      m.rotation.y = a * 3;
    });
    let back = t < 1.05 ? 1 - ease((t - 0.8) / 0.22) * 0.75 : 0.25 + ease((t - 1.05) / 0.22) * 0.75;
    if (t < 0.8) {
      back = ease((t - 0.3) / 0.45);
    }
    off.z = -1.45 + back * 1.45;
    off.hide = t < 0.3;
    off.turn = Math.PI * (1 - ease((t - 1.08) / 0.22));
    if (t > 0.8 && t < 1.05) {
      off.x = Math.sin(t * 90) * 0.09;
    }
    off.y = t < 0.8 ? Math.abs(Math.sin(back * Math.PI * 3)) * 0.14 : 0;
    const lock = clamp((t - 1.3) / 0.45);
    o.echo.scale.setScalar(0.4 + lock * 3);
    o.echo.position.y = 0.15 + lock * 0.6;
    fade(o.echo, t > 1.3 ? 1 - lock : 0);
  },
  // Wrath of the gods: the sky opens, a hand of gold slams him down, light and lightning
  (o, t, off) => {
    const open = ease(t / 0.3),
      shut = ease((t - 1.75) / 0.5),
      drop = clamp((t - 0.4) / 0.22),
      lift = ease((t - 1.05) / 0.65);
    const y = (1 - drop * drop * drop) * 3.4 + (t < 0.4 ? Math.sin(t * 9) * 0.08 : 0);
    o.sky.scale.setScalar(Math.max(0.01, open * (1 - shut)));
    o.sky.rotation.y = t * 0.7;
    o.rays.material.uniforms.uT.value = t;
    o.shaft.material.uniforms.uT.value = t;
    fade(o.shaft, open * (1 - ease((t - 1.3) / 0.5)) * (t > 0.62 && t < 0.75 ? 1.6 : 1));
    off.hide = t < 0.2;
    off.y = y;
    off.kneel = t > 0.6 && t < 1.75;
    const squash = t > 0.62 ? Math.sin(clamp((t - 0.62) / 0.2) * Math.PI) : 0;
    o.hand.position.set(0, t < 1.05 ? y + (t < 0.62 ? 3.05 : 2.55 - squash * 0.2) : 2.55 + lift * 4, -lift * 0.6);
    o.hand.rotation.x = -lift * 0.5;
    o.hand.scale
      .set(1 + squash * 0.12, 1 - squash * 0.14, 1 + squash * 0.12)
      .multiplyScalar(Math.max(0.01, ease((t - 0.05) / 0.3) * (1 - ease((t - 1.55) / 0.3))));
    for (let i = 0; i < 3; i++) {
      const k = clamp((t - 0.62 - i * 0.09) / 0.55),
        w = o['w' + i];
      w.visible = k > 0 && k < 1;
      w.scale.setScalar(0.3 + (1 - (1 - k) ** 3) * (7 - i * 1.4));
      fade(w, 1 - k);
    }
    const k = clamp((t - 0.62) / 0.5),
      r = 0.5 + (1 - (1 - k) ** 2) * 4.5;
    o.wall.visible = k > 0 && k < 1;
    o.wall.scale.set(r, 1.8 * (1 - k * 0.6), r);
    o.wall.position.y = o.wall.scale.y / 2;
    fade(o.wall, 1 - k);
    for (let i = 0; i < 5; i++) {
      const b = o['b' + i],
        on = t > 0.6 && t < 1.15 && (Math.floor(t * 22) + i) % 3 != 0;
      b.visible = on;
      if (!on) {
        continue;
      }
      const a = i * 1.26 + 1,
        far = 2 + (i % 3) * 0.7;
      strike(
        b,
        { x: Math.cos(a) * 1.4, y: 6, z: Math.sin(a) * 1.4 },
        { x: Math.cos(a) * far, y: 0, z: Math.sin(a) * far },
        0.13,
      );
    }
    o.cracks.visible = t > 0.62;
    o.cracks.scale.setScalar(0.3 + ease((t - 0.62) / 0.15) * 0.7);
    fade(o.cracks, 1 - ease((t - 1.5) / 0.7));
  },
  // Grave rise: the ground cracks, a stone shoots up, a fist, he climbs out and kicks the stone away
  (o, t, off) => {
    const open = ease((t - 0.38) / 0.15),
      gone = ease((t - 2.3) / 0.35);
    o.cracks.scale.setScalar(0.25 + ease(t / 0.35) * 0.75);
    fade(o.cracks, 1 - ease((t - 1.6) / 0.6));
    o.hole.scale.setScalar(Math.max(0.01, open * (1 - gone)));
    o.earth.scale.set(0.5 + open * 0.5, Math.max(0.01, open * (1 - gone)), 0.5 + open * 0.5);
    o.earth.visible = open > 0;
    o.shaft.material.uniforms.uT.value = t;
    fade(o.shaft, ease((t - 0.25) / 0.2) * (1 - ease((t - 1.4) / 0.4)));
    // the stone overshoots, settles, and later flies off turning
    const up = clamp((t - 0.12) / 0.26),
      fly = Math.max(0, t - 1.98);
    o.stone.visible = t > 0.12 && t < 2.62;
    o.stone.position.set(
      fly * 2.5,
      -2.2 + (up + Math.sin(up * Math.PI) * 0.22) * 2.2 + fly * 8 - fly * fly * 9,
      -1.4 - fly * 9,
    );
    o.stone.rotation.set(
      -fly * 8,
      0,
      (up < 1 ? 0 : Math.sin(t * 40) * 0.04 * Math.max(0, 1 - (t - 0.38) * 4)) + fly * 3,
    );
    // the fist bursts out, feels about, and goes back down to push
    const punch = clamp((t - 0.52) / 0.12),
      sink = ease((t - 0.95) / 0.14);
    o.fist.visible = t > 0.52 && t < 1.1;
    o.fist.position.y = -1.4 + (punch + Math.sin(punch * Math.PI) * 0.25) * 2.1 - sink * 2;
    o.fist.rotation.set(Math.sin(t * 19) * 0.12, -0.3, Math.sin(t * 27) * 0.17);
    for (let i = 0; i < 16; i++) {
      const c = o['c' + i],
        s = t - (i < 10 ? 0.52 : 1.05),
        a = i * 2.4,
        far = 1.2 + (i % 5) * 0.45;
      c.visible = s > 0;
      const y = 0.1 + (3.6 + (i % 4)) * s - 11 * s * s,
        land = Math.max(0, s);
      c.position.set(
        Math.cos(a) * (0.4 + Math.min(land, 0.6) * far * 1.6),
        Math.max(0.08, y),
        Math.sin(a) * (0.4 + Math.min(land, 0.6) * far * 1.6),
      );
      c.rotation.set(Math.min(s, 0.6) * 9 + i, a, Math.min(s, 0.6) * 7);
      if (t > 2.35) {
        c.visible = false;
      }
    }
    // two heaves out of the hole
    const a = ease((t - 1.06) / 0.24),
      b = ease((t - 1.38) / 0.22),
      hop = clamp((t - 1.56) / 0.24);
    off.hide = t < 1.04;
    off.y = -2.9 + a * 1.5 + b * 1.4 + Math.sin(hop * Math.PI) * 0.7;
    off.turn = Math.PI * (ease((t - 1.76) / 0.16) - ease((t - 2.24) / 0.25));
    const kick = t > 1.9 && t < 2.24 ? Math.sin(clamp((t - 1.9) / 0.34) * Math.PI) : 0;
    off.z = -kick * 0.75;
    off.lean = -kick * 0.55;
    off.y += kick * 0.35;
  },
  // Dead channel: an old set drops in, he crawls out of the glass far too long, snaps back and smashes it
  (o, t, off) => {
    const fall = clamp(t / 0.3),
      squash = t > 0.3 ? Math.sin(clamp((t - 0.3) / 0.2) * Math.PI) : 0,
      boom = t - 2.08;
    o.tv.position.y =
      (1 - fall * fall) * 9 + (t > 0.3 ? Math.abs(Math.sin((t - 0.3) * 14)) * Math.max(0, 0.25 - (t - 0.3) * 0.8) : 0);
    o.tv.scale.set(1 + squash * 0.1, 1 - squash * 0.14, 1);
    const hum = t < 2.08 ? Math.sin(t * 60) * 0.006 : 0;
    o.tv.rotation.z = t < 0.5 ? Math.sin(t * 26) * 0.05 : hum;
    o.tv.visible = boom < 0;
    const on = t > 0.42 && (t > 0.6 || Math.floor(t * 30) % 2 == 0) ? 1 : 0;
    o.screen.material.uniforms.uA.value = on;
    o.screen.material.uniforms.uT.value = t;
    for (const n of ['beam', 'pool']) {
      o[n].material.uniforms.uT.value = t;
      fade(o[n], boom < 0 ? on * (0.8 + Math.sin(t * 47) * 0.2) : Math.max(0, 1 - boom * 5));
    }
    o.beam.visible = t < 2.08;
    for (let i = 0; i < 22; i++) {
      const c = o['s' + i],
        a = i * 2.4,
        s = Math.max(0, boom),
        out = 4.5 + (i % 5) * 1.5;
      c.visible = boom > 0 && boom < 0.62;
      c.position.set(
        Math.cos(a) * s * out,
        Math.max(0.08, 1.15 + Math.sin(a) * 0.5 + (2 + (i % 4)) * s - 11 * s * s),
        -2.1 + Math.sin(a * 1.7) * s * out,
      );
      c.rotation.set(s * 11 + i, a, s * 8);
    }
    // crawling: flat, thin, longer in jerks. Then all of it snaps back
    const k = clamp((t - 0.68) / 0.72) * 6,
      step = (Math.floor(k) + ease((k % 1) * 1.8)) / 6,
      snap = clamp((t - 1.5) / 0.2),
      back = ease(snap);
    const ring = t > 1.5 ? Math.sin((t - 1.5) * 30) * Math.max(0, 1 - (t - 1.5) * 3.2) * 0.22 : 0;
    off.hide = t < 0.68;
    off.crawl = t < 1.52;
    off.tall = (0.12 + step * 1.45) * (1 - back) + back + ring;
    off.thin = 0.46 * (1 - back) + back - ring * 0.6;
    off.lean = (1.08 + step * 0.16) * (1 - back);
    // he keeps looking at you
    off.look = 1.2 * (1 - back);
    off.z = -1.95 * (1 - back);
    off.y = (1.15 - step * 0.75 + Math.sin(t * 38) * 0.03) * (1 - back) + Math.sin(snap * Math.PI) * 0.9;
    off.x = t < 1.5 ? Math.sin(Math.floor(k * 2) * 2.4) * 0.09 : 0;
    // turns round and puts a fist through it
    off.turn = Math.PI * (ease((t - 1.74) / 0.16) - ease((t - 2.3) / 0.26));
    const hit = t > 1.92 && t < 2.28 ? Math.sin(clamp((t - 1.92) / 0.34) * Math.PI) : 0;
    off.z -= hit * 1.25;
    if (hit) {
      off.lean = hit * 0.5;
    }
    off.y += hit * 0.5;
  },
];
// the moment of each one, through G.fx: looks and noise only, nothing is broken or hurt
const at_ = { x: 0, y: 0, z: 0 },
  vel = { x: 0, y: 0, z: 0 };
const up = (p, h) => {
  at_.x = p.x;
  at_.y = p.y + h;
  at_.z = p.z;
  return at_;
};
function shower(fx, p, n, colours, size, power) {
  for (let i = 0; i < n; i++) {
    vel.x = (Math.random() - 0.5) * power;
    vel.y = power * (0.5 + Math.random() * 0.7);
    vel.z = (Math.random() - 0.5) * power;
    fx.cube?.({
      p: up(p, 1),
      v: vel,
      s: size * (0.6 + Math.random() * 0.8),
      c: colours[i % colours.length],
      life: 0.9 + Math.random() * 0.9,
      g: 20,
    });
  }
}
// 1 beside me, 0 far away: somebody else's arrival does not throw my view about
const near = (p) => clamp(1 - Math.hypot(G.cam.position.x - p.x, G.cam.position.z - p.z) / 30);
function slam(fx, p, radius, colour, shake) {
  fx.ring?.(up(p, 0.2), radius, 0.45, colour);
  fx.ring?.(up(p, 0.2), radius * 0.6, 0.3, '#ffffff');
  if (near(p) > 0) {
    fx.shake?.(shake * near(p));
  }
}
const BANG = [
  null,
  (fx, p) => {
    slam(fx, p, 7, '#ffcb1f', 0.35);
    shower(fx, p, 34, ['#fff9ee', '#15101f'], 0.22, 11);
    fx.confetti?.(up(p, 2), 40);
  },
  (fx, p) => {
    fx.explode?.(up(p, 1.5), 2.6, { c: '#d9a05a', c2: '#7a4a22' });
    slam(fx, p, 6, '#d9a05a', 0.3);
    shower(fx, p, 30, ['#c98a4a', '#8a5a2a', '#ffcb1f'], 0.24, 13);
  },
  (fx, p) => {
    slam(fx, p, 6, '#4be1ff', 0.25);
    fx.confetti?.(up(p, 3), 90);
    shower(fx, p, 18, ['#ff3d7f', '#ffcb1f', '#4be1ff'], 0.14, 9);
  },
  (fx, p) => {
    slam(fx, p, 5, '#b58cff', 0.2);
    if (near(p) > 0.6) {
      fx.flash?.('#d9c2ff', 0.18);
    }
    fx.confetti?.(up(p, 2), 60);
    shower(fx, p, 24, ['#b58cff', '#fff6a0'], 0.14, 10);
  },
  (fx, p) => {
    fx.explode?.(up(p, 1), 3.4);
    slam(fx, p, 9, '#ff8a1e', 0.6);
    shower(fx, p, 30, ['#ff8a1e', '#ffcb1f', '#3a2d44'], 0.2, 15);
  },
  (fx, p) => {
    fx.explode?.(up(p, 1.5), 2.4, { c: '#ffe27a', c2: '#c98a12' });
    slam(fx, p, 7, '#ffcb1f', 0.35);
    shower(fx, p, 50, ['#ffcb1f', '#ffe27a', '#fff6a0'], 0.22, 13);
    fx.confetti?.(up(p, 2), 40);
  },
  // Blackout lands quietly: no flash, only a low ring of dust
  (fx, p) => {
    fx.ring?.(up(p, 0.15), 4, 0.5, '#4a3a66');
    shower(fx, p, 10, ['#e8b23a', '#2a2a36'], 0.1, 6);
  },
  (fx, p) => {
    slam(fx, p, 6, '#3df5ff', 0.25);
    fx.ring?.(up(p, 1.8), 4, 0.4, '#ffc766', 0);
    shower(fx, p, 30, ['#ffc766', '#b0662a', '#3df5ff'], 0.16, 10);
  },
  (fx, p) => {
    fx.explode?.(up(p, 0.8), 3.6, { c: '#ffe27a', c2: '#ff8a1e' });
    slam(fx, p, 12, '#ffd45a', 0.9);
    if (near(p) > 0.5) {
      fx.flash?.('#fff0b0', 0.3);
    }
    shower(fx, p, 60, ['#ffe27a', '#ffcb1f', '#fff6e6', '#ff3da5'], 0.24, 17);
  },
  (fx, p) => {
    slam(fx, p, 6, '#8dff3a', 0.35);
    shower(fx, p, 30, ['#6a3f2a', '#4f7a34', '#3a2418', '#a8ff3d'], 0.2, 11);
  },
  (fx, p) => {
    slam(fx, p, 6, '#bfe4ff', 0.35);
    if (near(p) > 0.5) {
      fx.flash?.('#dcefff', 0.14);
    }
    shower(fx, p, 26, ['#e8f4ff', '#7ab8ff', '#241a38'], 0.12, 12);
  },
];

// fx: gives G.fx, left out where there is no world to throw things into (the locker)
export function makeEntries(scene, fx?) {
  const free = [],
    on = [];
  function make(i) {
    const root = entry(i),
      o = { root };
    root.traverse((c) => {
      if (c.name) {
        o[c.name] ||= c;
      }
    });
    return {
      i,
      o,
      root,
      t: 0,
      id: null,
      off: { x: 0, y: 0, z: 0, hide: false, turn: 0, kneel: false, tall: 1, thin: 1, lean: 0, look: 0, crawl: false },
      sound: null,
      at: { x: 0, y: 0, z: 0 },
    };
  }
  function done(n) {
    const e = on.splice(n, 1)[0];
    scene.remove(e.root);
    (free[e.i] ||= []).push(e);
  }
  return {
    // face: which way the one arriving looks, as a mesh is turned. sound(name, place) may be left out
    play(i, id, x, y, z, face, sound, size = 1) {
      if (!MOVE[i]) {
        return;
      }
      for (let n = on.length; n--;) {
        if (on[n].id === id) {
          done(n);
        }
      }
      const e = free[i]?.pop() || make(i);
      e.id = id;
      e.t = 0;
      e.sound = sound;
      e.size = size;
      e.at.x = x;
      e.at.y = y;
      e.at.z = z;
      e.root.position.set(x, y, z);
      e.root.rotation.set(0, face, 0);
      on.push(e);
      this.step(e, 0);
      scene.add(e.root);
      sound?.(SOUND[i][0], e.at);
    },
    step(e, t) {
      const off = e.off;
      off.x = off.y = off.z = off.turn = off.lean = off.look = 0;
      off.tall = off.thin = 1;
      off.hide = off.kneel = off.crawl = false;
      // the door stands behind the spot, so its place is set each time
      MOVE[e.i](e.o, t, off);
      if (e.i == 4) {
        e.root.position.set(
          e.at.x - Math.sin(e.root.rotation.y) * 0.9,
          e.at.y,
          e.at.z - Math.cos(e.root.rotation.y) * 0.9,
        );
      }
      // everything goes small before it is taken away
      e.root.scale.setScalar(
        e.size * (e.i == 1 || e.i == 3 ? 1 : Math.max(0.01, Math.min(1, (lenOf(e.i) - t) / 0.22))),
      );
    },
    update(dt) {
      for (let n = on.length; n--;) {
        const e = on[n],
          was = e.t,
          at = SOUND[e.i][2];
        e.t += dt;
        if (was < at && e.t >= at) {
          e.sound?.(SOUND[e.i][1], e.at);
          if (fx?.()) {
            BANG[e.i](fx(), e.at);
          }
        }
        if (e.t >= lenOf(e.i)) {
          done(n);
          continue;
        }
        for (const [when, name] of CUES[e.i] || []) {
          if (was < when && e.t >= when) {
            e.sound?.(name, e.at);
          }
        }
        this.step(e, e.t);
      }
    },
    drop(id) {
      for (let n = on.length; n--;) {
        if (on[n].id === id) {
          done(n);
        }
      }
    },
    off(id) {
      for (const e of on) {
        if (e.id === id) {
          return e.off;
        }
      }
      return null;
    },
    clear() {
      for (let n = on.length; n--;) {
        done(n);
      }
    },
  };
}
