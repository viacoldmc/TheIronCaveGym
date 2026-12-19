# The Iron Cave

Sitio de demostración de un gimnasio ficticio. Todo lo que aparece (nombre, dirección, correo, planes, precios, clases y horarios) es inventado. Ningún botón compra, reserva ni inscribe a nadie, y el sitio no envía datos a ningún servidor.

Es un sitio estático: HTML, CSS y JavaScript sin paso de compilación y sin dependencias.

## Cómo abrirlo

Sírvelo con cualquier servidor de archivos estáticos desde esta carpeta. Abrir `index.html` con doble clic puede funcionar, pero algunos navegadores bloquean parte de las funciones cuando la página viene de `file://`.

```powershell
python -m http.server 5173
```

Luego abre `http://localhost:5173`. Si prefieres Node: `npx serve`.

Para correr las pruebas de los cálculos (IMC, macros, 1RM y rachas) y la revisión de los horarios:

```powershell
node tests/calc.test.js
```

## Qué incluye

| Parte | Dónde vive |
| --- | --- |
| Inicio con imagen o video, logo y avisos de demostración | `index.html`, `js/hero.js`, `css/layout.css` |
| Entrada animada (al cargar y al pasar entre la landing y Mi Cueva) | `index.html` (`#intro`), `js/intro.js`, `css/intro.css` |
| Croquis interactivo de dos plantas | `js/map.js`, `js/data/zones.js`, `css/map.css` |
| Planes mensuales y simulación de solicitud | `js/plans.js`, `js/data/plans.js`, `css/plans.css` |
| Sala de clases mixtas y horarios | `js/classes.js`, `js/data/schedule.js`, `css/schedule.css` |
| Acceso destacado a Mi Cueva (botón grande entre Clases y Visítanos) | `index.html` (`#cueva`), `css/layout.css` (`.cueva-cta`) |
| Mi Cueva (área personal) | `js/tool-*.js`, `js/wizard.js`, `js/fields.js`, `js/store.js`, `css/personal.css`, `css/forms.css` |
| Fórmulas y reglas de racha (sin interfaz) | `js/calc.js`, `tests/calc.test.js` |

Orden de la página: inicio, instalaciones, planes, clases, acceso a Mi Cueva y visítanos. Rutas: `#inicio`, `#instalaciones`, `#planes`, `#clases`, `#cueva`, `#visitanos` y, para el área personal, `#/mi-cueva` con `/asistencia`, `/macros`, `/imc`, `/rm1` y `/datos`.

## Dónde cambiar el contenido

Todo lo que se actualiza con frecuencia está en `js/data/`. No hay que tocar el código de las pantallas.

- **`gym.js`**: nombre, dirección, correo, horario de apertura, textos de aviso de demostración y configuración del video del hero.
- **`plans.js`**: moneda, los planes y las filas de la comparación. Cada plan lleva `tagline` (una frase) y `points` (tres puntos cortos) para su tarjeta; el detalle y la comparación salen de las filas. En cada fila, `true` muestra una marca, `false` un guion y un texto muestra la condición. Un texto o una etiqueta puede darse como `['texto largo', 'texto corto']`: el corto se usa en la comparación en teléfono, donde cada plan mide unos 60 px de ancho. `node tests/calc.test.js` avisa si a un plan le falta frase, tiene menos o más de tres puntos, o le falta un valor en alguna fila.
- **`schedule.js`**: la sala de clases y sus clases. Cada clase tiene `sessions` con días (`0` domingo a `6` sábado) y horas en formato de 24 h. `node tests/calc.test.js` avisa si dos clases se empalman o caen fuera del horario de apertura.
- **`zones.js`**: plantas, zonas, textos y coordenadas del croquis.

### Ajustar las zonas del croquis

Las coordenadas viven en un lienzo de 1672 x 1071 unidades. Abre el sitio con `?debug=zonas` (por ejemplo `http://localhost:5173/?debug=zonas#instalaciones`) para ver el contorno de cada zona sobre la imagen y moverlo hasta que encaje. Una zona con `kind: 'classroom'` abre el panel de clases. Una con `kind: 'stairs'` ofrece cambiar de planta.

### Cambiar las imágenes

Las imágenes están en `assets/img/`. Las dos plantas (`planta-baja.webp`, `planta-alta.webp`) miden 1672 x 941. Si las sustituyes por otras del mismo tamaño, el croquis sigue alineado. Si cambian de proporción, ajusta `canvas` y las coordenadas en `zones.js`.

Las imágenes son renders de referencia que aportó quien encargó el sitio. El logo (`assets/logo-mark.svg` y el texto de la cabecera) se dibujó para este proyecto.

## Video del hero

