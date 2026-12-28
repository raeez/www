/* The gate of the book's page.

   The page holds the title page, the Introduction, the contents and the head of every chapter. The body of a chapter is
   a file of its own (parts/ch07.html), which is also a page of its own for a reader without scripts. Before the reader's
   program acts on an address (the address of the visit, a link, Back or Forward, a result of the search) the gate sees
   to it that the part which holds it is in the page; then the program goes on as if the whole book had been there.

   A part is put in as it arrives, section by section from its beginning, so that a chapter can be read while the rest of
   it is on its way; what is added stands below what is being read, or the page is moved by as much as it has grown.
   Addresses of earlier editions stand in small tables, fetched when an address is asked for that is not in the page.
   In the offline copy the same files are inside the page and are unpacked instead of fetched. */
var QH_PARTS = (function () {
  'use strict';
  var doc = document, root = doc.documentElement, early = window.QH_EARLY, config = early.config;
  var main = doc.querySelector('main[data-reader]');
  var inside = root.hasAttribute('data-offline');
  var CUT = '<!--cut-->';
  var site = inside ? 'https://raeez.com/quantum-holography/' : '';   /* what the offline copy does not hold is on the site */
  var table = { page: config.page, book: config.book, runtime: config.runtime, local: [], routes: {}, labels: {}, mathNotices: {} };
  var here = { has: function (id) { return !!id && !!doc.getElementById(id); } };
  /* What the styles ask of the page's main element stands on the root as well (data-reader-on as data-m-reader-on, and so
     on): a rule on body:has(main[…]) made the browser style the whole page anew for every piece that arrived. */
  function mirror() {
    Array.prototype.forEach.call(main.attributes, function (a) { if (a.name.indexOf('data-reader') === 0) { var k = 'data-m' + a.name.slice(4); if (root.getAttribute(k) !== a.value) root.setAttribute(k, a.value); } });
    Array.prototype.slice.call(root.attributes).forEach(function (a) { if (a.name.indexOf('data-m-reader') === 0 && !main.hasAttribute('data-' + a.name.slice(7))) root.removeAttribute(a.name); });
    var bar = doc.querySelector('[data-reader-bar]'), toc = main.querySelector('[data-reader-toc]');
    root.toggleAttribute('data-m-panel', !!((bar && bar.hasAttribute('data-search-open')) || (toc && toc.hasAttribute('data-drawer'))));
  }
  (function () {
    var o = new MutationObserver(mirror), bar = doc.querySelector('[data-reader-bar]'), toc = main.querySelector('[data-reader-toc]');
    o.observe(main, { attributes: true });
    if (bar) o.observe(bar, { attributes: true, attributeFilter: ['data-search-open'] });
    if (toc) o.observe(toc, { attributes: true, attributeFilter: ['data-drawer'] });
  })();
  var owners = {}, looked = {}, state = {}, running = false, afterwards = [];

  function mark(n) { if (window.performance && performance.mark) performance.mark('book: ' + n); }
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function hashId() { return decode(location.hash.slice(1)); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  /* The part an address names by itself: ch07-… stands in Chapter 7. */
  function partNamed(id) {
    if (has(config.parts, id)) return id;
    var m = /^ch\d\d(?=-|$)/.exec(id || '');
    return m && has(config.parts, m[0]) ? m[0] : null;
  }
  function title(name) {
    var m = /^ch0?(\d+)$/.exec(name), h = doc.getElementById(name);
    if (m) return 'Chapter ' + m[1];
    h = h && h.querySelector('h2');
    return h ? '\u201c' + h.textContent.trim() + '\u201d' : 'This part of the book';
  }

  /* ---------------------------------------------------------------- the files */

  function unpack(name) {
    var s = doc.querySelector('script[data-file="' + name + '"]');
    if (!s) return Promise.reject(new Error('not in this file: ' + name));
    var text = s.textContent, bytes;
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(text);
    else { var raw = atob(text); bytes = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); }
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  function answered(a) {
    if (a.ok) return a;
    var e = new Error('answer ' + a.status);
    e.status = a.status;
    throw e;
  }
  function get(name, v) {
    if (inside) return unpack(name);
    return early.open(name, v).then(answered).then(function (a) { return a.text(); }).then(function (t) { early.done(name, v); return t; }, function (e) { early.done(name, v); throw e; });
  }
  /* A newer edition has been published since this page was opened: its files no longer fit this page. Open the page anew,
     once, at the same address. */
  function renewed() {
    var key = 'qh-renewed', last = 0;
    try { last = +sessionStorage.getItem(key) || 0; sessionStorage.setItem(key, String(Date.now())); } catch (e) { last = Date.now(); }
    if (Date.now() - last < 60000) return false;
    location.reload();
    return true;
  }

  /* ---------------------------------------------------------------- the parts */

  /* Give each piece of a part, in order, to put(piece, last); resolves when the end has come. One piece goes in at a
     time: while a passage is waited for, one after another; afterwards when the browser is at rest, so that the page
     answers the reader while the remainder of a long chapter is put in below. */
  function read(name, insert, waited) {
    var line = [], going = false, spoilt = null, finish, fail;
    var end = new Promise(function (yes, no) { finish = yes; fail = no; });
    function pump() {
      going = false;
      if (spoilt) return;
      if (!line.length) return;
      var until = performance.now() + 200, x;
      do {
        x = line.shift();
        try { insert(x[0], x[1]); } catch (e) { spoilt = e; fail(e); return; }
        if (x[1]) { finish(); return; }
      } while (line.length && waited() && performance.now() < until);
      next();
    }
    function next() {
      if (going || !line.length) return;
      going = true;
      if (waited()) soonest(pump); else if (window.requestIdleCallback) requestIdleCallback(pump, { timeout: 1200 }); else setTimeout(pump, 60);
    }
    function put(piece, last) { line.push([piece, last]); next(); }
    fetched(name, put).catch(function (e) { (function drained() { if (line.length && !spoilt) setTimeout(drained, 40); else fail(e); })(); });
    return end;
  }
  var channel = new MessageChannel(), tasks = [];
  channel.port1.onmessage = function () { tasks.shift()(); };
  function soonest(f) { tasks.push(f); channel.port2.postMessage(0); }
  function fetched(name, put) {
    var v = config.parts[name].v, file = 'parts/' + name + '.html';
    var begin = '<!--part ' + name + ' ' + v + '-->', end = '<!--/part ' + name + '-->';
    var text = '', open = false, from = 0;
    function take(closing) {
      if (!open) {
        var b = text.indexOf(begin);
        if (b < 0) {
          if (text.indexOf('<!--part ' + name + ' ') >= 0 || closing) { var e0 = new Error('another edition'); e0.renewed = text.indexOf('<!--part ' + name + ' ') >= 0; throw e0; }
          return false;
        }
        text = text.slice(b + begin.length);
        open = true;
        from = 0;
      }
      for (;;) {
        var c = text.indexOf(CUT, from), e = text.indexOf(end, from);
        if (c >= 0 && (e < 0 || c < e)) { put(text.slice(0, c), false); text = text.slice(c + CUT.length); from = 0; continue; }
        if (e >= 0) { put(text.slice(0, e), true); return true; }
        from = Math.max(0, text.length - 64);
        break;
      }
      if (closing) throw new Error('cut short');
      return false;
    }
    if (inside) return unpack(file).then(function (t) { text = t; take(true); });
    return early.open(file, v).then(answered).then(function (a) {
      early.done(file, v);
      if (!a.body || !a.body.getReader) return a.text().then(function (t) { text = t; take(true); });
      var reader = a.body.getReader(), bytes = new TextDecoder();
      return (function more() {
        return reader.read().then(function (x) {
          text += x.done ? bytes.decode() : bytes.decode(x.value, { stream: true });
          if (take(x.done)) { reader.cancel().catch(function () {}); return; }
          return more();
        });
      })();
    }).catch(function (e) { early.done(file, v); throw e; });
  }
  function home(s) { return s.split(' href="../index.html#').join(' href="#').split(' href="../').join(' href="' + site).split(inside ? ' href="/quantum-holography/' : '\n\n\n').join(inside ? ' href="' + site : '\n\n\n'); }
  function wait(host) { return host.querySelector(':scope > [data-part-wait]'); }
  /* What is added above the place being read moves the page by as much as it has grown. */
  function still(host, change) {
    /* A chapter grows at its end alone, below everything that can be read of it: nothing is measured, since measuring
       would lay the whole chapter out again for every piece. */
    if (host.localName === 'article') { change(); return; }
    var mark = wait(host), r = mark && mark.getClientRects().length ? mark.getBoundingClientRect() : null;
    if (!r || r.top > 0) { change(); return; }
    var bar = doc.querySelector('[data-reader-bar]'), y = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) + 12;
    var el = doc.elementFromPoint(Math.max(1, innerWidth / 2), y);
    if (!el || !main.contains(el) || host.contains(el)) el = host.nextElementSibling;
    var was = el ? el.getBoundingClientRect().top : 0;
    change();
    if (!el) return;
    var by = el.getBoundingClientRect().top - was;
    if (Math.abs(by) > .5) window.scrollBy({ top: by, left: 0, behavior: 'instant' });
  }
  function say(host, words, act) {
    var p = wait(host);
    if (!p) return;
    p.hidden = !words;
    p.textContent = words;
    if (!act) return;
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'part-again';
    b.textContent = 'Try again';
    b.addEventListener('click', act);
    p.append(' ', b);
  }
  function part(name, id) {
    var s = state[name] || (state[name] = { wants: [], put: 0, whole: false, loading: false });
    if (s.whole) return Promise.resolve();
    return new Promise(function (yes, no) {
      s.wants.push([id && id !== name ? id : null, yes, no]);
      /* On the way to a passage deep in a chapter that is not being read, what stands before it is not drawn. */
      var host = doc.getElementById(name);
      if (id && id !== name && !doc.getElementById(id) && !host.hasAttribute('data-current')) host.setAttribute('data-part-filling', '');
      satisfy(s, name);
      if (!s.loading) load(name, s);
    });
  }
  /* A wish for the part itself is met once its opening is there; a wish for a passage once the passage is. */
  function satisfy(s, name) {
    var met = [];
    s.wants = s.wants.filter(function (w) {
      var el = w[0] && doc.getElementById(w[0]);
      if (s.whole || (w[0] ? el && !(wait(doc.getElementById(name)) && inHead(el, name)) : s.put > 1) || (w[0] && el && s.put > 1)) { met.push(w[1]); return false; }
      return true;
    });
    if (!s.wants.some(function (w) { return w[0]; })) doc.getElementById(name).removeAttribute('data-part-filling');
    met.forEach(function (f) { f(); });
  }
  function inHead(el, name) { var h = doc.getElementById(name); return el === h || !!(el.closest && el.closest('header, h2') && el.closest('header, h2').parentNode === h); }
  function load(name, s) {
    var host = doc.getElementById(name), seen = 0;
    s.loading = true;
    host.setAttribute('aria-busy', 'true');
    say(host, 'Loading\u2026');
    read(name, function (piece, last) {
      if (seen++ < s.put) return;                  /* here since an earlier, interrupted, try */
      var added = [];
      still(host, function () {
        var mark = wait(host), box = host.querySelector(':scope > .mg-ch-frame > .mg-ch-text'), n;
        if (s.put && !last && box) {
          n = box.lastElementChild;
          box.insertAdjacentHTML('beforeend', home(piece));
          n = n ? n.nextElementSibling : box.firstElementChild;
          for (; n; n = n.nextElementSibling) added.push(n);
        } else {
          n = mark.previousElementSibling;
          mark.insertAdjacentHTML('beforebegin', home(piece));
          for (n = n ? n.nextElementSibling : host.firstElementChild; n && n !== mark; n = n.nextElementSibling) added.push(n);
        }
        s.put++;
        if (last) { s.whole = true; mark.remove(); }
      });
      if (last) host.removeAttribute('aria-busy');
      added.forEach(outline);
      doc.dispatchEvent(new CustomEvent('qh:part', { detail: { host: host, added: added, whole: s.whole } }));
      satisfy(s, name);
    }, function () { return s.wants.some(function (w) { return w[0]; }) || s.put < 2; }).then(function () { s.loading = false; }, function (e) {
      s.loading = false;
      host.removeAttribute('aria-busy');
      if ((e.renewed || e.status === 404) && renewed()) return;
      var again = function () { say(host, 'Loading\u2026'); part(name).catch(function () {}); };
      say(host, (s.put ? 'The rest of ' + title(name).replace(/^This/, 'this') + ' has not arrived.' : title(name) + ' could not be loaded.'), again);
      var w = s.wants;
      s.wants = [];
      host.removeAttribute('data-part-filling');
      w.forEach(function (x) { x[2](e); });
    });
  }
  /* The connection is back: go on with what was interrupted. */
  window.addEventListener('online', function () {
    Object.keys(state).forEach(function (n) { if (!state[n].whole && !state[n].loading) part(n).catch(function () {}); });
  });

  /* A block that is off the screen is not laid out until the reader comes near it (content-visibility in parts.css): a
     long chapter has some hundred thousand symbols, and a link into its middle would wait for all of them. Until then a
     block stands for its height as its characters and formulas give it: within some 2 per cent over a chapter. */
  var BLOCKS = ':is(.mg-sec, .mg-proof) > :is(p, .mg-display), .mg-sec > .mg-env', line = 0, width = 0;
  var skips = !!(window.CSS && CSS.supports && CSS.supports('content-visibility', 'auto'));
  function outline(piece) {
    if (!skips) return;
    var list = Array.prototype.slice.call(piece.querySelectorAll(BLOCKS));
    if (!list.length) return;
    if (!line) {
      var box = doc.querySelector('.mg-ch-text');
      if (box) { line = parseFloat(getComputedStyle(box).lineHeight) || 0; width = Math.min(innerWidth - 40, parseFloat(getComputedStyle(box).maxWidth) || 652); }
      if (!line) line = 30;
    }
    list.forEach(function (b) {
      if (b.getElementsByClassName('mg-qed').length) return;     /* the floating end mark of a proof would lengthen it */
      var n = b.textContent.length, a = b.getElementsByTagName('annotation'), h;
      for (var i = 0; i < a.length; i++) n -= a[i].textContent.length;
      if (b.localName === 'p') h = Math.ceil(n * line * .258 / width) * line;
      else if (b.classList.contains('mg-display')) h = Math.max(1.46, 1.33 * b.getElementsByTagName('mtr').length) * line;
      else h = Math.ceil(n * line * .3 / width) * line + b.querySelectorAll('.mg-display').length * line * 1.6 + line;
      b.style.containIntrinsicBlockSize = 'auto ' + Math.round(h) + 'px';
      b.setAttribute('data-far', '');
    });
  }
  /* Around the place being read the blocks are laid out before the reader comes to them, while the page is at rest; when
     one above the text turns out taller or shorter than it was taken for, the page is moved by the difference in the
     same moment, so that the text stands still. */
  var fits = [], REACH = 10, calm = 0, touched = false, asleep = true, around = null;
  /* The undrawn blocks of the chapter being read, the nearest first: those on the screen (seen of them), then above and
     below in turn, no further than so many screens. */
  function nearest(screens) {
    var host = main.querySelector(':scope > article[data-current]');
    if (!host) return null;
    if (!around || around.host !== host) { around = Array.prototype.slice.call(host.querySelectorAll('[data-far]')); around.host = host; }
    var list = around, lo = 0, hi = list.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (list[m].getBoundingClientRect().bottom < 0) lo = m + 1; else hi = m; }
    var out = [], far = screens * innerHeight, k, u = lo - 1;
    function undrawn(i) { return list[i].hasAttribute('data-far'); }
    for (k = lo; k < list.length && list[k].getBoundingClientRect().top <= innerHeight; k++) if (undrawn(k)) out.push(list[k]);
    out.seen = out.length;
    for (var end = 12; end && (u >= 0 || k < list.length); end--) {
      while (u >= 0 && !undrawn(u)) u--;
      while (k < list.length && !undrawn(k)) k++;
      if (u >= 0) { if (list[u].getBoundingClientRect().bottom < -far) u = -1; else out.push(list[u--]); }
      if (k < list.length) { if (list[k].getBoundingClientRect().top > innerHeight + far) k = list.length; else out.push(list[k++]); }
    }
    return out;
  }
  /* What must stand still: the passage the reader has just been brought to, else the first paragraph, formula or heading
     under the bar, never something that contains it, whose own top says nothing about what moves inside it. A block that
     has yet to be drawn will not do while the reader sees what follows it: it may turn out taller, and that would move. */
  var ALONE = 'p, h1, h2, h3, h4, h5, h6, .mg-display, li, figure, .mg-figure, table';
  function pin() {
    var h = self.holding && self.holding();
    if (h && h.isConnected && h.getClientRects().length) return h;
    var bar = doc.querySelector('[data-reader-bar]'), y = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) + 2, q;
    if (kept && kept.el.isConnected && kept.el.matches(ALONE) && !kept.el.closest('[data-far]')) { q = kept.el.getBoundingClientRect(); if (q.height && q.top <= y && q.bottom > y) return kept.el; }
    var at = first(main.querySelector(':scope > article[data-current]'), y), far, next;
    for (var n = 0; at && n < 8 && (far = at.closest('[data-far]')) && far.getBoundingClientRect().bottom < innerHeight * .8; n++) {
      for (next = far; next && next !== main && !next.nextElementSibling;) next = next.parentNode;
      next = next && next !== main && first(next.nextElementSibling, y);
      if (!next) break;
      at = next;
    }
    return at;
  }
  function first(at, y) {
    for (var depth = 0; at && depth < 12; depth++) {
      var c = at.children, lo = 0, hi = c.length;
      if (at.matches(ALONE) || !hi) return at;
      while (lo < hi && !c[lo].getClientRects().length) lo++;
      for (; lo < hi; lo++) if (c[lo].getClientRects().length && c[lo].getBoundingClientRect().bottom > y && !c[lo].matches('aside, button, .part-wait')) break;
      if (lo >= hi) return depth ? at : null;
      at = c[lo];
    }
    return at;
  }
  /* Where that stood when it was last looked at. Whatever then changes its height above it (a block laid out late, a font,
     a fitted formula, the bar's second line), the page is moved by as much before it is drawn. Not every browser keeps the
     text in its place by itself, and two that do it at once would do it twice (parts.css switches the browser's off). */
  var kept = null, followed = null;
  function remember() { var el = pin(); kept = el ? { el: el, top: el.getBoundingClientRect().top, y: window.pageYOffset } : null; }
  function steady() {
    if (!complete) return;
    if (kept && !(self.holding && self.holding()) && kept.el.isConnected && kept.el.getClientRects().length) {
      var by = kept.el.getBoundingClientRect().top - (kept.top - (window.pageYOffset - kept.y));
      if (Math.abs(by) > .5) { window.scrollBy({ top: by, left: 0, behavior: 'instant' }); put = window.pageYOffset; }
    }
    remember();
  }
  var sizes = window.ResizeObserver ? new ResizeObserver(steady) : null;
  function follow() {
    var now = main.querySelector(':scope > article[data-current]'), bar = doc.querySelector('[data-reader-bar]');
    if (now === followed) return;
    if (sizes) { sizes.disconnect(); if (now) sizes.observe(now); if (now && bar) sizes.observe(bar); }
    followed = now;
    kept = null;
  }
  var put = -1, complete = false;         /* complete: every program of the page has started, those that fit formulas too */
  /* Draw these blocks and fit their formulas; at least so many, and more while there is time. */
  function lay(list, least, ms) {
    steady();
    var el = pin(), was = el ? el.getBoundingClientRect().top : 0;
    for (var i = 0, until = performance.now() + ms; i < list.length && (i < least || performance.now() < until); i++) {
      list[i].removeAttribute('data-far');
      for (var j = 0; j < fits.length; j++) fits[j](list[i]);
    }
    var by = el ? el.getBoundingClientRect().top - was : 0;
    if (Math.abs(by) > .5) { window.scrollBy({ top: by, left: 0, behavior: 'instant' }); put = window.pageYOffset; }
    remember();
  }
  /* A short while at a time: an engine that lays the page out again for every formula it fits must not keep the reader waiting. */
  function settle() {
    if (touched || !complete) return;
    var list = nearest(REACH);
    if (!list || !list.length) { asleep = true; return; }
    lay(list, 2, 30);
    later();
  }
  /* The reader may move faster than that: what is coming onto the screen is drawn before it is seen. */
  function ahead() {
    if (!complete) return;
    var list = nearest(1);
    if (list && list.length) lay(list, list.seen, 24);
  }
  function later() { clearTimeout(calm); calm = setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(settle, { timeout: 800 }); else settle(); }, asleep ? 220 : 16); asleep = false; }
  function moving() { asleep = true; later(); }
  if (skips) {
    window.addEventListener('scroll', function () { steady(); ahead(); moving(); }, { passive: true });
    window.addEventListener('resize', moving, { passive: true });
    window.addEventListener('touchstart', function () { touched = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (t) { window.addEventListener(t, function (e) { touched = e.touches.length > 0; moving(); }, { passive: true }); });
    doc.addEventListener('qh:part', function () { around = null; moving(); });
    doc.addEventListener('qh:state', function () { follow(); settle(); moving(); });      /* on arrival at once, before the page is drawn */
  }

  /* ---------------------------------------------------------------- the addresses */

  var tables = {};
  function known(id) {
    var name = early.table(id);
    if (!tables[name]) {
      tables[name] = (inside ? (tables.all = tables.all || unpack('addresses').then(JSON.parse)).then(function (a) { return a[parseInt(name.slice(10), 10)]; })
        : get(name, config.addresses.v).then(JSON.parse)).catch(function (e) { delete tables[name]; throw e; });
    }
    return tables[name].then(function (t) { return has(t, id) ? t[id] : null; });
  }
  function far(u) { return u.charAt(0) === '#' ? u : site + u; }
  function note(id, row) {
    if (!row) return;
    if (has(row, 'to')) {
      table.routes[id] = !site ? row.to : typeof row.to === 'string' ? far(row.to) : row.to.map(function (u, i) { return i ? far(u) : u; });
      if (Array.isArray(row.to)) row.to.slice(1).forEach(function (u, i) { if (row.names[i]) table.labels[site ? far(u) : u] = row.names[i]; });
    }
    if (row.why) table.mathNotices[id] = row.why;
    if (row.page) { owners[id] = site + row.page; if (!has(row, 'to')) table.routes[id] = site + row.page + '#' + encodeURIComponent(id); }
  }
  /* The part, not yet whole, in whose head an element stands. */
  function lacking(el) {
    for (var n = el; n && n !== main; n = n.parentElement) {
      if (n.id && has(config.parts, n.id)) { var s = state[n.id]; return s && (s.whole || s.put > 1) ? null : n.id; }
    }
    return null;
  }
  /* What has to come before an address can be followed: null when nothing has, else a promise. An address from outside
     the page (typed, saved, sent by somebody) may be one that an earlier edition gave to another passage; a link of the
     present text never is. */
  function ready(id, outside) {
    if (!id) return null;
    var el = doc.getElementById(id);
    if (el) {
      var lack = lacking(el);
      if (lack) return part(lack, id);
      if (!outside || looked[id] || config.marked.indexOf(id) < 0) return null;
      return known(id).then(function (row) { looked[id] = true; note(id, row); });
    }
    if (looked[id]) return null;
    var guess = partNamed(id), row, missing = null;
    return Promise.all([
      known(id).then(function (r) { row = r; }, function (e) { missing = e; }),
      guess && !(state[guess] && state[guess].whole) ? part(guess, id).catch(function (e) { missing = e; }) : null
    ]).then(function () {
      if (!doc.getElementById(id) && row && row.in) return part(row.in, id);
    }).then(function () {
      if (doc.getElementById(id)) { looked[id] = !missing; if (outside) note(id, row); return; }
      if (missing) throw missing;
      looked[id] = true;
      note(id, row);
      if (row && typeof row.to === 'string' && row.to.charAt(0) === '#') return ready(decode(row.to.slice(1)), false);
    });
  }
  function readyAll(list, outside) {
    var jobs = list.filter(Boolean).map(function (id, i) { var r = ready(id, outside && !i); return r && (i ? r.catch(function () {}) : r); }).filter(Boolean);
    return jobs.length ? Promise.all(jobs) : null;
  }

  /* ---------------------------------------------------------------- waiting, and what the reader is told */

  var live = null, trouble = null, turn = 0, busy = 0;
  function tell(words) {
    if (!live) { live = doc.createElement('p'); live.className = 'part-said'; live.setAttribute('role', 'status'); doc.body.appendChild(live); }
    live.textContent = words;
  }
  function begin(id) {
    busy++;
    root.setAttribute('data-part-loading', '');
    if (trouble) { trouble.remove(); trouble = null; }
    var name = partNamed(id);
    if (name) tell('Opening ' + title(name) + '.');
  }
  function over() { if (!--busy) root.removeAttribute('data-part-loading'); tell(''); }
  function failed(id, act) {
    var name = partNamed(id);
    if (trouble) trouble.remove();
    trouble = doc.createElement('div');
    trouble.className = 'part-trouble';
    trouble.setAttribute('role', 'alert');
    var p = doc.createElement('p');
    p.textContent = (name ? title(name) : 'This passage') + ' could not be loaded. Check the internet connection.';
    trouble.appendChild(p);
    [['Try again', act], ['Close', null]].forEach(function (x) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.textContent = x[0];
      b.addEventListener('click', function () { if (trouble) trouble.remove(); trouble = null; if (x[1]) x[1](); });
      trouble.appendChild(b);
    });
    doc.body.appendChild(trouble);
  }
  /* Do something with an address once its passage is in the page. Only the latest wish of the reader is carried out. */
  function when(id, act, quiet) {
    var need = ready(id, false);
    if (!need) { act(); return; }
    var mine = quiet ? turn : ++turn;
    if (!quiet) begin(id);
    need.then(function () { if (!quiet) over(); if (mine === turn) act(); }, function () {
      if (quiet) return;
      over();
      if (mine === turn) failed(id, function () { when(id, act); });
    });
  }
  /* The address a link of the page has in the page. */
  function named(a) {
    var href = a && a.getAttribute && a.getAttribute('href');
    if (!href || a.hasAttribute('download') || a.target) return null;
    if (href.charAt(0) === '#') return href.length > 1 ? decode(href.slice(1)) : null;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return null; }
    return u.hash.length > 1 && u.origin === location.origin && u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '') ? decode(u.hash.slice(1)) : null;
  }

  var passing = false;
  window.addEventListener('click', function (event) {
    if (passing || !running || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var a = event.target.closest && event.target.closest('a[href]');
    var id = a && !a.closest('[data-part-wait], .reader-results') ? named(a) : null;
    var need = id ? ready(id, false) : null;
    if (!need) return;
    need.catch(function () {});                    /* when() below asks again, and tells the reader if it fails */
    event.preventDefault();
    event.stopImmediatePropagation();
    when(id, function () { passing = true; try { a.click(); } finally { passing = false; } });
  }, true);
  ['popstate', 'hashchange'].forEach(function (type) {
    window.addEventListener(type, function (event) {
      if (passing) return;
      var st = history.state && history.state.reader;
      var ids = [hashId()];
      if (st) ids.push(st.at, st.focus && st.focus.id);
      if (!running) { event.stopImmediatePropagation(); return; }
      var need = readyAll(ids, !st);
      if (!need) return;
      event.stopImmediatePropagation();
      var mine = type === 'popstate' ? ++turn : turn;
      begin(ids[0]);
      need.then(function () {
        over();
        if (mine !== turn) return;
        passing = true;
        try { window.dispatchEvent(type === 'popstate' ? new PopStateEvent('popstate', { state: history.state }) : new HashChangeEvent('hashchange')); } finally { passing = false; }
      }, function () {
        over();
        if (mine === turn && type === 'popstate') failed(ids[0], function () { window.dispatchEvent(new PopStateEvent('popstate', { state: history.state })); });
      });
    }, true);
  });

  /* A reader about to go somewhere: resting on a link, touching it, reaching it by keys, coming to a chapter's end. */
  var resting = 0;
  function soon(event) {
    var a = running && event.target.closest && event.target.closest('a[href]'), id = named(a);
    clearTimeout(resting);
    if (!id) return;
    resting = setTimeout(function () { var r = ready(id, false); if (r) r.catch(function () {}); }, event.type === 'mouseover' ? 120 : 0);
  }
  doc.addEventListener('mouseover', soon, { passive: true });
  doc.addEventListener('mouseout', function () { clearTimeout(resting); }, { passive: true });
  doc.addEventListener('touchstart', soon, { passive: true });
  doc.addEventListener('focusin', soon);
  var looking = false;
  function onward() {
    looking = false;
    var now = running && main.querySelector(':scope > article[data-current]');
    if (!now || (state[now.id] && !state[now.id].whole) || now.getBoundingClientRect().bottom > innerHeight * 4) return;
    for (var n = now.nextElementSibling; n && !has(config.parts, n.id); n = n.nextElementSibling);
    if (n && n.localName === 'article' && !state[n.id]) part(n.id).catch(function () {});
  }
  window.addEventListener('scroll', function () { if (!looking) { looking = true; setTimeout(onward, 400); } }, { passive: true });

  /* ---------------------------------------------------------------- the search */

  var files = [], wanted = null, forms = {}, searching = { left: 0, failed: false }, lost = [], tries = 0, pause = 0;
  function words(more) {
    if (wanted) { wanted.push(more); return; }
    wanted = [more];
    var now = main.querySelector(':scope > article[data-current]');
    var names = Object.keys(config.search);
    names.sort(function (a, b) { return (now && b === now.id) - (now && a === now.id) || order(a) - order(b); });
    searching.left = searching.all = names.length;
    bring(names, false);
    window.addEventListener('online', function () { tries = 0; retry(); });
  }
  /* Send for these files, four at a time. again: they were lost before, and are counted no more; the list is drawn anew
     only if one of them has come. */
  function bring(names, again) {
    var due = 0, open = names.length;
    function news() { clearTimeout(due); due = setTimeout(function () { wanted.forEach(function (f) { f(); }); }, searching.left ? 160 : 0); }
    function next() {
      var name = names.shift(), came = false;
      if (!name) return;
      get('search/' + name + '.json', config.search[name][0]).then(JSON.parse).then(function (d) {
        came = true;
        files.push({ name: name, page: d.page, units: d.units });
        files.sort(function (a, b) { return order(a.name) - order(b.name); });
      }, function () { lost.push(name); }).then(function () {
        if (!again) searching.left--;
        if (!--open) {
          searching.failed = !!lost.length;
          if (lost.length) pause = setTimeout(retry, Math.min(60000, 5000 * Math.pow(2, tries++)));
        }
        if (!again || came) news();
        next();
      });
    }
    for (var i = 0; i < 4; i++) next();
  }
  /* What a broken line has kept back is sent for again: when the line is back, and after 5, 10, 20 … 60 seconds. */
  function retry() {
    clearTimeout(pause);
    if (lost.length && !searching.left) bring(lost.splice(0), true);
  }
  function order(name) { return name === 'front' ? 0 : /^ch\d\d$/.test(name) ? +name.slice(2) : 30 + Object.keys(config.search).indexOf(name); }
  /* The formulas of one entry, when they are here; else they are sent for, and more() is called once they have come. */
  function shown(u, more) {
    var f = forms[u.file];
    if (f && f.units) return f.units[u.row];
    if (!f) {
      f = forms[u.file] = { more: [] };
      get('search/' + u.file + '-shown.json', config.search[u.file][1]).then(JSON.parse).then(function (d) {
        var read = function (s) { return s.replace(/[\u0080-\u07ff]/g, function (c) { return has(d.tags, c) ? d.tags[c] : c; }); };
        var open = function (v) { return Array.isArray(v) ? v.map(function (p) { return Array.isArray(p) ? [read(d.math[p[0]]), p[1]] : p; }) : v; };
        var got = [];
        f.units = d.units.map(function (x, i) { return { get bodyParts() { return open(x.bodyParts); }, get titleParts() { return open(x.titleParts); }, get whereParts() { return open(x.whereParts); }, get lead() { return open(x.lead); } }; });
        f.more.forEach(function (g) { if (got.indexOf(g) < 0) { got.push(g); g(); } });
      }).catch(function () { delete forms[u.file]; });
    }
    if (more) f.more.push(more);
    return null;
  }

  /* ---------------------------------------------------------------- the start */

  function start(book) {
    var id = hashId(), st = history.state && history.state.reader, nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var ids = [id];
    if (st && nav && nav.type === 'back_forward') ids.push(st.at, st.focus && st.focus.id);
    mark('the gate starts');
    if (window.matchMedia && matchMedia('(max-width: 640px)').matches) root.style.setProperty('--reader-bar-h', '70px');       /* the bar with both its lines */
    var need = readyAll(ids, true);
    function go() {
      var s = doc.getElementById('part-opening');
      if (s) s.remove();
      running = true;
      mark('the reader starts');
      book();
      complete = true;
      mark('the reader has started');
      if (skips) { follow(); settle(); moving(); }
      afterwards.forEach(function (f) { f(); });
      afterwards = [];
      begins();
    }
    if (!need) { go(); return; }
    begin(id);
    var faces = doc.fonts && doc.fonts.load ? Promise.all([doc.fonts.load('1em "QH Garamond"'), doc.fonts.load('1em "QH Garamond Math"', '\u2211')]) : null;
    need.then(function () { mark('the passage is in the page'); return Promise.race([faces, new Promise(function (f) { setTimeout(f, 1500); })]).catch(function () {}); }).then(function () { over(); go(); }, function () {
      over();
      /* Nothing of the passage came. The chapter's head says so and offers to try again; the contents stay within reach. */
      var name = partNamed(id), host = name && doc.getElementById(name);
      if (!host) { go(); failed(id, function () { location.reload(); }); return; }
      say(host, title(name) + ' could not be loaded.', function () { start(book); });
      var leave = function () { if (hashId() === id) return; window.removeEventListener('hashchange', leave); if (!running) start(book); };
      window.addEventListener('hashchange', leave);
      window.addEventListener('online', function () { if (!running) start(book); }, { once: true });
    });
  }
  Object.keys(config.parts).forEach(function (n) { var h = doc.getElementById(n); if (h) say(h, ''); });

  /* The longer survey stands in the middle of the title page: it comes when the reader comes near it. */
  function begins() {
    ['longer-survey'].forEach(function (name) {
      var host = has(config.parts, name) && doc.getElementById(name);
      if (!host || !window.IntersectionObserver) return;
      var o = new IntersectionObserver(function (e) {
        if (!e.some(function (x) { return x.isIntersecting; })) return;
        o.disconnect();
        part(name).catch(function () {});
      }, { rootMargin: '1400px 0px' });
      o.observe(host);
      /* and in any case once the title page has been open for a while: it belongs to what is found and printed there */
      setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(function () { part(name).catch(function () {}); }); else part(name).catch(function () {}); }, 4000);
    });
  }
  var self = { table: table, site: site, fits: fits, here: here, start: start, when: when, named: named, ready: ready, partNamed: partNamed,
           after: function (f) { if (running) f(); else afterwards.push(f); },
           owner: function (id) { return has(owners, id) ? owners[id] : null; },
           words: words, files: function () { return files; }, shown: shown, searching: searching, state: state };
  /* holding: the reader's program tells which passage it holds in its place; put: where the page was last moved to here */
  self.holding = null;
  self.put = function () { return put; };
  return self;
})();
window.QH_PARTS = QH_PARTS;
QH_PARTS.start(function () {
/* A chosen cross-volume passage is a current reading even when its ID also names a saved notice. */
(function () {
  'use strict';
  const store = 'qh-selected-bookmark-destination';
  const bookPage = /\/(?:index|reference|atlas)\.html$/;
  function remember(target) {
    if (target.origin !== location.origin || !target.hash || !bookPage.test(target.pathname) ||
        target.pathname === location.pathname) return;
    try { sessionStorage.setItem(store, target.href); } catch (_) {}
  }
  try {
    const match = sessionStorage.getItem(store);
    sessionStorage.removeItem(store);
    if (match === location.href && location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      history.replaceState(Object.assign({}, history.state, {bookAddressChoice:id}), '', location.href);
    }
  } catch (_) {}
  // An exact historical alias may cross to a physical ID whose own older entry carries a notice.
  const table=QH_PARTS.table;
  let incoming=location.hash.slice(1);
  try { incoming=decodeURIComponent(incoming); } catch (_) {}
  const exact=table.routes[incoming];
  if(typeof exact==='string'){
    const target=new URL(exact,location.href);
    target.search=location.search;
    remember(target);
  }
  document.addEventListener('click', function (event) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    if (link.closest('.bookmark-message') || link.closest('main[data-reader]')) remember(new URL(link.href));
  }, true);
  document.addEventListener('qh:leave', function (event) {
    if (event.detail && event.detail.how !== 'replace' && event.detail.url) remember(new URL(event.detail.url, location.href));
  });
})();
(function () {
  'use strict';
  const map = QH_PARTS.table;
  function install(node) {
    if (!(node instanceof Element) || !node.matches('.bookmark-message')) return;
    const reasons=map.mathNotices && map.mathNotices[node.dataset.fragment];
    if (reasons) {
      const list=node.querySelector('ul');
      for (const text of reasons) {
        const p=document.createElement('p');p.textContent=text;node.insertBefore(p,list);
      }
    }
    // The current reader has already navigated and opened the mathematical cell.
    // Its document-level outside-click handler must not dismiss that same selection.
    for (const link of node.querySelectorAll('a[href]')) {
      link.addEventListener('click', function (event) {
        if (event.defaultPrevented) event.stopPropagation();
      });
    }
  }
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) install(node);
  }).observe(document.body,{subtree:true,childList:true});
})();

