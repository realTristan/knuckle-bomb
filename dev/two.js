// node dev/two.js [match|zombie|duo] [picture.png]   two real players in one room over ?net=local, no relay: both see each
// other, a hitch, a giant, the lobby and a second game; in Zombies the same wave, shots of the guest, a late joiner and a
// host who leaves. Prints what each side sees next to each other: read it, they have to agree.
const run = require('./run.js'),
  what = process.argv[2] || 'match',
  OUT = process.argv[3];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wait = async (n, p, f, a, t = 40000) => {
  const ok = await p.waitForFunction(f, a, { timeout: t, polling: 200 }).then(
    () => true,
    () => false,
  );
  if (!ok) (console.log('FAIL waited for: ' + n), (process.exitCode = 1));
  return ok;
};
run({ url: '?net=local&skip=audio', w: 480, h: 270 }, async (A, er, { context, base }) => {
  const tab = async (n) => {
    const p = await context.newPage();
    p.on('pageerror', (e) => er.push(n + ' ' + e.message));
    p.on(
      'console',
      (m) => m.type() == 'error' && !/fonts|ERR_/.test(m.text()) && er.push(n + ' ' + m.text().slice(0, 300)),
    );
    await p.goto(base + '?net=local&skip=audio');
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 60000 });
    return p;
  };
  const B = await tab('B');
  const ev = (p, f, a) => p.evaluate(f, a);
  await ev(
    A,
    (w) => {
      if (w != 'zombie' && w != 'match') G.save.data.set.kind = w;
      G.net.host(false, w == 'zombie' ? 'zombie' : 'match');
    },
    what,
  );
  await wait('code', A, () => G.net.code);
  const code = await ev(A, () => G.net.code);
  await ev(B, (c) => G.net.join(c), code);
  await wait('both in the room', A, () => G.net.room?.people.length == 2);
  await sleep(500);
  await ev(A, () => G.net.start());
  await wait('guest plays', B, () => G.online && G.mode != 'menu' && G.phase == 'play' && G.self()?.alive, null, 60000);
  const ids = [await ev(A, () => G.me), await ev(B, () => G.me)];
  const see = (id) => {
    const p = G.players.get(id),
      m = G.monkes.get(id);
    return JSON.stringify({ here: !!p, alive: p?.alive, seen: !!m?.g.visible, dying: +(m?.dying || 0).toFixed(1) });
  };
  if (what == 'zombie') {
    const z = () => {
      const l = G.zombies.list.filter((z) => z.alive);
      let d = 0;
      G.scene.traverse((o) => {
        if (o.isInstancedMesh && o.visible && /^zombie|^stand/.test(o.name || '')) d += o.count;
      });
      return JSON.stringify({ wave: G.zombies.s.wave, ph: G.zombies.s.phase, n: l.length, hp: G.self()?.hp | 0 });
    };
    await ev(A, () => {
      G.send('zbreak', { n: 3, until: G.time + 3 });
    });
    await wait('zombies on guest', B, () => G.zombies.list.filter((z) => z.alive).length > 3);
    await sleep(1500);
    console.log('host', await ev(A, z), 'guest', await ev(B, z));
    await ev(B, () => {
      const p = G.self(),
        q = G.zombies.list.filter((z) => z.alive).sort((a, b) => a.p.distanceTo(p.p) - b.p.distanceTo(p.p))[0];
      p.p.copy(q.p);
      p.p.x += 7;
      p.p.y += 0.2;
      p.yaw = Math.atan2(p.p.x - q.p.x, p.p.z - q.p.z);
      p.pitch = 0;
    });
    await sleep(1200);
    if (OUT) await B.screenshot({ path: OUT });
    const before = await ev(A, () => G.zombies.list.filter((z) => z.alive).length + G.zombies.s.left * 0);
    console.log(
      'guest shoots',
      await ev(B, async () => {
        let k = 0;
        const h0 = new Map(G.zombies.list.map((z) => [z.id ?? z.n, z.hp]));
        for (let i = 0; i < 50; i++) {
          const p = G.self(),
            q = G.zombies.list.filter((z) => z.alive).sort((a, b) => a.p.distanceTo(p.p) - b.p.distanceTo(p.p))[0];
          if (!q) break;
          const d = q.p
            .clone()
            .setY(q.p.y + 1.3)
            .sub(p.p.clone().setY(p.p.y + 1.4))
            .normalize();
          p.yaw = Math.atan2(-d.x, -d.z);
          p.pitch = Math.asin(d.y);
          G.weapons.fire(p, d);
          await new Promise((r) => setTimeout(r, 70));
        }
        return (
          'hurt or gone: ' +
          [...h0].filter(([n, h]) => {
            const z = G.zombies.list.find((z) => (z.id ?? z.n) == n);
            return !z || z.hp < h;
          }).length
        );
      }),
    );
    console.log('host', await ev(A, z), 'guest', await ev(B, z));
    await ev(B, () => location.reload());
    const C = await tab('C');
    await ev(C, (c) => G.net.join(c), code);
    await wait('late joiner in', C, () => G.online && G.mode == 'zombie' && G.time > 1);
    await wait(
      'late joiner has wave and zombies',
      C,
      () => G.zombies.s.wave >= 3 && G.zombies.list.some((z) => z.alive),
      null,
      20000,
    );
    console.log('late', await ev(C, z));
    await ev(A, () => G.net.leave());
    await sleep(3500);
    console.log('host left: late is host', await ev(C, () => G.isHost), await ev(C, z));
  } else {
    await sleep(1500);
    console.log('guest sees host', await ev(B, see, ids[0]), 'host sees guest', await ev(A, see, ids[1]));
    const busy = ev(B, () => {
      const t = performance.now();
      while (performance.now() - t < 5000);
    });
    await sleep(200);
    if (what == 'match') {
      await ev(A, () => {
        const p = G.self();
        p.safe = 0;
        G.rules.hit(p, 999, { w: 'fall' });
      });
      await busy;
      await sleep(5000);
      console.log('after a hitch', await ev(B, see, ids[0]));
      await ev(A, () => {
        const p = G.self();
        p.safe = G.time + 60;
        G.weapons.give(p, 'giant');
        p.w = p.power = 'giant';
        G.weapons.fire(p, new p.p.constructor(0, 0, 1));
      });
      await sleep(2500);
      const g = (id) => {
        const p = G.players.get(id),
          m = G.monkes.get(id);
        return JSON.stringify({
          scale: +p.scale.toFixed(1),
          mesh: +(m?.g.scale.x || 0).toFixed(1),
          seen: !!m?.g.visible,
        });
      };
      console.log('giant: on host', await ev(A, g, ids[0]), 'on guest', await ev(B, g, ids[0]));
      await ev(A, () => G.net.toLobby());
      await wait('guest back in lobby', B, () => !!G.net.room);
      await sleep(500);
      await ev(A, () => G.net.start());
      await wait('second game', B, () => G.online && G.mode == 'match' && G.time > 1 && G.self()?.alive);
      await sleep(2000);
      console.log('second game', await ev(B, see, ids[0]), await ev(A, see, ids[1]));
    } else {
      await busy;
      await sleep(1500);
      console.log(
        await ev(B, () =>
          JSON.stringify({ kind: G.variants?.id, n: G.players.size, s: G.variant?.s && Object.keys(G.variant.s) }),
        ),
      );
    }
    if (OUT) await B.screenshot({ path: OUT });
  }
});
