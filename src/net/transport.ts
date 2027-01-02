// How a room is reached: a WebSocket to the relay (relay/), or BroadcastChannel between tabs with ?net=local (tests
// only). Both give the same object: {id, host, code, pub, game, key, ids, rtt, send(text, to), tell(word), close()} and
// call back join, leave, host, data, lost, broken. Nothing here knows what the messages mean.
// Careful: RELAY_V here and the relay in relay/ must match. PROTOCOL (schema.ts) is something else: page against page.

import { MOST } from '../variants/list.ts';
import { RELAY_URL } from '../config.ts';
const LOCALHOST = ['localhost', '127.0.0.1'].includes(location.hostname),
  q = new URLSearchParams(location.search);
const TEST = LOCALHOST && /^ws:\/\/127\.0\.0\.1:\d+$/.test(q.get('relay') || '') ? q.get('relay') : '';
export const isLocal = LOCALHOST && q.get('net') === 'local';
// inside somebody else's page there is no online play
const URL_ = window.top !== window ? '' : TEST || (/^wss:\/\/[a-z0-9.-]+$/.test(RELAY_URL) ? RELAY_URL : '');
// False when there is no relay to reach (no address, or the game sits in a frame of another page).
export const canPlay = isLocal || !!URL_;
const RELAY_V = 1; // what the relay in relay/ speaks. Pages compare PROTOCOL in schema.js
// Letters a room code is made of, and how many players fit.
export const CODE = 'BCDFGHJKMNPQRTVWXY',
  MAX = MOST,
  SEATS = { match: MOST, duel: 2 };
const ID = /^[A-Za-z0-9]{6,20}$/,
  ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const text = (n, abc) => {
  let s = '';
  const max = 256 - (256 % abc.length);
  while (s.length < n) {
    for (const b of crypto.getRandomValues(new Uint8Array(n))) {
      if (b < max && s.length < n) {
        s += abc[b % abc.length];
      }
    }
  }
  return s;
};
const REASON = {
  4001: 'version',
  4002: 'not found',
  4003: 'full',
  4004: 'many',
  4006: 'idle',
  4008: 'today',
  4009: 'removed',
  4010: 'unavailable',
};

