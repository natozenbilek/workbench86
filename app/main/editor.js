// Main Editor: Editor setup, theme, export/import,
// shortcuts, breakpoints, motor animation, init

const ed = document.getElementById('ed'), lns = document.getElementById('lns');
const edHL = document.getElementById('edHL');

// Overflow menu
function toggleOverflowMenu() {
  let menu = document.getElementById('overflowMenu');
  if (menu) menu.parentNode.classList.toggle('menu-open', menu.classList.toggle('open'));
}
// The ⋮ menu from the keyboard: Escape closes it and goes back to ⋮; Tab out of it closes it.
(function() {
  let wrap = document.querySelector('.hd-overflow'), menu = document.getElementById('overflowMenu');
  if (!wrap || !menu) return;
  wrap.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      e.stopPropagation();
      menu.classList.remove('open');
      wrap.classList.remove('menu-open');
      wrap.querySelector('.hd-overflow-btn').focus();
    }
  });
  // Escape also closes it when a click left the focus elsewhere (Safari, Firefox).
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && menu.classList.contains('open') && !wrap.contains(document.activeElement)) {
      menu.classList.remove('open');
      wrap.classList.remove('menu-open');
    }
  });
  wrap.addEventListener('focusout', function(e) {
    if (menu.classList.contains('open') && e.relatedTarget && !wrap.contains(e.relatedTarget)) { menu.classList.remove('open'); wrap.classList.remove('menu-open'); }
  });
})();
document.addEventListener('click', function(e) {
  let menu = document.getElementById('overflowMenu');
  if (menu && menu.classList.contains('open') && !e.target.closest('.hd-overflow')) {
    menu.classList.remove('open');
    menu.parentNode.classList.remove('menu-open');
  }
});

// The ▾ beside Step: Step over, Step out, Back out, Next iteration and To the
// loop's end (app/main/sim.js).
// It works as the ⋮ menu: Escape closes it and goes back to ▾, Tab out of it
// or a click elsewhere closes it. While a Run goes, every item in it is off,
// and ▾ does not open it: a Space or an Enter the running program waits for
// would open it, and an open menu keeps the keys from the program
// (keyQueueSkips, core/io/state.js).
function toggleStepMenu(open) {
  let menu = document.getElementById('stepMenu'), btn = document.getElementById('stepMoreBtn');
  if (!menu || !btn) return;
  if (open !== false && running) return;
  let on = menu.classList.toggle('open', open === undefined ? !menu.classList.contains('open') : open);
  btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (!on) return;
  // As wide as the panel has room for inside its scrollbar (100cqw counts the
  // scrollbar in), and moved left where it would pass the panel's right edge
  // (a narrow panel, a phone).
  menu.style.left = '';
  let panel = menu.closest('.rp') || document.documentElement, b = panel.getBoundingClientRect();
  let left = b.left + panel.clientLeft, right = left + panel.clientWidth;
  menu.style.setProperty('--room', (right - left - 8) + 'px');
  let r = menu.getBoundingClientRect();
  if (r.right > right - 4) menu.style.left = Math.min(0, Math.max(left + 4 - r.left, right - 4 - r.right)) + 'px';
  let first = menu.querySelector('.b:not(:disabled)');
  if (first) first.focus();
}
// An item chosen with the mouse that starts a run gives the keys to the
// program, as Run does (keySink, below); chosen with keys, the focus is on ▾.
function stepMenuDo(fn, e) {
  toggleStepMenu(false);
  let btn = document.getElementById('stepMoreBtn');
  if (btn) btn.focus();
  fn();
  if (e && e.detail > 0 && running) keySink.focus({ preventScroll: true });
}
// Closed when what is in it cannot be done: a Run or a Step over starts (by a
// key too), or the board is connected (app/render/core.js). The focus, if it
// was in it or on ▾ (the menu open or not), goes back to the ▾ (not to the
// page, from an item disabled under it), or, with the board connected, where ▾
// is off, to Simulate anyway.
function stepMenuClose286() {
  let menu = document.getElementById('stepMenu'), btn = document.getElementById('stepMoreBtn');
  if (!menu) return;
  let open = menu.classList.contains('open'), had = (open && menu.contains(document.activeElement)) || (btn && document.activeElement === btn);
  if (open) toggleStepMenu(false);
  if (!had) return;
  let to = btn && !btn.disabled ? btn : document.querySelector('#simLockBanner:not([hidden]) .b');
  if (to && to !== document.activeElement) to.focus();
}
(function() {
  let wrap = document.querySelector('.step-split'), menu = document.getElementById('stepMenu');
  if (!wrap || !menu) return;
  wrap.addEventListener('keydown', function(e) {
    if (!menu.classList.contains('open')) return;
    if (e.key === 'Escape') { e.stopPropagation(); toggleStepMenu(false); document.getElementById('stepMoreBtn').focus(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      let items = Array.from(menu.querySelectorAll('.b:not(:disabled)')), i = items.indexOf(document.activeElement), down = e.key === 'ArrowDown';
      if (i < 0) i = down ? -1 : 0;   // from ▾ or Step: the first item, or the last
      if (items.length) { e.preventDefault(); items[(i + (down ? 1 : items.length - 1)) % items.length].focus(); }
    }
  });
  // Escape also closes it when the focus is elsewhere, as for the ⋮ menu.
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && menu.classList.contains('open') && !wrap.contains(document.activeElement)) toggleStepMenu(false);
  });
  wrap.addEventListener('focusout', function(e) {
    if (menu.classList.contains('open') && e.relatedTarget && !wrap.contains(e.relatedTarget)) toggleStepMenu(false);
  });
  document.addEventListener('click', function(e) {
    if (menu.classList.contains('open') && !e.target.closest('.step-split')) toggleStepMenu(false);
  });
})();

// Assemble with loading
function assembleWithLoading() {
  let btn = document.getElementById('asmBtn');
  btn.classList.add('loading');
  btn.disabled = true;
  setTimeout(function() {
    compileIfC() || doAssemble();
    btn.classList.remove('loading');
    btn.disabled = false;
  }, 10);
}

// File path
// The open file's folder and name, as the Explorer shows them, in the tooltip of
// the file type at the right of the status bar and of the file's tab
// (renderTabs, app/files/core.js), which a narrow status bar does not hide. It
// had a line of its own under the tabs, which took an editor line. #breadcrumb
// stays in the page, hidden: the Markdown bar is placed after it (app/editor/mdview.js).
function filePath286(fileKey) {
  let label = fileLabel(fileKey), parts = [label];
  let df = dynamicFiles.find(f => f.name === fileKey);
  let ef = EXTRA_FILES.find(f => f.name === fileKey);
  // A file in a folder of My files: each folder (app/files/paths.js).
  if (df && !label.endsWith('/') && label.split('/').some(Boolean)) parts = label.split('/').filter(Boolean);
  if (df) parts.unshift(folderLabel(df));   // before an example of the same name (getFileContent, app/files/core.js)
  else if (typeof EX_META !== 'undefined' && EX_META[fileKey]) parts.unshift(EX_META[fileKey].category);
  else if (EX && EX[fileKey]) parts.unshift(fileKey.startsWith('PA') ? 'assignments' : fileKey.startsWith('HW:') ? 'hardware' : 'demos');
  else if (ef) parts.unshift('languages', ef.folder);
  let tip = parts.join(' \u203A ');
  if (typeof isVirtualKey === 'function' && isVirtualKey(fileKey)) tip += ', read-only';   // app/files/virtual.js
  return tip;
}
function updateBreadcrumb(fileKey) {
  let ft = document.getElementById('sbFileType');
  if (!ft) return;
  if (!fileKey) { ft.removeAttribute('data-tip'); return; }
  ft.dataset.tip = filePath286(fileKey);
}

// Status bar position
function updateStatusBarPos() {
  let sbPos = document.getElementById('sbPos');
  if (!sbPos) return;
  let pos = ed.selectionStart;
  let text = ed.value.substring(0, pos);
  let line = text.split('\n').length;
  let col = pos - text.lastIndexOf('\n');
  let text2 = 'Ln ' + line + ', Col ' + col, grew = text2.length !== sbPos.textContent.length;
  sbPos.textContent = text2;
  if (grew && typeof fitStatusBar === 'function') fitStatusBar();   // a longer Ln/Col leaves the message less room
}
function updateStatusBarFileType() {
  let el = document.getElementById('sbFileType');
  if (!el || !activeTabKey) return;
  let ext = fileBase(activeTabKey).includes('.') ? fileExt(activeTabKey).toUpperCase() : 'ASM';   // from the name, not its folder (app/files/paths.js)
  el.textContent = ext;
}

// Syntax highlighting + status bar
ed.addEventListener('input', () => { updLn(); updateHighlight(); updateStatusBarPos(); });
ed.addEventListener('scroll', () => syncScroll());   // by name: app/editor/features.js wraps it to move the execution bar too
// A size change (the window, the pane beside the code, a scrollbar coming or
// going) changes how far the editor scrolls; the columns follow at once.
if (typeof ResizeObserver === 'function') new ResizeObserver(() => syncScroll()).observe(ed);
// The wheel over the line numbers or the bytes column scrolls the editor. On
// their own those columns would scroll alone and part from the text.
document.querySelector('.ew').addEventListener('wheel', function(e) {
  if (e.ctrlKey || !e.deltaY || !e.target.closest || !e.target.closest('.ln, .bc')) return;   // Ctrl: a pinch zooms the page
  let step = e.deltaMode === 1 ? parseFloat(getComputedStyle(ed).lineHeight) || 20 : e.deltaMode === 2 ? ed.clientHeight : 1;
  ed.scrollTop += e.deltaY * step;
  e.preventDefault();
}, { passive: false });
ed.addEventListener('click', updateStatusBarPos);
ed.addEventListener('keyup', updateStatusBarPos);
// Tab indents, so the editor would keep the focus for ever: Escape and then Tab
// (or Shift+Tab) moves the focus on, as in other code editors on the web. Only
// an Escape that had nothing else to close: one that hid the completion or the
// find bar leaves Tab indenting. (This listener runs before theirs.)
let tabLeaves = false;
ed.addEventListener('blur', function() { tabLeaves = false; });
ed.addEventListener('mousedown', function() { tabLeaves = false; });
ed.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    let ghost = typeof _ghostText === 'string' && _ghostText, bar = document.querySelector('.search-bar');
    tabLeaves = !ghost && !(bar && !bar.hidden);
  }
  else if (e.key === 'Tab' && tabLeaves && !e.ctrlKey && !e.metaKey && !e.altKey) { tabLeaves = false; return; }
  else if (e.key !== 'Shift') tabLeaves = false;
  if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    let sel = this.selectionStart !== this.selectionEnd;   // a selection is indented, never completed
    if (!e.shiftKey && !sel && window._acceptGhost && window._acceptGhost()) { updLn(); updateHighlight(); editorChanged(); return; }
    if (!this.readOnly) tabKey(this, e.shiftKey);
  }
  else if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey && !this.readOnly && backspaceToStop(this)) e.preventDefault();
  // A new line starts at the indentation of the line above; after a label at the
  // start of an .asm line it starts at the code column (8 spaces), and the blanks
  // that followed the label go. Shift+Enter starts at the left edge. The input
  // event gives undo, the dot and the colours. keyCode 229 is the Enter that
  // confirms a word typed with an input method (Safari leaves isComposing off).
  else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && e.keyCode !== 229 && !this.readOnly) {
    let s = this.selectionStart, v = this.value, rest = v.slice(this.selectionEnd);
    let line = v.slice(v.lastIndexOf('\n', s - 1) + 1, s);
    let indent = line.match(/^[ \t]*/)[0];
    if (!indent && currentFileType() === 'asm' && !/\.txt$/i.test(activeTabKey || '') && /^\w+\s*:/.test(line)) { indent = '        '; rest = rest.replace(/^[ \t]+/, ''); }
    e.preventDefault();
    this.value = v.slice(0, s) + '\n' + indent + rest;
    this.selectionStart = this.selectionEnd = s + 1 + indent.length;
    keepCaretInView(this, v.slice(0, s).split('\n').length + 1);
    this.dispatchEvent(new Event('input'));
  }
  // Ctrl+Enter is handled once, by the shortcut listener on document (below).
});

