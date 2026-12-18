/* Hero: video opcional con imagen alternativa, profundidad con el cursor y estado de apertura. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var hero = (IC.hero = {});

  /* ---------- Video ----------
   * Se monta solo si IC.data.gym.heroVideo.enabled es true (ver README, "Video del hero").
   * Siempre sin sonido, en bucle, con imagen alternativa. No se carga con "ahorro de datos",
   * conexión lenta ni movimiento reducido, y se pausa fuera de pantalla. */
  hero.mount = function (cfg) {
    var media = document.getElementById('hero-media');
    if (!media || !cfg || !cfg.enabled || !cfg.sources || !cfg.sources.length) return false;

    var conn = navigator.connection || {};
    if (ui.reducedMotion() || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return false;

    var video = document.createElement('video');
    video.className = 'hero-video';
    video.muted = true; video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.autoplay = true;
    video.preload = 'metadata';
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('disablepictureinpicture', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    if (cfg.poster) video.poster = cfg.poster;

    /* El atributo media de <source> casi no se respeta dentro de <video>, así que el filtro se hace aquí:
     * cada fuente con `media` solo entra si esa condición se cumple al cargar la página. */
    var usable = cfg.sources.filter(function (s) { return !s.media || window.matchMedia(s.media).matches; });
    if (!usable.length) return false;

    var failed = 0;
    usable.forEach(function (s) {
      var el = document.createElement('source');
      el.src = s.src; el.type = s.type || 'video/mp4';
      el.addEventListener('error', function () {
        failed++;
        if (failed >= usable.length) video.remove(); // queda la imagen alternativa
      });
      video.appendChild(el);
    });

    video.addEventListener('playing', function () { media.classList.add('is-playing'); });
    video.addEventListener('error', function () { video.remove(); });
    media.appendChild(video);

    var p = video.play();
    if (p && p.catch) p.catch(function () { video.remove(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!video.isConnected) return;
          if (e.isIntersecting) { var r = video.play(); if (r && r.catch) r.catch(function () {}); }
          else video.pause();
        });
      }, { threshold: 0.05 }).observe(media);
    }
    document.addEventListener('visibilitychange', function () {
      if (!video.isConnected) return;
      if (document.hidden) video.pause(); else { var r = video.play(); if (r && r.catch) r.catch(function () {}); }
    });
    return true;
  };

  /* ---------- Profundidad con el cursor (decorativa, 8 px como máximo) ---------- */
  hero.initDepth = function () {
    var section = document.getElementById('inicio');
    var poster = section && section.querySelector('.hero-poster');
    if (!poster || ui.reducedMotion() || !ui.canHover()) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, visible = true;

    function tick() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      poster.style.setProperty('--px', cx.toFixed(2) + 'px');
      poster.style.setProperty('--py', cy.toFixed(2) + 'px');
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(tick);
      else raf = 0;
    }
    section.addEventListener('pointermove', function (e) {
      if (!visible || e.pointerType !== 'mouse') return;
      var r = section.getBoundingClientRect();
      tx = -((e.clientX - r.left) / r.width - 0.5) * 16;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 10;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(section);
    }
  };

  /* ---------- Estado de apertura y lista de horarios ---------- */
  function mins(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function rowFor(day) {
    return IC.data.gym.hours.filter(function (h) { return h.days.indexOf(day) >= 0; })[0];
  }
  hero.openStatus = function (now) {
    now = now || new Date();
    var d = now.getDay(), m = now.getHours() * 60 + now.getMinutes(), row = rowFor(d);
    if (row && m >= mins(row.open) && m < mins(row.close)) return { open: true, text: 'Abierto ahora, cierra a las ' + row.close };
    if (row && m < mins(row.open)) return { open: false, text: 'Cerrado ahora, abre hoy a las ' + row.open };
    var next = rowFor((d + 1) % 7);
    return { open: false, text: 'Cerrado ahora, abre mañana a las ' + next.open };
  };

  hero.renderStatus = function () {
    var s = hero.openStatus();
    var top = document.getElementById('open-status');
    if (top) {
      top.dataset.open = String(s.open);
      top.innerHTML = '<span class="open-dot" aria-hidden="true"></span><span>' + ui.esc(s.text) + '</span>';
    }
    var visit = document.getElementById('visit-status');
    if (visit) visit.textContent = s.text + '.';
    var list = document.getElementById('hours-list');
    if (list) {
      var today = new Date().getDay();
      list.innerHTML = IC.data.gym.hours.map(function (h) {
        var isToday = h.days.indexOf(today) >= 0;
        return '<div class="hours-row' + (isToday ? ' is-today' : '') + '"><dt>' + ui.esc(h.label) + (isToday ? ' (hoy)' : '') +
          '</dt><dd>' + h.open + ' a ' + h.close + '</dd></div>';
      }).join('');
    }
  };

  hero.init = function () {
    hero.mount(IC.data.gym.heroVideo);
    hero.initDepth();
    hero.renderStatus();
    window.setInterval(hero.renderStatus, 60000);
  };
})(window.IC = window.IC || {});
