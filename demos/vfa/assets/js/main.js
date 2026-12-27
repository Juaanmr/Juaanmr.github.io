/* =====================================================================
   VISIÓN DE FE ALBACETE  ·  JAVASCRIPT PRINCIPAL
   ---------------------------------------------------------------------
   - Menú hamburguesa (móvil)
   - Efecto al hacer scroll en el navbar
   - Animaciones "reveal" al hacer scroll (IntersectionObserver)
   - Botón "volver arriba"
   - Placeholder elegante para imágenes que aún no existen
   ===================================================================== */

document.addEventListener('DOMContentLoaded', function () {

    /* ---------- 1) MENÚ MÓVIL (HAMBURGUESA) ---------- */
    const toggle = document.getElementById('navToggle');
    const menu   = document.getElementById('navMenu');

    if (toggle && menu) {
        toggle.addEventListener('click', function () {
            const abierto = menu.classList.toggle('open');
            toggle.classList.toggle('open', abierto);
            toggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
        });

        // Cierra el menú al pulsar un enlace (en móvil)
        menu.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function () {
                menu.classList.remove('open');
                toggle.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
            });
        });
    }

    /* ---------- 2) NAVBAR CON FONDO AL HACER SCROLL ---------- */
    const header = document.getElementById('siteHeader');
    const toTop  = document.getElementById('toTop');

    function alScroll() {
        const y = window.scrollY;
        if (header) header.classList.toggle('scrolled', y > 40);
        if (toTop)  toTop.classList.toggle('show', y > 500);
    }
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });

    /* ---------- 3) BOTÓN VOLVER ARRIBA ---------- */
    if (toTop) {
        toTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ---------- 4) ANIMACIONES AL HACER SCROLL ---------- */
    const elementos = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && elementos.length) {
        const observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (entrada) {
                if (entrada.isIntersecting) {
                    entrada.target.classList.add('visible');
                    observador.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.12 });
        elementos.forEach(function (el) { observador.observe(el); });
    } else {
        // Si el navegador no soporta IntersectionObserver, mostramos todo
        elementos.forEach(function (el) { el.classList.add('visible'); });
    }

    /* ---------- 5) PRESELECCIONAR EVENTO EN EL FORMULARIO ----------
       En la página de eventos, al pulsar "Solicitar información" se
       rellena automáticamente el desplegable con ese evento. */
    const selectEvento = document.getElementById('selectEvento');
    if (selectEvento) {
        document.querySelectorAll('a[data-evento]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const titulo = btn.getAttribute('data-evento');
                for (let i = 0; i < selectEvento.options.length; i++) {
                    if (selectEvento.options[i].value === titulo) { selectEvento.selectedIndex = i; break; }
                }
            });
        });
    }

    /* ---------- 6) PLACEHOLDER PARA IMÁGENES QUE FALTAN ----------
       Mientras no subas tus fotos reales, las imágenes <img> que no
       existan se ocultan suavemente y se ve el fondo degradado de la
       tarjeta (con su icono). Así nunca se ve el "icono roto". */
    document.querySelectorAll('img').forEach(function (img) {
        img.addEventListener('error', function () {
            // Si la imagen está dentro de una tarjeta/medio con fondo, la ocultamos
            const cont = img.closest('.card-media, .media, .foto');
            if (cont) {
                img.style.display = 'none';
            } else {
                // Imagen suelta: la sustituimos por un placeholder discreto
                img.style.opacity = '0.0';
            }
        });
    });

});
