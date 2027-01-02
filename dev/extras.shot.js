// The moving pictures of the dances and jetpack trails on the cards: node dev/extras.shot.js folder   then move them to art/ex, or: node dev/pictures.js cards
// A strip of 24 frames of the real monke, 128 pixels each, that loops without a jump
const run = require('./run.js'),
  fs = require('fs'),
  [out] = process.argv.slice(2);
// only the ones named, if any: node dev/extras.shot.js folder trail11 trail12
const only = process.argv.slice(3);
run({ w: 500, h: 400, url: '?skip=audio' }, async (p) => {
  const l = await p.evaluate(async (only) => {
    const T = await import('three'),
      { makeAnim } = await import('/js/anim.js'),
      { makeTrails, everyOf } = await import('/js/extras/trails.js'),
      { LISTS, danceKey } = await import('/js/extras/list.js');
    const things = await import('/js/things.js'),
      build = await import('/js/world/build.js');
    await things.need('pres', 'won');
    if (!build.mats.decor) build.makeMaterials();
    const N = 24,
      S = 128,
      gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }),
      got = {},
      random = Math.random;
    gl.setSize(S * 2, S * 2, false);
    gl.outputColorSpace = G.gl.outputColorSpace;
    gl.toneMapping = G.gl.toneMapping;
    gl.toneMappingExposure = G.gl.toneMappingExposure;
    const seed = (n) => {
      let s = n;
      Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    };
    const hold = new T.Group(),
      scene = new T.Scene(),
      sun = new T.DirectionalLight('#fff3dc', 2.9);
    sun.position.set(-3, 6, 7);
    scene.add(new T.HemisphereLight('#e8ecff', '#7a5ad0', 1.5), sun);
    const cam = new T.PerspectiveCamera(26, 1, 0.1, 60),
      strip = document.createElement('canvas'),
      c = strip.getContext('2d');
    strip.width = S * N;
    strip.height = S;
    const shot = (i) => {
      gl.render(scene, cam);
      c.drawImage(gl.domElement, i * S, 0, S, S);
    };
    const body = () => {
      const b = G.assets.body(0, 0);
      b.traverse((m) => {
        m.castShadow = false;
      });
      hold.add(b);
      scene.add(hold);
      const a = makeAnim(b);
      a.update(0.016, { play: 'rest' });
      return [b, a];
    };
    for (let i = 0; i < LISTS.dance.length; i++) {
      if (only.length && !only.includes('dance' + i)) continue;
      seed(7);
      c.clearRect(0, 0, strip.width, S);
      const [b, a] = body(),
        beat = 0.5,
        len = 4 * beat,
        sub = 4,
        dt = len / N / sub,
        s = { play: 'rest', fx: 'dance', beat: 0, dance: danceKey(i) || 'floss' };
      hold.position.set(0, 0, 0);
      hold.rotation.set(0, 0.25, 0);
      cam.position.set(0, 2.2, 8.9);
      cam.lookAt(0, 1.72, 0);
      let t = 0;
      const go = () => {
        t += dt;
        s.beat = (t / beat) % 1;
        a.update(dt, s);
      };
      for (let k = 0; k < N * sub * 2; k++) go();
      for (let k = 0; k < N; k++) {
        shot(k);
        for (let q = 0; q < sub; q++) go();
      }
      scene.remove(b);
      b.dispose();
      got['dance' + i] = strip.toDataURL('image/webp', 0.82);
    }
    for (let i = 0; i < LISTS.trail.length; i++) {
      if (only.length && !only.includes('trail' + i)) continue;
      c.clearRect(0, 0, strip.width, S);
      const [b, a] = body(),
        trails = makeTrails(scene),
        len = 1.6,
        sub = 6,
        dt = len / N / sub,
        every = len / (Math.ceil(len / (i ? everyOf(i) : 0.05) / 6) * 6),
        puffs = [];
      const hot = new T.MeshBasicMaterial({ color: '#ffb01f' }),
        ball = new T.SphereGeometry(0.42, 12, 9);
      cam.position.set(0, 2.6, 12.6);
      cam.lookAt(0, 1.9, 0);
      let t = 0,
        due = 0;
      const go = (k) => {
        if (k == 0) {
          seed(11);
          due = 0;
        }
        t += dt;
        const y = 1.1 + Math.sin((t / len) * 6.283) * 0.15;
        hold.position.set(1.15, y, 0);
        hold.rotation.set(0, 0.55, -0.2);
        if ((due -= dt) <= 1e-6) {
          due += every;
          if (i)
            trails.emit(
              i,
              0.2,
              y + 1,
              0.5,
              i == 11 ? -5 : i > 6 ? -6 : i == 2 || i == 4 || i == 3 || i == 5 ? -9 : -8,
              0,
              i == 10 || i == 12 ? -2.1 : i == 11 ? 0.9 : i > 6 ? 0.35 : 1.2,
              i > 6 ? 1.4 : 1.8,
            );
          else {
            const m = new T.Mesh(ball, hot);
            m.position.set(0.3 + Math.random() * 0.2, y + 0.9, 0.2);
            m.userData.v = new T.Vector3(-4 - Math.random(), -2.6 + Math.random(), 0);
            scene.add(m);
            puffs.push({ m, t: 0 });
          }
        }
        for (const q of puffs) {
          q.t += dt;
          q.m.position.addScaledVector(q.m.userData.v, dt);
          q.m.scale.setScalar(Math.max(0.001, 1 - q.t / 0.6));
        }
        trails.update(dt);
        a.update(dt, { move: 'air', vy: 2, jet: true, play: null });
      };
      for (let r = 0; r < 3; r++) for (let k = 0; k < N * sub; k++) go(k);
      for (let k = 0; k < N; k++) {
        for (let q = 0; q < sub; q++) go(k * sub + q);
        shot(k);
      }
      for (const q of puffs) scene.remove(q.m);
      for (const o of [...scene.children]) if (o.isInstancedMesh) scene.remove(o);
      scene.remove(b);
      b.dispose();
      got['trail' + i] = strip.toDataURL('image/webp', 0.82);
    }
    Math.random = random;
    return got;
  }, only);
  for (const k in l) fs.writeFileSync(`${out}/${k}.webp`, Buffer.from(l[k].split(',')[1], 'base64'));
});
