// Hideout decorator: draws a piece into its card with a second small scene, one card per frame (queue in cards.ts).
import * as THREE from 'three';
import { V, G } from '../../core.ts';
import { make, free } from '../models.ts';
import { PI } from './shared.ts';
import { pictures } from './cards.ts';

// ---------- pictures of the pieces ----------
let studio = null,
  cam = null,
  target = null;
const pixels = new Uint8Array(128 * 128 * 4),
  box = new THREE.Box3(),
  mid = V(),
  dim = V(),
  clear = new THREE.Color();
// Draw one card picture.
export function snap(i) {
  if (!studio) {
    studio = new THREE.Scene();
    const sun = new THREE.DirectionalLight('#fff3dc', 2.6);
    sun.position.set(4, 8, 7);
    studio.add(new THREE.HemisphereLight('#e8ecff', '#8a6ad0', 1.7), sun);
    cam = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
    target = new THREE.WebGLRenderTarget(128, 128, { samples: 4 });
    target.texture.colorSpace = THREE.SRGBColorSpace;
  }
  const o = make(i, 0, 0),
    extra = [];
  // light on the floor would make the picture tiny
  o.traverse((c) => {
    if (/^(dot|halo|drop)/.test(c.name)) {
      extra.push(c);
    }
  });
  for (const c of extra) {
    c.removeFromParent();
  }
  studio.add(o);
  o.updateMatrixWorld(true);
  box.setFromObject(o);
  box.getCenter(mid);
  const far = (box.getSize(dim).length() / 2 / Math.sin((13 * PI) / 180)) * 0.92;
  cam.position.set(0.45, 0.38, 0.8).normalize().multiplyScalar(far).add(mid);
  cam.lookAt(mid);
  const gl = G.gl,
    was = gl.getRenderTarget(),
    alpha = gl.getClearAlpha();
  gl.getClearColor(clear);
  gl.setRenderTarget(target);
  gl.setClearColor(0, 0);
  gl.clear();
  gl.render(studio, cam);
  gl.readRenderTargetPixels(target, 0, 0, 128, 128, pixels);
  gl.setRenderTarget(was);
  gl.setClearColor(clear, alpha);
  const x = pictures.get(i).getContext('2d'),
    img = x.createImageData(128, 128);
  for (let y = 0; y < 128; y++) {
    img.data.set(pixels.subarray((127 - y) * 512, (128 - y) * 512), y * 512);
  }
  x.putImageData(img, 0, 0);
  studio.remove(o);
  free(o);
}
