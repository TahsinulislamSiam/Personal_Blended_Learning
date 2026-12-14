(function () {
  var w = window.innerWidth;
  var doc = document.documentElement;

  function label(el) {
    var cls = String(el.className || '').replace(/\s+/g, '.').slice(0, 46);
    var txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22);
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '') + (txt ? ' "' + txt + '"' : '');
  }

  // 1. horizontal overflow offenders (fixed overlays excluded)
  var offenders = [];
  var all = document.querySelectorAll('body *');
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    var r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    var pos = getComputedStyle(el).position;
    if (pos === 'fixed') continue;
    if (r.right > w + 0.5 || r.left < -0.5) {
      offenders.push(label(el) + ' right=' + Math.round(r.right));
      if (offenders.length >= 8) break;
    }
  }

  // 2. interactive targets that are too small to tap
  var small = [];
  var interactive = document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea');
  for (var j = 0; j < interactive.length; j++) {
    var t = interactive[j];
    var tr = t.getBoundingClientRect();
    if (tr.width <= 0 || tr.height <= 0) continue;
    if (tr.height < 30 || tr.width < 30) {
      small.push(label(t) + ' ' + Math.round(tr.width) + 'x' + Math.round(tr.height));
      if (small.length >= 8) break;
    }
  }

  // 3. text clipped without an ellipsis
  var clipped = [];
  var texts = document.querySelectorAll('h1, h2, h3, p, span, dd, dt, li, a, button, label');
  for (var k = 0; k < texts.length; k++) {
    var n = texts[k];
    if (n.children.length > 0) continue;
    var s = getComputedStyle(n);
    if (n.clientWidth <= 0) continue;
    if (n.scrollWidth > n.clientWidth + 1 && s.textOverflow !== 'ellipsis' && s.overflow !== 'hidden') {
      clipped.push(label(n) + ' ' + n.scrollWidth + '>' + n.clientWidth);
      if (clipped.length >= 6) break;
    }
  }

  // 4. body text smaller than 11px
  var tiny = 0;
  for (var m = 0; m < texts.length; m++) {
    var b = texts[m];
    if (b.children.length > 0 || !(b.textContent || '').trim()) continue;
    if (parseFloat(getComputedStyle(b).fontSize) < 11) tiny++;
  }

  return JSON.stringify({
    page: location.pathname,
    width: w,
    overflowPx: doc.scrollWidth - w,
    offenders: offenders,
    smallTargets: small,
    clipped: clipped,
    tinyText: tiny,
  });
})()
