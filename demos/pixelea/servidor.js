/* Demo de Pixelea: lo que en el proyecto hace el servidor en PHP (formularios, presupuesto,
   borradores del Builder, Brand Studio y panel) contado aquí en JavaScript.
   Las páginas, los estilos y los módulos de assets/js son los del proyecto. */
(() => {
  'use strict';
  const { e, ahora, siguiente, deja, recoge, nota } = Demo;
  const { pagina, raiz } = document.body.dataset;
  const uno = (s, n = document) => n.querySelector(s);
  const todos = (s, n = document) => [...n.querySelectorAll(s)];
  const q = new URLSearchParams(location.search);
  const panel = pagina.startsWith('admin/');
  const red = window.fetch.bind(window);

  /* ---- Fechas: las de ejemplo se cuentan desde hoy ---- */
  const dos = (n) => String(n).padStart(2, '0');
  const sql = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}:00`;
  const hace = ([dias, hora]) => {
    const d = new Date();
    if (!dias) { d.setMinutes(d.getMinutes() - 25); return sql(d); }
    d.setDate(d.getDate() - dias);
    d.setHours(...hora.split(':').map(Number));
    return sql(d);
  };
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const partes = (s) => s.split(/[- :]/).map(Number);
  const corta = (s) => { const [a, m, d, h, i] = partes(s); return `${d} ${MESES[m - 1].slice(0, 3)} ${a} · ${dos(h)}:${dos(i)}`; };
  const larga = (d) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;

  const D = Demo.abre({
    leads: PX.leads.map(({ hace: h, ...x }) => ({ ...x, cuando: hace(h), notas: [] })),
    presupuestos: PX.presupuestos.map(({ hace: h, ...x }) => ({ ...x, cuando: hace(h) })),
    kit: { ...PX.kit, versiones: PX.kit.versiones.map(({ hace: h, ...v }) => ({ campos: PX.kit.campos, logos: PX.kit.logos, ...v, cuando: hace([h, '18:09']) })) },
    cesta: [], borradores: [], piezas: [], sesion: false,
  });
  Demo.tira('Pixelea', raiz, {
    enlaces: panel ? { 'Ver la web': 'index.html' } : { Panel: 'admin/login.html' },
    css: '.v-header, .a-top, .a-side { top: 42px !important; }',
  });
  /* El aviso de cookies no sale al entrar: se puede ver desde la página de cookies */
  document.cookie = `pixelea_cookies=2; path=${new URL(raiz || './', location.href).pathname}; SameSite=Lax`;

  /* ---- Piezas de interfaz del proyecto ---- */
  const icono = (n, t = 20) => `<svg class="v-icon" width="${t}" height="${t}" aria-hidden="true" focusable="false"><use href="#i-${n}"></use></svg>`;
  const ICONOS = { success: 'check-circle', warning: 'alert', danger: 'alert', info: 'info' };
  const alerta = (texto, tipo = 'success') => `<div class="alert alert--${tipo}" role="status"><span class="alert__icon">${icono(ICONOS[tipo])}</span><div class="alert__body"><p>${e(texto)}</p></div></div>`;
  const nodo = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const dato = (etiqueta, texto, donde = document) => {
    const dt = todos('dt', donde).find((x) => x.textContent.trim() === etiqueta);
    if (dt) dt.nextElementSibling.textContent = texto || '—';
  };
  const aleatorio = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const uuid = () => aleatorio(16).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  const referencia = (prefijo) => `${prefijo}-${aleatorio(2)}-${aleatorio(2)}`.toUpperCase();
  const plural = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

  document.addEventListener('click', (ev) => {
    if (!ev.target.closest?.('[data-fuera]')) return;
    ev.preventDefault();
    nota('Esa pantalla no se ha incluido en la demo.');
  });

  /* ---- Validación de los formularios, con los mensajes del proyecto ---- */
  const correo = (falta) => (v) => {
    if (!v) return falta;
    if (!v.includes('@')) return 'Falta la arroba: un correo se escribe nombre@dominio.es';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Este correo tiene algún carácter que no puede llevar. Revísalo.';
  };
  const web = (falta) => (v) => {
    if (!v) return falta;
    if (!/^https?:\/\//i.test(v)) return 'La dirección tiene que empezar por http:// o por https://';
    return URL.canParse(v) && new URL(v).hostname.includes('.') ? '' : 'Esta dirección no se entiende. Cópiala de la barra del navegador.';
  };
  const telefono = (v) => (/^[+\d\s().-]*$/.test(v) ? '' : 'El teléfono solo puede llevar cifras, espacios, guiones y el prefijo con +.');
  const falta = (mensaje) => (v) => (v ? '' : mensaje);
  const mensaje = (vacio, corto) => (v) => (!v ? vacio : v.length < 20 ? corto : '');
  const NOMBRE = falta('Escribe tu nombre para saber a quién contestamos.');
  const PRIVACIDAD = falta('Marca la casilla para que podamos guardar tus datos y contestarte.');

  const revisa = (f, campos, reglas) => {
    todos('.field__error, .alert--danger[data-demo]', f.parentElement).forEach((n) => n.remove());
    todos('[aria-invalid]', f).forEach((n) => n.removeAttribute('aria-invalid'));
    const fallos = Object.entries(reglas).map(([n, regla]) => [n, regla(n.endsWith('[]') ? campos.getAll(n).join() : String(campos.get(n) ?? '').trim())]).filter(([, m]) => m);
    if (!fallos.length) return true;
    fallos.forEach(([n, m]) => {
      const c = f.elements[n] instanceof RadioNodeList ? f.elements[n][0] : f.elements[n];
      const aviso = nodo(`<p class="field__error" id="${e(c.id)}-error">${icono('alert', 14)} ${e(m)}</p>`);
      c.setAttribute('aria-invalid', 'true');
      c.setAttribute('aria-describedby', `${c.getAttribute('aria-describedby') || ''} ${c.id}-error`.trim());
      (n.endsWith('[]') ? c.closest('fieldset') : c.closest('.field') || c.parentElement).append(aviso);
    });
    const caja = nodo(`<div class="alert alert--danger" role="alert" data-demo>${icono('alert')}<div><p class="alert__title">Falta${fallos.length === 1 ? '' : 'n'} ${plural(fallos.length, 'dato', 'datos')}</p><p class="mt-sm">Está marcado abajo, con lo que hay que cambiar en cada caso.</p></div></div>`);
    f.before(caja);
    const primero = f.elements[fallos[0][0]];
    (primero instanceof RadioNodeList ? primero[0] : primero).focus({ preventScroll: true });
    caja.scrollIntoView({ block: 'center' });
    return false;
  };
  const elegido = (f, n) => f.elements[n]?.selectedOptions?.[0]?.textContent.trim() ?? '';
  const marcados = (f, n) => todos(`[name="${n}"]:checked`, f).map((c) => (uno('strong, .check__text, .symptom__name', c.closest('label') || f.querySelector(`label[for="${c.id}"]`)) || c.closest('label') || f.querySelector(`label[for="${c.id}"]`)).textContent.trim().split('\n')[0].trim());

  const envia = (tipo, prefijo, gracias, reglas, extra = () => ({})) => ({ campos, texto, formulario }) => {
    if (!revisa(formulario, campos, reglas)) return null;
    const cuando = ahora();
    const ref = referencia(prefijo);
    D.leads.unshift({ id: siguiente(D.leads), ref, tipo, nombre: texto('nombre'), correo: texto('email'), telefono: texto('telefono'), empresa: texto('empresa'), web: texto('web'), mensaje: texto('mensaje') || texto('detalle'), estado: 'new', mio: false, cuando, notas: [], ...extra(formulario) });
    D.guarda();
    deja('gracias', { ref, cuando });
    return { ir: `gracias/${gracias}.html` };
  };

  /* ================= Páginas públicas ================= */
  if (pagina === 'contacto') todos('[name="asunto"] option').forEach((o) => { if (o.value && o.value === q.get('asunto')) o.selected = true; });

  if (pagina.startsWith('gracias/')) {
    const r = recoge('gracias');
    if (r) {
      uno('.record__code').textContent = r.ref;
      dato('Referencia', r.ref);
      ['Recibido', 'Recibida'].forEach((x) => dato(x, corta(r.cuando)));
      nota('En la web de verdad se guardaría y saldría un correo. Aquí lo tienes en el panel.', ['Abrir el panel', raiz + (r.presupuesto ? 'admin/presupuestos.html' : 'admin/leads.html')]);
    }
  }

  /* Filtros de plantillas, piezas y merchandising: qué queda con cada uno lo dice el proyecto */
  const filtra = (nombre, chip, tarjetas) => {
    const F = PX.filtros[nombre];
    const activos = Object.keys(F).filter((k) => F[k][q.get(k)]);
    const quedan = (slug) => activos.every((k) => F[k][q.get(k)].includes(slug));
    let n = 0;
    const lista = tarjetas();
    lista.forEach(([slug, nodoTarjeta]) => { const si = quedan(slug); nodoTarjeta.hidden = !si; if (si) n += 1; else nodoTarjeta.style.display = 'none'; });
    const grupos = new Map();
    todos(chip).forEach((a) => { const g = a.closest('ul, .cluster'); grupos.set(g, [...(grupos.get(g) || []), a]); });
    grupos.forEach((chips) => {
      const clave = chips.map((a) => [...new URL(a.href).searchParams.keys()][0]).find(Boolean);
      const conTodas = chips.some((a) => !new URL(a.href).search);
      chips.forEach((a) => {
        const valor = new URL(a.href).searchParams.get(clave);
        const este = (q.get(clave) || null) === valor;
        a.toggleAttribute('aria-current', este);
        if (este) a.setAttribute('aria-current', 'true');
        const destino = new URLSearchParams(activos.filter((k) => k !== clave).map((k) => [k, q.get(k)]));
        if (valor && !(este && !conTodas)) destino.set(clave, valor);
        a.href = `${pagina.split('/').pop()}.html${destino.size ? `?${destino}` : ''}`;
      });
    });
    return [n, lista.length, activos.length];
  };
  if (pagina === 'plantillas') {
    const [n, total] = filtra('plantillas', '.tpl-chip', () => todos('[aria-labelledby^="p-"]').map((s) => [s.getAttribute('aria-labelledby').slice(2), s]));
    const cuenta = todos('main p').find((p) => /^\d+ de \d+\s+plantillas$/.test(p.textContent.trim()));
    if (cuenta) cuenta.textContent = `${n} de ${total} plantillas`;
    if (!n) uno('[aria-labelledby="como"]').before(nodo('<section class="section section--rule"><div class="wrap"><p class="lead measure">No hay ninguna plantilla con esa combinación de sector y estilo. <a href="plantillas.html">Ver las nueve</a>.</p></div></section>'));
  }
  if (pagina === 'merch') filtra('merch', '.merch-filter__item', () => todos('[aria-labelledby^="fam-"]').map((s) => [s.getAttribute('aria-labelledby').slice(4), s]));

  /* ================= Merchandising y presupuesto ================= */
  const articulo = uno('#articulo') && JSON.parse(uno('#articulo').textContent);
  const etiqueta = (f, n) => { const c = uno(`[name="${n}"]:checked`, f); return c ? (c.dataset.label || uno('span[class$="__name"]', uno(`label[for="${c.id}"]`, f))?.textContent || uno(`label[for="${c.id}"]`, f).textContent).trim() : ''; };
  const encaja = (cantidad, min, paso) => cantidad >= min && (cantidad - min) % paso === 0;
  const NO_ENCAJA = { texto: 'Esa cantidad no encaja con el mínimo o el múltiplo de este artículo. Lo tienes indicado junto a la cantidad.', tipo: 'danger' };

  if (pagina === 'presupuesto') {
    const aviso = recoge('aviso');
    const main = uno('main');
    if (D.cesta.length) {
      main.innerHTML = uno('#con-lineas').innerHTML;
      uno('[data-aviso]').outerHTML = aviso ? alerta(aviso.texto, aviso.tipo) : '';
      const lista = uno('.qt-lines');
      D.cesta.forEach((l, i) => {
        const li = document.importNode(uno('#una-linea').content, true).firstElementChild;
        const id = `qt-linea-${i + 1}`;
        li.dataset.id = l.id;
        uno('.label', li).textContent = l.tipo === 'web' ? 'Pixelea Builder' : 'Merchandising';
        Object.assign(uno('.qt-line__name', li), { id, textContent: l.nombre });
        [['.qt-line__detail', l.detalle], ['.qt-line__sku', l.sku && `Ref. ${l.sku}`], ['.qt-line__note', l.nota]].forEach(([s, t]) => { const n = uno(s, li); if (t) n.textContent = t; else n?.remove(); });
        const c = uno('.qt-line__input', li);
        Object.assign(c, { id: `${id}-cantidad`, min: l.min, step: l.paso, value: l.cantidad });
        c.setAttribute('aria-describedby', `${id}-regla`);
        uno('.qt-line__qty label', li).htmlFor = c.id;
        Object.assign(uno('.qt-line__rule', li), { id: `${id}-regla`, textContent: l.tipo === 'web' ? 'una por borrador' : `mínimo ${l.min} · de ${l.paso} en ${l.paso}` });
        uno('.qt-line__remove button', li).setAttribute('aria-label', `Quitar ${l.nombre} del presupuesto`);
        lista.append(li);
      });
      dato('Líneas', String(D.cesta.length));
      const unidades = String(D.cesta.reduce((t, l) => t + l.cantidad, 0));
      todos('dt').filter((x) => ['Líneas', 'Unidades'].includes(x.textContent.trim())).forEach((x) => { x.nextElementSibling.textContent = x.textContent.trim() === 'Líneas' ? D.cesta.length : unidades; });
      uno('#qt-enlace')?.setAttribute('value', new URL('presupuesto.html', location.href).href);
    } else if (aviso) uno('.section--rule .wrap', main).prepend(nodo(alerta(aviso.texto, aviso.tipo)));
  }
  if (pagina === 'presupuesto/datos') {
    if (!D.cesta.length) location.replace('../presupuesto.html');
    const filas = uno('.qt-aside .record__rows');
    todos('.record__row', filas).slice(0, -1).forEach((n) => n.remove());
    filas.prepend(...D.cesta.map((l) => nodo(`<div class="record__row"><dt>${e(l.nombre)} <span class="qt-mini mono">${e(l.detalle || '')}</span></dt><dd>${l.cantidad} ud.</dd></div>`)));
  }

  /* ================= Builder: borradores ================= */
  const borrador = D.borradores.find((b) => b.id === q.get('b')) || D.borradores[0];
  if (pagina.startsWith('builder/')) uno('[data-bind="marca.nombre"]').value = PX.plantillas[pagina.split('/')[1]]; // para poder guardar a la primera
  if (pagina.startsWith('builder/') && q.get('b') && borrador) {
    Object.entries({ ...borrador.textos, ...borrador.colores }).forEach(([k, v]) => { const c = uno(`[data-bind="${k}"], [data-token="${k}"]`); if (c) c.value = v; });
  }
  if (pagina.startsWith('builder/')) {
    /* La vista previa avisa una sola vez de que está lista: se carga cuando builder.js ya escucha */
    const marco = uno('[data-builder-frame]');
    const carga = () => { marco.src = marco.dataset.src; };
    const caja = uno('[data-builder]');
    if (caja.dataset.builderReady) carga();
    else new MutationObserver((_, o) => { o.disconnect(); carga(); }).observe(caja, { attributeFilter: ['data-builder-ready'] });
  }
  if (pagina.startsWith('borrador')) {
    if (!borrador) location.replace('builder.html');
    else {
      const plantilla = PX.plantillas[borrador.plantilla];
      const [a, m, d] = partes(borrador.cuando);
      document.title = document.title.replace('Meridiano', plantilla).replace('Brasa', plantilla);
      const nombre = uno('.dr-head__strong');
      if (pagina === 'borrador') nombre.firstChild.textContent = borrador.nombre;
      else uno('.dr-head .lead').firstChild.textContent = `Vas a añadir el borrador de ${borrador.nombre} a tu cesta de presupuesto. Aquí no se paga nada y todavía no se envía: el siguiente paso es repasarlo y dejarnos tus datos.`;
      dato('Plantilla', plantilla);
      dato('Secciones', String(borrador.secciones));
      dato('Última edición', larga(new Date(a, m - 1, d)));
      const caduca = todos('dt').find((x) => x.textContent.trim() === 'Caduca').nextElementSibling;
      caduca.innerHTML = `${larga(new Date(a, m - 1, d + 90))} <span class="faint">· quedan 90 días</span>`;
      const abrir = uno('.dr-door [data-fuera]');
      abrir.removeAttribute('data-fuera');
      abrir.href = `vista-borrador.html?b=${borrador.id}`;
      const codigo = uno('.dr-slip__code');
      if (codigo) codigo.textContent = borrador.id;
      const enlace = uno('.dr-slip__link');
      if (enlace) enlace.textContent = new URL(`borrador.html?b=${borrador.id}`, location.href).href;
      todos('a[href^="borrador-presupuesto.html"], a[href^="borrador.html"]').forEach((x) => { x.href = `${x.getAttribute('href').split('?')[0]}?b=${borrador.id}`; });
    }
  }

  /* ================= Brand Studio ================= */
  const K = D.kit;
  const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const tinta = (fondo) => (contraste('#FFFFFF', fondo) > contraste('#050505', fondo) ? '#FFFFFF' : '#050505');
  /* El color principal, movido en luminosidad (Oklab) hasta que se lea como texto */
  const aOklab = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const aHex = ([L, a, b]) => {
    const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3);
    return `#${[4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
      .map((c) => Math.min(1, Math.max(0, c))).map((c) => Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  };
  const legible = (color, fondo) => {
    let mejor = color;
    const [L, a, b] = aOklab(color);
    const paso = lum(fondo) > 0.18 ? -0.02 : 0.02;
    for (let i = 0; i <= 50 && contraste(mejor, fondo) < 4.5; i += 1) mejor = aHex([Math.min(1, Math.max(0, L + paso * i)), a, b]);
    return mejor;
  };
  const colores = (campos) => {
    const c = Object.fromEntries(['primary', 'secondary', 'accent', 'ink', 'surface'].map((r) => [r, (campos[`color[${r}]`] || PX.kit.campos[`color[${r}]`]).toUpperCase()]));
    return { ...c, primary_ink: legible(c.primary, c.surface), primary_on: tinta(c.primary), accent_on: tinta(c.accent), accent_text: tinta(c.accent) };
  };
  const fallos = (campos) => {
    const c = colores(campos);
    return [[c.ink, c.surface, 4.5], [c.primary_ink, c.surface, 4.5], [c.primary_on, c.primary, 4.5], [c.accent_on, c.accent, 4.5], [c.primary, c.surface, 3], [c.secondary, c.surface, 3], [c.accent, c.surface, 4.5]].filter(([a, b, min]) => contraste(a, b) < min).length;
  };
  const ROLES = { logo_primary: 'Logo principal', logo_secondary: 'Logo secundario', isotype: 'Isotipo', favicon_src: 'Origen del favicon' };
  const logo = ({ src }) => (/^data:/.test(src) ? src : raiz + src);
  const congela = (campos, texto) => {
    const n = K.versiones[0] ? K.versiones[0].n + 1 : 1;
    K.versiones.unshift({ n, etiqueta: texto || `V${n}`, huella: aleatorio(4), fallos: fallos(campos), cuando: ahora(), campos: { ...campos }, logos: { ...K.logos } });
  };

  if (pagina === 'brand-studio/kit') {
    const f = uno('#bs-kit-form');
    const c = colores(K.campos);
    document.title = `Brand Kit · ${K.campos.name} · PIXELEA.`;
    uno('#bs-title').textContent = K.campos.name;
    uno('.breadcrumb [aria-current]').textContent = K.campos.name;
    [...f.elements].filter((x) => x.name && x.name !== '_token').forEach((x) => { if (x.type === 'checkbox') x.checked = Boolean(K.campos[x.name]); else if (x.name in K.campos) x.value = K.campos[x.name]; else if (x.type !== 'select-one' && !x.name.startsWith('weight') && x.name !== 'tracking') x.value = ''; });
    todos('[data-bs-picker]', f).forEach((x) => { x.value = uno('[data-bs-hex]', x.closest('[data-bs-color]')).value.toLowerCase(); });
    /* Los dos valores que el proyecto calcula en el servidor */
    const derivado = uno('[data-bs-derived="primary_ink"]');
    if (derivado) { derivado.textContent = c.primary_ink; uno('[data-bs-swatch]', derivado.closest('.bs-derived__cell')).style.setProperty('--bs-swatch', c.primary_ink); }
    const par = uno('[data-bs-pair="primary-ink-on-surface"]');
    if (par) {
      const r = contraste(c.primary_ink, c.surface);
      par.dataset.ok = String(r >= 4.5);
      uno('.bs-pair__demo', par)?.style.setProperty('--bs-fg', c.primary_ink);
      uno('.bs-pair__demo', par)?.style.setProperty('--bs-bg', c.surface);
      uno('[data-bs-ratio]', par).textContent = `${r.toFixed(2).replace('.', ',')}:1`;
    }
    todos('.bs-logo').forEach((caja) => {
      const rol = new URL(uno('form', caja).getAttribute('action'), location.href).searchParams.get('rol');
      uno('.bs-logo__frame', caja).innerHTML = K.logos[rol] ? `<img class="bs-logo__img" src="${e(logo(K.logos[rol]))}" alt="${e(ROLES[rol])} de ${e(K.campos.name)}">` : '<p class="bs-logo__empty">Sin fichero todavía</p>';
      uno('.bs-logo__meta', caja)?.remove();
      uno('form[action^="quita-logo"]', caja)?.remove();
      if (!K.logos[rol]) return;
      const { nombre, an, al, kb } = K.logos[rol];
      uno('.bs-logo__hint', caja).after(nodo(`<p class="bs-logo__meta">${e(nombre)}<br>${an}×${al} px · ${kb} KB</p>`));
      caja.append(nodo(`<form method="post" action="quita-logo?rol=${rol}"><button type="submit" class="btn btn--quiet btn--sm">Quitar <span class="sr-only">${e(ROLES[rol])}</span></button></form>`));
    });
    const hecho = [K.campos.name, K.logos.logo_primary, true, K.campos['font[display]'] !== '0', K.campos.claim, K.campos.website_url || K.campos.contact_email || K.campos.contact_phone, Object.entries(K.campos).some(([k, v]) => k.startsWith('social') && v)];
    todos('.bs-check__item').forEach((li, i) => {
      li.dataset.done = String(Boolean(hecho[i]));
      uno('.sr-only', li).textContent = hecho[i] ? 'Hecho' : 'Pendiente';
      uno('.bs-check__mark', li).innerHTML = hecho[i] ? icono('check', 14) : '';
    });
    if (!hecho.slice(0, 4).every(Boolean)) uno('.bs-shell__rail .bs-panel__note').textContent = 'Falta algo de lo marcado como obligatorio. Se puede guardar igualmente; lo que no se puede es generar piezas coherentes sin logo ni paleta.';
    uno('.bs-versions').innerHTML = K.versiones.map((v, i) => `<div class="bs-version" data-current="${!i}"><span class="bs-version__n">V${v.n}</span><span class="bs-version__text">${e(v.etiqueta)} ${i ? '' : '<span class="chip">actual</span>'}<span class="bs-version__meta">${e(Demo.fecha(v.cuando, true))} · ${e(v.huella)}${v.fallos ? ` · ${v.fallos} por debajo del umbral` : ''}</span></span>${i && v.campos ? `<form method="post" action="restaura" data-n="${v.n}"><button type="submit" class="btn btn--quiet btn--sm">Restaurar<span class="sr-only"> la versión ${v.n}</span></button></form>` : ''}</div>`).join('');
    todos('.bs-panel__note').filter((p) => /versiones congeladas/.test(p.textContent)).forEach((p) => { p.textContent = `${K.versiones.length} versiones congeladas. Restaurar no borra: añade una versión nueva.`; });
    const aviso = recoge('aviso');
    const caja = uno('.section--tight .alert');
    if (aviso) caja.outerHTML = alerta(aviso.texto, aviso.tipo).replace('class="alert', 'class="mt-lg alert');
    else caja?.remove();
  }

  /* El editor de piezas: la composición y la descarga son del motor del proyecto */
  const comoMarca = () => {
    const pila = (n) => ({ 1: "'Manrope', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif", 2: "'IBM Plex Mono', 'Cascadia Mono', Consolas, monospace" }[K.campos[n]] || '');
    const dibujo = K.logos.logo_primary || K.logos.isotype || K.logos.logo_secondary;
    let url = dibujo ? logo(dibujo) : null;
    if (url?.startsWith('data:')) { // el lienzo solo acepta imágenes de su mismo origen
      const [cab, b64] = url.split(',');
      url = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (x) => x.charCodeAt(0))], { type: cab.slice(5).split(';')[0] }));
    }
    const peso = (n, x) => Number(K.campos[n]) || x;
    return {
      name: K.campos.name, claim: K.campos.claim || '', website: K.campos.website_url || '', email: K.campos.contact_email || '', phone: K.campos.contact_phone || '', colors: colores(K.campos),
      fonts: { display: { family: pila('font[display]'), weight: peso('weight_heading', 800) }, body: { family: pila('font[body]'), weight: peso('weight_body', 400) }, mono: { family: pila('font[mono]'), weight: peso('weight_heading', 800) } },
      logo: { auto: url, light: url, dark: url, mono: url }, kit_id: 1, kit_uuid: 'demo', kit_version_id: K.versiones[0]?.n || 1,
    };
  };
  const abreEditor = async (slug) => {
    const r = await red(`plantillas/${slug}.html`);
    if (!r.ok) return;
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    const marca = comoMarca();
    const datos = JSON.parse(uno('#bs-piece-data', doc).textContent);
    datos.brand = marca;
    uno('#bs-piece-data', doc).textContent = JSON.stringify(datos);
    const resuelve = (v) => ({ 'brand.name': marca.name, 'brand.claim': marca.claim, 'brand.website': marca.website, 'brand.email': marca.email, 'brand.phone': marca.phone }[String(v).replace(/[{}\s]/g, '')] ?? (String(v).startsWith('{{') ? '' : v));
    datos.template.slots.filter((s) => s.type !== 'logo' && String(s.default).includes('{{')).forEach((s) => { const c = uno(`[data-bs-field="${s.id}"]`, doc); if (c) { if (c.tagName === 'TEXTAREA') c.textContent = resuelve(s.default); else c.setAttribute('value', resuelve(s.default)); } });
    todos('[data-bs-field^="__color_"]', doc).forEach((c) => {
      const color = marca.colors[/brand\.colors\.(\w+)/.exec(datos.template.tokens[c.dataset.bsField.slice(8)])?.[1]];
      if (color) { c.setAttribute('value', color); uno(`[data-bs-picker="${c.id}"]`, doc)?.setAttribute('value', color); }
    });
    uno('[data-bs-field="__name"]', doc)?.setAttribute('value', `${datos.template.name} · ${marca.name}`);
    const pie = uno('[data-bs-desc]', doc);
    if (pie) pie.textContent = pie.textContent.replace(/tipografía de\s+[\s\S]*$/, `tipografía de ${marca.name}.`);
    uno('.bs-empty').closest('section').replaceWith(...[...doc.body.children].map((n) => document.importNode(n, true)));
    (await import(new URL(`${raiz}assets/js/modules/brand-pieces.js`, location.href))).init();
    uno('[data-bs-editor]').closest('section').scrollIntoView();
  };
  if (pagina === 'brand-studio/piezas') {
    filtra('piezas', '[role="group"] > .chip', () => todos('.bs-tpl').map((a) => [new URL(a.href).searchParams.get('plantilla'), a]));
    todos('.bs-tpl').forEach((a) => { if (new URL(a.href).searchParams.get('plantilla') === q.get('plantilla')) a.setAttribute('aria-current', 'true'); });
    if (/^[a-z0-9-]+$/.test(q.get('plantilla') || '')) abreEditor(q.get('plantilla'));
  }

  /* ---- Biblioteca de piezas: las fichas en localStorage y los ficheros en IndexedDB ---- */
  const ficheros = (modo, orden) => new Promise((ok, mal) => {
    const abrir = indexedDB.open('demo-pixelea', 1);
    abrir.onupgradeneeded = () => abrir.result.createObjectStore('piezas');
    abrir.onerror = () => mal(abrir.error);
    abrir.onsuccess = () => {
      const t = abrir.result.transaction('piezas', modo);
      const r = orden(t.objectStore('piezas'));
      t.oncomplete = () => { abrir.result.close(); ok(r.result); };
      t.onerror = () => mal(t.error);
    };
  });
  const baja = (blob, nombre) => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pieza';
  const FAMILIAS = { social: 'Social', banner: 'Banner', wallpaper: 'Fondo', email: 'Correo' };
  const CANALES = { instagram: 'Instagram', linkedin: 'LinkedIn', web: 'Web', email: 'Correo', print: 'Impresión', identity: 'Identidad' };
  const guardaPieza = async (cuerpo) => {
    const fichero = cuerpo.get('pieza');
    const id = uuid();
    const mapa = await createImageBitmap(fichero);
    const k = Math.min(1, 540 / Math.max(mapa.width, mapa.height));
    const mini = Object.assign(document.createElement('canvas'), { width: Math.round(mapa.width * k), height: Math.round(mapa.height * k) });
    mini.getContext('2d').drawImage(mapa, 0, 0, mini.width, mini.height);
    await ficheros('readwrite', (a) => a.put(fichero, id));
    const plantilla = cuerpo.get('plantilla');
    D.piezas.unshift({
      id, nombre: cuerpo.get('nombre'), etiquetas: cuerpo.get('etiquetas').split(',').map((x) => x.trim()).filter(Boolean), canal: cuerpo.get('canal'), formato: fichero.type.split('/')[1].replace('jpeg', 'jpg'),
      familia: Object.keys(PX.filtros.piezas.familia).find((x) => PX.filtros.piezas.familia[x].includes(plantilla)) || 'social', ancho: mapa.width, alto: mapa.height, bytes: fichero.size, mini: mini.toDataURL('image/webp', 0.8), cuando: ahora(), final: false, papelera: false,
    });
    D.guarda();
    return { pieza: id, version: 1, etiqueta: 'V1' };
  };
  /* ZIP sin compresión: los PNG ya vienen comprimidos */
  const crc = (() => { const t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
  const zip = async (lista) => {
    const trozos = [];
    const indice = [];
    let donde = 0;
    for (const [nombre, blob] of lista) {
      const datos = new Uint8Array(await blob.arrayBuffer());
      const n = new TextEncoder().encode(nombre);
      const comun = new DataView(new ArrayBuffer(26));
      [[0, 20], [2, 0x0800], [4, 0], [6, 0], [8, 0x21]].forEach(([i, v]) => comun.setUint16(i, v, true));
      [[10, crc(datos)], [14, datos.length], [18, datos.length]].forEach(([i, v]) => comun.setUint32(i, v, true));
      comun.setUint16(22, n.length, true);
      const local = [Uint8Array.of(0x50, 0x4b, 3, 4), new Uint8Array(comun.buffer), n, datos];
      const fin = new DataView(new ArrayBuffer(14));
      fin.setUint32(10, donde, true);
      indice.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), new Uint8Array(comun.buffer), new Uint8Array(fin.buffer).slice(0, 14), n);
      trozos.push(...local);
      donde += 30 + n.length + datos.length;
    }
    const cierre = new DataView(new ArrayBuffer(22));
    const largo = indice.reduce((t, x) => t + x.length, 0);
    cierre.setUint32(0, 0x06054b50, true);
    [[8, lista.length], [10, lista.length]].forEach(([i, v]) => cierre.setUint16(i, v, true));
    [[12, largo], [16, donde]].forEach(([i, v]) => cierre.setUint32(i, v, true));
    return new Blob([...trozos, ...indice, new Uint8Array(cierre.buffer)], { type: 'application/zip' });
  };
  const ficheroDe = (p) => ficheros('readonly', (a) => a.get(p.id));

  if (pagina === 'mi-marca/piezas') {
    if (!D.piezas.length) indexedDB.deleteDatabase('demo-pixelea');
    const papelera = q.get('papelera') === '1';
    const busca = (q.get('q') || '').toLowerCase();
    const orden = { antiguos: (a, b) => a.cuando.localeCompare(b.cuando), nombre: (a, b) => a.nombre.localeCompare(b.nombre) }[q.get('orden')];
    const vivas = D.piezas.filter((p) => !p.papelera);
    const lista = D.piezas.filter((p) => p.papelera === papelera && (!busca || `${p.nombre} ${p.etiquetas}`.toLowerCase().includes(busca)) && (!q.get('canal') || p.canal === q.get('canal')) && (!q.get('formato') || p.formato === q.get('formato')) && (!q.get('estado') || p.final === (q.get('estado') === 'final')));
    if (orden) lista.sort(orden);
    ['q', 'canal', 'formato', 'orden'].forEach((n) => { if (q.get(n)) uno(`.bs-filters [name="${n}"]`).value = q.get(n); });
    const peso = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
    const ocupado = vivas.reduce((t, p) => t + p.bytes, 0);
    todos('.ba-stats dd').forEach((x, i) => { x.textContent = [vivas.length, lista.length, peso(ocupado)][i]; });
    uno('.ba-quota__text').textContent = `${peso(ocupado)} de 2.048,0 MB · 0 %`;
    uno('[data-ba-count]').textContent = plural(lista.length, 'pieza', 'piezas');
    todos('.chip[href*="piezas.html"]').forEach((a) => {
      const u = new URL(a.href).searchParams;
      const este = (u.get('estado') || '') === (q.get('estado') || '') && (u.get('papelera') === '1') === papelera;
      a.classList.toggle('ba-chip--on', este);
      if (este) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const familias = [...new Set(lista.map((p) => p.familia))];
    uno('.ba-cats__legend').textContent = `Familias · afinan las ${lista.length} piezas de esta página`;
    uno('.ba-cats__row').innerHTML = [['', 'Todas', lista.length], ...familias.map((x) => [x, FAMILIAS[x], lista.filter((p) => p.familia === x).length])].map(([v, t, n], i) => `<button type="button" class="chip${i ? '' : ' ba-chip--on'}" data-ba-cat="${v}" aria-pressed="${!i}">${t} <span class="ba-cats__n">${n}</span></button>`).join('');
    uno('[data-ba-select-all]').textContent = `Marcar las ${lista.length} de esta página`;
    const rejilla = uno('[data-ba-grid]');
    if (!lista.length) {
      const vacio = document.importNode(uno('#sin-piezas').content, true).firstElementChild;
      const [titulo, texto, boton] = papelera ? ['La papelera está vacía', 'No has eliminado ninguna pieza, o ya han pasado los 30 días que se guardan antes de borrarlas del disco.', 'Volver a la biblioteca']
        : D.piezas.length && q.size ? ['Ninguna pieza casa con ese filtro', 'Tienes piezas guardadas, pero ninguna cumple las condiciones de arriba. El buscador mira el nombre y las etiquetas.', 'Quitar los filtros'] : [];
      if (titulo) {
        uno('.bs-empty__title', vacio).textContent = titulo;
        todos('.bs-empty__text', vacio).forEach((p, i) => { if (i) p.remove(); else p.textContent = texto; });
        uno('.bs-empty__cta', vacio).innerHTML = `<a class="btn btn--primary" href="piezas.html">${boton}</a>`;
      }
      rejilla.replaceWith(vacio);
      todos('.ba-cats, .ba-bar').forEach((n) => n.remove());
    }
    lista.forEach((p) => {
      const t = document.importNode(uno('#una-pieza').content, true).firstElementChild;
      const mock = p.familia === 'social' ? (p.ancho / p.alto <= 0.7 ? 'story' : 'feed') : p.ancho / p.alto >= 1.9 ? 'banner' : '';
      Object.assign(t.dataset, { id: p.id, final: p.final, deleted: p.papelera, baFamily: p.familia });
      uno('[data-ba-shot]', t).dataset.mock = mock;
      Object.assign(uno('.bs-lib__img', t), { src: p.mini, width: p.ancho, height: p.alto, alt: `Miniatura de «${p.nombre}», ${p.ancho} por ${p.alto} píxeles` });
      const titulo = uno('.bs-lib__name', t);
      titulo.id = `ba-n-${p.id}`;
      titulo.textContent = p.nombre;
      t.setAttribute('aria-labelledby', titulo.id);
      const [m1, m2] = todos('.bs-lib__meta', t);
      m1.textContent = `V1 de 1 · ${p.ancho}×${p.alto} · ${p.formato.toUpperCase()}`;
      m2.textContent = `${CANALES[p.canal] || p.canal} · ${FAMILIAS[p.familia]} · ${p.cuando.slice(0, 16)}`;
      uno('.cluster', t).innerHTML = p.etiquetas.map((x) => `<span class="chip">${e(x)}</span>`).join('');
      if (!mock) uno('[data-ba-mock-wrap]', t)?.remove();
      const marca = uno('[data-ba-pick]', t);
      Object.assign(marca, { id: `bs-sel-${p.id}`, value: p.id });
      uno('.ba-pick label', t).htmlFor = marca.id;
      todos('.sr-only', t).forEach((x) => { x.textContent = x.textContent.replace(/«[^»]*»/, `«${p.nombre}»`).replace('Anuncio de otoño', p.nombre); });
      const bajar = uno('.bs-lib__tools a', t);
      Object.assign(bajar, { href: '#' });
      bajar.removeAttribute('data-fuera');
      bajar.addEventListener('click', async (ev) => { ev.preventDefault(); baja(await ficheroDe(p), `${slug(p.nombre)}.${p.formato}`); });
      if (papelera || p.final) uno('form[action="pieza-final"]', t).remove();
      if (papelera) {
        uno('form[action="pieza-duplicar"]', t).remove();
        uno('.bs-lib__rename', t).remove();
        uno('form[action="pieza-eliminar"] button', t).firstChild.textContent = 'Recuperar';
      } else {
        Object.assign(uno('.bs-lib__rename input[name="nombre"]', t), { id: `bs-rn-${p.id}`, value: p.nombre });
        uno('.bs-lib__rename label', t).htmlFor = `bs-rn-${p.id}`;
      }
      if (p.final) uno('.bs-lib__body', t).insertBefore(nodo('<p><span class="bs-final">FINAL</span></p>'), uno('.cluster', t));
      rejilla.append(t);
    });
    const aviso = recoge('aviso');
    if (aviso) uno('[data-ba-lib]').prepend(nodo(alerta(aviso.texto, aviso.tipo)));
  }
  const enPieza = (cambia, aviso) => ({ formulario, texto }) => {
    const p = D.piezas.find((x) => x.id === formulario.closest('[data-id]').dataset.id);
    return Promise.resolve(cambia(p, texto)).then(() => { D.guarda(); return { aviso: { texto: aviso(p) }, ir: 'piezas.html' }; });
  };

  /* ================= Panel ================= */
  const ESTADOS = { new: ['Sin leer', 'mute', 'pending'], reviewing: ['En revisión', 'info', 'review'], contacted: ['Contactado', 'info', 'review'], quoted: ['Presupuestado', 'info', 'review'], won: ['Ganado', 'ok', 'completed'], lost: ['Perdido', 'mute', 'pending'], spam: ['Spam', 'mute', 'pending'], discarded: ['Descartado', 'mute', 'pending'] };
  const ESTADOS_Q = { new: ['Nuevo', 'mute', 'pending'], reviewing: ['En estudio', 'info', 'review'], quoted: ['Enviado', 'info', 'review'], accepted: ['Aceptado', 'ok', 'completed'], rejected: ['Descartado', 'mute', 'pending'] };
  const TIPOS = { contact: 'Contacto', service: 'Solicitud de proyecto', diagnosis: 'Diagnóstico web' };
  const YO = 'Administración';
  const persona = (x) => `${x.nombre} · ${x.correo}`;
  /* Cada lista: de dónde salen las filas, adónde lleva cada una y qué pone en sus columnas */
  const LISTAS = {
    leads: { filas: () => D.leads, nombre: ['petición', 'peticiones'], ir: (x) => `leads/ficha.html?id=${x.id}`, celdas: (x) => ({ Tipo: TIPOS[x.tipo], Contacto: persona(x), Empresa: x.empresa, Estado: ESTADOS[x.estado], Responsable: x.mio ? YO : 'Sin asignar' }) },
    solicitudes: { filas: () => D.leads.filter((x) => x.tipo === 'service'), nombre: ['solicitud', 'solicitudes'], ir: (x) => `leads/ficha.html?id=${x.id}`, celdas: (x) => ({ Contacto: persona(x), Empresa: x.empresa, 'Qué pide': x.pide, Presupuesto: x.presupuesto, Plazo: x.plazo, Estado: ESTADOS[x.estado], Responsable: x.mio ? YO : 'Sin asignar' }) },
    diagnosticos: { filas: () => D.leads.filter((x) => x.tipo === 'diagnosis'), nombre: ['diagnóstico', 'diagnósticos'], ir: (x) => `leads/ficha.html?id=${x.id}`, celdas: (x) => ({ Contacto: persona(x), 'Su web': x.web, 'Síntomas': (x.sintomas || []).join(' · '), Urgencia: [x.urgencia, /caída/.test(x.urgencia) ? 'bad' : ''], Capturas: '0', Estado: ESTADOS[x.estado] }) },
    presupuestos: { filas: () => D.presupuestos, nombre: ['solicitud', 'solicitudes'], ir: (x) => `presupuestos/ficha.html?id=${x.id}`, celdas: (x) => ({ Origen: x.origen, Contacto: persona(x), Empresa: x.empresa, 'Líneas': String(x.lineas.length), 'Estimación': '—', Estado: ESTADOS_Q[x.estado] }) },
  };
  /* Pinta una lista del panel con los filtros y el orden que vienen en la dirección */
  const pintaLista = (nombre, p) => {
    const cuerpo = uno('tbody');
    if (!cuerpo) return;
    const L = LISTAS[nombre];
    const busca = (p.get('q') || '').toLowerCase();
    const estados = (p.get('estado') || p.getAll('estado[]').join()).split(',').filter(Boolean);
    let n;
    if (L) {
      const molde = uno('tr', cuerpo);
      const todas = L.filas();
      const filas = todas.filter((x) => (!busca || JSON.stringify([x.ref, x.nombre, x.correo, x.empresa, x.mensaje]).toLowerCase().includes(busca))
        && (!estados.length || estados.includes(x.estado)) && (nombre !== 'leads' || !p.get('tipo') || x.tipo === p.get('tipo')) && (!p.get('responsable') || x.mio)
        && (!p.get('recibido_desde') || x.cuando >= p.get('recibido_desde')) && (!p.get('recibido_hasta') || x.cuando.slice(0, 10) <= p.get('recibido_hasta')));
      const clave = { contacto: (x) => x.nombre, estado: (x) => Object.keys(ESTADOS).indexOf(x.estado), lineas: (x) => x.lineas?.length }[p.get('orden')] || ((x) => x.cuando);
      const sube = p.get('dir') === 'asc' ? 1 : -1;
      filas.sort((a, b) => sube * String(clave(a)).localeCompare(String(clave(b)), 'es', { numeric: true }));
      cuerpo.replaceChildren(...filas.map((x) => {
        const tr = molde.cloneNode(true);
        const a = uno('th a', tr);
        a.textContent = x.ref;
        a.setAttribute('href', L.ir(x));
        const valores = { ...L.celdas(x), Recibido: corta(x.cuando) };
        todos('td', tr).forEach((td) => {
          const v = valores[td.dataset.label];
          const [texto, tono] = Array.isArray(v) ? v : [v];
          td.textContent = texto || '—';
          td.className = td.className.replace(/alist__tone--\w+/, '').trim() + (tono ? ` alist__tone--${tono}` : '');
        });
        return tr;
      }));
      n = filas.length;
      todos('.alist__sort').forEach((a) => {
        const u = new URL(a.getAttribute('href'), location.href).searchParams;
        const este = u.get('orden') === (p.get('orden') || 'recibido');
        const dir = este && sube === -1 ? 'asc' : 'desc';
        const nuevo = new URLSearchParams([...p].filter(([k]) => k !== 'orden' && k !== 'dir'));
        nuevo.set('orden', u.get('orden'));
        nuevo.set('dir', dir);
        a.setAttribute('href', `${nombre}.html?${nuevo}`);
        a.closest('th').setAttribute('aria-sort', este ? (sube === -1 ? 'descending' : 'ascending') : 'none');
        uno('svg', a)?.remove();
        const voz = uno('.u-visually-hidden', a);
        voz.textContent = este ? `(ordenado de ${sube === -1 ? 'mayor a menor' : 'menor a mayor'}; activar para invertir)` : '(activar para ordenar por esta columna)';
        if (este) voz.before(nodo(icono(sube === -1 ? 'chevron-down' : 'chevron-up', 16)));
      });
    } else {
      const filas = todos('tr', cuerpo);
      filas.forEach((tr) => { if (busca && !tr.textContent.toLowerCase().includes(busca)) tr.remove(); });
      n = todos('tr', cuerpo).length;
    }
    const palabra = L ? L.nombre[n === 1 ? 0 : 1] : (uno('.alist__pagination-count')?.textContent.trim().split(/\s+/).pop() || '');
    const cuenta = uno('.alist__pagination-count');
    if (cuenta) cuenta.textContent = n ? `1–${n} de ${n} ${palabra}` : `Ninguna coincide con esos filtros`;
    const estado = uno('.alist__status');
    if (estado) estado.textContent = n ? `De 1 a ${n} de ${n} ${palabra}.` : 'Nada coincide con esos filtros.';
    /* Los filtros puestos se quedan puestos */
    todos('[data-list-filters] input, [data-list-filters] select').forEach((c) => {
      const k = c.name.replace('[]', '');
      if (c.type === 'checkbox') c.checked = k === 'estado' && estados.includes(c.value);
      else if (c.tagName === 'SELECT') c.value = p.get(k) || (k === 'por' ? '25' : '');
      else if (c.type !== 'hidden') c.value = p.get(k) || '';
    });
  };

  if (panel && pagina !== 'admin/login' && !D.sesion) {
    deja('vuelve', location.href);
    location.replace(`${raiz}admin/login.html`);
  }
  if (pagina === 'admin/login') {
    uno('#email').value = 'demo@pixelea.example';
    uno('#password').value = 'demo';
    uno('.auth-panel__lead').textContent = 'En la demo ya están puestas: solo tienes que entrar.';
  }
  if (panel) {
    const hoy = ahora().slice(0, 10);
    const cifras = { 'Contactos sin asignar': D.leads.filter((x) => x.estado === 'new' && !x.mio).length, 'Diagnósticos de hoy': D.leads.filter((x) => x.tipo === 'diagnosis' && x.cuando.startsWith(hoy)).length, 'Presupuestos abiertos': D.presupuestos.filter((x) => ['new', 'reviewing'].includes(x.estado)).length };
    todos('.a-widget').forEach((w) => { const n = cifras[uno('.a-widget__label', w).textContent.trim()]; if (n !== undefined) { uno('.a-widget__value', w).textContent = n; w.classList.toggle('a-widget--due', n > 0); } });
    const ceja = uno('.a-head__eyebrow');
    if (ceja && pagina === 'admin/index') ceja.textContent = `Panel · ${Demo.fecha(hoy)}`;
    pintaLista(pagina.slice(6), q);
    const aviso = recoge('aviso');

    if (pagina === 'admin/leads/ficha') {
      const x = D.leads.find((l) => l.id === +q.get('id')) || D.leads[0];
      const [texto, , tono] = ESTADOS[x.estado];
      document.title = `${TIPOS[x.tipo]} ${x.ref} · Panel · PIXELEA.`;
      uno('.a-top__now').textContent = `${TIPOS[x.tipo]} ${x.ref}`;
      uno('.pagehead .label').lastChild.textContent = ` ${TIPOS[x.tipo]}`;
      uno('.pagehead__title .l2').firstChild.textContent = x.ref;
      uno('.record__code').textContent = x.ref;
      Object.assign(uno('.record .state'), { className: `state state--${tono}`, textContent: texto });
      Object.entries({ Nombre: x.nombre, Correo: x.correo, 'Teléfono': x.telefono, Empresa: x.empresa, Recibido: corta(x.cuando), Responsable: x.mio ? YO : '' }).forEach(([k, v]) => dato(k, v));
      const bloque = (t) => todos('h2.figure__l').find((h) => h.textContent.trim() === t)?.parentElement;
      const suWeb = bloque('Su web');
      if (x.web) uno('.mono', suWeb).textContent = x.web; else suWeb?.remove();
      const extra = { 'Síntomas': x.sintomas?.join(' · '), Urgencia: x.urgencia, 'Qué pide': x.pide, Necesita: x.necesita?.join(' · '), Presupuesto: x.presupuesto, Plazo: x.plazo, Asunto: x.asunto };
      uno('.record__rows').append(...Object.entries(extra).filter(([, v]) => v).map(([k, v]) => nodo(`<div class="record__row"><dt>${k}</dt><dd>${e(v)}</dd></div>`)));
      uno('.measure', bloque('Lo que cuenta')).innerHTML = e(x.mensaje || '—').replace(/\n/g, '<br>');
      const sin = todos('p.muted', bloque('Notas internas')).find((p) => /Todavía no hay notas/.test(p.textContent));
      if (x.notas.length) sin.replaceWith(nodo(`<ol class="u-list-plain stack stack--sm" role="list">${x.notas.map((n) => `<li class="record"><div class="record__head"><p class="small">${YO}</p><p class="small muted mono">${corta(n.cuando)}</p></div><p class="measure u-pretty">${e(n.texto).replace(/\n/g, '<br>')}</p></li>`).join('')}</ol>`));
      uno('#estado').value = x.estado;
      uno('#responsable').value = x.mio ? '1' : 'none';
      if (aviso) uno('.section--tight .wrap').before(nodo(`<div class="wrap">${alerta(aviso.texto, aviso.tipo)}</div>`));
    }
    if (pagina === 'admin/presupuestos/ficha') {
      const x = D.presupuestos.find((l) => l.id === +q.get('id')) || D.presupuestos[0];
      const [texto, , tono] = ESTADOS_Q[x.estado];
      document.title = `Presupuesto ${x.ref} · Panel · PIXELEA.`;
      uno('.a-top__now').textContent = `Presupuesto ${x.ref}`;
      uno('.pagehead__title .l2').firstChild.textContent = x.ref;
      Object.assign(uno('header .state'), { className: `state state--${tono}`, textContent: texto });
      const [origen, cuantas] = todos('header .chip');
      origen.textContent = x.origen;
      cuantas.textContent = plural(x.lineas.length, 'línea', 'líneas');
      const pidio = todos('h2.figure__l').find((h) => h.textContent.trim() === 'Lo que pidió').parentElement;
      todos('p', pidio)[0].after(nodo(`<ol class="u-list-plain stack stack--sm" role="list">${x.lineas.map((l) => `<li class="record"><div class="record__head"><p class="record__code">${e(l.nombre)}</p><p class="small mono">${l.cantidad} × —</p></div><dl class="record__rows">${Object.entries({ Referencia: l.sku, Variante: l.detalle, Nota: l.nota, 'Estimación de la línea': '—' }).filter(([, v]) => v).map(([k, v]) => `<div class="record__row"><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></li>`).join('')}</ol>`));
      const cuenta = todos('h2.figure__l').find((h) => h.textContent.trim() === 'Lo que nos cuenta').parentElement;
      if (x.mensaje) uno('.measure', cuenta).textContent = x.mensaje; else cuenta.remove();
      uno('aside .record__code').textContent = x.empresa || x.nombre;
      Object.entries({ Contacto: x.nombre, Correo: x.correo, 'Teléfono': x.telefono, NIF: x.nif, 'La querría para': x.fecha && Demo.fecha(x.fecha), Recibida: corta(x.cuando) }).forEach(([k, v]) => dato(k, v));
      const [a, m, d, h, i] = partes(x.cuando);
      dato('Oferta válida hasta', corta(sql(new Date(a, m - 1, d + 30, h, i))));
      dato('Consentimiento', `Aceptó la política de privacidad el ${corta(x.cuando)}`);
      uno('#estado').value = x.estado;
      if (aviso) uno('main > header').after(nodo(alerta(aviso.texto, aviso.tipo)));
    }
  }
  const enLead = (cambia) => ({ texto }) => {
    const aviso = cambia(D.leads.find((l) => l.id === +q.get('id')) || D.leads[0], texto);
    D.guarda();
    return { aviso, ir: location.href };
  };

  /* ================= Qué hace cada formulario ================= */
  const aCesta = (linea, texto) => { D.cesta.push({ id: uuid(), ...linea }); D.guarda(); return { aviso: { texto }, ir: `${raiz}presupuesto.html` }; };
  Demo.formularios({
    'envia-contacto': envia('contact', 'CT', 'contacto', { nombre: NOMBRE, email: correo('Necesitamos un correo para responderte.'), telefono, web: web(''), mensaje: mensaje('Cuéntanos qué necesitas, aunque sean dos líneas.', 'Con menos de 20 caracteres no podemos preparar una respuesta útil.'), privacidad: PRIVACIDAD }, (f) => ({ asunto: elegido(f, 'asunto') })),
    'envia-diagnostico': envia('diagnosis', 'DG', 'diagnostico', { 'sintomas[]': falta('Marca al menos una cosa de las que le pasan a tu web.'), web: web('Escribe la dirección de la web que hay que mirar.'), nombre: NOMBRE, email: correo('Necesitamos un correo para enviarte el diagnóstico.'), telefono, privacidad: PRIVACIDAD }, (f) => ({ sintomas: marcados(f, 'sintomas[]'), urgencia: elegido(f, 'urgencia') })),
    'envia-solicitud-proyecto': envia('service', 'PR', 'proyecto', { tipo: falta('Elige qué tipo de proyecto es.'), web: web(''), mensaje: mensaje('Cuéntanos qué quieres hacer, aunque sean dos líneas.', 'Con menos de 20 caracteres no podemos preparar una propuesta útil.'), nombre: NOMBRE, email: correo('Necesitamos un correo para enviarte la propuesta.'), telefono, privacidad: PRIVACIDAD }, (f) => ({ pide: elegido(f, 'tipo'), presupuesto: elegido(f, 'presupuesto'), plazo: elegido(f, 'plazo'), necesita: marcados(f, 'necesidades[]') })),

    'anade-linea': ({ campos, texto, formulario }) => {
      const cantidad = +texto('cantidad');
      if (!encaja(cantidad, articulo.min, articulo.paso)) { nota(NO_ENCAJA.texto); uno('#cantidad').focus(); return null; }
      const tecnica = etiqueta(formulario, 'tecnica');
      const comentario = texto('notas') || texto('comentario');
      return aCesta({
        tipo: 'merch', nombre: articulo.nombre, detalle: ['color', 'talla', 'zona'].map((n) => etiqueta(formulario, n)).filter(Boolean).join(' · '),
        sku: articulo.skus[[campos.get('color'), campos.get('talla')].filter(Boolean).join('/')] || Object.values(articulo.skus)[0] || '',
        nota: [tecnica && `Técnica preferida: ${tecnica}.`, comentario].filter(Boolean).join(' '), cantidad, min: articulo.min, paso: articulo.paso,
      }, campos.get('arte')?.size ? 'Añadido al presupuesto, con tu arte. Lo revisamos antes de preparar la propuesta y te decimos si hace falta otro formato.' : 'Añadido al presupuesto.');
    },
    linea: ({ texto, formulario }) => {
      const l = D.cesta.find((x) => x.id === formulario.closest('[data-id]').dataset.id);
      let aviso = { texto: 'Cantidad actualizada.' };
      if (texto('accion') === 'quitar') { D.cesta = D.cesta.filter((x) => x !== l); aviso = { texto: 'Línea quitada del presupuesto.' }; }
      else if (encaja(+texto('cantidad'), l.min, l.paso) && !(l.tipo === 'web' && +texto('cantidad') !== 1)) l.cantidad = +texto('cantidad');
      else aviso = NO_ENCAJA;
      D.guarda();
      return { aviso, ir: location.href };
    },
    vacia: () => { D.cesta = []; D.guarda(); return { aviso: { texto: 'Presupuesto vacío. Puedes volver a empezar cuando quieras.' }, ir: location.href }; },
    'envia-presupuesto': ({ campos, texto, formulario }) => {
      if (!revisa(formulario, campos, { nombre: falta('Escribe tu nombre para saber con quién hablamos.'), email: correo('Necesitamos un correo para mandarte el presupuesto.'), telefono, privacidad: falta('Marca la casilla para que podamos guardar tus datos y prepararte el presupuesto.') })) return null;
      const cuando = ahora();
      const ref = `QT-${cuando.slice(0, 4)}-${String(D.presupuestos.length + 1).padStart(5, '0')}`;
      D.presupuestos.unshift({ id: siguiente(D.presupuestos), ref, origen: D.cesta.some((l) => l.tipo === 'merch') ? 'Merchandising' : 'Builder', nombre: texto('nombre'), correo: texto('email'), telefono: texto('telefono'), empresa: texto('empresa'), nif: texto('nif'), fecha: texto('fecha'), mensaje: texto('mensaje'), estado: 'new', cuando, lineas: D.cesta });
      D.cesta = [];
      D.guarda();
      deja('gracias', { ref, cuando, presupuesto: true });
      return { ir: '../gracias/presupuesto.html' };
    },

    'guarda-borrador': ({ formulario }) => {
      const plantilla = pagina.split('/')[1];
      const recogeDe = (atributo) => Object.fromEntries(todos(`[data-${atributo}]`, formulario).map((c) => [c.dataset[atributo], c.value]));
      const textos = recogeDe('bind');
      const id = q.get('b') && borrador ? borrador.id : uuid();
      const nuevo = { id, plantilla, nombre: textos['marca.nombre'] || PX.plantillas[plantilla], tipos: Object.fromEntries(todos('[data-bind]', formulario).map((c) => [c.dataset.bind, c.dataset.kind || 'text'])), textos, colores: recogeDe('token'), tema: uno('[data-theme-group-preview] input:checked')?.value || 'light', secciones: new Set(Object.keys(textos).map((k) => k.split('.')[0])).size, cuando: ahora() };
      D.borradores = [nuevo, ...D.borradores.filter((b) => b.id !== id)].slice(0, 12);
      D.guarda();
      return { ir: `../borrador.html?b=${id}` };
    },
    'borrador-a-presupuesto': () => {
      if (D.cesta.some((l) => l.borrador === borrador.id)) return { aviso: { texto: 'Este borrador ya estaba en tu presupuesto.' }, ir: 'presupuesto.html' };
      return aCesta({ tipo: 'web', borrador: borrador.id, nombre: `Web a partir de un borrador · ${borrador.nombre}`, detalle: `Plantilla ${PX.plantillas[borrador.plantilla]}`, cantidad: 1, min: 1, paso: 1 }, 'Borrador añadido al presupuesto. Repásalo y mándanoslo cuando quieras.');
    },

    'crea-kit': ({ texto }) => {
      if (texto('name').length < 2) return null;
      Object.assign(K, { logos: {}, versiones: [], campos: { name: texto('name'), 'color[primary]': '#5B12B0', 'color[secondary]': '#050505', 'color[accent]': '#D2FF2E', 'color[ink]': '#050505', 'color[surface]': '#F4F4F1', 'font[display]': '1', 'font[body]': '1', 'font[mono]': '2' } });
      congela(K.campos);
      D.guarda();
      return { aviso: { texto: 'Kit creado. Sube el logo y elige los colores: el contraste se calcula solo.' }, ir: 'brand-studio/kit.html' };
    },
    'guarda-kit': ({ campos, texto }) => {
      const nuevo = Object.fromEntries([...campos].filter(([k, v]) => k !== '_token' && k !== 'label' && v !== '').map(([k, v]) => [k, k.startsWith('color') ? v.toUpperCase() : v]));
      if (!nuevo.name) { nota('Escribe el nombre de la marca: es lo único obligatorio.'); return null; }
      const antes = { ...K.campos };
      const iguales = [...new Set([...Object.keys(nuevo), ...Object.keys(antes)])].filter((k) => !/^(weight|tracking)/.test(k) || k in antes).every((k) => (nuevo[k] ?? '') === (antes[k] ?? ''));
      if (iguales) return { aviso: { texto: 'No había nada que cambiar, así que no se ha creado una versión nueva. El historial sólo guarda cambios de verdad.', tipo: 'warning' }, ir: location.href };
      K.campos = nuevo;
      congela(nuevo, texto('label'));
      const n = K.versiones[0].fallos;
      D.guarda();
      return { aviso: n ? { texto: `Guardado, y se ha congelado una versión. Hay ${n} ${n === 1 ? 'combinación de color que no llega' : 'combinaciones de color que no llegan'} a su umbral: está marcado abajo, con el número exacto.`, tipo: 'warning' } : { texto: 'Guardado. Se ha congelado una versión nueva y todas las combinaciones de color llegan a su umbral.' }, ir: location.href };
    },
    'sube-logo': async ({ campos, formulario }) => {
      const rol = new URL(formulario.getAttribute('action'), location.href).searchParams.get('rol');
      const f = campos.get('logo');
      if (!f?.size) { nota('Elige primero un fichero PNG, JPG o SVG.'); return null; }
      const img = new Image();
      img.src = URL.createObjectURL(f);
      try { await img.decode(); } catch { nota('Ese fichero no es una imagen que se pueda leer.'); return null; }
      const [an, al] = [img.naturalWidth || 800, img.naturalHeight || 400];
      const k = Math.min(1, 900 / Math.max(an, al));
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(an * k), height: Math.round(al * k) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      K.logos = { ...K.logos, [rol]: { src: c.toDataURL('image/png'), nombre: f.name, an, al, kb: Math.max(1, Math.round(f.size / 1024)) } };
      congela(K.campos);
      D.guarda();
      return { aviso: { texto: `${ROLES[rol]} guardado. Se ha congelado una versión del kit.` }, ir: location.href };
    },
    'quita-logo': ({ formulario }) => {
      const rol = new URL(formulario.getAttribute('action'), location.href).searchParams.get('rol');
      K.logos = Object.fromEntries(Object.entries(K.logos).filter(([r]) => r !== rol));
      congela(K.campos);
      D.guarda();
      return { aviso: { texto: `${ROLES[rol]} quitado del kit.` }, ir: location.href };
    },
    restaura: ({ formulario }) => {
      const v = K.versiones.find((x) => x.n === +formulario.dataset.n);
      K.campos = { ...v.campos };
      K.logos = { ...v.logos };
      congela(K.campos, `Vuelta a V${v.n}`);
      D.guarda();
      return { aviso: { texto: `Restaurada la V${v.n}. Se ha añadido como versión nueva: no se ha borrado nada.` }, ir: location.href };
    },

    'pieza-duplicar': enPieza(async (p) => { const id = uuid(); const f = await ficheroDe(p); await ficheros('readwrite', (a) => a.put(f, id)); D.piezas.unshift({ ...p, id, nombre: `${p.nombre} (copia)`, final: false, cuando: ahora() }); }, (p) => `Duplicada como «${p.nombre} (copia)». La copia empieza en V1 y no toca el original.`),
    'pieza-final': enPieza((p) => { p.final = true; }, () => 'V1 marcada como FINAL. Las demás versiones siguen ahí.'),
    'pieza-nombre': enPieza((p, t) => { p.nombre = t('nombre') || p.nombre; }, () => 'Nombre cambiado.'),
    'pieza-eliminar': enPieza((p) => { p.papelera = !p.papelera; }, (p) => (p.papelera ? 'Pieza movida a la papelera. Puedes recuperarla durante 30 días.' : 'Pieza recuperada.')),
    exporta: async ({ campos }) => {
      const elegidas = campos.getAll('piezas[]');
      const lista = D.piezas.filter((p) => !p.papelera && (!elegidas.length || elegidas.includes(p.id)));
      if (!lista.length) { nota('Todavía no hay ninguna pieza que descargar.'); return null; }
      const nombres = new Map();
      const entradas = [];
      for (const p of lista) {
        const base = slug(p.nombre);
        nombres.set(base, (nombres.get(base) || 0) + 1);
        entradas.push([`${base}${nombres.get(base) > 1 ? `-${nombres.get(base)}` : ''}.${p.formato}`, await ficheroDe(p)]);
      }
      baja(await zip(entradas), `${slug(K.campos.name)}-piezas.zip`);
      nota(`ZIP listo con ${plural(lista.length, 'pieza', 'piezas')}.`);
      return null;
    },

    entra: ({ texto, formulario }) => {
      if (texto('email') !== 'demo@pixelea.example' || texto('password') !== 'demo') {
        uno('.alert', formulario.parentElement)?.remove();
        formulario.before(nodo(alerta('No reconocemos esa combinación de correo y contraseña. En la demo: demo@pixelea.example y demo.', 'danger')));
        return null;
      }
      D.sesion = true;
      D.guarda();
      return { ir: recoge('vuelve') || 'index.html' };
    },
    sale: () => { D.sesion = false; D.guarda(); return { ir: `${raiz}admin/login.html` }; },
    'lead-estado': enLead((x, t) => { if (x.estado === t('estado')) return { texto: 'El estado ya era ése, o la ficha ha cambiado mientras tanto.', tipo: 'danger' }; x.estado = t('estado'); return { texto: `Estado: ${ESTADOS[x.estado][0]}.` }; }),
    'lead-asignar': enLead((x, t) => { x.mio = t('responsable') === '1'; return { texto: x.mio ? 'Asignada.' : 'Petición sin asignar.' }; }),
    'lead-notas': enLead((x, t) => { if (!t('nota')) return { texto: 'La nota está vacía o se ha llegado al tope de notas.', tipo: 'danger' }; x.notas.push({ texto: t('nota'), cuando: ahora() }); return { texto: 'Nota añadida.' }; }),
    'presupuesto-estado': ({ texto }) => { const x = D.presupuestos.find((l) => l.id === +q.get('id')) || D.presupuestos[0]; x.estado = texto('estado'); D.guarda(); return { aviso: { texto: `Estado: ${ESTADOS_Q[x.estado][0]}.` }, ir: location.href }; },
    cookies: () => { uno('[data-cookie-banner]').hidden = false; return null; },
    no: () => { nota('Este formulario no guarda nada en la demo.'); return null; },
  });

  /* ---- Lo que los módulos de la web piden por fetch ---- */
  const json = (datos, status = 200) => new Response(JSON.stringify(datos), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (destino, opciones = {}) => {
    const u = new URL(destino, location.href);
    const final = u.pathname.split('/').pop();
    if (opciones.method === 'POST') {
      if (final === 'cookies') return json({ ok: true });
      if (final === 'piezas.html') { try { return json(await guardaPieza(opciones.body), 201); } catch (err) { console.warn(err); return json({ message: 'Tu navegador no deja guardar ficheros en esta ventana. Puedes descargarla.' }, 507); } }
      return json({ message: 'Esto no está en la demo.' }, 404);
    }
    return red(destino, opciones);
  };
})();
