# Portfolio de Juan Agustín Muñoz Ramírez

Se ve en <https://juaanmr.github.io/>. Es HTML, CSS y JavaScript, sin nada que instalar ni compilar. Lo que se sube a `main` se publica solo en un par de minutos.

| Fichero | Qué tiene |
| --- | --- |
| `index.html` | Todo el contenido |
| `estilos.css` | Colores, letra y diseño, con un índice al principio |
| `armario.js` | El armario de la portada: cables que se quitan y se ponen, averías y terminal |
| `portfolio.js` | Consola para probar las webs, menú del móvil, visor de capturas y botón de movimiento |
| `404.html` | Lo que sale cuando una dirección no existe. Lleva dentro sus estilos y su JavaScript |
| `cv/` | Los dos currículums, en web y en PDF. `cv/index.html` es el de sistemas y `cv/desarrollo/`, el de desarrollo |
| `letra/` | La letra, [Archivo](https://fonts.google.com/specimen/Archivo), con su licencia |
| `img/` | Las capturas de los proyectos, cada una en varios tamaños |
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

**Añadir un trabajo o un estudio.** Cámbialo en la página y en los dos currículums. En `index.html`, copia un bloque `<li>` de la sección «Trayectoria». Su barra se coloca con dos números, `--i` (inicio) y `--f` (fin), que son meses contados desde septiembre de 2020. Por ejemplo, marzo de 2026 es el 66. Para algo que sigue en curso, usa `--f:var(--hoy)`.

**Añadir un caso de sistemas.** Copia un `<article>` de «Casos de sistemas», al final de esa misma sección, y cambia sus tres partes: el problema, qué hiciste y cómo quedó.

**Cambiar una aptitud.** Son las filas de la tabla «Aptitudes». En la última celda va un `<span>` por cada sitio donde la has usado.

**Añadir una práctica o un certificado.** Copia una línea `<li>` y cambia el enlace y el texto. Los que están dentro de `<details>` salen plegados: si añades uno ahí, cambia también el número del botón («Ver las otras nueve»).

**Rehacer un PDF del currículum.** Cambia `cv/index.html` o `cv/desarrollo/index.html`, ábrelo en Chrome, pulsa Ctrl+P, elige «Guardar como PDF» y sustituye el suyo en `cv/`. Tiene que caber en una página.

**Añadir una web a la consola.** Copia un bloque `<div class="puerto">` de la sección «Prueba las webs» y cambia los enlaces. Tienen que ser páginas de esta misma web.

**Cambiar una captura.** Sustituye todos sus tamaños en `img/`, sin cambiarles el nombre. La grande mide 1440 × 900. Las demás llevan su ancho en el nombre (`-960`, `-480`, `-320`), menos la `-m`, que mide 720. El navegador elige la que necesita.

**Cambiar la foto.** Es `img/juan.webp`, de 600 × 464.
