const ROOT = document.documentElement;
const ANNOUNCE_DELAY = 350;
const COPIED_DELAY = 1800;
function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
function createLibrary(root) {
  const cards = Array.from(root.querySelectorAll('[data-icon-card]'));
  const groups = Array.from(root.querySelectorAll('[data-icon-group]'));
  const tools = root.querySelector('[data-icon-tools]');
  const search = root.querySelector('[data-icon-search]');
  const category = root.querySelector('[data-icon-category]');
  const status = root.querySelector('[data-icon-status]');
  const empty = root.querySelector('[data-icon-empty]');
  const keys = new Map();
  cards.forEach((card) => {
    keys.set(card, normalize(card.dataset.search || card.textContent || ''));
  });
  return { root, cards, groups, tools, search, category, status, empty, keys };
}
function applyFilters(library) {
  const query = normalize(library.search === null ? '' : library.search.value);
  const wanted = library.category === null ? '' : library.category.value;
  let visible = 0;
  library.cards.forEach((card) => {
    const key = library.keys.get(card) || '';
    const matchesText = query === '' || key.includes(query);
    const matchesCategory = wanted === '' || card.dataset.category === wanted;
    const show = matchesText && matchesCategory;
    card.hidden = !show;
    if (show) {
      visible += 1;
    }
  });
  library.groups.forEach((group) => {
    const some = Array.from(group.querySelectorAll('[data-icon-card]'))
      .some((card) => !card.hidden);
    group.hidden = !some;
  });
  if (library.empty !== null) {
    library.empty.hidden = visible !== 0;
  }
  return visible;
}
function announce(library, visible) {
  if (library.status === null) {
    return;
  }
  const total = library.cards.length;
  if (visible === total) {
    library.status.textContent = `${total} iconos.`;
    return;
  }
  library.status.textContent = visible === 1
    ? `1 icono de ${total}.`
    : `${visible} iconos de ${total}.`;
}
function copyText(text, fallbackNode) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text).then(() => true, () => false);
  }
  return Promise.resolve(selectNode(fallbackNode));
}
function selectNode(node) {
  if (!node || typeof window.getSelection !== 'function') {
    return false;
  }
  const selection = window.getSelection();
  if (selection === null) {
    return false;
  }
  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
  return false;
}
function nameNode(button) {
  const card = button.closest('[data-icon-card]');
  return card === null ? null : card.querySelector('code');
}
function wireCopy(library) {
  const buttons = Array.from(library.root.querySelectorAll('[data-icon-copy]'));
  buttons.forEach((button) => {
    const original = button.textContent;
    let timer = 0;
    button.hidden = false;
    button.addEventListener('click', () => {
      const name = button.dataset.name || '';
      if (name === '') {
        return;
      }
      copyText(name, nameNode(button)).then((copied) => {
        button.textContent = copied ? 'Copiado' : 'Pulsa Ctrl+C';
        if (library.status !== null) {
          library.status.textContent = copied
            ? `Copiado: ${name}`
            : `${name} seleccionado. Pulsa Ctrl+C para copiarlo.`;
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          button.textContent = original;
        }, COPIED_DELAY);
      });
    });
  });
}
function wireFilters(library) {
  if (library.tools !== null) {
    library.tools.hidden = false;
  }
  let timer = 0;
  const run = () => {
    const visible = applyFilters(library);
    window.clearTimeout(timer);
    timer = window.setTimeout(() => announce(library, visible), ANNOUNCE_DELAY);
  };
  if (library.search !== null) {
    library.search.addEventListener('input', run);
    library.search.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || library.search.value === '') {
        return;
      }
      library.search.value = '';
      run();
    });
  }
  if (library.category !== null) {
    library.category.addEventListener('change', run);
  }
  applyFilters(library);
}
export function init() {
  const root = document.querySelector('[data-icon-library]');
  if (root === null || ROOT.dataset.iconSearchReady === 'true') {
    return;
  }
  ROOT.dataset.iconSearchReady = 'true';
  const library = createLibrary(root);
  if (library.cards.length === 0) {
    return;
  }
  wireFilters(library);
  wireCopy(library);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
