// Monke Madness relay. Passes messages between the players of one room and does nothing else with them.
// Runs on the Cloudflare Workers free plan. Nothing is logged. Addresses are only held in memory, and as a scrambled
// mark on open connections, so that somebody who was thrown out of a room cannot walk straight back in.
import { DurableObject } from 'cloudflare:workers';

const VERSION = '1';
const MAX = { match: 12, duel: 2 }; // players in a room. The kind is fixed when the room is made
const HOLD = 10000;                // ms the seat of a duellist is kept after the connection broke
const PER_IP = 10;                 // open connections from one address
const PER_ROOM = 2;                // seats one address may hold in one room, so that nobody can fill it alone
const HELLO = 10000;               // ms in which a player must say a first word to the room, once there is company
const JOINS = 30;                  // new connections a minute from one address
const MAX_FRAME = 64 * 1024;       // characters in one message
const TICK = 50;                   // ms between broadcasts of a room
const QUIET = 9000;                // ms without a word, in a room with others, before a player is dropped
const DEAD = 75000;                // ms without a ping, in any room
const SWEEP = 60000;
const SWEEP_ALONE = 300000;        // a private room with one player needs less looking after
const LIFE = 3 * 3600000;          // ms one connection may last
const ALONE = 1800000;             // ms a room may wait with only one player
const ASK = 200000, UNREAD = 4000000; // characters sent before a player must confirm reading, and before we give up on them
const CHUNK = 500000;              // characters in one broadcast
const LETTERS = 'BCDFGHJKMNPQRTVWXY';
const CODE = /^[BCDFGHJKMNPQRTVWXY]{5}$/;
const CLOSE = { version: 4001, missing: 4002, full: 4003, many: 4004, flood: 4005, idle: 4006, bad: 4007, limit: 4008, kicked: 4009, origin: 4010 };

const random = (n, abc) => {
  let s = '';
  const top = 256 - 256 % abc.length;
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < top && s.length < n) s += abc[b % abc.length];
  return s;
};
const RUDE = /KKK|XXX|N+[GQ]+R|F+[GQ]+T|[FV]+[CK]+|C+[KN]+T|[DC][CK]K|PRN|TWT|WTF|BTCH/;
const newCode = () => {
  for (;;) { const c = random(5, LETTERS); if (!RUDE.test(c)) return c; }
};
// one home often holds a whole block of the long addresses, so count those by their first half
function netOf(ip) {
  if (!ip.includes(':') || /\.\d+$/.test(ip)) return ip.replace(/^.*:/, '');
  const [a, b] = ip.toLowerCase().split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  const all = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return all.slice(0, 4).map(x => parseInt(x, 16) || 0).join(':');
}
const IDS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const newId = () => random(12, IDS);
// browsers cannot read why an upgrade failed, so accept and close with a code
function refuse(why) {
  const [client, server] = Object.values(new WebSocketPair());
  server.accept();
  server.close(CLOSE[why], why);
  return new Response(null, { status: 101, webSocket: client });
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    const origin = request.headers.get('Origin'), upgrade = request.headers.get('Upgrade')?.toLowerCase() === 'websocket';
    const url = new URL(request.url), kind = url.pathname.slice(1), q = url.searchParams;
    // lets the game tell a relay that is out of requests for today from one that is fine
    if (kind === 'up' && !upgrade && env.ALLOWED_ORIGIN) {
      return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN, 'Cache-Control': 'no-store' } });
    }
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) return upgrade && origin ? refuse('origin') : new Response(null, { status: 403 });
    if (!upgrade) return new Response(null, { status: 426 });
    if (!['quick', 'public', 'private', 'join'].includes(kind)) return new Response(null, { status: 404 });
    if (q.get('v') !== VERSION) return refuse('version');
    const duel = q.get('kind') === 'duel' ? '1' : '', key = /^[A-Za-z0-9]{24}$/.test(q.get('key') || '') ? q.get('key') : '';
    const asked = q.get('code') || '';
    let skip = CODE.test(q.get('not') || '') ? q.get('not') : '';
    if (kind === 'join' && !CODE.test(asked)) return refuse('missing');
    try {
      const net = netOf(request.headers.get('CF-Connecting-IP') || ''), lobby = env.LOBBY.get(env.LOBBY.idFromName('lobby'));
      for (let i = 0; i < 3; i++) {
        const seat = await lobby.enter(net, kind, skip, !!duel);
        if (!seat) return refuse('many');
        const code = kind === 'join' ? asked : seat.code;
        // fresh headers only, so nothing the browser sent can pose as ours
        const res = await env.ROOM.get(env.ROOM.idFromName(code)).fetch('https://room/', {
          headers: { Upgrade: 'websocket', 'x-kind': kind, 'x-code': code, 'x-ticket': seat.ticket, 'x-net': net, 'x-duel': duel, 'x-key': key },
        });
        if (res.status !== 409) return res;
        skip = code;                 // that room will not have us, take another
      }
      return refuse('full');
    } catch {
      return refuse('limit');
    }
  },
};

