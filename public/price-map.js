/* Pointing at a model on the /ai/ chart fills the bar under it. The dots are plain links. */
(function () {
  var map = document.querySelector('[data-price-map]');
  var pick = document.querySelector('[data-price-pick]');
  if (!map || !pick) return;
  function show(e) {
    var dot = e.target.closest('.map-dot');
    if (!dot || dot.classList.contains('is-on')) return;
    map.querySelectorAll('.is-on').forEach(function (d) { d.classList.remove('is-on'); });
    dot.classList.add('is-on');
    pick.querySelector('strong').textContent = dot.querySelector('span').textContent;
    ['score', 'price', 'released'].forEach(function (k) { pick.querySelector('[data-pick="' + k + '"]').textContent = dot.dataset[k]; });
  }
  map.addEventListener('pointerover', show);
  map.addEventListener('focusin', show);
})();
