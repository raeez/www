  // The two cuts and the small diagonal have independent paths to the
  // ambient space. Keep the two-step path clear of both direct paths.
  var cut = doc.getElementById('fig-ordered-cut-support');
  if (cut) {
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
