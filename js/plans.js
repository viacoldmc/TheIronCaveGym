/* Planes mensuales: tabla comparativa y simulación de solicitud.
 * Los planes y sus condiciones viven en js/data/plans.js. Nada se envía, se guarda ni se cobra. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var D = IC.data.plans;
  var plans = (IC.plans = {});

  var wrap, dlg, dlgBody;
  var byId = {};
  D.plans.forEach(function (p) { byId[p.id] = p; });

  function price(p) { return ui.money(p.price, D.currency); }

  /* Texto con variante corta para teléfono: 'largo' o ['largo', 'corto']. Cada variante se oculta con CSS (display: none),
   * así que un lector de pantalla solo lee la que se ve. */
  function txt(v) {
    if (Array.isArray(v)) return '<span class="t-long">' + ui.esc(v[0]) + '</span><span class="t-short">' + ui.esc(v[1]) + '</span>';
    return ui.esc(v);
  }
  /* Solo se avisa cuando el plan es para más de una persona. */
  function peopleLine(p) {
    return p.people > 1 ? '<span class="plan-people">' + txt(['' + p.people + ' personas', '' + p.people + ' pers.']) + '</span>' : '';
  }

  /* ---------- Celdas ---------- */
  function cell(value) {
    if (value === true) return '<span class="cell-yes">' + ui.icon.check + '<span class="sr-only">Incluido</span></span>';
    if (value === false) return '<span class="cell-no">' + ui.icon.dash + '<span class="sr-only">No incluido</span></span>';
    return '<span class="cell-text">' + txt(value) + '</span>';
  }

  function cta(p) {
    return '<button type="button" class="btn btn-secondary btn-block" data-plan-cta="' + p.id + '" aria-label="Simular solicitud del plan ' + ui.esc(p.name) + '">' + txt(['Simular solicitud', 'Simular']) + '</button>';
  }

  /* Los cuatro planes van siempre a la vista: una sola tabla que cabe en una pantalla. */
  function render() {
    var cols = D.plans;
    var html = '<table class="plans-table"><caption class="sr-only">Comparación de los planes mensuales de The Iron Cave. Precios en ' + D.currency + ' por mes.</caption>';

    html += '<colgroup><col class="c-rail"><col class="c-label"><col><col><col><col></colgroup>';
    html += '<thead><tr class="plan-names"><td class="corner" colspan="2"><span class="sr-only">Característica</span></td>';
    cols.forEach(function (p) {
      html += '<th scope="col" class="plan-col"><span class="plan-head"><span class="plan-name display">' + ui.esc(p.name) + '</span>' + peopleLine(p) +
        '<span class="plan-price"><span class="amount">' + price(p) + '</span><span class="per">' + txt([D.currency + ' al mes', '/mes']) + '</span></span></span></th>';
    });
    html += '</tr></thead>';

    /* Cada grupo lleva su nombre en un riel vertical a la izquierda: ocupa una columna angosta en lugar de una fila entera. */
    D.groups.forEach(function (g) {
      html += '<tbody>';
      g.rows.forEach(function (row, i) {
        html += '<tr>';
        if (i === 0) html += '<th scope="rowgroup" class="group-tag" rowspan="' + g.rows.length + '"><span>' + ui.esc(g.title) + '</span></th>';
        html += '<th scope="row" class="row-label">' + txt(row.label) + '</th>';
        cols.forEach(function (p) { html += '<td>' + cell(row.values[p.id]) + '</td>'; });
        html += '</tr>';
      });
      html += '</tbody>';
    });

    html += '<tfoot><tr><td class="corner" colspan="2"><span class="sr-only">Acciones</span></td>';
    cols.forEach(function (p) { html += '<td>' + cta(p) + '</td>'; });
    html += '</tr></tfoot></table>';
    if (D.allInclude) html += '<p class="plans-all">' + txt(D.allInclude) + '</p>';

    wrap.innerHTML = html;
  }

  /* ---------- Diálogo de simulación ---------- */
  var errorText = {
    name: 'Escribe tu nombre (al menos 2 letras).',
    email: 'Escribe un correo con este formato: nombre@dominio.com.',
    plan: 'Elige un plan.',
    goal: 'Elige un objetivo.'
  };

  function formHTML(planId) {
    var planOpts = '<option value="">Elige un plan</option>' + D.plans.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === planId ? ' selected' : '') + '>' + ui.esc(p.name) + ', ' + price(p) + ' al mes</option>';
    }).join('');
    var goalOpts = '<option value="">Elige un objetivo</option>' + D.goals.map(function (g) { return '<option>' + ui.esc(g) + '</option>'; }).join('');
    function field(id, label, control) {
      return '<div class="field" data-field="' + id + '"><label for="pf-' + id + '">' + label + '</label>' + control +
        '<p class="field-error" id="pf-' + id + '-err" hidden></p></div>';
    }
    return '<form class="plan-form" id="plan-form" novalidate>' +
      '<div class="error-summary" id="pf-summary" role="alert" tabindex="-1" hidden></div>' +
      field('name', 'Nombre', '<input class="input" id="pf-name" name="name" type="text" autocomplete="off" placeholder="Tu nombre" maxlength="60">') +
      field('email', 'Correo electrónico', '<input class="input" id="pf-email" name="email" type="email" inputmode="email" autocomplete="off" placeholder="correo@ejemplo.com" maxlength="100">') +
      field('plan', 'Plan', '<select class="select" id="pf-plan" name="plan">' + planOpts + '</select>') +
      field('goal', 'Objetivo principal', '<select class="select" id="pf-goal" name="goal">' + goalOpts + '</select>') +
      '<p class="note">Lo que escribas aquí no sale de esta página: no se envía, no se guarda y no se cobra nada. The Iron Cave es un gimnasio ficticio.</p>' +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">Simular solicitud</button>' +
      '<button type="button" class="btn btn-ghost" data-close>Cancelar</button></div></form>';
  }

  function setError(form, id, message) {
    var field = form.querySelector('[data-field="' + id + '"]');
    var input = field.querySelector('input, select');
    var err = field.querySelector('.field-error');
    if (message) {
      err.innerHTML = ui.icon.alert + '<span>' + ui.esc(message) + '</span>';
      err.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', err.id);
    } else {
      err.hidden = true; err.textContent = '';
      input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
    }
  }

  function validate(form) {
    var v = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      plan: form.plan.value,
      goal: form.goal.value
    };
    var bad = {};
    if (v.name.length < 2) bad.name = errorText.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) bad.email = errorText.email;
    if (!byId[v.plan]) bad.plan = errorText.plan;
    if (D.goals.indexOf(v.goal) < 0) bad.goal = errorText.goal;
    return { values: v, errors: bad };
  }

  function showDone(v) {
    var p = byId[v.plan];
    dlgBody.innerHTML = '<div class="plan-done" id="plan-done" tabindex="-1">' +
      '<h3 class="display">Simulación terminada</h3>' +
      '<p>Gracias, ' + ui.esc(v.name) + '. Así se vería el final del trámite, pero no pasó nada real: <strong>no se envió ninguna solicitud, no se guardó tu correo y no se hizo ningún cobro</strong>. Este gimnasio no existe.</p>' +
      '<dl class="done-summary"><div><dt>Plan elegido</dt><dd>' + ui.esc(p.name) + ', ' + price(p) + ' ' + D.currency + ' al mes</dd></div>' +
      '<div><dt>Objetivo</dt><dd>' + ui.esc(v.goal) + '</dd></div></dl>' +
      '<button type="button" class="btn btn-primary" data-close>Volver a los planes</button></div>';
    var done = document.getElementById('plan-done');
    done.focus({ preventScroll: true });
    ui.announce('Simulación terminada. No se envió ni se cobró nada.');
  }

  plans.openRequest = function (opts) {
    opts = opts || {};
    dlgBody.innerHTML = formHTML(opts.planId);
    var form = document.getElementById('plan-form');
    var summary = document.getElementById('pf-summary');

    ['name', 'email', 'plan', 'goal'].forEach(function (id) {
      var el = form.elements[id];
      el.addEventListener('blur', function () { if (el.value !== '' || el.getAttribute('aria-invalid')) recheck(id); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) recheck(id); });
    });
    function recheck(id) {
      var r = validate(form);
      setError(form, id, r.errors[id] || '');
      if (!Object.keys(r.errors).length) summary.hidden = true;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = validate(form), ids = Object.keys(r.errors);
      ['name', 'email', 'plan', 'goal'].forEach(function (id) { setError(form, id, r.errors[id] || ''); });
      if (ids.length) {
        summary.innerHTML = ui.icon.alert + '<span>Revisa ' + (ids.length === 1 ? 'el campo marcado' : 'los ' + ids.length + ' campos marcados') + ' antes de continuar.</span>';
        summary.hidden = false;
        form.elements[ids[0]].focus();
        return;
      }
      summary.hidden = true;
      showDone(r.values);
    });

    ui.openDialog(dlg, opts.opener);
    window.requestAnimationFrame(function () {
      var first = form.elements[opts.planId ? 'name' : 'plan'];
      if (first) first.focus({ preventScroll: true });
    });
  };

  plans.init = function () {
    wrap = document.getElementById('plans-wrap');
    dlg = document.getElementById('dlg-plan');
    dlgBody = document.getElementById('plan-dlg-body');
    render();
    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-plan-cta]');
      if (btn) plans.openRequest({ planId: btn.getAttribute('data-plan-cta'), opener: btn });
    });
  };
})(window.IC = window.IC || {});
