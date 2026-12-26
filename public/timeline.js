/* The year on HOME and the long yield chart on /economics/: drag it, or press play.
   Also the ticker's pause button. Numbers come from data-timeline, written at build
   time from the feeds. */
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var END = 97; /* the share of each plot the data uses, X in src/lib/bands.ts */

  /* show(i) writes the readings for one point. Dots glide between points while the year plays. */
  function wire(root, count, show, dots, seconds) {
    var input = root.querySelector('.scrub');
    var button = root.querySelector('[data-play]');
    var lines = root.querySelectorAll('.plot-line');
    var at = count - 1;
    var frame = 0;

    function place(p) {
      var x = ((p / (count - 1)) * END).toFixed(2) + '%';
      var i = Math.min(Math.floor(p), count - 2);
      lines.forEach(function (el) { el.style.transform = 'translateX(' + x + ')'; });
      dots.forEach(function (d) {
        d.el.style.left = x;
        d.el.style.top = (d.pct[i] + (d.pct[i + 1] - d.pct[i]) * (p - i)).toFixed(2) + '%';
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
    function label(playing) {
      button.classList.toggle('is-playing', playing);
      button.querySelector('span').textContent = playing ? 'Pause' : button.dataset.play;
    }
    function stop() {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
      place(at);
      label(false);
    }
    function play() {
      var from = at >= count - 1 ? 0 : at;
      var t0 = 0;
      function step(t) {
        t0 = t0 || t;
        var p = from + ((t - t0) / (seconds * 1000)) * (count - 1);
        if (p >= count - 1) {
          frame = 0;
          set(count - 1);
          label(false);
          return;
        }
        read(Math.floor(p));
        place(p);
        frame = requestAnimationFrame(step);
      }
      set(from);
      label(true);
      frame = requestAnimationFrame(step);
    }

    input.addEventListener('input', function () {
      var v = Number(input.value);
      stop();
      set(v);
    });
    button.addEventListener('click', function () { if (frame) stop(); else play(); });
    button.hidden = false;

    root.querySelectorAll('.plot-scrub').forEach(function (plot) {
      var start = null;
      function move(e) {
        var box = plot.getBoundingClientRect();
        set(Math.round(((e.clientX - box.left) / (box.width * (END / 100))) * (count - 1)));
      }
      /* A finger scrolling the page passes over the plots, so touch needs a sideways drag first. */
      plot.addEventListener('pointerdown', function (e) {
        start = e.clientX;
        if (e.pointerType === 'mouse') { stop(); move(e); }
      });
      plot.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') {
          if (!frame) move(e);
        } else if (start !== null && Math.abs(e.clientX - start) > 8) {
          stop();
          move(e);
        }
      });
      ['pointerup', 'pointercancel'].forEach(function (name) {
        plot.addEventListener(name, function () { start = null; });
      });
    });
    root.classList.add('has-scrub');
    input.closest('.band-scrub, .long-scrub').classList.add('is-live');
    return play;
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
      }, [{ el: root.querySelector('.plot-dot'), pct: d.pct }], 9);
      return;
    }

    var play = wire(root, d.weeks.length, function (i, input) {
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
    }, [
      { el: root.querySelector('.band-economics .plot-dot'), pct: d.tenPct },
      { el: root.querySelector('.band-risk .plot-dot'), pct: d.chipPct },
    ], 7);

    /* The year plays once, when half of it is on screen. Never for people who ask for less motion. */
    if (still.matches || !('IntersectionObserver' in window)) return;
    var touched = false;
    ['pointerdown', 'keydown'].forEach(function (name) {
      root.addEventListener(name, function () { touched = true; }, { once: true });
    });
    var seen = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      setTimeout(function () { if (!touched) play(); }, 600);
    }, { threshold: 0.5 });
    seen.observe(root);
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
