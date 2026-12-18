/* Mi Cueva · Calorías y macros (Mifflin-St Jeor). La fórmula y los límites están en js/calc.js. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc;
  var tools = (IC.tools = IC.tools || {});

  var form, resultEl, lastSummary = '';

  var GOAL_TEXT = {
    maintain: 'Mantener peso: ×1 sobre tu gasto diario.',
    lose: 'Perder peso: ×0.8 sobre tu gasto diario (un 20% menos).',
    gain: 'Ganar peso: ×1.1 sobre tu gasto diario (un 10% más).'
  };
  var NOTE_TEXT = {
    'floor-bmr': 'Al perder peso, el cálculo no baja de tu metabolismo basal. Por eso el déficit es menor al 20%.',
    'floor-min': 'Se aplicó el mínimo de ' + calc.MACRO_RULES.minKcal.toLocaleString('es-MX') + ' kcal que usa esta calculadora.',
    cap: 'Se aplicó el máximo de ' + calc.MACRO_RULES.maxKcal.toLocaleString('es-MX') + ' kcal que usa esta calculadora.',
    'protein-cap': 'La proteína se limitó al 35% de las calorías, así que quedó por debajo de los gramos por kilo del objetivo.'
  };

  function resultShell(inner) {
    resultEl.innerHTML = '<h3 class="result-title" id="macros-result-title" tabindex="-1">Tu estimación diaria</h3>' + inner;
  }

  function renderEmpty() {
    lastSummary = '';
    resultShell('<div class="result-empty"><p>Completa edad, sexo, estatura y peso. Aquí aparecen tus calorías y macronutrientes, y se actualizan mientras escribes.</p>' +
      '<p class="note">La calculadora es para adultos de 18 a 80 años. Es una estimación orientativa, no consejo médico ni nutricional.</p></div>');
  }

  function renderResult(r, v) {
    var f = ui.number, goal = calc.GOALS[v.goal], act = calc.ACTIVITY[v.activity];
    var sexLabel = { m: 'hombre, +5', f: 'mujer, −161', x: 'promedio de ambas, −78' }[v.sex];
    var constant = calc.SEX_CONSTANT[v.sex];
    var constText = (constant >= 0 ? '+ ' : '− ') + Math.abs(constant);

    lastSummary = 'The Iron Cave (demo) · Estimación diaria: ' + f(r.kcal) + ' kcal, proteína ' + r.protein + ' g, grasa ' + r.fat + ' g, carbohidratos ' + r.carbs + ' g. Es una estimación orientativa.';

    var notes = r.notes.map(function (n) { return '<li>' + ui.icon.alert + '<span>' + ui.esc(NOTE_TEXT[n]) + '</span></li>'; }).join('');

    resultShell(
      '<p class="result-big"><span class="num">' + f(r.kcal) + '</span><span class="unit">kcal al día</span></p>' +
      '<p class="result-sub">Objetivo: ' + goal.label.toLowerCase() + '</p>' +
      '<div class="macro-bar" aria-hidden="true">' +
        '<span class="m-protein" style="flex:' + r.share.protein + '"></span><span class="m-fat" style="flex:' + r.share.fat + '"></span><span class="m-carbs" style="flex:' + r.share.carbs + '"></span></div>' +
      '<dl class="macro-rows">' +
        macroRow('m-protein', 'Proteína', r.protein, r.share.protein) +
        macroRow('m-fat', 'Grasa', r.fat, r.share.fat) +
        macroRow('m-carbs', 'Carbohidratos', r.carbs, r.share.carbs) +
      '</dl>' +
      (notes ? '<ul class="result-notes">' + notes + '</ul>' : '') +
      '<dl class="breakdown">' +
        '<div><dt>Metabolismo basal</dt><dd>' + f(r.bmr) + ' kcal</dd></div>' +
        '<div><dt>Gasto diario con actividad ' + act.label.toLowerCase() + ' (×' + act.factor + ')</dt><dd>' + f(r.tdee) + ' kcal</dd></div>' +
        '<div><dt>Después del objetivo</dt><dd>' + f(r.kcal) + ' kcal</dd></div>' +
      '</dl>' +
      '<div class="result-actions"><button type="button" class="btn btn-secondary" data-act="copy">Copiar resumen</button><span class="copy-msg" data-copy-msg role="status"></span></div>' +
      '<details class="method"><summary>Fórmula y supuestos</summary><div class="method-body">' +
        '<ol>' +
          '<li><strong>Metabolismo basal (Mifflin-St Jeor).</strong> 10 × peso (kg) + 6.25 × estatura (cm) − 5 × edad + constante del sexo (' + sexLabel + ').<br>' +
            'Con tus datos: 10 × ' + ui.decimal(v.weightKg, 1) + ' + 6.25 × ' + ui.decimal(v.heightCm, 1) + ' − 5 × ' + v.age + ' ' + constText + ' = <strong>' + f(r.bmr) + ' kcal</strong>.</li>' +
          '<li><strong>Gasto diario.</strong> Metabolismo basal × factor de actividad. Tu nivel (' + act.label.toLowerCase() + ') usa ×' + act.factor + ', y da <strong>' + f(r.tdee) + ' kcal</strong>.</li>' +
          '<li><strong>Ajuste por objetivo.</strong> ' + GOAL_TEXT[v.goal] + ' El resultado se redondea a 5 kcal, nunca baja de ' + f(calc.MACRO_RULES.minKcal) + ' kcal (al perder peso, tampoco de tu metabolismo basal) y nunca pasa de ' + f(calc.MACRO_RULES.maxKcal) + ' kcal.</li>' +
          '<li><strong>Proteína.</strong> ' + goal.protein + ' g por kilo de peso, con tope del 35% de las calorías. <strong>Grasa.</strong> 25% de las calorías, a 9 kcal por gramo. <strong>Carbohidratos.</strong> El resto, a 4 kcal por gramo.</li>' +
        '</ol>' +
        '<p>Supuestos: adulto sano de 18 a 80 años, sin embarazo ni lactancia, sin condiciones médicas que cambien el gasto de energía. Las fórmulas de predicción tienen un margen de error individual. Úsala como punto de partida y ajusta según cómo cambie tu peso en dos a cuatro semanas.</p>' +
      '</div></details>' +
      '<p class="note">Estimación orientativa. No sustituye la opinión de una persona profesional de la nutrición o la medicina.</p>'
    );
  }

  function macroRow(cls, name, grams, share) {
    return '<div class="macro-row"><dt><span class="swatch ' + cls + '" aria-hidden="true"></span>' + name + '</dt><dd><strong>' + grams + ' g</strong><span>' + share + '% de las calorías</span></dd></div>';
  }

  function update(submit) {
    var v = form.values();
    form.save(v);
    var r = calc.estimateMacros(v);
    if (r.errors) { form.showErrors(r.errors, submit); renderEmpty(); }
    else { form.showErrors({}, false); renderResult(r, v); }
    return r;
  }

  function onSubmit() {
    form.touchAll();
    var r = update(true);
    if (r.errors) { form.focusFirstError(r.errors); return; }
    ui.announce('Resultado: ' + ui.number(r.kcal) + ' calorías al día, ' + r.protein + ' gramos de proteína, ' + r.fat + ' de grasa y ' + r.carbs + ' de carbohidratos.');
    var title = document.getElementById('macros-result-title');
    if (title) { title.scrollIntoView({ block: 'start', behavior: ui.reducedMotion() ? 'auto' : 'smooth' }); title.focus({ preventScroll: true }); }
  }

  tools.macros = {
    mount: function () {
      var host = document.getElementById('macros-mount');
      host.innerHTML = '<div class="calc-layout"><div class="calc-form-col" id="macros-form-host"></div>' +
        '<div class="calc-result-col"><div class="result" id="macros-result" aria-labelledby="macros-result-title"></div></div></div>';
      resultEl = document.getElementById('macros-result');
      form = IC.fields.bodyForm(document.getElementById('macros-form-host'), {
        id: 'macros', sex: true, activity: true, goal: true, submitLabel: 'Calcular',
        onChange: function () { update(false); },
        onSubmit: onSubmit
      });
      resultEl.addEventListener('click', function (e) {
        if (!e.target.closest('[data-act="copy"]')) return;
        var msg = resultEl.querySelector('[data-copy-msg]');
        IC.fields.copy(lastSummary).then(function (ok) { msg.textContent = ok ? 'Copiado.' : 'Tu navegador no permitió copiar. Selecciona el texto a mano.'; });
      });
      update(false);
    },
    show: function () { form.refresh(); update(false); }
  };
})(window.IC = window.IC || {});
