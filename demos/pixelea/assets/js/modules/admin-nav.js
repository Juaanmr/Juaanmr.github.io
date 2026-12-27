const OPEN_SELECTOR = '[data-admin-drawer-open]';
const CLOSE_SELECTOR = '[data-admin-drawer-close]';
const SIDEBAR_QUERY = '(min-width: 64rem)';
function syncButtons(expanded) {
  document.querySelectorAll(OPEN_SELECTOR).forEach((button) => {
    button.setAttribute('aria-expanded', String(expanded));
  });
}
function onBackdropClick(event, dialog) {
  const panel = dialog.firstElementChild;
  if (!panel || event.target !== dialog) {
    return;
  }
  const box = panel.getBoundingClientRect();
  const inside = event.clientX >= box.left
    && event.clientX <= box.right
    && event.clientY >= box.top
    && event.clientY <= box.bottom;
  if (!inside) {
    dialog.close();
  }
}
export function init() {
  const dialog = document.querySelector('[data-admin-drawer]');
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
  const wide = window.matchMedia(SIDEBAR_QUERY);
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
