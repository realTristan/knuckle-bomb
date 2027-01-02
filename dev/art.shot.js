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
  // two and three a side, back to back with the other side across from them
  duo: {
    kind: 'trio', // five bots, so that four can stand in it
    map: 'city',
    open: 1,
    still: 1,
    cam: [0, 2.2, 7.8],
    look: 1.9,
    crew: [
      [-3.1, 0.9, 1.1, 'minigun', 2],
      [-1.3, -0.5, 1.0, 'shotgun', 2],
      [1.3, -0.5, -1.0, 'rpg', 4],
      [3.1, 0.9, -1.1, 'sniper', 4],
    ],
    boom: [[0, 1.6, -3.2, 3.2]],
  },
  trio: {
    map: 'city',
    open: 1,
    still: 1,
    cam: [0, 2.4, 9.4],
    look: 1.9,
    crew: [
      [-4.2, 1.1, 1.1, 'rpg', 1],
      [-2.6, 0, 1.2, 'minigun', 1],
      [-1.05, -1.1, 0.9, 'shotgun', 1],
      [1.05, -1.1, -0.9, 'shotgun', 3],
      [2.6, 0, -1.2, 'minigun', 3],
      [4.2, 1.1, -1.1, 'rpg', 3],
    ],
    boom: [[0, 1.6, -3.4, 3.4]],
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
        G.save.data.set.kind = S.kind || id;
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
  }
});
