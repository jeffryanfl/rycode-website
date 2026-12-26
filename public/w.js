(async function () {
  var q = new URLSearchParams(location.search), f = document.getElementById('f'), o = document.getElementById('o');
  async function frame(path, w, h) {
    var html = await (await fetch(path)).text();
    html = html.replace('</head>', '<style>html{scrollbar-width:none}</style></head>');
    var i = document.createElement('iframe'); i.style.cssText = 'border:0;flex:none;background:#fff;width:' + w + 'px;height:' + h + 'px';
    var done = new Promise(function (r) { i.onload = r; }); i.srcdoc = html; f.appendChild(i); await done; await i.contentDocument.fonts.ready; return i;
  }
  function name(e) { return e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ').slice(0, 2).join('.'); }
  function check(i, w) {
    var d = i.contentDocument, v = i.contentWindow, out = [], sc = [];
    d.querySelectorAll('body *').forEach(function (e) {
      var cs = v.getComputedStyle(e);
      if (/auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) sc.push(name(e) + ' ' + e.scrollWidth + '>' + e.clientWidth);
      var r = e.getBoundingClientRect(); if (!r.width || cs.position === 'fixed' || (r.right <= w + 1 && r.left >= -1)) return;
      for (var p = e.parentElement; p && p.id !== 'site'; p = p.parentElement) { var ox = v.getComputedStyle(p).overflowX; if (/auto|scroll/.test(ox) || p.classList.contains('ticker-view') || p.classList.contains('visually-hidden')) return; if (ox !== 'visible') { if (e.children.length || !e.textContent.trim() || cs.opacity === '0' || r.width < 3) return; out.push('CUT ' + name(e) + ' ' + e.textContent.trim().slice(0, 24) + ' ' + Math.round(r.right)); return; } }
      out.push(name(e) + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + (cs.opacity === '0' ? ' hidden' : ''));
    });
    return { page: Math.max(d.documentElement.scrollWidth, d.body.scrollWidth), out: out, sc: sc };
  }
  var ws = [360, 390, 412], log = [];
  if (q.get('show')) {
    for (var w of ws) { var i = await frame(q.get('show'), w, 850); i.contentDocument.querySelectorAll('details').forEach(function (d) { d.open = true; }); if (q.get('big')) i.contentDocument.documentElement.style.fontSize = q.get('big') + 'px'; if (q.get('at')) { var t = i.contentDocument.querySelector(q.get('at')); if (t) t.scrollIntoView(); } if (q.get('tap')) { var a = i.contentDocument.querySelectorAll(q.get('tap')); a = a[a.length - 1]; if (a) a.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); } var c = check(i, w); log.push(w + ' page ' + c.page + '\n  out: ' + c.out.join(', ') + '\n  scrollers: ' + c.sc.join(', ')); }
  } else {
    var x = new DOMParser().parseFromString(await (await fetch('/sitemap.xml')).text(), 'text/xml');
    var paths = [].map.call(x.querySelectorAll('loc'), function (l) { return new URL(l.textContent).pathname; }); var bad = 0, tally = {};
    f.style.height = '1px'; f.style.overflow = 'hidden';
    async function run() { while (paths.length) { var p = paths.shift(); var i = await frame(p, 360, 800), c = check(i, 360); i.remove(); c.sc.forEach(function (s) { var k = s.split(' ')[0]; tally[k] = (tally[k] || 0) + 1; }); if (c.page > 360 || c.out.length) { bad++; log.push(p + ' page ' + c.page + ' | ' + c.out.slice(0, 5).join(', ')); } o.textContent = 'left ' + paths.length; } }
    await Promise.all([run(), run(), run(), run()]); log.unshift('DONE bad ' + bad + ' scrollers ' + JSON.stringify(tally));
  }
  o.textContent = log.join('\n');
})();
