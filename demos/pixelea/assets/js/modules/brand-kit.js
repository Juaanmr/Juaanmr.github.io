const SKETCH_ENGINE = 'bs-sketch-1';
let layoutPromise = null;
let renderPromise = null;
function loadLayout() {
  if (layoutPromise === null) {
    layoutPromise = import('./brand-layout.js').catch((error) => {
      window.console.warn('[brand-studio] sin brand-layout.js', error);
      return null;
    });
  }
  return layoutPromise;
}
function loadRenderer(ready) {
  if (ready !== true) {
    return Promise.resolve(null);
  }
  if (renderPromise === null) {
    renderPromise = import('./brand-render.js')
      .then((module) => {
        if (module && typeof module.render === 'function' && typeof module.ENGINE_VERSION === 'number') {
          return module;
        }
        return null;
      })
      .catch(() => null);
  }
  return renderPromise;
}
function one(root, selector) {
  return root ? root.querySelector(selector) : null;
}
function many(root, selector) {
  return root ? Array.prototype.slice.call(root.querySelectorAll(selector)) : [];
}
function ratioText(value) {
  return value.toFixed(2).replace('.', ',');
}
function normalizeHex(value) {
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
function swapIcon(holder, name) {
  const use = one(holder, 'use');
  if (use) {
    use.setAttribute('href', '#i-' + name);
  }
}
const CONTRAST_PAIRS = {
  'ink-on-surface': { fg: 'ink', bg: 'surface' },
  'primary-ink-on-surface': { server: true, bg: 'surface' },
  'on-primary': { ink: true, bg: 'primary' },
  'on-accent': { ink: true, bg: 'accent' },
  'primary-on-surface-ui': { fg: 'primary', bg: 'surface' },
  'secondary-on-surface': { fg: 'secondary', bg: 'surface' },
  'accent-on-surface': { fg: 'accent', bg: 'surface' },
};
async function initKit(root) {
  const layout = await loadLayout();
  if (layout === null) {
    return;
  }
  const rows = many(root, '[data-bs-color]');
  const report = one(root, '[data-bs-report]');
  function palette() {
    const colors = {};
    rows.forEach((row) => {
      const role = row.dataset.bsColor;
      const hex = normalizeHex(one(row, '[data-bs-hex]').value);
      if (role && hex) {
        colors[role] = hex;
      }
    });
    return colors;
  }
  function paintPair(node, fg, bg) {
    const threshold = Number(node.dataset.threshold || '4.5');
    const ratio = layout.contrastRatio(fg, bg);
    const ok = ratio >= threshold;
    node.dataset.ok = ok ? 'true' : 'false';
    const demo = one(node, '.bs-pair__demo');
    if (demo) {
      demo.style.setProperty('--bs-fg', fg);
      demo.style.setProperty('--bs-bg', bg);
    }
    const ratioNode = one(node, '[data-bs-ratio]');
    if (ratioNode) {
      ratioNode.textContent = ratioText(ratio) + ':1';
    }
    const state = one(node, '[data-bs-pair-state]');
    if (state) {
      state.textContent = ok ? 'Llega al umbral' : 'No llega al umbral';
    }
    swapIcon(one(node, '[data-bs-pair-icon]'), ok ? 'check-circle' : 'alert');
    return ok;
  }
  function refresh() {
    const colors = palette();
    rows.forEach((row) => {
      const hex = normalizeHex(one(row, '[data-bs-hex]').value);
      const swatch = one(row, '[data-bs-swatch]');
      if (hex && swatch) {
        swatch.style.setProperty('--bs-swatch', hex);
      }
    });
    const inks = {
      primary_on: colors.primary ? layout.bestInkOn(colors.primary) : null,
      accent_on: colors.accent ? layout.bestInkOn(colors.accent) : null,
    };
    many(root, '[data-bs-derived]').forEach((node) => {
      const role = node.dataset.bsDerived;
      const value = inks[role];
      if (!value) {
        return;
      }
      node.textContent = value;
      const cell = node.closest('.bs-derived__cell');
      const swatch = cell ? one(cell, '[data-bs-swatch]') : null;
      if (swatch) {
        swatch.style.setProperty('--bs-swatch', value);
      }
    });
    if (report === null) {
      return;
    }
    let failures = 0;
    let pending = 0;
    many(report, '[data-bs-pair]').forEach((node) => {
      const spec = CONTRAST_PAIRS[node.dataset.bsPair];
      if (!spec) {
        return;
      }
      const bg = colors[spec.bg];
      if (spec.server === true || !bg) {
        if (node.dataset.ok === 'false') {
          failures += 1;
        }
        pending += 1;
        return;
      }
      const fg = spec.ink === true ? layout.bestInkOn(bg) : colors[spec.fg];
      if (!fg) {
        return;
      }
      if (!paintPair(node, fg, bg)) {
        failures += 1;
      }
    });
    const failuresNode = document.querySelector('[data-bs-failures]');
    const verdict = document.querySelector('[data-bs-verdict]');
    const verdictText = document.querySelector('[data-bs-verdict-text]');
    if (failuresNode) {
      failuresNode.textContent = String(failures);
    }
    if (verdict) {
      verdict.dataset.level = failures === 0 ? 'ok' : 'warn';
    }
    if (verdictText) {
      const total = many(report, '[data-bs-pair]').length;
      verdictText.textContent = failures === 0
        ? 'combinaciones por debajo de su umbral. Las ' + total + ' medidas llegan.'
        : (failures === 1 ? 'combinación' : 'combinaciones') + ' de ' + total
          + ' por debajo de su umbral, marcadas abajo con el número exacto.'
          + (pending > 0 ? ' Los colores calculados se repasan al guardar.' : '');
    }
  }
  rows.forEach((row) => {
    const hexInput = one(row, '[data-bs-hex]');
    const picker = one(row, '[data-bs-picker]');
    if (hexInput === null) {
      return;
    }
    hexInput.addEventListener('input', () => {
      const hex = normalizeHex(hexInput.value);
      if (hex && picker) {
        picker.value = hex.toLowerCase();
      }
      refresh();
    });
    if (picker !== null) {
      picker.hidden = false;
      picker.addEventListener('input', () => {
        hexInput.value = String(picker.value).toUpperCase();
        refresh();
      });
    }
  });
  const typeDisplay = one(root, '[data-bs-type-display]');
  const typeBody = one(root, '[data-bs-type-body]');
  function applyFont(select, target) {
    if (select === null || target === null) {
      return;
    }
    const option = select.options[select.selectedIndex];
    const stack = option ? option.dataset.stack : '';
    target.style.fontFamily = stack || '';
  }
  const displaySelect = one(root, '[data-bs-font="display"]');
  const bodySelect = one(root, '[data-bs-font="body"]');
  if (displaySelect) {
    displaySelect.addEventListener('change', () => applyFont(displaySelect, typeDisplay));
    applyFont(displaySelect, typeDisplay);
  }
  if (bodySelect) {
    bodySelect.addEventListener('change', () => applyFont(bodySelect, typeBody));
    applyFont(bodySelect, typeBody);
  }
  refresh();
}
async function initEditor(root) {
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
  const layout = await loadLayout();
  if (layout === null) {
    return;
  }
  const renderer = await loadRenderer(root.dataset.engineReady === 'true');
  const status = one(root, '[data-bs-status]');
  const note = one(root, '[data-bs-save-note]');
  const saveButton = one(root, '[data-bs-save]');
  const downloadButton = one(root, '[data-bs-download]');
  const description = one(root, '[data-bs-desc]');
  const fallback = one(root, '[data-bs-canvas-fallback]');
  const safeToggle = one(root, '[data-bs-safe]');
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
  function describe(v) {
    if (description === null) {
      return;
    }
    const parts = [
      String(payload.template && payload.template.name ? payload.template.name : 'Pieza'),
      payload.preset.width + '×' + payload.preset.height + ' píxeles',
    ];
    ['title', 'subtitle', 'eyebrow', 'cta'].forEach((id) => {
      const text = (v[id] || '').trim();
      if (text !== '') {
        parts.push(id === 'title' ? 'titular «' + text + '»' : '«' + text + '»');
      }
    });
    if (images.photo) {
      parts.push('sobre una fotografía tuya');
    }
    description.textContent = parts.join(', ') + '.';
  }
  function sketch(v) {
    const ctx = canvas.getContext('2d');
    const brand = payload.brand || {};
    const colors = brand.colors || {};
    const w = canvas.width;
    const h = canvas.height;
    const pad = Math.round(Math.min(w, h) * 0.075);
    const surface = normalizeHex(colors.surface) || '#FFFFFF';
    const ink = normalizeHex(colors.ink) || layout.bestInkOn(surface);
    const accent = normalizeHex(colors.accent) || '#D7FF00';
    const primary = normalizeHex(colors.primary) || '#5B12B0';
    ctx.clearRect(0, 0, w, h);
    let textInk = ink;
    if (images.photo) {
      const source = layout.coverSource(
        { width: images.photo.naturalWidth, height: images.photo.naturalHeight },
        { w: w, h: h },
        { x: 0.5, y: 0.5 }
      );
      ctx.drawImage(images.photo, source.sx, source.sy, source.sw, source.sh, 0, 0, w, h);
      const veil = ctx.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, layout.withAlpha('#050505', 0.2));
      veil.addColorStop(0.5, layout.withAlpha('#050505', 0.5));
      veil.addColorStop(1, layout.withAlpha('#050505', 0.86));
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
      textInk = '#FFFFFF';
    } else {
      ctx.fillStyle = surface;
      ctx.fillRect(0, 0, w, h);
    }
    const align = v.__align === 'center' || v.__align === 'right' ? v.__align : 'left';
    const anchorX = align === 'center' ? w / 2 : (align === 'right' ? w - pad : pad);
    ctx.fillStyle = accent;
    layout.roundRectPath(ctx, { x: pad, y: pad, w: Math.round(w * 0.09), h: Math.max(4, Math.round(h * 0.007)) }, 4);
    ctx.fill();
    let cursor = pad + Math.round(h * 0.055);
    const eyebrow = (v.eyebrow || brand.name || '').trim();
    if (eyebrow !== '') {
      const style = {
        family: (brand.fonts && brand.fonts.mono && brand.fonts.mono.family) || 'monospace',
        weight: 600,
        size: Math.round(Math.min(w, h) * 0.026),
        tracking: 0.14,
      };
      layout.applyFont(ctx, style);
      ctx.fillStyle = accent;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      ctx.fillText(layout.transformText(eyebrow, 'uppercase'), anchorX, cursor);
      layout.resetLetterSpacing(ctx);
      cursor += Math.round(style.size * 2);
    }
    const title = (v.title || brand.claim || '').trim();
    if (title !== '') {
      const style = {
        family: (brand.fonts && brand.fonts.display && brand.fonts.display.family) || 'sans-serif',
        weight: (brand.fonts && brand.fonts.display && brand.fonts.display.weight) || 800,
        size: Math.round(Math.min(w, h) * 0.098),
        tracking: -0.028,
      };
      const box = { w: w - pad * 2, h: Math.round(h * 0.42) };
      const fitted = layout.fitText(ctx, title, style, {
        mode: 'wrap-shrink',
        max_size: style.size,
        min_size: Math.round(style.size * 0.5),
        step: Math.max(1, Math.round(style.size * 0.04)),
        max_lines: 4,
        line_height: 1.08,
        balance: true,
      }, box);
      const drawStyle = Object.assign({}, style, { size: fitted.size });
      layout.applyFont(ctx, drawStyle);
      ctx.fillStyle = textInk;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      const lineHeight = fitted.size * fitted.lineHeight;
      fitted.lines.forEach((line, index) => {
        ctx.fillText(line, anchorX, cursor + index * lineHeight);
      });
      layout.resetLetterSpacing(ctx);
      cursor += fitted.lines.length * lineHeight + Math.round(h * 0.03);
    }
    const subtitle = (v.subtitle || '').trim();
    if (subtitle !== '') {
      const style = {
        family: (brand.fonts && brand.fonts.body && brand.fonts.body.family) || 'sans-serif',
        weight: (brand.fonts && brand.fonts.body && brand.fonts.body.weight) || 400,
        size: Math.round(Math.min(w, h) * 0.036),
      };
      layout.applyFont(ctx, style);
      ctx.fillStyle = textInk;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      const lines = layout.wrapText(ctx, subtitle, style, w - pad * 2);
      const lineHeight = Math.round(style.size * 1.4);
      lines.slice(0, 3).forEach((line, index) => {
        ctx.fillText(line, anchorX, cursor + index * lineHeight);
      });
      cursor += Math.min(lines.length, 3) * lineHeight + Math.round(h * 0.02);
    }
    const cta = (v.cta || '').trim();
    if (cta !== '') {
      const style = {
        family: (brand.fonts && brand.fonts.body && brand.fonts.body.family) || 'sans-serif',
        weight: 700,
        size: Math.round(Math.min(w, h) * 0.03),
      };
      layout.applyFont(ctx, style);
      const textWidth = layout.measureWidth(ctx, cta, style);
      const padX = Math.round(style.size * 1.1);
      const boxH = Math.round(style.size * 2.4);
      const boxW = Math.round(textWidth + padX * 2);
      const boxX = align === 'center' ? Math.round(w / 2 - boxW / 2) : (align === 'right' ? w - pad - boxW : pad);
      const boxY = h - pad - boxH;
      ctx.fillStyle = primary;
      layout.roundRectPath(ctx, { x: boxX, y: boxY, w: boxW, h: boxH }, boxH / 2);
      ctx.fill();
      ctx.fillStyle = layout.bestInkOn(primary);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cta, boxX + boxW / 2, boxY + boxH / 2);
    }
    if (images.__logo) {
      const boxW = Math.round(w * 0.18);
      const boxH = Math.round(h * 0.09);
      const rect = layout.containRect(
        { width: images.__logo.naturalWidth, height: images.__logo.naturalHeight },
        { x: w - pad - boxW, y: pad, w: boxW, h: boxH },
        'right'
      );
      ctx.drawImage(images.__logo, rect.x, rect.y, rect.w, rect.h);
    }
    if (safeToggle && safeToggle.checked) {
      const safe = layout.safeAreaRect(payload.preset);
      ctx.save();
      ctx.strokeStyle = layout.withAlpha(accent, 0.9);
      ctx.setLineDash([Math.round(w * 0.012), Math.round(w * 0.012)]);
      ctx.lineWidth = Math.max(2, Math.round(w * 0.004));
      ctx.strokeRect(safe.x, safe.y, safe.w, safe.h);
      ctx.restore();
    }
  }
  let painting = false;
  async function paint() {
    if (painting) {
      return;
    }
    painting = true;
    const v = values();
    try {
      if (renderer !== null) {
        await renderer.render(canvas, payload, v);
      } else {
        sketch(v);
      }
      canvas.hidden = false;
      if (fallback) {
        fallback.hidden = true;
      }
    } catch (error) {
      window.console.error('[brand-studio] no se ha podido componer', error);
      say('No se ha podido componer la pieza en este navegador.');
    } finally {
      painting = false;
    }
    describe(v);
  }
  many(root, '[data-bs-field]').forEach((node) => {
    node.addEventListener('input', paint);
    node.addEventListener('change', paint);
  });
  if (safeToggle) {
    safeToggle.addEventListener('change', paint);
  }
  many(root, '[data-bs-image]').forEach((node) => {
    node.addEventListener('change', () => {
      const file = node.files && node.files[0];
      const slot = node.dataset.bsImage;
      if (!file) {
        delete images[slot];
        paint();
        return;
      }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        images[slot] = image;
        paint();
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        say('Ese fichero no se abre como imagen en este navegador.');
      };
      image.src = url;
    });
  });
  const logoUrl = payload.brand && payload.brand.logo ? payload.brand.logo.auto : null;
  if (typeof logoUrl === 'string' && logoUrl !== '') {
    const logo = new Image();
    logo.onload = () => {
      images.__logo = logo;
      paint();
    };
    logo.src = logoUrl;
  }
  function toBlob() {
    return new Promise((resolve) => {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(resolve, 'image/png');
        return;
      }
      resolve(null);
    });
  }
  if (downloadButton) {
    downloadButton.hidden = false;
    downloadButton.addEventListener('click', async () => {
      const blob = await toBlob();
      if (blob === null) {
        say('Este navegador no sabe exportar el lienzo.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (values().__name || 'pieza') + '.png';
      link.click();
      URL.revokeObjectURL(url);
    });
  }
  if (renderer === null) {
    if (note) {
      note.textContent = 'Lo que ves es una composición de referencia con tus colores, tu '
        + 'tipografía y tu logotipo a la medida real de la plataforma. El motor que dibuja '
        + 'esta plantilla capa a capa todavía no está instalado en este entorno, así que '
        + 'puedes descargar el PNG pero no guardarlo en tu biblioteca como esta plantilla.';
    }
  } else if (saveButton && root.dataset.storeUrl) {
    if (note) {
      note.hidden = true;
    }
    saveButton.hidden = false;
    saveButton.addEventListener('click', async () => {
      saveButton.disabled = true;
      say('Guardando…');
      const blob = await toBlob();
      if (blob === null) {
        saveButton.disabled = false;
        say('Este navegador no sabe exportar el lienzo.');
        return;
      }
      const v = values();
      const spec = {};
      Object.keys(v).forEach((key) => {
        if (key !== '__images') {
          spec[key] = v[key];
        }
      });
      const body = new FormData();
      body.append('_token', root.dataset.csrf || '');
      body.append('pieza', blob, 'pieza.png');
      body.append('nombre', v.__name || 'Pieza');
      body.append('etiquetas', v.__tags || '');
      body.append('alt', v.__alt || '');
      body.append('canal', root.dataset.channel || '');
      body.append('preset', root.dataset.preset || '');
      body.append('plantilla', root.dataset.template || '');
      body.append('plantilla_version', root.dataset.templateVersion || '1.0.0');
      body.append('spec', JSON.stringify(spec));
      body.append('motor', String(renderer.ENGINE_VERSION));
      body.append('ua', navigator.userAgent.slice(0, 64));
      body.append('dpr', String(window.devicePixelRatio || 1));
      const brand = payload.brand || {};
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
  if (document.fonts && typeof document.fonts.ready === 'object') {
    document.fonts.ready.then(paint, paint);
  }
  await paint();
}
function initIcons(form) {
  const result = document.querySelector('[data-bs-icons-result]');
  const board = document.querySelector('[data-bs-icons-board]');
  const files = document.querySelector('[data-bs-icons-files]');
  const warnings = document.querySelector('[data-bs-icons-warnings]');
  const zip = document.querySelector('[data-bs-icons-zip]');
  const status = document.querySelector('[data-bs-icons-status]');
  if (result === null || board === null || files === null) {
    return;
  }
  function say(message) {
    if (status) {
      status.textContent = message;
    }
  }
  function warning(text) {
    const box = document.createElement('p');
    box.className = 'bs-limit';
    box.textContent = text;
    return box;
  }
  form.addEventListener('submit', async (event) => {
    if (typeof window.FormData !== 'function' || typeof window.fetch !== 'function') {
      return;
    }
    event.preventDefault();
    say('Generando el set. Son unos treinta ficheros y tarda unos segundos…');
    const button = form.querySelector('button[type="submit"]');
    if (button) {
      button.disabled = true;
    }
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json' },
      });
      const data = await response.json();
      if (!response.ok || data.ok !== true) {
        say(data.error || 'No se ha podido generar el set.');
        if (button) {
          button.disabled = false;
        }
        return;
      }
      board.textContent = '';
      files.textContent = '';
      if (warnings) {
        warnings.textContent = '';
        (data.avisos || []).forEach((text) => warnings.appendChild(warning(String(text))));
      }
      (data.ficheros || []).forEach((entry) => {
        const name = String(entry.fichero || '');
        const width = Number(entry.width || 0);
        if (entry.mime === 'image/png' && width > 0 && width <= 192) {
          const tile = document.createElement('div');
          tile.className = 'bs-tile';
          const box = document.createElement('div');
          box.className = 'bs-tile__box';
          const img = document.createElement('img');
          img.className = 'bs-tile__img';
          img.src = String(entry.url || '');
          img.width = width;
          img.height = Number(entry.height || width);
          img.alt = String(entry.label || name) + ', ' + width + ' píxeles';
          img.loading = 'lazy';
          box.appendChild(img);
          const label = document.createElement('span');
          label.className = 'bs-tile__label';
          label.textContent = width + ' px';
          tile.appendChild(box);
          tile.appendChild(label);
          board.appendChild(tile);
        }
        const row = document.createElement('div');
        row.className = 'bs-file';
        const link = document.createElement('a');
        link.href = String(entry.url || '');
        link.textContent = name;
        link.download = name;
        const size = document.createElement('span');
        size.textContent = entry.bytes ? Math.max(1, Math.round(Number(entry.bytes) / 1024)) + ' KB' : '';
        row.appendChild(link);
        row.appendChild(size);
        files.appendChild(row);
      });
      if (zip && data.paquete && data.paquete.url) {
        zip.href = data.paquete.url;
        zip.hidden = false;
      }
      result.hidden = false;
      say('Listo: ' + (data.ficheros || []).length + ' ficheros. El lote se borra solo a las 48 horas.');
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      window.console.error('[brand-studio] generación fallida', error);
      say('No hemos podido contactar con el servidor.');
    }
    if (button) {
      button.disabled = false;
    }
  });
}
function initPack(root) {
  const url = root.dataset.statusUrl;
  const bar = one(root, '[data-bs-pack-bar]');
  const state = one(root, '[data-bs-pack-state]');
  if (!url || typeof window.fetch !== 'function') {
    return;
  }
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
        window.setTimeout(tick, Number(root.dataset.poll || 2000));
        return;
      }
      const data = await response.json();
      if (bar) {
        bar.value = Number(data.done || 0) + Number(data.failed || 0);
        bar.max = Math.max(1, Number(data.total || 1));
      }
      if (state) {
        state.textContent = (data.done || 0) + ' de ' + (data.total || 0) + ' piezas · estado '
          + (data.state || '') + (data.failed ? ' · ' + data.failed + ' fallidas' : '');
      }
      if (data.finished === true) {
        stopped = true;
        window.location.reload();
        return;
      }
      window.setTimeout(tick, Number(data.poll_after_ms || root.dataset.poll || 2000));
    } catch (error) {
      window.console.warn('[brand-studio] sondeo del pack interrumpido', error);
      stopped = true;
    }
  }
  window.setTimeout(tick, Number(root.dataset.poll || 2000));
}
export function init() {
  const kit = document.querySelector('[data-bs-kit]');
  const editor = document.querySelector('[data-bs-editor]');
  const icons = document.querySelector('[data-bs-icons]');
  const pack = document.querySelector('[data-bs-pack]');
  if (kit !== null && kit.dataset.bsReady !== 'true') {
    kit.dataset.bsReady = 'true';
    initKit(kit).catch((error) => window.console.error('[brand-studio] kit', error));
  }
  if (editor !== null && editor.dataset.bsReady !== 'true') {
    editor.dataset.bsReady = 'true';
    initEditor(editor).catch((error) => window.console.error('[brand-studio] editor', error));
  }
  if (icons !== null && icons.dataset.bsReady !== 'true') {
    icons.dataset.bsReady = 'true';
    try {
      initIcons(icons);
    } catch (error) {
      window.console.error('[brand-studio] iconos', error);
    }
  }
  if (pack !== null && pack.dataset.bsReady !== 'true') {
    pack.dataset.bsReady = 'true';
    try {
      initPack(pack);
    } catch (error) {
      window.console.error('[brand-studio] pack', error);
    }
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init, SKETCH_ENGINE };
