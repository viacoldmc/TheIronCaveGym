/* Mi Cueva · Dos pasos para las calculadoras: 1 Tus datos, 2 Tu resultado.
 * Los dos paneles viven siempre en la página y solo se muestra uno: lo escrito en el paso 1 no se pierde al ver el resultado,
 * y escribir nunca mueve el paso 2. Cambiar de paso solo acerca la página si el inicio del paso quedó fuera de la ventana. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var wizard = (IC.wizard = {});

  /* host: contenedor vacío. opts: { id, labels: ['Tus datos', 'Tu resultado'] }
   * Devuelve { pane(1|2), go(paso, { focus: elemento }), current() } */
  wizard.create = function (host, opts) {
    var labels = opts.labels || ['Tus datos', 'Tu resultado'];
    var step = 1;
    host.innerHTML =
      '<div class="wiz" data-step="1">' +
        '<ol class="wiz-steps" aria-label="Pasos">' + labels.map(function (label, i) {
          return '<li class="wiz-step' + (i === 0 ? ' is-current' : '') + '"' + (i === 0 ? ' aria-current="step"' : '') + '>' +
            '<span class="wiz-n" aria-hidden="true">' + (i + 1) + '</span>' +
            '<span class="wiz-t"><span class="sr-only">Paso ' + (i + 1) + ' de ' + labels.length + ': </span>' + ui.esc(label) + '</span></li>';
        }).join('') + '</ol>' +
        '<div class="wiz-pane" id="' + opts.id + '-pane-1"></div>' +
        '<div class="wiz-pane" id="' + opts.id + '-pane-2" hidden></div>' +
      '</div>';
    var root = host.firstChild;
    var panes = [root.querySelector('#' + opts.id + '-pane-1'), root.querySelector('#' + opts.id + '-pane-2')];
    var steps = ui.qsa('.wiz-step', root);

    /* Si el inicio del paso quedó arriba de la ventana (por ejemplo, venías de un formulario largo en el teléfono), lo trae a la vista. */
    function revealStart() {
      var header = document.getElementById('site-header');
      var top = (header ? header.offsetHeight : 60) + 12;
      var r = root.getBoundingClientRect();
      if (r.top < top) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - top), behavior: 'instant' });
    }

    var api = {
      pane: function (n) { return panes[n - 1]; },
      current: function () { return step; },
      go: function (n, o) {
        o = o || {};
        step = n;
        root.setAttribute('data-step', String(n));
        panes.forEach(function (p, i) { p.hidden = i !== n - 1; });
        steps.forEach(function (s, i) {
          s.classList.toggle('is-current', i === n - 1);
          s.classList.toggle('is-done', i < n - 1);
          if (i === n - 1) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
        });
        revealStart();
        if (o.focus) o.focus.focus({ preventScroll: true });
        if (!o.quiet) ui.announce('Paso ' + n + ' de ' + labels.length + ': ' + labels[n - 1] + '.');
      }
    };
    return api;
  };
})(window.IC = window.IC || {});
