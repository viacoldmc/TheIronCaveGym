/* DATOS · Plantas y zonas del croquis (ficticias).
 * Las coordenadas están en el lienzo del croquis: 1672 x 1071 unidades.
 *   - y 0 a 941: la imagen de la planta (assets/img/planta-*.webp, 1672 x 941).
 *   - y 941 a 1071: franja del frente del edificio, dibujada en código (`art`).
 * `shape` es la lista de puntos [x, y] del área que responde al cursor o al toque.
 * `label` es dónde se coloca la etiqueta numerada. `short` es el nombre corto de la etiqueta.
 * `kind`: 'classroom' abre el panel de clases; 'stairs' ofrece cambiar de planta (con `goto`).
 * Para ver y ajustar las áreas, abre el sitio con ?debug=zonas en la dirección. */
(function (IC) {
  'use strict';
  IC.data = IC.data || {};

  var W = 1672, H = 1071, RENDER_H = 941;

  /* Dibujo de la franja frontal (esquema, no es render). Clases de estilo en css/map.css */
  function lockers(x0, x1, y) {
    var s = '';
    for (var x = x0; x + 28 <= x1; x += 33) s += '<rect x="' + x + '" y="' + y + '" width="28" height="16" class="art-furn"/>';
    return s;
  }

  IC.data.zones = {
    canvas: { w: W, h: H, renderH: RENDER_H },

    floors: [
      {
        id: 'baja',
        name: 'Planta baja',
        blurb: 'Recepción, vestuarios, sala de clases, ciclismo y combate.',
        image: 'assets/img/planta-baja.webp',
        note: 'La recepción y los vestuarios están en el frente del edificio y se muestran como esquema.',
        art:
          '<rect x="40" y="956" width="520" height="100" class="art-wall"/>' +
          '<path d="M40 982V1030" class="art-glass"/>' +
          '<rect x="300" y="985" width="190" height="44" class="art-furn"/>' +
          '<line x1="308" y1="1022" x2="482" y2="1022" class="art-led"/>' +
          '<rect x="110" y="1030" width="90" height="16" class="art-furn"/>' +
          '<rect x="600" y="956" width="800" height="100" class="art-wall"/>' +
          lockers(612, 1388, 962) + lockers(612, 1388, 1034) +
          '<rect x="780" y="997" width="440" height="14" class="art-furn"/>'
      },
      {
        id: 'alta',
        name: 'Planta alta',
        blurb: 'Racks, cardio, poleas y máquinas.',
        image: 'assets/img/planta-alta.webp',
        note: 'La zona rayada es el vacío sobre la recepción. El mirador de descanso se muestra como esquema.',
        art:
          '<rect x="40" y="956" width="660" height="100" class="art-wall"/>' +
          '<rect x="90" y="1024" width="150" height="16" class="art-furn"/>' +
          '<rect x="290" y="1024" width="150" height="16" class="art-furn"/>' +
          '<rect x="490" y="1024" width="150" height="16" class="art-furn"/>' +
          '<line x1="40" y1="968" x2="700" y2="968" class="art-led"/>' +
          '<rect x="760" y="956" width="640" height="100" class="art-void"/>'
      }
    ],

    zones: [
      /* ---------------- PLANTA BAJA ---------------- */
      {
        id: 'recepcion', floor: 'baja', num: 1,
        name: 'Recepción', short: 'Recepción',
        summary: 'Puerta de vidrio, mostrador y control de acceso.',
        description: 'Entras por la puerta de vidrio y el mostrador queda frente a ti. Aquí se resuelven dudas, se activa tu acceso y se espera sentado si llegas antes que tu compañero de entrenamiento.',
        features: ['Mostrador con barra de luz', 'Bancas de espera', 'Control de acceso por código'],
        photo: { src: 'assets/img/recepcion.webp', alt: 'Recepción con puerta de vidrio, mostrador negro con una barra de luz y una banca.' },
        shape: [[40, 956], [560, 956], [560, 1056], [40, 1056]],
        label: [300, 1006]
      },
      {
        id: 'vestuarios', floor: 'baja', num: 2,
        name: 'Vestuarios y casilleros', short: 'Vestuarios',
        summary: 'Casilleros de metal negro, bancas y regaderas.',
        description: 'Dos vestidores con casilleros de metal negro y bancas de listones. Trae tu propio candado o usa uno de los casilleros de día. Los planes con casillero fijo tienen su número asignado.',
        features: ['Casilleros de día con candado propio', 'Casilleros fijos para el plan Acero', 'Regaderas con agua caliente', 'Bancas corridas'],
        photo: { src: 'assets/img/vestuarios.webp', alt: 'Vestidor con dos filas de casilleros de metal negro y bancas de listones.' },
        shape: [[600, 956], [1400, 956], [1400, 1056], [600, 1056]],
        label: [1000, 1006]
      },
      {
        id: 'sala-yunque', floor: 'baja', num: 3, kind: 'classroom',
        name: 'Sala Yunque (clases mixtas)', short: 'Sala Yunque',
        summary: 'Tarima con 12 colchonetas para clases de fuerza, cardio y movilidad.',
        description: 'Una tarima rodeada por un muro bajo, apartada del ruido de la planta. Cada lugar tiene su colchoneta y su espacio. Aquí se imparten varios formatos a lo largo de la semana, desde circuitos hasta movilidad.',
        features: ['12 colchonetas: un lugar por persona', 'Tarima elevada con piso de hule', 'Clases de 30 a 75 minutos'],
        photo: null,
        shape: [[58, 428], [190, 336], [730, 336], [736, 428]],
        label: [466, 384]
      },
      {
        id: 'ciclismo', floor: 'baja', num: 4,
        name: 'Estudio de ciclismo', short: 'Ciclismo',
        summary: 'Bicicletas de estudio en columnas y tarima para el instructor.',
        description: 'Las bicicletas miran hacia una tarima con la bicicleta del instructor. Se ajustan asiento y manubrio en cada una, y hay espacio para dejar la toalla en el piso, no en el manubrio.',
        features: ['Bicicletas de estudio con resistencia ajustable', 'Tarima para el instructor', 'Hidratación a pocos pasos'],
        photo: { src: 'assets/img/ciclismo-boxeo.webp', alt: 'Bicicletas de estudio a la izquierda y sacos de boxeo colgados a la derecha.' },
        shape: [[48, 452], [700, 452], [700, 692], [48, 692]],
        label: [376, 572]
      },
      {
        id: 'movilidad', floor: 'baja', num: 5,
        name: 'Movilidad y recuperación', short: 'Movilidad',
        summary: 'Colchonetas con rodillo de espuma y una caja de discos.',
        description: 'Tres colchonetas con rodillo de espuma para soltar espalda y piernas antes y después de entrenar. Junto a ellas hay una caja de discos, para no cruzar la planta si terminas el calentamiento con barra.',
        features: ['3 colchonetas con rodillo de espuma', 'Caja de discos olímpicos', 'Espacio libre para estirar'],
        photo: null,
        shape: [[38, 742], [642, 742], [642, 884], [38, 884]],
        label: [330, 812]
      },
      {
        id: 'funcional', floor: 'baja', num: 6,
        name: 'Pista funcional y trineo', short: 'Funcional',
        summary: 'Pista con marcas de distancia, trineo y rack de kettlebells.',
        description: 'Una pista de hule con marcas de distancia para empujar y arrastrar el trineo. Al fondo hay un rack de kettlebells ordenadas por peso y una estructura de anclaje para barras y bandas.',
        features: ['Trineo con discos', 'Kettlebells ordenadas por peso', 'Estructura de anclaje para barras y bandas'],
        photo: { src: 'assets/img/ciclismo-boxeo.webp', alt: 'Pista de trineo con marcas blancas al fondo y rack de kettlebells en la pared.' },
        shape: [[862, 322], [1402, 322], [1402, 442], [862, 442]],
        label: [1130, 382]
      },
      {
        id: 'boxeo', floor: 'baja', num: 7,
        name: 'Zona de boxeo', short: 'Boxeo',
        summary: 'Cuatro sacos pesados colgados de una viga de acero.',
        description: 'Cuatro sacos de cuero negro colgados de una viga, con espacio de sobra entre cada uno. Dos colchonetas al frente sirven para el trabajo de abdomen entre rounds. Trae tus propios guantes y vendas.',
        features: ['4 sacos pesados', 'Colchonetas para trabajo de suelo', 'Espacio para sombra y desplazamientos'],
        photo: { src: 'assets/img/ciclismo-boxeo.webp', alt: 'Cuatro sacos de boxeo negros colgados de una viga.' },
        shape: [[888, 446], [1342, 446], [1342, 698], [888, 698]],
        label: [1115, 522]
      },
      {
        id: 'peso-libre', floor: 'baja', num: 8,
        name: 'Peso libre ligero', short: 'Peso libre',
        summary: 'Tres bancos planos y dos cajas de discos.',
        description: 'Bancos planos para press con mancuerna, hip thrust o trabajo de brazo, con las cajas de discos a la mano. Es la zona de ajuste rápido: cargas, trabajas y devuelves cada disco a su caja.',
        features: ['3 bancos planos', '2 cajas de discos', 'Cerca de la escalera y del bebedero'],
        photo: null,
        shape: [[895, 738], [1525, 738], [1525, 900], [895, 900]],
        label: [1210, 822]
      },
      {
        id: 'bebedero', floor: 'baja', num: 9,
        name: 'Hidratación', short: 'Hidratación',
        summary: 'Bebedero de acero con agua fría.',
        description: 'Un bebedero de acero junto a la escalera. Rellena tu botella entre series, el agua sale fría.',
        features: ['Agua filtrada y fría', 'Llena botellas en segundos'],
        photo: null,
        shape: [[1560, 775], [1655, 775], [1655, 872], [1560, 872]],
        label: [1608, 824],
        compact: true // zona pegada al borde: la etiqueta muestra solo el número
      },
      {
        id: 'escalera-baja', floor: 'baja', num: 10, kind: 'stairs',
        goto: { floor: 'alta', zone: 'escalera-alta' },
        name: 'Escalera a planta alta', short: 'Escalera',
        summary: 'Escalera de acero con baranda; sube a la fuerza y el cardio.',
        description: 'La escalera de acero con baranda comunica las dos plantas. Arriba están los racks de potencia, el cardio, las poleas y las máquinas.',
        features: ['Baranda de acero en ambos lados', 'Sube a racks, cardio y máquinas'],
        photo: null,
        shape: [[1372, 404], [1655, 404], [1655, 722], [1372, 722]],
        label: [1512, 562]
      },

      /* ---------------- PLANTA ALTA ---------------- */
      {
        id: 'racks', floor: 'alta', num: 1,
        name: 'Racks de potencia', short: 'Racks',
        summary: 'Cuatro racks con barra olímpica y discos cargados.',
        description: 'Cuatro racks de acero con barras olímpicas ya cargadas, seguros ajustables y hule grueso en el piso. Es el centro de la planta: sentadilla, press y dominadas.',
        features: ['4 racks con barra olímpica', 'Seguros ajustables', 'Puntos de anclaje para bandas'],
        photo: { src: 'assets/img/sala-fuerza.webp', alt: 'Pasillo de la planta alta con racks de potencia, cintas, remos y la escalera al fondo.' },
        shape: [[290, 248], [780, 248], [780, 368], [290, 368]],
        label: [535, 308]
      },
      {
        id: 'bancos', floor: 'alta', num: 2,
        name: 'Bancos y mancuernas', short: 'Bancos',
        summary: 'Cinco bancos planos y un rack de mancuernas.',
        description: 'Cinco bancos planos frente a los racks y un rack de mancuernas ordenado por peso. Cada mancuerna regresa a su lugar al terminar la serie.',
        features: ['5 bancos planos', 'Rack de mancuernas por peso'],
        photo: null,
        shape: [[210, 366], [768, 366], [768, 432], [210, 432]],
        label: [490, 400]
      },
      {
        id: 'cintas', floor: 'alta', num: 3,
        name: 'Cintas y bicicletas', short: 'Cintas',
        summary: 'Dos cintas de correr con pantalla y dos bicicletas verticales.',
        description: 'Dos cintas con pantalla y dos bicicletas verticales de resistencia ajustable, alineadas contra la pared izquierda de la planta.',
        features: ['2 cintas de correr con pantalla', '2 bicicletas verticales', 'Soporte para celular o tableta'],
        photo: { src: 'assets/img/sala-fuerza.webp', alt: 'Cintas de correr y remos a la izquierda del pasillo de la planta alta.' },
        shape: [[28, 416], [512, 416], [512, 604], [28, 604]],
        label: [270, 512]
      },
      {
        id: 'escaladoras', floor: 'alta', num: 4,
        name: 'Escaladoras', short: 'Escaladoras',
        summary: 'Tres escaladoras de escalón continuo.',
        description: 'Tres escaladoras de escalón continuo con pasamanos y pantalla. Diez minutos bastan para subir el pulso sin mover una barra.',
        features: ['3 escaladoras con pantalla', 'Pasamanos laterales', 'Programas de intervalos y de ritmo constante'],
        photo: null,
        shape: [[518, 416], [738, 416], [738, 784], [598, 784], [598, 606], [518, 606]],
        label: [632, 500]
      },
      {
        id: 'remos', floor: 'alta', num: 5,
        name: 'Remos y bicicleta de aire', short: 'Remos',
        summary: 'Dos remos con volante de aire y una bicicleta de aire.',
        description: 'Dos remos con volante de aire y una bicicleta de aire para intervalos duros. La resistencia sube con tu esfuerzo: mientras más empujas, más pesa.',
        features: ['2 remos con volante de aire', '1 bicicleta de aire', 'Monitor de ritmo y distancia'],
        photo: null,
        shape: [[6, 610], [594, 610], [594, 790], [6, 790]],
        label: [300, 700]
      },
      {
        id: 'placas', floor: 'alta', num: 6,
        name: 'Máquinas de placas', short: 'Máq. de placas',
        summary: 'Prensa, sentadilla hack y otras máquinas que se cargan con discos.',
        description: 'Máquinas que se cargan con discos: prensa de pierna, sentadilla hack, press de pecho y remos. Permiten llegar al fallo con una trayectoria guiada y sin compañero que te asegure.',
        features: ['Prensa de pierna', 'Sentadilla hack', 'Máquinas de press y de remo con discos'],
        photo: null,
        shape: [[878, 248], [1452, 248], [1452, 444], [878, 444]],
        label: [1165, 346]
      },
      {
        id: 'poleas', floor: 'alta', num: 7,
        name: 'Poleas y cable cruzado', short: 'Poleas',
        summary: 'Dos columnas de poleas unidas por un travesaño.',
        description: 'Dos columnas de poleas conectadas por un travesaño, con agarres de estribo y alturas ajustables. Sirven para aperturas, jalones, face pulls y trabajo de un solo lado.',
        features: ['Poleas ajustables en altura', 'Agarres de estribo', 'Selector de peso con pin'],
        photo: null,
        shape: [[924, 436], [1182, 436], [1182, 586], [924, 586]],
        label: [1052, 512]
      },
      {
        id: 'guiadas', floor: 'alta', num: 8,
        name: 'Máquinas guiadas', short: 'Guiadas',
        summary: 'Máquinas de selector de peso, en fila.',
        description: 'Máquinas de selector de peso alineadas en una fila, más una junto a las poleas. Cambias la carga con un pin, sin discos. Cada una indica el músculo que trabaja.',
        features: ['Selector de peso con pin', 'Asiento y respaldo ajustables', 'Cada máquina indica el músculo que trabaja'],
        photo: null,
        shape: [[1238, 444], [1354, 444], [1354, 588], [1646, 588], [1646, 780], [932, 780], [932, 588], [1238, 588]],
        label: [1290, 690]
      },
      {
        id: 'escalera-alta', floor: 'alta', num: 9, kind: 'stairs',
        goto: { floor: 'baja', zone: 'escalera-baja' },
        name: 'Escalera a planta baja', short: 'Escalera',
        summary: 'Baja a recepción, vestuarios y la sala de clases.',
        description: 'La escalera de acero con baranda baja a la planta de recepción, vestuarios, sala de clases, ciclismo y boxeo.',
        features: ['Baranda de acero en ambos lados', 'Baja a recepción y vestuarios'],
        photo: null,
        shape: [[1444, 232], [1672, 232], [1672, 660], [1444, 660]],
        label: [1558, 446]
      },
      {
        id: 'mirador', floor: 'alta', num: 10,
        name: 'Mirador de descanso', short: 'Mirador',
        summary: 'Bancas junto al vacío sobre la recepción.',
        description: 'Una pausa entre bloques de entrenamiento: bancas corridas junto a una baranda de acero, con vista a la planta baja a través del vacío sobre la recepción.',
        features: ['Bancas corridas', 'Baranda de acero', 'Vista a la recepción y la entrada'],
        photo: null,
        shape: [[40, 956], [700, 956], [700, 1056], [40, 1056]],
        label: [370, 1006]
      }
    ]
  };
})(window.IC = window.IC || {});
