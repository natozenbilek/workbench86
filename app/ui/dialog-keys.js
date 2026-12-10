// ============================================================
// workbench86 dialogs and the keyboard
// ============================================================
// Every dialog overlay (.exp-ov, .guide-ov) opened over another one goes on top
// of it, whichever opened first.
// dialogKeys(ov, close, home) also makes a dialog work from the keyboard:
// - When it opens, the focus moves into it (the chosen radio, or the first
//   control under its title), and when it closes the focus goes back where it
//   was: into the dialog under it if one is still open, else to what opened it,
//   or, when that is gone (an item of the ⋮ menu), to the
//   button selected by home (else ⋮, else Settings).
// - Tab and Shift+Tab go round its own controls.
// - Escape closes it, and nothing under it (not the find bar).
// - The keys pressed in it stay in it. The board's key queue (core/io/state.js)
//   takes every key outside the editor and the text boxes, so a choice made with
//   Enter or Space would otherwise also reach a running program. A click on the
//   dialog's plain text keeps the focus in the dialog, for the same reason.
//   Ctrl/Cmd shortcuts and the function keys (F1 opens the guide) go through.
// Opening and closing is seen through the overlay's hidden attribute, so the
// functions that show and hide a dialog need no change.

(function () {
  const shown = [];   // every overlay on screen, in the order it opened; the last is on top
  const open = [];    // the ones that dialogKeys looks after, in the same order
  // Where the focus goes when what opened the dialog is gone.
  const FALLBACK = ['.hd-overflow-btn', '.hd-settings'];
  const visible = e => !!e && e.isConnected && e.getClientRects().length > 0;

  function restack() { shown.forEach((o, i) => { o.style.zIndex = 501 + i; }); }
  function track(ov) {
    if (!ov || ov.dataset.stack) return;
    ov.dataset.stack = '1';
    let on = false;
    function sync() {
      if (!ov.hidden && !on) { on = true; shown.push(ov); restack(); }
      else if (ov.hidden && on) { on = false; shown.splice(shown.indexOf(ov), 1); ov.style.zIndex = ''; restack(); }
    }
    new MutationObserver(sync).observe(ov, { attributes: true, attributeFilter: ['hidden'] });
    sync();
  }
  document.querySelectorAll('.exp-ov, .guide-ov').forEach(track);

  function focusables(ov) {
    return [...ov.querySelectorAll('button, select, textarea, a[href], input:not([type=hidden]):not([type=file])')]
      .filter(e => !e.disabled && visible(e) && !(e.type === 'radio' && !e.checked));
  }
  function focusFirst(ov) {
    let all = focusables(ov), head = ov.querySelector('.exp-hd, .guide-hd');
    let first = all.find(e => !head || !head.contains(e)) || all[0];
    (first || ov).focus();
  }

  function dialogKeys(ov, close, home) {
    if (!ov || ov.dataset.keys) return;
    ov.dataset.keys = '1';
    ov.tabIndex = -1;   // a click on plain text focuses the overlay, not the page
    track(ov);
    let last = null;    // the control that had the focus, to find it again after a redraw
    function opened() {
      ov.backTo = document.activeElement;
      open.push(ov);
      focusFirst(ov);
    }
    function closed() {
      let i = open.indexOf(ov), wasTop = i === open.length - 1;
      open.splice(i, 1);
      let to = ov.backTo;
      ov.backTo = null;
      // Closed from under another dialog (F1 closing the guide): the one on top
      // keeps the focus and will go back where this one would have.
      if (!wasTop) {
        let above = open[i];
        if (above && (!visible(above.backTo) || ov.contains(above.backTo))) above.backTo = to;
        return;
      }
      let top = open[open.length - 1];
      if (top) { if (visible(to) && top.contains(to)) to.focus(); else focusFirst(top); return; }
      if (!visible(to)) to = (home ? [home] : []).concat(FALLBACK).map(s => document.querySelector(s)).find(visible);
      if (to && to !== document.body && typeof to.focus === 'function') to.focus();
    }
    ov.addEventListener('focusin', function (e) {
      let t = e.target;
      if (t !== ov) last = { id: t.id, name: t.name, value: t.value, type: t.type, set: t.dataset && t.dataset.set, index: focusables(ov).indexOf(t) };
    });
    // A dialog that draws its content again (the guide's tabs, Settings after a
    // choice made in the palette) drops the focused control: the same control,
    // the chosen radio of its group, or the control in the same place gets it back.
    function refocus() {
      let a = document.activeElement;
      if (open[open.length - 1] !== ov || (a && a !== document.body)) return;   // only the dialog on top takes it
      let f = focusables(ov), same = null;
      if (last) {
        if (last.id) same = document.getElementById(last.id);
        if (!same && last.type === 'radio' && last.name) same = ov.querySelector(`input[name="${last.name}"]:checked`);
        if (!same && last.set) same = ov.querySelector(`[data-set="${last.set}"]`);
        if (!same && last.index >= 0) same = f[Math.min(last.index, f.length - 1)];
      }
      (visible(same) && ov.contains(same) ? same : f[0] || ov).focus();
    }
    new MutationObserver(function () {
      let isOpen = open.includes(ov);
      if (!ov.hidden && !isOpen) return opened();
      if (ov.hidden && isOpen) return closed();
      refocus();
    }).observe(ov, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
    if (!ov.hidden) opened();

    ov.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || /^F\d+$/.test(e.key)) return;
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      let f = focusables(ov);
      if (!f.length) { e.preventDefault(); return; }
      let first = f[0], lastF = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey ? a === first || a === ov : a === lastF) {
        e.preventDefault();
        (e.shiftKey ? lastF : first).focus();
      }
    });
    ov.addEventListener('keypress', function (e) { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); });
    ov.dialogClose = close;
  }

  // Escape with the focus on nothing (the page itself) closes the dialog on top.
  // With the focus in another layer (the command palette, the editor), that
  // layer's own Escape runs instead.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !open.length) return;
    let a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement) return;
    e.stopPropagation();
    e.preventDefault();
    open[open.length - 1].dialogClose();
  }, true);

  window.dialogKeys = dialogKeys;
})();
