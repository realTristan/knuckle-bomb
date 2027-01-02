// node dev/check.maps.js [id ...]   builds every map without a browser: places, paths, breaking and mending. HIGH=12 also draws it from that height
(async () => {
  const o = await require('./node.js')(),
    { G, world: _ } = o,
    W = G.world,
    V = G.V || ((x, y, z) => new o.THREE.Vector3(x, y, z)),
    { MAPS, ZOMBIES } = await import('../src/maps/list.ts');
  let bad = 0;
  const ok = (n, c, x = '') => {
    if (!c) bad++;
    if (!c || process.env.ALL) console.log((c ? '  pass  ' : '  FAIL  ') + n + (x === '' ? '' : '  ' + x));
  };
  // Deep water: put a body next to everything that can be climbed from it, on every side, and let it get out the way bots do.
  // Another one is dropped on every second metre of the water, to see that it floats up with its head out
  async function swims(m, nav) {
    const { makeBody, move } = await import('../src/bots/body.ts'),
      { makePlayer } = await import('../src/core.ts'),
      man = await import('../src/player.ts'),
      dt = 1 / 60,
      N = nav.nodes,
      top = m.deep - 1.5;
    const body = (x, y, z) => {
      const p = makePlayer({ id: 's', name: 's', bot: true });
      p.p.set(x, y, z);
      p.v.set(0, 0, 0);
      p.alive = true;
      p.fuel = 1;
      return p;
    };
    G.players.clear?.();
    man.init(G);
    let tries = 0;
    const lost = [];
    for (const a of N)
      if (a.wet)
        a.to.forEach((j, e) => {
          const b = N[j];
          if (b.wet) return;
          tries++;
          const p = body(a.x, a.y, a.z),
            c = makeBody();
          let there = false;
          for (let i = 0; i < 300 && !there; i++) {
            const dx = b.x - p.p.x,
              dz = b.z - p.p.z,
              l = Math.hypot(dx, dz) || 1,
              up = b.y - p.p.y;
            c.x = dx / l;
            c.z = dz / l;
            c.top = b.y + 0.4;
            c.jump = p.move == 'swim' && a.kind[e] != 0 && l < 4.5;
            c.jet = a.kind[e] != 0 && p.move != 'swim' && up > -0.5;
            if (up > 1.3 && l < 1.5) {
              c.x *= 0.5;
              c.z *= 0.5;
            }
            move(p, c, dt);
            G.time += dt;
            there = l < 1.6 && Math.abs(up) < 1.5 && p.move != 'swim';
          }
          if (!there)
            lost.push(
              [a.x, a.z] +
                ' to ' +
                [b.x, b.y.toFixed(1), b.z] +
                ' ended at ' +
                [p.p.x, p.p.y, p.p.z].map((q) => q.toFixed(1)),
            );
        });
    ok(
      'climbs out of the water on all sides',
      tries > 20 && lost.length <= tries * 0.04,
      lost.length + ' of ' + tries + ' do not: ' + lost.slice(0, 6).join(' | '),
    );
    if (process.env.LOST) console.log(lost.join('\n'));
    const sunk = [];
    let n = 0;
    for (let x = -m.bx + 2; x < m.bx - 1; x += 2)
      for (let z = -m.bz + 2; z < m.bz - 1; z += 2)
        for (const y of [0, 20]) {
          if (y ? W.ground(x, z, 90) > m.deep : W.ground(x, z, 1) > 0 || !W.free(V(x, 0.02, z))) continue;
          n++;
          const p = body(x, y + 0.02, z),
            c = makeBody();
          for (let i = 0; i < 260; i++) move(p, c, dt);
          if (p.move != 'ground' && Math.abs(p.p.y - top) > 0.3 && W.free(V(p.p.x, top, p.p.z)))
            sunk.push([x, y, z] + ' at ' + p.p.y.toFixed(1) + ' ' + p.move);
        }
    ok('everybody floats', !sunk.length, sunk.length + ' of ' + n + ' do not: ' + sunk.slice(0, 6).join(' | '));
  }
  const want = process.argv.slice(2);
  await G.maps.all();
  for (const id of MAPS)
    for (const mode of [
      'match',
      ...(ZOMBIES.includes(id) ? ['zombie'] : []),
      'duel',
      ...(id == 'city' ? ['practice'] : []),
    ]) {
      if (want.length && !want.includes(id)) continue;
      ok(id + ' loads', G.maps.has(id));
      const t = performance.now(),
        m = o.build(id, mode),
        t1 = performance.now(),
        nav = o.makeNav(W),
        t2 = performance.now();
      const a = nav.nearest(m.spawns[0]),
        out = [],
        P = m.spots,
        at = (q) => [q.x, q.y, q.z].map((c) => +c.toFixed(1)).join();
      let reach = 0,
        home = 0;
      for (const n of nav.nodes) {
        if (nav.path(a, n, out, { now: 0 })) reach++;
        if (nav.path(n, a, out, { now: 0 })) home++;
      }
      console.log(
        `${id} ${mode}: ${m.n} blocks, ${m.builds.length} builds, ${m.posts.length} posts, ${m.spawns.length} spawns, ${m.crates.length} crates, ${(P.power || []).length} power, built in ${Math.round(t1 - t)} ms, paths ${Math.round(t2 - t1)} ms, bots reach ${reach} and come back from ${home} of ${nav.nodes.length}`,
      );
      ok(
        'size',
        mode == 'zombie'
          ? m.bx < 96 && m.bz < 96 && m.builds.length < 32 && m.n < 30000
          : m.bx < 64 && m.bz < 64 && m.builds.length < 32 && m.n < 14000,
      );
      const wet = m.deep ? m.deep - 0.15 : 0; // how high things may stand under a boat
      // a place: on a floor, room to stand, dry. Bots must get away from a spawn, for the others it is only said
      const good = (x, y, z) => {
        const g = W.float(x, z, y + 0.9);
        return (
          Math.abs(g - y) < 0.1 &&
          !W.hazard(x, g, z) &&
          W.free(V(x, g + 0.02, z)) &&
          Math.abs(x) < m.bx - 0.8 &&
          Math.abs(z) < m.bz - 0.8
        );
      };
      const near = (p) => {
        for (let r = 0.5; r < 7; r += 0.5)
          for (let a = 0; a < 6.28; a += 0.4)
            for (const dy of [0, 1, -1, 0.5, 2, -2, 3, -3]) {
              const x = +(p.x + Math.cos(a) * r).toFixed(1),
                z = +(p.z + Math.sin(a) * r).toFixed(1);
              if (good(x, p.y + dy, z) && good(x + 0.5, p.y + dy, z) && good(x - 0.5, p.y + dy, z))
                return `try ${x}, ${p.y + dy}, ${z}`;
            }
        return 'nothing near';
      };
      const place = (k, p, strict = !!m.deep) => {
        const bad0 = bad,
          y = W.float(p.x, p.z, p.y + 0.9),
          n = nav.nearest(V(p.x, y, p.z));
        ok(k + ' ' + at(p) + ' stands on something', Math.abs(y - p.y) < 0.3, 'floor ' + y);
        ok(k + ' ' + at(p) + ' has room', W.free(V(p.x, y + 0.02, p.z)));
        ok(k + ' ' + at(p) + ' is safe', !W.hazard(p.x, y, p.z));
        ok(k + ' ' + at(p) + ' is inside', Math.abs(p.x) < m.bx - 0.7 && Math.abs(p.z) < m.bz - 0.7);
        const go = n && Math.hypot(n.x - p.x, n.z - p.z) < 5 && nav.path(a, n, out, { now: 0 }),
          back = n && nav.path(n, a, out, { now: 0 });
        if (strict) ok(k + ' ' + at(p) + ' is connected', go && back, `there ${go}, back ${back}`);
        else if (!go) console.log('  note  no bot path to ' + k + ' ' + at(p));
        if (bad > bad0) console.log('        ' + near(p));
      };
      m.spawns.forEach((p, i) => place('spawn ' + i, p, 1));
      if (mode != 'duel' && mode != 'practice') {
        ok('enough places', m.spawns.length >= 10 && m.crates.length >= 7 && (P.power || []).length >= 10);
        m.crates.forEach((p, i) => {
          place('crate ' + i, p);
          const up = W.ground(p.x, p.z, 200);
          if (up - p.y > 0.6) console.log('  note  crate ' + i + ' falls through a roof at ' + up);
        });
        P.power.forEach((p, i) => place('power ' + i, p));
        // what the mode Horror needs: everybody gets there and away again, on foot or with a climb
        for (const k of ['things', 'lairs', 'hides', 'gates'])
          (m[k] || []).forEach((p, i) => place(k + ' ' + i, p.p || p, 1));
        if (m.gates) {
          ok('enough gates', m.gates.length >= 8);
          place('hold', m.hold, 1);
        }
        if (m.lamps) ok('6 to 14 lamps', m.lamps.length > 5 && m.lamps.length < 15);
        for (const l of m.lairs || [])
          for (const p of m.spawns)
            ok('a lair is far from every spawn', Math.hypot(l.x - p.x, l.z - p.z) >= 14, at(l) + ' and ' + at(p));
        place('banana', V(P.banana.x, W.float(P.banana.x, P.banana.z, P.banana.y + 0.9), P.banana.z));
      }
      for (const k of ['buggy', 'buggy2', 'tank', 'chopper'])
        if (P[k]) {
          const p = P[k],
            y = W.ground(p.x, p.z, p.y + 0.9);
          ok(k + ' stands', Math.abs(y - p.y) < 0.3 && !W.hazard(p.x, y, p.z), y);
          const r = k == 'tank' ? 2.4 : 1.9;
          for (const [x, z] of [
            [r, r],
            [-r, r],
            [r, -r],
            [-r, -r],
          ])
            ok(
              k + ' has room',
              !W.solid(p.x + x, p.y + 0.6, p.z + z) &&
                !W.solid(p.x + x, p.y + 1.6, p.z + z) &&
                W.ground(p.x + x, p.z + z, p.y + 0.9) > p.y - 0.6,
              `${x} ${z}`,
            );
        }
      for (const k in P)
        if (k.startsWith('boat')) {
          const p = P[k];
          let free = true;
          for (let x = -2; x <= 2; x += 0.5)
            for (let z = -2; z <= 2; z += 0.5) if (W.ground(p.x + x, p.z + z, 3 + wet) > 0.1 + wet) free = false;
          ok(k + ' floats with room', free && (!!m.deep || !!W.hazard(p.x, 0, p.z)));
          if (m.deep) continue; // out of a boat on deep water you swim
          let dry = 0;
          for (let a = 0; a < 6.28; a += 0.2)
            for (const r of [2, 3, 4]) if (W.ground(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 1.5) >= 1) dry = 1;
          ok(k + ' can be reached from a dock', dry);
        }
      // the whole round is open water, as wide as a boat
      for (const [i, l] of (m.lanes || []).entries())
        l.forEach((a, j) => {
          const b = l[(j + 1) % l.length],
            n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
          for (let q = 0; q < n; q++) {
            const x = a[0] + ((b[0] - a[0]) * q) / n,
              z = a[1] + ((b[1] - a[1]) * q) / n;
            let free = true;
            for (let u = 0; u < 6.28; u += 0.4)
              if (W.ground(x + Math.cos(u) * 1.3, z + Math.sin(u) * 1.3, 3 + wet) > 0.1 + wet) free = false;
            if (!free) {
              ok('lane ' + i + ' is free', false, `from ${a} to ${b} at ${x.toFixed(1)},${z.toFixed(1)}`);
              break;
            }
          }
        });
      if (m.deep) await swims(m, nav);
      if (mode == 'duel') {
        const [p, q] = P.duel,
          eye = V(p.x, p.y + 2.3, p.z),
          d = V(q.x, q.y + 2.3, q.z).sub(eye),
          l = d.length(),
          h = W.ray(eye, d.normalize(), l);
        ok('nobody sees the other at the start', h && h.t < l - 1);
        ok('both sides are the same place turned round', Math.abs(p.x + q.x) < 0.01 && Math.abs(p.z + q.z) < 0.01);
        let odd = 0;
        for (let x = -m.bx + 0.5; x < m.bx; x++)
          for (let z = -m.bz + 0.5; z < m.bz; z++)
            for (const y of [1.5, 4.5, 9]) if (Math.abs(W.ground(x, z, y) - W.ground(-x, -z, y)) > 0.01) odd++;
        ok('every block has its twin', !odd, odd + ' differ');
      }
      // the same holes on two pages, and everything back
      const whole = W.state(),
        hits = () => {
          for (let i = 0; i < 14; i++)
            W.blast(V(Math.sin(i * 2.4) * m.bx * 0.8, 1 + (i % 5) * 3, Math.cos(i * 1.7) * m.bz * 0.8), 4, i);
        };
      hits();
      const one = W.state();
      W.setState(whole);
      ok('mends', W.state() == whole);
      hits();
      ok('breaks the same twice', W.state() == one && (one != whole || m.n < 1000));
      W.setState(one);
      ok('a late page sees the same', W.state() == one && one.length < 6e4, one.length);
      W.setState(whole);
      // what hangs in the air would fall at the first hit
      {
        const H = Math.max(m.bx, m.bz) < 46 ? 46 : Math.max(m.bx, m.bz) < 64 ? 64 : 96,
          id = (x, y, z) =>
            x < -H || z < -H || y < 0 || x >= H || z >= H || y > 43
              ? -1
              : m.grid[x + H + 2 * H * (z + H + 2 * H * y)] - 1,
          see = new Uint8Array(m.n),
          L = [];
        for (let i = 0; i < m.n; i++)
          if (m.base[i] || m.rest[i]) {
            see[i] = 1;
            L.push(i);
          }
        while (L.length) {
          const i = L.pop();
          for (const [a, b, c] of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ]) {
            const n = id(m.X[i] + a, m.Y[i] + b, m.Z[i] + c);
            if (n >= 0 && n < m.n && !see[n] && m.B[n] == m.B[i]) {
              see[n] = 1;
              L.push(n);
            }
          }
        }
        const air = {};
        for (let i = 0; i < m.n; i++)
          if (!see[i] && !m.builds[m.B[i]].hard) {
            const k = m.builds[m.B[i]].name;
            (air[k] ||= []).push([m.X[i], m.Y[i], m.Z[i]].join());
          }
        for (const k in air)
          ok(
            'nothing hangs in the air',
            air[k].length < 1,
            k + ' ' + air[k].length + ': ' + air[k].slice(0, 6).join(' '),
          );
      }
      // nobody gets stuck: drop a body everywhere and see that it ends up somewhere free
      let stuck = 0;
      for (let x = -m.bx + 1; x < m.bx; x += 1.5)
        for (let z = -m.bz + 1; z < m.bz; z += 1.5)
          for (const y of [0, 4, 9, 16]) {
            const p = V(x, y, z);
            for (let i = 0; i < 8; i++) W.collide(p, 0.62, 2.9, V(0, -1, 0));
            if (!isFinite(p.x + p.y + p.z) || p.y < -0.01 || Math.abs(p.x) > m.bx || Math.abs(p.z) > m.bz || !W.free(p))
              stuck++;
          }
      ok('nobody gets stuck', stuck < 4, stuck);
      if (process.env.HIGH)
        for (let z = -m.bz; z < m.bz; z++) {
          let s = '';
          for (let x = -m.bx; x < m.bx; x++) {
            const y = W.ground(x + 0.5, z + 0.5, +process.env.HIGH);
            s += W.hazard(x + 0.5, y, z + 0.5) ? '~' : y ? (y > 35 ? '#' : Math.ceil(y - 0.01).toString(36)) : '.';
          }
          console.log(s);
        }
    }
  console.log(bad ? bad + ' FAILED' : 'all passed');
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
