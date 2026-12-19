/* Mi Cueva · 1RM estimada con la fórmula de Epley. Fórmula y límites en js/calc.js.
 * Paso 1: tu serie. Paso 2: el resultado. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc, store = IC.store, fields = IC.fields;
  var tools = (IC.tools = IC.tools || {});

  var host, wiz;

  var PRECISION = {
    high: { label: 'Fiabilidad alta', text: 'Con 1 a 5 repeticiones la estimación es la más fiable.' },
    medium: { label: 'Fiabilidad media', text: 'Con 6 a 10 repeticiones sirve como referencia, pero puede alejarse de tu máximo real.' },
    low: { label: 'Fiabilidad baja', text: 'Con más de 10 repeticiones la fórmula se aleja mucho de tu máximo real. Úsala solo como orientación o repite la serie con una carga que puedas mover entre 3 y 5 veces.' }
  };
  var HEADLINE = [90, 80, 70, 60];

  function state() { return store.get().oneRm; }
  function q(sel) { return host.querySelector(sel); }

  function formHTML() {
    var s = state(), lb = s.units === 'imperial';
    var w = s.weightKg === null ? '' : String(Math.round((lb ? calc.kgToLb(s.weightKg) : s.weightKg) * 10) / 10);
    return '<form class="calc-form" id="rm1-form" novalidate>' +
      '<div class="error-summary" id="rm1-summary" role="alert" tabindex="-1" hidden></div>' +
      fields.segmented('rm1-units', 'Unidades', [{ value: 'metric', label: 'Kilogramos (kg)' }, { value: 'imperial', label: 'Libras (lb)' }], s.units, 'is-units') +
      '<div class="form-grid is-two">' +
        fields.field('weight', 'rm1-weight', 'Peso levantado', fields.input('rm1-weight', { key: 'weight', value: w, unit: lb ? 'lb' : 'kg', placeholder: lb ? '225' : '100' })) +
        fields.field('reps', 'rm1-reps', 'Repeticiones completas', fields.input('rm1-reps', { key: 'reps', value: s.reps === null ? '' : s.reps, unit: 'reps', inputmode: 'numeric', placeholder: '5', hint: true }), 'Entre 1 y 30, con buena técnica.') +
      '</div>' +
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

  function showErrors(errors) {
    var units = state().units;
    ['weight', 'reps'].forEach(function (key) {
      fields.setError(host, key, errors[key] ? fields.message(key, errors[key], units, key === 'weight' ? 'el peso levantado' : null) : '');
    });
    var summary = q('#rm1-summary'), n = Object.keys(errors).length;
    if (n) {
      summary.innerHTML = ui.icon.alert + '<span>' + (n === 1 ? 'Falta o hay que corregir 1 dato' : 'Faltan o hay que corregir ' + n + ' datos') + ' para estimar.</span>';
      summary.hidden = false;
    } else summary.hidden = true;
  }

  function renderResult(r, v) {
    var lb = v.units === 'imperial', unit = lb ? 'lb' : 'kg';
    function show(kg, step) { var n = lb ? calc.kgToLb(kg) : kg; return ui.decimal(Math.round(n / step) * step, 1); }
    var step = lb ? 1 : 0.5;
    var p = PRECISION[r.precision];

    function rows(list) {
      return list.map(function (row) {
        return '<tr' + (row.percent === 100 ? ' class="is-max"' : '') + '><th scope="row">' + row.percent + '%</th><td>' + show(row.kg, step) + ' ' + unit + '</td><td>' + row.reps + '</td></tr>';
      }).join('');
    }
    function table(list, caption) {
      return '<table class="rm-table"><caption>' + caption + '</caption>' +
        '<thead><tr><th scope="col">% del 1RM</th><th scope="col">Peso</th><th scope="col">Reps aprox.</th></tr></thead><tbody>' + rows(list) + '</tbody></table>';
    }

    var formulaLine = v.reps === 1
      ? 'Con 1 repetición, el peso levantado (' + ui.decimal(lb ? calc.kgToLb(v.weightKg) : v.weightKg, 1) + ' ' + unit + ') ya es tu 1RM: no hay nada que estimar.'
      : '1RM = peso × (1 + repeticiones ÷ 30). Con tus datos: ' + ui.decimal(lb ? calc.kgToLb(v.weightKg) : v.weightKg, 1) + ' × (1 + ' + v.reps + ' ÷ 30) = <strong>' + ui.decimal(lb ? calc.kgToLb(r.oneRmKg) : r.oneRmKg, 1) + ' ' + unit + '</strong>.';

    wiz.pane(2).innerHTML = '<div class="result">' +
      '<h3 class="result-title" id="rm1-result-title" tabindex="-1">Tu 1RM estimada</h3>' +
      '<p class="result-big"><span class="num">' + show(r.oneRmKg, step) + '</span><span class="unit">' + unit + ' estimados</span></p>' +
      '<p class="result-sub">' + p.label + '</p>' +
      '<p class="healthy">' + p.text + '</p>' +
      table(r.table.filter(function (row) { return HEADLINE.indexOf(row.percent) >= 0; }), 'Cargas de trabajo habituales') +
      '<div class="result-actions"><button type="button" class="btn btn-secondary" data-act="back">Cambiar mis datos</button></div>' +
      '<details class="method"><summary>Tabla completa y fórmula</summary><div class="method-body">' +
        table(r.table, 'Carga por porcentaje de tu 1RM estimada') +
        '<p>Se usa la fórmula de Epley. ' + formulaLine + '</p>' +
        '<p>Cada fila de la tabla es un porcentaje de esa cifra. Para estimar las repeticiones se despeja la misma fórmula: repeticiones = 30 × (100 ÷ porcentaje − 1). Pasadas unas 12, la relación entre porcentaje y repeticiones varía mucho entre personas y ejercicios. Los pesos se redondean a ' + (lb ? '1 lb' : '0.5 kg') + '.</p>' +
        '<p>Supuestos: una serie con técnica constante, sin pausas ni rebotes, y cerca de tu límite. Estimar es más seguro que probar un máximo real, pero cualquier carga alta pide calentamiento y, en sentadilla o press de banca, una persona que te asista.</p>' +
      '</div></details></div>';
  }

  function onSubmit() {
    var v = values();
    save(v);
    var r = calc.estimateOneRm(v);
    if (r.errors) {
      showErrors(r.errors);
      ui.focusSoft(r.errors.weight ? q('#rm1-weight') : q('#rm1-reps'));
      return;
    }
    showErrors({});
    renderResult(r, v);
    wiz.go(2, { focus: document.getElementById('rm1-result-title'), quiet: true });
    var lb = v.units === 'imperial';
    ui.announce('Tu 1RM estimada es ' + ui.decimal(lb ? calc.kgToLb(r.oneRmKg) : r.oneRmKg, 1) + (lb ? ' libras.' : ' kilogramos.'));
  }

  function build() {
    wiz.pane(1).innerHTML = formHTML();
    var f = q('#rm1-form');
    /* Escribir solo quita el aviso del campo que corriges; no calcula ni mueve nada. */
    f.addEventListener('input', function (e) {
      var key = e.target.getAttribute && e.target.getAttribute('data-key');
      if (!key) return;
      fields.setError(host, key, '');
      if (!f.querySelector('[aria-invalid="true"]')) q('#rm1-summary').hidden = true;
    });
    f.addEventListener('change', function (e) {
      if (!e.target.matches('input[name="rm1-units"]')) return;
      var v = values();           // se lee con las unidades anteriores
      save(v);
      store.update(function (s) { s.oneRm.units = e.target.value; });
      build();
      ui.announce('Unidades cambiadas a ' + (e.target.value === 'imperial' ? 'libras' : 'kilogramos') + '.');
      var again = q('input[name="rm1-units"]:checked'); if (again) again.focus({ preventScroll: true });
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); onSubmit(); });
    f.querySelector('[data-act="clear"]').addEventListener('click', function () {
      store.update(function (s) { s.oneRm.weightKg = null; s.oneRm.reps = null; });
      build();
      var again = q('[data-act="clear"]'); if (again) again.focus({ preventScroll: true });
      ui.announce('Datos borrados.');
    });
  }

  tools.rm1 = {
    mount: function () {
      host = document.getElementById('rm1-mount');
      wiz = IC.wizard.create(host, { id: 'rm1' });
      build();
      wiz.pane(2).addEventListener('click', function (e) {
        if (!e.target.closest('[data-act="back"]')) return;
        wiz.go(1, { quiet: true });
        ui.focusSoft(q('#rm1-weight'));
      });
    },
    show: function () { build(); wiz.go(1, { quiet: true }); }
  };
})(window.IC = window.IC || {});
