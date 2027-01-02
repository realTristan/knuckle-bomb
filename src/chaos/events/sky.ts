// Events: the nuke at the end of a match, banana rain and meteors. See rules.ts for what an event is.
// Careful: bananas are collected through the host (score with why 'banana'), a.taken says which are gone.
import { G, NUKE_R, ui, sound, topAt, each, edge } from '../state.ts';
import { showRing, inOpen } from '../actions.ts';
import { V, PAL, rng } from '../../core.ts';
import { bomb, ring, nanas, nanaInk, put, M4, rocks } from '../props.ts';
import { hurtCars, planFall, MARK, tickFall, endFall } from '../fall.ts';

export const SKY_EVENTS: Record<string, any> = {
  nuke: {
    n: 'The nuke',
    sub: 'Get far or behind a wall',
    dur: 7,
    warn(a) {
      a.beep = 99;
      G.world?.mood?.('nuke');
    },
    warnTick(a, left) {
      showRing(NUKE_R, a.t);
      const n = Math.ceil(left);
      if (n >= a.beep || n < 1) {
        return;
      }
      a.beep = n;
      ui('Nuke in ' + n, 'Get far or behind a wall');
      sound('countdown');
    },
    go(a) {
      const top = topAt(0, 0);
      a.p = V(0, Math.max(9, top + 3), 0);
      G.world?.mood?.('nuke');
      if (a.t < 1) {
        sound('whistle');
        ui('Take cover');
      }
    },
    tick(a) {
      if (a.done) {
        return;
      }
      const left = 2.6 - a.t;
      if (left > 0) {
        showRing(NUKE_R, a.t);
        bomb.visible = true;
        bomb.position.set(0, a.p.y + left * 30, 0);
        bomb.rotation.y = a.t * 3;
        return;
      }
      a.done = true;
      bomb.visible = ring.visible = false;
      // joined late: the broken city comes with the world state
      if (left < -1) {
        return;
      }
      const open = [],
        cars = new Set();
      each((p) => {
        if (inOpen(p, a.p)) {
          open.push(p);
        }
      });
      for (const v of G.vehicles?.list || []) {
        if (inOpen({ p: v.p, h: 3, scale: 1 }, a.p)) {
          cars.add(v);
        }
      }
      G.world?.flatten?.(a.s);
      // from the street up, not from the roof of the tower, so everybody sees the cloud
      G.fx?.explode?.(V(0, 1, 0), 26, { nuke: 1 });
      G.fx?.ring?.(V(0, 0.3, 0), NUKE_R, 0.8, PAL.cream, true);
      G.slowmo(0.25, 1.2);
      for (const p of open) {
        const dir = V(p.p.x, 4, p.p.z).normalize();
        G.rules?.hit(p, 999, { w: 'nuke', dir, knock: 30 });
      }
      hurtCars((v) => (cars.has(v) ? 320 : 0));
    },
    end() {
      bomb.visible = ring.visible = false;
      G.world?.mood?.('day');
    },
  },
  banana: {
    n: 'Banana rain',
    sub: 'Grab them',
    dur: 20,
    go(a) {
      const r = rng(a.s),
        hx = edge('x', 3),
        hz = edge('z', 3);
      a.items = Array.from({ length: 30 }, (_, i) => {
        // not over the void or on the rails, where nobody can fetch it
        let x,
          z,
          n = 0;
        do {
          x = (r() * 2 - 1) * hx;
          z = (r() * 2 - 1) * hz;
        } while (++n < 12 && G.world?.hazard?.(x, topAt(x, z), z));
        return { t: 1 + i * 0.36, x, z, q: r() * 6 };
      });
      a.taken ||= [];
      if (nanas) {
        nanas.visible = nanaInk.visible = true;
      }
    },
    tick(a) {
      const taken = a.taken;
      for (let i = 0; i < a.items.length; i++) {
        const b = a.items[i],
          age = a.t - b.t;
        if (age < 0 || taken[i]) {
          if (nanas) {
            put(nanas, i, 0, -99, 0, 0.001);
            put(nanaInk, i, 0, -99, 0, 0.001);
          }
          continue;
        }
        const y = topAt(b.x, b.z) + 1 + Math.max(0, 1.6 - age) * 24;
        const k = Math.min(1, (this.dur - a.t) / 0.6);
        if (nanas) {
          put(nanas, i, b.x, y, b.z, 0.85 * Math.max(0.001, k), 0, b.q + a.t * 2.5, 0);
          nanaInk.setMatrixAt(i, M4);
        }
        if (!G.isHost) {
          continue;
        }
        for (const p of G.players.values()) {
          if (!p.alive || p.dummy || Math.hypot(p.p.x - b.x, p.p.z - b.z) > 1 + p.r * p.scale) {
            continue;
          }
          if (y < p.p.y - 1 || y > p.p.y + p.h * p.scale + 0.8) {
            continue;
          }
          taken[i] = true;
          if (G.mode == 'match') {
            G.rules?.addScore(p.id, 1, 'banana', V(b.x, y, b.z));
          } else {
            G.fx?.banana?.(V(b.x, y, b.z), 1, p.id);
            sound('coin');
          }
          break;
        }
      }
      if (nanas) {
        nanas.instanceMatrix.needsUpdate = nanaInk.instanceMatrix.needsUpdate = true;
      }
    },
    end() {
      if (nanas) {
        nanas.visible = nanaInk.visible = false;
      }
    },
  },
  meteor: {
    n: 'Meteor shower',
    sub: 'Keep moving',
    dur: 13,
    go(a) {
      planFall(a, 26, MARK, 12, true);
    },
    tick(a) {
      const trail = (p, v) => G.fx?.trail?.('meteor', p, v);
      tickFall(a, rocks, { w: 'meteor', r: 5.5, blast: 4.5, dmg: 120, mark: PAL.pink, size: 1, trail });
    },
    end() {
      endFall(rocks);
    },
  },
};
