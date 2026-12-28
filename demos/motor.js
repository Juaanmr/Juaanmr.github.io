/* Motor de las demos.
   GitHub Pages solo sirve ficheros: aquí no hay PHP ni MySQL. Este script hace de
   servidor dentro del navegador: recoge los formularios, guarda los datos en
   localStorage y redirige igual que lo haría la web de verdad.
   Nada de lo que se escriba en una demo sale del navegador de quien la prueba. */
window.Demo = (() => {
  'use strict';

  const dentro = window.self !== window.top; // abierta en la consola del portfolio
  const sitio = location.pathname.split('/demos/')[1]?.split('/')[0] || 'demo'; // ahm, vfa, pixelea…
  const memoria = {};
  const lee = (caja, clave) => {
    try { return JSON.parse(window[caja].getItem(clave)); } catch { return memoria[clave] ?? null; }
  };
  const guarda = (caja, clave, valor) => {
    memoria[clave] = valor;
    try {
      if (valor === null) window[caja].removeItem(clave);
      else window[caja].setItem(clave, JSON.stringify(valor));
      return true;
    } catch { return false; }
  };

  /* ---- Texto seguro para HTML, como htmlspecialchars() ---- */
  const signos = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => signos[c]);

  /* ---- Fechas con el formato de date('d/m/Y H:i') ---- */
  const dos = (n) => String(n).padStart(2, '0');
  const ahora = () => {
    const d = new Date();
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}:00`;
  };
  const fecha = (sql, conHora = false) => {
    const [dia, hora = ''] = String(sql).split(' ');
    const [a, m, d] = dia.split('-');
    return `${d}/${m}/${a}` + (conHora ? ` ${hora.slice(0, 5)}` : '');
  };

  /* ---- La «base de datos»: lo que cambie quien prueba, sobre los datos de ejemplo ---- */
  const abre = (inicial) => {
    const datos = lee('localStorage', `demo-${sitio}`) || structuredClone(inicial);
    datos.guarda = () => {
      const { guarda: _, ...resto } = datos;
      if (!guarda('localStorage', `demo-${sitio}`, resto)) nota('Tu navegador no deja guardar datos: los cambios se perderán al pasar de página.');
    };
    return datos;
  };
  const siguiente = (filas) => filas.reduce((m, f) => Math.max(m, +f.id), 0) + 1;

  /* ---- Lo que el servidor recordaría de una página a la siguiente ---- */
  const deja = (clave, valor) => guarda('sessionStorage', `demo-${sitio}-${clave}`, valor);
  const recoge = (clave) => {
    const v = lee('sessionStorage', `demo-${sitio}-${clave}`);
    if (v !== null) deja(clave, null);
    return v;
  };

  /* ---- Formularios: «rutas» dice qué hace cada destino ----
     Se escucha en window para ir después de la validación de la propia web. */
  const formularios = (rutas) => {
    HTMLFormElement.prototype.submit = function () { // submit() no avisa ni valida: así sí nos enteramos
      const antes = this.noValidate;
      this.noValidate = true;
      this.requestSubmit();
      this.noValidate = antes;
    };
    window.addEventListener('submit', (ev) => {
      if (ev.defaultPrevented) return;
      const f = ev.target;
      const destino = new URL(f.getAttribute('action') || '', location.href);
      const ruta = rutas[destino.pathname.split('/').pop().replace(/\.html$/, '') || 'index'];
      if (!ruta && f.method === 'get' && destino.pathname.endsWith('.html')) return; // un filtro: basta con ir a la página
      ev.preventDefault();
      if (!ruta) return nota('Este formulario no hace nada en la demo.');
      const campos = new FormData(f, ev.submitter);
      const texto = (n) => String(campos.get(n) ?? '').trim();
      Promise.resolve(ruta({ campos, texto, formulario: f })).then((r) => {
        if (r?.repite) deja('repite', r.repite); // la página vuelve con lo escrito y los errores
        if (r?.aviso) deja('aviso', r.aviso);
        if (!r || (r.ir === undefined && !r.repite)) return;
        const a = new URL(r.ir ?? location.href, location.href);
        if (a.href.split('#')[0] === location.href.split('#')[0]) { history.replaceState(null, '', a.href); location.reload(); } else location.href = a.href;
      });
    });
  };

  /* ---- Une cada etiqueta con el campo que tiene detrás, para que los lectores de pantalla digan su nombre ---- */
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('label:not([for])').forEach((l, i) => {
    const campo = l.parentElement.querySelector('input:not([type=hidden]), select, textarea');
    if (l.control || !campo || campo.labels.length) return;
    campo.id ||= `campo-${i}`;
    l.htmlFor = campo.id;
  }));

  /* ---- Correo, teléfono y WhatsApp: se cuenta lo que pasaría, sin salir de la demo ---- */
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest?.('a[href]');
    if (!a) return;
    const u = a.href;
    let texto = '';
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(u)) {
      const m = new URL(u).searchParams.get('text');
      texto = 'En la web de verdad se abriría WhatsApp' + (m ? ` con este mensaje: «${m}»` : '.');
    } else if (u.startsWith('mailto:')) texto = 'En la web de verdad se abriría tu correo para escribir a la empresa.';
    else if (u.startsWith('tel:')) texto = 'En la web de verdad se llamaría a la empresa.';
    if (texto) { ev.preventDefault(); nota(texto); return; }
    // dentro de la consola todo se queda en la consola
    if (dentro && a.origin !== location.origin && /^https?:/.test(u)) Object.assign(a, { target: '_blank', rel: 'noopener' });
    else if (dentro && a.target === '_blank' && !/\.pdf$/.test(a.pathname)) a.target = '_self';
  }, true);

  /* ---- Tira de la demo y notas, aisladas del CSS de cada web ---- */
  let raiz = null, reloj = 0;
  const caja = () => {
    if (raiz) return raiz;
    const nodo = document.createElement('div');
    nodo.id = 'demo-tira';
    nodo.style.cssText = 'all:initial;display:block';
    raiz = nodo.attachShadow({ mode: 'open' });
    raiz.innerHTML = `<style>
      * { box-sizing: border-box; font: 500 14px/1.35 system-ui, "Segoe UI", sans-serif; }
      i { font-style: normal; }
      .tira { position: fixed; inset: 0 0 auto; z-index: 2147483000; display: flex; align-items: center; gap: 6px 18px; height: 42px; padding: 0 16px; background: #15171a; color: #f1f2ef; }
      .tira span { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .tira b { font-weight: 700; }
      .tira a, .tira button { flex: none; padding: 7px 0; border: 0; background: none; }
      a, .tira button { color: inherit; cursor: pointer; text-decoration: underline; text-decoration-color: #d4241c; text-decoration-thickness: 2px; text-underline-offset: 4px; }
      .nota { position: fixed; left: 50%; bottom: 24px; z-index: 2147483001; width: max-content; max-width: min(520px, calc(100vw - 32px)); padding: 13px 18px; border-radius: 8px; background: #15171a; color: #f1f2ef; box-shadow: 0 12px 34px #0007; transform: translateX(-50%); }
      .nota[hidden] { display: none; }
      :focus-visible { outline: 3px solid #6ea2ff; outline-offset: 2px; }
      @media (max-width: 640px) { .tira { padding: 0 12px; gap: 14px; } .tira i { display: none; } }
    </style><div class="nota" role="status" hidden></div>`;
    document.body.append(nodo);
    return raiz;
  };
  const nota = (texto, enlace) => {
    const n = caja().querySelector('.nota');
    n.textContent = texto;
    if (enlace) n.append(' ', Object.assign(document.createElement('a'), { textContent: enlace[0], href: enlace[1] }));
    n.hidden = false;
    clearTimeout(reloj);
    reloj = setTimeout(() => { n.hidden = true; }, Math.max(4500, texto.length * 65));
  };
  const reinicia = () => {
    for (const c of ['localStorage', 'sessionStorage']) {
      try { Object.keys(window[c]).filter((k) => k.startsWith(`demo-${sitio}`)).forEach((k) => window[c].removeItem(k)); } catch { /* sin almacén */ }
    }
  };
  /* «inicio»: camino hasta la raíz de la demo; «enlaces»: texto → página; «css»: lo que haya que bajar para no taparlo */
  const tira = (nombre, inicio, { enlaces = {}, css = '' } = {}) => {
    if (dentro) return;
    const t = document.createElement('div');
    t.className = 'tira';
    t.innerHTML = `<span><b>Demo de ${e(nombre)}</b><i>. Los datos son de ejemplo y no se envía nada.</i></span>${
      Object.entries(enlaces).map(([texto, pagina]) => `<a href="${e(inicio + pagina)}">${e(texto)}</a>`).join('')}<button type="button">Reiniciar</button><a href="${e(inicio)}../../index.html#probar">Volver<i> al portfolio</i></a>`;
    t.querySelector('button').addEventListener('click', () => { reinicia(); location.href = inicio + 'index.html'; });
    caja().append(t);
    const estilo = document.createElement('style');
    estilo.textContent = `html { padding-top: 42px; scroll-padding-top: 42px; } ${css}`;
    document.head.append(estilo);
  };

  return { dentro, e, ahora, fecha, abre, siguiente, deja, recoge, formularios, nota, tira, reinicia };
})();
