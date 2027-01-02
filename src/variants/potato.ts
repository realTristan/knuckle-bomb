// Hot potato: one monke has the bomb. Hit somebody, or run into them, and it is theirs. Who holds it when the time is up is
// out, and comes back tiny: no bomb for them, but they can still shove everybody about.
// The host says who holds it and when it blows, and every page has the whole state, so any of them can go on.
import * as THREE from 'three';
import { V, arr, PAL, tallOf, clamp } from '../core.ts';
import { toon, inkMat } from '../toon.ts';
import { paint } from '../rules.ts';
import { makeMark } from './mark.ts';

const FIRST = 4,
  GAP = 1.5,
  BREAK = 4,
  NOBACK = 1.6,
  TOUCH = 2.1,
  SLAP = 3.4,
  FAST = 1.22,
  SURVIVE = 2,
  WIN = 10;
// a pass in the last moment still leaves this long to get rid of it, once for each bomb
const GRACE = 1.5,
  BLAST = 8,
  SHOVED = 11;
const BOMB =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 14c1-7 7-9 11-5" fill="none" stroke="#1c1230" stroke-width="4" stroke-linecap="round"/><path d="M22 14l3-5 9 5-3 5" fill="#8d7f99" stroke="#1c1230" stroke-width="3" stroke-linejoin="round"/><circle cx="21" cy="29" r="15" fill="#3a2b59" stroke="#1c1230" stroke-width="4"/><path d="M12 27c1-5 4-8 9-9" fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round"/><path class="mo-po-spark" d="M41 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffcb1f" stroke="#1c1230" stroke-width="2" stroke-linejoin="round"/></svg>';

let X,
  G,
  S = null,
  el = null,
  panic = null,
  shown = '',
  tick = 0,
  pulse = 0,
  kit = null,
  sign = null;
const out = new Set(),
  wins = new Map(),
  flee = new Map(),
  A = V(),
  B = V();

const P = (id) => G.players.get(id);
const live = () => S.phase == 'live';
const inside = () => X.people().filter((p) => !out.has(p.id));
const name = (p) => (p.id == G.me ? 'You' : p.name);
const whole = (n, most) => (Number.isInteger(n) ? clamp(n, 0, most) : 0);
// the last seconds
const hot = () => live() && S.at - G.time <= 3.5;

