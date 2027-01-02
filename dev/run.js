// const run=require('./run.js');run({url:'?mode=practice&skip=bots',w:1100,h:620},async(p,errors)=>{...})  boots the game headless, waits for G.ready
const { chromium } = require('playwright'),
  serve = require('./serve.js');
const fs = require('fs'); // only 3 browsers at once on this machine, everyone queues here
// await slot() gives back a function that frees the place. run() frees it as soon as its browser closes
const held = new Set();
process.on('exit', () => {
  for (const f of held)
    try {
      fs.unlinkSync(f);
    } catch {}
});
// KB_SLOT=3: a place of its own, for the check right before a release
const FIRST = +process.env.KB_SLOT || 0;
const slot = async () => {
  for (;;) {
    for (let i = FIRST; i < Math.max(3, FIRST + 1); i++) {
      const f = '/tmp/kb-slot-' + i;
      try {
        fs.writeFileSync(f, '' + process.pid, { flag: 'wx' });
        const free = () => {
          if (held.delete(f))
            try {
              fs.unlinkSync(f);
            } catch {}
        };
        held.add(f);
        return free;
      } catch {
        try {
          process.kill(+fs.readFileSync(f, 'utf8'), 0);
        } catch (e) {
          if (e.code == 'ESRCH')
            try {
              fs.unlinkSync(f);
            } catch {}
        }
      }
    }
    await new Promise((r) => setTimeout(r, 400));
  }
};
for (const g of ['SIGTERM', 'SIGINT']) process.on(g, () => process.exit(1));
module.exports = async (o, fn) => {
  const free = await slot();
  let s, b;
  const er = [];
  try {
    s = await serve();
    b = await chromium.launch({
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--autoplay-policy=no-user-gesture-required',
      ],
    });
    const c = await b.newContext({ viewport: { width: o.w || 960, height: o.h || 540 } }),
      p = await c.newPage();
    p.on('pageerror', (e) => er.push('page: ' + (e.stack || e.message).slice(0, 500)));
    p.on('console', (m) => m.type() == 'error' && !/fonts|ERR_/.test(m.text()) && er.push(m.text().slice(0, 500)));
    await p.goto(`http://127.0.0.1:${s.address().port}/${o.url || ''}`);
    await p.waitForFunction(() => window.G && G.ready, null, { timeout: 60000 });
    // the game holds its clock until the models of a map are in. A test that steps the frames itself would stand still
    if (!o.hold) await p.evaluate(() => Object.defineProperty(G, 'held', { get: () => false, set() {} }));
    await fn(p, er, { context: c, base: `http://127.0.0.1:${s.address().port}/` });
  } catch (e) {
    er.push('test: ' + e.message.slice(0, 600));
  } finally {
    await b?.close().catch(() => {});
    s?.close();
    free();
  }
  console.log(er.length ? 'ERRORS\n' + [...new Set(er)].slice(0, 12).join('\n') : 'no errors');
};
module.exports.slot = slot;
