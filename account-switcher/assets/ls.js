/* Account Switcher page: fills owner values from config.js, demo video pause control. No network, no tracking. */
(function () {
  'use strict';
  var cfg = window.LSW_SITE || {};
  var isPh = function (v) { return typeof v !== 'string' || v.indexOf('[') !== -1; };
  document.querySelectorAll('[data-site]').forEach(function (el) {
    var v = cfg[el.getAttribute('data-site')];
    if (typeof v === 'string') { el.textContent = v; if (isPh(v)) el.classList.add('ph'); }
  });
  document.querySelectorAll('[data-href]').forEach(function (el) {
    var k = el.getAttribute('data-href'), v = cfg[k];
    if (isPh(v)) { el.setAttribute('href', '#download'); el.classList.add('ph'); el.setAttribute('title', 'Placeholder link: set ' + k + ' in assets/config.js'); }
    else { el.setAttribute('href', v); }
  });
  document.querySelectorAll('[data-mail]').forEach(function (el) {
    var v = cfg.supportEmail;
    if (isPh(v)) { el.textContent = v || '[SUPPORT_EMAIL]'; el.classList.add('ph'); el.removeAttribute('href'); return; }
    el.setAttribute('href', 'mailto:' + v); el.textContent = v;
  });
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  var setAlt = function (l) { document.querySelectorAll('[data-alt-en]').forEach(function (i) { i.alt = i.getAttribute('data-alt-' + l) || i.getAttribute('data-alt-en'); }); };
  var prevAlt = window.onLang; window.onLang = function (x) { if (prevAlt) prevAlt(x); setAlt(x === 'pl' ? 'pl' : 'en'); };
  setAlt(document.documentElement.dataset.lang === 'pl' ? 'pl' : 'en');

  var video = document.getElementById('demo'), btn = document.getElementById('demo-toggle');
  if (video && btn) {
    var L = { en: ['Pause demo', 'Play demo'], pl: ['Zatrzymaj demo', 'Odtwórz demo'] };
    var sync = function () {
      var l = document.documentElement.dataset.lang === 'pl' ? 'pl' : 'en';
      btn.textContent = L[l][video.paused ? 1 : 0];
      btn.setAttribute('aria-pressed', video.paused ? 'false' : 'true');
    };
    btn.hidden = false;
    video.addEventListener('play', sync); video.addEventListener('pause', sync);
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { video.pause(); video.removeAttribute('autoplay'); }
    btn.addEventListener('click', function () { if (video.paused) video.play(); else video.pause(); });
    var prev = window.onLang; window.onLang = function (x) { if (prev) prev(x); sync(); };
    sync();
  }
})();
