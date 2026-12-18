/* Mi Cueva · Índice de masa corporal. Categorías de adultos de la OMS; no se aplican a menores de 18 años. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc;
  var tools = (IC.tools = IC.tools || {});

  var form, resultEl;

  /* El IMC siempre con un decimal: 25.0, no 25 */
  function bmiText(n) { return ui.number(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

  var SCALE_MIN = 14, SCALE_MAX = 44;
  var RANGE_TEXT = {
    under: 'menos de 18.5', normal: '18.5 a 24.9', over: '25 a 29.9', ob1: '30 a 34.9', ob2: '35 a 39.9', ob3: '40 o más'
  };

  function shell(inner) {
    resultEl.innerHTML = '<h3 class="result-title" id="imc-result-title" tabindex="-1">Tu IMC</h3>' + inner;
  }

  function renderEmpty() {
    shell('<div class="result-empty"><p>Escribe edad, estatura y peso. Tu IMC aparece aquí y se actualiza mientras escribes.</p>' +
      '<p class="note">Funciona para edades de 2 a 110 años, pero solo en adultos (18 o más) se muestra una categoría.</p></div>');
  }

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
    var units = v.units, imperial = units === 'imperial';
    var weightUnit = imperial ? 'lb' : 'kg';
    var cat = r.category;
    var html = '<p class="result-big"><span class="num">' + bmiText(r.value) + '</span><span class="unit">kg/m²</span></p>';

    if (r.adult) {
      html += '<p class="result-sub">' + cat.label + '</p>' + scaleBar(r.value);
      html += '<ol class="bmi-list">' + calc.BMI_CATEGORIES.map(function (c) {
        var on = c.id === cat.id;
        return '<li' + (on ? ' aria-current="true" class="is-current"' : '') + '><span class="cat-name">' + c.label + '</span><span class="cat-range">' + RANGE_TEXT[c.id] + '</span>' +
          (on ? '<span class="cat-you">Tu categoría</span>' : '') + '</li>';
      }).join('') + '</ol>';
      var lo = r.healthyKg[0], hi = r.healthyKg[1];
      if (imperial) { lo = calc.kgToLb(lo); hi = calc.kgToLb(hi); }
      html += '<p class="healthy">Para tu estatura, un IMC de 18.5 a 24.9 corresponde a un peso de <strong>' + ui.decimal(lo, 1) + ' a ' + ui.decimal(hi, 1) + ' ' + weightUnit + '</strong>.</p>';
    } else {
      html += scaleBar(r.value) +
        '<div class="callout callout-warn">' + ui.icon.alert + '<p><strong>Sin categoría para menores de 18 años.</strong> En niñas, niños y adolescentes el IMC se interpreta con curvas de crecimiento por edad y sexo, no con las categorías de adultos. Aquí solo se muestra el número. Para saber qué significa en tu caso, consulta a una persona profesional de la salud.</p></div>';
    }

    html += '<div class="callout">' + ui.icon.info + '<p><strong>El IMC no distingue entre músculo y grasa.</strong> Una persona con mucha masa muscular puede tener un IMC alto sin exceso de grasa, y lo contrario también pasa. Tómalo como una referencia general, no como un diagnóstico.</p></div>';

    html += '<details class="method"><summary>Fórmula y supuestos</summary><div class="method-body">' +
      '<p>IMC = peso (kg) ÷ estatura (m)². Con tus datos: ' + ui.decimal(v.weightKg, 1) + ' ÷ (' + ui.decimal(v.heightCm / 100, 2) + ')² = <strong>' + bmiText(r.value) + '</strong>. ' +
      'El valor se redondea a un decimal y esa cifra es la que se compara con las categorías.</p>' +
      '<p>Categorías para adultos (18 años o más), según la clasificación de la OMS: bajo peso, menos de 18.5; peso normal, de 18.5 a 24.9; sobrepeso, de 25 a 29.9; obesidad grado I, de 30 a 34.9; grado II, de 35 a 39.9; grado III, 40 o más.</p>' +
      '<p>Si escribes libras, pies y pulgadas, se convierten a kilos y centímetros antes de calcular.</p></div></details>';

    shell(html);
  }

  function update(submit) {
    var v = form.values();
    form.save(v);
    var r = calc.computeBmi(v);
    if (r.errors) { form.showErrors(r.errors, submit); renderEmpty(); }
    else { form.showErrors({}, false); renderResult(r, v); }
    return r;
  }

  function onSubmit() {
    form.touchAll();
    var r = update(true);
    if (r.errors) { form.focusFirstError(r.errors); return; }
    ui.announce('Tu IMC es ' + bmiText(r.value) + (r.adult ? ', ' + r.category.label.toLowerCase() : ', sin categoría porque eres menor de 18 años') + '.');
    var title = document.getElementById('imc-result-title');
    if (title) { title.scrollIntoView({ block: 'start', behavior: ui.reducedMotion() ? 'auto' : 'smooth' }); title.focus({ preventScroll: true }); }
  }

  tools.imc = {
    mount: function () {
      var host = document.getElementById('imc-mount');
      host.innerHTML = '<div class="calc-layout"><div class="calc-form-col" id="imc-form-host"></div>' +
        '<div class="calc-result-col"><div class="result" id="imc-result" aria-labelledby="imc-result-title"></div></div></div>';
      resultEl = document.getElementById('imc-result');
      form = IC.fields.bodyForm(document.getElementById('imc-form-host'), {
        id: 'imc', submitLabel: 'Calcular IMC',
        onChange: function () { update(false); },
        onSubmit: onSubmit
      });
      update(false);
    },
    show: function () { form.refresh(); update(false); }
  };
})(window.IC = window.IC || {});
