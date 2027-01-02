// The loops of weather and places (G.audio.bed): the rain is painted here (audio/rain.ts), the others are recordings, fetched
// when first asked for. Who made them: LICENSES.md. Every one plays under the music: LOOP_GAIN.

import { RAIN_SECONDS, paintRain } from './rain.ts';
import { st } from './state.ts';

// ---------- loops
// Seconds that come round without a seam. A recording has half a second before and one after them, as a browser may cut the
// ends of an mp3
export const TAPES = { rain: RAIN_SECONDS, wind: 12, sand: 10, night: 24, sea: 40, lava: 24 },
  TAPE_AT = 0.5;
// how loud each one plays, so that all of them stay under the music (about 8 dB, the sea with its breakers a little less)
export const LOOP_GAIN = { rain: 0.12, wind: 0.36, sand: 0.23, night: 0.15, sea: 0.12, lava: 0.25 };
// recordings that hiss are closed from above
export const LOOP_TOP = { lava: 3000 };
const asked = new Set();
// a little at a time, so no frame stands still
function rain(X) {
  const work = paintRain(X.ctx.sampleRate);
  const step = () => {
    const until = performance.now() + 12;
    let r = work.next();
    while (!r.done && performance.now() < until) {
      r = work.next();
    }
    if (!r.done) {
      setTimeout(step);
      return;
    }
    const [l, right] = r.value,
      b = X.ctx.createBuffer(2, l.length, X.ctx.sampleRate);
    b.copyToChannel(l, 0);
    b.copyToChannel(right, 1);
    X.beds.set('rain', b);
  };
  step();
}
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
    if (k == 'rain') {
      rain(st.X);
    } else {
      load(k);
    }
  }
  return st.X.beds.get(k);
}
