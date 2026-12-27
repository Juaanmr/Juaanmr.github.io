const CHANNEL = 'vld-builder';
const PROTOCOL = 1;
const HOST_TYPES = new Set(['hello', 'patch', 'tokens', 'theme', 'viewport', 'ping']);
const KINDS = new Set(['text', 'attr:href', 'attr:alt', 'token']);
const SLOTS = [
  { selector: '[data-vld-bind]', key: 'vldBind', kind: 'text' },
  { selector: '[data-vld-bind-href]', key: 'vldBindHref', kind: 'attr:href' },
  { selector: '[data-vld-bind-alt]', key: 'vldBindAlt', kind: 'attr:alt' },
];
const MAX_VALUE = 4000;
const SAFE_SCHEMES = ['http:', 'https:', 'mailto:', 'tel:'];
let messageCounter = 0;
function nextId() {
  messageCounter += 1;
  return 'g_' + messageCounter.toString(36);
}
function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
function channelValue(hex, index) {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  return 0.2126 * channelValue(hex, 0) + 0.7152 * channelValue(hex, 1) + 0.0722 * channelValue(hex, 2);
}
function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function inkOn(hex, inks) {
  let best = inks[0];
  let bestRatio = -1;
  inks.forEach(function (ink) {
    const ratio = contrast(hex, ink);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      best = ink;
    }
  });
  return best;
}
function shade(hex, amount) {
  let out = '#';
  for (let offset = 1; offset < 7; offset += 2) {
    const value = parseInt(hex.slice(offset, offset + 2), 16);
    const moved = amount >= 0 ? value + (255 - value) * amount : value * (1 + amount);
    const clamped = Math.round(Math.max(0, Math.min(255, moved)));
    out += clamped.toString(16).padStart(2, '0');
  }
  return out.toUpperCase();
}
function readBoot() {
  const node = document.getElementById('vld-boot');
  if (!node) {
    return null;
  }
  let data = null;
  try {
    data = JSON.parse(node.textContent || '');
  } catch (error) {
    return null;
  }
  if (!data || typeof data !== 'object') {
    return null;
  }
  if (data.ch !== CHANNEL || data.v !== PROTOCOL) {
    return null;
  }
  if (typeof data.parentOrigin !== 'string' || data.parentOrigin === '') {
    return null;
  }
  if (typeof data.channel !== 'string' || !/^[a-f0-9]{16,64}$/.test(data.channel)) {
    return null;
  }
  return data;
}
export function init() {
  const boot = readBoot();
  if (!boot) {
    return;
  }
  const root = document.documentElement;
  if (root.dataset.vldBridge === 'on') {
    return;
  }
  root.dataset.vldBridge = 'on';
  const parentOrigin = boot.parentOrigin;
  const fonts = boot.fonts && typeof boot.fonts === 'object' ? boot.fonts : {};
  const radii = boot.radii && typeof boot.radii === 'object' ? boot.radii : {};
  const palettes = boot.palettes && typeof boot.palettes === 'object' ? boot.palettes : {};
  const shades = boot.shades && typeof boot.shades === 'object' ? boot.shades : {};
  const inks = Array.isArray(boot.inks) && boot.inks.every(isHex) ? boot.inks : ['#050505', '#FFFFFF'];
  let theme = boot.theme === 'dark' ? 'dark' : 'light';
  let brand = isHex(boot.brand) ? boot.brand : '#5B12B0';
  let accent = isHex(boot.accent) ? boot.accent : brand;
  const bound = new Map();
  SLOTS.forEach(function (slot) {
    document.querySelectorAll(slot.selector).forEach(function (node) {
      const key = node.dataset[slot.key];
      if (typeof key === 'string' && key !== '' && !bound.has(key)) {
        bound.set(key, { node: node, kind: slot.kind });
      }
    });
  });
  function post(type, payload) {
    try {
      window.parent.postMessage(
        { v: PROTOCOL, ch: CHANNEL, n: boot.channel, id: nextId(), type: type, payload: payload },
        parentOrigin
      );
    } catch (error) {
    }
  }
  function fail(code, id) {
    post('error', { id: typeof id === 'string' ? id : null, code: code });
  }
  function toggleEmpty(node, value) {
    if (node.dataset.vldEmpty === 'hide') {
      node.hidden = value === '';
    }
  }
  function applyText(node, value) {
    node.textContent = value;
    toggleEmpty(node, value.trim());
  }
  function applyRich(node, value) {
    const paragraphClass = node.dataset.vldParagraph || '';
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
    value.replace(/\r\n?/g, '\n').split(/\n{2,}/).forEach(function (chunk) {
      const text = chunk.trim();
      if (text === '') {
        return;
      }
      const paragraph = document.createElement('p');
      if (paragraphClass !== '') {
        paragraph.className = paragraphClass;
      }
      text.split('\n').forEach(function (line, index) {
        if (index > 0) {
          paragraph.appendChild(document.createElement('br'));
        }
        paragraph.appendChild(document.createTextNode(line));
      });
      node.appendChild(paragraph);
    });
    toggleEmpty(node, value.trim());
  }
  function applyHref(node, value) {
    let href = '';
    if (/^#[A-Za-z0-9_-]{0,64}$/.test(value)) {
      href = value;
    } else {
      try {
        const parsed = new URL(value);
        if (SAFE_SCHEMES.indexOf(parsed.protocol) !== -1) {
          href = parsed.href;
        }
      } catch (error) {
        href = '';
      }
    }
    if (href === '') {
      node.removeAttribute('href');
      return;
    }
    node.setAttribute('href', href);
  }
  function applyOp(op) {
    if (!op || typeof op !== 'object') {
      return 'BAD_VALUE';
    }
    if (typeof op.bind !== 'string' || typeof op.kind !== 'string' || !KINDS.has(op.kind)) {
      return 'BAD_VALUE';
    }
    if (typeof op.value !== 'string') {
      return 'BAD_VALUE';
    }
    const entry = bound.get(op.bind);
    if (!entry) {
      return 'UNKNOWN_BIND';
    }
    if (entry.kind !== op.kind) {
      return 'BAD_VALUE';
    }
    const value = op.value.slice(0, MAX_VALUE);
    if (entry.kind === 'attr:href') {
      applyHref(entry.node, value);
      return null;
    }
    if (entry.kind === 'attr:alt') {
      entry.node.setAttribute('alt', value);
      return null;
    }
    if (entry.node.dataset.vldKind === 'rich') {
      applyRich(entry.node, value);
      return null;
    }
    applyText(entry.node, value);
    return null;
  }
  function paintBrand() {
    const amounts = shades[theme] && typeof shades[theme] === 'object' ? shades[theme] : {};
    const edge = typeof amounts.edge === 'number' ? amounts.edge : 0;
    const wash = typeof amounts.wash === 'number' ? amounts.wash : 0;
    root.style.setProperty('--brand', brand);
    root.style.setProperty('--on-brand', inkOn(brand, inks));
    root.style.setProperty('--brand-edge', shade(brand, edge));
    root.style.setProperty('--brand-wash', shade(brand, wash));
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--on-accent', inkOn(accent, inks));
  }
  function paintTheme() {
    const palette = palettes[theme] && typeof palettes[theme] === 'object' ? palettes[theme] : null;
    if (palette !== null) {
      Object.keys(palette).forEach(function (key) {
        if (/^[a-z][a-z-]{0,19}$/.test(key) && isHex(palette[key])) {
          root.style.setProperty('--' + key, palette[key]);
        }
      });
    }
    root.dataset.theme = theme;
    paintBrand();
  }
  function applyToken(key, value) {
    if (typeof value !== 'string') {
      return false;
    }
    if (key === 'color.brand' && isHex(value)) {
      brand = value.toUpperCase();
      paintBrand();
      return true;
    }
    if (key === 'color.accent' && isHex(value)) {
      accent = value.toUpperCase();
      paintBrand();
      return true;
    }
    if (key === 'font.head' && typeof fonts[value] === 'string') {
      root.style.setProperty('--font-head', fonts[value]);
      return true;
    }
    if (key === 'font.body' && typeof fonts[value] === 'string') {
      root.style.setProperty('--font-body', fonts[value]);
      return true;
    }
    if (key === 'radius' && Array.isArray(radii[value]) && radii[value].length === 2) {
      root.style.setProperty('--radius', String(radii[value][0]));
      root.style.setProperty('--radius-sm', String(radii[value][1]));
      return true;
    }
    return false;
  }
  function handleHost(message) {
    const payload = message.payload;
    if (message.type === 'ping') {
      post('pong', {});
      return;
    }
    if (message.type === 'hello' || message.type === 'theme' || message.type === 'viewport') {
      if (!payload || typeof payload !== 'object') {
        return;
      }
      if (payload.theme === 'dark' || payload.theme === 'light') {
        theme = payload.theme;
        paintTheme();
      }
      if (typeof payload.viewport === 'string' && /^[a-z]{1,16}$/.test(payload.viewport)) {
        root.dataset.vldViewport = payload.viewport;
      }
      return;
    }
    if (message.type === 'tokens') {
      if (!payload || typeof payload !== 'object') {
        fail('BAD_ENVELOPE', message.id);
        return;
      }
      let applied = 0;
      Object.keys(payload).forEach(function (key) {
        if (applyToken(key, payload[key])) {
          applied += 1;
        }
      });
      post('applied', { id: message.id, ok: true, appliedOps: applied });
      return;
    }
    if (message.type === 'patch') {
      if (!payload || !Array.isArray(payload.ops)) {
        fail('BAD_ENVELOPE', message.id);
        return;
      }
      let applied = 0;
      let firstError = null;
      payload.ops.forEach(function (op) {
        const code = applyOp(op);
        if (code === null) {
          applied += 1;
        } else if (firstError === null) {
          firstError = code;
        }
      });
      if (firstError !== null) {
        fail(firstError, message.id);
        return;
      }
      post('applied', { id: message.id, ok: true, appliedOps: applied });
    }
  }
  function onMessage(event) {
    if (event.source !== window.parent) {
      return;
    }
    if (event.origin !== parentOrigin) {
      return;
    }
    const message = event.data;
    if (!message || typeof message !== 'object') {
      return;
    }
    if (message.ch !== CHANNEL || message.v !== PROTOCOL) {
      return;
    }
    if (typeof message.type !== 'string' || !HOST_TYPES.has(message.type)) {
      return;
    }
    if (message.n !== boot.channel) {
      return;
    }
    handleHost(message);
  }
  function onClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') {
      return;
    }
    if (target.closest('a[href]')) {
      return;
    }
    const node = target.closest('[data-vld-bind]');
    if (!node) {
      return;
    }
    post('sectionClick', { bind: node.dataset.vldBind });
  }
  window.addEventListener('message', onMessage);
  document.addEventListener('click', onClick);
  post('ready', {
    page: root.dataset.vldPage || '',
    binds: bound.size,
  });
}
init();
export default { init };
