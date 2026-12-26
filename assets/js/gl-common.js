/* Shared helpers for the glossary tools. No tracking, no outside requests. */
(function () {
  'use strict';
  var GL = window.GL = {};
  GL.base = document.body.getAttribute('data-base') || '../../';
  GL.dataBase = GL.base + 'assets/data/glossary-v1.0/Social_Capital_Glossary_';
  GL.params = new URLSearchParams(location.search);
  GL.lang = function () { var l = GL.params.get('lang'); return (l === 'ar' || l === 'tr') ? l : 'en'; };
  GL.t = function (key, lang) {
    var u = window.GL_UI && window.GL_UI[key];
    return u ? (u[lang] || u.en) : key;
  };
  GL.dir = function (lang) { return lang === 'ar' ? 'rtl' : 'ltr'; };
  GL.norm = function (s) {
    s = String(s || '');
    s = s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/ı/g, 'i').replace(/ß/g, 'ss');
    s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return s;
  };
  GL.el = function (tag, attrs, kids) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  };
  GL.fetchJSON = function (url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  };
  GL.setParams = function (obj) {
    var p = new URLSearchParams(location.search), k;
    for (k in obj) { if (obj[k] === null || obj[k] === '' || obj[k] === undefined) p.delete(k); else p.set(k, obj[k]); }
    var q = p.toString();
    try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) { /* ignore */ }
  };
  GL.copy = function (text, btn, lang) {
    function done() {
      if (!btn) return;
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = GL.t('copied', lang || 'en');
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
  };
  /* text with web addresses turned into links */
  GL.linkify = function (text) {
    var frag = document.createDocumentFragment();
    String(text).split(/(https?:\/\/[^\s]+)/g).forEach(function (part) {
      if (/^https?:\/\//.test(part)) {
        var m = part.match(/^(.*?)([.,;:)]*)$/);
        var a = GL.el('a', { href: m[1], rel: 'noopener', text: m[1] });
        frag.appendChild(a);
        if (m[2]) frag.appendChild(document.createTextNode(m[2]));
      } else if (part) frag.appendChild(document.createTextNode(part));
    });
    return frag;
  };
  GL.langBar = function (container, current, onChange) {
    container.textContent = '';
    container.appendChild(GL.el('span', { class: 'lbl', text: GL.t('language', current) }));
    ['en', 'ar', 'tr'].forEach(function (lg) {
      var b = GL.el('button', { type: 'button', class: 'tl-btn', lang: lg, 'aria-pressed': lg === current ? 'true' : 'false', text: GL.t('lang_' + lg, lg) });
      b.addEventListener('click', function () { onChange(lg); });
      container.appendChild(b);
    });
  };
  GL.reducedMotion = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
})();
