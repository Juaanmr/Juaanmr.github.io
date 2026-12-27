const REGISTRY = {
  theme: {
    load: () => import('./modules/theme.js'),
    when: '[data-theme-group],[data-theme-set]',
  },
};
const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function markDocument() {
  root.classList.add('js');
  root.dataset.motion = reduceMotion.matches ? 'reduce' : 'full';
  reduceMotion.addEventListener('change', (event) => {
    root.dataset.motion = event.matches ? 'reduce' : 'full';
  });
}
function enhanceHeader() {
  const header = document.querySelector('[data-header]');
  if (!header || typeof IntersectionObserver !== 'function') {
    return;
  }
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.position = 'absolute';
  sentinel.style.insetBlockStart = '0';
  sentinel.style.inlineSize = '1px';
  sentinel.style.blockSize = '1px';
  document.body.prepend(sentinel);
  const observer = new IntersectionObserver(([entry]) => {
    header.dataset.scrolled = String(!entry.isIntersecting);
  });
  observer.observe(sentinel);
}
function enhanceReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (targets.length === 0) {
    return;
  }
  if (reduceMotion.matches || typeof IntersectionObserver !== 'function') {
    return;
  }
  const fold = window.innerHeight * 0.9;
  const pending = [];
  targets.forEach((element) => {
    if (element.getBoundingClientRect().top > fold) {
      element.dataset.reveal = 'armed';
      pending.push(element);
    }
  });
  if (pending.length === 0) {
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }
      entry.target.dataset.reveal = 'in';
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  pending.forEach((element) => observer.observe(element));
}
function requestedModules() {
  const names = new Set();
  document.querySelectorAll('[data-modules]').forEach((element) => {
    const raw = element.dataset.modules || '';
    raw.split(/[\s,]+/).forEach((name) => {
      if (name !== '') {
        names.add(name);
      }
    });
  });
  return names;
}
function autoDetected(names) {
  Object.keys(REGISTRY).forEach((name) => {
    const entry = REGISTRY[name];
    if (entry.when && document.querySelector(entry.when)) {
      names.add(name);
    }
  });
  return names;
}
function start(name) {
  const entry = REGISTRY[name];
  if (!entry) {
    window.console.warn('[pixelea] módulo desconocido: ' + name);
    return;
  }
  entry.load()
    .then((module) => {
      const init = module.init || (module.default && module.default.init);
      if (typeof init === 'function') {
        init();
      }
    })
    .catch((error) => {
      window.console.error('[pixelea] no se pudo cargar el módulo ' + name, error);
    });
}
function boot() {
  markDocument();
  enhanceHeader();
  enhanceReveal();
  autoDetected(requestedModules()).forEach(start);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
