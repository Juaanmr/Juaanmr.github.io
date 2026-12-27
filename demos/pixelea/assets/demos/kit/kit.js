/* ═══════════════════════════════════════════════════════════
   KIT WEBS — Interacciones compartidas por todas las demos.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = window.matchMedia('(pointer: fine)').matches;

  /* Nav con fondo al hacer scroll */
  const nav = $('#nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menú móvil (accesible: aria-expanded, Esc, bloqueo de scroll) */
  const burger = $('#burger'), links = $('#navLinks');
  if (burger && links) {
    const setMenu = open => {
      burger.classList.toggle('open', open);
      links.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) { const a = links.querySelector('a'); if (a) a.focus(); }
    };
    burger.addEventListener('click', () => setMenu(!burger.classList.contains('open')));
    links.addEventListener('click', e => { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && burger.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
  }

  /* Reveal on scroll — lo que ya está a la vista se revela sin esperar al observer,
     así el contenido no queda invisible si el hilo o el rAF van lentos (pestaña en 2º
     plano, iframe de vista previa, móvil justo). */
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  let ioVivo = false;
  const io = new IntersectionObserver(es => {
    ioVivo = true;
    es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 65 + 'ms';
    if (el.getBoundingClientRect().top < vh() * 0.92) el.classList.add('in');
    else io.observe(el);
  });
  /* Fallback por si el observer nunca dispara: revelar al hacer scroll. Se autodesactiva
     en cuanto el observer da señales de vida. */
  window.addEventListener('scroll', () => {
    if (ioVivo) return;
    $$('.reveal').forEach(el => {
      if (!el.classList.contains('in') && el.getBoundingClientRect().top < vh() * 0.92) el.classList.add('in');
    });
  }, { passive: true });

  /* Tarjetas: foco que sigue al cursor + tilt 3D */
  $$('.card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if (reduce || !fino) return;
      card.style.transition = 'transform .08s linear';
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 7}deg) rotateY(${(px - 0.5) * 7}deg) translateY(-6px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transition = ''; card.style.transform = ''; });
  });

  /* Héroe: parallax con el ratón + resplandor que sigue */
  const hero = $('.hero');
  if (hero && fino && !reduce) {
    const glow = document.createElement('div');
    glow.className = 'hero-glow';
    hero.prepend(glow);
    const content = $('.container', hero);
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      glow.style.setProperty('--hx', (e.clientX - r.left) + 'px');
      glow.style.setProperty('--hy', (e.clientY - r.top) + 'px');
      glow.style.opacity = '1';
      if (content) content.style.transform = `translate(${x * 8}px, ${y * 8}px)`;
    });
    hero.addEventListener('pointerleave', () => { glow.style.opacity = '0'; if (content) content.style.transform = ''; });
  }

  /* Botones magnéticos (CTAs del héroe) */
  if (fino && !reduce) {
    $$('.hero-cta .btn').forEach(btn => {
      btn.classList.add('magnetic');
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.4}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* Contadores */
  const ioN = new IntersectionObserver(es => {
    es.forEach(en => {
      if (!en.isIntersecting) return;
      ioN.unobserve(en.target);
      const fin = parseFloat(en.target.dataset.count), t0 = performance.now(), dur = 1300;
      const paso = now => {
        const p = Math.min((now - t0) / dur, 1);
        en.target.textContent = (Math.round(fin * (1 - Math.pow(1 - p, 3)) * 10) / 10).toLocaleString('es-ES');
        if (p < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(el => ioN.observe(el));

  /* Formulario AJAX (con accesibilidad de errores) */
  const form = $('#formulario');
  if (form) {
    const msg = $('#formMsg'), btn = $('#btnEnviar');
    const campos = $$('input, select, textarea', form);
    campos.forEach(c => c.addEventListener('input', () => {
      if (c.getAttribute('aria-invalid') === 'true') c.setAttribute('aria-invalid', c.checkValidity() ? 'false' : 'true');
    }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      msg.className = 'form-msg'; msg.textContent = '';
      if (!form.checkValidity()) {
        let primero = null;
        campos.forEach(c => { const malo = !c.checkValidity(); c.setAttribute('aria-invalid', malo ? 'true' : 'false'); if (malo && !primero) primero = c; });
        msg.classList.add('error'); msg.textContent = 'Revisa los campos marcados.';
        if (primero) { primero.focus(); primero.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        return;
      }
      campos.forEach(c => c.setAttribute('aria-invalid', 'false'));
      if (form.hasAttribute('data-demo-form')) {
        msg.classList.add('ok', 'demo');
        msg.textContent = 'Esto es una demo: el formulario no envía nada. En tu web real llegaría a tu correo.';
        return;
      }
      btn.disabled = true; const txt = btn.textContent; btn.textContent = 'Enviando…';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } });
        const data = await res.json();
        if (data.ok) {
          msg.classList.add('ok'); msg.textContent = '' + data.mensaje;
          form.reset(); btn.textContent = '¡Enviado!';
          setTimeout(() => { btn.textContent = txt; btn.disabled = false; }, 4000);
        } else {
          msg.classList.add('error'); msg.textContent = '' + (data.mensaje || 'Revisa los campos.');
          btn.textContent = txt; btn.disabled = false;
        }
      } catch (err) {
        msg.classList.add('error'); msg.textContent = 'No se pudo enviar. Inténtalo de nuevo.';
        btn.textContent = txt; btn.disabled = false;
      }
    });
  }

  /* Barra de progreso de scroll */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  const updateBar = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  };
  window.addEventListener('scroll', updateBar, { passive: true });
  updateBar();

  /* Botón flotante: WhatsApp si hay, si no llamada (usa el primer enlace de la página) */
  const waLink = $('a[href*="wa.me"]');
  const telLink = $('a[href^="tel:"]');
  const fabLink = waLink || telLink;
  if (fabLink) {
    const fab = document.createElement('a');
    fab.href = fabLink.getAttribute('href');
    if (waLink) { fab.target = '_blank'; fab.rel = 'noopener'; }
    fab.className = 'fab-call' + (waLink ? ' fab-wa' : '');
    fab.setAttribute('aria-label', waLink ? 'WhatsApp' : 'Llamar');
    fab.innerHTML = waLink
      ? '<svg viewBox="0 0 24 24" width="27" height="27" fill="#fff" aria-hidden="true"><path d="M.5 23.5l1.6-5.9a11.4 11.4 0 1 1 4.3 4.3L.5 23.5zM6.6 20l.4.2a9.5 9.5 0 1 0-3.3-3.3l.2.4-1 3.6 3.7-.9zM17.5 14.4c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.8 1-.1.1-.3.2-.5.1-.7-.3-1.4-.6-2-1.2-.5-.5-.9-1.1-1.2-1.7-.1-.2 0-.4.1-.5l.4-.5.2-.4c.1-.1 0-.3 0-.4l-.7-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.7.7-1.1 1.7-1 2.7.1 1.2.6 2.3 1.4 3.2 1.3 1.7 2.9 2.9 4.8 3.6 1 .4 1.9.4 2.6.3.6-.1 1.2-.5 1.5-.9.2-.3.2-.6.1-.7z"/></svg>'
      : '<span aria-hidden="true"></span>';
    // dentro de un landmark (footer) para no dejar contenido "huérfano" fuera de regiones
    (document.querySelector('footer') || document.body).appendChild(fab);
    window.addEventListener('scroll', () => fab.classList.toggle('show', window.scrollY > 500), { passive: true });
  }

  /* "Abierto ahora / Cerrado" — a partir del horario parseado (#sitio-horas) */
  (function () {
    const el = $('#sitio-horas'); if (!el) return;
    let h; try { h = JSON.parse(el.textContent); } catch (e) { return; }
    const spans = $$('.open-status'); if (!spans.length) return;
    const cod = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const nombre = { Mo: 'lunes', Tu: 'martes', We: 'miércoles', Th: 'jueves', Fr: 'viernes', Sa: 'sábado', Su: 'domingo' };
    const now = new Date();
    const hoy = cod[now.getDay()], min = now.getHours() * 60 + now.getMinutes();
    const aMin = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
    let abierto = false, cierra = null, abreHoy = null;
    if (h.tipo === '24h') {
      abierto = true;
    } else if (h.tipo === 'tramos') {
      if ((h.dias || []).includes(hoy)) {
        for (const [ini, fin] of h.tramos) {
          const i = aMin(ini), f = aMin(fin);
          if (min >= i && min < f) { abierto = true; cierra = fin; break; }
          if (min < i && (abreHoy === null || i < aMin(abreHoy))) abreHoy = ini;
        }
      }
    }
    let txt;
    if (abierto) {
      txt = cierra ? 'Abierto · cierra a las ' + cierra : 'Abierto ahora';
    } else if (abreHoy) {
      txt = 'Cerrado · abre hoy a las ' + abreHoy;
    } else if (h.tipo === 'tramos') {
      // próximo día que abre
      let prox = null;
      for (let d = 1; d <= 7 && !prox; d++) { const c = cod[(now.getDay() + d) % 7]; if ((h.dias || []).includes(c)) prox = { c, d }; }
      const primerTramo = (h.tramos[0] || [])[0];
      txt = prox
        ? 'Cerrado · abre ' + (prox.d === 1 ? 'mañana' : 'el ' + nombre[prox.c]) + (primerTramo ? ' a las ' + primerTramo : '')
        : 'Cerrado ahora';
    } else {
      txt = 'Cerrado ahora';
    }
    spans.forEach(s => {
      s.textContent = txt;
      s.classList.toggle('is-open', abierto);
      s.classList.toggle('is-closed', !abierto);
      s.hidden = false;
    });
  })();

  /* Acceso al panel de admin en el pie — solo si <body data-admin-link> (no en webs a entregar) */
  const fb = $('.footer-bottom');
  if (fb && document.body.hasAttribute('data-admin-link') && !/admin\//i.test(fb.innerHTML)) {
    fb.insertAdjacentHTML('beforeend', ' · <a href="admin/" style="opacity:.6">Admin</a>');
  }

  /* Banner de cookies */
  const banner = $('#cookieBanner');
  if (banner) {
    const KEY = 'cookies_ok';
    if (!localStorage.getItem(KEY)) banner.hidden = false;
    const cerrar = v => { localStorage.setItem(KEY, v); banner.style.animation = 'cookieIn .4s ease reverse both'; setTimeout(() => banner.hidden = true, 380); };
    const ok = $('#cookieOk'), no = $('#cookieReject');
    if (ok) ok.addEventListener('click', () => cerrar('si'));
    if (no) no.addEventListener('click', () => cerrar('no'));
  }
})();

/* ── Titulares palabra a palabra (solo webs del agente: body.ag) ── */
(function(){
  if (!document.body.classList.contains('ag')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('section h2').forEach(function(h2){
    if (h2.dataset.split) return;
    h2.dataset.split = '1';
    var wi = 0;
    Array.prototype.slice.call(h2.childNodes).forEach(function(ch){
      if (ch.nodeType === 3) {
        var frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(function(tok){
          if (tok === '' || /^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
          var s = document.createElement('span');
          s.className = 'h2w'; s.style.setProperty('--wi', wi++);
          s.textContent = tok; frag.appendChild(s);
        });
        h2.replaceChild(frag, ch);
      } else if (ch.nodeType === 1 && ch.tagName !== 'BR' && !ch.classList.contains('h2w')) {
        var s = document.createElement('span'); // grad-text u otro: una unidad
        s.className = 'h2w'; s.style.setProperty('--wi', wi++);
        ch.parentNode.replaceChild(s, ch); s.appendChild(ch);
      }
    });
    h2.classList.add('h2split');
  });
})();
