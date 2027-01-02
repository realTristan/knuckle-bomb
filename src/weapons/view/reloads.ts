// The reload moves by name (LOOKS[w].load), each a function of k = 0 to 1 that moves the gun (o) and the left hand (lh).
// Packs can name one of these or bring a function of their own.
import { o, bump, ease, PI, lh, a, sin, abs } from './offsets.ts';
import { clamp } from '../../core.ts';

// reload moves. k runs 0 to 1
export const LOAD = {
  dip(k) {
    o.y -= 0.34 * bump(k);
    o.rx += 0.7 * bump(k);
  },
  flip(k) {
    o.y -= 0.12 * bump(k);
    o.rx -= ease(clamp((k - 0.15) / 0.6, 0, 1)) * PI * 2;
    lh.y -= 0.5 * bump(k, 0.05, 0.85);
  },
  spin(k) {
    const b = bump(k);
    o.rx -= 0.5 * b;
    o.rz += 0.25 * b;
    o.y -= 0.06 * b;
    a.spin += 0.5 * b;
    lh.y -= 0.55 * bump(k, 0.1, 0.6);
    lh.y += 0.1 * bump(k, 0.6, 0.9);
  },
  feed(k) {
    const b = bump(k);
    o.rz -= 0.55 * b;
    o.rx -= 0.28 * b;
    o.y -= 0.05 * b;
    lh.y -= 0.7 * bump(k, 0.05, 0.55);
    lh.z -= 0.5 * bump(k, 0.5, 0.9);
  },
  bolt(k) {
    o.rz += 0.4 * bump(k);
    o.y -= 0.16 * bump(k);
    lh.y -= 0.5 * bump(k, 0.1, 0.65);
  },
  shake(k) {
    const b = bump(k);
    o.y += 0.05 * b + sin(k * PI * 10) * 0.085 * b;
    o.rz += 0.5 * b;
    o.rx -= 0.35 * b;
  },
  pump(k) {
    const b = bump(k),
      q = abs(sin(k * PI * 4)) * b;
    o.rx -= 0.25 * b;
    lh.z += 0.2 * q;
    o.y += 0.03 * q;
  },
  // a pair: up, once around the finger, and back
  twirl(k) {
    const q = ease(clamp((k - 0.15) / 0.6, 0, 1));
    o.y -= 0.1 * bump(k);
    o.z += 0.06 * bump(k);
    o.rx -= q * PI * 4;
    o.rz += 0.2 * bump(k);
  },
  slap(k) {
    const b = bump(k);
    o.rz += 0.35 * b;
    o.y -= 0.05 * b;
    lh.x -= 0.25 * abs(sin(k * PI * 3)) * b;
    lh.y += 0.3 * b;
    o.x += 0.02 * sin(k * PI * 6) * b;
  },
  dunk(k) {
    o.rx += 0.95 * bump(k, 0, 0.7);
    o.y -= 0.3 * bump(k, 0, 0.7);
    o.rx -= 0.5 * bump(k, 0.6, 1);
    o.y += sin(k * 50) * 0.02 * bump(k, 0.6, 1);
  },
};
