// node dev/check.names.js   every thing('name') in src/ has a baked model. Without one a grey box stands on the map.
const fs = require('fs'),
  path = require('path');
const SRC = path.join(__dirname, '../src');
const files = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(d + '/' + e.name) : [d + '/' + e.name]));
const all = files(SRC),
  baked = all
    .filter((f) => /\.data\.js$/.test(f))
    .map((f) => fs.readFileSync(f, 'utf8'))
    .join('\n'),
  used = new Map();
for (const f of all.filter((x) => x.endsWith('.ts')))
  for (const [, n] of fs.readFileSync(f, 'utf8').matchAll(/\bthing\('([a-z0-9]+_[A-Za-z0-9_]+)'\s*[,)]/g))
    if (!n.endsWith('_')) used.set(n, path.relative(SRC, f));
const gone = [...used].filter(([n]) => !new RegExp('\\b' + n + '\\b').test(baked));
for (const [n, f] of gone) console.log('FAIL  ' + n + '  (src/' + f + ')');
console.log(gone.length ? gone.length + ' names without a model' : used.size + ' names, all there');
process.exitCode = gone.length ? 1 : 0;
