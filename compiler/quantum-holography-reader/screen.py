"""Set the screen edition on a mounted reader. Leave its text and print rules intact."""
from hashlib import sha256
from pathlib import Path
import argparse
from uuid import uuid4

HERE = Path(__file__).resolve().parent
PAGES = ('index.html', 'reference.html', 'atlas.html')
CSS = b'\n' + (HERE / 'screen.css').read_bytes()
NAV = (HERE / 'navigation.js').read_bytes()
CUT = (HERE / 'ordered-cut.js').read_bytes()
# A change to the diagram needs a fresh comparison of its paths and labels.
CUT_SHA256 = '89ce4700bc43f68d9a7da8ec6b4ba82006b50e42444884140c9b92776d8abea8'


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


# The reader is embedded separately in each volume. Bind changes to the
# original statements so that a changed template stops the build.
EDITS = (
    (b'    var f = locator(from || doc.activeElement);',
     b"""    var origin = from || doc.activeElement;
    if (view !== 'front' && toc && toc.contains(origin)) origin = tocButton;
    var f = locator(origin);""", 1),
    (b'      if (st && st.panel && st.hit) focusHit(st.hit);',
     b'      if (st && st.panel && st.hit) focusHit(st.hit); else focusQuietly(input);', 1),
    (b"    var groups = all('.nobr', scope);",
     b"    var groups = all('.nobr', scope);\n    fitInline(scope);", 1),
    (b'  function loadIndex() {', NAV + b'  function loadIndex() {', 1),
    (b'  function updateToc() {', b'  function updateToc() {\n    updateOutline();', 1),
    (b'if (searchOpen && searchState.q.trim()) run();', b'refreshHits();', 3),
    (b'panel: 1, hit: ', b'panel: 1, expanded: expanded, hit: ', 2),
    (b'      expanded = {};\n    }\n    loadIndex();',
     b'''      var saved = o.record === false && history.state && history.state.reader;
      expanded = saved && saved.panel && saved.q === q && saved.expanded || {};
    }
    waitingForHit = null;
    loadIndex();''', 1),
    (b'    if (a) a.focus(); else input.focus();',
     b'''    waitingForHit = !a && !remoteLoaded && !remoteFailed ? id : null;
    if (a) a.focus(); else input.focus();''', 1),
    (b"  panelClose.addEventListener('click',",
     b"""  panel.addEventListener('keydown', searchKeys);
  input.addEventListener('input', function () { waitingForHit = null; });
  panelClose.addEventListener('click',""", 1),
    (b'if (!narrow.matches) restore(); schedule();', b'restore(); schedule();', 1),
    (b"if (event.key === 'Enter' && searchState.q !== input.value) {",
     b'if (searchState.q !== input.value) {', 1),
    (b'    position.hidden = !posChapter.textContent;',
     b"    if (view !== 'front') position.hidden = !posChapter.textContent;", 1),
    (b'    if (returnFocus) tocButton.focus();',
     b'    if (returnFocus) focusQuietly(tocButton);', 1),
)


BOOK = (
    (b"    if (view !== 'front') introSection = null;",
     b"""    if (view !== 'front') {
      introSection = null;
      main.removeAttribute('data-reader-front-part');
    }""", 1),
    (b'      } catch (e) { /* no layout */ }\n      focusQuietly(here);',
     b'''        var active = here.getBoundingClientRect();
        if (active.top < top0 || active.bottom > tr.bottom) {
          toc.scrollTop += active.top - top0 - (tr.bottom - top0 - active.height) / 2;
        }
      } catch (e) { /* no layout */ }
      focusQuietly(here);''', 1),
)


