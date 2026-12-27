const CHANNEL = 'vld-builder';
const PROTOCOL = 1;
const GUEST_TYPES = new Set(['ready', 'applied', 'error', 'sectionClick', 'metrics', 'pong']);
const KINDS = new Set(['text', 'attr:href', 'attr:alt', 'token']);
const CHANNEL_NONCE = /^[a-f0-9]{16,64}$/;
const READY_TIMEOUT_MS = 4000;
let messageCounter = 0;
function nextId() {
  messageCounter += 1;
  return 'm_' + messageCounter.toString(36);
}
function channel(hex, index) {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}
function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}
function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
function ratioText(value) {
  return value.toFixed(2).replace('.', ',');
}
export function init() {
  const shell = document.querySelector('[data-builder]');
  if (!shell || shell.dataset.builderReady === 'true') {
    return;
  }
  shell.dataset.builderReady = 'true';
  const form = shell.querySelector('[data-builder-form]');
  if (!form) {
    return;
  }
  const frame = shell.querySelector('[data-builder-frame]');
  const slot = shell.querySelector('[data-stage-slot]');
  const statusNode = shell.querySelector('[data-builder-status]');
  const controls = new Map();
  form.querySelectorAll('[data-bind], [data-token]').forEach((node) => {
    const key = node.dataset.token || node.dataset.bind;
    if (key) {
      controls.set(key, node);
    }
  });
  const reviewNodes = new Map();
  shell.querySelectorAll('[data-review-for]').forEach((node) => {
    reviewNodes.set(node.dataset.reviewFor, node);
  });
  let guestReady = false;
  let channelNonce = null;
  let dirty = false;
  const pendingOps = new Map();
  const pendingTokens = new Map();
  let flushScheduled = false;
  function send(type, payload) {
    if (!frame || !frame.contentWindow) {
      return;
    }
    if (channelNonce === null) {
      return;
    }
    frame.contentWindow.postMessage(
      { v: PROTOCOL, ch: CHANNEL, n: channelNonce, id: nextId(), type: type, payload: payload },
      '*'
    );
  }
  function currentTheme() {
    const checked = shell.querySelector('[data-theme-group-preview] input:checked');
    return checked && checked.value === 'dark' ? 'dark' : 'light';
  }
  function currentViewport() {
    const checked = shell.querySelector('[data-device-group] input:checked');
    return checked ? checked.value : 'desktop';
  }
  function sendEverything() {
    const ops = [];
    const tokens = {};
    controls.forEach((node, key) => {
      if (node.dataset.token) {
        tokens[key] = node.value;
        return;
      }
      const kind = node.dataset.kind || 'text';
      if (KINDS.has(kind)) {
        ops.push({ bind: key, kind: kind, value: node.value });
      }
    });
    send('theme', { theme: currentTheme() });
    send('viewport', { viewport: currentViewport() });
    if (Object.keys(tokens).length > 0) {
      send('tokens', tokens);
    }
    if (ops.length > 0) {
      send('patch', { ops: ops });
    }
  }
  function flush() {
    flushScheduled = false;
    if (pendingTokens.size > 0) {
      const tokens = {};
      pendingTokens.forEach((value, key) => {
        tokens[key] = value;
      });
      pendingTokens.clear();
      if (guestReady) {
        send('tokens', tokens);
      }
    }
    if (pendingOps.size > 0) {
      const ops = [];
      pendingOps.forEach((op) => ops.push(op));
      pendingOps.clear();
      if (guestReady) {
        send('patch', { ops: ops });
      }
    }
  }
  function schedule() {
    if (flushScheduled) {
      return;
    }
    flushScheduled = true;
    window.requestAnimationFrame(flush);
  }
  function onMessage(event) {
    if (!frame || event.source !== frame.contentWindow) {
      return;
    }
    if (event.origin !== 'null') {
      return;
    }
    const message = event.data;
    if (!message || typeof message !== 'object') {
      return;
    }
    if (message.ch !== CHANNEL || message.v !== PROTOCOL) {
      return;
    }
    if (typeof message.type !== 'string' || !GUEST_TYPES.has(message.type)) {
      return;
    }
    if (typeof message.n !== 'string' || !CHANNEL_NONCE.test(message.n)) {
      return;
    }
    if (message.type === 'ready') {
      channelNonce = message.n;
    } else if (message.n !== channelNonce) {
      return;
    }
    handleGuest(message);
  }
  function handleGuest(message) {
    if (message.type === 'ready') {
      guestReady = true;
      hideTimeoutNotice();
      send('hello', {
        parentOrigin: window.location.origin,
        theme: currentTheme(),
        viewport: currentViewport(),
      });
      sendEverything();
      return;
    }
    if (message.type === 'sectionClick') {
      const payload = message.payload;
      if (!payload || typeof payload.bind !== 'string') {
        return;
      }
      const node = controls.get(payload.bind);
      if (node) {
        revealStepOf(node);
        node.focus();
      }
      return;
    }
    if (message.type === 'error') {
      window.console.warn('[builder] el preview ha rechazado un mensaje');
    }
  }
  function keyOf(node) {
    return node.dataset.token || node.dataset.bind || '';
  }
  function updateReview(key, value) {
    const node = reviewNodes.get(key);
    if (node) {
      node.textContent = value === '' ? '—' : value;
    }
  }
  function onEdit(event) {
    const node = event.target;
    if (!node || !(node.dataset) || !keyOf(node)) {
      markDirty();
      return;
    }
    const key = keyOf(node);
    const value = typeof node.value === 'string' ? node.value : '';
    if (node.dataset.token) {
      pendingTokens.set(key, value);
      updateContrast();
    } else {
      const kind = node.dataset.kind || 'text';
      if (KINDS.has(kind)) {
        pendingOps.set(key, { bind: key, kind: kind, value: value });
      }
    }
    updateReview(key, value);
    markDirty();
    schedule();
  }
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  const contrastNode = shell.querySelector('[data-contrast]');
  function updateContrast() {
    if (!contrastNode) {
      return;
    }
    const brandNode = controls.get('color.brand');
    if (!brandNode || !isHex(brandNode.value)) {
      return;
    }
    const brand = brandNode.value;
    const onWhite = contrast(brand, '#ffffff');
    const onBlack = contrast(brand, '#050505');
    if (onWhite >= 4.5) {
      contrastNode.dataset.level = 'ok';
      contrastNode.textContent =
        'Contraste del color de marca con el blanco: ' + ratioText(onWhite) + ':1. '
        + 'Sirve como texto sobre fondo claro y como fondo con texto blanco.';
      return;
    }
    if (onBlack >= 4.5) {
      contrastNode.dataset.level = 'warn';
      contrastNode.textContent =
        'El blanco sobre este color da ' + ratioText(onWhite) + ':1, por debajo de 4,5:1: '
        + 'un botón así no se lee. Con tinta negra encima da ' + ratioText(onBlack) + ':1, '
        + 'y eso sí funciona.';
      return;
    }
    contrastNode.dataset.level = 'warn';
    contrastNode.textContent =
      'Este color queda en ' + ratioText(onWhite) + ':1 sobre blanco y ' + ratioText(onBlack)
      + ':1 sobre negro. No llega a 4,5:1 con ninguna de las dos tintas: úsalo como detalle, '
      + 'no para texto ni para el fondo de un botón.';
  }
  const steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
  const stepLinks = Array.prototype.slice.call(shell.querySelectorAll('[data-step-link]'));
  let currentStep = steps.length > 0 ? steps[0].dataset.step : '';
  function showStep(id, moveFocus) {
    if (!id) {
      return;
    }
    currentStep = id;
    steps.forEach((step, index) => {
      const active = step.dataset.step === id;
      step.hidden = !active;
      const nav = step.querySelector('[data-step-nav]');
      if (nav) {
        nav.hidden = !active;
        const prev = nav.querySelector('[data-step-prev]');
        const next = nav.querySelector('[data-step-next]');
        if (prev) {
          prev.disabled = index === 0;
        }
        if (next) {
          next.disabled = index === steps.length - 1;
        }
      }
      if (active && moveFocus) {
        const heading = step.querySelector('.bld-step__title');
        if (heading) {
          heading.focus();
        }
      }
    });
    stepLinks.forEach((link) => {
      if (link.dataset.stepLink === id) {
        link.setAttribute('aria-current', 'step');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }
  function revealStepOf(node) {
    const step = node.closest ? node.closest('[data-step]') : null;
    if (step && step.hidden) {
      showStep(step.dataset.step, false);
    }
  }
  function moveStep(delta) {
    const index = steps.findIndex((step) => step.dataset.step === currentStep);
    const target = steps[index + delta];
    if (target) {
      showStep(target.dataset.step, true);
    }
  }
  if (steps.length > 1) {
    stepLinks.forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        showStep(link.dataset.stepLink, true);
      });
    });
    form.addEventListener('click', (event) => {
      const target = event.target;
      if (!target || !target.closest) {
        return;
      }
      if (target.closest('[data-step-prev]')) {
        moveStep(-1);
      } else if (target.closest('[data-step-next]')) {
        moveStep(1);
      }
    });
    form.addEventListener(
      'invalid',
      (event) => {
        showFormView();
        revealStepOf(event.target);
      },
      true
    );
    showStep(steps[0].dataset.step, false);
  }
  const viewGroup = shell.querySelector('[data-view-group]');
  const narrow = window.matchMedia('(max-width: 67.9375rem)');
  function applyView() {
    if (!viewGroup) {
      return;
    }
    const checked = viewGroup.querySelector('input:checked');
    shell.dataset.view = checked ? checked.value : 'form';
  }
  function showFormView() {
    if (!viewGroup || !narrow.matches) {
      return;
    }
    const input = viewGroup.querySelector('input[value="form"]');
    if (input && !input.checked) {
      input.checked = true;
      applyView();
    }
  }
  function syncViewTabs() {
    if (!viewGroup) {
      return;
    }
    if (narrow.matches) {
      viewGroup.hidden = false;
      applyView();
    } else {
      viewGroup.hidden = true;
      delete shell.dataset.view;
    }
  }
  if (viewGroup) {
    viewGroup.querySelectorAll('input').forEach((input) => {
      input.addEventListener('change', () => {
        applyView();
        rescale();
      });
    });
    if (typeof narrow.addEventListener === 'function') {
      narrow.addEventListener('change', syncViewTabs);
    }
    syncViewTabs();
  }
  function markDirty() {
    if (dirty) {
      return;
    }
    dirty = true;
    if (statusNode) {
      statusNode.dataset.state = 'dirty';
      statusNode.textContent = 'Cambios sin guardar';
    }
  }
  form.addEventListener('submit', () => {
    dirty = false;
    if (statusNode) {
      statusNode.dataset.state = 'saving';
      statusNode.textContent = 'Guardando…';
    }
  });
  window.addEventListener('beforeunload', (event) => {
    if (!dirty) {
      return;
    }
    event.preventDefault();
    event.returnValue = '';
  });
  function applyDevice(input) {
    if (!slot || !input) {
      return;
    }
    slot.style.setProperty('--bld-vw', input.dataset.deviceW + 'px');
    slot.style.setProperty('--bld-vh', input.dataset.deviceH + 'px');
    rescale();
    if (guestReady) {
      send('viewport', { viewport: input.value });
    }
  }
  let deviceTouched = false;
  shell.querySelectorAll('[data-device-group] input').forEach((input) => {
    input.addEventListener('change', () => {
      deviceTouched = true;
      applyDevice(input);
    });
  });
  function preferMobileDevice() {
    if (deviceTouched || !window.matchMedia('(max-width: 67.9375rem)').matches) {
      return;
    }
    const mobile = shell.querySelector('[data-device-group] input[value="mobile"]');
    if (mobile && !mobile.checked) {
      mobile.checked = true;
      applyDevice(mobile);
    }
  }
  shell.querySelectorAll('[data-theme-group-preview] input').forEach((input) => {
    input.addEventListener('change', () => {
      if (guestReady) {
        send('theme', { theme: input.value === 'dark' ? 'dark' : 'light' });
      }
    });
  });
  function rescale() {
    if (!slot || !slot.parentElement) {
      return;
    }
    const declared = window.getComputedStyle(slot).getPropertyValue('--bld-vw');
    const width = parseFloat(declared) || 1440;
    const parent = slot.parentElement;
    const box = window.getComputedStyle(parent);
    const available = parent.clientWidth
      - (parseFloat(box.paddingLeft) || 0)
      - (parseFloat(box.paddingRight) || 0);
    if (available <= 0) {
      return;
    }
    const k = Math.min(1, available / width);
    slot.style.setProperty('--bld-k', String(Math.round(k * 1000) / 1000));
  }
  function measureChrome() {
    const header = document.querySelector('.v-header');
    if (!header) {
      return;
    }
    const height = Math.round(header.getBoundingClientRect().height);
    if (height > 0) {
      shell.style.setProperty('--bld-chrome', height + 'px');
    }
  }
  if (slot && typeof window.ResizeObserver === 'function') {
    const observer = new window.ResizeObserver(rescale);
    observer.observe(slot.parentElement || slot);
  } else {
    window.addEventListener('resize', rescale);
  }
  const enterButton = shell.querySelector('[data-stage-enter]');
  if (slot && enterButton) {
    slot.setAttribute('inert', '');
    enterButton.hidden = false;
    enterButton.addEventListener('click', () => {
      const entering = slot.hasAttribute('inert');
      if (entering) {
        slot.removeAttribute('inert');
        enterButton.textContent = 'Bloquear la vista previa';
        if (frame) {
          frame.focus();
        }
      } else {
        slot.setAttribute('inert', '');
        enterButton.textContent = 'Explorar la vista previa';
      }
    });
  }
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]),'
    + ' textarea:not([disabled]), select:not([disabled])';
  function regionTargets() {
    const step = form.querySelector('[data-step]:not([hidden])');
    return [
      shell.querySelector('.bld-topbar ' + FOCUSABLE),
      (step || form).querySelector(FOCUSABLE) || form.querySelector(FOCUSABLE),
      enterButton && !enterButton.hidden ? enterButton : null,
    ];
  }
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'F6' || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const regions = ['.bld-topbar', '.bld-panel', '.bld-stage'];
    const active = document.activeElement;
    const current = regions.findIndex((selector) => {
      const region = shell.querySelector(selector);
      return region !== null && region.contains(active);
    });
    const targets = regionTargets();
    for (let step = 1; step <= targets.length; step += 1) {
      const target = targets[(current + step + targets.length) % targets.length];
      if (target) {
        event.preventDefault();
        target.focus();
        return;
      }
    }
  });
  const timeoutNode = shell.querySelector('[data-stage-timeout]');
  function hideTimeoutNotice() {
    if (timeoutNode) {
      timeoutNode.hidden = true;
    }
  }
  if (frame && timeoutNode) {
    window.setTimeout(() => {
      if (!guestReady) {
        timeoutNode.hidden = false;
      }
    }, READY_TIMEOUT_MS);
  }
  window.addEventListener('message', onMessage);
  measureChrome();
  window.addEventListener('resize', measureChrome);
  preferMobileDevice();
  rescale();
  updateContrast();
}
init();
export default { init };
