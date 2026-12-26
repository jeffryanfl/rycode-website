/* The year on HOME and the long yield chart on /economics/: drag it by hand.
   Also the ticker's pause button. Numbers come from data-timeline, written at build
   time from the feeds. */
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var END = 97; /* the share of each plot the data uses, X in src/lib/bands.ts */

  /* show(i) writes the readings for one point. Nothing here moves on its own. */
  function wire(root, count, show, dots) {
    var input = root.querySelector('.scrub');
    var lines = root.querySelectorAll('.plot-line');
    var at = count - 1;

    function place(p) {
      var x = ((p / (count - 1)) * END).toFixed(2) + '%';
      lines.forEach(function (el) { el.style.transform = 'translateX(' + x + ')'; });
      dots.forEach(function (d) {
        d.el.style.left = x;
        d.el.style.top = d.pct[p].toFixed(2) + '%';
      });
    }
    function read(i) {
      if (i === at) return;
      at = i;
      input.value = String(i);
      show(i, input);
    }
    function set(i) {
      i = Math.max(0, Math.min(count - 1, i));
      read(i);
      place(i);
    }
    input.addEventListener('input', function () {
      set(Number(input.value));
    });

    root.querySelectorAll('.plot-scrub').forEach(function (plot) {
      var start = null;
      function move(e) {
        var box = plot.getBoundingClientRect();
        set(Math.round(((e.clientX - box.left) / (box.width * (END / 100))) * (count - 1)));
      }
      /* A finger scrolling the page passes over the plots, so touch needs a sideways drag first. */
      plot.addEventListener('pointerdown', function (e) {
        start = e.clientX;
        if (e.pointerType === 'mouse') move(e);
      });
      plot.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') {
          move(e);
        } else if (start !== null && Math.abs(e.clientX - start) > 8) {
          move(e);
        }
      });
      ['pointerup', 'pointercancel'].forEach(function (name) {
        plot.addEventListener(name, function () { start = null; });
      });
    });
    root.classList.add('has-scrub');
    input.closest('.band-scrub, .long-scrub').classList.add('is-live');
  }

  function drop(n) { return (n < 0.05 ? '' : '\u2212') + n.toFixed(1) + '%'; }

  document.querySelectorAll('[data-timeline]').forEach(function (root) {
    var d = JSON.parse(root.dataset.timeline);
    var put = function (name, text) { root.querySelector('[data-put="' + name + '"]').textContent = text; };

    if (d.kind === 'long') {
      wire(root, d.values.length, function (i, input) {
        var text = d.labels[i] + ', ' + d.values[i].toFixed(2) + '%';
        put('when', text);
        input.setAttribute('aria-valuetext', text);
      }, [{ el: root.querySelector('.plot-dot'), pct: d.pct }]);
      return;
    }

    wire(root, d.weeks.length, function (i, input) {
      put('week', d.weeks[i]);
      input.setAttribute('aria-valuetext', d.weeks[i]);
      put('ten', d.ten[i].toFixed(2) + '%');
      var m = d.month[i];
      var b = m < 0 ? d.buildBefore || d.build[0] : d.build[m];
      put('build', '$' + (b.value / 1000).toFixed(1) + 'B');
      put('build-month', b.label);
      root.querySelectorAll('.band-bar').forEach(function (el, k) { el.classList.toggle('is-on', k === m); });
      var c = -d.chips[i];
      var s = -d.spx[i];
      put('chips', drop(c));
      put('spx', drop(s));
    }, [
      { el: root.querySelector('.band-economics .plot-dot'), pct: d.tenPct },
      { el: root.querySelector('.band-risk .plot-dot'), pct: d.chipPct },
    ]);
  });

  document.querySelectorAll('[data-ticker]').forEach(function (bar) {
    var button = bar.querySelector('button');
    button.hidden = still.matches;
    button.addEventListener('click', function () {
      var paused = bar.classList.toggle('is-paused');
      button.classList.toggle('is-playing', !paused);
      button.setAttribute('aria-label', paused ? 'Start the ticker' : 'Pause the ticker');
    });
  });
})();
