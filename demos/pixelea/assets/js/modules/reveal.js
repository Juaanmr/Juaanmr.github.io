const ROOT = document.documentElement;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const SELECTOR = '.reveal';
const FOLD_RATIO = 0.9;
const OBSERVER_OPTIONS = { rootMargin: '0px 0px -12% 0px', threshold: 0.05 };
let observer = null;
function supported() {
  return typeof IntersectionObserver === 'function';
}
function onIntersect(entries) {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) {
      return;
    }
    entry.target.setAttribute('data-reveal', 'in');
    if (observer !== null) {
      observer.unobserve(entry.target);
    }
  });
}
function arm() {
  const targets = document.querySelectorAll(SELECTOR);
  if (targets.length === 0) {
    return;
  }
  const fold = window.innerHeight * FOLD_RATIO;
  const pending = [];
  targets.forEach((element) => {
    if (element.hasAttribute('data-reveal')) {
      return;
    }
    if (element.getBoundingClientRect().top <= fold) {
      return;
    }
    element.setAttribute('data-reveal', 'armed');
    pending.push(element);
  });
  if (pending.length === 0) {
    return;
  }
  if (observer === null) {
    observer = new IntersectionObserver(onIntersect, OBSERVER_OPTIONS);
  }
  pending.forEach((element) => observer.observe(element));
}
function onMotionChange(event) {
  if (!event.matches) {
    return;
  }
  if (observer !== null) {
    observer.disconnect();
    observer = null;
  }
  document.querySelectorAll('[data-reveal]').forEach((element) => {
    element.removeAttribute('data-reveal');
  });
}
export function init() {
  if (ROOT.dataset.revealReady === 'true') {
    return;
  }
  ROOT.dataset.revealReady = 'true';
  if (REDUCED_MOTION.matches || !supported()) {
    return;
  }
  arm();
  if (typeof REDUCED_MOTION.addEventListener === 'function') {
    REDUCED_MOTION.addEventListener('change', onMotionChange);
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
