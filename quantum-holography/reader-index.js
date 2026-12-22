/* The search of the atlas and the reference: the entries of the whole book, put together from the files of the search. */
(function () {
  'use strict';
  var files = {"front":["827e0072","e8c8ffa9"],"ch01":["b2e98092","09687d56"],"ch02":["4181634d","f82c89c2"],"ch03":["fcd36373","c945504e"],"ch04":["ad6f7526","609de60b"],"ch05":["921b7727","daf78541"],"ch06":["356f998d","053ed267"],"ch07":["96d9b61b","bb616b0b"],"ch08":["0b4b9bd8","c0cdbaf1"],"ch09":["5e45f632","b2eb3e70"],"ch10":["7c1c0045","160c9c8c"],"ch11":["f9e45e06","f5e83abc"],"ch12":["63e5379a","759e73f8"],"ch13":["aacc8222","326590ec"],"ch14":["4e6595b5","a4a59c17"],"ch15":["53e4b1dd","fa53c054"],"ch16":["9afad1d1","2543f07e"],"ch17":["5fa5b192","6a44419c"],"ch18":["0d789937","0e3cc7d9"],"ch19":["b47063a5","6ee2dc40"],"works-cited":["456fac29","0522722c"],"programme-overview":["66c71941","08b24a8a"],"reference":["4454134f","a5a30ff7"],"atlas":["b9f9aff6","ee04fcf3"]}, here = document.currentScript ? document.currentScript.src : location.href, units = [], lost = [], failed = false, open = 0, tries = 0, pause = 0, due = 0;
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