// One object for everybody: which public rooms have space, and how many connections each address holds.
// Addresses live in memory only. Room codes and head counts are kept so a restart does not lose open rooms.
export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ips = new Map();
    this.tickets = new Map();
    this.rooms = new Map();
    ctx.blockConcurrencyWhile(async () => {
      for (const [k, v] of await ctx.storage.list({ prefix: 'r:' })) this.rooms.set(k.slice(2), v);
    });
  }
  enter(ip, kind, skip, duel) {
    const now = Date.now();
    if (this.ips.size > 5000) for (const [k, v] of this.ips) if (!v.open && now - v.since > 60000) this.ips.delete(k);
    let a = this.ips.get(ip);
    if (!a) this.ips.set(ip, a = { open: 0, joins: 0, since: now });
    if (now - a.since > 60000) { a.since = now; a.joins = 0; }
    if (a.open >= PER_IP || a.joins >= JOINS) return null;
    a.joins++;
    a.open++;
    const ticket = newId();
    this.tickets.set(ticket, ip);
    return { ticket, code: kind === 'join' ? '' : kind === 'quick' ? this.pick(now, skip, duel) : newCode() };
  }
  pick(now, skip, duel) {
    let best = null;
    for (const [code, r] of this.rooms) {
      if (now - r.t > 200000) { this.rooms.delete(code); this.ctx.storage.delete('r:' + code); continue; }
      if (code !== skip && !!r.duel === duel && r.n < MAX[duel ? 'duel' : 'match'] && !r.busy && (!best || r.n > this.rooms.get(best).n)) best = code;
    }
    // hold the seat until the room reports its real count
    if (best) this.rooms.get(best).n++;
    else this.rooms.set(best = newCode(), { n: 1, busy: false, t: now, duel });
    return best;
  }
  leave(ticket) {
    const ip = this.tickets.get(ticket), a = this.ips.get(ip);
    this.tickets.delete(ticket);
    if (a) a.open = Math.max(0, a.open - 1);
  }
  report(code, n, busy, ticket, duel) {
    if (ticket) this.leave(ticket);
    if (n === null) return;
    if (!n) { this.rooms.delete(code); this.ctx.storage.delete('r:' + code); return; }
    const r = { n, busy, t: Date.now(), duel };
    this.rooms.set(code, r);
    this.ctx.storage.put('r:' + code, r);
  }
}

