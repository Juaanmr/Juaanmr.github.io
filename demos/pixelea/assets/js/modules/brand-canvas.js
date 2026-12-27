const FONT_TIMEOUT_MS = 3000;
const IMAGE_TIMEOUT_MS = 8000;
const imageCache = new Map();
const imageFailures = new Set();
const fontRequests = new Set();
export function primaryFamily(stack) {
  if (typeof stack !== 'string') {
    return '';
  }
  const first = stack.split(',')[0];
  if (first === undefined) {
    return '';
  }
  return first.trim().replace(/^['"]/, '').replace(/['"]$/, '').trim();
}
export function ensureFonts(specs, sample) {
  const fonts = typeof document !== 'undefined' ? document.fonts : null;
  if (!fonts || typeof fonts.load !== 'function') {
    return Promise.resolve(false);
  }
  const text = typeof sample === 'string' && sample !== '' ? sample.slice(0, 400) : 'Hg0123';
  const pending = [];
  (Array.isArray(specs) ? specs : []).forEach((spec) => {
    const family = primaryFamily(spec && spec.family);
    if (family === '') {
      return;
    }
    const quoted = /[^A-Za-z0-9-]/.test(family) ? '"' + family.replace(/"/g, '') + '"' : family;
    const weight = spec.weight === undefined || spec.weight === '' ? 400 : spec.weight;
    const shorthand = String(weight) + ' 16px ' + quoted;
    const key = shorthand + '|' + text;
    if (fontRequests.has(key)) {
      return;
    }
    fontRequests.add(key);
    try {
      pending.push(Promise.resolve(fonts.load(shorthand, text)).catch(() => null));
    } catch (error) {
      fontRequests.delete(key);
    }
  });
  const ready = fonts.ready ? Promise.resolve(fonts.ready).catch(() => null) : Promise.resolve(null);
  return withTimeout(Promise.all(pending).then(() => ready), FONT_TIMEOUT_MS)
    .then(() => true)
    .catch(() => false);
}
function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve(null);
      }
    };
    const timer = window.setTimeout(finish, ms);
    promise.then(
      () => {
        window.clearTimeout(timer);
        finish();
      },
      () => {
        window.clearTimeout(timer);
        finish();
      }
    );
  });
}
export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width));
  canvas.height = Math.max(1, Math.floor(height));
  return canvas;
}
export function prepareContext(canvas, design, factor) {
  const scale = Math.max(0.05, Number(factor) || 1);
  const width = Math.max(1, Math.round(design.width * scale));
  const height = Math.max(1, Math.round(design.height * scale));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    if (canvas.isConnected === true && canvas.style && typeof canvas.style.setProperty === 'function') {
      try {
        canvas.style.setProperty('max-inline-size', 'min(100%, ' + Math.round(design.width) + 'px)');
      } catch (error) {
      }
    }
  }
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    return null;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, design.width, design.height);
  resetPaint(ctx);
  return ctx;
}
export function resetPaint(ctx) {
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = 'rgba(0, 0, 0, 0)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (typeof ctx.filter === 'string') {
    ctx.filter = 'none';
  }
  if (typeof ctx.letterSpacing === 'string') {
    ctx.letterSpacing = '0px';
  }
}
export function gradientLine(rect, angle) {
  const degrees = ((Number(angle) || 0) % 360 + 360) % 360;
  const radians = (degrees * Math.PI) / 180;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  const length = Math.abs(rect.w * dx) + Math.abs(rect.h * dy);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  return {
    x0: cx - (dx * length) / 2,
    y0: cy - (dy * length) / 2,
    x1: cx + (dx * length) / 2,
    y1: cy + (dy * length) / 2,
  };
}
export function buildGradient(ctx, rect, spec, rgba) {
  const stops = Array.isArray(spec && spec.stops) ? spec.stops : [];
  if (stops.length === 0 || rect.w <= 0 || rect.h <= 0) {
    return null;
  }
  let gradient;
  if (spec.type === 'radial') {
    const radius = Math.sqrt(rect.w * rect.w + rect.h * rect.h) / 2;
    gradient = ctx.createRadialGradient(
      rect.x + rect.w / 2,
      rect.y + rect.h / 2,
      0,
      rect.x + rect.w / 2,
      rect.y + rect.h / 2,
      Math.max(1, radius)
    );
  } else {
    const line = gradientLine(rect, spec.angle === undefined ? 180 : spec.angle);
    gradient = ctx.createLinearGradient(line.x0, line.y0, line.x1, line.y1);
  }
  let last = -1;
  stops.forEach((stop) => {
    const at = Math.min(1, Math.max(0, Number(stop.at) || 0));
    const position = at <= last ? Math.min(1, last + 0.0001) : at;
    last = position;
    try {
      gradient.addColorStop(position, rgba(stop.color, stop.alpha === undefined ? 1 : stop.alpha));
    } catch (error) {
    }
  });
  return gradient;
}
export function applyShadow(ctx, shadow, rgba) {
  if (!shadow || typeof shadow !== 'object') {
    return;
  }
  ctx.shadowColor = rgba(shadow.color, shadow.alpha === undefined ? 0.35 : shadow.alpha);
  ctx.shadowBlur = Math.max(0, Number(shadow.blur) || 0);
  ctx.shadowOffsetX = Number(shadow.x) || 0;
  ctx.shadowOffsetY = Number(shadow.y) || 0;
}
export function clearShadow(ctx) {
  ctx.shadowColor = 'rgba(0, 0, 0, 0)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}
export function sameOrigin(url) {
  if (typeof url !== 'string' || url === '') {
    return false;
  }
  if (url.indexOf('data:') === 0) {
    return true;
  }
  try {
    const parsed = new URL(url, window.location.href);
    if (parsed.protocol === 'blob:') {
      return parsed.href.indexOf('blob:' + window.location.origin) === 0;
    }
    return parsed.origin === window.location.origin;
  } catch (error) {
    return false;
  }
}
export function loadImage(url) {
  if (typeof url !== 'string' || url === '') {
    return Promise.resolve(null);
  }
  if (imageCache.has(url)) {
    return imageCache.get(url);
  }
  if (imageFailures.has(url)) {
    return Promise.resolve(null);
  }
  if (!sameOrigin(url)) {
    imageFailures.add(url);
    window.console.warn(
      '[brand-render] no se carga «' + url + '»: no es de este origen y contaminaría el lienzo, '
      + 'con lo que la pieza no se podría descargar ni guardar.'
    );
    return Promise.resolve(null);
  }
  const promise = new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const finish = (value) => {
      if (settled) {
        return;
      }
      settled = true;
      if (value === null) {
        imageFailures.add(url);
        imageCache.delete(url);
      }
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), IMAGE_TIMEOUT_MS);
    image.onload = () => {
      window.clearTimeout(timer);
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        finish(image);
        return;
      }
      window.console.warn(
        '[brand-render] «' + url + '» no declara medidas propias (un SVG sin «width» y «height»). '
        + 'Hace falta el PNG derivado.'
      );
      finish(null);
    };
    image.onerror = () => {
      window.clearTimeout(timer);
      window.console.warn('[brand-render] no se ha podido cargar la imagen «' + url + '».');
      finish(null);
    };
    image.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}
