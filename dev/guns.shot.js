// Pictures of weapons in the game: node dev/guns.shot.js out.png lemon pistol
// A row for each: ready, firing, reloading, looked at, then in somebody's hands from two sides
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...list] = process.argv.slice(2);
run({ url: '?mode=match&map=city&skip=bots,ui,chaos', w: 420, h: 280 }, async (p) => {
  const d = await p.evaluate(async (list) => {
    const { MORE } = await import('/js/guns/index.js'),
      mods = {},
      W = 420,
      H = 280,
      c = document.createElement('canvas'),
      x = c.getContext('2d'),
      m = G.self();
    for (const n of ['world', 'fx', 'player', 'weapons', 'monkes', 'rules']) mods[n] = await import('/js/' + n + '.js');
    list = list.length ? list : Object.keys(MORE);
    G.freeze = 1e9;
    c.width = W * 6;
    c.height = H * list.length;
    const step = (sec, each) => {
      for (let t = 0; t < sec; t += 1 / 60) {
        G.freeze = 1e9;
        G.dt = G.raw = 1 / 60;
        G.time += 1 / 60;
        each?.(t);
        for (const n in mods) mods[n].update?.(G, 1 / 60);
      }
    };
    const X = 6,
      Z = 10,
      q = {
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
    G.players.set('q', q);
    G.local('join', { id: 'q' });
    let col = 0,
      row = 0;
    const shot = () => {
      G.gl.render(G.scene, G.cam);
      x.drawImage(G.gl.domElement, col++ * W, row * H, W, H);
    };
    for (const w of list) {
      for (let i = 0; i < 100 && !G.assets.has(w); i++) {
        G.assets.want(w);
        await new Promise((r) => setTimeout(r, 40));
      }
      const D = G.weapons.defs[w],
        stay = () => {
          m.p.set(X, 0, Z);
          m.v.set(0, 0, 0);
          m.yaw = 0;
          m.pitch = -0.05;
          m.hp = q.hp = 100;
          m.power = D.power ? w : null;
          q.w = w;
          q.p.set(24, 0, 24);
          q.v.set(0, 0, 0);
          G.input.fire = false;
        };
      col = 0;
      G.player.teleport(G.V(X, 0, Z), 0);
      m.load = [w];
      m.w = w;
      m.ammo = {};
      G.weapons.view.draw();
      step(0.9, stay);
      shot();
      step(D.charge ? D.charge.full + 0.2 : D.spin ? 0.7 : 0.03, () => {
        stay();
        G.input.fire = true;
      });
      step(D.charge || D.melee ? 0.08 : 1 / 60, stay);
      shot();
      step(1, stay);
      if (D.clip) {
        m.ammo[w] = 0;
        G.weapons.reload(m);
        step(D.rel * 0.45, stay);
      }
      shot();
      step(2, stay);
      Object.assign(G.weapons.view.state, { inspect: 0.4, idle: 9 });
      step(0.1, stay);
      shot();
      for (const a of [0.8, -0.8]) {
        step(0.5, () => {
          stay();
          q.p.set(X + Math.sin(a) * 4.5, 0, Z - Math.cos(a) * 4.5);
          q.yaw = a > 0 ? 2 : -2;
          q.pitch = 0.05;
          m.yaw = -a;
          m.pitch = -0.16;
        });
        const v = G.cam.children.find((c) => c.name == 'viewmodel');
        v.visible = false;
        G.cam.fov = 48;
        G.cam.updateProjectionMatrix();
        shot();
        v.visible = true;
      }
      row++;
    }
    return c.toDataURL('image/png');
  }, list);
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'));
});
