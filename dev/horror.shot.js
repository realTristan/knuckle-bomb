// Pictures of Horror: node dev/horror.shot.js outdir [forest city ...]   with everything on the screen, 960x540
// For each map: who is the monster, a runner, the monster right before me, a flash, hiding, as a ghost, as the monster
const run = require('./run.js'),
  path = require('path'),
  setup = require('./horror.page.js'),
  [out, ...list] = process.argv.slice(2);
run({ url: '?mode=match&map=city', w: 960, h: 540 }, async (page) => {
  await page.evaluate(setup);
  for (const map of list.length ? list : ['forest', 'city']) {
    // later: how far the head and the fright have got when the picture is taken
    const shot = async (name, f, later = 1) => {
      await page.evaluate(
        `(async () => { await (${f})('${map}'); G.gl.render(G.scene, G.cam); G.horror?.after(G.gl, ${later}); })()`,
      );
      await page.screenshot({ path: path.join(out, `${map}.${name}.png`) });
    };
    await shot('reveal', async (map) => {
      await T.begin(map);
      T.be('runner', false);
      T.step(1);
      G.horror.after(G.gl, 0);
      for (let i = 0; i < 200 && !G.assets.has('beast_head'); i++) await new Promise((r) => setTimeout(r, 40));
    });
    await shot('runner', () => {
      T.step(4.6);
    });
    await shot(
      'fright1',
      async () => {
        (await import('/js/horror/fright.js')).play();
        T.step(T.DT);
      },
      0.25,
    );
    await shot('fright2', () => {}, 0.35);
    await shot('fright3', () => {}, 0.4);
    await page.evaluate(() => {
      G.horror.after(G.gl, 1);
      T.step(T.DT);
    });
    await shot('near', () => {
      const D = G.horror.s,
        me = G.self(),
        m = G.players.get(D.monster),
        s = D.spots[me.id];
      G.player.teleport(G.V(...s.p), s.yaw);
      T.step(1, () => {
        m.p.set(me.p.x - Math.sin(me.yaw) * 6, me.p.y, me.p.z - Math.cos(me.yaw) * 6);
        m.v.set(0, 0, 0);
        m.yaw = me.yaw + Math.PI;
        D.safe.me = G.time + 9;
      });
    });
    await shot('flash', () => {
      G.horror.s.bag.me.bat = 1;
      G.horror.s.used = {};
      T.key({ fire: true });
      T.step(0.07);
      T.key();
    });
    await shot('hidden', () => {
      const h = G.world.map.hides?.[0];
      if (h) G.player.teleport(h.p.clone(), 0);
      T.step(1.5, () => {
        G.horror.s.safe.me = G.time + 9;
      });
    });
    await shot('ghost', () => {
      G.horror.s.hits.me = 1;
      const p = G.self().p;
      G.send('hhit', { id: G.me, left: 0, p: [p.x, p.y, p.z], d: [0, 0, 1] });
      T.step(3);
    });
    await shot('monster', async (map) => {
      await T.begin(map);
      const D = T.be('monster'),
        me = G.self(),
        q = G.horror.runners()[0];
      T.step(0.8, () => {
        q.p.set(me.p.x - Math.sin(me.yaw) * 7, me.p.y, me.p.z - Math.cos(me.yaw) * 7);
        D.blind = -9;
        me.stun = 0;
      });
    });
  }
  await page.evaluate(() => {
    G.leave();
    G.setScreen('horror');
  });
  await page.screenshot({ path: path.join(out, 'screen.png') });
});
