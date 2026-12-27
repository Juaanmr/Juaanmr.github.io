const DRAWER_SELECTOR = '#v-nav-drawer';
const OPEN_SELECTOR = '[data-nav-toggle]';
const CLOSE_SELECTOR = '[data-nav-close]';
const INLINE_NAV_QUERY = '(min-width: 56rem)'; // 56rem desde el 28/09/2026 (cinco entradas), igual que components.css
function syncButtons(expanded) {
  document.querySelectorAll(OPEN_SELECTOR).forEach((button) => {
    button.setAttribute('aria-expanded', String(expanded));
  });
}
function onBackdropClick(event, dialog) {
  if (event.target !== dialog) {
    return;
  }
  const box = dialog.getBoundingClientRect();
  const inside = event.clientX >= box.left
    && event.clientX <= box.right
    && event.clientY >= box.top
    && event.clientY <= box.bottom;
  if (!inside) {
    dialog.close();
  }
}
export function init() {
  const dialog = document.querySelector(DRAWER_SELECTOR);
  if (!dialog || dialog.dataset.drawerReady === 'true') {
    return;
  }
  if (typeof dialog.showModal !== 'function') {
    return;
  }
  dialog.dataset.drawerReady = 'true';
  document.querySelectorAll(OPEN_SELECTOR).forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => {
      if (dialog.open) {
        return;
      }
      dialog.showModal();
      syncButtons(true);
    });
  });
  dialog.querySelectorAll(CLOSE_SELECTOR).forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('click', (event) => onBackdropClick(event, dialog));
  dialog.addEventListener('close', () => syncButtons(false));
  dialog.addEventListener('cancel', () => syncButtons(false));
  dialog.addEventListener('click', (event) => {
    const link = event.target.closest ? event.target.closest('a[href]') : null;
    if (link) {
      dialog.close();
    }
  });
  syncButtons(false);
  const wide = window.matchMedia(INLINE_NAV_QUERY);
  const onWide = (event) => {
    if (event.matches && dialog.open) {
      dialog.close();
    }
  };
  if (typeof wide.addEventListener === 'function') {
    wide.addEventListener('change', onWide);
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
