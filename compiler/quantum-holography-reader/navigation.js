  // An unpunctuated expression can also be wider than its paragraph.
  // Only measure individual expressions in lines that already overflow.
  function fitInline(scope) {
    all('.math-inline.reader-wide', scope).forEach(function (n) {
      n.classList.remove('reader-wide');
    });
    if (!media('(max-width: 480px)')) return;
    var tooWide = [];
    all('p, li, dd, dt, figcaption', scope).forEach(function (line) {
      if (!line.clientWidth || line.scrollWidth <= line.clientWidth + 1) return;
      var style = getComputedStyle(line);
      var width = line.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      all('.math-inline:not(.math-long, .nobr *)', line).forEach(function (n) {
        if (n.getBoundingClientRect().width > width + .5) tooWide.push(n);
      });
    });
    tooWide.forEach(function (n) { n.classList.add('reader-wide'); });
  }

  // The margin and the Contents drawer follow the same section.
  function updateOutline() {
    if (!current || view !== 'chapter') return;
    var rail = current.querySelector('.mg-aside-toc');
    if (!rail) return;
    all('.mg-ch-toc a', rail).forEach(function (a) {
      if (!currentSection || a.hash !== '#' + currentSection.id) {
        a.removeAttribute('aria-current');
        return;
      }
      a.setAttribute('aria-current', 'location');
      if (rail.scrollHeight <= rail.clientHeight || rail.contains(doc.activeElement)) return;
      var item = a.getBoundingClientRect();
      var box = rail.getBoundingClientRect();
      if (item.top < box.top || item.bottom > box.bottom) {
        rail.scrollTop += item.top - box.top - (box.height - item.height) / 2;
      }
    });
  }

  // A result from another volume may arrive after Back has opened the panel.
  var waitingForHit = null;
  function refreshHits() {
    if (!searchOpen || !searchState.q.trim()) return;
    var focused = doc.activeElement;
    var link = focused.closest('.reader-hit-link');
    var id = link ? decode(link.hash.slice(1)) : focused === input ? waitingForHit : null;
    var group = focused.getAttribute('data-group');
    run();
    if (id) focusHit(id);
    else if (group && focused.classList.contains('reader-group-more')) {
      var more = all('.reader-group-more', results).find(function (b) {
        return b.getAttribute('data-group') === group;
      });
      (more || input).focus();
    }
  }

  function searchKeys(event) {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    var stops = all('a[href], input, button', panel).filter(function (n) {
      return n.tabIndex >= 0 && !n.disabled && n.getClientRects().length;
    });
    var first = stops[0], last = stops[stops.length - 1];
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
