/* Glossary helpers: search, language filter on entry pages, copy buttons.
   Everything here is optional. All content is also present in the HTML without JavaScript. */
(function () {
  'use strict';

  function norm(s) {
    s = String(s || '');
    s = s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/ı/g, 'i').replace(/ß/g, 'ss');
    s = s.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return s;
  }

  /* ---------- search on the landing page ---------- */
  var form = document.getElementById('gl-search');
  var data = window.GLOSSARY_INDEX;
  if (form && data) {
    var input = document.getElementById('gl-q');
    var list = document.getElementById('gl-results');
    var count = document.getElementById('gl-count');
    var PARTS = ['Fundamental concepts', 'Trust', 'Networks and social relationships', 'Norms and collective action', 'Institutions', 'Informal exchange and kinship', 'Inequality, development and measurement'];
    var rows = data.map(function (e) {
      return {
        e: e,
        id: norm(e.id).replace(/\s+/g, ''),
        terms: [norm(e.en), norm(e.ar), norm(e.tr)],
        alts: e.alt.map(norm),
        defs: [norm(e.def.en), norm(e.def.ar), norm(e.def.tr)]
      };
    });
    form.hidden = false;

    function score(r, tokens) {
      var total = 0;
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i], best = 0, k;
        if (r.id.indexOf(t) !== -1) best = Math.max(best, 100);
        for (k = 0; k < r.terms.length; k++) {
          var term = r.terms[k];
          if (!term) continue;
          if (term === t) best = Math.max(best, 90);
          else if (term.indexOf(t) === 0 || term.indexOf(' ' + t) !== -1) best = Math.max(best, 70);
          else if (term.indexOf(t) !== -1) best = Math.max(best, 50);
        }
        for (k = 0; k < r.alts.length; k++) {
          if (r.alts[k] && r.alts[k].indexOf(t) !== -1) best = Math.max(best, 40);
        }
        for (k = 0; k < r.defs.length; k++) {
          if (r.defs[k].indexOf(t) !== -1) best = Math.max(best, 10);
        }
        if (!best) return 0;
        total += best;
      }
      return total;
    }

    function run() {
      var q = norm(input.value);
      list.innerHTML = '';
      if (!q) { count.textContent = ''; return; }
      var tokens = q.split(' ');
      var hits = [];
      rows.forEach(function (r) {
        var s = score(r, tokens);
        if (s) hits.push({ r: r, s: s });
      });
      hits.sort(function (a, b) { return b.s - a.s || (a.r.e.id < b.r.e.id ? -1 : 1); });
      count.textContent = hits.length ? hits.length + (hits.length === 1 ? ' concept matches.' : ' concepts match.') : 'No concept matches. Try another spelling, an English, Arabic or Turkish term, or an identifier such as SCG-041.';
      hits.forEach(function (h) {
        var e = h.r.e;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.className = 'gl-t';
        a.href = e.slug + '/index.html';
        var tag = document.createElement('span');
        tag.className = 'gl-tag';
        tag.textContent = e.id;
        a.appendChild(tag);
        a.appendChild(document.createTextNode(e.en));
        li.appendChild(a);
        var lt = document.createElement('span');
        lt.className = 'gl-lt';
        var ar = document.createElement('span'); ar.lang = 'ar'; ar.dir = 'rtl'; ar.textContent = e.ar;
        var tr = document.createElement('span'); tr.lang = 'tr'; tr.textContent = e.tr;
        lt.appendChild(ar); lt.appendChild(document.createTextNode(' ')); lt.appendChild(tr);
        li.appendChild(lt);
        var pt = document.createElement('span');
        pt.className = 'gl-small gl-inpart';
        pt.textContent = 'Part ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][e.part] + ': ' + PARTS[e.part];
        li.appendChild(pt);
        list.appendChild(li);
      });
    }

    input.addEventListener('input', run);
    form.addEventListener('submit', function (ev) { ev.preventDefault(); run(); });
    try {
      var m = /[?&]q=([^&]*)/.exec(location.search);
      if (m) { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); run(); }
    } catch (err) { /* ignore */ }
  }

  /* ---------- language filter on entry pages ---------- */
  var langnav = document.querySelector('.gl-langnav');
  var entry = document.querySelector('.gl-entry');
  if (langnav && entry) {
    var secs = entry.querySelectorAll(':scope > .langsec');
    var bar = document.createElement('div');
    bar.className = 'gl-langbar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Show language');
    var opts = [['all', 'All languages', 'en'], ['en', 'English', 'en'], ['ar', 'العربية', 'ar'], ['tr', 'Türkçe', 'tr']];
    var btns = [];
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o[1];
      b.lang = o[2];
      b.setAttribute('aria-pressed', o[0] === 'all' ? 'true' : 'false');
      b.addEventListener('click', function () {
        for (var i = 0; i < secs.length; i++) secs[i].hidden = !(o[0] === 'all' || secs[i].lang === o[0]);
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      btns.push(b);
      bar.appendChild(b);
    });
    langnav.parentNode.insertBefore(bar, langnav.nextSibling);
    langnav.hidden = true;
  }

  /* ---------- copy buttons ---------- */
  var ids = [['apa', 'Copy APA citation'], ['bibtex', 'Copy BibTeX'], ['cite-apa', 'Copy APA'], ['cite-harvard', 'Copy Harvard'], ['cite-chicago', 'Copy Chicago'], ['cite-bibtex', 'Copy BibTeX']];
  var boxes = document.querySelectorAll('.gl-citebox');
  boxes.forEach(function (box) {
    var holder = box.querySelector('.gl-btns');
    if (!holder) return;
    var status = document.createElement('span');
    status.className = 'gl-small';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    ids.forEach(function (pair) {
      var el = box.querySelector('#' + pair[0]);
      if (!el) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gl-btn';
      b.textContent = pair[1];
      b.addEventListener('click', function () {
        var text = el.innerText || el.textContent;
        function done() { status.textContent = 'Copied.'; setTimeout(function () { status.textContent = ''; }, 2500); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
        } else { fallback(text); done(); }
      });
      holder.insertBefore(b, holder.firstChild);
    });
    holder.appendChild(status);
  });
  function fallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }
})();
