const ROOT = document.documentElement;
const COOKIE_NAMES = ['__Host-pixelea_cookies', 'pixelea_cookies'];
const LEGACY_COOKIE_NAMES = ['__Host-valido_cookies', 'valido_cookies'];
function forgetLegacyCookies() {
  LEGACY_COOKIE_NAMES.forEach((name) => {
    if (readCookie(name) === null) {
      return;
    }
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + secure;
  });
}
const VALUE_PATTERN = /^[0-9]{1,3}(?:\.[a-z][a-z_]{0,23})*$/;
const ERROR_TEXT = 'No se ha podido guardar tu decisión. Comprueba la conexión '
  + 'y vuelve a pulsar el botón.';
function readCookie(name) {
  const jar = document.cookie ? document.cookie.split('; ') : [];
  for (let i = 0; i < jar.length; i += 1) {
    const separator = jar[i].indexOf('=');
    if (separator === -1) {
      continue;
    }
    if (jar[i].slice(0, separator) !== name) {
      continue;
    }
    try {
      return decodeURIComponent(jar[i].slice(separator + 1));
    } catch (error) {
      return jar[i].slice(separator + 1);
    }
  }
  return null;
}
function hasDecision(banner) {
  for (let i = 0; i < COOKIE_NAMES.length; i += 1) {
    const value = readCookie(COOKIE_NAMES[i]);
    if (value === null || !VALUE_PATTERN.test(value)) {
      continue;
    }
    const expected = banner.getAttribute('data-cookie-version');
    if (expected === null || expected === '') {
      return true;
    }
    if (value.split('.')[0] === expected) {
      return true;
    }
  }
  return false;
}
function theBanner() {
  return document.querySelector('[data-cookie-banner]');
}
function show(banner) {
  if (banner !== null) {
    banner.hidden = false;
  }
}
function hide(banner) {
  if (banner !== null) {
    banner.hidden = true;
  }
}
function announce(panel, message) {
  const status = panel.querySelector('[data-cookie-status]');
  if (status !== null) {
    status.textContent = message;
  }
}
function showError(panel) {
  const box = panel.querySelector('[data-cookie-error]');
  if (box === null) {
    return;
  }
  const body = box.querySelector('[data-cookie-error-text]') || box;
  body.textContent = ERROR_TEXT;
  box.hidden = false;
  announce(panel, ERROR_TEXT);
}
function clearError(panel) {
  const box = panel.querySelector('[data-cookie-error]');
  if (box !== null) {
    box.hidden = true;
  }
}
function tokenOf(form) {
  const field = form.querySelector('input[name="_token"]');
  return field === null ? '' : field.value;
}
function onSubmit(event) {
  const form = event.currentTarget;
  if (typeof window.fetch !== 'function') {
    return;
  }
  const submitter = event.submitter;
  if (typeof submitter === 'undefined') {
    return;
  }
  const token = tokenOf(form);
  if (token === '') {
    return;
  }
  const panel = form.closest('[data-cookie-panel]') || form;
  event.preventDefault();
  clearError(panel);
  const body = new URLSearchParams(new FormData(form));
  if (submitter !== null && submitter.name !== '') {
    body.set(submitter.name, submitter.value);
  }
  const decision = body.get('decision');
  window.fetch(form.action, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      'X-CSRF-Token': token,
    },
    body,
  })
    .then((response) => {
      if (!response.ok) {
        showError(panel);
        return;
      }
      if (decision === 'withdraw') {
        announce(panel, 'Decisión borrada. Vuelve a elegir.');
        show(theBanner());
        return;
      }
      announce(panel, 'Decisión guardada.');
      hide(theBanner());
    })
    .catch(() => {
      showError(panel);
    });
}
function onOpen(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const trigger = event.target.closest('[data-cookie-open]');
  if (trigger === null) {
    return;
  }
  const banner = theBanner();
  if (banner === null) {
    return;
  }
  event.preventDefault();
  clearError(banner);
  show(banner);
  const target = banner.querySelector('button, [href], summary, input:not([type="hidden"])');
  if (target !== null) {
    target.focus();
  }
}
export function init() {
  if (ROOT.dataset.cookiesReady === 'true') {
    return;
  }
  ROOT.dataset.cookiesReady = 'true';
  forgetLegacyCookies();
  document.addEventListener('click', onOpen);
  document.querySelectorAll('[data-cookie-form]').forEach((form) => {
    form.addEventListener('submit', onSubmit);
  });
  const banner = theBanner();
  if (banner !== null && !hasDecision(banner)) {
    show(banner);
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
