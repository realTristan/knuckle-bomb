// Draws the canvas with filter and frame into a new picture and hands it to the browser to save.

import { FILTERS, RAD } from './tables.ts';
import { G } from './ctx.ts';
import { filter, framed } from './scene.ts';
import { PH } from './state.ts';

// ---------- saving ----------
const matrix = (k, v) => {
  if (k == 'hue-rotate') {
    const c = Math.cos(v * RAD),
      s = Math.sin(v * RAD);
    return [
      0.213 + c * 0.787 - s * 0.213,
      0.715 - c * 0.715 - s * 0.715,
      0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143,
      0.715 + c * 0.285 + s * 0.14,
      0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787,
      0.715 - c * 0.715 + s * 0.715,
      0.072 + c * 0.928 + s * 0.072,
    ];
  }
  if (k == 'sepia') {
    const a = 1 - v;
    return [
      0.393 + 0.607 * a,
      0.769 - 0.769 * a,
      0.189 - 0.189 * a,
      0.349 - 0.349 * a,
      0.686 + 0.314 * a,
      0.168 - 0.168 * a,
      0.272 - 0.272 * a,
      0.534 - 0.534 * a,
      0.131 + 0.869 * a,
    ];
  }
  const a = k == 'grayscale' ? 1 - v : v;
  return [
    0.213 + 0.787 * a,
    0.715 - 0.715 * a,
    0.072 - 0.072 * a,
    0.213 - 0.213 * a,
    0.715 + 0.285 * a,
    0.072 - 0.072 * a,
    0.213 - 0.213 * a,
    0.715 - 0.715 * a,
    0.072 + 0.928 * a,
  ];
};
// not every browser can filter a canvas, so the pixels are worked out here
function apply(c, w, h, ops) {
  if (!ops.length) {
    return;
  }
  const img = c.getImageData(0, 0, w, h),
    d = img.data;
  for (const [k, v] of ops) {
    if (k == 'contrast' || k == 'brightness') {
      const add = k == 'contrast' ? 127.5 * (1 - v) : 0;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * v + add;
        d[i + 1] = d[i + 1] * v + add;
        d[i + 2] = d[i + 2] * v + add;
      }
    } else {
      const m = matrix(k, v);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2];
        d[i] = m[0] * r + m[1] * g + m[2] * b;
        d[i + 1] = m[3] * r + m[4] * g + m[5] * b;
        d[i + 2] = m[6] * r + m[7] * g + m[8] * b;
      }
    }
  }
  c.putImageData(img, 0, 0);
}
function drawFrame(c, w, h) {
  const u = Math.min(w, h) / 100;
  c.lineJoin = 'round';
  c.strokeStyle = '#fff6e6';
  c.lineWidth = u * 5;
  c.strokeRect(0, 0, w, h);
  c.strokeStyle = '#1c1230';
  c.lineWidth = u * 0.9;
  c.strokeRect(u * 2.5, u * 2.5, w - u * 5, h - u * 5);
  c.save();
  c.translate(w - u * 6, h - u * 7);
  c.rotate(-0.06);
  c.font = `${u * 6.5}px Bungee, Impact, sans-serif`;
  c.textAlign = 'right';
  c.textBaseline = 'alphabetic';
  c.lineWidth = u * 2.2;
  c.strokeText('MONKE MADNESS', 0, 0);
  c.fillStyle = '#ffcb1f';
  c.fillText('MONKE MADNESS', 0, 0);
  c.restore();
}
export function save() {
  const gl = G.gl,
    src = gl.domElement;
  // the picture is only there to be read right after it was drawn
  gl.render(G.scene, G.cam);
  G.horror?.after?.(gl, 0);
  const out = document.createElement('canvas'),
    w = (out.width = src.width),
    h = (out.height = src.height);
  const c = out.getContext('2d', { willReadFrequently: true });
  c.drawImage(src, 0, 0);
  apply(c, w, h, FILTERS[filter][1]);
  if (framed) {
    drawFrame(c, w, h);
  }
  PH.box.classList.remove('ph-flash');
  void PH.box.offsetWidth;
  PH.box.classList.add('ph-flash');
  out.toBlob((b) => {
    if (!b) {
      return G.ui?.toast?.('Could not save');
    }
    const a = document.createElement('a'),
      d = new Date();
    a.href = URL.createObjectURL(b);
    a.download = `monke-madness-${d.toISOString().slice(0, 10)}-${d.getTime() % 100000}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }, 'image/png');
}
