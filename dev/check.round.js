// node dev/check.round.js [id ...]   builds the maps without a browser and lists what may want bent corners (src/world/bend.ts):
// plans whose outline (from above) or profile (from the side) climbs in single steps, and round or sculpted decor that
// touches blocks. A list to look through with pictures, not a verdict: stairs and battlements are steps on purpose.
(async () => {
  const o = await require('./node.js')(),
    { G } = o,
    { MAPS, ZOMBIES } = await import('../src/maps/list.ts'),
    { Plan, Batch } = await import('../src/world/build.ts'),
    things = await import('../src/things.ts'),
    fs = require('fs'),
    want = process.argv.slice(2);
  await G.maps.all();
  const decor = [],
    wrap = (name, take) => {
      const f = Batch.prototype[name];
      Batch.prototype[name] = function (...a) {
        const d = take(...a);
        if (d) decor.push(d);
        return f.apply(this, a);
      };
    };
  const where = () => (new Error().stack.match(/src\/maps\/(\w+\.ts):(\d+)/) || []).slice(1).join(':');
  wrap('cyl', (c, top, bot, h, x, y, z, ink, seg, r) => {
    const rad = Math.max(top, bot);
    return (
      rad >= 1 && !(r && (r[0] || r[2])) && { what: 'cyl', at: where(), x, z, r: rad, lo: y - h / 2, hi: y + h / 2 }
    );
  });
  wrap(
    'ball',
    (c, r, x, y, z, ink, sy = 1) => r >= 1 && { what: 'ball', at: where(), x, z, r, lo: y - r * sy, hi: y + r * sy },
  );
  wrap('thing', (name, x, y, z, yaw, size = 1) => {
    const s = things.shape(name);
    if (!s.n) return null;
    let r = 0,
      lo = 1e9,
      hi = -1e9;
    for (let i = 0; i < s.P.length; i += 3) {
      r = Math.max(r, Math.hypot(s.P[i], s.P[i + 2]) * size);
      lo = Math.min(lo, y + s.P[i + 1] * size);
      hi = Math.max(hi, y + s.P[i + 1] * size);
    }
    return r >= 1.2 && { what: name, at: where(), x, z, r, lo, hi };
  });
  // the makers of the plans, to name the line
  const made = new Map(),
    set = Plan.prototype.set;
  Plan.prototype.set = function (...a) {
    if (!made.has(this)) made.set(this, where());
    return set.apply(this, a);
  };
  // single steps round the silhouette of one slice (holes and rooms filled, so windows and inner stairs do not count):
  // places where the rim goes one or two cells along and one across, and then does it again
  const steps = (cells) => {
    const P = [...cells].map((k) => k.split(',').map(Number)),
      a0 = Math.min(...P.map((p) => p[0])) - 1,
      a1 = Math.max(...P.map((p) => p[0])) + 1,
      b0 = Math.min(...P.map((p) => p[1])) - 1,
      b1 = Math.max(...P.map((p) => p[1])) + 1,
      out = new Set([a0 + ',' + b0]),
      L = [[a0, b0]];
    while (L.length) {
      const [a, b] = L.pop();
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = a + u,
          y = b + v,
          k = x + ',' + y;
        if (x >= a0 && x <= a1 && y >= b0 && y <= b1 && !out.has(k) && !cells.has(k)) {
          out.add(k);
          L.push([x, y]);
        }
      }
    }
    const full = (a, b) => a > a0 && a < a1 && b > b0 && b < b1 && !out.has(a + ',' + b);
    let n = 0;
    for (let a = a0; a <= a1; a++)
      for (let b = b0; b <= b1; b++)
        if (full(a, b))
          for (const [u, v] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]) {
            // the outer corner of a step, and one more step after it
            if (full(a + u, b) || full(a, b + v)) continue;
            for (const run of [1, 2])
              if (full(a - run * u, b + v) && !full(a - run * u + u, b + v + v) && !full(a - run * u, b + 2 * v)) {
                n++;
                break;
              }
          }
    return n;
  };
  const total = {};
  for (const id of MAPS) {
    if (want.length && !want.includes(id)) continue;
    for (const mode of ['match', ...(ZOMBIES.includes(id) ? ['zombie'] : [])]) {
      decor.length = 0;
      made.clear();
      const m = o.build(id, mode);
      const rows = [];
      for (const q of m.builds) {
        if (q.mesh.geometry.attributes.aK0) continue;
        const layers = [new Map(), new Map(), new Map()];
        for (let i = q.s; i < q.e; i++) {
          const p = [m.X[i], m.Y[i], m.Z[i]];
          for (let a = 0; a < 3; a++) {
            const l = layers[a].get(p[a]) || layers[a].set(p[a], new Set()).get(p[a]);
            l.add(p[(a + 1) % 3] + ',' + p[(a + 2) % 3]);
          }
        }
        const sum = (a) => [...layers[a].values()].reduce((s, l) => s + steps(l), 0);
        const out = sum(1),
          side = sum(0) + sum(2);
        if (out >= 6 || side >= 10)
          rows.push(`steps   ${q.name}: outline ${out}, profile ${side}, ${q.e - q.s} blocks`);
      }
      const cell = (x, y, z) => {
        const H = Math.max(m.bx, m.bz) < 46 ? 46 : Math.max(m.bx, m.bz) < 64 ? 64 : 96;
        if (x < -H || z < -H || x >= H || z >= H || y < 0 || y > 43) return 0;
        const v = m.grid[x + H + 2 * H * (z + H + 2 * H * y)];
        return v && v < 64000 ? v : 0;
      };
      for (const d of decor) {
        let cross = 0;
        const R = d.r + 0.8;
        for (let y = Math.max(0, Math.floor(d.lo - 0.3)); y <= Math.floor(d.hi + 0.3); y++)
          for (let x = Math.floor(d.x - R); x <= d.x + R; x++)
            for (let z = Math.floor(d.z - R); z <= d.z + R; z++) {
              const near = Math.hypot(Math.max(x - d.x, 0, d.x - x - 1), Math.max(z - d.z, 0, d.z - z - 1)),
                far = Math.hypot(Math.max(d.x - x, x + 1 - d.x), Math.max(d.z - z, z + 1 - d.z));
              if (cell(x, y, z) && near < d.r + 0.4 && far > d.r - 0.4) cross++;
            }
        if (cross >= 3)
          rows.push(
            `decor   ${d.what} r ${d.r.toFixed(1)} at ${[d.x, d.lo, d.z].map((v) => +v.toFixed(1))} (${d.at}) meets ${cross} blocks`,
          );
      }
      if (rows.length) console.log(`${id} ${mode}\n  ` + [...new Set(rows)].join('\n  '));
      total[id + ' ' + mode] = rows.length;
    }
  }
  // what the source itself calls round
  const dir = __dirname + '/../src/maps';
  console.log('round maths in the map files');
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.ts'))) {
    const L = fs.readFileSync(dir + '/' + f, 'utf8').split('\n'),
      hit = L.map((l, i) => (/hypot|Math\.sqrt|\* \w \+ \w \* \w <|\w \*\* 2 \+/.test(l) ? i + 1 : 0)).filter(Boolean);
    if (hit.length) console.log('  ' + f + ': ' + hit.join(' '));
  }
  console.log(Object.values(total).reduce((a, b) => a + b, 0) + ' places listed');
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