/* Follow a current Atlas citation through the reader's own reveal and history operation. */
(function () {
  'use strict';
  const map = QH_PARTS.table;
  if (map.page !== 'atlas.html') return;
  const local = QH_PARTS.here;
  window.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest && event.target.closest('a[href^="#"]');
    const atlas = link && link.closest('main[data-reader] [data-atlas-mount]');
    if (!atlas || link.target || link.hasAttribute('download')) return;
    const target = new URL(link.href, location.href);
    let id;
    try { id = decodeURIComponent(target.hash.slice(1)); } catch (_) { return; }
    if (!local.has(id) || !Array.isArray(map.routes[id])) return;
    const object = document.getElementById(id);
    if (!object || !atlas.contains(object)) return;
    // The Atlas has already recorded which link activated its card. Ask the
    // normal reader to push and reveal that choice before the browser creates
    // an unmarked hash entry which would mean an incoming saved address.
    const action = new CustomEvent('qh:navigate', {bubbles:true, cancelable:true, detail:{id:id}});
    if (link.dispatchEvent(action)) return;
    event.preventDefault();
    if (location.hash === target.hash && location.search !== target.search) {
      history.replaceState(history.state, '', target.href);
    }
  });
})();

/* A saved Atlas claim initially belongs to its visible notice. Choosing it opens the current card. */
(function () {
  'use strict';
  const map=QH_PARTS.table;
  if(map.page!=='atlas.html')return;
  let frame=0;
  let foldedForNotice=null;
  function active(){
    const panel=document.querySelector('.bookmark-message[data-notice="predecessor"]');
    if(!panel)return null;
    const id=panel.dataset.fragment;
    let hash;
    try{hash=decodeURIComponent(location.hash.slice(1));}catch(_){return null;}
    const claim=document.getElementById(id);
    if(hash!==id || history.state?.bookAddressChoice===id || !claim?.matches('[data-atlas-mount] article[data-claim-id], [data-atlas-mount] article[data-claim-id] h5.atlas-claim-title'))return null;
    return panel;
  }
  function expose(){
    frame=0;
    const panel=active();
    if(!panel)return;
    // The narrow Atlas presents its current article as a sheet over the page.
    // Its existing close action restores normal page interaction without changing the address.
    const close=document.querySelector('[data-atlas-mount] .atlas-pane-close');
    if(!matchMedia('(min-width: 1000px)').matches && close && close.getClientRects().length){
      foldedForNotice=panel.dataset.fragment;
      close.click();
    }
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start',behavior:'instant'});
  }
  function schedule(){
    const panel=active();
    if(!panel || frame)return;
    // A browser can restore the document scroll after popstate, and an Atlas
    // row can still be moving. Keep the existing notice under the reader bar
    // for as long as it owns this address, including during those movements.
    panel.style.position='sticky';
    panel.style.top='var(--reader-bar-h, 4em)';
    panel.style.zIndex='99';
    frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(expose);});
  }
  // The native component's cancelable reveal would start a second, smooth
  // scroll to the claim. The historical notice owns this arrival until its
  // continuation is chosen. Normal citation and chosen-state reveals pass through.
  document.addEventListener('qh:reveal',event=>{
    const panel=active();
    if(!panel || event.detail?.id!==panel.dataset.fragment || event.target!==document.getElementById(panel.dataset.fragment))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    schedule();
  },true);
  // Cold navigation can finish laying out the Atlas after the history handler
  // inserts its notice. Wait for the native reveal and font/layout milestones.
  new MutationObserver(records=>{
    if(records.some(record=>Array.from(record.addedNodes).some(node=>node.nodeType===1 && node.matches('.bookmark-message'))))schedule();
  }).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',()=>{schedule();document.fonts?.ready.then(schedule);},{once:true});
  window.addEventListener('pageshow',schedule);
  window.addEventListener('load',schedule,{once:true});
  window.addEventListener('popstate',()=>{
    schedule();
    const id=history.state?.bookAddressChoice;
    if(!id || id!==foldedForNotice)return;
    requestAnimationFrame(()=>{
      const claim=document.getElementById(id);
      if(history.state?.bookAddressChoice!==id || !claim?.matches('article[data-claim-id]'))return;
      const sheet=claim.closest('#atlas-full');
      if(sheet?.classList.contains('is-closed')){
        claim.dispatchEvent(new CustomEvent('qh:reveal',{bubbles:true,cancelable:true,detail:{id:id}}));
      }
      foldedForNotice=null;
    });
  },true);
})();

/* A claim title is a separate physical address inside the native Atlas card. */
(function () {
  'use strict';
  const atlas = document.querySelector('main[data-reader] [data-atlas-mount]');
  if (!atlas) return;
  function card(title) {
    if (!title || !title.matches('h5.atlas-claim-title[id]')) return null;
    const article = title.closest('article[data-claim-id]');
    return article && title.id === article.id+'--h' &&
      article.id === 'atlas-c-'+article.dataset.claimId && atlas.contains(article) ? article : null;
  }
  function selected(title) {
    const notice = document.querySelector('.bookmark-message');
    return !notice || notice.dataset.fragment !== title.id;
  }
  function openCard(article) {
    return !article.dispatchEvent(new CustomEvent('qh:reveal',{
      bubbles:true,cancelable:true,detail:{id:article.id}
    }));
  }
  document.addEventListener('qh:reveal',function (event) {
    const title = event.target, article = card(title);
    if (!article || event.detail?.id !== title.id || !selected(title)) return;
    if (openCard(article)) {
      event.preventDefault();
      event.stopPropagation();
    }
  },true);
  function restore() {
    let id;
    try { id=decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    const title=document.getElementById(id), article=card(title);
    if (article && selected(title) && (article.hidden || article.closest('#atlas-full')?.classList.contains('is-closed'))) {
      openCard(article);
    }
  }
  // The reader can restore its saved scroll position before it asks the component to reveal a node.
  function later() { requestAnimationFrame(restore); }
  window.addEventListener('popstate',later);
  window.addEventListener('pageshow',later);
  document.addEventListener('DOMContentLoaded',later,{once:true});
})();


/* A saved address may name both an old passage and a physical paragraph in the current book. */
(function () {
  'use strict';
  const map = QH_PARTS.table;
  if (map.page !== 'index.html' && map.page !== 'reference.html') return;
  const local = QH_PARTS.here;
  function keepChoiceInView(panel) {
    if (!panel.matches('.bookmark-message[data-notice="predecessor"]')) return;
    const fragment = panel.dataset.fragment;
    if (!local.has(fragment) || history.state?.bookAddressChoice === fragment) return;
    // The browser can still scroll to the literal fragment after the native reader
    // has laid out its chapter. Keep the existing choice in view during that scroll.
    panel.style.position = 'sticky';
    panel.style.top = 'var(--reader-bar-h, 4em)';
    panel.style.zIndex = '99';
    panel.focus({preventScroll:true});
  }
  new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) keepChoiceInView(node);
      }
    }
  }).observe(document.body, {childList:true});
})();
/* Resolve an incoming book address before the split reader restores the place and its search. */
(function () {
  'use strict';
  const data = QH_PARTS.table;
  const main = document.querySelector('main[data-reader]');
  const local = QH_PARTS.here;
  const runtime = new Set(data.runtime);
  const incomingQuery = location.search;
  let note = null;
  let pending = '';
  function fragment() {
    const hash = location.hash.slice(1);
    try { return decodeURIComponent(hash); } catch (error) { return hash; }
  }
  function clear() {
    if (note) {
      const next = note.nextElementSibling;
      if (next && next.hasAttribute('data-bookmark-margin')) { next.style.scrollMarginTop = ''; next.removeAttribute('data-bookmark-margin'); }
      note.remove();
    }
    note = null;
  }
  function rememberChoice(id) {
    if (!history.state || history.state.bookAddressChoice !== id) {
      history.replaceState(Object.assign({}, history.state, { bookAddressChoice: id }), '', location.href);
    }
  }
  function url(href) {
    const u = new URL(href, location.href);
    u.search = location.search;
    return u;
  }
  function go(href) {
    const target = url(href);
    if (target.pathname === location.pathname ||
        (main && data.page === 'index.html' && location.pathname.endsWith('/') &&
         target.pathname === location.pathname + 'index.html')) {
      const here = new URL(location.href);
      here.hash = target.hash;
      history.replaceState(history.state, '', here.href);
      return;
    }
    if (pending === target.href) return;
    pending = target.href;
    location.replace(target.href);
  }
  /* Whether a related location is the passage the address names, here on this page. */
  function isHere(href, id) {
    const u = url(href);
    const samePage = u.pathname === location.pathname ||
      (data.page === 'index.html' && location.pathname.endsWith('/') && u.pathname === location.pathname + 'index.html');
    let h;
    try { h = decodeURIComponent(u.hash.slice(1)); } catch (error) { h = u.hash.slice(1); }
    return samePage && h === id;
  }
  function hostFor(id) {
    if (!main || data.page === 'atlas.html' || !local.has(id)) return null;
    const target = document.getElementById(id);
    if (!target || target === main || !main.contains(target)) return null;
    if (target.closest('.cell-note, [data-atlas-mount], dialog, #card')) return null;
    for (let n = target; n && n !== main; n = n.parentElement) {
      if (n.hidden && n.getAttribute('hidden') !== 'until-found') return null;
    }
    const block = target.closest('p, li, h1, h2, h3, h4, h5, h6, figure, .mg-figure, .mg-display, .mg-env, nav, section, article, header, table') || target;
    return main.contains(block) && block !== main ? block : null;
  }
  function show(id, entry, reason) {
    if (note && note.dataset.fragment === id) return;
    clear();
    note = document.createElement('aside');
    note.className = 'reader-notice bookmark-message';
    note.dataset.notice = Array.isArray(entry) ? 'predecessor' : 'unknown';
    note.dataset.fragment = id;
    note.tabIndex = -1;
    note.setAttribute('aria-label', 'Bookmark');
    const p = document.createElement('p');
    p.textContent = reason || (!Array.isArray(entry) ? 'The destination for #' + id + ' is unavailable in this book.' :
      entry[0] === 'ambiguous' ? 'This saved address can refer to different passages. Choose a passage below.' :
      'This saved address names a changed passage. Its exact text is unavailable here. The related locations are listed below.');
    note.append(p);
    if (Array.isArray(entry)) {
      const ul = document.createElement('ul');
      entry.slice(1).forEach(href => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        const dest = url(href);
        a.setAttribute('href', !location.search && href.startsWith('#') ? href : dest.href);
        a.textContent = data.labels[href] || 'Open the passage';
        a.addEventListener('click', function (event) {
          if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (main && dest.pathname === location.pathname) {
            const target = decodeURIComponent(dest.hash.slice(1));
            clear();
            const handled = !document.dispatchEvent(new CustomEvent('qh:navigate', {
              cancelable: true, detail: { id: target }
            }));
            if (handled && fragment() === target) {
              // Native navigation can close a shared search. Retain the complete arriving
              // query in this selected entry while leaving the old notice in Back history.
              if (location.search !== dest.search) history.replaceState(history.state, '', dest.href);
              return;
            }
          }
          location.assign(dest.href);
        });
        li.append(a); ul.append(li);
      });
      note.append(ul);
    }
    // The notice can be put away; and it is held under the bar only while the page settles at the address: once the
    // reader scrolls on, it stays at the top of the page and scrolls away with it.
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'reader-notice-close bookmark-close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '\u00d7';
    close.addEventListener('click', () => { const was = note; clear(); if (was && main) main.focus({ preventScroll: true }); });
    note.append(close);
    const parent = main || document.querySelector('main');
    // A notice about an address that also names a passage of this page stands in the flow just above that passage, so
    // that it is read with the passage and scrolls away with it; any other notice stands at the head of the page.
    const host = hostFor(id);
    if (host) {
      note.classList.add('bookmark-message-inline');
      if (host.parentElement === main) host.prepend(note); /* a whole place (the contents): at its head, on its own edge */
      else {
        host.before(note);
        host.dataset.bookmarkMargin = '';
        host.style.scrollMarginTop = 'calc(var(--reader-bar-h, 4em) + ' + (note.offsetHeight + 16) + 'px)';
      }
    } else parent.before(note);
    const current = note;
    const SCROLL_KEYS = new Set(['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', ' ', 'End', 'Home']);
    const release = (event) => {
      if (event.type === 'keydown' && (!SCROLL_KEYS.has(event.key) || current.contains(event.target))) return;
      ['wheel', 'touchmove', 'keydown'].forEach(t => window.removeEventListener(t, release, true));
      if (current.isConnected) current.style.position = 'static';
    };
    ['wheel', 'touchmove', 'keydown'].forEach(t => window.addEventListener(t, release, { capture: true, passive: true }));
    requestAnimationFrame(() => {
      if (current === note && !document.querySelector('dialog[open]')) current.scrollIntoView({ block: 'start' });
    });
  }
  function filterAddress(id) {
    return id === 'examples-filter-note' && data.page === 'reference.html' && runtime.has(id);
  }
  function syncFilter(id) {
    const control = document.getElementById(id);
    if (control && !control.hidden) { clear(); return; }
    if (control || document.readyState !== 'loading') {
      show(id, null, 'The “Show all” control is unavailable while no status filter is active.');
    }
  }
  function route(event) {
    pending = '';
    const id = fragment();
    if (!id) {
      clear();
      if (!main) go(data.book);
      return;
    }
    if (filterAddress(id)) { syncFilter(id); return; }
    if (history.state && history.state.bookAddressChoice === id && main) { clear(); return; }
    const own = Object.prototype.hasOwnProperty.call(data.routes, id);
    if (!own && main && (local.has(id) || runtime.has(id))) { clear(); return; }
    const entry = own ? data.routes[id] : null;
    if (typeof entry === 'string') { clear(); go(entry); return; }
    // A notice whose only related location is the passage the address names, here on this page, would point the
    // reader to the passage already in front of them: the reader arrives at the passage without it.
    if (Array.isArray(entry) && entry[0] !== 'ambiguous' && entry.length > 1 && main && local.has(id) &&
        entry.slice(1).every(href => isHere(href, id))) { clear(); return; }
    show(id, entry);
    if (event) event.stopImmediatePropagation();
  }
  // A companion's native fallback tries the book for every unknown hash. Keep the
  // address on its actual page while an unavailable or changed-passage notice is open.
  document.addEventListener('qh:leave', e => {
    if (pending || (note && fragment() === note.dataset.fragment && e.detail && e.detail.how === 'replace')) {
      e.preventDefault();
    }
  }, true);
  document.addEventListener('qh:unknown-anchor', e => {
    if (note && e.detail && e.detail.id === note.dataset.fragment) e.preventDefault();
  }, true);
  document.addEventListener('qh:state', () => {
    const id = fragment();
    if (note && id !== note.dataset.fragment) clear();
    if (filterAddress(id)) { syncFilter(id); return; }
    // The native reader pushes its own history entry when a citation or its preview
    // opens the current object. Preserve that choice when the reader uses Forward.
    if (!note && local.has(id) && Array.isArray(data.routes[id])) rememberChoice(id);
  });
  document.addEventListener('click', e => {
    if (!main || e.defaultPrevented || e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.closest('.bookmark-message, .reader-results') || a.target || a.hasAttribute('download')) return;
    const dest = new URL(a.getAttribute('href'), location.href);
    let id;
    try { id = decodeURIComponent(dest.hash.slice(1)); } catch (error) { id = dest.hash.slice(1); }
    // A citation in the current text uses the current object's ID, even if a saved
    // address from another context needs a choice on entry.
    if (!id || local.has(id)) return;
    if (runtime.has(id)) return;
    // The native reader cancels an unrecognised in-page href before hashchange. Let
    // this actual navigation create the history entry even for an unavailable address.
    e.preventDefault();
    e.stopImmediatePropagation();
    if (dest.href === location.href) route(); else location.assign(dest.href);
  }, true);
  window.addEventListener('popstate', route, true);
  window.addEventListener('hashchange', route, true);
  window.addEventListener('pageshow', e => { if (e.persisted) route(); });
  route();
  const initialPlace = fragment();
  // Some split runtimes record their initial place before reopening a shared query.
  // Restore the actual incoming parameters once, after their synchronous startup.
  QH_PARTS.after(() => {
    if (filterAddress(fragment())) syncFilter(fragment());
    if (!main || pending || fragment() !== initialPlace || location.search === incomingQuery) return;
    const u = new URL(location.href);
    u.search = incomingQuery;
    history.replaceState(history.state, '', u.href);
  });
})();
/* The reader of the monograph.

   Without this script the page is the whole book in reading order, and its contents links work. With it, the page
   shows one place at a time: the title page with the contents, one chapter, or one part of the reference (the
   glossary, the atlas). The places not shown carry hidden="until-found", so the browser's own find still reaches them,
   and the reader follows it there. The script adds a reading bar (where the reader is, the previous and next chapter,
   the contents and the search), the contents as a panel, a reminder for each cross-reference that keeps the reader's
   place, and a search over the chapters and the reference in which the chapters come first.

   Every change of place is an entry in the browser's history, and the entry being left keeps where the reader was and
   which control had focus, so that Back and Forward return to both. A search that led to a result is kept in the entry
   it was made in: Back reopens it with focus on the result chosen.

   It reads the page as served: [data-reader] on the main element, [data-reader-front], [data-reader-toc],
   article[data-chapter] chapters, section[data-section] sections, environments ([data-env], [data-result], div[data-term]),
   figure[data-figure] figures and diagrams, [data-reference] parts and a[href] cross-references (a[data-ref] names one
   explicitly). A component may give its own elements data-chapter or data-section values; only an article is a chapter
   and only a section element a section. Components such as the atlas keep their own state and
   speak to the page through events: qh:navigate (asks the page to show a place), qh:unknown-anchor (claims an
   address), qh:content-changed (new words to search); the page tells them of a change of place with qh:chapter and
   qh:state, and asks one to show a place of its own with qh:reveal.

   It adds no words of its own beyond the interface words below, which the page may replace (data-label-<key> on
   [data-reader]), and no styles: what it shows is marked by classes and attributes, and two measures are given as
   custom properties (--reader-bar-h on the root, --peek-x and --peek-y on the reminder). Nothing is sent anywhere; the
   reader's place is kept on this device only. */
