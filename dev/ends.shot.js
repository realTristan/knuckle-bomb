// Pictures of the ways to go: node dev/ends.shot.js out.png Lava Samurai 47    (none: every skin, in a few files out.0.png ...)
// A row for each skin: seven moments of its show. The picture after that is the monke back again, which has to be whole
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...list] = process.argv.slice(2),
  ROWS = 8;
run({ url: '?mode=match&map=city&skip=bots,ui,chaos', w: 300, h: 300 }, async (p, errors) => {
  const skins = await p.evaluate(async (list) => {
    const { ALL } = await import('/js/skins/index.js');
    return list.length ? list.map((n) => +n || ALL.findIndex((s) => s.name == n)) : ALL.map((_, i) => i).slice(1);
  }, list);
  for (let n = 0; n * ROWS < skins.length; n++) {
    const d = await p.evaluate(
      async (list) => {
        const { endOf } = await import('/js/skins/ends.js'),
          { GEARS } = await import('/js/skins/index.js'),
          mods = {},
          W = 300,
          H = 300,
          c = document.createElement('canvas'),
          x = c.getContext('2d'),
          m = G.self(),
          yaw = Math.PI + 0.45,
          T = [0.12, 0.35, 0.6, 0.85, 1.05, 1.25, 1.5],
          bad = [];
        for (const k of ['world', 'fx', 'player', 'weapons', 'monkes', 'rules'])
          mods[k] = await import('/js/' + k + '.js');
        c.width = W * (T.length + 1);
        c.height = H * list.length;
        for (const g of GEARS) {
          const k = Object.keys(g.mesh)[0];
          for (let i = 0; i < 200 && !G.assets.has(k); i++) {
            G.assets.want(k);
            await new Promise((r) => setTimeout(r, 40));
          }
        }
        const X = 6,
          Z = 10,
          q = G.players.get('q') || {
            ...m,
            id: 'q',
            name: '',
            bot: true,
            p: G.V(),
            v: G.V(),
            st: {},
            ammo: {},
            look: { char: 1, fit: 0, skin: 0 },
            alive: true,
          };
        if (!G.players.has('q')) {
          G.players.set('q', q);
          G.local('join', { id: 'q' });
        }
        const stay = () => {
          m.p.set(X, 0, Z);
          m.v.set(0, 0, 0);
          m.yaw = 0;
          m.pitch = -0.05;
          m.hp = 100;
          q.v.set(0, 0, 0);
          if (q.alive) {
            q.p.set(X, 0, Z - 6.5);
            q.yaw = yaw;
          }
          G.input.fire = false;
        };
        const step = (sec) => {
          for (let t = 0; t < sec - 1e-6; t += 1 / 60) {
            G.freeze = 1e9;
            G.dt = G.raw = 1 / 60;
            G.time += 1 / 60;
            stay();
            for (const k in mods) mods[k].update?.(G, 1 / 60);
          }
        };
        const plainly = (o) => {
          const u = o.u,
            b = o.body;
          return [
            u.eM.value.x,
            u.eM.value.y,
            o.g.rotation.x,
            o.g.rotation.z,
            b.visible ? 0 : 1,
            b.mesh.visible ? 0 : 1,
            o.end ? 1 : 0,
            b.children.length,
          ]
            .map((v) => +v.toFixed(3))
            .join();
        };
        let was = '';
        list.forEach((skin, row) => {
          m.w = 'rifle';
          m.look = { ...m.look, skins: { ...m.look.skins, rifle: skin } };
          q.look = { ...q.look, char: row % 4 };
          q.w = 'pistol';
          let col = 0,
            t = 0;
          const shot = () => {
            const v = G.cam.children.find((o) => o.name == 'viewmodel');
            if (v) v.visible = false;
            G.cam.fov = 52;
            G.cam.updateProjectionMatrix();
            G.cam.position.set(X + 1.5, 2.9, Z + 0.5);
            G.cam.lookAt(X + 0.4, 1.9, Z - 6.5);
            G.cam.updateMatrixWorld();
            G.gl.render(G.scene, G.cam);
            x.drawImage(G.gl.domElement, col++ * W, row * H, W, H);
            if (v) v.visible = true;
          };
          G.local('spawn', { id: 'q', p: [X, 0, Z - 6.5], yaw: yaw });
          step(1);
          was = plainly(G.monkes.get('q'));
          G.local('die', {
            id: 'q',
            by: G.me,
            w: 'rifle',
            head: false,
            p: [X, 0, Z - 6.5],
            dir: [0.3, 0, -0.9],
            f: 10,
          });
          if (!G.monkes.get('q').end) bad.push(skin + ' has no show');
          for (const at of T) {
            step(at - t);
            t = at;
            shot();
          }
          // every other one is cut short, like a new round would
          if (row % 2) step(0.5);
          G.local('spawn', { id: 'q', p: [X, 0, Z - 6.5], yaw: yaw });
          step(0.9);
          shot();
          if (plainly(G.monkes.get('q')) != was)
            bad.push(`${skin} ${endOf(skin)} is not whole: ${was} / ${plainly(G.monkes.get('q'))}`);
          x.fillStyle = '#1c1230';
          x.font = '20px sans-serif';
          x.fillText(skin + ' ' + endOf(skin), 8, row * H + 24);
        });
        return { url: c.toDataURL('image/png'), bad, programs: G.gl.info.programs.length };
      },
      skins.slice(n * ROWS, n * ROWS + ROWS),
    );
    errors.push(...d.bad);
    console.log('shader programs', d.programs);
    fs.writeFileSync(
      skins.length > ROWS ? out.replace(/\.png$/, `.${n}.png`) : out,
      Buffer.from(d.url.split(',')[1], 'base64'),
    );
  }
});
