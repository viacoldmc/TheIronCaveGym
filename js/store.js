/* Almacenamiento local de Mi Cueva.
 * Todo vive en localStorage bajo una sola clave. Si el navegador lo bloquea (modo privado,
 * contenido incrustado, cuota llena), la app sigue funcionando en memoria y avisa. */
(function (IC) {
  'use strict';
  var calc = IC.calc;
  var KEY = 'ironcave.demo.v1';

  var status = { available: false, writeError: false, recovered: false, savedAt: null };
  var state = null;
  var listeners = [];

  function defaults() {
    return {
      v: 1,
      profile: { units: 'metric', age: null, sex: null, heightCm: null, weightKg: null, activity: 'moderate', goal: 'maintain' },
      oneRm: { units: 'metric', weightKg: null, reps: null },
      attendance: { start: null, days: [], excludedWeekdays: [], excludedDates: [] }
    };
  }

  function probe() {
    try {
      var k = KEY + '.probe';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  }

  function num(v, min, max) {
    return typeof v === 'number' && isFinite(v) && v >= min && v <= max ? v : null;
  }
  function isoList(list) {
    if (!Array.isArray(list)) return [];
    var seen = {};
    return list.filter(function (s) {
      if (typeof s !== 'string' || !calc.parseISO(s) || seen[s]) return false;
      seen[s] = true; return true;
    }).sort();
  }

  /* Reconstruye un estado válido a partir de datos desconocidos (guardados o importados). */
  function sanitize(raw) {
    var d = defaults();
    if (!raw || typeof raw !== 'object') return d;
    var p = raw.profile || {};
    d.profile.units = p.units === 'imperial' ? 'imperial' : 'metric';
    d.profile.age = num(p.age, 1, 120);
    d.profile.sex = ['m', 'f', 'x'].indexOf(p.sex) >= 0 ? p.sex : null;
    d.profile.heightCm = num(p.heightCm, 50, 260);
    d.profile.weightKg = num(p.weightKg, 5, 700);
    d.profile.activity = calc.ACTIVITY[p.activity] ? p.activity : 'moderate';
    d.profile.goal = calc.GOALS[p.goal] ? p.goal : 'maintain';
    var o = raw.oneRm || {};
    d.oneRm.units = o.units === 'imperial' ? 'imperial' : 'metric';
    d.oneRm.weightKg = num(o.weightKg, 0.1, 2000);
    d.oneRm.reps = num(o.reps, 1, 100);
    var a = raw.attendance || {};
    d.attendance.start = typeof a.start === 'string' && calc.parseISO(a.start) ? a.start : null;
    d.attendance.days = isoList(a.days);
    d.attendance.excludedDates = isoList(a.excludedDates);
    d.attendance.excludedWeekdays = Array.isArray(a.excludedWeekdays)
      ? Array.from(new Set(a.excludedWeekdays.filter(function (n) { return Number.isInteger(n) && n >= 0 && n <= 6; }))).sort()
      : [];
    return d;
  }

  function read() {
    if (!status.available) return defaults();
    var text = null;
    try { text = window.localStorage.getItem(KEY); } catch (e) { return defaults(); }
    if (!text) return defaults();
    try { return sanitize(JSON.parse(text)); }
    catch (e) {
      // Datos dañados: se conserva una copia para no perderlos y se empieza de cero.
      try { window.localStorage.setItem(KEY + '.dañado', text); } catch (err) { /* sin acción */ }
      status.recovered = true;
      return defaults();
    }
  }

  function write() {
    status.writeError = false;
    if (!status.available) { status.writeError = true; return; }
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      status.savedAt = new Date();
    } catch (e) { status.writeError = true; }
  }

  function emit() { listeners.forEach(function (fn) { try { fn(state, status); } catch (e) { console.error(e); } }); }

  var store = (IC.store = {
    status: status,
    init: function () {
      status.available = probe();
      state = read();
      window.addEventListener('storage', function (e) {
        if (e.key === KEY) { state = read(); emit(); }
      });
      return store;
    },
    get: function () { return state; },
    /* Modifica el estado con una función y guarda. */
    update: function (fn) { fn(state); state = sanitize(state); write(); emit(); },
    subscribe: function (fn) { listeners.push(fn); },
    exportJSON: function () {
      return JSON.stringify({ app: 'ironcave-demo', v: 1, exportedAt: new Date().toISOString(), data: state }, null, 2);
    },
    /* Devuelve { ok: true } o { ok: false, reason } */
    importJSON: function (text) {
      var parsed;
      try { parsed = JSON.parse(text); } catch (e) { return { ok: false, reason: 'El archivo no es JSON válido.' }; }
      if (!parsed || parsed.app !== 'ironcave-demo' || !parsed.data) return { ok: false, reason: 'Este archivo no es una copia de Mi Cueva.' };
      state = sanitize(parsed.data);
      write(); emit();
      return { ok: true };
    },
    reset: function () {
      state = defaults();
      if (status.available) { try { window.localStorage.removeItem(KEY); } catch (e) { /* sin acción */ } }
      status.savedAt = null; status.writeError = false;
      emit();
    },
    defaults: defaults
  });
})(window.IC = window.IC || {});