(function () {
  'use strict';
  var doc = document;
  var main = doc.querySelector('[data-reader]');
  if (!main || main.hasAttribute('data-reader-on')) return;
  main.setAttribute('data-reader-on', '');
  var root = doc.documentElement;

  /* ------------------------------------------------------------------ small tools */

  function all(selector, context) { return Array.prototype.slice.call((context || doc).querySelectorAll(selector)); }
  function media(query) { return !!(window.matchMedia && window.matchMedia(query).matches); }
  function plainClick(event) { return !(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey); }
  function element(tag, className, text) {
    var n = doc.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function stored(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function keep(key, value) {
    try {
      if (value == null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value);
    } catch (e) { /* storage refused: the place is simply not kept */ }
  }
  function sessionGet(key) { try { return window.sessionStorage.getItem(key); } catch (e) { return null; } }
  function sessionSet(key, value) {
    try {
      if (value == null) window.sessionStorage.removeItem(key); else window.sessionStorage.setItem(key, value);
    } catch (e) { /* refused */ }
  }
  function fire(target, name, detail, cancelable) {
    var event;
    try { event = new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }); } catch (e) { return true; }
    return target.dispatchEvent(event);
  }
  function editable(el) {
    return !!(el && el.closest && el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
  }
  function later(fn) { (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(fn); }

  /* The interface words. The page may give its own for any key: data-label-<key> on [data-reader]. */
  var WORDS = {
    'reading': 'Reading',
    'front': 'Title page',
    'contents': 'Contents',
    'part': 'Part {n}',
    'chapter': 'Chapter {n}',
    'chapter-of': 'Chapter {n} of {total}',
    'reference': 'Reference',
    'previous': 'Previous',
    'next': 'Next',
    'begin': 'Begin',
    'return': 'Back to the text',
    'previous-chapter': 'Previous chapter: {title}',
    'next-chapter': 'Next chapter: {title}',
    'begin-chapter': 'Begin with chapter {n}: {title}',
    'return-to': 'Back to the text: {title}',
    'search': 'Search',
    'search-label': 'Search the chapters and the reference',
    'search-placeholder': 'Search the book',
    'search-in': 'Search in',
    'all': 'All',
    'chapters': 'Chapters',
    'best': 'Best match',
    'none': 'No results.',
    'one': '1 result.',
    'many': '{n} results.',
    'too-short': 'Type at least two letters or digits.',
    'more-in': '{k} more in {where}',
    'in-formula': 'in a formula',
    'formula-in-source': 'Formula in source',
    'formula-as-tex': 'Formula: {tex}',
    'kind-chapter': 'Chapter',
    'kind-section': 'Section',
    'kind-text': 'Passage',
    'kind-figure': 'Figure',
    'kind-gloss': 'Glossary entry',
    'kind-unit': 'Atlas entry',
    'kind-heading': 'Heading',
    'kind-definition': 'Definition', 'kind-theorem': 'Theorem', 'kind-lemma': 'Lemma',
    'kind-proposition': 'Proposition', 'kind-corollary': 'Corollary', 'kind-result': 'Result',
    'kind-claim': 'Claim', 'kind-consequence': 'Consequence', 'kind-example': 'Example',
    'kind-counterexample': 'Counterexample', 'kind-conjecture': 'Conjecture', 'kind-heuristic': 'Heuristic',
    'kind-open-problem': 'Open problem', 'kind-open-question': 'Open question', 'kind-proof': 'Proof',
    'kind-proof-sketch': 'Proof sketch', 'kind-construction': 'Construction', 'kind-remark': 'Remark',
    'kind-notation': 'Notation', 'kind-convention': 'Convention', 'kind-introduction': 'Introduction',
    'close': 'Close',
    'go-to': 'Go to {where}',
    'define-kind': 'Definition',
    'define-go': 'Read the definition',
    'define-go-here': 'Show the definition on this screen',
    'define-reference': 'Reference',
    'define-equation': 'Equation {n}',
    'define-text': 'Definition in the text',
    'define-return': 'Back to “{term}”',
    'proof-skip': 'Skip to the end of the proof',
    'unknown': 'This book has no place with the address {address}.',
    'changed-address': 'This saved address names a changed passage. Its location is available below.',
    'ambiguous-address': 'This saved address can refer to different passages. Choose from the available locations.',
    'search-for': 'Search for “{words}”',
    'resume': 'You were reading {title}.',
    'resume-go': 'Continue reading',
    'route': '{route} route, step {i} of {n}',
    'theme': 'Switch between light and dark',
    'index-failed': 'Part of the book could not be searched. The search goes on when the internet connection is back.',
    'index-coming': 'Still searching: {k} of {n} parts of the book so far.',
    'leave-route': 'Leave this route'
  };
  function word(key) {
    var v = main.getAttribute('data-label-' + key);
    return v != null && v !== '' ? v : WORDS[key];
  }
  function fill(text, values) {
    return String(text).replace(/\{(\w+)\}/g, function (m, k) { return values[k] == null ? '' : String(values[k]); });
  }
  function roman(n) {
    var out = '';
    [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'],
     [5, 'V'], [4, 'IV'], [1, 'I']].forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  }

  /* Reader-visible text of an element, formulae given by their symbols (or left out). Parts matching skip inside it are
     left out; the element itself is never skipped. */
  var BLOCK = /^(p|div|li|dt|dd|h[1-6]|article|section|header|footer|aside|nav|ul|ol|dl|table|tr|td|th|figure|figcaption|blockquote|pre|summary|details)$/;
  function textOf(el, skip, noMath) {
    if (!el) return '';
    var out = [];
    (function walk(n, top) {
      if (n.nodeType === 3) { out.push(n.nodeValue); return; }
      if (n.nodeType !== 1) return;
      if (!top && skip && n.matches(skip)) return;
      if (!top && n.hasAttribute('data-reader-skip')) return; /* the reader's own controls are not the book's words */
      var tag = n.localName;
      if (tag === 'svg' || tag === 'annotation' || tag === 'script' || tag === 'style' || tag === 'template' || (noMath && tag === 'math')) return;
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c, false);
      if (BLOCK.test(tag)) out.push(' ');
    })(el, true);
    return out.join('').replace(/\s+/g, ' ').trim();
  }
  /* The TeX of the formulae in an element (from their annotations), leaving out those inside parts matching skip. */
  function texOf(el, skip) {
    if (!el) return '';
    return all('annotation', el).filter(function (a) {
      if (!skip) return true;
      var s = a.parentNode && a.parentNode.closest(skip);
      return !s || s === el || !el.contains(s);
    }).map(function (a) { return a.textContent; }).join(' ');
  }
  /* A copy for showing elsewhere: formulae and links kept, ids, controls and interactive figures removed. */
  function cleanCopy(node, tag) {
    var copy = node.cloneNode(true);
    all('script, style, template, button, input, select, textarea, figure[data-figure], [hidden], .anchor-sr, [data-reader-skip]', copy)
      .forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    all('[data-definition-near]', copy).forEach(function (n) { n.removeAttribute('data-definition-near'); });
    copy.removeAttribute('data-definition-near');
    all('[id]', copy).forEach(function (n) { n.removeAttribute('id'); });
    all('[tabindex]', copy).forEach(function (n) { n.removeAttribute('tabindex'); });
    all('[aria-labelledby], [aria-describedby], [aria-controls]', copy).forEach(function (n) {
      n.removeAttribute('aria-labelledby'); n.removeAttribute('aria-describedby'); n.removeAttribute('aria-controls');
    });
    all('details', copy).forEach(function (d) { d.open = true; });
    copy.removeAttribute('id');
    copy.removeAttribute('tabindex');
    copy.removeAttribute('data-current');
    copy.removeAttribute('data-revealed');
    if (tag) {
      var wrap = element(tag, copy.className || null);
      while (copy.firstChild) wrap.appendChild(copy.firstChild);
      return wrap;
    }
    return copy;
  }
  /* Between two parts of a copied heading that touch (a number set as an element, then the title), a space. */
  function spaceParts(node) {
    for (var k = node.firstChild; k && k.nextSibling; k = k.nextSibling) {
      if (k.nodeType === 1 && k.nextSibling.nodeType === 1) node.insertBefore(doc.createTextNode(' '), k.nextSibling);
    }
    return node;
  }
  /* A copy of a title for one line: formulae kept, links and controls unwrapped or removed. */
  function inlineCopy(el) {
    var span = doc.createElement('span');
    if (!el) return span;
    var copy = el.cloneNode(true);
    all('svg, .anchor-sr, button, script, style', copy).forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    all('a', copy).forEach(function (n) {
      while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n);
      n.parentNode.removeChild(n);
    });
    all('[id]', copy).forEach(function (n) { n.removeAttribute('id'); });
    while (copy.firstChild) span.appendChild(copy.firstChild);
    return spaceParts(span);
  }

  /* ------------------------------------------------------------------ the book as served */

  var front = main.querySelector('[data-reader-front]');
  var toc = main.querySelector('[data-reader-toc]');
  var CHAPTER = 'article[data-chapter]';
  var SECTION = 'section[data-section]';
  var REFERENCE = 'section[data-reference], div[data-reference], article[data-reference]';
  var chapters = all(CHAPTER, main).filter(function (c) { return !!c.id && !(c.parentNode && c.parentNode.closest && c.parentNode.closest(CHAPTER)); });
  var references = all(REFERENCE, main).filter(function (r) { return !!r.id && !r.closest(CHAPTER) && !(r.parentNode && r.parentNode.closest && r.parentNode.closest(REFERENCE)); });
  function isChapter(el) { return chapters.indexOf(el) >= 0; }
  function isPart(el) { return references.indexOf(el) >= 0; }
  function isSection(el) { return !!el && el.nodeType === 1 && el.matches(SECTION); }
  var places = chapters.concat(references);
  var partIds = [];
  chapters.forEach(function (c) {
    var p = c.getAttribute('data-part');
    if (p && partIds.indexOf(p) < 0) partIds.push(p);
  });
  var bookTitle = front && front.querySelector('h1') ? textOf(front.querySelector('h1')) : '';
  /* The number of chapters in the book, which the page may give when it serves only some of them. */
  var chapterTotal = +(main.getAttribute('data-chapter-count') || 0) || chapters.length;
  var hoverCapable = media('(hover: hover) and (pointer: fine)');
  /* A place not shown waits hidden until found, where the browser can find text in it; elsewhere it is simply hidden. */
  var UNTIL = 'onbeforematch' in doc.documentElement ? 'until-found' : '';

  function chapterHeading(c) { return (c && (doc.getElementById(c.id + '-h') || c.querySelector('h2, h1'))) || null; }
  function sectionHeading(s) {
    if (!s) return null;
    if (/^h[1-6]$/.test(s.localName)) return s;
    var h = doc.getElementById(s.id + '-h');
    if (h && s.contains(h)) return h;
    for (var c = s.firstElementChild; c; c = c.nextElementSibling) if (/^h[2-6]$/.test(c.localName)) return c;
    return s.querySelector('h3, h4, h5, h6');
  }
  function referenceHeading(r) {
    var by = r && r.getAttribute('aria-labelledby');
    return (by && doc.getElementById(by.split(/\s+/)[0])) || (r && r.querySelector('h2, h1')) || null;
  }
  function chapterNumber(c) { return c.getAttribute('data-number') || String(chapters.indexOf(c) + 1); }
  /* A heading's words: the text of its parts with a space where one part ends and the next begins, so that a number
     the page sets as an element of its own ("1.1") stays apart from the title it numbers. */
  function headingText(h) {
    if (!h) return '';
    var out = [];
    for (var k = h.firstChild; k; k = k.nextSibling) {
      if (k.nodeType === 3) out.push(k.nodeValue);
      else if (k.nodeType === 1) out.push(' ' + textOf(k) + ' ');
    }
    return out.join('').replace(/\s+/g, ' ').trim();
  }
  /* A chapter's title without its number: the heading's parts after a first element that holds only the chapter's
     number (the page may set it apart: "1" beside "Boundary observables and reconstruction"). */
  function chapterTitleParts(c) {
    var h = chapterHeading(c);
    if (!h) return { h: null, nodes: [], dropped: false };
    var n = chapterNumber(c);
    var nodes = [];
    var dropped = false;
    for (var k = h.firstChild; k; k = k.nextSibling) {
      if (!dropped && k.nodeType === 1 && !nodes.some(function (x) { return x.nodeType === 1 || x.nodeValue.trim(); })) {
        var tx = textOf(k).replace(/[.:·]$/, '').trim();
        if (tx === n || tx === roman(+n) || tx === fill(word('chapter'), { n: n })) { dropped = true; continue; }
      }
      nodes.push(k);
    }
    return { h: h, nodes: nodes, dropped: dropped };
  }
  function chapterTitle(c) {
    var parts = chapterTitleParts(c);
    if (!parts.h) return '';
    if (!parts.dropped) return headingText(parts.h);
    return parts.nodes.map(function (k) { return k.nodeType === 3 ? k.nodeValue : k.nodeType === 1 ? ' ' + textOf(k) + ' ' : ''; })
      .join('').replace(/\s+/g, ' ').trim();
  }
  /* The element that holds a chapter's name alone, where the heading sets the number apart; else the heading. */
  function chapterNameEl(c) {
    var parts = chapterTitleParts(c);
    var els = parts.nodes.filter(function (k) { return k.nodeType === 1; });
    var words = parts.nodes.filter(function (k) { return k.nodeType === 3 && k.nodeValue.trim(); });
    return parts.dropped && els.length === 1 && !words.length ? els[0] : parts.h;
  }
  function chapterName(c) { return fill(word('chapter'), { n: chapterNumber(c) }) + ', ' + chapterTitle(c); }
  function placeOf(t) {
    if (!t || !main.contains(t)) return null;
    var p = t.closest(CHAPTER + ', ' + REFERENCE);
    while (p && places.indexOf(p) < 0) p = p.parentNode && p.parentNode.closest ? p.parentNode.closest(CHAPTER + ', ' + REFERENCE) : null;
    return p;
  }
  function onFront(t) { return !!t && ((front && front.contains(t)) || (toc && toc.contains(t))); }
  /* Whether an element is a place of the book this script shows (a place, inside one, or the title page). */
  function ours(t) { return !!t && t !== main && main.contains(t) && (!!placeOf(t) || onFront(t)); }
  /* Environments as the chapter renderer marks them: [data-env] with its class (definition, theorem, proof, …); a
     definition may also be served as [data-term] and any other result as [data-result]. */
  var ENV = '[data-env], div[data-term], section[data-term], div[data-result], section[data-result], aside[data-result]';
  var PROOF = '[data-env="proof"], [data-env="proof-sketch"]';
  function envKind(b) {
    return b.getAttribute('data-env') || (b.hasAttribute('data-term') ? 'definition' : 'result');
  }
  function envLabel(kind, status) {
    if (!kind || !WORDS['kind-' + kind]) return '';
    var label = word('kind-' + kind);
    if (status === 'proved') return 'Proved ' + label.toLowerCase();
    if (status === 'conditional') return 'Conditional ' + label.toLowerCase();
    if (status === 'conjecture' && kind !== 'conjecture') return 'Conjectural ' + label.toLowerCase();
    if (status === 'heuristic' && kind !== 'heuristic') return 'Heuristic ' + label.toLowerCase();
    if (status === 'open' && !/^open-/.test(kind)) return 'Open ' + label.toLowerCase();
    return label;
  }
  function envWords(kind, status) {
    return fold(envLabel(kind, status) + ' ' + (status || '').replace(/-/g, ' '));
  }
  /* The sections of a place: section[data-section] where the page wraps them, else its headings with an address. */
  function sectionMarks(place) {
    var wrapped = all(SECTION, place);
    if (wrapped.length) return wrapped;
    var own = isChapter(place) ? chapterHeading(place) : referenceHeading(place);
    return all('h2[id], h3[id], h4[id]', place).filter(function (h) { return h !== own && !h.closest(ENV + ', figure, nav, [data-reader-skip]'); });
  }
  function sectionOf(t) {
    if (!t || !t.closest) return null;
    var w = t.closest(SECTION);
    if (w) return w;
    var place = placeOf(t);
    if (!place || place.querySelector(SECTION)) return null;
    var found = null;
    sectionMarks(place).forEach(function (h) {
      if (h === t || (h.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) found = h;
    });
    return found;
  }
  function blockTitle(b) {
    if (!b) return null;
    var t = b.querySelector('[data-block-title]');
    if (t) return t;
    for (var c = b.firstElementChild; c; c = c.nextElementSibling) if (/^h[2-6]$/.test(c.localName)) return c;
    if (b.localName === 'figure') return null;
    return b.querySelector('dfn');
  }

  /* Old addresses the page maps to new ones: a JSON object {old id: new id} in script#reader-redirects. */
  var redirects = {};
  var predecessors = {};
  (function () {
    function readAddresses(id) {
      var s = doc.getElementById(id);
      if (!s) return {};
      try { return JSON.parse(s.textContent) || {}; } catch (e) { return {}; }
    }
    redirects = readAddresses('reader-redirects');
    predecessors = readAddresses('reader-predecessors');
  })();
  function predecessor(id) {
    return Object.prototype.hasOwnProperty.call(predecessors, id) ? predecessors[id] : null;
  }

  /* The book may keep parts of its reference in companion pages, loaded only when asked for. The map
     (script#reader-pages) names each page, its parts and every address in them; a companion page names the book in
     main[data-reader-book]. */
  var pagesMap = null;
  (function () {
    var s2 = doc.getElementById('reader-pages');
    if (!s2) return;
    try { pagesMap = JSON.parse(s2.textContent); } catch (e) { pagesMap = null; }
    if (!pagesMap || typeof pagesMap !== 'object' || !Array.isArray(pagesMap.pages)) pagesMap = null;
  })();
  var bookHref = main.getAttribute('data-reader-book') || (pagesMap && pagesMap.book) || '';
  var companion = main.hasAttribute('data-reader-book');
  var owners = null;
  function ownerOf(id) {
    if (!pagesMap) return null;
    if (!owners) {
      owners = {};
      pagesMap.pages.forEach(function (pg) {
        if (!pg || typeof pg.href !== 'string') return;
        (pg.parts || []).forEach(function (pt) { if (pt && pt.id) owners[pt.id] = pg.href; });
        (pg.ids || []).forEach(function (x) { owners[x] = pg.href; });
        (pg.aliases || []).forEach(function (x) { owners[x] = pg.href; });
      });
    }
    return Object.prototype.hasOwnProperty.call(owners, id) ? owners[id] : QH_PARTS.owner(id);
  }
  /* The address in another page for an id this page does not hold: its companion page, or (from a companion page) the
     book. */
  function externalHref(id) {
    if (!id || doc.getElementById(id)) return null;
    var page = ownerOf(id);
    if (page) return page + '#' + encodeURIComponent(id);
    if (companion && bookHref) return bookHref + '#' + encodeURIComponent(id);
    return null;
  }
  function samePage(url) {
    try {
      var u = new URL(url, location.href);
      return u.origin === location.origin && u.pathname === location.pathname;
    } catch (e) { return true; }
  }
  /* A page of the book that is not this one: the book itself or a companion page named in the map. */
  function bookPage(url) {
    if (!pagesMap || samePage(url)) return false;
    var name;
    try { name = new URL(url, location.href).pathname.split('/').pop(); } catch (e) { return false; }
    if (bookHref && name === bookHref.split('/').pop()) return true;
    return pagesMap.pages.some(function (pg) { return pg && typeof pg.href === 'string' && pg.href.split('/').pop() === name; });
  }

  /* Addresses for blocks that have none: the nearest id above, then -p and the block's number under it, given in the
     same order every time, so that an address given here holds on a later visit to the same text. */
  var editionParagraphTargets = {"ch11-boundary-insertions-and-the-physical-cap-p100":"ch11-boundary-insertions-and-the-physical-cap-p93","ch11-boundary-insertions-and-the-physical-cap-p101":"ch11-boundary-insertions-and-the-physical-cap-p94","ch11-boundary-insertions-and-the-physical-cap-p102":"ch11-boundary-insertions-and-the-physical-cap-p95","ch11-boundary-insertions-and-the-physical-cap-p103":"ch11-boundary-insertions-and-the-physical-cap-p96","ch11-boundary-insertions-and-the-physical-cap-p104":"ch11-boundary-insertions-and-the-physical-cap-p97","ch11-boundary-insertions-and-the-physical-cap-p105":"ch11-boundary-insertions-and-the-physical-cap-p98","ch11-boundary-insertions-and-the-physical-cap-p106":"ch11-boundary-insertions-and-the-physical-cap-p99","ch11-boundary-insertions-and-the-physical-cap-p107":"ch11-boundary-insertions-and-the-physical-cap-p100","ch11-boundary-insertions-and-the-physical-cap-p108":"ch11-boundary-insertions-and-the-physical-cap-p101","ch11-boundary-insertions-and-the-physical-cap-p109":"ch11-boundary-insertions-and-the-physical-cap-p102","ch11-boundary-insertions-and-the-physical-cap-p110":"ch11-boundary-insertions-and-the-physical-cap-p103","ch11-boundary-insertions-and-the-physical-cap-p111":"ch11-boundary-insertions-and-the-physical-cap-p104","ch11-boundary-insertions-and-the-physical-cap-p112":"ch11-boundary-insertions-and-the-physical-cap-p105","ch11-boundary-insertions-and-the-physical-cap-p113":"ch11-boundary-insertions-and-the-physical-cap-p106","ch11-boundary-insertions-and-the-physical-cap-p114":"ch11-boundary-insertions-and-the-physical-cap-p107","ch11-boundary-insertions-and-the-physical-cap-p115":"ch11-boundary-insertions-and-the-physical-cap-p108","ch11-boundary-insertions-and-the-physical-cap-p116":"ch11-boundary-insertions-and-the-physical-cap-p109","ch11-boundary-insertions-and-the-physical-cap-p72":"ch11-boundary-insertions-and-the-physical-cap-p117","ch11-boundary-insertions-and-the-physical-cap-p73":"ch11-boundary-insertions-and-the-physical-cap-p118","ch11-boundary-insertions-and-the-physical-cap-p74":"ch11-boundary-insertions-and-the-physical-cap-p119","ch11-boundary-insertions-and-the-physical-cap-p75":"ch11-boundary-insertions-and-the-physical-cap-p120","ch11-boundary-insertions-and-the-physical-cap-p76":"ch11-boundary-insertions-and-the-physical-cap-p121","ch11-boundary-insertions-and-the-physical-cap-p77":"ch11-boundary-insertions-and-the-physical-cap-p122","ch11-boundary-insertions-and-the-physical-cap-p78":"ch11-boundary-insertions-and-the-physical-cap-p123","ch11-boundary-insertions-and-the-physical-cap-p79":"ch11-boundary-insertions-and-the-physical-cap-p72","ch11-boundary-insertions-and-the-physical-cap-p80":"ch11-boundary-insertions-and-the-physical-cap-p73","ch11-boundary-insertions-and-the-physical-cap-p81":"ch11-boundary-insertions-and-the-physical-cap-p74","ch11-boundary-insertions-and-the-physical-cap-p82":"ch11-boundary-insertions-and-the-physical-cap-p75","ch11-boundary-insertions-and-the-physical-cap-p83":"ch11-boundary-insertions-and-the-physical-cap-p76","ch11-boundary-insertions-and-the-physical-cap-p84":"ch11-boundary-insertions-and-the-physical-cap-p77","ch11-boundary-insertions-and-the-physical-cap-p85":"ch11-boundary-insertions-and-the-physical-cap-p78","ch11-boundary-insertions-and-the-physical-cap-p86":"ch11-boundary-insertions-and-the-physical-cap-p79","ch11-boundary-insertions-and-the-physical-cap-p87":"ch11-boundary-insertions-and-the-physical-cap-p80","ch11-boundary-insertions-and-the-physical-cap-p88":"ch11-boundary-insertions-and-the-physical-cap-p81","ch11-boundary-insertions-and-the-physical-cap-p89":"ch11-boundary-insertions-and-the-physical-cap-p82","ch11-boundary-insertions-and-the-physical-cap-p90":"ch11-boundary-insertions-and-the-physical-cap-p83","ch11-boundary-insertions-and-the-physical-cap-p91":"ch11-boundary-insertions-and-the-physical-cap-p84","ch11-boundary-insertions-and-the-physical-cap-p92":"ch11-boundary-insertions-and-the-physical-cap-p85","ch11-boundary-insertions-and-the-physical-cap-p93":"ch11-boundary-insertions-and-the-physical-cap-p86","ch11-boundary-insertions-and-the-physical-cap-p94":"ch11-boundary-insertions-and-the-physical-cap-p87","ch11-boundary-insertions-and-the-physical-cap-p95":"ch11-boundary-insertions-and-the-physical-cap-p88","ch11-boundary-insertions-and-the-physical-cap-p96":"ch11-boundary-insertions-and-the-physical-cap-p89","ch11-boundary-insertions-and-the-physical-cap-p97":"ch11-boundary-insertions-and-the-physical-cap-p90","ch11-boundary-insertions-and-the-physical-cap-p98":"ch11-boundary-insertions-and-the-physical-cap-p91","ch11-boundary-insertions-and-the-physical-cap-p99":"ch11-boundary-insertions-and-the-physical-cap-p92","ch12-a-spectral-construction-of-products-and-coproducts-p100":"ch12-a-spectral-construction-of-products-and-coproducts-p75","ch12-a-spectral-construction-of-products-and-coproducts-p101":"ch12-a-spectral-construction-of-products-and-coproducts-p76","ch12-a-spectral-construction-of-products-and-coproducts-p102":"ch12-a-spectral-construction-of-products-and-coproducts-p77","ch12-a-spectral-construction-of-products-and-coproducts-p103":"ch12-a-spectral-construction-of-products-and-coproducts-p78","ch12-a-spectral-construction-of-products-and-coproducts-p104":"ch12-a-spectral-construction-of-products-and-coproducts-p79","ch12-a-spectral-construction-of-products-and-coproducts-p105":"ch12-a-spectral-construction-of-products-and-coproducts-p80","ch12-a-spectral-construction-of-products-and-coproducts-p106":"ch12-a-spectral-construction-of-products-and-coproducts-p81","ch12-a-spectral-construction-of-products-and-coproducts-p107":"ch12-a-spectral-construction-of-products-and-coproducts-p82","ch12-a-spectral-construction-of-products-and-coproducts-p108":"ch12-a-spectral-construction-of-products-and-coproducts-p83","ch12-a-spectral-construction-of-products-and-coproducts-p109":"ch12-a-spectral-construction-of-products-and-coproducts-p84","ch12-a-spectral-construction-of-products-and-coproducts-p110":"ch12-a-spectral-construction-of-products-and-coproducts-p85","ch12-a-spectral-construction-of-products-and-coproducts-p111":"ch12-a-spectral-construction-of-products-and-coproducts-p86","ch12-a-spectral-construction-of-products-and-coproducts-p112":"ch12-a-spectral-construction-of-products-and-coproducts-p87","ch12-a-spectral-construction-of-products-and-coproducts-p113":"ch12-a-spectral-construction-of-products-and-coproducts-p88","ch12-a-spectral-construction-of-products-and-coproducts-p114":"ch12-a-spectral-construction-of-products-and-coproducts-p89","ch12-a-spectral-construction-of-products-and-coproducts-p115":"ch12-a-spectral-construction-of-products-and-coproducts-p90","ch12-a-spectral-construction-of-products-and-coproducts-p116":"ch12-a-spectral-construction-of-products-and-coproducts-p91","ch12-a-spectral-construction-of-products-and-coproducts-p117":"ch12-a-spectral-construction-of-products-and-coproducts-p92","ch12-a-spectral-construction-of-products-and-coproducts-p118":"ch12-a-spectral-construction-of-products-and-coproducts-p93","ch12-a-spectral-construction-of-products-and-coproducts-p119":"ch12-a-spectral-construction-of-products-and-coproducts-p94","ch12-a-spectral-construction-of-products-and-coproducts-p120":"ch12-a-spectral-construction-of-products-and-coproducts-p95","ch12-a-spectral-construction-of-products-and-coproducts-p121":"ch12-a-spectral-construction-of-products-and-coproducts-p96","ch12-a-spectral-construction-of-products-and-coproducts-p122":"ch12-a-spectral-construction-of-products-and-coproducts-p97","ch12-a-spectral-construction-of-products-and-coproducts-p123":"ch12-a-spectral-construction-of-products-and-coproducts-p98","ch12-a-spectral-construction-of-products-and-coproducts-p124":"ch12-a-spectral-construction-of-products-and-coproducts-p99","ch12-a-spectral-construction-of-products-and-coproducts-p125":"ch12-a-spectral-construction-of-products-and-coproducts-p100","ch12-a-spectral-construction-of-products-and-coproducts-p126":"ch12-a-spectral-construction-of-products-and-coproducts-p101","ch12-a-spectral-construction-of-products-and-coproducts-p127":"ch12-a-spectral-construction-of-products-and-coproducts-p102","ch12-a-spectral-construction-of-products-and-coproducts-p128":"ch12-a-spectral-construction-of-products-and-coproducts-p103","ch12-a-spectral-construction-of-products-and-coproducts-p129":"ch12-a-spectral-construction-of-products-and-coproducts-p104","ch12-a-spectral-construction-of-products-and-coproducts-p130":"ch12-a-spectral-construction-of-products-and-coproducts-p105","ch12-a-spectral-construction-of-products-and-coproducts-p131":"ch12-a-spectral-construction-of-products-and-coproducts-p106","ch12-a-spectral-construction-of-products-and-coproducts-p132":"ch12-a-spectral-construction-of-products-and-coproducts-p107","ch12-a-spectral-construction-of-products-and-coproducts-p133":"ch12-a-spectral-construction-of-products-and-coproducts-p108","ch12-a-spectral-construction-of-products-and-coproducts-p134":"ch12-a-spectral-construction-of-products-and-coproducts-p109","ch12-a-spectral-construction-of-products-and-coproducts-p135":"ch12-a-spectral-construction-of-products-and-coproducts-p110","ch12-a-spectral-construction-of-products-and-coproducts-p136":"ch12-a-spectral-construction-of-products-and-coproducts-p111","ch12-a-spectral-construction-of-products-and-coproducts-p137":"ch12-a-spectral-construction-of-products-and-coproducts-p112","ch12-a-spectral-construction-of-products-and-coproducts-p138":"ch12-a-spectral-construction-of-products-and-coproducts-p113","ch12-a-spectral-construction-of-products-and-coproducts-p139":"ch12-a-spectral-construction-of-products-and-coproducts-p114","ch12-a-spectral-construction-of-products-and-coproducts-p140":"ch12-a-spectral-construction-of-products-and-coproducts-p115","ch12-a-spectral-construction-of-products-and-coproducts-p141":"ch12-a-spectral-construction-of-products-and-coproducts-p116","ch12-a-spectral-construction-of-products-and-coproducts-p142":"ch12-a-spectral-construction-of-products-and-coproducts-p117","ch12-a-spectral-construction-of-products-and-coproducts-p143":"ch12-a-spectral-construction-of-products-and-coproducts-p118","ch12-a-spectral-construction-of-products-and-coproducts-p144":"ch12-a-spectral-construction-of-products-and-coproducts-p119","ch12-a-spectral-construction-of-products-and-coproducts-p145":"ch12-a-spectral-construction-of-products-and-coproducts-p120","ch12-a-spectral-construction-of-products-and-coproducts-p146":"ch12-a-spectral-construction-of-products-and-coproducts-p121","ch12-a-spectral-construction-of-products-and-coproducts-p147":"ch12-a-spectral-construction-of-products-and-coproducts-p122","ch12-a-spectral-construction-of-products-and-coproducts-p148":"ch12-a-spectral-construction-of-products-and-coproducts-p123","ch12-a-spectral-construction-of-products-and-coproducts-p149":"ch12-a-spectral-construction-of-products-and-coproducts-p124","ch12-a-spectral-construction-of-products-and-coproducts-p150":"ch12-a-spectral-construction-of-products-and-coproducts-p125","ch12-a-spectral-construction-of-products-and-coproducts-p151":"ch12-a-spectral-construction-of-products-and-coproducts-p126","ch12-a-spectral-construction-of-products-and-coproducts-p152":"ch12-a-spectral-construction-of-products-and-coproducts-p127","ch12-a-spectral-construction-of-products-and-coproducts-p153":"ch12-a-spectral-construction-of-products-and-coproducts-p128","ch12-a-spectral-construction-of-products-and-coproducts-p154":"ch12-a-spectral-construction-of-products-and-coproducts-p129","ch12-a-spectral-construction-of-products-and-coproducts-p155":"ch12-a-spectral-construction-of-products-and-coproducts-p130","ch12-a-spectral-construction-of-products-and-coproducts-p156":"ch12-a-spectral-construction-of-products-and-coproducts-p131","ch12-a-spectral-construction-of-products-and-coproducts-p157":"ch12-a-spectral-construction-of-products-and-coproducts-p132","ch12-a-spectral-construction-of-products-and-coproducts-p158":"ch12-a-spectral-construction-of-products-and-coproducts-p133","ch12-a-spectral-construction-of-products-and-coproducts-p159":"ch12-a-spectral-construction-of-products-and-coproducts-p134","ch12-a-spectral-construction-of-products-and-coproducts-p160":"ch12-a-spectral-construction-of-products-and-coproducts-p135","ch12-a-spectral-construction-of-products-and-coproducts-p161":"ch12-a-spectral-construction-of-products-and-coproducts-p136","ch12-a-spectral-construction-of-products-and-coproducts-p162":"ch12-a-spectral-construction-of-products-and-coproducts-p137","ch12-a-spectral-construction-of-products-and-coproducts-p163":"ch12-a-spectral-construction-of-products-and-coproducts-p138","ch12-a-spectral-construction-of-products-and-coproducts-p164":"ch12-a-spectral-construction-of-products-and-coproducts-p139","ch12-a-spectral-construction-of-products-and-coproducts-p165":"ch12-a-spectral-construction-of-products-and-coproducts-p140","ch12-a-spectral-construction-of-products-and-coproducts-p166":"ch12-a-spectral-construction-of-products-and-coproducts-p141","ch12-a-spectral-construction-of-products-and-coproducts-p167":"ch12-a-spectral-construction-of-products-and-coproducts-p142","ch12-a-spectral-construction-of-products-and-coproducts-p168":"ch12-a-spectral-construction-of-products-and-coproducts-p143","ch12-a-spectral-construction-of-products-and-coproducts-p169":"ch12-a-spectral-construction-of-products-and-coproducts-p144","ch12-a-spectral-construction-of-products-and-coproducts-p170":"ch12-a-spectral-construction-of-products-and-coproducts-p145","ch12-a-spectral-construction-of-products-and-coproducts-p171":"ch12-a-spectral-construction-of-products-and-coproducts-p146","ch12-a-spectral-construction-of-products-and-coproducts-p172":"ch12-a-spectral-construction-of-products-and-coproducts-p147","ch12-a-spectral-construction-of-products-and-coproducts-p173":"ch12-a-spectral-construction-of-products-and-coproducts-p148","ch12-a-spectral-construction-of-products-and-coproducts-p174":"ch12-a-spectral-construction-of-products-and-coproducts-p149","ch12-a-spectral-construction-of-products-and-coproducts-p175":"ch12-a-spectral-construction-of-products-and-coproducts-p150","ch12-a-spectral-construction-of-products-and-coproducts-p176":"ch12-a-spectral-construction-of-products-and-coproducts-p151","ch12-a-spectral-construction-of-products-and-coproducts-p177":"ch12-a-spectral-construction-of-products-and-coproducts-p152","ch12-a-spectral-construction-of-products-and-coproducts-p178":"ch12-a-spectral-construction-of-products-and-coproducts-p153","ch12-a-spectral-construction-of-products-and-coproducts-p179":"ch12-a-spectral-construction-of-products-and-coproducts-p154","ch12-a-spectral-construction-of-products-and-coproducts-p180":"ch12-a-spectral-construction-of-products-and-coproducts-p155","ch12-a-spectral-construction-of-products-and-coproducts-p181":"ch12-a-spectral-construction-of-products-and-coproducts-p156","ch12-a-spectral-construction-of-products-and-coproducts-p182":"ch12-a-spectral-construction-of-products-and-coproducts-p157","ch12-a-spectral-construction-of-products-and-coproducts-p183":"ch12-a-spectral-construction-of-products-and-coproducts-p158","ch12-a-spectral-construction-of-products-and-coproducts-p184":"ch12-a-spectral-construction-of-products-and-coproducts-p159","ch12-a-spectral-construction-of-products-and-coproducts-p185":"ch12-a-spectral-construction-of-products-and-coproducts-p160","ch12-a-spectral-construction-of-products-and-coproducts-p186":"ch12-a-spectral-construction-of-products-and-coproducts-p161","ch12-a-spectral-construction-of-products-and-coproducts-p187":"ch12-a-spectral-construction-of-products-and-coproducts-p162","ch12-a-spectral-construction-of-products-and-coproducts-p188":"ch12-a-spectral-construction-of-products-and-coproducts-p163","ch12-a-spectral-construction-of-products-and-coproducts-p189":"ch12-a-spectral-construction-of-products-and-coproducts-p164","ch12-a-spectral-construction-of-products-and-coproducts-p190":"ch12-a-spectral-construction-of-products-and-coproducts-p165","ch12-a-spectral-construction-of-products-and-coproducts-p191":"ch12-a-spectral-construction-of-products-and-coproducts-p166","ch12-a-spectral-construction-of-products-and-coproducts-p192":"ch12-a-spectral-construction-of-products-and-coproducts-p167","ch12-a-spectral-construction-of-products-and-coproducts-p193":"ch12-a-spectral-construction-of-products-and-coproducts-p168","ch12-a-spectral-construction-of-products-and-coproducts-p194":"ch12-a-spectral-construction-of-products-and-coproducts-p169","ch12-a-spectral-construction-of-products-and-coproducts-p195":"ch12-a-spectral-construction-of-products-and-coproducts-p170","ch12-a-spectral-construction-of-products-and-coproducts-p196":"ch12-a-spectral-construction-of-products-and-coproducts-p171","ch12-a-spectral-construction-of-products-and-coproducts-p197":"ch12-a-spectral-construction-of-products-and-coproducts-p172","ch12-a-spectral-construction-of-products-and-coproducts-p198":"ch12-a-spectral-construction-of-products-and-coproducts-p173","ch12-a-spectral-construction-of-products-and-coproducts-p199":"ch12-a-spectral-construction-of-products-and-coproducts-p174","ch12-a-spectral-construction-of-products-and-coproducts-p200":"ch12-a-spectral-construction-of-products-and-coproducts-p175","ch12-a-spectral-construction-of-products-and-coproducts-p201":"ch12-a-spectral-construction-of-products-and-coproducts-p176","ch12-a-spectral-construction-of-products-and-coproducts-p202":"ch12-a-spectral-construction-of-products-and-coproducts-p177","ch12-a-spectral-construction-of-products-and-coproducts-p203":"ch12-a-spectral-construction-of-products-and-coproducts-p178","ch12-a-spectral-construction-of-products-and-coproducts-p204":"ch12-a-spectral-construction-of-products-and-coproducts-p179","ch12-a-spectral-construction-of-products-and-coproducts-p32":"ch12-a-spectral-construction-of-products-and-coproducts-p205","ch12-a-spectral-construction-of-products-and-coproducts-p33":"ch12-a-spectral-construction-of-products-and-coproducts-p206","ch12-a-spectral-construction-of-products-and-coproducts-p34":"ch12-a-spectral-construction-of-products-and-coproducts-p207","ch12-a-spectral-construction-of-products-and-coproducts-p35":"ch12-a-spectral-construction-of-products-and-coproducts-p208","ch12-a-spectral-construction-of-products-and-coproducts-p36":"ch12-a-spectral-construction-of-products-and-coproducts-p209","ch12-a-spectral-construction-of-products-and-coproducts-p37":"ch12-a-spectral-construction-of-products-and-coproducts-p210","ch12-a-spectral-construction-of-products-and-coproducts-p38":"ch12-a-spectral-construction-of-products-and-coproducts-p211","ch12-a-spectral-construction-of-products-and-coproducts-p39":"ch12-a-spectral-construction-of-products-and-coproducts-p212","ch12-a-spectral-construction-of-products-and-coproducts-p40":"ch12-a-spectral-construction-of-products-and-coproducts-p213","ch12-a-spectral-construction-of-products-and-coproducts-p41":"ch12-a-spectral-construction-of-products-and-coproducts-p214","ch12-a-spectral-construction-of-products-and-coproducts-p42":"ch12-a-spectral-construction-of-products-and-coproducts-p215","ch12-a-spectral-construction-of-products-and-coproducts-p43":"ch12-a-spectral-construction-of-products-and-coproducts-p216","ch12-a-spectral-construction-of-products-and-coproducts-p44":"ch12-a-spectral-construction-of-products-and-coproducts-p217","ch12-a-spectral-construction-of-products-and-coproducts-p45":"ch12-a-spectral-construction-of-products-and-coproducts-p218","ch12-a-spectral-construction-of-products-and-coproducts-p46":"ch12-a-spectral-construction-of-products-and-coproducts-p219","ch12-a-spectral-construction-of-products-and-coproducts-p47":"ch12-a-spectral-construction-of-products-and-coproducts-p220","ch12-a-spectral-construction-of-products-and-coproducts-p48":"ch12-a-spectral-construction-of-products-and-coproducts-p221","ch12-a-spectral-construction-of-products-and-coproducts-p49":"ch12-a-spectral-construction-of-products-and-coproducts-p222","ch12-a-spectral-construction-of-products-and-coproducts-p50":"ch12-a-spectral-construction-of-products-and-coproducts-p223","ch12-a-spectral-construction-of-products-and-coproducts-p51":"ch12-a-spectral-construction-of-products-and-coproducts-p224","ch12-a-spectral-construction-of-products-and-coproducts-p52":"ch12-a-spectral-construction-of-products-and-coproducts-p225","ch12-a-spectral-construction-of-products-and-coproducts-p53":"ch12-a-spectral-construction-of-products-and-coproducts-p226","ch12-a-spectral-construction-of-products-and-coproducts-p54":"ch12-a-spectral-construction-of-products-and-coproducts-p227","ch12-a-spectral-construction-of-products-and-coproducts-p55":"ch12-a-spectral-construction-of-products-and-coproducts-p228","ch12-a-spectral-construction-of-products-and-coproducts-p56":"ch12-a-spectral-construction-of-products-and-coproducts-p229","ch12-a-spectral-construction-of-products-and-coproducts-p57":"ch12-a-spectral-construction-of-products-and-coproducts-p32","ch12-a-spectral-construction-of-products-and-coproducts-p58":"ch12-a-spectral-construction-of-products-and-coproducts-p33","ch12-a-spectral-construction-of-products-and-coproducts-p59":"ch12-a-spectral-construction-of-products-and-coproducts-p34","ch12-a-spectral-construction-of-products-and-coproducts-p60":"ch12-a-spectral-construction-of-products-and-coproducts-p35","ch12-a-spectral-construction-of-products-and-coproducts-p61":"ch12-a-spectral-construction-of-products-and-coproducts-p36","ch12-a-spectral-construction-of-products-and-coproducts-p62":"ch12-a-spectral-construction-of-products-and-coproducts-p37","ch12-a-spectral-construction-of-products-and-coproducts-p63":"ch12-a-spectral-construction-of-products-and-coproducts-p38","ch12-a-spectral-construction-of-products-and-coproducts-p64":"ch12-a-spectral-construction-of-products-and-coproducts-p39","ch12-a-spectral-construction-of-products-and-coproducts-p65":"ch12-a-spectral-construction-of-products-and-coproducts-p40","ch12-a-spectral-construction-of-products-and-coproducts-p66":"ch12-a-spectral-construction-of-products-and-coproducts-p41","ch12-a-spectral-construction-of-products-and-coproducts-p67":"ch12-a-spectral-construction-of-products-and-coproducts-p42","ch12-a-spectral-construction-of-products-and-coproducts-p68":"ch12-a-spectral-construction-of-products-and-coproducts-p43","ch12-a-spectral-construction-of-products-and-coproducts-p69":"ch12-a-spectral-construction-of-products-and-coproducts-p44","ch12-a-spectral-construction-of-products-and-coproducts-p70":"ch12-a-spectral-construction-of-products-and-coproducts-p45","ch12-a-spectral-construction-of-products-and-coproducts-p71":"ch12-a-spectral-construction-of-products-and-coproducts-p46","ch12-a-spectral-construction-of-products-and-coproducts-p72":"ch12-a-spectral-construction-of-products-and-coproducts-p47","ch12-a-spectral-construction-of-products-and-coproducts-p73":"ch12-a-spectral-construction-of-products-and-coproducts-p48","ch12-a-spectral-construction-of-products-and-coproducts-p74":"ch12-a-spectral-construction-of-products-and-coproducts-p49","ch12-a-spectral-construction-of-products-and-coproducts-p75":"ch12-a-spectral-construction-of-products-and-coproducts-p50","ch12-a-spectral-construction-of-products-and-coproducts-p76":"ch12-a-spectral-construction-of-products-and-coproducts-p51","ch12-a-spectral-construction-of-products-and-coproducts-p77":"ch12-a-spectral-construction-of-products-and-coproducts-p52","ch12-a-spectral-construction-of-products-and-coproducts-p78":"ch12-a-spectral-construction-of-products-and-coproducts-p53","ch12-a-spectral-construction-of-products-and-coproducts-p79":"ch12-a-spectral-construction-of-products-and-coproducts-p54","ch12-a-spectral-construction-of-products-and-coproducts-p80":"ch12-a-spectral-construction-of-products-and-coproducts-p55","ch12-a-spectral-construction-of-products-and-coproducts-p81":"ch12-a-spectral-construction-of-products-and-coproducts-p56","ch12-a-spectral-construction-of-products-and-coproducts-p82":"ch12-a-spectral-construction-of-products-and-coproducts-p57","ch12-a-spectral-construction-of-products-and-coproducts-p83":"ch12-a-spectral-construction-of-products-and-coproducts-p58","ch12-a-spectral-construction-of-products-and-coproducts-p84":"ch12-a-spectral-construction-of-products-and-coproducts-p59","ch12-a-spectral-construction-of-products-and-coproducts-p85":"ch12-a-spectral-construction-of-products-and-coproducts-p60","ch12-a-spectral-construction-of-products-and-coproducts-p86":"ch12-a-spectral-construction-of-products-and-coproducts-p61","ch12-a-spectral-construction-of-products-and-coproducts-p87":"ch12-a-spectral-construction-of-products-and-coproducts-p62","ch12-a-spectral-construction-of-products-and-coproducts-p88":"ch12-a-spectral-construction-of-products-and-coproducts-p63","ch12-a-spectral-construction-of-products-and-coproducts-p89":"ch12-a-spectral-construction-of-products-and-coproducts-p64","ch12-a-spectral-construction-of-products-and-coproducts-p90":"ch12-a-spectral-construction-of-products-and-coproducts-p65","ch12-a-spectral-construction-of-products-and-coproducts-p91":"ch12-a-spectral-construction-of-products-and-coproducts-p66","ch12-a-spectral-construction-of-products-and-coproducts-p92":"ch12-a-spectral-construction-of-products-and-coproducts-p67","ch12-a-spectral-construction-of-products-and-coproducts-p93":"ch12-a-spectral-construction-of-products-and-coproducts-p68","ch12-a-spectral-construction-of-products-and-coproducts-p94":"ch12-a-spectral-construction-of-products-and-coproducts-p69","ch12-a-spectral-construction-of-products-and-coproducts-p95":"ch12-a-spectral-construction-of-products-and-coproducts-p70","ch12-a-spectral-construction-of-products-and-coproducts-p96":"ch12-a-spectral-construction-of-products-and-coproducts-p71","ch12-a-spectral-construction-of-products-and-coproducts-p97":"ch12-a-spectral-construction-of-products-and-coproducts-p72","ch12-a-spectral-construction-of-products-and-coproducts-p98":"ch12-a-spectral-construction-of-products-and-coproducts-p73","ch12-a-spectral-construction-of-products-and-coproducts-p99":"ch12-a-spectral-construction-of-products-and-coproducts-p74","ch19-ordered-insertions-p30":"ch19-ordered-insertions-p47","ch19-ordered-insertions-p31":"ch19-ordered-insertions-p48","ch19-ordered-insertions-p32":"ch19-ordered-insertions-p49","ch19-ordered-insertions-p33":"ch19-ordered-insertions-p50","ch19-ordered-insertions-p34":"ch19-ordered-insertions-p51","ch19-ordered-insertions-p35":"ch19-ordered-insertions-p52","ch19-ordered-insertions-p36":"ch19-ordered-insertions-p53","ch19-ordered-insertions-p37":"ch19-ordered-insertions-p54","ch19-ordered-insertions-p39":"ch19-ordered-insertions-p30","ch19-ordered-insertions-p40":"ch19-ordered-insertions-p31","ch19-ordered-insertions-p41":"ch19-ordered-insertions-p32","ch19-ordered-insertions-p42":"ch19-ordered-insertions-p33","ch19-ordered-insertions-p43":"ch19-ordered-insertions-p34","ch19-ordered-insertions-p44":"ch19-ordered-insertions-p35","ch19-ordered-insertions-p45":"ch19-ordered-insertions-p36","ch19-ordered-insertions-p46":"ch19-ordered-insertions-p37"};
  var editionParagraphOrigins = new WeakMap();
  var givenCount = {};
  function give(el) {
    if (el.id === "ch17-passage-faf9753e5d22948e69a7" && el.querySelector("#ch17-passage-8f14a0eb0fb332231555")) return "ch17-passage-8f14a0eb0fb332231555";
    if (el.id) return el.id;
    var host = el.parentNode && el.parentNode.closest ? el.parentNode.closest('[id]') : null;
    var base = host ? (editionParagraphOrigins.get(host) || host.id) : 'block';
    var n = givenCount[base] || 0;
    var id;
    do { n++; id = base + '-p' + n; } while (doc.getElementById(id) || Object.prototype.hasOwnProperty.call(redirects, id) || predecessor(id));
    givenCount[base] = n;
    if (Object.prototype.hasOwnProperty.call(editionParagraphTargets, id)) {
      editionParagraphOrigins.set(el, id);
      id = editionParagraphTargets[id];
    }
    el.id = id;
    return id;
  }
  function resolve(id) {
    if (!id) return null;
    var t = doc.getElementById(id);
    if (t) return t;
    var m = /^(.+)-p\d+$/.exec(id);
    var host = m ? doc.getElementById(m[1]) : null;
    var place = host ? placeOf(host) || (front && front.contains(host) ? front : null) : null;
    if (!place) return null;
    jobsFor(place).forEach(function (job) { job([]); }); /* the same order as the search index: the same addresses */
    return doc.getElementById(id);
  }

  /* ------------------------------------------------------------------ titles in lists, downloads on the title page */

  /* A title in the book's lists (the contents and its drawer, the Introduction's sections, the title page's rail, a
     chapter's margin and its end) never ends a line on a small word: the space after "and", "of", "the" and the like
     does not break, so the word goes to the next line with the words it belongs to. The words are unchanged. */
  var SMALL_BIND = /(^|[\s\u00a0])(a|an|and|as|at|by|for|from|in|into|its|of|on|or|the|their|to|under|with) (?=[^\s\u00a0])/gi;
  var SMALL_WORD = /^(a|an|and|as|at|by|for|from|in|into|its|of|on|or|the|their|to|under|with)$/i;
  function bindSmallWords(el) {
    if (!el || !doc.createTreeWalker) return;
    /* A short title whose second word is small ("Combining and sewing operations") keeps that word's space: bound, it
       would leave the first word alone on its line, the greater fault in a title of two lines. */
    var words = (el.textContent || '').replace(/\u00a0/g, ' ').trim().split(/\s+/);
    var keepSecond = words.length <= 5 && words.length > 2 && SMALL_WORD.test(words[1]);
    var walker = doc.createTreeWalker(el, 4 /* text */, null);
    var n;
    while ((n = walker.nextNode())) {
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('math, svg, script, style')) continue;
      var v = n.nodeValue, w = v;
      for (var k = 0; k < 3; k++) {
        var next = w.replace(SMALL_BIND, function (m, pre, small) { return pre + small + '\u00a0'; });
        if (next === w) break;
        w = next;
      }
      if (keepSecond) {
        var at = w.indexOf('\u00a0');
        if (at > 0 && SMALL_WORD.test(w.slice(0, at).trim().split(/\s+/).pop()) && w.slice(0, at).trim().split(/\s+/).length === 2) w = w.slice(0, at) + ' ' + w.slice(at + 1);
        keepSecond = false;
      }
      /* A compound joined by a dash ("open\u2013closed") does not break after its dash. */
      w = w.replace(/([A-Za-z\u00C0-\u024F])\u2013(?=[A-Za-z\u00C0-\u024F])/g, '$1\u2013\u2060');
      if (w !== v) n.nodeValue = w;
    }
  }
  var TITLES = '.mg-toc-title, .mg-toc-brief-ch, .mg-toc-brief-title, .mg-toc-part-title, .mg-toc-sections a, .mg-introduction-contents a, ' +
      '.mg-glance-title, .mg-front-rail .mg-route, .mg-pre-title, .mg-ch-toc .mg-sec-title, .mg-end-title, ' +
      '.mg-ch-title, .mg-sec-head .mg-sec-title, .qh-fig-title';
  all(TITLES, main).forEach(bindSmallWords);

  /* The book's downloads on the first screen of a wide window: the download lines that close the Introduction's first
     section are repeated at the foot of the title page's rail. Where the rail stands below the title (narrower
     screens) they are not repeated: the lines after the first section are then as near. */
  (function () {
    var rail = front ? front.querySelector('.mg-front-rail') : null;
    var links = front ? all('.mg-introduction-nav a[download]', front) : [];
    if (!rail || !links.length || rail.querySelector('.mg-rail-downloads')) return;
    var box = element('div', 'mg-rail-downloads');
    box.setAttribute('data-reader-skip', '');
    links.forEach(function (a) {
      var copy = a.cloneNode(true);
      copy.removeAttribute('id');
      box.appendChild(copy);
    });
    var routes = rail.querySelector('.mg-routes');
    if (routes) rail.insertBefore(box, routes); else rail.appendChild(box);
  })();

  /* ------------------------------------------------------------------ chapter ends and margins */

  /* A download line keeps its parenthesis whole ("(PDF, 1,745 pages)"): the line breaks before it, never inside it. */
  function wholeParentheses(a) {
    if (!doc.createTreeWalker) return;
    var walker = doc.createTreeWalker(a, 4, null);
    var n;
    while ((n = walker.nextNode())) {
      var v = n.nodeValue;
      var w = v.replace(/\(([^()]*)\)/g, function (m, inner) { return '(' + inner.replace(/ /g, '\u00a0') + ')'; });
      if (w !== v) n.nodeValue = w;
    }
  }
  all('a[download], a[type="application/pdf"]', main).forEach(wholeParentheses);

  /* On paper an inline formula may break after a relation, or after a plus or minus sign, at its top level, as a
     mathematical compositor breaks a formula in running text (a product is kept whole), so that a formula wider than
     the room left on a line does not leave the justified line before it stretched (a formula never breaks otherwise).
     For printing only the formula is shown as pieces, each ending on its relation or sign, with a break opportunity
     after each; the formula itself is put back when printing ends. No symbol changes. A formula is considered when it is wide enough to stretch a line visibly (three and a
     half ems, a twelfth of the printed measure); it is never cut inside brackets or bars, after a sign, or where
     either side would be narrower than an em and a quarter (about two symbols), so no symbol is left alone at a
     line's end or start. Sizes are in the formula's own ems, so the window the reader prints from does not matter. */
  var PRINT_RELATION = /^[=<>\u2264\u2265\u2260\u2248\u2243\u2245\u2261\u223c\u2192\u2190\u21a6\u27f6\u27f9\u21d2\u21d4\u2208\u2209\u2282\u2286\u2283\u2287]$/;
  var PRINT_BINARY = /^[+\u2212\u00b1\u2213\u2295\u2296\u222a\u2228\u2216-]$/;
  var PRINT_OPEN = /^[(\[{\u27e8\u2329\u230a\u2308]$/, PRINT_CLOSE = /^[)\]}\u27e9\u232a\u230b\u2309]$/;
  var PRINT_BAR = /^[|\u2016\u2223\u2225]$/, PRINT_PUNCT = /^[,;:.!?]$/;
  function printCuts(kids, em) {
    var cuts = [], depth = 0, bars = 0, first = kids[0].getBoundingClientRect(), lastR = kids[kids.length - 1].getBoundingClientRect();
    var total = lastR.right - first.left;
    if (!(total > 0)) return cuts;
    kids.forEach(function (k, i) {
      var t = k.localName === 'mo' ? (k.textContent || '').trim() : '';
      if (t && PRINT_OPEN.test(t)) { depth++; return; }
      if (t && PRINT_CLOSE.test(t)) { depth = Math.max(0, depth - 1); return; }
      if (t && PRINT_BAR.test(t)) { bars++; return; }
      if (!t || i === 0 || i === kids.length - 1 || depth || bars % 2) return;
      var rel = PRINT_RELATION.test(t);
      if (!rel && !PRINT_BINARY.test(t)) return;
      var prev = kids[i - 1], next = kids[i + 1];
      var pt = prev.localName === 'mo' ? (prev.textContent || '').trim() : '';
      var nt = next.localName === 'mo' ? (next.textContent || '').trim() : '';
      /* a sign (an operation after a relation, an opening or another operation) is not a binary operation */
      if (!rel && (k.getAttribute('form') === 'prefix' || (pt && !PRINT_CLOSE.test(pt) && !PRINT_BAR.test(pt)))) return;
      if (nt && (PRINT_RELATION.test(nt) || PRINT_PUNCT.test(nt))) return;
      var at = k.getBoundingClientRect().right;
      if (at - first.left < em * 1.25 || lastR.right - at < em * 1.25) return;
      cuts.push(i);
    });
    return cuts;
  }
  var printSplit = [];
  function splitForPrint() {
    joinAfterPrint();
    /* Read every measure first, then change the page once: measuring after each change would lay the whole book out
       again for every formula. Only the place being read (the part of the page that prints) is measured. */
    var place = view === 'chapter' && current ? current : front;
    if (!place) return;
    var plans = [];
    all('.math-inline > math', place).forEach(function (m) {
      var rects = m.getClientRects();
      if (!rects.length) return;
      var host = m.closest('p, li, dd');
      var w = host ? host.offsetWidth : 0;
      var em = parseFloat(getComputedStyle(m).fontSize) || 16;
      if (!w || rects[0].width < em * 3.5) return;
      var row = m.querySelector(':scope > semantics > mrow') || m.querySelector(':scope > mrow');
      if (!row || row.children.length < 3) return;
      var kids = Array.prototype.slice.call(row.children);
      var cuts = printCuts(kids, em);
      if (cuts.length) plans.push({ m: m, kids: kids, cuts: cuts });
    });
    plans.forEach(function (pl) {
      var m = pl.m, kids = pl.kids, cuts = pl.cuts;
      var span = doc.createElement('span');
      span.className = 'print-pieces';
      var start = 0;
      cuts.concat([kids.length - 1]).forEach(function (end, j) {
        var piece = doc.createElementNS(m.namespaceURI, 'math');
        var r = doc.createElementNS(m.namespaceURI, 'mrow');
        for (var i = start; i <= end; i++) r.appendChild(kids[i].cloneNode(true));
        piece.appendChild(r);
        piece.setAttribute('aria-hidden', 'true');
        span.appendChild(piece);
        if (j < cuts.length) span.appendChild(doc.createElement('wbr'));
        start = end + 1;
      });
      m.setAttribute('data-print-split', '');
      m.parentNode.insertBefore(span, m.nextSibling);
      printSplit.push(m);
    });
  }
  function joinAfterPrint() {
    printSplit.forEach(function (m) {
      var s = m.nextSibling;
      if (s && s.classList && s.classList.contains('print-pieces')) s.parentNode.removeChild(s);
      m.removeAttribute('data-print-split');
    });
    printSplit = [];
  }
  window.addEventListener('beforeprint', splitForPrint);
  window.addEventListener('afterprint', joinAfterPrint);

  /* Every chapter offers the PDF at its end: a chapter whose edition gives it no download line of its own ends on the
     book's, the same line as on the title page, in the place and style of a chapter's own (the last chapter's). */
  function offerBook() {
    var book = front ? front.querySelector('.mg-introduction-nav a[download]') : null;
    if (!book) return;
    all('article.mg-chapter', main).forEach(function (ch) {
      var end = ch.querySelector('.mg-ch-end');
      if (!end || end.parentNode !== ch) return;
      var prev = end.previousElementSibling;
      if (prev && prev.localName === 'nav' && prev.querySelector('a[href]')) return;
      var nav = element('nav', 'mg-ch-book-download');
      nav.setAttribute('aria-label', 'Downloads');
      nav.setAttribute('data-reader-skip', '');
      var copy = book.cloneNode(true);
      copy.removeAttribute('id');
      nav.appendChild(copy);
      ch.insertBefore(nav, end);
    });
    /* The same line in the chapter's margin, under the chapters that use it, so that the PDF is offered beside the
       chapter's opening too. */
    all('article.mg-chapter', main).forEach(function (ch) {
      var aside = ch.querySelector('.mg-ch-aside');
      var line = ch.querySelector(':scope > nav:not(.mg-ch-end) > a[type="application/pdf"]');
      if (!aside || !line || aside.querySelector('.mg-aside-download')) return;
      var block = element('div', 'mg-aside-block mg-aside-download');
      block.setAttribute('data-reader-skip', '');
      var copy = line.cloneNode(true);
      copy.removeAttribute('id');
      block.appendChild(copy);
      var after = aside.querySelector('.mg-aside-post') || aside.querySelector('.mg-aside-pre');
      if (after && after.nextSibling) aside.insertBefore(block, after.nextSibling); else aside.appendChild(block);
    });
  }
  offerBook();

  /* Below 1000px a chapter's margin (its map, what it draws on, where it is used, its terms and sections) stands under
     its title as a fold, closed until the reader opens it, as the Introduction's sections do; from 1000px it stands
     beside the text, open. The fold's name is the margin's own ("This chapter in the book"). */
  function foldMargins() {
    all('article.mg-chapter .mg-ch-aside', main).forEach(function (aside) {
      var k = chapters.indexOf(aside.closest(CHAPTER));
      if (aside.querySelector(':scope > .mg-aside-fold')) return;
      var name = aside.getAttribute('aria-label') || '';
      if (!name) return;
      if (!aside.id) aside.id = 'mg-ch-aside-' + (k + 1);
      var b = element('button', 'mg-aside-fold', name);
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', aside.id);
      b.setAttribute('data-reader-skip', '');
      b.addEventListener('click', function () {
        var open = aside.hasAttribute('data-open');
        if (open) aside.removeAttribute('data-open'); else aside.setAttribute('data-open', '');
        b.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
      aside.insertBefore(b, aside.firstChild);
    });
  }
  foldMargins();

  /* ------------------------------------------------------------------ the reading bar */

  var bar = doc.querySelector('[data-reader-bar]');
  if (!bar) {
    bar = element('nav');
    bar.setAttribute('data-reader-bar', '');
    bar.setAttribute('aria-label', word('reading'));
    main.parentNode.insertBefore(bar, main);
  }
  bar.classList.add('reader-bar');

  var home = null;
  if (front && front.id) {
    home = element('a', 'reader-home', bookTitle || word('front'));
    home.id = 'reader-home';
    home.href = '#' + front.id;
    bar.appendChild(home);
  } else if (companion && bookHref) {
    home = element('a', 'reader-home', (pagesMap && pagesMap.title) || word('front'));
    home.id = 'reader-home';
    home.href = bookHref + '#front';
    bar.appendChild(home);
  }
  var position = element('span', 'reader-position');
  var posPart = position.appendChild(element('span', 'reader-position-part'));
  var posChapter = position.appendChild(element('span', 'reader-position-chapter'));
  var posTitle = position.appendChild(element('span', 'reader-position-title'));
  var posSection = position.appendChild(element('span', 'reader-position-section'));
  /* The Introduction on the title page has a running head as a chapter has: its sections (h3) and its name. */
  var introSecs = front ? all('.mg-introduction-text > h3', front) : [];
  var introText = front ? front.querySelector('.mg-introduction-text') : null;
  /* The front matter's other labelled passages after the Introduction ("The opening question"), each named in the bar
     by its own heading while it is read, as the Introduction is. */
  var frontParts = front ? all('.mg-front-intro', front).filter(function (r) { return !!r.querySelector(':scope > .mg-sec-head'); }) : [];
  var introHead = front ? front.querySelector('.mg-introduction-title') : null;
  var introName = introHead ? textOf(introHead) : '';
  var introSection = null;
  /* The section's title gives way at the end of a word, never inside one: where the bar cannot hold it whole it ends on
     the last word that fits, a closing small word ("and", "of") going with the rest, and an ellipsis; the whole title
     stays its tooltip. Fitted again when the screen changes size or the fonts arrive. */
  var SMALL_WORD = /^(a|an|and|as|at|by|for|from|in|into|its|of|on|or|the|their|to|under|with)$/i;
  function fitSection() {
    var full = posSection.getAttribute('data-full') || '';
    posSection.textContent = full;
    if (!full || !posSection.offsetWidth) return;
    var room = posSection.clientWidth;
    if (posSection.scrollWidth <= room + 0.5) return;
    var words = full.split(/\s+/), lo = 1, hi = words.length - 1, best = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      posSection.textContent = words.slice(0, mid).join(' ') + '\u2026';
      if (posSection.scrollWidth <= room + 0.5) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    while (best > 1 && SMALL_WORD.test(words[best - 1])) best--;
    var kept = words.slice(0, Math.max(best, 1)).join(' ');
    posSection.textContent = /^[\d.]+$/.test(kept) ? kept : kept + '\u2026';
  }
  /* On a phone the section stands on the bar's second line, its running head; before the chapter's first section that
     line carries the chapter's title. */
  var phoneBar = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
  /* On a phone the bar's second line names the chapter only once its title has gone up under the bar, so that the
     chapter's first screen does not show its title twice. Measured from the bar's first line, which does not move. */
  function chapterTitlePassed() {
    if (view !== 'chapter' || !current) return false;
    var h = chapterHeading(current);
    if (!h || !h.getClientRects().length) return true;
    var line = tocButton ? tocButton.getBoundingClientRect().bottom : barBottom();
    return h.getBoundingClientRect().bottom <= line + 4;
  }
  var titlePassed = null;
  function setSection(text) {
    text = text || '';
    posSection.setAttribute('data-raw', text);
    titlePassed = phoneBar && phoneBar.matches ? chapterTitlePassed() : null;
    var title = !text && titlePassed && view === 'chapter' && current ? chapterTitle(current) : '';
    var shown = text || title;
    posSection.classList.toggle('is-title', !!title);
    /* A section is being read: between the phone and the wide screen the bar then names it (the style sheet decides
       where: in place of the chapter's title from 1000px, after the place below that). */
    if (text) position.setAttribute('data-section', ''); else position.removeAttribute('data-section');
    if (shown === (posSection.getAttribute('data-full') || '') && posSection.textContent) return;
    posSection.setAttribute('data-full', shown);
    if (shown) posSection.title = shown; else posSection.removeAttribute('title');
    fitSection();
  }
  if (phoneBar) {
    var onPhoneBar = function () { setSection(posSection.getAttribute('data-raw') || ''); };
    if (phoneBar.addEventListener) phoneBar.addEventListener('change', onPhoneBar); else if (phoneBar.addListener) phoneBar.addListener(onPhoneBar);
  }
  var tocButton = null;
  if (toc && toc.id) {
    /* The place, shown where the contents open: the bar's one control for where the reader is and where to go. */
    tocButton = element('button', 'reader-contents-toggle');
    tocButton.id = 'reader-contents-toggle';
    tocButton.type = 'button';
    tocButton.setAttribute('aria-expanded', 'false');
    tocButton.setAttribute('aria-controls', toc.id);
    tocButton.appendChild(element('span', 'reader-contents-word', word('contents')));
    tocButton.appendChild(position);
    bar.appendChild(tocButton);
  } else {
    bar.appendChild(position);
  }
  var routeBox = element('span', 'reader-route');
  routeBox.hidden = true;
  var routeText = routeBox.appendChild(element('span', 'reader-route-text'));
  var routeLeave = routeBox.appendChild(element('button', 'reader-route-leave', word('leave-route')));
  routeLeave.type = 'button';
  bar.appendChild(routeBox);
  /* A step says where it goes: the word ("Previous", "Next", "Begin", "Back to the text") and "Chapter 5 · title";
     its full name is its accessible name. */
  function stepLink(className, rel, arrow) {
    var a = element('a', className);
    a.id = className;
    a.rel = rel;
    a.hidden = true;
    var arrowSpan = element('span', 'reader-step-arrow', arrow);
    arrowSpan.setAttribute('aria-hidden', 'true');
    var label = element('span', 'reader-step-label');
    var title = element('span', 'reader-step-title');
    if (rel === 'prev') { a.appendChild(arrowSpan); a.appendChild(label); a.appendChild(title); }
    else { a.appendChild(label); a.appendChild(title); a.appendChild(arrowSpan); }
    bar.appendChild(a);
    return a;
  }
  var prevLink = stepLink('reader-prev', 'prev', '←');
  var nextLink = stepLink('reader-next', 'next', '→');
  var searchButton = element('button', 'reader-search-toggle', word('search'));
  searchButton.id = 'reader-search-toggle';
  searchButton.type = 'button';
  searchButton.setAttribute('aria-expanded', 'false');
  searchButton.setAttribute('aria-controls', 'reader-search');
  searchButton.setAttribute('aria-keyshortcuts', '/');
  bar.appendChild(searchButton);

  /* Light and dark: the page's own control (.theme), kept in the bar when the page serves none. It follows the system
     until the reader chooses; the choice is remembered on this device (qh-theme) and restored by the page before it is
     drawn. One press switches once, whichever other script of the page also knows the control. */
  var themeButton = null;
  if (!doc.querySelector('.theme')) {
    themeButton = element('button', 'theme reader-theme');
    themeButton.id = 'reader-theme';
    themeButton.type = 'button';
    themeButton.setAttribute('aria-label', word('theme'));
    themeButton.title = word('theme');
    var SVGNS = 'http://www.w3.org/2000/svg';
    var icon = doc.createElementNS(SVGNS, 'svg');
    icon.setAttribute('class', 'icon');
    icon.setAttribute('viewBox', '0 0 16 16');
    icon.setAttribute('width', '16');
    icon.setAttribute('height', '16');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    var ring = doc.createElementNS(SVGNS, 'circle');
    ring.setAttribute('cx', '8');
    ring.setAttribute('cy', '8');
    ring.setAttribute('r', '5.6');
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', 'currentColor');
    ring.setAttribute('stroke-width', '1.4');
    icon.appendChild(ring);
    themeButton.appendChild(icon);
    themeButton.addEventListener('click', function (event) {
      event.stopImmediatePropagation();
      var set = root.getAttribute('data-theme');
      var now = set === 'dark' || set === 'light' ? set : media('(prefers-color-scheme: dark)') ? 'dark' : 'light';
      var next = now === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      keep('qh-theme', next);
    });
    bar.appendChild(themeButton);
  }

  /* Every element inherits this measure: when it changed, on a phone at the first landing, Safari's engine styled and laid out
     a whole chapter anew, twice (gate.js sets it before any chapter is in the page). It only changes when it has to. */
  function measureBar() {
    var h = bar.offsetHeight, set = parseFloat(root.style.getPropertyValue('--reader-bar-h')) || 0;
    if (h && (phoneBar && phoneBar.matches ? h > set : h !== set)) root.style.setProperty('--reader-bar-h', h + 'px');
  }
  /* The bar's height changes with the view (a phone's running line) and the window: measured whenever it changes. */
  if (window.ResizeObserver) new ResizeObserver(function () { measureBar(); }).observe(bar);
  function barBottom() {
    var r = bar.getBoundingClientRect();
    return Math.max(0, r.bottom || 0);
  }

  /* ------------------------------------------------------------------ notices */

  /* The notice area: an address the book does not have, and the place a reader stopped. It is present from the start
     and empty when there is nothing to say, so that its words are announced when they appear. */
  var notices = element('div', 'reader-notices');
  notices.setAttribute('role', 'status');
  main.insertBefore(notices, main.firstChild);
  var noticeKind = null;
  var noticeClose = null;
  function notice(kind, text, actions, onClose) {
    dismiss(false);
    noticeKind = kind;
    noticeClose = onClose || null;
    var box = element('div', 'reader-notice');
    box.setAttribute('data-notice', kind);
    var p = element('p', 'reader-notice-text', text);
    p.tabIndex = -1;
    box.appendChild(p);
    var row = element('p', 'reader-notice-actions');
    actions.forEach(function (a) {
      var n;
      if (a.href) {
        n = element('a', 'reader-notice-action', a.text);
        n.href = a.href;
        if (a.content) n.replaceChildren(a.content);
      }
      else {
        n = element('button', 'reader-notice-action', a.text);
        n.type = 'button';
        n.addEventListener('click', a.act);
      }
      row.appendChild(n);
      row.appendChild(doc.createTextNode(' '));
    });
    var close = element('button', 'reader-notice-close', word('close'));
    close.type = 'button';
    close.addEventListener('click', function () {
      var after = noticeClose;
      dismiss(true);
      if (after) after();
    });
    row.appendChild(close);
    box.appendChild(row);
    notices.appendChild(box);
    return p;
  }
  function dismiss(moveFocus, only) {
    if (!noticeKind || (only && only !== noticeKind)) return;
    var hadFocus = notices.contains(doc.activeElement);
    notices.textContent = '';
    noticeKind = null;
    noticeClose = null;
    if (hadFocus && moveFocus) focusQuietly(placeHeading(current) || main);
  }

  /* ------------------------------------------------------------------ places and views */

  var current = null; /* the place shown: a chapter or a reference section; null for the title page */
  var view = '';
  var currentSection = null;
  var lastReading = null; /* the last chapter place read, for the way back from the reference */
  var drawerOpen = false;

  function placeHeading(p) {
    if (!p) return (front && front.querySelector('h1')) || front || toc;
    return isChapter(p) ? chapterHeading(p) : referenceHeading(p);
  }
  /* On a narrow screen a formula kept whole with its punctuation (.nobr) can be wider than its line. Such a group, and
     only such a group, scrolls in place rather than widening the page. */
  /* A block that gate.js keeps undrawn carries data-far; asking the browser itself is slow in some, for thousands of formulas. */
  function waiting(n, block) { var far = n.closest('[data-far]'); return !!far && far !== block; }
  doc.addEventListener('contentvisibilityautostatechange', function (event) {
    if (!event.skipped && main.contains(event.target) && media('(max-width: 480px)')) fitFormulas(event.target);
  }, true);
  QH_PARTS.fits.push(function (block) { if (media('(max-width: 480px)')) fitFormulas(block); });
  function fitFormulas(only) {
    var scope = only && only.nodeType === 1 ? only : current || front;
    if (!scope) return;
    var groups = all('.nobr', scope).filter(function (n) { return !waiting(n, scope); });
    fitInline(scope);
    groups.forEach(function (n) { n.classList.remove('reader-wide'); });
    if (!media('(max-width: 480px)')) return;
    groups.filter(function (n) {
      var block = n.parentElement && n.parentElement.closest(STRUCT + ', .mg-env, .mg-display');
      if (!block) return false;
      var right = block.getBoundingClientRect().right - (parseFloat(getComputedStyle(block).paddingRight) || 0);
      return n.getBoundingClientRect().right > right + 0.5;
    }).forEach(function (n) { n.classList.add('reader-wide'); });
  }
  function show(place) {
    clearReturn();
    later(function () { fitFormulas(); });
    var target = place && places.indexOf(place) >= 0 ? place : null;
    if (!target && !front && !toc && chapters.length) target = chapters[0];
    else if (!target && !front && !toc && references.length) target = references[0];
    places.forEach(function (p) {
      if (p === target) { p.removeAttribute('hidden'); p.setAttribute('data-current', ''); }
      else {
        if (p.getAttribute('hidden') !== UNTIL) p.setAttribute('hidden', UNTIL);
        p.removeAttribute('data-current');
      }
    });
    if (front) {
      if (target) front.setAttribute('hidden', UNTIL); else front.removeAttribute('hidden');
    }
    if (toc) {
      if (!target) { toc.removeAttribute('hidden'); toc.removeAttribute('data-drawer'); drawerOpen = false; }
      else if (!drawerOpen) toc.setAttribute('hidden', '');
    }
    var was = current;
    current = target;
    view = !target ? 'front' : isChapter(target) ? 'chapter' : 'reference';
    main.setAttribute('data-reader-view', view);
    if (was !== target) {
      currentSection = null;
      if (view === 'chapter') {
        lastReading = target;
        fire(doc, 'qh:chapter', { id: target.id, number: chapterNumber(target), part: target.getAttribute('data-part') || '' });
      }
    }
    updateBar();
    updateToc();
  }

  /* The previous and next chapter: in the book's order, or along a route when one is followed. */
  var route = null;
  function neighbours(c) {
    var seq = chapters;
    if (route) seq = route.list.map(function (id) { return doc.getElementById(id); }).filter(function (x) { return chapters.indexOf(x) >= 0; });
    var i = chapters.indexOf(c);
    var prev = null;
    var next = null;
    seq.forEach(function (x) {
      var j = chapters.indexOf(x);
      if (j < i) prev = x; else if (j > i && !next) next = x;
    });
    return { prev: prev, next: next };
  }
  function setStep(link, target, labelKey, nameKey, href) {
    if (!target) { link.hidden = true; link.removeAttribute('href'); link.removeAttribute('aria-label'); link.removeAttribute('data-step'); return; }
    link.hidden = false;
    link.href = '#' + (href || target.id);
    link.setAttribute('data-step', labelKey);
    link.querySelector('.reader-step-label').textContent = word(labelKey);
    var toChapter = isChapter(target);
    var title = toChapter ? chapterTitle(target) : headingText(placeHeading(target));
    link.querySelector('.reader-step-title').textContent = toChapter ? fill(word('chapter'), { n: chapterNumber(target) }) + ' · ' + title : title;
    link.setAttribute('aria-label', fill(word(nameKey), { title: toChapter ? chapterName(target) : title, n: toChapter ? chapterNumber(target) : '' }));
  }
  function updateBar() {
    /* The bar's items for the Introduction's running head are in place before the section is fitted to the room. */
    if (view !== 'front') {
      introSection = null;
      main.removeAttribute('data-reader-front-part');
    }
    if (introSection) main.setAttribute('data-reader-intro', ''); else main.removeAttribute('data-reader-intro');
    var c = view === 'chapter' ? current : null;
    if (c) {
      var pn = partIds.indexOf(c.getAttribute('data-part')) + 1;
      posPart.textContent = pn ? fill(word('part'), { n: roman(pn) }) : '';
      var chapterText = fill(word('chapter'), { n: chapterNumber(c) });
      var withTotal = fill(word('chapter-of'), { n: chapterNumber(c), total: chapterTotal });
      if (withTotal.indexOf(chapterText) === 0) {
        posChapter.textContent = chapterText;
        posChapter.appendChild(element('span', 'reader-position-total', withTotal.slice(chapterText.length)));
      } else { posChapter.textContent = withTotal; }
      posTitle.textContent = chapterTitle(c);
      setSection(currentSection ? headingText(sectionHeading(currentSection)) : '');
      var n = neighbours(c);
      setStep(prevLink, n.prev, 'previous', 'previous-chapter');
      setStep(nextLink, n.next, 'next', 'next-chapter');
    } else if (view === 'reference') {
      posPart.textContent = '';
      posChapter.textContent = word('reference');
      posTitle.textContent = partLabel(current.id);
      setSection('');
      var back = lastReading && lastReading.isConnected ? lastReading : null;
      var backSection = back && lastReadingSection && back.contains(lastReadingSection) ? lastReadingSection : null;
      setStep(prevLink, back, 'return', 'return-to', backSection ? backSection.id : null);
      if (!back && companion && bookHref) {
        /* From a companion page, back to the place last read in the book (kept on this device), else its title page. */
        var kept = null;
        try { kept = JSON.parse(stored(PLACE_KEY) || 'null'); } catch (e) { kept = null; }
        var to = kept && typeof kept.id === 'string' ? kept.id : 'front';
        prevLink.hidden = false;
        prevLink.href = bookHref + '#' + encodeURIComponent(to);
        prevLink.setAttribute('data-step', 'return');
        prevLink.querySelector('.reader-step-label').textContent = word('return');
        prevLink.querySelector('.reader-step-title').textContent = kept && typeof kept.title === 'string' ? kept.title : ((pagesMap && pagesMap.title) || '');
        prevLink.setAttribute('aria-label', fill(word('return-to'), { title: prevLink.querySelector('.reader-step-title').textContent || word('front') }));
      }
      setStep(nextLink, null);
    } else {
      /* On the title page the bar is the book's own head; inside the Introduction it is the Introduction's running
         head, as it is a chapter's: its name and the section being read. */
      var inIntro = view === 'front' && introSection ? introSection : null;
      /* A passage of the front matter after the Introduction is named by its own heading, with no section after it. */
      var ownPart = inIntro && inIntro.parentNode && inIntro.parentNode.classList && inIntro.parentNode.classList.contains('mg-front-intro');
      /* Its name stands where a section's would: after the place on a wide screen, as the bar's second line on a
         phone, so that the first line keeps the way into the book. */
      if (ownPart) main.setAttribute('data-reader-front-part', ''); else main.removeAttribute('data-reader-front-part');
      posPart.textContent = '';
      posChapter.textContent = inIntro && !ownPart ? introName : '';
      posTitle.textContent = '';
      position.hidden = !inIntro;
      setSection(inIntro ? headingText(inIntro) : '');
      setStep(prevLink, null);
      var first = route ? neighbours(null).next : chapters[0];
      setStep(nextLink, first || null, 'begin', 'begin-chapter');
    }
    if (view !== 'front') position.hidden = !posChapter.textContent;
    if (route && view === 'chapter') {
      var at = route.list.indexOf(current.id);
      routeText.textContent = fill(word('route'), { route: route.name, i: at >= 0 ? at + 1 : '–', n: route.list.length });
      routeBox.hidden = false;
    } else routeBox.hidden = true;
  }
  function updateToc() {
    updateOutline();
    if (!toc) return;
    all('a[href^="#"]', toc).forEach(function (a) {
      /* The book in brief at the head of the contents is an overview, never shown in the drawer: the place being read
         is marked in the full contents only. */
      if (a.closest('.mg-toc-brief')) return;
      var id = decode(a.getAttribute('href').slice(1));
      var t = doc.getElementById(id);
      var li = a.closest('li');
      if (t && current && t === current) {
        a.setAttribute('aria-current', 'page');
        if (li) li.setAttribute('data-current', '');
      } else if (t && currentSection && t === currentSection) {
        a.setAttribute('aria-current', 'location');
        if (li) li.removeAttribute('data-current');
      } else {
        a.removeAttribute('aria-current');
        if (li) li.removeAttribute('data-current');
      }
    });
  }

  /* The section at the top of the reading area, for the bar, the contents and the place kept. */
  var lastReadingSection = null;
  function sectionAtTop() {
    if (view !== 'chapter' || !current) return null;
    var limit = barBottom() + 32;
    var found = null;
    var secs = sectionMarks(current);
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= limit) found = secs[i];
      else break;
    }
    return found;
  }
  /* The Introduction's section under the bar: from the moment its first section reaches the bar until the contents
     after it do. Measured from the bar's first line, so that the running line a phone adds below it changes nothing. */
  function introAtTop() {
    if (view !== 'front' || !introSecs.length || !introName) return null;
    var line = tocButton ? tocButton.getBoundingClientRect().bottom + 6 : barBottom();
    var limit = Math.max(0, line) + 32;
    /* The running head ends with the Introduction: once its text has passed the reading line (the front matter that
       follows it, then the contents), the bar is the book's own head again. */
    if (toc && !toc.hidden && toc.getBoundingClientRect().top <= limit) return null;
    if (introText && introText.getBoundingClientRect().bottom <= limit) {
      for (var f = frontParts.length - 1; f >= 0; f--) {
        var fr = frontParts[f].getBoundingClientRect();
        if (fr.top <= limit && fr.bottom > limit) return frontParts[f].querySelector(':scope > .mg-sec-head');
      }
      return null;
    }
    var found = null;
    for (var i = 0; i < introSecs.length; i++) {
      var r = introSecs[i].getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.top <= limit) found = introSecs[i];
      else break;
    }
    return found;
  }
  function trackSection() {
    var at = introAtTop();
    if (at !== introSection) { introSection = at; updateBar(); }
    var tp = phoneBar && phoneBar.matches ? chapterTitlePassed() : null;
    if (tp !== titlePassed) { titlePassed = tp; setSection(posSection.getAttribute('data-raw') || ''); }
    var s = sectionAtTop();
    if (s === currentSection) return;
    currentSection = s;
    if (view === 'chapter') lastReadingSection = s;
    setSection(s ? headingText(sectionHeading(s)) : '');
    updateToc();
  }

  /* ------------------------------------------------------------------ addresses and history */

  function hashId() { return decode(location.hash.replace(/^#/, '')); }
  function urlFor(id, q, address) {
    var u;
    try { u = new URL(address || location.href, location.href); } catch (e) { return address || '#' + id; }
    if (q) u.searchParams.set('q', q); else u.searchParams.delete('q');
    u.hash = id ? id : '';
    return u.href.replace(/#$/, '');
  }
  function stateWith(patch, fresh) {
    var base = !fresh && history.state && typeof history.state === 'object' ? history.state : {};
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    var r = {};
    var br = !fresh && base.reader && typeof base.reader === 'object' ? base.reader : {};
    for (k in br) if (Object.prototype.hasOwnProperty.call(br, k)) r[k] = br[k];
    for (k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) r[k] = patch[k];
    out.reader = r;
    return out;
  }
  function replaceEntry(state, url) {
    try { history.replaceState(state, '', url == null ? location.href : url); return true; } catch (e) { return false; }
  }
  function pushEntry(state, url) {
    try { history.pushState(state, '', url); return true; } catch (e) { return false; }
  }
  var FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
  /* Where an element is, in a form that survives the page being shown again: an id, or an id and the number of the
     focusable element under it. */
  function locator(el) {
    if (!el || el === doc.body || el === root || !el.closest) return null;
    if (!main.contains(el) && !bar.contains(el)) return null;
    if (el.id && !el.closest('.reader-results')) return { id: el.id };
    var host = el.parentNode && el.parentNode.closest('[id]');
    if (!host) return null;
    var n = all(FOCUSABLE, host).indexOf(el);
    return n < 0 ? { id: host.id } : { id: host.id, n: n };
  }
  function located(at) {
    if (!at || typeof at.id !== 'string') return null;
    var host = doc.getElementById(at.id);
    if (!host) return null;
    if (typeof at.n !== 'number') return host;
    return all(FOCUSABLE, host)[at.n] || null;
  }
  /* The element at the top of the reading area with an address, and how far below the bar it is. */
  function topAnchor() {
    var y = barBottom() + 8;
    var el = null;
    if (typeof doc.elementFromPoint === 'function') {
      var hit = doc.elementFromPoint(Math.max(1, (window.innerWidth || 0) / 2), y);
      el = hit && hit.closest ? hit.closest('[id]') : null;
      if (el && !(current ? current.contains(el) : onFront(el))) el = null;
    }
    if (!el) el = (view === 'chapter' && (sectionAtTop() || current)) || current || null;
    if (!el || !el.id) return null;
    return { at: el.id, off: Math.round(el.getBoundingClientRect().top) };
  }
  /* The entry being left keeps the place, the scroll and the focus, so that Back returns to all three. */
  function leaveEntry(from, extra) {
    var patch = { id: current ? (currentSection || current).id : '', view: view, y: Math.round(window.pageYOffset || 0) };
    var a = topAnchor();
    if (a) { patch.at = a.at; patch.off = a.off; }
    var origin = from || doc.activeElement;
    if (view !== 'front' && toc && toc.contains(origin)) origin = tocButton;
    var f = locator(origin);
    patch.focus = f || null;
    patch.panel = 0;
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) patch[k] = extra[k];
    replaceEntry(stateWith(patch), extra && extra.q ? urlFor(hashId(), extra.q) : null);
  }
  var entryTimer = null;
  function saveEntrySoon() {
    clearTimeout(entryTimer);
    entryTimer = setTimeout(function () {
      var st = history.state && history.state.reader;
      if (!st) return;
      var patch = { y: Math.round(window.pageYOffset || 0) };
      var a = topAnchor();
      if (a) { patch.at = a.at; patch.off = a.off; }
      replaceEntry(stateWith(patch));
    }, 250);
  }

  /* Focus the reader gives itself (a returned reminder, a restored place) is not a reader arriving at a term by keys. */
  var quietFocus = null;
  function focusQuietly(el) {
    if (!el || !el.focus) return;
    var natural = /^(button|input|select|textarea|summary)$/.test(el.localName) || (el.localName === 'a' && el.hasAttribute('href'));
    if (!natural && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    quietFocus = el;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    quietFocus = null;
  }
  var revealed = null;
  function markRevealed(el) {
    if (revealed && revealed !== el) revealed.removeAttribute('data-revealed');
    revealed = el && el !== main ? el : null;
    if (revealed) revealed.setAttribute('data-revealed', '');
  }
  function scrollToEl(el) {
    if (!el || !el.scrollIntoView) return;
    if (el.matches && el.matches('h2.mg-ch-title') && el.closest('.mg-ch-head')) el = el.closest('.mg-ch-head');
    measureBar(); /* the page's scroll padding follows the bar's height as it is now (a phone's running line) */
    try { el.scrollIntoView({ block: 'start', behavior: 'auto' }); } catch (e) { el.scrollIntoView(true); }
  }
  /* A place reached by an address, a link or Back stays where it was put while the page settles. Fonts, formulas and
     figures that finish after arrival can change the height of the text above it; Chromium keeps the place by scroll
     anchoring, but WebKit has none and would carry the reader past it. The hold ends at the reader's first scroll, key,
     touch or click, or after twenty seconds. */
  var held = null;
  QH_PARTS.holding = function () { return held && held.el; };
  function releasePlace() { held = null; }
  function scrollToY(y) {
    var x = window.pageXOffset || 0;
    try { window.scrollTo({ left: x, top: y, behavior: 'instant' }); } catch (e) { window.scrollTo(x, y); }
  }
  function keepHeld() {
    var h = held;
    if (!h) return;
    if (Date.now() > h.until || !h.el.isConnected) { held = null; return; }
    var r = h.el.getBoundingClientRect();
    if (r.width || r.height) {
      var by = r.top - h.top;
      if (Math.abs(by) > 1) scrollToY((window.pageYOffset || 0) + by);
      h.y = window.pageYOffset || 0;
    }
    window.requestAnimationFrame(keepHeld);
  }
  var holder = null;
  function holdIn(place) {
    if (holder) holder.disconnect();
    holder = null;
    if (!window.ResizeObserver || !place) return;
    holder = new ResizeObserver(function () {
      var h = held;
      if (!h || !h.el.isConnected) { if (holder) holder.disconnect(); holder = null; return; }
      var r = h.el.getBoundingClientRect(), by = r.top - h.top;
      if ((r.width || r.height) && Math.abs(by) > .5) { scrollToY((window.pageYOffset || 0) + by); h.y = window.pageYOffset || 0; }
    });
    holder.observe(place);
    holder.observe(bar);
  }
  function holdPlace(el) {
    held = null;
    if (!el || !el.getBoundingClientRect || !window.requestAnimationFrame) return;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return;
    held = { el: el, top: r.top, y: window.pageYOffset || 0, until: Date.now() + 20000 };
    holdIn(current || front);
    window.requestAnimationFrame(keepHeld);
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, releasePlace, { capture: true, passive: true });
  });
  window.addEventListener('scroll', function () {
    /* A scroll the hold did not make (a scroll bar dragged, or the page's own move to another place) ends it. */
    if (held && Math.abs((window.pageYOffset || 0) - QH_PARTS.put()) <= 2) held.y = window.pageYOffset || 0;
    if (held && Math.abs((window.pageYOffset || 0) - held.y) > 2) held = null;
  }, { passive: true });
  /* What gets focus when a place is reached: a chapter or a section by its heading, anything else itself. */
  function focusFor(t) {
    if (!t) return placeHeading(null);
    if (isChapter(t)) return chapterHeading(t) || t;
    if (isPart(t)) return referenceHeading(t) || t;
    if (isSection(t)) return sectionHeading(t) || t;
    if (/^h[1-6]$/.test(t.localName)) return t;
    if (t === front) return placeHeading(null);
    if (t === toc) return (toc.getAttribute('aria-labelledby') && doc.getElementById(toc.getAttribute('aria-labelledby'))) || toc;
    return t;
  }
  /* A target inside closed disclosures (a statement in a row of the reference) is shown by opening them. */
  function openAround(t) {
    var aside = t.closest && t.closest('.mg-ch-aside');
    if (aside && t !== aside && !aside.hasAttribute('data-open')) {
      var toggle = aside.querySelector(':scope > .mg-aside-fold');
      aside.setAttribute('data-open', '');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
    }
    for (var d = t.parentNode && t.parentNode.closest ? t.parentNode.closest('details') : null; d;
         d = d.parentNode && d.parentNode.closest ? d.parentNode.closest('details') : null) {
      if (!d.open) d.open = true;
    }
    if (t.localName === 'details' && !t.open) t.open = true;
  }
  function revealCellNote(t, options) {
    return t && t.closest('.cell-note[hidden]') &&
      !fire(t, 'qh:reveal', { id: t.id, focus: options.focus !== false, scroll: options.scroll !== false }, true);
  }
  function arrive(t, o) {
    openAround(t);
    markRevealed(t);
    if (revealCellNote(t, o)) { holdPlace(t.closest('td')); return; }
    if (o.restore && restorePlace(o.restore, o.focus !== false)) return;
    var inComponent = t.closest && t.closest('[data-atlas-mount]');
    if (inComponent && !fire(t, 'qh:reveal', { id: t.id }, true)) return; /* the component shows it and moves focus */
    scrollToEl(t);
    holdPlace(t);
    if (o.focus !== false) focusQuietly(focusFor(t));
    if (o.marks) markWords(t, o.marks);
  }
  function restorePlace(st, withFocus) {
    var done = false;
    var at = st.at ? doc.getElementById(st.at) : null;
    if (at && (current ? current.contains(at) : onFront(at))) {
      window.scrollTo(0, Math.max(0, at.getBoundingClientRect().top + (window.pageYOffset || 0) - (st.off || 0)));
      holdPlace(at);
      done = true;
    } else if (typeof st.y === 'number') {
      window.scrollTo(0, st.y);
      done = true;
    }
    if (withFocus) {
      var f = located(st.focus);
      if (f && (ours(f) || bar.contains(f))) { focusQuietly(f); done = true; }
      else if (done) focusQuietly(focusFor(current) || main);
    }
    return done;
  }

  var lastId = null; /* the address last handled, so that a popstate and the hashchange after it count once */
  /* Show the place an address names. Options: push (a new history entry), replace (this entry), from (the control used,
     kept for Back), extra (more to keep in the entry left), focus (false: leave focus), restore (an entry's saved
     place), marks (search words to show), initial (the first address of the visit). */
  function go(id, o) {
    o = o || {};
    var target = resolve(id);
    if (!target && Object.prototype.hasOwnProperty.call(redirects, id) && typeof redirects[id] === 'string') {
      id = redirects[id];
      target = resolve(id);
      if (target && !o.push) o.replace = true;
    }
    if (!target) {
      var older = predecessor(id);
      if (older) { showPredecessor(id, older, o); return true; }
      var away = externalHref(id);
      if (away) {
        leaveFor(o.keepQuery ? urlFor(id, searchState.q, away) : away,
                 o.initial || (o.replace && !o.push) ? 'replace' : 'assign', o.from, o.extra);
        return true;
      }
      unknownAddress(id, o);
      return false;
    }
    if (!ours(target)) return false;
    var place = placeOf(target);
    closePeek(false);
    if (drawerOpen) closeDrawer(false);
    dismiss(false);
    if (o.push) {
      leaveEntry(o.from, o.extra);
      if (!pushEntry(stateWith({ id: id, view: place ? (isChapter(place) ? 'chapter' : 'reference') : 'front' }, true), urlFor(id))) {
        lastId = id;
        location.hash = id;
      }
    } else if (o.replace) {
      replaceEntry(stateWith({ id: id }), urlFor(id, o.keepQuery ? searchState.q : null));
    }
    lastId = id;
    show(place);
    arrive(target, o);
    later(trackSection);
    tellState();
    return true;
  }
  /* Before leaving for another page of the book: components are told (qh:leave, cancelable) and, unless the address is
     replaced, the entry left keeps the place, the focus and the search, so that Back returns to them. */
  function leaveFor(url, how, from, extra) {
    if (how !== 'replace') leaveEntry(from, extra);
    if (!fire(doc, 'qh:leave', { url: url, how: how }, true)) return;
    try { if (how === 'replace') location.replace(url); else location.assign(url); } catch (e) { location.href = url; }
  }
  function tellState() { fire(doc, 'qh:state', { q: searchState.q, view: view, id: current ? current.id : '' }); }

  /* An address the book does not have. A component may claim it (qh:unknown-anchor); else it is named, in view, with a
     search for its words. */
  function unknownAddress(id, o) {
    if (!fire(doc, 'qh:unknown-anchor', { id: id }, true)) return;
    if (o.initial || !current) show(o.initial ? null : current);
    var words = id.replace(/^(ch\d+|p\d+|def|thm|fig|sec|term|gl)-/i, '').replace(/-(h|p\d+)$/, '').replace(/[-_.]+/g, ' ').trim();
    var actions = [];
    if (/[a-z]{2}/i.test(words)) {
      actions.push({ text: fill(word('search-for'), { words: words }), act: function () { dismiss(false); openSearch(null, words); } });
    }
    var p = notice('unknown', fill(word('unknown'), { address: '#' + id }), actions);
    scrollToEl(notices);
    if (!o.initial) focusQuietly(p);
  }

  function showPredecessor(id, older, o) {
    if (o.initial || !current) show(null);
    if (o.push) {
      leaveEntry(o.from, o.extra);
      pushEntry(stateWith({ id: id, view: view }, true), urlFor(id));
    }
    lastId = id;
    var actions = older.targets.map(function (candidate) {
      var t = doc.getElementById(candidate);
      if (!t) return null;
      var heading = /^h[1-6]$/.test(t.localName) ? t :
        isSection(t) ? sectionHeading(t) : isChapter(t) ? chapterHeading(t) : isPart(t) ? referenceHeading(t) : null;
      var label = heading ? headingText(heading) : textOf(t, null, true) || textOf(t);
      if (label.length > 110) label = label.slice(0, 107).replace(/\s+\S*$/, '') + '…';
      var action = { text: fill(word('go-to'), { where: label || candidate }), href: '#' + candidate };
      var source = heading || t;
      if (source.querySelector('math')) {
        var snippet = snippetOf({ el: source, skip: '.anchor-sr, [aria-hidden="true"], [hidden], button' }, [], 110);
        if (snippet) {
          snippet.removeAttribute('class');
          all('[id]', snippet).forEach(function (node) { node.removeAttribute('id'); });
          var content = doc.createDocumentFragment();
          word('go-to').split('{where}').forEach(function (part, i) {
            if (i) content.appendChild(snippet.cloneNode(true));
            content.appendChild(doc.createTextNode(part));
          });
          action.content = content;
        }
      }
      return action;
    }).filter(Boolean);
    var p = notice('predecessor', word(older.ambiguous ? 'ambiguous-address' : 'changed-address'), actions);
    scrollToEl(notices);
    if (!o.initial) focusQuietly(p);
  }

  /* ------------------------------------------------------------------ the contents as a panel */

  /* The open panel keeps its heading and a close control in view while its list scrolls; the control stands outside
     the heading, so the contents keep their name. */
  var drawerClose = null;
  function openDrawer() {
    if (!toc) return;
    if (view === 'front') {
      scrollToEl(toc);
      focusQuietly(focusFor(toc));
      return;
    }
    /* The panel starts at the bar's own foot, measured now (the bar is one line or two). */
    measureBar();
    if (!drawerClose) {
      drawerClose = element('button', 'reader-drawer-close', '\u00d7');
      drawerClose.type = 'button';
      drawerClose.setAttribute('aria-label', word('close'));
      drawerClose.addEventListener('click', function () { closeDrawer(true); });
      toc.insertBefore(drawerClose, toc.firstChild);
    }
    drawerOpen = true;
    toc.removeAttribute('hidden');
    toc.setAttribute('data-drawer', '');
    tocButton.setAttribute('aria-expanded', 'true');
    var here = toc.querySelector('[aria-current="location"]') || toc.querySelector('[aria-current="page"]') || toc.querySelector('a[href]');
    if (here) {
      /* The panel opens on whole entries, under its heading: the part the place being read belongs to, its label
         first, then its chapters down to the one being read; where the part's opening would push that chapter past the
         middle of the panel, the chapter's own entry stands first. No entry is cut at the top. */
      try {
        var head = toc.querySelector('.mg-toc-h');
        var tr = toc.getBoundingClientRect();
        var top0 = head ? head.getBoundingClientRect().bottom : tr.top;
        var entry = (here.closest && (here.closest('.mg-toc-ch') || here.closest('li'))) || here;
        var part = here.closest ? here.closest('.mg-toc-part') : null;
        var partHead = part ? part.querySelector('.mg-toc-part-head') : null;
        var lead = partHead && entry.getBoundingClientRect().top - partHead.getBoundingClientRect().top < (tr.bottom - top0) * 0.55 ? partHead : entry;
        toc.scrollTop = Math.max(0, Math.round(toc.scrollTop + lead.getBoundingClientRect().top - top0 - 12));
        var active = here.getBoundingClientRect();
        if (active.top < top0 || active.bottom > tr.bottom) {
          toc.scrollTop += active.top - top0 - (tr.bottom - top0 - active.height) / 2;
        }
      } catch (e) { /* no layout */ }
      focusQuietly(here);
    }
  }
  function closeDrawer(returnFocus) {
    if (!toc || !drawerOpen) return;
    drawerOpen = false;
    toc.removeAttribute('data-drawer');
    if (view !== 'front') toc.setAttribute('hidden', '');
    tocButton.setAttribute('aria-expanded', 'false');
    if (returnFocus) focusQuietly(tocButton);
  }
  if (tocButton) {
    tocButton.addEventListener('click', function () { if (drawerOpen) closeDrawer(true); else openDrawer(); });
    toc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && drawerOpen) { event.preventDefault(); event.stopPropagation(); closeDrawer(true); }
    });
    toc.addEventListener('focusout', function (event) {
      var to = event.relatedTarget;
      if (!drawerOpen || !to || toc.contains(to) || to === tocButton) return;
      closeDrawer(false);
    });
  }

  /* ------------------------------------------------------------------ routes through the book */

  /* A route is served as a link with the chapters it takes, in order: a[data-route][data-route-chapters="ch01 ch03 …"].
     Following it makes the bar's previous and next follow the route until the reader leaves it. */
  var ROUTE_KEY = 'qh-reader-route';
  function routeFrom(a) {
    var list = (a.getAttribute('data-route-chapters') || '').split(/\s+/).filter(function (id) {
      var c = doc.getElementById(id);
      return c && chapters.indexOf(c) >= 0;
    });
    return list.length ? { id: a.getAttribute('data-route'), name: textOf(a), list: list } : null;
  }
  function setRoute(r) {
    route = r;
    sessionSet(ROUTE_KEY, r ? JSON.stringify(r) : null);
    updateBar();
  }
  (function () {
    var raw = sessionGet(ROUTE_KEY);
    if (!raw) return;
    try {
      var r = JSON.parse(raw);
      var link = r && typeof r.id === 'string' ? all('[data-route]', main).filter(function (a) { return a.getAttribute('data-route') === r.id; })[0] : null;
      route = link ? routeFrom(link) : null;
    } catch (e) { route = null; }
  })();
  routeLeave.addEventListener('click', function () {
    setRoute(null);
    focusQuietly(tocButton || nextLink);
  });

  /* ------------------------------------------------------------------ reminders for cross-references */

  var peek = element('div', 'reader-peek');
  peek.id = 'reader-peek';
  peek.setAttribute('role', 'dialog');
  peek.hidden = true;
  var peekHead = peek.appendChild(element('div', 'reader-peek-head'));
  var peekWhere = peekHead.appendChild(element('p', 'reader-peek-where'));
  peekWhere.id = 'reader-peek-where';
  peekWhere.tabIndex = -1;
  var peekClose = peekHead.appendChild(element('button', 'reader-peek-close', '×'));
  peekClose.type = 'button';
  peekClose.setAttribute('aria-label', word('close'));
  var peekBody = peek.appendChild(element('div', 'reader-peek-body'));
  var peekFoot = peek.appendChild(element('p', 'reader-peek-foot'));
  var peekGo = peekFoot.appendChild(element('a', 'reader-peek-go'));
  doc.body.appendChild(peek);
  var peekFrom = null;    /* the cross-reference the reminder belongs to */
  var peekTarget = null;
  var peekPinned = false;
  var hideTimer = null;
  var openTimer = null;

  function whereOf(t) {
    var place = placeOf(t);
    if (!place) return word('front');
    if (isPart(place)) return headingText(referenceHeading(place));
    var where = fill(word('chapter'), { n: chapterNumber(place) });
    var sec = sectionOf(t);
    if (sec && sec !== t && place.contains(sec)) where += ' · ' + headingText(sectionHeading(sec));
    else if (t === place || t === sec) where += ' · ' + (t === place ? chapterTitle(place) : headingText(sectionHeading(sec)));
    return where;
  }
  function firstParagraph(scope) {
    return all('p', scope).filter(function (p) {
      return !p.closest('[data-chapter-kicker], [data-prerequisites], [data-chapter-end], nav, figure, header, .reader-notices, ' + ENV) &&
        textOf(p).length > 0;
    })[0] || null;
  }
  function firstParagraphAfter(h) {
    var place = placeOf(h);
    var list = place ? all('p', place) : [];
    for (var i = 0; i < list.length; i++) {
      if (!(h.compareDocumentPosition(list[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
      if (list[i].closest('nav, figure, [data-prerequisites], [data-chapter-end]')) continue;
      if (textOf(list[i])) return list[i];
    }
    return null;
  }
  function peekContent(t) {
    var frag = doc.createDocumentFragment();
    if (t.localName === 'figure') {
      var title = blockTitle(t);
      if (title) frag.appendChild(cleanCopy(title, 'p'));
      var cap = t.querySelector('figcaption');
      if (cap) frag.appendChild(cleanCopy(cap, 'div'));
      return frag;
    }
    if (isChapter(t)) {
      var parts = chapterTitleParts(t);
      if (parts.h) {
        var head = element('p', 'reader-peek-title', fill(word('chapter'), { n: chapterNumber(t) }) + ' · ');
        (parts.dropped ? parts.nodes : [parts.h]).forEach(function (k) {
          if (k.nodeType === 3) head.appendChild(doc.createTextNode(k.nodeValue));
          else if (k.nodeType === 1) head.appendChild(inlineCopy(k));
        });
        frag.appendChild(head);
      }
      var tocLink = toc && all('a[data-chapter-link]', toc).find(function (link) {
        return link.hash === '#' + t.id;
      });
      var summary = t.querySelector('[data-chapter-summary]') ||
        (tocLink && tocLink.parentElement.querySelector('.mg-toc-summary')) || firstParagraph(t);
      if (summary) frag.appendChild(cleanCopy(summary, summary.localName === 'p' ? 'p' : 'div'));
      var pre = t.querySelector('[data-prerequisites]');
      if (pre && pre.querySelector('a[href]')) frag.appendChild(cleanCopy(pre));
      return frag;
    }
    if (isSection(t) || isPart(t) || (/^h[2-6]$/.test(t.localName) && placeOf(t) && sectionMarks(placeOf(t)).indexOf(t) >= 0)) {
      var sh = isPart(t) ? referenceHeading(t) : sectionHeading(t);
      if (sh) {
        var shc = spaceParts(cleanCopy(sh, 'p'));
        shc.className = 'reader-peek-title';
        frag.appendChild(shc);
      }
      var fp = /^h[2-6]$/.test(t.localName) ? firstParagraphAfter(t) : firstParagraph(t);
      if (fp) {
        frag.appendChild(cleanCopy(fp, 'p'));
        // A mathematical paragraph can span a display and its continuation.
        for (var part = fp.nextElementSibling; part && part.matches('.mg-display, p.mg-cont'); part = part.nextElementSibling) {
          frag.appendChild(cleanCopy(part, part.localName));
        }
      }
      return frag;
    }
    if (t.localName === 'dt') {
      frag.appendChild(cleanCopy(t, 'p'));
      for (var n = t.nextElementSibling; n && n.localName === 'dd'; n = n.nextElementSibling) frag.appendChild(cleanCopy(n, 'div'));
      return frag;
    }
    if (t.firstElementChild && t.firstElementChild.localName === 'dt') {
      all(':scope > dt, :scope > dd', t).forEach(function (n) { frag.appendChild(cleanCopy(n, n.localName === 'dt' ? 'p' : 'div')); });
      return frag;
    }
    if (/^h[1-6]$/.test(t.localName)) {
      frag.appendChild(cleanCopy(t, 'p'));
      return frag;
    }
    frag.appendChild(cleanCopy(t));
    return frag;
  }
  /* Inline targets (a defined word, a marker) are shown with the block that holds them. */
  var INLINE = /^(a|abbr|b|cite|code|dfn|em|i|mark|q|s|small|span|strong|sub|sup|u|var)$/;
  function peekBlock(t) {
    if (!INLINE.test(t.localName)) return t;
    return t.parentNode && t.parentNode.closest ? t.parentNode.closest(ENV + ', figure, ' + STRUCT + ', ' + DISPLAY + ', ' + SECTION + ', ' + CHAPTER + ', ' + REFERENCE) || t : t;
  }
  /* A link in the text of a chapter or the reference to a place of the book opens a reminder: by its data-ref, or by
     where it stands (in running text, not in a navigation list). data-ref="none" makes it an ordinary link. */
  function isReference(a) {
    if (!main.contains(a) || a.closest('[data-atlas-mount]')) return false;
    var r = a.getAttribute('data-ref');
    if (r === 'none') return false;
    if (r) return true;
    if (a.closest('nav, [data-reader-toc], [data-chapter-end], [data-chapter-kicker], .reader-notices, [data-reader-front], [data-route]')) return false;
    return !!(a.closest(CHAPTER + ', ' + REFERENCE));
  }
  function targetOfLink(a) {
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) !== '#') return null;
    var id = decode(href.slice(1));
    var t = resolve(id);
    if (!t && Object.prototype.hasOwnProperty.call(redirects, id)) t = resolve(redirects[id]);
    return t;
  }
  /* Terms. A phrase the author has linked to its defining passage carries data-ref="definition", the passage as
     data-definition-target and the author's brief statement of the definition as data-definition-preview. On hover or
     keyboard focus the reminder shows that statement with a visible link to the passage; a tap, a click or Enter keeps
     it open. Nothing here generates a definition or guesses a target: a term without the author's preview, or whose
     passage this page cannot show, stays an ordinary link. */
  function isTerm(a) {
    return !!a && a.localName === 'a' && a.getAttribute('data-ref') === 'definition' && !!(a.getAttribute('data-definition-preview') || a.getAttribute('data-definition-template'));
  }
  /* A link to a defining passage for which the author gave no brief statement shows the passage itself (the
     cross-reference reminder), and like a term it does so on keyboard focus as well as on hover and on a press. */
  function isDefinitionLink(a) {
    return !!a && a.localName === 'a' && a.getAttribute('data-ref') === 'definition' && !isTerm(a) && isReference(a);
  }
  function selectingIn(node) {
    var s = window.getSelection ? window.getSelection() : null;
    return !!s && !s.isCollapsed && s.rangeCount > 0 && s.getRangeAt(0).intersectsNode(node);
  }
  var termDescribedBy = null; /* the term's own aria-describedby while the reminder describes it */
  var nearTarget = null;      /* a defining passage already on the screen, outlined while its term is shown */
  function definitionTitle(t) {
    var b = t.matches(ENV) ? t : t.closest(ENV);
    if (b && main.contains(b)) {
      var title = blockTitle(b);
      if (title) return textOf(title).replace(/\s*[.:]\s*$/, '');
    }
    if (/^h[1-6]$/.test(t.localName)) return headingText(t);
    var display = t.closest('.mg-display');
    if (display && display.getAttribute('data-tag')) return fill(word('define-equation'), { n: '(' + display.getAttribute('data-tag') + ')' });
    return word('define-text');
  }
  /* The place of a definition in brief, as a chapter and its numbered section ("Chapter 1 · §1.1"); the full place,
     with the section's title, is the link's accessible name. */
  function whereShort(t) {
    var place = placeOf(t);
    if (!place || isPart(place)) return whereOf(t);
    var where = fill(word('chapter'), { n: chapterNumber(place) });
    var sec = sectionOf(t);
    var h = sec && place.contains(sec) ? sectionHeading(sec) : null;
    var m = h && /^(\d+(?:\.\d+)+)\s/.exec(headingText(h));
    return m ? where + ' · §' + m[1] : where;
  }
  /* A reminder opened by keys stays while its link keeps the focus and is on the screen, and also while the browser
     is still bringing that link into view: the scroll that focus causes may take several frames, with the link
     still below or above the screen, on a long page or where scrolling is animated. */
  var keyedFrom = null;
  var keyedAt = 0;
  function keptByKeys() {
    return !!peekFrom && keyedFrom === peekFrom && doc.activeElement === peekFrom &&
      (onScreen(peekFrom) || Date.now() - keyedAt < 1500);
  }
  function onScreen(t) {
    if (!t.getClientRects().length) return false;
    var r = t.getBoundingClientRect();
    return r.bottom > barBottom() + 8 && r.top < (window.innerHeight || 0) - 8;
  }
  function openDefinition(a, pin) {
    var href = a.getAttribute('href') || '';
    var local = href.charAt(0) === '#';
    var t = local ? targetOfLink(a) : null;
    if (local && (!t || !ours(t))) return false;
    if (t && t.contains(a)) return false; /* the term inside its own definition */
    clearTimeout(hideTimer);
    clearTimeout(openTimer);
    if (peekFrom && peekFrom !== a) releaseTerm();
    peekFrom = a;
    peekTarget = t;
    peekPinned = !!pin;
    peekBody.textContent = '';
    var title = a.getAttribute('data-definition-heading') || (t ? definitionTitle(t) : word('define-kind'));
    peekBody.appendChild(element('p', 'reader-define-title', title));
    var supplied = a.getAttribute('data-definition-template');
    var definition = supplied && doc.getElementById(supplied);
    var text = peekBody.appendChild(element(definition ? 'div' : 'p', 'reader-define-text', a.getAttribute('data-definition-preview')));
    if (definition) text.appendChild(definition.content.cloneNode(true));
    text.id = 'reader-define-text';
    var where = t ? whereOf(t) : word('define-reference');
    peekWhere.textContent = t ? whereShort(t) : where;
    var near = !!t && onScreen(t);
    peekGo.href = local ? '#' + give(t) : a.getAttribute('href');
    peekGo.textContent = near ? word('define-go-here') : word('define-go');
    peekGo.setAttribute('aria-label', (near ? word('define-go-here') : word('define-go')) + ': ' + title + ', ' + where);
    peek.setAttribute('aria-label', title + ' — ' + where);
    peek.setAttribute('data-kind', 'definition');
    peek.setAttribute('data-term', '');
    if (pin) peek.setAttribute('role', 'dialog'); else peek.removeAttribute('role');
    if (termDescribedBy === null) termDescribedBy = a.getAttribute('aria-describedby') || '';
    a.setAttribute('aria-describedby', ((termDescribedBy ? termDescribedBy + ' ' : '') + text.id).trim());
    if (near) { nearTarget = peekBlock(t); nearTarget.setAttribute('data-definition-near', ''); }
    peek.hidden = false;
    if (pin) a.setAttribute('aria-expanded', 'true');
    placePeek(true);
    /* A long statement scrolls in its own box, reachable by keys. */
    if (peekBody.scrollHeight > peekBody.clientHeight + 1) { peekBody.tabIndex = 0; peekBody.setAttribute('aria-labelledby', text.id); }
    else { peekBody.removeAttribute('tabindex'); peekBody.removeAttribute('aria-labelledby'); }
    if (pin) focusQuietly(peekWhere);
    return true;
  }
  /* The term's own attributes back as they were when its reminder closes or moves to another term. */
  function releaseTerm() {
    if (peekFrom) {
      peekFrom.removeAttribute('aria-expanded');
      if (termDescribedBy !== null) {
        if (termDescribedBy) peekFrom.setAttribute('aria-describedby', termDescribedBy); else peekFrom.removeAttribute('aria-describedby');
      }
    }
    termDescribedBy = null;
    if (nearTarget) nearTarget.removeAttribute('data-definition-near');
    nearTarget = null;
    peek.removeAttribute('data-term');
    peek.setAttribute('role', 'dialog');
    peekBody.removeAttribute('tabindex');
    peekBody.removeAttribute('aria-labelledby');
    peekGo.removeAttribute('aria-label');
    sheetRoom(0);
  }
  /* On a narrow screen the reminder is a sheet at the foot of the screen. The page gains room below its text while the
     sheet is open, so that a term near the end of the page can still be read above it. */
  function sheetRoom(px) {
    if (px) main.style.setProperty('--reader-sheet-room', px + 'px'); else main.style.removeProperty('--reader-sheet-room');
    if (px) main.setAttribute('data-sheet-open', ''); else main.removeAttribute('data-sheet-open');
  }
  /* Back to the reading after a definition was followed: a control beside the defining passage, until the place changes. */
  var returnControl = null;
  function offerReturn(term, block) {
    clearReturn();
    if (!term || !block || !block.parentNode) return;
    var p = element('p', 'reader-return');
    p.setAttribute('data-reader-skip', '');
    var b = p.appendChild(element('button', 'reader-return-button', fill(word('define-return'), { term: textOf(term) })));
    b.type = 'button';
    b.addEventListener('click', function () { clearReturn(); history.back(); });
    block.parentNode.insertBefore(p, block.nextSibling);
    returnControl = p;
  }
  function clearReturn() {
    if (returnControl && returnControl.parentNode) returnControl.parentNode.removeChild(returnControl);
    returnControl = null;
  }
  function openPeek(a, pin, target) {
    if (isTerm(a) && !target) return openDefinition(a, pin);
    var t = target || targetOfLink(a);
    if (!t || !ours(t) || onFront(t)) return false;
    clearTimeout(hideTimer);
    clearTimeout(openTimer);
    if (peekFrom) releaseTerm();
    peekFrom = a;
    peekTarget = t;
    peekPinned = !!pin;
    peekBody.textContent = '';
    peekBody.appendChild(peekContent(peekBlock(t)));
    var where = whereOf(t);
    peekWhere.textContent = where;
    var b = peekBlock(t);
    var name = isChapter(b) ? chapterName(b) : (isSection(b) ? headingText(sectionHeading(b)) : textOf(blockTitle(b))) || textOf(a);
    peek.setAttribute('aria-label', name + (name === where ? '' : ' — ' + where));
    peekGo.href = '#' + give(t);
    peekGo.textContent = fill(word('go-to'), { where: isChapter(t) ? fill(word('chapter'), { n: chapterNumber(t) }) : where });
    peek.setAttribute('data-kind', t.getAttribute('data-ref-kind') || a.getAttribute('data-ref') || '');
    /* Shown without a press, a definition's passage describes its link, as a term's statement does. */
    if (!pin && isDefinitionLink(a)) {
      peek.removeAttribute('role');
      peekBody.id = 'reader-peek-body';
      if (termDescribedBy === null) termDescribedBy = a.getAttribute('aria-describedby') || '';
      a.setAttribute('aria-describedby', ((termDescribedBy ? termDescribedBy + ' ' : '') + peekBody.id).trim());
    }
    peek.hidden = false;
    if (pin) a.setAttribute('aria-expanded', 'true');
    if (a.localName === 'button') a.setAttribute('aria-controls', 'reader-peek');
    placePeek();
    if (pin) focusQuietly(peekWhere);
    return true;
  }
  function closePeek(returnFocus) {
    clearTimeout(hideTimer);
    clearTimeout(openTimer);
    if (peek.hidden) return;
    var from = peekFrom;
    var hadFocus = peek.contains(doc.activeElement);
    peek.hidden = true;
    uncoverMargin();
    releaseTerm();
    peekBody.textContent = '';
    peekFrom = null;
    peekTarget = null;
    peekPinned = false;
    if (from && (returnFocus || hadFocus) && from.isConnected) { quietFocus = from; from.focus(); quietFocus = null; }
  }
  /* A definition standing in the margin column hides, whole, each block of the margin it overlaps (the chapter's map,
     the chapters it draws on, ...), so nothing there shows half drawn beside it; they return when it closes. */
  var underPeek = [];
  function uncoverMargin() {
    underPeek.forEach(function (el) { el.removeAttribute('data-under-peek'); });
    underPeek = [];
  }
  function coverMargin() {
    uncoverMargin();
    var pr = peek.getBoundingClientRect();
    Array.prototype.forEach.call(doc.querySelectorAll('.mg-ch-aside > *, .mg-front-rail > *'), function (el) {
      var er = el.getBoundingClientRect();
      if (er.height && er.bottom > pr.top && er.top < pr.bottom && er.right > pr.left && er.left < pr.right) {
        el.setAttribute('data-under-peek', '');
        underPeek.push(el);
      }
    });
  }
  /* Beside the cross-reference on a wide screen: the page's style decides, from the place given here. On a narrow
     screen the page shows the reminder as a sheet and these are not used. */
  function placePeek(opening) {
    if (peek.hidden || !peekFrom) return;
    var rects = peekFrom.getClientRects ? peekFrom.getClientRects() : [];
    var r = rects && rects.length ? rects[0] : peekFrom.getBoundingClientRect();
    var vh = window.innerHeight || 0;
    var below = vh - r.bottom;
    var h = peek.offsetHeight || 0;
    var downward = below >= Math.min(h + 16, 320) || below >= r.top;
    /* A term's definition on a wide screen goes beside the paragraph, level with the term, where it covers no text: in
       the chapter's margin column where the page has one (on its left edge), else just right of the paragraph. It
       narrows to the room there, down to 18rem; with less room it stands under or over the term as any reminder. */
    if (peek.hasAttribute('data-term') && !media('(max-width: 640px)')) {
      var br = peekBlock(peekFrom).getBoundingClientRect();
      var sx = br.right + 24, sw = 0;
      var frame = peekFrom.closest ? peekFrom.closest('.mg-ch-frame, .mg-front-frame') : null;
      if (frame && window.getComputedStyle) {
        var cols = String(window.getComputedStyle(frame).gridTemplateColumns || '').split(' ').map(parseFloat);
        if (cols.length >= 3 && isFinite(cols[0]) && isFinite(cols[1]) && isFinite(cols[2])) {
          sx = frame.getBoundingClientRect().left + cols[0] + cols[1];
          sw = cols[2];
        }
      }
      var rem = parseFloat(window.getComputedStyle ? window.getComputedStyle(doc.documentElement).fontSize : '') || 16;
      /* It ends where the page's own rules end (the content edge of the chapter or front), never past it. */
      var limit = (window.innerWidth || 0) - 16;
      var host = peekFrom.closest ? peekFrom.closest('.mg-chapter, .mg-front') : null;
      if (host && window.getComputedStyle) {
        limit = Math.min(limit, host.getBoundingClientRect().right - (parseFloat(window.getComputedStyle(host).paddingRight) || 0));
      }
      var room = limit - sx;
      var sideW = sw ? Math.min(sw, room) : Math.min(room, 25 * rem);
      if (sx >= br.right + 8 && sideW >= 14 * rem) {
        peek.setAttribute('data-placement', 'side');
        peek.style.setProperty('--peek-x', Math.round(sx) + 'px');
        peek.style.setProperty('--peek-w', Math.round(sideW) + 'px');
        var sh = peek.offsetHeight || h;
        peek.style.setProperty('--peek-y', Math.round(Math.max(barBottom() + 8, Math.min(r.top - 8, vh - sh - 8))) + 'px');
        coverMargin();
        return;
      }
    }
    uncoverMargin();
    /* A term's definition on a screen without the margin column (below 1000px) and no room beside the paragraph is
       the sheet at the foot of the screen, as on a phone, so it never stands over the lines round the term. */
    var sheet = peek.hasAttribute('data-term') && (media('(max-width: 640px)') || media('(max-width: 999.98px)'));
    peek.setAttribute('data-placement', sheet && !media('(max-width: 640px)') ? 'sheet' : (downward ? 'below' : 'above'));
    peek.style.setProperty('--peek-x', Math.round(r.left) + 'px');
    peek.style.setProperty('--peek-y', Math.round(downward ? r.bottom : r.top) + 'px');
    /* A sheet: the term it belongs to is kept readable above it, even at the end of the page. */
    if (opening && sheet) {
      var sheetTop = peek.getBoundingClientRect().top;
      if (r.bottom > sheetTop - 12) {
        sheetRoom(Math.ceil(vh - sheetTop + 24));
        window.scrollBy(0, Math.ceil(r.bottom - sheetTop + 24));
      }
    }
    if (opening) snapSheet();
  }
  /* A sheet's top edge never cuts a line of text through its letters: it is moved into the gap between two lines, the
     sheet giving up the line it would cut (or, where it would then be too short, covering that line whole). Done when
     the sheet opens and again when the page comes to rest; never while it scrolls. */
  function snapSheet() {
    peek.style.removeProperty('max-height');
    peek.style.removeProperty('min-height');
    if (peek.hidden || !peekFrom || !doc.caretRangeFromPoint) return;
    var place = peek.getAttribute('data-placement');
    if (!(place === 'sheet' || (peek.hasAttribute('data-term') && media('(max-width: 640px)')))) return;
    var pr = peek.getBoundingClientRect();
    var vh = window.innerHeight || 0;
    var edge = pr.top;
    if (!(edge > 0 && edge < vh)) return;
    var host = (peekFrom.closest && peekFrom.closest('p, li, dd, td, figcaption')) || main;
    var hr = host.getBoundingClientRect();
    var xs = [Math.round(hr.left + Math.min(hr.width / 2, 120)), Math.round(hr.left + 12), Math.round((window.innerWidth || 0) / 2)];
    /* The text boxes of the lines round the edge, read through the sheet (which is not hit while they are read). */
    var boxes = [];
    var events = peek.style.pointerEvents;
    peek.style.pointerEvents = 'none';
    for (var y = Math.max(0, edge - 72); y <= Math.min(vh - 1, edge + 72); y += 4) {
      for (var j = 0; j < xs.length; j++) {
        var range = doc.caretRangeFromPoint(xs[j], y);
        var node = range && range.startContainer;
        if (!node || node.nodeType !== 3 || !node.length || peek.contains(node)) continue;
        var off = Math.max(0, Math.min(range.startOffset, node.length - 1));
        var one = doc.createRange();
        one.setStart(node, off);
        one.setEnd(node, off + 1);
        var rects = one.getClientRects();
        for (var i = 0; i < rects.length; i++) if (rects[i].height > 0 && rects[i].height < 64) boxes.push(rects[i]);
      }
    }
    peek.style.pointerEvents = events;
    function inside(yy) { return boxes.some(function (b) { return b.top < yy && b.bottom > yy; }); }
    if (!inside(edge)) return;
    /* The nearest edge in a gap between lines. The sheet grows to take the cut line whole, so that its own text keeps
       its room; it gives up the line instead only where its text already scrolls within it. */
    var body = peek.querySelector('.reader-peek-body');
    var scrolls = !!body && body.scrollHeight > body.clientHeight + 1;
    var best = null;
    boxes.forEach(function (b) {
      [b.bottom + 2, b.top - 2].forEach(function (yy) {
        if (yy <= 0 || yy >= vh || inside(yy)) return;
        var hgt = vh - yy;
        if (hgt > vh * 0.62 || hgt < Math.min(pr.height, 9 * 16)) return;
        var cost = Math.abs(yy - edge) + (yy > edge && !scrolls ? 1000 : 0);
        if (!best || cost < best.cost) best = { y: yy, cost: cost };
      });
    });
    if (!best) return;
    if (best.y > edge) peek.style.maxHeight = Math.floor(vh - best.y) + 'px';
    else peek.style.minHeight = Math.ceil(vh - best.y) + 'px';
  }
  var snapTimer = null;
  function hideSoon() {
    if (peekPinned) return;
    clearTimeout(hideTimer);
    /* A term's definition may stand beside the paragraph: the pointer is given time to cross to it. */
    hideTimer = setTimeout(function () { if (!peekPinned) closePeek(false); }, peek.hasAttribute('data-term') ? 700 : 300);
  }
  peekClose.addEventListener('click', function () { closePeek(true); });
  peek.addEventListener('click', function (event) {
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a || !peek.contains(a) || !plainClick(event)) return;
    var from = peekFrom;
    var term = isTerm(from) ? from : null;
    var href = a.getAttribute('href');
    if (href.charAt(0) !== '#') {
      /* A definition in another page of the book: the entry left keeps the place, as for any link to that page. */
      if (!bookPage(a.href)) return;
      event.preventDefault();
      closePeek(false);
      leaveFor(a.href, 'assign', from);
      return;
    }
    event.preventDefault();
    var id = decode(href.slice(1));
    closePeek(false);
    if (go(id, { push: true, from: from }) && term) {
      var t = resolve(id);
      if (t) offerReturn(term, peekBlock(t));
    }
  });
  var TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  function reachable(el) {
    if (!el || el.hidden || el.closest('[hidden]')) return false;
    return !el.closest('[inert]');
  }
  function nextAfter(el) {
    var list = all(TABBABLE).filter(function (n) { return !peek.contains(n) && reachable(n); });
    for (var i = 0; i < list.length; i++) {
      if (el.compareDocumentPosition(list[i]) & Node.DOCUMENT_POSITION_FOLLOWING && !el.contains(list[i])) return list[i];
    }
    return null;
  }
  peek.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePeek(true); return; }
    if (event.key !== 'Tab') return;
    var inside = all(TABBABLE, peek).filter(reachable);
    if (!inside.length) return;
    if (!event.shiftKey && event.target === inside[inside.length - 1]) {
      /* Past the end of the reminder, Tab goes on in the text after the cross-reference. */
      var from = peekFrom;
      var after = from ? nextAfter(from) : null;
      event.preventDefault();
      closePeek(false);
      if (after) after.focus(); else if (from) from.focus();
    } else if (event.shiftKey && (event.target === inside[0] || event.target === peekWhere)) {
      event.preventDefault();
      closePeek(true);
    }
  });
  peek.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
  peek.addEventListener('mouseleave', hideSoon);

  function refLink(node) {
    var a = node && node.closest ? node.closest('a[href]') : null;
    return a && (isTerm(a) || (a.getAttribute('href').charAt(0) === '#' && isReference(a))) ? a : null;
  }
  if (hoverCapable) {
    /* A reminder on hover opens only after the pointer has moved over the link and rested, and stays while the pointer
       is on the link or on the reminder. */
    var lastXY = '';
    main.addEventListener('mousemove', function (event) {
      var xy = event.screenX + ',' + event.screenY;
      var moved = xy !== lastXY;
      lastXY = xy;
      var a = refLink(event.target);
      /* Not while a button is held: the reader may be selecting text. */
      if (event.buttons) { clearTimeout(openTimer); return; }
      if (!a || !moved) return;
      if (peekFrom === a && !peek.hidden) { clearTimeout(hideTimer); return; }
      if (peekPinned) return;
      clearTimeout(openTimer);
      openTimer = setTimeout(function () {
        QH_PARTS.when(QH_PARTS.named(a), function () { if (!peekPinned && (!a.matches || a.matches(':hover'))) openPeek(a, false); }, true);
      }, isTerm(a) || isDefinitionLink(a) ? 300 : 380);
    });
    /* Pressing the button begins a selection or a click: a reminder waiting to open on hover does not. */
    main.addEventListener('mousedown', function () { clearTimeout(openTimer); }, true);
    main.addEventListener('mouseout', function (event) {
      var a = refLink(event.target);
      if (!a) return;
      var to = event.relatedTarget;
      if (to && (a.contains(to) || peek.contains(to))) return;
      clearTimeout(openTimer);
      if (peekFrom === a) hideSoon();
    });
  }
  /* A term, or a link to a definition, reached by keys shows the definition at once, described to a screen reader;
     leaving it closes what only reaching it opened. Focus the reader gives itself, or a click's focus, opens nothing. */
  main.addEventListener('focusin', function (event) {
    var a = event.target;
    if (!(isTerm(a) || isDefinitionLink(a)) || a === quietFocus || peekPinned) return;
    var keyed = true;
    try { keyed = a.matches(':focus-visible'); } catch (e) { keyed = true; }
    if (!keyed) return;
    clearTimeout(openTimer);
    keyedFrom = a;
    keyedAt = Date.now();
    QH_PARTS.when(QH_PARTS.named(a), function () { if (doc.activeElement === a && (peek.hidden || peekFrom !== a)) openPeek(a, false); }, true);
  });
  main.addEventListener('focusout', function (event) {
    var a = event.target;
    if (!(isTerm(a) || isDefinitionLink(a)) || peekFrom !== a || peekPinned) return;
    var to = event.relatedTarget;
    if (to && peek.contains(to)) return;
    closePeek(false);
  });

  /* ------------------------------------------------------------------ search */

  function fold(s) {
    return (s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[‘’ʼ]/g, '\'').replace(/[“”„‟«»]/g, '"').replace(/[‐-―−]/g, '-');
  }
  /* TeX compared without braces or spaces, with \geq, \leq and \neq as \ge, \le and \ne. */
  function texNorm(s) {
    return fold(s).replace(/\\(geq|leq|neq)(?![a-z])/g, function (m, c) { return '\\' + c.slice(0, 2); }).replace(/[{}\s]/g, '');
  }
  function foldMap(s) {
    var out = '';
    var from = [];
    var to = [];
    for (var i = 0; i < s.length;) {
      var cp = s.codePointAt(i);
      var ch = String.fromCodePoint(cp);
      var f = fold(ch);
      for (var j = 0; j < f.length; j++) { out += f[j]; from.push(i); to.push(i + ch.length); }
      i += ch.length;
    }
    return { text: out, from: from, to: to };
  }
  var GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ',
                vartheta: 'θ', iota: 'ι', kappa: 'κ', varkappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'π',
                rho: 'ρ', varrho: 'ρ', sigma: 'σς', varsigma: 'ς', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ',
                psi: 'ψ', omega: 'ω' };
  var TEXY = /[\\_^{}]/;
  var LETTERLIKE = /[℀-⅏]|\ud835[\udc00-\udfff]/; /* ℂ, ℤ, 𝔰 ...: folding would turn them into plain letters */
  function parseQuery(q) {
    var out = [];
    String(q || '').replace(/>=/g, '≥').replace(/<=/g, '≤').replace(/[“”„‟«»]/g, '"')
      .replace(/(\\[A-Za-z]+)\s+(?=\{|[A-Za-z0-9](?![A-Za-z0-9]))/g, '$1')
      .replace(/"([^"]+)(?:"|$)|(\S+)/g, function (_, phrase, w) {
        var raw = phrase ? phrase.replace(/\s+/g, ' ').trim() : w.replace(/^["'.,;:!?()[\]]+|["'.,;:!?()[\]]+$/g, '');
        if (!raw) return '';
        var f = fold(raw);
        var kind = TEXY.test(raw) ? 'tex' : LETTERLIKE.test(raw) ? 'letterlike' :
                   (!phrase && Object.prototype.hasOwnProperty.call(GREEK, f)) ? 'greek' : 'text';
        var plain = kind === 'tex' ? fold(raw.replace(/\\[A-Za-z]+/g, '').replace(/[_^{}$]/g, '')) : '';
        out.push({ w: f, raw: raw.toLowerCase(), tex: texNorm(raw), kind: kind, plain: /[a-z]{3}/.test(plain) && plain !== f ? plain : '',
                   strict: kind === 'text' && /^[0-9a-z][0-9a-z '-]*$/.test(f) && f.replace(/[^0-9a-z]/g, '').length <= 5 });
        return '';
      });
    return out;
  }
  var WORDCHAR = /[0-9a-zµÀ-ɏͰ-ϿЀ-ӿ]/;
  function isWordChar(c) { return !!c && WORDCHAR.test(c); }
  /* How a word occurs in a field: 3 as a whole word, 2 at the start of a word, 1 inside a word, 0 not at all. */
  function grade(field, w, strict) {
    if (!field || !w) return 0;
    var lead = isWordChar(w.charAt(0));
    var tail = isWordChar(w.charAt(w.length - 1));
    var best = 0;
    for (var at = field.indexOf(w); at >= 0; at = field.indexOf(w, at + 1)) {
      var start = !lead || !isWordChar(field.charAt(at - 1));
      if (strict && !start) continue;
      var end = !tail || !isWordChar(field.charAt(at + w.length));
      var g = start && end ? 3 : start ? 2 : 1;
      if (g > best) { best = g; if (g === 3) break; }
    }
    return best;
  }
  function weigh(u, t) {
    if (t.kind === 'tex') {
      var tt = function (f) { return Math.max(grade(f, t.w, false), t.plain ? grade(f, t.plain, false) : 0); };
      return Math.max(tt(u.ft) * 4 + tt(u.fb) + tt(u.fc) / 2, u.ttex.indexOf(t.tex) >= 0 ? 4 : u.tex.indexOf(t.tex) >= 0 ? 1 : 0);
    }
    if (t.kind === 'letterlike') return u.raw.indexOf(t.raw) >= 0 ? 1 : 0;
    if (t.kind === 'greek') {
      var inTitle = 0;
      var inBody = 0;
      GREEK[t.w].split('').forEach(function (c) { if (u.ft.indexOf(c) >= 0) inTitle = 13; if (u.fb.indexOf(c) >= 0) inBody = 4; });
      return Math.max(inTitle, inBody, grade(u.ft, t.w, true) === 3 ? 12 : 0, grade(u.fb, t.w, true) === 3 ? 3 : 0);
    }
    var gt = Math.max(grade(u.ft, t.w, t.strict), grade(u.classification, t.w, t.strict));
    var gb = grade(u.fb, t.w, t.strict);
    var gc = grade(u.fc, t.w, t.strict);
    return gt || gb || gc ? gt * 4 + gb + gc / 2 : 0;
  }
  function phraseOf(terms) {
    if (terms.length < 2 || terms.some(function (t) { return t.kind !== 'text'; })) return null;
    return new RegExp(terms.map(function (t) { return t.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('[\\s,;:]+'), 'g');
  }
  function together(field, re) {
    if (!field || !re) return false;
    re.lastIndex = 0;
    for (var m = re.exec(field); m; m = re.exec(field)) {
      if (!isWordChar(field.charAt(m.index - 1))) return true;
      re.lastIndex = m.index + 1;
    }
    return false;
  }
  function ownHas(u, t) {
    if (t.kind === 'tex') return u.tex.indexOf(t.tex) >= 0 || !!(grade(u.ft, t.w, false) || grade(u.fb, t.w, false)) ||
      !!(t.plain && (grade(u.ft, t.plain, false) || grade(u.fb, t.plain, false)));
    if (t.kind === 'letterlike') return u.ro.indexOf(t.raw) >= 0;
    if (t.kind === 'greek') return GREEK[t.w].split('').some(function (c) { return u.ft.indexOf(c) >= 0 || u.fb.indexOf(c) >= 0; }) ||
      grade(u.ft, t.w, true) === 3 || grade(u.fb, t.w, true) === 3;
    return !!(grade(u.ft, t.w, t.strict) || grade(u.fb, t.w, t.strict) || grade(u.classification, t.w, t.strict));
  }
  /* Whether a term shows in the words of a result (else it was found only in a formula). */
  function inWords(u, t, plain) {
    if (t.kind === 'letterlike') return plain.toLowerCase().indexOf(t.raw) >= 0;
    var p = fold(plain + ' ' + u.title + ' ' + u.context + ' ' + u.classification);
    if (t.kind === 'greek') return GREEK[t.w].split('').some(function (c) { return p.indexOf(c) >= 0; }) || grade(p, t.w, true) === 3;
    if (t.plain && grade(p, t.plain, false) > 0) return true;
    return grade(p, t.w, t.strict) > 0;
  }
  function marksOf(terms) {
    var m = [];
    terms.forEach(function (t) {
      if (t.kind === 'text' || t.kind === 'tex') {
        m.push({ w: t.w, strict: t.strict });
        if (t.plain) m.push({ w: t.plain, strict: false });
      } else if (t.kind === 'greek') {
        m.push({ w: t.w, strict: true, whole: true });
        GREEK[t.w].split('').forEach(function (c) { m.push({ w: c, strict: false }); });
      }
    });
    return m;
  }
  function rangesIn(s, marks) {
    var m = foldMap(s);
    var ranges = [];
    marks.forEach(function (k) {
      var lead = isWordChar(k.w.charAt(0));
      for (var at = m.text.indexOf(k.w); at >= 0; at = m.text.indexOf(k.w, at + 1)) {
        if (k.strict && lead && isWordChar(m.text.charAt(at - 1))) continue;
        if (k.whole && isWordChar(m.text.charAt(at + k.w.length))) continue;
        ranges.push([m.from[at], m.to[at + k.w.length - 1]]);
      }
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
    });
    return merged;
  }
  function highlight(node, marks) {
    if (!marks.length) return node;
    var texts = [];
    (function walk(n) {
      if (n.nodeType === 3) { texts.push(n); return; }
      if (n.nodeType !== 1 || n.localName === 'math' || n.localName === 'svg') return;
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
    })(node);
    texts.forEach(function (t) {
      var s = t.nodeValue;
      var ranges = rangesIn(s, marks);
      if (!ranges.length) return;
      var frag = doc.createDocumentFragment();
      var pos = 0;
      ranges.forEach(function (r) {
        if (r[0] > pos) frag.appendChild(doc.createTextNode(s.slice(pos, r[0])));
        frag.appendChild(element('mark', null, s.slice(r[0], r[1])));
        pos = r[1];
      });
      if (pos < s.length) frag.appendChild(doc.createTextNode(s.slice(pos)));
      t.parentNode.replaceChild(frag, t);
    });
    return node;
  }
  function pieces(el, skip) {
    var out = [];
    (function walk(n, top) {
      if (n.nodeType === 3) { out.push({ text: n.nodeValue }); return; }
      if (n.nodeType !== 1) return;
      if (!top && skip && n.matches(skip)) return;
      if (!top && n.hasAttribute('data-reader-skip')) return;
      var tag = n.localName;
      if (tag === 'math') { out.push({ math: n, text: textOf(n) }); return; }
      if (tag === 'svg' || tag === 'annotation' || tag === 'script' || tag === 'style' || tag === 'template') return;
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c, false);
      if (BLOCK.test(tag)) out.push({ text: ' ' });
    })(el, true);
    return out;
  }
  function mathCopy(m) {
    var wide = m.getAttribute('display') === 'block' || !!(m.parentNode && m.parentNode.closest && m.parentNode.closest('.math-display, .math-long'));
    var c = m.cloneNode(true);
    c.removeAttribute('display');
    c.classList.remove('tml-display');
    all('[id]', c).forEach(function (n) { n.removeAttribute('id'); });
    if (!wide) return c;
    var box = element('span', 'math-long'); /* a wide formula scrolls inside its own box, as on the page */
    box.appendChild(c);
    return box;
  }
  /* Cross-page results carry the same math as the destination, separate from the search text. */
  var MATH_NS = 'http://www.w3.org/1998/Math/MathML';
  var MATH_TAG = /^(math|semantics|annotation|mi|mn|mo|ms|mtext|mspace|mrow|mfrac|msqrt|mroot|mstyle|merror|mpadded|mphantom|menclose|mfenced|msub|msup|msubsup|munder|mover|munderover|mmultiscripts|mprescripts|none|mtable|mtr|mtd|mlabeledtr)$/;
  var MATH_ATTR = /^(accent|accentunder|align|aria-label|bevelled|class|close|columnalign|columnlines|columnspacing|columnspan|depth|dir|display|displaystyle|encoding|fence|form|frame|framespacing|height|largeop|linethickness|lspace|mathbackground|mathcolor|mathsize|mathvariant|maxsize|minsize|movablelimits|notation|open|rowalign|rowlines|rowspacing|rowspan|rspace|scriptlevel|separator|separators|stretchy|symmetric|voffset|width|style|xmlns)$/;
  function snippetParts(sources, skip) {
    var out = [];
    var hasMath = false;
    sources.forEach(function (source) {
      pieces(source, skip).forEach(function (p) {
        if (p.math) {
          hasMath = true;
          var wide = p.math.getAttribute('display') === 'block' || !!p.math.closest('.math-display, .math-long');
          out.push([p.math.outerHTML, wide]);
        } else if (typeof out[out.length - 1] === 'string') {
          out[out.length - 1] += p.text;
        } else {
          out.push(p.text);
        }
      });
    });
    return hasMath ? out : undefined;
  }
  function readSnippet(parts, text, hasMath) {
    var span = element('span');
    if (!Array.isArray(parts)) {
      span.textContent = hasMath ? word('formula-in-source') : text;
      return span;
    }
    var template = doc.createElement('template');
    parts.forEach(function (p) {
      if (typeof p === 'string') {
        span.appendChild(doc.createTextNode(p));
        return;
      }
      if (!Array.isArray(p) || typeof p[0] !== 'string' || typeof p[1] !== 'boolean') {
        span.appendChild(doc.createTextNode(word('formula-in-source')));
        return;
      }
      template.innerHTML = p[0];
      var math = template.content.firstElementChild;
      if (!math || math.localName !== 'math' || template.content.childNodes.length !== 1 ||
          [math].concat(all('*', math)).some(function (n) {
            return n.namespaceURI !== MATH_NS || !MATH_TAG.test(n.localName) ||
              Array.prototype.some.call(n.attributes, function (a) {
                return !MATH_ATTR.test(a.name) || (a.name === 'style' && !/^[-a-z0-9:; .,%]+$/i.test(a.value));
              });
          })) {
        span.appendChild(doc.createTextNode(word('formula-in-source')));
        return;
      }
      if (p[1]) {
        var box = element('span', 'math-long');
        box.appendChild(math);
        span.appendChild(box);
      } else {
        span.appendChild(math);
      }
    });
    return span;
  }
  function snippetOf(u, marks, maxChars) {
    var ps = pieces(u.bodyEl || u.el, u.skip);
    var flat = '';
    ps.forEach(function (p) {
      var t = p.text.replace(/\s+/g, ' ');
      if (t.charAt(0) === ' ' && (!flat || flat.charAt(flat.length - 1) === ' ')) t = t.slice(1);
      p.s = flat.length;
      flat += t;
      p.e = flat.length;
      p.t = t;
    });
    if (!flat.trim()) return null;
    var first = -1;
    if (marks.length) {
      var m = foldMap(flat);
      marks.forEach(function (k) {
        var lead = isWordChar(k.w.charAt(0));
        for (var at = m.text.indexOf(k.w); at >= 0; at = m.text.indexOf(k.w, at + 1)) {
          if (k.strict && lead && isWordChar(m.text.charAt(at - 1))) continue;
          if (k.whole && isWordChar(m.text.charAt(at + k.w.length))) continue;
          if (first < 0 || m.from[at] < first) first = m.from[at];
          break;
        }
      });
    }
    var start = first > 70 ? flat.lastIndexOf(' ', first - 60) + 1 : 0;
    var end = Math.min(flat.length, start + (maxChars || 220));
    if (end < flat.length) { var sp = flat.lastIndexOf(' ', end); if (sp > start + (maxChars ? Math.floor(maxChars / 2) : 120)) end = sp; }
    var span = element('span', 'reader-hit-text');
    if (start > 0) span.appendChild(doc.createTextNode('…'));
    ps.forEach(function (p) {
      if (p.e <= start || p.s >= end || p.s === p.e) return;
      if (p.math) { span.appendChild(mathCopy(p.math)); return; }
      span.appendChild(doc.createTextNode(p.t.slice(Math.max(0, start - p.s), Math.min(p.t.length, end - p.s))));
    });
    if (end < flat.length) span.appendChild(doc.createTextNode('…'));
    return highlight(span, marks);
  }
  /* The search words in the place a result led to, drawn with the CSS Highlight API; the text itself is unchanged. */
  var canHighlight = !!(window.CSS && CSS.highlights && typeof window.Highlight === 'function');
  function markWords(el, marks) {
    if (!canHighlight) return;
    try {
      CSS.highlights.delete('reader-find');
      if (!el || !marks || !marks.length) return;
      var h = new Highlight();
      (function walk(n) {
        if (n.nodeType === 3) {
          rangesIn(n.nodeValue, marks).forEach(function (r) {
            var range = doc.createRange();
            range.setStart(n, r[0]);
            range.setEnd(n, r[1]);
            h.add(range);
          });
          return;
        }
        if (n.nodeType !== 1 || n.localName === 'math' || n.localName === 'svg') return;
        for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
      })(el);
      CSS.highlights.set('reader-find', h);
    } catch (e) { /* no highlight: the place is still reached */ }
  }

  /* The search units. In a chapter: the chapter, each section (by its title), each definition, result and figure, and
     each paragraph, list item, quotation, table row or display formula outside those. In the reference: each unit a
     component offers ([data-qh-unit]), each glossary entry, and otherwise each heading and block, as in a chapter. */
  var KIND = { definition: 6, gloss: 5, result: 5, chapter: 4, section: 4, figure: 3, unit: 2, heading: 2, text: 1 };
  var STRUCT = 'p, li, dd, dt, blockquote, pre, tr, figcaption';
  var DISPLAY = '.math-display, math[display="block"]';
  var NOT_TEXT = 'figure[data-figure], [data-prerequisites], [data-chapter-kicker], [data-chapter-end], ' +
                 'nav, h1, h2, h3, h4, h5, h6, [data-block-title], .reader-notices, script, style, template, [data-reader-skip]';
  /* A block whose only words are links to places of this page (an entry of a chapter's own contents) is navigation,
     like a nav list; the places it links to are found as themselves. */
  function linkOnly(b) {
    var links = all('a[href^="#"]', b);
    if (!links.length) return false;
    if (!links.every(function (a) { return !!doc.getElementById(decode(a.getAttribute('href').slice(1))); })) return false;
    var rest = b.cloneNode(true);
    all('a[href^="#"]', rest).forEach(function (n) { n.parentNode.removeChild(n); });
    return !textOf(rest).replace(/[\s·,;:.–—-]+/g, '');
  }
  function textBlocks(scope, extraSkip) {
    // Reference witnesses keep their own paragraphs and addresses inside the counterexample that cites them.
    var skip = (isPart(scope) ? '' : ENV + ', ') + NOT_TEXT + (extraSkip ? ', ' + extraSkip : '');
    var list = all(STRUCT + ', ' + DISPLAY, scope).filter(function (b) {
      if (b.closest(skip) && b.closest(skip) !== scope && scope.contains(b.closest(skip))) return false;
      if (b.matches(DISPLAY)) return !(b.parentNode && b.parentNode.closest(STRUCT) && scope.contains(b.parentNode.closest(STRUCT))) &&
        !(b.localName === 'math' && b.parentNode && b.parentNode.closest('.math-display'));
      if (b.querySelector(STRUCT)) return false;
      return !!textOf(b) || !!b.querySelector('math');
    });
    return list;
  }
  function addUnit(list, el, o) {
    var titleText = o.titleEl ? headingText(o.titleEl) : (o.title || ''); /* a number set apart stays apart from the words */
    var bodyEl = o.bodyEl || el;
    var body = o.body != null ? o.body : textOf(bodyEl, o.skip);
    var context = o.context || '';
    var record = el.closest(REFERENCE) && el.closest('[data-env], [data-index-env], [data-status]');
    var env = o.env || (record && (record.getAttribute('data-index-env') || record.getAttribute('data-env'))) || undefined;
    var status = o.status || (record && record.getAttribute('data-status')) || (env === 'counterexample' ? 'refuted-form' : undefined);
    list.push({
      env: env, status: status, classification: envWords(env, status),
      el: el, anchor: o.anchor || el, group: o.group, kind: o.kind, titleEl: o.titleEl || null, title: titleText, body: body,
      name: o.name ? fold(o.name) : '', context: context, where: o.where || '', whereEl: o.whereEl || null, skip: o.skip || null, bodyEl: o.bodyEl || null, snippetSources: o.snippetSources || null,
      ft: fold(titleText), fb: fold(body), fc: fold(context), keys: titleKeys(fold(titleText)),
      defs: o.defs || [],
      ro: (titleText + ' ' + body).toLowerCase(), raw: (titleText + ' ' + context + ' ' + body).toLowerCase(),
      ttex: texNorm(texOf(o.titleEl)),
      /* a unit given its words (a chapter or section by its title) holds only those formulae, not its whole place's */
      tex: texNorm((o.tex != null ? o.tex : o.body != null && !o.bodyEl ? '' : texOf(bodyEl, o.skip)) + ' ' + texOf(o.titleEl))
    });
  }
  /* A title compared whole with the query: as written, without its closing stop, after its label ("Theorem 6.3."),
     and its name in brackets ("(Bar–cobar equivalence)"). */
  function titleKeys(ft) {
    var t = ft.replace(/[.:;,\s]+$/, '');
    if (!t) return [];
    var out = [t];
    var m = /^[^:()]*?[:.]\s+(.+)$/.exec(t);
    if (m) out.push(m[1].replace(/[.:;,\s]+$/, ''));
    var b = /\(([^()]+)\)$/.exec(t);
    if (b) out.push(b[1].trim());
    return out;
  }
  /* A paragraph that begins with a bold lead-in is titled by it; its bold and defined words are the terms it
     introduces, so that a search for one of them finds where it is introduced first. */
  function leadOf(b) {
    for (var n = b.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && !n.nodeValue.trim()) continue;
      return n.nodeType === 1 && /^(strong|b)$/.test(n.localName) ? n : null;
    }
    return null;
  }
  function definedIn(b) {
    return all('strong, b, dfn', b).map(function (n) { return fold(textOf(n)).replace(/[.:;,\s]+$/, ''); }).filter(Boolean);
  }
  /* The address of a block found by the search: its own id; else the id of the element that holds it alone (a
     formula's numbered display, a gloss), so that the author's address is used; else one given here. */
  function anchorFor(b) {
    if (b.id) return b;
    var up = b.parentNode;
    if (up && up.nodeType === 1 && up.id && !isChapter(up) && !isPart(up) && !isSection(up)) {
      var blocks = all(STRUCT + ', ' + DISPLAY, up).filter(function (n) { return n !== b && !b.contains(n) && !n.contains(b); });
      if (!blocks.length) return up;
    }
    give(b);
    return b;
  }
  function sectionContext(b, place) {
    var s = sectionOf(b);
    return s && place.contains(s) ? headingText(sectionHeading(s)) : '';
  }
  function sectionHeadingIn(b, place) {
    var s = sectionOf(b);
    return s && place.contains(s) ? sectionHeading(s) : null;
  }
  function passageUnit(list, b, anchor, ch) {
    if (linkOnly(b)) return;
    var ctx = sectionContext(b, ch);
    var lead = b.localName === 'p' ? leadOf(b) : null;
    addUnit(list, b, { kind: 'text', group: ch.id, context: ctx, where: ctx, whereEl: sectionHeadingIn(b, ch),
                       titleEl: lead, defs: definedIn(b), anchor: anchor });
  }
  function environmentUnits(list, place) {
    all(ENV, place).forEach(function (b) {
      var title = blockTitle(b);
      var proof = b.matches(PROOF);
      // Older unlabelled proof containers remain searchable at their original passage addresses.
      var passages = proof ? textBlocks(b) : [];
      if (proof && !title) {
        passages.forEach(function (p) { passageUnit(list, p, anchorFor(p), place); });
        return;
      }
      give(b);
      var parts = passages.map(function (p) { return { block: p, anchor: anchorFor(p) }; })
        .filter(function (p) { return p.anchor !== b; });
      var kind = envKind(b);
      var dfn = b.querySelector('dfn');
      var ctx = sectionContext(b, place);
      // A long proof has a named entry and its individually addressable paragraphs and equations.
      addUnit(list, b, { kind: kind, env: kind, status: b.getAttribute('data-status'), group: place.id,
                         titleEl: title, bodyEl: parts.length ? title : b, skip: ENV,
                         name: dfn ? textOf(dfn) : '', defs: kind === 'definition' ? definedIn(b) : [],
                         context: ctx, where: ctx, whereEl: sectionHeadingIn(b, place) });
      parts.forEach(function (p) { passageUnit(list, p.block, p.anchor, place); });
    });
  }
  function chapterJob(ch) {
    return function (list) {
      var g = ch.id;
      var kicker = ch.querySelector('[data-chapter-kicker]');
      addUnit(list, ch, { kind: 'chapter', group: g, titleEl: chapterNameEl(ch), body: kicker ? textOf(kicker) : '', anchor: ch });
      sectionMarks(ch).forEach(function (s) {
        give(s);
        addUnit(list, s, { kind: 'section', group: g, titleEl: sectionHeading(s), body: '', context: '' });
      });
      all('h4[id][data-reader-search-heading], h4.mg-h3[id], h5.mg-h4[id], h6.mg-h5[id], h6.mg-h6[id]', ch).forEach(function (h) {
        addUnit(list, h, { kind: 'heading', group: g, titleEl: h, body: '',
                          context: sectionContext(h, ch), where: sectionContext(h, ch),
                          whereEl: sectionHeadingIn(h, ch) });
      });
      environmentUnits(list, ch);
      all('figure[data-figure]', ch).forEach(function (f) {
        give(f);
        var cap = f.querySelector('figcaption');
        var labels = all('svg text', f).map(function (n) { return n.textContent; }).join(' ');
        addUnit(list, f, { kind: 'figure', group: g, titleEl: blockTitle(f), bodyEl: cap || f,
                           body: textOf(f, 'button, input, select, textarea, [aria-hidden="true"]') + ' ' + labels,
                           context: sectionContext(f, ch), where: sectionContext(f, ch), whereEl: sectionHeadingIn(f, ch) });
      });
      textBlocks(ch).forEach(function (b) {
        var anchor = anchorFor(b); /* every block keeps the address it had, in the same order, results or not */
        passageUnit(list, b, anchor, ch);
      });
    };
  }
  var UNIT = '[data-qh-unit]';
  function referenceJobs(ref) {
    var g = ref.id;
    var offered = all(UNIT, ref);
    if (offered.length) {
      /* A component's units, a few hundred at a time so that a large reference never holds the page for long. */
      var jobsList = [];
      for (var i = 0; i < offered.length; i += 150) {
        (function (slice) {
          jobsList.push(function (list) {
            slice.forEach(function (u) {
              if (!u.id) return;
              var t = u.getAttribute('data-qh-unit-title');
              var head = t ? null : u.querySelector('h2, h3, h4, h5, h6, [data-block-title]');
              addUnit(list, u, { kind: 'unit', status: u.getAttribute('data-qh-unit-status'), group: g, title: t || '', titleEl: head, skip: UNIT,
                                 context: u.getAttribute('data-qh-unit-place') || '', where: u.getAttribute('data-qh-unit-place') || '' });
            });
          });
        })(offered.slice(i, i + 150));
      }
      return jobsList;
    }
    return [function (list) {
      all('.failure[data-env="counterexample"][id]', ref).forEach(function (b) {
        var title = b.querySelector('.claim-text');
        if (title) addUnit(list, b, { kind: 'counterexample', group: g, titleEl: title, bodyEl: title });
      });
      all('dl > dt, dl > div > dt', ref).forEach(function (dt) {
        var host = dt.parentNode.localName === 'div' && dt.parentNode.id ? dt.parentNode : dt;
        give(host);
        var definitions = [];
        for (var n = dt.nextElementSibling; n && n.localName === 'dd'; n = n.nextElementSibling) definitions.push(n);
        addUnit(list, host, { kind: 'gloss', group: g, titleEl: dt, name: textOf(dt), snippetSources: definitions,
                             body: definitions.map(function (d) { return textOf(d); }).join(' '),
                             tex: definitions.map(function (d) { return texOf(d); }).join(' ') });
      });
      all('[data-gloss], div[data-term]', ref).forEach(function (b) {
        give(b);
        var dfn = b.querySelector('dfn, dt');
        addUnit(list, b, { kind: 'gloss', env: 'definition', group: g, titleEl: blockTitle(b) || dfn, name: dfn ? textOf(dfn) : '' });
      });
      var own = referenceHeading(ref);
      all('h2, h3, h4, h5, h6', ref).forEach(function (h) {
        if (h === own || h.closest('[data-gloss], [data-term], dl')) return;
        var host = h.id ? h : h.parentNode.closest('[id]');
        if (!host || !ref.contains(host) && host !== ref) return;
        addUnit(list, host, { kind: 'heading', group: g, titleEl: h, body: '' });
        if (h.matches('.question-head h3')) {
          var card = h.closest('.question');
          var question = card && card.querySelector('.question-ask > .statement[data-env][id]');
          // The question and its card can share one printed title while keeping two addresses.
          if (question && !question.querySelector('.statement-title'))
            addUnit(list, question, { kind: 'heading', group: g, titleEl: h, body: '' });
        }
      });
      textBlocks(ref, 'dl > dt, dl > dd, dl > div > dt, dl > div > dd, [data-gloss], div[data-term], section[data-term]').forEach(function (b) {
        var anchor = anchorFor(b);
        if (linkOnly(b)) return;
        addUnit(list, b, { kind: 'text', group: g, context: '', where: '', anchor: anchor });
      });
    }];
  }
  function introductionJob(list) {
    environmentUnits(list, front);
    all('.mg-front-abstract, .mg-front-intro', front).forEach(function (region) {
      var title = region.getAttribute('aria-label') || word('kind-introduction');
      var headings = all('h2[id], h3[id], h4[id], h5[id], h6[id]', region).filter(function (h) {
        return !h.closest(ENV + ', figure, nav, [data-reader-skip]');
      });
      if (region.id && !headings.length) {
        addUnit(list, region, { kind: 'heading', group: front.id, title: title, body: '' });
      }
      headings.forEach(function (h) {
        addUnit(list, h, { kind: 'heading', group: front.id, titleEl: h, body: '',
                           anchor: h.querySelector('#introduction') || h });
      });
      var next = 0, heading = null;
      textBlocks(region, 'figure, nav, [data-reader-skip]').forEach(function (b) {
        if (linkOnly(b)) return;
        while (next < headings.length && (headings[next].compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          heading = headings[next++];
        }
        var where = heading ? headingText(heading) : title;
        var anchor = b.id ? b : b.closest('.mg-display[id]') || b;
        give(anchor);
        addUnit(list, b, { kind: 'text', group: front.id, anchor: anchor, titleEl: b.localName === 'p' ? leadOf(b) : null,
                           defs: definedIn(b), context: where, where: where, whereEl: heading });
      });
      all('figure[id]', region).forEach(function (figure) {
        var caption = figure.querySelector('figcaption');
        if (caption) addUnit(list, figure, { kind: 'figure', group: front.id, titleEl: blockTitle(figure), bodyEl: caption });
      });
    });
  }
  function jobsFor(place) {
    if (place === front) return [introductionJob];
    return isChapter(place) ? [chapterJob(place)] : referenceJobs(place);
  }

  var units = null;
  var pending = null;
  var building = [];
  function jobs() {
    var list = [];
    if (front) list.push(introductionJob);
    places.forEach(function (p) { list = list.concat(jobsFor(p)); });
    return list;
  }
  /* The units are built when they are first asked for (the search opening, or a script asking with qh:reader-units),
     never while the page loads or is read: on a telephone that work would hold back the painting of the page being
     scrolled. */
  function index() {
    if (units) return units;
    if (!pending) { building = []; pending = []; } /* every entry comes from the search files */
    while (pending.length) pending.shift()(building);
    units = building.concat(remoteUnits());
    pending = null;
    return units;
  }
  /* The other pages' places, from the companion index (loaded as a script when the search first opens):
     each unit as the reader built it in its own page, addressed in that page. */
  var remoteLoaded = false;
  var remoteFailed = false;
  var remoteGroups = {};
  var built = {};
  function remoteUnits() {
    remoteLoaded = !!QH_PARTS.searching.all && !QH_PARTS.searching.left;
    remoteFailed = QH_PARTS.searching.failed;
    return QH_PARTS.files().reduce(function (sum, file) { return sum.concat(built[file.name] || (built[file.name] = unitsOf(file))); }, []);
  }
  function unitsOf(file) {
    var out = [], own = file.page === QH_PARTS.table.page;
    file.units.forEach(function (x, row) {
      if (!remoteGroups[x.group]) remoteGroups[x.group] = { kind: x.groupKind, title: x.groupTitle || '', number: x.groupNumber || '' };
      var title = x.title || '';
      var where = x.where || '';
      var body = x.text || '';
      out.push({ el: null, anchor: null, remote: true, file: file.name, row: row, own: own, href: (own ? '' : QH_PARTS.site + file.page) + '#' + encodeURIComponent(x.id), rid: x.id, group: x.group,
                 env: x.env, status: x.status, classification: envWords(x.env, x.status),
                 kind: x.kind || 'text', titleEl: null, title: title, body: body, name: fold(x.name || ''), context: where, where: where,
                 skip: null, bodyEl: null, bodyParts: x.bodyParts, titleParts: x.titleParts, whereParts: x.whereParts,
                 ft: fold(title), fb: fold(body), fc: fold(where), keys: titleKeys(fold(title)),
                 defs: Array.isArray(x.defs) ? x.defs : [], ro: (title + ' ' + body).toLowerCase(),
                 raw: (title + ' ' + where + ' ' + body).toLowerCase(), ttex: x.ttex || '', tex: x.tex || '' });
    });
    return out;
  }
  // An unpunctuated expression can also be wider than its paragraph.
  // Only measure individual expressions in lines that already overflow.
  function fitInline(scope) {
    all('.math-inline.reader-wide', scope).forEach(function (n) {
      n.classList.remove('reader-wide');
    });
    if (!media('(max-width: 480px)')) return;
    var tooWide = [];
    (scope.localName === 'p' ? [scope] : []).concat(all('p, li, dd, dt, figcaption', scope)).forEach(function (line) {
      if (waiting(line, scope)) return;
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
  // The two cuts and the small diagonal have independent paths to the
  // ambient space. Keep the two-step path clear of both direct paths.
  function drawCut() {
    var cut = doc.getElementById('fig-ordered-cut-support');
    if (!cut || cut.hasAttribute('data-cut-layout')) return;
    var plots = cut.querySelectorAll('.mg-dg-plot');
    plots.forEach(function (plot) {
      var tall = plot.classList.contains('is-vertical');
      var width = tall ? 320 : 720, height = tall ? 430 : 372;
      var centres = tall ? {
        'cut-u12': [80, 48], 'cut-u21': [240, 48], 'cut-x3': [160, 180],
        'cut-z3': [160, 290], 'cut-small': [160, 400]
      } : {
        'cut-u12': [120, 62], 'cut-u21': [120, 186], 'cut-x3': [600, 186],
        'cut-z3': [360, 310], 'cut-small': [120, 310]
      };
      var svg = plot.querySelector('svg');
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      plot.style.aspectRatio = width + ' / ' + height;
      function place(el, x, y) {
        el.style.left = (100 * x / width) + '%';
        el.style.top = (100 * y / height) + '%';
      }
      plot.querySelectorAll('[data-node]').forEach(function (node) {
        var centre = centres[node.dataset.node];
        place(node, centre[0], centre[1]);
      });
      var numbers = plot.querySelectorAll('.mg-dg-badge');
      svg.querySelectorAll('[data-edge]').forEach(function (line, i) {
        var source = line.dataset.edge.replace(/-inclusion$/, '');
        var a = centres[source], b = centres[source === 'cut-small' ? 'cut-z3' : 'cut-x3'];
        var dx = b[0] - a[0], dy = b[1] - a[1];
        line.setAttribute('d', 'M' + a + 'L' + b);
        var badge = tall ? .41 : .46;
        place(numbers[i], a[0] + badge * dx, a[1] + badge * dy);
        var head = line.nextElementSibling;
        head.setAttribute('d', 'M0 0L-13 4.5L-13 -4.5Z');
        var tip = source === 'cut-small' && !tall ? .61 : .71;
        head.setAttribute('transform', 'translate(' + (a[0] + tip * dx) + ' ' + (a[1] + tip * dy) +
          ') rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI) + ')');
      });
    });
    cut.setAttribute('data-cut-layout', '');
  }
  drawCut();
  var asked = false;
  function loadIndex() {
    if (asked) return;
    asked = true;
    QH_PARTS.words(function () {
      units = null;
      pending = null;
      refreshHits();
    });
  }
  var refreshing = 0;
  function refreshSoon() { clearTimeout(refreshing); refreshing = setTimeout(refreshHits, 60); }
  /* For the index's builder: this page's units as the search uses them (qh:reader-units, answered in its detail). */
  doc.addEventListener('qh:reader-units', function (event) {
    if (!event.detail || typeof event.detail !== 'object') return;
    event.detail.units = index().filter(function (u) { return !u.remote; }).map(function (u) {
      var g = doc.getElementById(u.group);
      var chapter = g && isChapter(g);
      return { id: give(u.anchor), group: u.group, groupKind: g === front ? 'front' : chapter ? 'chapter' : 'reference',
               groupTitle: g === front ? word('kind-introduction') : chapter ? chapterTitle(g) : headingText(referenceHeading(g)),
               groupNumber: chapter ? chapterNumber(g) : '', env: u.env, status: u.status,
               kind: u.kind, title: u.title, name: u.name, where: u.where, text: u.body || '', defs: u.defs, ttex: u.ttex, tex: u.tex,
               bodyParts: /^(chapter|section|heading)$/.test(u.kind) ? undefined :
                 snippetParts(u.snippetSources || [u.bodyEl || u.el], u.skip),
               titleParts: u.titleEl ? snippetParts([inlineCopy(u.titleEl)]) : undefined,
               whereParts: u.whereEl ? snippetParts([inlineCopy(u.whereEl)]) : undefined };
    });
  });
  /* The panel: a field, the scopes (all, the chapters, each part of the reference) with their counts, a line that says
     how many results there are, and the results by place: the chapters in the book's order first, then the reference.
     Each place shows its first few results and offers the rest. */
  var panel = element('div', 'reader-search');
  panel.id = 'reader-search';
  panel.setAttribute('role', 'search');
  panel.hidden = true;
  var fieldRow = panel.appendChild(element('div', 'reader-search-field'));
  var searchLabel = fieldRow.appendChild(element('label', 'reader-search-label', word('search-label')));
  searchLabel.htmlFor = 'reader-q';
  var input = fieldRow.appendChild(element('input', 'reader-search-input'));
  input.type = 'search';
  input.id = 'reader-q';
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('spellcheck', 'false');
  input.setAttribute('enterkeyhint', 'search');
  input.setAttribute('aria-controls', 'reader-results');
  input.setAttribute('aria-describedby', 'reader-search-status');
  input.placeholder = word('search-placeholder');
  var panelClose = fieldRow.appendChild(element('button', 'reader-search-close', word('close')));
  panelClose.type = 'button';
  var scopes = panel.appendChild(element('div', 'reader-search-scopes'));
  scopes.hidden = true;
  scopes.setAttribute('role', 'toolbar');
  scopes.setAttribute('aria-label', word('search-in'));
  var scopeIds = ['all'];
  if (chapters.length || (pagesMap && companion)) scopeIds.push('chapters');
  references.forEach(function (r) { scopeIds.push(r.id); });
  if (pagesMap) pagesMap.pages.forEach(function (pg) { (pg.parts || []).forEach(function (pt) { if (pt && pt.id && scopeIds.indexOf(pt.id) < 0 && !doc.getElementById(pt.id)) scopeIds.push(pt.id); }); });
  var scopeButtons = scopeIds.map(function (s, i) {
    var b = element('button', 'reader-scope');
    b.type = 'button';
    b.setAttribute('data-scope', s);
    b.setAttribute('aria-pressed', s === 'all' ? 'true' : 'false');
    b.tabIndex = i ? -1 : 0;
    b.appendChild(element('span', 'reader-scope-label', s === 'all' ? word('all') : s === 'chapters' ? word('chapters') : partLabel(s)));
    b.appendChild(doc.createTextNode(' '));
    b.appendChild(element('span', 'reader-scope-count'));
    scopes.appendChild(b);
    return b;
  });
  /* Where the row of scopes runs on past the screen (a phone), its ends fade where more scopes follow, as a diagram's
     scroller does, so that no scope is cut short without a sign that the row continues. */
  function scopeEdges() {
    var more = [];
    if (scopes.scrollLeft > 2) more.push('left');
    if (scopes.scrollLeft + scopes.clientWidth < scopes.scrollWidth - 2) more.push('right');
    if (more.length) scopes.setAttribute('data-more', more.join(' ')); else scopes.removeAttribute('data-more');
  }
  scopes.addEventListener('scroll', scopeEdges, { passive: true });
  window.addEventListener('resize', function () { later(scopeEdges); });
  var statusLine = panel.appendChild(element('p', 'reader-search-status'));
  statusLine.id = 'reader-search-status';
  var news = panel.appendChild(element('p', 'reader-search-news'));
  news.setAttribute('role', 'status');
  news.setAttribute('aria-live', 'polite');
  var results = panel.appendChild(element('div', 'reader-results'));
  results.id = 'reader-results';
  results.hidden = true;
  bar.appendChild(panel);

  var searchState = { q: '', scope: 'all' };
  var expanded = {};
  var hits = [];
  var searchOpen = false;
  var returnTo = null;
  var STEP = 100;
  var newsTimer = null;
  var addressTimer = null;

  /* The chapters first, in the book's order (here or in the index), then this page's reference parts, then the other
     pages' parts in the map's order. */
  function groupOrder() {
    var order = chapters.map(function (c) { return c.id; });
    Object.keys(remoteGroups).filter(function (g) { return remoteGroups[g].kind === 'chapter' && order.indexOf(g) < 0; })
      .sort(function (a, b) { return (+remoteGroups[a].number || 0) - (+remoteGroups[b].number || 0); })
      .forEach(function (g) { order.push(g); });
    if (front) order.push(front.id);
    references.forEach(function (r) { if (order.indexOf(r.id) < 0) order.push(r.id); });
    if (pagesMap) pagesMap.pages.forEach(function (pg) { (pg.parts || []).forEach(function (pt) { if (pt && pt.id && order.indexOf(pt.id) < 0) order.push(pt.id); }); });
    Object.keys(remoteGroups).forEach(function (g) { if (order.indexOf(g) < 0) order.push(g); });
    return order;
  }
  function remotePartTitle(g) {
    var t = '';
    if (pagesMap) pagesMap.pages.forEach(function (pg) { (pg.parts || []).forEach(function (pt) { if (pt && pt.id === g && pt.title) t = pt.title; }); });
    return t || (remoteGroups[g] && remoteGroups[g].title) || g;
  }
  function scopeOfGroup(g) {
    var p = doc.getElementById(g);
    if ((p && p === front) || (remoteGroups[g] && remoteGroups[g].kind === 'front')) return 'chapters';
    if (p) return isChapter(p) ? 'chapters' : g;
    return remoteGroups[g] && remoteGroups[g].kind === 'chapter' ? 'chapters' : g;
  }
  /* A part's name in the book's own reference mode: what the page's bar or its contents call it ("Atlas and
     reference", "Atlas"), else its title in the map, else its heading. */
  function partLabel(id) {
    var named = '';
    all('[data-reader-bar] a[href], [data-reader-toc] a[href]').some(function (a) {
      if (/(^| )reader-/.test(a.className) || a.closest('.reader-search')) return false;
      var h = a.getAttribute('href') || '';
      var at = h.indexOf('#');
      if (at < 0 || decode(h.slice(at + 1)) !== id) return false;
      named = textOf(a);
      return !!named;
    });
    if (named) return named;
    var p = doc.getElementById(id);
    return p ? headingText(referenceHeading(p)) : remotePartTitle(id);
  }
  function groupWhere(g) {
    var p = doc.getElementById(g);
    if (p && p === front) return word('kind-introduction');
    if (p) return isChapter(p) ? fill(word('chapter'), { n: chapterNumber(p) }) : partLabel(g);
    var r = remoteGroups[g];
    return r && r.kind === 'chapter' ? fill(word('chapter'), { n: r.number }) : partLabel(g);
  }
  function groupTitle(g) {
    var p = doc.getElementById(g);
    if (p) return isChapter(p) ? chapterTitle(p) : '';
    var r = remoteGroups[g];
    return r && r.kind === 'chapter' ? r.title : '';
  }
  function tell(text) {
    clearTimeout(newsTimer);
    newsTimer = setTimeout(function () { if (news.textContent !== text) news.textContent = text; }, 700);
  }
  function limitFor(g) {
    if (expanded[g]) return expanded[g];
    if (searchState.scope === 'all') return 3;
    if (searchState.scope === 'chapters') return 10;
    return STEP;
  }
  function rankSort(a, b) {
    return b.exact - a.exact || b.own - a.own || b.tier - a.tier || b.kind - a.kind || b.score - a.score || a.order - b.order;
  }
  /* Link names are text. Give them the exact TeX instead of the formula's concatenated leaves.
     The visible MathML stays in the accessibility tree for mathematical navigation. */
  function appendHitPart(link, part, id, remote) {
    part.id = id;
    link.appendChild(part);
    if (!remote || !part.querySelector('math')) return id;
    var text = pieces(part).map(function (p) {
      if (!p.math) return p.text;
      var tex = p.math.querySelector('annotation[encoding="application/x-tex"]');
      return tex ? ' ' + fill(word('formula-as-tex'), { tex: tex.textContent.trim() }) + ' ' :
        ' ' + word('formula-in-source') + ' ';
    }).join('').replace(/\s+/g, ' ').trim();
    var label = element('span', null, text);
    label.id = id + '-label';
    label.hidden = true;
    link.appendChild(label);
    return label.id;
  }
  function hitLink(h, n, marks, terms) {
    var u = h.unit;
    var li = element('li', 'reader-hit');
    var a = element('a', 'reader-hit-link');
    if (u.remote) a.href = u.href; else a.href = '#' + give(u.anchor);
    a.setAttribute('data-hit', String(n));
    if (u.remote && !u.formed) {
      /* The words of an entry come first, its formulas from a second file: until that is here the words stand alone. */
      var forms = QH_PARTS.shown(u, refreshSoon);
      if (forms) { u.bodyParts = forms.bodyParts; u.titleParts = forms.titleParts; u.whereParts = forms.whereParts; u.lead = forms.lead; u.formed = true; }
      if (forms || !u.bodyEl) u.bodyEl = readSnippet(u.bodyParts, u.body, !!forms && !!u.tex);
    }
    var ids = 'reader-hit-' + n;
    var labelled = [];
    var lead = h.best ? groupWhere(u.group) + (groupTitle(u.group) ? ' · ' + groupTitle(u.group) : '') : '';
    var plain = textOf(u.bodyEl || u.el, u.skip, true);
    var inFormula = terms.some(function (t) { return !inWords(u, t, plain); });
    var kindWord = envLabel(u.env, u.status) || (WORDS['kind-' + u.kind] ? word('kind-' + u.kind) : '');
    if (u.env) a.setAttribute('data-hit-env', u.env);
    if (u.status) a.setAttribute('data-hit-status', u.status);
    var whereText = u.where || '';
    var w = element('span', 'reader-hit-where');
    var parts = [];
    if (kindWord) parts.push(element('span', 'reader-hit-kind', kindWord));
    if (lead) parts.push(highlight(element('span', null, lead), marks));
    if (!u.remote && u.whereEl) parts.push(highlight(inlineCopy(u.whereEl), marks));
    else if (whereText) parts.push(highlight(readSnippet(u.whereParts, whereText, false), marks));
    if (inFormula) parts.push(element('span', 'reader-hit-formula', word('in-formula')));
    parts.forEach(function (n, k) { if (k) w.appendChild(doc.createTextNode(' · ')); w.appendChild(n); });
    var whereId = parts.length ? appendHitPart(a, w, ids + '-where', u.remote) : '';
    if (u.titleEl || u.title) {
      var t = u.titleEl ? inlineCopy(u.titleEl) : readSnippet(u.titleParts, u.title, !!u.ttex && !!u.formed);
      t.className = 'reader-hit-title';
      labelled.push(appendHitPart(a, highlight(t, marks), ids + '-title', u.remote));
    }
    var snip = null;
    if (u.kind === 'chapter' || u.kind === 'section') {
      /* a chapter or a section is shown with its first paragraph, as written */
      var first = u.remote ? null : isChapter(u.el) ? firstParagraph(u.el) : isSection(u.el) ? firstParagraph(u.el) : /^h[1-6]$/.test(u.el.localName) ? firstParagraphAfter(u.el) : null;
      if (first) snip = snippetOf({ el: first, bodyEl: first, skip: null }, marks);
      else if (u.lead) snip = snippetOf({ el: null, bodyEl: typeof u.lead === 'string' ? element('span', null, u.lead) : readSnippet(u.lead, '', false), skip: null }, marks);
    } else if (u.kind !== 'heading') snip = snippetOf(u, marks);
    if (snip) {
      var snippetId = appendHitPart(a, snip, ids + '-text', u.remote);
      if (labelled.length) a.setAttribute('aria-describedby', snippetId); else labelled.push(snippetId);
    }
    if (whereId) labelled.push(whereId);
    a.setAttribute('aria-labelledby', labelled.join(' '));
    li.appendChild(a);
    return li;
  }
  function run() {
    var terms = parseQuery(searchState.q);
    var typed = terms.map(function (t) { return t.kind === 'text' ? t.w : t.raw; }).join('').replace(/[^\p{L}\p{N}\p{S}]/gu, '');
    var tooShort = !!searchState.q.trim() && !/[^\x00-\x7f]/.test(typed) && typed.length < 2;
    results.textContent = '';
    hits = [];
    markWords(null);
    scopeButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-scope') === searchState.scope ? 'true' : 'false');
      b.querySelector('.reader-scope-count').textContent = '';
      b.removeAttribute('data-none');
    });
    if (!searchState.q.trim() || tooShort || !terms.length) {
      scopes.hidden = true; /* no scope to choose before there are results */
      results.hidden = true;
      statusLine.textContent = tooShort ? word('too-short') : '';
      tell(statusLine.textContent);
      return;
    }
    var exact = fold(searchState.q.replace(/["“”„‟«»]/g, '')).replace(/\s+/g, ' ').trim();
    var phrase = phraseOf(terms);
    var perGroup = {};
    var perScope = { all: 0 };
    var best = [];
    index().forEach(function (u, i) {
      var score = 0;
      for (var k = 0; k < terms.length; k++) {
        var w = weigh(u, terms[k]);
        if (!w) return;
        score += w;
      }
      var isExact = exact && (u.keys.indexOf(exact) >= 0 || u.name === exact || u.defs.indexOf(exact) >= 0) ? 1 : 0;
      var own = terms.every(function (t) { return ownHas(u, t); }) ? 1 : 0;
      var tier = !phrase || !own ? 0 : together(u.ft, phrase) ? 2 : together(u.fb, phrase) ? 1 : 0;
      var h = { unit: u, score: score, own: own, tier: tier, exact: isExact, kind: KIND[u.kind] || (u.env ? KIND.result : 0), order: i };
      var sc = scopeOfGroup(u.group);
      perScope.all++;
      perScope[sc] = (perScope[sc] || 0) + 1;
      if (searchState.scope !== 'all' && searchState.scope !== sc) return;
      (perGroup[u.group] = perGroup[u.group] || []).push(h);
      if (isExact) best.push(h);
    });
    /* Only the scopes that hold results are offered, with All and the one pressed; the results come first on a narrow
       screen instead of a row of empty scopes. */
    var tabStop = null;
    scopeButtons.forEach(function (b) {
      var sid = b.getAttribute('data-scope');
      var n = perScope[sid] || 0;
      b.querySelector('.reader-scope-count').textContent = String(n);
      if (!n) b.setAttribute('data-none', '');
      b.hidden = !(n > 0 || sid === 'all' || sid === searchState.scope);
      if (!b.hidden && b.tabIndex === 0) tabStop = b;
    });
    if (!tabStop) {
      tabStop = scopeButtons.filter(function (b) { return !b.hidden && b.getAttribute('aria-pressed') === 'true'; })[0] || scopeButtons[0];
      scopeButtons.forEach(function (b) { b.tabIndex = b === tabStop ? 0 : -1; });
    }
    scopes.hidden = false;
    later(scopeEdges);
    var total = searchState.scope === 'all' ? perScope.all : perScope[searchState.scope] || 0;
    statusLine.textContent = (total === 0 ? word('none') : total === 1 ? word('one') : fill(word('many'), { n: total })) +
      (QH_PARTS.searching.left ? ' ' + fill(word('index-coming'), { k: QH_PARTS.searching.all - QH_PARTS.searching.left, n: QH_PARTS.searching.all }) :
       remoteFailed ? ' ' + word('index-failed') : '');
    tell(statusLine.textContent);
    results.hidden = total === 0;
    var marks = marksOf(terms);
    var order = groupOrder();
    if (best.length && searchState.scope === 'all' && total > 1) {
      best.sort(function (a, b) { return order.indexOf(a.unit.group) - order.indexOf(b.unit.group) || rankSort(a, b); });
      var bg = element('div', 'reader-group');
      bg.setAttribute('data-group', 'best');
      var bh = bg.appendChild(element('p', 'reader-group-head'));
      bh.id = 'reader-group-best';
      bh.appendChild(element('span', 'reader-group-where', word('best')));
      var bl = bg.appendChild(element('ol', 'reader-hits'));
      bl.setAttribute('aria-labelledby', bh.id);
      best.slice(0, 3).forEach(function (h) {
        var copy = { unit: h.unit, best: true };
        hits.push(copy);
        bl.appendChild(hitLink(copy, hits.length - 1, marks, terms));
      });
      results.appendChild(bg);
    }
    order.forEach(function (g) {
      var list = perGroup[g];
      if (!list) return;
      list.sort(rankSort);
      var limit = limitFor(g);
      var box = element('div', 'reader-group');
      box.setAttribute('data-group', g);
      var head = box.appendChild(element('p', 'reader-group-head'));
      head.id = 'reader-group-' + g;
      head.appendChild(element('span', 'reader-group-where', groupWhere(g)));
      var gt = groupTitle(g);
      if (gt) { head.appendChild(doc.createTextNode(' ')); head.appendChild(element('span', 'reader-group-title', gt)); }
      head.appendChild(doc.createTextNode(' '));
      head.appendChild(element('span', 'reader-group-count', String(list.length)));
      var ol = box.appendChild(element('ol', 'reader-hits'));
      ol.setAttribute('aria-labelledby', head.id);
      list.slice(0, limit).forEach(function (h) {
        hits.push(h);
        ol.appendChild(hitLink(h, hits.length - 1, marks, terms));
      });
      if (list.length > limit) {
        var more = box.appendChild(element('button', 'reader-group-more',
          fill(word('more-in'), { k: Math.min(STEP, list.length - limit), where: groupWhere(g) })));
        more.type = 'button';
        more.setAttribute('data-group', g);
        more.setAttribute('data-shown', String(limit));
      }
      results.appendChild(box);
    });
  }
  /* The query is kept in this entry's address (?q=), so that it can be shared and survives a reload. */
  function recordQuery() {
    clearTimeout(addressTimer);
    addressTimer = setTimeout(function () {
      replaceEntry(stateWith({ q: searchState.q, scope: searchState.scope, panel: searchOpen ? 1 : 0 }),
                   urlFor(hashId(), searchOpen ? searchState.q.trim() : null));
    }, 350);
  }
  function openSearch(from, q, o) {
    o = o || {};
    closePeek(false);
    if (drawerOpen) closeDrawer(false);
    if (!searchOpen) returnTo = from || doc.activeElement;
    searchOpen = true;
    panel.hidden = false;
    searchButton.setAttribute('aria-expanded', 'true');
    bar.setAttribute('data-search-open', '');
    if (typeof q === 'string') {
      input.value = q;
      searchState.q = q;
      if (o.scope && scopeIds.indexOf(o.scope) >= 0) searchState.scope = o.scope;
      var saved = o.record === false && history.state && history.state.reader;
      expanded = saved && saved.panel && saved.q === q && saved.expanded || {};
    }
    waitingForHit = null;
    loadIndex();
    index();
    run();
    if (o.record !== false) recordQuery();
    if (o.focus !== false) { input.focus(); if (input.select && typeof q !== 'string') input.select(); }
  }
  function closeSearch(returnFocus, record) {
    if (!searchOpen) return;
    searchOpen = false;
    panel.hidden = true;
    searchButton.setAttribute('aria-expanded', 'false');
    bar.removeAttribute('data-search-open');
    if (record !== false) {
      clearTimeout(addressTimer);
      var id = hashId();
      // An issued bookmark may carry a query while its notice is behind this panel.
      // Closing the panel makes the notice available without erasing its return address.
      if (predecessor(id)) replaceEntry(stateWith({ panel: 0 }));
      else replaceEntry(stateWith({ panel: 0 }), urlFor(id, null));
    }
    if (returnFocus) {
      var back = returnTo;
      returnTo = null;
      if (back && back.isConnected && reachable(back) && back !== doc.body) focusQuietly(back); else searchButton.focus();
    }
  }
  function openHit(h, link) {
    if (!h) return;
    var u = h.unit;
    if (u.remote && u.own) {
      QH_PARTS.when(u.rid, function () {
        var stay = { q: searchState.q, scope: searchState.scope, panel: 1, expanded: expanded, hit: u.rid, focus: null };
        clearTimeout(addressTimer);
        closeSearch(false, false);
        returnTo = null;
        go(u.rid, { push: true, from: link, extra: stay, marks: marksOf(parseQuery(searchState.q)) });
      });
      return;
    }
    if (u.remote) {
      clearTimeout(addressTimer);
      leaveFor(u.href, 'assign', link, { q: searchState.q, scope: searchState.scope, panel: 1, expanded: expanded, hit: u.rid, focus: null });
      return;
    }
    var id = give(u.anchor);
    var keepState = { q: searchState.q, scope: searchState.scope, panel: 1, expanded: expanded, hit: id, focus: null };
    clearTimeout(addressTimer);
    closeSearch(false, false);
    returnTo = null;
    go(id, { push: true, from: link, extra: keepState, marks: marksOf(parseQuery(searchState.q)) });
  }
  function focusHit(id) {
    var a = id ? all('.reader-hit-link', results).filter(function (l) {
      var h = l.getAttribute('href') || '';
      return h === '#' + id || decode(h.slice(h.indexOf('#') + 1)) === id;
    })[0] : null;
    waitingForHit = !a && !remoteLoaded && !remoteFailed ? id : null;
    if (a) a.focus(); else input.focus();
  }
  searchButton.addEventListener('click', function () { if (searchOpen) closeSearch(true); else openSearch(searchButton); });
  panel.addEventListener('keydown', searchKeys);
  input.addEventListener('input', function () { waitingForHit = null; });
  panelClose.addEventListener('click', function () { closeSearch(true); });
  var typingTimer = null;
  input.addEventListener('input', function () {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(function () { searchState.q = input.value; expanded = {}; run(); recordQuery(); }, 90);
  });
  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      if (searchState.q !== input.value) {
        clearTimeout(typingTimer);
        searchState.q = input.value;
        expanded = {};
        run();
        recordQuery();
      }
      var first = results.querySelector('.reader-hit-link');
      if (first) { event.preventDefault(); first.focus(); }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeSearch(true);
    }
  });
  scopes.addEventListener('click', function (event) {
    var b = event.target.closest('.reader-scope');
    if (!b) return;
    searchState.scope = b.getAttribute('data-scope');
    expanded = {};
    run();
    recordQuery();
  });
  scopes.addEventListener('keydown', function (event) {
    var shown = scopeButtons.filter(function (b) { return !b.hidden; });
    var i = shown.indexOf(event.target);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    var to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: shown.length - 1 }[event.key];
    if (to === undefined) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeSearch(true); }
      return;
    }
    event.preventDefault();
    shown[(to + shown.length) % shown.length].focus();
  });
  scopes.addEventListener('focusin', function (event) {
    if (scopeButtons.indexOf(event.target) < 0) return;
    scopeButtons.forEach(function (b) { b.tabIndex = b === event.target ? 0 : -1; });
  });
  results.addEventListener('click', function (event) {
    var more = event.target.closest('.reader-group-more');
    if (more) {
      var g = more.getAttribute('data-group');
      var had = +more.getAttribute('data-shown');
      expanded[g] = had + STEP;
      run();
      var box = all('.reader-group', results).filter(function (b) { return b.getAttribute('data-group') === g; })[0];
      var links = box ? all('.reader-hit-link', box) : [];
      if (links[had]) links[had].focus();
      return;
    }
    var a = event.target.closest('.reader-hit-link');
    if (!a || !plainClick(event)) return;
    event.preventDefault();
    openHit(hits[+a.getAttribute('data-hit')], a);
  });
  results.addEventListener('keydown', function (event) {
    var stops = all('.reader-hit-link, .reader-group-more', results);
    var i = stops.indexOf(event.target);
    if (i < 0) return;
    var to = null;
    if (event.key === 'ArrowDown') to = stops[i + 1] || null;
    else if (event.key === 'ArrowUp') to = i === 0 ? input : stops[i - 1];
    else if (event.key === 'Home') to = stops[0];
    else if (event.key === 'End') to = stops[stops.length - 1];
    else if (event.key === 'Escape') to = input;
    if (to) { event.preventDefault(); event.stopPropagation(); to.focus(); }
  });

  /* ------------------------------------------------------------------ the reader's place, kept on this device */

  var PLACE_KEY = 'qh-reader-place';
  function placeTitle(el) {
    var place = placeOf(el);
    if (!place || !isChapter(place)) return '';
    var t = fill(word('chapter'), { n: chapterNumber(place) }) + ' · ' + chapterTitle(place);
    if (el !== place && sectionHeading(el) && (isSection(el) || /^h[1-6]$/.test(el.localName))) t += ' · ' + headingText(sectionHeading(el));
    return t;
  }
  function savePlace() {
    if (view !== 'chapter' || !current) return;
    var el = sectionAtTop() || current;
    keep(PLACE_KEY, JSON.stringify({ id: el.id, title: placeTitle(el), at: Date.now() }));
  }
  function offerPlace() {
    var raw = stored(PLACE_KEY);
    if (!raw) return;
    var at = null;
    try { at = JSON.parse(raw); } catch (e) { at = null; }
    var el = at && typeof at.id === 'string' ? doc.getElementById(at.id) : null;
    var place = el ? placeOf(el) : at && typeof at.id === 'string' ? doc.getElementById(QH_PARTS.partNamed(at.id) || '') : null;
    if (!place || !isChapter(place)) return;
    var where = el ? placeTitle(el) : typeof at.title === 'string' && at.title.indexOf(placeTitle(place)) === 0 ? at.title : '';
    if (!where || (typeof at.title === 'string' && at.title !== where)) return; /* the address names something else now */
    notice('resume', fill(word('resume'), { title: '“' + where + '”' }), [{ text: word('resume-go'), href: '#' + (el ? el.id : at.id) }],
           function () { keep(PLACE_KEY, null); });
  }

  /* ------------------------------------------------------------------ events */

  // Chromium writes a same-document fragment as a named PDF destination, even when its chapter is hidden.
  var paperLinks = null;
  window.addEventListener('beforeprint', function () {
    var canonical = doc.querySelector('link[rel~="canonical"][href]');
    if (paperLinks || !canonical) return;
    var publication = new URL(canonical.href);
    if (publication.protocol !== 'https:') return;
    var bookFile = bookHref || 'index.html';
    var ownFile = companion ? publication.pathname.split('/').pop() : bookFile;
    var printedURL = location.href.split('#')[0];
    paperLinks = [];
    all('a[href]', main).forEach(function (a) {
      var href = a.getAttribute('href');
      var hash = href.indexOf('#');
      if (hash < 0 || hash === href.length - 1 || a.hasAttribute('download') || a.closest('[hidden]')) return;
      var file = href.slice(0, hash);
      if (file && file !== bookFile && !(pagesMap && pagesMap.pages.some(function (p) { return p.href === file; }))) return;
      var fragment = href.slice(hash);
      var id = decode(fragment.slice(1));
      var target = (!file || file === ownFile) && doc.getElementById(id);
      var dest;
      if (target && !target.closest('[hidden]') && target.getClientRects().length &&
          window.getComputedStyle(target).visibility === 'visible') {
        dest = fragment;
      } else {
        file = file || (target ? ownFile : ownerOf(id) || ownFile); /* a passage whose part is not here is in this book all the same */
        if (!file) return;
        var online = new URL(file === bookFile ? './' : file, publication).href;
        // Write the empty query literally: Chromium's URL.search setter discards it.
        dest = online + (online === printedURL ? '?' : '') + fragment;
      }
      if (dest !== href) {
        paperLinks.push([a, href, dest]);
        a.setAttribute('href', dest);
      }
    });
  });
  window.addEventListener('afterprint', function () {
    if (!paperLinks) return;
    paperLinks.forEach(function (row) {
      if (row[0].getAttribute('href') === row[2]) row[0].setAttribute('href', row[1]);
    });
    paperLinks = null;
  });

  doc.addEventListener('click', function (event) {
    if (event.defaultPrevented || !plainClick(event)) return;
    var term = event.target.closest && event.target.closest('button.term[data-term]');
    if (term && main.contains(term)) {
      var entry = doc.getElementById(term.getAttribute('data-term'));
      if (entry) {
        event.preventDefault();
        if (peekFrom === term && !peek.hidden) closePeek(true); else openPeek(term, true, entry);
      }
      return;
    }
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a || peek.contains(a) || results.contains(a)) return;
    var href = a.getAttribute('href');
    /* A term, whether its definition is in this page or another: the definition opens and stays (a second press
       closes it). A click that ends a selection of the term's words keeps the selection. */
    if (isTerm(a) && main.contains(a)) {
      if (selectingIn(a)) { event.preventDefault(); return; }
      if (peekFrom === a && !peek.hidden && peekPinned) { event.preventDefault(); closePeek(true); return; }
      if (openPeek(a, true)) { event.preventDefault(); return; }
    }
    if (href.charAt(0) !== '#' && !a.hasAttribute('download') && !a.target && bookPage(a.href)) {
      /* Another page of the book (a component's link included): the entry left keeps the place. */
      event.preventDefault();
      leaveFor(a.href, 'assign', a);
      return;
    }
    if (a.closest('[data-atlas-mount]')) return; /* a component's own links: it follows the address itself */
    if (href.charAt(0) !== '#' || href === '#') return;
    var id = decode(href.slice(1));
    if (isReference(a)) {
      if (peekFrom === a && !peek.hidden && peekPinned) { event.preventDefault(); closePeek(true); return; }
      if (openPeek(a, true)) { event.preventDefault(); return; }
    }
    var t = resolve(id) || (Object.prototype.hasOwnProperty.call(redirects, id) ? resolve(redirects[id]) : null);
    if (!t) {
      if (predecessor(id)) { event.preventDefault(); go(id, { push: true, from: a }); return; }
      var away = externalHref(id);
      if (away) { event.preventDefault(); leaveFor(away, 'assign', a); return; }
      if (!main.contains(a) && !bar.contains(a) && !notices.contains(a)) return;
      event.preventDefault();
      unknownAddress(id, { from: a });
      return;
    }
    if (!ours(t)) return;
    if (a.hasAttribute('data-route')) setRoute(routeFrom(a));
    event.preventDefault();
    go(id, { push: true, from: a });
  });

  doc.addEventListener('keydown', function (event) {
    if (event.defaultPrevented) return;
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !editable(event.target)) {
      event.preventDefault();
      openSearch(event.target === doc.body ? null : event.target);
      return;
    }
    if (event.key !== 'Escape') return;
    if (!peek.hidden) { event.preventDefault(); closePeek(peekPinned || peek.contains(event.target) || event.target === peekFrom); return; }
    if (searchOpen) { event.preventDefault(); closeSearch(panel.contains(event.target) || event.target === searchButton); return; }
    if (drawerOpen) { event.preventDefault(); closeDrawer(true); }
  });

  function outside(event) {
    var t = event.target;
    if (!t || !t.closest) return;
    if (!peek.hidden && !peek.contains(t) && !(peekFrom && peekFrom.contains(t))) closePeek(false);
    if (searchOpen && !panel.contains(t) && !searchButton.contains(t)) closeSearch(false);
    if (drawerOpen && !toc.contains(t) && !(tocButton && tocButton.contains(t))) closeDrawer(false);
  }
  doc.addEventListener('pointerdown', outside);
  doc.addEventListener('mousedown', outside);

  var scrollFrame = false;
  var placeTimer = null;
  window.addEventListener('scroll', function () {
    if (!scrollFrame) {
      scrollFrame = true;
      later(function () {
        scrollFrame = false;
        trackSection();
        /* A reminder kept open follows its link. One shown on hover closes; a term's definition shown on hover or by
           keys stays while its term is on the screen (reaching a term by keys may itself scroll it into view). One
           opened by keys also stays while the browser is still bringing its focused link into view. */
        if (!peek.hidden) {
          if (peekPinned || keptByKeys() || (peek.hasAttribute('data-term') && peekFrom && onScreen(peekFrom))) placePeek(); else closePeek(false);
        }
      });
    }
    saveEntrySoon();
    clearTimeout(placeTimer);
    placeTimer = setTimeout(savePlace, 700);
    if (!peek.hidden) { clearTimeout(snapTimer); snapTimer = setTimeout(snapSheet, 160); }
  }, { passive: true });
  window.addEventListener('resize', function () { later(function () { measureBar(); fitSection(); placePeek(); fitFormulas(); }); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { fitSection(); });
  /* Back or Forward from another page may show this page as it was left (the back-forward cache): its place and its
     search too. This page restores places itself (history.scrollRestoration is manual), and WebKit then shows the kept
     page from its top, so the place the reader left is put back here. */
  var leftAt = null;
  window.addEventListener('pagehide', function () {
    savePlace();
    leftAt = { y: window.pageYOffset || 0 };
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    if (leftAt && Math.abs((window.pageYOffset || 0) - leftAt.y) > 1) scrollToY(leftAt.y);
    leftAt = null;
    var st = history.state && history.state.reader;
    if (st && st.panel && st.q) { openSearch(null, st.q, { focus: false, record: false, scope: st.scope }); focusHit(st.hit); }
  });

  window.addEventListener('popstate', function (event) {
    var st = event.state && event.state.reader;
    var id = hashId();
    var older = predecessor(id);
    if (older) {
      showPredecessor(id, older, { initial: true });
      var predecessorQuery = new URL(location.href).searchParams.get('q');
      if (predecessorQuery) openSearch(null, predecessorQuery, { focus: false, record: false, scope: st && st.scope });
      else if (searchOpen) closeSearch(false, false);
      return;
    }
    if (!st) {
      /* An address followed by the browser itself (typed, or a component's own link): taken as this entry's place. */
      if (id === lastId && (id ? ours(resolve(id)) : true)) { tellState(); return; }
      if (!id) { lastId = ''; show(null); replaceEntry(stateWith({ id: '', view: 'front' })); tellState(); return; }
      var t0 = resolve(id);
      var same = t0 && placeOf(t0) === current && t0.closest('[data-atlas-mount]');
      if (same) { lastId = id; replaceEntry(stateWith({ id: id, view: view })); tellState(); return; }
      go(id, { replace: true });
      return;
    }
    lastId = id;
    closePeek(false);
    if (drawerOpen) closeDrawer(false);
    dismiss(false);
    var t = id ? resolve(id) : null;
    var place = t && ours(t) ? placeOf(t) : null;
    var samePlace = place === current;
    show(place);
    if (t) markRevealed(t);
    if (st.panel && st.q) {
      if (searchOpen) closeSearch(false, false);
      restorePlace(st, false);
      openSearch(null, st.q, { focus: false, scope: st.scope, record: false });
      focusHit(st.hit);
      revealCellNote(t, { focus: false, scroll: false });
    } else {
      if (searchOpen) closeSearch(false, false);
      if (t && samePlace && t.closest('[data-atlas-mount]')) { /* the component follows the address itself */ }
      else if (!revealCellNote(t, {}) && !restorePlace(st, true)) arrive(t || front || toc || main, {});
    }
    later(trackSection);
    tellState();
  });
  window.addEventListener('hashchange', function () {
    var id = hashId();
    if (id === lastId) return;
    if (!id) { lastId = ''; show(null); tellState(); return; }
    go(id, { replace: true });
  });

  /* The browser's own find reaches a place not shown: the reader follows it there, and the browser scrolls to the match. */
  doc.addEventListener('beforematch', function (event) {
    var p = event.target;
    if (places.indexOf(p) < 0 && p !== front) return;
    if (p === current || (p === front && !current)) return;
    // Browsers also reveal hidden ancestors when following a fragment or traversing history.
    // That navigation already owns the entry and its specific destination inside this place.
    var target = resolve(hashId());
    if (target && p.contains(target)) {
      show(p === front ? null : p);
      return;
    }
    leaveEntry(null);
    var id = p === front ? (front.id || '') : p.id;
    pushEntry(stateWith({ id: id, view: p === front ? 'front' : isChapter(p) ? 'chapter' : 'reference' }, true), urlFor(id));
    lastId = id;
    closePeek(false);
    if (drawerOpen) closeDrawer(false);
    show(p === front ? null : p);
    tellState();
  }, true);

  doc.addEventListener('qh:navigate', function (event) {
    var id = event.detail && event.detail.id;
    if (typeof id !== 'string') return;
    var t = resolve(id) || (Object.prototype.hasOwnProperty.call(redirects, id) ? resolve(redirects[id]) : null);
    if (!t) {
      var away = externalHref(id);
      if (away) { event.preventDefault(); leaveFor(away, 'assign', event.target && event.target.nodeType === 1 ? event.target : null); }
      return;
    }
    if (!ours(t)) return;
    event.preventDefault();
    var from = event.target && event.target.nodeType === 1 ? event.target : null;
    go(id, { push: true, from: from });
  });
  doc.addEventListener('qh:content-changed', function () {
    units = null;
    pending = null;
    refreshHits();
  });

  /* ------------------------------------------------------------------ the start */

  /* Proofs. A proof that follows its statement is described by that statement's label, so that a screen reader
     names what it proves; a long proof begins with a way past it, shown to a reader moving by keys. */
  function dressProof(proof) {
    var before = proof.previousElementSibling;
    var title = before && before.matches('[data-result], [data-term]') ? blockTitle(before) : null;
    if (title && title.id && !proof.hasAttribute('aria-describedby')) proof.setAttribute('aria-describedby', title.id);
    /* No address is made for the text after the proof: generated passage addresses keep their published order. */
    if (!proof.nextElementSibling || all(':scope > p, :scope > .mg-display, :scope > ol, :scope > ul', proof).length < 4) return;
    var skip = element('button', 'reader-proof-skip', word('proof-skip'));
    skip.type = 'button';
    skip.setAttribute('data-reader-skip', '');
    skip.addEventListener('click', function () {
      var past = proof.nextElementSibling;
      if (!past) return;
      scrollToEl(past);
      focusQuietly(past);
    });
    proof.insertBefore(skip, proof.firstChild);
  }
  all(PROOF, main).forEach(dressProof);

  function among(selector, piece) { return (piece.matches(selector) ? [piece] : []).concat(all(selector, piece)); }
  doc.addEventListener('qh:part', function (event) {
    var d = event.detail;
    d.added.forEach(function (piece) {
      among(TITLES, piece).forEach(bindSmallWords);
      among('a[download], a[type="application/pdf"]', piece).forEach(wholeParentheses);
      among(PROOF, piece).forEach(dressProof);
    });
    foldMargins();
    if (d.whole) offerBook();
    drawCut();
    if (front && front.contains(d.host)) introSecs = all('.mg-introduction-text > h3', front);
    if (d.host === current || (!current && front && front.contains(d.host))) later(function () { fitFormulas(); trackSection(); updateToc(); });
  });

  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* kept by the browser */ }
  (function start() {
    var params;
    try { params = new URL(location.href).searchParams; } catch (e) { params = null; }
    var q = params ? params.get('q') : null;
    searchState.q = q || '';
    var id = hashId();
    var st = history.state && history.state.reader;
    // Only Back and Forward revisit a saved position. Reload follows the URL.
    var timing = window.performance;
    var nav = timing && timing.getEntriesByType && timing.getEntriesByType('navigation')[0];
    var traversal = nav ? nav.type === 'back_forward' : timing && timing.navigation && timing.navigation.type === 2;
    var saved = traversal && st && (st.at || typeof st.y === 'number') ? st : null;
    if (st && !traversal) {
      var entry = stateWith({});
      delete entry.reader.at;
      delete entry.reader.off;
      delete entry.reader.y;
      delete entry.reader.focus;
      replaceEntry(entry);
    }
    if (id) {
      if (!go(id, { replace: true, initial: true, focus: false, keepQuery: !!q, restore: saved && saved.id === id ? saved : null })) {
        if (!current && view !== 'front') show(null);
        replaceEntry(stateWith({ id: '', view: view }));
      }
    } else {
      show(null);
      lastId = '';
      replaceEntry(stateWith({ id: '', view: 'front' }));
      if (saved) restorePlace(saved, false);
      else window.scrollTo(0, 0);
      if (!q) offerPlace();
    }
    if (q) {
      openSearch(null, q, { focus: false, record: false, scope: st && st.scope });
      if (st && st.panel && st.hit) focusHit(st.hit); else focusQuietly(input);
    }
    later(function () { measureBar(); trackSection(); });
  })();
})();

