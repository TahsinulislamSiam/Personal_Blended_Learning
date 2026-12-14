(() => {
  const card = document.querySelector('form.card, .card');
  const out = { cardW: Math.round(card.getBoundingClientRect().width) };
  out.inputs = [...document.querySelectorAll('input')].map(i => {
    const r = i.getBoundingClientRect();
    const cs = getComputedStyle(i);
    return { ph: i.placeholder, x: Math.round(r.x), w: Math.round(r.width), padLeft: cs.paddingLeft, font: cs.fontSize };
  });
  const pwdWrap = [...document.querySelectorAll('div.grid')].find(d => d.textContent.includes('Repeat password'));
  if (pwdWrap) {
    const kids = [...pwdWrap.children].map(k => { const r = k.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width) }; });
    out.pwdRow = { gap: getComputedStyle(pwdWrap).columnGap, kids };
  }
  const foot = [...document.querySelectorAll('p')].find(p => p.textContent.includes('Already registered'));
  if (foot) {
    const r = foot.getBoundingClientRect();
    out.footer = { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], items: [...foot.childNodes].map(n => n.nodeType === 3 ? { text: n.textContent.trim(), y: null } : { text: n.textContent.trim(), y: Math.round(n.getBoundingClientRect().y), h: Math.round(n.getBoundingClientRect().height), x: Math.round(n.getBoundingClientRect().x) }) };
  }
  return out;
})()
