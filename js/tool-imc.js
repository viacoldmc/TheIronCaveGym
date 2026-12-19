/* Mi Cueva · Índice de masa corporal. Categorías de adultos de la OMS; no se aplican a menores de 18 años.
 * Paso 1: tus datos. Paso 2: el resultado. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc;
  var tools = (IC.tools = IC.tools || {});

  var form, wiz;

  /* El IMC siempre con un decimal: 25.0, no 25 */
  function bmiText(n) { return ui.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

  var SCALE_MIN = 14, SCALE_MAX = 44;
  var RANGE_TEXT = {
    under: 'menos de 18.5', normal: '18.5 a 24.9', over: '25 a 29.9', ob1: '30 a 34.9', ob2: '35 a 39.9', ob3: '40 o más'
  };

  function scaleBar(value) {
    var span = SCALE_MAX - SCALE_MIN;
    var pos = Math.max(0, Math.min(100, ((value - SCALE_MIN) / span) * 100));
    var cuts = [18.5, 25, 30, 35, 40], prev = SCALE_MIN, segs = '';
    cuts.concat([SCALE_MAX]).forEach(function (c, i) {
      segs += '<span class="seg-' + i + '" style="flex:' + (c - prev) + '"></span>';
      prev = c;
    });
    return '<div class="bmi-scale" aria-hidden="true"><div class="bmi-track">' + segs + '</div><span class="bmi-marker" style="left:' + pos + '%"></span></div>';
  }

  function renderResult(r, v) {
    var imperial = v.units === 'imperial';
    var weightUnit = imperial ? 'lb' : 'kg';
    var cat = r.category;
    var html = '<div class="result"><h3 class="result-title" id="imc-result-title" tabindex="-1">Tu IMC</h3>' +
      '<p class="result-big"><span class="num">' + bmiText(r.value) + '</span><span class="unit">kg/m²</span></p>';

    if (r.adult) {
      html += '<p class="result-sub">' + cat.label + '</p>' + scaleBar(r.value);
      var lo = r.healthyKg[0], hi = r.healthyKg[1];
      if (imperial) { lo = calc.kgToLb(lo); hi = calc.kgToLb(hi); }
      html += '<p class="healthy">Para tu estatura, un IMC de 18.5 a 24.9 corresponde a <strong>' + ui.decimal(lo, 1) + ' a ' + ui.decimal(hi, 1) + ' ' + weightUnit + '</strong>.</p>' +
        '<p class="note">No distingue músculo de grasa: tómalo como referencia general, no como diagnóstico.</p>';
    } else {
      html += scaleBar(r.value) +
        '<div class="callout callout-warn">' + ui.icon.alert + '<p><strong>Sin categoría para menores de 18 años.</strong> En niñas, niños y adolescentes el IMC se interpreta con curvas de crecimiento por edad y sexo. Aquí solo se muestra el número. Consulta a una persona profesional de la salud.</p></div>';
    }

    html += '<div class="result-actions"><button type="button" class="btn btn-secondary" data-act="back">Cambiar mis datos</button></div>';

    html += '<details class="method"><summary>Categorías y fórmula</summary><div class="method-body">';
    if (r.adult) {
      html += '<ol class="bmi-list">' + calc.BMI_CATEGORIES.map(function (c) {
        var on = c.id === cat.id;
        return '<li' + (on ? ' aria-current="true" class="is-current"' : '') + '><span class="cat-name">' + c.label + '</span><span class="cat-range">' + RANGE_TEXT[c.id] + '</span>' +
          (on ? '<span class="cat-you">Tu categoría</span>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    html += '<p>IMC = peso (kg) ÷ estatura (m)². Con tus datos: ' + ui.decimal(v.weightKg, 1) + ' ÷ (' + ui.decimal(v.heightCm / 100, 2) + ')² = <strong>' + bmiText(r.value) + '</strong>. ' +
      'El valor se redondea a un decimal y esa cifra es la que se compara con las categorías.</p>' +
      '<p>Las categorías son las de adultos (18 años o más) según la clasificación de la OMS. Si escribes libras, pies y pulgadas, se convierten a kilos y centímetros antes de calcular.</p>' +
      '</div></details></div>';

    wiz.pane(2).innerHTML = html;
  }

  function onSubmit() {
    var v = form.values();
    form.save(v);
    var r = calc.computeBmi(v);
    if (r.errors) {
      form.showErrors(r.errors);
      form.focusFirstError(r.errors);
      return;
    }
    form.clearErrors();
    renderResult(r, v);
    wiz.go(2, { focus: document.getElementById('imc-result-title'), quiet: true });
    ui.announce('Tu IMC es ' + bmiText(r.value) + (r.adult ? ', ' + r.category.label.toLowerCase() : ', sin categoría porque eres menor de 18 años') + '.');
  }

  tools.imc = {
    mount: function () {
      wiz = IC.wizard.create(document.getElementById('imc-mount'), { id: 'imc' });
      form = IC.fields.bodyForm(wiz.pane(1), { id: 'imc', submitLabel: 'Calcular IMC', onSubmit: onSubmit });
      wiz.pane(2).addEventListener('click', function (e) {
        if (!e.target.closest('[data-act="back"]')) return;
        wiz.go(1, { quiet: true });
        form.focusFirst();
      });
    },
    show: function () { form.refresh(); wiz.go(1, { quiet: true }); }
  };
})(window.IC = window.IC || {});
