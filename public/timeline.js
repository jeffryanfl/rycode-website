/* The draggable year on HOME, and the long yield chart on /economics/.
   Numbers come from data-timeline, written at build time from the feeds. */
(function () {
  function wire(root, count, show) {
    var input = root.querySelector('.scrub');
    if (!input) return;
    var at = count - 1;
    function set(i) {
      i = Math.max(0, Math.min(count - 1, i));
      if (i === at) return;
      at = i;
      input.value = String(i);
      show(i, input);
    }
    input.addEventListener('input', function () { set(Number(input.value)); });
    root.querySelectorAll('.plot-scrub').forEach(function (plot) {
      function move(e) {
        var box = plot.getBoundingClientRect();
        set(Math.round(((e.clientX - box.left) / (box.width * 0.97)) * (count - 1)));
      }
      plot.addEventListener('pointermove', move);
      plot.addEventListener('pointerdown', move);
    });
    root.classList.add('has-scrub');
    input.closest('.band-scrub, .long-scrub').classList.add('is-live');
  }

  function drop(n) { return (n < 0.05 ? '' : '\u2212') + n.toFixed(1) + '%'; }
  function place(root, i, count) {
    var left = ((i / (count - 1)) * 97).toFixed(2) + '%';
    root.querySelectorAll('.plot-line, .plot-dot').forEach(function (el) { el.style.left = left; });
  }

  document.querySelectorAll('[data-timeline]').forEach(function (root) {
    var d = JSON.parse(root.dataset.timeline);
    var put = function (name, text) { root.querySelector('[data-put="' + name + '"]').textContent = text; };

    if (d.kind === 'long') {
      wire(root, d.values.length, function (i, input) {
        place(root, i, d.values.length);
        root.querySelector('.plot-dot').style.top = d.pct[i] + '%';
        var text = d.labels[i] + ', ' + d.values[i].toFixed(2) + '%';
        put('when', text);
        input.setAttribute('aria-valuetext', text);
      });
      return;
    }

    wire(root, d.weeks.length, function (i, input) {
      place(root, i, d.weeks.length);
      root.querySelector('.band-economics .plot-dot').style.top = d.tenPct[i] + '%';
      root.querySelector('.band-risk .plot-dot').style.top = d.chipPct[i] + '%';
      put('week', d.weeks[i]);
      input.setAttribute('aria-valuetext', d.weeks[i]);
      put('ten', d.ten[i].toFixed(2) + '%');
      put('ten-state', d.ten[i] > d.line ? 'above' : d.ten[i] < d.line ? 'below' : 'at');
      var m = d.month[i];
      var b = m < 0 ? d.buildBefore || d.build[0] : d.build[m];
      put('build', '$' + (b.value / 1000).toFixed(1) + 'B');
      put('build-month', b.label);
      root.querySelectorAll('.band-bar').forEach(function (el, k) { el.classList.toggle('is-on', k === m); });
      var c = -d.chips[i];
      var s = -d.spx[i];
      put('chips', drop(c));
      put('chip-state', c >= d.bear ? 'in a bear market' : c >= d.correction ? 'in a correction' : c < 0.05 ? 'at their 52-week peak' : 'below their 52-week peak');
      put('spx', s < 0.05 ? 'at its 52-week peak' : s.toFixed(1) + '% below its 52-week peak');
    });
  });
})();
