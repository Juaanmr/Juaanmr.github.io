# Portfolio de Juan Agustín Muñoz Ramírez

Se ve en <https://juaanmr.github.io/>. Es HTML, CSS y JavaScript, sin nada que instalar ni compilar.

| Fichero | Qué tiene |
| --- | --- |
| `index.html` | Todo el contenido |
| `estilos.css` | Colores, letra y diseño, con un índice al principio |
| `armario.js` | El armario de la portada: cables que se quitan y se ponen, averías y terminal |
| `portfolio.js` | Consola para probar las webs, menú del móvil, visor de capturas y botón de movimiento |
| `cv/` | El currículum, en web y en PDF |
| `img/` | Capturas de los proyectos, en grande y en pequeño (`-m`) |
| `demos/` | Las cuatro webs que se pueden probar |
| `practicas/mi-primera-pagina/` | La página que había aquí antes, sin cambios |

## Cómo funciona el armario

Cada puerto del panel alimenta algo de la página, y al quitar su cable eso deja de funcionar:

| Puerto | Qué alimenta | Al quitarlo |
| --- | --- | --- |
| 1, 2, 4, 5, 8 y 10 | Una sección de la página | La sección se queda sin conexión |
| 3 | La pantalla con la foto | «Sin señal» |
| 6 | El diseño | La página pierde los colores y la letra |
| 7 | La luz | Se queda a oscuras, con una linterna |
| 11 | El servidor | Se apagan sus discos |
| 9 y 12 | Nada | |

El cable blanco trae Internet: si se quita, caen todas las secciones. Un cable con las dos puntas en el switch hace un bucle y también las tira todas. Al entrar, el cable del servidor está suelto a propósito.

El terminal acepta órdenes (`ayuda` las enseña), así que todo se puede hacer también con el teclado. Las averías están en la lista `averias` de `armario.js`, y lo que alimenta cada puerto, en `servicios`.

Los cables están dibujados en `index.html`. En cada uno, `data-p` es su puerto del panel, `data-s` el del switch y `data-suelto` lo deja colgando al empezar.

## Cómo funcionan las demos

Pixelea, AHM y Visión de Fe están hechas con PHP y MySQL, y GitHub Pages solo sirve ficheros. Por eso `demos/` guarda sus páginas ya montadas, y lo que hacía el servidor (formularios, carrito, inicio de sesión y panel) lo hace JavaScript en el navegador, con datos de ejemplo. Lo que alguien escribe al probarlas se queda en su navegador: no se envía nada.

| Fichero | Qué hace |
| --- | --- |
| `demos/motor.js` | Lo común a todas: guardar datos, recoger formularios y mostrar avisos |
| `demos/<web>/datos.js` | Los datos de ejemplo con los que empieza |
| `demos/<web>/servidor.js` | Lo que en esa web hacía el PHP |

Son una copia: si cambia el proyecto original, la demo no cambia sola.

## Cambios habituales

**Añadir una práctica.** Copia una línea `<li>` de la sección «Prácticas» de `index.html` y cambia el enlace y el texto.

**Cambiar una aptitud.** Son las filas de la tabla «Aptitudes». Las celdas con la clase `si` llevan la luz verde encendida.

**Añadir un trabajo o un estudio.** Cámbialo también en `cv/index.html`. En la página, copia un bloque `<li>` de la sección «Trayectoria». Su barra se coloca con dos números, `--i` (inicio) y `--f` (fin), que son meses contados desde septiembre de 2020. Por ejemplo, marzo de 2026 es el 66. Para algo que sigue en curso, usa `--f:var(--hoy)`.

**Rehacer el PDF del currículum.** Cambia `cv/index.html`, ábrelo en Chrome, pulsa Ctrl+P, elige «Guardar como PDF» y sustituye el que hay en `cv/`. Tiene que caber en una página.

**Añadir una web a la consola.** Copia un bloque `<div class="puerto">` de la sección «Prueba las webs» y cambia los enlaces. Tienen que ser páginas de esta misma web.

**Cambiar una captura.** Guarda la imagen en `img/` con el mismo nombre: 1440 × 900 la grande y 720 × 450 la pequeña.

**Cambiar la foto.** Es `img/juan.webp`, de 760 × 588.
