// The recorded loops of weather and places (G.audio.bed): fetched when first asked for. Who made them: LICENSES.md.

import { st } from './state.ts';

// ---------- loops
// The weather and the places are recordings (who made them: LICENSES.md). Seconds that come round without a seam, and one
// more after them, as a browser may cut the ends of an mp3
export const TAPES = { rain: 24, wind: 12, sand: 10, night: 24, sea: 40, lava: 24 },
  TAPE_AT = 0.5;
const asked = new Set();
async function load(k) {
  try {
    const r = await fetch(new URL(`js/audio/tapes/${k}.mp3`, document.baseURI));
    if (!r.ok) {
      throw Error('http ' + r.status);
    }
    st.X.beds.set(k, await st.X.ctx.decodeAudioData(await r.arrayBuffer()));
  } catch {
    // no network: weather without a sound, and another try a little later
    setTimeout(() => asked.delete(k), 5000);
  }
}
// the loop of that name, once it is there
export function loopOf(k) {
  if (TAPES[k] && !asked.has(k)) {
    asked.add(k);
    load(k);
  }
  return st.X.beds.get(k);
}
