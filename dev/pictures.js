// Every stored picture of the game and the README, taken in the game and put into place: node dev/pictures.js [name ...]
// A name is a poster (match, zombie, docs/home ...), a map, or a whole set: modes maps story cards. None named: all of them
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { execFileSync } = require('child_process');
process.chdir(path.join(__dirname, '..'));
const names = (dir) =>
  fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.webp'))
    .map((f) => f.replace('.webp', ''));
const MODES = [...names('art'), 'docs/match', 'docs/duel', 'docs/home', 'docs/locker'],
  MAPS = names('art/maps');
const want = process.argv.slice(2),
  all = (set, list) => (!want.length || want.includes(set) ? list : list.filter((n) => want.includes(n)));
const modes = all('modes', MODES),
  maps = all('maps', MAPS),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-'));
const shoot = (script, ...list) => execFileSync('node', ['dev/' + script, tmp, ...list], { stdio: 'inherit' });
const missing = [];
const place = (from, to) => {
  const f = path.join(tmp, from);
  if (fs.existsSync(f)) fs.copyFileSync(f, to);
  else missing.push(to);
};

// the menus come second: they show the new posters
for (const docs of [false, true]) {
  const list = modes.filter((id) => id.startsWith('docs/') == docs);
  if (!list.length) continue;
  shoot('art.shot.js', ...list);
  for (const id of list)
    place(docs ? id.replace('/', '_') + '.jpg' : id + '.webp', docs ? id + '.jpg' : `art/${id}.webp`);
}
// of the three shots of a map the first, from above, shows it best. The others stay behind
if (maps.length) {
  shoot('map.shot.js', ...maps);
  for (const id of maps) place(id + '.webp', `art/maps/${id}.webp`);
}
if (!want.length || want.includes('story')) {
  const list = names('art/story');
  shoot('story.shot.js');
  for (const id of list) place(id + '.webp', `art/story/${id}.webp`);
}
if (!want.length || want.includes('cards')) {
  const list = names('art/ex');
  shoot('extras.shot.js');
  for (const id of list) place(id + '.webp', `art/ex/${id}.webp`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(missing.length ? 'NOT TAKEN ' + missing.join(' ') : 'all in place');
