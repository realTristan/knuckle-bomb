// Every row that scrolls sideways can be pulled with the mouse and turned with its wheel. A finger scrolls by itself
// (the road of rewards has its own, with a glide: rewards.ts, class .rail).

const FAR = 7; // px before a press is a pull and not a click
let pull = null,
  ended = -1e9;

function rowOf(e) {
  for (let q = e.target instanceof Element ? e.target : null; q && q !== document.body; q = q.parentElement) {
    if (q.matches('.rail,input,textarea,[contenteditable]')) {
      return null;
    }
    if (q.scrollWidth > q.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(q).overflowX)) {
      return q;
    }
  }
  return null;
}
function down(e) {
  if (e.pointerType != 'mouse' || e.button) {
    return;
  }
  const row = rowOf(e);
  if (row) {
    pull = { row, x: e.clientX, from: row.scrollLeft, on: false };
  }
}
function move(e) {
  if (!pull) {
    return;
  }
  const by = e.clientX - pull.x;
  if (!pull.on && Math.abs(by) < FAR) {
    return;
  }
  if (!pull.on) {
    pull.on = true;
    document.documentElement.classList.add('pulling');
  }
  pull.row.scrollLeft = pull.from - by;
}
function up() {
  if (pull?.on) {
    ended = performance.now();
    document.documentElement.classList.remove('pulling');
  }
  pull = null;
}
function wheel(e) {
  if (e.ctrlKey || e.deltaX) {
    return;
  }
  const row = rowOf(e);
  // a row that also goes up and down keeps the wheel for that
  if (!row || (row.scrollHeight > row.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(row).overflowY))) {
    return;
  }
  if (e.deltaY < 0 ? row.scrollLeft <= 0 : row.scrollLeft >= row.scrollWidth - row.clientWidth - 1) {
    return;
  }
  e.preventDefault();
  row.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);
}
export function init() {
  addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'blur']) {
    addEventListener(t, up);
  }
  // the click that ends a pull chooses nothing
  addEventListener(
    'click',
    (e) => {
      if (performance.now() - ended < 60) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  addEventListener('dragstart', (e) => {
    if (pull) {
      e.preventDefault();
    }
  });
  addEventListener('wheel', wheel, { passive: false });
}
