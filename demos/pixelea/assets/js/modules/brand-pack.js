import { ENGINE_VERSION, renderToBlob } from './brand-render.js';
import { preparePiece } from './brand-pieces.js';
const NETWORK_RETRIES = 2;
const RETRY_STEP_MS = 900;
const BREATH_MS = 60;
const POLL_FALLBACK_MS = 2000;
function one(root, selector) {
  return root.querySelector(selector);
}
function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
function isSameOrigin(url) {
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch (error) {
    return false;
  }
}
function readPlan(id) {
  const node = document.getElementById(id);
  if (node === null) {
    return null;
  }
  try {
    return JSON.parse(node.textContent || '{}');
  } catch (error) {
    window.console.error('[brand-pack] plan ilegible', error);
    return null;
  }
}
function loadLogo(brand) {
  const logo = brand && brand.logo && typeof brand.logo === 'object' ? brand.logo.auto : null;
  if (typeof logo !== 'string' || logo === '') {
    return Promise.resolve(null);
  }
  if (!isSameOrigin(logo)) {
    window.console.warn('[brand-pack] logotipo de otro origen: no se dibuja');
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      window.console.warn('[brand-pack] el logotipo no se ha podido cargar');
      resolve(null);
    };
    image.src = logo;
  });
}
export async function run(root) {
  const plan = readPlan('bs-pack-plan');
  const bar = one(root, '[data-bs-pack-bar]');
  const state = one(root, '[data-bs-pack-state]');
  const current = one(root, '[data-bs-pack-current]');
  const itemUrl = root.dataset.itemUrl || '';
  const statusUrl = root.dataset.statusUrl || '';
  const token = root.dataset.csrf || '';
  let done = Number(root.dataset.done || 0);
  let failed = Number(root.dataset.failed || 0);
  const total = Math.max(1, Number(root.dataset.total || 1));
  function say(message) {
    if (current !== null) {
      current.textContent = message;
    }
  }
  function progress() {
    if (bar !== null) {
      bar.value = done + failed;
      bar.max = total;
    }
    if (state !== null) {
      state.textContent = done + ' de ' + total + ' piezas'
        + (failed > 0 ? ' · ' + failed + ' sin salir' : '');
    }
  }
  async function upload(item, blob, ms) {
    const body = new FormData();
    body.append('_token', token);
    body.append('seq', String(item.seq));
    body.append('motor', String(ENGINE_VERSION));
    body.append('ua', window.navigator.userAgent.slice(0, 64));
    body.append('dpr', String(window.devicePixelRatio || 1));
    body.append('ms', String(Math.max(0, Math.round(ms))));
    body.append('alt', String(item.alt || item.filename || ''));
    if (blob !== null) {
      body.append('pieza', blob, 'pieza.png');
    }
    const response = await fetch(itemUrl, {
      method: 'POST',
      body: body,
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
    });
    let data = {};
    try {
      data = await response.json();
    } catch (error) {
      data = {};
    }
    return { ok: response.ok, status: response.status, data: data };
  }
  async function compose(item, payload, values) {
    if (!payload || typeof payload !== 'object') {
      window.console.warn('[brand-pack] sin payload para ' + item.template);
      return null;
    }
    const prepared = preparePiece(payload, values);
    if (prepared.ok === false) {
      window.console.warn('[brand-pack] ' + item.template + ': ' + (prepared.guard && prepared.guard.message));
      return null;
    }
    return renderToBlob(prepared.payload, values, { scale: prepared.scale, format: 'png' });
  }
  if (plan === null || !Array.isArray(plan.items) || plan.items.length === 0) {
    progress();
    say('');
    return poll(root, statusUrl);
  }
  const images = Object.create(null);
  const brand = plan.payloads && typeof plan.payloads === 'object'
    ? (Object.values(plan.payloads)[0] || {}).brand
    : null;
  const logo = await loadLogo(brand);
  if (logo !== null) {
    images.__logo = logo;
  }
  root.dataset.bsRunning = 'true';
  progress();
  for (let index = 0; index < plan.items.length; index += 1) {
    const item = plan.items[index];
    const payload = plan.payloads[item.template];
    const values = Object.assign({ __images: images }, plan.values[item.template] || {});
    say(item.folder + '/' + item.filename);
    const started = window.performance && typeof window.performance.now === 'function'
      ? window.performance.now()
      : 0;
    let blob = null;
    try {
      blob = await compose(item, payload, values);
    } catch (error) {
      window.console.error('[brand-pack] composición fallida de ' + item.template, error);
      blob = null;
    }
    const elapsed = (window.performance && typeof window.performance.now === 'function'
      ? window.performance.now()
      : 0) - started;
    let sent = false;
    for (let attempt = 0; attempt <= NETWORK_RETRIES && !sent; attempt += 1) {
      try {
        const result = await upload(item, blob, elapsed);
        sent = true;
        if (result.ok) {
          done += 1;
        } else {
          failed += 1;
          window.console.warn('[brand-pack] ' + item.filename + ': ' + (result.data.message || result.status));
        }
      } catch (error) {
        window.console.warn('[brand-pack] envío fallido, reintento ' + (attempt + 1), error);
        if (attempt === NETWORK_RETRIES) {
          say('Se ha perdido la conexión. Vuelve a abrir esta página para seguir donde estaba.');
          progress();
          return;
        }
        await wait(RETRY_STEP_MS * (attempt + 1));
      }
    }
    progress();
    await wait(BREATH_MS);
  }
  root.dataset.bsRunning = 'false';
  say('');
  window.location.reload();
}
async function poll(root, url) {
  if (url === '' || typeof window.fetch !== 'function') {
    return;
  }
  const bar = one(root, '[data-bs-pack-bar]');
  const state = one(root, '[data-bs-pack-state]');
  let stopped = false;
  async function tick() {
    if (stopped) {
      return;
    }
    try {
      const response = await fetch(url, {
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
      });
      if (response.status === 304) {
        window.setTimeout(tick, Number(root.dataset.poll || POLL_FALLBACK_MS));
        return;
      }
      const data = await response.json();
      if (bar !== null) {
        bar.value = Number(data.done || 0) + Number(data.failed || 0);
        bar.max = Math.max(1, Number(data.total || 1));
      }
      if (state !== null) {
        state.textContent = (data.done || 0) + ' de ' + (data.total || 0) + ' piezas'
          + (data.failed ? ' · ' + data.failed + ' sin salir' : '');
      }
      if (data.finished === true) {
        stopped = true;
        window.location.reload();
        return;
      }
      window.setTimeout(tick, Number(data.poll_after_ms || root.dataset.poll || POLL_FALLBACK_MS));
    } catch (error) {
      window.console.warn('[brand-pack] sondeo interrumpido', error);
      stopped = true;
    }
  }
  window.setTimeout(tick, Number(root.dataset.poll || POLL_FALLBACK_MS));
}
export function init() {
  const root = document.querySelector('[data-bs-pack]');
  if (root === null || root.dataset.bsReady === 'true') {
    return;
  }
  root.dataset.bsReady = 'true';
  run(root).catch((error) => {
    window.console.error('[brand-pack] el bucle se ha detenido', error);
  });
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init, run };