El hero reproduce un recorrido de 24 segundos por la planta baja (recepción, vestuarios, peso libre, escalera, ciclismo y boxeo). Sale del video original de 25 s en 4K (121 MB) que aportó quien encargó el sitio, comprimido para la web:

| Archivo | Para quién | Formato | Peso |
| --- | --- | --- | --- |
| `assets/video/hero-1080.mp4` | Escritorio y tableta | 1920 x 1080, H.264 | 3.9 MB |
| `assets/video/hero-movil.mp4` | Teléfono en vertical (hasta 767 px) | 720 x 1280, H.264, recorte central | 1.7 MB |
| `assets/img/hero-poster.webp` | Imagen alternativa y primer cuadro | 1920 x 1080 | 20 KB |

Para que el bucle no dé un salto, el último segundo se disuelve hacia el primero dentro del propio archivo (por eso dura 24 s y no 25). El video no tiene audio, el componente nunca activa sonido, se pausa fuera de pantalla y no se carga con "ahorro de datos", conexión lenta o `prefers-reduced-motion`. Si el video falla, queda la imagen. Sobre el video hay un velo oscuro (`.hero-scrim` en `css/layout.css`) que mantiene el contraste del texto aunque pasen las tiras de luz.

**Cambiar el video.** Reemplaza los archivos de `assets/video/` por los tuyos (o cambia los nombres en `heroVideo.sources`, dentro de `js/data/gym.js`). La receta con ffmpeg que se usó, por si quieres repetirla con otro original (`ENTRADA.mp4` de 25 s):

```powershell
$loop = 'scale=1920:1080,fps=24,split[a][b];[a]trim=start=1,setpts=PTS-STARTPTS[main];[b]trim=end=1,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=1:offset=23,format=yuv420p[v]'
ffmpeg -i ENTRADA.mp4 -filter_complex "[0:v]$loop" -map "[v]" -an -c:v libx264 -preset slow -crf 31 -maxrate 3M -bufsize 6M -g 48 -movflags +faststart assets/video/hero-1080.mp4
```

Para la versión vertical, antepón `crop=ih*9/16:ih,` y cambia la escala a `720:1280` (con `-crf 30 -maxrate 1500k`). Si tu video dura otra cosa, cambia `offset` a la duración menos 2 segundos. Para quitar el video, pon `enabled: false`.

La elección entre las dos versiones la hace `js/hero.js` con `matchMedia`, porque el atributo `media` de `<source>` casi no se respeta dentro de `<video>`.

## Mi Cueva: datos y cálculos

Cada calculadora trabaja en dos pasos (`js/wizard.js`): **Tus datos** y **Tu resultado**. No calculan mientras se escribe, así la página no se mueve; los errores salen al pulsar el botón, junto al campo y en un resumen, y se quitan campo por campo al corregirlos. Del resultado se vuelve a los datos con "Cambiar mis datos", sin perder lo escrito. Las fórmulas, categorías y tablas largas van en un desplegable dentro del resultado.

Los datos del área personal se guardan en `localStorage`, con la clave `ironcave.demo.v1`. Se quedan en ese navegador y en ese dispositivo, no hay cuenta ni sincronización, y se pierden si se borran los datos del sitio. En "Mis datos" se puede descargar una copia, restaurarla y borrar. La asistencia la marca la persona: el gimnasio no la verifica.

- **Calorías y macros**: Mifflin-St Jeor para el metabolismo basal, factor de actividad, ajuste por objetivo (mantener, bajar 20 %, subir 10 %) y un mínimo de 1200 kcal. Proteína por kilo de peso, grasa 25 % de las calorías y carbohidratos con el resto.
- **IMC**: categorías de la OMS solo para mayores de 18 años. En menores se muestra el número sin categoría.
- **1RM**: fórmula de Epley, con tabla de porcentajes y aviso de fiabilidad (alta hasta 5 repeticiones, baja a partir de 11).
- **Calendario**: arriba, racha actual, mejor racha y total; debajo, un solo botón para registrar o quitar la asistencia de hoy, y el mes. Tocar un día lo marca o lo quita (un día pasado anterior al inicio mueve la fecha de inicio hacia atrás; un día futuro o excluido solo explica por qué no se puede). El día de la semana de descanso y los rangos excluidos están en "Ajustes del seguimiento", plegado por defecto. Los días excluidos no cuentan ni rompen la racha. Un día programado sin asistencia rompe la racha cuando termina. El día de hoy no la rompe mientras no acabe. La racha se calcula desde la fecha de inicio del seguimiento.

Las cifras son estimaciones orientativas y no sustituyen consejo médico ni de un profesional del deporte.

## Entrada animada

