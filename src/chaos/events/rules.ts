// Events: minigun minute, piano rain, moon gravity, the King and the floor is lava.
// One event: n, sub, dur seconds, warn(w) and warnTick(w, left) before it, go(a), tick(a, dt) (true = over), end(a).
// Everything inside comes from a.s (the seed), so all screens agree; hurt only players this page owns.
import { G, edge, ui, sound, each, hop } from '../state.ts';
import { setWeapon, stomp } from '../actions.ts';
import { WEAPONS, rng, clamp, V } from '../../core.ts';
import { planFall, MARK, tickFall, endFall } from '../fall.ts';
import { pianos, cubes, put } from '../props.ts';
import { refit } from '../../status/traits.ts';
import { KING_HP } from '../../rules.ts';

// ---------- the events ----------
// go: start, tick: every frame, end: put everything back. end must be safe to call at any time.
export const RULE_EVENTS: Record<string, any> = {
  minigun: {
    n: 'Minigun minute',
    sub: 'Endless ammo',
    dur: 15,
    tick() {
      for (const p of G.players.values()) {
        if (!G.mine(p) || p.dummy) {
          continue;
        }
        // put in their hands once, as one more to choose from. Who wants another weapon may switch
        if (p.keepW) {
          continue;
        }
        p.keepW = { w: p.w, ammo: p.ammo?.minigun, extra: !p.load.includes('minigun') };
        if (p.keepW.extra) {
          p.load = [...p.load, 'minigun'];
        }
        setWeapon(p, 'minigun');
      }
    },
    end() {
      for (const p of G.players.values()) {
        if (!p.keepW) {
          continue;
        }
        const k = p.keepW;
        p.keepW = null;
        if (k.ammo === undefined) {
          delete p.ammo.minigun;
        } else {
          p.ammo.minigun = k.ammo;
        }
        if (k.extra) {
          p.load = p.load.filter((w) => w != 'minigun');
        }
        if (p.w == 'minigun') {
          setWeapon(p, WEAPONS[k.w]?.power && p.power != k.w ? p.load[0] : k.w);
        }
      }
    },
  },
  piano: {
    n: 'Piano rain',
    sub: 'Watch the shadows',
    dur: 13,
    go(a) {
      planFall(a, 34, MARK, 12);
    },
    tick(a) {
      tickFall(a, pianos, { w: 'piano', r: 4.2, blast: 3, dmg: 110, mark: '#3a2a55', size: 1.7 });
    },
    end() {
      endFall(pianos);
    },
  },
  moon: {
    n: 'Moon gravity',
    sub: 'Jump',
    dur: 15,
    go(a) {
      const r = rng(a.s),
        hx = edge('x'),
        hz = edge('z');
      a.cubes = Array.from({ length: cubes.count }, () => ({
        x: (r() * 2 - 1) * hx,
        z: (r() * 2 - 1) * hz,
        y: r() * 9,
        v: 0.5 + r() * 1.3,
        s: 0.35 + r() * 0.75,
        q: r() * 6,
        w: (r() - 0.5) * 2,
      }));
      cubes.visible = true;
      G.world?.mood?.('moon');
    },
    tick(a) {
      G.grav = 0.3 * G.air;
      const k = clamp(Math.min(a.t / 1.2, (this.dur - a.t) / 1.2), 0.001, 1);
      a.cubes.forEach((c, i) =>
        put(cubes, i, c.x, c.y + c.v * a.t + 0.5, c.z, c.s * k, c.q + c.w * a.t, c.q, c.w * a.t),
      );
      cubes.instanceMatrix.needsUpdate = true;
    },
    end() {
      G.grav = G.air;
      cubes.visible = false;
      G.world?.mood?.('day');
    },
  },
  king: {
    n: 'King Knuckle',
    sub: 'Last place gets big',
    dur: 20,
    go(a) {
      const p = G.players.get(a.id);
      if (!p) {
        return;
      }
      if (!p.king) {
        p.wasHp = p.maxHp; // full health is not 100 everywhere
      }
      p.king = true;
      if (G.mine(p)) {
        G.vehicles?.exit?.(p);
      } // too big for a seat
      p.maxHp = KING_HP;
      if (p.alive && !a.late) {
        p.hp = KING_HP;
      }
      if (p.id == G.me) {
        ui('You are King Knuckle', 'Stomp them');
      } else {
        ui(p.name + ' is King Knuckle', 'Take them down');
      }
      sound('crown');
      a.walk = 0;
      a.last = p.p.clone();
    },
    tick(a) {
      const p = G.players.get(a.id);
      if (p?.alive && a.last) {
        stomp(a, p);
      }
      // taken down, or still standing at the end: ten bananas either way
      if (G.isHost && !a.paid && p && (p.alive ? a.t >= this.dur : a.was && a.by != null && a.by !== a.id)) {
        a.paid = true;
        G.rules?.addScore(p.alive ? p.id : a.by, 10, 'king', p.p);
      }
      if (p?.alive) {
        a.was = true;
      } else if (a.was && !a.fell) {
        a.fell = true;
        ui('King is down', a.by === G.me && a.id !== G.me ? 'You did it' : '');
        G.fx?.confetti?.(V(p.p.x, p.p.y + 3, p.p.z), 40);
        sound('crown');
      }
      // a splatted or missing king ends the event
      if (G.isHost && !a.over && a.t > 0.2 && (!p || (!p.alive && a.was))) {
        a.over = true;
        return true;
      }
    },
    end(a) {
      const king = G.players.get(a.id);
      if (king?.alive && a.t >= this.dur - 0.3) {
        ui(a.id === G.me ? 'You held on' : king.name + ' held on', 'King Knuckle');
      }
      for (const p of G.players.values()) {
        if (!p.king) {
          continue;
        }
        p.king = false;
        refit(p); // a Giant (or a big one in Adventure) keeps his own full health
      }
    },
  },
  lava: {
    n: 'Floor is lava',
    sub: 'Get off the street',
    dur: 20,
    // the world glows by itself when it hears the warning
    go() {
      G.world?.setFloor?.('lava');
    },
    tick(a, dt) {
      each((p) => {
        if (p.p.y > 0.5 || G.vehicles?.of?.(p.id)) {
          p.burnWait = Math.max(0, (p.burnWait || 0) - dt);
          return;
        }
        if ((p.burnWait = (p.burnWait || 0) - dt) > 0) {
          return;
        }
        p.burnWait = 0.55;
        if (G.time < p.safe) {
          return;
        }
        G.rules?.hit(p, 15, { w: 'lava' });
        if (!p.alive) {
          return;
        }
        // ouch: hop, with enough in the jetpack to get somewhere
        hop(p, 12);
        p.fuel = Math.max(p.fuel, 0.6);
        sound('flame_hit', p.p);
        G.fx?.puff?.({ p: p.p.clone(), s: 0.8 });
      });
    },
    end() {
      G.world?.setFloor?.(null);
      for (const p of G.players.values()) {
        p.burnWait = 0;
      }
    },
  },
};
