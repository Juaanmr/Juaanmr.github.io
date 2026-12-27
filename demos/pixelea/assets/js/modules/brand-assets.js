function all(scope, selector) {
  return Array.prototype.slice.call(scope.querySelectorAll(selector));
}
function show(node, on) {
  if (node) {
    node.hidden = !on;
  }
}
function pieces(n) {
  return n === 1 ? '1 pieza' : String(n) + ' piezas';
}
function setupLibrary(root) {
  const grid = root.querySelector('[data-ba-grid]');
  if (!grid) {
    return;
  }
  const cards = all(grid, '[data-ba-card]');
  if (cards.length === 0) {
    return;
  }
  const cats = root.querySelector('[data-ba-cats]');
  const count = root.querySelector('[data-ba-count]');
  const none = root.querySelector('[data-ba-none]');
  const bar = root.querySelector('[data-ba-bar]');
  const barState = bar ? bar.querySelector('[data-ba-bar-state]') : null;
  const selectAll = root.querySelector('[data-ba-select-all]');
  const selectNone = root.querySelector('[data-ba-select-none]');
  const countBase = count ? count.textContent.trim() : '';
  const selectAllBase = selectAll ? selectAll.textContent.trim() : '';
  let family = '';
  function visible() {
    return cards.filter((card) => !card.hidden);
  }
  function applyFamily() {
    let shown = 0;
    cards.forEach((card) => {
      const match = family === '' || card.getAttribute('data-ba-family') === family;
      card.hidden = !match;
      if (match) {
        shown += 1;
      }
    });
    if (cats) {
      all(cats, '[data-ba-cat]').forEach((chip) => {
        const on = (chip.getAttribute('data-ba-cat') || '') === family;
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
        chip.classList.toggle('ba-chip--on', on);
      });
    }
    if (count) {
      count.textContent = family === ''
        ? countBase
        : pieces(shown) + ' de ' + cards.length + ' en esta página';
    }
    show(none, shown === 0);
    if (selectAll) {
      selectAll.textContent = family === ''
        ? selectAllBase
        : 'Marcar las ' + shown + ' que se ven';
      selectAll.disabled = shown === 0;
    }
    roveTo(visible()[0] || null);
    refreshSelection();
  }
  if (cats) {
    show(cats, true);
    cats.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-ba-cat]');
      if (!chip || !cats.contains(chip)) {
        return;
      }
      const next = chip.getAttribute('data-ba-cat') || '';
      family = next === family ? '' : next;
      applyFamily();
    });
  }
  function picks() {
    return all(grid, '[data-ba-pick]');
  }
  function refreshSelection() {
    if (!bar) {
      return;
    }
    const chosen = picks().filter((box) => box.checked);
    const unseen = chosen.filter((box) => {
      const card = box.closest('[data-ba-card]');
      return card !== null && card.hidden;
    }).length;
    if (!barState) {
      return;
    }
    if (chosen.length === 0) {
      barState.textContent = 'Ninguna pieza marcada · el ZIP saldría con la biblioteca entera';
      return;
    }
    barState.textContent = pieces(chosen.length) + ' marcadas · el ZIP saldrá sólo con ellas'
      + (unseen > 0 ? ' (' + unseen + ' fuera de la familia que estás viendo)' : '');
  }
  if (bar && picks().length > 0) {
    show(bar, true);
    refreshSelection();
    grid.addEventListener('change', (event) => {
      if (event.target.matches('[data-ba-pick]')) {
        refreshSelection();
      }
    });
    if (selectAll) {
      selectAll.addEventListener('click', () => {
        visible().forEach((card) => {
          all(card, '[data-ba-pick]').forEach((box) => {
            box.checked = true;
          });
        });
        refreshSelection();
      });
    }
    if (selectNone) {
      selectNone.addEventListener('click', () => {
        picks().forEach((box) => {
          box.checked = false;
        });
        refreshSelection();
      });
    }
  }
  cards.forEach((card) => {
    const wrap = card.querySelector('[data-ba-mock-wrap]');
    const toggle = card.querySelector('[data-ba-mock-toggle]');
    const shot = card.querySelector('[data-ba-shot]');
    if (!wrap || !toggle || !shot) {
      return;
    }
    show(wrap, true);
    toggle.addEventListener('click', () => {
      const on = shot.getAttribute('data-ba-on') === 'true';
      shot.setAttribute('data-ba-on', on ? 'false' : 'true');
      toggle.setAttribute('aria-pressed', on ? 'false' : 'true');
    });
  });
  let current = null;
  function roveTo(card) {
    if (current && current !== card) {
      current.setAttribute('tabindex', '-1');
    }
    current = card;
    if (current) {
      current.setAttribute('tabindex', '0');
    }
  }
  roveTo(cards[0]);
  grid.addEventListener('focusin', (event) => {
    const card = event.target.closest('[data-ba-card]');
    if (card && card !== current) {
      roveTo(card);
    }
  });
  grid.addEventListener('keydown', (event) => {
    if (!event.target.matches('[data-ba-card]')) {
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const list = visible();
    const at = list.indexOf(event.target);
    if (at < 0) {
      return;
    }
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = Math.min(list.length - 1, at + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = Math.max(0, at - 1);
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = list.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    roveTo(list[next]);
    list[next].focus();
  });
}
function start() {
  all(document, '[data-ba-lib]').forEach((root) => {
    try {
      setupLibrary(root);
    } catch (error) {
      console.error('[pixelea] mis-assets:', error);
    }
  });
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
