// The colours of the sky: the map's own day (day), and moods that fade in over it (lava, nuke, moon, ice, and the
// weather through G.world.wx). stepMood runs every frame from world.update. Looks only, except that setFloor raises the
// lava floor of the chaos event, which hurts elsewhere.

import * as THREE from 'three';
import { G, lerp } from '../core.ts';
import { TIME } from '../toon.ts';
import { U } from './build.ts';
import { M, world } from '../world.ts';
import { st } from './state.ts';

// ------------------------------------------------------------------ floor and sky moods

// top of the sky, horizon, sun, and how strong the sun is
export const tint = (l) => l.map((c, i) => (i < 3 ? new THREE.Color(c) : c));
export const MOODS = {
  lava: tint(['#4a1550', '#ff8a5c', '#ffb070', 2.3]),
  nuke: tint(['#5b1f6e', '#ff9a4d', '#ffc080', 2.6]),
  moon: tint(['#3a2a8c', '#9fd8ff', '#e8f0ff', 2.7]),
  ice: tint(['#2f7fd0', '#dff4ff', '#f2fbff', 3]),
};
export const DAY = ['#1596d6', '#ffd9b0', '#fff0d0', 3],
  HEMI = ['#dff3ff', '#c98a6a', 1.35];
/** Lava floor of the chaos event on or off. */
export function setFloor(k) {
  st.floor = k == 'lava' ? 'lava' : null;
  world.floor = st.floor;
  st.warn = 0;
  if (st.floor) {
    st.lavaY = -0.3;
    G.audio?.play?.('flame', { own: true, vol: 0.8, pitch: 0.5 });
  }
}
/** Each frame: fades sky and sun towards the mood that rules. */
export function stepMood(raw) {
  let k;
  if (st.mood != 'day') {
    k = st.mood;
  } else if (st.floor == 'lava' || st.warn > 0) {
    k = 'lava';
  } else if (st.icy) {
    k = 'ice';
  } else {
    k = 'day';
  }
  const T = MOODS[k] || (k == 'day' && world.wx) || M.day,
    a = 1 - Math.exp(-raw * (st.warn > 0 ? 0.6 : 2));

  if (st.warn > 0) {
    st.warn -= raw;
  }
  U.top.value.lerp(T[0], a);
  U.low.value.lerp(T[1], a);
  st.env.sun.color.lerp(T[2], a);
  st.env.sun.intensity = lerp(st.env.sun.intensity, T[3], a);
  G.scene.fog?.color.copy(U.low.value);
  U.ice.value = lerp(U.ice.value, st.icy ? 1 : 0, a);
  if (!st.icy && U.ice.value < 0.01) {
    U.ice.value = 0;
  }
  U.hot.value = lerp(U.hot.value, st.floor == 'lava' ? 1 : 0, a);
  st.lavaY = st.floor == 'lava' ? Math.min(0.25, st.lavaY + raw * 0.4) : Math.max(-0.3, st.lavaY - raw * 0.4);
  st.env.lava.visible = st.lavaY > 0;
  st.env.lava.position.y = st.lavaY + (st.lavaY >= 0.25 ? Math.sin(TIME.value * 1.3) * 0.03 : 0);
  st.env.sea.visible = M.sea !== null && !M.deep && !(M.sea > 0 && st.lavaY > 0.2);
  if (M.sea > 0) {
    st.env.sea.position.y = M.sea + Math.sin(TIME.value * 0.9) * 0.06;
  }
  world.lavaY = st.lavaY;
}

// ------------------------------------------------------------------ module

// the light the map was made with
export function day() {
  const s = M.day,
    h = M.hemi || HEMI;
  U.top.value.copy(s[0]);
  U.low.value.copy(s[1]);
  st.env.sun.color.copy(s[2]);
  st.env.sun.intensity = s[3];
  st.env.hemi.color.set(h[0]);
  st.env.hemi.groundColor.set(h[1]);
  st.env.hemi.intensity = h[2];
}
