// The rules of the way out, on the host: where the ride and the parts lie, who carries what, the engine, the doors, the
// ride leaving and coming back. lead() runs from update on the host; a guest's action arrives as 'zride' (onRide) and is
// checked for distance and standing. Every change goes out with send().
// Careful: a part must never end up where nobody gets to (drop checks floor, walls and shut areas). A carrier who leaves,
// goes down or is taken over by the computer drops it.
import { rng, V, arr, pick } from '../../core.ts';
import * as shop from '../shop.ts';
import * as secret from '../secret.ts';
import {
  A,
  AGAIN,
  AWAY,
  B,
  DEFEND,
  DOOR,
  DOORS,
  FROM,
  G,
  GONE,
  HELD,
  HP,
  JOB,
  LOCKED,
  MORE_HP,
  OFF,
  PART,
  PULSE,
  PUMP,
  REACH,
  RUN,
  STALL,
  TAKE,
  api,
  areas,
  carries,
  dist,
  fitted,
  gone,
  paid,
  payFor,
  st,
  wave,
  zed,
} from './state.ts';
import { pack } from './news.ts';

// ---------- the host ----------
function send() {
  st.sendT = 0.25;
  G.send('zesc', pack());
}
const part = (a, s = 0) => ({ s, a, by: null, p: null, z: 0, w: 0 });
/** Host, at the first wave: which areas hold the parts. */
export function start() {
  if (!api.rules()) {
    return;
  }
  const seed = (Math.random() * 1e6) | 0,
    r = rng(seed + 7);
  const ids = (areas()?.AREAS || [])
    .filter((a) => a.wave > 1)
    .sort((a, b) => a.wave - b.wave)
    .slice(0, 3)
    .map((a) => a.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  st.S = {
    s: seed,
    trip: 0,
    n: PART,
    q: [0, 1, 2].map((k) => part(ids[k] || 0)),
    r: null,
    hp: HP,
    max: HP,
    t: 0,
    left: 0,
    boss: false,
    ab: [],
    out: [],
  };
  send();
}
// open ground with the most room around it, not far from the start
function place() {
  const m = G.world.map,
    h = api.hold(),
    own = shop.spotOf(m.escape),
    at = shop.spot() || h;
  if (own) {
    return [own.x, own.y, own.z, own.yaw];
  }
  const hidden = secret.snapshot()?.at || [],
    used = [...shop.taken(), ...hidden.map((q) => V(q[0], q[1], q[2]))];
  const open = (x, z, y) =>
    G.world.free?.(A.set(x, y + 0.05, z)) !== false &&
    Math.abs(G.world.ground(x, z, y + 1) - y) < 0.5 &&
    !m.shut?.(x, z);
  const on = (v) => {
    let n = 0;
    for (const d of [2, 3.5, 5]) {
      for (let i = 0; i < 12; i++) {
        if (open(v.x + Math.cos(i * 0.5236) * d, v.z + Math.sin(i * 0.5236) * d, v.y)) {
          n++;
        }
      }
    }
    const near = Math.min(...used.map((u) => Math.hypot(u.x - v.x, u.z - v.z)));
    const buy = Math.hypot(at.x - v.x, at.z - v.z); // the shop wants more room than a trap
    return (
      n * 2 -
      Math.abs(Math.hypot(v.x - h.x, v.z - h.z) - 11) -
      (near < 7 ? (7 - near) * 12 : 0) -
      (buy < 16 ? (16 - buy) * 12 : 0)
    );
  };
  const v = shop.place([h], 6, 28, on) || shop.place([], 4, 40, on) || V(h.x + 8, h.y, h.z);
  // it lies along the side with the most room
  let yaw = 0,
    top = -1;
  for (let i = 0; i < 8; i++) {
    const a = i * 0.7854;
    let n = 0;
    for (const way of [1, -1]) {
      for (let d = 1; d < 7 && open(v.x + Math.sin(a) * d * way, v.z + Math.cos(a) * d * way, v.y); d++) {
        n++;
      }
    }
    if (n > top) {
      top = n;
      yaw = a;
    }
  }
  return [v.x, v.y, v.z, yaw];
}
// a spot the map knows, far from the ride. high: up on something, where there is such a spot
function partSpot(a, high?) {
  const m = G.world.map,
    area = m.areas?.AREAS[a],
    from = st.S.r ? V(st.S.r[0], st.S.r[1], st.S.r[2]) : api.hold();
  const known = area ? [...(area.crates || []), ...(area.power || []), ...(area.players || [])] : [];
  const at = ([x, z, y = 0]) => V(x, G.world.ground(x, z, y + 1.5), z);
  const clear = (v) => v.y > -3 && G.world.free?.(B.set(v.x, v.y + 0.05, v.z)) !== false;
  let l = high
    ? known
        .filter((q) => q[2] >= 3)
        .map(at)
        .filter((v) => v.y >= 2.5 && clear(v))
    : [];
  if (!l.length) {
    l = known
      .filter((q) => !q[2])
      .map(at)
      .filter(clear);
  }
  if (l.length) {
    l.sort((x, y) => y.distanceTo(from) - x.distanceTo(from));
    return arr(l[(Math.random() * Math.ceil(l.length / 2)) | 0]);
  }
  // no areas: far from each other
  const used = [from, ...st.S.q.filter((q) => q.p).map((q) => V(...q.p))];
  return arr(
    shop.place(used, 16, 44, (w) => Math.min(...used.map((u) => u.distanceTo(w))) + Math.random() * 4) ||
      pick(G.world.spawns),
  );
}
function drop(k, p?) {
  const q = st.S.q[k],
    at = p || st.last[k];
  let v = null;
  if (at && isFinite(at.x + at.y + at.z)) {
    const y = G.world.ground(at.x, at.z, at.y + 1);
    // never where nobody gets to: in a hole, in a wall or in an area that is still shut
    if (y > -3 && !G.world.map.shut?.(at.x, at.z) && G.world.free?.(B.set(at.x, y + 0.05, at.z)) !== false) {
      v = arr(V(at.x, y, at.z));
    }
  }
  q.s = 1;
  q.by = null;
  q.z = 0;
  q.p = v || partSpot(q.a);
}
/** Host, every frame: the whole rules of the way out. */
export function lead(dt, raw) {
  const t = G.time,
    D = api.D();
  let news = false,
    moved = false;
  if (!st.S.r) {
    const sec = secret.snapshot();
    if (!shop.spot() || (sec && !sec.at)) {
      return;
    }
    st.S.r = place();
    news = true;
  }
  st.S.q.forEach((q, k) => {
    if (st.S.n == GONE) {
      return;
    }
    if (q.s == 0) {
      if (q.a && !areas()?.isOpen(q.a)) {
        return;
      }
      if (k == 0) {
        q.s = HELD;
      } else {
        q.s = k == 1 ? LOCKED : 1;
        q.p = partSpot(q.a, k == 2);
      }
      news = true;
    } else if (q.s == HELD) {
      const z = zed(q.z);
      if (z?.alive) {
        (st.last[k] ||= V()).copy(z.p);
        return;
      }
      // it has fallen: there it lies
      if (q.z) {
        drop(k);
        news = true;
        return;
      }
      // the big one comes with the next wave
      if (D.phase != 'wave') {
        return;
      }
      const spot = V(...partSpot(q.a)),
        big = api.summon('brute', spot);
      big.hp = big.maxHp *= 2;
      q.z = big.n;
      news = true;
    } else if (q.s == 1) {
      for (const p of G.players.values()) {
        // computer friends leave the parts to people: they guard whoever carries one
        if (
          p.dummy ||
          p.bot ||
          !api.standing(p) ||
          carries(p.id) >= 0 ||
          dist(p, q.p[0], q.p[2]) > TAKE ||
          Math.abs(p.p.y - q.p[1]) > 2.5
        ) {
          continue;
        }
        q.s = 2;
        q.by = p.id;
        news = true;
        break;
      }
    } else if (q.s == 2) {
      const p = G.players.get(q.by);
      // somebody who has left is played on by the computer, so that counts as letting go too
      if (!p || p.bot || !api.standing(p)) {
        drop(k, p?.p);
        news = true;
      }
    }
  });
  // the pump is loud: they come for whoever works it
  const pump = st.S.q.find((q) => q.s == LOCKED);
  if (pump && D.phase == 'wave' && t - st.workedT < 1.5 && t >= st.hordeT) {
    st.hordeT = t + 1.6;
    api.summon(null, V(...pump.p));
  }
  if (st.S.n == RUN) {
    moved = true;
    if (st.S.hp <= 0) {
      st.S.n = STALL;
      st.S.left = Math.max(0, st.S.t - t);
      news = true;
    } else if (t >= st.S.t) {
      st.S.n = DOOR;
      st.S.t = t + DOORS;
      news = true;
    } else if (!st.S.boss && st.S.t - t < DEFEND / 2) {
      st.S.boss = true;
      api.boss();
      news = true;
    }
  } else if (st.S.n == DOOR) {
    const waiting = [...G.players.values()].some((p) => !p.dummy && !p.bot && api.standing(p));
    if (t >= st.S.t || (st.S.ab.length && !waiting)) {
      depart(waiting);
      news = true;
    }
  } else if (st.S.n == OFF) {
    if (t >= st.S.t) {
      st.S.n = GONE;
      st.S.ab = [];
      news = true;
    }
  } else if (st.S.n == GONE && D.phase == 'break' && D.at > st.S.t) {
    // another one turns up, with one thing wrong
    const k = (rng(st.S.s + ++st.S.trip)() * 3) | 0,
      open = (areas()?.AREAS || []).filter((a) => a.wave > 1 && areas().isOpen(a.id));
    st.S.q = st.S.q.map((q, i) => (i == k ? part(open.length ? pick<any>(open).id : 0) : part(q.a, 3)));
    st.S.n = PART;
    st.S.boss = false;
    news = true;
  }
  st.sendT -= raw;
  if (news || ((moved || t - st.workedT < 1) && st.sendT <= 0)) {
    send();
  }
}
function depart(waiting) {
  // nobody stays behind: the computer friends nearby come along
  if (!waiting && st.S.ab.length) {
    for (const p of G.players.values()) {
      if (p.bot && api.standing(p) && dist(p, st.S.r[0], st.S.r[2]) < 14 && st.S.ab.length < 8) {
        st.S.ab.push(p.id);
      }
    }
  }
  for (const id of st.S.ab) {
    const p = G.players.get(id);
    st.S.out.push([id, wave()]);
    if (st.S.out.length > 32) {
      st.S.out.shift();
    }
    if (p) {
      G.rules.addScore(id, payFor(wave()), 'zescape');
    }
  }
  st.S.n = OFF;
  st.S.t = G.time + AWAY;
  api.blast();
}
// what somebody did: 0 fitted, 1 started the engine, 2 got on, 3 pumped for a moment, 4 spilt it
function act(p, k) {
  if (!st.S?.r || !api.rules() || !api.standing(p) || gone(p.id)) {
    return;
  }
  if (k >= 3) {
    const q = st.S.q[1];
    if (q.s != LOCKED || dist(p, q.p[0], q.p[2]) > PUMP + 2) {
      return;
    }
    if (k == 4) {
      q.w = Math.max(0, q.w - 0.12);
      for (let i = 0; i < 3; i++) {
        api.summon(null, V(...q.p));
      }
      return send();
    }
    // no faster than one pump a moment for each
    if (G.time - (paid.get(p.id) ?? -9) < PULSE * 0.8) {
      return;
    }
    paid.set(p.id, G.time);
    st.workedT = G.time;
    q.w = Math.min(1, q.w + PULSE / JOB);
    if (q.w >= 1) {
      q.s = 1;
      drop(1, V(q.p[0] + 1.4, q.p[1], q.p[2]));
      send();
    }
    return;
  }
  if (dist(p, st.S.r[0], st.S.r[2]) > REACH + 2) {
    return;
  }
  if (k == 0) {
    const i = carries(p.id);
    if (i < 0) {
      return;
    }
    st.S.q[i] = part(st.S.q[i].a, 3);
  } else if (k == 1 && ((st.S.n == PART && fitted() && wave() >= FROM) || st.S.n == STALL)) {
    st.S.t = G.time + (st.S.n == STALL ? Math.max(AGAIN, st.S.left) : DEFEND);
    st.S.max = HP + MORE_HP * Math.max(0, api.people().filter((q) => !q.bot).length - 1);
    st.S.hp = st.S.max;
    st.S.n = RUN;
    api.rush();
  } else if (k == 2 && st.S.n == DOOR && st.S.ab.length < 8) {
    st.S.ab.push(p.id);
  } else {
    return;
  }
  send();
}
/** Host: a guest did something at the ride or pump. */
export function onRide(d, from) {
  const p = G.players.get(d.id);
  if (api.on() && from !== G.me && p && p.owner === from) {
    act(p, d.k);
  }
}
/** What I did goes to the host (or is done here if I am it). */
export const tellHost = (me, k) => {
  if (G.isHost) {
    act(me, k);
  } else {
    G.net?.broadcast('zride', { id: me.id, k });
  }
};
