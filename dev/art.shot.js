// The pictures of the kinds of a match, for the tiles: node dev/art.shot.js folder [kind ...]
// at: the middle of the picture, or what in the scene it is about. cam: from there. crew: x, z, turn, gun, outfit, height
const run = require('./run.js'), fs = require('fs'), [out, ...want] = process.argv.slice(2);
const SET = {
  climb: { map: 'city', open: 1, cam: [0, 2.1, 6.6], look: 2, crew: [[-3.3, .2, .6, 'pistol', 2], [-1.1, .5, .2, 'minigun', 0], [1.2, .5, -.2, 'rpg', 4], [3.4, .2, -.6, 'sniper', 3]] },
  team: { map: 'city', open: 1, cam: [0, 2.1, 7.4], look: 2, crew: [[-2.6, 0, 1.3, 'minigun', 0], [-4, -2.4, 1.2, 'rpg', 2], [2.6, 0, -1.3, 'shotgun', 1], [4, -2.4, -1.2, 'minigun', 4]] },
  heist: { map: 'island', near: 1, cam: [4.5, 2.6, 8.5], look: 2.2, crew: [[-3.4, 2.6, .9, 'minigun', 2], [3.2, 2, -.4, 'shotgun', 4]] },
  ball: { map: 'island', goal: 12, cam: [1.5, 2.2, 8.5], look: 2.4, crew: [[-3.6, 1.6, 1.2, 'rpg', 0], [4.2, 1, -1.2, 'shotgun', 1]] },
  potato: { map: 'park', open: 1, cam: [0, 2.8, 9], look: 3, hot: 1, wait: 6500, crew: [[0, 1, 0, 'minigun', 0], [-3.4, -1.2, -2.4, 'shotgun', 2], [3.5, -1.4, 2.5, 'minigun', 3]] },
  props: { map: 'kitchen', open: 1, wait: 9000, cam: [0, 2, 7.6], look: 1.7, crew: [[-3, .4, 1, 'shotgun', 3], [-.6, -.8, .3, 'minigun', 1], [1.8, .4, -.5, 'minigun', 1], [4, -1, -.8, 'minigun', 1], [-4.8, -2, .5, 'minigun', 2]] },
  tower: { map: 'temple', top: 1, cam: [3, 3.6, 7.5], look: 1.6, crew: [[0, .5, .3, 'minigun', 4], [-4.2, -2.5, 1.2, 'rpg', 2, 1.2], [2.6, -3.5, -1, 'shotgun', 0, .6]] },
  boss: { map: 'city', near: 1, cam: [6, 1.8, 17], look: 5.5, crew: [[1.8, 9, 3.5, 'rpg', 4], [6.6, 8.4, 3.7, 'minigun', 3]] },
  kart: { map: 'snow', kart: 1, cam: [4.5, 3.4, 12], look: 1.4 },
  lava: { map: 'city', layer: 5, wait: 7000, cam: [-3, 3, 8], look: 1.6, crew: [[0, 0, .3, 'minigun', 0, .3]] },
};
run({ w: 960, h: 540, url: '?skip=audio' }, async p => {
  await p.evaluate(() => { G.save.data.set.quality = 'high'; G.save.data.set.sky = 'day'; });
  for (const id of want.length ? want : Object.keys(SET)) {
    const d = await p.evaluate(async ([id, S]) => {
      if (G.mode != 'menu') G.leave();
      G.save.data.set.mode = 'match'; G.save.data.set.kind = id;
      await G.maps.go('match', S.map);
      const nap = ms => new Promise(f => setTimeout(f, ms)), { default: X } = { default: null };
      await nap(S.wait || 2500);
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
      const put = (x, y, z) => G.V(x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)).add(at);
      const l = [...G.players.values()].filter(q => q != me), cam = G.cam.clone(), C = put(...S.cam); cam.fov = 42; cam.updateProjectionMatrix();
      const hot = S.hot && G.variant.snapshot();
      if (hot) G.variant.restore({ ...hot, phase: 'live', at: G.time + 9, len: 12, holder: l[0].id });
      G.rules.hit = () => {};
      const pose = () => { if (!S.crew) return; me.p.copy(put(0, 1, 30)); me.v.set(0, 0, 0); me.hp = 100; if (window.ball && S.goal) { ball.position.copy(at); ball.position.y += 2.2; } l.forEach((q, i) => { const c = S.crew[i]; if (!c) { q.p.y = -40; return; } q.look.fit = c[4]; q.alive = true; q.p.copy(put(c[0], c[5] || 0, c[1])); q.v.set(0, 0, 0); q.ground = true; q.move = 'ground'; q.yaw = turn + c[2] + Math.PI; q.pitch = 0; if (id != 'props' && q.w != c[3]) { q.load = [c[3]]; q.w = c[3]; } }); };
      return new Promise(done => { let n = 0; const f = () => { pose(); G.ui.cam = 0; if (n++ > 60) { if (S.kart) { const k = l.map(q => G.vehicles.of(q.id)).filter(Boolean), near = v => k.filter(o => o.p.distanceTo(v.p) < 9).length, v = k.sort((a, b) => near(b) - near(a))[0]; at.copy(v.p); turn = Math.atan2(v.v.x, v.v.z); C.copy(put(...S.cam)); } cam.position.copy(C); cam.lookAt(at.x, at.y + S.look, at.z); cam.updateMatrixWorld(); for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false; G.gl.render(G.scene, cam); return done(G.gl.domElement.toDataURL('image/png')); } requestAnimationFrame(f); }; f(); });
    }, [id, SET[id]]);
    fs.writeFileSync(`${out}/${id}.png`, Buffer.from(d.split(',')[1], 'base64'));
  }
});
