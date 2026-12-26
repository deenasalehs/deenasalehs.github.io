/* Concept Comparison Tool. Shows the approved glossary text for two concepts side by side. It adds no text of its own. */
(function () {
  'use strict';
  var root = document.getElementById('cmp-app');
  if (!root) return;
  var SECTIONS = ['definition', 'conceptual_note', 'mena_note', 'measurement', 'measurement_limitations', 'references'];
  var SUGGESTED = [['SCG-002', 'SCG-003'], ['SCG-003', 'SCG-006'], ['SCG-004', 'SCG-010'], ['SCG-005', 'SCG-011'], ['SCG-001', 'SCG-030'], ['SCG-041', 'SCG-043']];
  var S = { lang: GL.lang(), a: GL.params.get('a') || '', b: GL.params.get('b') || '', shown: {} };
  SECTIONS.forEach(function (s) { S.shown[s] = true; });
  var sp = GL.params.get('s');
  if (sp) { SECTIONS.forEach(function (s) { S.shown[s] = sp.split(',').indexOf(s) !== -1; }); }
  var D = null, BIB = null, byid = {}, bibid = {}, parts = [];

  Promise.all([GL.fetchJSON(GL.dataBase + 'Structured_Data.json'), GL.fetchJSON(GL.dataBase + 'Bibliography.json')]).then(function (r) {
    D = r[0]; BIB = r[1].references;
    D.concepts.forEach(function (c) { byid[c.id] = c; });
    BIB.forEach(function (b) { bibid[b.id] = b; });
    parts = D.parts;
    if (!byid[S.a]) S.a = '';
    if (!byid[S.b]) S.b = '';
    build();
  }).catch(function () {
    root.textContent = '';
    root.appendChild(GL.el('p', { class: 'tl-status', role: 'alert', text: GL.t('load_error', S.lang) }));
  });

  var els = {};
  function name(c) { return c.terms[S.lang]; }
  function build() {
    root.textContent = '';
    els.bar = GL.el('div', { class: 'tl-langbar', role: 'group', 'aria-label': 'Language' });
    els.sel = GL.el('div', { class: 'tl-row' });
    els.sug = GL.el('div');
    els.secs = GL.el('fieldset', { class: 'km-parts' });
    els.out = GL.el('div', { 'aria-live': 'polite' });
    els.status = GL.el('p', { class: 'tl-status', role: 'status' });
    root.appendChild(els.bar); root.appendChild(els.sel); root.appendChild(els.sug); root.appendChild(els.secs); root.appendChild(els.status); root.appendChild(els.out);
    render();
  }
  function selectEl(id, label, value, onch) {
    var sel = GL.el('select', { id: id });
    sel.appendChild(GL.el('option', { value: '', text: GL.t('cmp_choose', S.lang) }));
    parts.forEach(function (p) {
      var g = GL.el('optgroup', { label: ((S.lang === 'en' ? 'Part ' + p.roman + ': ' : (GL.t('part', S.lang) + ' ' + p.part + ': ')) + p.name[S.lang]) });
      D.concepts.filter(function (c) { return c.part === p.part; }).forEach(function (c) {
        var o = GL.el('option', { value: c.id, text: c.id + ' · ' + name(c) });
        if (c.id === value) o.selected = true;
        g.appendChild(o);
      });
      sel.appendChild(g);
    });
    sel.addEventListener('change', function () { onch(sel.value); });
    return GL.el('label', { class: 'tl-field', for: id }, [label, sel]);
  }
  function render() {
    var L = S.lang;
    root.setAttribute('dir', GL.dir(L)); root.setAttribute('lang', L);
    GL.langBar(els.bar, L, function (lg) { S.lang = lg; sync(); render(); });
    els.sel.textContent = '';
    els.sel.appendChild(selectEl('cmp-a', GL.t('cmp_first', L), S.a, function (v) { S.a = v; sync(); render(); focusId('cmp-a'); }));
    els.sel.appendChild(selectEl('cmp-b', GL.t('cmp_second', L), S.b, function (v) { S.b = v; sync(); render(); focusId('cmp-b'); }));
    var sw = GL.el('button', { type: 'button', class: 'tl-btn', text: '⇄', 'aria-label': GL.t('cmp_swap', L), title: GL.t('cmp_swap', L) });
    sw.addEventListener('click', function () { var t = S.a; S.a = S.b; S.b = t; sync(); render(); });
    var sh = GL.el('button', { type: 'button', class: 'tl-btn', text: GL.t('cmp_share', L) });
    sh.addEventListener('click', function () { GL.copy(location.href, sh, L); });
    els.sel.appendChild(sw); els.sel.appendChild(sh);
    // suggested
    els.sug.textContent = '';
    els.sug.appendChild(GL.el('p', { class: 'tl-small', text: GL.t('cmp_suggested', L) }));
    var ul = GL.el('ul', { class: 'tl-chips' });
    SUGGESTED.forEach(function (p) {
      var li = GL.el('li'), b = GL.el('button', { type: 'button', text: name(byid[p[0]]) + ' / ' + name(byid[p[1]]) });
      b.addEventListener('click', function () { S.a = p[0]; S.b = p[1]; sync(); render(); els.out.scrollIntoView && els.out.scrollIntoView({ behavior: GL.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); });
      li.appendChild(b); ul.appendChild(li);
    });
    els.sug.appendChild(ul);
    // sections
    els.secs.textContent = '';
    els.secs.appendChild(GL.el('legend', { text: GL.t('cmp_sections', L) }));
    var ch = GL.el('div', { class: 'tl-checks' });
    SECTIONS.forEach(function (s) {
      var cb = GL.el('input', { type: 'checkbox', id: 'cmp-s-' + s });
      cb.checked = S.shown[s];
      cb.addEventListener('change', function () { S.shown[s] = cb.checked; sync(); renderOut(); });
      ch.appendChild(GL.el('label', { for: 'cmp-s-' + s }, [cb, GL.t(s, L)]));
    });
    els.secs.appendChild(ch);
    renderOut();
  }
  function focusId(id) { var e = document.getElementById(id); if (e) e.focus(); }
  function sync() {
    var all = SECTIONS.every(function (s) { return S.shown[s]; });
    GL.setParams({ a: S.a, b: S.b, lang: S.lang === 'en' ? '' : S.lang, s: all ? '' : SECTIONS.filter(function (s) { return S.shown[s]; }).join(',') });
  }
  function blocksTo(parent, blocks) {
    blocks.forEach(function (bl) {
      if (bl.heading) parent.appendChild(GL.el('h4', { text: bl.heading }));
      bl.paragraphs.forEach(function (p) { parent.appendChild(GL.el('p', { text: p })); });
    });
  }
  function refList(c) {
    var ol = GL.el('ol');
    c.references.forEach(function (id) {
      var li = GL.el('li'); li.appendChild(GL.linkify(bibid[id].reference)); ol.appendChild(li);
    });
    return ol;
  }
  function renderOut() {
    var L = S.lang, out = els.out;
    out.textContent = ''; els.status.textContent = '';
    if (!S.a || !S.b) { els.status.textContent = GL.t('cmp_pick_prompt', L); return; }
    if (S.a === S.b) { els.status.textContent = GL.t('cmp_same', L); return; }
    var A = byid[S.a], B = byid[S.b], cs = [A, B];
    var head = GL.el('div', { class: 'cmp-head' });
    cs.forEach(function (c) {
      var p = parts[c.part - 1];
      head.appendChild(GL.el('div', null, [
        GL.el('p', { class: 'gl-kicker' }, [GL.el('span', { class: 'gl-tag', text: c.id }), ' ' + GL.t('part', L) + ' ' + c.part + ': ' + p.name[L]]),
        GL.el('h2', { text: name(c) }),
        GL.el('p', { class: 'tl-small' }, [GL.el('a', { href: GL.base + 'resources/glossary/' + c.slug + '/index.html#lang-' + L, text: GL.t('open_entry', L) })])
      ]));
    });
    out.appendChild(head);
    SECTIONS.forEach(function (s) {
      if (!S.shown[s]) return;
      var sec = GL.el('section', { class: 'cmp-sec' });
      sec.appendChild(GL.el('h3', { text: GL.t(s, L) }));
      var row = GL.el('div', { class: 'cmp-row' });
      cs.forEach(function (c) {
        var cell = GL.el('div', { class: 'cmp-cell' });
        cell.appendChild(GL.el('p', { class: 'who', text: c.id + ' · ' + name(c) }));
        if (s === 'references') cell.appendChild(refList(c)); else blocksTo(cell, c.sections[s][L]);
        row.appendChild(cell);
      });
      sec.appendChild(row); out.appendChild(sec);
    });
    // recorded links
    var ab = A.related_concepts.indexOf(B.id) !== -1, ba = B.related_concepts.indexOf(A.id) !== -1;
    var msg = ab && ba ? GL.t('cmp_link_both', L) : (ab ? GL.t('cmp_link_a', L).replace(/\{a\}/g, A.id).replace(/\{b\}/g, B.id) : (ba ? GL.t('cmp_link_a', L).replace(/\{a\}/g, B.id).replace(/\{b\}/g, A.id) : GL.t('cmp_link_none', L)));
    out.appendChild(GL.el('div', { class: 'cmp-links' }, [GL.el('strong', { text: GL.t('cmp_links', L) + ': ' }), msg]));
    // citations
    var cite = GL.el('section', { class: 'cmp-sec cmp-cite' });
    cite.appendChild(GL.el('h3', { text: GL.t('cmp_cite', L) }));
    var row2 = GL.el('div', { class: 'cmp-row' });
    cs.forEach(function (c) {
      var cell = GL.el('div', { class: 'cmp-cell', lang: 'en', dir: 'ltr' });
      cell.appendChild(GL.el('p', { text: c.citation_apa }));
      var b = GL.el('button', { type: 'button', class: 'tl-btn', text: GL.t('copy', L) });
      b.addEventListener('click', function () { GL.copy(c.citation_apa, b, L); });
      cell.appendChild(b);
      cell.appendChild(document.createTextNode(' '));
      cell.appendChild(GL.el('a', { class: 'tl-btn', href: GL.base + 'resources/glossary/citations/' + c.id + '.bib', download: true, text: 'BibTeX' }));
      cell.appendChild(document.createTextNode(' '));
      cell.appendChild(GL.el('a', { class: 'tl-btn', href: GL.base + 'resources/glossary/citations/' + c.id + '.ris', download: true, text: 'RIS' }));
      row2.appendChild(cell);
    });
    cite.appendChild(row2); out.appendChild(cite);
  }
})();
