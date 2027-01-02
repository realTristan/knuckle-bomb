// node dev/test.ride.js [part ...]   parts: edge corner roof air city rubble traffic remote (all by default, about a minute)
// Steps the page's own frame loop by hand, drives every ride everywhere at 20, 60 and 144 fps and counts glitches.
// FULL=1 drives more angles. DUMP=1 prints the worst moments.
const run = require('./run.js');
const PARTS = ['edge', 'corner', 'roof', 'air', 'city', 'rubble', 'traffic', 'remote'];
const want = process.argv.slice(2),
  full = !!process.env.FULL;
let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log((ok ? 'pass  ' : 'FAIL  ') + name + (more === '' ? '' : '  (' + more + ')'));
};

const lab = (p) =>
  p.evaluate(
    (full) =>
      new Promise((done) => {
        let queue = [],
          t = 0,
          seed = 1;
        window.requestAnimationFrame = (f) => queue.push(f);
        Math.random = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        const draw = G.gl.render;
        G.gl.render = (s, c) => {
          if (s !== G.scene || H.draw) draw.call(G.gl, s, c);
        };
        const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)),
          keys = new Set();
        // what counts as a glitch. Rates per second, so they mean the same at every frame rate
        const KINDS = ['jump', 'rattle', 'back', 'halt', 'twist', 'tip', 'sink', 'pop', 'under', 'view'];
        const H = (window.H = {
          KINDS,
          log: {},
          worst: [],
          secs: 0,
          far: 0,
          key(code, on) {
            if (on === keys.has(code)) return;
            on ? keys.add(code) : keys.delete(code);
            dispatchEvent(
              new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true }),
            );
          },
          keys(...list) {
            for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft']) H.key(k, list.includes(k));
          },
          frame(fps) {
            t += 1000 / fps;
            const q = queue;
            queue = [];
            for (const f of q) f(t);
          },
          start(mode) {
            H.keys();
            G.start(mode);
            if (G.chaos) G.chaos.pause = true;
            for (const k of ['shake', 'punch']) if (G.fx) G.fx[k] = () => {};
            G.hitstop = () => {};
            for (let i = 0; i < 5; i++) H.frame(60);
          },
          ride(kind) {
            const old = G.vehicles.of(G.me);
            if (old) G.local('veh', { i: old.i, k: 'exit', id: G.me }, G.me);
            const v = G.vehicles.list.find((q) => q.kind == kind && !q.dead),
              s = G.self();
            G.player.teleport(v.p.clone(), 0);
            G.local('veh', { i: v.i, k: 'own', id: G.me }, G.me);
            // the others wait far above, out of the way
            for (const u of G.vehicles.list)
              if (u !== v) {
                u.p.set(0, 60, 0);
                u.dead = true;
                u.backAt = 1e9;
                u.m.g.visible = false;
              }
            s.hp = 100;
            s.safe = 1e9;
            return v;
          },
          put(v, x, y, z, yaw, speed = 0) {
            v.p.set(x, y, z);
            v.yaw = v.lastYaw = v.aimYaw = yaw;
            v.hp = v.maxHp;
            v.fuel = 1;
            v.v.set(-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed);
            v.ground = y < G.world.ground(x, z, y + 1) + 0.1;
            Object.assign(v, {
              stuck: 0,
              turnV: 0,
              pitch: 0,
              tilt: 0,
              roll: 0,
              bounce: 0,
              bounceV: 0,
              lean: 0,
              leanV: 0,
              climb: 0,
              steer: 0,
              turning: 0,
              rolling: 0,
              free: 0,
              tries: 0,
              wallTurn: 0,
              touchF: 0,
              touchB: 0,
              brakeT: 0,
              yawV: 0,
              edgeSide: 0,
              smashT: 0,
            });
            v.stuckP.copy(v.p);
            const s = G.self();
            s.yaw = yaw;
            s.pitch = -0.16;
            s.hp = 100;
          },
          // is there room for the whole vehicle here
          room(v, x, z, y = 0) {
            return G.world.free(G.V(x, y + 0.05, z), v.r + 0.3, 3.4);
          },
          // drive for s seconds and watch every frame
          watch(v, tag, s, fps, each) {
            const dt = 1 / fps,
              W = G.world,
              C = G.cam,
              L = (H.log[tag] ||= Object.fromEntries(KINDS.map((k) => [k, 0])));
            const a = G.V(),
              d = G.V(),
              dl = G.V(),
              rel = G.V(),
              v0 = G.V(),
              acc = G.V(),
              accl = G.V();
            const m = v.m,
              hit = (k, x, more) => {
                L[k]++;
                H.worst.push([
                  k,
                  +x.toFixed(2),
                  tag,
                  fps,
                  +(i * dt).toFixed(2),
                  v.p
                    .toArray()
                    .map((q) => +q.toFixed(1))
                    .join(' '),
                  'v ' +
                    v.v
                      .toArray()
                      .map((q) => +q.toFixed(1))
                      .join(' '),
                  H.note || '',
                  more || '',
                ]);
              };
            let yaw = 0,
              tx = 0,
              tz = 0,
              inT = 0,
              i = 0;
            for (; i < s * fps; i++) {
              each?.(i * dt, i);
              H.frame(fps);
              if (v.dead) break;
              if (i > 1) {
                d.copy(m.g.position).sub(a);
                // moved by more than its speed explains
                const e = Math.min(
                  Math.hypot(d.x - v0.x * dt, d.z - v0.z * dt),
                  Math.hypot(d.x - v.v.x * dt, d.z - v.v.z * dt),
                );
                const up = Math.abs(d.y) - Math.max(Math.abs(v0.y), Math.abs(v.v.y)) * dt;
                if (e > 0.1 + 7 * dt || up > 0.1 + 26 * dt) hit('jump', Math.max(e, up));
                // moved back and forth
                if (d.x * dl.x + d.z * dl.z < 0 && Math.min(Math.hypot(d.x, d.z), Math.hypot(dl.x, dl.z)) > 0.6 * dt)
                  hit('back', Math.hypot(d.x, d.z));
                // pushed to and fro
                acc
                  .copy(d)
                  .sub(dl)
                  .setY(0)
                  .divideScalar(dt * dt);
                if (i > 2 && acc.dot(accl) < 0 && Math.min(acc.length(), accl.length()) * dt > 1.5)
                  hit('rattle', acc.length() * dt);
                accl.copy(acc);
                const loss = Math.hypot(v0.x, v0.z) - Math.hypot(v.v.x, v.v.z);
                if (loss > 5 && loss / dt > 330) hit('halt', loss);
                H.trace?.push([
                  H.note,
                  fps,
                  (i * dt).toFixed(2),
                  v.p.x,
                  v.p.z,
                  v.p.y,
                  v.v.x,
                  v.v.z,
                  v.yaw,
                  v.wallTurn,
                  v.free,
                  acc.length() * dt,
                  C.position.y,
                ]);
                const ty = Math.abs(turn(yaw, v.yaw)) / dt;
                if (ty > 5) hit('twist', ty);
                const tp = Math.max(Math.abs(m.body.rotation.x - tx), Math.abs(m.body.rotation.z - tz)) / dt;
                if (tp > 5) hit('tip', tp);
                const low = W.ground(v.p.x, v.p.z, v.p.y + 0.9) - v.p.y;
                if (low > 0.4) hit('sink', low);
                const r = C.position.clone().sub(m.g.position),
                  pop = r.distanceTo(rel) / dt;
                if (i > 2 && pop > 80) hit('pop', pop);
                const off = Math.abs(turn(C.rotation.y, G.self().yaw)); // the picture has to look where I look
                if (off > 0.03 && G.vehicles.of(G.me) === v) hit('view', off);
                if (C.position.y < 0.15) hit('under', 0.15 - C.position.y);
                // below the street or the sea, or inside a block for longer than a blink
                inT =
                  Math.abs(C.position.x) < W.map.bx &&
                  Math.abs(C.position.z) < W.map.bz &&
                  W.solid(C.position.x, C.position.y, C.position.z)
                    ? inT + dt
                    : 0;
                if (inT > 0.15) hit('under', inT, 'cam ' + C.position.toArray().map((q) => q.toFixed(2)));
                if (Math.abs(v.p.x) > W.bounds.x || Math.abs(v.p.z) > W.bounds.z) H.far++;
                dl.copy(d);
              }
              a.copy(m.g.position);
              v0.copy(v.v);
              rel.copy(C.position).sub(m.g.position);
              yaw = v.yaw;
              tx = m.body.rotation.x;
              tz = m.body.rotation.z;
              H.secs += dt;
            }
            L.secs = (L.secs || 0) + i * dt;
          },
          sides() {
            const B = G.world.bounds;
            return [
              [1, 0, B.x],
              [-1, 0, B.x],
              [0, 1, B.z],
              [0, -1, B.z],
            ];
          },
          full,
        });
        (function wait() {
          if (!queue.length) return setTimeout(wait, 20);
          t = performance.now() + 50;
          done();
        })();
      }),
    full,
  );

