// The kit (X): what a kind gets in start(X) to talk to the room, score, find places and make noise.
// X.send is host to everybody (itself too), X.ask is anybody to the host (names listed in the kind's asks).
// A new helper every kind needs goes here, not into one kind.
import * as THREE from 'three';
import { arr } from '../../core.ts';
import { G, facts, score, TEAMC, TEAMN, wantData } from './state.ts';
import { teamOf, foe, people } from './teams.ts';
import { spot, tower, centre, side, rng, place } from './places.ts';

// how a sound is heard: like my own without a place, at a point, or from where somebody stands
function heardAt(p) {
  if (!p) {
    return { own: 1 };
  }
  if (p.isVector3) {
    return { p };
  }
  return p.id == G.me ? { own: 1 } : { p: p.p || p };
}

// ---------- the kit ----------
const words = (d) => Object.fromEntries(Object.entries(d).filter((e) => e[1] !== undefined));
// A new X for the match that starts
export function kit(k) {
  const f = facts(k),
    layer = new THREE.Group();
  G.scene.add(layer);
  return {
    G,
    layer,
    score,
    TEAMC,
    TEAMN,
    id: k,
    sides: !!f.teams,
    facts: f,
    data: wantData,
    get host() {
      return G.isHost;
    },
    // the same number on every page of the room, and another one each match
    seed: G.variants.seed,
    // host to everybody, itself included
    send(name, d = {}) {
      if (G.isHost) {
        G.send('vx', { w: name, d: words(d) });
      }
    },
    // anybody to the host. Names that may be asked stand in asks: [] of the kind
    ask(name, d = {}) {
      const m = { w: name, d: words(d) };
      if (G.isHost) {
        G.local('vq', m);
      } else {
        G.net?.to?.(G.net.hostId, 'vq', m);
      }
    },
    add(i, n, p = null, why = 'splat') {
      G.rules.addScore(i, n, why, p);
    },
    team: teamOf,
    foe,
    people,
    spot,
    tower,
    centre,
    side,
    rng,
    place,
    get teams() {
      const l = people();
      return [0, 1].map((t) => l.filter((p) => teamOf(p) == t));
    },
    point(t, n = 1) {
      if (G.isHost && G.phase == 'play') {
        G.send('vpoint', { t: t ? 1 : 0, n: Math.min(9999, Math.max(0, score[t ? 1 : 0] + n)) });
      }
    },
    say(title, sub = '') {
      G.ui?.banner?.(title, sub);
    },
    sound(name, p) {
      G.audio?.play?.(name, heardAt(p));
    },
    // puts somebody I run somewhere, alive and well
    put(p, at, yaw = p.yaw) {
      if (!G.mine(p)) {
        return;
      }
      p.alive = false;
      G.send('spawn', { id: p.id, p: arr(at), yaw: +(+yaw || 0).toFixed(3) });
    },
  };
}
