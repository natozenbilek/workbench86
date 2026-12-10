// ============================================================
// workbench86 Panel Resize Handles
// Drag handles between .lp / .ep / .rp columns inside .mn
// ============================================================

(function () {
  var STORAGE_KEY = 'workbench86_panel_sizes';
  var MIN_LEFT   = 150;
  var MIN_EDITOR = 200;
  var MIN_RIGHT  = 200;
  var DEF_LEFT   = 220;   // keep in step with base.css .mn; fits New / Open / Download in one row

  // ── helpers ────────────────────────────────────────────────

  function getContainer() { return document.querySelector('.mn'); }

  function parseSizes(mn) {
    var cols = getComputedStyle(mn).gridTemplateColumns.split(' ');
    // cols[0] = left, cols[1] = handle1, cols[2] = editor,
    // cols[3] = handle2, cols[4] = right  (after handles injected)
    // Before handles are injected: cols[0]=left, cols[1]=editor, cols[2]=right
    return cols.map(function (c) { return parseFloat(c); });
  }

  function applyGrid(mn, left, editor, right) {
    mn.style.gridTemplateColumns =
      left + 'px 5px ' + editor + 'px 5px ' + right + 'px';
    mn.style.setProperty('--rp-w', right + 'px');   // the debug panel's width while the files are hidden (utilities.css)
    mn.style.setProperty('--lp-w', left + 'px');    // the files' width while the debug panel is hidden
  }

  function saveToStorage(left, editor, right) {
    try {
      localStorage.setItem(STORAGE_KEY,
        JSON.stringify({ left: left, editor: editor, right: right }));
    } catch (_) {}
  }

  function loadFromStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  function currentSizes(mn) {
    // After grid is set by us the template is always:
    // left 5px editor 5px right
    var tpl = mn.style.gridTemplateColumns ||
              getComputedStyle(mn).gridTemplateColumns;
    var parts = tpl.split(' ').map(function (s) { return parseFloat(s); });
    // parts = [left, 5, editor, 5, right]
    return {
      left:   parts[0]  || DEF_LEFT,
      editor: parts[2]  || MIN_EDITOR,
      right:  parts[4]  || MIN_RIGHT
    };
  }

  // Size the three columns so they always add up to the container width.
  // `pref` is an optional {left, editor, right} whose proportions are kept;
  // without it the editor and the debug panel split the leftover space evenly.
  // Measuring the container directly is deliberate: reading the computed grid
  // template before layout has settled yields "none", which used to collapse
  // every column onto its minimum and leave the right of the window empty.
  function fitToContainer(mn, pref) {
    var totalW = mn.getBoundingClientRect().width - 10; // subtract 2 handles
    if (!(totalW > 0)) return false;
    if (totalW < MIN_LEFT + MIN_EDITOR + MIN_RIGHT) return false; // narrow layout, CSS takes over

    var left, editor;
    if (pref && pref.left > 0 && pref.editor > 0 && pref.right > 0) {
      var prefTotal = pref.left + pref.editor + pref.right;
      left   = Math.round(totalW * (pref.left   / prefTotal));
      editor = Math.round(totalW * (pref.editor / prefTotal));
    } else {
      left   = DEF_LEFT;
      editor = Math.round((totalW - DEF_LEFT) / 2);
    }

    left   = Math.max(MIN_LEFT,   Math.min(left,   totalW - MIN_EDITOR - MIN_RIGHT));
    editor = Math.max(MIN_EDITOR, Math.min(editor, totalW - left - MIN_RIGHT));
    applyGrid(mn, left, editor, totalW - left - editor);
    return true;
  }

  function resetToDefaults() {
    var mn = getContainer();
    if (!mn) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    fitToContainer(mn, null);
  }

  // ── handle creation ────────────────────────────────────────

  function createHandle(id) {
    var h = document.createElement('div');
    h.className = 'resize-handle';
    h.dataset.handleId = id;
    return h;
  }

  function injectHandles(mn) {
    var lp = mn.querySelector('.lp');
    var ep = mn.querySelector('.ep');
    var rp = mn.querySelector('.rp');
    if (!lp || !ep || !rp) return false;

    var h1 = createHandle('h1');
    var h2 = createHandle('h2');

    // Insert h1 between lp and ep, h2 between ep and rp
    mn.insertBefore(h1, ep);
    mn.insertBefore(h2, rp);
    return true;
  }

  // ── drag logic ─────────────────────────────────────────────

  function startDrag(e, handle) {
    if (e.button !== 0) return;
    var mn = getContainer();
    if (!mn) return;

    e.preventDefault();

    var sizes   = currentSizes(mn);
    var startX  = e.clientX;
    var which   = handle.dataset.handleId; // 'h1' or 'h2'
    var origLeft   = sizes.left;
    var origEditor = sizes.editor;
    var origRight  = sizes.right;

    handle.classList.add('dragging');
    document.body.classList.add('resizing');

    // A hidden column's room is the editor's (utilities.css .lp-hidden, .rp-hidden),
    // so the other edge can go into it, as far as leaves the hidden column and the
    // editor their minimums for when it comes back. The two share what the edge
    // took, as their widths were, so neither comes back squeezed.
    var lpHidden = mn.classList.contains('lp-hidden');
    var rpHidden = mn.classList.contains('rp-hidden');
    function share(rest, a, b, minA) {   // a's part of rest, as a was to b
      return Math.max(minA, Math.min(Math.round(rest * a / (a + b)), rest - MIN_EDITOR));
    }

    function onMove(ev) {
      var dx = ev.clientX - startX;
      var left, editor, right, rest;

      if (which === 'h1') {
        // Moving left ↔ editor boundary
        var room = rpHidden ? origEditor + origRight - MIN_RIGHT : origEditor;
        left   = Math.max(MIN_LEFT, Math.min(origLeft + dx, origLeft + room - MIN_EDITOR));
        rest   = origEditor + origRight - (left - origLeft);
        right  = rpHidden ? share(rest, origRight, origEditor, MIN_RIGHT) : origRight;
        editor = rest - right;
      } else {
        // Moving editor ↔ right boundary
        var room2 = lpHidden ? origEditor + origLeft - MIN_LEFT : origEditor;
        right  = Math.max(MIN_RIGHT, Math.min(origRight - dx, origRight + room2 - MIN_EDITOR));
        rest   = origLeft + origEditor - (right - origRight);
        left   = lpHidden ? share(rest, origLeft, origEditor, MIN_LEFT) : origLeft;
        editor = rest - left;
      }

      applyGrid(mn, left, editor, right);
    }

    function onUp() {
      handle.classList.remove('dragging');
      document.body.classList.remove('resizing');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);

      var s = currentSizes(mn);
      saveToStorage(s.left, s.editor, s.right);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  }

  // ── init ───────────────────────────────────────────────────

  function init() {
    var mn = getContainer();
    if (!mn) return;

    // Inject handles into DOM
    if (!injectHandles(mn)) return;

    // Set the 5-column grid (left | h1 | editor | h2 | right), keeping the
    // proportions the user last dragged to but always filling the window.
    // A page opened in a background tab has zero width at this point, so if
    // the first attempt cannot size anything, wait until the container is
    // actually laid out and size it then.
    if (!fitToContainer(mn, loadFromStorage()) && typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        if (fitToContainer(mn, loadFromStorage())) ro.disconnect();
      });
      ro.observe(mn);
    }

    // Refit on window resize so the layout never leaves dead space next to it.
    var refitPending = false;
    window.addEventListener('resize', function () {
      if (refitPending) return;
      refitPending = true;
      requestAnimationFrame(function () {
        refitPending = false;
        fitToContainer(mn, currentSizes(mn));
      });
    });

    // Attach events to both handles
    mn.querySelectorAll('.resize-handle').forEach(function (handle) {
      handle.addEventListener('mousedown', function (e) {
        startDrag(e, handle);
      });

      handle.addEventListener('dblclick', function () {
        resetToDefaults();
        saveToStorage.apply(null, (function () {
          var s = currentSizes(mn);
          return [s.left, s.editor, s.right];
        })());
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
