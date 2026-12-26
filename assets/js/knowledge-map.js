/* Interactive Knowledge Map: 46 concepts, 220 distinct recorded related-concept links.
   The links are untyped "see also" associations. The map draws them as undirected lines and implies no causality, correlation or hierarchy. */
(function () {
  'use strict';
  var root = document.getElementById('km-app');
  if (!root) return;
  var NS = 'http://www.w3.org/2000/svg';
  var COL = ['#1B5E8C', '#B3410B', '#1F7A5C', '#A23B72', '#8A6D00', '#6D4C9F', '#4B5563'];
  var PW = 290, GAP = 14, PAD = 16, ROWH = 44, HEAD = 52;
  var W = PAD * 2 + 4 * PW + 3 * GAP;
  var P1H = HEAD + 9 * ROWH + 8, P2H = HEAD + 4 * ROWH + 8, ROW2Y = PAD + P1H + 16;
  var H = ROW2Y + P2H + 122;
  var ST = { lang: GL.lang(), focus: GL.params.get('focus') || null, hidden: {}, zoom: 1, q: '' };
  var D, N, byid = {}, nodes = [], edges = [], adj = {}, svgEl, nodeEls = {}, edgeEls = [];
  var ZOOMS = [0.8, 1, 1.25, 1.5, 2, 2.5, 3];

  function sv(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag), k;
    if (attrs) for (k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function wrap(s, max) {
    if (s.length <= max) return [s];
    var words = s.split(' '), best = 1, mid = s.length / 2, pos = 0, bd = 1e9, i;
    for (i = 0; i < words.length - 1; i++) { pos += words[i].length + 1; if (Math.abs(pos - mid) < bd) { bd = Math.abs(pos - mid); best = i + 1; } }
    return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  function wrapMax(s, max) {
    var words = s.split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    return lines;
  }

  Promise.all([GL.fetchJSON(GL.dataBase + 'Structured_Data.json'), GL.fetchJSON(GL.dataBase + 'Related_Concepts_Network.json')]).then(function (r) {
    D = r[0]; N = r[1];
    D.concepts.forEach(function (c) { byid[c.id] = c; adj[c.id] = {}; });
    N.links.forEach(function (l) { adj[l.concept_a][l.concept_b] = l; adj[l.concept_b][l.concept_a] = l; });
    if (!byid[ST.focus]) ST.focus = null;
    var pp = GL.params.get('parts');
    if (pp) { var keep = pp.split(',').map(Number); for (var i = 1; i <= 7; i++) if (keep.indexOf(i) === -1) ST.hidden[i] = true; }
    init();
  }).catch(function () {
    root.textContent = '';
    root.appendChild(GL.el('p', { class: 'tl-status', role: 'alert', text: GL.t('load_error', ST.lang) }));
  });

  /* ---------- layout: parts as columns, concepts in glossary order ---------- */
  function layoutPos() {
    var pos = {}, perPart = {};
    D.concepts.forEach(function (c) { (perPart[c.part] = perPart[c.part] || []).push(c); });
    var panels = [];
    for (var p = 1; p <= 7; p++) {
      var col = p <= 4 ? p - 1 : p - 5, row = p <= 4 ? 0 : 1;
      var x = PAD + col * (PW + GAP), y = row ? ROW2Y : PAD, h = row ? P2H : P1H;
      panels.push({ part: p, x: x, y: y, w: PW, h: h });
      perPart[p].forEach(function (c, i) { pos[c.id] = { x: x + 84, y: y + HEAD + i * ROWH + ROWH / 2, panel: p, i: i }; });
    }
    return { pos: pos, panels: panels };
  }

  /* ---------- drawing ---------- */
  function build(lang, interactive) {
    var rtl = lang === 'ar', L = layoutPos(), pos = L.pos;
    function X(x) { return rtl ? W - x : x; }
    var svg = sv('svg', { xmlns: NS, viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: interactive ? 'group' : 'img', 'aria-label': interactive ? GL.t('map_title', lang) : null, 'font-family': "Inter, 'Segoe UI', Arial, 'Noto Naskh Arabic', sans-serif" });
    svg.appendChild(sv('title', null, [GL.t('map_title', lang) + ' · ' + GL.t('glossary_title', lang)]));
    svg.appendChild(sv('desc', null, [GL.t('map_counts', lang) + ' ' + GL.t('map_method', lang)]));
    svg.appendChild(sv('rect', { x: 0, y: 0, width: W, height: H, fill: '#fbfaf8' }));
    var gP = sv('g'), gE = sv('g', { fill: 'none' }), gN = sv('g'), gT = sv('g');
    svg.appendChild(gP); svg.appendChild(gE); svg.appendChild(gN); svg.appendChild(gT);
    // panels
    L.panels.forEach(function (pn) {
      var g = sv('g', { 'data-part': pn.part });
      g.appendChild(sv('rect', { x: rtl ? W - pn.x - pn.w : pn.x, y: pn.y, width: pn.w, height: pn.h, rx: 6, fill: '#ffffff', stroke: '#e7e5e0' }));
      g.appendChild(sv('rect', { x: rtl ? W - pn.x - pn.w : pn.x, y: pn.y, width: pn.w, height: 5, rx: 2, fill: COL[pn.part - 1] }));
      var nm = D.parts[pn.part - 1].name[lang], lines = wrapMax((lang === 'en' ? 'Part ' + D.parts[pn.part - 1].roman : GL.t('part', lang) + ' ' + pn.part) + ': ' + nm, 34);
      lines.slice(0, 2).forEach(function (ln, i) {
        var t = sv('text', { x: X(pn.x + 14), y: pn.y + 24 + i * 16, 'font-size': 13, 'font-weight': 600, fill: COL[pn.part - 1], 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [ln]);
        if (rtl) t.setAttribute('style', 'unicode-bidi:plaintext');
        g.appendChild(t);
      });
      gP.appendChild(g);
    });
    // legend slot (row 2, column 4)
    var lx = PAD + 3 * (PW + GAP), ly = ROW2Y;
    var lg = sv('g');
    lg.appendChild(sv('rect', { x: rtl ? W - lx - PW : lx, y: ly, width: PW, height: P2H, rx: 6, fill: '#ffffff', stroke: '#e7e5e0' }));
    var yy = ly + 24;
    lg.appendChild(sv('text', { x: X(lx + 14), y: yy, 'font-size': 13, 'font-weight': 600, fill: '#1c1c1c', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [GL.t('map_legend', lang)]));
    yy += 14;
    lg.appendChild(sv('circle', { cx: X(lx + 26), cy: yy + 12, r: 11, fill: '#4B5563', stroke: '#fff', 'stroke-width': 2 }));
    lg.appendChild(sv('text', { x: X(lx + 26), y: yy + 16.5, 'font-size': 12, 'font-weight': 700, fill: '#fff', 'text-anchor': 'middle' }, ['3']));
    [GL.t('map_legend_node', lang), GL.t('map_legend_size', lang)].join(' ');
    var l1 = wrapMax(GL.t('map_legend_node', lang) + ' ' + GL.t('map_legend_size', lang), 31);
    l1.forEach(function (s, i) { lg.appendChild(sv('text', { x: X(lx + 46), y: yy + 9 + i * 15, 'font-size': 11.5, fill: '#3a3a3a', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    yy += Math.max(30, l1.length * 15 + 8);
    lg.appendChild(sv('line', { x1: X(lx + 14), y1: yy + 10, x2: X(lx + 40), y2: yy + 10, stroke: '#7a8a84', 'stroke-width': 1.5 }));
    var l2 = wrapMax(GL.t('map_legend_link', lang), 31);
    l2.forEach(function (s, i) { lg.appendChild(sv('text', { x: X(lx + 46), y: yy + 14 + i * 15, 'font-size': 11.5, fill: '#3a3a3a', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    yy += l2.length * 15 + 22;
    wrapMax(GL.t('map_legend_note', lang), 36).forEach(function (s, i) { lg.appendChild(sv('text', { x: X(lx + 14), y: yy + i * 14, 'font-size': 11, fill: '#5c5c5c', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    gP.appendChild(lg);
    // edges
    var eEls = [];
    N.links.forEach(function (l) {
      var a = pos[l.concept_a], b = pos[l.concept_b], d;
      var ax = a.x, ay = a.y, bx = b.x, by = b.y;
      if (a.panel === b.panel) {
        var k = Math.min(64, 18 + 11 * Math.abs(a.i - b.i));
        d = 'M' + X(ax - 11) + ',' + ay + ' C' + X(ax - 11 - k) + ',' + ay + ' ' + X(bx - 11 - k) + ',' + by + ' ' + X(bx - 11) + ',' + by;
      } else if (Math.abs(ax - bx) < 60) {
        var kk = 70 + Math.abs(ay - by) * 0.08;
        d = 'M' + X(ax - 11) + ',' + ay + ' C' + X(ax - 11 - kk) + ',' + ay + ' ' + X(bx - 11 - kk) + ',' + by + ' ' + X(bx - 11) + ',' + by;
      } else {
        var sgn = bx > ax ? 1 : -1, dx = Math.abs(bx - ax) * 0.45;
        d = 'M' + X(ax + sgn * 11) + ',' + ay + ' C' + X(ax + sgn * (11 + dx)) + ',' + ay + ' ' + X(bx - sgn * (11 + dx)) + ',' + by + ' ' + X(bx - sgn * 11) + ',' + by;
      }
      var p = sv('path', { d: d, stroke: '#7a8a84', 'stroke-width': 1, opacity: 0.2 });
      if (interactive) { p.setAttribute('data-a', l.concept_a); p.setAttribute('data-b', l.concept_b); p.setAttribute('class', 'km-fade'); }
      gE.appendChild(p); eEls.push({ el: p, l: l });
    });
    // nodes
    var nEls = {};
    D.concepts.forEach(function (c) {
      var p = pos[c.id], cx = X(p.x), cy = p.y, part = c.part;
      var g = sv('g', interactive ? { class: 'km-node km-fade', 'data-id': c.id, tabindex: 0, role: 'button', 'aria-pressed': 'false' } : {});
      g.appendChild(sv('circle', { class: 'ring', cx: cx, cy: cy, r: 15, fill: 'none', stroke: 'none' }));
      g.appendChild(sv('circle', { cx: cx, cy: cy, r: 11, fill: COL[part - 1], stroke: '#ffffff', 'stroke-width': 2 }));
      g.appendChild(sv('text', { x: cx, y: cy + 4.2, 'font-size': 12, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'middle' }, [String(part)]));
      var lines = wrap(c.terms[lang], 27);
      var tx = rtl ? cx - 18 : cx + 18;
      var t = sv('text', { x: tx, y: cy + (lines.length > 1 ? -8 : 4.5), 'font-size': 13, fill: '#1c1c1c', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr', lang: lang, 'paint-order': 'stroke', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linejoin': 'round' });
      t.setAttribute('style', 'paint-order:stroke;' + (rtl ? 'unicode-bidi:plaintext;' : ''));
      lines.forEach(function (s, i) { t.appendChild(sv('tspan', { x: tx, dy: i ? 14 : 0 }, [s])); });
      g.appendChild(t);
      var idt = sv('text', { x: tx, y: cy + 20, 'font-size': 9.5, fill: '#6b6b6b', 'text-anchor': rtl ? 'end' : 'start', direction: 'ltr' }, [c.id]);
      g.appendChild(idt);
      gN.appendChild(g); nEls[c.id] = g;
    });
    // footer
    var fy = ROW2Y + P2H + 22;
    wrapMax(GL.t('map_counts', lang), 150).forEach(function (s, i) { gT.appendChild(sv('text', { x: X(PAD + 4), y: fy + i * 15, 'font-size': 11.5, fill: '#3a3a3a', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    fy += 18;
    var ml = wrapMax(GL.t('map_method', lang), 150);
    ml.forEach(function (s, i) { gT.appendChild(sv('text', { x: X(PAD + 4), y: fy + i * 15, 'font-size': 11.5, fill: '#3a3a3a', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    fy += ml.length * 15 + 6;
    wrapMax(GL.t('map_source', lang), 150).forEach(function (s, i) { gT.appendChild(sv('text', { x: X(PAD + 4), y: fy + i * 15, 'font-size': 11, fill: '#5c5c5c', 'text-anchor': 'start', direction: rtl ? 'rtl' : 'ltr' }, [s])); });
    fy += 16;
    gT.appendChild(sv('text', { x: X(PAD + 4), y: fy + 2, 'font-size': 11, fill: '#5c5c5c', 'text-anchor': rtl ? 'end' : 'start', direction: 'ltr' }, ['CC BY 4.0 · © Dr. Deena Saleh · deenasaleh.com/resources/knowledge-map/']));
    svg.__nodes = nEls; svg.__edges = eEls;
    return svg;
  }

  /* ---------- page ---------- */
  var els = {};
  function init() {
    root.textContent = '';
    els.bar = GL.el('div', { class: 'tl-langbar', role: 'group', 'aria-label': 'Language' });
    els.tools = GL.el('div', { class: 'km-tools' });
    els.parts = GL.el('fieldset', { class: 'km-parts' });
    els.focus = GL.el('div', { class: 'km-panel', 'aria-live': 'polite', style: 'position:static;max-height:none;margin:10px 0' });
    els.scroll = GL.el('div', { class: 'km-scroll', tabindex: 0, role: 'region', 'aria-label': 'Knowledge map' });
    els.list = GL.el('div', { class: 'km-list' });
    els.dl = GL.el('p', { class: 'tl-small' });
    [els.bar, els.tools, els.parts, els.focus, els.scroll, els.dl].forEach(function (e) { root.appendChild(e); });
    drawAll();
    wireScroll();
    var listHost = document.getElementById('km-list-host');
    if (listHost && window.innerWidth < 700) { Array.prototype.forEach.call(listHost.querySelectorAll('details'), function (d) { d.open = true; }); }
  }
  function drawAll() {
    var L = ST.lang;
    root.setAttribute('lang', L); root.setAttribute('dir', GL.dir(L));
    GL.langBar(els.bar, L, function (lg) { ST.lang = lg; GL.setParams({ lang: lg === 'en' ? '' : lg }); drawAll(); });
    buildTools(); buildParts();
    els.scroll.setAttribute('aria-label', GL.t('map_title', L));
    var sx = els.scroll.scrollLeft, sy = els.scroll.scrollTop;
    els.scroll.textContent = '';
    svgEl = build(L, true);
    els.scroll.appendChild(svgEl);
    nodeEls = svgEl.__nodes; edgeEls = svgEl.__edges;
    D.concepts.forEach(function (c) {
      var g = nodeEls[c.id];
      g.setAttribute('aria-label', c.terms[L] + ', ' + c.id + ', ' + GL.t('part', L) + ' ' + c.part + ', ' + Object.keys(adj[c.id]).length + ' ' + GL.t('map_links_count', L));
      g.addEventListener('click', function (ev) { ev.stopPropagation(); setFocus(c.id === ST.focus ? null : c.id); });
      g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setFocus(c.id === ST.focus ? null : c.id); } });
      g.addEventListener('mouseenter', function () { if (!ST.focus) paint(c.id); });
      g.addEventListener('mouseleave', function () { if (!ST.focus) paint(null); });
    });
    applyZoom(); els.scroll.scrollLeft = sx; els.scroll.scrollTop = sy;
    paint(ST.focus); drawFocus(); buildDownloads();
  }
  function buildTools() {
    var L = ST.lang;
    els.tools.textContent = '';
    var inp = GL.el('input', { type: 'search', id: 'km-q', autocomplete: 'off', placeholder: '', value: ST.q });
    var res = GL.el('ul', { class: 'km-results', id: 'km-res' });
    inp.addEventListener('input', function () {
      ST.q = inp.value; res.textContent = '';
      var q = GL.norm(inp.value); if (!q) return;
      var hits = D.concepts.filter(function (c) {
        return GL.norm(c.id + ' ' + c.terms.en + ' ' + c.terms.ar + ' ' + c.terms.tr + ' ' + ['en', 'ar', 'tr'].map(function (x) { return c.alternative_terms[x].join(' '); }).join(' ')).indexOf(q) !== -1;
      }).slice(0, 8);
      if (!hits.length) res.appendChild(GL.el('li', null, [GL.el('span', { class: 'tl-small', text: GL.t('no_match', L) })]));
      hits.forEach(function (c) {
        var li = GL.el('li'), b = GL.el('button', { type: 'button', text: c.id + ' · ' + c.terms[L] });
        b.addEventListener('click', function () { setFocus(c.id, true); res.textContent = ''; inp.value = ''; ST.q = ''; });
        li.appendChild(b); res.appendChild(li);
      });
    });
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var f = res.querySelector('button'); if (f) f.click(); } });
    els.tools.appendChild(GL.el('div', { class: 'tl-field' }, [GL.el('label', { for: 'km-q', text: GL.t('map_search', L) }), inp, res]));
    var zi = GL.el('button', { type: 'button', class: 'tl-btn', text: '+', 'aria-label': GL.t('map_zoom_in', L), title: GL.t('map_zoom_in', L) });
    var zo = GL.el('button', { type: 'button', class: 'tl-btn', text: '−', 'aria-label': GL.t('map_zoom_out', L), title: GL.t('map_zoom_out', L) });
    var zr = GL.el('button', { type: 'button', class: 'tl-btn', text: GL.t('map_zoom_reset', L) });
    var cl = GL.el('button', { type: 'button', class: 'tl-btn', text: GL.t('map_clear', L) });
    zi.addEventListener('click', function () { zoomBy(1); }); zo.addEventListener('click', function () { zoomBy(-1); });
    zr.addEventListener('click', function () { ST.zoom = 1; applyZoom(); els.scroll.scrollLeft = 0; els.scroll.scrollTop = 0; });
    cl.addEventListener('click', function () { setFocus(null); });
    els.tools.appendChild(GL.el('div', { class: 'tl-row', style: 'margin:0' }, [zo, zi, zr, cl]));
  }
  function buildParts() {
    var L = ST.lang;
    els.parts.textContent = '';
    els.parts.appendChild(GL.el('legend', { text: GL.t('map_filter', L) }));
    var box = GL.el('div', { class: 'tl-checks' });
    D.parts.forEach(function (p) {
      var cb = GL.el('input', { type: 'checkbox', id: 'km-p' + p.part }); cb.checked = !ST.hidden[p.part];
      cb.addEventListener('change', function () {
        if (cb.checked) delete ST.hidden[p.part]; else ST.hidden[p.part] = true;
        if (ST.focus && ST.hidden[byid[ST.focus].part]) ST.focus = null;
        syncUrl(); paint(ST.focus); drawFocus();
      });
      var sw = GL.el('span', { class: 'km-swatch', style: 'background:' + COL[p.part - 1], 'aria-hidden': 'true' });
      box.appendChild(GL.el('label', { for: 'km-p' + p.part }, [cb, sw, p.part + ' · ' + p.name[L]]));
    });
    var all = GL.el('button', { type: 'button', class: 'tl-btn', text: GL.t('map_show_all', L) });
    all.addEventListener('click', function () { ST.hidden = {}; buildParts(); syncUrl(); paint(ST.focus); });
    els.parts.appendChild(box); els.parts.appendChild(all);
  }
  function syncUrl() {
    var keep = [1, 2, 3, 4, 5, 6, 7].filter(function (p) { return !ST.hidden[p]; });
    GL.setParams({ focus: ST.focus, parts: keep.length === 7 ? '' : keep.join(','), lang: ST.lang === 'en' ? '' : ST.lang });
  }
  function setFocus(id, center) {
    if (id && ST.hidden[byid[id].part]) { delete ST.hidden[byid[id].part]; buildParts(); }
    ST.focus = id; syncUrl(); paint(id); drawFocus();
    if (id && center) centerOn(id);
    if (id && nodeEls[id] && !center) { /* keep keyboard focus on the node */ }
  }
  function centerOn(id) {
    var c = nodeEls[id].querySelector('circle:nth-child(2)'); if (!c) return;
    var scale = svgEl.getBoundingClientRect().width / W;
    var x = parseFloat(c.getAttribute('cx')) * scale, y = parseFloat(c.getAttribute('cy')) * scale;
    els.scroll.scrollTo({ left: Math.max(0, x - els.scroll.clientWidth / 2), top: Math.max(0, y - els.scroll.clientHeight / 2), behavior: GL.reducedMotion() ? 'auto' : 'smooth' });
  }
  function paint(id) {
    var nb = id ? adj[id] : null;
    D.concepts.forEach(function (c) {
      var g = nodeEls[c.id], vis = !ST.hidden[c.part];
      g.style.display = vis ? '' : 'none';
      g.setAttribute('aria-pressed', c.id === ST.focus ? 'true' : 'false');
      var on = !id || c.id === id || (nb && nb[c.id]);
      g.setAttribute('opacity', on ? 1 : 0.28);
      var ring = g.querySelector('circle.ring');
      ring.setAttribute('stroke', c.id === id ? '#111111' : 'none'); ring.setAttribute('stroke-width', 3);
    });
    edgeEls.forEach(function (o) {
      var a = byid[o.l.concept_a], b = byid[o.l.concept_b];
      var vis = !ST.hidden[a.part] && !ST.hidden[b.part];
      o.el.style.display = vis ? '' : 'none';
      var hi = id && (o.l.concept_a === id || o.l.concept_b === id);
      o.el.setAttribute('stroke', hi ? '#0b4d3d' : '#7a8a84');
      o.el.setAttribute('stroke-width', hi ? 2.4 : 1);
      o.el.setAttribute('opacity', id ? (hi ? 0.95 : 0.04) : 0.2);
    });
    // draw highlighted edges above the others
    if (id) edgeEls.forEach(function (o) { if (o.l.concept_a === id || o.l.concept_b === id) o.el.parentNode.appendChild(o.el); });
  }
  function drawFocus() {
    var L = ST.lang, f = els.focus;
    f.textContent = '';
    if (!ST.focus) { f.appendChild(GL.el('p', { class: 'tl-small', style: 'margin:0', text: GL.t('map_select_hint', L) })); return; }
    var c = byid[ST.focus], nb = Object.keys(adj[c.id]).sort();
    f.appendChild(GL.el('p', { class: 'gl-kicker', style: 'margin:0 0 4px' }, [GL.el('span', { class: 'gl-tag', text: c.id }), ' ' + GL.t('part', L) + ' ' + c.part + ': ' + D.parts[c.part - 1].name[L]]));
    f.appendChild(GL.el('h2', { text: c.terms[L] }));
    var terms = GL.el('p', { class: 'terms tl-small' });
    ['en', 'ar', 'tr'].filter(function (x) { return x !== L; }).forEach(function (x) { terms.appendChild(GL.el('span', { lang: x, dir: GL.dir(x), text: c.terms[x], style: 'margin-inline-end:16px' })); });
    f.appendChild(terms);
    f.appendChild(GL.el('p', { style: 'margin:0 0 6px' }, [GL.el('a', { href: GL.base + 'resources/glossary/' + c.slug + '/index.html#lang-' + L, text: GL.t('open_entry', L) })]));
    f.appendChild(GL.el('p', { class: 'tl-small', style: 'margin:8px 0 2px', text: GL.t('map_linked', L) + ': ' + nb.length }));
    var ul = GL.el('ul', { style: 'display:flex;flex-wrap:wrap;gap:4px 18px' });
    nb.forEach(function (id2) {
      var l = adj[c.id][id2], o = byid[id2];
      var li = GL.el('li', { style: 'border:0;padding:2px 0' });
      var b = GL.el('button', { type: 'button', text: o.terms[L] }); b.addEventListener('click', function () { setFocus(id2, true); });
      li.appendChild(b); li.appendChild(GL.el('span', { class: 'tl-small', text: ' ' + o.id + ' · ' + (l.reciprocal ? GL.t('map_both', L) : GL.t('map_one', L)) }));
      ul.appendChild(li);
    });
    f.appendChild(ul);
  }
  function buildDownloads() {
    var L = ST.lang; els.dl.textContent = '';
    var a = GL.el('a', { href: 'knowledge-map-' + L + '.svg', download: true, text: GL.t('map_download', L) + ' (SVG)' });
    var b = GL.el('a', { href: 'knowledge-map-' + L + '.png', download: true, text: 'PNG' });
    els.dl.appendChild(a); els.dl.appendChild(document.createTextNode(' · ')); els.dl.appendChild(b);
  }
  /* ---------- zoom and pan ---------- */
  function baseWidth() { return Math.max(els.scroll.clientWidth, 1000); }
  function applyZoom() { svgEl.style.width = Math.round(baseWidth() * ST.zoom) + 'px'; svgEl.style.height = 'auto'; }
  function zoomBy(d) {
    var i = ZOOMS.indexOf(ST.zoom); if (i < 0) i = 1;
    i = Math.min(ZOOMS.length - 1, Math.max(0, i + d)); ST.zoom = ZOOMS[i];
    var cxr = (els.scroll.scrollLeft + els.scroll.clientWidth / 2) / els.scroll.scrollWidth, cyr = (els.scroll.scrollTop + els.scroll.clientHeight / 2) / els.scroll.scrollHeight;
    applyZoom();
    els.scroll.scrollLeft = cxr * els.scroll.scrollWidth - els.scroll.clientWidth / 2; els.scroll.scrollTop = cyr * els.scroll.scrollHeight - els.scroll.clientHeight / 2;
  }
  function wireScroll() {
    var s = els.scroll, down = false, sx, sy, ox, oy, moved = false;
    s.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0 || e.target.closest('.km-node')) return;
      down = true; moved = false; sx = e.clientX; sy = e.clientY; ox = s.scrollLeft; oy = s.scrollTop;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; s.classList.add('drag'); }
      s.scrollLeft = ox - dx; s.scrollTop = oy - dy;
    });
    window.addEventListener('pointerup', function () { down = false; s.classList.remove('drag'); });
    s.addEventListener('click', function (e) { if (!moved && !e.target.closest('.km-node') && ST.focus) setFocus(null); moved = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ST.focus) { setFocus(null); } });
    window.addEventListener('resize', function () { if (svgEl) applyZoom(); });
  }
  /* static copy for download, used by the build script */
  window.GL_MAP_EXPORT = function (lang) {
    var s = build(lang, false); var x = new XMLSerializer().serializeToString(s);
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + x + '\n';
  };
})();
