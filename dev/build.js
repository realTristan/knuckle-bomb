// npm run build   makes what goes live out of src/: js/app/*.js, js/beat.js, app-*.css and index.html. Commit the result:
// pages are served straight from the repository, nothing is built on the server.
// The page loads few big files instead of hundreds of small ones. Maps, modes and skins stay apart and come when needed.
const esbuild = require('esbuild'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  OUT = path.join(ROOT, 'js/app');
const at = (...p) => path.join(ROOT, ...p);
const shared = {
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'eof',
  logLevel: 'warning',
};

// files that must be there before the game can start: the parts of main.ts come along in it
function atStart(meta, main) {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const i of meta.outputs[file].imports) if (i.kind === 'import-statement') walk(i.path);
  };
  walk(main);
  seen.delete(main);
  return [...seen];
}

// main.ts asks for the parts of the game one by one. All of them are needed at the start anyway, so they travel in one file
const together = {
  name: 'together',
  setup(b) {
    b.onLoad({ filter: /src[\\/]main\.ts$/ }, ({ path: file }) => {
      let n = 0,
        head = '';
      const text = fs
        .readFileSync(file, 'utf8')
        .replace(/(\w+: \(\) => )import\((['"][^'"]+['"])\)/g, (_, key, from) => {
          head += `import * as part${n} from ${from};\n`;
          return `${key}Promise.resolve(part${n++})`;
        });
      if (!n) throw new Error('src/main.ts has no list of parts any more, adjust dev/build.js');
      return { contents: head + text, loader: 'ts' };
    });
  },
};

async function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  const { metafile } = await esbuild.build({
    ...shared,
    absWorkingDir: ROOT,
    entryPoints: ['src/main.ts'],
    outdir: 'js/app',
    splitting: true,
    metafile: true,
    plugins: [together],
    alias: { three: at('lib/three.module.min.js') }, // ours, with its two changes, never the one of node_modules
    entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]',
  });
  await esbuild.build({ ...shared, format: 'iife', entryPoints: [at('src/beat.ts')], outfile: at('js/beat.js') });

  if (Object.keys(metafile.inputs).some((f) => /node_modules\/three\//.test(f)))
    throw new Error('three.js came from node_modules, not from lib/');

  let html = fs.readFileSync(at('src/index.html'), 'utf8');
  const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">\n/g)];
  const css = sheets.map((m) => fs.readFileSync(at('src/styles', m[1]), 'utf8')).join('\n');
  const small = (await esbuild.transform(css, { loader: 'css', minify: true, charset: 'utf8', target: 'chrome110' }))
    .code;
  const main = Object.keys(metafile.outputs).find((f) => metafile.outputs[f].entryPoint === 'src/main.ts');
  const first = atStart(metafile, main);
  const stamp = require('crypto').createHash('sha256').update(small).digest('hex').slice(0, 8);
  // the version stands in the name: the deploy checks that every file the page names is there, and wants no ?version
  for (const f of fs.readdirSync(ROOT)) if (/^app(-\w+)?\.css$/.test(f)) fs.unlinkSync(at(f));
  fs.writeFileSync(at(`app-${stamp}.css`), small);
  sheets.forEach((m, i) => {
    html = html.replace(
      m[0],
      i
        ? ''
        : '<link rel="stylesheet" href="app-' +
            stamp +
            '.css">\n' +
            first.map((f) => `<link rel="modulepreload" href="${f}">\n`).join(''),
    );
  });
  html = html
    .replace(/<script type="importmap">[^]*?<\/script>\n?/, '')
    .replace(/ 'sha256-[^']+'/, '')
    .replace('src="js/main.js"', `src="${main}"`);
  if (!html.includes(main)) throw new Error('src/index.html changed, adjust dev/build.js');
  fs.writeFileSync(at('index.html'), html);

  const size = (list) => Math.round(list.reduce((n, f) => n + metafile.outputs[f].bytes, 0) / 1024);
  console.log(
    `${Object.keys(metafile.outputs).length} files, ${first.length + 1} at the start: ${size([main, ...first])} kB, styles ${Math.round(small.length / 1024)} kB`,
  );
  return { metafile, main, first };
}
module.exports = build;
if (require.main === module)
  build().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
