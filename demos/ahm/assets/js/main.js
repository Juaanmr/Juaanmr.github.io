/* ===========================================================================
   AHM - Distribución de Repostería
   JavaScript principal
   - Menú móvil
   - Sombra del navbar al hacer scroll
   - Animaciones al aparecer (scroll reveal)
   - Filtro de productos por categoría
   - Imagen de reserva cuando una foto todavía no existe
   - Validación básica de formularios
   - Ventanas modales del panel de administración
   ========================================================================= */
(function () {
    'use strict';

    /* ---- 1) Menú móvil ---- */
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('navMenu');
    if (toggle && menu) {
        toggle.addEventListener('click', function () {
            var open = menu.classList.toggle('is-open');
            toggle.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        // Cierra el menú al pulsar un enlace
        menu.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function () {
                menu.classList.remove('is-open');
                toggle.classList.remove('is-open');
            });
        });
    }

    /* ---- 2) Sombra del navbar al hacer scroll ---- */
    var navbar = document.getElementById('navbar');
    if (navbar) {
        var onScroll = function () {
            navbar.classList.toggle('is-scrolled', window.scrollY > 10);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    /* ---- 3) Animaciones al aparecer (scroll reveal) ---- */
    var reveals = document.querySelectorAll('.reveal');
    if (reveals.length && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        reveals.forEach(function (el) { io.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* ---- 4) Buscador + filtros del catálogo (categoría + alérgenos) ---- */
    (function () {
        var grid = document.querySelector('.products__grid');
        var cards = grid ? grid.querySelectorAll('.product-card') : [];
        var search = document.getElementById('searchProductos');
        var clearBtn = document.getElementById('searchClear');
        var catButtons = document.querySelectorAll('#filtrosCategoria .filter-btn');
        var alergButtons = document.querySelectorAll('#filtrosAlergenos .chip-toggle');
        var sinResultados = document.getElementById('sinResultados');
        var resetBtn = document.getElementById('resetFiltros');

        // Solo actuamos en la página de catálogo (donde hay tarjetas y controles).
        if (!cards.length || (!search && !catButtons.length && !alergButtons.length)) { return; }

        var estado = { categoria: 'todos', texto: '', alergenos: [] };

        // Minúsculas y sin acentos, para que "azucar" encuentre "azúcar".
        function normaliza(s) {
            return (s || '').toString().toLowerCase()
                .replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e')
                .replace(/[íìïî]/g, 'i').replace(/[óòöô]/g, 'o')
                .replace(/[úùüû]/g, 'u').replace(/ñ/g, 'n').replace(/ç/g, 'c');
        }

        function aplicar() {
            var q = normaliza(estado.texto).trim();
            var visibles = 0;
            cards.forEach(function (card) {
                var okCat = (estado.categoria === 'todos' || card.getAttribute('data-categoria') === estado.categoria);
                var okText = (q === '' || normaliza(card.getAttribute('data-busqueda')).indexOf(q) !== -1);
                var okAlerg = estado.alergenos.every(function (a) {
                    return card.getAttribute('data-' + a) === '1';
                });
                var show = okCat && okText && okAlerg;
                card.style.display = show ? '' : 'none';
                if (show) { visibles++; }
            });
            if (sinResultados) { sinResultados.hidden = (visibles !== 0); }
            if (grid) { grid.style.display = (visibles === 0) ? 'none' : ''; }
        }

        // Filtro por categoría (un solo activo)
        catButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                estado.categoria = btn.getAttribute('data-filter');
                catButtons.forEach(function (b) { b.classList.remove('is-active'); });
                btn.classList.add('is-active');
                aplicar();
            });
        });

        // Filtros de alérgenos / dieta (se pueden combinar)
        alergButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var a = btn.getAttribute('data-alergeno');
                var i = estado.alergenos.indexOf(a);
                if (i === -1) {
                    estado.alergenos.push(a);
                    btn.classList.add('is-on');
                    btn.setAttribute('aria-pressed', 'true');
                } else {
                    estado.alergenos.splice(i, 1);
                    btn.classList.remove('is-on');
                    btn.setAttribute('aria-pressed', 'false');
                }
                aplicar();
            });
        });

        // Buscador por texto
        if (search) {
            search.addEventListener('input', function () {
                estado.texto = search.value;
                if (clearBtn) { clearBtn.hidden = (search.value === ''); }
                aplicar();
            });
        }
        if (clearBtn && search) {
            clearBtn.addEventListener('click', function () {
                search.value = '';
                estado.texto = '';
                clearBtn.hidden = true;
                search.focus();
                aplicar();
            });
        }

        // Botón "Quitar filtros" del mensaje de sin resultados
        if (resetBtn) {
            resetBtn.addEventListener('click', function () {
                estado = { categoria: 'todos', texto: '', alergenos: [] };
                if (search) { search.value = ''; }
                if (clearBtn) { clearBtn.hidden = true; }
                catButtons.forEach(function (b) {
                    b.classList.toggle('is-active', b.getAttribute('data-filter') === 'todos');
                });
                alergButtons.forEach(function (b) {
                    b.classList.remove('is-on');
                    b.setAttribute('aria-pressed', 'false');
                });
                aplicar();
            });
        }
    })();

    /* ---- 5) Imagen de reserva (cuando la foto todavía no existe) ---- */
    // Genera un SVG sencillo con el icono de galleta para no mostrar imágenes rotas.
    function placeholder(label) {
        var txt = (label || 'AHM').toString().slice(0, 22);
        var svg =
            '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">' +
            '<rect width="600" height="450" fill="#F5ECDD"/>' +
            '<circle cx="300" cy="195" r="70" fill="#E0CBA8"/>' +
            '<circle cx="278" cy="178" r="9" fill="#7A5230"/><circle cx="320" cy="168" r="8" fill="#7A5230"/>' +
            '<circle cx="330" cy="210" r="9" fill="#7A5230"/><circle cx="282" cy="220" r="7" fill="#7A5230"/>' +
            '<circle cx="306" cy="200" r="6" fill="#7A5230"/>' +
            '<text x="300" y="320" font-family="Poppins,Arial" font-size="30" font-weight="700" ' +
            'fill="#B68A36" text-anchor="middle">AHM</text>' +
            '<text x="300" y="356" font-family="Arial" font-size="18" fill="#8A7A6D" text-anchor="middle">' +
            txt + '</text></svg>';
        return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }
    document.querySelectorAll('img').forEach(function (img) {
        img.addEventListener('error', function handle() {
            img.removeEventListener('error', handle); // evita bucles
            if (img.dataset.fallback === 'logo') {
                // Logo de reserva: texto AHM
                img.src = placeholder('Logo AHM');
            } else {
                img.src = placeholder(img.alt || 'Foto de producto');
            }
        });
    });

    /* ---- 6) Validación básica de formularios ---- */
    document.querySelectorAll('form[data-validate]').forEach(function (form) {
        form.addEventListener('submit', function (ev) {
            var ok = true;
            form.querySelectorAll('[required]').forEach(function (field) {
                var group = field.closest('.form-group');
                var valid;
                if (field.type === 'checkbox') {
                    valid = field.checked;
                } else {
                    valid = field.value.trim() !== '';
                    if (valid && field.type === 'email') {
                        valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
                    }
                }
                if (group) { group.classList.toggle('has-error', !valid); }
                if (!valid && ok) { field.focus(); }
                if (!valid) { ok = false; }
            });
            if (!ok) { ev.preventDefault(); }
        });
        // Limpia el error al escribir
        form.querySelectorAll('[required]').forEach(function (field) {
            field.addEventListener('input', function () {
                var group = field.closest('.form-group');
                if (group) { group.classList.remove('has-error'); }
            });
        });
    });

    /* ---- 7) Ventanas modales del panel de administración ---- */
    // Abrir: cualquier elemento con [data-modal-open="idDelModal"]
    document.querySelectorAll('[data-modal-open]').forEach(function (trigger) {
        trigger.addEventListener('click', function () {
            var modal = document.getElementById(trigger.getAttribute('data-modal-open'));
            if (!modal) { return; }
            // Si el disparador trae datos de detalle, los vuelca en el modal.
            var target = modal.querySelector('[data-modal-fill]');
            if (target) {
                if (trigger.dataset.detalleTarget) {
                    // Copia el contenido (ya saneado en el servidor) de un elemento oculto.
                    var fuente = document.getElementById(trigger.dataset.detalleTarget);
                    if (fuente) { target.innerHTML = fuente.innerHTML; }
                } else if (trigger.dataset.detalle) {
                    target.innerHTML = trigger.dataset.detalle;
                }
            }
            modal.classList.add('is-open');
        });
    });
    // Cerrar: botón [data-modal-close] o clic en el fondo
    document.querySelectorAll('.modal').forEach(function (modal) {
        modal.addEventListener('click', function (ev) {
            if (ev.target === modal || ev.target.hasAttribute('data-modal-close')) {
                modal.classList.remove('is-open');
            }
        });
    });
    document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
            document.querySelectorAll('.modal.is-open').forEach(function (m) { m.classList.remove('is-open'); });
        }
    });

    /* ---- 8) Confirmación antes de eliminar ---- */
    document.querySelectorAll('form[data-confirm]').forEach(function (form) {
        form.addEventListener('submit', function (ev) {
            if (!window.confirm(form.getAttribute('data-confirm'))) {
                ev.preventDefault();
            }
        });
    });

    /* ---- 9) Aviso de cookies (se muestra hasta que se acepta) ---- */
    var cookieBanner = document.getElementById('cookieBanner');
    if (cookieBanner) {
        var aceptado = false;
        try { aceptado = window.localStorage.getItem('ahm_cookies_ok') === '1'; } catch (e) {}
        if (!aceptado) { cookieBanner.classList.remove('is-hidden'); }
        var btn = document.getElementById('cookieAccept');
        if (btn) {
            btn.addEventListener('click', function () {
                try { window.localStorage.setItem('ahm_cookies_ok', '1'); } catch (e) {}
                cookieBanner.classList.add('is-hidden');
            });
        }
    }
})();
