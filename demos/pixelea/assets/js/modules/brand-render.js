import {
  ELLIPSIS,
  applyFont,
  bestInkOn,
  charOffsets,
  clamp,
  clearMeasureCache,
  containRect,
  contains,
  coverSource,
  ellipsePath,
  ellipsize,
  fitText,
  fontString,
  isDark,
  isHex,
  measureWidth,
  resetLetterSpacing,
  resolveBox,
  roundRectPath,
  safeAreaRect,
  transformText,
  withAlpha,
} from './brand-layout.js';
import { resolvePiece, resolveValue, normalizeHex } from './brand-pieces.js';
import {
  applyShadow,
  averageLuminance,
  buildGradient,
  canvasBlob,
  clearShadow,
  createCanvas,
  ensureFonts,
  isDrawable,
  loadImage,
  mimeFor,
  prepareContext,
  primaryFamily,
  resetPaint,
} from './brand-canvas.js';
export const ENGINE_VERSION = 1;
export const LAYER_TYPES = [
  'rect',
  'roundrect',
  'ellipse',
  'line',
  'text',
  'textblock',
  'image',
  'logo',
  'overlay',
  'group',
];
const LOGO_VARIANTS = ['auto', 'light', 'dark', 'mono'];
const TEXT_TYPES = ['text', 'textblock'];
const metricsCache = new Map();
const METRICS_CACHE_MAX = 400;
let measuresPurged = false;
const warnedTypes = new Set();
export async function render(canvas, payload, values, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const data = payload && typeof payload === 'object' ? payload : {};
  const input = values && typeof values === 'object' ? values : {};
  const template = data.template && typeof data.template === 'object' ? data.template : {};
  const preset = data.preset && typeof data.preset === 'object' ? data.preset : {};
  const brand = data.brand && typeof data.brand === 'object' ? data.brand : {};
  const design = {
    width: Math.max(1, Math.round(Number(preset.width) || canvas.width || 1)),
    height: Math.max(1, Math.round(Number(preset.height) || canvas.height || 1)),
  };
  const resolved = resolvePiece(data, brand, Number(opts.scale) > 0 ? Number(opts.scale) : 0);
  const tokens = resolved.tokens;
  const guard = resolved.guard;
  if (guard && guard.level === 'blocked') {
    window.console.warn('[brand-render] ' + guard.message);
    drawNotice(canvas, design, guard.message, tokens);
    return report(resolved, template, preset, 1, false, [guard.message]);
  }
  if (guard && guard.level === 'warn') {
    window.console.warn('[brand-render] ' + guard.message);
  }
  const factor = chooseFactor(canvas, design, opts, guard);
  const ctx = prepareContext(canvas, design, factor);
  if (ctx === null) {
    throw new Error('Este navegador no da un contexto 2D para el lienzo.');
  }
  const tree = Array.isArray(template.layers) ? template.layers : [];
  const flat = flatten(tree);
  const plan = flat.map((layer) => textPlanOf(layer, tokens, brand, input));
  const specs = [];
  let sample = '';
  plan.forEach((entry) => {
    if (entry === null) {
      return;
    }
    specs.push({ family: entry.style.family, weight: entry.style.weight, size: entry.style.size });
    sample += transformText(entry.text, entry.style.transform);
  });
  await ensureFonts(specs, sample);
  if (!measuresPurged) {
    clearMeasureCache();
    measuresPurged = true;
  }
  const images = await collectImages(flat, tokens, brand, input);
  const layouts = layoutAll(ctx, flat, { tokens, brand, values: input, images });
  const context = {
    ctx,
    tokens,
    brand,
    values: input,
    images,
    layouts,
    design,
    factor,
    preset,
  };
  drawList(tree, context);
  if (opts.safe === true || input.__safe === true) {
    drawSafeArea(ctx, preset, design, tokens);
  }
  resetPaint(ctx);
  return report(resolved, template, preset, factor, true, guard && guard.level === 'warn' ? [guard.message] : []);
}
export function preview(canvas, payload, values, options) {
  const opts = options && typeof options === 'object' ? options : {};
  return render(canvas, payload, values, Object.assign({}, opts, {
    crisp: opts.crisp === undefined ? true : opts.crisp,
  }));
}
export async function renderToBlob(payload, values, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const data = payload && typeof payload === 'object' ? payload : {};
  const preset = data.preset && typeof data.preset === 'object' ? data.preset : {};
  const width = Math.max(1, Math.round(Number(preset.width) || 1));
  const height = Math.max(1, Math.round(Number(preset.height) || 1));
  const scale = Number(opts.scale) > 0 ? Math.floor(Number(opts.scale)) : 1;
  const canvas = createCanvas(width * scale, height * scale);
  await render(canvas, data, values, { scale, safe: false, crisp: false });
  const formats = Array.isArray(preset.formats) && preset.formats.length > 0 ? preset.formats : ['png'];
  const type = mimeFor(opts.format === undefined ? formats[0] : opts.format);
  return canvasBlob(canvas, type, opts.quality);
}
function chooseFactor(canvas, design, opts, guard) {
  const implied = canvas.width > 0 ? canvas.width / design.width : 1;
  if (Number(opts.scale) > 0) {
    return Math.max(0.05, Number(opts.scale));
  }
  let factor = implied > 0 ? implied : 1;
  if (opts.crisp === true && typeof canvas.getBoundingClientRect === 'function') {
    const box = canvas.getBoundingClientRect();
    const dpr = Number(window.devicePixelRatio) || 1;
    if (box.width > 0) {
      const needed = (box.width * dpr) / design.width;
      factor = Math.max(factor, Math.ceil(needed));
    }
  }
  const limit = guard && Number(guard.width) > 0 ? Number(guard.width) / design.width : factor;
  return clamp(factor, 0.05, Math.max(1, Math.max(limit, implied)));
}
function flatten(layers) {
  const flat = [];
  layers.forEach((layer) => {
    if (!layer || typeof layer !== 'object') {
      return;
    }
    flat.push(layer);
    if (Array.isArray(layer.layers)) {
      flatten(layer.layers).forEach((child) => flat.push(child));
    }
  });
  return flat;
}
function value(raw, tokens, brand) {
  return resolveValue(raw, tokens, brand);
}
function color(raw, tokens, brand) {
  const resolvedValue = value(raw, tokens, brand);
  if (isHex(resolvedValue)) {
    return resolvedValue.toUpperCase();
  }
  return normalizeHex(resolvedValue);
}
function number(raw, tokens, brand, byDefault) {
  const parsed = Number(value(raw, tokens, brand));
  return Number.isFinite(parsed) ? parsed : byDefault;
}
function alphaOf(style, tokens, brand) {
  if (style.alpha === undefined) {
    return 1;
  }
  return clamp(number(style.alpha, tokens, brand, 1), 0, 1);
}
function rgbaOf(tokens, brand) {
  return (raw, alpha) => {
    const hex = color(raw, tokens, brand);
    return hex === null ? 'rgba(0, 0, 0, 0)' : withAlpha(hex, alpha);
  };
}
function hasValue(slot, values, images) {
  if (isDrawable(images[slot])) {
    return true;
  }
  const raw = values[slot];
  return typeof raw === 'string' ? raw.trim() !== '' : raw !== undefined && raw !== null && raw !== '';
}
function isVisible(layer, values, images) {
  const condition = layer.visible_if;
  if (typeof condition !== 'string' || condition === '') {
    return true;
  }
  return condition.split('&&').every((term) => {
    const match = /^\s*slot\.([a-z][a-z0-9_]{0,31})\.(present|empty)\s*$/.exec(term);
    if (match === null) {
      return true;
    }
    const present = hasValue(match[1], values, images);
    return match[2] === 'present' ? present : !present;
  });
}
function textStyleOf(layer, tokens, brand) {
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  return {
    family: primaryFamily(value(style.family, tokens, brand)),
    weight: value(style.weight, tokens, brand) || 400,
    size: Math.max(1, number(style.size, tokens, brand, 16)),
    tracking: number(style.tracking, tokens, brand, 0),
    transform: value(style.transform, tokens, brand) === 'uppercase' ? 'uppercase' : 'none',
  };
}
function textPlanOf(layer, tokens, brand, values) {
  if (TEXT_TYPES.indexOf(layer.type) === -1) {
    return null;
  }
  const raw = typeof layer.slot === 'string' && layer.slot !== ''
    ? values[layer.slot]
    : layer.text;
  const text = value(raw === undefined || raw === null ? '' : String(raw), tokens, brand);
  return { text, style: textStyleOf(layer, tokens, brand) };
}
function fontMetrics(ctx, style) {
  const key = fontString(style);
  const cached = metricsCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  applyFont(ctx, style);
  const probe = ctx.measureText('Hxdpg');
  const size = style.size;
  let ascent = Number(probe.fontBoundingBoxAscent);
  let descent = Number(probe.fontBoundingBoxDescent);
  if (!Number.isFinite(ascent) || ascent <= 0) {
    ascent = Number(probe.actualBoundingBoxAscent);
  }
  if (!Number.isFinite(descent) || descent < 0) {
    descent = Number(probe.actualBoundingBoxDescent);
  }
  const metrics = {
    ascent: Number.isFinite(ascent) && ascent > 0 ? ascent : size * 0.8,
    descent: Number.isFinite(descent) && descent >= 0 ? descent : size * 0.2,
  };
  if (metricsCache.size >= METRICS_CACHE_MAX) {
    metricsCache.clear();
  }
  metricsCache.set(key, metrics);
  return metrics;
}
function blockTopFor(mode, rect, lines, metrics, lineStep) {
  const height = blockHeightOf(lines, metrics, lineStep);
  if (mode === 'alphabetic') {
    if (lines <= 0) {
      return rect.y + rect.h;
    }
    return rect.y + rect.h - metrics.ascent - (lines - 1) * lineStep;
  }
  if (mode === 'bottom') {
    return rect.y + rect.h - height;
  }
  if (mode === 'middle') {
    return rect.y + (rect.h - height) / 2;
  }
  return rect.y;
}
function blockHeightOf(lines, metrics, lineStep) {
  if (lines <= 0) {
    return 0;
  }
  return (lines - 1) * lineStep + metrics.ascent + metrics.descent;
}
function verticalFromAnchor(anchor) {
  const vertical = String(anchor || 'top-left').split('-')[0];
  if (vertical === 'bottom') {
    return 'bottom';
  }
  if (vertical === 'middle') {
    return 'middle';
  }
  return 'top';
}
function layoutAll(ctx, flat, env) {
  const byId = new Map();
  const done = new Map();
  const busy = new Set();
  flat.forEach((layer) => {
    if (typeof layer.id === 'string' && layer.id !== '') {
      byId.set(layer.id, layer);
    }
  });
  const layoutFor = (id) => {
    if (done.has(id)) {
      return done.get(id);
    }
    const layer = byId.get(id);
    if (layer === undefined) {
      return null;
    }
    if (busy.has(id)) {
      window.console.warn(
        '[brand-render] las capas «' + id + '» y las que la referencian se persiguen en círculo con '
        + '«follows» o «wraps». Se corta la cadena para no colgar la pestaña.'
      );
      return null;
    }
    busy.add(id);
    const result = layoutOne(ctx, layer, env, layoutFor);
    busy.delete(id);
    done.set(id, result);
    return result;
  };
  flat.forEach((layer) => {
    if (typeof layer.id === 'string' && layer.id !== '') {
      layoutFor(layer.id);
    }
  });
  return done;
}
function layoutOne(ctx, layer, env, layoutFor) {
  const visible = isVisible(layer, env.values, env.images);
  const box = layer.box && typeof layer.box === 'object' ? layer.box : null;
  if (box === null) {
    return { visible, rect: null, contentRect: null, flowBottom: 0, fitted: null, text: '' };
  }
  let y = Number(box.y) || 0;
  if (typeof box.follows === 'string' && box.follows !== '') {
    const previous = layoutFor(box.follows);
    if (previous !== null && previous.flowBottom !== undefined) {
      y = previous.flowBottom + (Number(box.gap) || 0);
    }
  }
  let w = Number(box.w) || 0;
  let h = Number(box.h) || 0;
  const padX = Number(box.pad_x) || 0;
  const hasPadY = box.pad_y !== undefined;
  const padY = Number(box.pad_y) || 0;
  if (typeof box.wraps === 'string' && box.wraps !== '') {
    const inner = layoutFor(box.wraps);
    if (inner !== null && inner.contentRect !== null) {
      w = Math.max(w, inner.contentRect.w + padX * 2);
      if (hasPadY) {
        h = inner.contentRect.h + padY * 2;
      }
    }
  }
  const rect = resolveBox({ x: Number(box.x) || 0, y, w, h, anchor: box.anchor });
  if (TEXT_TYPES.indexOf(layer.type) !== -1) {
    return layoutText(ctx, layer, rect, box, env, visible);
  }
  const contentRect = layoutBoxContent(layer, rect, env, visible);
  return {
    visible,
    rect,
    contentRect,
    flowBottom: contentRect.y + contentRect.h,
    fitted: null,
    text: '',
  };
}
function layoutText(ctx, layer, rect, box, env, visible) {
  const plan = textPlanOf(layer, env.tokens, env.brand, env.values);
  const style = plan.style;
  const declared = layer.fit && typeof layer.fit === 'object' ? layer.fit : {};
  const rawStyle = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const padX = Number(box.pad_x) || 0;
  const padY = Number(box.pad_y) || 0;
  const content = {
    x: rect.x + padX,
    y: rect.y + padY,
    w: Math.max(1, rect.w - padX * 2),
    h: Math.max(1, rect.h - padY * 2),
  };
  const single = layer.type === 'text';
  const lineHeight = rawStyle.line_height !== undefined
    ? number(rawStyle.line_height, env.tokens, env.brand, 1.2)
    : (Number(declared.line_height) || 1.2);
  const fit = {
    mode: typeof declared.mode === 'string' ? declared.mode : (single ? 'shrink' : 'wrap-shrink'),
    min_size: Number(declared.min_size) || 0,
    max_size: Number(declared.max_size) || 0,
    step: Number(declared.step) || 1,
    max_lines: single ? 1 : Math.max(1, Number(declared.max_lines) || 3),
    line_height: single ? 1 : lineHeight,
    balance: declared.balance === true,
    overflow: declared.overflow === 'clip' ? 'clip' : 'ellipsis',
  };
  const fitted = visible
    ? fitText(ctx, plan.text, style, fit, { w: content.w, h: content.h })
    : { lines: [], size: style.size, truncated: false };
  const drawStyle = Object.assign({}, style, { size: fitted.size });
  if (fitted.truncated === true && fit.overflow === 'ellipsis' && fitted.lines.length > 0) {
    const last = fitted.lines.length - 1;
    if (String(fitted.lines[last]).slice(-1) !== ELLIPSIS) {
      fitted.lines[last] = ellipsize(ctx, fitted.lines[last] + ELLIPSIS, drawStyle, content.w);
    }
  }
  const metrics = fontMetrics(ctx, drawStyle);
  const lineStep = fitted.size * lineHeight;
  let align = value(rawStyle.align, env.tokens, env.brand);
  if (align !== 'center' && align !== 'right') {
    align = 'left';
  }
  const mode = rawStyle.baseline === undefined
    ? verticalFromAnchor(box.anchor)
    : String(value(rawStyle.baseline, env.tokens, env.brand));
  const lines = fitted.lines;
  const blockTop = blockTopFor(mode, content, lines.length, metrics, lineStep);
  const height = blockHeightOf(lines.length, metrics, lineStep);
  const placed = lines.map((line, index) => {
    const width = measureWidth(ctx, line, drawStyle);
    let x = content.x;
    if (align === 'center') {
      x = content.x + (content.w - width) / 2;
    } else if (align === 'right') {
      x = content.x + content.w - width;
    }
    return { text: line, x, baseline: blockTop + metrics.ascent + index * lineStep, width };
  });
  const widest = placed.reduce((max, line) => Math.max(max, line.width), 0);
  const left = placed.reduce((min, line) => Math.min(min, line.x), content.x + content.w);
  return {
    visible,
    rect,
    contentRect: {
      x: placed.length === 0 ? content.x : left,
      y: blockTop,
      w: widest,
      h: height,
    },
    flowBottom: blockTop + height,
    fitted: { lines: placed, style: drawStyle, truncated: fitted.truncated },
    text: plan.text,
  };
}
function layoutBoxContent(layer, rect, env, visible) {
  if (!visible) {
    return { x: rect.x, y: rect.y, w: 0, h: 0 };
  }
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  if (layer.type === 'logo' || layer.type === 'image') {
    const image = imageForLayer(layer, env);
    const fit = value(style.fit, env.tokens, env.brand);
    if (isDrawable(image) && fit !== 'cover') {
      const align = value(style.align, env.tokens, env.brand);
      return containRect(
        { width: image.naturalWidth, height: image.naturalHeight },
        rect,
        align === 'center' || align === 'right' ? align : 'left'
      );
    }
  }
  return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
}
function logoVariant(layer, env) {
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const fromSlot = typeof layer.slot === 'string' ? env.values[layer.slot] : null;
  if (typeof fromSlot === 'string' && LOGO_VARIANTS.indexOf(fromSlot) !== -1) {
    return fromSlot;
  }
  const declared = value(style.variant, env.tokens, env.brand);
  return LOGO_VARIANTS.indexOf(declared) !== -1 ? declared : 'auto';
}
function logoUrl(variant, brand) {
  const logo = brand && typeof brand.logo === 'object' && brand.logo !== null ? brand.logo : {};
  const chosen = logo[variant];
  if (typeof chosen === 'string' && chosen !== '') {
    return chosen;
  }
  return typeof logo.auto === 'string' && logo.auto !== '' ? logo.auto : '';
}
async function collectImages(flat, tokens, brand, values) {
  const provided = values.__images && typeof values.__images === 'object' ? values.__images : {};
  const images = Object.create(null);
  Object.keys(provided).forEach((key) => {
    images[key] = provided[key];
  });
  const wanted = new Set();
  flat.forEach((layer) => {
    if (layer.type !== 'logo') {
      return;
    }
    const variant = logoVariant(layer, { values, tokens, brand });
    if (variant === 'auto') {
      wanted.add(logoUrl('light', brand));
      wanted.add(logoUrl('dark', brand));
    } else {
      wanted.add(logoUrl(variant, brand));
    }
    wanted.add(logoUrl('auto', brand));
  });
  const urls = Array.from(wanted).filter((url) => typeof url === 'string' && url !== '');
  const loaded = await Promise.all(urls.map((url) => loadImage(url)));
  urls.forEach((url, index) => {
    if (loaded[index] !== null) {
      images['url:' + url] = loaded[index];
    }
  });
  return images;
}
function imageForLayer(layer, env) {
  if (layer.type === 'image') {
    const slot = typeof layer.slot === 'string' ? layer.slot : '';
    return slot !== '' && isDrawable(env.images[slot]) ? env.images[slot] : null;
  }
  if (layer.type !== 'logo') {
    return null;
  }
  const url = logoUrl(logoVariant(layer, env), env.brand);
  const cached = env.images['url:' + url];
  if (isDrawable(cached)) {
    return cached;
  }
  return isDrawable(env.images.__logo) ? env.images.__logo : null;
}
function resolveLogoImage(layer, rect, context) {
  let variant = logoVariant(layer, context);
  if (variant === 'auto') {
    const luminance = averageLuminance(context.ctx, rect, context.factor);
    if (luminance !== null) {
      variant = luminance >= 0.5 ? 'light' : 'dark';
    } else {
      const surface = color('{{tokens.surface}}', context.tokens, context.brand);
      variant = surface !== null && isDark(surface) ? 'dark' : 'light';
    }
  }
  const url = logoUrl(variant, context.brand);
  const cached = context.images['url:' + url];
  if (isDrawable(cached)) {
    return cached;
  }
  return isDrawable(context.images.__logo) ? context.images.__logo : null;
}
function drawList(layers, context) {
  layers.forEach((layer) => {
    if (!layer || typeof layer !== 'object') {
      return;
    }
    try {
      drawLayer(layer, context);
    } catch (error) {
      window.console.error(
        '[brand-render] la capa «' + String(layer.id) + '» (' + String(layer.type) + ') no se ha '
        + 'podido dibujar.',
        error
      );
    } finally {
      resetPaint(context.ctx);
    }
  });
}
function drawLayer(layer, context) {
  const layout = context.layouts.get(layer.id);
  if (layout === undefined || layout.visible !== true) {
    return;
  }
  const ctx = context.ctx;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const rect = layout.rect;
  const inherited = Number(context.groupAlpha);
  ctx.globalAlpha = alphaOf(style, context.tokens, context.brand)
    * (Number.isFinite(inherited) ? clamp(inherited, 0, 1) : 1);
  switch (layer.type) {
    case 'rect':
      drawShape(layer, rect, context, (target) => {
        target.beginPath();
        target.rect(rect.x, rect.y, rect.w, rect.h);
      });
      return;
    case 'roundrect':
      drawShape(layer, rect, context, (target) => {
        roundRectPath(target, rect, number(style.radius, context.tokens, context.brand, 0));
      });
      return;
    case 'ellipse':
      drawShape(layer, rect, context, (target) => {
        ellipsePath(target, rect);
      });
      return;
    case 'line':
      drawLine(layer, rect, context);
      return;
    case 'text':
    case 'textblock':
      drawText(layer, layout, context);
      return;
    case 'image':
      drawImageLayer(layer, layout, context);
      return;
    case 'logo':
      drawLogo(layer, layout, context);
      return;
    case 'overlay':
      drawOverlay(layer, rect, context);
      return;
    case 'group':
      drawGroup(layer, layout, context);
      return;
    default:
      drawUnknown(layer, rect, context);
  }
}
function drawShape(layer, rect, context, path) {
  const ctx = context.ctx;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  if (rect.w <= 0 || rect.h <= 0) {
    return;
  }
  const fill = fillStyleOf(style, rect, context);
  if (fill !== null) {
    applyShadow(ctx, shadowOf(style, context), rgbaOf(context.tokens, context.brand));
    path(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    clearShadow(ctx);
  }
  const stroke = color(style.stroke, context.tokens, context.brand);
  const width = number(style.stroke_width, context.tokens, context.brand, 0);
  if (stroke !== null && width > 0) {
    path(ctx);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function fillStyleOf(style, rect, context) {
  if (style.gradient && typeof style.gradient === 'object') {
    const gradient = buildGradient(
      context.ctx,
      rect,
      resolveGradient(style.gradient, context),
      rgbaOf(context.tokens, context.brand)
    );
    if (gradient !== null) {
      return gradient;
    }
  }
  return color(style.fill, context.tokens, context.brand);
}
function resolveGradient(spec, context) {
  return {
    type: spec.type === 'radial' ? 'radial' : 'linear',
    angle: Number.isFinite(Number(spec.angle)) ? Number(spec.angle) : 180,
    stops: (Array.isArray(spec.stops) ? spec.stops : []).map((stop) => ({
      at: Number(stop.at) || 0,
      color: color(stop.color, context.tokens, context.brand) || '#000000',
      alpha: stop.alpha === undefined ? 1 : clamp(Number(stop.alpha), 0, 1),
    })),
  };
}
function shadowOf(style, context) {
  if (!style.shadow || typeof style.shadow !== 'object') {
    return null;
  }
  const hex = color(style.shadow.color, context.tokens, context.brand);
  if (hex === null) {
    return null;
  }
  return {
    color: hex,
    alpha: style.shadow.alpha === undefined ? 0.35 : clamp(Number(style.shadow.alpha), 0, 1),
    blur: Math.max(0, Number(style.shadow.blur) || 0),
    x: Number(style.shadow.x) || 0,
    y: Number(style.shadow.y) || 0,
  };
}
function drawLine(layer, rect, context) {
  const ctx = context.ctx;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const stroke = color(style.stroke, context.tokens, context.brand);
  const width = number(style.stroke_width, context.tokens, context.brand, 1);
  if (stroke === null || width <= 0) {
    return;
  }
  const odd = Math.abs(width % 2) === 1;
  const shiftX = odd && rect.w === 0 ? 0.5 : 0;
  const shiftY = odd && rect.h === 0 ? 0.5 : 0;
  const cap = value(style.cap, context.tokens, context.brand);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = cap === 'round' || cap === 'square' ? cap : 'butt';
  ctx.beginPath();
  ctx.moveTo(rect.x + shiftX, rect.y + shiftY);
  ctx.lineTo(rect.x + rect.w + shiftX, rect.y + rect.h + shiftY);
  ctx.stroke();
}
function drawText(layer, layout, context) {
  const ctx = context.ctx;
  if (layout.fitted === null || layout.fitted.lines.length === 0) {
    return;
  }
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const ink = color(style.color, context.tokens, context.brand);
  if (ink === null) {
    window.console.warn(
      '[brand-render] la capa de texto «' + String(layer.id) + '» no tiene un color dibujable: no se '
      + 'pinta, para no dejarla del color de la capa anterior.'
    );
    return;
  }
  const drawStyle = layout.fitted.style;
  const extra = applyFont(ctx, drawStyle);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  applyShadow(ctx, shadowOf(style, context), rgbaOf(context.tokens, context.brand));
  layout.fitted.lines.forEach((line) => {
    const text = line.text;
    if (extra === 0) {
      ctx.fillText(text, line.x, line.baseline);
      return;
    }
    const offsets = charOffsets(ctx, text, drawStyle);
    offsets.chars.forEach((character, index) => {
      ctx.fillText(character, line.x + offsets.offsets[index], line.baseline);
    });
  });
  clearShadow(ctx);
  resetLetterSpacing(ctx);
}
function drawImageLayer(layer, layout, context) {
  const ctx = context.ctx;
  const image = imageForLayer(layer, context);
  if (!isDrawable(image)) {
    return;
  }
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const rect = layout.rect;
  const radius = number(style.radius, context.tokens, context.brand, 0);
  const saturation = style.saturation === undefined
    ? null
    : number(style.saturation, context.tokens, context.brand, 1);
  ctx.save();
  if (radius > 0) {
    roundRectPath(ctx, rect, radius);
    ctx.clip();
  }
  if (saturation !== null && typeof ctx.filter === 'string') {
    ctx.filter = 'saturate(' + Math.max(0, saturation) + ')';
  }
  const natural = { width: image.naturalWidth, height: image.naturalHeight };
  if (value(style.fit, context.tokens, context.brand) === 'cover') {
    const source = coverSource(natural, rect, {
      x: number(style.focal_x, context.tokens, context.brand, 0.5),
      y: number(style.focal_y, context.tokens, context.brand, 0.5),
    });
    ctx.drawImage(image, source.sx, source.sy, source.sw, source.sh, rect.x, rect.y, rect.w, rect.h);
  } else {
    const target = layout.contentRect;
    ctx.drawImage(image, target.x, target.y, target.w, target.h);
  }
  ctx.restore();
}
function drawLogo(layer, layout, context) {
  const ctx = context.ctx;
  const rect = layout.rect;
  const image = resolveLogoImage(layer, rect, context);
  if (!isDrawable(image)) {
    return;
  }
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const natural = { width: image.naturalWidth, height: image.naturalHeight };
  if (value(style.fit, context.tokens, context.brand) === 'cover') {
    const source = coverSource(natural, rect, { x: 0.5, y: 0.5 });
    ctx.drawImage(image, source.sx, source.sy, source.sw, source.sh, rect.x, rect.y, rect.w, rect.h);
    return;
  }
  const align = value(style.align, context.tokens, context.brand);
  const target = containRect(
    natural,
    rect,
    align === 'center' || align === 'right' ? align : 'left'
  );
  ctx.drawImage(image, target.x, target.y, target.w, target.h);
}
function drawOverlay(layer, rect, context) {
  const ctx = context.ctx;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const kind = value(style.kind, context.tokens, context.brand) || 'scrim';
  if (rect.w <= 0 || rect.h <= 0) {
    return;
  }
  if (kind === 'gradient') {
    const gradient = buildGradient(
      ctx,
      rect,
      resolveGradient(style.gradient || { stops: [] }, context),
      rgbaOf(context.tokens, context.brand)
    );
    if (gradient === null) {
      return;
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    return;
  }
  const hex = color(style.color, context.tokens, context.brand);
  if (hex === null) {
    return;
  }
  if (kind === 'vignette') {
    const alpha = alphaOf(style, context.tokens, context.brand);
    const gradient = buildGradient(
      ctx,
      rect,
      {
        type: 'radial',
        angle: 0,
        stops: [
          { at: 0, color: hex, alpha: 0 },
          { at: 0.55, color: hex, alpha: alpha * 0.25 },
          { at: 1, color: hex, alpha },
        ],
      },
      rgbaOf(context.tokens, context.brand)
    );
    if (gradient === null) {
      return;
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = gradient;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    return;
  }
  ctx.fillStyle = hex;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}
function drawGroup(layer, layout, context) {
  const ctx = context.ctx;
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const alpha = alphaOf(style, context.tokens, context.brand);
  ctx.save();
  if (style.clip === true && layout.rect !== null) {
    ctx.beginPath();
    ctx.rect(layout.rect.x, layout.rect.y, layout.rect.w, layout.rect.h);
    ctx.clip();
  }
  const children = Array.isArray(layer.layers) ? layer.layers : [];
  const inner = Object.assign({}, context, { groupAlpha: alpha });
  children.forEach((child) => {
    try {
      drawLayer(child, inner);
    } catch (error) {
      window.console.error(
        '[brand-render] la capa «' + String(child && child.id) + '» del grupo «' + String(layer.id)
        + '» no se ha podido dibujar.',
        error
      );
    } finally {
      resetPaint(ctx);
    }
  });
  ctx.restore();
}
function drawUnknown(layer, rect, context) {
  const ctx = context.ctx;
  const type = String(layer.type);
  if (!warnedTypes.has(type)) {
    warnedTypes.add(type);
    window.console.warn(
      '[brand-render] la capa «' + String(layer.id) + '» usa la primitiva «' + type + '», que este '
      + 'motor (v' + ENGINE_VERSION + ') no sabe dibujar. Se dibuja degradada. Añadir una primitiva '
      + 'es trabajo de núcleo: hay que tocar PieceTemplate::LAYER_TYPES y LAYER_TYPES de '
      + 'brand-render.js, y subir ENGINE_VERSION en los dos sitios.'
    );
  }
  if (rect === null || rect.w <= 0 || rect.h <= 0) {
    return;
  }
  const style = layer.style && typeof layer.style === 'object' ? layer.style : {};
  const hex = color(style.fill, context.tokens, context.brand)
    || color(style.color, context.tokens, context.brand);
  if (hex !== null) {
    ctx.fillStyle = hex;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    return;
  }
  const ink = color('{{tokens.ink}}', context.tokens, context.brand) || '#050505';
  ctx.save();
  ctx.strokeStyle = withAlpha(ink, 0.35);
  ctx.lineWidth = Math.max(1, Math.min(rect.w, rect.h) * 0.01);
  ctx.setLineDash([ctx.lineWidth * 4, ctx.lineWidth * 4]);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}
function drawSafeArea(ctx, preset, design, tokens) {
  const safe = safeAreaRect({
    width: design.width,
    height: design.height,
    safe: preset.safe,
  });
  if (safe.w <= 0 || safe.h <= 0) {
    return;
  }
  const accent = color('{{tokens.accent}}', tokens, {})
    || color('{{tokens.ink}}', tokens, {})
    || '#D7FF00';
  const dash = Math.max(4, design.width * 0.01);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = withAlpha(accent, 0.9);
  ctx.lineWidth = Math.max(2, design.width * 0.003);
  ctx.setLineDash([dash, dash]);
  const shape = String(preset.safe_shape || 'rect');
  if (shape === 'circle') {
    ellipsePath(ctx, {
      x: (design.width - Math.min(safe.w, safe.h)) / 2,
      y: (design.height - Math.min(safe.w, safe.h)) / 2,
      w: Math.min(safe.w, safe.h),
      h: Math.min(safe.w, safe.h),
    });
    ctx.stroke();
  } else {
    ctx.strokeRect(safe.x, safe.y, safe.w, safe.h);
  }
  ctx.restore();
}
function drawNotice(canvas, design, message, tokens) {
  const ratio = design.height / design.width;
  const width = Math.min(1200, design.width);
  const height = Math.max(1, Math.round(width * ratio));
  canvas.width = Math.round(width);
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    return;
  }
  const surface = color('{{tokens.surface}}', tokens, {}) || '#FFFFFF';
  const ink = bestInkOn(surface);
  const size = Math.max(14, Math.round(width * 0.028));
  const style = { family: '', weight: 500, size, tracking: 0 };
  const pad = Math.round(width * 0.08);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = surface;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  applyFont(ctx, style);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const metrics = fontMetrics(ctx, style);
  const step = size * 1.45;
  const lines = wrapNotice(ctx, message, style, canvas.width - pad * 2);
  const top = Math.max(pad, (canvas.height - lines.length * step) / 2);
  lines.forEach((line, index) => {
    ctx.fillText(line, pad, top + metrics.ascent + index * step);
  });
}
function wrapNotice(ctx, message, style, maxWidth) {
  const words = String(message).split(/\s+/);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const candidate = current === '' ? word : current + ' ' + word;
    if (measureWidth(ctx, candidate, style) <= maxWidth || current === '') {
      current = candidate;
      return;
    }
    lines.push(current);
    current = word;
  });
  if (current !== '') {
    lines.push(current);
  }
  return lines;
}
function report(resolved, template, preset, factor, drawn, extra) {
  return {
    engine: ENGINE_VERSION,
    drawn,
    template: String(template.slug || ''),
    version: String(template.version || ''),
    preset: String(preset.key || ''),
    scale: factor,
    tokens: resolved.tokens,
    contrast: resolved.report,
    notices: resolved.notices.concat(Array.isArray(extra) ? extra : []),
    ok: resolved.ok,
    guard: resolved.guard,
  };
}
export function outsideSafeArea(layouts, preset) {
  const safe = safeAreaRect({
    width: Number(preset.width) || 0,
    height: Number(preset.height) || 0,
    safe: preset.safe,
  });
  const outside = [];
  layouts.forEach((layout, id) => {
    if (layout.visible !== true || layout.contentRect === null) {
      return;
    }
    if (layout.contentRect.w <= 0 || layout.contentRect.h <= 0) {
      return;
    }
    if (!contains(safe, layout.contentRect)) {
      outside.push(id);
    }
  });
  return outside;
}
export function resetEngine() {
  metricsCache.clear();
  warnedTypes.clear();
  measuresPurged = false;
  clearMeasureCache();
}
export default {
  ENGINE_VERSION,
  LAYER_TYPES,
  render,
  preview,
  renderToBlob,
  outsideSafeArea,
  resetEngine,
};
