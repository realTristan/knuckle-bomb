// A picture of every plan of every map, from two sides, everything else of blocks taken away: is it a thing or just cubes?
// node dev/blocks.shot.js folder [map | map:plan,plan ...]     folder/<map>_<n>.jpg, 12 plans to a sheet
// A plan that is spread out (more than 24 m) is shot piece by piece: each lot of blocks that touch, alike ones once (x3).
// Zombies maps are shot in the mode zombie (all areas), each plan once. Goes with dev/check.models.js and dev/plain/blocks.txt
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...want] = process.argv.slice(2);
const ZOMBIES = ['stop', 'subway'],
  ALL = 'stop subway city sea island space snow temple forest train volcano sky mall park kitchen studio ship mansion';
run({ w: 960, h: 540, url: '?skip=audio' }, async (p) => {
  await p.evaluate(() => {
    G.save.data.set.quality = 'high';
    G.save.data.set.sky = 'day';
    G.save.data.set.kind = '';
  });
  for (const q of want.length ? want : ALL.split(' ')) {
    const [id, names] = q.split(':');
    const sheets = await p.evaluate(
      async ([id, names, mode]) => {
        if (G.mode != 'menu') G.leave();
        await G.maps.go(mode, id);
        // the shapes over the blocks must be here, or the picture shows bare cubes
        await (await import('/js/things.js')).need('blocks', 'mapthings');
        await new Promise((f) => setTimeout(f, 3500));
        G.freeze = 1e9;
        const m = G.world.map,
          only = names && names.split(','),
          cam = G.cam.clone(),
          list = m.builds.filter((b) => !only || only.includes(b.name)),
          COLS = 4,
          ROWS = 6,
          W = 400,
          H = 225,
          sheets = [];
        const signs = m.signs.filter((s) => s.obj);
        for (const o of G.scene.children) if (o.renderOrder == 12) o.visible = false;
        const view = G.cam.getObjectByName('viewmodel');
        if (view) view.visible = false;
        // what is looked at: a whole plan, or one piece of a spread out one
        const box = (ids) => {
            const lo = [999, 999, 999],
              hi = [-999, -999, -999];
            for (const i of ids)
              [m.X[i], m.Y[i], m.Z[i]].forEach((v, a) => {
                lo[a] = Math.min(lo[a], v);
                hi[a] = Math.max(hi[a], v + 1);
              });
            return { lo, hi, size: hi.map((v, a) => v - lo[a]) };
          },
          pieces = (ids) => {
            const left = new Map(ids.map((i) => [m.X[i] + ',' + m.Y[i] + ',' + m.Z[i], i])),
              got = [];
            for (const [k, first] of left) {
              left.delete(k);
              const part = [first];
              for (let n = 0; n < part.length; n++) {
                const i = part[n];
                for (let a = 0; a < 6; a++) {
                  const q = [m.X[i], m.Y[i], m.Z[i]];
                  q[a >> 1] += a & 1 ? 1 : -1;
                  const j = left.get(q.join());
                  if (j === undefined) continue;
                  left.delete(q.join());
                  part.push(j);
                }
              }
              got.push(part);
            }
            return got;
          },
          items = list.flatMap((b) => {
            const ids = [...Array(b.e - b.s).keys()].map((i) => i + b.s),
              all = box(ids);
            if (all.size[0] <= 24 && all.size[2] <= 24) return [{ b, ...all, n: ids.length, label: b.name }];
            const alike = new Map();
            for (const part of pieces(ids)) {
              const q = box(part),
                k = [...q.size].sort().join() + part.length;
              (alike.get(k) || alike.set(k, { b, ...q, n: part.length, times: 0 }).get(k)).times++;
            }
            return [...alike.values()].map((q, i) => ({ ...q, label: `${b.name} #${i} x${q.times} at ${q.lo}` }));
          });
        let c, x;
        for (let n = 0; n < items.length; n++) {
          const it = items[n],
            b = it.b,
            [x0, y0, z0] = it.lo,
            [x1, y1, z1] = it.hi,
            cell = (n * 2) % (COLS * ROWS);
          if (!cell) {
            if (c) sheets.push(c.toDataURL('image/jpeg', 0.86));
            c = document.createElement('canvas');
            c.width = COLS * W;
            c.height = ROWS * H;
            x = c.getContext('2d');
          }
          for (const o of m.builds) o.mesh.visible = o === b;
          for (const s of signs) s.obj.visible = s.hold.some((i) => i >= b.s && i < b.e);
          const mid = G.V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
            r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1,
            dist = r * 1.85;
          [0, 1].forEach((side) => {
            const az = 0.6 + side * Math.PI,
              el = 0.36;
            cam.fov = 58;
            cam.aspect = W / H;
            cam.near = Math.max(0.3, dist - r * 1.15);
            cam.far = 600;
            cam.updateProjectionMatrix();
            cam.position.set(
              mid.x + Math.sin(az) * Math.cos(el) * dist,
              mid.y + Math.sin(el) * dist,
              mid.z + Math.cos(az) * Math.cos(el) * dist,
            );
            cam.lookAt(mid);
            cam.updateMatrixWorld();
            const fog = G.scene.fog;
            G.scene.fog = null;
            G.gl.setViewport(0, 0, 960, 540);
            G.gl.render(G.scene, cam);
            G.scene.fog = fog;
            const at = cell + side,
              px = (at % COLS) * W,
              py = Math.floor(at / COLS) * H;
            x.filter = 'brightness(1.25)';
            x.drawImage(G.gl.domElement, px, py, W, H);
            x.filter = 'none';
          });
          const px = (cell % COLS) * W,
            py = Math.floor(cell / COLS) * H;
          x.fillStyle = '#000';
          x.fillRect(px, py, 2, H);
          x.fillRect(px, py, W * 2, 2);
          x.font = 'bold 17px sans-serif';
          x.fillStyle = '#000c';
          const label = `${id} | ${it.label}  ${it.n} blocks  ${it.size.join('x')}`;
          x.fillRect(px + 3, py + 3, x.measureText(label).width + 8, 22);
          x.fillStyle = '#fff';
          x.fillText(label, px + 7, py + 20);
        }
        if (c) sheets.push(c.toDataURL('image/jpeg', 0.86));
        return sheets;
      },
      [id, names || '', ZOMBIES.includes(id) ? 'zombie' : 'match'],
    );
    sheets.forEach((s, i) => fs.writeFileSync(`${out}/${id}_${i}.jpg`, Buffer.from(s.split(',')[1], 'base64')));
    console.log(id, sheets.length);
  }
});