// ---------- the bomb on the head and the mark over it ----------
// kept for the whole page, so the room's clearing away leaves them alone
// the banner when the bomb lands on somebody
function bombTitle(last, p) {
  if (last) {
    return 'Last bomb';
  }
  return p.id == G.me ? 'You have it' : 'Hot potato';
}
// what the box on top says about whoever holds it
function carrierText(p, idle) {
  if (!p) {
    return idle;
  }
  return p.id == G.me ? 'Shoot or bump to pass' : p.name + ' has it';
}
function make() {
  if (kit) {
    return kit;
  }
  const at = (g, x, y, z, rz = 0) => g.rotateZ(rz).translate(x, y, z);
  const bomb = paint([
    [new THREE.SphereGeometry(0.5, 18, 14), '#3a2b59'],
    [at(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.4, 0.5), -0.22, 0.17, 0.39, 0.6), '#fff6e6'],
    [at(new THREE.CylinderGeometry(0.19, 0.23, 0.12, 14), 0.17, 0.46, 0, -0.36), '#8d7f99'],
    [at(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 14), 0.21, 0.56, 0, -0.36), '#b9aec2'],
    [
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([V(0.23, 0.6, 0), V(0.3, 0.82, 0), V(0.48, 0.86, 0), V(0.56, 0.74, 0)]),
        12,
        0.045,
        7,
      ),
      '#e3aa62',
    ],
  ]);
  const shape = new THREE.Shape(
    [
      [0, -0.6],
      [0.62, 0.08],
      [0.26, 0.08],
      [0.26, 0.6],
      [-0.26, 0.6],
      [-0.26, 0.08],
      [-0.62, 0.08],
    ].map((q) => new THREE.Vector2(...q)),
  );
  const arrow = paint([
    [
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.2,
        bevelThickness: 0.08,
        bevelSize: 0.07,
        bevelSegments: 2,
      }).translate(0, 0, -0.1),
      PAL.pink,
    ],
  ]);
  const group = (parts, ink, over?) => {
    const g = new THREE.Group(),
      body = new THREE.Mesh(parts.geo, over ? new THREE.MeshBasicMaterial({ color: PAL.pink }) : toon()),
      line = new THREE.Mesh(parts.ink, inkMat(ink));
    g.add(line, body);
    // the mark shows through walls
    if (over) {
      const onTop: [THREE.Mesh<THREE.BufferGeometry, THREE.Material>, number][] = [
        [line, 10],
        [body, 11],
      ];
      for (const [m, n] of onTop) {
        m.material.depthTest = false;
        m.material.transparent = true;
        m.renderOrder = n;
      }
    }
    for (const m of [body, line]) {
      m.userData.shared = true;
    }
    return g;
  };
  const b = group(bomb, 0.05),
    spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: PAL.yel }));
  spark.position.set(0.57, 0.72, 0);
  spark.userData.shared = true;
  b.add(spark);
  return (kit = { bomb: b, spark, mark: group(arrow, 0.06, true) });
}
function place(dt) {
  const K = kit,
    p = S.holder && P(S.holder),
    show = !!p && live() && p.alive;
  const own = show && p.id == G.me && !p.third;
  K.bomb.visible = show && !own;
  K.mark.visible = show && p.id != G.me;
  if (!show) {
    return sign?.off();
  }
  pulse = Math.max(0, pulse - dt * 6);
  const y = p.p.y + tallOf(p.look) * p.scale,
    k = clamp(1 - (S.at - G.time) / S.len, 0, 1),
    jitter = hot() ? 0.12 : 0;
  // it swells as it goes, and at the end it will not hold still
  K.bomb.position.set(
    p.p.x + Math.sin(G.time * 61) * jitter,
    y + 0.25 + k * 0.3,
    p.p.z + Math.cos(G.time * 53) * jitter,
  );
  K.bomb.scale.setScalar(p.scale * (1 + k * 0.6 + pulse * 0.28));
  K.bomb.rotation.y = G.time * 1.3;
  K.spark.rotation.set(G.time * 9, G.time * 7, 0);
  K.spark.scale.setScalar(1 + pulse);
  K.mark.position.set(p.p.x, y + 1.9 + Math.sin(G.time * 7) * 0.18, p.p.z);
  K.mark.rotation.y = Math.atan2(G.cam.position.x - p.p.x, G.cam.position.z - p.p.z);
  // when it is mine, the way to the nearest one to give it to
  const to = p.id == G.me && victim(p);
  if (to) {
    sign?.at(to.p, 4.5);
  } else {
    sign?.off();
  }
}

function victim(h) {
  let best = null,
    near = 1e9;
  for (const q of G.players.values()) {
    if (q === h || !q.alive || q.dummy || out.has(q.id) || (q.id == S.back && G.time < S.backT)) {
      continue;
    }
    const d = h.p.distanceTo(q.p);
    if (d < near) {
      near = d;
      best = q;
    }
  }
  return best;
}

