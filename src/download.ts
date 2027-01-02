// One zipped data file over the network, with a timeout for a silent line and three more tries. Used by assets/ and
// things.ts. Runs on each screen for itself; the caller decides what happens when it gives up (it throws).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// one zipped file of js/data, unzipped by the browser, off the main thread. p: { file, size }, p.got says how far it is
export async function download(p) {
  for (let i = 0; ; i++) {
    try {
      p.got = 0;
      // a line that goes quiet for 15 seconds counts as broken
      const stop = new AbortController();
      let quiet = setTimeout(() => stop.abort(), 15000);
      try {
        const r = await fetch(new URL('js/data/' + p.file, document.baseURI), { signal: stop.signal });
        if (!r.ok || !r.body) {
          throw Error('http ' + r.status);
        }
        const read = r.body.getReader(),
          parts = [];
        for (;;) {
          const { done, value } = await read.read();
          if (done) {
            break;
          }
          clearTimeout(quiet);
          quiet = setTimeout(() => stop.abort(), 15000);
          parts.push(value);
          p.got += value.length;
        }
        if (p.got != p.size) {
          throw Error('got ' + p.got + ' of ' + p.size + ' bytes');
        }
        // unzipped by the browser, off the main thread
        return new Uint8Array(
          await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
        );
      } finally {
        clearTimeout(quiet);
      }
    } catch (e) {
      if (i == 3) {
        throw Error('could not load ' + p.file + ': ' + e.message);
      }
      await sleep(400 * 3 ** i);
    }
  }
}
