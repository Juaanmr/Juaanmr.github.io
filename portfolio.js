/* Portfolio de Juan Agustín Muñoz Ramírez.
   La página se lee entera sin este fichero: aquí solo está lo que se mueve. */
{
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const limita = (v, max) => Math.max(-max, Math.min(max, v));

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

  /* ---- Cables del armario: cada uno es un muelle con dos puntas fijas.
     Si el sistema pide menos movimiento, no se mueven solos: solo responden, y más
     despacio, cuando se les pasa el ratón por encima. ---- */
  const armario = document.querySelector('.armario');
  const par = (t) => t.split(',').map(Number);
  const cables = [...armario.querySelectorAll('.cable')].map((g) => {
    const [ax, ay] = par(g.dataset.a);
    const [bx, by] = par(g.dataset.b);
    return {
      ax, ay, bx, by, h: +g.dataset.h, o: +g.dataset.o, t: +g.dataset.t,
      x: 0, y: 0, vx: 0, vy: 0,
      trazos: g.querySelectorAll('path'),
      bandera: armario.querySelector(`[data-de="${g.id}"]`),
    };
  });

  const dibuja = (c) => {
    const x1 = c.ax + c.o + c.x, y1 = c.ay + c.h + c.y;
    const x2 = c.bx + c.o + c.x, y2 = c.by - c.h + c.y;
    const d = `M${c.ax} ${c.ay}C${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} ${c.bx} ${c.by}`;
    for (const p of c.trazos) p.setAttribute('d', d);
    if (!c.bandera) return;
    const t = c.t, u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    const bx = k0 * c.ax + k1 * x1 + k2 * x2 + k3 * c.bx;
    const by = k0 * c.ay + k1 * y1 + k2 * y2 + k3 * c.by;
    c.bandera.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${(c.x * 0.4).toFixed(1)})`);
  };

  let cuadro = 0;
  const paso = () => {
    let vivo = false;
    for (const c of cables) {
      c.vx = (c.vx - c.x * 0.05) * 0.94;
      c.vy = (c.vy - c.y * 0.07) * 0.92;
      c.x = limita(c.x + c.vx, 46);
      c.y = limita(c.y + c.vy, 30);
      if (Math.abs(c.x) + Math.abs(c.vx) + Math.abs(c.y) + Math.abs(c.vy) > 0.08) vivo = true;
      else c.x = c.y = c.vx = c.vy = 0;
      dibuja(c);
    }
    cuadro = vivo ? requestAnimationFrame(paso) : 0;
  };
  const empuja = (c, dx, dy) => {
    c.vx += dx; c.vy += dy;
    if (!cuadro) cuadro = requestAnimationFrame(paso);
  };

  let antes = null;
  armario.addEventListener('pointermove', (e) => {
    const r = armario.getBoundingClientRect(), k = 560 / r.width;
    const p = { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    if (antes && p.y > 90 && p.y < 240) {
      const fuerza = quieto.matches ? 0.5 : 1;
      for (const c of cables) {
        const cerca = 1 - Math.abs(p.x - (c.ax + c.bx) / 2 - c.x * 0.75) / 34;
        if (cerca > 0) empuja(c, limita((p.x - antes.x) * 0.16, 4) * cerca * fuerza, limita((p.y - antes.y) * 0.1, 2.5) * cerca * fuerza);
      }
    }
    antes = p;
  });
  armario.addEventListener('pointerleave', () => { antes = null; });

  let alto = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - alto;
    alto = scrollY;
    if (quieto.matches || scrollY > innerHeight * 1.4) return;
    cables.forEach((c, n) => empuja(c, limita(d * 0.012, 0.9) * (n % 2 ? 1 : -1), limita(-d * 0.02, 1.4)));
  }, { passive: true });

  if (!quieto.matches) cables.forEach((c, n) => empuja(c, (n % 2 ? 1 : -1) * (2 + (n % 4)), 1.5));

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
