/* Clases y horarios de la Sala Yunque: cartelera semanal en la página y diálogo con el catálogo.
 * Los datos viven en js/data/schedule.js. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var S = IC.data.schedule;
  var classes = (IC.classes = {});

  var dlg, body, tabs, currentView = 'clases', activeDay = null;
  var byId = {};
  S.classes.forEach(function (c) { byId[c.id] = c; });

  var dayOrder = S.days.map(function (d) { return d.key; });
  var dayInfo = {};
  S.days.forEach(function (d) { dayInfo[d.key] = d; });

  /* Aplana las sesiones: [{ cls, day, time, start }] */
  var sessions = [];
  S.classes.forEach(function (c) {
    c.sessions.forEach(function (s) {
      s.days.forEach(function (day) {
        s.times.forEach(function (t) {
          var p = t.split(':');
          sessions.push({ cls: c, day: day, time: t, start: +p[0] * 60 + +p[1] });
        });
      });
    });
  });
  sessions.sort(function (a, b) { return a.start - b.start; });

  function sessionsOn(day) { return sessions.filter(function (s) { return s.day === day; }); }

  /* ---------- Texto de días y horas ---------- */
  function joinList(items) {
    if (items.length <= 1) return items.join('');
    return items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1];
  }
  /* Lunes, miércoles y viernes  |  Lunes a viernes  |  Sábado */
  function formatDays(days) {
    var ordered = dayOrder.filter(function (d) { return days.indexOf(d) >= 0; });
    var idx = ordered.map(function (d) { return dayOrder.indexOf(d); });
    var consecutive = idx.length >= 3 && idx.every(function (v, i) { return i === 0 || v === idx[i - 1] + 1; });
    if (consecutive) return dayInfo[ordered[0]].long + ' a ' + dayInfo[ordered[ordered.length - 1]].long.toLowerCase();
    return joinList(ordered.map(function (d, i) { return i === 0 ? dayInfo[d].long : dayInfo[d].long.toLowerCase(); }));
  }
  function formatTimes(times) { return joinList(times); }

  /* ---------- Siguiente clase ---------- */
  classes.next = function (now) {
    now = now || new Date();
    var today = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
    for (var add = 0; add < 8; add++) {
      var day = (today + add) % 7;
      var list = sessionsOn(day);
      for (var i = 0; i < list.length; i++) {
        if (add === 0 && list[i].start <= mins) continue;
        var when = add === 0 ? 'hoy' : add === 1 ? 'mañana' : 'el ' + dayInfo[day].long.toLowerCase();
        return { cls: list[i].cls, day: day, time: list[i].time, whenText: when + ' a las ' + list[i].time };
      }
    }
    return null;
  };

  /* ---------- Cartelera en la página ----------
   * Un selector de día y la lista de ese único día. Al abrir la página queda elegido hoy.
   * Pantalla ancha: los siete días en una columna a la izquierda. Teléfono: siete botones en una fila. */
  var ttHost, ttTabs = [];

  function dayCountText(n) { return n === 0 ? 'Sin clases' : n === 1 ? '1 clase' : n + ' clases'; }

  function sessionRow(s, d) {
    return '<li><button type="button" class="tt-session" data-class="' + s.cls.id + '" aria-label="' +
      ui.esc(s.cls.name + ', ' + d.long + ' a las ' + s.time + ', ' + s.cls.minutes + ' minutos, ' + s.cls.level.toLowerCase() + '. Ver detalles') + '">' +
      '<span class="tt-time">' + s.time + '</span>' +
      '<span class="tt-info"><span class="tt-name">' + ui.esc(s.cls.name) + '</span>' +
      '<span class="tt-dur">' + s.cls.minutes + ' min · ' + ui.esc(s.cls.level) + '</span></span>' +
      '<svg class="tt-go" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></li>';
  }

  function renderPanel() {
    var d = dayInfo[activeDay], today = new Date().getDay();
    var list = sessionsOn(activeDay);
    var panel = ttHost.querySelector('.tt-panel');
    panel.setAttribute('aria-labelledby', 'tt-tab-' + activeDay);
    panel.innerHTML =
      '<div class="tt-panel-head"><h3 class="tt-panel-title">' + d.long + '</h3>' +
      (activeDay === today ? '<span class="tt-today">hoy</span>' : '') +
      '<span class="tt-panel-count">' + dayCountText(list.length) + '</span></div>' +
      (list.length
        ? '<ul class="tt-list">' + list.map(function (s) { return sessionRow(s, d); }).join('') + '</ul>'
        : '<p class="tt-empty">Sin clases este día. Elige otro día para ver las sesiones.</p>');
  }

  function selectDay(day, focus) {
    activeDay = day;
    ttTabs.forEach(function (t) {
      var on = +t.getAttribute('data-day') === day;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus({ preventScroll: true });
    });
    renderPanel();
  }

  function renderTimetable() {
    ttHost = document.getElementById('timetable');
    var today = new Date().getDay();
    if (activeDay === null) activeDay = today;

    ttHost.innerHTML =
      '<div class="tt-days" role="tablist" aria-label="Día de la semana" aria-orientation="vertical">' + S.days.map(function (d) {
        var n = sessionsOn(d.key).length;
        return '<button type="button" class="tt-day' + (d.key === today ? ' is-today' : '') + (n === 0 ? ' is-empty' : '') + '" role="tab" id="tt-tab-' + d.key + '" data-day="' + d.key + '" aria-controls="tt-panel"' + (d.key === today ? ' aria-current="date"' : '') + ' ' +
          'aria-selected="' + (d.key === activeDay) + '" tabindex="' + (d.key === activeDay ? 0 : -1) + '">' +
          '<span class="tt-day-short" aria-hidden="true">' + d.short + '</span><span class="tt-day-long">' + d.long + (d.key === today ? ' <span class="tt-day-today">hoy</span>' : '') + '</span>' +
          '<span class="tt-day-count">' + dayCountText(n) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="tt-panel" id="tt-panel" role="tabpanel"></div>';

    ttTabs = ui.qsa('.tt-day', ttHost);
    renderPanel();

    ttTabs.forEach(function (t) { t.addEventListener('click', function () { selectDay(+t.getAttribute('data-day')); }); });
    ui.arrowTabs(ttTabs, function (t) { selectDay(+t.getAttribute('data-day')); });
    ttHost.querySelector('.tt-panel').addEventListener('click', function (e) {
      var sess = e.target.closest('.tt-session');
      if (sess) classes.openDialog({ classId: sess.getAttribute('data-class'), opener: sess });
    });
  }

  function renderNext() {
    var el = document.getElementById('next-class');
    var n = classes.next();
    el.textContent = n ? 'Siguiente clase: ' + n.cls.name + ', ' + n.whenText + '.' : '';
  }

  /* ---------- Diálogo ---------- */
  function floorNameOfRoom() {
    var z = IC.data.zones.zones.filter(function (x) { return x.id === S.roomZoneId; })[0];
    var f = z && IC.data.zones.floors.filter(function (x) { return x.id === z.floor; })[0];
    return f ? f.name : '';
  }

  function viewClasses() {
    return '<div class="class-grid">' + S.classes.map(function (c) {
      var times = c.sessions.map(function (s) {
        return '<div class="class-time-row"><dt>' + ui.esc(formatDays(s.days)) + '</dt><dd>' + ui.esc(formatTimes(s.times)) + '</dd></div>';
      }).join('');
      return '<article class="class-card" id="cls-' + c.id + '" tabindex="-1" aria-labelledby="cls-h-' + c.id + '">' +
        '<header><h3 class="display" id="cls-h-' + c.id + '">' + ui.esc(c.name) + '</h3>' +
        '<p class="class-meta"><span><strong>' + c.minutes + ' min</strong> por sesión</span><span>' + ui.esc(c.level) + '</span></p></header>' +
        '<p class="class-desc">' + ui.esc(c.description) + '</p>' +
        '<dl class="class-times">' + times + '</dl></article>';
    }).join('') + '</div>';
  }

  function viewDays() {
    var today = new Date().getDay();
    return '<dl class="day-rows">' + S.days.map(function (d) {
      var list = sessionsOn(d.key);
      return '<div class="day-row' + (d.key === today ? ' is-today' : '') + '"><dt>' + d.long + (d.key === today ? ' <span class="tt-today">hoy</span>' : '') + '</dt><dd><ul>' +
        list.map(function (s) {
          return '<li><button type="button" class="day-chip" data-class="' + s.cls.id + '"><span class="tt-time">' + s.time + '</span> <span>' + ui.esc(s.cls.name) + '</span> <span class="tt-dur">' + s.cls.minutes + ' min</span></button></li>';
        }).join('') + '</ul></dd></div>';
    }).join('') + '</dl>';
  }

  function setView(view, focusTab) {
    currentView = view;
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-view') === view;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) { body.setAttribute('aria-labelledby', t.id); if (focusTab) t.focus({ preventScroll: true }); }
    });
    body.innerHTML = view === 'clases' ? viewClasses() : viewDays();
    body.scrollTop = 0;
  }

  function goToClass(id) {
    setView('clases');
    var card = document.getElementById('cls-' + id);
    if (!card) return;
    // Solo se mueve el cuerpo del diálogo. scrollIntoView movía también la página que queda detrás.
    var top = card.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12;
    body.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    card.classList.add('is-flash');
    card.focus({ preventScroll: true });
    window.setTimeout(function () { card.classList.remove('is-flash'); }, 1600);
  }

  classes.openDialog = function (opts) {
    opts = opts || {};
    document.getElementById('dlg-classes-title').textContent = S.roomName;
    document.getElementById('dlg-classes-sub').textContent =
      floorNameOfRoom() + ', ' + S.capacity + ' lugares por clase, ' + S.classes.length + ' clases distintas. Cada sesión indica su duración y los días en que se imparte.';
    setView(opts.view || 'clases');
    ui.openDialog(dlg, opts.opener);
    if (opts.classId) goToClass(opts.classId);
  };

  classes.init = function () {
    dlg = document.getElementById('dlg-classes');
    body = document.getElementById('dlg-classes-body');
    tabs = ui.qsa('.dlg-tabs [role="tab"]', dlg);

    renderTimetable();
    renderNext();
    window.setInterval(renderNext, 60000);

    tabs.forEach(function (t) { t.addEventListener('click', function () { setView(t.getAttribute('data-view')); }); });
    ui.arrowTabs(tabs, function (t) { setView(t.getAttribute('data-view'), true); });
    body.addEventListener('click', function (e) {
      var chip = e.target.closest('.day-chip');
      if (chip) goToClass(chip.getAttribute('data-class'));
    });

    document.getElementById('classes-to-map').addEventListener('click', function () {
      IC.map.showFloor(IC.data.zones.zones.filter(function (z) { return z.id === S.roomZoneId; })[0].floor);
      IC.map.scrollIntoView();
      IC.map.selectZone(S.roomZoneId, { openDialog: false, reveal: false });
    });
  };
})(window.IC = window.IC || {});
