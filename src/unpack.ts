// Undo the packing done by tools/export.js. Every number is stored as the step from the one before it,
// bytes of one kind next to each other, which is what makes gzip work so well on it.
// b bytes, o where the mesh starts, a = {n vertices, t indices, l indices of the far version, s skinned}
export function unpack(b, o, a) {
  const { n, t, l = 0 } = a;
  const bytes = (out, comps, stride) => {
    for (let j = 0; j < comps; j++) {
      for (let i = 0, v = 0; i < n; i++) {
        out[i * stride + j] = v = (v + b[o++]) & 255;
      }
    }
  };
  const words = (k, put) => {
    const h = o + k;
    for (let i = 0; i < k; i++) {
      const z = b[o + i] | (b[h + i] << 8);
      put(i, (z >> 1) ^ -(z & 1));
    }
    o += k * 2;
  };
  const p = new Int16Array(n * 4);
  for (let j = 0, v; j < 3; j++) {
    v = 0;
    words(n, (i, d) => {
      p[i * 4 + j] = v = ((v + d) << 16) >> 16;
    });
  }
  const N = new Int8Array(n * 4),
    c = new Uint8Array(n * 4).fill(255),
    m = new Uint8Array(n * 4);
  bytes(N, 3, 4);
  bytes(c, 3, 4);
  bytes(m, 4, 4);
  let si = null,
    sw = null;
  if (a.s) {
    bytes((si = new Uint8Array(n * 4)), 4, 4);
    bytes((sw = new Uint8Array(n * 4)), 4, 4);
  }
  // vertices are numbered in the order they first turn up, so most entries say "the next new one"
  const i = new Uint16Array(t),
    far = new Uint16Array(l);
  let top = 0,
    v = 0;
  for (let k = 0, h = o + t; k < t; k++) {
    const z = b[o + k] | (b[h + k] << 8);
    i[k] = top - z;
    if (!z) {
      top++;
    }
  }
  o += t * 2;
  words(l, (k, d) => {
    far[k] = v += d;
  });
  return { p, N, c, m, si, sw, i, far, end: o };
}
