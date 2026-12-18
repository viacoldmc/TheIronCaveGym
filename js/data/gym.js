/* DATOS · Gimnasio (ficticio).
 * Cambia aquí el nombre, el horario de apertura, el contacto y los avisos de demostración.
 * Todo es inventado: la dirección, el correo (.example es un dominio reservado) y los horarios. */
(function (IC) {
  'use strict';
  IC.data = IC.data || {};

  IC.data.gym = {
    name: 'The Iron Cave',
    address: 'Calle del Yunque 118, Barrio Forja',
    addressNote: 'Dirección inventada: este lugar no existe.',
    email: 'hola@ironcave.example',
    locale: 'es-MX',

    /* Horario de apertura. `days` usa Date.getDay(): 0 domingo, 1 lunes ... 6 sábado. */
    hours: [
      { label: 'Lunes a viernes', days: [1, 2, 3, 4, 5], open: '05:30', close: '23:00' },
      { label: 'Sábado', days: [6], open: '07:00', close: '20:00' },
      { label: 'Domingo y festivos', days: [0], open: '08:00', close: '16:00' }
    ],

    /* Video del hero: recorrido de 24 s por la planta baja, en bucle y sin sonido.
     * Para quitarlo, pon `enabled` en false y el hero muestra solo la imagen (`poster`).
     * Orden de `sources`: se usa la primera que el navegador pueda reproducir y cuyo `media` se cumpla.
     * `poster` es la imagen alternativa si el video no carga o si la persona pidió menos movimiento. */
    heroVideo: {
      enabled: true,
      poster: 'assets/img/hero-poster.webp',
      sources: [
        { src: 'assets/video/hero-movil.mp4', type: 'video/mp4', media: '(max-width: 767px) and (orientation: portrait)' },
        { src: 'assets/video/hero-1080.mp4', type: 'video/mp4' }
      ]
    },

    /* Textos de aviso. Se muestran en la cabecera, el hero, los planes, los diálogos y el pie. */
    demo: {
      strip: 'The Iron Cave es un gimnasio ficticio. Los datos, precios y horarios son inventados y no se puede comprar, reservar ni inscribirse.',
      short: 'Gimnasio ficticio, sin compras ni reservas reales.',
      plans: 'Precios inventados. Ningún botón contrata ni cobra.',
      classes: 'Horarios inventados. No hay reservas reales.',
      footer: 'The Iron Cave es un proyecto de demostración. El gimnasio, su dirección, los planes, los precios, las clases y los horarios son ficticios. Ninguna acción de este sitio realiza compras, reservas ni inscripciones, y no se envía información a ningún servidor.'
    }
  };
})(window.IC = window.IC || {});
