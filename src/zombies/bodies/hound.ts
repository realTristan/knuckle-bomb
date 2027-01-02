// Junkyard Mutt and Howler (tools/zombies/hound.js): four legs, so they do not use the walker's pose. quad() in look.ts
// hands the whole drawing over. Read from z.act, z.sk, z.sp and how it moves, so every screen shows the same.
// Careful: J is where the sculpts have their joints. Legs: rx below zero swings a foot forward; body: above zero, nose down.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ease = (x) => x * x * (3 - 2 * x),
  mix = (a, b, k) => a + (b - a) * k,
  wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

// y: the hips above the ground; f, h: shoulder and hip [out, up, forward]; knees from there; neck, jaw, tail
const J = {
  dog: {
    y: 0.8,
    f: [0.25, 0, 0.42],
    h: [0.22, 0.02, -0.52],
    fk: [-0.34, -0.07],
    hk: [-0.32, 0.16],
    neck: [0.38, 0.8],
    jaw: [-0.03, 0.08],
    tail: [0.2, -0.68],
    stride: 2.5,
    tall: 1.9,
  },
  wolf: {
    y: 1.3,
    f: [0.44, -0.02, 0.6],
    h: [0.36, 0.02, -0.74],
    fk: [-0.55, -0.11],
    hk: [-0.52, 0.26],
    neck: [0.62, 1.16],
    jaw: [-0.04, 0.1],
    tail: [0.22, -1.08],
    stride: 1.7,
    tall: 2.9,
  },
};
const states = new WeakMap();
const P = { y: 0, pitch: 0, roll: 0, neck: 0, hx: 0, hy: 0, jaw: 0, tx: 0, ty: 0 };
const legs = [0, 1, 2, 3].map(() => [0, 0]); // front left, front right, hind left, hind right: [upper, knee]

