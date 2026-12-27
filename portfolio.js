/* Portfolio de Juan Agustín Muñoz Ramírez.
   La página se lee entera sin este fichero. El armario de la portada está en armario.js. */
{
  const limita = (v, max) => Math.max(-max, Math.min(max, v));

  /* ---- Movimiento: manda lo que tenga puesto el sistema. Quien lo tenga quitado puede
     activarlo solo para esta página con el botón de la portada. ---- */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const botonMovimiento = document.querySelector('[data-movimiento]');
  let animar = false;
  try { animar = localStorage.getItem('portfolio.movimiento') === 'si'; } catch { /* sin permiso para guardar */ }
  const ajustaMovimiento = () => {
    document.documentElement.classList.toggle('mueve', animar || !quieto.matches);
    botonMovimiento.hidden = !quieto.matches;
    botonMovimiento.textContent = animar ? 'Quitar movimiento' : 'Activar movimiento';
  };
  ajustaMovimiento();
  quieto.addEventListener('change', ajustaMovimiento);
  botonMovimiento.addEventListener('click', () => {
    animar = !animar;
    try { localStorage.setItem('portfolio.movimiento', animar ? 'si' : 'no'); } catch { /* solo dura esta visita */ }
    ajustaMovimiento();
  });

  /* ---- «Hoy» en la línea de tiempo: meses desde septiembre de 2020 ---- */
  const hoy = new Date();
  const meses = (hoy.getFullYear() - 2020) * 12 + hoy.getMonth() - 8 + hoy.getDate() / 31;
  document.documentElement.style.setProperty('--hoy', Math.min(84, meses).toFixed(2));

  /* ---- Menú en el móvil ---- */
  const botonMenu = document.querySelector('.boton-menu');
  const menu = document.getElementById('menu');
  const abre = (si) => {
    menu.classList.toggle('abierto', si);
    botonMenu.setAttribute('aria-expanded', String(si));
    botonMenu.textContent = si ? 'Cerrar' : 'Menú';
  };
  botonMenu.addEventListener('click', () => abre(!menu.classList.contains('abierto')));
  menu.addEventListener('click', () => abre(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { abre(false); botonMenu.focus(); }
  });

  /* ---- Consola: las cuatro webs en la misma pantalla. En el móvil no se usa:
     los enlaces abren cada demo a página completa. ---- */
  const consola = document.querySelector('.consola');
  const cristal = consola.querySelector('.cristal');
  const marco = cristal.querySelector('iframe');
  const mandos = consola.querySelector('.mandos');
  const puertos = [...consola.querySelectorAll('.puerto')];
  const ancha = matchMedia('(min-width: 861px)');
  consola.classList.add('con-pantalla');

  const pon = (url) => marco.contentWindow.location.replace(url); // sin llenar el historial del navegador
  const conecta = (web, url) => {
    puertos.forEach((p) => p.classList.toggle('activo', p.dataset.web === web));
    pon(url);
  };
  const portada = (web) => conecta(web, consola.querySelector(`[data-web="${web}"] h3 a`).href);
  const elegido = () => consola.querySelector('.activo')?.dataset.web;

  consola.querySelector('.puertos').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !ancha.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    conecta(a.closest('.puerto').dataset.web, a.href);
  });
  document.querySelectorAll('[data-probar]').forEach((a) => a.addEventListener('click', (e) => {
    if (!ancha.matches || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    portada(a.dataset.probar);
    consola.scrollIntoView();
  }));

  marco.addEventListener('load', () => {
    const { href } = marco.contentWindow.location;
    if (href === 'about:blank') return;
    mandos.querySelector('p').textContent = marco.contentDocument.title;
    mandos.querySelector('a').href = href;
    for (const a of consola.querySelectorAll('.puerto li a')) {
      if (a.href === href) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  });
  mandos.addEventListener('click', (e) => {
    const { tamano } = e.target.dataset;
    if (tamano) {
      cristal.classList.toggle('movil', tamano === 'movil');
      mandos.querySelectorAll('[data-tamano]').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target)));
    } else if ('reinicia' in e.target.dataset) {
      marco.contentWindow.Demo?.reinicia();
      portada(elegido());
    }
  });

  /* La pantalla se comporta como un monitor de 1140 px: si hay menos sitio, la web se ve más pequeña, hasta el 70 % */
  new ResizeObserver(([{ contentRect: r }]) => cristal.style.setProperty('--k', limita(r.width / 1140 - 0.85, 0.15) + 0.85)).observe(cristal);
  /* La primera web se carga al acercarse */
  let cerca = false;
  const arranca = () => { if (cerca && ancha.matches && !elegido()) portada('pixelea'); };
  new IntersectionObserver(([vista]) => { cerca = vista.isIntersecting; arranca(); }, { rootMargin: '500px' }).observe(consola);
  ancha.addEventListener('change', arranca); // al girar una tableta

  /* ---- Versículo del Día: recargar la página trae otro ---- */
  const versiculo = document.getElementById('versiculo');
  document.getElementById('otro-versiculo').addEventListener('click', () => { versiculo.src = versiculo.src; });

  /* ---- Visor de capturas, proyecto a proyecto ---- */
  const visor = document.getElementById('visor');
  const [foto, pie] = [visor.querySelector('img'), visor.querySelector('p')];
  let grupo = [], cual = 0;
  const muestra = (n) => {
    cual = (n + grupo.length) % grupo.length;
    const mini = grupo[cual].querySelector('img');
    foto.src = grupo[cual].dataset.grande;
    foto.alt = mini.alt;
    pie.textContent = mini.alt;
  };
  for (const boton of document.querySelectorAll('.captura')) {
    boton.addEventListener('click', () => {
      grupo = [...boton.closest('.proyecto').querySelectorAll('.captura')];
      muestra(grupo.indexOf(boton));
      visor.showModal();
    });
  }
  visor.addEventListener('click', (e) => {
    if (e.target.dataset.paso) muestra(cual + Number(e.target.dataset.paso));
    else if (e.target === visor || 'cerrar' in e.target.dataset) visor.close();
  });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') muestra(cual + 1);
    if (e.key === 'ArrowLeft') muestra(cual - 1);
  });
}
