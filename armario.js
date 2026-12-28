/* El armario de la portada: los cables se quitan y se ponen, y cada puerto del panel alimenta algo
   de la página. Sin este fichero el armario es un dibujo y la página se lee igual.

   1. Cables        2. Movimiento y dibujo   3. Qué alimenta cada puerto
   4. Quitar y poner   5. Averías            6. Terminal */
{
  const raiz = document.documentElement;
  const armario = document.querySelector('.armario');
  const terminal = document.querySelector('.terminal');
  const limita = (v, min, max) => Math.max(min, Math.min(max, v));
  const mueve = () => raiz.classList.contains('mueve'); // lo decide portfolio.js
  const conRaton = matchMedia('(hover: hover)').matches;

  /* ---------- 1. Cables ----------
     Hay dos filas de doce puertos: «p» es el panel, arriba, y «s» el switch. Cada cable tiene dos
     puntas, y cada punta está en un puerto, en la mano o en el aire. El cable blanco grueso es el
     que trae Internet: una de sus puntas viene de la pared y no se mueve. */
  const X = (n) => 62 + 34 * n;
  const NUMEROS = Array.from({ length: 12 }, (_, i) => i + 1);

  const cables = [...armario.querySelectorAll('.cable')].map((g) => {
    const d = g.dataset;
    const subida = g.classList.contains('subida');
    const conectores = g.querySelectorAll('.conector');
    const punta = (fila, n, i) => ({
      fila, n, casa: { fila, n }, ultimo: { fila, n }, conector: conectores[i],
      en: 'puerto', x: 0, y: 0, giro: 0, tira: 0, vx: 0, vy: 0,
    });
    const c = {
      g, subida, nombre: d.nombre, h: +d.h, o: +d.o, t: +d.t, negocia: false, reloj: 0,
      x: 0, y: 0, vx: 0, vy: 0, // el vaivén del centro del cable
      trazos: g.querySelectorAll('path'),
      bandera: armario.querySelector(`[data-de="${d.nombre}"]`),
      puntas: subida
        ? [punta('s', +d.s, 0), { en: 'pared', x: 517, y: 344, giro: 180, tira: 0 }]
        : [punta('p', +d.p, 0), punta('s', +d.s, 1)],
    };
    if ('suelto' in d) Object.assign(c.puntas[1], { en: 'aire', fila: null, n: null });
    return c;
  });
  const cable = (nombre) => cables.find((c) => c.nombre === nombre);
  const subida = cables.find((c) => c.subida);

  /* Dónde queda una punta enchufada y hacia dónde sale su cable: 0 hacia abajo, 180 hacia arriba */
  const sitio = (c, fila, n) => (
    fila === 'p' ? { x: X(n), y: 98, giro: 0 }
    : c.subida ? { x: X(n), y: 252, giro: 0 }
    : { x: X(n), y: 231, giro: 180 });

  /* Dónde cuelga una punta suelta, según lo que la sujeta */
  const cuelga = (c, otra) => {
    if (c.subida) return { x: 489, y: 446 };
    const lado = otra.x > 280 ? -1 : 1;
    if (otra.en === 'mano') return { x: otra.x + 12 * lado, y: Math.min(otra.y + 150, 470) };
    return otra.fila === 'p' ? { x: otra.x + 8 * lado, y: 288 } : { x: otra.x + 25 * lado, y: 316 };
  };

  /* Qué hay en cada puerto */
  const ocupa = () => {
    const mapa = { p: {}, s: {} };
    for (const c of cables) c.puntas.forEach((p, i) => { if (p.fila) mapa[p.fila][p.n] = { c, p, otra: c.puntas[1 - i] }; });
    return mapa;
  };

  /* ---------- 2. Movimiento y dibujo ----------
     Cada cable es una curva con dos tiradores. Las puntas sueltas cuelgan como un péndulo; si se
     pide menos movimiento, caen y se quedan quietas. */
  const f = (v) => +v.toFixed(1);
  const dibuja = (c) => {
    const [a, b] = c.puntas;
    const mando = (p) => {
      const r = p.giro * Math.PI / 180;
      return [p.x - Math.sin(r) * p.tira + c.o + c.x, p.y + Math.cos(r) * p.tira + c.y];
    };
    const [x1, y1] = mando(a), [x2, y2] = mando(b);
    const d = `M${f(a.x)} ${f(a.y)}C${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)} ${f(b.x)} ${f(b.y)}`;
    for (const t of c.trazos) t.setAttribute('d', d);
    for (const { conector, x, y, giro, en } of c.puntas) {
      conector?.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(giro)})${en === 'mano' ? ' scale(1.4)' : ''}`);
      conector?.classList.toggle('puesto', en === 'puerto');
    }
    if (!c.bandera) return;
    const t = c.t, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    const bx = k[0] * a.x + k[1] * x1 + k[2] * x2 + k[3] * b.x;
    const by = k[0] * a.y + k[1] * y1 + k[2] * y2 + k[3] * b.y;
    c.bandera.setAttribute('transform', `translate(${f(bx)} ${f(by)}) rotate(${f(c.x * 0.4)})`);
  };

  const tirador = (c, p, otra) => {
    if (p.en === 'mano' || otra.en === 'mano') return limita(Math.hypot(p.x - otra.x, p.y - otra.y) * 0.45, 30, 95);
    if (p.en === 'aire') return otra.fila === 'p' ? 60 : 82;
    if (otra.en === 'aire') return p.fila === 'p' ? 60 : 78;
    return c.h + Math.max(0, Math.abs(p.x - otra.x) - 70) * 0.12;
  };
  const gira = (p, meta, paso) => {
    const falta = ((meta - p.giro) % 360 + 540) % 360 - 180;
    p.giro += falta * paso;
    return Math.abs(falta);
  };

  /* Un paso de 1/60 s. Devuelve si el cable sigue moviéndose. */
  const simula = (c) => {
    const suave = !mueve();
    c.vx = (c.vx - c.x * 0.05) * 0.94;
    c.vy = (c.vy - c.y * 0.07) * 0.92;
    c.x = limita(c.x + c.vx, -46, 46);
    c.y = limita(c.y + c.vy, -30, 30);
    let queda = Math.abs(c.x) + Math.abs(c.vx) + Math.abs(c.y) + Math.abs(c.vy);
    c.puntas.forEach((p, i) => {
      const otra = c.puntas[1 - i];
      if (p.en === 'puerto') {
        const s = sitio(c, p.fila, p.n);
        queda += Math.abs(s.x - p.x) + Math.abs(s.y - p.y) + gira(p, s.giro, 0.3);
        p.x += (s.x - p.x) * 0.3;
        p.y += (s.y - p.y) * 0.3;
      } else if (p.en === 'aire') {
        const r = cuelga(c, otra), dx = p.x - r.x;
        p.vx = (p.vx - dx * (suave ? 0.06 : 0.012)) * (suave ? 0.7 : 0.98);
        p.vy = (p.vy - (p.y - r.y + dx * dx / 320) * (suave ? 0.09 : 0.04)) * (suave ? 0.6 : 0.88);
        p.x += p.vx;
        p.y += p.vy;
        queda += Math.abs(dx) + Math.abs(p.y - r.y) + Math.abs(p.vx) + Math.abs(p.vy);
        queda += gira(p, Math.atan2(dx, -150) * 180 / Math.PI, 0.2);
      } else if (p.en === 'mano') {
        queda += gira(p, p.meta, 0.25);
      }
      const meta = tirador(c, p, otra);
      queda += Math.abs(meta - p.tira) * 0.2;
      p.tira += (meta - p.tira) * 0.25;
    });
    return queda > 0.2;
  };

  let cuadro = 0, antes = 0, resto = 0;
  const PASO = 1000 / 60;
  const anima = (ahora) => {
    resto = Math.min(resto + Math.max(0, ahora - antes), 100);
    antes = ahora;
    let vivos = true;
    for (; resto >= PASO; resto -= PASO) vivos = cables.map(simula).some(Boolean);
    cables.forEach(dibuja);
    cuadro = vivos ? requestAnimationFrame(anima) : 0;
  };
  const despierta = () => {
    if (cuadro) return;
    antes = performance.now();
    resto = PASO;
    cuadro = requestAnimationFrame(anima);
  };
  const empuja = (c, dx, dy) => { c.vx += dx; c.vy += dy; despierta(); };

  /* Posición de partida, sin animar */
  for (const c of cables) {
    c.puntas.forEach((p, i) => {
      if (p.en === 'puerto') Object.assign(p, sitio(c, p.fila, p.n));
      else if (p.en === 'aire') Object.assign(p, { giro: 180 }, cuelga(c, c.puntas[1 - i]));
    });
    c.puntas.forEach((p, i) => { p.tira = tirador(c, p, c.puntas[1 - i]); });
    dibuja(c);
  }

  /* ---------- 3. Qué alimenta cada puerto ----------
     Los números son los del panel. El 9 y el 12 no llevan a ningún sitio. */
  const servicios = {
    1: { nombre: 'Probar', seccion: 'probar' },
    2: { nombre: 'Proyectos', seccion: 'proyectos' },
    3: { nombre: 'Foto', clase: 'sin-foto', cae: 'La pantalla se queda sin señal.', vuelve: 'Vuelve la imagen.' },
    4: { nombre: 'Trayectoria', seccion: 'trayectoria' },
    5: { nombre: 'Aptitudes', seccion: 'aptitudes' },
    6: { nombre: 'Diseño', clase: 'sin-diseno', cae: 'La página se queda sin diseño: ni colores ni letra.', vuelve: 'Vuelven los colores y la letra.' },
    7: { nombre: 'Luz', clase: 'sin-luz', cae: `Se ha ido la luz. Busca el cable con la linterna, o ${conRaton ? 'pulsa Esc' : 'toca «Conectar todo»'}.`, vuelve: 'Vuelve la luz.' },
    8: { nombre: 'Prácticas', seccion: 'practicas' },
    10: { nombre: 'Contacto', seccion: 'contacto' },
    11: { nombre: 'Servidor', clase: 'sin-servidor', cae: 'El servidor se apaga.', vuelve: 'Servidor encendido.' },
  };
  const motivos = {
    suelto: 'Su cable está suelto en el armario de la portada.',
    panel: 'Su cable vuelve al panel en vez de ir al switch.',
    puerto: 'El cable está bien puesto, pero ese puerto del switch no responde.',
    bucle: 'Hay un cable con las dos puntas en el switch y la red está saturada.',
    internet: 'Falta el cable blanco, el que trae Internet desde la pared.',
  };
  for (const s of Object.values(servicios)) {
    if (!s.seccion) continue;
    s.zona = document.getElementById(s.seccion);
    s.enlace = document.querySelector(`#menu a[href="#${s.seccion}"]`);
  }

  const leds = [...armario.querySelectorAll('.leds.switch circle')];
  const averiados = new Set(); // puertos del switch que no funcionan
  let caidas = {}, habia = { internet: true, bucle: false }, callado = true;

  /* Si una sección pierde la conexión, en su lugar aparece este aviso */
  const avisa = (n, s, motivo) => {
    s.zona.classList.toggle('sin-red', !!motivo);
    s.enlace.classList.toggle('caido', !!motivo);
    if (!motivo) { s.aviso?.remove(); return; }
    s.aviso ??= Object.assign(document.createElement('div'), { className: 'aviso-red' });
    const { cssText } = cables.find((c) => c.puntas[0].casa.fila === 'p' && c.puntas[0].casa.n === +n).g.style;
    s.aviso.innerHTML = `<svg viewBox="0 0 230 60" aria-hidden="true" focusable="false" style="${cssText}"><use href="#rj45" x="0" y="4" width="56" height="52"/><path class="color" d="M140 30C178 30 176 48 224 48"/><g transform="translate(142 30) rotate(-90) scale(1.9)"><use href="#clavija"/><rect class="bota" x="-7" y="-14" width="14" height="18" rx="3"/></g></svg>
      <div><p class="titular">${s.nombre} no tiene conexión</p><p>${motivos[motivo]}</p></div>
      <button class="boton" type="button">Volver a conectarla</button>`;
    s.aviso.querySelector('button').onclick = () => { arregla(n); s.enlace.focus({ preventScroll: true }); };
    s.zona.append(s.aviso);
  };

  const evalua = () => {
    const bocas = ocupa();
    const [blanco] = subida.puntas;
    const internet = blanco.fila === 's' && !subida.negocia && !averiados.has(blanco.n);
    const lazo = cables.find((c) => c.puntas.every((p) => p.fila === 's'));
    const bucle = !!lazo;

    if (bucle !== habia.bucle) {
      if (bucle) escribe(`Bucle: el mismo cable en los puertos ${lazo.puntas[0].n} y ${lazo.puntas[1].n} del switch. Se cae toda la red.`, 'mal');
      else escribe('Se acabó el bucle. Vuelve la red.', 'bien');
    }
    if (internet !== habia.internet && !(blanco.fila === 's' && subida.negocia)) {
      escribe(internet ? 'Vuelve Internet.' : 'Sin Internet. El cable blanco viene de la pared y alimenta toda la página.', internet ? 'bien' : 'mal');
      habia.internet = internet;
    }
    habia.bucle = bucle;

    for (const [n, s] of Object.entries(servicios)) {
      const { c, otra } = bocas.p[n] ?? {};
      const propio = !otra || otra.en !== 'puerto' ? 'suelto'
        : otra.fila === 'p' ? 'panel'
        : c.negocia ? 'negocia'
        : averiados.has(otra.n) ? 'puerto' : '';
      const motivo = (s.seccion && bucle && 'bucle') || propio || (s.seccion && !internet && 'internet') || '';
      const era = caidas[n] ?? { propio: '', motivo: '' };
      if (motivo === 'negocia') continue;
      if (!!propio !== !!era.propio) {
        const que = s.seccion ? `La sección ${s.nombre} ${propio ? 'se queda sin' : 'vuelve a tener'} conexión.` : propio ? s.cae : s.vuelve;
        escribe(`Puerto ${n}: ${propio ? 'sin enlace' : 'enlace'}. ${que}`, propio ? 'mal' : 'bien');
      }
      if (motivo !== era.motivo) {
        if (s.seccion) avisa(n, s, motivo);
        else raiz.classList.toggle(s.clase, !!motivo);
      }
      caidas[n] = { propio, motivo };
    }

    leds.forEach((led, i) => {
      const { c, otra } = bocas.s[i + 1] ?? {};
      const llega = c && !averiados.has(i + 1) && (c.subida || (otra.fila === 'p' && servicios[otra.n]) || otra.fila === 's');
      led.setAttribute('class', !llega ? 'apagado' : bucle ? 'tormenta' : c.negocia ? 'ambar' : '');
    });
    compruebaAveria(!bucle && internet && Object.values(caidas).every((x) => !x.motivo) && !cables.some((c) => c.negocia));
  };

  /* ---------- 4. Quitar y poner ---------- */
  const libre = (fila, n) => !ocupa()[fila][n];
  const libres = () => { const m = ocupa(); return ['p', 's'].flatMap((fila) => NUMEROS.filter((n) => !m[fila][n]).map((n) => ({ fila, n }))); };

  const saca = (c, p, en) => {
    clearTimeout(c.reloj);
    c.negocia = false;
    Object.assign(p, { en, fila: null, n: null });
    p.conector.querySelector('.aro')?.remove();
    despierta();
  };
  const mete = (c, p, fila, n) => {
    Object.assign(p, { en: 'puerto', fila, n, ultimo: { fila, n }, vx: 0, vy: 0 });
    p.conector.querySelector('.aro')?.remove();
    if (mueve()) empuja(c, (n % 2 ? 1 : -1) * 2.4, 1.6);
    clearTimeout(c.reloj);
    if (c.puntas.every((q) => q.en !== 'aire')) {
      c.negocia = true; // la luz del puerto se pone ámbar un momento, como en un switch de verdad
      c.reloj = setTimeout(() => {
        c.negocia = false;
        const [a, b] = c.puntas, panel = [a, b].find((q) => q.fila === 'p');
        if (a.fila === 'p' && b.fila === 'p') escribe(`Puertos ${a.n} y ${b.n} del panel, unidos entre sí. Así no llega al switch.`, 'mal');
        else if (panel && !servicios[panel.n]) escribe(`Puerto ${panel.n} del panel: ahí no hay nada conectado.`);
        evalua();
      }, 450);
    }
    despierta();
  };

  /* Deja un cable bien puesto: la punta de arriba en su puerto y la de abajo en uno que funcione */
  const vuelve = (c) => {
    const puerto = NUMEROS.filter((n) => libre('s', n) && !averiados.has(n));
    for (const p of c.puntas) {
      if (p.en === 'pared') continue;
      const { fila, n } = p.casa;
      if (fila === 'p') {
        if (p.fila === 'p' && p.n === n) continue;
        if (!libre('p', n)) return todo();
        mete(c, p, 'p', n);
      } else if (p.fila !== 's' || averiados.has(p.n)) {
        const hueco = puerto.includes(n) ? n : puerto[0];
        if (!hueco) return todo();
        mete(c, p, 's', hueco);
      }
    }
    evalua();
  };
  const arregla = (n) => {
    const lazo = cables.find((c) => c.puntas.every((p) => p.fila === 's'));
    if (lazo) vuelve(lazo);
    if (subida.puntas[0].fila !== 's') vuelve(subida);
    vuelve(cables.find((c) => c.puntas[0].casa.fila === 'p' && c.puntas[0].casa.n === +n));
  };
  const todo = () => {
    averiados.clear();
    const mueven = cables.flatMap((c) => c.puntas.filter((p) => p.casa && (p.fila !== p.casa.fila || p.n !== p.casa.n)).map((p) => [c, p]));
    for (const [c, p] of mueven) saca(c, p, 'aire');
    for (const [c, p] of mueven) mete(c, p, p.casa.fila, p.casa.n);
    evalua();
    return mueven.length;
  };

  /* Los 24 puertos se iluminan mientras llevas una clavija en la mano */
  const SVG = 'http://www.w3.org/2000/svg';
  const crea = (nombre, datos) => { const e = document.createElementNS(SVG, nombre); for (const k in datos) e.setAttribute(k, datos[k]); return e; };
  const marcas = crea('g', { class: 'marcas' });
  const marca = {};
  for (const fila of ['p', 's']) {
    for (const n of NUMEROS) marcas.append(marca[fila + n] = crea('rect', { x: X(n) - 13, y: fila === 'p' ? 76 : 231, width: 26, height: 24, rx: 3 }));
  }
  armario.querySelector('.cable').before(marcas);
  const primeraBandera = armario.querySelector('.bandera');

  const punto = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(armario.getScreenCTM().inverse());
  let mano = null, raton = null;

  armario.addEventListener('pointerdown', (e) => {
    const conector = e.target.closest?.('.conector');
    if (!conector || e.button || mano) return;
    e.preventDefault();
    const c = cables.find((x) => x.puntas.some((p) => p.conector === conector));
    const p = c.puntas.find((x) => x.conector === conector), q = punto(e);
    try { armario.setPointerCapture(e.pointerId); } catch { /* el puntero ya no está */ }
    mano = { c, p, otra: c.puntas.find((x) => x !== p), id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: p.x - q.x, dy: p.y - q.y, alza: e.pointerType === 'mouse' ? 0 : 34, coge: false };
  });

  /* Safari no hace caso de «touch-action» dentro de un SVG: sin esto, el dedo movería la página */
  armario.addEventListener('touchstart', (e) => { if (e.target.closest?.('.conector')) e.preventDefault(); }, { passive: false });

  armario.addEventListener('pointermove', (e) => {
    const q = punto(e);
    if (!mano) { roza(q); return; }
    if (e.pointerId !== mano.id) return;
    const { c, p, otra } = mano;
    if (!mano.coge) {
      if (Math.hypot(e.clientX - mano.x0, e.clientY - mano.y0) < 4) return;
      mano.coge = true;
      mano.lado = otra.x < p.x ? 1 : -1;
      saca(c, p, 'mano');
      p.meta = p.giro;
      armario.append(c.g); // por encima de todo mientras se mueve
      armario.classList.add('cogiendo');
      mano.libres = libres().map((b) => ({ ...b, ...sitio(c, b.fila, b.n) }));
      for (const b of mano.libres) marca[b.fila + b.n].classList.add('libre');
      evalua();
    }
    /* con el dedo, la clavija va un poco por encima para que se vea */
    let x = q.x + mano.dx, y = q.y + mano.dy - mano.alza;
    const largo = c.subida ? 470 : 430, lejos = Math.hypot(x - otra.x, y - otra.y);
    if (lejos > largo) { x = otra.x + (x - otra.x) * largo / lejos; y = otra.y + (y - otra.y) * largo / lejos; }
    x = limita(x, 14, 546);
    y = limita(y, 40, 500);
    const cerca = mano.libres.map((b) => ({ ...b, d: Math.hypot(b.x - x, (b.y - y) * 0.8) })).sort((a, b) => a.d - b.d)[0];
    const diana = cerca?.d < (mano.alza ? 40 : 32) ? cerca : null;
    if (diana?.n !== mano.diana?.n || diana?.fila !== mano.diana?.fila) {
      if (mano.diana) marca[mano.diana.fila + mano.diana.n].classList.remove('diana');
      if (diana) marca[diana.fila + diana.n].classList.add('diana');
      mano.diana = diana;
    }
    if (diana) { x += (diana.x - x) * 0.75; y += (diana.y - y) * 0.75; } // el puerto tira de la clavija
    p.vx = limita((x - p.x) * 0.6, -14, 14);
    p.vy = limita((y - p.y) * 0.6, -14, 14);
    p.x = x;
    p.y = y;
    const sube = limita((y - (c.subida ? 300 : 125)) / 80, 0, 1);
    if (sube < 0.05 || sube > 0.95) mano.lado = otra.x < x ? 1 : -1;
    p.meta = diana ? diana.giro : 180 * sube * mano.lado;
    despierta();
  });

  const suelta = (e) => {
    if (!mano || e.pointerId !== mano.id) return;
    const { c, p, otra, coge, diana } = mano;
    mano = null;
    if (!coge) {
      if (e.type === 'pointerup') alterna(c, p, otra); // un toque sin arrastrar también vale
      return;
    }
    armario.classList.remove('cogiendo');
    for (const m of Object.values(marca)) m.removeAttribute('class');
    primeraBandera.before(c.g);
    if (diana) mete(c, p, diana.fila, diana.n);
    else if (otra.en === 'aire') { escribe('Deja al menos una punta enchufada.'); mete(c, p, p.ultimo.fila, p.ultimo.n); }
    else p.en = 'aire';
    evalua();
    despierta();
  };
  armario.addEventListener('pointerup', suelta);
  armario.addEventListener('pointercancel', suelta);

  const alterna = (c, p, otra) => {
    if (p.en === 'aire') {
      const hueco = libre(p.ultimo.fila, p.ultimo.n) ? p.ultimo : libres().find((b) => b.fila === 's' || c.subida);
      if (hueco) mete(c, p, hueco.fila, hueco.n);
    } else if (otra.en === 'aire') escribe('Deja al menos una punta enchufada.');
    else saca(c, p, 'aire');
    evalua();
  };

  /* Al pasar el ratón, los cables se apartan; al bajar la página, se balancean */
  const roza = (q) => {
    if (raton) {
      const fuerza = mueve() ? 1 : 0.5, dx = q.x - raton.x, dy = q.y - raton.y;
      for (const c of cables) {
        const [a, b] = c.puntas;
        if (!c.subida && q.y > 104 && q.y < 226) {
          const cerca = 1 - Math.abs(q.x - (a.x + b.x) / 2 - c.x * 0.75) / 34;
          if (cerca > 0) empuja(c, limita(dx * 0.16, -4, 4) * cerca * fuerza, limita(dy * 0.1, -2.5, 2.5) * cerca * fuerza);
        }
        for (const p of c.puntas) {
          if (p.en === 'aire' && Math.hypot(q.x - p.x, q.y - p.y) < 26) { p.vx += limita(dx * 0.12, -3, 3) * fuerza; despierta(); }
        }
      }
    }
    raton = q;
  };
  armario.addEventListener('pointerleave', () => { raton = null; });

  let alto = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - alto;
    alto = scrollY;
    if (!mueve() || scrollY > innerHeight * 1.4) return;
    cables.forEach((c, i) => empuja(c, limita(d * 0.012, -0.9, 0.9) * (i % 2 ? 1 : -1), limita(-d * 0.02, -1.4, 1.4)));
  }, { passive: true });

  /* Sin luz solo se ve lo que alumbra la linterna, que va con el puntero o con el foco del teclado */
  const apagon = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'apagon' }));
  const alumbra = (x, y) => { apagon.style.setProperty('--x', `${x}px`); apagon.style.setProperty('--y', `${y}px`); };
  for (const tipo of ['pointermove', 'pointerdown']) addEventListener(tipo, (e) => alumbra(e.clientX, e.clientY), { passive: true });
  addEventListener('focusin', (e) => {
    if (!raiz.classList.contains('sin-luz')) return;
    const r = e.target.getBoundingClientRect();
    alumbra(r.left + Math.min(r.width / 2, 200), r.top + r.height / 2);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && raiz.classList.contains('sin-luz')) vuelve(cable('luz')); });

  /* ---------- 5. Averías ----------
     Cada una estropea algo, y se da por resuelta cuando todo vuelve a funcionar. */
  const secciones = ['proyectos', 'trayectoria', 'aptitudes', 'prácticas', 'contacto'];
  const titulo = (nombre) => servicios[cable(nombre).puntas[0].casa.n].nombre;
  const averias = [
    (c) => {
      saca(c, c.puntas[1], 'aire');
      return { aviso: `En ${titulo(c.nombre)} no carga nada.`, pista: 'mira si cuelga algún cable.', era: 'Era un cable suelto.' };
    },
    () => {
      saca(cable('luz'), cable('luz').puntas[1], 'aire');
      return { aviso: 'Se ha ido la luz.', pista: 'la linterna va contigo. Busca un cable amarillo que cuelga.', era: 'Era el cable amarillo.' };
    },
    (c) => {
      saca(c, c.puntas[1], 'aire');
      mete(c, c.puntas[1], 'p', 9);
      return { aviso: `${titulo(c.nombre)} no tiene red, y su cable está puesto por los dos lados.`, pista: 'sigue el cable de punta a punta. ¿Llega al switch?', era: 'Era un cable que volvía al panel sin pasar por el switch.' };
    },
    (c) => {
      saca(c, c.puntas[0], 'aire');
      mete(c, c.puntas[0], 's', NUMEROS.find((n) => libre('s', n)));
      return { aviso: 'No va nada y todas las luces parpadean a la vez.', pista: 'busca un cable con las dos puntas en el switch.', era: 'Era un bucle: un cable con las dos puntas en el switch.' };
    },
    (c) => {
      const { n } = c.puntas[1];
      averiados.add(n);
      return { aviso: `El cable de ${titulo(c.nombre)} está bien puesto y sigue sin haber red.`, pista: 'fíjate en qué luz del switch está apagada y prueba con otro puerto.', era: `Era el puerto ${n} del switch, que está estropeado.` };
    },
    () => {
      saca(subida, subida.puntas[0], 'aire');
      return { aviso: 'Nadie tiene Internet.', pista: 'mira el cable blanco de la derecha.', era: 'Era el cable blanco, el que viene de la pared.' };
    },
  ];
  let averia = null, siguiente = 0, resueltas = 0, relojPista = 0;

  const provoca = () => {
    callado = true;
    todo();
    for (const c of cables) { clearTimeout(c.reloj); c.negocia = false; }
    evalua();
    averia = averias[siguiente % averias.length](cable(secciones[siguiente % secciones.length]));
    for (const c of cables) { clearTimeout(c.reloj); c.negocia = false; }
    evalua();
    callado = false;
    averia.desde = performance.now();
    escribe(`Aviso: «${averia.aviso}»`, 'aviso');
    clearTimeout(relojPista);
    relojPista = setTimeout(() => { if (averia) escribe(`Pista: ${averia.pista}`); }, 20000);
    despierta();
  };
  const compruebaAveria = (sano) => {
    if (!averia?.desde || !sano) return;
    const segundos = Math.max(1, Math.round((performance.now() - averia.desde) / 1000));
    clearTimeout(relojPista);
    escribe(`Arreglado en ${segundos} s. ${averia.era}`, 'bien');
    averia = null;
    averiados.clear();
    siguiente += 1;
    resueltas += 1;
    if (resueltas === averias.length) escribe('Las seis averías resueltas. Ya sabes en qué consiste mi trabajo.', 'bien');
    botonAveria.textContent = 'Otra avería';
  };

  /* ---------- 6. Terminal ----------
     Cuenta lo que pasa en el armario y también acepta órdenes, así que todo se puede hacer con el teclado. */
  const salida = terminal.querySelector('.salida');
  const entrada = terminal.querySelector('input');
  const botonAveria = terminal.querySelector('[data-orden="averia"]');
  const escribe = (texto, clase = '') => {
    if (callado) return;
    salida.append(Object.assign(document.createElement('p'), { textContent: texto, className: clase }));
    while (salida.children.length > 80) salida.firstChild.remove();
    salida.scrollTop = salida.scrollHeight;
  };
  const llano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cual = (t) => (/^\d+$/.test(t) ? ocupa().p[t]?.c ?? cables.find((c) => c.puntas[0].casa.n === +t && !c.subida) : cables.find((c) => llano(c.nombre) === t));

  const ordenes = {
    ayuda: () => escribe([
      'cables         qué hay en cada puerto',
      'quita luz      desenchufa un cable (nombre o número)',
      'pon luz        lo vuelve a enchufar',
      'averia         provoca una avería para que la arregles',
      'todo           lo conecta todo',
      'ping           prueba la conexión',
      'cv             descarga mi currículum de sistemas',
      'cv desarrollo  descarga el de desarrollo',
      'quien          quién soy',
      'contacto       cómo escribirme',
      'limpia         borra esta pantalla',
    ].join('\n')),
    cables: () => escribe(cables.filter((c) => !c.subida).concat(subida).sort((a, b) => (a.puntas[0].casa.fila === 's') - (b.puntas[0].casa.fila === 's') || a.puntas[0].casa.n - b.puntas[0].casa.n).map((c) => {
      const donde = (p) => (p.en === 'pared' ? 'pared' : p.fila ? `${p.fila === 'p' ? 'panel' : 'switch'} ${p.n}` : 'suelto');
      return `${c.nombre.padEnd(12)}${donde(c.puntas[c.subida ? 1 : 0]).padEnd(10)}${donde(c.puntas[c.subida ? 0 : 1])}`;
    }).join('\n')),
    quita: (que) => {
      const c = cual(que);
      if (!c) return escribe('¿Qué cable? Escribe, por ejemplo, «quita luz».');
      const p = c.puntas[c.subida ? 0 : 1];
      if (c.puntas.some((q) => q.en === 'aire')) return escribe('Ese ya está suelto.');
      saca(c, p, 'aire');
      evalua();
    },
    pon: (que) => {
      const c = cual(que);
      if (!c) return escribe('¿Qué cable? Escribe, por ejemplo, «pon luz».');
      vuelve(c);
    },
    averia: () => provoca(),
    todo: () => {
      clearTimeout(relojPista);
      averia = null;
      callado = true;
      const cambios = todo();
      setTimeout(() => { callado = false; escribe(cambios ? 'Todo conectado.' : 'Ya estaba todo conectado.', 'bien'); }, 480);
    },
    ping: async () => {
      if (!habia.internet || habia.bucle) return escribe('Tiempo de espera agotado. ¿Está puesto el cable blanco?', 'mal');
      for (let i = 0; i < 3; i++) {
        const t = performance.now();
        try { await fetch(`favicon.svg?${Date.now()}`, { cache: 'no-store' }); } catch { return escribe('Sin respuesta.', 'mal'); }
        escribe(`Respuesta de ${location.host}: ${Math.max(1, Math.round(performance.now() - t))} ms`);
      }
    },
    cv: (que = '') => {
      const des = que.startsWith('des');
      document.querySelector(des ? '[data-cv-desarrollo]' : '[data-cv]').click();
      escribe(`Currículum de ${des ? 'desarrollo' : 'sistemas'} descargado.`);
    },
    quien: () => escribe(`${document.querySelector('h1').textContent}. ${document.querySelector('.rol').textContent}.`),
    contacto: () => escribe([...document.querySelectorAll('.contacto .correo a, .contacto .enlaces a:not([download])')].map((a) => (a.closest('.correo') ? a.textContent : decodeURI(a.href))).join('\n')),
    limpia: () => salida.replaceChildren(),
    sudo: () => escribe('No tienes permiso para eso. Se lo diré a Juan.', 'mal'),
  };
  const otras = { help: 'ayuda', '?': 'ayuda', clear: 'limpia', cls: 'limpia', show: 'cables', ls: 'cables', whoami: 'quien', reset: 'todo', conecta: 'pon', desconecta: 'quita', enchufa: 'pon', desenchufa: 'quita', curriculum: 'cv' };

  const manda = (texto) => {
    const [primera, ...lo] = llano(texto.trim()).split(/\s+/);
    if (!primera) return;
    escribe(`armario> ${texto.trim()}`, 'orden');
    const nombre = Object.hasOwn(otras, primera) ? otras[primera] : primera;
    if (Object.hasOwn(ordenes, nombre)) ordenes[nombre](lo.join(' '));
    else escribe(`No conozco «${primera}». Escribe ayuda.`);
  };

  const historia = [];
  let vista = 0;
  terminal.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (entrada.value.trim()) historia.push(entrada.value);
    vista = historia.length;
    manda(entrada.value);
    entrada.value = '';
  });
  entrada.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    vista = limita(vista + (e.key === 'ArrowUp' ? -1 : 1), 0, historia.length);
    entrada.value = historia[vista] ?? '';
  });
  terminal.addEventListener('click', (e) => {
    const { orden } = e.target.dataset;
    if (orden) manda(orden);
    else if (e.target === salida && !getSelection().toString() && conRaton) entrada.focus({ preventScroll: true });
  });

  /* ---------- Arranque: falta un cable por enchufar ---------- */
  evalua();
  callado = false;
  terminal.hidden = false;
  escribe('El servidor está apagado: su cable azul cuelga suelto. Enchúfalo en un puerto libre del switch.', 'aviso');
  const saludo = () => {
    if (raiz.classList.contains('sin-servidor')) return;
    vigia.disconnect();
    escribe('Cada cable alimenta algo de esta página. Tira de otro y mira qué deja de ir.');
  };
  const vigia = new MutationObserver(saludo);
  vigia.observe(raiz, { attributeFilter: ['class'] });

  const punta = cable('servidor').puntas[1];
  punta.conector.prepend(crea('circle', { class: 'aro', cy: -12, r: 24 }));
  if (mueve()) { punta.vx = 3; cables.forEach((c, i) => empuja(c, (i % 2 ? 1 : -1) * (2 + (i % 4)), 1.5)); }
}