function openRelay(kind, { code = '', not = '', game = 'match', key = '' }, on) {
  return new Promise((done, fail) => {
    const ws = new WebSocket(`${URL_}/${kind}?v=${RELAY_V}&code=${code}&not=${not}&kind=${game}&key=${key}`),
      ids = new Set();
    let me = null,
      asked = 0,
      beat = 0,
      looked = 0,
      shut = false;
    const late = setTimeout(() => {
      shut = true;
      ws.close();
      fail(Error('offline'));
    }, 10000);
    const ping = () => {
      if (ws.readyState === 1) {
        asked = performance.now();
        ws.send('ping');
      }
    };
    ws.onmessage = ({ data }) => {
      if (me) {
        me.heard = performance.now();
        me.asked = 0;
      }
      if (shut || typeof data !== 'string' || data.length > 2e6) {
        return;
      }
      if (data === 'pong') {
        if (me && asked) {
          const r = Math.min(3000, performance.now() - asked);
          me.rtt = me.rtt ? me.rtt * 0.6 + r * 0.4 : r;
          asked = 0;
        }
        return;
      }
      const k = data[0],
        s = data.slice(1);
      if (k === 'w' && !me) {
        let w;
        try {
          w = JSON.parse(s);
        } catch {
          return;
        }
        if (!ID.test(w?.id) || !ID.test(w.host) || !/^[A-Z]{5}$/.test(w.code) || !Array.isArray(w.ids)) {
          return;
        }
        clearTimeout(late);
        for (const i of w.ids.slice(0, MAX)) {
          if (ID.test(i)) {
            ids.add(i);
          }
        }
        me = {
          id: w.id,
          host: w.host,
          code: w.code,
          pub: !!w.pub,
          game: w.kind === 'duel' ? 'duel' : 'match',
          key: /^[A-Za-z0-9]{24}$/.test(w.key) ? w.key : '',
          ids,
          rtt: 0,
          send(t, to) {
            if (ws.readyState === 1 && ws.bufferedAmount < 200000) {
              ws.send(to ? '@' + to + ' ' + t : '*' + t);
            }
          },
          tell(word) {
            if (ws.readyState === 1) {
              ws.send('!' + word);
            }
          },
          heard: performance.now(),
          asked: 0,
          // a line can go dead without closing. Ask when it gets quiet, and give up on it when not even the relay answers
          check(patience = 2800) {
            const t = performance.now(),
              stalled = t - looked > 1500;
            looked = t;
            // this page hung (a map being built): ask again before judging the line
            if (stalled) {
              me.asked = 0;
            }
            if (t - me.heard < 1200) {
              return;
            }
            if (!me.asked) {
              me.asked = t;
            } else if (t - me.asked > patience) {
              ws.close();
              return over({ code: 0 });
            }
            ping();
          },
          close() {
            shut = true;
            clearInterval(beat);
            ws.close(1000);
          },
          // the page goes away but may come right back: to the relay this is a broken line, so a duellist keeps the seat
          snap() {
            shut = true;
            ws.close(4999);
          },
        };
        beat = setInterval(ping, 20000);
        ping();
        done(me);
        return;
      }
      if (!me) {
        return;
      }
      if (k === 'q') {
        if (ws.readyState === 1) {
          ws.send('!q' + s.slice(0, 10));
        }
        return;
      } // yes, I read all that
      if (k === 'x') {
        over({ code: +s });
        ws.close();
        return;
      }
      if (k === 'j' && ID.test(s) && ids.size < 20) {
        ids.add(s);
        on.join(s);
      } else if (k === 'z' && ids.has(s)) {
        on.broken(s);
      } // their connection broke, the relay keeps the seat for a moment
      else if (k === 'l' && ids.delete(s)) {
        on.leave(s);
      } else if (k === 'h' && (s === me.id || ids.has(s))) {
        me.host = s;
        on.host(s);
      } else if (k === 'b') {
        for (const line of data.split('\n').slice(1, 400)) {
          if (shut) {
            return;
          }
          const i = line.indexOf(' '),
            from = line.slice(0, i);
          if (ids.has(from)) {
            on.data(from, line.slice(i + 1));
          }
        }
      }
    };
    const over = async (e) => {
      clearTimeout(late);
      clearInterval(beat);
      if (shut) {
        return;
      }
      shut = true;
      if (me) {
        return on.lost(REASON[e.code] || 'offline');
      }
      if (e.code === 4010) {
        console.warn('The relay does not accept this page. Check ALLOWED_ORIGIN in relay/wrangler.jsonc');
      }
      if (REASON[e.code]) {
        return fail(Error(REASON[e.code]));
      }
      // A relay that runs answers this by name. One that is over its free daily limit answers too, but only with an error page
      const ask = (mode) =>
        fetch(URL_.replace(/^ws/, 'http') + '/up', {
          mode,
          cache: 'no-store',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        }).then(
          () => true,
          () => false,
        );
      fail(Error(!(await ask('cors')) && (await ask('no-cors')) ? 'today' : 'offline'));
    };
    ws.onclose = over;
  });
}