// One object per room. Client frames are "*text" for everyone, "@id text" for one player, or "!word" for the room itself.
// What is known about a player sits on the socket: id, at (joined), away, pub, code, ticket, tag (scrambled address),
// duel (two players only), key (proves who it is after a broken connection), drops, said (0 until the first word to the room), met (since when there is somebody to talk to: the game says nothing while it is alone), no (ids this player blocked, with their tags), solo (alone since). salt and bans belong to the room, everybody carries a copy.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.queue = [];
    this.timer = null;
    this.checked = 0;
    this.busy = false;
    this.meters = new WeakMap();
    this.host = null;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    // after hibernation everything needed is read back from the open sockets
    const first = this.members()[0];
    if (first) this.host = first.a.id;
    this.salt = first?.a.salt || random(24, LETTERS);
    this.bans = first?.a.bans || [];
    this.told = 0;
    this.held = null;                // a broken duellist whose seat is kept: { a, timer }
  }
  note(m, more) { Object.assign(m.a, more); m.ws.serializeAttachment(m.a); }
  async tagOf(net) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.salt + net));
    return [...new Uint8Array(d, 0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // oldest first, players who are looking away last
  members() {
    return this.ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => ({ ws, a: ws.deserializeAttachment() }))
      .filter(m => m.a && !m.a.gone).sort((x, y) => x.a.away - y.a.away || x.a.at - y.a.at || (x.a.id < y.a.id ? -1 : 1));
  }
  async fetch(request) {
    const h = request.headers, kind = h.get('x-kind'), code = h.get('x-code'), ticket = h.get('x-ticket');
    const tag = await this.tagOf(h.get('x-net') || ''), all = this.members();
    const no = why => {
      this.tell(code, all[0]?.a.pub ? all.length : null, ticket);
      return kind === 'quick' ? new Response(null, { status: 409 }) : refuse(why);
    };
    if (!all.length) { this.bans = []; this.forget(); }
    // the same player again after the connection broke: same id, same seat
    const key = h.get('x-key'), stale = key && all.find(m => m.a.key === key), old = stale ? stale.a : key && this.held?.a.key === key ? this.held.a : null;
    if (old?.duel) return this.resume(old, stale?.ws, ticket);
    const duel = all.length ? all[0].a.duel : !!h.get('x-duel'), taken = all.length + (this.held ? 1 : 0);
    if (kind === 'join' && !all.length) return no('missing');
    if (taken >= MAX[duel ? 'duel' : 'match'] || kind !== 'join' && all.length && (kind === 'private' || !all[0].a.pub || duel !== !!h.get('x-duel'))) return no('full');
    // thrown out before, unless somebody from the same address is still welcome here
    if (this.bans.includes(tag) && !all.some(m => m.a.tag === tag)) return no('kicked');
    // an old line of theirs that went quiet (a reload, a phone that changed networks) makes place for the new one
    const mine = all.filter(m => m.a.tag === tag);
    if (mine.length >= PER_ROOM) {
      const last = m => Math.max(m.a.at, this.meters.get(m.ws)?.last || 0, this.ctx.getWebSocketAutoResponseTimestamp(m.ws)?.getTime() || 0), dead = mine.find(m => Date.now() - last(m) > QUIET / 2);
      if (!dead) return no('full');
      this.drop(dead.ws, 'idle');
      all.splice(all.indexOf(dead), 1);
    }
    const [client, ws] = Object.values(new WebSocketPair());
    const pub = all.length ? all[0].a.pub : kind !== 'private';
    const at = all.reduce((t, m) => Math.max(t, m.a.at + 1), Date.now());
    const a = { id: newId(), at, away: 0, pub, code, ticket, tag, duel, key: duel ? random(24, IDS) : '', drops: 0, said: 0, met: all.length ? Date.now() : 0, no: [], solo: all.length ? 0 : Date.now(), salt: this.salt, bans: this.bans };
    if (all.length === 1 && !all[0].a.met) this.note(all[0], { met: Date.now() });
    for (const m of all) {
      const again = m.a.no.some(n => n.tag === tag) && !all.some(x => x.a.tag === tag && !m.a.no.some(n => n.id === x.a.id));
      if (again) this.note(m, { no: [...m.a.no, { id: a.id, tag }].slice(-12), solo: 0 });
      else if (m.a.solo) this.note(m, { solo: 0 });
    }
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(a);
    this.flush();
    if (!all.length) { this.host = a.id; this.ctx.storage.setAlarm(Date.now() + (pub ? SWEEP : SWEEP_ALONE)); }
    else if (all.length === 1) this.ctx.storage.setAlarm(Date.now() + SWEEP);
    ws.send('w' + JSON.stringify({ id: a.id, host: this.host, code, pub, kind: duel ? 'duel' : 'match', key: a.key, ids: all.map(m => m.a.id) }));
    for (const m of all) this.say(m.ws, 'j' + a.id);
    if (pub) this.tell(code, all.length + 1, null, duel);
    return new Response(null, { status: 101, webSocket: client });
  }
  forget() { clearTimeout(this.held?.timer); this.held = null; }
  resume(old, was, ticket) {
    const gone = old.ticket, a = { ...old, ticket, gone: 0, bans: this.bans };
    if (was) {
      was.serializeAttachment({ ...old, gone: 1 });
      this.say(was, 'x' + CLOSE.idle);
      try { was.close(CLOSE.idle, 'idle'); } catch { /* already closed */ }
      a.drops++;
    }
    this.forget();
    if (a.drops > 3) { this.tell(a.code, null, gone); this.tell(a.code, null, ticket); this.lost(old); return refuse('idle'); }
    if (was) this.tell(a.code, null, gone);
    const [client, ws] = Object.values(new WebSocketPair()), others = this.members();
    // the same news as for a line that broke by itself: whoever stayed runs the duel now
    if (was) {
      for (const m of others) this.say(m.ws, 'z' + a.id);
      if (a.id === this.host) this.elect();
    }
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(a);
    for (const m of others) { if (m.a.solo) this.note(m, { solo: 0 }); this.say(m.ws, 'j' + a.id); }
    ws.send('w' + JSON.stringify({ id: a.id, host: this.host, code: a.code, pub: a.pub, kind: 'duel', key: a.key, ids: others.map(m => m.a.id) }));
    return new Response(null, { status: 101, webSocket: client });
  }
  // now they are really gone
  lost(a) {
    const left = this.members();
    for (const m of left) this.say(m.ws, 'l' + a.id);
    if (a.id === this.host) this.elect();
    if (left.length === 1) this.note(left[0], { solo: Date.now() });
    if (a.pub && left.length) this.tell(a.code, left.length, null, true);
  }
  tell(code, n, ticket, duel = !!this.members()[0]?.a.duel) {
    this.ctx.waitUntil(this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby')).report(code, n, this.busy, ticket, duel).catch(() => {}));
  }
  say(ws, s) { try { ws.send(s); } catch { /* already closed */ } }
  meter(ws, now) {
    let m = this.meters.get(ws);
    if (!m) this.meters.set(ws, m = { frames: 120, chars: 400000, words: 20, t: now, last: now, sent: 0, asked: '' });
    return m;
  }
  // broadcasts wait in our memory until they are read, so every now and then a player must say how far they got
  give(ws, s) {
    const m = this.meter(ws, Date.now());
    this.say(ws, s);
    m.sent += s.length;
    if (!m.asked && m.sent > ASK) { m.asked = random(6, LETTERS); this.say(ws, 'q' + m.asked); }
    return m.sent <= UNREAD;
  }

  webSocketMessage(ws, text) {
    const a = ws.deserializeAttachment(), now = Date.now();
    if (!a || a.gone) return;
    if (typeof text !== 'string' || text.length > MAX_FRAME || text.includes('\n')) return this.drop(ws, 'bad');
    const m = this.meter(ws, now), s = (now - m.t) / 1000;
    m.frames = Math.min(120, m.frames + s * 12) - 1;
    m.chars = Math.min(400000, m.chars + s * 48000) - text.length;
    m.words = Math.min(20, m.words + s) - (text[0] === '!' ? 1 : 0);
    m.t = m.last = now;
    if (m.frames < 0 || m.chars < 0 || m.words < 0) return this.drop(ws, 'flood');
    if (text[0] === '*') {
      if (!a.said) { a.said = 1; ws.serializeAttachment(a); }
      this.push(a.id, null, text.slice(1));
    }
    else if (text[0] === '@') {
      const i = text.indexOf(' ');
      if (i < 2 || i > 20) return this.drop(ws, 'bad');
      // only the host ever speaks to one player. From anybody else it would let two cheats show the host things the others
      // never saw. Nobody is thrown out for it: a host who has just lost the job may still have one on the way
      if (a.id === this.host) this.push(a.id, text.slice(1, i), text.slice(i + 1));
    } else if (text[0] === '!') this.control(ws, a, text.slice(1, 40), m);
    else return this.drop(ws, 'bad');
    if (now - this.checked > 2000) this.silence(now);
  }
  control(ws, a, word, meter) {
    if (word[0] === 'q') {
      if (meter.asked && word.slice(1) === meter.asked) { meter.sent = 0; meter.asked = ''; }
      return;
    }
    if (word.startsWith('block ')) {
      const m = this.members().find(x => x.a.id === word.slice(6));
      if (!m || m.ws === ws || a.no.some(n => n.id === m.a.id)) return;
      return this.note({ ws, a }, { no: [...a.no, { id: m.a.id, tag: m.a.tag }].slice(-12) });
    }
    if (word === 'away' || word === 'back') {
      a.away = word === 'away' ? 1 : 0;
      ws.serializeAttachment(a);
      const host = this.members().find(m => m.a.id === this.host);
      // a host who is looking keeps the job
      if (!host || host.a.away) this.elect();
    } else if (a.id !== this.host) return;
    else if (word === 'busy' || word === 'free') {
      if (this.busy === (word === 'busy')) return;
      this.busy = word === 'busy';
      // each report costs a request, the sweep sends what is skipped here
      if (a.pub && Date.now() - this.told > 5000) { this.told = Date.now(); this.tell(a.code, this.members().length); }
    } else if (word.startsWith('kick ')) {
      const m = this.members().find(x => x.a.id === word.slice(5));
      if (!m || m.ws === ws) return;
      this.bans = [...this.bans.filter(t => t !== m.a.tag), m.a.tag].slice(-12);
      this.drop(m.ws, 'kicked');
      for (const x of this.members()) this.note(x, { bans: this.bans });
    }
  }
  push(from, to, text) {
    this.queue.push({ from, to, text });
    this.timer ??= setTimeout(() => this.flush(), TICK);
  }
  // everything said since the last tick goes out as one message: "b", then a line "sender text" for each
  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    const list = this.queue;
    if (!list.length) return;
    this.queue = [];
    const slow = [];
    for (const { ws, a } of this.members()) {
      const deaf = new Set(a.no.map(n => n.id));
      let out = 'b', ok = true;
      for (const q of list) {
        if (q.from === a.id || q.to && q.to !== a.id || deaf.has(q.from)) continue;
        if (out.length > 1 && out.length + q.text.length > CHUNK) { ok = this.give(ws, out); out = 'b'; }
        out += '\n' + q.from + ' ' + q.text;
      }
      if (out.length > 1) ok = this.give(ws, out) && ok;
      if (!ok) slow.push(ws);
    }
    for (const ws of slow) this.drop(ws, 'idle');
  }
  elect() {
    const next = this.members()[0]?.a.id ?? null;
    if (next === this.host) return;
    this.host = next;
    for (const m of this.members()) this.say(m.ws, 'h' + next);
  }
  silence(now) {
    this.checked = now;
    const all = this.members();
    if (all.length < 2) return;
    for (const { ws, a } of all) {
      if (now - this.meter(ws, now).last > QUIET || a.said === 0 && a.met && now - a.met > HELLO) this.drop(ws, 'idle');
    }
  }
  drop(ws, why) {
    this.gone(ws, why === 'idle');
    // said in words too, a close can take seconds to arrive
    this.say(ws, 'x' + CLOSE[why]);
    try { ws.close(CLOSE[why], why); } catch { /* already closed */ }
  }
  // broken: the connection failed, nobody said goodbye
  gone(ws, broken) {
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;
    this.flush();
    ws.serializeAttachment({ ...a, gone: 1 });
    const left = this.members();
    if (broken && a.duel && left.length && !this.held && a.drops < 3) {
      const keep = { ...a, drops: a.drops + 1 };
      this.held = { a: keep, timer: setTimeout(() => { this.held = null; this.lost(keep); }, HOLD) };
      for (const m of left) this.say(m.ws, 'z' + a.id);
      if (a.id === this.host) this.elect();
      return this.tell(a.code, null, a.ticket);
    }
    for (const m of left) this.say(m.ws, 'l' + a.id);
    if (a.id === this.host) this.elect();
    if (left.length === 1) this.note(left[0], { solo: Date.now() });
    if (!left.length) { this.forget(); this.busy = false; this.ctx.storage.deleteAlarm(); }
    this.tell(a.code, a.pub ? left.length : null, a.ticket);
  }
  webSocketClose(ws, code) { this.gone(ws, code !== 1000 && code !== 1001); try { ws.close(1000); } catch { /* already closed */ } }
  webSocketError(ws) { this.gone(ws, true); }

  async alarm() {
    const now = Date.now();
    for (const { ws, a } of this.members()) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0;
      if (now - Math.max(a.at, ping, this.meters.get(ws)?.last || 0) > DEAD || now - a.at > LIFE || a.solo && now - a.solo > ALONE) this.drop(ws, 'idle');
    }
    const all = this.members();
    if (!all.length) return;
    if (all[0].a.pub) this.tell(all[0].a.code, all.length);
    await this.ctx.storage.setAlarm(now + (all.length > 1 || all[0].a.pub ? SWEEP : SWEEP_ALONE));
  }
}