// ---------- host ----------
// short, shorter with fewer left, and never quite the same
const fuse = (n) => Math.min(12, 5 + n * 0.7) + Math.random() * 2;
function give(id, n, len, at = G.time + len) {
  // the last bomb of the match blows just before the time is up
  const left = G.endsAt - G.time - 1;
  if (left - len < 8) {
    len = Math.max(3, left);
    at = G.time + len;
  }
  X.send('pbomb', { a: id, i: n, v: [+at.toFixed(2), +len.toFixed(2)] });
}
const random = (l) => l[(Math.random() * l.length) | 0];
function may(q, h) {
  return (
    q &&
    q !== h &&
    q.alive &&
    !q.dummy &&
    !out.has(q.id) &&
    !(q.id == S.back && G.time < S.backT) &&
    G.time - S.passT > 0.3
  );
}
// running into somebody is enough, pulling the trigger reaches a bit further
function slap(h) {
  if (!h.alive) {
    return;
  }
  const reach = h.firing ? SLAP : TOUCH;
  for (const q of G.players.values()) {
    if (!may(q, h)) {
      continue;
    }
    const x = q.p.x - h.p.x,
      z = q.p.z - h.p.z,
      l = Math.hypot(x, z);
    if (
      l > reach ||
      Math.abs(q.p.y - h.p.y) > 2.6 ||
      (l > TOUCH && (x * -Math.sin(h.yaw) + z * -Math.cos(h.yaw)) / l < 0.3)
    ) {
      continue;
    }
    return X.send('ppass', { a: h.id, b: q.id });
  }
}
function run() {
  if (!live()) {
    if (G.time < S.next || G.endsAt - G.time < 4) {
      return;
    }
    const l = inside();
    // between two bombs of one round, or a new round with everybody
    if (S.phase == 'gap' && l.length > 1) {
      return give(random(l).id, S.round, fuse(l.length));
    }
    const all = X.people();
    if (all.length > 1) {
      give(random(all).id, S.round + 1, fuse(all.length));
    }
    return;
  }
  const h = P(S.holder),
    l = inside();
  if (l.length < 2) {
    return end(l);
  }
  if (!h || out.has(h.id)) {
    return give(random(l).id, S.round, S.len, Math.max(S.at, G.time + 5));
  }
  if (G.time >= S.at) {
    X.send('pout', { a: h.id, i: (Math.random() * 1e6) | 0 });
    const rest = l.filter((p) => p !== h);
    for (const p of rest) {
      X.add(p.id, SURVIVE, p.p, 'potato');
    }
    if (rest.length < 2) {
      end(rest);
    }
    return;
  }
  slap(h);
}
// throws somebody I run away from a place
function shove(p, from, power) {
  if (!G.mine(p) || !p.alive) {
    return;
  }
  B.set(p.p.x - from.x, 0, p.p.z - from.z);
  B.setLength(power).setY(power * 0.8);
  if (p.id == G.me) {
    G.player?.knock?.(B.clone());
  } else {
    p.v.copy(B);
    p.ground = false;
  }
}
function boom(p, seed) {
  A.copy(p.p).y += 1.5;
  G.fx?.explode?.(A, BLAST);
  for (let i = 0; i < 4; i++) {
    G.fx?.explode?.(B.set(A.x + Math.sin(i * 1.6) * 3.4, A.y + (i % 2) * 2, A.z + Math.cos(i * 1.6) * 3.4), 3, {
      quiet: true,
    });
  }
  G.fx?.ring?.(A, 12, 0.5, PAL.orange, 0);
  G.fx?.confetti?.(A, 80);
  G.fx?.pop?.('Boom', A, 64, PAL.orange, true);
  const near = clamp(1 - G.cam.position.distanceTo(A) / 45, 0, 1);
  G.fx?.shake?.(0.3 + near * 0.7);
  if (near > 0.5) {
    G.fx?.flash?.('#ffd27a', near * 0.5);
  }
  G.audio?.play?.('bigboom', { p: A });
  G.world?.blast?.(A, 3.5, seed);
  for (const q of G.players.values()) {
    if (q !== p && q.p.distanceTo(p.p) < 10) {
      shove(q, p.p, SHOVED * 1.6);
    }
  }
}
// those who are out stay tiny, on every page
function shrink() {
  for (const p of G.players.values()) {
    if (out.has(p.id) && p.alive) {
      p.st.shrink = G.time + 0.5;
    }
  }
}
function grow() {
  for (const i of out) {
    delete P(i)?.st.shrink;
  }
  out.clear();
}
// red round the edge of my own screen while it is mine
function alarm() {
  if (!panic) {
    panic = document.createElement('div');
    panic.className = 'mo-po-panic';
    panic.hidden = true;
    document.getElementById('hud')?.prepend(panic);
  }
  const mine = G.phase == 'play' && live() && S.holder == G.me && !!G.self()?.alive;
  if (panic.hidden == mine) {
    panic.hidden = !mine;
  }
  const cls = hot() ? 'mo-po-panic hot' : 'mo-po-panic';
  if (panic.className != cls) {
    panic.className = cls;
  }
}
// rounds won, mine and the best of the others: what decides the match
function standing() {
  let best = 0;
  for (const [id, n] of wins) {
    if (id != G.me && P(id)) {
      best = Math.max(best, n);
    }
  }
  const mine = wins.get(G.me) || 0;
  return mine || best ? 'Wins: you ' + mine + ', best ' + best : '';
}
function win(p) {
  A.copy(p.p).y += 3;
  G.fx?.confetti?.(A, 120);
  for (let i = 0; i < 5; i++) {
    G.fx?.explode?.(B.set(p.p.x + Math.sin(i * 1.25) * 5, p.p.y + 5 + (i % 3), p.p.z + Math.cos(i * 1.25) * 5), 2, {
      quiet: i > 1,
    });
  }
  X.say(name(p) + (p.id == G.me ? ' win the round' : ' wins the round'), standing());
  X.sound('crown');
}
function end(l) {
  const w = l[0];
  if (w) {
    X.add(w.id, WIN, w.p, 'potato');
  }
  X.send('pwin', w ? { a: w.id, i: (wins.get(w.id) || 0) + 1 } : {});
}

