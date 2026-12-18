/* Campos compartidos de Mi Cueva: unidades métrico/imperial, lectura tolerante y mensajes de error.
 * Calorías/macros e IMC comparten el mismo perfil (edad, estatura, peso) guardado en IC.store. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc, store = IC.store;
  var fields = (IC.fields = {});

  /* Lee un campo de texto: '' -> null, texto no numérico -> Infinity (la validación lo marca como "no es número"). */
  fields.readNumber = function (text) {
    var n = ui.parseNumber(text);
    if (n === null) return null;
    return Number.isNaN(n) ? Infinity : n;
  };

  function round1(n) { return Math.round(n * 10) / 10; }
  function ftIn(totalIn) { return Math.floor(totalIn / 12) + ' ft ' + (totalIn % 12) + ' in'; }

  fields.formatRange = function (key, range, units) {
    var imperial = units === 'imperial';
    if (key === 'age') return range[0] + ' y ' + range[1] + ' años';
    if (key === 'reps') return range[0] + ' y ' + range[1] + ' repeticiones';
    if (key === 'height') {
      if (!imperial) return range[0] + ' y ' + range[1] + ' cm';
      return ftIn(Math.ceil(calc.cmToIn(range[0]))) + ' y ' + ftIn(Math.floor(calc.cmToIn(range[1])));
    }
    // peso: se redondea hacia dentro para que el límite mostrado siempre sea válido
    if (!imperial) return range[0] + ' y ' + range[1] + ' kg';
    return Math.ceil(calc.kgToLb(range[0])) + ' y ' + Math.floor(calc.kgToLb(range[1])) + ' lb';
  };

  var NOUN = { age: 'tu edad', height: 'tu estatura', weight: 'tu peso', reps: 'las repeticiones' };

  /* Mensaje de error en español para un resultado de calc.checkRange */
  fields.message = function (key, err, units, noun) {
    noun = noun || NOUN[key];
    if (err.code === 'required') return 'Escribe ' + noun + '.';
    if (err.code === 'number') return 'Usa solo números, por ejemplo 70.5.';
    if (err.code === 'integer') return key === 'age' ? 'La edad va en años completos, sin decimales.' : 'Usa un número entero, sin decimales.';
    if (err.code === 'range') return 'Escribe un valor entre ' + fields.formatRange(key, [err.min, err.max], units) + '.';
    return 'Revisa este dato.';
  };

  /* ---------- Piezas de HTML ---------- */
  fields.segmented = function (name, legend, options, value, extraClass) {
    return '<fieldset class="segmented ' + (extraClass || '') + '"><legend>' + ui.esc(legend) + '</legend>' +
      options.map(function (o) {
        return '<label class="seg"><input type="radio" name="' + name + '" value="' + o.value + '"' + (o.value === value ? ' checked' : '') + '><span>' + ui.esc(o.label) + '</span></label>';
      }).join('') + '</fieldset>';
  };

  fields.field = function (key, id, label, control, hint) {
    return '<div class="field" data-field="' + key + '"><label for="' + id + '">' + label + '</label>' + control +
      (hint ? '<p class="field-hint" id="' + id + '-hint">' + hint + '</p>' : '') +
      '<p class="field-error" id="' + id + '-err" hidden></p></div>';
  };

  fields.input = function (id, opts) {
    opts = opts || {};
    var el = '<input class="input" id="' + id + '" type="text" inputmode="' + (opts.inputmode || 'decimal') + '" autocomplete="off" spellcheck="false"' +
      (opts.placeholder ? ' placeholder="' + ui.esc(opts.placeholder) + '"' : '') +
      (opts.value !== undefined && opts.value !== null ? ' value="' + ui.esc(opts.value) + '"' : '') +
      (opts.hint ? ' aria-describedby="' + id + '-hint"' : '') + ' data-key="' + (opts.key || '') + '">';
    if (!opts.unit) return el;
    return '<div class="input-unit">' + el + '<span class="unit" aria-hidden="true">' + opts.unit + '</span></div>';
  };

  /* Muestra o limpia el error de un campo (el contenedor lleva data-field="clave") */
  fields.setError = function (root, key, message) {
    var field = root.querySelector('[data-field="' + key + '"]');
    if (!field) return;
    var err = field.querySelector('.field-error');
    var inputs = ui.qsa('input[type="text"], select', field);
    var hint = field.querySelector('.field-hint');
    if (message) {
      err.innerHTML = ui.icon.alert + '<span>' + ui.esc(message) + '</span>';
      err.hidden = false;
      inputs.forEach(function (i) {
        i.setAttribute('aria-invalid', 'true');
        i.setAttribute('aria-describedby', (err.id) + (hint ? ' ' + hint.id : ''));
      });
    } else {
      err.hidden = true; err.textContent = '';
      inputs.forEach(function (i) {
        i.removeAttribute('aria-invalid');
        if (hint) i.setAttribute('aria-describedby', hint.id); else i.removeAttribute('aria-describedby');
      });
    }
  };

  /* ---------- Conversión para mostrar en los campos ---------- */
  fields.display = {
    height: function (cm, units) {
      if (cm === null || cm === undefined) return units === 'imperial' ? { ft: '', inch: '' } : '';
      if (units !== 'imperial') return String(round1(cm));
      var total = calc.cmToIn(cm), ft = Math.floor(total / 12), inch = round1(total - ft * 12);
      if (inch >= 12) { ft += 1; inch = 0; }
      return { ft: String(ft), inch: String(inch) };
    },
    weight: function (kg, units) {
      if (kg === null || kg === undefined) return '';
      return String(round1(units === 'imperial' ? calc.kgToLb(kg) : kg));
    }
  };

  /* ---------- Formulario de datos corporales (macros e IMC) ----------
   * cfg: { id, limits, sex, activity, goal, onChange(source), onSubmit() }
   * Devuelve { values(), save(values), showErrors(errors, all), focusFirstError(errors), refresh() } */
  fields.bodyForm = function (host, cfg) {
    var id = cfg.id, touched = {}, api = {};
    var ORDER = ['age', 'sex', 'height', 'weight', 'activity', 'goal'];

    function profile() { return store.get().profile; }
    function q(sel) { return host.querySelector(sel); }

    function measuresHTML(p) {
      var imperial = p.units === 'imperial';
      var h = fields.display.height(p.heightCm, p.units), w = fields.display.weight(p.weightKg, p.units);
      var height = imperial
        ? '<div class="input-pair">' +
            '<div class="input-unit">' + fields.input(id + '-height-ft', { key: 'height-ft', value: h.ft, inputmode: 'numeric', placeholder: '5' }) + '<span class="unit" aria-hidden="true">ft</span></div>' +
            '<div class="input-unit">' + fields.input(id + '-height-in', { key: 'height-in', value: h.inch, placeholder: '10' }) + '<span class="unit" aria-hidden="true">in</span></div>' +
          '</div>'
        : fields.input(id + '-height', { key: 'height', value: h, unit: 'cm', placeholder: '170' });
      var heightLabelFor = imperial ? id + '-height-ft' : id + '-height';
      return '<div class="field" data-field="height"><label for="' + heightLabelFor + '">Estatura' + (imperial ? ' (pies y pulgadas)' : '') + '</label>' + height +
          '<p class="field-error" id="' + id + '-height-err" hidden></p></div>' +
        fields.field('weight', id + '-weight', 'Peso', fields.input(id + '-weight', { key: 'weight', value: w, unit: imperial ? 'lb' : 'kg', placeholder: imperial ? '165' : '75' }));
    }

    function build() {
      var p = profile();
      var html = '<form class="calc-form" id="' + id + '-form" novalidate>' +
        '<div class="error-summary" id="' + id + '-summary" role="alert" tabindex="-1" hidden></div>' +
        fields.segmented(id + '-units', 'Unidades', [{ value: 'metric', label: 'Métrico (kg, cm)' }, { value: 'imperial', label: 'Imperial (lb, ft, in)' }], p.units) +
        fields.field('age', id + '-age', 'Edad', fields.input(id + '-age', { key: 'age', value: p.age === null ? '' : p.age, unit: 'años', inputmode: 'numeric', placeholder: '30' }));
      if (cfg.sex) {
        html += fields.segmented(id + '-sex', 'Sexo para la fórmula', [
          { value: 'm', label: 'Hombre' }, { value: 'f', label: 'Mujer' }, { value: 'x', label: 'Prefiero no decir' }
        ], p.sex, 'is-three') +
          '<p class="field-hint" id="' + id + '-sex-hint">La fórmula suma una constante distinta según el sexo biológico. Con «Prefiero no decir» se usa el promedio de las dos.</p>' +
          '<p class="field-error" id="' + id + '-sex-err" data-field="sex" hidden></p>';
      }
      html += '<div class="measures" id="' + id + '-measures">' + measuresHTML(p) + '</div>';
      if (cfg.activity) {
        html += fields.field('activity', id + '-activity', 'Nivel de actividad',
          '<select class="select" id="' + id + '-activity">' + Object.keys(calc.ACTIVITY).map(function (k) {
            var a = calc.ACTIVITY[k];
            return '<option value="' + k + '"' + (k === p.activity ? ' selected' : '') + '>' + a.label + ': ' + a.hint + '</option>';
          }).join('') + '</select>');
      }
      if (cfg.goal) {
        html += fields.segmented(id + '-goal', 'Objetivo', ['lose', 'maintain', 'gain'].map(function (k) { return { value: k, label: calc.GOALS[k].label }; }), p.goal, 'is-three');
      }
      html += '<div class="form-actions"><button type="submit" class="btn btn-primary">' + (cfg.submitLabel || 'Calcular') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-act="clear">Borrar estos datos</button></div></form>';
      host.innerHTML = html;
    }

    /* Un campo que sigue mostrando lo mismo que se pintó a partir del valor guardado no se reconvierte:
     * así pasar de kg a lb y de vuelta no va acumulando error de redondeo. */
    function same(text, shownText) { return String(text).trim().replace(',', '.') === shownText; }

    /* ---- Lectura de valores (siempre en métrico) ---- */
    api.values = function () {
      var p = profile(), imperial = p.units === 'imperial';
      var v = { units: p.units, age: fields.readNumber(q('#' + id + '-age').value) };
      var hCm;
      if (imperial) {
        var ftText = q('#' + id + '-height-ft').value, inText = q('#' + id + '-height-in').value;
        var ft = fields.readNumber(ftText), inch = fields.readNumber(inText);
        var dh = fields.display.height(p.heightCm, p.units);
        if (p.heightCm !== null && same(ftText, dh.ft) && same(inText, dh.inch)) hCm = p.heightCm; // sin tocar: conserva el valor exacto
        else if (ft === null && inch === null) hCm = null;
        else if (ft === Infinity || inch === Infinity || (ft !== null && ft < 0) || (inch !== null && inch < 0)) hCm = Infinity;
        else hCm = calc.inToCm((ft || 0) * 12 + (inch || 0));
      } else {
        var hText = q('#' + id + '-height').value;
        hCm = p.heightCm !== null && same(hText, fields.display.height(p.heightCm, p.units)) ? p.heightCm : fields.readNumber(hText);
      }
      v.heightCm = hCm;
      var wText = q('#' + id + '-weight').value;
      var w = fields.readNumber(wText);
      if (p.weightKg !== null && same(wText, fields.display.weight(p.weightKg, p.units))) v.weightKg = p.weightKg; // sin tocar
      else v.weightKg = w === null || w === Infinity ? w : (imperial ? calc.lbToKg(w) : w);
      if (cfg.sex) { var s = q('input[name="' + id + '-sex"]:checked'); v.sex = s ? s.value : null; }
      if (cfg.activity) v.activity = q('#' + id + '-activity').value;
      if (cfg.goal) { var g = q('input[name="' + id + '-goal"]:checked'); v.goal = g ? g.value : null; }
      return v;
    };

    /* Guarda lo que sea un número razonable; lo demás queda vacío. */
    api.save = function (v) {
      store.update(function (s) {
        var p = s.profile;
        p.age = Number.isFinite(v.age) ? v.age : null;
        p.heightCm = Number.isFinite(v.heightCm) ? v.heightCm : null;
        p.weightKg = Number.isFinite(v.weightKg) ? v.weightKg : null;
        if (cfg.sex) p.sex = v.sex;
        if (cfg.activity) p.activity = v.activity;
        if (cfg.goal) p.goal = v.goal;
      });
    };

    function errorFor(key, errors) {
      var e = errors[key];
      return e ? fields.message(key, e, profile().units) : '';
    }

    api.showErrors = function (errors, all) {
      ORDER.forEach(function (key) {
        if (key === 'sex' && !cfg.sex) return;
        var show = (all || touched[key]) && errors[key];
        var msg = show ? errorFor(key, errors) : '';
        if (key === 'sex') {
          var el = q('#' + id + '-sex-err');
          if (msg) { el.innerHTML = ui.icon.alert + '<span>' + ui.esc(msg) + '</span>'; el.hidden = false; }
          else { el.hidden = true; el.textContent = ''; }
        } else if (key === 'height') {
          var he = q('#' + id + '-height-err'), imperial = profile().units === 'imperial';
          var ins = imperial ? [q('#' + id + '-height-ft'), q('#' + id + '-height-in')] : [q('#' + id + '-height')];
          if (msg) {
            he.innerHTML = ui.icon.alert + '<span>' + ui.esc(msg) + '</span>'; he.hidden = false;
            ins.forEach(function (i) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', he.id); });
          } else {
            he.hidden = true; he.textContent = '';
            ins.forEach(function (i) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); });
          }
        } else {
          fields.setError(host, key, msg);
        }
      });
      var summary = q('#' + id + '-summary');
      if (all) {
        var n = Object.keys(errors).filter(function (k) { return k !== 'sex' || cfg.sex; }).length;
        if (n) {
          summary.innerHTML = ui.icon.alert + '<span>Faltan o hay que corregir ' + n + (n === 1 ? ' dato' : ' datos') + ' para calcular.</span>';
          summary.hidden = false;
        } else summary.hidden = true;
      } else if (!Object.keys(errors).length) {
        summary.hidden = true;
      }
    };

    api.focusFirstError = function (errors) {
      var key = ORDER.filter(function (k) { return errors[k]; })[0];
      if (!key) return;
      var imperial = profile().units === 'imperial';
      var target = {
        age: '#' + id + '-age', height: imperial ? '#' + id + '-height-ft' : '#' + id + '-height', weight: '#' + id + '-weight',
        sex: 'input[name="' + id + '-sex"]', activity: '#' + id + '-activity', goal: 'input[name="' + id + '-goal"]'
      }[key];
      var el = q(target);
      if (el) el.focus();
    };

    api.touchAll = function () { ORDER.forEach(function (k) { touched[k] = true; }); };
    api.reset = function () { touched = {}; };

    /* Vuelve a leer el perfil guardado y repinta los campos (al entrar a la herramienta). */
    api.refresh = function () { touched = {}; build(); bind(); };

    function bind() {
      var form = q('form');

      form.addEventListener('input', function (e) {
        if (e.target.matches('input[type="text"]')) cfg.onChange('input');
      });
      form.addEventListener('change', function (e) {
        var t = e.target;
        if (t.matches('input[name$="-units"]')) {
          // Cambiar de unidades convierte lo escrito y conserva lo que ya estaba guardado.
          var v = api.values();
          api.save(v);
          store.update(function (s) { s.profile.units = t.value; });
          q('#' + id + '-measures').innerHTML = measuresHTML(profile());
          cfg.onChange('units');
          ui.announce('Unidades cambiadas a ' + (t.value === 'imperial' ? 'imperial: libras, pies y pulgadas' : 'métrico: kilos y centímetros') + '.');
          return;
        }
        if (t.matches('select, input[type="radio"]')) {
          var key = t.matches('select') ? 'activity' : (t.name.slice(id.length + 1));
          touched[key] = true;
          cfg.onChange('change');
        }
      });
      form.addEventListener('focusout', function (e) {
        var key = e.target.getAttribute && e.target.getAttribute('data-key');
        if (!key) return;
        key = key.replace(/-ft$|-in$/, '');
        touched[key] = true;
        cfg.onChange('blur');
      });
      form.addEventListener('submit', function (e) { e.preventDefault(); cfg.onSubmit(); });
      form.querySelector('[data-act="clear"]').addEventListener('click', function () {
        store.update(function (s) {
          var d = store.defaults().profile;
          s.profile.age = null; s.profile.heightCm = null; s.profile.weightKg = null;
          if (cfg.sex) s.profile.sex = d.sex;
          if (cfg.activity) s.profile.activity = d.activity;
          if (cfg.goal) s.profile.goal = d.goal;
        });
        api.refresh();
        cfg.onChange('clear');
        ui.announce('Datos borrados.');
        var first = q('#' + id + '-age');
        if (first) first.focus();
      });
    }

    api.refresh();
    return api;
  };

  /* Copia texto al portapapeles. Devuelve una promesa con true/false. */
  fields.copy = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    }
    return Promise.resolve(false);
  };
})(window.IC = window.IC || {});
