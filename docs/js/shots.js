// The pictures of the app: one at a time, chosen with the tabs above them.

const KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function initShots() {
  const shots = document.querySelector('.shots');
  if (!shots) return;
  const tabs = [...shots.querySelectorAll('[role="tab"]')];
  const figures = [...shots.querySelectorAll('.shot')];
  // without this script there are no tabs, only pictures below each other
  figures.forEach((figure, i) => {
    figure.setAttribute('role', 'tabpanel');
    figure.setAttribute('aria-labelledby', tabs[i].id);
  });

  function select(i, focus = false) {
    tabs.forEach((tab, j) => {
      tab.setAttribute('aria-selected', String(j === i));
      tab.tabIndex = j === i ? 0 : -1;
    });
    figures.forEach((figure, j) => figure.classList.toggle('on', j === i));
    if (focus) tabs[i].focus();
  }

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  shots.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    const n = tabs.length;
    const now = tabs.indexOf(document.activeElement);
    const to = { Home: 0, End: n - 1 }[e.key] ?? (KEYS[e.key] ? (now + KEYS[e.key] + n) % n : undefined);
    if (to === undefined || now === -1) return;
    e.preventDefault();
    select(to, true);
  });
  select(0);
}
