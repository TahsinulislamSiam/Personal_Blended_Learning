(function () {
  var wide = [];
  var nodes = document.querySelectorAll('main *');
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    var r = el.getBoundingClientRect();
    if (r.width > 360) {
      wide.push({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className || '').slice(0, 70),
        w: Math.round(r.width),
        minW: getComputedStyle(el).minWidth,
        depth: (function (n) { var d = 0; while (n.parentElement) { d++; n = n.parentElement; } return d; })(el)
      });
    }
  }
  // deepest first is most specific
  wide.sort(function (a, b) { return b.depth - a.depth; });
  var mainW = document.querySelector('main').getBoundingClientRect().width;
  return JSON.stringify({ mainW: Math.round(mainW), widest: wide.slice(0, 10) }, null, 1);
})()
