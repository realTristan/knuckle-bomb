// node dev/view.js map mode out.png "x,y,z,tx,ty,tz[,fov]" ...   looks at a map without a browser: flat colours and a simple sun, no outlines, no shadows
(async () => {
  const [id, mode, out, ...views] = process.argv.slice(2),
    o = await require('./node.js')(),
    { G, THREE: T } = o,
    zlib = require('zlib'),
    fs = require('fs'),
    W = 640,
    H = 370;
  await G.maps.load(id);
  const m = o.build(id, mode);
  m.tick?.(3, 0, 0);
  m.root.updateMatrixWorld(true);
  const tris = [],
    v = (a, i, M) => new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(M),
    sun = new T.Vector3(0.45, 0.8, 0.4).normalize();
  const add = (a, b, c, r, g, bl, k) => tris.push([a, b, c, r, g, bl, k]);
  m.root.traverse((q) => {
    if (!q.isMesh || !q.geometry.attributes.position || q.isInstancedMesh || q.material === undefined) return;
    const P = q.geometry.attributes.position,
      C = q.geometry.attributes.color,
      ix = q.geometry.index?.array || [...Array(P.count).keys()];
    if (!C && !q.material.color?.isColor) return;
    if (!C && q.parent?.geometry?.attributes?.color) return;
    const c = q.material.color?.isColor ? q.material.color : new T.Color('#fff');
    for (let i = 0; i < ix.length; i += 3) {
      const a = v(P, ix[i], q.matrixWorld),
        b = v(P, ix[i + 1], q.matrixWorld),
        d = v(P, ix[i + 2], q.matrixWorld),
        n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(),
        k = 0.55 + 0.6 * Math.max(0, n.dot(sun)) + 0.12 * n.y;
      add(a, b, d, C ? C.getX(ix[i]) : c.r, C ? C.getY(ix[i]) : c.g, C ? C.getZ(ix[i]) : c.b, k);
    }
  });
  const F = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ],
    col = new T.Color(),
    at = new T.Vector3(),
    S = 46,
    cell = (x, y, z) =>
      x < -S || z < -S || y < 0 || x >= S || z >= S || y > 43 ? 0 : m.grid[x + S + 92 * (z + S + 92 * y)];
  for (let i = 0; i < m.n; i++) {
    const x = m.X[i],
      y = m.Y[i],
      z = m.Z[i];
    col.fromArray(m.C, i * 3);
    for (const [a, b, c] of F) {
      const n = cell(x + a, y + b, z + c);
      if (n && n != 65535 && !m.slope[n - 1] && !m.slope[i]) continue;
      const s = new T.Vector3(a, b, c),
        u = new T.Vector3(b || c ? 1 : 0, a ? 1 : 0, 0),
        w = s.clone().cross(u),
        p = new T.Vector3(x + 0.5, y + 0.5, z + 0.5).addScaledVector(s, 0.5),
        e = (i1, j1) => {
          const r = p
            .clone()
            .addScaledVector(u, i1 * 0.5)
            .addScaledVector(w, j1 * 0.5);
          if (m.slope[i] && r.y > y + 0.5) r.y = y + m.A[i] + (r.x - x - 0.5) * m.SX[i] + (r.z - z - 0.5) * m.SZ[i];
          return r;
        };
      const A = e(-1, -1),
        B = e(1, -1),
        C = e(1, 1),
        D = e(-1, 1),
        k = (0.55 + 0.6 * Math.max(0, s.dot(sun)) + 0.12 * b) * ((x + y + z) & 1 ? 1 : 0.95);
      add(A, B, C, col.r, col.g, col.b, k);
      add(A, C, D, col.r, col.g, col.b, k);
    }
  }
  const rows = Math.ceil(views.length / 2),
    buf = Buffer.alloc((W * 2 * 3 + 1) * H * rows),
    sky = (m.sky || ['#1596d6', '#ffd9b0']).slice(0, 2).map((c) => new T.Color(c)),
    to = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
  views.forEach((q, n) => {
    const [a, b, c, d, e, f, fov] = q.split(',').map(Number),
      cam = new T.PerspectiveCamera(fov || 70, W / H, 0.2, 500);
    cam.position.set(a, b, c);
    cam.lookAt(d, e, f);
    cam.updateMatrixWorld();
    const VP = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      Z = new Float32Array(W * H).fill(1e9),
      X = (n % 2) * W,
      Y = (n >> 1) * H;
    const px = (x, y, r, g, b) => {
      const o = (Y + y) * (W * 6 + 1) + 1 + (X + x) * 3;
      buf[o] = to(r);
      buf[o + 1] = to(g);
      buf[o + 2] = to(b);
    };
    const dir = new T.Vector3();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        dir
          .set(((x + 0.5) / W) * 2 - 1, 1 - ((y + 0.5) / H) * 2, 0.5)
          .unproject(cam)
          .sub(cam.position)
          .normalize();
        const s = m.sea === null ? -1e9 : m.sea || -0.78;
        if (dir.y < 0 && s > -1e8) {
          const t = (s - b) / dir.y,
            sh = Math.min(1, t / 260);
          px(x, y, 0.03 + sh * (sky[1].r - 0.03), 0.42 + sh * (sky[1].g - 0.42), 0.72 + sh * (sky[1].b - 0.72));
          Z[x + y * W] = t;
        } else {
          const k = Math.min(1, Math.abs(dir.y) * 2);
          px(
            x,
            y,
            sky[1].r + (sky[0].r - sky[1].r) * k,
            sky[1].g + (sky[0].g - sky[1].g) * k,
            sky[1].b + (sky[0].b - sky[1].b) * k,
          );
        }
      }
    const p4 = (t) => {
      const r = new T.Vector4(t.x, t.y, t.z, 1).applyMatrix4(VP);
      return r;
    };
    for (const t of tris) {
      let P = [p4(t[0]), p4(t[1]), p4(t[2])];
      const out = [];
      for (let i = 0; i < 3; i++) {
        const u = P[i],
          w = P[(i + 1) % 3],
          N = 0.15;
        if (u.w > N) out.push(u);
        if (u.w > N != w.w > N) {
          const k = (N - u.w) / (w.w - u.w);
          out.push(u.clone().lerp(w, k));
        }
      }
      for (let i = 1; i + 1 < out.length; i++) {
        const s = [out[0], out[i], out[i + 1]].map((r) => [
            ((r.x / r.w) * 0.5 + 0.5) * W,
            (0.5 - (r.y / r.w) * 0.5) * H,
            1 / r.w,
          ]),
          [A, B, C] = s,
          ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (Math.abs(ar) < 1e-6) continue;
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))),
          x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))),
          y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))),
          y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const qx = x + 0.5,
              qy = y + 0.5,
              w0 = ((B[0] - qx) * (C[1] - qy) - (B[1] - qy) * (C[0] - qx)) / ar,
              w1 = ((C[0] - qx) * (A[1] - qy) - (C[1] - qy) * (A[0] - qx)) / ar,
              w2 = 1 - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const z = 1 / (w0 * A[2] + w1 * B[2] + w2 * C[2]);
            if (z < Z[x + y * W]) {
              Z[x + y * W] = z;
              px(x, y, t[3] * t[6], t[4] * t[6], t[5] * t[6]);
            }
          }
      }
    }
  });
  const crc = (b) => {
      let c,
        r = -1;
      for (const x of b) {
        c = (r ^ x) & 255;
        for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
        r = (r >>> 8) ^ c;
      }
      return (r ^ -1) >>> 0;
    },
    part = (t, d) => {
      const b = Buffer.concat([Buffer.from(t), d]),
        l = Buffer.alloc(4),
        c = Buffer.alloc(4);
      l.writeUInt32BE(d.length);
      c.writeUInt32BE(crc(b));
      return Buffer.concat([l, b, c]);
    },
    h = Buffer.alloc(13);
  h.writeUInt32BE(W * 2);
  h.writeUInt32BE(H * rows, 4);
  h[8] = 8;
  h[9] = 2;
  fs.writeFileSync(
    out,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      part('IHDR', h),
      part('IDAT', zlib.deflateSync(buf)),
      part('IEND', Buffer.alloc(0)),
    ]),
  );
  console.log(tris.length + ' triangles, ' + out);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
