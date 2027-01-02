// node dev/test.skins.js [set] [shots=file.png]   every weapon skin on four very different guns: no shader errors, moves, unlike plain and
// unlike every other one, sounds within limits. set: a, b, c or h (ranks) for only that one. Under a minute for a set
const run = require('./run.js'),
  fs = require('fs'),
  args = process.argv.slice(2),
  shot = args.find((a) => a.startsWith('shots='))?.slice(6),
  set = args.find((a) => /^[a-z]$/.test(a));
let bad = 0,
  done = 0;
const ok = (name, pass, note = '') => {
  if (!pass) bad++;
  console.log(
    (pass ? 'pass  ' : 'FAIL  ') + name + (pass || note === '' ? '' : '  ' + JSON.stringify(note).slice(0, 900)),
  );
};
run({ url: '', w: 900, h: 560 }, async (p, er) => {
  const r = await p.evaluate(
    async ([set]) => {
      const T = await import('three'),
        { ALL, ORDER, GEARS, drawn } = await import('./js/skins/index.js'),
        { TIME } = await import('./js/toon.js'),
        A = G.assets,
        out = {};
      const tier = (i) => !!ALL[i].tier,
        ROAD = ORDER.filter((i) => !tier(i) && ALL[i].need >= 0),
        at = set ? 8 + 14 * (set.charCodeAt(0) - 97) : 0,
        mine = set == 'h' ? ORDER.filter(tier) : set ? ROAD.filter((i) => i >= at && i < at + 14) : ORDER;
      out.mine = mine;
      // ---- the list
      const need = ALL.filter((s) => !s.tier && s.need >= 0).map((s) => s.need),
        sorted = [...need].sort((a, b) => a - b),
        gap = sorted.slice(1).map((x, i) => x - sorted[i]);
      out.old = need.slice(0, 8) + '';
      out.n = need.length;
      out.tiers = ALL.filter((s) => s.tier).map((s) => s.tier) + '';
      out.names = new Set(ALL.map((s) => s.name)).size;
      out.same = new Set(need).size;
      out.steps =
        gap.every((g, i) => g > 0 && (!i || g >= gap[i - 1] * 0.9)) &&
        gap.every((g, i) => i < 8 || g <= sorted[i] * 0.25);
      out.order =
        ROAD.every((i, k) => !k || need[i] > need[ROAD[k - 1]]) &&
        ORDER.slice(ROAD.length).every((i) => tier(i) || ALL[i].need == null);
      const B = ALL.flatMap((s, i) => (!s.gear ? [] : s.gear.filter((k) => !A.light(k)).map((k) => [i, k])));
      out.lost = B;
      out.many = ALL.filter((s) => (s.gear || []).length > 8).map((s) => s.name);
      // ---- pictures
      const W = 120,
        H = 84,
        guns = ['shotgun', 'minigun', 'freeze', 'boombox'],
        gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      gl.setSize(W * guns.length, H * (mine.length + 1));
      gl.setScissorTest(true);
      const s = new T.Scene();
      s.background = new T.Color('#7fb6e8');
      s.add(new T.HemisphereLight('#dff3ff', '#c98a6a', 1.25));
      const l = new T.DirectionalLight('#fff0d0', 3.1);
      l.position.set(4, 8, 6);
      s.add(l);
      for (const i of mine)
        for (const g of guns)
          for (let n = 0; n < 300 && !A.picture('gun:' + g + ':' + i); n++) await new Promise((r) => setTimeout(r, 30));
      const cv = new OffscreenCanvas(W * guns.length, H),
        c = cv.getContext('2d', { willReadFrequently: true });
      const row = (skin, t, y) => {
        TIME.value = t;
        guns.forEach((k, x) => {
          const g = A.gun(k, skin, null),
            h = new T.Group();
          g.animate(t);
          h.add(g);
          s.add(h);
          h.rotation.set(0.3, 1.05, 0);
          const cam = new T.OrthographicCamera(-1.5, 1.5, 1.05, -1.05, 0.1, 100);
          cam.position.set(k == 'boombox' ? 0.1 : 0.3, 0.1, 30);
          gl.setViewport(x * W, y * H, W, H);
          gl.setScissor(x * W, y * H, W, H);
          gl.render(s, cam);
          s.remove(h);
        });
        c.drawImage(gl.domElement, 0, (mine.length - y) * H, W * guns.length, H, 0, 0, W * guns.length, H);
        return c.getImageData(0, 0, W * guns.length, H).data;
      };
      // share of the gun's own pixels that look different
      const bg = [127, 182, 232],
        diff = (a, b) => {
          let n = 0,
            all = 0;
          for (let i = 0; i < a.length; i += 4) {
            const on = (x) => Math.abs(x[i] - bg[0]) + Math.abs(x[i + 1] - bg[1]) + Math.abs(x[i + 2] - bg[2]) > 24;
            if (!on(a) && !on(b)) continue;
            all++;
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 70) n++;
          }
          return n / all;
        };
      const plain = row(0, 1.3, mine.length),
        pics = mine.map((i, y) => [i, row(i, 2.05, y), row(i, 1.3, y)]);
      out.sheet = gl.domElement.toDataURL();
      out.still = pics.filter(([i, a, b]) => i && diff(a, b) < 0.02).map(([i, a, b]) => [ALL[i].name, diff(a, b)]);
      out.plain = pics.filter(([i, , b]) => i && diff(plain, b) < 0.3).map(([i, , b]) => [ALL[i].name, diff(plain, b)]);
      out.twins = [];
      for (let i = 0; i < pics.length; i++)
        for (let j = 0; j < i; j++)
          if (diff(pics[i][2], pics[j][2]) < 0.3) out.twins.push([ALL[pics[i][0]].name, ALL[pics[j][0]].name]);
      // what one of them costs: triangles and draw calls of its moving pieces
      out.heavy = mine
        .map((i) => [ALL[i].name, (ALL[i].gear || []).reduce((n, k) => n + (A.geo[k].index?.count || 0) / 3, 0)])
        .filter((x) => x[1] > 6000);
      // ---- only one program for each worn skin, and a gun is plain until it is ready
      const q = mine.find((i) => i > 7) || 1;
      if (!set) {
        const g = A.gun('rpg', q),
          e = g.body.material === A.gun('rpg', 0).body.material;
        for (let n = 0; n < 200 && g.body.material !== A.gun('rpg', q, null).body.material; n++)
          await new Promise((r) => setTimeout(r, 30));
        out.late = [e, g.body.material === A.gun('rpg', q, null).body.material, g.body.children[0].material.side === 1];
      }
      out.unknown = [99, -1, 1.5, 'x', null].every(
        (x) => A.gun('rpg', x).body.material === A.gun('rpg', 0).body.material,
      );
      return out;
    },
    [set],
  );
  if (shot) fs.writeFileSync(shot, Buffer.from(r.sheet.split(',')[1], 'base64'));
  ok('the first eight kept their places and prices', r.old == '0,10,30,100,300,1000,3000,10000', r.old);
  ok('57 prices, all different', r.same == r.n && r.names == r.n + 8, [r.n, r.names, r.same]);
  ok('and seven for ranks', r.tiers == '1,2,3,4,5,6,7', r.tiers);
  ok('every piece of gear has its mesh, and at most 8 a skin', !r.lost.length && !r.many.length, [r.lost, r.many]);
  ok('gear is light', !r.heavy.length, r.heavy);
  ok(r.mine.length + ' skins: none looks plain', !r.plain.length, r.plain);
  ok('no two look alike', !r.twins.length, r.twins);
  ok('all of them move', !r.still.length, r.still);
  if (r.late) ok('plain while its program is built, then dressed', r.late.every(Boolean), r.late);
  ok('a number nobody knows is plain', r.unknown);
  // sounds: heard, never too loud
  const s = await p.evaluate(async (list) => {
    const X = G.audio.test,
      bad = [],
      same = [],
      { ALL } = await import('./js/skins/index.js');
    G.audio.unlock();
    const body = async (g, s) => {
      const { out } = await X.render(
        1,
        [0, 0.05, 0.1, 0.15].map((t) => [t, () => X.sound(g, 1.3, s)]),
      );
      let m = 0,
        e = 0;
      for (const v of out.getChannelData(0)) {
        m = Math.max(m, Math.abs(v));
        e += v * v;
      }
      return [m, Math.sqrt(e)];
    };
    for (const g of ['minigun', 'shotgun', 'sniper', 'rpg', 'jam', 'boombox']) {
      const plain = await body(g, 0);
      for (const s of list) {
        if (!s) continue;
        if (!ALL[s].sound) {
          same.push(ALL[s].name);
          continue;
        }
        const [m, e] = await body(g, s);
        if (m > 0.9 || m < 0.1 || e > plain[1] * 3 || e < plain[1] * 0.4)
          bad.push([g, ALL[s].name, +m.toFixed(2), +(e / plain[1]).toFixed(2)]);
      }
    }
    return { bad, same: [...new Set(same)] };
  }, r.mine);
  ok('each has a sound', !s.same.length, s.same);
  ok('sounds are loud enough and not too loud', !s.bad.length, s.bad);
  ok('no errors', !er.length, er);
  done = 1;
}).then(() => {
  if (!done) bad++;
  console.log(bad ? 'FAIL ' + bad : 'PASS');
  process.exit(bad ? 1 : 0);
});