// each part drives and leaves its counts in H.log, and returns checks [name, ok, more]
const RIDES = ['buggy', 'tank', 'chopper'];
const parts = {
  // into all four edges at every angle, cruising and boosting, and along them
  edge({ kind, fps }) {
    const v = H.ride(kind),
      fly = kind == 'chopper',
      y0 = fly ? 14 : 0,
      B = G.world.bounds;
    let runs = 0,
      stuck = 0,
      slow = 0,
      slid = 0;
    for (const [nx, nz, e] of H.sides())
      for (const a of H.full ? [0, 0.25, -0.5, 0.8, -1.1, 1.35, -1.45] : [0, -0.5, 1.1, -1.4])
        for (const fast of fly ? [0] : [0, 1]) {
          const yaw = Math.atan2(-nx, -nz) + a,
            back = (kind == 'tank' ? 9 : 13) * Math.max(0.45, Math.cos(a)) + 3,
            y = fly ? 14 : 0;
          // the first spot along the edge with free ground all the way
          let at = null;
          for (const k of [0, 6, -6, 12, -12, 18, -18, 24, -24]) {
            const x = nx * (e - back) + nz * k,
              z = nz * (e - back) + nx * k;
            let ok = Math.abs(x) < B.x - 4 && Math.abs(z) < B.z - 4;
            for (let s = 0; ok && s < back - 2.5; s += 1.5)
              ok =
                H.room(v, x + nx * s - Math.sin(yaw) * 0, z + nz * s, y) &&
                H.room(
                  v,
                  Math.max(3 - B.x, Math.min(B.x - 3, x - (Math.sin(yaw) * s) / Math.max(0.3, Math.cos(a)))),
                  Math.max(3 - B.z, Math.min(B.z - 3, z - (Math.cos(yaw) * s) / Math.max(0.3, Math.cos(a)))),
                  y,
                );
            if (ok) {
              at = [x, z];
              break;
            }
          }
          if (!at) continue;
          runs++;
          H.note = `edge ${nx} ${nz} angle ${a} ${fast ? 'boost' : ''}`;
          H.put(v, at[0], y, at[1], yaw, kind == 'tank' ? 8 : 16);
          H.keys('KeyW', fast && 'Space');
          H.watch(v, kind + ' edge', 1.3, fps);
          const q = v.p.clone();
          H.watch(v, kind + ' edge', 0.5, fps);
          const went = v.p.distanceTo(q);
          H.watch(v, kind + ' edge', 1.1, fps);
          const B2 = G.world.bounds,
            side = nx ? B2.z - Math.abs(v.p.z) : B2.x - Math.abs(v.p.x);
          // a lamp post by the edge is a real obstacle, it goes round that
          const post = G.world.map.posts.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 5);
          if (Math.abs(a) > 1 && side > 7 && !post) {
            slid++;
            if (went < (kind == 'tank' ? 1.5 : 3)) {
              slow++;
              H.worst.push([
                'slow',
                went,
                kind,
                fps,
                0,
                q
                  .toArray()
                  .map((q) => +q.toFixed(1))
                  .join(' '),
                '',
                H.note,
              ]);
            }
          }
          // and away from it again
          H.keys(fly ? 'KeyS' : 'KeyW', !fly && 'KeyD');
          const far = v.p.clone();
          H.watch(v, kind + ' edge', 1.4, fps);
          // a tight place may take a moment
          for (let k = 0; k < 6 && v.p.distanceTo(far) < 1.5; k++) H.watch(v, kind + ' edge', 0.5, fps);
          if (v.p.distanceTo(far) < 1.5) {
            stuck++;
            H.worst.push([
              'stuck',
              9,
              kind,
              fps,
              0,
              v.p
                .toArray()
                .map((q) => +q.toFixed(1))
                .join(' '),
              '',
              H.note,
            ]);
          }
        }
    H.keys();
    H.note = '';
    // parked with the back to the edge: the camera hangs over the beach and keeps still
    let shaky = 0;
    for (const [nx, nz, e] of H.sides()) {
      let k = 0;
      while (k < 24 && !H.room(v, nx * (e - 4) + nz * k, nz * (e - 4) + nx * k, y0)) k += 2;
      H.put(v, nx * (e - 4) + nz * k, y0, nz * (e - 4) + nx * k, Math.atan2(nx, nz));
      H.watch(v, kind + ' edge', 2.5, fps);
      const c = G.cam.position.clone(),
        d = c.distanceTo(v.p);
      let most = 0;
      H.watch(v, kind + ' edge', 0.5, fps, () => {
        most = Math.max(most, G.cam.position.distanceTo(c) - v.p.distanceTo(c) + d);
      });
      if (most > 0.25 || d < 8) {
        shaky++;
        H.worst.push([
          'shaky',
          +most.toFixed(3),
          kind,
          fps,
          +d.toFixed(1),
          v.p
            .toArray()
            .map((q) => +q.toFixed(1))
            .join(' '),
          '',
          nx + ' ' + nz,
        ]);
      }
    }
    return [
      [`${kind}: the camera rests over the edge`, shaky == 0, shaky + ' of 4'],
      [`${kind} gets away from the edge`, stuck == 0 && runs > 1, `${stuck} of ${runs} stuck`],
      [`${kind} slides along the edge`, slow <= slid * 0.1, `${slow} of ${slid} stopped`],
    ];
  },
  corner({ kind, fps }) {
    const v = H.ride(kind),
      B = G.world.bounds,
      fly = kind == 'chopper';
    let stuck = 0,
      runs = 0;
    for (const sx of [1, -1])
      for (const sz of [1, -1])
        for (const a of [0, 0.4, -0.6]) {
          const yaw = Math.atan2(-sx, -sz) + a,
            y = fly ? 16 : 0;
          let b = 11;
          while (b > 4 && !H.room(v, sx * (B.x - b), sz * (B.z - b), y)) b--;
          if (b < 5) continue;
          runs++;
          H.note = `corner ${sx} ${sz} ${a}`;
          H.put(v, sx * (B.x - b), y, sz * (B.z - b), yaw, 10);
          H.keys('KeyW', !fly && a && 'Space');
          H.watch(v, kind + ' corner', 2, fps);
          const q = v.p.clone();
          H.keys(a < 0 || fly ? 'KeyS' : 'KeyW', !fly && 'KeyA');
          H.watch(v, kind + ' corner', 1.8, fps);
          if (!fly) H.key('KeyA', false); // or a tank turns on the spot for ever
          for (let k = 0; k < 6 && v.p.distanceTo(q) < 1.5; k++) H.watch(v, kind + ' corner', 0.5, fps);
          if (v.p.distanceTo(q) < 1.5) {
            stuck++;
            H.worst.push([
              'stuck',
              9,
              kind,
              fps,
              0,
              v.p
                .toArray()
                .map((q) => +q.toFixed(1))
                .join(' '),
              '',
              H.note,
            ]);
          }
        }
    H.keys();
    H.note = '';
    return [[`${kind} gets out of corners`, stuck == 0, `${stuck} of ${runs} stuck`]];
  },
  // off a roof and over ramps towards the edge
  roof({ kind, fps }) {
    if (kind == 'chopper') return [];
    const v = H.ride(kind),
      B = G.world.bounds;
    for (const [nx, nz, e] of H.sides())
      for (const h of [5, 14])
        for (const a of [0, 0.7]) {
          const yaw = Math.atan2(-nx, -nz) + a;
          let k = 0;
          while (k < 24 && !H.room(v, nx * (e - 8) + nz * k, nz * (e - 8) + nx * k, h)) k += 3;
          H.note = `over edge ${nx} ${nz} from ${h}`;
          H.put(v, nx * (e - 8) + nz * k, h, nz * (e - 8) + nx * k, yaw, kind == 'tank' ? 9 : 28);
          H.keys('KeyW', a && 'Space');
          H.watch(v, kind + ' roof', 2.6, fps);
        }
    if (kind == 'buggy')
      for (const [x, z, yaw] of G.mode == 'practice'
        ? [
            [20.5, 26, 0],
            [20.5, 24, 0],
          ]
        : [
            [41, 0, Math.PI / 2],
            [0, -41.5, Math.PI],
          ])
        for (const fast of [0, 1]) {
          H.note = `ramp ${x} ${z}`;
          H.put(v, x, 0, z, yaw, 8);
          H.keys('KeyW', fast && 'Space');
          H.watch(v, kind + ' ramp', 1.6, fps);
        }
    H.keys();
    H.note = '';
    return [];
  },
  // the helicopter against edges and lid
  air({ kind, fps }) {
    if (kind != 'chopper') return [];
    const v = H.ride(kind),
      B = G.world.bounds;
    for (const [nx, nz, e] of H.sides()) {
      const yaw = Math.atan2(-nx, -nz);
      H.note = `hover ${nx} ${nz}`;
      H.put(v, nx * (e - 6), 20, nz * (e - 6), yaw);
      H.keys('KeyW', 'Space');
      H.watch(v, 'chopper hover', 4.5, fps);
      H.keys('KeyW', 'KeyA');
      H.watch(v, 'chopper hover', 1.5, fps);
      H.keys('KeyW', 'ShiftLeft');
      H.watch(v, 'chopper hover', 3.5, fps);
      H.keys('KeyW');
      H.watch(v, 'chopper hover', 0.8, fps);
    }
    H.keys('Space');
    H.watch(v, 'chopper hover', 6, fps);
    const top = v.p.y;
    H.watch(v, 'chopper hover', 1, fps);
    H.keys();
    H.note = '';
    return [
      [
        'the chopper rests under its ceiling',
        Math.abs(v.p.y - top) < 0.3 && top < 49,
        top.toFixed(1) + ' then ' + v.p.y.toFixed(1),
      ],
    ];
  },
  // a wild tour through streets, stairs, kerbs and pads
  city({ kind, fps }) {
    const v = H.ride(kind);
    let n = 0,
      stuck = 0,
      last = v.p.clone(),
      seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [x, z] of [
      [0, 30],
      [30, 0],
      [-30, 8],
      [0, -30],
      [12, 12],
    ]) {
      H.note = 'tour from ' + x + ' ' + z;
      H.put(v, x, kind == 'chopper' ? 10 : G.world.ground(x, z, 40), z, r() * 6, 5);
      let spin = 0,
        pick = 0,
        set = [],
        still = 0;
      H.watch(v, kind + ' city', H.full ? 20 : 8, fps, (t, i) => {
        if (t >= pick) {
          pick = t + 0.4 + r();
          set = [
            'KeyW',
            r() < 0.3 && 'KeyA',
            r() < 0.3 && 'KeyD',
            r() < (kind == 'chopper' ? 0.2 : 0.25) && 'Space',
            r() < 0.2 && 'ShiftLeft',
          ];
          if (r() < 0.1) set[0] = 'KeyS';
          H.keys(...set);
          spin = (r() - 0.5) * 3;
        }
        if (kind == 'chopper') G.self().yaw += spin / fps;
        if (i % fps == 0) {
          still = v.p.distanceTo(last) < 0.6 ? still + 1 : 0;
          last.copy(v.p);
          n++;
          if (still > 2) stuck++;
        }
      });
    }
    H.keys();
    H.note = '';
    return kind == 'chopper'
      ? []
      : [[`${kind} keeps going in the streets`, stuck < n * 0.05, `${stuck} of ${n} seconds stuck`]];
  },
  // ram buildings, drive over the rubble, and have one grow back around the ride
  rubble({ kind, fps }) {
    const v = H.ride(kind),
      m = G.world.map,
      fly = kind == 'chopper';
    let inside = 0;
    for (const q of m.builds.filter((q) => !q.hard).slice(0, H.full ? 9 : 4)) {
      const c = q.mesh.boundingSphere.center,
        x = c.x,
        z = c.z;
      if (Math.abs(x) > 28 || Math.abs(z) > 28) continue;
      for (const [dx, dz] of [
        [0, 1],
        [1, 0],
      ]) {
        let b = 6;
        while (b < 20 && !H.room(v, x + dx * b, z + dz * b, fly ? 3 : 0)) b++;
        if (b > 19) continue;
        H.note = `ram ${q.i}`;
        H.put(v, x + dx * b, fly ? 3 : 0, z + dz * b, Math.atan2(dx, dz), kind == 'tank' ? 8 : 16);
        H.keys('KeyW', kind == 'buggy' && 'Space');
        H.watch(v, kind + ' ram', 2.2, fps);
      }
      // dig a hole, park in it, let the wall come back
      G.world.blast(G.V(x, 1.5, z), 5, 3);
      v.p.y = 0;
      H.note = `regrow ${q.i}`;
      H.keys();
      H.put(v, x, 0, z, 0);
      G.local('rebuild', { k: m.kind, b: q.i, s: 1 }, G.me);
      H.watch(v, kind + ' regrow', 3, fps);
      H.keys('KeyW', fly && 'Space');
      H.watch(v, kind + ' regrow', 2, fps);
      if (G.world.solid(v.p.x, v.p.y + 1.6, v.p.z)) inside++;
    }
    H.keys();
    H.note = '';
    return [[`${kind} never stays inside a wall`, inside == 0, inside]];
  },
  // into parked and driven rides
  traffic({ kind, fps }) {
    const v = H.ride(kind),
      fly = kind == 'chopper',
      y = fly ? 6 : 0;
    let x0 = 0,
      z0 = 0,
      best = -1;
    for (let x = -24; x <= 24; x += 3)
      for (let z = -24; z <= 24; z += 3) {
        let n = 0;
        for (let a = 0; a < 6.2; a += 0.3)
          for (const d of [3, 6, 9]) if (H.room(v, x + Math.sin(a) * d, z + Math.cos(a) * d)) n++;
        if (n > best) {
          best = n;
          x0 = x;
          z0 = z;
        }
      }
    for (const u of G.vehicles.list.filter((u) => u !== v).slice(0, 3))
      for (const a of [0, 0.25, 1.2, 2, 3, 4, 5]) {
        if (
          !H.room(v, x0 + Math.sin(a) * 9, z0 + Math.cos(a) * 9) ||
          !H.room(v, x0 + Math.sin(a) * 5, z0 + Math.cos(a) * 5)
        )
          continue;
        u.dead = false;
        u.m.g.visible = true;
        H.note = 'into ' + u.kind + a;
        u.emptyT = G.time;
        H.put(u, x0, 0, z0, a * 2);
        H.put(v, x0 + Math.sin(a) * 9, y && 0.6, z0 + Math.cos(a) * 9, a, 12);
        G.self().yaw = a;
        H.keys('KeyW');
        H.watch(v, kind + ' traffic', 1.6, fps);
        u.dead = true;
        u.backAt = 1e9;
        u.p.y = 60;
      }
    H.keys();
    H.note = '';
    return [];
  },
  // somebody else drives. Reports arrive twelve times a second, unevenly, and some are lost
  remote({ kind, fps }) {
    const v = H.ride(kind),
      me = G.me,
      x = Object.assign({}, G.self(), { id: 'X', owner: 'X', p: G.V(), v: G.V(), st: {}, move: 'ride' });
    G.local('veh', { i: v.i, k: 'exit', id: me }, me);
    G.players.set('X', x);
    v.driver = 'X';
    const fly = kind == 'chopper',
      R = kind == 'tank' ? 6 : 9,
      w = (kind == 'tank' ? 8 : 18) / R,
      y = fly ? 12 : 0,
      cx = 0,
      cz = G.mode == 'practice' ? 0 : 0,
      at = (t) => [Math.cos(w * t) * R + 0, fly ? y + Math.sin(t) * 2 : 30, Math.sin(w * t) * R];
    let next = 0,
      n = 0,
      gap = 0,
      most = 0,
      queue = [];
    H.note = 'remote';
    const ground = (a, b) => (fly ? a : 40);
    v.p.set(R, fly ? y : 40, 0);
    v.v.set(0, 0, w * R);
    v.ground = false;
    v.yaw = -Math.PI;
    H.watch(v, kind + ' remote', 6, fps, (t) => {
      if (t >= next) {
        next += 1 / 12;
        n++;
        if (n % 9) queue.push([t + 0.03 + Math.random() * 0.05, t]);
      }
      while (queue.length && queue[0][0] <= t) {
        const [, s] = queue.shift(),
          c = Math.cos(w * s),
          q = Math.sin(w * s);
        G.local(
          'veh',
          {
            i: v.i,
            k: 's',
            id: 'X',
            p: [c * R, fly ? y : 40, q * R],
            v: [-q * w * R, 0, c * w * R],
            yaw: Math.atan2(q, -c),
            pitch: 0,
          },
          'X',
        );
      }
      if (t > 1) {
        const late = 0.07,
          c = Math.cos(w * (t - late)) * R,
          q = Math.sin(w * (t - late)) * R;
        gap += Math.hypot(v.p.x - c, v.p.z - q);
        most = Math.max(most, Math.hypot(v.p.x - c, v.p.z - q));
      }
    });
    G.players.delete('X');
    v.driver = null;
    H.note = '';
    return [[`a ${kind} driven by someone else stays on its line`, most < 1.6, 'up to ' + most.toFixed(2) + ' m off']];
  },
};

