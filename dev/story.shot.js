// The pictures of the Adventure: node dev/story.shot.js folder [map ...]   every panel of js/adventure/missions.js, and the tile
const run = require('./run.js'), fs = require('fs'), [out, ...want] = process.argv.slice(2);
run({ w: 960, h: 720, url: '?skip=audio' }, async p => {
  await p.evaluate(() => { G.save.data.set.quality = 'high'; G.save.data.set.sky = 'day'; });
  const maps = { lair: 'mansion', moon: 'space' };
  const list = await p.evaluate(async () => (await import('/js/adventure/missions.js')).MISSIONS.flatMap((m, i) => [['a', m.intro], ['b', m.outro]].flatMap(([s, l]) => l.map(([bg, who], k) => [`${i + 1}${s}${k}`, bg, who]))));
  list.push(['tile', 'city', ['*baron:grin']]);
  for (const bg of [...new Set(list.map(l => l[1]))].filter(b => !want.length || want.includes(b))) {
    await p.evaluate(async map => {
      if (G.mode != 'menu') G.leave();
      G.save.data.set.mode = 'match'; G.save.data.set.kind = '';
      await G.maps.go('match', map);
      await new Promise(f => setTimeout(f, 2500));
      G.rules.hit = () => {};
      for (const q of [...G.players.values()]) if (q.id != G.me) { G.players.delete(q.id); G.local('gone', { id: q.id }); }
    }, maps[bg] || bg);
    for (const [id, , who] of list.filter(l => l[1] == bg)) {
      const d = await p.evaluate(async ([id, who, bg]) => {
        const T = await import('three'), A = await import('/js/adventure/models.js'), { place } = await import('/js/adventure/art.js'), W = G.world, layer = new T.Group(), sea = bg == 'sea';
        // flat and open in front, something to look at behind
        let top = -1e9, at = G.V(), turn = 0;
        for (let x = -W.bounds.x + 9; x < W.bounds.x - 9; x += 3) for (let z = -W.bounds.z + 9; z < W.bounds.z - 9; z += 3) {
          const y = W.ground(x, z, 4);
          if (!isFinite(y) || y < (bg == 'sea' ? 1.2 : -1) || !['none', 'bound'].includes(W.ray(G.V(x, y + 1, z), G.V(0, 1, 0), 60)?.kind ?? 'none')) { if (!/lair|mall/.test(bg)) continue; }
          for (let a = 0; a < 6.2; a += .785) {
            let n = 0;
            for (let u = -4.5; u <= 4.5; u += 1.5) for (let w = -2; w <= 9; w += 1.5) { const X = x + u * Math.cos(a) + w * Math.sin(a), Z = z - u * Math.sin(a) + w * Math.cos(a), g = W.ground(X, Z, y + 5); if (Math.abs(g - y) < .35) n++; else n -= 4; }
            for (let u = -12; u <= 12; u += 3) { const h = W.ray(G.V(x + u * Math.cos(a), y + 4, z - u * Math.sin(a)), G.V(-Math.sin(a), .05, -Math.cos(a)), 60); if (h?.kind == 'block' && h.t > 7) n += 2.5 - h.t / 30; }
            // nobody stands behind a post or a wall
            for (const u of [-4, -2, 0, 2, 4]) { const c = G.V(x + 10.5 * Math.sin(a), y + 2.5, z + 10.5 * Math.cos(a)), d = G.V(x + u * Math.cos(a), y + 1.6, z - u * Math.sin(a)).sub(c), l = d.length(), h = W.ray(c, d.normalize(), l); if (h && !['none', 'bound'].includes(h.kind)) n -= 40; if (W.solid(c.x, c.y, c.z)) n -= 90; }
            if (n > top) { top = n; at.set(x, y, z); turn = a; }
          }
        }
        const put = (x, y, z) => G.V(x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)).add(at), P = { hero: 1, baron: 1, nut: 1, bolt: 1 }, folk = [], B = (k, x, y, z) => { const b = A.banana('#ffd21f'); b.scale.setScalar(k); b.position.set(x, y, z); return b; };
        const ball = (r, c, x, y, z) => [new T.SphereGeometry(r, 20, 14).scale(1, 1.25, 1).translate(x, y, z), c], rope = (x, y, z) => [new T.CylinderGeometry(.025, .025, Math.hypot(x, y)).translate(0, Math.hypot(x, y) / 2, 0).rotateZ(-Math.atan2(x, y)).translate(0, 0, z), '#1c1230'];
        const THING = {
          banana: () => { const g = new T.Group(); g.add(B(1.5, 0, .3, 0)); return g; },
          pile: () => { const g = new T.Group(); for (let l = 0, n = 5; n; n--, l++) for (let i = 0; i < n; i++) for (let j = 0; j < (n > 2 ? 2 : 1); j++) { const b = B(.85, (i - (n - 1) / 2) * .72, .15 + l * .62, j * .7 - .3); b.rotation.y = (i * 7 + l * 3 + j) % 5 - 2; g.add(b); } return g; },
          gold: () => { const g = A.plinth(); const b = B(1.3, 0, 1.45, 0); g.add(b); return g; },
          statue: () => A.statue(), crate: () => { const g = new T.Group(), c = A.crate(), d = A.crate(); c.scale.setScalar(1.35); c.position.y = .75; d.position.set(.25, 2.05, 0); d.rotation.y = .5; g.add(c, d, B(.7, -1.2, .1, .7)); return g; },
          balloons: () => A.sculpt([ball(.62, '#ee2f78', -.75, 4.6, 0), ball(.62, '#4be1ff', .1, 5.2, -.1), ball(.62, '#ffcb1f', .85, 4.5, 0), rope(-.75, 4, 0), rope(.1, 4.5, 0), rope(.85, 3.9, 0)]),
          sign: () => A.sculpt([[new T.CylinderGeometry(.1, .1, 2.2).translate(0, 1.1, 0), '#8d7f99'], [new T.CylinderGeometry(.95, .95, .12, 28).rotateX(Math.PI / 2).translate(0, 2.7, 0), '#ee2f78'], [new T.CylinderGeometry(.74, .74, .16, 28).rotateX(Math.PI / 2).translate(0, 2.7, .01), '#fff6e6'],
            [new T.BoxGeometry(.85, .24, .1).translate(.02, 2.78, .1), '#3a2a55'], [new T.BoxGeometry(.24, .42, .1).translate(-.24, 2.55, .1), '#3a2a55'], [new T.BoxGeometry(1.6, .17, .08).rotateZ(-.8).translate(0, 2.7, .2), '#ee2f78']]),
          wall: () => A.sculpt([0, 1, 2, 3].flatMap(j => [0, 1, 2].map(i => [new T.BoxGeometry(.86, .62, .7).translate((i - 1) * .9 + (j % 2 ? .2 : -.2), .33 + j * .66, 0), ['#f5547f', '#ffb52e', '#e8457a'][(i + j * 2) % 3]]))),
        };
        who.forEach((w, i) => {
          const [name, mood = ''] = w.replace('*', '').split(':'), n = who.length, x = (place(who, i) - .5) * (n > 3 ? 9.5 : 8), make = P[name] ? () => A.monke(name) : THING[name];
          if (!make) return;
          const o = make(), balloon = name == 'baron' && who.some(q => q.includes('balloons'));
          o.position.copy(put(name == 'balloons' ? (place(who, i - 1) - .5) * 8 : x, balloon ? .9 : 0, n > 3 && i % 2 ? -1 : 0));
          if (name == 'balloons') o.position.y += .1;
          o.rotation.y = turn + (n == 1 ? .25 : P[name] ? -(x / 4) * .55 : -x * .05);
          if (name == 'baron') o.scale.setScalar(1.2);
          layer.add(o);
          if (P[name]) folk.push([o.userData, { shock: 'laugh', grin: 'flex', happy: 'clap', angry: 'point', sad: null }[mood], mood, balloon]);
        });
        G.scene.add(layer);
        await new Promise(f => setTimeout(f, 1800));
        for (const [u, em, mood, up] of folk) {
          for (let i = 0; i < 20; i++) u.act(1 / 30, {});
          if (em) u.anim.emote(em); else if (!mood) u.anim.emote('wave');
          for (let i = 0; i < 17; i++) u.act(1 / 30, { move: up || mood == 'shock' ? 'air' : 'ground', play: mood == 'sad' ? 'sad' : null });
          if (!up) for (let i = 0; i < 2; i++) u.act(1 / 60, { play: mood == 'sad' ? 'sad' : null });
        }
        const cam = G.cam.clone(), tile = id == 'tile', far = tile ? 10.5 : who.length > 3 ? 12 : 10.5; cam.fov = tile ? 30 : 42; cam.updateProjectionMatrix();
        const C = put(tile ? .6 : 0, tile ? 2.2 : 2.5, far), me = G.self();
        return new Promise(done => { let n = 0; const f = () => {
          for (const q of G.players.values()) q.p.y = -60;
          me.v.set(0, 0, 0); G.ui.cam = 0;
          if (n++ < 20) return requestAnimationFrame(f);
          for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
          cam.position.copy(C); const l = put(0, tile ? 1.5 : 2.75, 0); cam.lookAt(l); cam.updateMatrixWorld();
          G.gl.render(G.scene, cam);
          const png = G.gl.domElement.toDataURL('image/webp', .82); G.scene.remove(layer); done(png);
        }; f(); });
      }, [id, who, bg]);
      fs.writeFileSync(`${out}/${id}.webp`, Buffer.from(d.split(',')[1], 'base64'));
    }
  }
});
