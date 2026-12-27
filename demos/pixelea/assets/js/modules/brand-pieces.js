import {
  clamp,
  contrastRatio,
  hexToRgb,
  bestInkOn,
  ratioText,
  resolveBox,
} from './brand-layout.js';
export const PIECES_VERSION = 1;
const AUTO = 'auto';
const WHITE = '#FFFFFF';
const BLACK = '#050505';
const MAX_TOKEN_PASSES = 4;
const BINDINGS = [
  'brand.name',
  'brand.claim',
  'brand.website',
  'brand.email',
  'brand.phone',
  'brand.colors.primary',
  'brand.colors.primary_ink',
  'brand.colors.primary_on',
  'brand.colors.secondary',
  'brand.colors.accent',
  'brand.colors.accent_text',
  'brand.colors.ink',
  'brand.colors.surface',
  'brand.colors.surface_alt',
  'brand.colors.muted',
  'brand.fonts.display.family',
  'brand.fonts.display.weight',
  'brand.fonts.body.family',
  'brand.fonts.body.weight',
  'brand.fonts.mono.family',
  'brand.logo.auto',
  'brand.logo.light',
  'brand.logo.dark',
  'brand.logo.mono',
];
const FALLBACK_COLORS = {
  primary: '#5B12B0',
  secondary: '#0B0C0D',
  accent: '#D7FF00',
  ink: '#0B0C0D',
  surface: '#FFFFFF',
};
export function normalizeHex(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const clean = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    return clean.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return ('#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3]).toUpperCase();
  }
  return null;
}
function channelHex(value) {
  const byte = Math.round(clamp(value, 0, 255));
  return (byte < 16 ? '0' : '') + byte.toString(16);
}
export function blend(foreground, background, alpha) {
  const a = clamp(Number(alpha), 0, 1);
  if (a >= 1) {
    return foreground;
  }
  const fg = hexToRgb(foreground);
  const bg = hexToRgb(background);
  return (
    '#'
    + channelHex(fg.r * a + bg.r * (1 - a))
    + channelHex(fg.g * a + bg.g * (1 - a))
    + channelHex(fg.b * a + bg.b * (1 - a))
  ).toUpperCase();
}
export function effectiveRatio(foreground, background, alpha) {
  return contrastRatio(blend(foreground, background, alpha === undefined ? 1 : alpha), background);
}
export function readBinding(path, brand) {
  if (BINDINGS.indexOf(path) === -1 || !brand || typeof brand !== 'object') {
    return '';
  }
  const colors = brand.colors && typeof brand.colors === 'object' ? brand.colors : {};
  const fonts = brand.fonts && typeof brand.fonts === 'object' ? brand.fonts : {};
  const logo = brand.logo && typeof brand.logo === 'object' ? brand.logo : {};
  switch (path) {
    case 'brand.name': return text(brand.name);
    case 'brand.claim': return text(brand.claim);
    case 'brand.website': return text(brand.website);
    case 'brand.email': return text(brand.email);
    case 'brand.phone': return text(brand.phone);
    case 'brand.colors.primary': return color(colors.primary, FALLBACK_COLORS.primary);
    case 'brand.colors.secondary': return color(colors.secondary, FALLBACK_COLORS.secondary);
    case 'brand.colors.accent': return color(colors.accent, FALLBACK_COLORS.accent);
    case 'brand.colors.ink': return color(colors.ink, FALLBACK_COLORS.ink);
    case 'brand.colors.surface': return color(colors.surface, FALLBACK_COLORS.surface);
    case 'brand.colors.primary_ink':
      return color(colors.primary_ink, color(colors.primary, FALLBACK_COLORS.primary));
    case 'brand.colors.primary_on':
      return color(colors.primary_on, bestInkOn(color(colors.primary, FALLBACK_COLORS.primary)));
    case 'brand.colors.accent_text':
      return color(
        colors.accent_text,
        color(colors.accent_on, bestInkOn(color(colors.accent, FALLBACK_COLORS.accent)))
      );
    case 'brand.colors.surface_alt':
      return color(colors.surface_alt, color(colors.surface, FALLBACK_COLORS.surface));
    case 'brand.colors.muted':
      return color(colors.muted, color(colors.ink, FALLBACK_COLORS.ink));
    case 'brand.fonts.display.family': return fontFamily(fonts.display);
    case 'brand.fonts.display.weight': return fontWeight(fonts.display, 700);
    case 'brand.fonts.body.family': return fontFamily(fonts.body);
    case 'brand.fonts.body.weight': return fontWeight(fonts.body, 400);
    case 'brand.fonts.mono.family': return fontFamily(fonts.mono);
    case 'brand.logo.auto': return text(logo.auto);
    case 'brand.logo.light': return text(logo.light);
    case 'brand.logo.dark': return text(logo.dark);
    case 'brand.logo.mono': return text(logo.mono);
    default: return '';
  }
}
function text(value) {
  return typeof value === 'string' ? value : '';
}
function color(value, fallback) {
  return normalizeHex(value) || fallback;
}
function fontFamily(role) {
  return role && typeof role === 'object' && typeof role.family === 'string' ? role.family : '';
}
function fontWeight(role, byDefault) {
  const weight = role && typeof role === 'object' ? Number(role.weight) : NaN;
  return String(Number.isFinite(weight) && weight > 0 ? weight : byDefault);
}
export function resolveValue(value, tokens, brand) {
  if (typeof value !== 'string' || value.indexOf('{{') === -1) {
    return typeof value === 'string' ? value : String(value === undefined || value === null ? '' : value);
  }
  return value.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (whole, path) => {
    if (path.indexOf('tokens.') === 0) {
      const key = path.slice(7);
      return Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : '';
    }
    return readBinding(path, brand);
  });
}
export function resolveTokens(declared, brand) {
  const source = declared && typeof declared === 'object' ? declared : {};
  const tokens = {};
  Object.keys(source).forEach((key) => {
    tokens[key] = String(source[key] === undefined || source[key] === null ? '' : source[key]);
  });
  for (let pass = 0; pass < MAX_TOKEN_PASSES; pass += 1) {
    let pending = false;
    Object.keys(tokens).forEach((key) => {
      if (tokens[key].indexOf('{{') === -1) {
        return;
      }
      const next = resolveValue(tokens[key], tokens, brand);
      if (next !== tokens[key]) {
        tokens[key] = next;
      }
      if (tokens[key].indexOf('{{') !== -1) {
        pending = true;
      }
    });
    if (!pending) {
      break;
    }
  }
  Object.keys(tokens).forEach((key) => {
    if (tokens[key].indexOf('{{') !== -1) {
      tokens[key] = '';
    }
  });
  return tokens;
}
export function applyContrast(tokens, rules) {
  const resolved = Object.assign({}, tokens);
  const list = Array.isArray(rules) ? rules : [];
  const report = [];
  const notices = [];
  let changed = 0;
  let ok = true;
  const groups = [];
  const byToken = {};
  list.forEach((rule) => {
    if (!rule || typeof rule !== 'object' || typeof rule.text !== 'string') {
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(byToken, rule.text)) {
      byToken[rule.text] = { token: rule.text, rules: [] };
      groups.push(byToken[rule.text]);
    }
    byToken[rule.text].rules.push(rule);
  });
  groups.forEach((group) => {
    const declared = normalizeHex(resolved[group.token]);
    const usable = [];
    group.rules.forEach((rule) => {
      const background = normalizeHex(resolved[rule.on]);
      if (background === null || declared === null) {
        report.push(entry(rule, resolved[group.token], null, null, false, false));
        notices.push(
          'No se ha podido comprobar «' + label(rule) + '»: falta el color de una de las dos partes. '
          + 'La pieza se dibuja igual, pero ese par no está medido.'
        );
        ok = false;
        return;
      }
      usable.push({
        rule,
        background,
        min: Number(rule.min) > 0 ? Number(rule.min) : 4.5,
        alpha: Number(rule.alpha) > 0 && Number(rule.alpha) <= 1 ? Number(rule.alpha) : 1,
      });
    });
    if (usable.length === 0) {
      return;
    }
    const candidates = [declared];
    usable.forEach((item) => {
      const fallback = typeof item.rule.fallback === 'string' ? item.rule.fallback : AUTO;
      if (fallback !== AUTO) {
        const value = normalizeHex(resolved[fallback]);
        if (value !== null) {
          candidates.push(value);
        }
      }
    });
    usable.forEach((item) => {
      candidates.push(bestInkOn(item.background));
    });
    candidates.push(WHITE, BLACK);
    let winner = declared;
    let winnerScore = -1;
    let winnerPasses = false;
    const seen = {};
    for (let index = 0; index < candidates.length; index += 1) {
      const candidate = candidates[index];
      if (candidate === null || seen[candidate] === true) {
        continue;
      }
      seen[candidate] = true;
      let score = Infinity;
      let passes = true;
      usable.forEach((item) => {
        const ratio = effectiveRatio(candidate, item.background, item.alpha);
        score = Math.min(score, ratio / item.min);
        if (ratio < item.min) {
          passes = false;
        }
      });
      if (passes) {
        winner = candidate;
        winnerScore = score;
        winnerPasses = true;
        break;
      }
      if (score > winnerScore) {
        winner = candidate;
        winnerScore = score;
      }
    }
    if (winner !== declared) {
      resolved[group.token] = winner;
      changed += 1;
    }
    usable.forEach((item) => {
      const before = effectiveRatio(declared, item.background, item.alpha);
      const after = effectiveRatio(winner, item.background, item.alpha);
      const passed = after >= item.min;
      report.push(entry(item.rule, declared, winner, after, passed, winner !== declared));
      if (!passed) {
        ok = false;
        notices.push(
          label(item.rule) + ': se queda en ' + ratioText(after) + ':1 y hacen falta '
          + ratioText(item.min) + ':1. Se ha dibujado con el color que mejor se lee de los '
          + 'disponibles. ' + advice(item.rule)
        );
        return;
      }
      if (winner !== declared) {
        notices.push(
          label(item.rule) + ': tu color daba ' + ratioText(before) + ':1 sobre ese fondo y hacen '
          + 'falta ' + ratioText(item.min) + ':1, así que se ha dibujado con ' + winner + ', que da '
          + ratioText(after) + ':1. ' + advice(item.rule)
        );
      }
    });
    if (!winnerPasses) {
      ok = false;
    }
  });
  return { tokens: resolved, report, notices, changed, ok };
}
function label(rule) {
  return typeof rule.label === 'string' && rule.label !== '' ? rule.label : String(rule.id || '');
}
function advice(rule) {
  return typeof rule.advice === 'string' ? rule.advice : '';
}
function entry(rule, from, to, ratio, passed, wasChanged) {
  return {
    id: String(rule.id || ''),
    label: label(rule),
    text: String(rule.text || ''),
    on: String(rule.on || ''),
    min: Number(rule.min) > 0 ? Number(rule.min) : 4.5,
    alpha: Number(rule.alpha) > 0 && Number(rule.alpha) <= 1 ? Number(rule.alpha) : 1,
    from: typeof from === 'string' ? from : '',
    to: typeof to === 'string' ? to : '',
    ratio: ratio === null ? null : Math.round(ratio * 100) / 100,
    ok: passed === true,
    changed: wasChanged === true,
    advice: advice(rule),
  };
}
export function canvasGuard(width, height, scale, limits) {
  const config = limits && typeof limits === 'object' ? limits : {};
  const factor = Math.max(1, Math.floor(Number(scale) || 1));
  const realWidth = Math.max(1, Math.floor(Number(width) || 1)) * factor;
  const realHeight = Math.max(1, Math.floor(Number(height) || 1)) * factor;
  const pixels = realWidth * realHeight;
  const side = Math.max(realWidth, realHeight);
  const maxPixelsSafe = Number(config.max_pixels_safe) || 16777216;
  const maxSideSafe = Number(config.max_side_safe) || 4096;
  const maxPixelsHard = Number(config.max_pixels_hard) || 33554432;
  const size = realWidth + '×' + realHeight;
  const mpx = decimal(pixels / 1000000);
  const tip = factor > 1
    ? 'Baja la escala de exportación.'
    : 'Hay que componer la pieza en un tamaño de origen menor: a 150 ppp en vez de 300, o en un '
      + 'formato más pequeño.';
  let level = 'ok';
  let message = 'La pieza mide ' + size + ' (' + mpx + ' megapíxeles) y se dibuja sin problema.';
  if (pixels > maxPixelsHard) {
    level = 'blocked';
    message = 'La pieza mediría ' + size + ' (' + mpx + ' megapíxeles) y eso está por encima del '
      + 'doble del área que aguanta un lienzo. No se intenta dibujar. ' + tip;
  } else if (pixels > maxPixelsSafe) {
    level = 'warn';
    message = 'La pieza mediría ' + size + ' (' + mpx + ' megapíxeles) y hay navegadores —Safari '
      + 'en iPad y iPhone, sobre todo— que no pasan de ' + decimal(maxPixelsSafe / 1000000)
      + ' megapíxeles: puede salir en blanco. ' + tip;
  } else if (side > maxSideSafe) {
    level = 'warn';
    message = 'La pieza mediría ' + size + ': el lado mayor son ' + side + ' píxeles y hay equipos '
      + 'que no dibujan por encima de ' + maxSideSafe + ', aunque el área total quepa. ' + tip;
  }
  return {
    ok: level === 'ok',
    level,
    width: realWidth,
    height: realHeight,
    scale: factor,
    pixels,
    side,
    megapixels: Math.round((pixels / 1000000) * 10) / 10,
    message,
  };
}
function decimal(value) {
  return (Math.round(value * 10) / 10).toFixed(1).replace('.', ',');
}
export function bestScale(width, height, limits) {
  const config = limits && typeof limits === 'object' ? limits : {};
  const declared = Array.isArray(config.export_scales) ? config.export_scales : [1];
  const scales = declared
    .map((value) => Math.max(1, Math.floor(Number(value) || 1)))
    .sort((a, b) => b - a);
  for (let index = 0; index < scales.length; index += 1) {
    if (canvasGuard(width, height, scales[index], config).ok) {
      return scales[index];
    }
  }
  return 1;
}
export function resolvePiece(payload, brand, scale) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const template = data.template && typeof data.template === 'object' ? data.template : {};
  const preset = data.preset && typeof data.preset === 'object' ? data.preset : {};
  const kit = brand === undefined || brand === null ? data.brand : brand;
  const resolved = resolveTokens(template.tokens, kit);
  const rules = Array.isArray(template.contrast) && template.contrast.length > 0
    ? template.contrast
    : defaultRules(resolved);
  const contrast = applyContrast(resolved, rules);
  const factor = Number(scale) > 0
    ? Math.floor(Number(scale))
    : Math.max(1, Math.floor(Number(preset.scale) || 1));
  return {
    tokens: contrast.tokens,
    report: contrast.report,
    notices: contrast.notices,
    changed: contrast.changed,
    ok: contrast.ok,
    guard: canvasGuard(preset.width, preset.height, factor, data.limits),
    scale: factor,
    version: PIECES_VERSION,
  };
}
function defaultRules(tokens) {
  if (normalizeHex(tokens.ink) === null || normalizeHex(tokens.surface) === null) {
    return [];
  }
  return [{
    id: 'texto-sobre-fondo',
    label: 'Texto sobre el fondo de la pieza',
    text: 'ink',
    on: 'surface',
    min: 4.5,
    alpha: 1,
    fallback: AUTO,
    advice: 'Es el par más usado de la marca y el primero que hay que revisar en el Brand Kit.',
  }];
}
export const ALIGNS = ['left', 'center', 'right'];
export const TYPE_ROLES = ['display', 'body', 'mono'];
export const LOGO_CELLS = [
  'auto',
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];
export const OVERLAY_MAX = 85;
export const COLOR_TOKENS = ['surface', 'ink', 'accent'];
export const CONTROLS = {
  align: '__align',
  type: '__type',
  overlay: '__overlay',
  logoPos: '__logo_pos',
  surface: '__color_surface',
  ink: '__color_ink',
  accent: '__color_accent',
};
export function readControls(values) {
  const source = values && typeof values === 'object' ? values : {};
  const align = ALIGNS.indexOf(String(source[CONTROLS.align] || '')) === -1
    ? ''
    : String(source[CONTROLS.align]);
  const type = TYPE_ROLES.indexOf(String(source[CONTROLS.type] || '')) === -1
    ? ''
    : String(source[CONTROLS.type]);
  const cell = LOGO_CELLS.indexOf(String(source[CONTROLS.logoPos] || '')) === -1
    ? 'auto'
    : String(source[CONTROLS.logoPos]);
  const asked = Number(source[CONTROLS.overlay]);
  const overlay = Number.isFinite(asked) ? clamp(Math.round(asked), 0, OVERLAY_MAX) : 0;
  const colors = {};
  COLOR_TOKENS.forEach((token) => {
    const hex = normalizeHex(source[CONTROLS[token]]);
    if (hex !== null) {
      colors[token] = hex;
    }
  });
  return { align, type, overlay, logoPos: cell, colors };
}
export function availableControls(template) {
  const spec = template && typeof template === 'object' ? template : {};
  const tokens = spec.tokens && typeof spec.tokens === 'object' ? spec.tokens : {};
  const found = { text: false, overlay: false, logo: false };
  eachLayer(Array.isArray(spec.layers) ? spec.layers : [], (layer) => {
    if (layer.type === 'text' || layer.type === 'textblock') {
      found.text = true;
    } else if (layer.type === 'overlay') {
      found.overlay = true;
    } else if (layer.type === 'logo') {
      found.logo = true;
    }
  });
  const colors = COLOR_TOKENS.filter((token) => isBrandColor(tokens[token]));
  return {
    align: found.text,
    type: found.text && isBrandFont(tokens.display),
    overlay: found.overlay,
    logo: found.logo,
    colors,
  };
}
function isBrandColor(value) {
  return typeof value === 'string' && /^\{\{\s*brand\.colors\.[a-z_]+\s*\}\}$/.test(value);
}
function isBrandFont(value) {
  return typeof value === 'string' && /^\{\{\s*brand\.fonts\.[a-z]+\.family\s*\}\}$/.test(value);
}
function eachLayer(layers, visit, depth) {
  const level = Number(depth) || 0;
  if (level > 4) {
    return;
  }
  layers.forEach((layer) => {
    if (!layer || typeof layer !== 'object') {
      return;
    }
    visit(layer);
    if (Array.isArray(layer.children)) {
      eachLayer(layer.children, visit, level + 1);
    }
  });
}
function copy(value) {
  return JSON.parse(JSON.stringify(value));
}
function raiseOverlay(layer, floor) {
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const minimum = floor / 100;
  if (style.gradient && Array.isArray(style.gradient.stops)) {
    style.gradient.stops.forEach((stop) => {
      const current = Number(stop.alpha);
      stop.alpha = Math.max(Number.isFinite(current) ? current : 1, minimum);
    });
  }
  const flat = Number(style.alpha);
  if (Number.isFinite(flat) || !style.gradient) {
    style.alpha = Math.max(Number.isFinite(flat) ? flat : 0.35, minimum);
  }
  layer.style = style;
}
function placeLogo(layer, preset, cell) {
  const box = layer.box && typeof layer.box === 'object' ? layer.box : null;
  if (box === null || (typeof box.follows === 'string' && box.follows !== '')) {
    return;
  }
  const rect = resolveBox(box);
  const width = Number(preset.width) || 0;
  const height = Number(preset.height) || 0;
  if (width <= 0 || height <= 0 || rect.w <= 0 || rect.h <= 0) {
    return;
  }
  const marginX = Math.max(0, Math.round(Math.min(rect.x, width - (rect.x + rect.w))));
  const marginY = Math.max(0, Math.round(Math.min(rect.y, height - (rect.y + rect.h))));
  const parts = cell.split('-');
  const vertical = parts[0];
  const horizontal = parts[1] || 'left';
  let x = Math.round((width - rect.w) / 2);
  let y = Math.round((height - rect.h) / 2);
  if (horizontal === 'left') {
    x = marginX;
  } else if (horizontal === 'right') {
    x = width - marginX - rect.w;
  }
  if (vertical === 'top') {
    y = marginY;
  } else if (vertical === 'bottom') {
    y = height - marginY - rect.h;
  }
  const next = Object.assign({}, box);
  next.x = x;
  next.y = y;
  next.w = rect.w;
  next.h = rect.h;
  next.anchor = 'top-left';
  layer.box = next;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  style.align = horizontal === 'center' ? 'center' : horizontal;
  layer.style = style;
}
function alignText(layer, preset, align) {
  const box = layer.box && typeof layer.box === 'object' ? layer.box : null;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  if (box === null || (typeof box.follows === 'string' && box.follows !== '')) {
    style.align = align;
    layer.style = style;
    return;
  }
  const rect = resolveBox(box);
  const width = Number(preset.width) || 0;
  if (width <= 0 || rect.w <= 0) {
    style.align = align;
    layer.style = style;
    return;
  }
  const next = Object.assign({}, box);
  next.x = rect.x;
  next.y = rect.y;
  next.anchor = 'top-left';
  layer.box = next;
  style.align = align;
  layer.style = style;
}
export function preparePiece(payload, values, scale) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const next = copy(data);
  const template = next.template && typeof next.template === 'object' ? next.template : {};
  const preset = next.preset && typeof next.preset === 'object' ? next.preset : {};
  const controls = readControls(values);
  const available = availableControls(template);
  next.template = template;
  next.preset = preset;
  const declared = template.tokens && typeof template.tokens === 'object' ? template.tokens : {};
  available.colors.forEach((token) => {
    if (Object.prototype.hasOwnProperty.call(controls.colors, token)) {
      declared[token] = controls.colors[token];
    }
  });
  if (available.type && controls.type !== '' && controls.type !== 'display') {
    declared.display = '{{brand.fonts.' + controls.type + '.family}}';
  }
  template.tokens = declared;
  const resolved = resolvePiece(next, next.brand, scale);
  template.tokens = resolved.tokens;
  const layers = Array.isArray(template.layers) ? template.layers : [];
  eachLayer(layers, (layer) => {
    if (layer.type === 'overlay' && controls.overlay > 0) {
      raiseOverlay(layer, controls.overlay);
    }
    if (layer.type === 'logo' && controls.logoPos !== 'auto') {
      placeLogo(layer, preset, controls.logoPos);
    }
    if ((layer.type === 'text' || layer.type === 'textblock') && controls.align !== '') {
      alignText(layer, preset, controls.align);
    }
  });
  return {
    payload: next,
    tokens: resolved.tokens,
    report: resolved.report,
    notices: resolved.notices,
    changed: resolved.changed,
    ok: resolved.ok,
    guard: resolved.guard,
    scale: resolved.scale,
    controls,
    available,
    version: PIECES_VERSION,
  };
}
const CELL_WORDS = {
  'top-left': 'arriba a la izquierda',
  'top-center': 'arriba en el centro',
  'top-right': 'arriba a la derecha',
  'middle-left': 'en medio a la izquierda',
  'middle-center': 'en el centro',
  'middle-right': 'en medio a la derecha',
  'bottom-left': 'abajo a la izquierda',
  'bottom-center': 'abajo en el centro',
  'bottom-right': 'abajo a la derecha',
};
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const ENGINE_STATES = {
  absent: 'absent',
  ready: 'ready',
  broken: 'broken',
  mismatch: 'mismatch',
};
let renderPromise = null;
function loadRenderer(ready, expected) {
  if (ready !== true) {
    return Promise.resolve({ module: null, state: ENGINE_STATES.absent });
  }
  if (renderPromise === null) {
    renderPromise = import('./brand-render.js')
      .then((module) => {
        if (!module || typeof module.render !== 'function' || typeof module.ENGINE_VERSION !== 'number') {
          return { module: null, state: ENGINE_STATES.broken };
        }
        if (expected > 0 && module.ENGINE_VERSION !== expected) {
          return { module: null, state: ENGINE_STATES.mismatch };
        }
        return { module, state: ENGINE_STATES.ready };
      })
      .catch(() => ({ module: null, state: ENGINE_STATES.absent }));
  }
  return renderPromise;
}
function one(root, selector) {
  return root.querySelector(selector);
}
function many(root, selector) {
  return Array.prototype.slice.call(root.querySelectorAll(selector));
}
function isSameOrigin(url) {
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch (error) {
    return false;
  }
}
export async function initEditor(root) {
  const canvas = one(root, '[data-bs-canvas]');
  const dataNode = document.getElementById('bs-piece-data');
  if (canvas === null || dataNode === null || typeof canvas.getContext !== 'function') {
    return;
  }
  let payload = null;
  try {
    payload = JSON.parse(dataNode.textContent || '{}');
  } catch (error) {
    window.console.warn('[brand-studio] payload de pieza ilegible', error);
    return;
  }
  const status = one(root, '[data-bs-status]');
  const note = one(root, '[data-bs-save-note]');
  const saveButton = one(root, '[data-bs-save]');
  const downloadButton = one(root, '[data-bs-download]');
  const formatSelect = one(root, '[data-bs-format]');
  const description = one(root, '[data-bs-desc]');
  const fallback = one(root, '[data-bs-canvas-fallback]');
  const safeToggle = one(root, '[data-bs-safe]');
  const noticeBox = one(root, '[data-bs-notices]');
  const preset = payload.preset && typeof payload.preset === 'object' ? payload.preset : {};
  const slots = Array.isArray(payload.template && payload.template.slots)
    ? payload.template.slots
    : [];
  const engine = await loadRenderer(
    root.dataset.engineReady === 'true',
    Number(root.dataset.engine) || 0
  );
  root.dataset.engineReady = engine.module === null ? 'false' : 'true';
  root.dataset.engineState = engine.state;
  const images = Object.create(null);
  function values() {
    const out = { __images: images };
    many(root, '[data-bs-field]').forEach((node) => {
      out[node.dataset.bsField] = node.value;
    });
    return out;
  }
  function say(message) {
    if (status) {
      status.textContent = message;
    }
  }
  function tell(messages) {
    if (noticeBox === null) {
      return;
    }
    noticeBox.textContent = '';
    messages.forEach((message) => {
      const line = document.createElement('p');
      line.className = 'bs-limit';
      line.textContent = message;
      noticeBox.appendChild(line);
    });
    noticeBox.hidden = messages.length === 0;
  }
  function describe(v, prepared) {
    if (description === null) {
      return;
    }
    const parts = [
      String(payload.template && payload.template.name ? payload.template.name : 'Pieza'),
      (preset.width || 0) + '×' + (preset.height || 0) + ' píxeles',
    ];
    slots.forEach((slot) => {
      const id = String(slot.id || '');
      const type = String(slot.type || 'text');
      if (type === 'image') {
        if (images[id]) {
          parts.push(String(slot.label || id).toLowerCase() + ' tuya');
        }
        return;
      }
      if (type === 'logo' || type === 'color') {
        return;
      }
      const written = String(v[id] === undefined || v[id] === null ? '' : v[id]).trim();
      if (written !== '') {
        parts.push(String(slot.label || id).toLowerCase() + ' «' + written + '»');
      }
    });
    const controls = prepared.controls;
    if (prepared.available.align && controls.align !== '') {
      parts.push('texto ' + { left: 'a la izquierda', center: 'centrado', right: 'a la derecha' }[controls.align]);
    }
    if (prepared.available.overlay && controls.overlay > 0) {
      parts.push('superposición del ' + controls.overlay + ' por ciento como mínimo');
    }
    if (prepared.available.logo && controls.logoPos !== 'auto') {
      parts.push('logotipo ' + CELL_WORDS[controls.logoPos]);
    }
    description.textContent = parts.join(', ') + '.';
  }
  let chain = Promise.resolve();
  let scheduled = false;
  function paint(options) {
    const clean = options === undefined ? false : options.clean === true;
    if (!clean) {
      if (scheduled) {
        return chain;
      }
      scheduled = true;
    }
    chain = chain.then(() => {
      if (!clean) {
        scheduled = false;
      }
      return draw(clean);
    });
    return chain;
  }
  async function draw(clean) {
    const withGuides = !clean && safeToggle !== null && safeToggle.checked;
    const v = values();
    const prepared = preparePiece(payload, v);
    try {
      if (engine.module === null) {
        canvas.hidden = true;
        return;
      }
      const result = await engine.module.render(canvas, prepared.payload, v, {
        crisp: true,
        safe: withGuides,
      });
      const drawn = result === undefined || result === null || result.drawn !== false;
      const guard = result && result.guard ? result.guard : prepared.guard;
      canvas.hidden = false;
      if (fallback) {
        fallback.hidden = true;
      }
      const messages = prepared.notices.slice();
      if (result && Array.isArray(result.notices)) {
        result.notices.forEach((message) => {
          if (messages.indexOf(message) === -1) {
            messages.push(message);
          }
        });
      }
      if (!drawn && messages.indexOf(guard.message) === -1) {
        messages.push(guard.message);
      }
      tell(messages);
      say(drawn ? '' : guard.message);
    } catch (error) {
      window.console.error('[brand-studio] no se ha podido componer', error);
      canvas.hidden = true;
      say('No se ha podido componer la pieza en este navegador.');
    } finally {
      describe(v, prepared);
    }
  }
  many(root, '[data-bs-field]').forEach((node) => {
    node.addEventListener('input', () => paint());
    node.addEventListener('change', () => paint());
  });
  if (safeToggle) {
    safeToggle.addEventListener('change', () => paint());
  }
  many(root, '[data-bs-picker]').forEach((picker) => {
    const hex = document.getElementById(picker.dataset.bsPicker);
    if (hex === null) {
      return;
    }
    picker.hidden = false;
    picker.removeAttribute('tabindex');
    picker.addEventListener('input', () => {
      hex.value = String(picker.value || '').toUpperCase();
      paint();
    });
    hex.addEventListener('input', () => {
      const value = normalizeHex(hex.value);
      if (value !== null) {
        picker.value = value;
      }
    });
  });
  many(root, '[data-bs-field="' + CONTROLS.overlay + '"]').forEach((node) => {
    function announce() {
      node.setAttribute('aria-valuetext', 'Superposición al ' + (Number(node.value) || 0) + ' por ciento');
    }
    node.addEventListener('input', announce);
    announce();
  });
  many(root, '[data-bs-image]').forEach((node) => {
    node.addEventListener('change', () => {
      const file = node.files && node.files[0];
      const slot = node.dataset.bsImage;
      if (!file) {
        delete images[slot];
        paint();
        return;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        say(
          'Esa fotografía ocupa ' + Math.round(file.size / 1048576) + ' MB y el tope son '
          + Math.round(MAX_PHOTO_BYTES / 1048576) + '. Componer una pieza con ella dejaría la '
          + 'pestaña colgada, así que no se abre.'
        );
        node.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          images[slot] = image;
          paint();
        };
        image.onerror = () => {
          say('Ese fichero no se abre como imagen en este navegador.');
        };
        image.src = String(reader.result || '');
      };
      reader.onerror = () => {
        say('No se ha podido leer ese fichero.');
      };
      reader.readAsDataURL(file);
    });
  });
  const brand = payload.brand && typeof payload.brand === 'object' ? payload.brand : {};
  const logoUrl = brand.logo && typeof brand.logo === 'object' ? brand.logo.auto : null;
  if (typeof logoUrl === 'string' && logoUrl !== '' && isSameOrigin(logoUrl)) {
    const logo = new Image();
    logo.onload = () => {
      images.__logo = logo;
      paint();
    };
    logo.src = logoUrl;
  } else if (typeof logoUrl === 'string' && logoUrl !== '') {
    window.console.warn('[brand-studio] logotipo de otro origen: no se dibuja');
  }
  const FORMATS = ['png', 'jpg', 'webp'];
  function normalizeFormat(value) {
    const wanted = String(value === undefined || value === null ? '' : value)
      .trim()
      .toLowerCase();
    return wanted === 'jpeg' ? 'jpg' : wanted;
  }
  function defaultFormat() {
    const declared = Array.isArray(preset.formats) ? preset.formats : [];
    for (let index = 0; index < declared.length; index += 1) {
      const candidate = normalizeFormat(declared[index]);
      if (FORMATS.indexOf(candidate) !== -1) {
        return candidate;
      }
    }
    return 'png';
  }
  function chosenFormat() {
    if (!formatSelect || typeof formatSelect.value !== 'string') {
      return defaultFormat();
    }
    const wanted = normalizeFormat(formatSelect.value);
    return FORMATS.indexOf(wanted) === -1 ? defaultFormat() : wanted;
  }
  function syncDownloadLabel() {
    if (!downloadButton) {
      return;
    }
    downloadButton.textContent = 'Descargar el ' + chosenFormat().toUpperCase();
  }
  async function toBlob(prepared) {
    if (typeof engine.module.renderToBlob === 'function') {
      return engine.module.renderToBlob(prepared.payload, values(), {
        scale: prepared.scale,
        format: chosenFormat(),
      });
    }
    await paint({ clean: true });
    const blob = await new Promise((resolve) => {
      if (typeof canvas.toBlob !== 'function') {
        resolve(null);
        return;
      }
      canvas.toBlob(resolve, 'image/png');
    });
    if (safeToggle !== null && safeToggle.checked) {
      paint();
    }
    return blob;
  }
  function extensionOf(blob) {
    const type = String((blob && blob.type) || 'image/png');
    if (type === 'image/jpeg') {
      return 'jpg';
    }
    if (type === 'image/webp') {
      return 'webp';
    }
    return 'png';
  }
  function fileName(name, extension) {
    const clean = String(name || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    return (clean === '' ? 'pieza' : clean.slice(0, 60)) + '.' + extension;
  }
  if (downloadButton) {
    downloadButton.addEventListener('click', async () => {
      if (engine.module === null) {
        say('Aquí no hay nada compuesto que descargar.');
        return;
      }
      downloadButton.disabled = true;
      say('Preparando la descarga…');
      try {
        const blob = await toBlob(preparePiece(payload, values()));
        if (blob === null || blob === undefined) {
          say('Este navegador no sabe exportar el lienzo.');
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName(values().__name, extensionOf(blob));
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        say('Descargada.');
      } catch (error) {
        window.console.error('[brand-studio] descarga fallida', error);
        say('No se ha podido preparar el fichero en este navegador.');
      } finally {
        downloadButton.disabled = false;
      }
    });
  }
  if (saveButton && root.dataset.storeUrl) {
    saveButton.addEventListener('click', async () => {
      if (engine.module === null) {
        say('Aquí no hay nada compuesto que guardar.');
        return;
      }
      saveButton.disabled = true;
      say('Guardando…');
      const v = values();
      let blob = null;
      try {
        blob = await toBlob(preparePiece(payload, v));
      } catch (error) {
        window.console.error('[brand-studio] composicion fallida', error);
      }
      if (blob === null || blob === undefined) {
        saveButton.disabled = false;
        say('No se ha podido componer el fichero en este navegador, así que no se ha guardado nada.');
        return;
      }
      const spec = {};
      Object.keys(v).forEach((key) => {
        if (key !== '__images') {
          spec[key] = v[key];
        }
      });
      const body = new FormData();
      body.append('_token', root.dataset.csrf || '');
      body.append('pieza', blob, fileName('pieza', extensionOf(blob)));
      body.append('nombre', v.__name || 'Pieza');
      body.append('etiquetas', v.__tags || '');
      body.append('alt', v.__alt || '');
      body.append('canal', root.dataset.channel || '');
      body.append('preset', root.dataset.preset || '');
      body.append('plantilla', root.dataset.template || '');
      body.append('plantilla_version', root.dataset.templateVersion || '1.0.0');
      body.append('spec', JSON.stringify(spec));
      body.append('motor', String(engine.module.ENGINE_VERSION));
      body.append('ua', navigator.userAgent.slice(0, 64));
      body.append('dpr', String(window.devicePixelRatio || 1));
      if (brand.kit_id) {
        body.append('kit', String(brand.kit_id));
      }
      if (brand.kit_version_id) {
        body.append('kit_version', String(brand.kit_version_id));
      }
      if (brand.kit_revision) {
        body.append('kit_revision', String(brand.kit_revision));
      }
      try {
        const response = await fetch(root.dataset.storeUrl, {
          method: 'POST',
          body: body,
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
        });
        const result = await response.json();
        if (response.ok) {
          say('Guardada como ' + (result.etiqueta || 'V1') + '. Ya está en tu biblioteca.');
        } else {
          say(result.message || 'No se ha podido guardar la pieza.');
        }
      } catch (error) {
        window.console.error('[brand-studio] guardado fallido', error);
        say('No hemos podido contactar con el servidor. Vuelve a intentarlo.');
      }
      saveButton.disabled = false;
    });
  }
  if (engine.module === null) {
    if (note) {
      note.textContent = engineExplanation(engine.state);
    }
    return;
  }
  if (note) {
    note.hidden = true;
  }
  if (downloadButton) {
    downloadButton.hidden = false;
    syncDownloadLabel();
  }
  if (formatSelect) {
    const field = formatSelect.closest('.field');
    if (field) {
      field.hidden = false;
    } else {
      formatSelect.hidden = false;
    }
    formatSelect.addEventListener('change', syncDownloadLabel);
  }
  if (saveButton && root.dataset.storeUrl) {
    saveButton.hidden = false;
  }
  if (document.fonts && typeof document.fonts.ready === 'object') {
    document.fonts.ready.then(() => paint(), () => paint());
  }
  await paint();
}
function engineExplanation(state) {
  if (state === ENGINE_STATES.mismatch) {
    return 'El motor de plantillas instalado en este entorno no es de la misma versión que las '
      + 'plantillas del catálogo. No se compone nada: una pieza dibujada con un motor que no le '
      + 'corresponde sale a medias y no se nota hasta que está publicada.';
  }
  if (state === ENGINE_STATES.broken) {
    return 'El motor de plantillas de este entorno está incompleto y no se puede usar. La pantalla '
      + 'sigue en pie y tu contenido no se ha perdido, pero aquí no se va a dibujar nada hasta que '
      + 'se arregle.';
  }
  return 'El motor que dibuja esta plantilla capa a capa todavía no está instalado en este entorno, '
    + 'así que la vista previa no se puede componer. Puedes escribir y revisar el contenido; en '
    + 'cuanto el motor esté, la pieza sale con lo que ya has puesto.';
}
export function init() {
  const editor = document.querySelector('[data-bs-editor]');
  if (editor === null || editor.dataset.bsReady === 'true') {
    return;
  }
  editor.dataset.bsReady = 'true';
  initEditor(editor).catch((error) => window.console.error('[brand-studio] editor', error));
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
export default {
  PIECES_VERSION,
  CONTROLS,
  ALIGNS,
  TYPE_ROLES,
  LOGO_CELLS,
  COLOR_TOKENS,
  OVERLAY_MAX,
  init,
  initEditor,
  preparePiece,
  readControls,
  availableControls,
  resolvePiece,
  resolveTokens,
  resolveValue,
  readBinding,
  applyContrast,
  canvasGuard,
  bestScale,
  effectiveRatio,
  blend,
  normalizeHex,
};
