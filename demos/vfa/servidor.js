/* Demo de Visión de Fe Albacete: lo que en el proyecto hacen los .php (eventos, ministerios,
   formularios y panel de administración) contado aquí en JavaScript. */
(() => {
  'use strict';
  const { e, ahora, fecha, siguiente, recoge, nota } = Demo;
  const { pagina, raiz } = document.body.dataset;
  const panel = raiz !== '';
  const q = new URLSearchParams(location.search);
  const repite = recoge('repite');

  /* ---- Las fechas de ejemplo se cuentan desde hoy, para que los próximos eventos lo sean siempre ---- */
  const desdeHoy = (dias, semana) => {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    while (semana !== undefined && d.getDay() !== semana) d.setDate(d.getDate() + 1);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  };
  const D = Demo.abre({
    ministerios: VFA.ministerios,
    eventos: VFA.eventos.map((x) => ({ ...x, fecha: desdeHoy(...x.fecha) })),
    mensajes: VFA.mensajes.map((x) => ({ ...x, fecha_mensaje: `${desdeHoy(x.fecha_mensaje[0])} ${x.fecha_mensaje[1]}:00` })),
    solicitudes: VFA.solicitudes.map((x) => ({ ...x, fecha_solicitud: `${desdeHoy(x.fecha_solicitud[0])} ${x.fecha_solicitud[1]}:00` })),
    sesion: false,
  });
  Demo.tira('Visión de Fe', raiz, {
    enlaces: panel ? { 'Ver la web': 'index.html' } : { Panel: 'admin/login.html' },
    css: '.site-header, .admin-sidebar { top: 42px !important; }',
  });

  const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const saltos = (s) => e(s).replace(/\n/g, '<br>');
  const icono = (n) => `<i class="fa-solid ${n}"></i>`;
  const ESTADOS = { proximamente: 'Próximamente', confirmado: 'Confirmado', finalizado: 'Finalizado', cancelado: 'Cancelado' };

  /* ================= Web pública ================= */
  const tarjetaEvento = (ev, i, corta) => `
    <article class="card reveal d${(i % 3) + 1}">
      <div class="card-media"><span class="badge badge-${e(ev.estado)}">${e(mayuscula(ev.estado))}</span>${ev.imagen ? `<img src="${raiz + e(ev.imagen)}" alt="${e(ev.titulo)}">` : ''}<i class="fa-solid fa-calendar-star ph-icon"></i></div>
      <div class="card-body">
        <h3>${e(ev.titulo)}</h3>
        <div class="meta">${ev.fecha ? `<span>${icono('fa-calendar-day')} ${fecha(ev.fecha)}</span>` : ''}${ev.hora ? `<span>${icono('fa-clock')} ${ev.hora}h</span>` : ''}${ev.lugar ? `<span>${icono('fa-location-dot')} ${e(ev.lugar)}</span>` : ''}</div>
        <p class="desc">${e(corta && ev.descripcion.length > 110 ? ev.descripcion.slice(0, 109) + '…' : ev.descripcion)}</p>
        <div class="card-foot">${corta ? '<a href="eventos.html" class="btn btn-outline-dark btn-sm">Más información<span class="solo-lector"> sobre ' + e(ev.titulo) + '</span></a>'
          : `<a href="#solicitar" class="btn btn-outline-dark btn-sm" data-evento="${e(ev.titulo)}">${icono('fa-circle-info')} Solicitar información</a>`}</div>
      </div>
    </article>`;
  const porFecha = (a, b) => (a.fecha || '').localeCompare(b.fecha || '');
  const rejilla = (tarjetas, vacio) => (tarjetas.length ? `<div class="grid grid-3">${tarjetas.join('')}</div>` : `<p class="text-center" style="color:var(--texto-claro);">${vacio}</p>`);

  /* La respuesta de los dos formularios: enviado, o la lista de cosas que revisar */
  const respuesta = (form, exito) => {
    if (!repite) return;
    for (const [k, v] of Object.entries(repite.antes || {})) if (form.elements[k]) form.elements[k].value = v;
    form.insertAdjacentHTML('beforebegin', repite.errores
      ? `<div class="alert alert-error">${icono('fa-triangle-exclamation')}<div><strong>Revisa estos puntos:</strong><ul>${repite.errores.map((x) => `<li>${e(x)}</li>`).join('')}</ul></div></div>`
      : `<div class="alert alert-success">${icono('fa-circle-check')}<div>${exito}</div></div>`);
    form.previousElementSibling.scrollIntoView({ block: 'center' });
    if (!repite.errores) nota('Aquí no sale ningún correo, pero ya está guardado en el panel.', ['Verlo en el panel', `admin/mensajes_admin.html?tab=${pagina === 'eventos' ? 'solicitudes' : 'mensajes'}`]);
  };

  const web = {
    index() {
      const lista = D.eventos.filter((x) => x.activo && ['proximamente', 'confirmado'].includes(x.estado)).sort(porFecha).slice(0, 3);
      const caja = [...document.querySelectorAll('.section-head h2')].find((h) => h.textContent === 'Próximos eventos').closest('section').querySelector('.container:not(.section-head)');
      caja.firstElementChild.outerHTML = rejilla(lista.map((x, i) => tarjetaEvento(x, i, true)), 'Pronto anunciaremos nuevos eventos. ¡Mantente atento!');
    },
    eventos() {
      const orden = ['confirmado', 'proximamente', 'finalizado', 'cancelado'];
      const lista = D.eventos.filter((x) => x.activo).sort((a, b) => orden.indexOf(a.estado) - orden.indexOf(b.estado) || porFecha(a, b));
      document.querySelector('.section.bg-gris > .container:not(.section-head)').innerHTML = rejilla(lista.map((x, i) => tarjetaEvento(x, i, false)), 'Pronto publicaremos nuevos eventos. ¡Vuelve pronto!');
      const sel = document.getElementById('selectEvento');
      sel.querySelectorAll('option:not([value=""]):not([value="Otro"])').forEach((o) => o.remove());
      sel.querySelector('[value="Otro"]').insertAdjacentHTML('beforebegin', lista.map((x) => `<option value="${e(x.titulo)}">${e(x.titulo)}</option>`).join(''));
      respuesta(document.querySelector('form.form-card'), '<strong>¡Solicitud enviada!</strong> Gracias por tu interés. Nos pondremos en contacto contigo muy pronto.');
    },
    ministerios() {
      document.querySelector('.section.bg-gris > .grid').innerHTML = D.ministerios.filter((x) => x.activo).map((m, i) => `
        <article class="card reveal d${(i % 3) + 1}">
          <div class="card-media">${m.imagen ? `<img src="${e(m.imagen)}" alt="Ministerio de ${e(m.nombre)}">` : ''}<i class="fa-solid fa-people-group ph-icon"></i></div>
          <div class="card-body">
            <h3>${e(m.nombre)}</h3>
            <div class="meta">${m.responsable ? `<span>${icono('fa-user')} ${e(m.responsable)}</span>` : ''}${m.horario ? `<span>${icono('fa-clock')} ${e(m.horario)}</span>` : ''}</div>
            <p class="desc">${e(m.descripcion)}</p>
            <div class="card-foot"><a href="contacto.html?asunto=${encodeURIComponent('Quiero participar en: ' + m.nombre)}" class="btn btn-primary btn-sm">${icono('fa-hand-point-up')} Quiero participar</a></div>
          </div>
        </article>`).join('');
    },
    contacto() {
      const form = document.querySelector('form.form-card');
      form.elements.asunto.value = q.get('asunto') ?? '';
      respuesta(form, '<strong>¡Mensaje enviado!</strong> Gracias por escribirnos. Te responderemos lo antes posible.');
    },
  };

  /* ================= Panel de administración ================= */
  const pinta = (html, titulo) => {
    const barra = document.querySelector('.admin-topbar');
    if (titulo) { barra.querySelector('h1').textContent = titulo; document.title = `${titulo} · Panel VFA`; }
    while (barra.nextSibling) barra.nextSibling.remove();
    barra.insertAdjacentHTML('afterend', html);
  };
  const avisa = (textos) => (q.has('ok') ? `<div class="alert alert-success">${icono('fa-circle-check')}<div>${textos[q.get('ok')] ?? textos[1]}</div></div>` : '');
  const pastilla = (color, texto) => `<span class="estado-pill" style="background:${color};">${texto}</span>`;
  const vacia = (columnas, texto) => `<tr><td colspan="${columnas}" style="text-align:center;color:var(--gris);">${texto}</td></tr>`;
  const tabla = (columnas, filas, vacio) => `<div class="tabla-wrap"><table class="tabla"><thead><tr>${columnas.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('') || vacia(columnas.length, vacio)}</tbody></table></div>`;
  const accion = (clase, titulo, destino, dibujo) => `<a class="btn-icon ${clase}" title="${titulo}" href="${e(destino)}">${icono(dibujo)}</a>`;
  const campo = (nombre, rotulo, valor, { tipo = 'text', ejemplo = '', obligatorio = false, pista = '' } = {}) => `<div class="form-group"><label>${rotulo}${obligatorio ? ' <span class="req">*</span>' : ''}</label>
    <input type="${tipo}" name="${nombre}" class="form-control" value="${e(valor)}"${ejemplo ? ` placeholder="${ejemplo}"` : ''}${obligatorio ? ' required' : ''}>${pista ? `<small style="color:var(--gris);margin-top:6px;">${pista}</small>` : ''}</div>`;
  const ficha = (cosa, genero, x, campos, lista) => `<div class="panel">
    <div class="panel-head"><h2>${x.id ? 'Editar' : genero} ${cosa}</h2><a href="${lista}" class="btn btn-outline-dark btn-sm">${icono('fa-arrow-left')} Volver</a></div>
    <form method="post" action="${lista}"><input type="hidden" name="op" value="guardar"><input type="hidden" name="id" value="${x.id || 0}">
      <div class="admin-form-grid">${campos}
        <div class="form-group full"><label>Descripción</label><textarea name="descripcion" class="form-control">${e(x.descripcion)}</textarea></div>
        <div class="form-group full"><label style="display:flex;align-items:center;gap:10px;cursor:pointer;"><input type="checkbox" name="activo" value="1" ${x.activo ? 'checked' : ''}> Mostrar este ${cosa} en la web (activo)</label></div></div>
      <button type="submit" class="btn btn-primary">${icono('fa-floppy-disk')} Guardar ${cosa}</button></form></div>`;
  const opciones = (elegido) => Object.entries(ESTADOS).map(([v, t]) => `<option value="${v}" ${v === elegido ? 'selected' : ''}>${t}</option>`).join('');

  const administra = {
    dashboard() {
      const n = [D.ministerios.length, D.eventos.length, D.mensajes.filter((m) => m.estado === 'nuevo').length, D.solicitudes.filter((s) => s.estado === 'nueva').length];
      document.querySelectorAll('.stat-card .num').forEach((c, i) => { c.textContent = n[i]; });
      document.querySelector('.tabla tbody').innerHTML = recientes(D.mensajes, 'fecha_mensaje').slice(0, 5)
        .map((m) => `<tr><td>${e(m.nombre)}</td><td>${e(m.asunto || '—')}</td><td>${fecha(m.fecha_mensaje, true)}</td></tr>`).join('') || vacia(3, 'Aún no hay mensajes.');
    },
    ministerios_admin() {
      const x = q.get('accion') === 'nuevo' ? { activo: 1 } : q.get('accion') === 'editar' && D.ministerios.find((m) => m.id === +q.get('id'));
      if (x) {
        return pinta(ficha('ministerio', 'Nuevo', x, campo('nombre', 'Nombre', x.nombre, { obligatorio: true }) + campo('responsable', 'Responsable / Coordinador', x.responsable)
          + campo('horario', 'Horario', x.horario, { ejemplo: 'Ej.: Viernes 19:30h' }) + campo('imagen', 'Ruta de la imagen', x.imagen, { ejemplo: 'assets/img/ministerios/jovenes/jovenes-vfa.jpg', pista: 'Sube la foto a su carpeta y escribe aquí su ruta.' }), 'ministerios_admin.html'), 'Ministerios · Formulario');
      }
      pinta(avisa({ 1: 'Ministerio guardado correctamente.', 2: 'Ministerio eliminado correctamente.' }) + `<div class="panel">
        <div class="panel-head"><h2>Ministerios</h2><a href="ministerios_admin.html?accion=nuevo" class="btn btn-primary btn-sm">${icono('fa-plus')} Nuevo ministerio</a></div>
        ${tabla(['Nombre', 'Responsable', 'Horario', 'Estado', 'Acciones'], D.ministerios.map((m) => `<tr><td><strong>${e(m.nombre)}</strong></td><td>${e(m.responsable || '—')}</td><td>${e(m.horario || '—')}</td>
          <td>${m.activo ? pastilla('#2e7d54', 'Activo') : pastilla('#6b7280', 'Oculto')}</td><td><div class="acciones">${accion('btn-edit', 'Editar', `ministerios_admin.html?accion=editar&id=${m.id}`, 'fa-pen')}
          ${accion('btn-del confirmar', 'Eliminar', `ministerios_admin.html?accion=eliminar&id=${m.id}`, 'fa-trash')}</div></td></tr>`), 'No hay ministerios. ¡Crea el primero!')}</div>`);
    },
    eventos_admin() {
      const x = q.get('accion') === 'nuevo' ? { activo: 1, estado: 'proximamente' } : q.get('accion') === 'editar' && D.eventos.find((m) => m.id === +q.get('id'));
      if (x) {
        return pinta(ficha('evento', 'Nuevo', x, campo('titulo', 'Título', x.titulo, { obligatorio: true }) + campo('lugar', 'Lugar', x.lugar, { ejemplo: 'Visión de Fe Albacete' })
          + campo('fecha', 'Fecha', x.fecha, { tipo: 'date' }) + campo('hora', 'Hora', x.hora, { tipo: 'time' })
          + `<div class="form-group"><label>Estado</label><select name="estado" class="form-control">${opciones(x.estado)}</select></div>`
          + campo('imagen', 'Ruta de la imagen', x.imagen, { ejemplo: 'assets/img/eventos/imagenes-eventos/evento-especial.jpg' }), 'eventos_admin.html'), 'Eventos · Formulario');
      }
      pinta(avisa({ 1: 'Evento guardado correctamente.', 2: 'Evento eliminado correctamente.', 3: 'Estado del evento actualizado.' }) + `<div class="panel">
        <div class="panel-head"><h2>Eventos</h2><a href="eventos_admin.html?accion=nuevo" class="btn btn-primary btn-sm">${icono('fa-plus')} Nuevo evento</a></div>
        ${tabla(['Título', 'Fecha', 'Lugar', 'Estado (cambio rápido)', 'Web', 'Acciones'], [...D.eventos].sort((a, b) => porFecha(b, a) || b.id - a.id).map((v) => `<tr><td><strong>${e(v.titulo)}</strong></td>
          <td>${v.fecha ? fecha(v.fecha) : '—'}${v.hora ? ` · ${v.hora}h` : ''}</td><td>${e(v.lugar || '—')}</td>
          <td><form method="post" action="eventos_admin.html" style="margin:0;"><input type="hidden" name="op" value="estado"><input type="hidden" name="id" value="${v.id}">
            <select name="estado" class="form-control" style="padding:7px 10px;" aria-label="Estado del evento" onchange="this.form.submit()">${opciones(v.estado)}</select></form></td>
          <td>${v.activo ? pastilla('#2e7d54', 'Visible') : pastilla('#6b7280', 'Oculto')}</td><td><div class="acciones">${accion('btn-edit', 'Editar', `eventos_admin.html?accion=editar&id=${v.id}`, 'fa-pen')}
          ${accion('btn-del confirmar', 'Eliminar', `eventos_admin.html?accion=eliminar&id=${v.id}`, 'fa-trash')}</div></td></tr>`), 'No hay eventos. ¡Crea el primero!')}</div>`);
    },
    mensajes_admin() {
      const tab = q.get('tab') === 'solicitudes' ? 'solicitudes' : 'mensajes';
      const colores = { nuevo: '#b3492f', leido: '#6b7280', respondido: '#2e7d54', nueva: '#b3492f', atendida: '#2e7d54' };
      const contacto = (m) => `<td style="font-size:.85rem;">${m.email ? `<div>${icono('fa-envelope')} <a href="mailto:${e(m.email)}">${e(m.email)}</a></div>` : ''}${m.telefono ? `<div>${icono('fa-phone')} ${e(m.telefono)}</div>` : ''}</td>`;
      const detalle = (t) => `<details><summary style="cursor:pointer;color:var(--azul-3);">Ver mensaje</summary><p style="margin-top:8px;">${saltos(t)}</p></details>`;
      const estado = (m) => `<td>${pastilla(colores[m.estado], mayuscula(m.estado))}</td>`;
      const ir = (que, id) => `mensajes_admin.html?accion=${que}&id=${id}&tab=${tab}`;
      const pestana = (t, dibujo, rotulo) => `<a href="mensajes_admin.html?tab=${t}" class="btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline-dark'}">${icono(dibujo)} ${rotulo} (${D[t].length})</a>`;
      pinta(avisa({ 1: 'Cambios guardados correctamente.' }) + `<div class="panel-head" style="background:#fff;border-radius:var(--radio);padding:8px;box-shadow:var(--sombra);display:flex;gap:8px;margin-bottom:24px;">
          ${pestana('mensajes', 'fa-envelope', 'Mensajes de contacto')}${pestana('solicitudes', 'fa-bell', 'Solicitudes de eventos')}</div><div class="panel">` + (tab === 'solicitudes'
        ? `<div class="panel-head"><h2>Solicitudes de información de eventos</h2></div>${tabla(['Fecha', 'Nombre', 'Contacto', 'Evento', 'Mensaje', 'Estado', 'Acciones'], recientes(D.solicitudes, 'fecha_solicitud').map((s) => `<tr><td>${fecha(s.fecha_solicitud, true)}</td>
            <td><strong>${e(s.nombre)}</strong></td>${contacto(s)}<td>${e(s.evento_interes || '—')}</td><td style="max-width:260px;">${s.mensaje ? detalle(s.mensaje) : '—'}</td>${estado(s)}
            <td><div class="acciones">${s.estado === 'nueva' ? accion('btn-view', 'Marcar atendida', ir('atender', s.id), 'fa-check') : ''}${accion('btn-del confirmar', 'Eliminar', ir('del_solicitud', s.id), 'fa-trash')}</div></td></tr>`), 'Aún no hay solicitudes.')}`
        : `<div class="panel-head"><h2>Mensajes del formulario de contacto</h2></div>${tabla(['Fecha', 'Nombre', 'Contacto', 'Asunto / Mensaje', 'Estado', 'Acciones'], recientes(D.mensajes, 'fecha_mensaje').map((m) => `<tr><td>${fecha(m.fecha_mensaje, true)}</td>
            <td><strong>${e(m.nombre)}</strong></td>${contacto(m)}<td style="max-width:300px;"><strong>${e(m.asunto || '(Sin asunto)')}</strong>${detalle(m.mensaje)}</td>${estado(m)}
            <td><div class="acciones">${m.estado === 'nuevo' ? accion('btn-edit', 'Marcar leído', ir('leer', m.id), 'fa-envelope-open') : ''}${m.estado !== 'respondido' ? accion('btn-view', 'Marcar respondido', ir('responder', m.id), 'fa-reply') : ''}
            ${accion('btn-del confirmar', 'Eliminar', ir('del_mensaje', m.id), 'fa-trash')}</div></td></tr>`), 'Aún no hay mensajes.')}`) + '</div>');
    },
    login() {
      const f = document.querySelector('form');
      f.elements.usuario.value = f.elements.password.value = 'demo';
      f.insertAdjacentHTML('beforebegin', `<div class="alert alert-success">${icono('fa-circle-info')}<div>En la demo ya están puestos: pulsa «Entrar».</div></div>`);
    },
  };
  const recientes = (lista, campoFecha) => [...lista].sort((a, b) => b[campoFecha].localeCompare(a[campoFecha]) || b.id - a.id);

  /* Lo que en el panel se hace con un enlace: ?accion=eliminar&id=3 */
  const enlaces = () => {
    const id = +q.get('id'), que = q.get('accion');
    if (!id || !que) return '';
    const quita = (tabla) => { D[tabla] = D[tabla].filter((x) => x.id !== id); };
    const marca = (tabla, estado) => { const x = D[tabla].find((y) => y.id === id); if (x) x.estado = estado; };
    if (que === 'eliminar') { quita(pagina === 'eventos_admin' ? 'eventos' : 'ministerios'); return `${pagina}.html?ok=2`; }
    const hechos = { leer: () => marca('mensajes', 'leido'), responder: () => marca('mensajes', 'respondido'), del_mensaje: () => quita('mensajes'), atender: () => marca('solicitudes', 'atendida'), del_solicitud: () => quita('solicitudes') };
    if (pagina !== 'mensajes_admin' || !hechos[que]) return '';
    hechos[que]();
    return `mensajes_admin.html?tab=${q.get('tab') ?? 'mensajes'}&ok=1`;
  };

  /* ================= Qué hace cada formulario ================= */
  const correcto = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);
  const guardaFila = (tabla, campos, texto, nombres) => {
    const x = D[tabla].find((y) => y.id === +texto('id')) || { id: siguiente(D[tabla]) };
    for (const n of nombres) x[n] = texto(n);
    x.activo = campos.has('activo') ? 1 : 0;
    if (!D[tabla].includes(x)) D[tabla].push(x);
    D.guarda();
  };
  Demo.formularios({
    contacto({ campos, texto }) {
      const errores = [!texto('nombre') && 'El nombre es obligatorio.', !correcto(texto('email')) && 'El correo electrónico no es válido.', !texto('mensaje') && 'Escribe tu mensaje.'].filter(Boolean);
      if (errores.length) return { repite: { errores, antes: Object.fromEntries(campos) } };
      D.mensajes.push({ id: siguiente(D.mensajes), nombre: texto('nombre'), telefono: texto('telefono'), email: texto('email'), asunto: texto('asunto'), mensaje: texto('mensaje'), estado: 'nuevo', fecha_mensaje: ahora() });
      D.guarda();
      return { repite: { enviado: true }, ir: 'contacto.html' };
    },
    eventos({ campos, texto }) {
      const errores = [!texto('nombre') && 'El nombre es obligatorio.', !texto('email') && !texto('telefono') && 'Indica al menos un email o un teléfono de contacto.', texto('email') && !correcto(texto('email')) && 'El correo electrónico no es válido.'].filter(Boolean);
      if (errores.length) return { repite: { errores, antes: Object.fromEntries(campos) }, ir: 'eventos.html' };
      D.solicitudes.push({ id: siguiente(D.solicitudes), nombre: texto('nombre'), telefono: texto('telefono'), email: texto('email'), evento_interes: texto('evento_interes'), mensaje: texto('mensaje'), estado: 'nueva', fecha_solicitud: ahora() });
      D.guarda();
      return { repite: { enviado: true }, ir: 'eventos.html' };
    },
    login() { D.sesion = true; D.guarda(); return { ir: recoge('destino') || 'dashboard.html' }; },
    ministerios_admin({ campos, texto }) {
      guardaFila('ministerios', campos, texto, ['nombre', 'descripcion', 'imagen', 'responsable', 'horario']);
      return { ir: 'ministerios_admin.html?ok=1' };
    },
    eventos_admin({ campos, texto }) {
      if (texto('op') === 'estado') {
        D.eventos.find((x) => x.id === +texto('id')).estado = texto('estado');
        D.guarda();
        return { ir: 'eventos_admin.html?ok=3' };
      }
      guardaFila('eventos', campos, texto, ['titulo', 'descripcion', 'imagen', 'fecha', 'hora', 'lugar', 'estado']);
      return { ir: 'eventos_admin.html?ok=1' };
    },
  });

  /* ================= Al cargar la página ================= */
  if (!panel) return web[pagina]?.();
  if (pagina !== 'login' && !D.sesion) Demo.deja('destino', pagina + '.html' + location.search); // tras entrar, a la página que se pedía
  if (pagina === 'login' ? D.sesion : !D.sesion) return location.replace(D.sesion ? 'dashboard.html' : 'login.html');
  document.querySelector('a[href="logout.html"]')?.addEventListener('click', (ev) => { ev.preventDefault(); D.sesion = false; D.guarda(); location.href = 'login.html'; });
  const siguientePagina = enlaces();
  if (siguientePagina) { D.guarda(); return location.replace(siguientePagina); }
  administra[pagina]?.();
})();
