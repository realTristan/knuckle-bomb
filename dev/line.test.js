// node dev/line.test.js <folder that has wrangler or miniflare in node_modules>   a real duel between two pages over relay/,
// where the line of one is cut again and again. With the word silent the line goes dead without closing instead
const fs = require('fs'), path = require('path'), run = require('./run.js'), ROOT = path.join(__dirname, '..');
const { Miniflare, convertV4MiniflareOptions: old = x => x } = require(path.resolve(process.argv[2] || '.', 'node_modules/miniflare'));
const conf = JSON.parse(fs.readFileSync(path.join(ROOT, 'relay/wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const PORT = 9951, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (n, f, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(80)) if (await f()) return; throw Error('timed out: ' + n); };
let steps = 0, relay = null;
const ok = (name, good = true, info = '') => { if (!good) throw Error(name + ' ' + info); steps++; console.log('ok  ' + name + (info && info.length < 40 ? '  (' + info + ')' : '')); };

// the book of the one who came back, with a clock of our own. Seconds played, away, left as the host says, played after
const book = async () => {
  const { Referee } = await import('/js/net/referee.js'), real = performance.now;
  let t = 1e6;
  for (const id of ['x', 'y']) G.players.set(id, { id });
  performance.now = () => t;
  const play = (played, away, left, more, round = 1) => {
    const r = new Referee();
    r.start({ n: 1 }); t += played * 1000;
    const cut = { at: t / 1000 }; t += away * 1000;
    const back = r.back({ round, phase: 'end', win: null, wins: {}, keep: { t: left, dmg: { x: 1e9 } }, cut });
    const again = r.start({ n: round }); t += more * 1000;
    return back && again && r.end({ n: round, win: 'x', why: 'time' });
  };
  // the host slept and never paused
  const on = (played, away, more) => {
    const r = new Referee();
    r.start({ n: 1 }); t += (played + away) * 1000;
    const back = r.back({ round: 1, phase: 'fight', win: null, wins: {}, keep: null }); t += more * 1000;
    return back && r.end({ n: 1, win: 'x', why: 'time' });
  };
  try {
    return {
      slept: on(60, 5, 13) && !on(5, 9, 20),
      honest: play(53, 8, 25, 28) && play(5, 8, 73, 76),
      forged: [1, 0, -5, NaN, 1e9, '0', null].some(left => play(5, 9, left, 20)),
      away: play(5, 58, 1, 4), other: play(58, 1, 1, 4, 2),
    };
  } finally { performance.now = real; G.players.delete('x'); G.players.delete('y'); }
};

run({ url: '?skip=fx,audio,monkes', w: 300, h: 170 }, async (first, errors, { context, base }) => {
  const b0 = await first.evaluate(book);
  ok('a resumed round may run out of time', b0.honest);
  ok('also when the host never noticed the break', b0.slept);
  ok('a forged clock cannot end it early', !b0.forged);
  ok('nor can the time away, or the clock of another round', !b0.away && !b0.other);

  relay = new Miniflare(old({
    name: 'relay', modules: [{ type: 'ESModule', path: 'worker.js', contents: fs.readFileSync(path.join(ROOT, 'relay/worker.js'), 'utf8') }],
    compatibilityDate: conf.compatibility_date, host: '127.0.0.1', port: PORT, cf: false, bindings: { ALLOWED_ORIGIN: base.replace(/\/$/, '') },
    durableObjects: { ROOM: { className: 'Room', useSQLite: true }, LOBBY: { className: 'Lobby', useSQLite: true } },
  }));
  await relay.ready;
  // the page only allows our own relay, so its policy is off here
  const pages = await context.browser().newContext({ bypassCSP: true, viewport: { width: 300, height: 170 } });
  const tab = async n => {
    const p = await pages.newPage();
    p.on('pageerror', e => errors.push(n + e.message));
    p.on('console', m => m.type() == 'error' && !/ERR_|fonts|WebSocket/.test(m.text()) && errors.push(n + m.text().slice(0, 200)));
    await p.addInitScript(() => {
      const W = WebSocket;
      window.socks = []; window.gone = false;
      window.WebSocket = class extends W { constructor(u) { super(gone ? 'ws://127.0.0.1:1/' : u); socks.push(this); this.addEventListener('message', e => { if (this.dead) e.stopImmediatePropagation(); }); }
        // dead: nothing gets through either way, not even the news that it is closed
        send(s) { if (!this.dead) super.send(s); }
        close(...a) { if (!this.dead) super.close(...a); } };
    });
    await p.goto(base + '?skip=fx,audio,monkes&relay=ws://127.0.0.1:' + PORT);
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 60000 });
    return p;
  };
  const A = await tab('A '), B = await tab('B ');
  const see = p => p.evaluate(() => {
    const { n, phase, wins, win, why, turn, pauses, t, len, dmg } = G.rules.duel || {};
    return { me: G.me, host: G.isHost, screen: G.phase, code: G.net.code, hp: Object.fromEntries([...G.players.values()].map(q => [q.id, q.hp])), n, phase, wins, win, why, turn, pauses, t, len, dmg };
  });
  const both = (n, turn) => until('both fight round ' + n, async () => (await Promise.all([see(A), see(B)])).every(d => d.n === n && d.phase === 'fight' && d.turn === turn), 16000);
  const cut = p => p.evaluate(() => socks.at(-1).close(4999));
  const shoot = (p, to) => p.evaluate(to => {
    const me = G.self(), w = G.rules.duel.load[0];
    G.send('shot', { id: me.id, w, o: me.p.toArray(), d: [0, 0, -1], s: 1 });
    G.rules.hit(to, 10, { by: me.id, w });
  }, to);
  const silent = async (A, B, a, b) => {
    const die = (p, shut) => p.evaluate(shut => { window.gone = shut; socks.at(-1).dead = true; }, shut);
    // one is hurt first, long enough ago, and shot at again while nobody hears it
    const round = async (p, q, me, he, turn, secs) => {
      await shoot(q, me); await until('hurt', async () => (await see(q)).hp[me] < 100 && (await see(p)).hp[me] === (await see(q)).hp[me]);
      await wait(2600);
      const was = await see(q), t0 = Date.now();
      await die(p, secs > 0); await wait(900); for (let i = 0; i < 3; i++) await shoot(q, me);
      if (secs) {
        await until('the relay notices', async () => q.evaluate(() => G.net.waiting), 14000);
        ok('the relay notices by itself', true, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); await wait(secs * 1000); await p.evaluate(() => { gone = false; });
      }
      await both(1, turn);
      const x = await see(p), y = await see(q), info = JSON.stringify([x, y].map(d => [d.hp, d.len, d.t, d.dmg, d.wins]));
      ok('same round and score', x.n === y.n && x.host !== y.host && [a, b].every(i => !x.wins[i] && !y.wins[i]), info);
      ok('nobody healed, nobody was shot while away', x.hp[me] === was.hp[me] && y.hp[me] === was.hp[me] && x.hp[he] === y.hp[he] && y.hp[he] === was.hp[he], info);
      ok('same clock and damage, no time won', Math.abs(x.len - y.len) < .1 && Math.abs(x.t - y.t) < 1 && y.len <= was.t + .1 && y.len > was.t - 16 && x.dmg[he] === y.dmg[he], info + ' was ' + was.t);
    };
    await round(A, B, a, b, 2, 0);
    await round(B, A, b, a, 3, 0);
    await round(A, B, a, b, 4, 2);
    await die(B, true);
    await until('A wins', async () => (await see(A)).screen === 'results', 26000);
    ok('never coming back loses the duel', (await see(A)).why === 'left');
  };
  try {
    await A.evaluate(() => G.net.host(false, 'duel'));
    await B.evaluate(c => G.net.join(c), (await see(A)).code);
    await both(1, 1);
    const a = (await see(A)).me, b = (await see(B)).me;

    if (process.argv.includes('silent')) { await silent(A, B, a, b); return console.log(steps + ' checks passed'); }
    await shoot(B, a);
    await until('A is hurt', async () => (await see(B)).hp[a] < 100);
    await wait(2600);
    const was = await see(B);
    await cut(A);
    await until('pause', async () => (await see(B)).phase === 'end');
    ok('the host drops and the other side pauses', (await see(B)).host && (await see(B)).win === null);
    await both(1, 2);
    const x = await see(A), y = await see(B);
    ok('both go on with the same health', [x, y].every(d => d.hp[a] === was.hp[a] && d.hp[b] === 100), x.hp[a] + ' and ' + y.hp[a]);
    ok('the same damage and time', [x, y].every(d => d.dmg[b] === was.dmg[b] && Math.abs(d.len - was.t) < .6), x.len.toFixed(1) + ' s left');
    await wait(400); await cut(A); await both(1, 3); ok('a second time');
    await wait(400); await cut(A); await both(2, 4);
    ok('the third time costs the round', (await see(A)).wins[b] === 1 && (await see(B)).wins[b] === 1);

    await shoot(A, b);
    await until('B is hurt', () => B.evaluate(() => G.self().hp < 100));
    await cut(B); await both(3, 5);
    ok('so does dropping right after a hit', (await see(A)).wins[a] === 1 && (await see(B)).wins[a] === 1);
    await wait(400);
    await B.evaluate(() => { gone = true; socks.at(-1).close(4999); });
    await until('A wins', async () => (await see(A)).screen === 'results', 20000);
    ok('never coming back loses the duel', (await see(A)).why === 'left');
  } catch (e) { console.log(JSON.stringify([await see(A), await see(B)])); throw e; }
  console.log(steps + ' checks passed');
}).finally(async () => { await relay?.dispose(); process.exit(); });
