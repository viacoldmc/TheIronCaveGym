/* Arranque: textos desde los datos, rutas (vista pública y Mi Cueva), navegación y menú móvil. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var app = (IC.app = {});

  var PUBLIC_SECTIONS = ['inicio', 'instalaciones', 'planes', 'clases', 'cueva', 'visitanos'];
  var TOOLS = ['asistencia', 'macros', 'imc', 'rm1', 'datos'];
  var TOOL_TITLES = {
    asistencia: 'Asistencia', macros: 'Calorías y macros', imc: 'IMC', rm1: '1RM', datos: 'Mis datos'
  };
  var BASE_TITLE = 'The Iron Cave · Gimnasio de demostración (ficticio)';

  var viewPublic, viewPersonal, header, currentView = null, firstRoute = true;

  function safe(label, fn) {
    try { fn(); } catch (err) { console.error('[The Iron Cave] Falló ' + label + ':', err); }
  }

  /* ---------- Textos que vienen de los datos ---------- */
  function fillText() {
    var gym = IC.data.gym;
    ui.qsa('[data-demo]').forEach(function (el) {
      var t = gym.demo[el.getAttribute('data-demo')];
      if (t) el.textContent = t;
    });
    ui.qsa('[data-gym]').forEach(function (el) {
      var t = gym[el.getAttribute('data-gym')];
      if (t) el.textContent = t;
    });
  }

  function measureStrip() {
    var strip = ui.qs('.demo-strip');
    if (strip) document.documentElement.style.setProperty('--strip-h', strip.offsetHeight + 'px');
  }

  /* ---------- Cabecera y navegación actual ---------- */
  function updateHeader() {
    header.classList.toggle('is-solid', currentView === 'personal' || window.scrollY > 40);
  }

  function setNavCurrent(name) {
    ui.qsa('.main-nav a[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === name) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  function initSectionSpy() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      if (currentView !== 'public') return;
      entries.forEach(function (e) {
        if (e.isIntersecting) setNavCurrent(e.target.id === 'inicio' ? null : e.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    PUBLIC_SECTIONS.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* ---------- Riel de desplazamiento (solo táctil) ----------
   * En pantallas táctiles el sistema dibuja su propia barra y no se puede cambiar. Este riel de luz la reemplaza a la vista:
   * muestra dónde vas y se atenúa cuando dejas de desplazarte. En pantallas con ratón se usa la barra nativa con estilo propio (css/base.css). */
  function initRail() {
    var rail = document.getElementById('scroll-rail'), thumb = document.getElementById('scroll-rail-thumb');
    if (!rail || !thumb || !window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    var idle = 0;
    function update() {
      var doc = document.documentElement;
      var track = rail.clientHeight, total = Math.max(doc.scrollHeight, 1);
      var max = total - window.innerHeight;
      var h = Math.max(32, Math.min(track, track * window.innerHeight / total));
      var y = max > 0 ? (track - h) * Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      thumb.style.height = h.toFixed(1) + 'px';
      thumb.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
    }
    window.addEventListener('scroll', function () {
      update();
      rail.classList.add('is-active');
      window.clearTimeout(idle);
      idle = window.setTimeout(function () { rail.classList.remove('is-active'); }, 900);
    }, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(document.body);
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Rutas ---------- */
  function showView(name) {
    var changed = currentView !== name;
    currentView = name;
    viewPublic.hidden = name !== 'public';
    viewPersonal.hidden = name !== 'personal';
    document.documentElement.classList.toggle('is-personal', name === 'personal');
    if (changed) {
      var shown = name === 'public' ? viewPublic : viewPersonal;
      shown.classList.remove('view-enter'); void shown.offsetWidth; shown.classList.add('view-enter');
    }
    updateHeader();
    return changed;
  }

  function showPublic(id) {
    var changed = showView('public');
    document.title = BASE_TITLE;
    var target = PUBLIC_SECTIONS.indexOf(id) >= 0 ? document.getElementById(id) : null;
    if (changed) {
      if (target && id !== 'inicio') target.scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (!target || id === 'inicio') setNavCurrent(null);
    else setNavCurrent(id);
    if (changed && !firstRoute) focusMain();
  }

  function showPersonal(tool) {
    var changed = showView('personal');
    ui.qsa('.tool').forEach(function (s) { s.hidden = s.getAttribute('data-tool') !== tool; });
    ui.qsa('#tool-nav a').forEach(function (a) {
      if (a.getAttribute('data-tool') === tool) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    setNavCurrent('mi-cueva');
    document.title = 'Mi Cueva · ' + TOOL_TITLES[tool] + ' · The Iron Cave (demo)';
    var mod = IC.tools && IC.tools[tool];
    if (mod && mod.show) safe('mostrar ' + tool, mod.show);
    if (changed || !firstRoute) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!firstRoute) {
      var h = document.getElementById('h-' + tool);
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }

  function focusMain() {
    var main = document.getElementById('contenido');
    if (main) main.focus({ preventScroll: true });
  }

  /* Pasar entre la landing y Mi Cueva lleva la entrada animada: el cambio de vista se hace cuando las puertas ya cubren la pantalla.
   * Moverse entre secciones o entre herramientas no la lleva. La primera ruta usa la entrada que ya corre desde que carga la página. */
  function route() {
    var hash = decodeURIComponent(location.hash.replace(/^#/, ''));
    var personal = hash.indexOf('/mi-cueva') === 0;
    function show() {
      if (personal) {
        var tool = hash.split('/')[2];
        if (TOOLS.indexOf(tool) < 0) tool = 'asistencia';
        showPersonal(tool);
      } else {
        showPublic(hash);
      }
    }
    if (!firstRoute && IC.intro && currentView !== (personal ? 'personal' : 'public')) IC.intro.play(personal ? 'cueva' : 'landing', show);
    else show();
    firstRoute = false;
  }

  /* ---------- Menú móvil ---------- */
  function initMenu() {
    var dlg = document.getElementById('menu-dialog');
    var btn = document.getElementById('menu-btn');
    ui.wireDialog(dlg);
    btn.addEventListener('click', function () { ui.openDialog(dlg, btn); });
    ui.qsa('.menu-links a', dlg).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var href = a.getAttribute('href');
        dlg.addEventListener('close', function () { if (location.hash === href) route(); else location.hash = href; }, { once: true });
        ui.closeDialog(dlg);
      });
    });
    window.matchMedia('(min-width: 980px)').addEventListener('change', function (m) {
      if (m.matches && dlg.open) dlg.close();
    });
  }

  /* ---------- Aviso de almacenamiento ---------- */
  function renderStorageWarning() {
    var el = document.getElementById('storage-warning');
    if (!el) return;
    var s = IC.store.status, msg = '';
    if (!s.available || s.writeError) {
      msg = 'Este navegador no permite guardar datos locales ahora mismo. Lo que registres funcionará mientras la página siga abierta y se perderá al cerrarla o recargarla.';
    } else if (s.recovered) {
      msg = 'Los datos guardados estaban dañados, así que se empezó de cero. La copia sin procesar sigue en este navegador.';
    }
    el.textContent = msg;
    el.hidden = !msg;
  }

  app.init = function () {
    viewPublic = document.getElementById('view-public');
    viewPersonal = document.getElementById('view-personal');
    header = document.getElementById('site-header');

    safe('entrada', function () { IC.intro.init(); });
    safe('almacenamiento', function () { IC.store.init(); IC.store.subscribe(renderStorageWarning); renderStorageWarning(); });
    safe('textos', fillText);
    safe('medidas', function () {
      measureStrip();
      if ('ResizeObserver' in window) new ResizeObserver(measureStrip).observe(ui.qs('.demo-strip'));
    });
    safe('hero', IC.hero.init);
    safe('croquis', function () { IC.map.init(); });
    safe('clases', function () { IC.classes.init(); });
    safe('planes', function () { IC.plans.init(); });
    safe('herramientas', function () {
      Object.keys(IC.tools || {}).forEach(function (k) { safe('herramienta ' + k, IC.tools[k].mount); });
    });
    safe('menú', initMenu);
    safe('secciones', initSectionSpy);
    safe('riel', initRail);

    ['dlg-classes', 'dlg-plan'].forEach(function (id) { ui.wireDialog(document.getElementById(id)); });

    window.addEventListener('hashchange', route);
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { updateHeader(); ticking = false; });
    }, { passive: true });

    route();
    ui.initReveal();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', app.init);
  else app.init();
})(window.IC = window.IC || {});
