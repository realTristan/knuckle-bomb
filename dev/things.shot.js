// Pictures of sculpted things, drawn with the paint and the light of a map: front, three quarter, side, back, one row each
//   node dev/things.shot.js out.jpg shop_turret            everything of a group: shop_
//   several pieces in one picture, moved: shop_legs+shop_gun@0,1.2,0      another paint: shop_crate:#35c46a
//   zoom=2 closer, at the top     top=.5 from higher up     size=600 bigger pictures     with=monke  somebody beside it, for the size
const run = require('./run.js'),
  fs = require('fs'),
  [out, ...args] = process.argv.slice(2),
  R = require('path').join(__dirname, '..');
const opt = Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => a.split('=')));
const want = args
  .filter((a) => !a.includes('='))
  .flatMap((a) => {
    if (!/^[a-z0-9]+_$/.test(a)) return [a];
    return Object.keys(
      JSON.parse(fs.readFileSync(R + '/src/things/' + a.slice(0, -1) + '.data.js', 'utf8').replace(/^[^{]*|;\s*$/g, ''))
        .mesh,
    );
  });
const S = +opt.size || 440;
run(
  { w: 400, h: 300, url: '?skip=input,world,fx,audio,player,vehicles,weapons,monkes,bots,rules,chaos,ui,locker,net' },
  async (p, er) => {
    const urls = await p.evaluate(
      async ([want, S, zoom, top, mate]) => {
        const T = await import('three'),
          at = (s) => import(new URL('js/' + s, location.href)),
          B = await at('world/build.js'),
          { shape, need, groupOf } = await at('things.js');
        B.mats.decor || B.makeMaterials();
        const names = want.flatMap((w) => w.split('+').map((q) => q.split(/[@:]/)[0]));
        await need(names.map(groupOf));
        const made = want.map((w) => {
          const o = new T.Group();
          let tris = 0;
          for (const q of w.split('+')) {
            const [, name, tint, pos] = /^([^@:]+)(?::([^@]+))?(?:@(.+))?$/.exec(q),
              m = B.thing(name, tint);
            if (pos) {
              const [x, y, z, a] = pos.split(',').map(Number);
              m.position.set(x, y, z);
              m.rotation.y = a || 0;
            }
            tris += (shape(name).I?.length || 0) / 3;
            o.add(m);
          }
          return [w, o, tris];
        });
        const gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        gl.setSize(S * 2, S * 2, false);
        gl.shadowMap.enabled = true;
        const s = new T.Scene();
        s.background = new T.Color('#9fb4d8');
        s.add(new T.HemisphereLight('#dff3ff', '#c98a6a', 1.25));
        const l = new T.DirectionalLight('#fff0d0', 3),
          cam = new T.PerspectiveCamera(26, 1, 0.05, 500);
        l.castShadow = true;
        l.shadow.mapSize.set(1024, 1024);
        l.shadow.normalBias = 0.03;
        s.add(l, l.target);
        const floor = new T.Mesh(
          new T.CircleGeometry(40, 32).rotateX(-Math.PI / 2),
          new T.MeshLambertMaterial({ color: '#cbb9a8' }),
        );
        floor.receiveShadow = true;
        floor.position.y = -0.01;
        s.add(floor);
        const sheets = [];
        for (let i = 0; i < made.length; i += 6) {
          const part = made.slice(i, i + 6),
            sheet = document.createElement('canvas'),
            c = sheet.getContext('2d');
          sheet.width = S * 4;
          sheet.height = S * part.length;
          part.forEach(([name, o, tris], r) => {
            s.add(o);
            o.updateMatrixWorld(true);
            const b = new T.Box3().setFromObject(o),
              z = b.getSize(new T.Vector3()),
              m = b.getCenter(new T.Vector3()),
              R = z.length() / 2;
            if (zoom > 1) m.y = b.max.y - z.y / zoom / 2;
            let who = null;
            if (mate) {
              who = G.assets.body(0, 0);
              who.position.set(b.max.x + 1.3, 0, 0);
              s.add(who);
              m.x += 1;
              m.y = Math.max(m.y, 1.5);
            }
            floor.visible = b.min.y > -0.1;
            l.target.position.copy(m);
            l.position.copy(m).add(new T.Vector3(3, 6, 4).multiplyScalar(R));
            Object.assign(l.shadow.camera, {
              left: -R * 1.6,
              right: R * 1.6,
              top: R * 1.6,
              bottom: -R * 1.6,
              near: 0.01,
              far: R * 20,
            });
            l.shadow.camera.updateProjectionMatrix();
            const d = (Math.max(R, mate ? 2.4 : 0) / zoom / Math.sin(0.227)) * 1.02;
            [0, 0.7, 1.57, 3.14].forEach((a, j) => {
              cam.position.set(
                m.x + Math.sin(a) * d * Math.cos(top),
                m.y + d * Math.sin(top),
                m.z + Math.cos(a) * d * Math.cos(top),
              );
              cam.lookAt(m);
              gl.render(s, cam);
              c.drawImage(gl.domElement, j * S, r * S, S, S);
            });
            o.removeFromParent();
            who?.removeFromParent();
            c.fillStyle = '#1c1230';
            c.font = 'bold 18px sans-serif';
            c.fillText(
              `${name}   ${tris} triangles   ${[z.x, z.y, z.z].map((v) => v.toFixed(2)).join(' x ')} m`,
              10,
              r * S + 24,
            );
          });
          sheets.push(sheet.toDataURL('image/jpeg', 0.9));
        }
        return sheets;
      },
      [want, S, +opt.zoom || 1, +opt.top || 0.2, opt.with == 'monke'],
    );
    urls.forEach((u, i) => {
      const f = i ? out.replace(/(\.\w+)$/, '_' + (i + 1) + '$1') : out;
      fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
      console.log(f);
    });
    if (er.length)
      console.log(
        er
          .filter((e) => !/404/.test(e))
          .join('\n')
          .slice(0, 600),
      );
  },
);
