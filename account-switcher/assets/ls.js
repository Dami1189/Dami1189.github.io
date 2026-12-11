/* Account Switcher page: fills owner values from config.js, demo video pause control. No network, no tracking. */
(function () {
  'use strict';
  var cfg = window.LSW_SITE || {};
  var isPh = function (v) { return typeof v !== 'string' || v.indexOf('[') !== -1; };
  var lang = function (el) { var l = el.closest('[lang]'); return l && l.getAttribute('lang') === 'pl' ? 'pl' : 'en'; };
  var FB = { privacyDate: { en: 'the date of release', pl: 'dniu wydania' }, releaseDate: { en: 'at release', pl: 'w dniu wydania' } };
  document.querySelectorAll('[data-site]').forEach(function (el) {
    var k = el.getAttribute('data-site'), v = cfg[k];
    if (typeof v !== 'string') return;
    if (isPh(v)) { if (FB[k]) el.textContent = FB[k][lang(el)]; return; }
    el.textContent = v;
  });
  document.querySelectorAll('[data-href]').forEach(function (el) {
    var v = cfg[el.getAttribute('data-href')], soon = el.parentNode.querySelector('.soon');
    if (isPh(v)) { el.hidden = true; if (soon) soon.hidden = false; }
    else { el.setAttribute('href', v); el.hidden = false; if (soon) soon.hidden = true; }
  });
  document.querySelectorAll('[data-mail]').forEach(function (el) {
    var v = cfg.supportEmail;
    if (isPh(v)) { el.setAttribute('href', '../support/?product=account-switcher'); el.textContent = lang(el) === 'pl' ? 'strona pomocy' : 'the support page'; return; }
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
