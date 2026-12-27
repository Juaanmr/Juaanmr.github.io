const ROOT = document.documentElement;
function nativeGroupingSupported() {
  return 'name' in document.createElement('details');
}
function closeSiblings(details) {
  const group = details.getAttribute('name');
  if (group === null || group === '') {
    return;
  }
  document.querySelectorAll('details[name]').forEach((other) => {
    if (other === details || other.getAttribute('name') !== group) {
      return;
    }
    if (other.open) {
      other.open = false;
    }
  });
}
function onToggleCapture(event) {
  const details = event.target;
  if (!(details instanceof HTMLDetailsElement) || !details.open) {
    return;
  }
  closeSiblings(details);
}
function openForHash() {
  const raw = window.location.hash.slice(1);
  if (raw === '') {
    return;
  }
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch (error) {
    id = raw;
  }
  const target = document.getElementById(id);
  if (target === null) {
    return;
  }
  let opened = false;
  let node = target.closest('details');
  while (node !== null) {
    if (!node.open) {
      node.open = true;
      opened = true;
    }
    const parent = node.parentElement;
    node = parent === null ? null : parent.closest('details');
  }
  if (opened) {
    target.scrollIntoView({ block: 'start' });
  }
}
export function init() {
  if (ROOT.dataset.accordionReady === 'true') {
    return;
  }
  ROOT.dataset.accordionReady = 'true';
  if (!nativeGroupingSupported()) {
    document.addEventListener('toggle', onToggleCapture, true);
  }
  openForHash();
  window.addEventListener('hashchange', openForHash);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
export default { init };
