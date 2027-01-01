// Knuckle Bomb relay. Passes messages between the players of one room and does nothing else with them.
// Runs on the Cloudflare Workers free plan. Nothing about players is stored or logged.
import { DurableObject } from 'cloudflare:workers';

const VERSION = '1';
const MAX = 8;                     // players in a room
const PER_IP = 10;                 // open connections from one address
const JOINS = 30;                  // new connections a minute from one address
const MAX_FRAME = 64 * 1024;       // characters in one message
const TICK = 50;                   // ms between broadcasts of a room
const QUIET = 9000;                // ms without a word, in a room with others, before a player is dropped
const DEAD = 75000;                // ms without a ping, in any room
const SWEEP = 60000;
const LETTERS = 'BCDFGHJKMNPQRTVWXY';
const CODE = /^[BCDFGHJKMNPQRTVWXY]{5}$/;
const CLOSE = { version: 4001, missing: 4002, full: 4003, many: 4004, flood: 4005, idle: 4006, bad: 4007, limit: 4008, kicked: 4009 };

const random = (n, abc) => {
  let s = '';
  const top = 256 - 256 % abc.length;
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < top && s.length < n) s += abc[b % abc.length];
  return s;
};
const newCode = () => random(5, LETTERS);
const newId = () => random(12, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789');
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
    if (!env.ALLOWED_ORIGIN || request.headers.get('Origin') !== env.ALLOWED_ORIGIN) return new Response(null, { status: 403 });
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response(null, { status: 426 });
    const url = new URL(request.url), kind = url.pathname.slice(1), q = url.searchParams;
    if (!['quick', 'public', 'private', 'join'].includes(kind)) return new Response(null, { status: 404 });
    if (q.get('v') !== VERSION) return refuse('version');
    const asked = q.get('code') || '', skip = q.get('not') || '';
    if (kind === 'join' && !CODE.test(asked)) return refuse('missing');
    try {
      const seat = await env.LOBBY.get(env.LOBBY.idFromName('lobby'))
        .enter(request.headers.get('CF-Connecting-IP') || '', kind, CODE.test(skip) ? skip : '');
      if (!seat) return refuse('many');
      const code = kind === 'join' ? asked : seat.code;
      // fresh headers only, so nothing the browser sent can pose as ours, and the address goes no further
      return await env.ROOM.get(env.ROOM.idFromName(code)).fetch('https://room/', {
        headers: { Upgrade: 'websocket', 'x-kind': kind, 'x-code': code, 'x-ticket': seat.ticket },
      });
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
  enter(ip, kind, skip) {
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
    return { ticket, code: kind === 'join' ? '' : kind === 'quick' ? this.pick(now, skip) : newCode() };
  }
  pick(now, skip) {
    let best = null;
    for (const [code, r] of this.rooms) {
      if (now - r.t > 200000) { this.rooms.delete(code); this.ctx.storage.delete('r:' + code); continue; }
      if (code !== skip && r.n < MAX && !r.busy && (!best || r.n > this.rooms.get(best).n)) best = code;
    }
    // hold the seat until the room reports its real count
    if (best) this.rooms.get(best).n++;
    else this.rooms.set(best = newCode(), { n: 1, busy: false, t: now });
    return best;
  }
  leave(ticket) {
    const ip = this.tickets.get(ticket), a = this.ips.get(ip);
    this.tickets.delete(ticket);
    if (a) a.open = Math.max(0, a.open - 1);
  }
  report(code, n, busy, ticket) {
    if (ticket) this.leave(ticket);
    if (n === null) return;
    if (!n) { this.rooms.delete(code); this.ctx.storage.delete('r:' + code); return; }
    const r = { n, busy, t: Date.now() };
    this.rooms.set(code, r);
    this.ctx.storage.put('r:' + code, r);
  }
}

// One object per room. Client frames are "*text" for everyone, "@id text" for one player, or "!word" for the room itself.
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
  }
  // oldest first, players who are looking away last
  members() {
    return this.ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => ({ ws, a: ws.deserializeAttachment() }))
      .filter(m => m.a && !m.a.gone).sort((x, y) => x.a.away - y.a.away || x.a.at - y.a.at || (x.a.id < y.a.id ? -1 : 1));
  }
  async fetch(request) {
    const h = request.headers, kind = h.get('x-kind'), code = h.get('x-code'), ticket = h.get('x-ticket'), all = this.members();
    const no = why => { this.tell(code, null, ticket); return refuse(why); };
    if (kind === 'join' && !all.length) return no('missing');
    if (all.length >= MAX || kind === 'private' && all.length) return no('full');
    const [client, ws] = Object.values(new WebSocketPair());
    const pub = all.length ? all[0].a.pub : kind !== 'private';
    const at = all.reduce((t, m) => Math.max(t, m.a.at + 1), Date.now());
    const a = { id: newId(), at, away: 0, pub, code, ticket };
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(a);
    this.flush();
    if (!all.length) { this.host = a.id; this.ctx.storage.setAlarm(Date.now() + SWEEP); }
    ws.send('w' + JSON.stringify({ id: a.id, host: this.host, code, pub, ids: all.map(m => m.a.id) }));
    for (const m of all) this.say(m.ws, 'j' + a.id);
    if (pub) this.tell(code, all.length + 1);
    return new Response(null, { status: 101, webSocket: client });
  }
  tell(code, n, ticket) {
    this.ctx.waitUntil(this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby')).report(code, n, this.busy, ticket).catch(() => {}));
  }
  say(ws, s) { try { ws.send(s); } catch { /* already closed */ } }

  webSocketMessage(ws, text) {
    const a = ws.deserializeAttachment(), now = Date.now();
    if (!a || a.gone) return;
    if (typeof text !== 'string' || text.length > MAX_FRAME || text.includes('\n')) return this.drop(ws, 'bad');
    let m = this.meters.get(ws);
    if (!m) this.meters.set(ws, m = { frames: 120, chars: 400000, t: now, last: now });
    const s = (now - m.t) / 1000;
    m.frames = Math.min(120, m.frames + s * 15) - 1;
    m.chars = Math.min(400000, m.chars + s * 48000) - text.length;
    m.t = m.last = now;
    if (m.frames < 0 || m.chars < 0) return this.drop(ws, 'flood');
    if (text[0] === '*') this.push(a.id, null, text.slice(1));
    else if (text[0] === '@') {
      const i = text.indexOf(' ');
      if (i < 2 || i > 20) return this.drop(ws, 'bad');
      this.push(a.id, text.slice(1, i), text.slice(i + 1));
    } else if (text[0] === '!') this.control(ws, a, text.slice(1, 40));
    else return this.drop(ws, 'bad');
    if (now - this.checked > 2000) this.silence(now);
  }
  control(ws, a, word) {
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
      if (a.pub) this.tell(a.code, this.members().length);
    } else if (word.startsWith('kick ')) {
      const m = this.members().find(x => x.a.id === word.slice(5));
      if (m && m.ws !== ws) this.drop(m.ws, 'kicked');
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
    for (const { ws, a } of this.members()) {
      let out = 'b';
      for (const q of list) if (q.from !== a.id && (!q.to || q.to === a.id)) out += '\n' + q.from + ' ' + q.text;
      if (out.length > 1) this.say(ws, out);
    }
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
    for (const { ws } of all) {
      const m = this.meters.get(ws);
      if (!m) this.meters.set(ws, { frames: 120, chars: 400000, t: now, last: now });
      else if (now - m.last > QUIET) this.drop(ws, 'idle');
    }
  }
  drop(ws, why) {
    this.gone(ws);
    // said in words too, a close can take seconds to arrive
    this.say(ws, 'x' + CLOSE[why]);
    try { ws.close(CLOSE[why], why); } catch { /* already closed */ }
  }
  gone(ws) {
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;
    this.flush();
    ws.serializeAttachment({ ...a, gone: 1 });
    const left = this.members();
    for (const m of left) this.say(m.ws, 'l' + a.id);
    if (a.id === this.host) this.elect();
    if (!left.length) { this.busy = false; this.ctx.storage.deleteAlarm(); }
    this.tell(a.code, a.pub ? left.length : null, a.ticket);
  }
  webSocketClose(ws) { this.gone(ws); try { ws.close(1000); } catch { /* already closed */ } }
  webSocketError(ws) { this.gone(ws); }

  async alarm() {
    const now = Date.now();
    for (const { ws, a } of this.members()) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0;
      if (now - Math.max(a.at, ping, this.meters.get(ws)?.last || 0) > DEAD) this.drop(ws, 'idle');
    }
    const all = this.members();
    if (!all.length) return;
    if (all[0].a.pub) this.tell(all[0].a.code, all.length);
    await this.ctx.storage.setAlarm(now + SWEEP);
  }
}
