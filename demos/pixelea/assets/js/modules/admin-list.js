let root = null;
let lastChecked = null;
let pending = null;
function items() {
  return root ? Array.from(root.querySelectorAll('[data-list-item]')) : [];
}
function master() {
  return root ? root.querySelector('[data-list-master]') : null;
}
function selectedCount() {
  return items().filter((item) => item.checked).length;
}
function sync() {
  const all = items();
  const selected = all.filter((item) => item.checked).length;
  const box = master();
  if (box) {
    box.checked = selected > 0 && selected === all.length;
    box.indeterminate = selected > 0 && selected < all.length;
  }
  const counter = root.querySelector('[data-list-count]');
  if (counter) {
    counter.textContent = selected === 1 ? '1 seleccionada' : selected + ' seleccionadas';
    counter.setAttribute('aria-hidden', selected === 0 ? 'true' : 'false');
  }
  const bar = root.querySelector('[data-list-bulk]');
  if (bar && all.length > 0) {
    bar.hidden = selected === 0;
  }
}
function applyRange(target, withShift) {
  const all = items();
  if (withShift && lastChecked && lastChecked !== target) {
    const from = all.indexOf(lastChecked);
    const to = all.indexOf(target);
    if (from !== -1 && to !== -1) {
      const start = Math.min(from, to);
      const end = Math.max(from, to);
      for (let i = start; i <= end; i += 1) {
        all[i].checked = target.checked;
      }
    }
  }
  lastChecked = target;
}
function queryFromForm(form) {
  const single = [];
  const groups = new Map();
  new FormData(form).forEach((value, name) => {
    if (typeof value !== 'string') {
      return;
    }
    const clean = value.trim();
    if (clean === '') {
      return;
    }
    if (name.endsWith('[]')) {
      const key = name.slice(0, -2);
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(clean);
      return;
    }
    single.push([name, clean]);
  });
  groups.forEach((values, key) => {
    single.push([key, values.join(',')]);
  });
  single.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return new URLSearchParams(single).toString();
}
function go(url, push) {
  if (!root) {
    return;
  }
  if (pending) {
    pending.abort();
  }
  const controller = new AbortController();
  pending = controller;
  root.setAttribute('aria-busy', 'true');
  window.fetch(url, {
    credentials: 'same-origin',
    redirect: 'follow',
    headers: { 'X-Requested-With': 'fetch' },
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error('respuesta ' + response.status);
      }
      return response.text();
    })
    .then((html) => {
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      const fresh = parsed.querySelector('[data-admin-list]');
      if (!fresh) {
        throw new Error('la respuesta no trae región de listado');
      }
      const imported = document.importNode(fresh, true);
      root.replaceChildren(...Array.from(imported.childNodes));
      lastChecked = null;
      if (push) {
        window.history.pushState({ pixelea: 'admin-list' }, '', url);
      }
      sync();
      if (document.activeElement === document.body || document.activeElement === null) {
        root.focus({ preventScroll: true });
      }
    })
    .catch((error) => {
      if (error && error.name === 'AbortError') {
        return;
      }
      window.location.assign(url);
    })
    .then(() => {
      root.removeAttribute('aria-busy');
      pending = null;
    });
}
function onChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  if (target.hasAttribute('data-list-master')) {
    items().forEach((item) => {
      item.checked = target.checked;
    });
    lastChecked = null;
    sync();
    return;
  }
  if (target.hasAttribute('data-list-item')) {
    sync();
  }
}
function onClick(event) {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const item = target.closest('[data-list-item]');
  if (item instanceof HTMLInputElement) {
    applyRange(item, event.shiftKey);
    sync();
    return;
  }
  const link = target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0) {
    return;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  if (link.target && link.target !== '' && link.target !== '_self') {
    return;
  }
  const href = link.getAttribute('href') || '';
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) {
    return;
  }
  event.preventDefault();
  go(url.href, true);
}
function onSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.hasAttribute('data-list-filters')) {
    return;
  }
  event.preventDefault();
  const query = queryFromForm(form);
  const action = form.getAttribute('action') || window.location.pathname;
  const url = new URL(action, window.location.href);
  url.search = query === '' ? '' : '?' + query;
  go(url.href, true);
}
function onPopState() {
  go(window.location.href, false);
}
export function init() {
  root = document.querySelector('[data-admin-list]');
  if (!root) {
    return;
  }
  root.setAttribute('tabindex', '-1');
  root.addEventListener('change', onChange);
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  window.addEventListener('popstate', onPopState);
  const confirmPanel = root.querySelector('[data-list-confirm]');
  if (confirmPanel instanceof HTMLElement) {
    confirmPanel.focus({ preventScroll: false });
    const input = confirmPanel.querySelector('[data-list-confirm-input]');
    if (input instanceof HTMLInputElement) {
      input.focus({ preventScroll: false });
    }
  }
  sync();
}
export default { init };
