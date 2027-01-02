// node dev/relay.test.js <folder that has wrangler or miniflare in node_modules>   runs relay/ for real on this machine and talks to it
// Uses miniflare directly: "wrangler dev" would fetch a file from the internet when it starts.
const fs = require('fs'),
  path = require('path'),
  assert = require('assert');
const { Miniflare, convertV4MiniflareOptions: old = (x) => x } = require(
    path.resolve(process.argv[2] || '.', 'node_modules/miniflare'),
  ),
  ORIGIN = 'http://127.0.0.1:9911',
  SRC = fs.readFileSync(path.join(__dirname, '../relay/worker.js'), 'utf8');
const conf = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../relay/wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''),
);
const relay = (port, script = SRC) =>
  new Miniflare(
    old({
      name: 'relay',
      modules: [{ type: 'ESModule', path: 'worker.js', contents: script }],
      compatibilityDate: conf.compatibility_date,
      host: '127.0.0.1',
      port,
      cf: false,
      bindings: { ALLOWED_ORIGIN: ORIGIN },
      durableObjects: { ROOM: { className: 'Room', useSQLite: true }, LOBBY: { className: 'Lobby', useSQLite: true } },
    }),
  );
const all = [];
let PORT = 9912;
const stop = () => Promise.all(all.map((m) => m.dispose()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  until = async (n, f, ms = 5000) => {
    for (const t = Date.now(); Date.now() - t < ms; await wait(25)) {
      const v = await f();
      if (v) return v;
    }
    throw Error('timed out: ' + n);
  };
// every connection comes from an address of its own, unless the test says which
let home = 0;
function join(p, origin = ORIGIN, v = 1, ip = '192.0.2.' + ++home, mute = false) {
  return new Promise((done) => {
    const s = new WebSocket(`ws://127.0.0.1:${PORT}/${p}${p.includes('?') ? '&' : '?'}v=${v}`, {
      headers: { origin, 'CF-Connecting-IP': ip },
    });
    const c = { s, log: [], lines: [], w: null, code: null, gone: null, host: null, send: (t) => s.send(t) };
    s.onmessage = ({ data: d }) => {
      c.log.push(d);
      if (d[0] === 'q' && !mute) s.send('!q' + d.slice(1));
      if (d[0] === 'w') {
        c.w = JSON.parse(d.slice(1));
        c.host = c.w.host;
        done(c);
      }
      if (d[0] === 'h') c.host = d.slice(1);
      if (d[0] === 'x') c.gone = +d.slice(1);
      if (d[0] === 'b') c.lines.push(...d.split('\n').slice(1));
    };
    s.onclose = (e) => {
      c.gone ??= e.code;
      c.shut = Date.now();
      done(c);
    };
    s.onerror = () => {};
  });
}
const ok = (n) => console.log('ok  ' + n);
(async () => {
  all.push(relay(PORT));
  await all[0].ready;
  const http = 'http://127.0.0.1:' + PORT,
    as = (ip, p = 'quick') => join(p, ORIGIN, 1, ip);
  // who may come in
  const up = {
    Upgrade: 'websocket',
    Connection: 'Upgrade',
    'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
    'Sec-WebSocket-Version': '13',
  };
  assert.equal((await fetch(http + '/quick')).status, 403);
  assert.equal((await fetch(http + '/quick', { headers: { origin: ORIGIN } })).status, 426);
  assert.equal((await fetch(http + '/quick', { method: 'POST', headers: { origin: ORIGIN } })).status, 405);
  for (const o of ['https://evil.example', ORIGIN + '.evil.example', 'null', ''])
    assert.equal((await join('quick', o)).w, null, o);
  assert.equal((await join('quick', 'https://evil.example')).gone, 4010);
  const up_ = await fetch(http + '/up');
  assert.equal(up_.status, 204);
  assert.equal(up_.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await join('quick', ORIGIN, 2)).gone, 4001);
  assert.equal((await join('join?code=BBBBB')).gone, 4002);
  assert.equal((await join('join?code=../..')).gone, 4002);
  ok('origin, version and code checks');
  // private room
  const a = await join('private'),
    b = await join('join?code=' + a.w.code),
    c = await join('join?code=' + a.w.code);
  assert.match(a.w.code, /^[BCDFGHJKMNPQRTVWXY]{5}$/);
  assert.equal(a.w.host, a.w.id);
  assert.equal(b.w.host, a.w.id);
  assert.equal(c.w.ids.length, 2);
  await until('join notes', () => a.log.includes('j' + b.w.id) && a.log.includes('j' + c.w.id));
  ok('private room');
  // one broadcast holds everybody, each line stamped with the true sender
  a.send('*one');
  b.send('*two');
  b.send('*' + c.w.id + ' fake');
  await until('merged', () => c.lines.length === 3);
  assert.deepEqual(c.lines, [a.w.id + ' one', b.w.id + ' two', b.w.id + ' ' + c.w.id + ' fake']);
  assert(c.log.filter((x) => x[0] === 'b').length <= 2);
  assert(!a.lines.some((l) => l.startsWith(a.w.id)));
  b.send('@' + c.w.id + ' sneaky');
  a.send('@' + b.w.id + ' psst');
  await until('direct', () => b.lines.some((l) => l.endsWith('psst')));
  await wait(150);
  assert(!c.lines.some((l) => /psst|sneaky/.test(l)));
  assert.equal(b.gone, null);
  ok('merging, stamps, and only the host speaks to one player');
  b.send('!kick ' + a.w.id);
  b.send('!busy');
  await wait(150);
  assert.equal(a.gone, null);
  // host
  a.send('!away');
  await until('host moves', () => c.host === b.w.id && a.host === b.w.id);
  a.send('!back');
  await wait(100);
  assert.equal(c.host, b.w.id);
  b.s.close();
  await until('next host', () => c.host === a.w.id);
  await until('leave note', () => c.log.includes('l' + b.w.id));
  ok('host hands over and leaves');
  const back = 'join?code=' + a.w.code,
    k = await as('198.51.100.9', back);
  a.send('!kick ' + k.w.id);
  await until('kick', () => k.gone === 4009);
  assert.equal((await as('198.51.100.9', back)).gone, 4009);
  const fine = await as('198.51.100.10', back);
  assert(fine.w);
  ok('host can remove a player, who cannot walk back in');
  // blocking: the relay stops passing on what that player says, also after a reconnect
  const t1 = await as('198.51.100.20', back);
  c.send('!block ' + t1.w.id);
  await wait(80);
  t1.send('*rude');
  await until('others hear it', () => a.lines.some((l) => l.endsWith('rude')));
  t1.s.close();
  await wait(100);
  const t2 = await as('198.51.100.20', back);
  t2.send('*again');
  await until('others hear it', () => a.lines.some((l) => l.endsWith('again')));
  await wait(100);
  assert(!c.lines.some((l) => /rude|again/.test(l)));
  fine.send('*hello');
  await until('the rest is heard', () => c.lines.some((l) => l.endsWith('hello')));
  assert(![a, c, fine].some((x) => x.log.some((l) => /198\.51|192\.0/.test(l))));
  t2.s.close();
  fine.s.close();
  await wait(100);
  ok('a block holds after a reconnect, and no address reaches anybody');
  // hostile frames
  for (const [bad, code] of [
    ['*' + 'x'.repeat(70000), 4007],
    ['*a\nh' + c.w.id, 4007],
    ['zzz', 4007],
    ['@ x', 4007],
    [new Uint8Array(10), 4007],
  ]) {
    const h = await join('join?code=' + a.w.code);
    h.send(bad);
    await until('closed ' + code, () => h.gone === code);
  }
  const f = await join('join?code=' + a.w.code);
  for (let i = 0; i < 400; i++) f.send('*spam');
  await until('flood', () => f.gone === 4005);
  const g = await join('join?code=' + a.w.code);
  for (let i = 0; i < 40; i++) g.send('!busy');
  await until('control flood', () => g.gone === 4005);
  a.send('*still here');
  await until('others fine', () => c.lines.some((l) => l.endsWith('still here')));
  ok('bad frames and floods are cut off');
  // public rooms fill up, then the next one opens. One address gets ten seats
  a.s.close();
  c.s.close();
  await wait(200);
  const q = [];
  for (let i = 0; i < 13; i++) q.push(await as('198.51.100.' + (i + 1), 'quick'));
  for (const x of q) x.send('*hi');
  assert.equal(new Set(q.slice(0, 12).map((x) => x.w.code)).size, 1);
  assert.notEqual(q[12].w.code, q[0].w.code);
  assert.equal((await join('join?code=' + q[0].w.code)).gone, 4003);
  const ten = [];
  for (let i = 0; i < 11; i++) ten.push(await as('192.0.2.250', 'private'));
  assert(ten[9].w);
  assert.equal(ten[10].gone, 4004);
  for (const x of ten) x.s.close();
  const six = [];
  for (let i = 0; i < 11; i++) six.push(await as('2001:db8:1:2:' + i + '::7', 'private'));
  assert.equal(six[10].gone, 4004);
  assert((await as('2001:db8:1:3::7', 'private')).w);
  for (const x of six) x.s.close();
  ok('twelve a room, ten an address');
  // one home gets two seats in a room, and a place again once one of them has gone quiet
  const own = await as('203.0.113.50', 'private'),
    flat = 'join?code=' + own.w.code,
    h1 = await as('203.0.113.51', flat),
    h2 = await as('203.0.113.51', flat);
  assert(h1.w && h2.w);
  assert.equal((await as('203.0.113.51', flat)).gone, 4003);
  assert((await as('203.0.113.52', flat)).w);
  const talk = setInterval(() => [own, h2].forEach((x) => x.send('*hi')), 400);
  await wait(5200);
  const h3 = await as('203.0.113.51', flat);
  clearInterval(talk);
  assert(h3.w);
  await until('the quiet line makes place', () => h1.gone === 4006);
  assert.equal(h2.gone, null);
  ok('two seats a home in one room');
  const pair = [await as('203.0.113.60'), await as('203.0.113.60'), await as('203.0.113.60')];
  assert(pair.every((x) => x.w));
  assert(pair.filter((x) => x.w.code === pair[0].w.code).length <= 2);
  for (const x of pair) x.s.close();
  ok('the third of a home gets another public room');
  // a line that never says a word to the room, however often it talks to the relay
  const ghost = await join('join?code=' + own.w.code),
    said = await join('join?code=' + own.w.code);
  said.send('*hi');
  const noise = setInterval(() => {
    own.send('*hi');
    said.send('!back');
    if (!ghost.gone) ghost.send('!back');
  }, 1200);
  await until('ghost out', () => ghost.gone === 4006, 14000);
  clearInterval(noise);
  assert.equal(said.gone, null);
  for (const x of [own, h2, h3, said]) x.s.close();
  ok('a connection that never joins in is dropped');
  // a host waits alone without a word, longer than that, and is still there when a friend comes
  const host = await as('203.0.113.70', 'private');
  await wait(11000);
  const pal = await as('203.0.113.70', 'join?code=' + host.w.code);
  for (let i = 0; i < 4; i++) {
    pal.send('*hi');
    await wait(1100);
  }
  host.send('*hi');
  await until('host is heard', () => pal.lines.some((l) => l === host.w.id + ' hi'));
  assert.equal(host.gone, null);
  host.s.close();
  pal.s.close();
  ok('a host who waited alone keeps the room');
  // duels: two seats, a queue of their own, and the code knows what kind of room it is
  const D = 'quick?kind=duel',
    d1 = await as('203.0.113.1', D),
    d2 = await as('203.0.113.2', D),
    d3 = await as('203.0.113.3', D),
    m1 = await as('203.0.113.4');
  assert.equal(d1.w.kind, 'duel');
  assert.equal(d2.w.code, d1.w.code);
  assert.notEqual(d3.w.code, d1.w.code);
  assert.equal(m1.w.kind, 'match');
  assert(![d1, d3].some((x) => x.w.code === m1.w.code));
  assert.equal((await as('203.0.113.5', 'join?code=' + d1.w.code)).gone, 4003);
  const p1 = await as('203.0.113.6', 'private?kind=duel'),
    p2 = await as('203.0.113.7', 'join?kind=match&code=' + p1.w.code);
  assert.equal(p2.w.kind, 'duel');
  assert.equal((await as('203.0.113.8', 'join?code=' + p1.w.code)).gone, 4003);
  ok('duel rooms hold two and never mix with matches');
  // a broken connection: the seat is kept for the one who holds the key. 4999 stands for any end that is not a goodbye
  assert.match(p1.w.key, /^[A-Za-z0-9]{24}$/);
  assert(!p2.log.some((l) => l.includes(p1.w.key)) && !p1.log.some((l) => l.includes(p2.w.key)));
  const again = (k, ip = '203.0.113.6') => as(ip, 'join?code=' + p1.w.code + '&key=' + k);
  p1.s.close(4999);
  await until('seat kept', () => p2.log.includes('z' + p1.w.id) && p2.host === p2.w.id);
  assert(!p2.log.includes('l' + p1.w.id));
  assert.equal((await again('x'.repeat(24))).gone, 4003);
  assert.equal((await as('203.0.113.9', 'join?code=' + p1.w.code)).gone, 4003);
  let p3 = await again(p1.w.key);
  assert.equal(p3.w.id, p1.w.id);
  assert.equal(p3.w.host, p2.w.id);
  await until('back', () => p2.log.includes('j' + p1.w.id));
  // the old connection still looks open: the new one takes over
  const p4 = await again(p1.w.key);
  assert.equal(p4.w.id, p1.w.id);
  await until('old one closed', () => p3.gone);
  assert.equal(p4.w.host, p2.w.id);
  await until('told again', () => p2.log.filter((l) => l === 'z' + p1.w.id).length === 2);
  p4.send('*hey');
  await until('heard', () => p2.lines.some((l) => l === p1.w.id + ' hey'));
  p4.s.close(4999);
  await wait(150);
  p3 = await again(p1.w.key);
  assert(p3.w);
  p3.s.close(4999);
  await until('three times is enough', () => p2.log.includes('l' + p1.w.id));
  assert.equal((await as('203.0.113.7', 'join?code=' + d3.w.code)).w.kind, 'duel');
  // nobody came back in time
  const d4 = await join('join?code=' + p1.w.code, ORIGIN, 1, '203.0.113.10');
  assert(d4.w);
  d4.s.close(4999);
  await until('kept', () => p2.log.includes('z' + d4.w.id));
  await wait(3000);
  assert(!p2.log.includes('l' + d4.w.id));
  await until('given up', () => p2.log.includes('l' + d4.w.id), 9000);
  // a goodbye ends it at once
  d2.s.close(1000);
  await until('left', () => d1.log.includes('l' + d2.w.id));
  assert(!d1.log.includes('z' + d2.w.id));
  ok('a duellist can come back, three times, within ten seconds');
  // sleep: with nothing said for a while the object is put away and must wake up knowing everything
  for (const x of q) x.lines.length = 0;
  await wait(13000);
  q[1].send('*awake');
  await until('after sleep', () => q[2].lines.some((l) => l === q[1].w.id + ' awake'));
  q[0].s.close();
  await until('host after sleep', () => q[3].host === q[1].w.id);
  q[2].send('ping');
  await until('pong', () => q[2].log.includes('pong'));
  ok('works after hibernation');
  // somebody silent in a busy room is dropped
  const t = setInterval(() => {
    for (const i of [1, 2, 3]) q[i].send('*tick');
  }, 400);
  await until('silent ones out', () => q[4].gone === 4006 && q[5].gone === 4006, 14000);
  clearInterval(t);
  assert.equal(q[1].gone, null);
  ok('silent players dropped');
  // somebody who never reads what they get, and a shortened clock for the long limits
  let quick = SRC;
  for (const [was, is] of [
    ['LIFE = 3 * 3600000', 'LIFE = 6000'],
    ['ALONE = 1800000', 'ALONE = 1500'],
    ['const SWEEP = 60000', 'const SWEEP = 1000'],
    ['SWEEP_ALONE = 300000', 'SWEEP_ALONE = 1000'],
    ['UNREAD = 4000000', 'UNREAD = 1200000'],
  ]) {
    assert(quick.includes(was), was);
    quick = quick.replace(was, is);
  }
  PORT = 9914;
  all.push(relay(PORT, quick));
  await all[1].ready;
  const m = [await join('private')],
    lone = await join('private');
  for (let i = 0; i < 5; i++) m.push(await join('join?code=' + m[0].w.code));
  const deaf = await join('join?code=' + m[0].w.code, ORIGIN, 1, '192.0.2.249', true);
  for (let i = 0; i < 5; i++) {
    for (const x of m) x.send('*' + 'y'.repeat(60000));
    await wait(120);
  }
  await until('deaf one out', () => deaf.gone === 4006);
  assert(
    m.every((x) => !x.gone),
    m.map((x) => x.gone).join(),
  );
  ok('a player who does not read is dropped, the others stay');
  await until('lone room ends', () => lone.gone === 4006, 6000);
  assert(!m[0].gone);
  const beat = setInterval(() => {
    for (const x of m) if (!x.gone) x.send('*t');
  }, 300);
  await until('life ends', () => m.every((x) => x.gone === 4006), 12000);
  clearInterval(beat);
  ok('waiting rooms and long connections end');
  console.log('all good');
})()
  .catch((e) => {
    console.log('FAILED', e.stack);
    process.exitCode = 1;
  })
  .finally(async () => {
    await stop();
    process.exit();
  });
