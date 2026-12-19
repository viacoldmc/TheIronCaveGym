# DESIGN.md · The Iron Cave

Dial: ENERGY 3 / RHYTHM 3 / MOTION 2

## Mundo visual

Negro mate, block de concreto, hule de piso y barras de luz blanca en el techo: es lo que muestran las
imágenes de referencia del proyecto (`assets/img/`). El sitio entero se comporta como ese cuarto:
casi no hay color, la luz se usa con intención y todo lo que importa se ilumina.

**Por qué oscuro (R-21):** la marca *es* el interior negro mate del gimnasio. No es un tema "tech" por
defecto. No hay selector de tema porque un solo tema está diseñado y verificado.

## Motivo de identidad: la barra de luz

Una línea blanca fina con brillo suave, como las luminarias del techo. Se repite en: subrayado de
encabezados (se "enciende" al entrar), pestañas activas, contorno de zonas del croquis, marcador de "hoy"
en el calendario. *Razón:* es lo más específico del lugar y se repite sin decorar.

## Color (R-29: 2 núcleos + neutros + 1 acento)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--c-void` | `#08080A` | Fondo de página | base |
| `--c-cave` | `#0E0E10` | Secciones alternas | base |
| `--c-slab` | `#151518` | Superficies, paneles | base |
| `--c-seam` | `#2A2A2F` | Divisores decorativos | n/a (decorativo) |
| `--c-edge` | `#6E6E76` | Bordes de controles | 3.8:1 sobre campo |
| `--c-bone` | `#EFEDE8` | Texto principal | 17.1:1 sobre void |
| `--c-ash` | `#B4B4B9` | Texto secundario | 9.7:1 sobre void |
| `--c-dim` | `#8E8E95` | Texto terciario | 5.6:1 sobre slab |
| `--c-ember` | `#FF6B2C` | **Único acento**: acción principal, botón Mi Cueva, títulos de las herramientas de Mi Cueva, selección, asistencia registrada | 7.0:1 |
| `--c-alert` | `#FF8577` | Solo mensajes de error (siempre con icono y texto) | 7.7:1 sobre slab |

*Razón del ámbar:* la barra de una barra olímpica al rojo vivo; es el único punto cálido en un cuarto frío,
así que cada uso se nota. Se limita a: botón principal, elemento seleccionado, día con asistencia, barra del logotipo.

## Tipografía

- **Big Shoulders Display** (variable 100 a 900), solo titulares y cifras grandes. *Razón:* nace de la rotulación
  industrial de Chicago, encaja con "hierro" y es condensada, así que un titular enorme cabe en móvil.
- **Barlow** (400/500/600/700), todo el texto de lectura y de interfaz. *Razón:* mismo origen de rotulación
  (señalética), legible en párrafos y con cifras tabulares para horarios y calculadoras.
- Sin monoespaciada: las cifras usan `font-variant-numeric: tabular-nums`.
- Mayúsculas solo en titulares de Big Shoulders. Nada de etiquetas pequeñas con tracking ancho.

## Forma

- Radios: 2 px (controles y paneles), 0 en el croquis y la tabla. Sin píldoras. *Razón:* el lugar es de
  ángulos rectos (block, racks, tarimas).
- Sombras: ninguna en reposo. Solo el diálogo modal se eleva. Brillo (glow) solo en el elemento de luz bajo cursor.
- Sin vidrio esmerilado. Sin degradados decorativos (solo viñeta/oscurecimiento sobre foto para legibilidad).

## Composición (RHYTHM 3)

Cada sección cambia de forma a propósito:

1. **Hero:** pantalla completa, titular centrado ("The" chico y espaciado sobre "Iron Cave" gigante), barra de luz y dos botones. Sin párrafos.
2. **Croquis:** herramienta ancha con panel lateral que alterna lista de zonas y detalle (modo Experiencia).
3. **Planes:** cuatro tarjetas con una frase y tres puntos cada una (en teléfono, una fila por plan). El detalle y la matriz comparativa viven en la ventana, no en la página: la sección muestra lo mínimo para elegir. *Razón:* la tabla completa saturaba la pantalla.
4. **Clases:** un día a la vez. Siete pestañas con el día de hoy marcado y la lista de sesiones de ese día; en pantalla ancha, los días en columna a la izquierda con la barra de luz en el elegido. *Razón:* la cartelera de siete columnas ponía las 20 sesiones de la semana en pantalla a la vez.
5. **Acceso a Mi Cueva (entre Clases y Visítanos):** un solo botón enorme en naranja, centrado, con una línea de descripción debajo ("Características para usuarios" y qué incluye). Repite la barra naranja que cruza el arco del logo. Es el único bloque grande de naranja de la página, a propósito: asegura que el área personal no se pase por alto aunque no se vea el botón de la cabecera.
6. **Visítanos:** dos columnas asimétricas con horario real.
7. **Mi Cueva:** fila de herramientas + panel de trabajo (modo Operar). Cada calculadora son dos pasos (datos, resultado) con indicador numerado; el resultado se calcula al pulsar, no mientras se escribe. El calendario muestra primero la racha y el botón de hoy, y deja los ajustes plegados.

Cada sección pública cabe en una pantalla (alto de la ventana menos la cabecera) en computadora y teléfono. Los espacios verticales se calculan con `svh`, no con tamaños fijos.

## Movimiento (MOTION 2)

- Entrada animada (rara vez vista, así que puede lucirse): dos puertas oscuras cierran la pantalla, una barra de luz se enciende en la junta con la marca y el nombre, y las puertas se abren (1.8 s; 1.5 s con "Mi Cueva"). Corre al cargar y al pasar entre la landing y Mi Cueva. Se omite con un clic, un toque o una tecla. Con movimiento reducido no se muestra.
- Entrada del hero, después de las puertas: la imagen se enciende, el titular sube desde una máscara, y luego la barra, los botones y el pie.
- Aparición al desplazarse: opacidad + 12 px, 500 ms, ease-out, una sola vez.
- Interacciones: 120 a 200 ms, `cubic-bezier(0.23, 1, 0.32, 1)`; pulsar = `scale(0.97)`.
- Cambio de planta del croquis: fundido + desenfoque de 2 px, 280 ms.
- Sin bucles infinitos. Sin parallax más allá de 8 px de desplazamiento del hero.
- `prefers-reduced-motion`: se quitan desplazamientos y escalas; quedan fundidos cortos y no hay entrada animada.

## Accesibilidad

Contraste verificado (tabla arriba), foco visible de 2 px blanco con separación de 3 px, objetivos táctiles
de al menos 44 px, navegación completa por teclado, `dialog` nativo con Escape, lista alternativa del croquis,
estados vacío / error / éxito en todas las herramientas.
