/* Visual Library: switches the displayed language version of a figure. Without JavaScript the trilingual version is shown and every file is linked. */
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('.vl-card'), function (card) {
    var img = card.querySelector('img.vl-main'), bar = card.querySelector('.vl-versions');
    if (!img || !bar) return;
    bar.hidden = false;
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        img.src = b.getAttribute('data-src'); img.alt = b.getAttribute('data-alt');
        Array.prototype.forEach.call(bar.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
    });
  });
})();
