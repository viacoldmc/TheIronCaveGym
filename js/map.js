/* Croquis interactivo de dos plantas.
 * - Cada planta es una imagen aérea con un SVG encima (áreas que responden) y etiquetas HTML numeradas.
 * - Zoom y desplazamiento propios: botones, arrastre, pellizco, Ctrl + rueda y teclado.
 * - Pasar el cursor muestra nombre y descripción; tocar o pulsar Enter selecciona y abre el detalle.
 * - Los datos viven en js/data/zones.js. */
(function (IC) {
  'use strict';
  var ui = IC.ui;
  var data = IC.data.zones;
  var W = data.canvas.w, H = data.canvas.h, RENDER_H = data.canvas.renderH;
  var ZMAX = 4;
  var map = (IC.map = {});

  var byId = {}, floorsById = {};
  data.zones.forEach(function (z) { byId[z.id] = z; });
  data.floors.forEach(function (f) { floorsById[f.id] = f; });

  var S = { floor: data.floors[0].id, selected: null, hover: null, z: 1, x: 0, y: 0, vw: 0, vh: 0, sw: 0, sh: 0 };
  var els = {};
  var movedByDrag = false;

  /* ---------------- Construcción ---------------- */
  function labelMarkup(z) {
    var left = ((z.label[0] / W) * 100).toFixed(3);
    var top = ((z.label[1] / H) * 100).toFixed(3);
    var aria = 'Zona ' + z.num + ': ' + z.name + '. ' + z.summary;
    return '<button type="button" class="zone-label' + (z.kind ? ' is-' + z.kind : '') + '" data-zone="' + z.id +
      '" style="left:' + left + '%;top:' + top + '%" aria-label="' + ui.esc(aria) + '" aria-pressed="false">' +
      '<span class="num" aria-hidden="true">' + z.num + '</span>' + (z.compact ? '' : '<span class="name" aria-hidden="true">' + ui.esc(z.short) + '</span>') + '</button>';
  }

  function floorMarkup(f) {
    var zones = data.zones.filter(function (z) { return z.floor === f.id; });
    var shapes = zones.map(function (z) {
      return '<polygon class="zone-shape" data-zone="' + z.id + '" points="' +
        z.shape.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"></polygon>';
    }).join('');
    return '<div class="floor" data-floor="' + f.id + '">' +
      '<img class="floor-img" src="' + f.image + '" alt="" width="' + W + '" height="' + RENDER_H + '" loading="lazy" decoding="async" draggable="false">' +
      '<svg class="floor-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<rect class="band-bg" x="0" y="' + RENDER_H + '" width="' + W + '" height="' + (H - RENDER_H) + '"></rect>' +
      '<g class="art">' + f.art + '</g><g class="shapes">' + shapes + '</g></svg>' +
      '<div class="floor-labels">' + zones.map(labelMarkup).join('') + '</div></div>';
  }

  function build() {
    els.app = document.getElementById('map-app');
    els.tabs = document.getElementById('floor-tabs');
    els.viewport = document.getElementById('map-viewport');
    els.stage = document.getElementById('map-stage');
    els.tip = document.getElementById('map-tip');
    els.detail = document.getElementById('zone-detail');
    els.list = document.getElementById('zone-list');
    els.listWrap = document.getElementById('zone-list-wrap');
    els.listTitle = document.getElementById('zone-list-title');
    els.foot = document.getElementById('map-foot');

    els.tabs.innerHTML = data.floors.map(function (f, i) {
      var n = data.zones.filter(function (z) { return z.floor === f.id; }).length;
      return '<button type="button" class="floor-tab" role="tab" id="tab-' + f.id + '" data-floor="' + f.id +
        '" aria-selected="' + (i === 0) + '" aria-controls="map-viewport" tabindex="' + (i === 0 ? 0 : -1) + '">' +
        '<span class="floor-tab-name">' + ui.esc(f.name) + '</span><span class="floor-tab-count">' + n + ' zonas</span></button>';
    }).join('');

    els.stage.innerHTML =
      '<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
      '<pattern id="ic-hatch" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="18" stroke="rgba(255,255,255,0.22)" stroke-width="4"></line></pattern></defs></svg>' +
      data.floors.map(floorMarkup).join('');
    els.floors = ui.qsa('.floor', els.stage);
  }

  /* ---------------- Medidas, zoom y desplazamiento ---------------- */
  function clampView() {
    var cw = S.sw * S.z, ch = S.sh * S.z;
    S.x = cw <= S.vw ? (S.vw - cw) / 2 : Math.min(0, Math.max(S.vw - cw, S.x));
    S.y = ch <= S.vh ? (S.vh - ch) / 2 : Math.min(0, Math.max(S.vh - ch, S.y));
  }

  var lastZ = -1;
  function apply() {
    els.stage.style.transform = 'translate3d(' + S.x.toFixed(2) + 'px,' + S.y.toFixed(2) + 'px,0) scale(' + S.z.toFixed(4) + ')';
    if (S.z !== lastZ) {
      lastZ = S.z;
      els.stage.style.setProperty('--z', S.z.toFixed(4));
      els.stage.style.setProperty('--su', (W / (S.sw * S.z)).toFixed(4));
      els.viewport.classList.toggle('is-zoomed', S.z > 1.02);
      els.viewport.classList.toggle('show-names', S.vw >= 700 || S.z >= 1.6);
    }
  }

  function layout() {
    var r = els.viewport.getBoundingClientRect();
    if (!r.width || !r.height) return;
    S.vw = r.width; S.vh = r.height;
    var s = Math.min(S.vw / W, S.vh / H);
    S.sw = W * s; S.sh = H * s;
    els.stage.style.width = S.sw + 'px';
    els.stage.style.height = S.sh + 'px';
    lastZ = -1;
    clampView(); apply();
  }

  function animateView(fn) {
    if (ui.reducedMotion()) { fn(); return; }
    els.stage.classList.add('is-animating');
    fn();
    window.clearTimeout(animateView.t);
    animateView.t = window.setTimeout(function () { els.stage.classList.remove('is-animating'); }, 420);
  }

  function zoomAt(newZ, cx, cy, animated) {
    newZ = Math.min(ZMAX, Math.max(1, newZ));
    var run = function () {
      var k = newZ / S.z;
      S.x = cx - (cx - S.x) * k;
      S.y = cy - (cy - S.y) * k;
      S.z = newZ;
      clampView(); apply();
    };
    if (animated) animateView(run); else run();
  }

  function resetView() { animateView(function () { S.z = 1; S.x = 0; S.y = 0; clampView(); apply(); }); }

  function bbox(points) {
    var xs = points.map(function (p) { return p[0]; }), ys = points.map(function (p) { return p[1]; });
    return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
  }

  /* Lleva la zona al centro. En pantallas chicas también acerca. */
  function focusZone(zone) {
    var compact = S.vw < 700;
    if (!compact && S.z <= 1.02) return;
    var bb = bbox(zone.shape), k = S.sw / W;
    var cx = ((bb.x0 + bb.x1) / 2) * k, cy = ((bb.y0 + bb.y1) / 2) * k;
    var z = S.z;
    if (compact) {
      var bw = (bb.x1 - bb.x0) * k, bh = (bb.y1 - bb.y0) * k;
      z = Math.min(2.8, Math.max(1.4, 0.7 * Math.min(S.vw / bw, S.vh / bh)));
    }
    animateView(function () {
      S.z = Math.min(ZMAX, z);
      S.x = S.vw / 2 - cx * S.z;
      S.y = S.vh / 2 - cy * S.z;
      clampView(); apply();
    });
  }

  /* ---------------- Gestos ---------------- */
  function initGestures() {
    var vp = els.viewport;
    var pointers = new Map();
    var drag = null, pinch = null;

    function local(e) {
      var r = vp.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      movedByDrag = false;
      if (pointers.size === 1) {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: S.x, oy: S.y, started: false };
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), z: S.z };
        drag = null;
        hideTip();
      }
    });

    vp.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size >= 2) {
        var pts = Array.from(pointers.values());
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var r = vp.getBoundingClientRect();
        var cx = (pts[0].x + pts[1].x) / 2 - r.left, cy = (pts[0].y + pts[1].y) / 2 - r.top;
        movedByDrag = true;
        zoomAt(pinch.z * (d / pinch.d), cx, cy, false);
        return;
      }
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.started && Math.hypot(dx, dy) > 6 && S.z > 1.02) {
          drag.started = true; movedByDrag = true; hideTip();
          try { vp.setPointerCapture(e.pointerId); } catch (err) { /* sin acción */ }
          vp.classList.add('is-dragging');
        }
        if (drag.started) {
          S.x = drag.ox + dx; S.y = drag.oy + dy;
          clampView(); apply();
        }
      }
    });

    function end(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (drag && drag.id === e.pointerId) {
        if (drag.started) { try { vp.releasePointerCapture(e.pointerId); } catch (err) { /* sin acción */ } }
        vp.classList.remove('is-dragging');
        drag = null;
      }
    }
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);

    // Un arrastre no debe contar como clic sobre una zona.
    vp.addEventListener('click', function (e) {
      if (movedByDrag) { e.stopPropagation(); e.preventDefault(); movedByDrag = false; }
    }, true);

    vp.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return; // sin Ctrl, la rueda sigue desplazando la página
      e.preventDefault();
      var p = local(e);
      zoomAt(S.z * Math.exp(-e.deltaY * 0.0025), p.x, p.y, false);
    }, { passive: false });

    vp.addEventListener('keydown', function (e) {
      if (e.target !== vp) return;
      var step = 80, handled = true;
      if (e.key === 'ArrowLeft') S.x += step;
      else if (e.key === 'ArrowRight') S.x -= step;
      else if (e.key === 'ArrowUp') S.y += step;
      else if (e.key === 'ArrowDown') S.y -= step;
      else if (e.key === '+' || e.key === '=') { zoomAt(S.z * 1.4, S.vw / 2, S.vh / 2, false); return; }
      else if (e.key === '-' || e.key === '_') { zoomAt(S.z / 1.4, S.vw / 2, S.vh / 2, false); return; }
      else if (e.key === '0') { resetView(); return; }
      else handled = false;
      if (handled) { e.preventDefault(); clampView(); apply(); }
    });

    ui.qsa('.map-controls [data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        if (act === 'zoom-in') zoomAt(S.z * 1.5, S.vw / 2, S.vh / 2, true);
        else if (act === 'zoom-out') zoomAt(S.z / 1.5, S.vw / 2, S.vh / 2, true);
        else resetView();
      });
    });
  }

  /* ---------------- Información flotante (cursor y teclado) ---------------- */
  var tipOn = false;
  function labelOf(id) { return els.stage.querySelector('.floor.is-active .zone-label[data-zone="' + id + '"]'); }

  function showTip(id) {
    var z = byId[id], label = labelOf(id);
    if (!z || !label || movedByDrag) return;
    var wasOn = tipOn;
    els.tip.innerHTML = '<strong><span class="num-sq">' + z.num + '</span>' + ui.esc(z.name) + '</strong><span>' + ui.esc(z.summary) +
      '</span><em>' + (z.kind === 'classroom' ? 'Clic para ver clases y horarios' : z.kind === 'stairs' ? 'Clic para ver la escalera' : 'Clic para ver más') + '</em>';
    els.tip.classList.toggle('is-instant', wasOn);
    var vr = els.viewport.getBoundingClientRect(), lr = label.getBoundingClientRect();
    var tw = els.tip.offsetWidth, th = els.tip.offsetHeight;
    var cx = lr.left + lr.width / 2 - vr.left;
    var left = Math.min(vr.width - tw / 2 - 8, Math.max(tw / 2 + 8, cx));
    var above = lr.top - vr.top - th - 14 >= 6;
    var top = above ? lr.top - vr.top - th - 12 : lr.bottom - vr.top + 12;
    els.tip.style.left = left.toFixed(1) + 'px';
    els.tip.style.top = top.toFixed(1) + 'px';
    els.tip.classList.add('is-on');
    tipOn = true;
  }
  function hideTip() {
    if (!tipOn) return;
    tipOn = false;
    els.tip.classList.remove('is-on', 'is-instant');
  }

  function setHover(id) {
    if (S.hover === id) return;
    ui.qsa('.is-hover', els.stage).forEach(function (n) { n.classList.remove('is-hover'); });
    S.hover = id;
    if (!id) { hideTip(); return; }
    ui.qsa('[data-zone="' + id + '"]', els.stage).forEach(function (n) { n.classList.add('is-hover'); });
    showTip(id);
  }

  function initHover() {
    els.stage.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      var t = e.target.closest && e.target.closest('[data-zone]');
      setHover(t ? t.getAttribute('data-zone') : null);
    });
    els.stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') setHover(null); });
    els.stage.addEventListener('focusin', function (e) {
      var t = e.target.closest && e.target.closest('.zone-label');
      if (t && t.matches(':focus-visible')) setHover(t.getAttribute('data-zone'));
    });
    els.stage.addEventListener('focusout', function () { setHover(null); });
  }

  /* ---------------- Selección y detalle ---------------- */
  function updateSelectionUI() {
    ui.qsa('[data-zone]', els.app).forEach(function (n) {
      var on = n.getAttribute('data-zone') === S.selected;
      n.classList.toggle('is-selected', on);
      if (n.tagName === 'BUTTON') n.setAttribute('aria-pressed', String(on));
    });
  }

  function nextClassLine() {
    var n = IC.classes && IC.classes.next && IC.classes.next();
    if (!n) return '';
    return '<p class="zone-next">Siguiente clase: <strong>' + ui.esc(n.cls.name) + '</strong>, ' + ui.esc(n.whenText) + '</p>';
  }

  /* La lista y el detalle comparten el panel: se ve uno u otro. */
  function showPanel(detail) {
    els.listWrap.hidden = detail;
    els.detail.hidden = !detail;
    els.app.classList.toggle('has-detail', detail);   /* en teléfono el croquis se hace más bajo para que el detalle quepa */
  }

  function renderDetail(zone) {
    if (!zone) { showPanel(false); els.detail.innerHTML = ''; return; }
    var floor = floorsById[zone.floor];
    var photo = zone.photo
      ? '<figure class="zone-photo"><img src="' + zone.photo.src + '" alt="' + ui.esc(zone.photo.alt) + '" loading="lazy" decoding="async" width="830" height="465"><figcaption>Imagen de referencia del ambiente</figcaption></figure>'
      : '';
    var actions = '';
    if (zone.kind === 'classroom') {
      actions = nextClassLine() + '<div class="zone-actions"><button type="button" class="btn btn-primary" data-act="open-classes">Ver clases y horarios</button></div>';
    } else if (zone.kind === 'stairs' && zone.goto) {
      actions = '<div class="zone-actions"><button type="button" class="btn btn-secondary" data-act="goto">Ir a la ' + ui.esc(floorsById[zone.goto.floor].name.toLowerCase()) + '</button></div>';
    }
    els.detail.innerHTML =
      '<article class="zone-card" aria-labelledby="zone-detail-title">' +
      '<div class="zone-card-bar"><button type="button" class="zone-back" data-act="clear">' +
      '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>Todas las zonas</button>' +
      '<p class="zone-where"><span class="num-sq">' + zone.num + '</span>' + ui.esc(floor.name) + '</p></div>' + photo +
      '<div class="zone-card-body">' +
      '<h3 class="display" id="zone-detail-title">' + ui.esc(zone.name) + '</h3>' +
      '<p class="zone-desc">' + ui.esc(zone.description) + '</p>' +
      '<ul class="zone-features">' + zone.features.map(function (f) { return '<li>' + ui.esc(f) + '</li>'; }).join('') + '</ul>' +
      actions + '</div></article>';
    showPanel(true);
  }

  function select(id, opts) {
    opts = opts || {};
    var zone = byId[id];
    if (!zone) return;
    if (zone.floor !== S.floor) setFloor(zone.floor, { keepSelection: true });
    S.selected = id;
    updateSelectionUI();
    renderDetail(zone);
    focusZone(zone);
    ui.announce('Zona ' + zone.num + ': ' + zone.name + '. ' + zone.summary);
    if (opts.focusDetail) els.detail.focus({ preventScroll: true });
    var opener = opts.opener || labelOf(id);
    if (zone.kind === 'classroom' && opts.openDialog !== false) IC.classes.openDialog({ opener: opener });
    // En pantallas angostas el detalle queda debajo del croquis: asegúralo a la vista.
    if (opts.reveal !== false && window.matchMedia('(max-width: 899px)').matches) {
      var r = els.detail.getBoundingClientRect();
      if (r.top > window.innerHeight - 140) els.detail.scrollIntoView({ block: 'nearest', behavior: ui.reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  /* Vuelve a la lista. Si el foco estaba en el detalle (que se oculta), pasa a la fila de esa zona. */
  function clearSelection(opts) {
    var prev = S.selected;
    S.selected = null;
    updateSelectionUI();
    renderDetail(null);
    if (opts && opts.restoreFocus && prev) {
      var row = els.list.querySelector('[data-zone="' + prev + '"]');
      if (row) row.focus({ preventScroll: true });
    }
  }

  /* ---------------- Plantas ---------------- */
  function renderList() {
    var zones = data.zones.filter(function (z) { return z.floor === S.floor; });
    els.listTitle.textContent = 'Zonas de la ' + floorsById[S.floor].name.toLowerCase();
    els.list.innerHTML = zones.map(function (z) {
      var meta = z.kind === 'classroom' ? 'Clases y horarios' : z.kind === 'stairs' ? 'Cambia de planta' : '';
      return '<li><button type="button" class="zone-item" data-zone="' + z.id + '" aria-pressed="' + (z.id === S.selected) + '">' +
        '<span class="num-sq">' + z.num + '</span><span class="zone-item-name"><span class="long">' + ui.esc(z.name) + '</span><span class="short">' + ui.esc(z.short) + '</span></span>' +
        (meta ? '<span class="zone-item-meta">' + meta + '</span>' : '') + '</button></li>';
    }).join('');
  }

  function renderFoot() { els.foot.textContent = floorsById[S.floor].note; }

  function setFloor(id, opts) {
    opts = opts || {};
    if (!floorsById[id] || id === S.floor) return;
    S.floor = id;
    setHover(null);
    els.app.setAttribute('data-floor', id);
    els.floors.forEach(function (f) {
      var on = f.getAttribute('data-floor') === id;
      f.classList.toggle('is-active', on);
      f.setAttribute('aria-hidden', String(!on));
    });
    ui.qsa('.floor-tab', els.tabs).forEach(function (t) {
      var on = t.getAttribute('data-floor') === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (!opts.keepSelection) clearSelection();
    renderList();
    updateSelectionUI();
    renderFoot();
    S.z = 1; S.x = 0; S.y = 0; clampView(); apply();
    var n = data.zones.filter(function (z) { return z.floor === id; }).length;
    ui.announce(floorsById[id].name + ': ' + n + ' zonas.');
  }

  /* ---------------- API pública ---------------- */
  map.selectZone = function (id, opts) { select(id, opts); };
  map.showFloor = function (id) { setFloor(id); };
  map.scrollIntoView = function () {
    var sec = document.getElementById('instalaciones');
    if (sec) sec.scrollIntoView({ block: 'start', behavior: ui.reducedMotion() ? 'auto' : 'smooth' });
  };

  map.init = function () {
    build();

    var first = els.stage.querySelector('.floor[data-floor="' + S.floor + '"]');
    first.classList.add('is-active');
    els.floors.forEach(function (f) { f.setAttribute('aria-hidden', String(f !== first)); });

    var tabs = ui.qsa('.floor-tab', els.tabs);
    tabs.forEach(function (t) { t.addEventListener('click', function () { setFloor(t.getAttribute('data-floor')); }); });
    ui.arrowTabs(tabs, function (t) { setFloor(t.getAttribute('data-floor')); });

    // Selección por clic o toque (también Enter y Espacio sobre las etiquetas y la lista).
    els.app.addEventListener('click', function (e) {
      var act = e.target.closest && e.target.closest('[data-act]');
      if (act && els.detail.contains(act)) {
        var z = byId[S.selected], a = act.getAttribute('data-act');
        if (a === 'open-classes') IC.classes.openDialog({ opener: act });
        else if (a === 'goto' && z && z.goto) { setFloor(z.goto.floor, { keepSelection: false }); select(z.goto.zone, { reveal: false }); }
        else if (a === 'clear') clearSelection({ restoreFocus: true });
        return;
      }
      var t = e.target.closest && e.target.closest('[data-zone]');
      if (!t || !els.app.contains(t) || t.closest('.map-tip')) return;
      var id = t.getAttribute('data-zone');
      var fromList = t.classList.contains('zone-item');
      var opener = t.tagName === 'BUTTON' ? t : labelOf(id);
      if (window.location.search.indexOf('debug=zonas') >= 0) return;
      select(id, { opener: opener, reveal: !fromList, focusDetail: fromList });
    });

    els.app.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && S.selected && !document.querySelector('dialog[open]')) { clearSelection({ restoreFocus: els.detail.contains(document.activeElement) }); }
    });

    initGestures();
    initHover();
    renderList();
    renderDetail(null);
    renderFoot();

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(els.viewport);
    window.addEventListener('resize', layout);
    layout();

    // ?debug=zonas: muestra todas las áreas y escribe en consola las coordenadas del lienzo al hacer clic.
    if (window.location.search.indexOf('debug=zonas') >= 0) {
      els.app.classList.add('is-debug');
      els.stage.addEventListener('click', function (e) {
        var r = els.stage.getBoundingClientRect();
        var x = Math.round(((e.clientX - r.left) / r.width) * W), y = Math.round(((e.clientY - r.top) / r.height) * H);
        els.foot.textContent = 'Lienzo: [' + x + ', ' + y + ']';
        console.log('[croquis] [' + x + ', ' + y + ']');
      });
    }
  };
})(window.IC = window.IC || {});
