<<<<<<< HEAD
// The pictures of the kinds of a match, for the tiles: node dev/art.shot.js folder [kind ...]
// at: the middle of the picture, or what in the scene it is about. cam: from there. crew: x, z, turn, gun, outfit, height
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...want] = process.argv.slice(2);
const SET = {
  climb: {
    map: 'city',
    open: 1,
    cam: [0, 2.1, 6.6],
    look: 2,
    crew: [
      [-3.3, 0.2, 0.6, 'pistol', 2],
      [-1.1, 0.5, 0.2, 'minigun', 0],
      [1.2, 0.5, -0.2, 'rpg', 4],
      [3.4, 0.2, -0.6, 'sniper', 3],
    ],
  },
  // two sides at each other with everything going off between them, one of them in the air
  team: {
    map: 'city',
    open: 1,
    still: 1,
    cam: [0, 2.3, 9],
    look: 1.9,
    crew: [
      [-2.6, 0.6, 1.25, 'minigun', 0],
      [-4.4, -1.6, 1.1, 'rpg', 2],
      [2.6, 0.4, -1.25, 'shotgun', 1],
      [4.4, -1.6, -1.1, 'rpg', 4],
      [0.4, -2.6, 0.3, 'minigun', 3, 2.3],
    ],
    boom: [
      [0, 1.4, -3.4, 3],
      [-6, 1, -5, 2.4],
      [5.8, 2, -6, 2.4],
    ],
  },
  heist: {
    map: 'island',
    near: 1,
    cam: [4.5, 2.6, 8.5],
    look: 2.2,
    crew: [
      [-3.4, 2.6, 0.9, 'minigun', 2],
      [3.2, 2, -0.4, 'shotgun', 4],
    ],
  },
  ball: {
    map: 'island',
    goal: 12,
    cam: [1.5, 2.2, 8.5],
    look: 2.4,
    crew: [
      [-3.6, 1.6, 1.2, 'rpg', 0],
      [4.2, 1, -1.2, 'shotgun', 1],
    ],
  },
  potato: {
    map: 'park',
    open: 1,
    cam: [0, 2.8, 9],
    look: 3,
    hot: 1,
    wait: 6500,
    crew: [
      [0, 1, 0, 'minigun', 0],
      [-3.4, -1.2, -2.4, 'shotgun', 2],
      [3.5, -1.4, 2.5, 'minigun', 3],
    ],
  },
  // one hides in a bin with the head sticking out, the hunters blow up the wrong one
  props: {
    map: 'kitchen',
    open: 1,
    still: 1,
    wait: 9000,
    cam: [0, 2.6, 8.4],
    look: 1.3,
    bins: [
      [0, 1.2, 1],
      [3.9, -2.2, 0],
      [-3.2, -3, 0],
    ],
    crew: [
      [0, 1.2, 0.35, 'pistol', 1],
      [-3.7, 0.6, 1.15, 'shotgun', 3],
      [3.4, 1, 2.3, 'minigun', 4],
    ],
    boom: [[4.1, 1.2, -2.4, 2.4]],
  },
  tower: {
    map: 'temple',
    top: 1,
    still: 1,
    cam: [2.4, 3.2, 8.6],
    look: 1.8,
    crew: [
      [0, 0.5, 0.25, 'minigun', 4],
      [-3.6, -1.4, 1.1, 'rpg', 2, 1.4],
      [3.2, -1.6, -1, 'shotgun', 0, 0.8],
    ],
    boom: [
      [-5.5, 1, -4, 2.8],
      [5.5, 2.4, -5, 3],
    ],
  },
  boss: {
    map: 'city',
    near: 1,
    cam: [6, 1.8, 17],
    look: 5.5,
    crew: [
      [1.8, 9, 3.5, 'rpg', 4],
      [6.6, 8.4, 3.7, 'minigun', 3],
    ],
  },
  // three cars side by side, nose to the camera: x, z, turn
  kart: {
    map: 'snow',
    wait: 12000,
    kart: 1,
    cam: [5.2, 4.6, 15],
    look: 1.8,
    boom: [
      [-4, 2, -9, 3],
      [5, 1.5, -12, 3.2],
    ],
  },
  // high up the tower with the lava just under the feet: two stand, one leaps, one is further up
  lava: {
    map: 'city',
    lava: 1,
    still: 1,
    wait: 5000,
    cam: [2.2, 3, 11],
    look: 1.1,
    crew: [
      [0, 0, 0.5, 'minigun', 0],
      [0, 0, -0.6, 'rpg', 2],
      [0, 0, 0.2, 'shotgun', 1],
      [0, 0, -0.2, 'pistol', 4],
    ],
    boom: [
      [-4, -0.8, 1, 2.6],
      [4.5, -0.8, -2, 2.2],
    ],
  },
};
run({ w: 960, h: 540, url: '?skip=audio' }, async (p) => {
  await p.evaluate(() => {
    G.save.data.set.quality = 'high';
    G.save.data.set.sky = 'day';
  });
  for (const id of want.length ? want : Object.keys(SET)) {
    const d = await p.evaluate(
      async ([id, S]) => {
        if (G.mode != 'menu') G.leave();
        G.save.data.set.mode = 'match';
        G.save.data.set.kind = id;
        await G.maps.go('match', S.map);
        const nap = (ms) => new Promise((f) => setTimeout(f, ms)),
          { default: X } = { default: null };
        await nap(S.wait || 2500);
        // the lava: a round that has run for a while, so that it stands about ten metres high
        let snap = null;
        if (S.lava) {
          snap = G.variant.snapshot();
          G.variant.restore({ ...snap, r: Math.max(1, snap.r), ph: 'climb', t0: G.time - 23, x: 0, out: [], gone: [] });
          await nap(700);
        }
        // prop hide: everybody hunts, so that no monke is turned into a thing and vanishes
        if (S.bins) {
          G.variant.restore({ ...G.variant.snapshot(), ph: 'hunt', until: G.time + 60, hide: [], out: [], forms: [] });
          await nap(400);
        }
        let turn = 0;
        const W = G.world,
          me = G.self(),
          at = G.V(...(S.at || [0, 0, 0]));
        if (S.at) at.y = G.world.ground(at.x, at.z, 3);
        // flat and empty, with a free view to it
        if (S.open) {
          let top = -1;
          for (let x = -W.bounds.x + 9; x < W.bounds.x - 9; x += 4)
            for (let z = -W.bounds.z + 9; z < W.bounds.z - 9; z += 4)
              for (let a = 0; a < 6.2; a += 0.785) {
                const y = W.ground(x, z, 2);
                let n = 0;
                for (let u = -5; u <= 5; u += 1.25)
                  for (let w = -6; w <= 9; w += 1.5) {
                    const X = x + u * Math.cos(a) + w * Math.sin(a),
                      Z = z - u * Math.sin(a) + w * Math.cos(a),
                      g = W.ground(X, Z, 9);
                    if (Math.abs(g - y) < 0.2 && W.free(G.V(X, g + 0.1, Z))) n++;
                  }
                if (n > top) {
                  top = n;
                  at.set(x, y, z);
                  turn = a;
                }
              }
        }
        if (S.goal) {
          let far = null;
          for (const c of G.scene.children)
            if (c.type == 'Group')
              c.traverse((o) => {
                if (
                  o.isMesh &&
                  o.geometry.attributes.position.count > 50 &&
                  o.position.length() < 0.1 &&
                  o.parent == c
                ) {
                  o.geometry.computeBoundingBox();
                  const q = o.geometry.boundingBox.getCenter(G.V()),
                    s = o.geometry.boundingBox.getSize(G.V());
                  if (s.x < 16 && s.z < 16 && s.y > 2 && Math.hypot(q.x, q.z) > 15) far = q;
                }
              });
          if (!far) throw Error('no goal');
          turn = Math.abs(far.x) > Math.abs(far.z) ? (far.x > 0 ? -Math.PI / 2 : Math.PI / 2) : far.z > 0 ? Math.PI : 0;
          at.set(far.x + Math.sin(turn) * S.goal, 0, far.z + Math.cos(turn) * S.goal);
          at.y = W.ground(at.x, at.z, 3);
          for (const c of G.scene.children)
            if (c.type == 'Group')
              for (const o of c.children)
                if (o.isMesh && o.position.length() > 3) {
                  o.geometry.computeBoundingSphere();
                  const r = o.geometry.boundingSphere.radius;
                  if (r > 0.8 && r < 3) window.ball = o;
                }
        }
        if (S.top) {
          let b = -1;
          for (let x = -W.bounds.x + 5; x < W.bounds.x - 4; x += 2)
            for (let z = -W.bounds.z + 5; z < W.bounds.z - 4; z += 2) {
              const y = W.ground(x, z, 60);
              if (
                y > b + 0.2 &&
                Math.abs(W.ground(x + 1, z, 60) - y) < 0.6 &&
                Math.abs(W.ground(x, z + 1, 60) - y) < 0.6
              ) {
                b = y;
                at.set(x, y, z);
              }
            }
        }
        if (S.near || S.layer) {
          const all = [];
          for (const c of G.scene.children)
            if (c.type == 'Group' && c.children.length)
              c.traverse((o) => {
                if (o != c && (o.type == 'Group' || S.layer) && o.position.length() > 6) all.push(o.position);
              });
          const last = all.at(-(S.layer || 1));
          if (last) at.copy(last);
          if (S.drop) at.y = 0;
        }
        if (S.near || S.layer) turn = Math.atan2(-at.x, -at.z);
        // the discs of the lava tower are the round posts that float
        let discs = [];
        if (S.lava) {
          discs = W.map.posts
            .filter((q) => Math.abs(q.h - q.y - 0.55) < 0.01 && q.r < 3 && q.h > 11.5)
            .sort((a, b) => a.h - b.h);
          const D = discs[0];
          at.set(D.x, D.h, D.z);
          turn = Math.atan2(D.x - snap.at[0], D.z - snap.at[1]);
        }
        const put = (x, y, z) =>
          G.V(x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)).add(at);
        const l = [...G.players.values()].filter((q) => q != me),
          cam = G.cam.clone(),
          C = put(...S.cam);
        cam.fov = 42;
        cam.updateProjectionMatrix();
        const hot = S.hot && G.variant.snapshot();
        if (hot) G.variant.restore({ ...hot, phase: 'live', at: G.time + 9, len: 12, holder: l[0].id });
        G.rules.hit = () => {};
        if (S.bins) {
          const L = await import(new URL('js/world/props.look.js', document.baseURI).href),
            bins = new L.Many(G.scene, 'trash', '', S.bins.length, L.material());
          S.bins.forEach(([x, z], i) => {
            const p = put(x, 0, z);
            p.y = W.ground(p.x, p.z, at.y + 2);
            bins.set(i, new G.scene.matrix.constructor().compose(p, G.scene.quaternion.clone(), G.V(1.6, 1.15, 1.6)));
          });
        }
        const karts = S.kart ? l.map((q) => G.vehicles.of(q.id)).filter(Boolean) : [];
        const park = () =>
          S.kart !== 1 &&
          karts.forEach((v, i) => {
            const f = S.kart[i],
              p = f ? put(f[0], 0, f[1]) : put(i * 5 - 20, 0, -45);
            p.y = W.ground(p.x, p.z, at.y + 3);
            v.p.copy(p);
            v.v.set(0, 0, 0);
            if (f) v.yaw = turn + f[2] + Math.PI;
          });
        // on a disc each, the second one between the first two and in the air
        const ride = () =>
          l.forEach((q, i) => {
            const c = S.crew[i];
            if (!c) {
              q.p.y = -40;
              return;
            }
            const a = discs[0],
              b = discs[1] || a,
              d = [a, b, b, discs[2] || b][i];
            if (i == 2) q.p.set((a.x + b.x) / 2, Math.max(a.h, b.h) + 2, (a.z + b.z) / 2);
            else q.p.set(d.x, d.h, d.z);
            q.look.fit = c[4];
            q.alive = true;
            q.bot = false;
            q.v.set(0, 0, 0);
            q.ground = i != 2;
            q.move = i != 2 ? 'ground' : 'air';
            q.yaw = turn + c[2] + Math.PI;
            q.pitch = 0;
            if (q.w != c[3]) {
              q.load = [c[3]];
              q.w = c[3];
            }
          });
        const pose = () => {
          if (S.kart) return park();
          if (!S.crew) return;
          if (S.lava) {
            me.p.copy(put(0, 25, 30));
            me.v.set(0, 0, 0);
            me.hp = 100;
            return ride();
          }
          me.p.copy(put(0, 1, 30));
          me.v.set(0, 0, 0);
          me.hp = 100;
          if (window.ball && S.goal) {
            ball.position.copy(at);
            ball.position.y += 2.2;
          }
          l.forEach((q, i) => {
            const c = S.crew[i];
            if (!c) {
              q.p.y = -40;
              return;
            }
            q.look.fit = c[4];
            q.alive = true;
            q.p.copy(put(c[0], c[5] || 0, c[1]));
            q.v.set(0, 0, 0);
            if (S.still) {
              q.bot = false;
              q.scale = 1;
            }
            q.ground = !c[5];
            q.move = c[5] ? 'air' : 'ground';
            q.yaw = turn + c[2] + Math.PI;
            q.pitch = 0;
            if (id != 'props' && q.w != c[3]) {
              q.load = [c[3]];
              q.w = c[3];
            }
          });
        };
        return new Promise((done) => {
          let n = 0;
          const f = () => {
            pose();
            G.ui.cam = 0;
            n++;
            // the thickest bunch of karts on the track, seen from in front
            if (S.kart === 1 && (n == 54 || n > 61)) {
              const near = (v) => karts.filter((o) => o.p.distanceTo(v.p) < 9).length,
                v = karts.sort((c, d) => near(d) - near(c))[0];
              at.copy(v.p);
              turn = Math.atan2(v.v.x, v.v.z);
              C.copy(put(...S.cam));
            }
            // set off a moment before the shot, so that the fireballs are at their fullest
            if (n == 54)
              for (const [x, y, z, r] of S.boom || []) {
                const p = put(x, y, z);
                G.fx.explode(p, r);
                G.fx.blast?.(p, r);
              }
            if (n <= 61) return requestAnimationFrame(f);
            cam.position.copy(C);
            cam.lookAt(at.x, at.y + S.look, at.z);
            cam.updateMatrixWorld();
            for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
            G.gl.render(G.scene, cam);
            done(G.gl.domElement.toDataURL('image/png'));
          };
          f();
        });
      },
      [id, SET[id]],
    );
    fs.writeFileSync(`${out}/${id}.png`, Buffer.from(d.split(',')[1], 'base64'));
=======
// The posters of the modes and the kinds of a match, and the pictures of the README: node dev/art.shot.js folder [name ...]
// at: the middle of the picture, or what in the scene it is about. cam: from there. crew: x, z, turn, gun, outfit, height, monke, size
// A hero large, something going off, depth behind, and the lower left kept free for the white title
const run = require('./run.js'), fs = require('fs'), [out, ...want] = process.argv.slice(2);
// the zombies of the Zombies poster: kind, which of the three looks, how far ahead, how far to the right
const ZOMBIES = [['walker', 0, 3.8, 1.35], ['runner', 1, 6.4, -2.6], ['brute', 2, 8, -.5], ['spitter', 0, 10.5, -5.4], ['walker', 1, 11, 4.6]];
const SET = {
  match: { map: 'city', open: 1, still: 1, cam: [0, 2.2, 7.6], look: 1.8, crew: [[1.3, 1.9, -.2, 'minigun', 0], [-2.7, -.6, 1.1, 'shotgun', 2], [4.2, -2.4, -1, 'rpg', 4], [-.7, -3.2, .5, 'sniper', 1, 2.6]], boom: [[-1.6, 2.2, -7, 3], [5, 3, -8, 2.6], [-7, 1.5, -6, 2]] },
  duel: { map: 'temple', open: 1, still: 1, cam: [0, 2.3, 7.8], look: 1.8, crew: [[1.8, 1.8, -.7, 'minigun', 4], [-2.4, -.2, 1.15, 'rpg', 2, .7]], boom: [[0, 1.8, -4.5, 2.6]] },
  // every weapon to try: they hang in the air behind the one who tries them
  practice: { map: 'park', open: 1, still: 1, cam: [0, 2.3, 7.8], look: 1.65, crew: [[1.2, 1.9, -.3, 'rpg', 2]], boom: [[-5.5, 2, -9, 2.6], [6, 1.4, -10, 2.4]],
    guns: [['shotgun', -3.6, 2.6, -1.2], ['sniper', -2.1, 3.7, -1.8], ['minigun', .3, 4.1, -2.2], ['pistol', 2.9, 3.8, -1.8], ['chainsaw', 4.1, 2.6, -1]] },
  // the story: the hero in front, the Banana Baron grown big behind him, with his two helpers
  adventure: { map: 'temple', open: 1, still: 1, size: [960, 720], cam: [0, 1.7, 8.4], look: 2.7, crew: [[1.7, 2.6, -.35, 'pistol', 0, 0, 0], [-.4, -2.2, .15, 'shotgun', 4, 0, 7, 1.9], [-3.6, -.8, .5, 'minigun', 38, 0, 4], [3.5, -1.8, -.5, 'rpg', 9, 0, 2]], boom: [[-5, 3.5, -7, 2.6], [5.5, 4, -8, 2.8]] },
  'docs/match': { map: 'city', open: 1, still: 1, size: [1600, 900], cam: [0, 2.4, 8.6], look: 1.9, crew: [[1.6, 2.4, -.4, 'minigun', 2], [-2.9, .4, 1.15, 'shotgun', 4], [3.9, -2.6, -1.1, 'rpg', 1], [-1.2, -2.8, .4, 'sniper', 0, 2.4], [-5, -3, .9, 'pistol', 3]], boom: [[.6, 1.6, -6, 2.8], [-7, 2, -6, 2.2]] },
  'docs/duel': { map: 'studio', open: 1, still: 1, size: [1600, 900], cam: [0, 2.2, 7.8], look: 1.9, crew: [[-2.3, 1.4, 1, 'shotgun', 1], [2.3, -.4, -1, 'minigun', 4]], boom: [[0, 1.6, -3.4, 2]] },
  // the menus themselves
  'docs/home': { screen: 'home', size: [1600, 900] },
  'docs/locker': { screen: 'locker', size: [1600, 900] },
  climb: { map: 'city', open: 1, cam: [0, 2.1, 6.6], look: 2, crew: [[-3.3, .2, .6, 'pistol', 2], [-1.1, .5, .2, 'minigun', 0], [1.2, .5, -.2, 'rpg', 4], [3.4, .2, -.6, 'sniper', 3]] },
  // two sides at each other with everything going off between them, one of them in the air
  team: { map: 'city', open: 1, still: 1, cam: [0, 2.3, 9], look: 1.9, crew: [[-2.6, .6, 1.25, 'minigun', 0], [-4.4, -1.6, 1.1, 'rpg', 2], [2.6, .4, -1.25, 'shotgun', 1], [4.4, -1.6, -1.1, 'rpg', 4], [.4, -2.6, .3, 'minigun', 3, 2.3]], boom: [[0, 1.4, -3.4, 3], [-6, 1, -5, 2.4], [5.8, 2, -6, 2.4]] },
  heist: { map: 'island', near: 1, cam: [4.5, 2.6, 8.5], look: 2.2, crew: [[-3.4, 2.6, .9, 'minigun', 2], [3.2, 2, -.4, 'shotgun', 4]] },
  ball: { map: 'island', goal: 12, cam: [1.5, 2.2, 8.5], look: 2.4, crew: [[-3.6, 1.6, 1.2, 'rpg', 0], [4.2, 1, -1.2, 'shotgun', 1]] },
  potato: { map: 'park', open: 1, cam: [0, 2.8, 9], look: 3, hot: 1, wait: 6500, crew: [[0, 1, 0, 'minigun', 0], [-3.4, -1.2, 1, 'shotgun', 2], [3.5, -1.4, -1, 'minigun', 3]] },
  // one hides in a bin with the head sticking out, the hunters blow up the wrong one
  props: { map: 'kitchen', open: 1, still: 1, wait: 9000, cam: [0, 2.6, 8.4], look: 1.3, bins: [[0, 1.2, 1], [3.9, -2.2, 0], [-3.2, -3, 0]], crew: [[0, 1.2, .35, 'pistol', 1], [-3.7, .6, 1.15, 'shotgun', 3], [3.4, 1, -.6, 'minigun', 4]], boom: [[4.1, 1.2, -2.4, 2.4]] },
  tower: { map: 'temple', top: 1, still: 1, cam: [2.4, 3.2, 8.6], look: 1.8, crew: [[0, .5, .25, 'minigun', 4], [-3.6, -1.4, 1.1, 'rpg', 2, 1.4], [3.2, -1.6, -1, 'shotgun', 0, .8]], boom: [[-5.5, 1, -4, 2.8], [5.5, 2.4, -5, 3]] },
  boss: { map: 'city', near: 1, cam: [6, 1.8, 17], look: 5.5, crew: [[1.8, 9, -.2, 'rpg', 4], [6.6, 8.4, .5, 'minigun', 3]] },
  // three cars side by side, nose to the camera: x, z, turn
  kart: { map: 'snow', wait: 12000, cam: [0, 3.4, 11.5], look: 1.5, kart: [[-3.4, -2, .35], [.4, 1.8, -.05], [3.6, -2.6, -.4]], boom: [[-5, 2, -10, 2.8], [4, 1.5, -12, 3]] },
  // high up the tower with the lava just under the feet: two stand, one leaps, one is further up
  lava: { map: 'city', lava: 1, still: 1, wait: 5000, cam: [2.2, 3.2, 10.4], look: 1.3, crew: [[0, 0, .5, 'minigun', 0], [0, 0, -.6, 'rpg', 2], [0, 0, .2, 'shotgun', 1], [0, 0, -.2, 'pistol', 4]], boom: [[-6, -1.5, -3, 2.4], [6, -1.5, -4, 2.2]] },
};
// a webp drawn again as a jpg
const jpg = async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/jpeg', .86); };

// Last Stop at dusk: I stand where the camera is, and they lurch at me
async function zombie(list) {
  const nap = ms => new Promise(f => setTimeout(f, ms));
  await G.maps.go('zombie', 'stop');
  while (G.mode != 'zombie' || G.time < 2) await nap(200);
  const Z = G.zombies, me = G.self(), X = -20, Y = .1, z0 = 14;
  G.send('zbreak', { n: 12, until: G.time + 999 });
  Z.s.wave = 12; G.rules.hit = () => {}; G.vehicles.clear(1e9);
  // which of the three looks a zombie wears comes from its number, see lookFor in js/zombies/look.js
  const hash = n => { const x = Math.sin(n * 127.1 + 7.31 * 311.7) * 43758.5453; return x - Math.floor(x); };
  let n = 100;
  const l = list.map(([kind, look, d, s]) => { const z = Z.make(kind, G.V(X + d, Y, z0 + s)); while (Math.floor(hash(n) * 3) != look) n++; z.n = n++; return { z, d, s }; });
  // they walk in from further off, and arrive when the picture is taken
  const t1 = performance.now() + 5000;
  return new Promise(done => { let shot = 0; const f = () => {
    const left = Math.max(-.3, (t1 - performance.now()) / 1000);
    me.safe = G.time + 3; me.hp = me.maxHp; me.p.set(X, Y, z0); me.v.set(0, 0, 0); me.yaw = -Math.PI / 2; me.pitch = 0;
    for (const q of G.players.values()) if (q != me) q.p.set(-40, .1, -40);
    for (const { z, d, s } of l) { z.p.set(X + d + left * 1.6, Y, z0 + s); z.yaw = Math.PI / 2 + s * .08; if (z.act != 'rise') z.act = 'walk'; }
    if (!shot && left < .12) { shot = 1; G.fx.explode(G.V(X + 19, 5, z0 - 4), 3); G.fx.explode(G.V(X + 22, 4, z0 + 4), 2.6); }
    if (left > 0) return requestAnimationFrame(f);
    for (const o of G.cam.children) o.visible = false;
    for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
    const cam = G.cam.clone(); cam.fov = 46; cam.updateProjectionMatrix(); cam.position.set(X, Y + 2.1, z0); cam.lookAt(X + 7, Y + 2.1, z0); cam.updateMatrixWorld();
    G.gl.render(G.scene, cam); done(G.gl.domElement.toDataURL('image/webp', .82));
  }; f(); });
}

// A hunter in the fog, right behind a small monke with a torch. I am where the camera is, another runner is the one it is after
async function horror() {
  await T.begin('forest'); const D = T.be('runner');
  D.kind = 'saw';
  const THREE = await import('three'), me = G.self(), m = G.players.get(D.monster), q = G.horror.runners().find(p => p != me), W = G.world, h = G.world.map.spawns[0];
  for (let i = 0; i < 300 && !G.assets.has('beast_head'); i++) await new Promise(f => setTimeout(f, 40));
  // the most open way to look
  const o = (h.p || h).clone(), eye = o.clone().setY(o.y + 2);
  let a = 0, top = -1;
  for (let i = 0; i < 24; i++) { const r = W.ray(eye, G.V(Math.sin(i / 3.8), 0, Math.cos(i / 3.8)), 30), t = r ? r.t : 30; if (t > top) { top = t; a = i / 3.8; } }
  const put = (x, z) => { const p = G.V(o.x + Math.sin(a) * z - Math.cos(a) * x, o.y, o.z + Math.cos(a) * z + Math.sin(a) * x); p.y = W.ground(p.x, p.z, o.y + 2); return p; };
  G.player.teleport(put(0, 0), a + Math.PI);
  const stay = () => {
    me.p.copy(put(0, 0)); me.v.set(0, 0, 0); D.safe.me = G.time + 9;
    for (const p of G.players.values()) if (p != me && p != q && p != m) p.p.y = -40;
    q.look.fit = 0; q.p.copy(put(1.9, 5.2)); q.v.set(0, 0, 0); q.yaw = a + .45; q.pitch = .05; q.bot = false;
    m.p.copy(put(-.5, 9.4)); m.v.set(0, 0, 0); m.yaw = a; m.bot = false; m.scale = 1.55; m.firing = true; D.blind = -9;
  };
  T.step(1.2, stay); stay(); T.step(T.DT);
  for (const c of G.cam.children) c.visible = false;
  for (const c of G.scene.children) if (c.renderOrder == 12) c.visible = false;
  // only the two of them, and nothing of the map right before the lens
  for (const p of G.players.values()) { const b = G.monkes.get(p.id); if (b && p != q && p != m) b.g.visible = false; }
  const cam = G.cam.clone(); cam.fov = 44; cam.near = 2.6; cam.far = 200; cam.updateProjectionMatrix();
  cam.position.copy(put(0, 0)).y += 1.6; cam.lookAt(put(0, 9.4).setY(o.y + 2.8)); cam.updateMatrixWorld();
  const env = W.env, f = G.scene.fog, lamp = (c, n, x, y, z) => { const l = new THREE.PointLight(c, n, 9, 1.4); l.position.copy(put(x, z)).y += y; G.scene.add(l); return l; };
  f.near = 6; f.far = 28; env.hemi.intensity *= 2.4;
  // torch light on the monke, a red glow under the jaws, a cold rim behind
  const lamps = [lamp('#ffd9a0', 14, 1, 2.4, 3.2), lamp('#ff5a38', 16, -2, 1.2, 7.2), lamp('#8fb4ff', 40, -2, 6, 11)];
  G.gl.render(G.scene, cam); G.gl.render(G.scene, cam);
  const d = G.gl.domElement.toDataURL('image/webp', .86);
  G.scene.remove(...lamps);
  return d;
}

run({ w: 960, h: 540, url: '?skip=audio' }, async p => {
  for (const id of want.length ? want : [...Object.keys(SET), 'zombie', 'horror']) {
    const S = SET[id] || {}, [w, h] = S.size || [960, 540], name = `${out}/${id.replace('/', '_')}`;
    await p.setViewportSize({ width: w, height: h });
    // the menus are for somebody in the space suit, calm, so that the monke faces us and stands still
    await p.emulateMedia({ reducedMotion: S.screen ? 'reduce' : null });
    // a fresh game for every picture: nothing of the one before is left lying about
    await p.reload();
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 200000 });
    await p.evaluate(() => { G.save.data.set.quality = 'high'; G.save.data.set.sky = 'day'; });
    if (S.screen) {
      // the city behind
      await p.evaluate(async screen => {
        const d = G.save.data; d.fit = 3; d.set.mode = 'match'; d.set.kind = '';
        await G.maps.go('match', 'city'); G.leave();
        G.setScreen(screen);
        await new Promise(f => setTimeout(f, 8000));
      }, S.screen);
      await p.screenshot({ path: name + '.jpg', type: 'jpeg', quality: 84 });
      console.log('took', id);
      continue;
    }
    if (id == 'horror') await p.evaluate(require('./horror.page.js'));
    const d = id == 'zombie' ? await p.evaluate(zombie, ZOMBIES) : id == 'horror' ? await p.evaluate(horror) : await p.evaluate(async ([id, S]) => {
      G.save.data.set.mode = 'match'; G.save.data.set.kind = /^(match|duel|practice|adventure|docs)/.test(id) ? '' : id;
      await G.maps.go('match', S.map);
      const nap = ms => new Promise(f => setTimeout(f, ms));
      await nap(S.wait || 2500);
      // the lava: a round that has run for a while, so that it stands about ten metres high
      let snap = null;
      if (S.lava) { snap = G.variant.snapshot(); G.variant.restore({ ...snap, r: Math.max(1, snap.r), ph: 'climb', t0: G.time - 23, x: 0, out: [], gone: [] }); await nap(700); }
      // prop hide: everybody hunts, so that no monke is turned into a thing and vanishes
      if (S.bins) { G.variant.restore({ ...G.variant.snapshot(), ph: 'hunt', until: G.time + 60, hide: [G.me], out: [], forms: [] }); await nap(400); }
      let turn = 0; const W = G.world, me = G.self(), at = G.V(...(S.at || [0, 0, 0]));
      if (S.at) at.y = G.world.ground(at.x, at.z, 3);
      // flat and empty, with a free view to it
      if (S.open) {
        let top = -1;
        for (let x = -W.bounds.x + 9; x < W.bounds.x - 9; x += 4) for (let z = -W.bounds.z + 9; z < W.bounds.z - 9; z += 4) for (let a = 0; a < 6.2; a += .785) {
          const y = W.ground(x, z, 2); let n = 0;
          for (let u = -5; u <= 5; u += 1.25) for (let w = -6; w <= 9; w += 1.5) { const X = x + u * Math.cos(a) + w * Math.sin(a), Z = z - u * Math.sin(a) + w * Math.cos(a), g = W.ground(X, Z, 9); if (Math.abs(g - y) < .2 && W.free(G.V(X, g + .1, Z))) n++; }
          if (n > top) { top = n; at.set(x, y, z); turn = a; }
        }
      }
      if (S.goal) {
        let far = null; for (const c of G.scene.children) if (c.type == 'Group') c.traverse(o => { if (o.isMesh && o.geometry.attributes.position.count > 50 && o.position.length() < .1 && o.parent == c) { o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox.getCenter(G.V()), s = o.geometry.boundingBox.getSize(G.V()); if (s.x < 16 && s.z < 16 && s.y > 2 && Math.hypot(q.x, q.z) > 15) far = q; } });
        if (!far) throw Error('no goal');
        turn = Math.abs(far.x) > Math.abs(far.z) ? far.x > 0 ? -Math.PI / 2 : Math.PI / 2 : far.z > 0 ? Math.PI : 0;
        at.set(far.x + Math.sin(turn) * S.goal, 0, far.z + Math.cos(turn) * S.goal); at.y = W.ground(at.x, at.z, 3);
        for (const c of G.scene.children) if (c.type == 'Group') for (const o of c.children) if (o.isMesh && o.position.length() > 3) { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius; if (r > .8 && r < 3) window.ball = o; }
      }
            if (S.top) { let b = -1; for (let x = -W.bounds.x + 5; x < W.bounds.x - 4; x += 2) for (let z = -W.bounds.z + 5; z < W.bounds.z - 4; z += 2) { const y = W.ground(x, z, 60); if (y > b + .2 && Math.abs(W.ground(x + 1, z, 60) - y) < .6 && Math.abs(W.ground(x, z + 1, 60) - y) < .6) { b = y; at.set(x, y, z); } } }
      if (S.near || S.layer) {
        const all = []; for (const c of G.scene.children) if (c.type == 'Group' && c.children.length) c.traverse(o => { if (o != c && (o.type == 'Group' || S.layer) && o.position.length() > 6) all.push(o.position); });
        const last = all.at(-(S.layer || 1)); if (last) at.copy(last); if (S.drop) at.y = 0;
      }
      if (S.near || S.layer) turn = Math.atan2(-at.x, -at.z);
      // the discs of the lava tower are the round posts that float
      let discs = [];
      if (S.lava) {
        discs = W.map.posts.filter(q => Math.abs(q.h - q.y - .55) < .01 && q.r < 3 && q.h > 11.5).sort((a, b) => a.h - b.h);
        const D = discs[0]; at.set(D.x, D.h, D.z);
        // from away from the tower, turned until nothing of the map stands between
        const out = Math.atan2(D.x - snap.at[0], D.z - snap.at[1]), to = G.V(D.x, D.h + 1.8, D.z);
        const sees = a => [-2.5, 0, 2.5].filter(u => { const c = G.V(D.x + Math.sin(a) * 10 + Math.cos(a) * u, D.h + 3, D.z + Math.cos(a) * 10 - Math.sin(a) * u), d = to.clone().sub(c), l = d.length(), h = W.ray(c, d.divideScalar(l), l - 2); return !h; }).length;
        turn = [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6].map(a => out + a).reduce((a, b) => sees(b) > sees(a) ? b : a);
      }
      for (const [k] of S.guns || []) G.assets.want(k);
      for (const end = Date.now() + 20000; Date.now() < end && S.guns?.some(([k]) => !G.assets.has(k));) await nap(200);
      const put = (x, y, z) => G.V(x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)).add(at);
      // as many others as the picture needs
      for (let i = G.players.size; i <= (S.crew?.length || 0); i++) { const q = { ...me, id: 'x' + i, name: '', bot: false, p: G.V(), v: G.V(), st: {}, ammo: {}, look: { char: i % 4, fit: 0, skin: 0 }, alive: true }; G.players.set(q.id, q); G.local('join', { id: q.id }); }
      for (const [k, x, y, z] of S.guns || []) { const g = G.assets.gun(k, 0, G.scene); g.animate?.(0); g.position.copy(put(x, y + W.ground(at.x, at.z, at.y + 2) - at.y, z)); g.position.y += at.y; g.rotation.y = turn + Math.PI / 2 + x * .18; g.rotation.x = .1; g.scale.multiplyScalar(1.5); G.scene.add(g); }
      // karts belong on the track: where one of them is, looking back along its way
      if (S.kart) { const v = G.vehicles.of(me.id); at.copy(v.p); turn = v.yaw + Math.PI; }
      const l = [...G.players.values()].filter(q => q != me), cam = G.cam.clone(), C = put(...S.cam); cam.fov = 42; cam.updateProjectionMatrix();
      const hot = S.hot && G.variant.snapshot();
      if (hot) G.variant.restore({ ...hot, phase: 'live', at: G.time + 9, len: 12, holder: l[0].id });
      G.rules.hit = () => {};
      if (S.bins) {
        const L = await import(new URL('js/world/props.look.js', document.baseURI).href), bins = new L.Many(G.scene, 'trash', '', S.bins.length, L.material());
        S.bins.forEach(([x, z], i) => { const p = put(x, 0, z); p.y = W.ground(p.x, p.z, at.y + 2); bins.set(i, new (G.scene.matrix.constructor)().compose(p, G.scene.quaternion.clone(), G.V(1.6, .8, 1.6))); });
      }
      const karts = S.kart ? l.map(q => G.vehicles.of(q.id)).filter(Boolean) : [];
      const park = () => karts.forEach((v, i) => { const f = S.kart[i], p = f ? put(f[0], 0, f[1]) : put(i * 5 - 20, 0, -45); p.y = W.ground(p.x, p.z, at.y + 3); v.p.copy(p); v.v.set(0, 0, 0); if (f) v.yaw = turn + f[2] + Math.PI; });
      // mine stands behind the camera and looks the same way: what my own view does not see is not drawn
      const mine = () => { const v = G.vehicles.of(me.id); if (!v) return; v.p.copy(put(0, 0, 22)); v.p.y = W.ground(v.p.x, v.p.z, at.y + 3); v.v.set(0, 0, 0); v.yaw = turn; };
      // on a disc each, the second one between the first two and in the air
      const ride = () => l.forEach((q, i) => {
        const c = S.crew[i]; if (!c) { q.p.y = -40; return; }
        const a = discs[0], b = discs[1] || a, d = [a, b, b, discs[2] || b][i];
        if (i == 2) q.p.set((a.x + b.x) / 2, Math.max(a.h, b.h) + 2, (a.z + b.z) / 2); else q.p.set(d.x, d.h, d.z);
        q.look.fit = c[4]; q.alive = true; q.bot = false; q.v.set(0, 0, 0); q.ground = i != 2; q.move = i != 2 ? 'ground' : 'air'; q.yaw = turn + c[2] + Math.PI; q.pitch = 0; if (q.w != c[3]) { q.load = [c[3]]; q.w = c[3]; }
      });
      const pose = () => { if (S.kart) { mine(); return park(); } if (!S.crew) return; if (S.lava) { me.p.copy(put(0, 25, 30)); me.v.set(0, 0, 0); me.hp = 100; return ride(); } me.p.copy(put(0, 1, 30)); me.v.set(0, 0, 0); me.hp = 100; if (window.ball && S.goal) { ball.position.copy(at); ball.position.y += 2.2; } l.forEach((q, i) => { const c = S.crew[i]; if (!c) { q.p.y = -40; return; } q.look.fit = c[4]; q.look.skins = {}; q.look.skin = 0; if (c[6] != null) q.look.char = c[6]; q.alive = true; q.p.copy(put(c[0], c[5] || 0, c[1])); q.v.set(0, 0, 0); q.bot = false; q.scale = c[7] || 1; q.ground = !c[5]; q.move = c[5] ? 'air' : 'ground'; q.yaw = turn + c[2] + Math.PI; q.pitch = 0; if (id != 'props' && q.w != c[3]) { q.load = [c[3]]; q.w = c[3]; } }); };
      return new Promise(done => { let n = 0; const f = () => {
        pose(); G.ui.cam = 0; n++;
        // set off a moment before the shot, so that the fireballs are at their fullest
        if (n == 60) for (const [x, y, z, r] of S.boom || []) { const p = put(x, y, z); G.fx.explode(p, r); G.fx.blast?.(p, r); }
        if (n <= 61) return requestAnimationFrame(f);
        cam.position.copy(C); cam.lookAt(at.x, at.y + S.look, at.z); cam.updateMatrixWorld();
        for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
        G.gl.render(G.scene, cam); done(G.gl.domElement.toDataURL('image/webp', .82));
      }; f(); });
    }, [id, S]);
    const url = Buffer.from(d.split(',')[1], 'base64');
    // the README is in jpg
    if (id.startsWith('docs/')) fs.writeFileSync(name + '.jpg', Buffer.from((await p.evaluate(jpg, d)).split(',')[1], 'base64'));
    else fs.writeFileSync(name + '.webp', url);
    console.log('took', id);
>>>>>>> claude/pics
  }
});
