/* The search of the atlas and the reference: the entries of the whole book, put together from the files of the search. */
(function () {
  'use strict';
  var files = {"front":["cd7387be","b96deed3"],"ch01":["905d4e6e","1817f25e"],"ch02":["6fc492c8","8906e728"],"ch03":["0790164b","a7a2d70c"],"ch04":["9435007d","2d3104a4"],"ch05":["d0f03cdf","aff51471"],"ch06":["ab4fc965","2716fd12"],"ch07":["da9aad18","3cd75037"],"ch08":["98ef512c","e34f85ba"],"ch09":["882e9762","c9e32db6"],"ch10":["e170b344","78c773b8"],"ch11":["96e583cf","584f9279"],"ch12":["db62816d","8f735a46"],"ch13":["e6e3e34e","caac655f"],"ch14":["fc3c83cd","d341e600"],"ch15":["8fc09413","a9c3d8bb"],"ch16":["99e3add3","98e32ffc"],"ch17":["b1575a39","1a3e893e"],"ch18":["c86485e5","d3e2efe2"],"ch19":["b61459f8","a78fe7a7"],"works-cited":["ea75a1d0","2c569e87"],"programme-overview":["41f9dc2a","b6688934"],"reference":["782944e3","5fa8936d"],"atlas":["abd7fca6","59c824c5"]}, here = document.currentScript ? document.currentScript.src : location.href, units = [], lost = [], failed = false, open = 0, tries = 0, pause = 0, due = 0;
  function get(name, v) { return fetch(new URL('search/' + name + '.json?v=' + v, here), { credentials: 'omit' }).then(function (a) { if (!a.ok) throw new Error(name); return a.json(); }); }
  function news() {
    window.QH_READER_INDEX = { units: units, failed: failed };
    document.dispatchEvent(new CustomEvent('qh:content-changed', { bubbles: true }));
  }
  /* Send for these files. again: they were lost before; the list is drawn anew only if one of them has come. */
  function bring(names, again) {
    open = names.length;
    names.forEach(function (name) {
      var came = false;
      Promise.all([get(name, files[name][0]), get(name + '-shown', files[name][1])]).then(function (r) {
        var tags = r[1].tags, math = r[1].math;
        var read = function (s) { return s.replace(/[\u0080-\u07ff]/g, function (c) { return Object.prototype.hasOwnProperty.call(tags, c) ? tags[c] : c; }); };
        r[0].units.forEach(function (u, i) {
          var f = r[1].units[i];
          ['bodyParts', 'titleParts', 'whereParts'].forEach(function (k) { if (f[k]) u[k] = f[k].map(function (p) { return Array.isArray(p) ? [read(math[p[0]]), p[1]] : p; }); });
          u.page = r[0].page;
        });
        units = units.concat(r[0].units);
        came = true;
      }).catch(function () { lost.push(name); }).then(function () {
        if (!--open) {
          failed = !!lost.length;
          if (failed) pause = setTimeout(retry, Math.min(60000, 5000 * Math.pow(2, tries++)));
        }
        if (again && !came) return;
        clearTimeout(due);
        due = setTimeout(news, open ? 400 : 0);
      });
    });
  }
  /* What a broken line has kept back is sent for again: when the line is back, and after 5, 10, 20 … 60 seconds. */
  function retry() {
    clearTimeout(pause);
    if (lost.length && !open) bring(lost.splice(0), true);
  }
  window.addEventListener('online', function () { tries = 0; retry(); });
  bring(Object.keys(files), false);
})();
