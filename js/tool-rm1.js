/* Mi Cueva · 1RM estimada con la fórmula de Epley. Fórmula y límites en js/calc.js. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc, store = IC.store, fields = IC.fields;
  var tools = (IC.tools = IC.tools || {});

  var host, formEl, resultEl, touched = {};

  var PRECISION = {
    high: { label: 'Fiabilidad alta', text: 'Con 1 a 5 repeticiones la estimación es la más fiable.' },
    medium: { label: 'Fiabilidad media', text: 'Con 6 a 10 repeticiones sirve como referencia, pero puede alejarse de tu máximo real.' },
    low: { label: 'Fiabilidad baja', text: 'Con más de 10 repeticiones la fórmula se aleja mucho de tu máximo real. Úsala solo como orientación o repite la serie con una carga que puedas mover entre 3 y 5 veces.' }
  };

  function state() { return store.get().oneRm; }
  function q(sel) { return host.querySelector(sel); }

  function formHTML() {
    var s = state(), lb = s.units === 'imperial';
    var w = s.weightKg === null ? '' : String(Math.round((lb ? calc.kgToLb(s.weightKg) : s.weightKg) * 10) / 10);
    return '<form class="calc-form" id="rm1-form" novalidate>' +
      '<div class="error-summary" id="rm1-summary" role="alert" tabindex="-1" hidden></div>' +
      fields.segmented('rm1-units', 'Unidades', [{ value: 'metric', label: 'Kilogramos (kg)' }, { value: 'imperial', label: 'Libras (lb)' }], s.units) +
      fields.field('weight', 'rm1-weight', 'Peso levantado', fields.input('rm1-weight', { key: 'weight', value: w, unit: lb ? 'lb' : 'kg', placeholder: lb ? '225' : '100' })) +
      fields.field('reps', 'rm1-reps', 'Repeticiones completas', fields.input('rm1-reps', { key: 'reps', value: s.reps === null ? '' : s.reps, unit: 'reps', inputmode: 'numeric', placeholder: '5', hint: true }), 'Entre 1 y 30. Cuenta solo las que hiciste con buena técnica.') +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">Estimar 1RM</button>' +
      '<button type="button" class="btn btn-ghost" data-act="clear">Borrar estos datos</button></div></form>';
  }

  function values() {
    var lb = state().units === 'imperial';
    var w = fields.readNumber(q('#rm1-weight').value);
    return {
      units: state().units,
      weightKg: w === null || w === Infinity ? w : (lb ? calc.lbToKg(w) : w),
      reps: fields.readNumber(q('#rm1-reps').value)
    };
  }

  function save(v) {
    store.update(function (s) {
      s.oneRm.weightKg = Number.isFinite(v.weightKg) ? v.weightKg : null;
      s.oneRm.reps = Number.isFinite(v.reps) ? v.reps : null;
    });
  }

  function showErrors(errors, all) {
    var units = state().units;
    ['weight', 'reps'].forEach(function (key) {
      var msg = (all || touched[key]) && errors[key] ? fields.message(key, errors[key], units, key === 'weight' ? 'el peso levantado' : null) : '';
      fields.setError(host, key, msg);
    });
    var summary = q('#rm1-summary'), n = Object.keys(errors).length;
    if (all && n) {
      summary.innerHTML = ui.icon.alert + '<span>Faltan o hay que corregir ' + n + (n === 1 ? ' dato' : ' datos') + ' para estimar.</span>';
      summary.hidden = false;
    } else if (!n) summary.hidden = true;
  }

  function shell(inner) {
    resultEl.innerHTML = '<h3 class="result-title" id="rm1-result-title" tabindex="-1">Tu 1RM estimada</h3>' + inner;
  }

  function renderEmpty() {
    shell('<div class="result-empty"><p>Escribe el peso que levantaste y cuántas repeticiones completaste. Aquí aparecen tu repetición máxima estimada y una tabla de cargas por porcentaje.</p>' +
      '<p class="note">Usa una serie hecha cerca del fallo técnico. Entre menos repeticiones, más fiable la estimación.</p></div>');
  }

  function renderResult(r, v) {
    var lb = v.units === 'imperial', unit = lb ? 'lb' : 'kg';
    function show(kg, step) { var n = lb ? calc.kgToLb(kg) : kg; return ui.decimal(Math.round(n / step) * step, 1); }
    var step = lb ? 1 : 0.5;
    var p = PRECISION[r.precision];

    var rows = r.table.map(function (row) {
      return '<tr' + (row.percent === 100 ? ' class="is-max"' : '') + '><th scope="row">' + row.percent + '%</th><td>' + show(row.kg, step) + ' ' + unit + '</td><td>' + row.reps + '</td></tr>';
    }).join('');

    var formulaLine = v.reps === 1
      ? 'Con 1 repetición, el peso levantado (' + ui.decimal(lb ? calc.kgToLb(v.weightKg) : v.weightKg, 1) + ' ' + unit + ') ya es tu 1RM: no hay nada que estimar.'
      : '1RM = peso × (1 + repeticiones ÷ 30). Con tus datos: ' + ui.decimal(lb ? calc.kgToLb(v.weightKg) : v.weightKg, 1) + ' × (1 + ' + v.reps + ' ÷ 30) = <strong>' + ui.decimal(lb ? calc.kgToLb(r.oneRmKg) : r.oneRmKg, 1) + ' ' + unit + '</strong>.';

    shell(
      '<p class="result-big"><span class="num">' + show(r.oneRmKg, step) + '</span><span class="unit">' + unit + ' estimados</span></p>' +
      '<p class="result-sub">' + p.label + '</p>' +
      '<div class="callout' + (r.precision === 'low' ? ' callout-warn' : '') + '">' + (r.precision === 'low' ? ui.icon.alert : ui.icon.info) + '<p>' + p.text + '</p></div>' +
      '<table class="rm-table"><caption>Carga por porcentaje de tu 1RM estimada</caption>' +
        '<thead><tr><th scope="col">% del 1RM</th><th scope="col">Peso</th><th scope="col">Repeticiones aprox.</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="note">Las repeticiones de la tabla salen de la misma fórmula y son una guía. Pasadas unas 12, la relación entre porcentaje y repeticiones varía mucho entre personas y ejercicios. Los pesos se redondean a ' + (lb ? '1 lb' : '0.5 kg') + '.</p>' +
      '<details class="method"><summary>Fórmula y supuestos</summary><div class="method-body">' +
        '<p>Se usa la fórmula de Epley. ' + formulaLine + '</p>' +
        '<p>Cada fila de la tabla es un porcentaje de esa cifra. Para estimar las repeticiones se despeja la misma fórmula: repeticiones = 30 × (100 ÷ porcentaje − 1).</p>' +
        '<p>Supuestos: una serie con técnica constante, sin pausas ni rebotes, y cerca de tu límite. La precisión baja a medida que suben las repeticiones: por eso se avisa con más de 5 y con más de 10.</p>' +
        '<p>Estimar es más seguro que probar un máximo real, pero cualquier carga alta pide calentamiento y, en ejercicios como sentadilla o press de banca, una persona que te asista.</p>' +
      '</div></details>'
    );
  }

  function update(submit) {
    var v = values();
    save(v);
    var r = calc.estimateOneRm(v);
    if (r.errors) { showErrors(r.errors, submit); renderEmpty(); }
    else { showErrors({}, false); renderResult(r, v); }
    return r;
  }

  function build() {
    touched = {};
    formEl.innerHTML = formHTML();
    var form = q('#rm1-form');
    form.addEventListener('input', function (e) { if (e.target.matches('input[type="text"]')) update(false); });
    form.addEventListener('focusout', function (e) {
      var key = e.target.getAttribute && e.target.getAttribute('data-key');
      if (key) { touched[key] = true; update(false); }
    });
    form.addEventListener('change', function (e) {
      if (!e.target.matches('input[name="rm1-units"]')) return;
      var v = values();           // se lee con las unidades anteriores
      save(v);
      store.update(function (s) { s.oneRm.units = e.target.value; });
      build();
      update(false);
      ui.announce('Unidades cambiadas a ' + (e.target.value === 'imperial' ? 'libras' : 'kilogramos') + '.');
      var again = q('input[name="rm1-units"]:checked'); if (again) again.focus();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      touched = { weight: true, reps: true };
      var r = update(true);
      if (r.errors) {
        var first = r.errors.weight ? q('#rm1-weight') : q('#rm1-reps');
        first.focus();
        return;
      }
      ui.announce('Tu 1RM estimada es ' + ui.decimal(state().units === 'imperial' ? calc.kgToLb(r.oneRmKg) : r.oneRmKg, 1) + (state().units === 'imperial' ? ' libras.' : ' kilogramos.'));
      var title = document.getElementById('rm1-result-title');
      if (title) { title.scrollIntoView({ block: 'start', behavior: ui.reducedMotion() ? 'auto' : 'smooth' }); title.focus({ preventScroll: true }); }
    });
    form.querySelector('[data-act="clear"]').addEventListener('click', function () {
      store.update(function (s) { s.oneRm.weightKg = null; s.oneRm.reps = null; });
      build(); update(false);
      q('#rm1-weight').focus();
      ui.announce('Datos borrados.');
    });
  }

  tools.rm1 = {
    mount: function () {
      host = document.getElementById('rm1-mount');
      host.innerHTML = '<div class="calc-layout"><div class="calc-form-col" id="rm1-form-host"></div>' +
        '<div class="calc-result-col"><div class="result" id="rm1-result" aria-labelledby="rm1-result-title"></div></div></div>';
      formEl = document.getElementById('rm1-form-host');
      resultEl = document.getElementById('rm1-result');
      build();
      update(false);
    },
    show: function () { build(); update(false); }
  };
})(window.IC = window.IC || {});
