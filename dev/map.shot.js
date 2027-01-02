<<<<<<< HEAD
// The pictures of the maps: node dev/map.shot.js folder [map ...]   <id>.webp from above, <id>.eye.webp from the ground. The better one goes to art/maps
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...want] = process.argv.slice(2);
=======
// The pictures of the maps: node dev/map.shot.js folder [map ...]   <id>.webp from above (the one dev/pictures.js takes), <id>.b.webp from the other side, <id>.eye.webp from the ground
const run = require('./run.js'), fs = require('fs'), [out, ...want] = process.argv.slice(2);
>>>>>>> claude/pics
// maps whose picture needs its own spot: [from, to, angle] for each of the three shots, and how much to brighten it
const SPOTS = {
  // inside, from the upper floor over the atrium: a roof says nothing about a mall
  mall: {
    views: [
      [[-13, 10.6, 9], [3, 1, -4], 82],
      [[13, 2.4, 12], [-5, 5, -6], 80],
      [[0, 11, 13], [0, 0, -5], 84],
    ],
  },
  // under the lid of the station, looking across the great hall
  subway: {
    light: 1.55,
    views: [
      [[-27, 10.4, 37], [3, 1.5, -8], 68],
      [[30, 10.4, 35], [-5, 2, -9], 68],
      [[-22, 4, 14], [4, 3, -12], 72],
    ],
  },
  ship: {
    light: 1.6,
    views: [
      [[-14, 25, 40], [-3, 11, 0], 54],
      [[35, 22, 30], [-6, 12, -2], 52],
      [[27, 14, 7], [-12, 12, -2], 68],
    ],
  },
  mansion: {
    light: 1.55,
    views: [
      [[17, 13, 29], [-2, 9, -8], 62],
      [[-20, 12, 28], [1, 9, -8], 62],
      [[5, 3, 25], [-1, 9, -6], 72],
    ],
  },
  volcano: {
    light: 1.3,
    views: [
      [[17, 20, 30], [-2, 6, -4], 54],
      [[-30, 22, 14], [2, 6, -2], 54],
      [[3, 7, 27], [-1, 8, -2], 72],
    ],
  },
};
run({ w: 960, h: 600, url: '?skip=audio' }, async (p) => {
  await p.evaluate(() => {
    G.save.data.set.quality = 'high';
    G.save.data.set.sky = 'day';
    G.save.data.set.mode = 'match';
    G.save.data.set.kind = '';
  });
  for (const id of want) {
    const l = await p.evaluate(
      async ([id, own]) => {
        if (G.mode != 'menu') G.leave();
        await G.maps.go('match', id);
        await new Promise((f) => setTimeout(f, 3000));
        const W = G.world,
          cam = G.cam.clone(),
          c = document.createElement('canvas'),
          got = [],
          me = G.self();
        c.width = 480;
        c.height = 300;
        const top = [],
          eye = [];
        for (let a = 0.6; a < 6.8; a += 0.785) {
          const d = G.V(Math.sin(a), 0, Math.cos(a));
          top.push([G.V(d.x * W.bounds.x * 0.95, 25, d.z * W.bounds.z * 0.95), G.V(0, 3, 0)]);
        }
<<<<<<< HEAD
        let best = null;
        for (let x = -W.bounds.x + 5; x < W.bounds.x - 5; x += 5)
          for (let z = -W.bounds.z + 5; z < W.bounds.z - 5; z += 5) {
            const y = W.ground(x, z, 5);
            if (!isFinite(y) || y < -2) continue;
            for (let a = 0; a < 6.2; a += 0.628) {
              let n = 0;
              const o = G.V(x, y + 4, z);
              for (let u = -0.5; u <= 0.5; u += 0.2) {
                const h = W.ray(o, G.V(Math.sin(a + u), 0.02, Math.cos(a + u)), 60);
                n += h ? (h.t < 7 ? -30 : Math.min(h.t, 34)) : 8;
              }
              if (!best || n > best.n) best = { n, o, a };
            }
          }
        if (best) eye.push([best.o, best.o.clone().add(G.V(Math.sin(best.a), -0.05, Math.cos(best.a)))]);
        const shoot = ([at, to], fov) =>
          new Promise((done) => {
            let n = 0;
            const f = () => {
              if (n++ < 6) return requestAnimationFrame(f);
              for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
              cam.fov = fov;
              cam.aspect = 1.6;
              cam.updateProjectionMatrix();
              cam.position.copy(at);
              cam.lookAt(to);
              cam.updateMatrixWorld();
              const fog = G.scene.fog;
              G.scene.fog = null;
              G.gl.render(G.scene, cam);
              G.scene.fog = fog;
              const x = c.getContext('2d');
              x.filter = own?.light ? `brightness(${own.light}) saturate(1.1)` : 'none';
              x.drawImage(G.gl.domElement, 0, 0, 480, 300);
              done(c.toDataURL('image/webp', 0.8));
            };
            f();
          });
        if (own) {
          const got = [];
          for (const [at, to, fov] of own.views) got.push(await shoot([G.V(...at), G.V(...to)], fov));
          return got;
        }
        return [await shoot(top[0], 52), await shoot(top[3], 52), eye.length ? await shoot(eye[0], 68) : null];
      },
      [id, SPOTS[id] || null],
    );
    ['', '.b', '.eye'].forEach(
      (s, i) => l[i] && fs.writeFileSync(`${out}/${id}${s}.webp`, Buffer.from(l[i].split(',')[1], 'base64')),
    );
=======
      }
      if (best) eye.push([best.o, best.o.clone().add(G.V(Math.sin(best.a), -.05, Math.cos(best.a)))]);
      const shoot = ([at, to], fov) => new Promise(done => { let n = 0; const f = () => {
        if (n++ < 6) return requestAnimationFrame(f);
        for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
        // nobody so close that they fill the picture
        for (const q of G.players.values()) { const m = G.monkes.get(q.id); if (m && q.p.distanceTo(at) < 22) m.g.visible = false; }
        cam.fov = fov; cam.aspect = 1.6; cam.updateProjectionMatrix(); cam.position.copy(at); cam.lookAt(to); cam.updateMatrixWorld();
        const fog = G.scene.fog; G.scene.fog = null; G.gl.render(G.scene, cam); G.scene.fog = fog;
        const x = c.getContext('2d'); x.filter = own?.light ? `brightness(${own.light}) saturate(1.1)` : 'none'; x.drawImage(G.gl.domElement, 0, 0, 480, 300); done(c.toDataURL('image/webp', .8));
      }; f(); });
      if (own) { const got = []; for (const [at, to, fov] of own.views) got.push(await shoot([G.V(...at), G.V(...to)], fov)); return got; }
      return [await shoot(top[0], 52), await shoot(top[3], 52), eye.length ? await shoot(eye[0], 68) : null];
    }, [id, SPOTS[id] || null]);
    ['', '.b', '.eye'].forEach((s, i) => l[i] && fs.writeFileSync(`${out}/${id}${s}.webp`, Buffer.from(l[i].split(',')[1], 'base64')));
>>>>>>> claude/pics
  }
});