// The same rules between tabs of one browser, with no relay. For testing only.
async function openTabs(kind, { code = '', not = '', game = 'match' }, on) {
  if (kind === 'quick') {
    for (let n = 0; n < 6; n++) {
      const c = (game === 'duel' ? 'QD' : 'QB') + CODE[n] + 'BB';
      if (c === not) {
        continue;
      }
      try {
        return await openTab('quick', c, on, game);
      } catch (e) {
        if (e.message !== 'full') {
          throw e;
        }
      }
    }
    throw Error('full');
  }
  return openTab(kind, kind === 'join' ? code : text(5, CODE), on, game);
}
async function openTab(kind, code, on, game) {
  const ch = new BroadcastChannel('mm:' + code),
    id = text(12, ABC),
    at = Date.now() + Math.random(),
    all = new Map<string, { at: number; away: number; n?: number; pub?: boolean; game?: string }>([
      [id, { at, away: 0 }],
    ]),
    ids = new Set();
  let me = null,
    shut = false,
    buf = [];
  const post = (k, s?, to?) => {
    if (!shut) {
      ch.postMessage({ f: id, k, s, to });
    }
  };
  const first = () =>
    [...all].sort((a, b) => a[1].away - b[1].away || a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1))[0][0];
  const elect = () => {
    if (!me || (all.has(me.host) && !all.get(me.host).away)) {
      return;
    }
    const h = first();
    if (h !== me.host) {
      me.host = h;
      on.host(h);
    }
  };
  const leave = (f) => {
    if (!all.delete(f)) {
      return;
    }
    ids.delete(f);
    if (me) {
      on.leave(f);
    }
    elect();
  };
  const act = ({ f, k, s, to }) => {
    if (to && to !== id) {
      return;
    }
    if (k === 'in' || k === 'ok') {
      if (k === 'in') {
        post('ok', { at, away: all.get(id).away, n: me ? all.size : 0, pub: me?.pub, game: me?.game }, f);
      }
      if (!all.has(f) && typeof s?.at === 'number') {
        all.set(f, { at: s.at, away: s.away ? 1 : 0, n: s.n, pub: s.pub, game: s.game });
        ids.add(f);
        if (me) {
          on.join(f);
        }
      }
    } else if (k === 'out') {
      leave(f);
    } else if (k === 'd' && ids.has(f)) {
      on.data(f, s);
    } else if (k === 'c' && all.has(f)) {
      if (s === 'away' || s === 'back') {
        all.get(f).away = s === 'away' ? 1 : 0;
        elect();
      } else if (me && s === 'kick ' + id && f === me.host) {
        shut = true;
        ch.close();
        on.lost('removed');
      }
    }
  };
  ch.onmessage = (e) => {
    const m = e.data || {};
    if (shut || typeof m.f !== 'string' || !ID.test(m.f) || m.f === id) {
      return;
    }
    if (!me && m.k === 'd') {
      buf.push(m);
    } else {
      act(m);
    }
  };
  const close = () => {
    if (shut) {
      return;
    }
    post('out');
    shut = true;
    ch.close();
    removeEventListener('pagehide', close);
  };
  addEventListener('pagehide', close);
  post('in', { at });
  await new Promise((r) => setTimeout(r, 350));
  const in_ = [...all.values()].some((m) => m.n > 0);
  if (kind === 'join' && !in_) {
    close();
    throw Error('not found');
  }
  if (in_) {
    game = [...all.values()].some((m) => m.game === 'duel') ? 'duel' : 'match';
  }
  if (all.size > SEATS[game]) {
    close();
    throw Error('full');
  }
  me = {
    id,
    host: first(),
    code,
    pub: kind === 'quick' || kind === 'public' || [...all.values()].some((m) => m.pub),
    game,
    key: '',
    ids,
    rtt: 1,
    send: (s, to) => post('d', s, to),
    tell(w) {
      if (w === 'away' || w === 'back') {
        all.get(id).away = w === 'away' ? 1 : 0;
      }
      post('c', w);
      elect();
    },
    close,
  };
  setTimeout(() => {
    for (const m of buf) {
      act(m);
    }
    buf = [];
  });
  return me;
}

export const open = (kind, o, on) => {
  if (isLocal) {
    return openTabs(kind, o, on);
  }
  return URL_ ? openRelay(kind, o, on) : Promise.reject(Error('unavailable'));
};
