// Small DOM makers that the locker and the shop screens share. No state, imports nothing, anybody may use it.
// Text is always set as textContent, never as HTML: names typed by players go through here (see names.ts).

/** An element with a class and a text, the text left out when null. */
export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string | number,
): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (text != null) {
    e.textContent = String(text);
  }
  return e;
};

/** An element filled with HTML. Only for icons and markup of our own, never for anything a player typed. */
export const html = <K extends keyof HTMLElementTagNameMap = 'span'>(
  markup: string,
  cls?: string,
  tag?: K,
): HTMLElementTagNameMap[K] => {
  const e = el((tag || 'span') as K, cls);
  e.innerHTML = markup;
  return e;
};

/** A whole number as players read it: 12,345. */
export const num = (n: number) => Math.round(n).toLocaleString('en-US');
