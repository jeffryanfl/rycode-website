(async function () {
  var f = document.getElementById('f'), log = [];
  var html = (await (await fetch('/')).text()).replace('</head>', '<style>html{scrollbar-width:none}</style></head>');
  for (var s of [[360, 640], [390, 700], [412, 780], [768, 1000], [1366, 768], [1920, 1000]]) {
    var i = document.createElement('iframe'); i.style.cssText = 'border:0;flex:none;background:#fff;width:' + s[0] + 'px;height:' + s[1] + 'px';
    var done = new Promise(function (r) { i.onload = r; }); i.srcdoc = html; f.appendChild(i); await done; await i.contentDocument.fonts.ready;
    var d = i.contentDocument, h = d.querySelector('h1'), r = d.createRange(), lines = [], last = null;
    r.selectNodeContents(h); var t = h.firstChild, line = '';
    for (var k = 0; k < t.length; k++) { r.setStart(t, k); r.setEnd(t, k + 1); var y = Math.round(r.getBoundingClientRect().top); if (last !== null && y > last + 5) { lines.push(line); line = ''; } line += t.data[k]; last = y; }
    lines.push(line);
    log.push(s.join('x') + ' | ' + lines.map(function (x) { return x.trim(); }).join(' / ') + ' | slider ends ' + Math.round(d.querySelector('.band-scrub').getBoundingClientRect().bottom) + ' of ' + s[1] + ' | page ' + d.documentElement.scrollWidth);
  }
  var o = document.getElementById('o'); document.body.prepend(o); o.textContent = ''; log.forEach(function (l) { var x = document.createElement('p'); x.textContent = l; o.appendChild(x); });
})();
