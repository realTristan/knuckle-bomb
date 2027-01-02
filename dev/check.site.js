// node dev/check.site.js [commit]   does here what the deploy does (.github/workflows), so that a release cannot fail there:
// puts the files that go live in a folder of their own, looks for missing ones, and opens the page under a subfolder.
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  http = require('http'),
  { execFileSync } = require('child_process'),
  { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'),
  BASE = '/monke-madness/',
  TYPES = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.woff2': 'font/woff2',
  };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')),
  bad = [];
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const tar = path.join(dir, 'all.tar'),
  all = path.join(dir, 'all'),
  site = path.join(dir, 'site');
fs.mkdirSync(all);
fs.mkdirSync(site);
execFileSync('git', ['-C', ROOT, 'archive', '-o', tar, process.argv[2] || 'HEAD']);
execFileSync('tar', ['-xf', tar, '-C', all]);
for (const f of fs.readdirSync(all))
  if (['index.html', 'art', 'js', 'lib', 'LICENSES.md'].includes(f) || f.endsWith('.css'))
    fs.renameSync(path.join(all, f), path.join(site, f));
for (const [, f] of fs.readFileSync(path.join(site, 'index.html'), 'utf8').matchAll(/(?:href|src)="([^":]+)"/g))
  if (!fs.existsSync(path.join(site, f))) bad.push('missing ' + f);
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]),
    f = path.join(site, u.slice(BASE.length) || 'index.html');
  if (!u.startsWith(BASE) || !f.startsWith(site) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    bad.push('not found ' + u);
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
server.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (e) => bad.push(e.message));
    p.on('console', (m) => m.type() == 'error' && bad.push(m.text()));
    await p.goto('http://127.0.0.1:' + server.address().port + BASE);
    await p.waitForFunction(() => window.G?.start, null, { timeout: 60000 });
    await p.waitForTimeout(6000);
  } catch (e) {
    bad.push(e.message);
  }
  await b.close();
  for (const x of new Set(bad)) console.log('FAIL  ' + x);
  console.log(bad.length ? 'do not release' : 'SITE OK');
  process.exit(bad.length ? 1 : 0);
});
