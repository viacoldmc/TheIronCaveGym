/* Utilidades de interfaz compartidas: selectores, formato, diálogos, anuncios y aparición al desplazarse */
(function (IC) {
  'use strict';
  var ui = (IC.ui = {});

  ui.qs = function (sel, root) { return (root || document).querySelector(sel); };
  ui.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  ui.esc = function (value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  ui.reducedMotion = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  ui.canHover = function () { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; };

  /* Formato en español de México */
  var LOCALE = 'es-MX';
  ui.number = function (n, opts) { return new Intl.NumberFormat(LOCALE, opts || {}).format(n); };
  ui.decimal = function (n, digits) {
    return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: digits == null ? 1 : digits }).format(n);
  };
  ui.money = function (n, currency) {
    return new Intl.NumberFormat(LOCALE, { style: 'currency', currency: currency || 'MXN', maximumFractionDigits: 0 }).format(n);
  };
  ui.dateLong = function (iso) {
    var d = IC.calc.parseISO(iso);
    return d ? new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d) : iso;
  };
  ui.dateShort = function (iso) {
    var d = IC.calc.parseISO(iso);
    return d ? new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }).format(d) : iso;
  };
  ui.today = function () { return IC.calc.toISO(new Date()); };

  /* Parseo tolerante de números escritos por personas: acepta coma o punto decimal. */
  ui.parseNumber = function (text) {
    if (text === null || text === undefined) return null;
    var t = String(text).trim().replace(/\s+/g, '').replace(',', '.');
    if (t === '') return null;
    if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(t)) return NaN;
    return parseFloat(t);
  };

  /* Anuncio para lectores de pantalla */
  ui.announce = function (message) {
    var live = document.getElementById('sr-live');
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 40);
  };

  /* Da el foco sin mover la página. Solo si el elemento queda tapado por la cabecera o fuera de la ventana (por ejemplo, el primer
   * campo con error al pulsar «Calcular») lo acerca, y lo hace de golpe, sin animación. */
  ui.focusSoft = function (el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    var header = document.getElementById('site-header');
    var top = (header ? header.offsetHeight : 60) + 12;
    var r = el.getBoundingClientRect();
    if (r.top < top || r.bottom > window.innerHeight - 12) {
      window.scrollTo({ top: Math.max(0, window.scrollY + r.top - Math.max(top, window.innerHeight * 0.3)), behavior: 'instant' });
    }
  };

  /* ---------- Iconos mínimos en línea (marcas funcionales, no decorativas) ---------- */
  ui.icon = {
    check: '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    dash: '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 10h10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    alert: '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M10 2.5L18.5 17h-17z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 8v4.5M10 14.2v.8" stroke="currentColor" stroke-width="1.8"/></svg>',
    x: '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    info: '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9v5M10 5.9v.9" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  /* ---------- Diálogos nativos con salida animada y retorno de foco ---------- */
  var openCount = 0;
  function lockScroll(on) {
    openCount = Math.max(0, openCount + (on ? 1 : -1));
    document.documentElement.classList.toggle('is-locked', openCount > 0);
  }

  ui.openDialog = function (dlg, opener) {
    if (!dlg || dlg.open) return;
    dlg._opener = opener || document.activeElement;
    dlg.classList.remove('is-closing');
    dlg.showModal();
    lockScroll(true);
  };

  ui.closeDialog = function (dlg) {
    if (!dlg || !dlg.open || dlg.classList.contains('is-closing')) return;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      dlg.classList.remove('is-closing');
      if (dlg.open) dlg.close();
    }
    dlg.classList.add('is-closing');
    dlg.addEventListener('animationend', finish, { once: true });
    window.setTimeout(finish, 260);
  };

  ui.wireDialog = function (dlg) {
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); ui.closeDialog(dlg); });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) ui.closeDialog(dlg); // clic en el fondo
      var closer = e.target.closest && e.target.closest('[data-close]');
      if (closer && dlg.contains(closer)) ui.closeDialog(dlg);
    });
    dlg.addEventListener('close', function () {
      lockScroll(false);
      var opener = dlg._opener;
      dlg._opener = null;
      if (opener && document.contains(opener) && typeof opener.focus === 'function') {
        try { opener.focus({ preventScroll: true }); } catch (err) { /* sin acción */ }
      }
    });
  };

  /* ---------- Aparición al desplazarse ---------- */
  ui.initReveal = function () {
    var items = ui.qsa('.reveal');
    if (!('IntersectionObserver' in window) || ui.reducedMotion()) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  };

  /* Pestañas con flechas (patrón WAI-ARIA tabs). `tabs` = botones con role=tab */
  ui.arrowTabs = function (tabs, onActivate) {
    tabs.forEach(function (tab, i) {
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus({ preventScroll: true }); onActivate(next); }
      });
    });
  };
})(window.IC = window.IC || {});