/* Display formulas on a narrow screen. A formula wider than its column is fitted, not cut: its parts set apart by a
   wide space are stacked one under another; a single long formula is broken before its top-level relations, and then
   before its top-level plus and minus signs, never inside brackets; a line still too wide is set smaller, down to 0.8
   of its size, and only then scrolls (its edge marked by the page's rule). The formula as written is kept, hidden, and
   restored on a wider screen. On a wide screen a single long formula takes the margin, but a display of several
   formulas set apart by wide spaces that is wider than its column is stacked in the same way, one formula a line,
   rather than run past the column. Presentation only: no symbol is added, removed or reordered. */
(function () {
  'use strict';
  var doc = document;
  if (!window.matchMedia || !('IntersectionObserver' in window) || !doc.querySelector) return;
  var narrow = window.matchMedia('(max-width: 699.98px)');
  var OPEN = '([{⟨⌊⌈‖', CLOSE = ')]}⟩⌋⌉';
  var REL = /^[=<>≤≥≠≈≃≅≡∼≲≳→←↦⟶⟵⇒⇐⇔⟹⟸⟺⊂⊆⊃⊇∈∋∉:≔]$/;
  var BIN = /^[+−±∓]$/;
  var fitted = [];

  function topRow(math) {
    var first = math.firstElementChild;
    var row = first && first.localName === 'semantics' ? first.firstElementChild : first;
    return row && row.localName === 'mrow' ? row : null;
  }
  function wideSpace(el) {
    if (el.localName !== 'mspace') return false;
    var w = el.getAttribute('width') || '';
    return /em$/.test(w) && parseFloat(w) >= 0.9;
  }
  function opText(el) { return el.localName === 'mo' ? (el.textContent || '').trim() : ''; }
  function splitAt(nodes, test) {
    var out = [[]], depth = 0;
    nodes.forEach(function (n) {
      var t = opText(n);
      if (t && depth === 0 && test(t) && out[out.length - 1].length) out.push([]);
      if (t && OPEN.indexOf(t) >= 0 && n.getAttribute('form') !== 'postfix') depth++;
      else if (t && CLOSE.indexOf(t) >= 0 && depth > 0) depth--;
      out[out.length - 1].push(n);
    });
    return out;
  }
  function makeMath(nodes, original) {
    var m = doc.createElementNS(original.namespaceURI, 'math');
    m.setAttribute('display', 'block');
    m.setAttribute('class', (original.getAttribute('class') || '') + ' mg-fit-line');
    m.setAttribute('style', 'display: block math;');
    var row = doc.createElementNS(original.namespaceURI, 'mrow');
    nodes.forEach(function (n) { row.appendChild(n.cloneNode(true)); });
    m.appendChild(row);
    return m;
  }
  /* The place of a formula's first relation at its top level (never inside brackets), or -1. */
  function relIndex(nodes) {
    var depth = 0;
    for (var i = 0; i < nodes.length; i++) {
      var t = opText(nodes[i]);
      if (t && depth === 0 && REL.test(t)) return i;
      if (t && OPEN.indexOf(t) >= 0 && nodes[i].getAttribute('form') !== 'postfix') depth++;
      else if (t && CLOSE.indexOf(t) >= 0 && depth > 0) depth--;
    }
    return -1;
  }
  /* Equations stacked from one display stand aligned at their first relations, as TeX's align sets them: each left
     side is set flush right in the width of the widest, each right side flush left in the width of the widest, so
     every line has one width and the centred lines put their relations in one column. Only where every part is an
     equation and the lines fit the room; else one centred line each. */
  function stackAligned(box, math, parts, room) {
    if (parts.length < 2 || !parts.every(function (p) { return relIndex(p) > 0; })) return false;
    var NS = math.namespaceURI, lines = [], wl = 0, wr = 0;
    parts.forEach(function (p) {
      var k = relIndex(p);
      var m = makeMath([], math), row = m.firstElementChild;
      var left = doc.createElementNS(NS, 'mpadded'), right = doc.createElementNS(NS, 'mpadded');
      p.slice(0, k).forEach(function (n) { left.appendChild(n.cloneNode(true)); });
      p.slice(k).forEach(function (n) { right.appendChild(n.cloneNode(true)); });
      row.appendChild(left);
      row.appendChild(right);
      box.appendChild(m);
      lines.push({ m: m, left: left, right: right });
    });
    lines.forEach(function (x) {
      x.wl = x.left.getBoundingClientRect().width;
      x.wr = x.right.getBoundingClientRect().width;
      wl = Math.max(wl, x.wl);
      wr = Math.max(wr, x.wr);
    });
    if (!(wl > 0 && wr > 0) || wl + wr > room + 1) {
      lines.forEach(function (x) { box.removeChild(x.m); });
      return false;
    }
    lines.forEach(function (x) {
      x.left.setAttribute('width', wl.toFixed(2) + 'px');
      x.left.setAttribute('lspace', (wl - x.wl).toFixed(2) + 'px');
      x.right.setAttribute('width', wr.toFixed(2) + 'px');
    });
    return true;
  }
  function overflows(box) { return box.scrollWidth > box.clientWidth + 1; }
  /* A block formula's own box fills the column: its width is the width of its top row. */
  function inkWidth(m) { var r = topRow(m) || m.firstElementChild || m; return r.getBoundingClientRect().width; }
  function shrink(box, m) {
    var have = box.clientWidth, need = inkWidth(m);
    if (need > have && have > 0) m.style.fontSize = Math.max(0.8, have / need).toFixed(3) + 'em';
  }
  function fit(box) {
    if (box.hasAttribute('data-fitted') || !overflows(box)) return;
    var math = box.querySelector(':scope > math');
    var row = math && topRow(math);
    if (!row) return;
    var nodes = Array.prototype.slice.call(row.children);
    var parts = [], cur = [];
    nodes.forEach(function (n) { if (wideSpace(n)) { if (cur.length) parts.push(cur); cur = []; } else cur.push(n); });
    if (cur.length) parts.push(cur);
    var lines = [];
    parts.forEach(function (part) {
      var trial = makeMath(part, math);
      box.appendChild(trial);
      var tooWide = inkWidth(trial) > box.clientWidth;
      box.removeChild(trial);
      if (!tooWide) { lines.push(part); return; }
      splitAt(part, function (t) { return REL.test(t); }).forEach(function (piece) {
        var t2 = makeMath(piece, math);
        box.appendChild(t2);
        var wide2 = inkWidth(t2) > box.clientWidth;
        box.removeChild(t2);
        if (!wide2) lines.push(piece);
        else splitAt(piece, function (t) { return BIN.test(t); }).forEach(function (bit) { lines.push(bit); });
      });
    });
    if (lines.length < 2 && parts.length < 2) {
      shrink(box, math);
      if (math.style.fontSize) { box.setAttribute('data-fitted', 'scaled'); fitted.push(box); }
      return;
    }
    math.style.display = 'none';
    if (!(lines.length === parts.length && stackAligned(box, math, lines, box.clientWidth)))
      lines.forEach(function (line) { var m = makeMath(line, math); box.appendChild(m); shrink(box, m); });
    box.setAttribute('data-fitted', 'stacked');
    fitted.push(box);
  }
  /* On a wide screen: the column that holds the display (the display's own box may take the margin). */
  function columnWidth(box) {
    var host = box.parentElement && box.parentElement.parentElement;
    if (!host || !window.getComputedStyle) return 0;
    var cs = window.getComputedStyle(host);
    return host.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  }
  function fitWide(box) {
    if (box.hasAttribute('data-fitted')) return;
    var math = box.querySelector(':scope > math');
    var row = math && topRow(math);
    var room = columnWidth(box);
    if (!row || !room || inkWidth(math) <= room + 1) return;
    var parts = [], cur = [];
    Array.prototype.slice.call(row.children).forEach(function (n) { if (wideSpace(n)) { if (cur.length) parts.push(cur); cur = []; } else cur.push(n); });
    if (cur.length) parts.push(cur);
    if (parts.length < 2) return;
    math.style.display = 'none';
    if (!stackAligned(box, math, parts, room)) parts.forEach(function (part) { box.appendChild(makeMath(part, math)); });
    box.setAttribute('data-fitted', 'stacked');
    fitted.push(box);
  }
  function restore() {
    fitted.forEach(function (box) {
      Array.prototype.slice.call(box.querySelectorAll(':scope > math.mg-fit-line')).forEach(function (m) { box.removeChild(m); });
      var math = box.querySelector(':scope > math');
      if (math) { math.style.display = ''; math.style.fontSize = ''; }
      box.removeAttribute('data-fitted');
    });
    fitted = [];
  }
  /* A display is fitted once it is near the screen and laid out (never inside a place the reader has hidden); a
     display met too early is tried again on the next scroll, change of address or resize. */
  var near = new Set(), pending = false;
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) near.add(e.target); else near.delete(e.target); });
    schedule();
  }, { rootMargin: '400px 0px' });
  /* A block laid out ahead of the reader has its formulas fitted in the same moment (gate.js), not when it is on the screen. */
  QH_PARTS.fits.push(function (block) {
    Array.prototype.forEach.call(block.querySelectorAll('.math-display'), function (box) {
      if (box.parentElement.classList.contains('mg-display') && !box.hasAttribute('data-fitted') && shown(box)) { if (narrow.matches) fit(box); else fitWide(box); }
    });
  });
  function shown(box) {
    return box.clientWidth > 0 && (!box.checkVisibility || box.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }));
  }
  var tries = 0;
  function run() {
    pending = false;
    var wide = !narrow.matches;
    var waiting = 0;
    near.forEach(function (box) {
      if (box.hasAttribute('data-fitted')) return;
      if (shown(box)) { if (wide) fitWide(box); else fit(box); } else waiting++;
    });
    /* A place the reader is still revealing: look again, a few times, at growing intervals. */
    if (waiting && tries < 6) { tries++; setTimeout(schedule, 250 * tries); } else if (!waiting) tries = 0;
  }
  function schedule() { if (!pending) { pending = true; setTimeout(run, 150); } }
  function watch() {
    Array.prototype.forEach.call(doc.querySelectorAll('.mg-display > .math-display'), function (box) { seen.unobserve(box); seen.observe(box); });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('hashchange', schedule);
  /* A wide screen made wider or narrower measures its stacked displays again. */
  var resized = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resized);
    resized = setTimeout(function () { restore(); schedule(); }, 200);
  });
  var onChange = function () { restore(); watch(); };
  if (narrow.addEventListener) narrow.addEventListener('change', onChange); else if (narrow.addListener) narrow.addListener(onChange);
  doc.addEventListener('qh:part', function (event) {
    event.detail.added.forEach(function (n) { Array.prototype.forEach.call(n.querySelectorAll('.mg-display > .math-display'), function (box) { seen.observe(box); }); });
  });
  var start = function () { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(watch); else watch(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();

/* A drawing wider than its box scrolls sideways. A top-to-bottom drawing opens centred on its spine, where its root
   and its main line stand, until the reader scrolls it; the side where it continues fades out (data-more: left,
   right or both), so the reader sees that there is more, and nothing in the drawing is mistaken for an edge.
   Presentation only: nothing in the drawing changes. */
(function () {
  'use strict';
  var doc = document;
  if (!doc.querySelector || !window.requestAnimationFrame) return;
  function edges(stage) {
    var room = stage.scrollWidth - stage.clientWidth;
    var left = stage.scrollLeft > 2, right = room - stage.scrollLeft > 2;
    var more = room > 2 ? (left && right ? 'both' : left ? 'left' : right ? 'right' : '') : '';
    if (more) stage.setAttribute('data-more', more); else stage.removeAttribute('data-more');
    /* The figure shows an arrow at each side where the drawing continues, level with its upper rows. */
    var fig = stage.parentElement;
    if (!fig || !fig.classList || !fig.classList.contains('mg-diagram')) return;
    if (!more) { fig.removeAttribute('data-more'); return; }
    var rem = parseFloat(window.getComputedStyle ? window.getComputedStyle(doc.documentElement).fontSize : '') || 16;
    fig.style.setProperty('--dg-cue-y', Math.round(stage.offsetTop + Math.min(stage.clientHeight / 2, 8 * rem)) + 'px');
    fig.setAttribute('data-more', more);
  }
  var opened = window.WeakSet ? new WeakSet() : null;
  function open(stage) {
    if (!opened || opened.has(stage)) return;
    var plot = stage.querySelector('.mg-dg-plot.is-vertical');
    var room = stage.scrollWidth - stage.clientWidth;
    if (!plot || !plot.offsetWidth || room <= 2) return;
    opened.add(stage);
    stage.scrollLeft = Math.round(room / 2);
  }
  var pending = false;
  function all() {
    pending = false;
    Array.prototype.forEach.call(doc.querySelectorAll('.mg-dg-stage'), function (stage) { if (stage.clientWidth) { open(stage); edges(stage); } });
  }
  function soon() { if (!pending) { pending = true; window.requestAnimationFrame(all); } }
  function watch() {
    Array.prototype.forEach.call(doc.querySelectorAll('.mg-dg-stage'), function (stage) {
      stage.addEventListener('scroll', function () { edges(stage); }, { passive: true });
    });
    all();
  }
  doc.addEventListener('qh:part', function (event) {
    event.detail.added.forEach(function (n) {
      Array.prototype.forEach.call(n.querySelectorAll('.mg-dg-stage'), function (stage) {
        stage.addEventListener('scroll', function () { edges(stage); }, { passive: true });
        if (seen) seen.observe(stage);
      });
    });
    soon();
  });
  window.addEventListener('resize', soon);
  window.addEventListener('hashchange', soon);
  doc.addEventListener('qh:state', soon);
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) { entries.forEach(function (e) { if (e.isIntersecting) { open(e.target); edges(e.target); } }); },
                                        { rootMargin: '300px 0px' });
    var observe = function () { Array.prototype.forEach.call(doc.querySelectorAll('.mg-dg-stage'), function (s) { seen.observe(s); }); };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', observe); else observe();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', watch); else watch();
})();
/* Figures of the reader: controls for the author's figure records. The server draws each figure's initial state,
   which is complete without this script and in print. Every value shown is an authored formula evaluated at the
   current parameters, and every state is one the record lists.
   - Gaussian: one range input per permitted control, inside the authored display window. A proposed value that
     breaks the authored validity rule is refused; the authored message is shown and the previous valid values
     stay.
   - Expansions: a choice between the two authored regions.
   - Cohomology jump: a choice between the authored values of t; the drawing, the matrix and the table follow.
   - Infinite rank: the authored control N redraws the finite diagonal beside its limit.
   - Adjunction: the key's unit and counit entries, pressed, pick out the arrows built from them. */