def transform(name, data, *, undo=False):
    require(name in PAGES, name)
    require(data.count(b'<main ') == 1 and data.count(b'data-reader-bar aria-label=') == 1, 'Reader markup')
    if name == 'index.html':
        require(data.count(b'<span class="mg-head-papers">') == 1, 'Mount the byline links first')
    i = data.index(b'</style>', data.index(b'.mg-front-title-block {'))
    j = data.index(b'  function updateToc() {', i)
    k = data.index(b'</script>', j)
    j = data.rindex(b'<script>', i, j)
    sheet, code = data[:i], data[j:k]
    if undo:
        require(sheet.endswith(CSS), 'Unrecognised screen rules')
        sheet = sheet[:-len(CSS)]
    else:
        require(CSS not in sheet and NAV not in code, 'Screen design already applied')
        sheet += CSS
    edits = EDITS
    if name == 'index.html':
        figure = b'<figure class="mg-diagram" id="fig-ordered-cut-support"'
        require(data.count(figure) == 1, 'Missing or repeated cut diagram')
        start = data.index(figure)
        end = data.index(b'</figure>', start) + len(b'</figure>')
        require(sha256(data[start:end]).hexdigest() == CUT_SHA256, 'Unexpected cut diagram')
        marker = b'  function loadIndex() {'
        edits += BOOK + ((marker, CUT + marker, 1),)
    if name == 'atlas.html':
        old = b"    keepInBox(c.node, map && map.querySelector('.atlas-map-scroll'), 'x');"
        new = b"""    if (!cursor && map) {
      var selectedBox = map.querySelector('.atlas-map-scroll');
      keepInBox(c.node, selectedBox, 'x');
      keepInBox(c.node, selectedBox, 'y');
    }"""
        j = data.rindex(b'<script>', i, data.index(b'  function highlight() {', i))
        code = data[j:k]
        edge = b'    if (hi - lo <= 0 || (lo >= blo && hi <= bhi)) return;'
        visible = b"""    if (box.classList.contains('atlas-map-scroll')) {
      if (x) {
        if (box.scrollLeft > 1) blo += 32;
        if (box.scrollLeft + box.clientWidth < box.scrollWidth - 1) bhi -= 32;
      } else {
        var labels = box.querySelector('.atlas-tracks:not(.atlas-tracks-foot)');
        if (labels) blo = Math.max(blo, labels.getBoundingClientRect().bottom);
      }
    }
""" + edge
        edits += ((old, new, 1), (edge, visible, 1))
    for old, new, count in (reversed(edits) if undo else edits):
        before, after = (new, old) if undo else (old, new)
        require(code.count(before) == count, f'{name}: unexpected reader at {before[:60]!r}')
        code = code.replace(before, after)
    return sheet + data[i:j] + code + data[k:]


def build(name, data):
    output = transform(name, data)
    require(transform(name, output, undo=True) == data, name)
    return output


def render(source, destination, *, check=False):
    require(source.resolve() != destination.resolve(), 'Supply a separate destination')
    inputs = [source / name for name in PAGES]
    if not check:
        require(not destination.is_symlink(), 'Linked destination')
        for name in PAGES:
            target = destination / name
            require(not target.is_symlink(), f'Linked output: {name}')
            if target.exists():
                require(target.is_file() and target.stat().st_nlink == 1
                        and not any(target.samefile(path) for path in inputs), f'Shared output: {name}')
    pages = {path.name: build(path.name, path.read_bytes()) for path in inputs}
    for name, body in pages.items():
        target = destination / name
        if check:
            require(target.read_bytes() == body, f'Stale page: {target}')
        else:
            destination.mkdir(exist_ok=True, parents=True)
            # Readers of the local preview must see a complete file on either side of a build.
            pending = destination / f'.{name}.{uuid4().hex}'
            with pending.open('xb') as f:
                f.write(body)
            pending.replace(target)
        print(name, len(body), sha256(body).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Directory with the mounted HTML pages')
    parser.add_argument('destination', type=Path, help='Separate directory for the screen pages')
    parser.add_argument('--check', action='store_true', help='Compare an existing build without writing')
    args = parser.parse_args()
    render(args.source, args.destination, check=args.check)
