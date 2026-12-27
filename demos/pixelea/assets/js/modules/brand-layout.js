export const ELLIPSIS = '…';
const MEASURE_CACHE_MAX = 6000;
const measureCache = new Map();
const FALLBACK_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
export function clamp(value, min, max) {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}
function round2(value) {
  return Math.round(value * 100) / 100;
}
export function fontString(style) {
  const size = Math.max(1, Number(style.size) || 12);
  const weight = style.weight === undefined || style.weight === '' ? 400 : style.weight;
  const italic = style.style === 'italic' ? 'italic ' : '';
  return italic + String(weight) + ' ' + round2(size) + 'px ' + fontStack(style.family);
}
export function fontStack(family) {
  const name = (family || '').trim();
  if (name === '') {
    return FALLBACK_STACK;
  }
  const quoted = /[^A-Za-z0-9-]/.test(name) ? '"' + name.replace(/"/g, '') + '"' : name;
  return quoted + ', ' + FALLBACK_STACK;
}
export function supportsLetterSpacing(ctx) {
  return typeof ctx.letterSpacing === 'string';
}
export function applyFont(ctx, style) {
  const size = Math.max(1, Number(style.size) || 12);
  const tracking = (Number(style.tracking) || 0) * size;
  ctx.font = fontString(style);
  if (supportsLetterSpacing(ctx)) {
    ctx.letterSpacing = round2(tracking) + 'px';
    return 0;
  }
  return tracking;
}
export function resetLetterSpacing(ctx) {
  if (supportsLetterSpacing(ctx)) {
    ctx.letterSpacing = '0px';
  }
}
export function transformText(text, transform) {
  if (transform === 'uppercase') {
    return String(text).toLocaleUpperCase();
  }
  return String(text);
}
export function measureWidth(ctx, text, style) {
  if (text === '') {
    return 0;
  }
  const key = fontString(style) + '|' + (Number(style.tracking) || 0) + '|' + text;
  const cached = measureCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const extra = applyFont(ctx, style);
  let width = ctx.measureText(text).width;
  if (extra !== 0) {
    width += extra * Math.max(0, countChars(text) - 1);
  }
  if (measureCache.size >= MEASURE_CACHE_MAX) {
    measureCache.clear();
  }
  measureCache.set(key, width);
  return width;
}
export function measureLineBox(ctx, text, style) {
  applyFont(ctx, style);
  const metrics = ctx.measureText(text === '' ? 'Hg' : text);
  const size = Math.max(1, Number(style.size) || 12);
  const ascent = Number.isFinite(metrics.actualBoundingBoxAscent)
    ? metrics.actualBoundingBoxAscent
    : size * 0.8;
  const descent = Number.isFinite(metrics.actualBoundingBoxDescent)
    ? metrics.actualBoundingBoxDescent
    : size * 0.2;
  return { ascent: ascent, descent: descent, height: ascent + descent };
}
export function charOffsets(ctx, text, style) {
  const chars = Array.from(text);
  const offsets = [];
  const extra = (Number(style.tracking) || 0) * Math.max(1, Number(style.size) || 12);
  applyFont(ctx, style);
  let prefix = '';
  for (let index = 0; index < chars.length; index += 1) {
    offsets.push(ctx.measureText(prefix).width + extra * index);
    prefix += chars[index];
  }
  return { chars: chars, offsets: offsets };
}
function countChars(text) {
  return Array.from(text).length;
}
export function wrapText(ctx, text, style, maxWidth) {
  const paragraphs = String(text).split(/\r?\n/);
  const lines = [];
  paragraphs.forEach((paragraph) => {
    const words = paragraph.split(/\s+/).filter((word) => word !== '');
    if (words.length === 0) {
      lines.push('');
      return;
    }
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
  });
  const result = [];
  lines.forEach((line) => {
    if (line === '' || measureWidth(ctx, line, style) <= maxWidth) {
      result.push(line);
      return;
    }
    hardBreak(ctx, line, style, maxWidth).forEach((piece) => result.push(piece));
  });
  return result;
}
function hardBreak(ctx, word, style, maxWidth) {
  const chars = Array.from(word);
  const pieces = [];
  let current = '';
  chars.forEach((char) => {
    const candidate = current + char;
    if (measureWidth(ctx, candidate, style) <= maxWidth || current === '') {
      current = candidate;
      return;
    }
    pieces.push(current);
    current = char;
  });
  if (current !== '') {
    pieces.push(current);
  }
  return pieces;
}
export function ellipsize(ctx, text, style, maxWidth) {
  if (measureWidth(ctx, text, style) <= maxWidth) {
    return text;
  }
  const chars = Array.from(text);
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const candidate = chars.slice(0, middle).join('').replace(/\s+$/, '') + ELLIPSIS;
    if (measureWidth(ctx, candidate, style) <= maxWidth) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  if (low <= 0) {
    return ELLIPSIS;
  }
  return chars.slice(0, low).join('').replace(/\s+$/, '') + ELLIPSIS;
}
export function balanceLines(ctx, text, style, maxWidth) {
  const base = wrapText(ctx, text, style, maxWidth);
  if (base.length < 2) {
    return base;
  }
  let low = maxWidth * 0.45;
  let high = maxWidth;
  let best = base;
  for (let step = 0; step < 7; step += 1) {
    const middle = (low + high) / 2;
    const candidate = wrapText(ctx, text, style, middle);
    if (candidate.length <= base.length) {
      best = candidate;
      high = middle;
    } else {
      low = middle;
    }
  }
  return best;
}
export function blockHeight(lineCount, size, lineHeight) {
  if (lineCount <= 0) {
    return 0;
  }
  return size * lineHeight * lineCount;
}
export function fitText(ctx, text, style, fit, box) {
  const content = transformText(text, style.transform);
  const mode = fit && fit.mode ? fit.mode : 'wrap-shrink';
  const maxLines = Math.max(1, Number(fit && fit.max_lines) || 1);
  const lineHeight = Number(fit && fit.line_height) || 1.2;
  const declared = Math.max(1, Number(style.size) || 12);
  const maxSize = Number(fit && fit.max_size) > 0 ? Number(fit.max_size) : declared;
  const minSize = Number(fit && fit.min_size) > 0 ? Number(fit.min_size) : maxSize;
  const step = Math.max(0.5, Number(fit && fit.step) || 1);
  const balance = Boolean(fit && fit.balance);
  const overflow = fit && fit.overflow === 'clip' ? 'clip' : 'ellipsis';
  const width = Math.max(1, box.w);
  const height = Math.max(1, box.h);
  if (content.trim() === '') {
    return { lines: [], size: maxSize, lineHeight: lineHeight, height: 0, width: 0, truncated: false };
  }
  const single = mode === 'none' || mode === 'shrink' || mode === 'ellipsis';
  const shrinks = mode === 'shrink' || mode === 'wrap-shrink';
  const attempt = (size) => {
    const trial = Object.assign({}, style, { size: size });
    const lines = single
      ? [content.replace(/\s+/g, ' ').trim()]
      : (balance ? balanceLines(ctx, content, trial, width) : wrapText(ctx, content, trial, width));
    const widest = lines.reduce(
      (max, line) => Math.max(max, measureWidth(ctx, line, trial)),
      0
    );
    const total = blockHeight(lines.length, size, lineHeight);
    const fits = lines.length <= maxLines && widest <= width && total <= height;
    return { lines: lines, widest: widest, total: total, fits: fits };
  };
  let chosen = maxSize;
  let result = attempt(maxSize);
  if (shrinks && !result.fits) {
    const ladder = [];
    for (let size = minSize; size <= maxSize + 0.001; size += step) {
      ladder.push(round2(size));
    }
    if (ladder.length === 0) {
      ladder.push(minSize);
    }
    let low = 0;
    let high = ladder.length - 1;
    let found = -1;
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const trial = attempt(ladder[middle]);
      if (trial.fits) {
        found = middle;
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
    chosen = found >= 0 ? ladder[found] : ladder[0];
    result = attempt(chosen);
  }
  let truncated = false;
  let lines = result.lines;
  const trialStyle = Object.assign({}, style, { size: chosen });
  if (lines.length > maxLines) {
    truncated = true;
    lines = lines.slice(0, maxLines);
    if (overflow === 'ellipsis') {
      lines[lines.length - 1] = ellipsize(ctx, lines[lines.length - 1], trialStyle, width);
    }
  }
  if (lines.length === 1 && measureWidth(ctx, lines[0], trialStyle) > width) {
    truncated = true;
    if (overflow === 'ellipsis') {
      lines[0] = ellipsize(ctx, lines[0], trialStyle, width);
    }
  }
  const widest = lines.reduce((max, line) => Math.max(max, measureWidth(ctx, line, trialStyle)), 0);
  return {
    lines: lines,
    size: chosen,
    lineHeight: lineHeight,
    height: blockHeight(lines.length, chosen, lineHeight),
    width: widest,
    truncated: truncated,
  };
}
export function resolveBox(box) {
  const w = Number(box.w) || 0;
  const h = Number(box.h) || 0;
  let x = Number(box.x) || 0;
  let y = Number(box.y) || 0;
  const anchor = box.anchor || 'top-left';
  const parts = anchor.split('-');
  const vertical = parts[0];
  const horizontal = parts[1] || 'left';
  if (horizontal === 'center') {
    x -= w / 2;
  } else if (horizontal === 'right') {
    x -= w;
  }
  if (vertical === 'middle') {
    y -= h / 2;
  } else if (vertical === 'bottom') {
    y -= h;
  }
  return { x: x, y: y, w: w, h: h };
}
export function insetRect(rect, padX, padY) {
  const px = Number(padX) || 0;
  const py = padY === undefined ? px : (Number(padY) || 0);
  return {
    x: rect.x + px,
    y: rect.y + py,
    w: Math.max(0, rect.w - px * 2),
    h: Math.max(0, rect.h - py * 2),
  };
}
export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
export function contains(outer, inner) {
  return inner.x >= outer.x
    && inner.y >= outer.y
    && inner.x + inner.w <= outer.x + outer.w
    && inner.y + inner.h <= outer.y + outer.h;
}
export function safeAreaRect(preset) {
  const safe = preset.safe || { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    x: Number(safe.left) || 0,
    y: Number(safe.top) || 0,
    w: preset.width - (Number(safe.left) || 0) - (Number(safe.right) || 0),
    h: preset.height - (Number(safe.top) || 0) - (Number(safe.bottom) || 0),
  };
}
export function createGrid(spec) {
  const columns = Math.max(1, Number(spec.columns) || 12);
  const gutter = Number(spec.gutter) || 0;
  const margin = Number(spec.margin) || 0;
  const usable = Math.max(1, spec.width - margin * 2);
  const columnWidth = (usable - gutter * (columns - 1)) / columns;
  return {
    columns: columns,
    gutter: gutter,
    margin: margin,
    columnWidth: columnWidth,
    x(index) {
      return margin + clamp(index, 0, columns - 1) * (columnWidth + gutter);
    },
    width(span) {
      const count = clamp(span, 1, columns);
      return count * columnWidth + (count - 1) * gutter;
    },
  };
}
export function coverSource(natural, rect, focal) {
  const fx = clamp(focal && focal.x !== undefined ? Number(focal.x) : 0.5, 0, 1);
  const fy = clamp(focal && focal.y !== undefined ? Number(focal.y) : 0.5, 0, 1);
  const scale = Math.max(rect.w / natural.width, rect.h / natural.height);
  const sw = Math.min(natural.width, rect.w / scale);
  const sh = Math.min(natural.height, rect.h / scale);
  const sx = clamp(natural.width * fx - sw / 2, 0, natural.width - sw);
  const sy = clamp(natural.height * fy - sh / 2, 0, natural.height - sh);
  return { sx: sx, sy: sy, sw: sw, sh: sh };
}
export function containRect(natural, rect, align) {
  const scale = Math.min(rect.w / natural.width, rect.h / natural.height);
  const w = natural.width * scale;
  const h = natural.height * scale;
  let x = rect.x;
  if (align === 'center') {
    x = rect.x + (rect.w - w) / 2;
  } else if (align === 'right') {
    x = rect.x + rect.w - w;
  }
  return { x: x, y: rect.y + (rect.h - h) / 2, w: w, h: h };
}
export function roundRectPath(ctx, rect, radius) {
  const r = clamp(Number(radius) || 0, 0, Math.min(rect.w, rect.h) / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, r);
    return;
  }
  ctx.moveTo(rect.x + r, rect.y);
  ctx.lineTo(rect.x + rect.w - r, rect.y);
  ctx.arcTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + r, r);
  ctx.lineTo(rect.x + rect.w, rect.y + rect.h - r);
  ctx.arcTo(rect.x + rect.w, rect.y + rect.h, rect.x + rect.w - r, rect.y + rect.h, r);
  ctx.lineTo(rect.x + r, rect.y + rect.h);
  ctx.arcTo(rect.x, rect.y + rect.h, rect.x, rect.y + rect.h - r, r);
  ctx.lineTo(rect.x, rect.y + r);
  ctx.arcTo(rect.x, rect.y, rect.x + r, rect.y, r);
  ctx.closePath();
}
export function ellipsePath(ctx, rect) {
  ctx.beginPath();
  ctx.ellipse(
    rect.x + rect.w / 2,
    rect.y + rect.h / 2,
    Math.max(0, rect.w / 2),
    Math.max(0, rect.h / 2),
    0,
    0,
    Math.PI * 2
  );
  ctx.closePath();
}
export function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
export function hexToRgb(hex) {
  if (!isHex(hex)) {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}
export function withAlpha(hex, alpha) {
  const rgb = hexToRgb(hex);
  const a = clamp(alpha === undefined ? 1 : Number(alpha), 0, 1);
  return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + round2(a) + ')';
}
export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}
export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}
export function bestInkOn(background) {
  return contrastRatio('#050505', background) >= contrastRatio('#FFFFFF', background)
    ? '#050505'
    : '#FFFFFF';
}
export function isDark(hex) {
  return relativeLuminance(hex) < 0.35;
}
export function ratioText(value) {
  return value.toFixed(2).replace('.', ',');
}
export function clearMeasureCache() {
  measureCache.clear();
}
export default {
  fitText,
  wrapText,
  balanceLines,
  ellipsize,
  measureWidth,
  measureLineBox,
  resolveBox,
  insetRect,
  safeAreaRect,
  createGrid,
  coverSource,
  containRect,
  roundRectPath,
  ellipsePath,
  contrastRatio,
  bestInkOn,
  withAlpha,
};
