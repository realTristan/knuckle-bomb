// node dev/check.models.js [map ...]   finds everything on the maps that is still put together from plain shapes.
// It builds each map and writes down which line of code adds a shape, so nothing depends on somebody remembering it.
// A line that is meant to be plain (ground, walls, ropes, paint on a road) stands in dev/plain/<part>.txt with the reason:
//   file | a piece of the code on that line | why it may stay
// Every other line is a thing without a model: sculpt it, or write down why not. Ends with 1 as long as there are any.
const fs = require('fs'),
  path = require('path');
(async () => {
  const o = await require('./node.js')(),
    { G } = o,
    root = path.join(__dirname, '..'),
    seen = new Map();
  let map = '';
  const { MAPS, ZOMBIES } = await import('../src/maps/list.ts'),
    { Batch } = await import('../src/world/build.ts');
  const src = (f) => (src[f] ||= fs.readFileSync(path.join(root, f), 'utf8').split('\n'));
  Error.stackTraceLimit = 30;
  const note = (kind, size) => {
    const at = new Error().stack
      .split('\n')
      .map((l) => l.match(/\/(src\/[\w./-]+\.(?:ts|js)):(\d+):/))
      .filter(Boolean)
      .map((m) => [m[1], +m[2]])
      .filter(([f]) => !/^src\/(world\/build(\.ts|\/)|things\.ts)/.test(f));
    if (!at.length) return;
    const [f, n] = at[0],
      k = f + ':' + n,
      s = seen.get(k) || seen.set(k, { f, n, parts: 0, kinds: new Set(), maps: new Set(), big: 0 }).get(k);
    s.parts++;
    s.kinds.add(kind);
    s.maps.add(map);
    s.big = Math.max(s.big, size);
  };
  const add = Batch.prototype.add,
    thing = Batch.prototype.thing;
  let inside = 0;
  Batch.prototype.thing = function (...a) {
    inside++;
    try {
      return thing.apply(this, a);
    } finally {
      inside--;
    }
  };
  Batch.prototype.add = function (g, c, m, ink) {
    if (!inside) {
      g.computeBoundingSphere();
      note(g.type.replace('Geometry', '') || 'Shape', g.boundingSphere.radius * 2);
    }
    return add.call(this, g, c, m, ink);
  };
  // only=src/maps/stop/park.ts,... shows these files alone
  const only = (process.argv.find((a) => a.startsWith('only=')) || 'only=').slice(5).split(',').filter(Boolean),
    want = process.argv.slice(2).filter((a) => !/^only=/.test(a));
  await G.maps.all();
  for (const id of MAPS)
    if (!want.length || want.includes(id))
      for (const mode of [
        'match',
        ...(ZOMBIES.includes(id) ? ['zombie'] : []),
        ...(id == 'forest' ? ['horror'] : []),
      ]) {
        map = id;
        try {
          o.build(id, mode);
        } catch (e) {
          console.log('could not build ' + id + ' ' + mode + ': ' + e.message);
        }
      }
  // what the modes, horror, the hideout and the rest build while you play: found in the code itself, as no map shows it
  if (!want.length) {
    const walk = (d) =>
      fs
        .readdirSync(path.join(root, d), { withFileTypes: true })
        .flatMap((e) =>
          e.isDirectory()
            ? walk(d + '/' + e.name)
            : /\.ts$/.test(e.name)
              ? [d + '/' + e.name]
              : [],
        );
    const shape =
      /new (THREE\.)?(Sphere|Cylinder|Cone|Torus|Capsule|Lathe|Icosahedron|Octahedron|Dodecahedron|Tube|Extrude|Box|TorusKnot)Geometry|\b\w+\.(box|cyl|ball|beam|rope|egg)\(/;
    for (const f of walk('src'))
      if (!/^src\/(maps|guns|skins|types)\/|src\/world\/build(\.ts|\/)|zombies\/bodies/.test(f))
        src(f).forEach((l, i) => {
          if (shape.test(l) && !/^\s*(\/\/|import)/.test(l)) {
            const k = f + ':' + (i + 1);
            if (!seen.has(k))
              seen.set(k, { f, n: i + 1, parts: 1, kinds: new Set(['in the code']), maps: new Set(['any']), big: 0 });
          }
        });
  }
  const okd = path.join(__dirname, 'plain'),
    fine = fs
      .readdirSync(okd)
      .flatMap((q) => fs.readFileSync(path.join(okd, q), 'utf8').split('\n'))
      .filter((l) => l.trim() && l[0] != '#')
      .map((l) => l.split(' | '));
  // how the line is laid out does not matter: spaces, 0.5 or .5, commas at the end
  const bare = (t) =>
    t
      .replace(/\s+/g, '')
      .replace(/(^|[^\d.])0\./g, '$1.')
      .replace(/,(?=[)\]])/g, '');
  const used = new Set(),
    left = [...seen.values()]
      .filter((s) => {
        if (only.length && !only.includes(s.f)) return false;
        // a call may run over several lines
        const t = bare(
            src(s.f)
              .slice(s.n - 1, s.n + 7)
              .join(''),
          ),
          i = fine.findIndex(([f, q]) => (f == s.f || s.f.startsWith(f.replace(/\.ts$/, '/'))) && t.includes(bare(q)));
        if (i >= 0) used.add(i);
        return i < 0;
      })
      .sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : a.n - b.n));
  let f = '';
  for (const s of left) {
    if (s.f != f) console.log('\n' + (f = s.f));
    console.log(
      `  ${s.n}  ${s.parts} parts, ${[...s.kinds].join(' ')}, up to ${s.big.toFixed(1)} m, on ${[...s.maps].join(' ')}   ${src(s.f)[s.n - 1].trim().slice(0, 110)}`,
    );
  }
  console.log(`\n${left.length} places without a model, ${fine.length} meant to be plain`);
  if (!want.length)
    fine.forEach(
      (l, i) => used.has(i) || console.log('  not needed any more in dev/plain: ' + l.join(' | ').slice(0, 120)),
    );
  process.exit(left.length ? 1 : 0);
})();