run({ url: '?mode=match&map=city&skip=bots', w: 480, h: 270 }, async (p) => {
  await lab(p);
  if (process.env.TRACE)
    await p.evaluate(() => {
      H.trace = [];
    });
  const list = want.length ? want : PARTS,
    t0 = Date.now();
  const src = { edge: parts.edge, corner: parts.corner };
  for (const mode of ['match', 'practice'])
    for (const part of list)
      for (const kind of RIDES)
        for (const fps of full || (mode == 'match' && /edge|corner|remote/.test(part))
          ? [20, 60, 144]
          : [mode == 'match' ? 60 : 20]) {
          await p.evaluate((m) => H.start(m), mode);
          const rows = await p.evaluate(
            `(${('' + parts[part]).replace(/^(\w+)\(/, 'function $1(')})(${JSON.stringify({ kind, fps })})`,
          );
          for (const [name, ok, more] of rows) if (!ok || full) check(`${mode} ${fps} fps, ${name}`, ok, more);
        }
  const r = await p.evaluate(() => ({
    log: H.log,
    worst: H.worst,
    kinds: H.KINDS,
    secs: H.secs,
    far: H.far,
    trace: H.trace,
  }));
  const sum = Object.fromEntries(r.kinds.map((k) => [k, 0]));
  console.log('\nglitches per minute of driving'.padEnd(24) + r.kinds.map((k) => k.padStart(8)).join(''));
  for (const [tag, L] of Object.entries(r.log)) {
    console.log(
      tag.padEnd(22) +
        r.kinds
          .map((k) => {
            sum[k] += L[k];
            return ((L[k] * 60) / L.secs).toFixed(1).padStart(8);
          })
          .join(''),
    );
  }
  console.log(
    'all'.padEnd(22) +
      r.kinds.map((k) => ((sum[k] * 60) / r.secs).toFixed(1).padStart(8)).join('') +
      `   ${r.secs | 0} s driven in ${((Date.now() - t0) / 1000) | 0} s\n`,
  );
  if (process.env.DUMP)
    for (const k of [...r.kinds, 'stuck', 'slow', 'shaky'])
      for (const w of r.worst
        .filter((w) => w[0] == k)
        .sort((a, b) => (process.env.INORDER ? 0 : b[1] - a[1]))
        .slice(0, +process.env.DUMP))
        console.log(w.join('  '));
  if (process.env.TRACE)
    console.log(
      r.trace
        .filter((q) => q[0] + q[1] == process.env.TRACE)
        .map((q) =>
          q
            .map((x) => (typeof x == 'number' ? +x.toFixed(2) : x))
            .slice(2)
            .join('\t'),
        )
        .join('\n'),
    );
  // budgets: what it measured when the driving was reworked, plus some room. Not zero, because driving into a house is
  // meant to stop a ride. Before that rework most of these were many times higher
  const most = { jump: 2, rattle: 10, back: 4, halt: 6, twist: 0.5, tip: 1, sink: 1.5, pop: 2, under: 8, view: 0 };
  for (const k of r.kinds)
    check('few glitches: ' + k, (sum[k] * 60) / r.secs <= most[k], ((sum[k] * 60) / r.secs).toFixed(2) + ' a minute');
  check('nothing leaves the map', r.far == 0, r.far);
}).then(() => {
  console.log(bad ? bad + ' FAILED' : 'all passed');
  process.exit(bad ? 1 : 0);
});
