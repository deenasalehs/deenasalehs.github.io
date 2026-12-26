/* Bibliography Explorer: filters the static list of the 157 references of the glossary. Nothing is added to the records. */
(function () {
  'use strict';
  var form = document.getElementById('bx-form');
  var list = document.getElementById('bx-list');
  if (!form || !list) return;
  var items = Array.prototype.slice.call(list.querySelectorAll('.bx-item'));
  var count = document.getElementById('bx-count');
  var recs = null;
  var idx = items.map(function (li, i) {
    return { li: li, i: i, id: li.id, year: +li.getAttribute('data-year'), type: li.getAttribute('data-type'),
      parts: li.getAttribute('data-parts').split(' ').filter(Boolean), concepts: li.getAttribute('data-concepts').split(' ').filter(Boolean),
      doi: li.getAttribute('data-doi') === '1', author: li.getAttribute('data-sort'), n: li.getAttribute('data-concepts').split(' ').filter(Boolean).length,
      text: GL.norm(li.getAttribute('data-search')) };
  });
  var f = { q: '', y1: '', y2: '', types: {}, parts: {}, concept: '', doi: false, sort: 'author' };
  var $ = function (id) { return document.getElementById(id); };
  form.hidden = false;
  var p = GL.params;
  if (p.get('q')) { f.q = p.get('q'); $('bx-q').value = f.q; }
  if (p.get('concept')) { f.concept = p.get('concept'); $('bx-concept').value = f.concept; }
  function read() {
    f.q = $('bx-q').value; f.y1 = $('bx-y1').value; f.y2 = $('bx-y2').value; f.concept = $('bx-concept').value; f.doi = $('bx-doi').checked; f.sort = $('bx-sort').value;
    f.types = {}; Array.prototype.forEach.call(form.querySelectorAll('input[name=type]'), function (c) { if (c.checked) f.types[c.value] = true; });
    f.parts = {}; Array.prototype.forEach.call(form.querySelectorAll('input[name=part]'), function (c) { if (c.checked) f.parts[c.value] = true; });
  }
  var shown = idx.slice();
  function run() {
    read();
    var toks = GL.norm(f.q).split(' ').filter(Boolean), nt = Object.keys(f.types).length, np = Object.keys(f.parts).length;
    shown = idx.filter(function (r) {
      if (toks.some(function (t) { return r.text.indexOf(t) === -1; })) return false;
      if (f.y1 && r.year < +f.y1) return false;
      if (f.y2 && r.year > +f.y2) return false;
      if (nt && !f.types[r.type]) return false;
      if (np && !r.parts.some(function (x) { return f.parts[x]; })) return false;
      if (f.concept && r.concepts.indexOf(f.concept) === -1) return false;
      if (f.doi && !r.doi) return false;
      return true;
    });
    var s = f.sort;
    var order = idx.slice().sort(function (a, b) {
      if (s === 'year_new') return b.year - a.year || a.i - b.i;
      if (s === 'year_old') return a.year - b.year || a.i - b.i;
      if (s === 'cited') return b.n - a.n || a.i - b.i;
      return a.i - b.i;
    });
    var set = {}; shown.forEach(function (r) { set[r.i] = true; });
    order.forEach(function (r) { list.appendChild(r.li); r.li.hidden = !set[r.i]; });
    count.textContent = shown.length + ' of ' + idx.length + ' references shown.';
    var q = { q: f.q, concept: f.concept }; GL.setParams(q);
  }
  form.addEventListener('input', run); form.addEventListener('change', run);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  $('bx-reset').addEventListener('click', function () { form.reset(); setTimeout(run, 0); });
  /* export of the references currently shown */
  function ensure(cb) {
    if (recs) return cb();
    GL.fetchJSON(GL.dataBase + 'Bibliography.json').then(function (j) { recs = {}; j.references.forEach(function (r) { recs[r.id] = r; }); cb(); }, function () { count.textContent = GL.t('load_error', 'en'); });
  }
  function download(name, text, mime) {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  function fileText(ext) {
    // the same record files that are offered as downloads, filtered to the references shown
    return fetch(GL.dataBase + 'Bibliography.' + ext).then(function (r) { return r.text(); });
  }
  function csvq(s) { s = s == null ? '' : String(s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  Array.prototype.forEach.call(document.querySelectorAll('[data-export]'), function (b) {
    b.addEventListener('click', function () {
      var ext = b.getAttribute('data-export'), ids = shown.map(function (r) { return r.id; });
      ensure(function () {
        var rows = shown.map(function (r) { return recs[r.id]; });
        if (ext === 'csv') {
          var h = ['record_id', 'reference', 'type_group', 'authors', 'year', 'title', 'container', 'volume', 'issue', 'pages', 'publisher', 'doi', 'url', 'cited_in_concepts'];
          var out = [h.join(',')].concat(rows.map(function (r) { return [r.id, r.reference, r.type_group, r.authors.join('; ') || r.corporate_author, r.year, r.title, r.container, r.volume, r.issue, r.pages, r.publisher, r.doi, r.url, r.cited_in.join('; ')].map(csvq).join(','); }));
          download('Social_Capital_Glossary_Bibliography_selection.csv', out.join('\n') + '\n', 'text/csv;charset=utf-8');
        } else {
          fileText(ext).then(function (t) {
            var sel;
            if (ext === 'bib') { var parts = t.split(/\n(?=@)/).filter(function (x) { return x.charAt(0) === '@'; }); sel = parts.filter(function (x, k) { return ids.indexOf(Object.keys(recs).sort()[k]) !== -1; }); }
            else { var recs2 = t.split(/ER  - \n?/).filter(function (x) { return x.trim(); }); sel = recs2.filter(function (x, k) { return ids.indexOf(Object.keys(recs).sort()[k]) !== -1; }).map(function (x) { return x + 'ER  - \n'; }); }
            download('Social_Capital_Glossary_Bibliography_selection.' + ext, ext === 'bib' ? sel.join('\n') + '\n' : sel.join(''), 'text/plain;charset=utf-8');
          });
        }
      });
    });
  });
  run();
})();
