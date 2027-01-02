// Small painted meshes: a list of [geometry, colour, x, y, z] becomes one cel shaded geometry and a smooth one for the
// ink outline. Used all over (weather, monkes, variants, adventure), so it is exported through src/rules.ts.
// Careful: it disposes the geometries you give it.

import * as THREE from 'three';

// ---------- small painted meshes ----------
// parts: [geometry, colour, x, y, z]. Gives one cel shaded geometry and a smooth one for the ink outline.
export function paint(parts) {
  const pos = [],
    nor = [],
    col = [],
    c = new THREE.Color();
  for (const [g0, colour, x = 0, y = 0, z = 0] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    c.set(colour);
    const a = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z);
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    if (g !== g0) {
      g.dispose();
    }
    g0.dispose();
  }
  const make = (normals) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4));
    return g;
  };
  // corners share one averaged normal, so the outline has no gaps
  const sum = new Map(),
    smooth = [],
    key = (i) => [0, 1, 2].map((k) => Math.round(pos[i + k] * 200)).join();
  for (let i = 0; i < pos.length; i += 3) {
    const s = sum.get(key(i)) || [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      s[k] += nor[i + k];
    }
    sum.set(key(i), s);
  }
  for (let i = 0; i < pos.length; i += 3) {
    const s = sum.get(key(i)),
      l = Math.hypot(...s) || 1;
    smooth.push(s[0] / l, s[1] / l, s[2] / l);
  }
  return { geo: make(nor), ink: make(smooth) };
}
