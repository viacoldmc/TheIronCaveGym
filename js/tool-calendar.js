/* Mi Cueva · Calendario de asistencia y rachas.
 * Las reglas de la racha están en js/calc.js (computeStreaks, dayStatus) y tienen pruebas en tests/. */
(function (IC) {
  'use strict';
  var ui = IC.ui, calc = IC.calc, store = IC.store;
  var tools = (IC.tools = IC.tools || {});

  var WEEK = [
    { n: 1, short: 'Lun', long: 'Lunes' }, { n: 2, short: 'Mar', long: 'Martes' }, { n: 3, short: 'Mié', long: 'Miércoles' },
    { n: 4, short: 'Jue', long: 'Jueves' }, { n: 5, short: 'Vie', long: 'Viernes' }, { n: 6, short: 'Sáb', long: 'Sábado' }, { n: 0, short: 'Dom', long: 'Domingo' }
  ];
  var PRESETS = [
    { id: 'none', label: 'Ninguno', days: [] },
    { id: 'weekend', label: 'Sábados y domingos', days: [0, 6] },
    { id: 'sat', label: 'Solo sábados', days: [6] },
    { id: 'sun', label: 'Solo domingos', days: [0] }
  ];
  var STATUS_TEXT = {
    attended: 'asistencia registrada', pending: 'sin registrar todavía', missed: 'sin asistencia registrada',
    excluded: 'día excluido, no cuenta', 'before-start': 'anterior al inicio del seguimiento', future: 'día que aún no llega'
  };
  var MONTH_FMT = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' });
  var MONTH_NAME = new Intl.DateTimeFormat('es-MX', { month: 'long' });

  var host, grid, monthLabel, msgEl, view = null, focusIso = null, mode = 'mark';

  function cfg() { return store.get().attendance; }
  function q(sel) { return host.querySelector(sel); }
  function say(text) { msgEl.textContent = text.charAt(0).toUpperCase() + text.slice(1); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function monthOf(iso) { var d = calc.parseISO(iso); return { y: d.getFullYear(), m: d.getMonth() }; }
  function inView(iso) { var v = monthOf(iso); return v.y === view.y && v.m === view.m; }
  function weekdayName(iso) { return WEEK.filter(function (w) { return w.n === calc.weekdayOf(iso); })[0].long; }
  /* sábado -> sábados, domingo -> domingos, lunes -> lunes */
  function weekdayPlural(iso) { var n = weekdayName(iso).toLowerCase(); return /s$/.test(n) ? n : n + 's'; }
  function rangeLabel(from, to) { return from === to ? ui.dateShort(from) : ui.dateShort(from) + ' al ' + ui.dateShort(to); }

  /* ---------- Estructura ---------- */
  function mount() {
    host = document.getElementById('cal-mount');
    host.innerHTML =
      '<div class="cal">' +
      '<p class="cal-intro">Marca los días en que entrenaste. La racha cuenta días programados seguidos con asistencia. Los días que excluyas ni suman ni la rompen.</p>' +
      '<div class="cal-stats" id="cal-stats" aria-label="Resumen de asistencia"></div>' +

      '<div class="cal-main">' +
        '<div class="cal-panel">' +
          '<div class="cal-toolbar">' +
            '<div class="cal-nav">' +
              '<button type="button" class="map-btn" data-act="prev" aria-label="Mes anterior"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
              '<h3 class="cal-month" id="cal-month" aria-live="polite"></h3>' +
              '<button type="button" class="map-btn" data-act="next" aria-label="Mes siguiente"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
              '<button type="button" class="map-btn map-btn-text" data-act="today">Hoy</button>' +
            '</div>' +
            '<fieldset class="segmented cal-mode"><legend>Al tocar un día</legend>' +
              '<label class="seg"><input type="radio" name="cal-mode" value="mark" checked><span>Registrar asistencia</span></label>' +
              '<label class="seg"><input type="radio" name="cal-mode" value="exclude"><span>Excluir fecha</span></label>' +
            '</fieldset>' +
          '</div>' +
          '<table class="cal-grid" id="cal-grid" role="grid" aria-labelledby="cal-month"></table>' +
          '<p class="cal-msg" id="cal-msg" role="status" aria-live="polite"></p>' +
          '<ul class="cal-legend" aria-label="Leyenda del calendario">' +
            '<li><span class="day-key is-attended">' + ui.icon.check + '</span>Asistencia registrada</li>' +
            '<li><span class="day-key is-pending"></span>Hoy, sin registrar</li>' +
            '<li><span class="day-key is-missed">' + ui.icon.x + '</span>Sin asistencia</li>' +
            '<li><span class="day-key is-excluded">' + ui.icon.dash + '</span>Excluido, no cuenta</li>' +
            '<li><span class="day-key is-off"></span>Fuera del seguimiento</li>' +
          '</ul>' +
        '</div>' +

        '<div class="cal-settings">' +
          '<section class="cal-set" aria-labelledby="cs-start">' +
            '<h3 id="cs-start">Fecha de inicio</h3>' +
            '<div class="field" data-field="start"><label for="cal-start">El seguimiento cuenta desde</label>' +
              '<input class="input" id="cal-start" type="date" min="2000-01-01" max="2100-12-31">' +
              '<p class="field-hint" id="cal-start-hint">Los días anteriores no cuentan ni rompen la racha.</p>' +
              '<p class="field-error" id="cal-start-err" hidden></p></div>' +
          '</section>' +

          '<section class="cal-set" aria-labelledby="cs-wd">' +
            '<fieldset class="cal-wd"><legend id="cs-wd" class="set-title">Días de la semana que no entrenas</legend>' +
              '<p class="field-hint">Marca los días que quedan fuera del cálculo, por ejemplo el descanso fijo.</p>' +
              '<div class="wd-grid">' + WEEK.map(function (w) {
                return '<label class="check-row"><input type="checkbox" name="cal-wd" value="' + w.n + '"><span>' + w.long + '</span></label>';
              }).join('') + '</div>' +
              '<div class="preset-row" role="group" aria-label="Atajos de días excluidos">' + PRESETS.map(function (p) {
                return '<button type="button" class="chip-btn" data-preset="' + p.id + '" aria-pressed="false">' + p.label + '</button>';
              }).join('') + '</div>' +
            '</fieldset>' +
          '</section>' +

          '<section class="cal-set" aria-labelledby="cs-dates">' +
            '<h3 id="cs-dates">Fechas sueltas excluidas</h3>' +
            '<p class="field-hint">Vacaciones, un feriado o una semana de viaje. También puedes tocar un día del calendario con «Excluir fecha» activado.</p>' +
            '<form class="date-form" id="cal-ex-form" novalidate>' +
              '<div class="field" data-field="exfrom"><label for="cal-ex-from">Desde</label><input class="input" id="cal-ex-from" type="date" min="2000-01-01" max="2100-12-31"></div>' +
              '<div class="field" data-field="exto"><label for="cal-ex-to">Hasta <span class="optional">(opcional)</span></label><input class="input" id="cal-ex-to" type="date" min="2000-01-01" max="2100-12-31"></div>' +
              '<button type="submit" class="btn btn-secondary">Excluir fechas</button>' +
              '<p class="field-error" id="cal-ex-err" hidden></p>' +
            '</form>' +
            '<ul class="ex-list" id="cal-ex-list"></ul>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<details class="method"><summary>Cómo se calcula la racha</summary><div class="method-body"><ol>' +
        '<li>Un día está «programado» salvo que lo excluyas. Solo cuentan los días desde tu fecha de inicio.</li>' +
        '<li>Cada día programado con asistencia registrada suma uno a la racha.</li>' +
        '<li>Un día programado sin asistencia rompe la racha cuando termina. El día de hoy no la rompe mientras no acabe, así que puedes registrarlo hasta el final del día.</li>' +
        '<li>Los días excluidos (por día de la semana o por fecha) ni suman ni rompen. Si excluyes un día que ya habías marcado, deja de contar.</li>' +
        '<li>Todo se recalcula cada vez que cambias una marca, una exclusión o la fecha de inicio.</li>' +
      '</ol></div></details>' +
      '<p class="note">El registro es manual: tú marcas cada día y nadie lo verifica. Se guarda solo en este navegador y en este dispositivo.</p>' +
      '</div>';

    grid = q('#cal-grid'); monthLabel = q('#cal-month'); msgEl = q('#cal-msg');
    bind();
  }

  /* ---------- Estadísticas ---------- */
  function renderStats() {
    var c = cfg(), today = ui.today();
    var s = calc.computeStreaks(c, today);
    var v = view || monthOf(today);
    var ms = calc.monthSummary(v.y, v.m, c, today);
    var todayStatus = calc.dayStatus(today, c, today);
    var note = '';
    if (!c.start) note = '';
    else if (c.start > today) note = 'El seguimiento empieza el ' + ui.dateLong(c.start) + '. Hasta entonces no se cuenta nada.';
    else if (todayStatus === 'pending') note = 'Hoy todavía no registras asistencia. Puedes hacerlo sin perder la racha.';
    else if (todayStatus === 'excluded') note = 'Hoy es un día excluido: no suma ni rompe la racha.';
    else if (todayStatus === 'attended') note = 'Hoy ya quedó registrado.';

    function stat(label, n, unit) {
      return '<div class="stat"><span class="stat-num">' + ui.number(n) + '</span><span class="stat-label">' + label + '</span><span class="stat-unit">' + unit + '</span></div>';
    }
    var monthText = ms.scheduled
      ? plural(ms.attended, 'asistencia', 'asistencias') + ' en ' + plural(ms.scheduled, 'día programado', 'días programados') + ' de ' + MONTH_NAME.format(new Date(v.y, v.m, 1)) + ' hasta hoy.'
      : 'Sin días programados en ' + MONTH_NAME.format(new Date(v.y, v.m, 1)) + ' hasta hoy.';
    q('#cal-stats').innerHTML =
      stat('Racha actual', s.current, s.current === 1 ? 'día' : 'días') +
      stat('Mejor racha', s.best, s.best === 1 ? 'día' : 'días') +
      stat('Asistencias', s.total, s.total === 1 ? 'en total' : 'en total') +
      '<p class="stat-note">' + ui.esc(monthText) + (note ? ' ' + ui.esc(note) : '') + '</p>';
    return s;
  }

  /* ---------- Calendario ---------- */
  function cellHTML(iso, st, today, tab) {
    var icon = st === 'attended' ? ui.icon.check : st === 'missed' ? ui.icon.x : st === 'excluded' ? ui.icon.dash : '';
    var isToday = iso === today;
    var label = ui.dateLong(iso) + ', ' + (isToday ? 'hoy, ' : '') + STATUS_TEXT[st];
    return '<td role="gridcell"><button type="button" class="day is-' + st + (isToday ? ' is-today' : '') + '" data-iso="' + iso + '" data-status="' + st + '" tabindex="' + (tab ? 0 : -1) + '" aria-label="' + ui.esc(label) + '">' +
      '<span class="d-num">' + Number(iso.slice(8)) + '</span><span class="d-mark">' + icon + '</span></button></td>';
  }

  function renderGrid() {
    var c = cfg(), today = ui.today(), sets = calc.makeSets(c);
    var first = new Date(view.y, view.m, 1, 12);
    var lead = (first.getDay() + 6) % 7;
    var count = new Date(view.y, view.m + 1, 0).getDate();
    if (!focusIso || !inView(focusIso)) focusIso = inView(today) ? today : calc.toISO(first);

    var html = '<thead><tr>' + WEEK.map(function (w) { return '<th scope="col" abbr="' + w.long + '">' + w.short + '</th>'; }).join('') + '</tr></thead><tbody><tr>';
    var col = 0, i;
    for (i = 0; i < lead; i++) { html += '<td class="pad"></td>'; col++; }
    for (var d = 1; d <= count; d++) {
      var iso = calc.toISO(new Date(view.y, view.m, d, 12));
      html += cellHTML(iso, calc.dayStatus(iso, c, today, sets), today, iso === focusIso);
      col++;
      if (col % 7 === 0 && d < count) html += '</tr><tr>';
    }
    while (col % 7 !== 0) { html += '<td class="pad"></td>'; col++; }
    html += '</tr></tbody>';

    grid.innerHTML = html;
    monthLabel.textContent = MONTH_FMT.format(first);
  }

  function focusDay(iso) {
    focusIso = iso;
    if (!inView(iso)) view = monthOf(iso);
    renderGrid();
    renderStats();
    var b = grid.querySelector('[data-iso="' + iso + '"]');
    if (b) b.focus();
  }

  /* ---------- Ajustes ---------- */
  function renderSettings() {
    var c = cfg();
    var start = q('#cal-start');
    if (document.activeElement !== start) start.value = c.start || '';
    ui.qsa('input[name="cal-wd"]', host).forEach(function (cb) { cb.checked = c.excludedWeekdays.indexOf(+cb.value) >= 0; });
    ui.qsa('[data-preset]', host).forEach(function (b) {
      var p = PRESETS.filter(function (x) { return x.id === b.getAttribute('data-preset'); })[0];
      var same = p.days.length === c.excludedWeekdays.length && p.days.every(function (n) { return c.excludedWeekdays.indexOf(n) >= 0; });
      b.setAttribute('aria-pressed', String(same));
    });
    var ranges = calc.groupRanges(c.excludedDates);
    q('#cal-ex-list').innerHTML = ranges.length
      ? ranges.map(function (r) {
          return '<li><span>' + ui.esc(rangeLabel(r.from, r.to)) + '<span class="ex-count"> (' + plural(r.count, 'día', 'días') + ')</span></span>' +
            '<button type="button" class="btn btn-ghost" data-remove-from="' + r.from + '" data-remove-to="' + r.to + '" aria-label="Quitar la exclusión de ' + ui.esc(rangeLabel(r.from, r.to)) + '">Quitar</button></li>';
        }).join('')
      : '<li class="ex-empty">Todavía no excluyes fechas sueltas. Las que agregues aparecerán aquí.</li>';
  }

  function renderAll(opts) {
    if (!view) view = monthOf(ui.today());
    renderGrid();
    renderStats();
    renderSettings();
    if (opts && opts.focus) {
      var b = grid.querySelector('[data-iso="' + focusIso + '"]');
      if (b) b.focus();
    }
  }

  /* ---------- Acciones sobre el calendario ---------- */
  function activate(iso) {
    focusIso = iso;
    if (mode === 'exclude') return toggleExclude(iso);
    var c = cfg(), today = ui.today(), st = calc.dayStatus(iso, c, today);
    var nice = ui.dateLong(iso);
    if (st === 'before-start') { say(nice + ' es anterior a tu fecha de inicio (' + ui.dateShort(c.start) + '), así que no se puede registrar. Cambia la fecha de inicio si quieres contarlo.'); return renderAll({ focus: true }); }
    if (st === 'future') { say(nice + ' todavía no llega. Solo puedes registrar hoy o días pasados.'); return renderAll({ focus: true }); }
    if (st === 'excluded') {
      var why = c.excludedWeekdays.indexOf(calc.weekdayOf(iso)) >= 0 ? 'por la regla de los ' + weekdayPlural(iso) : 'por la fecha excluida';
      say(nice + ' está excluido ' + why + ' y no cuenta. Quita la exclusión si entrenaste ese día.');
      return renderAll({ focus: true });
    }
    var adding = st !== 'attended';
    store.update(function (s) {
      var days = s.attendance.days, idx = days.indexOf(iso);
      if (adding && idx < 0) days.push(iso);
      if (!adding && idx >= 0) days.splice(idx, 1);
    });
    var streak = calc.computeStreaks(cfg(), ui.today());
    say((adding ? 'Asistencia registrada: ' : 'Asistencia quitada: ') + nice + '. Racha actual: ' + plural(streak.current, 'día', 'días') + '.');
    renderAll({ focus: true });
  }

  function toggleExclude(iso) {
    var c = cfg(), nice = ui.dateLong(iso), wd = calc.weekdayOf(iso);
    var byRule = c.excludedWeekdays.indexOf(wd) >= 0, byDate = c.excludedDates.indexOf(iso) >= 0;
    if (byRule && !byDate) {
      say(nice + ' queda excluido por la regla de los ' + weekdayPlural(iso) + '. Para incluirlo, desmarca ese día en «Días de la semana que no entrenas».');
      return renderAll({ focus: true });
    }
    store.update(function (s) {
      var list = s.attendance.excludedDates, idx = list.indexOf(iso);
      if (idx >= 0) list.splice(idx, 1); else list.push(iso);
    });
    if (byDate) say(byRule ? 'Se quitó la exclusión de la fecha, pero ' + nice + ' sigue excluido por la regla de los ' + weekdayPlural(iso) + '.' : nice + ' vuelve a contar como día programado.');
    else say(nice + ' queda excluido: no suma ni rompe la racha.');
    renderAll({ focus: true });
  }

  function setStart(value) {
    var err = q('#cal-start-err'), input = q('#cal-start'), hint = q('#cal-start-hint');
    var iso = value && calc.parseISO(value) ? value : null;
    if (!iso || iso < '2000-01-01' || iso > '2100-12-31') {
      err.innerHTML = ui.icon.alert + '<span>' + (value ? 'Escribe una fecha válida.' : 'La fecha de inicio es necesaria para calcular la racha.') + '</span>';
      err.hidden = false; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'cal-start-err cal-start-hint');
      return;
    }
    err.hidden = true; err.textContent = ''; input.removeAttribute('aria-invalid'); input.setAttribute('aria-describedby', 'cal-start-hint');
    store.update(function (s) { s.attendance.start = iso; });
    say('El seguimiento ahora empieza el ' + ui.dateLong(iso) + '. La racha se recalculó.');
    renderAll();
  }

  function addExcluded(e) {
    e.preventDefault();
    var from = q('#cal-ex-from').value, to = q('#cal-ex-to').value || from, err = q('#cal-ex-err');
    var msg = '';
    if (!from || !calc.parseISO(from)) msg = 'Elige la fecha de inicio de la exclusión.';
    else if (!calc.parseISO(to)) msg = 'La fecha final no es válida.';
    else if (to < from) msg = 'La fecha final no puede ser anterior a la inicial.';
    else if (calc.expandRange(from, to).length >= 366 && calc.addDays(from, 365) < to) msg = 'El rango máximo es de un año.';
    if (msg) {
      err.innerHTML = ui.icon.alert + '<span>' + msg + '</span>'; err.hidden = false;
      (from ? q('#cal-ex-to') : q('#cal-ex-from')).focus();
      return;
    }
    err.hidden = true; err.textContent = '';
    var dates = calc.expandRange(from, to), before = cfg().excludedDates.length;
    store.update(function (s) {
      var set = new Set(s.attendance.excludedDates);
      dates.forEach(function (d) { set.add(d); });
      s.attendance.excludedDates = Array.from(set).sort();
    });
    var added = cfg().excludedDates.length - before;
    say(added ? 'Se excluyeron ' + plural(added, 'día', 'días') + ' (' + rangeLabel(from, to) + ').' : 'Esas fechas ya estaban excluidas.');
    q('#cal-ex-from').value = ''; q('#cal-ex-to').value = '';
    renderAll();
  }

  /* ---------- Eventos ---------- */
  function bind() {
    host.addEventListener('click', function (e) {
      var day = e.target.closest('.day');
      if (day) return activate(day.getAttribute('data-iso'));

      var act = e.target.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'prev' || a === 'next') {
          view = { y: view.y, m: view.m + (a === 'next' ? 1 : -1) };
          if (view.m < 0) { view.m = 11; view.y--; } else if (view.m > 11) { view.m = 0; view.y++; }
          focusIso = null; renderAll();
        } else if (a === 'today') { view = monthOf(ui.today()); focusIso = ui.today(); renderAll(); }
        return;
      }

      var preset = e.target.closest('[data-preset]');
      if (preset) {
        var p = PRESETS.filter(function (x) { return x.id === preset.getAttribute('data-preset'); })[0];
        store.update(function (s) { s.attendance.excludedWeekdays = p.days.slice(); });
        say(p.days.length ? 'Se excluyen: ' + p.label.toLowerCase() + '.' : 'Ya no se excluye ningún día de la semana.');
        renderAll();
        return;
      }

      var rm = e.target.closest('[data-remove-from]');
      if (rm) {
        var from = rm.getAttribute('data-remove-from'), to = rm.getAttribute('data-remove-to');
        var drop = new Set(calc.expandRange(from, to));
        store.update(function (s) { s.attendance.excludedDates = s.attendance.excludedDates.filter(function (d) { return !drop.has(d); }); });
        say('Se quitó la exclusión de ' + rangeLabel(from, to) + '.');
        renderAll();
        var list = q('#cal-ex-list'), nextBtn = list.querySelector('[data-remove-from]');
        (nextBtn || q('#cal-ex-from')).focus();
      }
    });

    host.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'cal-mode') {
        mode = t.value;
        host.classList.toggle('is-exclude-mode', mode === 'exclude');
        say(mode === 'exclude' ? 'Ahora, al tocar un día lo excluyes o lo incluyes de nuevo. La asistencia no cambia.' : 'Ahora, al tocar un día registras o quitas tu asistencia.');
      } else if (t.name === 'cal-wd') {
        var list = ui.qsa('input[name="cal-wd"]:checked', host).map(function (cb) { return +cb.value; });
        store.update(function (s) { s.attendance.excludedWeekdays = list; });
        var names = WEEK.filter(function (w) { return list.indexOf(w.n) >= 0; }).map(function (w) { return w.long.toLowerCase(); });
        say(names.length ? 'Días de la semana excluidos: ' + names.join(', ') + '.' : 'Ya no se excluye ningún día de la semana.');
        renderAll();
      } else if (t.id === 'cal-start') {
        setStart(t.value);
      }
    });

    q('#cal-ex-form').addEventListener('submit', addExcluded);

    grid.addEventListener('keydown', function (e) {
      var day = e.target.closest('.day');
      if (!day) return;
      var iso = day.getAttribute('data-iso'), next = null;
      var wd = (calc.weekdayOf(iso) + 6) % 7; // 0 = lunes
      switch (e.key) {
        case 'ArrowLeft': next = calc.addDays(iso, -1); break;
        case 'ArrowRight': next = calc.addDays(iso, 1); break;
        case 'ArrowUp': next = calc.addDays(iso, -7); break;
        case 'ArrowDown': next = calc.addDays(iso, 7); break;
        case 'Home': next = calc.addDays(iso, -wd); break;
        case 'End': next = calc.addDays(iso, 6 - wd); break;
        case 'PageUp': case 'PageDown': {
          var d = calc.parseISO(iso), dir = e.key === 'PageUp' ? -1 : 1;
          var target = new Date(d.getFullYear(), d.getMonth() + dir, 1, 12);
          var last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
          target.setDate(Math.min(d.getDate(), last));
          next = calc.toISO(target);
          break;
        }
        default: return;
      }
      e.preventDefault();
      focusDay(next);
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && host.offsetParent !== null) renderAll();
    });
  }

  /* ---------- Registro en la app ---------- */
  tools.asistencia = {
    mount: mount,
    show: function () {
      var c = cfg();
      if (!c.start) {
        // Primera visita: el seguimiento empieza hoy. Se puede cambiar abajo.
        store.update(function (s) { s.attendance.start = ui.today(); });
        say('El seguimiento empezó hoy. Cambia la fecha de inicio en los ajustes si quieres contar desde antes.');
      }
      view = monthOf(ui.today());
      focusIso = null;
      renderAll();
    }
  };
})(window.IC = window.IC || {});
