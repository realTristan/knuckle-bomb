// Events: disco, ice, upside down flip, swapping places, the giant duck, hiccups, sneezes and tiny monkes.
// See rules.ts for what an event is. Careful: whatever is changed on a player here must be undone in end().
import { edge, sound, G, COLS, each, hop, FLIP_UP, FLIP_HIGH, ui, SNEEZES, topAt } from '../state.ts';
import { put, tiles, COL, cubes } from '../props.ts';
import { rng, clamp, WEAPONS, V, PAL } from '../../core.ts';
import { setWeapon, shove } from '../actions.ts';
import { duck, buildDuck, quack, planDuck, walkDuck } from '../duck.ts';

export const SILLY_EVENTS: Record<string, any> = {
  disco: {
    n: 'Disco fever',
    sub: 'Hop to the beat',
    dur: 15,
    go(a) {
      a.beat = 0;
      a.last = 2;
      const w = Math.max(6, (Math.max(edge('x'), edge('z')) * 2 + 4) / 12);
      for (let i = 0; i < 144; i++) {
        put(tiles, i, ((i % 12) - 5.5) * w, 0.07, (((i / 12) | 0) - 5.5) * w, w / 6);
      }
      tiles.instanceMatrix.needsUpdate = true;
      tiles.visible = true;
      sound('disco');
    },
    tick(a) {
      // a new beat starts when the music wraps around
      const now = G.audio?.beat ?? (a.t / 0.5) % 1,
        fresh = now < a.last;
      a.last = now;
      if (G.audio) {
        G.audio.disco = 0.3;
      } // the band plays disco while this runs
      if (!fresh) {
        return;
      }
      const b = ++a.beat,
        r = rng(a.s + b);
      for (let i = 0; i < 144; i++) {
        tiles.setColorAt(i, COL.set(COLS[(r() * COLS.length) | 0]));
      }
      tiles.instanceColor.needsUpdate = true;
      if (b % 2) {
        each((p) => {
          if (p.ground && !G.vehicles?.of?.(p.id)) {
            hop(p, 5);
          }
        });
      }
    },
    end() {
      tiles.visible = false;
    },
  },
  ice: {
    n: 'Ice rink',
    sub: 'No brakes',
    dur: 18,
    go() {
      G.world?.ice?.(true);
      sound('ice');
    },
    end() {
      G.world?.ice?.(false);
    },
  },
  flip: {
    n: 'Gravity flip',
    sub: 'Up you go',
    dur: 11,
    go(a) {
      const r = rng(a.s),
        hx = edge('x'),
        hz = edge('z');
      a.cubes = Array.from({ length: cubes.count }, () => ({
        x: (r() * 2 - 1) * hx,
        z: (r() * 2 - 1) * hz,
        v: 3 + r() * 5,
        s: 0.3 + r() * 0.6,
        q: r() * 6,
      }));
      cubes.visible = true;
      G.world?.mood?.('moon');
      if (!a.late) {
        each((p) => {
          if (!G.vehicles?.of?.(p.id)) {
            hop(p, 9);
          }
        });
      }
      sound('jet', null, 0.5);
    },
    tick(a, dt) {
      const up = a.t < FLIP_UP;
      G.grav = (up ? 0.02 : 0.4) * G.air;
      each((p) => {
        if (G.vehicles?.of?.(p.id)) {
          return;
        }
        // down again, never fast enough to matter
        if (!up) {
          p.v.y = Math.max(p.v.y, -13);
          return;
        }
        if (p.ground) {
          hop(p, 6);
        }
        const want = clamp((FLIP_HIGH + Math.sin(a.t * 2 + p.r * 9) - p.p.y) * 2.2, -5, 12);
        p.v.y += (want - p.v.y) * Math.min(1, dt * 5);
      });
      if (!up && !a.down) {
        a.down = true;
        sound('fling', null, 0.6);
        ui('And down');
      }
      const k = clamp(Math.min(a.t, this.dur - a.t), 0.001, 1);
      a.cubes.forEach((c, i) =>
        put(
          cubes,
          i,
          c.x,
          0.5 + (up ? c.v * a.t : Math.max(0, c.v * FLIP_UP - (a.t - FLIP_UP) * c.v * 3)),
          c.z,
          c.s * k,
          c.q + a.t * 2,
          c.q,
          a.t,
        ),
      );
      cubes.instanceMatrix.needsUpdate = true;
    },
    end() {
      G.grav = G.air;
      cubes.visible = false;
      G.world?.mood?.('day');
    },
  },
  swap: {
    n: 'Weapon swap',
    sub: 'Not yours',
    dur: 18,
    go(a) {
      // everybody, alive or not: two pages may disagree for a moment about who is, and would then hand out differently
      const l = [...G.players.values()].filter((p) => !p.dummy).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (l.length < 2) {
        return;
      }
      // everybody gets what somebody else was holding, the same number of places along for all
      const off = 1 + (Math.abs(Math.floor(a.s)) % (l.length - 1));
      const held = l.map((p) => (WEAPONS[p.w] && !WEAPONS[p.w].power ? p.w : p.load[0]));
      l.forEach((p, i) => {
        const k = held[(i + off) % l.length];
        if (!G.mine(p) || !k || !p.load.length) {
          return;
        }
        p.swapW = { w: p.w, load: p.load };
        G.assets?.want?.(k);
        p.load = [k];
        setWeapon(p, k);
        G.fx?.puff?.({ p: V(p.p.x, p.p.y + 2, p.p.z), s: 1, grow: 0.2, c: PAL.cyan, c2: PAL.purple });
      });
      sound('swap');
      sound('boomerang');
    },
    end() {
      for (const p of G.players.values()) {
        const k = p.swapW;
        if (!k) {
          continue;
        }
        p.swapW = null;
        // what was found while swapped (a crate) is kept, as the fourth
        const held = p.w,
          found = p.load.slice(1).filter((w) => !k.load.includes(w));
        p.load = k.load;
        for (const w of found) {
          p.load = G.zombies?.keeps?.(p.load, w) || [...p.load.slice(0, 3), w];
        }
        const w = found.includes(held) ? held : k.w;
        setWeapon(p, p.load.includes(w) || p.power == w ? w : p.load[0]);
      }
    },
  },
  duck: {
    n: 'Giant duck',
    sub: 'It sits where it likes',
    dur: 20.5,
    warn() {
      if (!duck) {
        buildDuck();
      }
      quack(null, 0.45);
    },
    go(a) {
      if (!duck) {
        buildDuck();
      }
      planDuck(a);
      quack(null, 0.5);
    },
    tick(a, dt) {
      walkDuck(a, dt);
    },
    end() {
      if (duck) {
        duck.group.visible = false;
      }
    },
  },
  hiccup: {
    n: 'Hiccups',
    sub: 'Everybody has them',
    dur: 15,
    go(a) {
      a.beats = new Map();
      sound('pop', null, 1.6);
    },
    // each has their own beat from the seed, so every page hears the same
    tick(a) {
      for (const p of G.players.values()) {
        if (!p.alive || p.dummy) {
          continue;
        }
        let n = 0;
        for (const c of p.id) {
          n = (n * 31 + c.charCodeAt(0)) | 0;
        }
        const r = rng(a.s + n),
          gap = 1.2 + r() * 1.1,
          beat = ((a.t + r() * gap) / gap) | 0,
          was = a.beats.get(p.id);
        a.beats.set(p.id, beat);
        if (was === undefined || was === beat) {
          continue;
        }
        sound('pop', p.p, 1.7);
        if (p.id != G.me) {
          G.fx?.pop?.('Hic!', V(p.p.x, p.p.y + 4, p.p.z), 24, PAL.cyan);
        }
        if (!G.mine(p) || G.vehicles?.of?.(p.id)) {
          continue;
        }
        const way = Math.random() * Math.PI * 2;
        shove(p, V(Math.sin(way) * 7, 8, Math.cos(way) * 7));
        if (p.id == G.me) {
          G.fx?.shake?.(0.2);
        }
      }
    },
  },
  sneeze: {
    n: 'Big sneeze',
    sub: 'Hold on to something',
    dur: 13,
    go(a) {
      a.n = SNEEZES.filter((t) => t < a.t).length;
      a.told = a.n;
    },
    tick(a) {
      const at = SNEEZES[a.n];
      if (at === undefined) {
        return;
      }
      const way = rng(a.s + a.n)() * Math.PI * 2,
        dx = Math.sin(way),
        dz = Math.cos(way);
      if (a.told == a.n && a.t > at - 1.4) {
        a.told++;
        ui('Ah... ah...');
        sound('swell', null, 0.8);
      }
      if (a.t < at) {
        return;
      }
      a.n++;
      ui('CHOO');
      sound('boom', null, 1.7);
      sound('splash', null, 0.7);
      G.fx?.shake?.(0.6);
      for (let i = 0; i < 24; i++) {
        const x = (Math.random() * 2 - 1) * edge('x'),
          z = (Math.random() * 2 - 1) * edge('z'),
          y = topAt(x, z);
        G.fx?.puff?.({
          p: V(x, (Number.isFinite(y) ? y : 0) + 1 + Math.random() * 5, z),
          v: V(dx * 22, 2, dz * 22),
          s: 0.6 + Math.random(),
          grow: 0.6,
          c: '#eaffb0',
          c2: '#9fd04a',
        });
      }
      each((p) => {
        if (!G.vehicles?.of?.(p.id)) {
          shove(p, V(dx * 24, 10, dz * 24));
        }
      });
    },
  },
  // the size itself is set in rules, from G.chaos.active
  tiny: { n: 'Tiny monkes', sub: 'Small but angry', dur: 15 },
};
