/* Mi Cueva · Mis datos: copia de seguridad, restauración y borrado.
 * Todo ocurre en este navegador. No hay servidor que reciba nada. */
(function (IC) {
  'use strict';
  var ui = IC.ui, store = IC.store;
  var tools = (IC.tools = IC.tools || {});

  var host, pendingImport = null, confirmKind = null;

  function q(sel) { return host.querySelector(sel); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function say(text, isError) {
    var el = q('#data-msg');
    el.className = 'data-msg' + (isError ? ' is-error' : '');
    el.innerHTML = (isError ? ui.icon.alert : '') + '<span>' + ui.esc(text) + '</span>';
  }

  function summary(data) {
    var a = (data && data.attendance) || {}, p = (data && data.profile) || {}, o = (data && data.oneRm) || {};
    var profileFilled = [p.age, p.heightCm, p.weightKg].some(function (v) { return typeof v === 'number'; });
    return {
      marks: Array.isArray(a.days) ? a.days.length : 0,
      weekdays: Array.isArray(a.excludedWeekdays) ? a.excludedWeekdays.length : 0,
      dates: Array.isArray(a.excludedDates) ? a.excludedDates.length : 0,
      start: a.start || null,
      profile: profileFilled,
      oneRm: typeof o.weightKg === 'number'
    };
  }

  function summaryList(s) {
    return '<ul class="data-list">' +
      '<li>' + plural(s.marks, 'asistencia registrada', 'asistencias registradas') + (s.start ? ', con seguimiento desde ' + ui.dateShort(s.start) : '') + '</li>' +
      '<li>' + plural(s.weekdays, 'día de la semana excluido', 'días de la semana excluidos') + ' y ' + plural(s.dates, 'fecha suelta excluida', 'fechas sueltas excluidas') + '</li>' +
      '<li>Datos corporales: ' + (s.profile ? 'guardados' : 'vacíos') + '. 1RM: ' + (s.oneRm ? 'guardada' : 'vacía') + '.</li></ul>';
  }

  function renderStatus() {
    var st = store.status;
    var html;
    if (!st.available) html = '<div class="callout callout-warn">' + ui.icon.alert + '<p><strong>Este navegador no permite guardar.</strong> Lo que registres solo vive mientras la página siga abierta. Descarga una copia antes de cerrar si quieres conservarlo.</p></div>';
    else if (st.writeError) html = '<div class="callout callout-warn">' + ui.icon.alert + '<p><strong>No se pudo guardar el último cambio.</strong> Puede que el almacenamiento del navegador esté lleno o bloqueado. Descarga una copia para no perderlo.</p></div>';
    else html = '<div class="callout">' + ui.icon.info + '<p><strong>Se guarda solo en este navegador.</strong> Si limpias los datos del sitio, usas otro navegador o cambias de equipo, no estará. No hay cuenta ni sincronización.</p></div>';
    q('#data-status').innerHTML = html + '<h3>Lo que hay guardado ahora</h3>' + summaryList(summary(store.get()));
  }

  function download() {
    var blob = new Blob([store.exportJSON()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'ironcave-mi-cueva-' + ui.today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    say('Se descargó una copia de tus datos (' + a.download + '). Guárdala donde no la pierdas.');
  }

  function readFile(file) {
    var box = q('#data-import-confirm');
    pendingImport = null;
    box.hidden = true;
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { say('El archivo pesa demasiado para ser una copia de Mi Cueva.', true); return; }
    var reader = new FileReader();
    reader.onerror = function () { say('No se pudo leer el archivo.', true); };
    reader.onload = function () {
      var parsed;
      try { parsed = JSON.parse(String(reader.result)); } catch (e) { say('El archivo no es JSON válido.', true); return; }
      if (!parsed || parsed.app !== 'ironcave-demo' || !parsed.data) { say('Este archivo no es una copia de Mi Cueva.', true); return; }
      pendingImport = String(reader.result);
      box.innerHTML = '<p><strong>Esta copia reemplazará lo que tienes ahora.</strong></p>' + summaryList(summary(parsed.data)) +
        '<div class="form-actions"><button type="button" class="btn btn-primary" data-act="import-yes">Reemplazar mis datos</button>' +
        '<button type="button" class="btn btn-ghost" data-act="import-no">Cancelar</button></div>';
      box.hidden = false;
      say('Archivo leído. Confirma para reemplazar tus datos actuales.');
    };
    reader.readAsText(file);
  }

  function renderConfirm() {
    var box = q('#data-delete-confirm');
    if (!confirmKind) { box.hidden = true; box.innerHTML = ''; return; }
    var all = confirmKind === 'all';
    box.innerHTML = '<p><strong>' + (all ? '¿Borrar todos tus datos de este navegador?' : '¿Borrar toda tu asistencia, exclusiones y fecha de inicio?') + '</strong> No se puede deshacer. Si quieres conservarlos, descarga una copia primero.</p>' +
      '<div class="form-actions"><button type="button" class="btn btn-danger" data-act="delete-yes">Sí, borrar</button>' +
      '<button type="button" class="btn btn-ghost" data-act="delete-no">No, conservar</button></div>';
    box.hidden = false;
    box.querySelector('[data-act="delete-no"]').focus();
  }

  function mount() {
    host = document.getElementById('datos-mount');
    host.innerHTML =
      '<div class="data-grid">' +
        '<section class="data-card" aria-labelledby="dc-status"><h3 id="dc-status" class="sr-only">Estado del almacenamiento</h3><div id="data-status"></div></section>' +
        '<section class="data-card" aria-labelledby="dc-export"><h3 id="dc-export">Descargar una copia</h3>' +
          '<p>Un archivo .json con tu asistencia, tus datos corporales y tu 1RM. Sirve para pasarlos a otro navegador o para tener un respaldo.</p>' +
          '<button type="button" class="btn btn-secondary" data-act="export">Descargar copia</button></section>' +
        '<section class="data-card" aria-labelledby="dc-import"><h3 id="dc-import">Restaurar desde una copia</h3>' +
          '<p>Elige un archivo que hayas descargado aquí. Antes de reemplazar nada te muestro lo que contiene.</p>' +
          '<div class="field"><label for="data-file">Archivo de copia (.json)</label><input class="input file-input" id="data-file" type="file" accept="application/json,.json"></div>' +
          '<div class="confirm-box" id="data-import-confirm" hidden></div></section>' +
        '<section class="data-card" aria-labelledby="dc-delete"><h3 id="dc-delete">Borrar datos</h3>' +
          '<p>Esto solo afecta a este navegador. En la demostración no hay copia en ningún servidor.</p>' +
          '<div class="form-actions"><button type="button" class="btn btn-ghost" data-act="ask-att">Borrar la asistencia</button>' +
          '<button type="button" class="btn btn-ghost" data-act="ask-all">Borrar todo</button></div>' +
          '<div class="confirm-box" id="data-delete-confirm" hidden></div></section>' +
      '</div>' +
      '<p class="data-msg" id="data-msg" role="status" aria-live="polite"></p>';

    host.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'export') download();
      else if (act === 'ask-att') { confirmKind = 'attendance'; renderConfirm(); }
      else if (act === 'ask-all') { confirmKind = 'all'; renderConfirm(); }
      else if (act === 'delete-no') {
        var opener = q('[data-act="' + (confirmKind === 'all' ? 'ask-all' : 'ask-att') + '"]');
        confirmKind = null; renderConfirm(); if (opener) opener.focus();
      }
      else if (act === 'delete-yes') {
        var kind = confirmKind;
        confirmKind = null;
        if (kind === 'all') store.reset();
        else store.update(function (s) { s.attendance = store.defaults().attendance; });
        renderConfirm(); renderStatus();
        say(kind === 'all' ? 'Se borraron todos tus datos de este navegador.' : 'Se borró tu asistencia. El calendario empezará de cero la próxima vez que lo abras.');
        var first = q('[data-act="export"]'); if (first) first.focus();
      }
      else if (act === 'import-yes') {
        var result = store.importJSON(pendingImport);
        pendingImport = null;
        q('#data-import-confirm').hidden = true;
        q('#data-file').value = '';
        renderStatus();
        say(result.ok ? 'Datos restaurados desde la copia.' : result.reason, !result.ok);
        q('[data-act="export"]').focus();
      }
      else if (act === 'import-no') {
        pendingImport = null; q('#data-import-confirm').hidden = true; q('#data-file').value = '';
        say('Restauración cancelada. No cambió nada.');
        q('#data-file').focus();
      }
    });
    q('#data-file').addEventListener('change', function (e) { readFile(e.target.files && e.target.files[0]); });
    store.subscribe(function () { if (host.offsetParent !== null) renderStatus(); });
    renderStatus();
  }

  tools.datos = {
    mount: mount,
    show: function () { confirmKind = null; renderConfirm(); renderStatus(); }
  };
})(window.IC = window.IC || {});