// Tab stops
// Tab stops every tab-size columns (8, the code column of the examples): the
// editor's CSS tab-size, read with the character width (measureCharWidth,
// app/editor/features.js), so a tab character and the Tab key reach the same
// column; 8 until it is read. Tab moves the text
// after the caret to the next stop; with a selection, even inside one line, it
// indents each line it touches by one stop and never deletes it, and Shift+Tab takes them back to the previous stop. Backspace in the
// blanks at the start of a line goes back to the previous stop at once, as Tab
// came. Before, Tab always added 8 spaces (in place of a selection too) and
// Backspace took them away one by one. Each is one step of Ctrl+Z.
function tabStop() { return typeof _tabSize === 'number' && _tabSize > 0 ? _tabSize : 8; }
function lineStartAt(v, i) { return i > 0 ? v.lastIndexOf('\n', i - 1) + 1 : 0; }   // lastIndexOf(-1) would look at index 0
// The column a text reaches, with a tab character drawn to the next stop, as
// the editor draws it.
function visCol(t) { let T = tabStop(), c = 0; for (let ch of t) c = ch === '\t' ? c + T - c % T : c + 1; return c; }
// The column of the previous tab stop before column w.
function prevStop(w) { let T = tabStop(); return w % T ? w - w % T : Math.max(0, w - T); }
// Leading blanks taken back to the previous stop: the blanks that are left.
function outdentLead(lead) {
  let target = prevStop(visCol(lead));
  while (lead && visCol(lead) > target) lead = lead.slice(0, -1);
  return lead + ' '.repeat(target - visCol(lead));   // a tab taken away past the stop: spaces up to it
}
// One edit of the text: what was there before is one step of the history.
function editText(el, start, end, text, selStart, selEnd) {
  flushEditorHistory();
  let h = editorHistory[editorHistory.length - 1];
  if (h && h.val === el.value) h.pos = el.selectionStart;   // undo puts the caret back where it was
  let top = el.scrollTop, left = el.scrollLeft;
  el.value = el.value.slice(0, start) + text + el.value.slice(end);
  el.setSelectionRange(selStart, selEnd);
  el.scrollTop = top;
  caretInViewAcross(el, left);
  el.dispatchEvent(new Event('input'));
  flushEditorHistory();
}
// Setting the text does not scroll to the caret as typing does: across, the
// caret (selectionEnd) is brought into view, as with the browser's own keys.
// left is where the text was scrolled before.
function caretInViewAcross(el, left) {
  let v = el.value, end = el.selectionEnd, cw = typeof _charWidth === 'number' && _charWidth ? _charWidth : 8;
  let pad = typeof _padLeft === 'number' ? _padLeft : 10;
  let x = pad + visCol(v.slice(lineStartAt(v, end), end)) * cw;   // the caret, from the textarea's left edge
  el.scrollLeft = x < left + pad ? Math.max(0, x - pad - 4 * cw)
    : x > left + el.clientWidth - 2 * cw ? x - el.clientWidth + 4 * cw : left;
}
function tabKey(el, back) {
  let v = el.value, a = el.selectionStart, b = el.selectionEnd;
  if (!back && a === b) {
    let T = tabStop(), col = visCol(v.slice(lineStartAt(v, a), a)), n = T - col % T;
    editText(el, a, b, ' '.repeat(n), a + n, a + n);
    return;
  }
  // The lines the selection (or the caret) touches; a selection that ends at the
  // start of a line leaves that line out.
  let from = lineStartAt(v, a), last = b > a && v[b - 1] === '\n' ? b - 1 : b;
  let to = v.indexOf('\n', last); if (to < 0) to = v.length;
  let info = [], pos = from, total = 0;
  let out = v.slice(from, to).split('\n').map(ln => {
    let lead = ln.match(/^[ \t]*/)[0], nl;
    if (back) nl = (lead ? outdentLead(lead) : '') + ln.slice(lead.length);
    else nl = ln.length ? ' '.repeat(tabStop()) + ln : ln;
    // Outdenting keeps the start of the blanks (outdentLead) and takes away their end.
    let keep = back ? nl.length - ln.length + lead.length : lead.length;
    info.push({ start: pos, len: nl.length, lead: lead.length, keep: keep, leadStr: lead, keepStr: nl.slice(0, keep), d: nl.length - ln.length, shift: total });
    pos += ln.length + 1; total += nl.length - ln.length;
    return nl;
  }).join('\n');
  if (out === v.slice(from, to)) return;
  // Where a place in the old text is in the new one. A place in the blanks that
  // went away goes to where they end now; a selection from the start of a line
  // keeps its start there, so the new blanks are in it. An end that would come
  // to the start of its line goes to the end of it, or the next Tab would leave
  // that line out.
  function moved(p, isStart) {
    if (p > to) return p + total;
    let k = info.length - 1;
    while (k > 0 && p < info[k].start) k--;
    let L = info[k], col = p - L.start, ns = L.start + L.shift;
    if (!back) return ns + (isStart && col === 0 ? 0 : col + L.d);
    if (a === b && col <= L.lead) {
      // The caret alone in the blanks stays on a stop: where it is, if that is
      // a stop in the blanks that stay, else the stop before it.
      let v = visCol(L.leadStr.slice(0, col)), want = v % tabStop() === 0 && col <= L.keep ? v : prevStop(v), c = 0;
      while (c < L.keepStr.length && visCol(L.keepStr.slice(0, c + 1)) <= want) c++;
      return ns + c;
    }
    let c = col <= L.keep ? col : col <= L.lead ? L.keep : col + L.d;
    return ns + (!isStart && !c && col ? L.len : c);
  }
  let na = moved(a, true), nb = a === b ? na : Math.max(na, moved(b, false));
  editText(el, from, to, out, na, nb);
}
// Backspace in the blanks before the first character of a line: back to the
// previous tab stop. Anywhere else it deletes one character, as before.
function backspaceToStop(el) {
  let v = el.value, a = el.selectionStart;
  if (a !== el.selectionEnd || !a) return false;
  let ls = lineStartAt(v, a), before = v.slice(ls, a);
  if (!before || /[^ \t]/.test(before)) return false;
  let keep = outdentLead(before), n = before.length - keep.length;
  if (n < 2 || !before.startsWith(keep)) return false;   // one blank or one tab: the browser's own Backspace
  editText(el, a - n, a, '', a - n, a - n);
  return true;
}

// Setting a textarea's value does not scroll to the caret as typing does:
// bring the caret's line (1-based) into view, and the left edge, where the new
// line's text starts.
function keepCaretInView(el, lineNum) {
  let cs = getComputedStyle(el), lineH = parseFloat(cs.lineHeight) || 20, pad = parseFloat(cs.paddingTop) || 0;
  let top = (lineNum - 1) * lineH, bottom = top + lineH + 2 * pad;
  if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;
  else if (top < el.scrollTop) el.scrollTop = top;
  el.scrollLeft = 0;
}

function scrollToLine(lineNum) {
  let lineH = parseFloat(getComputedStyle(ed).lineHeight) || 20;
  let target = (lineNum - 1) * lineH;
  ed.scrollTop = Math.max(0, target - ed.clientHeight / 3);
  syncScroll();
}

function updLn() {
  bpFollowText();   // the breakpoints move with the lines first (below)
  bpSayAgain();     // and the status of a stop at one names its line as it is now
  let n = ed.value.split('\n').length, h = '';
  let curLine = -1;
  if (asmLines.length && !halt && (typeof nextLineShown !== 'function' || nextLineShown())) {   // app/editor/features.js
    for (let al of asmLines) { if (al.addr === IP) { curLine = lineNow(al.ln); break; } }   // where that line is now
  }
  // The loop IP is in (app/main/loops.js): a bar at the right of its line
  // numbers, so you see what Next iteration and To the loop's end will run.
  let loop = curLine > 0 && typeof loopAt286 === 'function' ? loopAt286(IP) : null, inLoop = loop ? loopLines286(loop) : null;
  let firstErr = -1;
  // The check while typing (app/editor/analysis.js) marks its own lines; null
  // means the errors of the last Assemble of this tab, moved with the lines
  // added or removed since (app/panels/bottom.js), and none in another tab.
  // asmErrLines below is only for a page without bottom.js.
  let marks = typeof liveMarks === 'function' ? liveMarks() : null;
  if (!marks && typeof problemsAsmMarks286 === 'function') marks = problemsAsmMarks286() || new Map();
  for (let i = 1; i <= n; i++) {
    let cl = 'ln-row';
    if (breakpoints.has(i)) cl += ' ln-bp';
    if (marks ? marks.has(i) : asmErrLines.has(i)) { cl += ' ln-err'; if (firstErr < 0) firstErr = i; }
    if (i === curLine) cl += ' ln-cur';
    if (inLoop && inLoop.has(i)) cl += ' ln-loop';
    h += `<span class="${cl}" data-line="${i}">${i}</span>`;
  }
  lns.innerHTML = h;
  syncScroll();
  if (typeof liveBadge === 'function') liveBadge();
  return firstErr;
}

// Theme toggle
// Storage can throw when site data is blocked; the theme then just is not remembered.
let currentTheme = 'dark';
try { currentTheme = localStorage.getItem('workbench86_theme') || 'dark'; } catch (_) {}
function applyTheme(t) {
  currentTheme = t;
  if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
  else document.documentElement.removeAttribute('data-theme');
  let btn = document.getElementById('themeBtn');   // the ⋮ menu's theme item
  if (btn) btn.textContent = 'Theme: ' + (t === 'light' ? 'Light' : 'Dark');
  try { localStorage.setItem('workbench86_theme', t); } catch (_) {}
}
function toggleTheme() { applyTheme(currentTheme === 'dark' ? 'light' : 'dark'); }

// Files: hide and show the Explorer (the button left of the title)
// The editor takes the room; Alt+1 shows the files again. Remembered.
const EXPLORER_KEY = 'workbench86_explorer';
function setExplorerHidden(h) {
  let mn = document.querySelector('.mn'), btn = document.getElementById('filesBtn'), lp = document.querySelector('.lp');
  if (!mn) return;
  mn.classList.toggle('lp-hidden', !!h);
  if (btn) { btn.classList.toggle('on', !!h); btn.setAttribute('aria-label', h ? 'Show the files' : 'Hide the files'); }
  if (h && lp && lp.contains(document.activeElement)) ed.focus();
  try { if (h) localStorage.setItem(EXPLORER_KEY, 'hidden'); else localStorage.removeItem(EXPLORER_KEY); } catch (_) {}
}
function toggleExplorer() { setExplorerHidden(!document.querySelector('.mn').classList.contains('lp-hidden')); }
try { if (localStorage.getItem(EXPLORER_KEY) === 'hidden') setExplorerHidden(true); } catch (_) {}

// Debug panel: hide and show it (the button at the right end of the header)
// The editor takes the room; Alt+3 or the button shows the panel again, and so
// do Step, Run, Back and Fwd (from the palette, while their buttons are hidden).
// Remembered.
const DEBUG_KEY = 'workbench86_debug_panel';
function setDebugHidden(h) {
  let mn = document.querySelector('.mn'), btn = document.getElementById('debugBtn'), rp = document.getElementById('rp');
  if (!mn) return;
  let was = mn.classList.contains('rp-hidden');
  mn.classList.toggle('rp-hidden', !!h);
  if (btn) { btn.classList.toggle('on', !!h); btn.setAttribute('aria-label', h ? 'Show the debug panel' : 'Hide the debug panel'); }
  if (h && rp && rp.contains(document.activeElement)) ed.focus();   // F8 and the keys keep working
  try { if (h) localStorage.setItem(DEBUG_KEY, 'hidden'); else localStorage.removeItem(DEBUG_KEY); } catch (_) {}
  // Shown again: drawn once more, so Trace and the I/O Log are at their end
  // (a hidden box cannot scroll).
  if (!h && was && typeof renderAll === 'function') renderAll();
}
function toggleDebugPanel() { setDebugHidden(!document.querySelector('.mn').classList.contains('rp-hidden')); }
try { if (localStorage.getItem(DEBUG_KEY) === 'hidden') setDebugHidden(true); } catch (_) {}
// app/main/sim.js defines these nine; app/editor/features.js wraps them again later.
function showingDebug(fn) {
  return function() {
    if (document.querySelector('.mn.rp-hidden')) setDebugHidden(false);
    return fn.apply(this, arguments);
  };
}
doStep = showingDebug(doStep);
doToggleRun = showingDebug(doToggleRun);
doStepBack = showingDebug(doStepBack);
doStepForward = showingDebug(doStepForward);
doStepOver = showingDebug(doStepOver);
doStepOut = showingDebug(doStepOut);
doNextIteration = showingDebug(doNextIteration);
doLoopEnd = showingDebug(doLoopEnd);
doBackOut = showingDebug(doBackOut);
// The run bar and the lock banner stay at the top of the panel (styles/panels.css):
// their height, for scroll-padding, and the shadow once the cards have scrolled.
// On a phone (640 px and less) the column .mn scrolls instead of the panel: it
// gets the height too, and its scroll sets the shadow once the cards pass under.
(function() {
  let rp = document.getElementById('rp'), top = document.getElementById('rpTop'), mn = rp && rp.closest('.mn');
  if (!rp || !top) return;
  // Alignment: in a short window the header, then this block, stop staying in sight
  // (wb-short-hd, wb-short-bar; styles/panels.css): once the two, or this block alone,
  // would take more than half of it. Checked at the next frame, not in the observer.
  // The page gets the height too, for scroll-padding.
  let root = document.documentElement, hd = document.querySelector('.hd'), frame = 0;
  let fit = () => {
    frame = 0;
    let th = top.getBoundingClientRect().height, half = root.clientHeight / 2;
    root.classList.toggle('wb-short-hd', (hd ? hd.getBoundingClientRect().height : 0) + th > half);
    root.classList.toggle('wb-short-bar', th > half);
  };
  let setH = () => {
    let h = Math.ceil(top.getBoundingClientRect().height) + 'px';
    rp.style.setProperty('--rp-top-h', h);
    if (mn) mn.style.setProperty('--rp-top-h', h);
    root.style.setProperty('--rp-top-h', h);
    if (!frame) frame = requestAnimationFrame(fit);
  };
  if (typeof ResizeObserver === 'function') { let ro = new ResizeObserver(setH); ro.observe(top); if (hd) ro.observe(hd); }
  addEventListener('resize', setH);
  setH(); fit();
  // The shadow once the cards pass under the block: also where the page scrolls (wb-short-hd)
  let shadow = () => rp.classList.toggle('rp-scrolled', !root.classList.contains('wb-short-bar') && (rp.scrollTop > 0 ||
    (!!mn && rp.getBoundingClientRect().top < Math.max(0, mn.getBoundingClientRect().top) - 0.5)));
  rp.addEventListener('scroll', shadow, { passive: true });
  if (mn) mn.addEventListener('scroll', shadow, { passive: true });
  addEventListener('scroll', shadow, { passive: true });
})();