export function isDrawable(image) {
  return Boolean(
    image
    && typeof image === 'object'
    && Number(image.naturalWidth) > 0
    && Number(image.naturalHeight) > 0
  );
}
const SAMPLE_SIDE = 8;
let sampleCtx = null;
function samplerContext() {
  if (sampleCtx !== null) {
    return sampleCtx;
  }
  const canvas = createCanvas(SAMPLE_SIDE, SAMPLE_SIDE);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) {
    return null;
  }
  ctx.imageSmoothingEnabled = true;
  if (typeof ctx.imageSmoothingQuality === 'string') {
    ctx.imageSmoothingQuality = 'high';
  }
  sampleCtx = ctx;
  return sampleCtx;
}
export function averageLuminance(ctx, rect, scale) {
  const x = Math.max(0, Math.floor(rect.x * scale));
  const y = Math.max(0, Math.floor(rect.y * scale));
  const w = Math.min(ctx.canvas.width - x, Math.ceil(rect.w * scale));
  const h = Math.min(ctx.canvas.height - y, Math.ceil(rect.h * scale));
  if (w <= 0 || h <= 0) {
    return null;
  }
  const sampler = samplerContext();
  if (sampler === null) {
    return null;
  }
  let data;
  try {
    sampler.clearRect(0, 0, SAMPLE_SIDE, SAMPLE_SIDE);
    sampler.drawImage(ctx.canvas, x, y, w, h, 0, 0, SAMPLE_SIDE, SAMPLE_SIDE);
    data = sampler.getImageData(0, 0, SAMPLE_SIDE, SAMPLE_SIDE).data;
  } catch (error) {
    sampleCtx = null;
    return null;
  }
  let sum = 0;
  let count = 0;
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3] === 0) {
      continue;
    }
    sum += (0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2]) / 255;
    count += 1;
  }
  return count === 0 ? null : sum / count;
}
export function mimeFor(format) {
  const clean = String(format || '').toLowerCase();
  if (clean === 'jpg' || clean === 'jpeg') {
    return 'image/jpeg';
  }
  if (clean === 'webp') {
    return 'image/webp';
  }
  return 'image/png';
}
export function canvasBlob(canvas, type, quality) {
  const mime = type || 'image/png';
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    const retry = (blob) => {
      if (blob !== null || mime === 'image/png') {
        resolve(blob);
        return;
      }
      canvas.toBlob(resolve, 'image/png');
    };
    if (mime === 'image/png') {
      canvas.toBlob(resolve, mime);
      return;
    }
    canvas.toBlob(retry, mime, quality === undefined ? 0.92 : quality);
  });
}
export function resetCaches() {
  imageCache.clear();
  imageFailures.clear();
  fontRequests.clear();
}
export default {
  primaryFamily,
  ensureFonts,
  createCanvas,
  prepareContext,
  resetPaint,
  gradientLine,
  buildGradient,
  applyShadow,
  clearShadow,
  sameOrigin,
  loadImage,
  isDrawable,
  averageLuminance,
  mimeFor,
  canvasBlob,
};
