/* Entrada animada: dos puertas se cierran, una barra de luz se enciende y las puertas se abren (ver css/intro.css).
 * Corre al cargar la página y cada vez que se pasa entre la landing y Mi Cueva; no al moverse entre secciones ni herramientas.
 * La animación es CSS puro. Este módulo decide cuándo empieza, hace el cambio de vista justo cuando las puertas están cerradas
 * (para que no se vea el salto) y permite omitirla con un clic, un toque o una tecla. */
(function (IC) {
  'use strict';
  var intro = (IC.intro = {});

  var COVER = 0.16; // fracción de la línea de tiempo en que las puertas ya están cerradas (@keyframes de css/intro.css)
  var OPEN = 0.66;  // fracción en que empiezan a abrirse

  var el = null, running = false, swapped = true, swapFn = null, swapTimer = 0;

  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function duration() { return parseFloat(window.getComputedStyle(el).getPropertyValue('--d')) || 1800; }

  /* Hace el cambio de vista pendiente, una sola vez. Un error ahí no debe dejar la pantalla tapada. */
  function doSwap() {
    if (swapped) return;
    swapped = true;
    window.clearTimeout(swapTimer);
    var fn = swapFn;
    swapFn = null;
    if (fn) { try { fn(); } catch (err) { console.error('[The Iron Cave] Falló el cambio de vista:', err); } }
  }

  function finish() {
    if (!el) return;
    window.clearTimeout(swapTimer);
    doSwap();
    running = false;
    el.classList.remove('intro-run', 'is-boot');
  }

  /* Omitir: hace el cambio si falta y salta a la fase en que se abren las puertas.
   * La entrada del hero (CSS con retraso) avanza lo mismo, para que siga a las puertas. */
  function skip() {
    if (!running) return;
    doSwap();
    var anims = el.getAnimations({ subtree: true });
    var root = anims.filter(function (a) { return a.animationName === 'intro-root'; })[0];
    if (!root) { finish(); return; }
    var jump = duration() * OPEN + root.effect.getTiming().delay - root.currentTime;
    if (!(jump > 0)) return; // ya se están abriendo
    anims.forEach(function (a) { if (a.currentTime != null) a.currentTime += jump; });
    var hero = document.getElementById('inicio');
    if (hero) {
      document.getAnimations().forEach(function (a) {
        var t = a.effect && a.effect.target;
        if (t && hero.contains(t) && a.currentTime != null) a.currentTime += jump;
      });
    }
  }

  /* Reproduce la entrada y ejecuta `swap` (el cambio de vista) cuando las puertas ya cubren la pantalla.
   * Sin movimiento, o si el navegador no puede animar así, solo hace el cambio. */
  intro.play = function (variant, swap) {
    if (!el || reduced() || typeof el.getAnimations !== 'function') { swap(); return; }
    if (running) { finish(); swap(); return; } // ya hay una en curso: se cierra y se cambia sin animar otra
    el.setAttribute('data-variant', variant);
    swapped = false;
    swapFn = swap;
    running = true;
    el.classList.remove('intro-run', 'is-boot');
    void el.offsetWidth; // reinicia las animaciones CSS
    el.classList.add('intro-run');
    swapTimer = window.setTimeout(doSwap, duration() * COVER + 40);
  };

  intro.init = function () {
    el = document.getElementById('intro');
    if (!el) return;
    if (reduced() || typeof el.getAnimations !== 'function') { el.classList.remove('intro-run', 'is-boot'); return; }

    running = el.classList.contains('intro-run');
    swapped = true;
    el.addEventListener('animationend', function (e) { if (e.target === el && e.animationName === 'intro-root') finish(); });
    el.addEventListener('pointerdown', skip);
    el.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('keydown', function (e) {
      if (running && !e.ctrlKey && !e.metaKey && !e.altKey) skip();
    }, true);

    /* Si el script tardó tanto que la animación ya terminó, retira el overlay de una vez */
    if (running) {
      var anims = el.getAnimations({ subtree: true });
      if (!anims.length || anims.every(function (a) { return a.playState === 'finished'; })) finish();
    }
  };
})(window.IC = window.IC || {});
