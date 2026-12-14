(() => {
  const out = {};
  out.docScroll = [document.documentElement.scrollWidth, document.documentElement.clientWidth];
  out.overflowing = [...document.querySelectorAll('*')]
    .filter(el => el.getBoundingClientRect().right > window.innerWidth + 1)
    .slice(0, 8)
    .map(el => `${el.tagName}.${String(el.className).slice(0, 40)} right=${Math.round(el.getBoundingClientRect().right)}`);
  const inputs = [...document.querySelectorAll('input')].map(i => {
    const r = i.getBoundingClientRect();
    return { name: i.getAttribute('placeholder'), x: Math.round(r.x), w: Math.round(r.width), scrollW: i.scrollWidth, clientW: i.clientWidth };
  });
  out.inputs = inputs;
  const foot = [...document.querySelectorAll('p')].find(p => p.textContent.includes('Already registered'));
  if (foot) {
    const r = foot.getBoundingClientRect();
    out.footer = { text: foot.textContent.trim(), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(foot).display, children: [...foot.children].map(c => { const cr = c.getBoundingClientRect(); return { t: c.textContent.trim(), x: Math.round(cr.x), y: Math.round(cr.y), w: Math.round(cr.width) }; }) };
  }
  return out;
})()