// Export / import
let importSpan = null;   // the last Import: {min, max, start, from, gen, bytes}, for Export while no Assemble came after it (gen)
function importedNow() { return !asmLines.length && !!importSpan && importSpan.gen === runGen286; }
function importedProgram() { return importedNow() ? importSpan : null; }   // for Reset with no file open (resetLoaded, app/main/sim.js)
// The Export / Import tab of Settings (app/panels/settings.js).
function openExport() { if (typeof openSettings286 === 'function') openSettings286('export'); }
function hexMsg(t) { let m = document.getElementById('hexMsg'); if (m) { m.textContent = t; m.hidden = !t; } }
function closeExport() { if (typeof closeSettings286 === 'function') closeSettings286(); }
// Export: the program's bytes in segment 0080 as memory holds them, its code
// and its data, from its lowest address to its highest (after an Import, those
// of the imported bytes), in rows of 8 from a multiple of 8. A row of zeros is
// left out, but not the row the program starts in, and the line "; start 0300"
// says where it starts; Import reads it back. A program of data alone is a
// program too. No row passes FFFF: the assembler refuses a line that runs
// past it (core/assembler/parser.js), and Import a row or record that does.
function genExportHex() {
  let el = document.getElementById('expOut'), head = document.getElementById('expHead');
  if (!el) return;
  let imported = importedNow();
  if (head) head.textContent = imported ? 'Hex dump of the imported program:' : 'Hex dump of the assembled program, code and data:';
  let lo = imported ? importSpan.min : 0xFFFF, hi = imported ? importSpan.max : -1;
  if (!imported) for (let a of asmOutput) {
    let n = a.bytes ? a.bytes.length : a.words ? a.words.length * 2 : 0;
    if (n) { lo = Math.min(lo, a.addr); hi = Math.max(hi, a.addr + n - 1); }
  }
  if (hi < lo) { el.textContent = 'No program assembled.'; return; }
  let start = imported ? importSpan.start : progOrg;
  let out = '; workbench86 dump, segment 0080\n; zero rows left out (start kept)\n; start ' + hex16(start) + '\n';   // short lines: the box shows 35 characters at 375 px
  for (let row = lo & ~7; row <= hi; row += 8) {
    let hasData = row === (start & ~7);
    for (let c = 0; c < 8; c++) if (rb(pa(0x80, row + c)) !== 0) hasData = true;
    if (!hasData) continue;
    out += hex16(row) + ': ';
    for (let c = 0; c < 8; c++) out += hex8(rb(pa(0x80, row + c))) + ' ';
    out += '\n';
  }
  el.textContent = out;
}
function exportText() { return document.getElementById('expOut')?.textContent || ''; }
function copyExport() {
  navigator.clipboard.writeText(exportText()).then(() => sLog('Copied to clipboard.', 0)).catch(() => sLog('Copy failed.', 1));
}
function dlExport() {
  saveBlob(new Blob([exportText()], {type: 'text/plain'}), 'workbench86_program.hex');
}
// The bytes of an Import: {bytes: [[offset, byte]], lo, hi, start, first} in
// segment 0080, or {error}, and then nothing is loaded. Intel HEX when the
// first line with anything on it is a record (a colon and five bytes or more
// in hex digits); otherwise the form Export writes, which skips a line that
// starts with a colon (":notes"), as it did before Intel HEX. A text with no
// row whose first line starts with a colon was meant as Intel HEX: its reader
// names the line that is not a record (a space or a comment in it, a digit
// short). An invisible character (a zero-width space, a joiner, a direction
// mark, a BOM), which text copied from a PDF, a page or a chat can carry, is
// read as a space, not "not a byte".
function hexImportBytes(text) {
  let lines = String(text).replace(/[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g, ' ').split(/\r\n?|\n/), first = lines.find(l => l.trim() && !/^\s*(;|\/\/)/.test(l)) || '';
  if (/^:(?:[0-9a-fA-F]{2}){5,}$/.test(first.trim())) return ihexImportBytes(lines);
  let r = dumpImportBytes(lines);
  return r.none && /^\s*:/.test(first) ? ihexImportBytes(lines) : r;
}
// What both forms give importBytes: the bytes, their lowest and highest
// offsets, the start the text gives (or null), and the offset of the first
// byte of the lowest row or record.
function importFound(bytes, start, first) {
  let lo = 0xFFFF, hi = 0;
  for (let [a] of bytes) { if (a < lo) lo = a; if (a > hi) hi = a; }
  return { bytes, lo, hi, start, first };
}
// Export's form: rows such as "0100: B8 34 12" (an offset of up to four hex
// digits in segment 0080, a colon and bytes of two hex digits), and the line
// "; start 0300" that Export writes; a row and the start line may have a
// comment after them. Refused with the line, so that a program never runs
// without part of itself or from another start:
// - a row with anything else among its bytes;
// - bytes after an address of another form (10000, 0100H, 0x100, 0080:0100,
//   O100, 01 00) or after no address (": B8 34");
// - an address with no colon after it ("0100 B8 34 12", "0100; B8 34 12"),
//   or with another mark in its place ("0100. B8 34 12": on a Turkish Q
//   keyboard the colon is Shift and the full stop; also a full-width
//   colon, from a Chinese or Japanese keyboard; a full-width stop or comma,
//   a dash or two hyphens), and bytes alone ("B8 34 12");
// - a row with no colon and one more slip: a one-digit address before two
//   bytes or more ("8 B8 34 12"), O, l or I typed in an address that has a
//   digit ("O100 B8 34 12") or in a byte, when the words after the address
//   are of two characters and most of them bytes ("0100 B8 34 O2");
// - a row that runs past FFFF;
// - a start line of another form. A comment line that begins with start
//   (also starts, starting), after ; or //, is a start line when what comes
//   next, after marks (: = # $ ( [ < " ' . _ @ > - -> => and the arrows, a
//   dash or minus sign, the full-width form of any) or the words "at",
//   "from", "address", "addr", "offset", "cs", "ip" or "is" (so CS:IP too),
//   reads as an address: hex digits, at least one of them a digit, also with
//   O, l or I typed for 0 or 1, full-width digits, 0x before or h after.
//   Then it must be Export's form, or it is refused ("; start 0300H",
//   "; start: 0300", ";start0300", "; start O300", "; start at 0300",
//   "; start IP=0300"). Another word ("; start of the table", "; start: add
//   the two numbers", "; start 2nd loop", "; startup"), or a count of one or
//   two digits followed by words ("; start 2 loops"), leaves it a comment.
//   Letters alone are a word too ("; start add"), unless they are four hex
//   letters, as Export writes a start such as FADE.
// Another line, such as prose, is skipped, and a text with no row changes
// nothing.
function dumpImportBytes(lines) {
  let bytes = [], start = null, first = null, cut = (t, n) => t.length > (n || 12) ? t.slice(0, n || 12) + '\u2026' : t;   // an escape: the tests' osascript reads a file as Mac Roman
  let isByte = t => /^[0-9a-fA-F]{2}$/.test(t), isAddr = t => /^[0-9a-fA-F]{1,4}$/.test(t);
  for (let n = 0; n < lines.length; n++) {
    let at = 'Line ' + (n + 1) + ': ', line = lines[n];
    // Not a regex: /;.*$/ took a second on a line of many ;
    let c = line.indexOf(';'), sl = line.indexOf('//');
    if (sl >= 0 && (c < 0 || sl < c)) c = sl;
    let s = (c >= 0 ? line.slice(0, c) : line).trim(), note = c >= 0 ? line.slice(c).replace(/^(;|\/\/)/, '').trim() : '';
    let st = c >= 0 && !s && /^(;|\/\/)\s*start(s|ing)?(.*)$/i.exec(line.slice(c));
    if (st) {
      let v = /^\s+([0-9a-fA-F]{1,4})\s*(;|\/\/|$)/.exec(!st[2] ? st[3] : '');   // Export's form
      // Letters alone are a word ("; start add" is not 0ADD), unless they are
      // four hex letters, as Export writes a start such as FADE.
      if (v && !/[0-9]/.test(v[1]) && v[1].length < 4) v = null;
      if (v) {
        v = parseInt(v[1], 16);
        if (start !== null && v !== start) return { error: at + 'a second start, ' + hex16(v) + ', after ' + hex16(start) + '.' };
        start = v;
        continue;
      }
      // The next word, after a mark or a word that leads to the address
      // (full-width forms read as ASCII, a dash or minus sign as -, an arrow as ->)
      let w = st[3].replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u2192\u21D2]/g, '->')
        .replace(/^[\s:=#$(.\[<"'_@>-]+/, '').replace(/^((at|from|address|addr|offset|cs|ip|is)(?![a-z])[\s:=#$(.\[<"'_@>-]*)+/i, '').split(/\s+/);
      let t = w[0].replace(/[).,:\]>"']+$/, '');
      // An address in another form: hex digits, also with O, l or I typed for 0 or 1, at least one digit
      if (/^(0[xX])?[0-9a-fA-FoOlI:]*[0-9][0-9a-fA-FoOlI:]*[hH]?$/.test(t) && !(/^[0-9]{1,2}$/.test(t) && /^[a-z]/i.test(w[1] || '')))
        return { error: at + cut(line.trim(), 20) + ' is not a start line: a start line is ; start or // start and up to four hex digits (; start 0300). For a comment, do not begin it with start and a number.' };
      continue;
    }
    let ci = s.indexOf(':');
    if (ci < 0) {
      // An address, with no colon after it or another mark in its place,
      // and then what reads as bytes: hex words after one of 3 or 4 digits,
      // bytes after a shorter one, or bytes in a comment after it ("0100; B8").
      let w = s.split(/\s+/).filter(Boolean), cw = note.split(/\s+/).filter(Boolean);
      // An address may have O, l or I typed for 0 or 1 (O100), and a byte too
      // (34 O2), when it has a digit too: words such as Code, al or IF are
      // prose or assembly. With a digit in the address, a row also has a slip
      // when most of the words after it read as bytes (0100 B8 34 1Z).
      let isAddrish = t => isAddr(t) || /^[0-9a-fA-FoOlI]{1,4}$/.test(t) && /[0-9]/.test(t);
      let m = /^([0-9a-fA-FoOlI]{1,4})\s*(--|[.,=\uFF1A\uFF0E\uFF0C\u2010-\u2015\u2212-])\s*(.*)$/.exec(s);
      if (m && !isAddrish(m[1])) m = null;
      let a = m ? m[1] : w.length && isAddrish(w[0]) ? w[0] : '';
      let more = m ? m[3].split(/\s+/).filter(Boolean) : w.slice(1);
      if (a) {
        let slip = t => isByte(t) || /^[0-9a-fA-FoOlI]{2}$/.test(t) && /[0-9]/.test(t);
        let most = /[0-9]/.test(a) && more.length >= 2 && more.every(t => /^[0-9A-Za-z]{2}$/.test(t)) && more.filter(slip).length * 2 > more.length;
        let bytes = more.length ? more.every(a.length > 2 ? t => /^[0-9a-fA-F]+$/.test(t) : isByte) || most : cw.length && cw.every(isByte);
        if (!isAddr(a) && bytes)
          return { error: at + cut(a) + ' is not an address: a row starts with up to four hex digits (0100: B8 34 12).' };
        // One or two characters: a slip only with a digit, and a one-digit
        // address only before two words or more (a table of 7-segment codes
        // such as "0 3F" is not a row).
        if ((a.length > 2 || m || /[0-9]/.test(a) && (a.length === 1 ? more.length >= 2 : !more.every(isByte))) && bytes)
          return { error: at + cut(a + (m ? m[2] : '')) + ' has no colon after it: a row has one after its address (0100: B8 34 12).' };
        if (!m && w.every(isByte)) return { error: at + cut(s, 20) + ' is not a row: a row starts with its address and a colon (0100: B8 34 12).' };
      }
      continue;
    }
    let a = s.slice(0, ci).trim(), toks = s.slice(ci + 1).trim().split(/\s+/).filter(Boolean);
    if (!isAddr(a)) {
      if (/^(0x)?[0-9a-fA-F]+h?$/i.test(a) || (toks.length && toks.every(isByte)))
        return { error: at + (a ? cut(a) + ' is not an address: a row starts with up to four hex digits (0100: B8 34 12).' : 'a row starts with its address, before the colon (0100: B8 34 12).') };
      continue;
    }
    if (toks.length && /^[0-9a-fA-F]{1,4}:/.test(toks[0])) return { error: at + cut(a + ':' + toks[0].split(':')[0]) + ' is not an address: a row starts with up to four hex digits (0100: B8 34 12).' };
    let bad = toks.find(t => !/^[0-9a-fA-F]{2}$/.test(t));
    if (bad !== undefined) return { error: at + cut(bad) + ' is not a byte: a row holds bytes of two hex digits (0100: B8 34 12).' };
    let base = parseInt(a, 16);
    if (base + toks.length > 0x10000) return { error: at + 'the row runs past FFFF, the end of segment 0080.' };
    toks.forEach((t, i) => bytes.push([base + i, parseInt(t, 16)]));
    if (toks.length && (first === null || base < first)) first = base;
  }
  return bytes.length ? importFound(bytes, start, first) : { error: 'No bytes found. Use the form Export writes (0100: B8 34 12) or Intel HEX records.', none: true };
}
// Intel HEX: every line with anything on it a record, :LLAAAATT, LL bytes of
// data and a checksum, up to the end record (01), which may be left out and has
// no data; a comment line (; or //) is skipped, as it is when the text is told
// apart from Export's form. How an address is read:
// - In a file with no extended address record (02 or 04) other than 0, it is
//   an offset in segment 0080, as the board's upload path writes it
//   (app/serial/upload.js), and a record may not run past FFFF.
// - In a file with one, every address is a place in memory, as the Intel HEX
//   specification reads it, and must fall in segment 0080 (00800 to 107FF).
//   Under a 02, or before any, a record's offset wraps in its 64 KB; under a
//   04 it does not, and a 02 or 04 of 0 does not make the records after it
//   offsets again.
// A start address (03 CS:IP, 05 linear) is read the same way; in a file of
// offsets, one with a segment or upper half of 0 is an offset in 0080. Two
// start addresses that differ are refused. The first pass reads the records up
// to the end record or the first wrong one, and finds which kind of file it is.
function ihexImportBytes(lines) {
  let recs = [], phys = false;
  for (let n = 0; n < lines.length; n++) {
    let s = lines[n].trim(), at = 'Line ' + (n + 1) + ': ';
    if (!s || /^(;|\/\/)/.test(s)) continue;
    let b = [], err = '';
    if (!/^:(?:[0-9a-fA-F]{2}){5,}$/.test(s)) err = 'not an Intel HEX record (a colon, then two hex digits a byte).';
    else {
      for (let i = 1; i < s.length; i += 2) b.push(parseInt(s.substr(i, 2), 16));
      let len = b[0], type = b[3];
      if (b.length !== len + 5) err = 'the record says ' + len + (len === 1 ? ' byte' : ' bytes') + ' of data and has ' + (b.length - 5) + '.';
      else if (b.reduce((x, y) => x + y, 0) & 0xFF) err = 'the checksum is wrong.';
      else if (type > 0x05) err = 'record type ' + hex8(type) + ' is not one of Intel HEX.';
      else if (type === 0x01 && len) err = 'an end record (01) has no data.';
      else if ((type === 0x02 || type === 0x04) && len !== 2) err = 'an extended address record has 2 bytes of data.';
      else if ((type === 0x03 || type === 0x05) && len !== 4) err = 'a start address record has 4 bytes of data.';
    }
    if (err) { recs.push({ error: at + err }); break; }
    if (b[3] === 0x01) break;
    if ((b[3] === 0x02 || b[3] === 0x04) && (b[4] || b[5])) phys = true;
    recs.push({ at, b });
  }
  let bytes = [], start = null, first = null, base = 0, linear = false;
  let place = p => { let off = p - 0x800; return off >= 0 && off <= 0xFFFF ? off : -1; };
  let outside = (at, start, p) => ({ error: at + (start ? 'the start address ' : 'address ') + p.toString(16).toUpperCase().padStart(5, '0') +
    ' is outside segment 0080 (00800 to 107FF)' + (start ? '.' : ', where Import loads.') +
    (phys ? ' In a file with an extended address other than 0, every address is a place in memory.' : '') });
  for (let r of recs) {
    if (r.error) return { error: r.error };
    let b = r.b, at = r.at, len = b[0], addr = (b[1] << 8) | b[2], type = b[3];
    if (type === 0x02 || type === 0x04) {
      let v = (b[4] << 8) | b[5];
      base = type === 0x02 ? v * 16 : v * 0x10000;
      linear = type === 0x04;
      continue;
    }
    if (type === 0x03 || type === 0x05) {
      let hiw = (b[4] << 8) | b[5], low = (b[6] << 8) | b[7];
      let p = type === 0x03 ? hiw * 16 + low : hiw * 0x10000 + low;
      let off = phys || hiw ? place(p) : low;
      if (off < 0) return outside(at, true, p);
      if (start !== null && off !== start) return { error: at + 'a second start address, ' + hex16(off) + ', after ' + hex16(start) + '.' };
      start = off;
      continue;
    }
    if (!phys && addr + len > 0x10000) return { error: at + 'the record runs past FFFF, the end of segment 0080.' };
    for (let i = 0; i < len; i++) {
      let off = addr + i;
      if (phys) {
        let p = base + (linear ? addr + i : (addr + i) & 0xFFFF);   // a segment's offset wraps in its 64 KB
        off = place(p);
        if (off < 0) return outside(at, false, p);
      }
      bytes.push([off, b[4 + i]]);
      if (!i && (first === null || off < first)) first = off;
    }
  }
  return bytes.length ? importFound(bytes, start, first) : { error: 'No bytes found: the Intel HEX records hold no data.' };
}
function loadHexImport() {
  let ta = document.getElementById('hexIn');
  let r = hexImportBytes(ta ? ta.value : '');
  if (r.error) { hexMsg(r.error); return; }   // in the dialog only: nothing changed outside it
  hexMsg('');
  importBytes(r, '');
}
// Loads them, as a new program. from: the file's name, for the message.
function importBytes(r, from) {
  let bytes = r.bytes, lo = r.lo, hi = r.hi;
  // A new program, as after Assemble (app/main/sim.js, core/assembler/parser.js):
  // no Run, wait or sound goes on, the ports, the board's devices and the cards
  // start as on a fresh page, and Back has nothing of the old one to go to.
  if (running) stopRun();
  waitUntil = 0;
  if (typeof stopPiezo === 'function') stopPiezo();
  window.piezoHushed = 0;
  stepPast = []; stepFuture = []; execTrace = [];
  ioPorts.fill(0); ioLog = []; patDisplay = '';
  motorDacVal = 0; piezoOn = false; diskPulses = 0; motorAngle = 0;
  diskPhase = 0; adcBusy = false; adcConvCount = 0;
  curInstr = '(none)'; curDesc = '(none)'; lastDiff = '(none)';
  // The old program's lines no longer belong to these bytes: no breakpoint,
  // highlighted line or label of its source applies (before, a breakpoint on
  // its line 4 stopped the imported code at the same address).
  asmLines = []; asmOutput = []; labels = {}; instrLines = new Set();
  mem.fill(0);
  // A place written twice (the same row or record twice) is one byte, the last.
  let seen = new Uint8Array(0x10000), count = 0;
  for (let [a, b] of bytes) { wb(pa(0x80, a), b); if (!seen[a]) { seen[a] = 1; count++; } }
  pLen = count;   // something to Step and Run, also on a page where nothing was assembled
  // Where it starts: the start the text gives (Export's "; start", an Intel HEX
  // start address), else 0100 when a byte came there, else the first byte of
  // the lowest row or record (PA01, ORG 0300H, started at 0100 before, in
  // empty memory).
  let ip = r.start != null ? r.start : seen[0x100] ? 0x100 : r.first != null ? r.first : lo;
  resetCpu286(ip);
  importSpan = { min: lo, max: hi, start: ip, from: from, gen: runGen286, bytes: bytes };   // runGen286: a later Assemble makes it the old one; bytes: for Reset with no file open (resetLoaded, app/main/sim.js)
  let what = count + (count === 1 ? ' byte' : ' bytes') + (from ? ' from ' + from : ''), them = count === 1 ? 'it' : 'them';
  // The start first: a phone shows some 20 characters of the status bar.
  sLog('Start ' + hex16(ip) + ': imported ' + what + '.', 0);
  // Reset is an Assemble too (app/main/sim.js): when the editor's text does not
  // assemble, the imported bytes stay, and so does this note.
  let rest = 'The editor\'s text and its breakpoints do not apply to ' + them + '. Assemble or Reset replaces ' + them + ' with the editor\'s program if that assembles.';
  importNote('Imported ' + what + ', starting at ' + hex16(ip) + '. ' + rest, rest);
  setSt('READY');
  closeExport();
  renderAll();
  // In view: on a phone the page may be scrolled down to Step and Run.
  let note = document.getElementById('importNote');
  if (note && note.scrollIntoView) note.scrollIntoView({ block: 'nearest' });
}
// The note above the editor while an imported program is in memory, whose
// source the editor does not show: what it is and where it starts, which the
// status bar cuts. A screen reader hears what it says: the status bar (#log)
// says the Import, and #importSay, a second live region that is not seen
// (index.html), says the rest (say), once; a 0100 start is in the status bar.
// Some seconds later #importSay is emptied again, so that a screen reader
// reading the page does not find the note's last sentences there a second
// time, after the note itself.
function importNote(t, say) {
  let note = document.getElementById('importNote'), msg = document.getElementById('importNoteMsg'), sr = document.getElementById('importSay');
  if (msg) msg.textContent = t;
  if (note) note.hidden = !t;
  if (!sr) return;
  clearTimeout(sr.sayAt); clearTimeout(sr.clearAt);
  sr.textContent = '';
  if (say) sr.sayAt = setTimeout(function () {   // the same text twice is read twice
    sr.textContent = say;
    sr.clearAt = setTimeout(function () { sr.textContent = ''; }, 5000);
  }, 30);
}
// The note's x: hides the note, empties what a screen reader would still read
// of it, and gives the focus back as the error banner's x does (errorBannerClose).
function importNoteClose() {
  importNote('', '');
  let back = typeof ed !== 'undefined' && activeTabKey && ed.getClientRects().length ? ed
    : document.querySelector('#mdBar:not([hidden]) button') || document.querySelector('#edWelcome:not([hidden]) .ew-action');
  if (back) back.focus();
}
// An Assemble over an imported program (the button, Reset, a click on an
// example, Upload and Run) says in the note that the imported one is gone, and
// what is in its place. A failed one changes nothing, the note neither. The
// next Assemble takes the note away.
const doAssembleImport = doAssemble;
doAssemble = function() {
  let was = importedNow() ? importSpan : null;
  let r = doAssembleImport.apply(this, arguments);
  let some = asmOutput.some(a => (a.bytes || a.words || []).length);
  let t = was ? 'The imported program' + (was.from ? ' (' + was.from + ')' : '') + ' is no longer in memory: ' +
    (some ? 'the editor\'s program is in its place.' : 'there was no program to assemble in its place, so memory is empty.') + ' Import it again to run it.' : '';
  if (r === true) importNote(t, t);   // the status bar says the Assemble, not this
  return r;
};
function loadHexFile(input) {
  let file = input.files[0];
  input.value = '';
  if (file) importFile(file, true);
}
// A file for Import, from its Browse button (inDialog) or from Open: a .bin
// as its bytes from 0080:0100, where a program at ORG 0100H starts; any other
// as text, Export's form or Intel HEX. A problem is told where the file was
// chosen, and nothing is loaded; so is a file the browser cannot read (no
// permission to read it, a drive taken out), which said nothing.
function importFile(file, inDialog) {
  let name = nameClean(file.name), fail = t => { let m = name + ': ' + t; if (inDialog) hexMsg(m); else sLog(m, 1); };
  let reader = new FileReader(), ta = document.getElementById('hexIn');
  reader.onerror = () => fail('the file could not be read.');
  // From Browse the box shows a text file chosen, also one refused, so its
  // wrong line can be seen. A .bin, or a file refused before it is read,
  // leaves the box as it was, so that text typed there is not lost.
  if (/\.bin$/i.test(name)) {
    if (file.size > 0x10000 - 0x100) { fail('larger than the 65,280 bytes from 0100 to the end of the segment.'); return; }
    reader.onload = function(e) {
      let a = new Uint8Array(e.target.result);
      if (!a.length) { fail('the file is empty.'); return; }
      if (inDialog) hexMsg('');
      importBytes({ bytes: Array.from(a, (b, i) => [0x100 + i, b]), lo: 0x100, hi: 0x100 + a.length - 1, start: null, first: 0x100 }, name);
    };
    reader.readAsArrayBuffer(file);
    return;
  }
  if (file.size > FD_MAX_SIZE) { fail('too large to import (over 1 MB).'); return; }
  reader.onload = function(e) {
    let text = String(e.target.result).replace(/\r\n?/g, '\n');
    if (inDialog && ta) ta.value = text;
    let r = hexImportBytes(text);
    if (r.error) { fail(r.error); return; }
    if (inDialog) hexMsg('');
    importBytes(r, name);
  };
  reader.readAsText(file);
}

// Open local file
// dir: a folder of My files ("Open file here…", app/files/dirs.js).
function openLocalFile(input, dir) {
  let file = input.files[0];
  if (!file) return;
  // A .hex or .bin file is a program's bytes: it goes to memory, as Import,
  // by its name as importFile reads it (before, ".bin" and an invisible mark
  // went to My files as text). Not into a folder of My files: "Open file
  // here…" does not offer them (app/files/dirs.js), and says so if one comes.
  if (/\.(hex|bin)$/i.test(nameClean(file.name))) {
    input.value = '';
    if (dir) { sLog(nameClean(file.name) + ' holds a program\'s bytes, which go to memory, not to a folder: load it with Open or with Import.', 1); return; }
    importFile(file, false);
    return;
  }
  // As from a zip or a folder: a larger file would hold the page up for seconds.
  if (file.size > FD_MAX_SIZE) { sLog(nameClean(file.name) + ' is too large to open here (over 1 MB).', 1); input.value = ''; return; }
  let reader = new FileReader();
  reader.onerror = () => sLog(nameClean(file.name) + ': the file could not be read.', 1);   // it said nothing
  reader.onload = function(e) {
    let content = String(e.target.result).replace(/\r\n?/g, '\n');
    let name = nameClean(file.name);
    if (dir) {
      let c = pathClean(pathJoin(dir, name));
      if (c.error) { sLog(name + ' cannot go in ' + dir + ': ' + c.error, 1); return; }
      name = c.path;
    }
    syncActiveTab();
    // The same name in another case is that file, as on Windows and macOS (app/files/dirs.js).
    // An example's title or a sample's name (Fibonacci, led_blink.asm) gets the next free
    // name, as a copy of one does (copyOnEdit, app/files/save.js): the example keeps it.
    // Opened again with the same text, it is that copy again (fibonacci-2.asm), as a file
    // of any other name opened twice is one file; with another text, a new copy.
    let same = dynamicFiles.find(f => f.name === name) || fileTwin(mineRoot(), name), asked = name;
    if (same) name = same.name;
    else if (fsSource(name) !== undefined) {
      let d = name.lastIndexOf('.'), base = d > 0 ? name.slice(0, d) : name, ext = d > 0 ? name.slice(d) : '';
      let again = dynamicFiles.find(f => f.content === content && f.name.startsWith(base + '-') && f.name.endsWith(ext) &&
        /^[1-9][0-9]*$/.test(f.name.slice(base.length + 1, f.name.length - ext.length)));
      name = again ? again.name : uniqueName(name, n => fsNameTaken(n) || nameClash(mineRoot(), n));
    }
    if (same && same.content !== content &&
        !confirm('Replace ' + name + ' in My files with the file from this computer?')) return;
    // A new text for that file, as an edit: its breakpoints follow the lines.
    if (same && typeof bpEdit === 'function') bpEdit(name, bpText(name), content);
    addDynamicFile(name, content, 'local');
    openFileInTab(name, content, null, true);
    sLog('Opened: ' + name + (name !== asked && !same ? ' (an example here is named ' + asked + ')' : ''), 0);
  };
  reader.readAsText(file);
  input.value = '';
}

// Undo / redo
// One history for the text in #ed. It is reset whenever a tab, example or file is
// loaded into the editor, so undo never brings back another tab's text.
let editorHistory = [], editorFuture = [], historyPaused = false;
let historyTimer = null;
function pushEditorHistory() {
  if (historyPaused) return;
  let val = ed.value, pos = ed.selectionStart;
  if (editorHistory.length && editorHistory[editorHistory.length - 1].val === val) return;
  editorHistory.push({ val, pos });
  if (editorHistory.length > 200) editorHistory.shift();
  editorFuture = [];
}
function resetEditorHistory() {
  clearTimeout(historyTimer);
  editorHistory = [{ val: ed.value, pos: 0 }];
  editorFuture = [];
}
// Record what is in the editor now (typing in the last 300 ms, Tab, Replace) first,
// so undo and redo start from the text on screen.
function flushEditorHistory() {
  clearTimeout(historyTimer);
  pushEditorHistory();
}
function editorUndo() {
  if (typeof clearGhost === 'function') clearGhost();   // the suggestion was for the text before
  flushEditorHistory();
  if (editorHistory.length < 2) return;
  editorFuture.push(editorHistory.pop());
  let state = editorHistory[editorHistory.length - 1];
  historyPaused = true;
  ed.value = state.val;
  ed.selectionStart = ed.selectionEnd = state.pos;
  historyPaused = false;
  updLn(); updateHighlight(); editorChanged();
}
function editorRedo() {
  if (typeof clearGhost === 'function') clearGhost();
  flushEditorHistory();
  if (!editorFuture.length) return;
  let state = editorFuture.pop();
  editorHistory.push(state);
  historyPaused = true;
  ed.value = state.val;
  ed.selectionStart = ed.selectionEnd = state.pos;
  historyPaused = false;
  updLn(); updateHighlight(); editorChanged();
}
// Capture history on input (debounced)
ed.addEventListener('input', function() {
  clearTimeout(historyTimer);
  historyTimer = setTimeout(pushEditorHistory, 300);
});
pushEditorHistory(); // initial state

// Keyboard shortcuts cheat sheet
function openShortcuts() {
  let existing = document.getElementById('shortcutsOv');
  if (existing) { existing.hidden = false; return; }
  let ov = document.createElement('div');
  ov.id = 'shortcutsOv';
  ov.className = 'exp-ov';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'Keyboard Shortcuts');
  let alt = /Mac/.test(navigator.platform) ? 'Option' : 'Alt';   // as the guide words them (app/guide/data.js)
  ov.innerHTML = `<div class="exp-pan" style="max-width:480px">
    <div class="exp-hd"><h3>Keyboard Shortcuts</h3><button class="b" onclick="closeShortcuts()">Close</button></div>
    <div class="exp-body">
      <table class="shortcuts-table">
        <tr><th colspan="2" class="shortcut-section">Editor</th></tr>
        <tr><td><kbd>Ctrl+Enter</kbd></td><td>Assemble and load, or Translate to ASM on a high level tab</td></tr>
        <tr><td><kbd>Ctrl+S</kbd></td><td>Download the open file (save it, if My files is a folder)</td></tr>
        <tr><td><kbd>Ctrl+Z</kbd></td><td>Undo</td></tr>
        <tr><td><kbd>Ctrl+Y</kbd>, <kbd>Ctrl+Shift+Z</kbd></td><td>Redo</td></tr>
        <tr><td><kbd>Ctrl+F</kbd></td><td>Find / Replace; in the find box <kbd>Enter</kbd>, <kbd>Shift+Enter</kbd>: next, previous match</td></tr>
        <tr><td><kbd>F8</kbd>, <kbd>Shift+F8</kbd></td><td>Next / previous error found while typing</td></tr>
        <tr><td><kbd>${/Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl'}+click</kbd></td><td>Go to where a name is defined; on INCLUDE PATCALLS.INC or a PATCALLS name, open PATCALLS.INC (built-in)</td></tr>
        <tr><td><kbd>Tab</kbd></td><td>Indent to the next stop / Accept ghost</td></tr>
        <tr><td><kbd>${alt}+\u2193</kbd>, <kbd>${alt}+\u2191</kbd></td><td>Next / previous word for the ghost, when more than one fits</td></tr>
        <tr><td><kbd>Shift+Tab</kbd></td><td>Outdent the line or the selected lines</td></tr>
        <tr><td><kbd>Backspace</kbd></td><td>In the blanks at the start of a line: back to the previous stop</td></tr>
        <tr><td><kbd>Esc</kbd>, <kbd>Tab</kbd></td><td>Leave the editor</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>New line at the indentation above (the code column after a label)</td></tr>
        <tr><td><kbd>Shift+Enter</kbd></td><td>New line at the left edge</td></tr>
        <tr><th colspan="2" class="shortcut-section">Navigation</th></tr>
        <tr><td><kbd>Ctrl+Shift+P</kbd></td><td>Command Palette</td></tr>
        <tr><td><kbd>F1</kbd></td><td>ISA Reference Guide</td></tr>
        <tr><td><kbd>?</kbd></td><td>Keyboard Shortcuts (while no program runs; then ? goes to it)</td></tr>
        <tr><td><kbd>Escape</kbd></td><td>Close dialog / panel; under the editor (Terminal, Problems): back to the editor, the panel stays</td></tr>
        <tr><th colspan="2" class="shortcut-section">Panels</th></tr>
        <tr><td><kbd>${alt}+1</kbd></td><td>Focus the Explorer (showing it if hidden)</td></tr>
        <tr><td><kbd>${alt}+2</kbd></td><td>Focus the editor</td></tr>
        <tr><td><kbd>${alt}+3</kbd></td><td>Focus the debug panel (showing it if hidden)</td></tr>
        <tr><td><kbd>↑ ↓</kbd></td><td>Navigate files / scroll panel / move along the rows of Problems</td></tr>
        <tr><td><kbd>Enter</kbd></td><td>Open selected file / go to the line of a Problems row</td></tr>
        <tr><td><kbd>← →</kbd></td><td>In the files: close or open a folder; on the tabs under the editor: Terminal, Problems</td></tr>
        <tr><td><kbd>F2</kbd> / <kbd>Del</kbd></td><td>Rename / delete a file in My files</td></tr>
        <tr><th colspan="2" class="shortcut-section">Debug</th></tr>
        <tr><td><kbd>Click line #</kbd>, <kbd>F9</kbd></td><td>Toggle a breakpoint (F9: on the caret's line)</td></tr>
        <tr><td><kbd>F11</kbd></td><td>Step: one instruction, or the interrupt that is due</td></tr>
        <tr><td><kbd>F10</kbd></td><td>Step over: a CALL or an interrupt until it returns</td></tr>
        <tr><td><kbd>Shift+F11</kbd></td><td>Step out: until the CALL or interrupt you are in returns</td></tr>
      </table>
    </div>
  </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', function(e) { if (e.target === ov) closeShortcuts(); });
  if (typeof dialogKeys === 'function') dialogKeys(ov, () => closeShortcuts());
}
function closeShortcuts() {
  let ov = document.getElementById('shortcutsOv');
  if (ov) ov.hidden = true;
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
  let guideOv = document.getElementById('guideOv');
  if (e.key === 'F1') {
    e.preventDefault();
    if (guideOv && guideOv.hidden) openGuide(); else closeGuide();
    return;
  }
  // F9 in the editor: a breakpoint on the caret's line, as in other debuggers.
  if (e.key === 'F9' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && document.activeElement === ed) {
    e.preventDefault();
    bpToggleHere();
    return;
  }
  // F10 Step over, F11 Step, Shift+F11 Step out, from anywhere on the page but
  // a dialog (Settings, the Guide, the shortcut list, the palette), whose
  // program it would step behind it. A Mac sends them with Fn; without it they
  // are its own keys (F11 shows the desktop) and never reach the page. Known by
  // their place on the keyboard too: Safari on a Mac can name a shifted
  // function key "\u0010" (app/files/tree.js). Shift+F10 stays the context
  // menu (app/files/tree.js). Their default (the menu bar, full screen) is not done.
  let fk = e.key === 'F10' || e.key === 'F11' ? e.key : e.code === 'F10' || e.code === 'F11' ? e.code : '';
  if (fk && !e.ctrlKey && !e.metaKey && !e.altKey && !(fk === 'F10' && e.shiftKey)) {
    e.preventDefault();
    if (document.querySelector('.exp-ov:not([hidden]), .guide-ov:not([hidden]), .cmd-palette, .ctx-menu, #overflowMenu.open')) return;   // behind a dialog or another menu
    stepMenuClose286();
    if (fk === 'F10') doStepOver(); else if (e.shiftKey) doStepOut(); else doStep();
    return;
  }
  // ? opens the shortcut list while no program runs; while one runs, it is the program's,
  // as every printable ASCII key is (keyQueueCode, core/io/state.js).
  if (e.key === '?' && !running && !e.ctrlKey && !e.metaKey && document.activeElement !== ed && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault();
    openShortcuts();
    return;
  }
  // Escape in a dialog, and its other keys: app/ui/dialog-keys.js.
  // Undo/redo only for the code editor; other inputs keep the browser's own undo.
  if ((e.ctrlKey || e.metaKey) && document.activeElement === ed) {
    let k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); editorUndo(); return; }
    if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); editorRedo(); return; }
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); assembleWithLoading(); }
});

// Breakpoint support
// Each file has its own breakpoints, by its key (its path in My files, an
// example's title), and they are kept in localStorage, so a reload brings them
// back. Before, one set of line numbers stood beside every tab and a reload lost
// it. breakpoints (core/cpu/core.js) is the active tab's set, which the line
// numbers show; a Run stops at those of the file that was assembled
// (bpProgram here, bpStop in app/main/sim.js). The files' hooks: a rename or a
// move takes them along (bpRekey, from fileKeyFollow in app/files/dirs.js), a
// copy starts with the original's (bpCopy: save.js; bpDuplicate: tree.js), a
// file made under a name no file has starts with none (bpFresh: core.js,
// zip.js), and deleting the file drops them (bpDrop, from fileKeyForget in dirs.js). Letting a bound
// folder go keeps them stored (bpLetGo, folder.js); a folder's file read for the
// first time takes them only for the text they were set on (bpFolderFile,
// folder-io.js). They follow the text, as the rows of Problems do (linesFollow,
// app/editor/analysis.js): a line added above one moves it down, and the lines
// of the assembled program move by the same steps (bpAsm), which a Run and the
// line of IP read. Kept: up to 100 lines in each of the 50
// files changed last. A change writes that file's lines alone, over what the
// storage holds then, with a fingerprint of the text they are for, and another
// workbench86 tab takes them at once (the storage event): two tabs show one
// file's breakpoints, as they show its text, and the change made last wins. A
// tab that has not got the changed text yet takes the lines with it (bpWait);
// one whose text is ahead (typing not saved yet) moves them to it (bpPast).
// Nothing is written before a breakpoint is set.
const BP_KEY = 'workbench86_breakpoints', BP_FILES = 50, BP_LINES = 100;
const bpFiles = new Map();   // file key -> Set of line numbers, from 1
const bpFps = new Map();     // file key -> the fingerprint of the text its lines are for
const bpWait = new Map();    // file key -> [lines, fingerprint] another tab stored for a text this tab does not have yet
const bpOut = new Set();     // open here, deleted in another tab: kept, and stored again with the file's next change here
const bpUnsaved = new Set(); // not written: the storage failed (stored with the next write that works)
const bpHeld = new Map();    // the lines of a saved file whose name a new file took before the saved files came back (bpRestored)
let bpWarned = false, bpFollowing = false;
const bpCleared = new Set();   // files whose last breakpoint was just taken away (bpWrite)
// The texts the file in front had lately, the newest last (bpFollowText,
// bpTextFrom): lines another tab stored for one of them, when that tab has not
// got this tab's typing yet, are moved from it to the text here (bpTake), and
// stored so. Before, they waited for a text that was not coming, and the next
// keystroke here dropped them.
const BP_PAST = 32;
let bpPast = { key: null, texts: [] };   // texts: [{ text, fp }], fp worked out when asked
function bpPastAdd(key, text) {
  if (bpPast.key !== key) bpPast = { key, texts: [] };
  let t = bpPast.texts;
  if (t.length && t[t.length - 1].text === text) return;
  t.push({ text, fp: null });
  if (t.length > BP_PAST) t.shift();
}
// Lines stored for one of those texts, moved to the text here by the steps this
// tab took since, as its program map took them (bpAsm); null when it is none of
// them. Before, they were moved in one diff, which after a move could keep
// other lines than the map did.
function bpPastFollow(key, fp, lines, here) {
  if (bpPast.key !== key) return null;
  let t = bpPast.texts, k = t.length - 1;
  for (; k >= 0; k--) {
    if (t[k].fp === null) t[k].fp = bpFp(t[k].text);
    if (t[k].fp === fp) break;
  }
  if (k < 0) return null;
  for (let i = k + 1; i < t.length; i++) lines = linesFollow(t[i - 1].text, t[i].text, lines);
  return t[t.length - 1].text === here ? lines : linesFollow(t[t.length - 1].text, here, lines);
}
// A short fingerprint of a text: its length and a 32-bit FNV-1a hash.
function bpFp(t) {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return t.length.toString(36) + '.' + (h >>> 0).toString(36);
}
// An example's or a built-in sample's own text; null for a file of My files.
function bpOwnText(key) {
  if (dynamicFiles.some(f => f.name === key)) return null;
  if (typeof EX !== 'undefined' && typeof EX[key] === 'string') return EX[key];
  let ef = typeof EXTRA_FILES !== 'undefined' ? EXTRA_FILES.find(f => f.name === key) : null;
  return ef ? ef.content : null;
}
// The text a file has in this tab: the editor's when it is in front, else its
// tab's or its file's; null when there is none.
function bpText(key) {
  if (key === activeTabKey) return ed.value;
  let t = openTabs.find(x => x.key === key);
  if (t) return t.content;
  let f = dynamicFiles.find(x => x.name === key);
  return f ? f.content : bpOwnText(key);
}
// What the storage holds: [[key, [line, ...], fingerprint], ...], the file changed last at the end.
// A fourth item, 1: the text they are for is one the tab that wrote them has
// not saved (typing, an Undo: bpWrite), so another tab that had that text
// before is not ahead of it (bpTake).
function bpRead() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(BP_KEY) || '[]'); } catch (_) {}
  if (!Array.isArray(v)) return [];
  return v.filter(e => Array.isArray(e) && typeof e[0] === 'string' && Array.isArray(e[1]))
    .map(e => [e[0], e[1].filter(n => Number.isInteger(n) && n > 0).slice(0, BP_LINES), typeof e[2] === 'string' ? e[2] : null].concat(e[3] === 1 ? [1] : []));
}
function bpFor(key) {
  let s = bpFiles.get(key);
  if (!s) { s = new Set(); bpFiles.set(key, s); }
  return s;
}
function bpSame(s, lines) { return !!s && s.size === lines.length && lines.every(n => s.has(n)); }
// A file's lines, in place: breakpoints may be its set.
function bpSet(key, lines, fp) {
  let s = bpFor(key);
  s.clear(); lines.forEach(n => s.add(n));
  if (fp) bpFps.set(key, fp); else bpFps.delete(key);
  bpVer++;
}
// The stored lines into the sets. At the start each is taken as stored. From
// another tab (other): lines stored for a text this tab had lately (bpPast)
// are moved from it to the text here and stored for it, so the other tab gets
// them moved with that text; lines stored for a text this tab does not have yet
// wait for it (bpWait, taken by bpTextFrom or bpEdit); an example edited here
// gets them moved from its own text to this one. A file stored no more is
// dropped here too, unless it is open here: then it keeps its lines (bpOut).
// Lines not written here (bpUnsaved) stay as they are.
function bpTake(list, other) {
  let seen = new Set(), ahead = new Map();
  bpVer++;
  list.forEach(function ([k, lines, fp, unsaved]) {
    seen.add(k);
    bpOut.delete(k);
    if (bpUnsaved.has(k)) return;
    if (bpSame(bpFiles.get(k), lines) && bpFps.get(k) === fp) { bpWait.delete(k); return; }   // as here already
    let here = other && fp ? bpText(k) : null;
    if (here !== null && bpFp(here) !== fp) {
      let moved = typeof linesFollow === 'function' && !unsaved ? bpPastFollow(k, fp, lines, here) : null, own = moved === null ? bpOwnText(k) : null;
      if (moved === null && (own === null || bpFp(own) !== fp || typeof linesFollow !== 'function')) { bpWait.set(k, [lines, fp]); return; }
      lines = moved !== null ? moved : linesFollow(own, here, lines);
      if (moved !== null) ahead.set(k, here);
    }
    bpWait.delete(k);
    bpSet(k, lines, fp);
  });
  if (ahead.size) bpWrite([...ahead.keys()], ahead);
  bpFiles.forEach(function (s, k) {
    if (seen.has(k) || bpUnsaved.has(k)) return;
    if (other && s.size && openTabs.some(t => t.key === k)) { bpOut.add(k); return; }
    s.clear(); bpFps.delete(k); bpWait.delete(k);
  });
}
// Writes the lines of these files as they are here; the others stay as stored.
// texts: a file's text when it is not yet the one bpText gives (bpEdit). An
// example's lines are stored for its own text: edited while files are not kept,
// it comes back after a reload as it was, with them on its lines.
function bpSave(...keys) { bpWrite(keys, null); }
function bpWrite(keys, texts) {
  bpVer++;
  keys = [...new Set(keys.concat([...bpUnsaved]))];
  let list = bpRead(), was = JSON.stringify(list);
  keys.forEach(function (k) {
    let had = list.some(e => e[0] === k && e[1].length);
    list = list.filter(e => e[0] !== k);
    let s = bpFiles.get(k);
    if (!s || !s.size || (typeof isVirtualKey === 'function' && isVirtualKey(k))) {
      // The last one taken away, by a click or F9 or with its line: [key, []]
      // tells the other tabs (bpTake), as a file stored no more is one deleted,
      // which a tab that has it open keeps. Before, they took it for a delete:
      // the breakpoint stayed there, and their next change stored it again.
      if (s && had && bpCleared.delete(k)) list.push([k, []]);
      bpFps.delete(k);
      return;
    }
    let lines = [...s].sort((a, b) => a - b), text = texts && texts.has(k) ? texts.get(k) : bpText(k), own = bpOwnText(k);
    if (own !== null && text !== null && text !== own && typeof linesFollow === 'function') { lines = linesFollow(text, own, lines); text = own; }
    let fp = text === null ? null : bpFp(text), L = bpLinkBase.get(k);
    if (fp) bpFps.set(k, fp);
    if (lines.length) list.push(!fp ? [k, lines.slice(0, BP_LINES)] : L && L.base !== text && text !== own ? [k, lines.slice(0, BP_LINES), fp, 1] : [k, lines.slice(0, BP_LINES), fp]);
  });
  list = list.slice(-BP_FILES);
  let now = JSON.stringify(list);
  if (now === was) { bpUnsaved.clear(); return; }
  try {
    if (list.length) localStorage.setItem(BP_KEY, now); else localStorage.removeItem(BP_KEY);
    bpUnsaved.clear();
  } catch (_) {
    // Full or blocked: they stay here while the page is open, and the next write
    // tries again. Said once, on the line that names all the local storage
    // cannot keep (fsLost, app/files/store.js), or on the files' line when the
    // storage was blocked from the start.
    keys.forEach(k => bpUnsaved.add(k));
    if (!bpWarned && typeof fsLost === 'function') fsLost('breakpoints');
    bpWarned = true;
  }
}
// The text of the active tab as the breakpoints last saw it (bpFollowText):
// { key, text }, or null after a switch of tabs, where the next look only notes it.
let bpSeen = null;
let bpVer = 0;   // counts the changes of any set (bpProgram's cache)
// breakpoints is the active tab's set; a new set is drawn at once (a rename
// in another tab gives the file the set stored under its new name).
function bpPoint() {
  if (activeTabKey == null) { breakpoints = new Set(); return; }
  let s = bpFor(activeTabKey);
  if (s === breakpoints) return;
  breakpoints = s;
  updLn();
}
function bpShow(key) { bpSeen = null; breakpoints = key == null ? new Set() : bpFor(key); }   // showTab, showNoTab (app/files/core.js)
// The active tab's text changed since the last look (updLn calls this first):
// typing, a paste, Undo, Replace All, a change from the bound folder. Its
// breakpoints move with the lines and are saved. A change here wins over lines
// another tab stored for a text this tab has not got.
function bpFollowText() {
  let key = activeTabKey;
  if (key == null) { bpSeen = null; return; }
  let text = ed.value;
  if (bpSeen && bpSeen.key === key && bpSeen.text !== text) {
    bpEdit(key, bpSeen.text, text);
    bpWait.delete(key);   // lines for a text this tab never had (bpTake): this change wins
    if (bpOut.has(key)) { bpOut.delete(key); bpSave(key); }   // the change brings the file back in the other tab: its lines too
  }
  bpSeen = { key, text };
  bpPastAdd(key, text);
}
// A file's text went from `from` to `to`; an open tab not in front, too (fdTake,
// app/files/folder-io.js). When another tab has already moved them for that
// very text (the same change of the bound folder, read there first), they are
// taken from it, not moved twice.
function bpEdit(key, from, to) {
  let mapped = null, map = i => (mapped || (mapped = lineMapper(from, to)))(i);   // one diff for the program map and bpLink
  if (from !== to && typeof lineMapper === 'function') { bpAsmEdit(key, from, to, map); bpLinkEdit(key, from, to, map); }
  let w = bpWait.get(key);
  if (w && w[1] === bpFp(to)) { bpWait.delete(key); bpSet(key, w[0], w[1]); return; }
  let s = bpFiles.get(key);
  if (!s || !s.size || from === to || typeof linesFollow !== 'function') return;
  let now = linesFollow(from, to, [...s]);
  if (now.length === s.size && now.every(n => s.has(n))) return;
  s.clear(); now.forEach(n => s.add(n));
  if (!s.size) bpCleared.add(key);
  bpWrite([key], new Map([[key, to]]));
}
// The text another workbench86 tab wrote (fsAdopt, app/files/sync.js): that tab
// moved the breakpoints with its edit, and they come through the storage. Here
// the text is only noted, and lines that waited for it are taken: moving them
// again would move them twice. The program map takes the steps of that tab
// (bpLinkIn). A file with none here takes those stored for this very text:
// another tab let the folder go, this tab dropped them on its page only (bpDrop),
// and now the file is back. Before, it showed none, and its next breakpoint
// was stored over them.
function bpTextFrom(key, text) {
  bpLinkIn(key, text);
  let w = bpWait.get(key), s = bpFiles.get(key), got = false;
  if (w) { bpWait.delete(key); bpSet(key, w[0], w[1]); got = true; }
  else if (!s || !s.size) got = bpStored(key, text);
  if (bpSeen && bpSeen.key === key) { bpSeen.text = text; bpPastAdd(key, text); }
  if (got && key === activeTabKey) { bpPoint(); if (ed.value === text) updLn(); }   // no new text to draw them with
}
// The lines stored for this very text of a file, taken when it has none here.
function bpStored(key, text) {
  let e = bpRead().find(x => x[0] === key);
  if (!e || !e[1].length || e[2] !== bpFp(text)) return false;
  bpSet(key, e[1], e[2]);
  return true;
}
// The lines of the assembled program in the text as it is now. followText
// (app/editor/features.js) is the text Assemble read, which asmLines number;
// at[i] is the line of it that line i is now, 0 for a line added since. It
// moves at each change by the same step as the breakpoints (bpEdit), so a Run
// stops at every breakpoint the line numbers show on a line that was
// assembled, at that line's instruction, and the line of IP, the bytes column
// and the status name the line the instruction's source is drawn on. Before,
// the text was taken back to the assembled one in one diff, which after a line
// was moved or copied could keep other lines than the steps did: Run went past
// a breakpoint it showed. A change made in another tab comes with the steps
// that tab took (bpLinkIn), or else as one step.
// at: null while the text is the one assembled (every line is itself).
// A step finds a line new when the text before did not have it. Undo and Redo
// bring back a text the map has had: a line the step finds new is then the
// line it was in that text (seen), as it is when the text is the one
// assembled. A line still new whose text is that of an assembled line the map
// has lost, between the same two lines of the program, is that line again
// (bpChainRescue): the text alone decides, as for the breakpoints. Before, a
// line deleted or cut and brought back by Undo, while the file had another
// change, was a new line: its breakpoint showed, and Run, the line of IP and
// the bytes column passed it by. A breakpoint never moves onto a line a step
// finds new, so the breakpoints shown and the map still went by the same steps.
let bpAsm = null;   // { gen, src, text, at, back, chain }
function bpAsmTo(src, text) {
  let gen = typeof runGen286 !== 'undefined' ? runGen286 : 0;   // counts Assemble and Import (core/cpu/core.js)
  if (!bpAsm || bpAsm.gen !== gen || bpAsm.src !== src) bpAsm = { gen, src, text: src, at: null, back: null, chain: bpChain(src) };
  if (bpAsm.text !== text) bpAsmStep(bpAsm.text, text, null);
  return bpAsm;
}
// map: where line i of `from` is in `to` (0: gone); lineMapper's when null.
function bpAsmStep(from, to, map) {
  let c = bpAsm.chain;
  bpChainStep(c, from, to, map);
  bpAsm = { gen: bpAsm.gen, src: bpAsm.src, text: to, at: c.at, back: null, chain: c };
}
// Steps from one text, base, to the text now: at[j] is the line of base that
// line j is now (0: new), null while the text is base. seen: the at of each of
// the last BP_PAST texts, the newest last. The program map's (base: the text
// assembled) and bpLink's (base: the text the other tabs have).
function bpChain(base) { return { base, lines: null, text: base, at: null, seen: new Map() }; }
function bpChainStep(c, from, to, map) {
  let at = null;
  if (c.text !== from) bpChainStep(c, c.text, from, null);
  if (to !== c.base) {
    map = map || lineMapper(from, to);
    let n = from.split('\n').length, m = to.split('\n').length, used = new Set(), was = c.seen.get(to);
    at = new Int32Array(m + 1);
    for (let i = 1; i <= n; i++) { let j = map(i); if (j > 0 && j <= m) { at[j] = c.at ? c.at[i] : i; if (at[j]) used.add(at[j]); } }
    if (was) for (let j = 1; j <= m; j++) if (!at[j] && was[j] && !used.has(was[j])) { at[j] = was[j]; used.add(was[j]); }
    bpChainRescue(c, at, to.split('\n'), used);
  }
  c.seen.delete(to);
  c.seen.set(to, at);
  if (c.seen.size > BP_PAST) c.seen.delete(c.seen.keys().next().value);
  c.text = to; c.at = at;
}
// The lines of `now` a step finds new (at[j] 0): each run of them, between the
// lines of base above and below it, takes the lines of base between those two
// that no line has now, where the text is the same and not blank, in their order.
function bpChainRescue(c, at, now, used) {
  if (!c.lines) c.lines = c.base.split('\n');
  let src = c.lines, m = at.length - 1;
  for (let j = 1; j <= m; j++) {
    if (at[j]) continue;
    let a = j, b = j;
    while (b < m && !at[b + 1]) b++;
    j = b;
    let lo = 0, hi = src.length + 1;
    for (let k = a - 1; k >= 1; k--) if (at[k]) { lo = at[k]; break; }
    if (b < m) hi = at[b + 1];
    if (hi - lo - 1 < 1 || (b - a + 1) * (hi - lo - 1) > 40000) continue;   // crossed by a move, or too many to compare
    let s = lo + 1;
    for (let k = a; k <= b && s < hi; k++) {
      let t = now[k - 1];
      if (!t || !t.trim()) continue;
      for (let q = s; q < hi; q++) if (!used.has(q) && src[q - 1] === t) { at[k] = q; used.add(q); s = q + 1; break; }
    }
  }
}
// The assembled tab, its text and the map for it; null before an Assemble.
function bpAsmNow() {
  let tab = typeof followTab !== 'undefined' && followTab ? followTab : null, src = typeof followText === 'string' ? followText : null;
  if (!tab || src === null || typeof lineMapper !== 'function') return null;
  let now = tab.key === activeTabKey ? ed.value : tab.content;
  return typeof now === 'string' ? bpAsmTo(src, now) : null;
}
// A change of the assembled file's text (bpEdit): the step the breakpoints take.
// map: lineMapper(from, to), worked out once (bpEdit).
function bpAsmEdit(key, from, to, map) {
  let tab = typeof followTab !== 'undefined' && followTab ? followTab : null, src = typeof followText === 'string' ? followText : null;
  if (!tab || tab.key !== key || src === null || from === to || typeof lineMapper !== 'function') return;
  let gen = typeof runGen286 !== 'undefined' ? runGen286 : 0;
  if (bpAsm && bpAsm.gen === gen && bpAsm.src === src && bpAsm.text === to) return;   // read in one step already
  bpAsmTo(src, from);
  bpAsmStep(from, to, map);   // one step on from `from` (none back to the assembled text)
}
// Two tabs. The other tab takes this tab's text after the save delay, as one
// new text, with the breakpoints this tab moved step by step; its program map
// took that text in one diff, which after a move-like edit could keep other
// lines than the steps did: Run there passed a breakpoint its gutter showed.
// So each file's lines are followed here from the text the other tabs have (the
// last one written to My files or read from it) by the same steps (bpLinkEdit).
// When that file is written (fsFlush, app/files/save.js), the steps go to the
// storage with both texts' fingerprints, unless one diff gives the same
// (bpLinkOut): a breakpoint can be set there later. The other tab's map takes
// them when the text comes (bpLinkIn). Not kept, or from a text it does not
// have: one diff, as before.
const BP_LINKS = 'workbench86_bp_links', BP_LINKS_MAX = 16;
const bpLinkBase = new Map();   // file key -> its steps from the text the other tabs have (bpChain)
function bpLinkEdit(key, from, to, map) {
  let L = bpLinkBase.get(key);
  if (!L || L.text !== from) bpLinkBase.set(key, L = bpChain(from));
  bpChainStep(L, from, to, map);
}
// The files being written (fsFlush): [{ name, content }]. Their text is the one
// the other tabs have from now on.
function bpLinkOut(recs) {
  let out = [];
  recs.forEach(function (r) {
    let L = bpLinkBase.get(r.name);
    if (L && L.at && L.text === r.content && !bpLinkPlain(L)) out.push([r.name, bpFp(L.base), bpFp(L.text), L.at.length - 1, bpRuns(L.at)]);
    bpLinkBase.set(r.name, bpChain(r.content));
  });
  if (!out.length) return;
  try {
    let list = JSON.parse(localStorage.getItem(BP_LINKS) || '[]');
    list = (Array.isArray(list) ? list : []).filter(e => Array.isArray(e) && !out.some(o => o[0] === e[0] && o[1] === e[1])).concat(out);
    localStorage.setItem(BP_LINKS, JSON.stringify(list.slice(-BP_LINKS_MAX)));
  } catch (_) {}   // full or blocked: the other tab takes the text in one diff
}
// One diff from the base gives the same lines as the steps.
function bpLinkPlain(L) {
  let map = lineMapper(L.base, L.text), n = L.base.split('\n').length, m = L.at.length - 1, k = 0;
  for (let i = 1; i <= n; i++) { let j = map(i); if (j > 0 && j <= m) { if (L.at[j] !== i) return false; k++; } }
  for (let j = 1; j <= m; j++) if (L.at[j]) k--;
  return k === 0;
}
// at as runs: [line, its line in base, how many after each other, ...].
function bpRuns(at) {
  let r = [];
  for (let j = 1; j < at.length; j++) {
    if (!at[j]) continue;
    let n = r.length;
    if (n && r[n - 3] + r[n - 1] === j && r[n - 2] + r[n - 1] === at[j]) r[n - 1]++;
    else r.push(j, at[j], 1);
  }
  return r;
}
// A text another tab wrote (bpTextFrom): the program map goes to it by that tab's
// steps when they are stored from the text it is at.
function bpLinkIn(key, text) {
  bpLinkBase.set(key, bpChain(text));   // the other tabs have this one now
  let tab = typeof followTab !== 'undefined' && followTab ? followTab : null;
  if (!tab || tab.key !== key || typeof lineMapper !== 'function') return;
  let m = bpAsmNow();
  if (!m || m.text === text) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem(BP_LINKS) || '[]'); } catch (_) {}
  if (!Array.isArray(list)) return;
  let fp = bpFp(m.text), goal = bpFp(text), lines = text.split('\n').length, n = m.text.split('\n').length, cur = null, last = 0;
  for (let hops = 0; fp !== goal; hops++) {
    let e = hops < list.length ? list.slice().reverse().find(x => Array.isArray(x) && x[0] === key && x[1] === fp && Array.isArray(x[4])) : null;
    if (!e) return;   // no stored steps from here: one diff (bpAsmNow)
    let at = new Int32Array(e[3] + 1), r = e[4];
    for (let k = 0; k + 2 < r.length; k += 3) for (let d = 0; d < r[k + 2]; d++) if (r[k] + d <= e[3]) at[r[k] + d] = r[k + 1] + d;
    let next = new Int32Array(e[3] + 1);
    for (let j = 1; j <= e[3]; j++) next[j] = at[j] && (cur ? at[j] < cur.length && cur[at[j]] : at[j] <= n) ? (cur ? cur[at[j]] : at[j]) : 0;
    cur = next; fp = e[2]; last = e[3];
  }
  if (!cur || last !== lines) return;
  let to = new Map();   // line of m.text -> line of text
  for (let j = 1; j <= last; j++) if (cur[j] && !to.has(cur[j])) to.set(cur[j], j);
  bpAsmStep(m.text, text, i => to.get(i) || 0);
}
// The assembled file's breakpoints for bpStop (app/main/sim.js), as lines of the
// text Assemble read: one on a line that was there stops at that line's
// instruction, one on a line typed since stops nowhere until the next
// Assemble. Cached until a set, the map or the text changes.
let bpRun = null;
function bpProgram() {
  let tab = typeof followTab !== 'undefined' && followTab ? followTab : null;
  if (!tab) return breakpoints;
  let s = bpFor(tab.key), m = s.size ? bpAsmNow() : null;
  if (!m || !m.at) return s;
  if (!bpRun || bpRun.s !== s || bpRun.ver !== bpVer || bpRun.map !== m) {
    let lines = new Set();
    s.forEach(n => { let a = n < m.at.length ? m.at[n] : 0; if (a) lines.add(a); });
    bpRun = { s, ver: bpVer, map: m, lines };
  }
  return bpRun.lines;
}
// The other way: the line a line of the assembled program is on now in that
// tab's text, 0 when an edit took it away. For updLn here, updateCurLineBar
// (app/editor/features.js), the bytes column (app/panels/settings.js) and
// bpSay: a Run asks on every frame, and the map is read backwards once for
// each change.
function lineNow(ln) {
  let m = bpAsmNow();
  if (!m || !m.at) return ln;
  if (!m.back) { m.back = new Map(); for (let i = 1; i < m.at.length; i++) if (m.at[i]) m.back.set(m.at[i], i); }
  return m.back.get(ln) || 0;
}
// The status after a Run stopped at a breakpoint (bpStop, app/main/sim.js) names
// the line the breakpoint is on now. An edit after the stop renumbers it, as it
// moves the bar (updLn); one that takes the line away says so.
let bpSaid = null;   // { ln: the line as assembled, text: the message shown }
function bpSayText(ln) { let n = lineNow(ln); return n ? 'Breakpoint: line ' + n : 'Breakpoint: its line was deleted since Assemble'; }
function bpSay(ln) { bpSaid = { ln, text: bpSayText(ln) }; sLog(bpSaid.text, 0); }
function bpSayAgain() {
  let log = document.getElementById('log');
  if (!bpSaid || !log) return;
  if (log.textContent !== bpSaid.text) { bpSaid = null; return; }   // another message since
  let t = bpSayText(bpSaid.ln);
  if (t !== bpSaid.text) { bpSaid.text = t; sLog(t, 0, true); }
}
// The ones below are called once activeTabKey is the tab's new key.
// A file under a new name (fileKeyFollow, app/files/dirs.js): its lines go with
// it. Lines still stored for the new name belong to a file deleted where they
// were not dropped (an older workbench86 on the same site): a move made here
// replaces them. A move another tab made (bpFollow, from fsFollow in
// app/files/sync.js) writes nothing here: that tab stored the lines under the
// new name, and the storage event brings them, before or after this.
function bpRekey(old, key) {
  if (old === key) return;
  let follow = bpFollowing, s = bpFiles.get(old);
  if (!follow) { bpFiles.set(key, new Set(s || [])); bpWait.delete(key); }
  else if (s && s.size && !bpFor(key).size) { bpFiles.set(key, new Set(s)); if (bpFps.has(old)) bpFps.set(key, bpFps.get(old)); }
  if (bpWait.has(old)) { bpWait.set(key, bpWait.get(old)); bpWait.delete(old); }
  bpOut.delete(old);   // a move made here stores them below; one from another tab, that tab did
  if (bpSeen && bpSeen.key === old) bpSeen.key = key;
  if (!follow) bpSave(key);
  bpPoint();
  // The old name keeps them only when a file has it again once this change is
  // done: a file changed in two tabs at once moves aside here and takes the other
  // tab's text under its name (fsRename, then fsAdopt, app/files/sync.js), and
  // both files keep the lines. A rename leaves no such file, and they go.
  Promise.resolve().then(function () {
    if (dynamicFiles.some(f => f.name === old)) return;
    if (follow) { bpFor(old).clear(); bpFps.delete(old); } else bpDrop(old);
  });
}
function bpFollow(fn) { bpFollowing = true; try { return fn(); } finally { bpFollowing = false; } }
// A copy starts with the original's lines, and the original keeps them. The
// copy an edit of an example makes (copyOnEdit, app/files/save.js) takes the
// example's tab, and the edit that made it moves the copy's alone.
function bpCopy(from, to) {
  bpFiles.set(to, new Set(bpFor(from)));
  if (bpSeen && bpSeen.key === from) bpSeen.key = to;
  bpSave(to);
  bpPoint();
}
// Make an editable copy and Duplicate (duplicateFile, app/files/tree.js): a new
// file with the same text, opened in a tab of its own.
function bpDuplicate(from, to) {
  bpFiles.set(to, new Set(bpFor(from)));
  bpSave(to);
}
// A file made here under a name no file has (addDynamicFile, app/files/core.js, and
// a zip's files, app/files/zip.js) starts with none: lines still stored for that
// name belong to a file deleted where they were not dropped, such as an older
// workbench86 on the same site, which does not know them. Before the saved files
// are back, the name may be a saved file's: its lines wait for it (bpRestored).
function bpFresh(key) {
  let s = bpFiles.get(key);
  if (!s || !s.size) return;
  if (typeof filesKept === 'function' && !filesKept()) {   // not written yet: the saved file may come back
    bpHeld.set(key, new Set(s));
    s.clear(); bpFps.delete(key);
    bpPoint();
    return;
  }
  bpDrop(key);
}
// The saved files are back (fsStart, app/files/store.js). A saved file whose name
// a new file took meanwhile came back under a new name: it takes its own lines
// there, and the new file keeps the ones set on it.
function bpRestored(renamed) {
  bpHeld.forEach(function (s, from) {
    let to = renamed.get(from);
    if (to === undefined) { bpSave(from); return; }
    bpFiles.set(to, s);
    bpSave(from, to);
  });
  bpHeld.clear();
  bpPoint();
}
// A file deleted here drops its lines, also from the storage. One another tab
// took away (bpFollow, from fsPull in app/files/sync.js) is dropped here only:
// that tab wrote what it meant, without them for a delete, with them for a
// folder it let go. Before, this tab wrote the list without them, so letting
// a folder go in one tab dropped its breakpoints in both and in the storage.
let bpLetting = new Set();
function bpDrop(key) {
  if (bpLetting.delete(key)) return;   // bpLetGo
  bpFor(key).clear();
  bpFiles.delete(key);
  bpWait.delete(key); bpOut.delete(key);
  if (bpSeen && bpSeen.key === key) bpSeen = null;
  if (!bpFollowing) bpSave(key);
  bpPoint();
}
// A file of a bound folder that is let go (folderDisconnect, app/files/folder.js):
// its lines stay stored, with its text, so binding the folder again, in this
// tab or in another, brings them back while the file is as it was. Another tab
// that loses the file with it drops them on its page only (bpDrop). The drop
// that fileKeyForget asks next here is skipped.
function bpLetGo(key) {
  let s = bpFiles.get(key);
  if (s && s.size) bpSave(key);
  bpLetting.add(key);
  Promise.resolve().then(() => bpLetting.delete(key));   // that drop only
}
// A file of the bound folder read for the first time (fdApply,
// app/files/folder-io.js): lines kept for that name are its own only when they
// were set on this very text; else they were another folder's, or the file has
// changed since the folder was let go, and they go. With none here, the stored
// ones for this very text are taken: another tab let the folder go, and this
// tab dropped them on its page only (bpDrop).
function bpFolderFile(key, text) {
  let s = bpFiles.get(key);
  if (!s || !s.size) { bpStored(key, text); return; }
  if (bpFps.get(key) !== bpFp(text)) bpDrop(key);
}
bpTake(bpRead(), false);
window.addEventListener('storage', function(e) {
  if (e.key !== BP_KEY && e.key !== null) return;   // null: another tab cleared the storage
  let was = [...breakpoints].join();
  bpTake(bpRead(), true);
  if (activeTabKey && [...breakpoints].join() !== was) updLn();
});
// A click on a line number, F9 in the editor and the palette's command. A new
// one only in a file Assemble reads: a Run never stops in a .c file, a .md
// file or the built-in PATCALLS.INC (before, they took one, and PATCALLS.INC's
// was not kept). One set there by an older workbench86 can still be removed.
function bpToggle(line) {
  if (!breakpoints.has(line) && !bpCanHave()) { sLog('Breakpoints are for .asm files: a Run stops only in the program assembled from one.', 1, true); return false; }
  if (breakpoints.has(line)) { breakpoints.delete(line); if (!breakpoints.size && activeTabKey) bpCleared.add(activeTabKey); }
  else breakpoints.add(line);
  if (activeTabKey) bpSave(activeTabKey);
  updLn();
  return true;
}
function bpCanHave() {
  if (activeTabKey == null) return true;
  if (typeof isVirtualKey === 'function' && isVirtualKey(activeTabKey)) return false;
  return typeof currentFileType !== 'function' || currentFileType() === 'asm';
}
// F9 and the palette: the caret's line, said in the status bar (a live region).
// The bar shows the first form that fits whole (sLogFit, app/render/core.js):
// "Breakpoint on line 12 set (5 in all)." at 1366 px, "Set on line 12 (5 in
// all)." at 1280 px, where the bar holds 34 characters, with any number of
// breakpoints; "Line 12: breakpoint set." only past line 9999. Its tooltip and
// a screen reader, which cannot read the numbers, have every line. Before, the
// list was in the bar and cut at 1280 px with three breakpoints.
function bpToggleHere() {
  if (activeTabKey == null) { sLog('Open a file first.', 1, true); return; }   // red in the status bar, not the banner of program errors
  let line = ed.value.slice(0, ed.selectionStart).split('\n').length;
  if (!bpToggle(line)) return;
  let on = breakpoints.has(line), all = [...breakpoints].sort((a, b) => a - b), n = all.length;
  // While an imported program is in memory, a Run of it passes them (importedNow).
  let later = on && typeof importedNow === 'function' && importedNow() ? ' It applies after Assemble or Reset.' : '';
  sLogFit(['Breakpoint on line ' + line + (on ? ' set (' + n + ' in all).' : ' removed (' + (n ? n + ' left' : 'none left') + ').'),
    (on ? 'Set on line ' + line + ' (' + n + ' in all).' : 'Removed from line ' + line + ' (' + n + ' left).'),
    'Line ' + line + ': breakpoint ' + (on ? 'set.' : 'removed.'), 'Breakpoint ' + (on ? 'set.' : 'removed.')].map(f => f + later),
    n ? 'Breakpoints: ' + (n === 1 ? 'line ' : 'lines ') + all.join(', ') + '.' : '', 0, true);
}
// On the press, not the click: during a Run the numbers are drawn again at every
// step, and a click whose row was replaced before the button came up was lost.
document.getElementById('lns')?.addEventListener('mousedown', function(e) {
  if (e.button !== 0 || (e.ctrlKey && /Mac/.test(navigator.platform))) return;   // Ctrl+click on a Mac is the right button
  let row = e.target.closest('.ln-row');
  if (!row) return;
  let line = +row.dataset.line;
  if (line) bpToggle(line);
});

// Init
applyTheme(currentTheme);
buildRightPanel();
initCollapsibleCards();
if (typeof initBoardCards === 'function') initBoardCards();
if (typeof initSettings286 === 'function') initSettings286();   // app/panels/settings.js: the cards' layout and the views
enhanceMemoryView();
// Enter or Space on a button or a link (Run, New, Settings, ⋮ and its items, a
// card's header in the debug panel...) only presses it, and Space on a list only
// opens it. The board's key queue
// (core/io/state.js) listens on the document and would also take the key as 0DH
// or 20H, so a program started with Enter on Run got a CR as its first key.
// Stopped at <body>, after the control's own handlers, as on the Keypad
// (app/panels/board.js). Enter on the clock list still reaches the program, as
// the letters typed there do (app/render/core.js); the speed list keeps its keys
// (keyQueueSkips, core/io/state.js).
['keydown', 'keypress'].forEach(t => document.body.addEventListener(t, function(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || !e.target.closest) return;
  if ((e.key === 'Enter' && e.target.closest('button, a[href], [role="button"]')) || (e.key === ' ' && e.target.closest('button, a[href], select, [role="button"]')))
    e.stopPropagation();
}));
// The status bar's workbench86 (it opens the ISA Guide) shows while the message
// fits beside it; a message that would be cut takes its room instead.
function fitStatusBar() {
  let bar = document.querySelector('.status-bar'), log = document.getElementById('log');
  if (!bar || !log) return;
  bar.classList.remove('sb-tight');
  if (log.scrollWidth > log.clientWidth + 1) bar.classList.add('sb-tight');
}
if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitStatusBar()).observe(document.querySelector('.status-bar'));
// At 640 px and below the page is one column that scrolls (.mn), and the status bar
// sticks to the foot of the window while the editor goes on below it (utilities.css).
// The line the caret is on could then be under the bar: the editor shows the caret in
// its own box, part of which is below the window. When it is, the page scrolls the rest
// of the editor into view, so the line is above the bar. It was under it, typing at the
// end of a long file at 375 x 812. Once a frame, after the editor has scrolled itself.
let edClearAsked = false;
function edKeepClear() {
  let bar = document.querySelector('.ep > .status-bar'), mn = document.querySelector('.mn');
  if (!bar || !mn || document.activeElement !== ed || getComputedStyle(bar).position !== 'sticky') return;
  let m = mn.getBoundingClientRect(), over = bar.parentElement.getBoundingClientRect().bottom - (m.top + mn.clientTop + mn.clientHeight);
  if (over < 1) return;   // the editor ends in the window: the bar is in its place, under it
  let at = ed.selectionDirection === 'backward' ? ed.selectionStart : ed.selectionEnd, line = 0;
  for (let i = ed.value.indexOf('\n'); i >= 0 && i < at; i = ed.value.indexOf('\n', i + 1)) line++;
  let r = ed.getBoundingClientRect(), top = r.top + _padTop + line * _lineHeight - ed.scrollTop;
  if (top + _lineHeight > bar.getBoundingClientRect().top + 1 && top < r.bottom) mn.scrollTop += Math.ceil(over);
}
function edKeepClearSoon() {
  if (edClearAsked || typeof requestAnimationFrame !== 'function') return;
  edClearAsked = true;
  requestAnimationFrame(function() { edClearAsked = false; edKeepClear(); });
}
['input', 'keydown'].forEach(t => ed.addEventListener(t, edKeepClearSoon));
document.addEventListener('selectionchange', edKeepClearSoon);   // the caret moved: by a key, a click, Find
// A tooltip that would run past the window, the debug panel or the editor column
// opens toward the inside instead of being cut (the run bar wraps in a narrow
// panel; the editor column cuts what passes its edge, as the file path at the
// right of the status bar would).
document.addEventListener('mouseover', function(e) {
  let el = e.target.closest && e.target.closest('[data-tip]');
  if (!el) return;
  el.classList.remove('tip-l', 'tip-r', 'tip-wrap');   // measured as it is drawn by default
  let box = (el.closest('.rp') || el.closest('.ep') || document.documentElement).getBoundingClientRect(), r = el.getBoundingClientRect();
  let cs = getComputedStyle(el, '::after');   // drawn while hovered
  let measured = parseFloat(cs.width) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  let w = measured > 0 ? measured : el.dataset.tip.length * 5.6 + 26, mid = (r.left + r.right) / 2;
  const cut = (a, b) => Math.max(0, box.left + 2 - a) + Math.max(0, b - (box.right - 2));   // pixels outside
  let options = [['', cut(mid - w / 2, mid + w / 2)], ['tip-l', cut(r.left, r.left + w)], ['tip-r', cut(r.right - w, r.right)]];
  let best = options.reduce((a, b) => (b[1] < a[1] ? b : a));
  let wrap = best[1] > 0;   // wider than the room: it wraps inside the panel
  el.classList.toggle('tip-l', !wrap && best[0] === 'tip-l');
  el.classList.toggle('tip-r', !wrap && best[0] === 'tip-r');
  el.classList.toggle('tip-wrap', wrap);
  if (wrap) {
    el.style.setProperty('--tip-left', (box.left + 4 - r.left) + 'px');
    el.style.setProperty('--tip-max', Math.max(80, box.right - box.left - 8) + 'px');
  }
});
// A mouse click on Run leaves the focus on the page, not on the button, so the
// keys typed next go to the program: before, Enter there paused the run. The
// focus goes to an empty element outside every scrolling panel, so Space for
// the program does not also scroll the debug panel.
const keySink = document.createElement('div');
keySink.tabIndex = -1;
keySink.setAttribute('role', 'application');
keySink.setAttribute('aria-label', 'Keys for the running program');
keySink.addEventListener('keydown', function(e) {   // Tab goes on from Run, as if the focus had stayed there
  if (e.key !== 'Tab') return;
  let row = [...document.querySelectorAll('.sim-ctrls button')].filter(b => b.getClientRects().length), at = row.indexOf(document.getElementById('runBtn'));   // not the closed menu's
  let next = (e.shiftKey ? row.slice(0, at).reverse() : row.slice(at + 1)).find(b => !b.disabled);
  if (!next) return;   // nothing to go to there: the browser's own Tab
  e.preventDefault();
  next.focus();
});
keySink.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;outline:none';
document.body.appendChild(keySink);
document.getElementById('runBtn').addEventListener('click', function(e) { if (e.detail > 0) keySink.focus({ preventScroll: true }); });
// Every dialog works from the keyboard as Settings does (app/ui/dialog-keys.js).
if (typeof dialogKeys === 'function') {
  dialogKeys(document.getElementById('guideOv'), () => closeGuide());
}
// Saved files and tabs come back first (app/files/store.js), then the folder bound to
// My files (app/files/folder.js); the welcome screen shows only when no tab is open.
restoreSavedFiles(loadExamples()).then(folderRestore).catch(console.error).then(() => {
  buildExDropdown(); renderAll();
  if (!openTabs.length) showWelcome();
});
document.body.addEventListener('click', initAudio, {once: true});