export default {
  on: {
    pbomb(d) {
      const at = d.v?.[0],
        len = d.v?.[1];
      if (!P(d.a) || !Number.isFinite(at) || !Number.isFinite(len)) {
        return;
      }
      const fresh = d.i !== S.round || S.phase != 'live',
        round = whole(d.i, 999);
      // a new round: the ones who were out come back by themselves, see respawn
      if (round != S.round) {
        grow();
      }
      Object.assign(S, {
        phase: 'live',
        holder: d.a,
        round,
        at: clamp(at, G.time - 1, G.time + 30),
        len: clamp(len, 1, 30),
        back: null,
        passT: G.time,
        grace: fresh ? false : S.grace,
      });
      tick = 0;
      if (!fresh) {
        return;
      }
      const p = P(d.a),
        last = at > G.endsAt - 2;
      X.say(
        bombTitle(last, p),
        p.id == G.me ? 'Shoot or bump to pass' : '',
      );
      X.sound('siren');
    },
    ppass(d) {
      const p = P(d.b),
        q = P(d.a);
      if (!p || !live()) {
        return;
      }
      Object.assign(S, { holder: p.id, back: d.a, backT: G.time + NOBACK, passT: G.time });
      if (!S.grace && S.at - G.time < GRACE) {
        Object.assign(S, { at: G.time + GRACE, grace: true });
      }
      pulse = 1;
      tick = 0;
      A.copy(p.p).y += 2.2;
      G.fx?.ring?.(A, 3.5, 0.35, PAL.orange, 0);
      G.fx?.confetti?.(A, 14);
      G.fx?.pop?.('Tag', A, 40, PAL.orange, true);
      if (q) {
        shove(p, q.p, SHOVED * 0.6);
      }
      X.sound('boing', p);
      if (p.id == G.me) {
        X.say('You have it', 'Shoot or bump to pass');
        G.audio?.play?.('low', { own: 1 });
        G.fx?.shake?.(0.4);
      } else if (q?.id == G.me) {
        G.audio?.play?.('coin', { own: 1 });
        G.fx?.pop?.('Passed', A, 28, PAL.cyan);
      }
    },
    pout(d) {
      const p = P(d.a);
      if (!p) {
        return;
      }
      out.add(p.id);
      Object.assign(S, { phase: 'gap', holder: null, next: G.time + GAP });
      boom(p, whole(d.i, 1e6));
      X.say(name(p) + (p.id == G.me ? ' are out' : ' is out'), p.id == G.me ? 'Shove them' : inside().length + ' left');
      if (G.mine(p) && p.alive) {
        G.send('die', { id: p.id, by: null, w: 'bomb', head: false, p: arr(p.p), dir: [0, 1, 0], f: 40 });
      }
    },
    pwin(d) {
      const p = d.a && P(d.a);
      Object.assign(S, { phase: 'wait', holder: null, next: G.time + BREAK });
      grow();
      if (!p) {
        return;
      }
      wins.set(p.id, whole(d.i, 999));
      win(p);
    },
  },

  start(x) {
    X = x;
    G = x.G;
    out.clear();
    wins.clear();
    flee.clear();
    S = {
      phase: 'wait',
      holder: null,
      round: 0,
      at: 0,
      len: 15,
      next: G.time + FIRST,
      back: null,
      backT: 0,
      passT: 0,
      grace: false,
    };
    shown = '';
    tick = pulse = 0;
    const K = make();
    K.bomb.visible = K.mark.visible = false;
    X.layer.add(K.bomb, K.mark);
    // no rides here: whoever sat in one could not be tagged
    G.vehicles?.clear?.(1e9);
    X.say('Hot potato', 'Do not hold it when it blows');
  },
  stop() {
    grow();
    wins.clear();
    flee.clear();
    panic?.remove();
    sign?.remove();
    S = el = panic = sign = null;
  },

  update(dt) {
    G.vehicles?.clear?.(1e9);
    if (X.host) {
      run();
    }
    shrink();
    // faster and higher the less there is left
    const p = live() && S.holder && P(S.holder);
    if (!p) {
      return;
    }
    const k = clamp((S.at - G.time) / S.len, 0, 1);
    if (G.audio) {
      G.audio.intensity = Math.max(G.audio.intensity || 0, 1 - k);
    }
    if ((tick -= dt) > 0) {
      return;
    }
    tick = 0.09 + k * 0.8;
    pulse = 1;
    G.audio?.play?.(
      'mine',
      p.id == G.me ? { own: 1, pitch: 1.9 - k * 0.9 } : { p: p.p, pitch: 1.9 - k * 0.9, vol: 1.3 },
    );
    G.fx?.ring?.(A.copy(p.p).setY(p.p.y + 0.15), 2.4 + (1 - k) * 2, 0.3, PAL.pink);
    if (p.id == G.me && hot()) {
      G.fx?.shake?.(0.12);
    }
  },
  // hits do no harm here, they only push. Falling off the map is still falling
  allow(to, by, d) {
    if (by && d.w != 'fall') {
      d.dmg = 0.1;
    }
    return true;
  },
  onHurt(d) {
    if (!X.host || !live() || d.by != S.holder || d.by == d.id) {
      return;
    }
    const h = P(d.by),
      q = P(d.id);
    if (h && may(q, h)) {
      X.send('ppass', { a: h.id, b: q.id });
    }
  },
  // the one with the bomb is a bit quicker, see run() in js/powerups.js
  pace: (p) => (S && live() && S.holder == p.id ? FAST : 1),

  over(late) {
    if (!late) {
      return null;
    }
    const l = X.people(),
      worth = (p) => (wins.get(p.id) || 0) * 1e4 + (p.score || 0);
    const top = Math.max(0, ...l.map(worth));
    return { win: l.filter((p) => worth(p) == top).map((p) => p.id) };
  },

  // rounds won, for the results
  tally: (id) => wins.get(id) || 0,

  bot(p) {
    if (!S || !live() || out.has(p.id)) {
      return null;
    }
    if (p.id == S.holder) {
      let best = null,
        near = 1e9;
      for (const q of G.players.values()) {
        if (q === p || !q.alive || q.dummy || out.has(q.id) || (q.id == S.back && G.time < S.backT)) {
          continue;
        }
        const d = p.p.distanceTo(q.p);
        if (d < near) {
          near = d;
          best = q;
        }
      }
      return best && { go: best.p, at: best, run: true };
    }
    const h = P(S.holder);
    if (!h) {
      return null;
    }
    const d = p.p.distanceTo(h.p);
    // far from it: go about, and never towards the one who has it
    if (d > 24) {
      let q = null,
        near = 40;
      for (const o of G.players.values()) {
        if (o === p || o === h || !o.alive || o.dummy || out.has(o.id)) {
          continue;
        }
        const l = p.p.distanceTo(o.p);
        if (l < near) {
          near = l;
          q = o;
        }
      }
      return { at: q };
    }
    let f = flee.get(p.id);
    // each one runs its own way, or they would all go as one
    if (!f) {
      flee.set(p.id, (f = { go: V(), t: -9, lean: 0 }));
    }
    if (G.time > f.t || f.t > G.time + 2) {
      f.t = G.time + 0.5 + Math.random() * 0.6;
      f.lean = (Math.random() - 0.5) * 1.4;
      const W = G.world,
        bx = W.bounds.x - 3,
        bz = W.bounds.z - 3,
        away = Math.atan2(p.p.z - h.p.z, p.p.x - h.p.x) + f.lean;
      // straight away from it, or off to one side where the map ends
      for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) {
        const x = p.p.x + Math.cos(away + turn) * 12,
          z = p.p.z + Math.sin(away + turn) * 12;
        B.set(clamp(x, -bx, bx), 0, clamp(z, -bz, bz));
        if (B.x == x && B.z == z) {
          break;
        }
      }
      f.go.set(B.x, W.ground(B.x, B.z, p.p.y + 6), B.z);
    }
    return { go: f.go, at: d < 16 ? h : undefined, run: true };
  },

  hud(root) {
    root.innerHTML = `<div class="mo-po"><div class="mo-po-clock">${BOMB}<b></b></div><b class="mo-po-who"></b><small class="mo-po-wins" hidden></small></div>`;
    el = {
      box: root.firstChild,
      time: root.querySelector('.mo-po-clock b'),
      who: root.querySelector('.mo-po-who'),
      wins: root.querySelector('.mo-po-wins'),
    };
    shown = '';
    sign ||= makeMark(BOMB, '#ee2f78');
  },
  draw(dt = 0) {
    if (!S) {
      return;
    }
    place(dt);
    alarm();
    if (!el) {
      return;
    }
    const on = live(),
      p = on && P(S.holder),
      s = Math.max(0, Math.ceil((on ? S.at : S.next) - G.time));
    const idle = X.people().length < 2 ? 'Waiting for players' : 'Next bomb';
    const carrier = carrierText(p, idle);
    const mine = p && p.id == G.me ? 'Pass it!' : carrier;
    const who = out.has(G.me) ? 'Out: shove them' : mine;
    const held = p?.id == G.me ? ' mine' : '';
    const cls = 'mo-po' + (on ? held : ' idle') + (on && s <= 5 ? ' hot' : '');
    // the rounds only between two bombs
    const tally = on ? '' : standing(),
      sig = cls + s + who + tally;
    if (sig == shown) {
      return;
    }
    shown = sig;
    el.box.className = cls;
    el.time.textContent = s;
    el.who.textContent = who;
    el.wins.textContent = tally;
    el.wins.hidden = !tally;
  },

  snapshot: () => S && { ...S, out: [...out], wins: Object.fromEntries(wins) },
  restore(s) {
    if (!S || !s || typeof s !== 'object') {
      return;
    }
    const n = (x, lo, hi, d = lo) => (Number.isFinite(x) ? clamp(x, lo, hi) : d);
    Object.assign(S, {
      grace: !!s.grace,
      phase: ['wait', 'gap', 'live'].includes(s.phase) ? s.phase : 'wait',
      holder: typeof s.holder === 'string' ? s.holder : null,
      round: whole(s.round, 999),
      at: n(s.at, G.time - 1, G.time + 30),
      len: n(s.len, 1, 30, 15),
      next: n(s.next, 0, G.time + 10, G.time),
      back: typeof s.back === 'string' ? s.back : null,
      backT: n(s.backT, 0, G.time + NOBACK),
      passT: G.time,
    });
    out.clear();
    wins.clear();
    if (Array.isArray(s.out)) {
      for (const id of s.out.slice(0, 16)) {
        if (typeof id === 'string') {
          out.add(id);
        }
      }
    }
    for (const [id, w] of Object.entries(s.wins || {}).slice(0, 16)) {
      wins.set(id, whole(w, 999));
    }
  },
};