function pose(z, c, q, j) {
  const t = c.now,
    s = z.seed % 997,
    idle = Math.sin(c.t * 2.4 + s),
    speed = q.speed,
    run = clamp((speed - 2.5) / 3),
    walk = clamp(speed / 1.5);
  Object.assign(P, { y: 0, pitch: 0, roll: 0, neck: 0, hx: 0, hy: 0 });
  P.jaw = 0.16 + Math.max(0, Math.sin(c.t * 9 + s)) * 0.14 + run * 0.2;
  P.tx = idle * 0.08;
  P.ty = Math.sin(c.t * 3.1 + s) * 0.35;
  // a trot when slow (legs cross over), a bounding gallop when fast (front pair, then hind pair)
  const ph = q.ph,
    gallop = run,
    off = [
      [0, 0],
      [Math.PI, 0.5],
      [Math.PI, Math.PI + 0.1],
      [0, Math.PI + 0.6],
    ];
  for (let i = 0; i < 4; i++) {
    const a = ph + mix(off[i][0], off[i][1], gallop),
      swing = Math.sin(a),
      lift = Math.max(0, Math.cos(a)),
      front = i < 2;
    legs[i][0] = swing * mix(0.5, 0.85, gallop) * walk;
    legs[i][1] = (front ? 1 : -0.7) * lift * mix(0.8, 1.35, gallop) * walk;
  }
  P.y = (Math.abs(Math.sin(ph)) * 0.05 * (1 - gallop) + Math.max(0, Math.sin(ph + 0.9)) * 0.2 * gallop) * walk;
  P.pitch = Math.sin(ph + 2.3) * 0.17 * gallop;
  P.neck = 0.1 * run;
  P.hx = -P.pitch * 0.7 + idle * 0.05;
  P.tx += -0.35 * run + Math.sin(ph) * 0.15 * walk;
  // leaning into a turn, looking where it goes
  P.roll = clamp(q.turn * 0.09, -0.3, 0.3) * walk;
  P.hy = clamp(q.turn * 0.22, -0.7, 0.7) + Math.sin(c.t * 0.9 + s) * 0.2 * (1 - walk);

  const sk = z.sk,
    sp = z.sp;
  // in the air (over something low, or hopping back): stretched out
  const air = q.air;
  if (air > 0.02 && sk != 'pounce') {
    const up = clamp(q.vy / 6, -1, 1);
    legs.forEach((l, i) => {
      l[0] = mix(l[0], i < 2 ? -0.75 - up * 0.3 : 0.85 + up * 0.2, air);
      l[1] = mix(l[1], i < 2 ? 0.5 : -0.5, air);
    });
    P.pitch = mix(P.pitch, -0.28 * up, air);
  }
  let bite = -1;
  if (z.act == 'swing') {
    bite = (t - z.actT) / q.swing;
  } else if (sk == 'snap' && sp > 0.5) {
    bite = (sp - 0.5) / 0.5;
  }
  if (bite >= 0 && bite < 1) {
    // back with the jaws wide, then the whole front end goes in and snaps shut
    const up = ease(clamp(bite / 0.4)),
      go = ease(clamp((bite - 0.42) / 0.14)),
      q2 = 1 - ease(clamp((bite - 0.7) / 0.3));
    P.jaw = mix(mix(P.jaw, 1.05, up), 0.02, go) * q2 + P.jaw * (1 - q2);
    P.pitch += (-0.24 * up * (1 - go) + 0.2 * go) * q2;
    P.neck = mix(P.neck, -0.22 * up + 0.34 * go, q2);
    P.hx += (-0.35 * up * (1 - go) + 0.12 * go) * q2;
    P.y += (0.1 * up * (1 - go) - 0.04 * go) * q2;
    legs[0][0] += (-0.4 * up * (1 - go) - 0.55 * go) * q2;
    legs[1][0] += (-0.25 * up * (1 - go) - 0.6 * go) * q2;
    legs[2][0] += 0.25 * go * q2;
    legs[3][0] += 0.3 * go * q2;
  }
  if (sk == 'crouch') {
    // the warning: flat to the ground, tail high, and a wiggle before it goes
    const k = ease(clamp(sp / 0.35)),
      w = sp > 0.45 ? Math.sin(c.t * 22) : 0;
    P.y = -0.38 * j.y * k;
    P.pitch = 0.16 * k;
    P.roll = w * 0.07;
    P.neck = 0.3 * k;
    P.hx = -0.42 * k;
    P.jaw = 0.55;
    P.tx = 0.55 * k;
    P.ty = w * 0.5;
    legs.forEach((l, i) => {
      l[0] = mix(l[0], i < 2 ? -0.95 : -0.85, k);
      l[1] = mix(l[1], i < 2 ? -0.35 : 1.25, k);
    });
  } else if (sk == 'pounce') {
    const k = clamp(sp),
      up = Math.cos(k * Math.PI);
    P.pitch = -0.42 * up;
    P.neck = -0.1 + 0.2 * k;
    P.hx = -0.1;
    P.jaw = 1.1;
    P.tx = -0.3 + k * 0.5;
    legs.forEach((l, i) => {
      l[0] = i < 2 ? -1.15 - (i ? 0.1 : 0) + 0.3 * k : 1.05 - 1.5 * k * k - (i == 3 ? 0.12 : 0);
      l[1] = i < 2 ? 0.15 : -0.2 + 0.7 * k * k;
    });
  } else if (sk == 'land') {
    const k = 1 - ease(clamp(sp));
    P.y = -0.24 * j.y * k;
    P.pitch = 0.12 * k;
    P.jaw = 0.7 * k;
    legs.forEach((l, i) => {
      l[0] = mix(l[0], i < 2 ? -0.5 : -0.35, k);
      l[1] = mix(l[1], i < 2 ? 0 : 0.6, k);
    });
  } else if (sk == 'howl') {
    // sits back, nose to the sky
    const k = ease(clamp(sp / 0.25)) * (1 - ease(clamp((sp - 0.85) / 0.15))),
      shake = sp > 0.3 ? Math.sin(c.t * 27) * 0.025 : 0;
    P.pitch = -0.4 * k;
    P.y = -0.17 * j.y * k;
    P.neck = -0.55 * k;
    P.hx = -0.72 * k + shake;
    P.hy = 0;
    P.jaw = mix(P.jaw, 0.5 + shake * 4, k);
    P.tx = -0.25 * k;
    legs.forEach((l, i) => {
      l[0] = mix(l[0], i < 2 ? 0.2 : -0.75, k);
      l[1] = mix(l[1], i < 2 ? -0.1 : 1.15, k);
    });
  }
  if (z.act == 'hurt' || t - q.flinch < 0.28) {
    const k = z.act == 'hurt' ? 1 - clamp((t - z.actT) / 0.35) : 0.6;
    P.pitch -= 0.2 * k;
    P.hx += 0.35 * k;
    P.hy += (s & 1 ? 0.5 : -0.5) * k;
    P.jaw += 0.4 * k;
    P.tx -= 0.8 * k;
    P.y -= 0.05 * k;
  }
  if (z.act == 'rise') {
    const k = clamp((t - z.actT) / 1.3);
    P.y = -(1 - ease(k)) * (j.y + 0.9);
    P.pitch = -0.55 * (1 - k);
    legs.forEach((l, i) => {
      l[0] = i < 2 ? -1 + Math.sin(c.t * 14 + i * 3) * 0.6 : l[0] * k;
    });
  }
}
// how it moves, measured from where it is: works for the host and for those who only see it
function measure(z, c) {
  let q = states.get(z);
  if (!q) {
    states.set(
      z,
      (q = {
        x: z.p.x,
        y: z.p.y,
        z: z.p.z,
        yaw: z.yaw,
        speed: 0,
        vy: 0,
        turn: 0,
        air: 0,
        ph: z.seed % 7,
        t: c.now,
        hp: z.hp,
        flinch: -9,
        swing: 0.7,
      }),
    );
  }
  const dt = c.now - q.t;
  if (dt > 0.001) {
    const k = Math.min(1, dt * 10),
      moved = Math.hypot(z.p.x - q.x, z.p.z - q.z) / dt,
      vy = (z.p.y - q.y) / dt;
    q.speed += (Math.min(14, moved) - q.speed) * k;
    q.vy += (clamp(vy, -12, 12) - q.vy) * Math.min(1, dt * 20);
    q.turn += (clamp(wrap(z.yaw - q.yaw) / dt, -6, 6) - q.turn) * k;
    // stairs move it up too, but not that fast
    const flying = z.sk == 'hop' || Math.abs(q.vy) > 4 ? 1 : 0;
    q.air += (flying - q.air) * Math.min(1, dt * 14);
    q.ph += dt * Math.min(q.speed, 11) * J[z.k].stride * (q.speed > 4 ? 0.62 : 1);
    q.x = z.p.x;
    q.y = z.p.y;
    q.z = z.p.z;
    q.yaw = z.yaw;
    q.t = c.now;
  }
  if (z.hp < q.hp) {
    q.flinch = c.now;
  }
  q.hp = z.hp;
  return q;
}

