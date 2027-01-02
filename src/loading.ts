// The one way to wait, used by everything that fetches: tries() asks again after a pause, waiting() is the small look
// with the spinning banana and a bar where there is a number (styles: .wait and .banana in style.css), and atOnce is
// where a part says which meshes its mode shows from the first moment, so the curtain of maps.ts can fetch and await them.
// Imports nothing, so any part may use it. Runs on each screen for itself.
// Careful: nothing that is waited for may keep anybody waiting for ever or stay invisible: every wait has a time limit
// or a Back button, and what is not here yet has a stand in.
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// f again after a failure, each pause three times as long as the one before
export async function tries<T>(f: () => Promise<T>, n = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await f();
    } catch (e) {
      if (i >= n) {
        throw e;
      }
      await sleep(300 * 3 ** i);
    }
  }
}

const BANANA =
  '<svg class="banana" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#1c1230" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M46 8l8 2-2 8c8 20-8 40-34 38-6 0-10-3-10-6s3-4 8-4c18-2 28-14 30-30z" fill="#ffcb1f"/><path d="M50 18c1 17-12 30-30 31"/></svg>';

// words may be ''. bar(0..1) shows the bar, which is left out while there is no number
export function waiting(words = 'Loading') {
  const el = document.createElement('div');
  el.className = 'wait';
  el.setAttribute('role', 'status');
  el.innerHTML = `${BANANA}<div class="waitbar" hidden><i></i></div><span></span>`;
  const bar = el.children[1] as HTMLElement,
    text = el.lastChild as HTMLElement;
  text.textContent = words;
  return {
    el,
    bar(k: number) {
      bar.hidden = false;
      (bar.firstChild as HTMLElement).style.width = Math.round(Math.max(0, Math.min(1, k)) * 100) + '%';
    },
    say(t: string) {
      text.textContent = t;
    },
  };
}

/** mesh names a mode shows from its first moment, see maps.ts */
export const atOnce: ((mode: string) => string[])[] = [];
