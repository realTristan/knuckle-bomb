// node dev/serve.js [port] [--built]   the game on this machine.
// Without --built it serves the sources: /js/x.js comes from src/x.ts with its types taken out, so nothing has to be built
// first and tests may import single files. With --built it serves the page as it goes live (run dev/build.js before).
const http = require('http'),
  zlib = require('zlib'),
  fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');
const { transformSync } = require('esbuild');
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
};

// the page only runs scripts its security policy knows, so an edited import map needs its new hash in the same file
function checkPolicy(file) {
  const html = fs.readFileSync(file, 'utf8');
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
  if (!policy) throw new Error(file + ' has no Content-Security-Policy');
  for (const [, code] of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    const want = 'sha256-' + crypto.createHash('sha256').update(code).digest('base64');
    if (!policy.includes(`'${want}'`))
      throw new Error(`${file}: an inline script does not match the policy. Put '${want}' in script-src`);
  }
}

const ready = new Map();
// one TypeScript file as the browser wants it. Kept until the file changes
function script(file) {
  const at = fs.statSync(file).mtimeMs,
    old = ready.get(file);
  if (old?.at === at) return old.code;
  const code = Buffer.from(
    transformSync(fs.readFileSync(file, 'utf8'), {
      loader: 'ts',
      target: 'es2022',
      sourcefile: path.relative(ROOT, file),
      sourcemap: 'inline',
    }).code.replace(/((?:from|import)\s*\(?\s*)(["'`])(\.{1,2}\/[^"'`\n]*?)\.ts\2/g, '$1$2$3.js$2'),
  );
  ready.set(file, { at, code });
  return code;
}

// what an address means among the sources
function source(url) {
  if (url === '/' || url === '/index.html') return path.join(ROOT, 'src/index.html');
  const styles = /^\/([\w.-]+\.css)$/.exec(url);
  if (styles) return path.join(ROOT, 'src/styles', styles[1]);
  const code = /^\/js\/(.+)\.js$/.exec(url);
  if (code)
    for (const end of ['.ts', '.js']) {
      const file = path.join(ROOT, 'src', code[1] + end);
      if (fs.existsSync(file)) return file;
    }
  return path.join(ROOT, url);
}

module.exports = (port = 0, { built = process.env.KB_BUILT === '1' } = {}) => {
  if (!built) checkPolicy(path.join(ROOT, 'src/index.html'));
  const server = http.createServer((ask, answer) => {
    const url = path.posix.normalize(decodeURIComponent(ask.url.split('?')[0]).replace(/\/$/, '/index.html'));
    const file = built ? path.join(ROOT, url) : source(url);
    if (!file.startsWith(ROOT + path.sep)) return answer.writeHead(403).end();
    let body;
    try {
      body = file.endsWith('.ts') ? script(file) : fs.readFileSync(file);
    } catch (e) {
      if (e.code !== 'ENOENT' && e.code !== 'EISDIR') console.error(e.message);
      return answer.writeHead(404).end();
    }
    // the real relay only takes pages from the real site, so here online play is off. Use ?net=local or ?relay=ws://127.0.0.1:...
    if (file === path.join(ROOT, 'src/config.ts')) body = Buffer.from("export const RELAY_URL = '';");
    const type = TYPES[file.endsWith('.ts') ? '.js' : path.extname(file)] || 'application/octet-stream';
    const head = { 'content-type': type, 'cache-control': 'no-store' };
    if (/javascript|css|html/.test(type) && /gzip/.test(ask.headers['accept-encoding'])) {
      body = zlib.gzipSync(body, { level: 5 });
      head['content-encoding'] = 'gzip';
    }
    head['content-length'] = body.length;
    answer.writeHead(200, head).end(body);
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)));
};
if (require.main === module) {
  const args = process.argv.slice(2);
  module
    .exports(+args.find((a) => /^\d+$/.test(a)) || 8080, { built: args.includes('--built') })
    .then((s) => console.log('http://127.0.0.1:' + s.address().port));
}
