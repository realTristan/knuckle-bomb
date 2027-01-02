// Pictures of monkes: node dev/crew.shot.js out.png 6:12 4:0 0:22      monke:outfit, places in CHARS and FITS of src/core.ts
// Nothing named: every monke, then every outfit and fur on one monke after the other. more= and a number moves the patterns on
// A row for each: front, back, running, galloping, dancing, driving, swimming, aiming, and the arms you see yourself
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...args] = process.argv.slice(2);
const list = args.filter((a) => a.includes(':')).map((a) => a.split(':').map(Number)),
  more = +(args.find((a) => a.startsWith('more=')) || 'more=0').slice(5);
run({ url: '?mode=match&map=city&skip=bots,ui,chaos', w: 400, h: 300 }, async (p) => {
  const d = await p.evaluate(
    async ([list, more]) => {
      const T = await import('three'),
        { FITS, CHARS } = await import('/js/core.js'),
        { makeAnim } = await import('/js/anim.js'),
        A = G.assets,
        W = 200,
        H = 220,
        N = 9;
      if (!list.length) list = [...CHARS.map((_, i) => [i, 0]), ...FITS.map((_, i) => [i % CHARS.length, i]).slice(1)];
      G.freeze = 1e9;
      const scene = new T.Scene(),
        cam = new T.PerspectiveCamera(30, W / H, 0.1, 60),
        c = document.createElement('canvas'),
        x = c.getContext('2d'),
        l = new T.DirectionalLight('#fff3dc', 2.9);
      scene.background = new T.Color('#97aed6');
      l.position.set(5, 9, 8);
      scene.add(new T.HemisphereLight('#e8ecff', '#7a5ad0', 1.5), l);
      const r = new T.WebGLRenderer({ antialias: true });
      r.setSize(W, H, false);
      c.width = W * N;
      c.height = H * list.length;
      const time = A.BODY.userData.u.uT,
        ahead = (s) => G.V(0, 0, s),
        POSE = [
          [0.3, { play: 'rest' }],
          [2.7, { play: 'rest' }],
          [1.1, { v: ahead(7) }],
          [1, { v: ahead(13), gun: 'shotgun' }],
          [0.4, { fx: 'dance', dance: 'penguin' }],
          [0.8, { move: 'ride' }],
          [1.1, { move: 'swim', v: ahead(6) }],
          [0.3, { gun: 'minigun' }],
        ];
      const shot = (o, col, row) => {
        time.value = 2 + col * 0.7 + more;
        scene.add(o);
        for (let i = 0; i < 2; i++) r.render(scene, cam);
        x.drawImage(r.domElement, col * W, row * H, W, H);
        scene.remove(o);
      };
      for (const [row, [char, fit]] of list.entries()) {
        const arms = ['L', 'R'].map((s) => A.arm(s, char, fit)),
          first = new T.Group();
        for (let i = 0; i < 200 && (!A.picture(`fit:${fit}:${char}`) || !A.has(arms[0].mesh.kit.k)); i++)
          await new Promise((f) => setTimeout(f, 40));
        await new Promise((f) => setTimeout(f, 200));
        cam.position.set(0, 2.1, 9);
        cam.lookAt(0, 1.8, 0);
        for (const [col, [yaw, s]] of POSE.entries()) {
          const g = new T.Group(),
            b = A.body(char, fit),
            a = makeAnim(b);
          g.add(b);
          g.rotation.y = yaw;
          if (s.gun) a.hold.add(A.gun(s.gun, 0, null));
          for (let i = 0; i < 48 + more * 30; i++) a.update(1 / 30, { yaw: Math.PI, move: 'ground', ...s });
          shot(g, col, row);
          b.dispose();
        }
        cam.position.set(0, 0, 0);
        cam.lookAt(0, 0, -1);
        arms.forEach((a, i) => {
          a.position.set(i ? 0.55 : -0.55, -0.5, -1.5);
          a.rotation.set(-0.35, Math.PI + (i ? 0.2 : -0.2), 0);
          a.scale.setScalar(0.5);
          first.add(a);
        });
        shot(first, N - 1, row);
      }
      return c.toDataURL('image/png');
    },
    [list, more],
  );
  fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'));
});
