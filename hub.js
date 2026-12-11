/* Hub slideshows. No libraries. Without JS the track is a plain swipe/scroll strip (scroll-snap).
   Autoplay is slow, stops on hover/focus, and is off with prefers-reduced-motion. A Pause/Play button is always there. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DELAY = 6500;
  var PL = function () { return document.documentElement.lang === 'pl'; };
  document.querySelectorAll('.show').forEach(function (root, k) {
    var track = root.querySelector('.track'), slides = [].slice.call(track.children), n = slides.length;
    var dotsEl = root.querySelector('.dots'), play = root.querySelector('.play');
    var cur = 0, timer = null, userPaused = reduce, hover = false, focus = false;
    var dots = slides.map(function (s, i) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', (PL() ? 'Przejdź do slajdu ' : 'Go to slide ') + (i + 1) + (PL() ? ' z ' : ' of ') + n); b.setAttribute('data-i', i);
      b.addEventListener('click', function () { go(i, true); });
      li.appendChild(b); dotsEl.appendChild(li); return b;
    });
    function mark() {
      [cur - 1, cur, cur + 1].forEach(function (j) { var im = slides[(j + n) % n].querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; });
      slides.forEach(function (s, i) {
        if (i === cur) s.removeAttribute('inert'); else s.setAttribute('inert', '');
        s.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
      });
      dots.forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function go(i, byUser) {
      cur = (i + n) % n;
      mark();
      var left = slides[cur].offsetLeft - track.offsetLeft;
      track.scrollTo({ left: left, behavior: reduce || byUser === 'instant' ? 'auto' : 'smooth' });
      if (byUser === true) restart();
    }
    function tick() { go(cur + 1); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); if (!userPaused && !hover && !focus && !document.hidden) timer = setInterval(tick, DELAY); }
    function label() {
      var pl = PL();
      play.textContent = userPaused ? (pl ? 'Odtwórz' : 'Play') : (pl ? 'Pauza' : 'Pause'); play.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      play.setAttribute('aria-label', userPaused ? (pl ? 'Uruchom pokaz slajdów' : 'Start the slideshow') : (pl ? 'Zatrzymaj pokaz slajdów' : 'Pause the slideshow'));
      dots.forEach(function (b, i) { b.setAttribute('aria-label', (pl ? 'Przejdź do slajdu ' : 'Go to slide ') + (i + 1) + (pl ? ' z ' : ' of ') + n); });
    }
    var prevOnLang = window.onLang; window.onLang = function (x) { if (prevOnLang) prevOnLang(x); label(); };
    root.querySelector('.prev').addEventListener('click', function () { go(cur - 1, true); });
    root.querySelector('.next').addEventListener('click', function () { go(cur + 1, true); });
    play.addEventListener('click', function () { userPaused = !userPaused; label(); restart(); });
    root.addEventListener('mouseenter', function () { hover = true; restart(); });
    root.addEventListener('mouseleave', function () { hover = false; restart(); });
    root.addEventListener('focusin', function () { focus = true; restart(); });
    root.addEventListener('focusout', function () { focus = false; restart(); });
    document.addEventListener('visibilitychange', restart);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(cur - 1, true); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { go(cur + 1, true); e.preventDefault(); }
    });
    // swipe / drag / wheel scrolling: follow the track position
    var st; track.addEventListener('scroll', function () {
      clearTimeout(st); st = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== cur && i >= 0 && i < n) { cur = i; mark(); }
      }, 90);
    }, { passive: true });
    window.addEventListener('resize', function () { go(cur, 'instant'); });
    // start the two slideshows out of step
    label(); mark();
    if (!reduce) setTimeout(restart, k * 1800);
  });
})();
