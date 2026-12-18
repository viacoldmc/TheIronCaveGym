/* DATOS · Clases de la Sala Yunque (ficticias).
 * Para agregar una clase, añade un objeto a `classes`. Cada `sessions[]` junta días y horas:
 *   { days: [1, 3, 5], times: ['06:30', '19:00'] }   // lunes, miércoles y viernes a esas horas
 * Días: Date.getDay() (0 domingo ... 6 sábado). Horas en formato de 24 h.
 * La prueba `node tests/calc.test.js` avisa si dos clases se empalman o caen fuera del horario de apertura. */
(function (IC) {
  'use strict';
  IC.data = IC.data || {};

  IC.data.schedule = {
    roomZoneId: 'sala-yunque',
    roomName: 'Sala Yunque',
    capacity: 12,

    /* Orden de la semana para mostrar (lunes primero). */
    days: [
      { key: 1, short: 'Lun', long: 'Lunes' },
      { key: 2, short: 'Mar', long: 'Martes' },
      { key: 3, short: 'Mié', long: 'Miércoles' },
      { key: 4, short: 'Jue', long: 'Jueves' },
      { key: 5, short: 'Vie', long: 'Viernes' },
      { key: 6, short: 'Sáb', long: 'Sábado' },
      { key: 0, short: 'Dom', long: 'Domingo' }
    ],

    classes: [
      {
        id: 'forja',
        name: 'Forja',
        level: 'Intermedio',
        minutes: 50,
        description: 'Circuito de fuerza con barra, kettlebells y trineo. Estaciones de 40 segundos, descansos cortos y cargas que ajustas tú.',
        sessions: [{ days: [1, 3, 5], times: ['06:30', '19:00'] }]
      },
      {
        id: 'yunque',
        name: 'Yunque',
        level: 'Todos los niveles',
        minutes: 60,
        description: 'Fuerza base con técnica guiada: sentadilla, press y peso muerto, con series pesadas y descansos completos.',
        sessions: [
          { days: [2, 4], times: ['07:00', '20:00'] },
          { days: [6], times: ['09:00'] }
        ]
      },
      {
        id: 'pulso',
        name: 'Pulso',
        level: 'Intermedio',
        minutes: 35,
        description: 'Intervalos de 40 segundos de trabajo y 20 de pausa con remo, bicicleta de aire y cuerda. Corta y exigente.',
        sessions: [{ days: [1, 2, 3, 4, 5], times: ['12:30'] }]
      },
      {
        id: 'fondo',
        name: 'Fondo',
        level: 'Todos los niveles',
        minutes: 45,
        description: 'Cardio continuo a ritmo de conversación en cinta, escaladora y bicicleta. Sirve para construir base aeróbica sin acabar vacío.',
        sessions: [
          { days: [2, 4], times: ['06:00'] },
          { days: [0], times: ['09:30'] }
        ]
      },
      {
        id: 'nucleo',
        name: 'Núcleo',
        level: 'Todos los niveles',
        minutes: 30,
        description: 'Abdomen, espalda baja y estabilidad con rueda, barra y cuerda de batalla. Media hora a la hora de la comida.',
        sessions: [{ days: [3, 5], times: ['13:15'] }]
      },
      {
        id: 'raiz',
        name: 'Raíz',
        level: 'Todos los niveles',
        minutes: 45,
        description: 'Movilidad de cadera, hombros y tobillos con respiración nasal. Pensada para el día después de entrenar piernas.',
        sessions: [
          { days: [1], times: ['21:00'] },
          { days: [4], times: ['21:15'] },
          { days: [0], times: ['11:00'] }
        ]
      },
      {
        id: 'taller-barra',
        name: 'Taller de barra',
        level: 'Principiante a intermedio',
        minutes: 75,
        description: 'Una pieza del levantamiento por sesión, con carga ligera, pausas largas y correcciones en grupo pequeño.',
        sessions: [{ days: [6], times: ['11:00'] }]
      }
    ]
  };
})(window.IC = window.IC || {});