Antes de mostrar la landing, dos puertas de la cueva cierran la pantalla, una barra de luz se enciende en la junta (con la marca y el nombre) y las puertas se abren hacia el hero, cuyo titular, barra y botones entran justo después. Dura 1.8 s. La misma animación, con el texto "Mi Cueva" en naranja y 1.5 s, corre al entrar a Mi Cueva. Se repite cada vez que se pasa entre la landing y Mi Cueva (también con el botón de atrás del navegador), pero no al moverse entre secciones ni entre herramientas.

- **Omitir:** un clic, un toque o cualquier tecla salta a la apertura de las puertas. El cambio de vista ya se hizo debajo, así que no se pierde nada.
- **Cómo está hecha:** CSS puro (`css/intro.css`), solo `transform` y `opacity`. Cada pieza tiene una sola línea de tiempo con sus fases en porcentajes. `js/intro.js` decide cuándo empieza y hace el cambio de vista en el momento en que las puertas ya cubren la pantalla (16 % de la animación), para que no se vea el salto. El hero espera a que se abran con `--hero-wait` (`css/tokens.css`).
- **Cambiar tiempos:** la duración está en `--d` (`css/intro.css`, una para cada variante). Si mueves los porcentajes de los `@keyframes`, ajusta también `COVER` y `OPEN` en `js/intro.js` y `--hero-wait` en `css/tokens.css`. Los textos están en `#intro` dentro de `index.html`.
- **Si falla algo:** sin JavaScript no se dibuja, y si el script falla la animación termina sola y deja la pantalla libre.
- **Movimiento reducido:** con `prefers-reduced-motion` no se muestra y el hero aparece con fundidos cortos.

## Una pantalla por sección

Cada sección pública (instalaciones, planes, clases, el acceso a Mi Cueva y visítanos) mide una pantalla menos la cabecera fija y centra su contenido, tanto en computadora como en teléfono. Los espacios siguen al alto de la ventana (`svh`), definidos en `css/tokens.css` (`--screen-h`, `--pad-y`, `--head-gap`, `--h2-size`). Con ratón, la página pública se detiene sola al acercarse a cada sección (`scroll-snap`, solo con puntero fino); en pantallas táctiles no, para no pelear con el dedo. En Mi Cueva el ajuste está apagado (`html.is-personal`): con él, pulsar botones o escribir hacía saltar la página.

- **Croquis:** en pantalla ancha, el croquis a la izquierda (su alto sale del alto de la ventana) y a la derecha la lista de zonas, que se cambia por el detalle al elegir una zona (botón "Todas las zonas" o Escape para volver). En teléfono, croquis arriba y lista o detalle abajo; con una zona abierta el croquis se hace una franja para que todo quepa.
- **Planes:** cuatro tarjetas con nombre, precio, una frase y tres puntos (en teléfono, una fila por plan). Cada tarjeta abre el detalle completo del plan en una ventana, con "Simular solicitud". El botón "Comparar los cuatro planes" abre la tabla completa en otra vista de la misma ventana; los grupos de filas llevan su nombre en vertical a la izquierda.
- **Clases:** un día a la vez. Siete días como pestañas (el de hoy marcado y abierto al entrar) y debajo la lista de ese día; en pantalla ancha, los días van en una columna a la izquierda. Cada sesión abre su clase en una ventana.
- **Medido:** caben en una pantalla desde 360 x 640 (teléfono) hasta 1920 x 1080, pasando por 375 x 664, 375 x 812, 412 x 915, 768 x 1024, 1024 x 768, 1280 x 720, 1366 x 650 y 1440 x 900. En ventanas más bajas (por ejemplo un teléfono en horizontal) la sección crece y se desplaza; nunca se recorta contenido.

## Barra de desplazamiento

Con ratón se usa la barra nativa con estilo propio (`css/base.css`): riel negro, pulgar gris, blanco al pasar el cursor y brasa al arrastrar (Chrome, Edge y Safari; Firefox usa `scrollbar-color`). En pantallas táctiles el sistema dibuja su propia barra y no se puede cambiar, así que se añade un riel de luz fino en el borde derecho (`#scroll-rail`, decorativo, solo muestra dónde vas).

## Accesibilidad y rendimiento

- Navegación completa con teclado, foco visible, ventanas nativas `<dialog>` que se cierran con Escape y devuelven el foco.
- El croquis tiene una lista de zonas equivalente para teclado y lectores de pantalla, y se acerca y mueve con botones, teclado, gesto de pellizco y Ctrl + rueda.
- `prefers-reduced-motion` quita los movimientos y deja solo cambios de opacidad.
- Tipografías propias en `assets/fonts/` (Big Shoulders Display y Barlow, licencia OFL, con sus archivos de licencia junto a las fuentes). No se carga nada de terceros.

## Documentos de diseño

- `PRODUCT.md`: qué es el sitio, para quién y qué tono usa.
- `DESIGN.md`: paleta, tipografía, espaciado, movimiento y el motivo de la barra de luz.
