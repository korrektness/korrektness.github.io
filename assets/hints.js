(() => {
  const terms = document.querySelectorAll('button[aria-describedby]');
  let current, hint, hideLater, pinned;

  function place() {
    if (!current) return;
    const box = current.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    if (box.bottom < 0 || box.top > height || box.width === 0) return close();
    const note = hint.getBoundingClientRect();
    const above = box.top - note.height - 8;
    const left = Math.min(width - note.width - 12, Math.max(12, box.left + (box.width - note.width) / 2));
    hint.style.left = `${left}px`;
    hint.style.top = `${above >= 10 ? above : box.bottom + 8}px`;
  }

  function close() {
    clearTimeout(hideLater);
    if (!current) return;
    current.setAttribute('aria-expanded', 'false');
    hint.hidden = true;
    current = hint = pinned = null;
    window.removeEventListener('scroll', place, true);
    window.removeEventListener('resize', place);
  }

  function show(term) {
    clearTimeout(hideLater);
    if (term === current) return;
    close();
    current = term;
    hint = document.getElementById(term.getAttribute('aria-describedby'));
    term.setAttribute('aria-expanded', 'true');
    hint.hidden = false;
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
  }

  function leave() {
    if (!pinned && document.activeElement !== current) hideLater = setTimeout(close, 180);
  }

  for (const term of terms) {
    const note = document.getElementById(term.getAttribute('aria-describedby'));
    term.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && (!pinned || current === term)) show(term);
    });
    term.addEventListener('pointerleave', leave);
    term.addEventListener('focus', () => show(term));
    term.addEventListener('blur', () => { if (current === term) close(); });
    term.addEventListener('click', () => {
      if (pinned === term) return close();
      show(term);
      pinned = term;
    });
    note.addEventListener('pointerenter', () => clearTimeout(hideLater));
    note.addEventListener('pointerleave', leave);
  }
  document.addEventListener('pointerdown', e => {
    if (current && !current.contains(e.target) && !hint.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('toggle', e => { if (!e.target.open && e.target.contains(current)) close(); }, true);
})();
