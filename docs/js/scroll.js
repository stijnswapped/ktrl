// Smooth wheel scrolling with Lenis (js/vendor, MIT). Only for a mouse or a
// trackpad, and not with reduced motion: then the browser scrolls by itself.
// Keys, touch and the scrollbar stay the browser's own in every case.

const LERP = 0.13; // how much of the way is covered per frame; higher is tighter
const JUMP_S = 1;
const easeOut = (t) => 1 - (1 - t) ** 4;

const still = matchMedia('(prefers-reduced-motion: reduce)');
const wheel = matchMedia('(any-hover: hover) and (any-pointer: fine)');
let lenis = null;

/** Brings an element under the bar, the way the page scrolls right now. */
export function goTo(el) {
  if (lenis) lenis.scrollTo(el, { duration: JUMP_S, easing: easeOut });
  else el.scrollIntoView();
}

/** A link within the page: scroll there, and let the address and the focus follow. */
function onLink(e) {
  const link = e.target.closest?.('a[href^="#"]');
  if (!lenis || !link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  e.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  dispatchEvent(new HashChangeEvent('hashchange'));
  goTo(target);
  if (!target.matches('a, button, input, summary, [tabindex]')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/** Lenis comes as a classic script, not as a module. */
function load() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./vendor/lenis.min.js', import.meta.url).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error('could not load Lenis'));
    document.head.append(script);
  });
}

async function start() {
  if (!globalThis.Lenis) await load();
  if (still.matches || lenis) return;
  lenis = new globalThis.Lenis({ autoRaf: true, lerp: LERP, allowNestedScroll: true });
}

function stop() {
  lenis?.destroy();
  lenis = null;
}

export async function initScroll() {
  document.addEventListener('click', onLink);
  still.addEventListener('change', () => (still.matches ? stop() : wheel.matches && start()));
  if (!still.matches && wheel.matches) await start();
}
