// Horror, the look: one drawing for many of the same thing, so that forty bats or lamps cost one draw call.
// Every frame: put() for each one to show, then done(). What is not put is not shown.
import * as THREE from 'three';
import type { Many, Glows } from '../../types/horror.ts';
import { L, K, M, C, B, MOSTGLOW } from './shared.ts';
import { inkMat } from '../../toon.ts';

// one drawing for many of the same. With an outline when there is one
export function many(g, mat, n, line?) {
  const make = (geo, m) => {
    const o = new THREE.InstancedMesh(geo, m, n) as Many;
    o.frustumCulled = false;
    o.count = 0;
    L.root.add(o);
    return o;
  };
  const o = make(g.geo || g, mat);
  // it has a colour from the start, so the material is never built a second time
  if (mat.blending == THREE.AdditiveBlending) {
    o.setColorAt(0, K.set('#fff'));
  }
  if (line) {
    o.ink = make(g.ink, line.isMaterial ? line : inkMat(line));
    o.ink.instanceMatrix = o.instanceMatrix;
  }
  o.put = (p, q, s, c) => {
    if (o.count >= n) {
      return;
    }
    o.setMatrixAt(o.count, M.compose(p, q, C.setScalar(1).multiply(typeof s != 'number' ? s : B.setScalar(s))));
    if (c) {
      o.setColorAt(o.count, c);
    }
    o.count++;
  };
  o.done = () => {
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) {
      o.instanceColor.needsUpdate = true;
    }
    o.visible = o.count > 0;
    if (o.ink) {
      o.ink.count = o.count;
      o.ink.visible = o.visible;
    }
  };
  return o;
}
// soft round lights that always face the camera, all in one drawing
export function makeGlows() {
  const g = new THREE.BufferGeometry(),
    b = (k) => {
      const a = new THREE.BufferAttribute(new Float32Array(MOSTGLOW * k), k);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
  g.setAttribute('position', b(3));
  g.setAttribute('color', b(3));
  g.setAttribute('aS', b(1));
  const o: Glows = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uH: { value: 500 } },
      vertexShader:
        'attribute vec3 color;attribute float aS;uniform float uH;varying vec3 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(aS*uH/max(.1,-m.z),1.,420.);vC=color;}',
      fragmentShader:
        'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,2.6)*.75+step(d,.24)*.35;gl_FragColor=vec4(vC*a,1.);\n#include <colorspace_fragment>\n}',
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = 5;
  let n = 0;
  o.put = (p, c, size, k = 1) => {
    if (n >= MOSTGLOW || k <= 0.01) {
      return;
    }
    g.attributes.position.setXYZ(n, p.x, p.y, p.z);
    g.attributes.color.setXYZ(n, c.r * k, c.g * k, c.b * k);
    g.attributes.aS.setX(n++, size);
  };
  o.done = () => {
    o.material.uniforms.uH.value = L.G.gl.domElement.height / Math.tan((L.G.cam.fov * Math.PI) / 360) / 2;
    g.setDrawRange(0, n);
    o.visible = n > 0;
    n = 0;
    for (const k in g.attributes) {
      g.attributes[k].needsUpdate = true;
    }
  };
  L.root.add(o);
  return o;
}
