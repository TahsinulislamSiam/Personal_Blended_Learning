(function () {
  function cols(sel) {
    var n = document.querySelector(sel);
    if (!n) return 'none';
    return getComputedStyle(n).gridTemplateColumns.split(' ').length;
  }
  var aside = document.querySelector('aside');
  var mobileHeader = document.querySelector('header.sticky');
  var nav = document.querySelector('header nav');
  var stats = document.querySelector('.grid.gap-3');
  var cards = document.querySelector('.grid.gap-3.sm\:grid-cols-2.xl\:grid-cols-3');
  return JSON.stringify({
    width: window.innerWidth,
    sidebarVisible: aside ? getComputedStyle(aside).display !== 'none' : false,
    mobileHeaderVisible: mobileHeader ? getComputedStyle(mobileHeader).display !== 'none' : false,
    navColumns: nav ? getComputedStyle(nav).gridTemplateColumns.split(' ').length : 'n/a',
    statColumns: stats ? getComputedStyle(stats).gridTemplateColumns.split(' ').length : 'n/a',
    cardColumns: cards ? getComputedStyle(cards).gridTemplateColumns.split(' ').length : 'n/a',
    bodyFont: getComputedStyle(document.body).fontSize
  });
})()
