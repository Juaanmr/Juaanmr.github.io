const STORAGE_KEY = 'pixelea_theme';
const MODES = ['light', 'dark', 'system'];
const NAMES = {
  light: 'Tema claro activado',
  dark: 'Tema oscuro activado',
  system: 'Tema del sistema activado',
};
const root = document.documentElement;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
function readStoredMode() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    raw = null;
  }
  return raw === 'light' || raw === 'dark' ? raw : 'system';
}
function storeMode(mode) {
  try {
    if (mode === 'system') {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
  } catch (error) {
  }
}
function resolve(mode) {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  return darkQuery.matches ? 'dark' : 'light';
}
function paint(mode) {
  const theme = resolve(mode);
  root.setAttribute('data-theme-switching', '');
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-theme-choice', mode);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', theme);
  }
  void window.getComputedStyle(root).getPropertyValue('--surface');
  window.requestAnimationFrame(() => {
    root.removeAttribute('data-theme-switching');
  });
}
const OPT_SELECTOR = '[data-theme-opt],[data-theme-set]';
const GROUP_SELECTOR = '[data-theme-group],[role="radiogroup"]';
const STATUS_SELECTOR = '[data-theme-status],#v-theme-status';
function modeOf(option) {
  if (!option) {
    return '';
  }
  return option.dataset.themeOpt || option.dataset.themeSet || '';
}
function themeGroups() {
  const found = [];
  document.querySelectorAll(OPT_SELECTOR).forEach((option) => {
    const group = option.closest(GROUP_SELECTOR);
    if (group && !found.includes(group)) {
      found.push(group);
    }
  });
  return found;
}
function syncControls(mode) {
  const options = document.querySelectorAll(OPT_SELECTOR);
  options.forEach((option) => {
    const isCurrent = modeOf(option) === mode;
    option.setAttribute('aria-pressed', String(isCurrent));
    if (option.getAttribute('role') === 'radio') {
      option.setAttribute('aria-checked', String(isCurrent));
    }
    option.tabIndex = isCurrent ? 0 : -1;
  });
}
function announce(mode) {
  const status = document.querySelector(STATUS_SELECTOR);
  if (status) {
    status.textContent = NAMES[mode] || '';
  }
}
let currentMode = 'system';
function apply(mode, options) {
  const next = MODES.includes(mode) ? mode : 'system';
  currentMode = next;
  paint(next);
  syncControls(next);
  if (options && options.announce) {
    announce(next);
  }
}
function onSystemChange() {
  if (currentMode === 'system') {
    paint('system');
  }
}
function onStorage(event) {
  if (event.key !== null && event.key !== STORAGE_KEY) {
    return;
  }
  apply(readStoredMode(), { announce: false });
}
function onKeydown(event) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key)) {
    return;
  }
  const group = event.currentTarget;
  const options = Array.from(group.querySelectorAll(OPT_SELECTOR));
  const index = options.indexOf(document.activeElement);
  if (index === -1) {
    return;
  }
  event.preventDefault();
  let target;
  if (event.key === 'Home') {
    target = options[0];
  } else if (event.key === 'End') {
    target = options[options.length - 1];
  } else {
    const step = (event.key === 'ArrowRight' || event.key === 'ArrowDown') ? 1 : -1;
    target = options[(index + step + options.length) % options.length];
  }
  const mode = modeOf(target);
  if (mode === '') {
    return;
  }
  storeMode(mode);
  apply(mode, { announce: true });
  target.focus();
}
function onClick(event) {
  const option = event.target.closest(OPT_SELECTOR);
  if (!option) {
    return;
  }
  const mode = modeOf(option);
  if (mode === '') {
    return;
  }
  storeMode(mode);
  apply(mode, { announce: true });
}
export function init() {
  if (root.dataset.themeReady === 'true') {
    return;
  }
  root.dataset.themeReady = 'true';
  apply(readStoredMode(), { announce: false });
  themeGroups().forEach((group) => {
    group.hidden = false;
    group.addEventListener('click', onClick);
    group.addEventListener('keydown', onKeydown);
  });
  if (typeof darkQuery.addEventListener === 'function') {
    darkQuery.addEventListener('change', onSystemChange);
  }
  window.addEventListener('storage', onStorage);
}
export default { init };
