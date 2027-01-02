// Runs in the page for test.horror.js and horror.shot.js. Stops the real loop and gives T: step, key, begin, be
module.exports = async () => {
  const names = [
    'world',
    'fx',
    'audio',
    'player',
    'vehicles',
    'weapons',
    'monkes',
    'bots',
    'rules',
    'chaos',
    'horror',
    'ui',
    'powerups',
  ];
  const mods = {},
    I = G.input,
    KEYS = ['jump', 'slide', 'fire', 'alt', 'fling', 'use', 'power', 'reload', 'emote'];
  for (const n of names) mods[n] = await import('/js/' + n + '.js');
  const T = (window.T = {
    errs: new Set(),
    out: [],
    DT: 1 / 60,
    ok(name, good, info = '') {
      T.out.push((good ? 'pass  ' : 'FAIL  ') + name + (info === '' ? '' : '  (' + info + ')'));
    },
    key(o) {
      for (const k of ['fwd', 'strafe', 'lookX', 'lookY']) I[k] = 0;
      for (const k of KEYS) I[k] = I[k + 'Hit'] = false;
      I.jet = false;
      Object.assign(I, o);
    },
    step(sec, each, without = []) {
      for (let t = 0; t < sec - 1e-6; t += T.DT) {
        G.freeze = 1e9;
        G.dt = G.raw = T.DT;
        if (G.phase == 'play') G.time += T.DT;
        each?.(t);
        for (const n of names)
          if (!without.includes(n))
            try {
              mods[n].update?.(G, T.DT);
            } catch (e) {
              T.errs.add(n + ': ' + e.message);
            }
        for (const k of KEYS) I[k + 'Hit'] = false;
      }
    },
    async begin(map = 'forest', mode = 'horror') {
      await G.maps.load(map);
      G.assets.want('chainsaw');
      for (let i = 0; i < 200 && !G.assets.has('chainsaw'); i++) await new Promise((r) => setTimeout(r, 40));
      T.key();
      G.start(mode, { map });
      G.freeze = 1e9;
      return G.self();
    },
    // new rounds until I have this part: monster or runner. Then to the start of the hunt
    be(role, hunt = true) {
      T.step(0.5);
      const D = G.horror.s;
      for (let i = 0; i < 300 && G.horror.role(G.me) != role; i++) {
        Object.assign(D, { n: 1, of: 9, phase: 'end', win: 'left', endT: 0 });
        T.step(0.05);
      }
      if (hunt) T.step(5.1);
      return D;
    },
  });
  G.freeze = 1e9;
};
