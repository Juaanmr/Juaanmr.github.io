# Portfolio de Juan Agustín Muñoz Ramírez

Se ve en <https://juaanmr.github.io/>. Es HTML, CSS y JavaScript, sin nada que instalar ni compilar.

| Fichero | Qué tiene |
| --- | --- |
| `index.html` | Todo el contenido |
| `estilos.css` | Colores, letra y diseño, con un índice al principio |
| `portfolio.js` | Lo que se mueve: cables, consola para probar las webs, menú del móvil y visor de capturas |
| `img/` | Capturas de los proyectos, en grande y en pequeño (`-m`) |
| `demos/` | Las cuatro webs que se pueden probar |
| `practicas/mi-primera-pagina/` | La página que había aquí antes, sin cambios |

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

**Añadir un trabajo o un estudio.** Copia un bloque `<li>` de la sección «Trayectoria». Su barra se coloca con dos números, `--i` (inicio) y `--f` (fin), que son meses contados desde septiembre de 2020. Por ejemplo, marzo de 2026 es el 66. Para algo que sigue en curso, usa `--f:var(--hoy)`.

**Añadir una web a la consola.** Copia un bloque `<div class="puerto">` de la sección «Prueba las webs» y cambia los enlaces. Tienen que ser páginas de esta misma web.

**Cambiar una captura.** Guarda la imagen en `img/` con el mismo nombre: 1440 × 900 la grande y 720 × 450 la pequeña.

**Cambiar la foto.** Es `img/juan.webp`, de 760 × 588.
