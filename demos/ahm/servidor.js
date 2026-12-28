/* Demo de AHM Repostería: lo que en el proyecto hacen los .php (carrito, solicitudes,
   contacto y panel de administración) contado aquí en JavaScript. */
(() => {
  'use strict';
  const { e, ahora, fecha, siguiente, recoge, nota } = Demo;
  const pagina = document.body.dataset.pagina, raiz = document.body.dataset.raiz;
  const en = document.documentElement.lang === 'en';
  const panel = location.pathname.includes('/admin/');
  const t = (s) => (en && AHM.ingles[s]) || s;
  const D = Demo.abre({ productos: AHM.productos, solicitudes: AHM.solicitudes, mensajes: AHM.mensajes, carrito: {}, sesion: false, tocado: false });
  const repite = recoge('repite');
  const q = new URLSearchParams(location.search);
  Demo.tira('AHM Repostería', raiz, { enlaces: panel ? { 'Ver la web': 'index.html' } : { Panel: 'admin/login.html' }, css: '.navbar, .admin-sidebar, .admin-topbar { top: 42px !important; }' });

  const slug = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const categoria = (id) => AHM.categorias.find((c) => c.id === +id)?.nombre ?? '';
  const foto = (p) => (/^data:/.test(p.imagen) ? p.imagen : raiz + (p.imagen || 'assets/img/sin-foto'));
  const wa = (texto) => 'https://wa.me/34600000000?text=' + encodeURIComponent(texto);
  const zona = (nombre) => document.querySelector(`[data-d="${nombre}"]`);
  const saltos = (s) => e(s).replace(/\n/g, '<br>');

  /* ================= Piezas que se repiten ================= */
  const sellos = (p) =>
    (p.etiqueta ? `<span class="badge badge--${slug(p.etiqueta)}">${e(t(p.etiqueta))}</span>` : '') +
    (p.sin_azucar ? `<span class="badge badge--sin-azucar">${t('Sin azúcar')}</span>` : '') +
    (p.sin_gluten ? `<span class="badge badge--sin-gluten">${t('Sin gluten')}</span>` : '');

  const anadir = (p, texto, clase) => `
    <form method="post" action="carrito.html" class="add-cart-form">
      <input type="hidden" name="accion" value="add"><input type="hidden" name="producto" value="${e(p.nombre)}">
      <input type="hidden" name="categoria" value="${e(categoria(p.categoria_id))}"><input type="hidden" name="id" value="${p.id}">
      <button type="submit" class="${clase}" title="Añadir a tu solicitud">${texto}</button>
    </form>`;

  const tarjeta = (p, i, enCatalogo) => `
    <article class="product-card reveal" data-delay="${i % 4}"${enCatalogo ? ` data-categoria="${slug(categoria(p.categoria_id))}"
      data-busqueda="${e(`${p.nombre} ${p.descripcion ?? ''} ${categoria(p.categoria_id)}`.toLowerCase())}" data-sin-azucar="${p.sin_azucar ? 1 : 0}" data-sin-gluten="${p.sin_gluten ? 1 : 0}"` : ''}>
      <div class="product-card__media"><img src="${e(foto(p))}" alt="${e(p.nombre)}"><div class="product-card__badges">${sellos(p)}</div></div>
      <div class="product-card__body">
        <span class="product-card__cat">${e(categoria(p.categoria_id))}</span>
        <h3 class="product-card__title">${e(p.nombre)}</h3>
        <p class="product-card__desc">${e(p.descripcion)}</p>
        <a class="btn btn-primary btn-block" href="producto.html?id=${p.id}">${t('Ver detalles')}</a>
        ${enCatalogo ? `<div class="product-card__actions">${anadir(p, t('🛒 Añadir'), 'btn btn-soft btn-block')}
          <a class="btn btn-whatsapp btn-icon" href="${wa(`Hola AHM, me interesa el producto «${p.nombre}». ¿Me podéis dar más información?`)}" target="_blank" rel="noopener" title="${t('Pedir por WhatsApp')}" aria-label="${t('Pedir por WhatsApp')}">💬</a></div>` : ''}
      </div>
    </article>`;

  /* ================= Web pública ================= */
  const visibles = () => D.productos.filter((p) => p.activo);

  const web = {
    /* Portada y catálogo ya vienen pintados: solo se rehacen si se ha tocado algo en el panel */
    index() {
      if (!D.tocado) return;
      const listas = {
        novedades: visibles().filter((p) => p.etiqueta === 'Novedad').sort((a, b) => b.id - a.id),
        destacados: visibles().filter((p) => p.destacado).sort((a, b) => a.id - b.id),
      };
      for (const [nombre, lista] of Object.entries(listas)) {
        const s = zona(nombre);
        if (!s) continue;
        s.hidden = !lista.length;
        s.querySelector('.products__grid').innerHTML = lista.slice(0, 4).map((p, i) => tarjeta(p, i, false)).join('');
      }
    },
    productos() {
      if (D.tocado) zona('catalogo').innerHTML = visibles().sort((a, b) => b.destacado - a.destacado || a.id - b.id).map((p, i) => tarjeta(p, i, true)).join('');
    },
    producto() {
      const p = visibles().find((x) => x.id === +q.get('id'));
      const main = document.querySelector('main');
      if (!p) {
        document.title = 'Producto no encontrado · AHM - Distribución de Repostería';
        main.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>${t('Producto no encontrado')}</h2><p>${t('Puede que ya no esté disponible.')}</p>
          <a class="btn btn-primary" href="productos.html">${t('← Volver al catálogo')}</a></div></div></section>`;
        return;
      }
      const cat = categoria(p.categoria_id);
      const datos = [['🔥', 'Valor energético', p.kcal], ['📦', 'Formato', p.formato], ['⚖️', 'Peso', p.peso]].filter((d) => d[2]);
      const nutri = [['Valor energético', p.kcal], ['Grasas', p.grasas], ['De las cuales saturadas', p.grasas_saturadas], ['Proteínas', p.proteinas],
        ['Hidratos de carbono', p.hidratos], ['De los cuales azúcares', p.azucares], ['Fibra', p.fibra], ['Sal', p.sal]].filter((d) => d[1]);
      document.title = `${p.nombre} · AHM - Distribución de Repostería`;
      main.innerHTML = `<section class="section"><div class="container">
        <div class="breadcrumb" style="margin-bottom:26px;color:var(--muted)"><a href="index.html">${t('Inicio')}</a> / <a href="productos.html">${t('Productos')}</a> / ${e(p.nombre)}</div>
        <div class="pd-top">
          <div class="pd-media"><img src="${e(foto(p))}" alt="${e(p.nombre)}"><div class="pd-badges">${sellos(p)}</div></div>
          <div class="pd-body">
            <span class="product-card__cat">${e(cat)}</span>
            <h1 class="pd-title">${e(p.nombre)}</h1>
            ${p.descripcion ? `<p class="pd-desc">${e(p.descripcion)}</p>` : ''}
            ${datos.length ? `<div class="pd-facts">${datos.map(([ic, l, v]) => `<div class="pd-fact"><span class="pd-fact__ic">${ic}</span><div><strong>${t(l)}</strong><span>${e(v)}</span></div></div>`).join('')}</div>` : ''}
            <div class="pd-actions">
              ${anadir(p, t('🛒 Añadir a la solicitud'), 'btn btn-primary')}
              <a href="${wa(`Hola AHM, me interesa el producto «${p.nombre}»${cat ? ` (${cat})` : ''}. ¿Me podéis dar más información?`)}" class="btn btn-whatsapp" target="_blank" rel="noopener">${t('💬 Pedir por WhatsApp')}</a>
              <a href="productos.html" class="btn btn-outline">${t('← Volver al catálogo')}</a>
            </div>
            <p class="pd-actions__hint">${t('Añade los productos que quieras y envía una sola solicitud desde')} «<a href="solicitud.html">${t('Mi solicitud')}</a>».</p>
          </div>
        </div>
        ${nutri.length ? `<div class="nutri"><h2>${t('Información Nutricional')}</h2><div class="nutri-grid">${nutri.map(([l, v]) => `<div class="nutri-circle"><span class="nutri-val">${e(v)}</span><span class="nutri-lab">${t(l)}</span></div>`).join('')}</div></div>` : ''}
        ${p.ingredientes ? `<div class="ingredientes"><h3>${t('Ingredientes')}</h3><p>${saltos(p.ingredientes)}</p></div>` : ''}
      </div></section>`;
    },
    solicitud() {
      const cosas = Object.entries(D.carrito);
      const form = document.querySelector('.form-card form');
      if (cosas.length) {
        document.querySelector('.alert-info').outerHTML = `<div class="cart-card reveal">
          <div class="cart-card__head"><h2>${t('Productos añadidos')} (${cosas.length})</h2>
            <form method="post" action="carrito.html" data-confirm="${t('¿Quitar todos los productos de tu solicitud?')}"><input type="hidden" name="accion" value="clear"><button type="submit" class="btn btn-soft btn-sm">${t('Vaciar')}</button></form></div>
          <div class="table-wrap"><table class="cart-table">
            <thead><tr><th>${t('Producto')}</th><th>${t('Categoría')}</th><th>${t('Cantidad aprox.')}</th><th></th></tr></thead>
            <tbody>${cosas.map(([clave, c]) => `<tr><td><strong>${e(c.producto)}</strong></td><td>${e(c.categoria || '—')}</td>
              <td><form method="post" action="carrito.html" class="cart-qty"><input type="hidden" name="accion" value="update"><input type="hidden" name="key" value="${e(clave)}">
                <input type="text" name="cantidad" value="${e(c.cantidad)}" placeholder="Ej: 5 cajas" aria-label="${t('Cantidad')}"><button type="submit" class="btn btn-soft btn-icon" title="${t('Actualizar cantidad')}">✓</button></form></td>
              <td><form method="post" action="carrito.html"><input type="hidden" name="accion" value="remove"><input type="hidden" name="key" value="${e(clave)}">
                <button type="submit" class="btn btn-danger btn-icon" title="${t('Quitar producto')}" aria-label="${t('Quitar')}">✕</button></form></td></tr>`).join('')}</tbody>
          </table></div>
          <p class="cart-card__hint">${t('¿Falta algo? Sigue añadiendo desde el')} <a href="productos.html">${t('catálogo')}</a>.</p></div>`;
        document.querySelector('.form-extra-producto h3').textContent = t('¿Algún producto más que no esté en el catálogo?');
      }
      rellena(form, repite?.antes ?? { producto_solicitado: q.get('producto') ?? '', categoria: q.get('categoria') ?? '' });
      errores(form, document.querySelector('.section > .container'));
    },
    contacto() {
      const form = document.querySelector('.form-card form');
      rellena(form, repite?.antes);
      errores(form, document.querySelector('.section > .container'));
    },
  };
  const rellena = (form, antes) => { for (const [k, v] of Object.entries(antes || {})) if (v && form.elements[k] && form.elements[k].type !== 'checkbox') form.elements[k].value = v; };
  const errores = (form, donde) => {
    if (!repite?.errores) return;
    for (const [campo, texto] of Object.entries(repite.errores)) {
      const grupo = form.elements[campo]?.closest('.form-group');
      if (grupo) { grupo.classList.add('has-error'); grupo.insertAdjacentHTML('beforeend', `<span class="error-msg">${e(texto)}</span>`); }
    }
    donde.insertAdjacentHTML('afterbegin', `<div class="alert alert-error"><strong>${t('Revisa el formulario:')}</strong><ul>${Object.values(repite.errores).map((x) => `<li>${e(x)}</li>`).join('')}</ul></div>`);
  };

  /* ================= Panel de administración ================= */
  const ESTADOS = ['Pendiente', 'En revisión', 'Preparada', 'Entregada', 'Cancelada'];
  const vacio = (columnas, texto) => `<tr><td colspan="${columnas}" style="text-align:center;color:var(--muted);padding:30px">${texto}</td></tr>`;
  const porFecha = (campo) => (a, b) => b[campo].localeCompare(a[campo]) || b.id - a.id;
  const fila = (titulo, valor) => `<div class="detail-row"><strong>${titulo}</strong><span>${valor}</span></div>`;
  const boton = (destino, campos, clase, texto, confirma = '') => `<form method="post" action="${destino}"${confirma ? ` data-confirm="${e(confirma)}"` : ''} style="display:inline">${
    Object.entries(campos).map(([k, v]) => `<input type="hidden" name="${k}" value="${e(v)}">`).join('')}<button type="submit" class="${clase}">${texto}</button></form>`;
  const ventana = (id, titulo) => `<div class="modal" id="${id}"><div class="modal__card"><div class="modal__head"><h3>${titulo}</h3><button class="modal__close" data-modal-close aria-label="Cerrar">&times;</button></div><div class="modal__body" data-modal-fill></div></div></div>`;

  const administra = {
    dashboard() {
      const u = [...D.solicitudes].sort(porFecha('fecha_solicitud')).slice(0, 6);
      const n = [D.productos.length, D.solicitudes.length, D.solicitudes.filter((s) => s.estado === 'Pendiente').length, D.mensajes.filter((m) => !m.leido).length];
      document.querySelectorAll('.stat-card__value').forEach((c, i) => { c.textContent = n[i]; });
      document.querySelector('table.data tbody').innerHTML = u.map((s) => `<tr><td>${e(s.nombre_cliente)}</td><td>${e(s.producto_solicitado)}</td><td>${e(s.cantidad || '—')}</td>
        <td><span class="estado estado--${slug(s.estado)}">${e(s.estado)}</span></td><td>${fecha(s.fecha_solicitud)}</td><td><a href="solicitudes_admin.html" class="btn btn-soft btn-icon" aria-label="Ver la solicitud de ${e(s.nombre_cliente)}">Ver</a></td></tr>`).join('') || vacio(6, 'Todavía no hay solicitudes.');
    },
    solicitudes_admin() {
      const filtro = ESTADOS.includes(q.get('estado')) ? q.get('estado') : '';
      const lista = D.solicitudes.filter((s) => !filtro || s.estado === filtro).sort(porFecha('fecha_solicitud'));
      contenido(`<div class="panel"><div class="panel__body"><div class="filters" style="justify-content:flex-start;margin:0">
          <a href="solicitudes_admin.html" class="filter-btn ${filtro ? '' : 'is-active'}">Todas</a>
          ${ESTADOS.map((x) => `<a href="solicitudes_admin.html?estado=${encodeURIComponent(x)}" class="filter-btn ${filtro === x ? 'is-active' : ''}">${x}</a>`).join('')}</div></div></div>
        <div class="panel"><div class="panel__head"><h2>Solicitudes recibidas (${lista.length})</h2></div><div class="table-wrap"><table class="data">
          <thead><tr><th>Fecha</th><th>Cliente</th><th>Producto</th><th>Cantidad</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>${lista.map((s) => `<tr><td>${fecha(s.fecha_solicitud)}</td>
            <td><strong>${e(s.nombre_cliente)}</strong><br><small style="color:var(--muted)">${e(s.persona_contacto)}</small></td>
            <td>${e(s.producto_solicitado)}<br><small style="color:var(--muted)">${e(s.categoria)}</small></td><td>${e(s.cantidad || '—')}</td>
            <td><form method="post" action="solicitudes_admin.html"><input type="hidden" name="accion" value="estado"><input type="hidden" name="id" value="${s.id}">
              <select name="estado" class="estado-select estado--${slug(s.estado)}" aria-label="Estado de la solicitud" onchange="this.form.submit()">${ESTADOS.map((x) => `<option ${x === s.estado ? 'selected' : ''}>${x}</option>`).join('')}</select></form></td>
            <td><div class="row-actions"><button class="btn btn-soft btn-icon" data-modal-open="modalDetalle" data-detalle-target="detalle-${s.id}" aria-label="Ver la solicitud de ${e(s.nombre_cliente)}">Ver</button>
              ${boton('solicitudes_admin.html', { accion: 'eliminar', id: s.id }, 'btn btn-danger btn-icon', 'Eliminar', `¿Eliminar la solicitud de «${s.nombre_cliente}»?`)}</div>
              <div id="detalle-${s.id}" hidden>${fila('Cliente', e(s.nombre_cliente))}${fila('Contacto', e(s.persona_contacto))}${fila('Teléfono', e(s.telefono))}${fila('Email', e(s.email))}${fila('Dirección', e(s.direccion || '—'))}
                ${fila('Productos', s.items.map((i) => { const x = [i.cantidad, i.categoria].filter(Boolean).join(' · '); return `• ${e(i.producto)}${x ? ` <small style="color:var(--muted)">(${e(x)})</small>` : ''}<br>`; }).join(''))}
                ${fila('Comentarios', saltos(s.comentarios || '—'))}${fila('Estado', e(s.estado))}${fila('Fecha', fecha(s.fecha_solicitud, true))}</div></td></tr>`).join('')
            || vacio(6, `No hay solicitudes ${filtro ? `con el estado «${filtro}»` : 'todavía'}.`)}</tbody></table></div></div>${ventana('modalDetalle', 'Detalle de la solicitud')}`);
    },
    mensajes_admin() {
      const sinLeer = q.get('ver') === 'no-leidos';
      const lista = D.mensajes.filter((m) => !sinLeer || !m.leido).sort((a, b) => a.leido - b.leido || porFecha('fecha_envio')(a, b));
      contenido(`<div class="panel"><div class="panel__body"><div class="filters" style="justify-content:flex-start;margin:0">
          <a href="mensajes_admin.html" class="filter-btn ${sinLeer ? '' : 'is-active'}">Todos</a><a href="mensajes_admin.html?ver=no-leidos" class="filter-btn ${sinLeer ? 'is-active' : ''}">Sin leer</a></div></div></div>
        <div class="panel"><div class="panel__head"><h2>Mensajes de contacto (${lista.length})</h2></div><div class="table-wrap"><table class="data">
          <thead><tr><th>Fecha</th><th>De</th><th>Mensaje</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>${lista.map((m) => `<tr class="${m.leido ? '' : 'row-unread'}"><td>${fecha(m.fecha_envio, true)}</td>
            <td><strong>${e(m.nombre)}</strong><br><small><a href="mailto:${e(m.email)}">${e(m.email)}</a></small></td>
            <td><span style="color:var(--muted)">${e(m.mensaje.length > 70 ? m.mensaje.slice(0, 69) + '…' : m.mensaje)}</span></td>
            <td><span class="estado estado--${m.leido ? 'entregada">Leído' : 'pendiente">Sin leer'}</span></td>
            <td><div class="row-actions"><button class="btn btn-soft btn-icon" data-modal-open="modalMensaje" data-detalle-target="mensaje-${m.id}" aria-label="Ver el mensaje de ${e(m.nombre)}">Ver</button>
              ${boton('mensajes_admin.html', { accion: 'leido', id: m.id, valor: m.leido ? 0 : 1 }, 'btn btn-soft btn-icon', m.leido ? 'Marcar no leído' : 'Marcar leído')}
              ${boton('mensajes_admin.html', { accion: 'eliminar', id: m.id }, 'btn btn-danger btn-icon', 'Eliminar', `¿Eliminar el mensaje de «${m.nombre}»?`)}</div>
              <div id="mensaje-${m.id}" hidden>${fila('Nombre', e(m.nombre))}${fila('Email', e(m.email))}${fila('Fecha', fecha(m.fecha_envio, true))}${fila('Mensaje', saltos(m.mensaje))}</div></td></tr>`).join('')
            || vacio(5, `No hay mensajes ${sinLeer ? 'sin leer' : 'todavía'}.`)}</tbody></table></div></div>${ventana('modalMensaje', 'Mensaje de contacto')}`);
    },
    productos_admin() {
      const editado = D.productos.find((p) => p.id === +q.get('edit'));
      const conForm = editado || q.has('nuevo');
      const f = editado || { activo: 1 };
      const campo = (nombre, rotulo, ejemplo) => `<div class="form-group"><label>${rotulo}</label><input type="text" name="${nombre}" value="${e(f[nombre])}" placeholder="Ej: ${ejemplo}"></div>`;
      const casilla = (nombre, rotulo) => `<label><input type="checkbox" name="${nombre}" ${f[nombre] ? 'checked' : ''}> ${rotulo}</label>`;
      contenido(`${conForm ? `<div class="panel"><div class="panel__head"><h2>${editado ? '✏️ Editar producto' : '➕ Añadir producto'}</h2><a href="productos_admin.html" class="btn btn-soft btn-sm">Cancelar</a></div>
        <div class="panel__body"><form method="post" action="productos_admin.html" enctype="multipart/form-data" data-validate novalidate>
          <input type="hidden" name="accion" value="guardar"><input type="hidden" name="id" value="${e(f.id)}">
          <div class="admin-form-grid">
            <div class="form-group"><label>Nombre del producto <span class="req">*</span></label><input type="text" name="nombre" required value="${e(f.nombre)}" placeholder="Ej: Galletas con Chips"></div>
            <div class="form-group"><label>Categoría <span class="req">*</span></label><select name="categoria_id" required><option value="">Selecciona una categoría</option>${AHM.categorias.map((c) => `<option value="${c.id}" ${c.id === +f.categoria_id ? 'selected' : ''}>${e(c.nombre)}</option>`).join('')}</select></div>
            <div class="form-group full"><label>Descripción</label><textarea name="descripcion" placeholder="Descripción corta del producto...">${e(f.descripcion)}</textarea></div>
            <div class="form-group"><label>Etiqueta</label><select name="etiqueta"><option value="">Sin etiqueta</option>${['Novedad', 'Más vendido'].map((x) => `<option ${x === f.etiqueta ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
            <div class="form-group"><label>Subir imagen (opcional)</label><input type="file" name="imagen_file" accept="image/*"><span class="form-hint">JPG, PNG, WEBP o GIF (máx. 4 MB). En la demo se queda en tu navegador.</span></div>
            <div class="form-group full"><label>...o ruta de la imagen</label><input type="text" name="imagen_path" value="${e(/^data:/.test(f.imagen) ? '' : f.imagen)}" placeholder="assets/img/productos/galletas/galletas-con-chips.webp">
              <span class="form-hint">Ruta relativa desde la carpeta del proyecto. Si subes un archivo arriba, este campo se ignora.</span>
              ${f.imagen ? `<img src="${e(foto(f))}" alt="Imagen actual" class="thumb" style="margin-top:8px;width:90px;height:90px">` : ''}</div>
            <div class="form-group full"><label>Opciones</label><div class="checkbox-row">${casilla('sin_azucar', 'Sin azúcar')}${casilla('sin_gluten', 'Sin gluten')}${casilla('destacado', 'Destacado')}${casilla('activo', 'Visible en la web')}</div></div>
          </div>
          <h3 style="margin:28px 0 6px;font-size:16px;color:var(--chocolate-800)">Ficha e información nutricional <span style="font-weight:400;color:var(--muted);font-size:13px">(opcional · se muestra en «Ver detalles»)</span></h3>
          <div class="admin-form-grid">${NUTRI.map((x) => campo(...x)).join('')}
            <div class="form-group full"><label>Ingredientes</label><textarea name="ingredientes" placeholder="Lista de ingredientes...">${e(f.ingredientes)}</textarea></div></div>
          <div style="margin-top:22px"><button type="submit" class="btn btn-primary">${editado ? 'Guardar cambios' : 'Añadir producto'}</button></div>
        </form></div></div>` : ''}
        <div class="panel"><div class="panel__head"><h2>Catálogo de productos (${D.productos.length})</h2>${conForm ? '' : '<a href="productos_admin.html?nuevo=1" class="btn btn-primary btn-sm">➕ Añadir producto</a>'}</div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Imagen</th><th>Nombre</th><th>Categoría</th><th>Etiquetas</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>${[...D.productos].sort((a, b) => b.id - a.id).map((p) => `<tr><td><img src="${e(foto(p))}" alt="${e(p.nombre)}" class="thumb" loading="lazy"></td><td><strong>${e(p.nombre)}</strong></td><td>${e(categoria(p.categoria_id) || '—')}</td>
            <td>${sellos(p).replace(/<\/span></g, '</span> <')}</td><td><span class="estado estado--${p.activo ? 'entregada">Visible' : 'cancelada">Oculto'}</span></td>
            <td><div class="row-actions"><a href="productos_admin.html?edit=${p.id}" class="btn btn-soft btn-icon">Editar</a>
              ${boton('productos_admin.html', { accion: 'eliminar', id: p.id }, 'btn btn-danger btn-icon', 'Eliminar', `¿Seguro que quieres eliminar «${p.nombre}»?`)}</div></td></tr>`).join('') || vacio(6, 'No hay productos.')}</tbody></table></div></div>`);
    },
    login() {
      const f = document.querySelector('form');
      f.elements.usuario.value = f.elements.password.value = 'demo';
      f.insertAdjacentHTML('beforebegin', '<div class="alert alert-info">En la demo ya están puestos: pulsa «Entrar».</div>');
    },
  };
  const NUTRI = [['formato', 'Formato', 'Alveolo de 430 g'], ['peso', 'Peso', '430 g'], ['kcal', 'Valor energético', '382 kcal / 1604 kJ'], ['grasas', 'Grasas', '16g'], ['grasas_saturadas', 'De las cuales saturadas', '4,2g'],
    ['hidratos', 'Hidratos de carbono', '54g'], ['azucares', 'De los cuales azúcares', '30g'], ['proteinas', 'Proteínas', '5,2g'], ['fibra', 'Fibra', '2,2g'], ['sal', 'Sal', '1,2g']];
  const contenido = (html) => { document.querySelector('.admin-content').innerHTML = html; };

  /* ================= Qué hace cada formulario ================= */
  const correcto = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
  const aqui = pagina + '.html' + location.search;
  /* La foto que se suba se reduce antes de guardarla, para que quepa */
  const reduce = async (fichero) => {
    const bits = await createImageBitmap(fichero);
    const k = Math.min(1, 480 / Math.max(bits.width, bits.height));
    const lienzo = Object.assign(document.createElement('canvas'), { width: bits.width * k, height: bits.height * k });
    lienzo.getContext('2d').drawImage(bits, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL('image/webp', 0.8);
  };

  Demo.formularios({
    carrito({ texto }) {
      const clave = texto('key');
      if (texto('accion') === 'add') {
        const id = texto('id');
        D.carrito['p' + id] = { id: +id, producto: texto('producto'), categoria: texto('categoria'), cantidad: '' };
        D.guarda();
        return { ir: aqui, aviso: ['success', `«${texto('producto')}» se añadió a tu solicitud.`] };
      }
      let aviso;
      if (texto('accion') === 'update' && D.carrito[clave]) D.carrito[clave].cantidad = texto('cantidad');
      if (texto('accion') === 'remove') { delete D.carrito[clave]; aviso = ['success', 'Producto quitado de tu solicitud.']; }
      if (texto('accion') === 'clear') { D.carrito = {}; aviso = ['success', 'Tu solicitud se ha vaciado.']; }
      D.guarda();
      return { ir: 'solicitud.html', aviso };
    },
    solicitud({ campos, texto }) {
      const antes = Object.fromEntries([...campos].filter(([k]) => k !== 'website'));
      const items = Object.values(D.carrito).map(({ producto, categoria: c, cantidad }) => ({ producto, categoria: c, cantidad }));
      if (texto('producto_solicitado')) items.push({ producto: texto('producto_solicitado'), categoria: texto('categoria'), cantidad: texto('cantidad') });
      if (!items.length) return { repite: { antes, errores: { producto_solicitado: 'Añade al menos un producto (desde el catálogo o escríbelo aquí).' } } };
      if (!correcto(texto('email'))) return { repite: { antes, errores: { email: 'El correo electrónico no es válido.' } } };
      D.solicitudes.push({
        id: siguiente(D.solicitudes), nombre_cliente: texto('nombre_cliente'), persona_contacto: texto('persona_contacto'), telefono: texto('telefono'), email: texto('email'), direccion: texto('direccion'),
        producto_solicitado: items[0].producto + (items.length > 1 ? ` (+${items.length - 1} más)` : ''), categoria: items[0].categoria, cantidad: items.length === 1 ? items[0].cantidad : '',
        comentarios: texto('comentarios'), estado: 'Pendiente', fecha_solicitud: ahora(), items,
      });
      D.carrito = {};
      D.guarda();
      return { ir: 'solicitud.html', aviso: ['success', '¡Solicitud enviada correctamente! Te hemos enviado un correo de confirmación y te contactaremos lo antes posible.', 'solicitud'] };
    },
    contacto({ campos, texto }) {
      if (!correcto(texto('email'))) return { repite: { antes: Object.fromEntries(campos), errores: { email: 'El correo electrónico no es válido.' } } };
      D.mensajes.push({ id: siguiente(D.mensajes), nombre: texto('nombre'), email: texto('email'), mensaje: texto('mensaje'), leido: 0, fecha_envio: ahora() });
      D.guarda();
      return { ir: 'contacto.html', aviso: ['success', '¡Gracias por tu mensaje! Te responderemos lo antes posible.', 'mensaje'] };
    },
    login() { D.sesion = true; D.guarda(); return { ir: recoge('destino') || 'dashboard.html' }; },
    solicitudes_admin({ texto }) {
      const s = D.solicitudes.find((x) => x.id === +texto('id'));
      let aviso;
      if (texto('accion') === 'estado' && s) { s.estado = texto('estado'); aviso = ['success', `Estado actualizado a «${s.estado}».`]; }
      if (texto('accion') === 'eliminar') { D.solicitudes = D.solicitudes.filter((x) => x !== s); aviso = ['success', 'Solicitud eliminada.']; }
      D.guarda();
      return { ir: 'solicitudes_admin.html', aviso };
    },
    mensajes_admin({ texto }) {
      const m = D.mensajes.find((x) => x.id === +texto('id'));
      let aviso;
      if (texto('accion') === 'leido' && m) { m.leido = +texto('valor'); aviso = ['success', m.leido ? 'Mensaje marcado como leído.' : 'Mensaje marcado como no leído.']; }
      if (texto('accion') === 'eliminar') { D.mensajes = D.mensajes.filter((x) => x !== m); aviso = ['success', 'Mensaje eliminado.']; }
      D.guarda();
      return { ir: 'mensajes_admin.html', aviso };
    },
    async productos_admin({ campos, texto }) {
      D.tocado = true;
      if (texto('accion') === 'eliminar') {
        D.productos = D.productos.filter((p) => p.id !== +texto('id'));
        D.guarda();
        return { ir: 'productos_admin.html', aviso: ['success', 'Producto eliminado correctamente.'] };
      }
      const id = +texto('id');
      const p = D.productos.find((x) => x.id === id) || { id: siguiente(D.productos) };
      const fichero = campos.get('imagen_file');
      let imagen = texto('imagen_path') || p.imagen || '';
      if (fichero?.size) {
        try { imagen = await reduce(fichero); } catch { return { ir: id ? `productos_admin.html?edit=${id}` : 'productos_admin.html?nuevo=1', aviso: ['error', 'La imagen debe ser JPG, PNG, WEBP o GIF de menos de 4 MB.'] }; }
      }
      Object.assign(p, { nombre: texto('nombre'), categoria_id: +texto('categoria_id'), descripcion: texto('descripcion'), etiqueta: texto('etiqueta'), imagen, ingredientes: texto('ingredientes') });
      for (const k of ['sin_azucar', 'sin_gluten', 'destacado', 'activo']) p[k] = campos.has(k) ? 1 : 0;
      for (const [k] of NUTRI) p[k] = texto(k);
      if (!id) D.productos.push(p);
      D.guarda();
      return { ir: 'productos_admin.html', aviso: ['success', id ? 'Producto actualizado correctamente.' : 'Producto añadido correctamente.'] };
    },
  });

  /* ================= Al cargar la página ================= */
  if (panel) {
    if (pagina !== 'login' && !D.sesion) Demo.deja('destino', pagina + '.html' + location.search); // tras entrar, a la página que se pedía
    if (pagina === 'login' ? D.sesion : !D.sesion) { location.replace(D.sesion ? 'dashboard.html' : 'login.html'); return; }
    if (pagina !== 'login') {
      document.querySelector('a[href="logout.html"]').addEventListener('click', (ev) => { ev.preventDefault(); D.sesion = false; D.guarda(); Demo.deja('aviso', ['success', 'Has cerrado la sesión correctamente.']); location.href = 'login.html'; });
      const avisos = { solicitudes_admin: D.solicitudes.filter((s) => s.estado === 'Pendiente').length, mensajes_admin: D.mensajes.filter((m) => !m.leido).length };
      for (const [destino, n] of Object.entries(avisos)) {
        const a = document.querySelector(`.admin-nav a[href="${destino}.html"]`);
        a.querySelector('.nav-badge')?.remove();
        if (n) a.insertAdjacentHTML('beforeend', `<span class="nav-badge">${n}</span>`);
      }
    }
    administra[pagina]?.();
  } else {
    web[pagina]?.();
    const n = Object.keys(D.carrito).length;
    if (n) document.querySelector('.navbar__links a[href="solicitud.html"]').insertAdjacentHTML('beforeend', ` <span class="cart-badge">${n}</span>`);
    document.querySelectorAll('.lang-switch a').forEach((a) => { a.href += location.search; });
  }
  const aviso = recoge('aviso');
  if (aviso) {
    const html = `<div class="alert alert-${aviso[0]}" role="alert">${e(aviso[1])}</div>`;
    if (pagina === 'login') document.querySelector('form').previousElementSibling.insertAdjacentHTML('beforebegin', html);
    else if (panel) document.querySelector('.admin-content').insertAdjacentHTML('afterbegin', html);
    else document.querySelector('main').insertAdjacentHTML('afterbegin', `<div class="container">${html}</div>`);
    if (aviso[2]) nota(`Aquí no sale ningún correo, pero ${aviso[2] === 'solicitud' ? 'la solicitud' : 'el mensaje'} ya está en el panel.`, ['Verlo en el panel', `${raiz}admin/${aviso[2] === 'solicitud' ? 'solicitudes' : 'mensajes'}_admin.html`]);
  }
})();
