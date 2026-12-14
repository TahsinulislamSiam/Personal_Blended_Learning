(function () {
  var out = [];
  var nodes = document.querySelectorAll('h1,h2,h3,p,span,dd,dt,li,a,button,label');
  for (var i = 0; i < nodes.length; i++) {
    var n = nodes[i];
    if (n.children.length > 0 || !(n.textContent || '').trim()) continue;
    var fs = parseFloat(getComputedStyle(n).fontSize);
    if (fs < 11) out.push(Math.round(fs * 10) / 10 + 'px ' + n.tagName.toLowerCase() + '.' + String(n.className).slice(0, 40) + ' :: ' + (n.textContent || '').trim().slice(0, 26));
  }
  return JSON.stringify(out.slice(0, 12));
})()