function quad(z, c, dying) {
  const j = J[z.k],
    k = z.k + '_',
    dead = dying >= 0,
    size = z.scale || 1,
    q = measure(z, c);
  // it yelps, is thrown over on its side, and only then comes to pieces
  const flip = dead ? ease(clamp(dying / 0.3)) : 0,
    apart = dead && dying > 0.38 ? (dying - 0.38) * 1.3 : -1,
    s = z.seed & 1 ? 1 : -1;
  if (dead) {
    Object.assign(P, { y: 0, pitch: -0.15 * flip, roll: 0, neck: -0.3 * flip, hx: -0.4 * flip, hy: 0.3 * s, jaw: 0.8 });
    P.tx = -0.6;
    P.ty = s * 0.4;
    legs.forEach((l, i) => {
      l[0] = (i < 2 ? -0.5 : 0.5) * flip + Math.sin(dying * 40 + i * 2) * 0.25;
      l[1] = (i < 2 ? 0.7 : -0.5) * flip;
    });
  } else {
    q.swing = z.k == 'dog' ? 0.6 : 0.9;
    pose(z, c, q, j);
  }
  const hop = Math.sin(clamp(dying / 0.38) * Math.PI) * 0.5 * (dead ? 1 : 0);
  const put = (name, m) => c.drop(k + name, m, apart);
  const roll = P.roll + s * flip * 1.45;
  c.joint(c.ROOT, c.M.identity(), z.p.x, z.p.y + hop * size, z.p.z, 0, z.yaw + Math.PI, 0, size);
  // the trunk turns about a point between hips and shoulders
  c.joint(c.TORSO, c.ROOT, 0, (j.y + P.y) * (1 - flip * 0.55), 0, P.pitch, 0, roll);
  put('body', c.TORSO);
  c.joint(c.HEAD, c.TORSO, 0, j.neck[0], j.neck[1], P.neck, 0, 0);
  // the neck swings about its root, and the head keeps its own level
  c.HEAD.elements[13] -= Math.sin(P.neck) * 0.3 * size;
  c.joint(c.ARM, c.HEAD, 0, 0, 0, P.hx - P.neck, P.hy, -roll * 0.3);
  put('head', c.ARM);
  put('jaw', c.joint(c.M, c.ARM, 0, j.jaw[0], j.jaw[1], P.jaw, 0, 0));
  put('tail', c.joint(c.M, c.TORSO, 0, j.tail[0], j.tail[1], P.tx, P.ty, 0));
  for (let i = 0; i < 4; i++) {
    const front = i < 2,
      at = front ? j.f : j.h,
      knee = front ? j.fk : j.hk,
      side = i & 1 ? -1 : 1,
      [a, b] = legs[i];
    // the legs stay under it when the trunk pitches
    c.joint(c.ARM, c.TORSO, side * at[0], at[1], at[2], a - P.pitch, 0, side * 0.04);
    put(front ? 'legf' : 'legh', c.ARM);
    put(front ? 'legf2' : 'legh2', c.joint(c.M, c.ARM, 0, knee[0], knee[1], b, 0, 0));
  }
}

const parts = (k) => ['body', 'head', 'jaw', 'tail', 'legf', 'legf2', 'legh', 'legh2'].map((n) => k + '_' + n);
export default ['dog', 'wolf'].map((kind) => ({
  kind,
  build: { tall: J[kind].tall, tint: [1, 1, 1], vary: 0.2 },
  parts: parts(kind),
  quad,
}));