(function () {
  'use strict';
  var doc = document;
  var NS = 'http://www.w3.org/2000/svg';
  function all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  var CONST = { pi: Math.PI };

  /* The authored formula evaluated at the parameters, as on the server: null where it has no number. */
  function val(n, env) {
    var k = n[0], a, b;
    if (k === 'num') return +n[1];
    if (k === 'var') return Object.prototype.hasOwnProperty.call(env, n[1]) ? env[n[1]] : (n[1] in CONST ? CONST[n[1]] : null);
    if (k === 'group') return val(n[1], env);
    if (k === 'abs' || k === 'neg') {
      a = val(n[1], env);
      if (a === null || typeof a === 'boolean') return null;
      return k === 'abs' ? Math.abs(a) : -a;
    }
    if (k === 'add' || k === 'sub' || k === 'mul' || k === 'div' || k === 'pow') {
      a = val(n[1], env); b = val(n[2], env);
      if (a === null || b === null || typeof a === 'boolean' || typeof b === 'boolean') return null;
      if (k === 'add') return a + b;
      if (k === 'sub') return a - b;
      if (k === 'mul') return a * b;
      if (k === 'div') return b === 0 ? null : a / b;
      return Math.pow(a, b);
    }
    if (k === 'call') {
      a = val(n[2], env);
      if (a === null || typeof a === 'boolean') return null;
      if (n[1] === 'sqrt') return a >= 0 ? Math.sqrt(a) : null;
      if (n[1] === 'exp') return a < 700 ? Math.exp(a) : null;
      return null;
    }
    if (k === 'cmp') {
      a = val(n[2], env); b = val(n[3], env);
      if (a === null || b === null) return null;
      return { '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b, '!=': a !== b, '==': a === b }[n[1]];
    }
    if (k === 'and') return val(n[1], env) === true && val(n[2], env) === true;
    return null;
  }
  /* A value as on the server: at most three decimals, a negative value with the minus sign (U+2212). */
  function fmt(v) {
    if (v === null || v === undefined || typeof v === 'boolean' || !isFinite(v)) return '';
    var text = (v !== 0 && (Math.abs(v) >= 1000 || Math.abs(v) < 0.001)) ? v.toPrecision(3)
      : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
    text = text.replace(/-/g, '\u2212');
    return text === '\u22120' ? '0' : text;
  }
  function copy(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function show(el, on) { if (!el) return; if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }

  /* Keep decimal products and ratios exact in grid comparisons, including a*b > c^2. */
  function decimalRatio(node, env) {
    var kind = node[0], a, b;
    if (kind === 'group' || kind === 'neg' || kind === 'abs') {
      a = decimalRatio(node[1], env);
      if (a && (kind === 'neg' || (kind === 'abs' && a[0] < 0n))) return [-a[0], a[1]];
      return a;
    }
    if (kind === 'mul' || kind === 'div' || (kind === 'pow' && node[2][0] === 'num' && node[2][1] === 2)) {
      a = decimalRatio(node[1], env);
      b = kind === 'pow' ? a : decimalRatio(node[2], env);
      if (kind === 'div' && b) {
        if (b[0] === 0n) return null;
        b = b[0] < 0n ? [-b[1], -b[0]] : [b[1], b[0]];
      }
      return a && b ? [a[0] * b[0], a[1] * b[1]] : null;
    }
    if (kind !== 'num' && !(kind === 'var' && Object.prototype.hasOwnProperty.call(env, node[1]))) return null;
    var match = /^(-?\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(kind === 'num' ? node[1] : env[node[1]]));
    if (!match) return null;
    var fraction = match[2] || '', places = fraction.length - Number(match[3] || 0);
    var integer = BigInt(match[1] + fraction);
    return places < 0 ? [integer * 10n ** BigInt(-places), 1n] : [integer, 10n ** BigInt(places)];
  }

  function validRule(node, env) {
    if (node[0] === 'and') return validRule(node[1], env) && validRule(node[2], env);
    if (node[0] === 'cmp') {
      var a = decimalRatio(node[2], env), b = decimalRatio(node[3], env);
      if (a && b) {
        var left = a[0] * b[1], right = b[0] * a[1];
        return { '<': left < right, '>': left > right, '<=': left <= right, '>=': left >= right,
                 '!=': left !== right, '==': left === right }[node[1]];
      }
    }
    return val(node, env) === true;
  }

  /* A range input for an authored control, added to its list item after the label and the value. */
  function rangeFor(fig, li, name, c, value) {
    var input = doc.createElement('input');
    input.type = 'range';
    input.id = fig.id + '--' + name;
    input.min = String(c.min); input.max = String(c.max); input.step = String(c.step); input.value = String(value);
    input.setAttribute('aria-valuetext', fmt(value));
    li.appendChild(input);
    return input;
  }

  /* The authored states as buttons: each state's label becomes a button that chooses it. */
  function stateButtons(fig, choose) {
    all('.qh-fig-state[data-state]', fig).forEach(function (li) {
      var id = li.getAttribute('data-state'), label = li.querySelector('.qh-fig-state-label');
      if (!label) return;
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'qh-fig-choose';
      while (label.firstChild) b.appendChild(label.firstChild);
      label.appendChild(b);
      b.addEventListener('click', function () { choose(id); });
    });
  }
  function markCurrent(fig, id) {
    all('.qh-fig-state[data-state]', fig).forEach(function (li) {
      var on = li.getAttribute('data-state') === id, b = li.querySelector('button.qh-fig-choose');
      if (on) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
      if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    all('[data-state-row]', fig).forEach(function (tr) {
      if (tr.getAttribute('data-state-row') === id) tr.setAttribute('aria-current', 'true'); else tr.removeAttribute('aria-current');
    });
  }

  function gaussian(fig, cfg) {
    var P = cfg.plot, SPAN = P.span;
    var env = {};
    cfg.names.forEach(function (n) { env[n] = +cfg.controls[n].initial; });
    var note = fig.querySelector('.qh-fig-invalid');
    function wx(t) { return P.x0 + (t + SPAN) / (2 * SPAN) * (P.x1 - P.x0); }
    function wy(v, top) { return P.base - Math.min(v / top, 1.06) * (P.base - P.top); }
    /* The drawn values of a profile, as on the server: 161 points across the window, no number drawn as 0. */
    function samples(p) {
      var out = [], local = copy(env), i, t, v;
      for (i = 0; i <= 160; i++) {
        t = -SPAN + 2 * SPAN * i / 160;
        local[p.variable] = t;
        v = val(p.formula, local);
        out.push([t, (v === null || typeof v === 'boolean') ? 0 : v]);
      }
      return out;
    }
    /* The top of the one vertical scale every curve shares, as on the server: the least of 1, 2, 5 or 10 times a
       power of ten at or above the largest value drawn. */
    function niceTop(m) {
      if (!m || m <= 0 || !isFinite(m)) return 1;
      m *= 1 - 1e-9;
      var e = Math.pow(10, Math.floor(Math.log10(m))), ks = [1, 2, 5, 10];
      for (var i = 0; i < ks.length; i++) if (ks[i] * e >= m) return ks[i] * e;
      return 10 * e;
    }
    function update() {
      all('output[data-value]', fig).forEach(function (o) {
        var key = o.getAttribute('data-value'), v = null;
        if (key.indexOf('profile:') === 0) {
          cfg.profiles.forEach(function (p) { if ('profile:' + p.id === key) v = val(p.integral, env); });
        } else if (Object.prototype.hasOwnProperty.call(cfg.outputs, key)) v = val(cfg.outputs[key], env);
        else if (Object.prototype.hasOwnProperty.call(env, key)) v = env[key];
        o.textContent = fmt(v);
      });
      var mean = cfg.mean ? val(cfg.mean, env) : null;
      var meanVisible = mean !== null && validRule(['cmp', '<=', ['abs', cfg.mean], ['num', SPAN]], env);
      var drawn = cfg.profiles.map(samples), peak = 0;
      drawn.forEach(function (pts) { pts.forEach(function (pt) { if (pt[1] > peak) peak = pt[1]; }); });
      var top = niceTop(peak);
      cfg.profiles.forEach(function (p, k) {
        var box = fig.querySelector('.qh-fig-profile[data-profile="' + p.id + '"] svg');
        if (!box) return;
        var c = box.querySelector('[data-part="curve"]');
        if (c) c.setAttribute('d', 'M' + drawn[k].map(function (pt) { return wx(pt[0]).toFixed(1) + ' ' + wy(pt[1], top).toFixed(1); }).join(' L'));
        var mid = box.querySelector('[data-part="scale-mid"]'), hi = box.querySelector('[data-part="scale-top"]');
        if (mid) mid.textContent = fmt(top / 2);
        if (hi) hi.textContent = fmt(top);
        var m = box.querySelector('[data-part="mean"]'), ml = box.querySelector('[data-part="mean-label"]');
        show(m, meanVisible); show(ml, meanVisible);
        if (m && meanVisible) {
          var x = wx(mean), right = x > P.w / 2;
          m.setAttribute('x1', x.toFixed(1)); m.setAttribute('x2', x.toFixed(1));
          if (ml) { ml.setAttribute('x', (right ? x - 5 : x + 5).toFixed(1)); ml.setAttribute('text-anchor', right ? 'end' : 'start'); }
        }
      });
    }
    all('.qh-fig-control[data-param]', fig).forEach(function (li) {
      var n = li.getAttribute('data-param'), c = cfg.controls[n];
      if (!c) return;
      var input = rangeFor(fig, li, n, c, env[n]);
      input.addEventListener('input', function () {
        var trial = copy(env);
        trial[n] = +input.value;
        if (validRule(cfg.rule, trial)) {
          env = trial;
          if (note) note.hidden = true;
          input.setAttribute('aria-valuetext', fmt(env[n]));
          update();
        } else {
          input.value = String(env[n]); /* refused: the previous valid values stay, and the authored message says why */
          if (note) note.hidden = false;
        }
      });
    });
    fig.classList.add('qh-fig-live');
    update();
  }

  function expansions(fig, cfg) {
    var svg = fig.querySelector('.qh-fig-plane');
    var W = cfg.plane[0], H = cfg.plane[1], cx = cfg.plane[2], cy = cfg.plane[3], r = cfg.plane[4];
    function region(state) {
      var el;
      if (state.inside) {
        el = doc.createElementNS(NS, 'circle');
        el.setAttribute('cx', cx); el.setAttribute('cy', cy); el.setAttribute('r', r);
      } else {
        el = doc.createElementNS(NS, 'path');
        el.setAttribute('fill-rule', 'evenodd');
        el.setAttribute('d', 'M2 2H' + (W - 2) + 'V' + (H - 2) + 'H2Z M' + (cx + r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 -' + (2 * r) +
                             ' 0a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0Z');
      }
      el.setAttribute('class', 'qh-fig-region');
      el.setAttribute('data-part', 'region');
      return el;
    }
    function choose(id) {
      markCurrent(fig, id);
      cfg.states.forEach(function (s) {
        if (s.id !== id || !svg) return;
        var old = svg.querySelector('[data-part="region"]');
        if (old) svg.replaceChild(region(s), old);
        var label = svg.querySelector('[data-part="region-label"]');
        if (label) {
          label.textContent = s.text;
          label.setAttribute('x', s.at[0]); label.setAttribute('y', s.at[1]); label.setAttribute('text-anchor', s.at[2]);
        }
        svg.setAttribute('aria-label', s.text + '; ' + (svg.getAttribute('aria-label') || '').split('; ').slice(1).join('; '));
      });
    }
    stateButtons(fig, choose);
    fig.classList.add('qh-fig-live');
    choose(cfg.initial);
  }

  function cohomology(fig, cfg) {
    var svg = fig.querySelector('.qh-fig-complex');
    function choose(id) {
      markCurrent(fig, id);
      cfg.states.forEach(function (s) {
        if (s.id !== id || !svg) return;
        var first = svg.querySelector('[data-part="first"]');
        if (first) first.setAttribute('d', s.toV ? cfg.paths.v : cfg.paths.zero);
        show(svg.querySelector('[data-part="first-zero"]'), !s.toV);
        var fl = svg.querySelector('[data-part="first-label"]');
        if (fl) fl.setAttribute('x', Math.round(s.toV ? cfg.mids.v : cfg.mids.zero));
        show(svg.querySelector('[data-part="h"]'), !!s.h);
        var hl = svg.querySelector('[data-part="h-label"]');
        if (hl) { hl.textContent = s.h; show(hl, !!s.h); }
        all('.qh-fig-basis[data-basis]', svg).forEach(function (g) {
          g.classList.toggle('is-alive', s.alive.indexOf(g.getAttribute('data-basis')) >= 0);
        });
      });
    }
    stateButtons(fig, choose);
    fig.classList.add('qh-fig-live');
    choose(cfg.initial);
  }

  function infinite(fig, cfg) {
    var env = { N: +cfg.control.initial };
    function update() {
      cfg.grids.forEach(function (g) {
        var svg = fig.querySelector('svg[data-grid="' + g.id + '"]');
        if (!svg) return;
        all('.qh-fig-cell', svg).forEach(function (cell) {
          var e = copy(env);
          e.i = +cell.getAttribute('data-i'); e.j = +cell.getAttribute('data-j');
          var on = val(g.rule, e) === true, t = cell.querySelector('text');
          cell.classList.toggle('is-on', on);
          if (t) t.textContent = on ? '1' : '0';
        });
        var beyond = svg.querySelector('[data-part="beyond"]');
        if (beyond) { var e2 = copy(env); e2.i = cfg.n; e2.j = cfg.n; beyond.classList.toggle('is-on', val(g.rule, e2) === true); }
      });
      var o = fig.querySelector('output[data-value="N"]');
      if (o) o.textContent = fmt(env.N);
      var rank = fig.querySelector('output[data-value="rank:' + cfg.rank.id + '"]');
      if (rank && cfg.rank.formula) rank.textContent = fmt(val(cfg.rank.formula, env));
    }
    var li = fig.querySelector('.qh-fig-control[data-param="N"]');
    if (li) {
      var input = rangeFor(fig, li, 'N', cfg.control, env.N);
      input.addEventListener('input', function () {
        env = { N: +input.value };
        input.setAttribute('aria-valuetext', fmt(env.N));
        update();
      });
    }
    fig.classList.add('qh-fig-live');
    update();
  }

  function adjunction(fig) {
    var keys = all('.qh-fig-key[data-key="eta"], .qh-fig-key[data-key="epsilon"]', fig);
    var pinned = '';
    function emphasise(which) {
      if (which) fig.setAttribute('data-emphasis', which); else fig.removeAttribute('data-emphasis');
    }
    keys.forEach(function (li) {
      var which = li.getAttribute('data-key') === 'eta' ? 'unit' : 'counit';
      var text = li.querySelector('.qh-fig-key-text');
      if (!text) return;
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'qh-fig-key-button';
      b.setAttribute('aria-pressed', 'false');
      while (li.firstChild) b.appendChild(li.firstChild);
      li.appendChild(b);
      b.addEventListener('click', function () {
        pinned = pinned === which ? '' : which;
        keys.forEach(function (k) {
          var kb = k.querySelector('button');
          var kw = k.getAttribute('data-key') === 'eta' ? 'unit' : 'counit';
          if (kb) kb.setAttribute('aria-pressed', pinned === kw ? 'true' : 'false');
        });
        emphasise(pinned);
      });
      b.addEventListener('mouseenter', function () { if (!pinned) emphasise(which); });
      b.addEventListener('mouseleave', function () { if (!pinned) emphasise(''); });
    });
    fig.classList.add('qh-fig-live');
  }

  var MODELS = { 'gaussian-elimination': gaussian, 'two-expansions': expansions, 'cohomology-jump': cohomology,
                 'infinite-rank': infinite, 'adjunction-triangles': adjunction };
  function wake() { all('figure[data-figure][data-config]').forEach(function (fig) {
    var cfg;
    try { cfg = JSON.parse(fig.getAttribute('data-config')); } catch (e) { return; }
    if (fig.classList.contains('qh-fig-live') || !MODELS[cfg.model]) return;
    MODELS[cfg.model](fig, cfg);
  }); }
  wake();
  doc.addEventListener('qh:part', wake);
})();
});
