/* Planes mensuales. En la página: cuatro tarjetas con lo esencial de cada plan.
 * En el diálogo: comparar los cuatro, ver un plan completo y simular una solicitud (dos pasos: elegir y confirmar).
 * Los planes y sus condiciones viven en js/data/plans.js. Nada se envía, se guarda ni se cobra. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var D = IC.data.plans;
  var plans = (IC.plans = {});

  var wrap, dlg, dlgBody, dlgTitle, dlgSub;
  var state = { view: null, planId: null, from: null };
  var byId = {};
  D.plans.forEach(function (p) { byId[p.id] = p; });

  var DEMO_SUB = 'Esto es una simulación. No se envía nada, no se cobra nada y nadie se inscribe.';

  function price(p) { return ui.money(p.price, D.currency); }
  function peopleText(p) { return p.people === 1 ? '1 persona' : p.people + ' personas'; }

  /* Texto con variante corta para teléfono: 'largo' o ['largo', 'corto']. En la tabla de comparación cada variante se oculta con CSS
   * (display: none), así que un lector de pantalla solo lee la que se ve. */
  function txt(v) {
    if (Array.isArray(v)) return '<span class="t-long">' + ui.esc(v[0]) + '</span><span class="t-short">' + ui.esc(v[1]) + '</span>';
    return ui.esc(v);
  }
  function longText(v) { return ui.esc(Array.isArray(v) ? v[0] : v); }

  /* ---------- En la página: cuatro tarjetas ----------
   * Las cuatro llevan la misma estructura a propósito: así se comparan de un vistazo. Ninguna se destaca, porque ningún plan es "el recomendado". */
  function renderCards() {
    wrap.innerHTML = '<ul class="plan-grid">' + D.plans.map(function (p) {
      return '<li class="plan-card" data-plan="' + p.id + '">' +
        '<div class="plan-top"><h3 class="plan-name display">' + ui.esc(p.name) + '</h3>' +
          (p.people > 1 ? '<span class="plan-people">' + peopleText(p) + '</span>' : '') + '</div>' +
        '<p class="plan-price"><span class="amount">' + price(p) + '</span><span class="per">' + D.currency + ' al mes</span></p>' +
        '<p class="plan-tag">' + ui.esc(p.tagline) + '</p>' +
        '<ul class="plan-points">' + p.points.map(function (t) { return '<li>' + ui.icon.check + '<span>' + ui.esc(t) + '</span></li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn btn-secondary plan-open" data-plan-open="' + p.id + '" aria-label="Ver el plan ' + ui.esc(p.name) + ', ' + price(p) + ' ' + D.currency + ' al mes">' +
          '<span class="open-label">Ver plan</span><svg class="open-go" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
      '</li>';
    }).join('') + '</ul>';
  }

  /* ---------- Vista: comparar los cuatro ---------- */
  function cell(value) {
    if (value === true) return '<span class="cell-yes">' + ui.icon.check + '<span class="sr-only">Incluido</span></span>';
    if (value === false) return '<span class="cell-no">' + ui.icon.dash + '<span class="sr-only">No incluido</span></span>';
    return '<span class="cell-text">' + txt(value) + '</span>';
  }

  function compareHTML() {
    var cols = D.plans;
    var html = '<div class="plan-view" id="plan-view" tabindex="-1"><div class="plans-table-wrap"><table class="plans-table"><caption class="sr-only">Comparación de los planes mensuales de The Iron Cave. Precios en ' + D.currency + ' por mes.</caption>';
    html += '<colgroup><col class="c-rail"><col class="c-label"><col><col><col><col></colgroup>';
    html += '<thead><tr class="plan-names"><td class="corner" colspan="2"><span class="sr-only">Característica</span></td>';
    cols.forEach(function (p) {
      html += '<th scope="col" class="plan-col"><span class="plan-head"><span class="plan-name display">' + ui.esc(p.name) + '</span>' +
        (p.people > 1 ? '<span class="plan-people">' + txt([peopleText(p), p.people + ' pers.']) + '</span>' : '') +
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
    cols.forEach(function (p) {
      html += '<td><button type="button" class="btn btn-secondary btn-block" data-go="form" data-plan="' + p.id + '" aria-label="Simular solicitud del plan ' + ui.esc(p.name) + '">' + txt(['Simular solicitud', 'Simular']) + '</button></td>';
    });
    html += '</tr></tfoot></table>';
    if (D.allInclude) html += '<p class="plans-all">' + txt(D.allInclude) + '</p>';
    return html + '</div></div>';
  }

  /* ---------- Vista: un plan completo ---------- */
  function detailValue(v) {
    if (v === true) return '<span class="dv dv-yes">' + ui.icon.check + '<span>Incluido</span></span>';
    if (v === false) return '<span class="dv dv-no">' + ui.icon.dash + '<span>No incluido</span></span>';
    return '<span class="dv">' + longText(v) + '</span>';
  }

  function detailHTML(p) {
    var groups = D.groups.map(function (g) {
      return '<section class="pd-group" aria-labelledby="pdg-' + g.title + '"><h3 id="pdg-' + g.title + '">' + ui.esc(g.title) + '</h3><dl>' + g.rows.map(function (row) {
        return '<div class="pd-row"><dt>' + longText(row.label) + '</dt><dd>' + detailValue(row.values[p.id]) + '</dd></div>';
      }).join('') + '</dl></section>';
    }).join('');
    return '<div class="plan-view plan-detail" id="plan-view" tabindex="-1">' +
      '<div class="pd-top"><div><p class="plan-price"><span class="amount">' + price(p) + '</span><span class="per">' + D.currency + ' al mes · ' + peopleText(p) + '</span></p>' +
      '<p class="plan-tag">' + ui.esc(p.tagline) + '</p></div>' +
      '<button type="button" class="btn btn-primary" data-go="form" data-plan="' + p.id + '">Simular solicitud</button></div>' +
      groups +
      '<div class="pd-foot"><p class="note">' + longText(D.allInclude) + '</p>' +
      '<button type="button" class="btn btn-ghost" data-go="compare">Comparar los cuatro planes</button></div></div>';
  }

  /* ---------- Vista: simular solicitud (paso 2: datos) y terminado ---------- */
  var errorText = {
    name: 'Escribe tu nombre (al menos 2 letras).',
    email: 'Escribe un correo con este formato: nombre@dominio.com.',
    plan: 'Elige un plan.',
    goal: 'Elige un objetivo.'
  };

  function formHTML(planId, from) {
    var planOpts = '<option value="">Elige un plan</option>' + D.plans.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === planId ? ' selected' : '') + '>' + ui.esc(p.name) + ', ' + price(p) + ' al mes</option>';
    }).join('');
    var goalOpts = '<option value="">Elige un objetivo</option>' + D.goals.map(function (g) { return '<option>' + ui.esc(g) + '</option>'; }).join('');
    function field(id, label, control) {
      return '<div class="field" data-field="' + id + '"><label for="pf-' + id + '">' + label + '</label>' + control +
        '<p class="field-error" id="pf-' + id + '-err" hidden></p></div>';
    }
    var back = from === 'detail'
      ? '<button type="button" class="btn btn-ghost" data-go="detail" data-plan="' + ui.esc(planId) + '">Volver al plan</button>'
      : from === 'compare' ? '<button type="button" class="btn btn-ghost" data-go="compare">Volver a comparar</button>'
      : '<button type="button" class="btn btn-ghost" data-close>Cancelar</button>';
    return '<form class="plan-form" id="plan-form" novalidate>' +
      '<div class="error-summary" id="pf-summary" role="alert" tabindex="-1" hidden></div>' +
      field('plan', 'Plan', '<select class="select" id="pf-plan" name="plan">' + planOpts + '</select>') +
      field('name', 'Nombre', '<input class="input" id="pf-name" name="name" type="text" autocomplete="off" placeholder="Tu nombre" maxlength="60">') +
      field('email', 'Correo electrónico', '<input class="input" id="pf-email" name="email" type="email" inputmode="email" autocomplete="off" placeholder="correo@ejemplo.com" maxlength="100">') +
      field('goal', 'Objetivo principal', '<select class="select" id="pf-goal" name="goal">' + goalOpts + '</select>') +
      '<p class="note">Lo que escribas aquí no sale de esta página: no se envía, no se guarda y no se cobra nada. The Iron Cave es un gimnasio ficticio.</p>' +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">Simular solicitud</button>' + back + '</div></form>';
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
    var v = { name: form.name.value.trim(), email: form.email.value.trim(), plan: form.plan.value, goal: form.goal.value };
    var bad = {};
    if (v.name.length < 2) bad.name = errorText.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) bad.email = errorText.email;
    if (!byId[v.plan]) bad.plan = errorText.plan;
    if (D.goals.indexOf(v.goal) < 0) bad.goal = errorText.goal;
    return { values: v, errors: bad };
  }

  /* Acerca un campo al área visible del diálogo sin tocar la página de atrás */
  function reveal(el) {
    var r = el.getBoundingClientRect(), b = dlgBody.getBoundingClientRect();
    if (r.top < b.top + 8) dlgBody.scrollTop -= (b.top + 8 - r.top);
    else if (r.bottom > b.bottom - 8) dlgBody.scrollTop += (r.bottom - b.bottom + 8);
  }

  function bindForm(from) {
    var form = document.getElementById('plan-form');
    var summary = document.getElementById('pf-summary');
    var ids = ['plan', 'name', 'email', 'goal'];
    function recheck(id) {
      var r = validate(form);
      setError(form, id, r.errors[id] || '');
      if (!Object.keys(r.errors).length) summary.hidden = true;
    }
    ids.forEach(function (id) {
      var el = form.elements[id];
      el.addEventListener('blur', function () { if (el.value !== '' || el.getAttribute('aria-invalid')) recheck(id); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) recheck(id); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = validate(form), bad = ids.filter(function (id) { return r.errors[id]; });
      ids.forEach(function (id) { setError(form, id, r.errors[id] || ''); });
      if (bad.length) {
        summary.innerHTML = ui.icon.alert + '<span>Revisa ' + (bad.length === 1 ? 'el campo marcado' : 'los ' + bad.length + ' campos marcados') + ' antes de continuar.</span>';
        summary.hidden = false;
        form.elements[bad[0]].focus({ preventScroll: true });
        reveal(form.elements[bad[0]]);
        return;
      }
      summary.hidden = true;
      showDone(r.values);
    });
  }

  function showDone(v) {
    var p = byId[v.plan];
    state.view = 'done';
    dlg.setAttribute('data-view', 'done');
    dlgBody.innerHTML = '<div class="plan-done plan-view" id="plan-view" tabindex="-1">' +
      '<h3 class="display">Simulación terminada</h3>' +
      '<p>Gracias, ' + ui.esc(v.name) + '. Así se vería el final del trámite, pero no pasó nada real: <strong>no se envió ninguna solicitud, no se guardó tu correo y no se hizo ningún cobro</strong>. Este gimnasio no existe.</p>' +
      '<dl class="done-summary"><div><dt>Plan elegido</dt><dd>' + ui.esc(p.name) + ', ' + price(p) + ' ' + D.currency + ' al mes</dd></div>' +
      '<div><dt>Objetivo</dt><dd>' + ui.esc(v.goal) + '</dd></div></dl>' +
      '<button type="button" class="btn btn-primary" data-close>Volver a los planes</button></div>';
    dlgBody.scrollTop = 0;
    document.getElementById('plan-view').focus({ preventScroll: true });
    ui.announce('Simulación terminada. No se envió ni se cobró nada.');
  }

  /* ---------- Cambio de vista dentro del diálogo ---------- */
  function setHead(title, sub) { dlgTitle.textContent = title; dlgSub.textContent = sub; }

  function show(view, o) {
    o = o || {};
    var p = o.planId ? byId[o.planId] : null;
    var wasOpen = dlg.open;
    state.view = view; state.planId = o.planId || null; state.from = o.from || null;
    dlg.setAttribute('data-view', view);

    if (view === 'compare') {
      setHead('Comparar planes', '');
      dlgBody.innerHTML = compareHTML();
    } else if (view === 'detail' && p) {
      setHead('Plan ' + p.name, '');
      dlgBody.innerHTML = detailHTML(p);
    } else {
      view = state.view = 'form';
      dlg.setAttribute('data-view', 'form');
      setHead('Simular solicitud', DEMO_SUB);
      dlgBody.innerHTML = formHTML(o.planId, o.from);
      bindForm(o.from);
    }
    dlgBody.scrollTop = 0;

    function focusStart() {
      var target = view === 'form'
        ? document.getElementById(o.planId ? 'pf-name' : 'pf-plan')
        : document.getElementById('plan-view');
      if (target) target.focus({ preventScroll: true });
    }
    if (!wasOpen) {
      ui.openDialog(dlg, o.opener);
      window.requestAnimationFrame(focusStart);
    } else {
      focusStart();
      ui.announce(dlgTitle.textContent + '.');
    }
  }

  /* API pública: abre el formulario de simulación directamente (con o sin plan elegido). */
  plans.openRequest = function (opts) {
    opts = opts || {};
    show('form', { planId: opts.planId, opener: opts.opener });
  };
  plans.openDetail = function (opts) { show('detail', { planId: opts.planId, opener: opts.opener }); };
  plans.openCompare = function (opts) { show('compare', { opener: (opts || {}).opener }); };

  plans.init = function () {
    wrap = document.getElementById('plans-wrap');
    dlg = document.getElementById('dlg-plan');
    dlgBody = document.getElementById('plan-dlg-body');
    dlgTitle = document.getElementById('dlg-plan-title');
    dlgSub = document.getElementById('dlg-plan-sub');
    renderCards();

    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-plan-open]');
      if (btn) plans.openDetail({ planId: btn.getAttribute('data-plan-open'), opener: btn });
    });
    var cmp = document.getElementById('plans-compare');
    if (cmp) cmp.addEventListener('click', function () { plans.openCompare({ opener: cmp }); });

    dlgBody.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (!go) return;
      var where = go.getAttribute('data-go'), id = go.getAttribute('data-plan');
      if (where === 'compare') show('compare');
      else if (where === 'detail') show('detail', { planId: id });
      else if (where === 'form') show('form', { planId: id, from: state.view === 'detail' ? 'detail' : state.view === 'compare' ? 'compare' : null });
    });
  };
})(window.IC = window.IC || {});
