/* DATOS · Planes mensuales (ficticios).
 * `plans` define las columnas; `groups` define las filas de la comparación.
 * En cada fila, `values[idDelPlan]` puede ser:
 *   true   -> incluido (se muestra una marca)
 *   false  -> no incluido (se muestra un guion)
 *   texto  -> condición o límite
 *   ['texto largo', 'texto corto'] -> el corto se usa en teléfono, donde cada plan mide unos 60 px de ancho
 * `label` también admite ['largo', 'corto']. Precios en `price` (número entero, sin símbolo). La moneda se configura aquí. */
(function (IC) {
  'use strict';
  IC.data = IC.data || {};

  IC.data.plans = {
    currency: 'MXN',
    locale: 'es-MX',
    plans: [
      { id: 'roca', name: 'Roca', price: 590, people: 1 },
      { id: 'hierro', name: 'Hierro', price: 890, people: 1 },
      { id: 'acero', name: 'Acero', price: 1290, people: 1 },
      { id: 'duo', name: 'Dúo', price: 1590, people: 2 }
    ],
    /* Planta baja, planta alta, boxeo y pista funcional entran en todos los planes: se avisa una vez al pie de la tabla. */
    allInclude: ['Precios en MXN por mes. Todos los planes incluyen planta baja, planta alta, boxeo y pista funcional.', 'En MXN. Todos incluyen ambas plantas, boxeo y pista funcional.'],
    groups: [
      {
        title: 'Acceso',
        rows: [
          { label: ['Horario de entrenamiento', 'Horario'], values: { roca: ['Lun a vie, 10 a 16 h', 'L a V 10 a 16 h'], hierro: ['Todo el horario', 'Completo'], acero: ['Todo el horario', 'Completo'], duo: ['Todo el horario', 'Completo'] } },
          { label: 'Casillero', values: { roca: 'Por visita', hierro: 'Por visita', acero: 'Fijo', duo: 'Por visita' } },
          { label: ['Pases de invitado', 'Invitados'], values: { roca: false, hierro: false, acero: '2 al mes', duo: false } }
        ]
      },
      {
        title: 'Clases',
        rows: [
          { label: ['Sala Yunque (clases mixtas)', 'Sala Yunque'], values: { roca: false, hierro: ['8 clases al mes', '8 al mes'], acero: 'Sin límite', duo: ['8 al mes por persona', '8 c/u'] } },
          { label: ['Estudio de ciclismo', 'Ciclismo'], values: { roca: false, hierro: true, acero: true, duo: true } },
          { label: ['Valoración inicial', 'Valoración'], values: { roca: false, hierro: ['Una al inscribirte', 'Al inicio'], acero: ['Cada 3 meses', '4 al año'], duo: ['Una por persona', 'Una c/u'] } }
        ]
      },
      {
        title: 'Condiciones',
        rows: [
          { label: ['Cuota de inscripción', 'Inscripción'], values: { roca: ['$300, una sola vez', '$300'], hierro: ['$300, una sola vez', '$300'], acero: ['Sin costo', 'Gratis'], duo: ['$300 en total', '$300'] } },
          { label: ['Permanencia mínima', 'Permanencia'], values: { roca: ['Sin permanencia', 'Ninguna'], hierro: '3 meses', acero: '6 meses', duo: '3 meses' } },
          { label: ['Congelar (hasta 30 días)', 'Congelar'], values: { roca: false, hierro: ['1 vez al año', '1 al año'], acero: ['2 veces al año', '2 al año'], duo: ['1 vez al año', '1 al año'] } },
          { label: 'Cancelación', values: { roca: ['Al terminar el mes', 'Al mes'], hierro: ['Con 30 días de aviso', '30 días'], acero: ['Con 30 días de aviso', '30 días'], duo: ['Con 30 días de aviso', '30 días'] } }
        ]
      }
    ],

    /* Objetivos para el formulario de simulación. */
    goals: ['Ganar fuerza', 'Bajar de peso', 'Tomar clases', 'Entrenar acompañado', 'Todavía no lo sé']
  };
})(window.IC = window.IC || {});
