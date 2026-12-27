const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const PREVIEWABLE = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];
const MAX_BYTES = 12 * 1024 * 1024;
function describe(template, colour, zone) {
  return template.split('{color}').join(colour).split('{zona}').join(zone);
}
function checked(nodes) {
  for (const node of nodes) {
    if (node.checked) {
      return node;
    }
  }
  return null;
}
class Mockup {
  constructor(figure) {
    this.figure = figure;
    this.shape = figure.querySelector('[data-mockup-shape]');
    this.zoneRect = figure.querySelector('[data-shape-zone]');
    this.art = figure.querySelector('[data-shape-art]');
    this.altText = figure.querySelector('[data-mockup-alt]');
    this.stateText = figure.querySelector('[data-mockup-state]');
    const scope = figure.closest('form') || figure.closest('.merch-config') || document;
    this.colours = Array.from(scope.querySelectorAll('[data-mockup-color]'));
    this.zones = Array.from(scope.querySelectorAll('[data-mockup-zone]'));
    this.fileInput = scope.querySelector('[data-mockup-logo]');
    this.clearButton = scope.querySelector('[data-mockup-clear]');
    this.template = figure.getAttribute('data-alt-template') || '';
    this.msgEmpty = figure.getAttribute('data-msg-empty') || '';
    this.msgPdf = figure.getAttribute('data-msg-pdf') || '';
    this.msgLoaded = figure.getAttribute('data-msg-loaded') || '';
    this.image = null;
  }
  usable() {
    return this.shape !== null && this.zoneRect !== null;
  }
  listen() {
    for (const input of this.colours) {
      input.addEventListener('change', () => this.paint());
    }
    for (const input of this.zones) {
      input.addEventListener('change', () => {
        this.moveZone();
        this.placeArt();
        this.describeNow();
      });
    }
    if (this.fileInput !== null) {
      this.fileInput.addEventListener('change', () => this.loadFile());
    }
    if (this.clearButton !== null) {
      this.clearButton.addEventListener('click', () => this.clearArt());
    }
  }
  paint() {
    const input = checked(this.colours);
    if (input === null) {
      return;
    }
    const hex = input.getAttribute('data-hex') || '';
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      this.shape.style.setProperty('--merch-body-fill', hex);
    }
    this.describeNow();
  }
  moveZone() {
    const input = checked(this.zones);
    if (input === null) {
      return;
    }
    const box = this.boxOf(input);
    if (box === null) {
      return;
    }
    this.zoneRect.setAttribute('x', String(box.x));
    this.zoneRect.setAttribute('y', String(box.y));
    this.zoneRect.setAttribute('width', String(box.w));
    this.zoneRect.setAttribute('height', String(box.h));
  }
  boxOf(input) {
    const x = Number(input.getAttribute('data-x'));
    const y = Number(input.getAttribute('data-y'));
    const w = Number(input.getAttribute('data-w'));
    const h = Number(input.getAttribute('data-h'));
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
      return null;
    }
    return { x, y, w, h };
  }
  placeArt() {
    if (this.image === null) {
      return;
    }
    const input = checked(this.zones);
    const box = input === null ? null : this.boxOf(input);
    if (box === null) {
      return;
    }
    this.image.setAttribute('x', String(box.x));
    this.image.setAttribute('y', String(box.y));
    this.image.setAttribute('width', String(box.w));
    this.image.setAttribute('height', String(box.h));
  }
  describeNow() {
    if (this.altText === null || this.template === '') {
      return;
    }
    const colour = checked(this.colours);
    const zone = checked(this.zones);
    this.altText.textContent = describe(
      this.template,
      colour === null ? '' : colour.getAttribute('data-label') || '',
      zone === null ? '' : zone.getAttribute('data-label') || '',
    );
  }
  say(message) {
    if (this.stateText !== null) {
      this.stateText.textContent = message;
    }
  }
  loadFile() {
    const file = this.fileInput.files && this.fileInput.files[0];
    if (!file) {
      this.clearArt();
      return;
    }
    if (file.type === 'application/pdf') {
      this.clearArt();
      this.say(this.msgPdf);
      return;
    }
    if (!PREVIEWABLE.includes(file.type)) {
      this.clearArt();
      this.say(this.msgEmpty);
      return;
    }
    if (file.size > MAX_BYTES) {
      this.clearArt();
      this.say(this.msgEmpty);
      return;
    }
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const source = typeof reader.result === 'string' ? reader.result : '';
      if (!source.startsWith('data:image/')) {
        this.clearArt();
        this.say(this.msgEmpty);
        return;
      }
      this.showArt(source);
    });
    reader.addEventListener('error', () => {
      this.clearArt();
      this.say(this.msgEmpty);
    });
    reader.readAsDataURL(file);
  }
  showArt(source) {
    if (this.art === null) {
      return;
    }
    if (this.image === null) {
      this.image = document.createElementNS(SVG_NS, 'image');
      this.image.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      this.art.appendChild(this.image);
    }
    this.image.setAttribute('href', source);
    this.image.setAttributeNS(XLINK_NS, 'xlink:href', source);
    this.placeArt();
    this.say(this.msgLoaded);
    if (this.clearButton !== null) {
      this.clearButton.hidden = false;
    }
  }
  clearArt() {
    if (this.image !== null) {
      this.image.remove();
      this.image = null;
    }
    if (this.fileInput !== null) {
      this.fileInput.value = '';
    }
    if (this.clearButton !== null) {
      this.clearButton.hidden = true;
    }
    this.say(this.msgEmpty);
  }
}
export function init() {
  const figures = document.querySelectorAll('[data-mockup]');
  for (const figure of figures) {
    if (figure.dataset.mockupReady === 'true') {
      continue;
    }
    const mockup = new Mockup(figure);
    if (!mockup.usable()) {
      continue;
    }
    figure.dataset.mockupReady = 'true';
    mockup.listen();
    mockup.paint();
    mockup.moveZone();
    mockup.describeNow();
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
