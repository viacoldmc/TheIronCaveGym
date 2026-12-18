/* The Iron Cave · lógica de cálculo (sin DOM).
 * Funciona en el navegador (window.IC.calc) y en Node (require) para las pruebas.
 * Aquí viven las fórmulas, los límites de validación y las reglas de la racha. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.IC = root.IC || {}; root.IC.calc = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Unidades ---------- */
  var KG_PER_LB = 0.45359237;
  var CM_PER_IN = 2.54;
  var lbToKg = function (lb) { return lb * KG_PER_LB; };
  var kgToLb = function (kg) { return kg / KG_PER_LB; };
  var inToCm = function (i) { return i * CM_PER_IN; };
  var cmToIn = function (cm) { return cm / CM_PER_IN; };
  var roundTo = function (n, step) { return Math.round(n / step) * step; };

  /* ---------- Límites de validación (siempre en métrico) ---------- */
  var LIMITS = {
    macros: { age: [18, 80], heightCm: [130, 220], weightKg: [35, 250] },
    bmi: { age: [2, 110], heightCm: [100, 230], weightKg: [10, 300] },
    oneRm: { weightKg: [1, 600], reps: [1, 30] }
  };

  /** Valida un valor. Devuelve null si es válido o { code, min, max }. */
  function checkRange(value, range, opts) {
    opts = opts || {};
    if (value === null || value === undefined || value === '' || Number.isNaN(value)) {
      return { code: 'required', min: range[0], max: range[1] };
    }
    if (typeof value !== 'number' || !isFinite(value)) return { code: 'number', min: range[0], max: range[1] };
    if (opts.integer && Math.floor(value) !== value) return { code: 'integer', min: range[0], max: range[1] };
    if (value < range[0] || value > range[1]) return { code: 'range', min: range[0], max: range[1] };
    return null;
  }

  /* ---------- Calorías y macros (Mifflin-St Jeor) ---------- */
  var ACTIVITY = {
    sedentary: { factor: 1.2, label: 'Sedentaria', hint: 'Trabajo de escritorio, casi nada de ejercicio' },
    light: { factor: 1.375, label: 'Ligera', hint: 'Entrenas 1 a 3 días por semana' },
    moderate: { factor: 1.55, label: 'Moderada', hint: 'Entrenas 3 a 5 días por semana' },
    high: { factor: 1.725, label: 'Alta', hint: 'Entrenas 6 a 7 días por semana' },
    extreme: { factor: 1.9, label: 'Muy alta', hint: 'Dos sesiones al día o trabajo físico pesado' }
  };
  var GOALS = {
    maintain: { factor: 1, protein: 1.6, label: 'Mantener peso' },
    lose: { factor: 0.8, protein: 2.0, label: 'Perder peso' },
    gain: { factor: 1.1, protein: 1.8, label: 'Ganar peso' }
  };
  var SEX_CONSTANT = { m: 5, f: -161, x: -78 };
  var MACRO_RULES = {
    minKcal: 1200,
    maxKcal: 6000,
    fatShare: 0.25,
    proteinMaxShare: 0.35,
    kcalPerG: { protein: 4, carbs: 4, fat: 9 }
  };

  function validateMacros(v) {
    var L = LIMITS.macros, e = {};
    var a = checkRange(v.age, L.age, { integer: true }); if (a) e.age = a;
    var h = checkRange(v.heightCm, L.heightCm); if (h) e.height = h;
    var w = checkRange(v.weightKg, L.weightKg); if (w) e.weight = w;
    if (!SEX_CONSTANT.hasOwnProperty(v.sex)) e.sex = { code: 'required' };
    if (!ACTIVITY[v.activity]) e.activity = { code: 'required' };
    if (!GOALS[v.goal]) e.goal = { code: 'required' };
    return e;
  }

  /** Estima calorías y macros. Devuelve { errors } si hay datos inválidos. */
  function estimateMacros(v) {
    var errors = validateMacros(v);
    if (Object.keys(errors).length) return { errors: errors };

    var bmr = 10 * v.weightKg + 6.25 * v.heightCm - 5 * v.age + SEX_CONSTANT[v.sex];
    var tdee = bmr * ACTIVITY[v.activity].factor;
    var goal = GOALS[v.goal];
    var kcal = tdee * goal.factor;

    var minKcal = MACRO_RULES.minKcal;
    if (v.goal === 'lose') minKcal = Math.max(minKcal, bmr);
    var notes = [];
    if (kcal < minKcal) {
      kcal = minKcal;
      notes.push(v.goal === 'lose' && bmr > MACRO_RULES.minKcal ? 'floor-bmr' : 'floor-min');
    }
    if (kcal > MACRO_RULES.maxKcal) { kcal = MACRO_RULES.maxKcal; notes.push('cap'); }
    kcal = roundTo(kcal, 5);

    var proteinG = Math.min(goal.protein * v.weightKg, (MACRO_RULES.proteinMaxShare * kcal) / MACRO_RULES.kcalPerG.protein);
    if (proteinG < goal.protein * v.weightKg) notes.push('protein-cap');
    var fatG = (MACRO_RULES.fatShare * kcal) / MACRO_RULES.kcalPerG.fat;
    var carbsG = (kcal - proteinG * MACRO_RULES.kcalPerG.protein - fatG * MACRO_RULES.kcalPerG.fat) / MACRO_RULES.kcalPerG.carbs;

    var p = Math.round(proteinG), f = Math.round(fatG), c = Math.max(0, Math.round(carbsG));
    return {
      errors: null,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      kcal: kcal,
      protein: p,
      fat: f,
      carbs: c,
      share: {
        protein: Math.round((p * 4 / kcal) * 100),
        fat: Math.round((f * 9 / kcal) * 100),
        carbs: Math.round((c * 4 / kcal) * 100)
      },
      notes: notes
    };
  }

  /* ---------- IMC ---------- */
  var BMI_CATEGORIES = [
    { id: 'under', max: 18.5, label: 'Bajo peso' },
    { id: 'normal', max: 25, label: 'Peso normal' },
    { id: 'over', max: 30, label: 'Sobrepeso' },
    { id: 'ob1', max: 35, label: 'Obesidad grado I' },
    { id: 'ob2', max: 40, label: 'Obesidad grado II' },
    { id: 'ob3', max: Infinity, label: 'Obesidad grado III' }
  ];

  function validateBmi(v) {
    var L = LIMITS.bmi, e = {};
    var a = checkRange(v.age, L.age, { integer: true }); if (a) e.age = a;
    var h = checkRange(v.heightCm, L.heightCm); if (h) e.height = h;
    var w = checkRange(v.weightKg, L.weightKg); if (w) e.weight = w;
    return e;
  }

  function computeBmi(v) {
    var errors = validateBmi(v);
    if (Object.keys(errors).length) return { errors: errors };
    var m = v.heightCm / 100;
    var raw = v.weightKg / (m * m);
    var value = Math.round(raw * 10) / 10;
    var adult = v.age >= 18;
    var category = null;
    if (adult) {
      for (var i = 0; i < BMI_CATEGORIES.length; i++) {
        if (value < BMI_CATEGORIES[i].max) { category = BMI_CATEGORIES[i]; break; }
      }
    }
    return {
      errors: null,
      value: value,
      adult: adult,
      category: category,
      healthyKg: [Math.round(18.5 * m * m * 10) / 10, Math.round(24.9 * m * m * 10) / 10]
    };
  }

  /* ---------- 1RM estimada (Epley) ---------- */
  var ONE_RM_PERCENTS = [100, 95, 90, 85, 80, 75, 70, 65, 60, 50];

  function validateOneRm(v) {
    var L = LIMITS.oneRm, e = {};
    var w = checkRange(v.weightKg, L.weightKg); if (w) e.weight = w;
    var r = checkRange(v.reps, L.reps, { integer: true }); if (r) e.reps = r;
    return e;
  }

  function epley(weight, reps) { return reps === 1 ? weight : weight * (1 + reps / 30); }
  function repsAtPercent(percent) { return Math.max(1, Math.round(30 * (100 / percent - 1))); }

  function estimateOneRm(v) {
    var errors = validateOneRm(v);
    if (Object.keys(errors).length) return { errors: errors };
    var oneRm = epley(v.weightKg, v.reps);
    var precision = v.reps <= 5 ? 'high' : v.reps <= 10 ? 'medium' : 'low';
    return {
      errors: null,
      oneRmKg: oneRm,
      precision: precision,
      table: ONE_RM_PERCENTS.map(function (p) {
        return { percent: p, kg: oneRm * p / 100, reps: p === 100 ? 1 : repsAtPercent(p) };
      })
    };
  }

  /* ---------- Fechas (siempre fecha local, formato AAAA-MM-DD) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function addDays(iso, n) { var d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
  function weekdayOf(iso) { return parseISO(iso).getDay(); } // 0 domingo ... 6 sábado

  /* ---------- Asistencia: estado de un día y racha ---------- */
  /* cfg = { start, days: ISO[], excludedWeekdays: number[] (getDay), excludedDates: ISO[] } */
  function makeSets(cfg) {
    return {
      marks: new Set(cfg.days || []),
      exW: new Set(cfg.excludedWeekdays || []),
      exD: new Set(cfg.excludedDates || [])
    };
  }

  function isExcludedIn(iso, sets) {
    return sets.exD.has(iso) || sets.exW.has(weekdayOf(iso));
  }
  function isExcluded(iso, cfg) { return isExcludedIn(iso, makeSets(cfg)); }

  /** Estado de un día: before-start | excluded | future | attended | pending | missed */
  function dayStatus(iso, cfg, todayISO, sets) {
    sets = sets || makeSets(cfg);
    if (!cfg.start || iso < cfg.start) return 'before-start';
    if (isExcludedIn(iso, sets)) return 'excluded';
    if (iso > todayISO) return 'future';
    if (sets.marks.has(iso)) return 'attended';
    return iso === todayISO ? 'pending' : 'missed';
  }

  /** Reglas de la racha:
   *  1. Los días excluidos no cuentan como asistencia ni interrumpen.
   *  2. Un día programado sin asistencia interrumpe la racha cuando termina.
   *  3. El día de hoy no interrumpe mientras no termine.
   *  4. Solo se cuenta desde la fecha de inicio.
   *  5. Todo se recalcula desde los datos crudos, así que cambiar exclusiones actualiza el resultado. */
  function computeStreaks(cfg, todayISO) {
    var out = { current: 0, best: 0, total: 0, started: false };
    if (!cfg.start || cfg.start > todayISO) return out;
    out.started = true;
    var sets = makeSets(cfg);
    var run = 0;
    var d = parseISO(cfg.start);
    var end = parseISO(todayISO);
    for (; d <= end; d.setDate(d.getDate() + 1)) {
      var iso = toISO(d);
      if (isExcludedIn(iso, sets)) continue;
      if (sets.marks.has(iso)) {
        out.total++; run++;
        if (run > out.best) out.best = run;
      } else if (iso !== todayISO) {
        run = 0;
      }
    }
    out.current = run;
    return out;
  }

  /** Resumen de un mes: días programados hasta hoy y cuántos asistidos. */
  function monthSummary(year, month, cfg, todayISO) {
    var sets = makeSets(cfg);
    var scheduled = 0, attended = 0;
    var d = new Date(year, month, 1, 12);
    while (d.getMonth() === month) {
      var iso = toISO(d);
      var st = dayStatus(iso, cfg, todayISO, sets);
      if (st === 'attended') { scheduled++; attended++; }
      else if (st === 'pending' || st === 'missed') scheduled++;
      d.setDate(d.getDate() + 1);
    }
    return { scheduled: scheduled, attended: attended };
  }

  /** Agrupa fechas ISO ordenadas en rangos consecutivos: [{from,to,count}] */
  function groupRanges(dates) {
    var sorted = Array.from(new Set(dates)).sort();
    var out = [];
    sorted.forEach(function (iso) {
      var last = out[out.length - 1];
      if (last && addDays(last.to, 1) === iso) { last.to = iso; last.count++; }
      else out.push({ from: iso, to: iso, count: 1 });
    });
    return out;
  }

  /** Lista de fechas entre dos ISO (incluidas). Máximo 366 días. */
  function expandRange(fromISO, toISO_) {
    var out = [];
    if (!parseISO(fromISO) || !parseISO(toISO_) || toISO_ < fromISO) return out;
    var cur = fromISO;
    while (cur <= toISO_ && out.length < 366) { out.push(cur); cur = addDays(cur, 1); }
    return out;
  }

  return {
    KG_PER_LB: KG_PER_LB, CM_PER_IN: CM_PER_IN,
    lbToKg: lbToKg, kgToLb: kgToLb, inToCm: inToCm, cmToIn: cmToIn, roundTo: roundTo,
    LIMITS: LIMITS, checkRange: checkRange,
    ACTIVITY: ACTIVITY, GOALS: GOALS, SEX_CONSTANT: SEX_CONSTANT, MACRO_RULES: MACRO_RULES,
    estimateMacros: estimateMacros, validateMacros: validateMacros,
    BMI_CATEGORIES: BMI_CATEGORIES, computeBmi: computeBmi, validateBmi: validateBmi,
    ONE_RM_PERCENTS: ONE_RM_PERCENTS, estimateOneRm: estimateOneRm, validateOneRm: validateOneRm,
    epley: epley, repsAtPercent: repsAtPercent,
    toISO: toISO, parseISO: parseISO, addDays: addDays, weekdayOf: weekdayOf,
    isExcluded: isExcluded, dayStatus: dayStatus, makeSets: makeSets,
    computeStreaks: computeStreaks, monthSummary: monthSummary,
    groupRanges: groupRanges, expandRange: expandRange
  };
});
