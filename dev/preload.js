// node dev/preload.js : writes the preload list of index.html. Everything main.js imports, directly or not.
// Parts that are only fetched when somebody plays them (import() in the code) stay out.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const seen = new Set();
const walk = f => {
  if (seen.has(f)) return;
  seen.add(f);
  const s = fs.readFileSync(path.join(R, f), 'utf8'), dir = path.posix.dirname(f);
  // main.js fetches the parts of the game one by one, all of them at the start
  if (f == 'js/main.js') for (const m of s.matchAll(/import\('(\.[^']+)'\)/g)) walk(path.posix.join(dir, m[1]));
  for (const m of s.matchAll(/^\s*(?:import|export)\s*(?:[^'"();]*?from\s*)?['"](\.[^'"]+)['"]/gm)) walk(path.posix.join(dir, m[1]));
};
walk('js/main.js');
const list = [...seen].filter(f => f != 'js/main.js').sort();
module.exports = list;
if (require.main === module) {
  const file = path.join(R, 'index.html');
  let h = fs.readFileSync(file, 'utf8');
  const old = [...h.matchAll(/<link rel="modulepreload" href="(js\/[^"]+)">\n/g)], at = old[0].index;
  for (const m of old) h = h.replace(m[0], '');
  h = h.slice(0, at) + list.map(f => `<link rel="modulepreload" href="${f}">\n`).join('') + h.slice(at);
  fs.writeFileSync(file, h);
  console.log(list.length + ' files');
}
