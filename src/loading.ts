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
  '<svg class="banana" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#1c1230" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M13 9h9c0 18 13 29 34 25 6-1 8 6 4 11C45 66 8 58 8 27c0-7 2-14 5-18z" fill="#ffcb1f"/><path d="M13 9l1-6h7l1 6M16 27c1 15 14 24 30 22"/></svg>';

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
