// node dev/check.start.js ["mode map,mode map"]   does the game start? Plays two and a half seconds of each and fails on
// any error. KB_BUILT=1 checks the built page, which is what goes live. The one check every release waits for.
// Careful: G.maps.go(mode, map) fetches the map. G.start(mode) does not, and plays the mode on whatever is loaded.
const run = require('./run.js');
const LIST = process.argv[2] || 'match city,zombie stop,zombie subway,horror forest';
run({ w: 640, h: 360, url: '?skip=audio' }, async (p) => {
  for (const pair of LIST.split(',')) {
    const [mode, map] = pair.trim().split(' ');
    await p.evaluate(([m, id]) => G.maps.go(m, id), [mode, map]);
    await p.waitForFunction((m) => G.mode == m && G.time > 0, mode, { timeout: 40000 });
    await p.waitForTimeout(2500);
    console.log('pass  ' + pair + '  ' + (await p.evaluate(() => G.players.size + ' players, ' + G.phase)));
    await p.evaluate(() => G.leave());
    await p.waitForTimeout(500);
  }
});
