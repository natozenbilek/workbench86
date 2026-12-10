// ============================================================
// workbench86 PATCALLS.INC (built-in): a read-only tab of its own
// ============================================================
//
// Cmd+click or Ctrl+click on INCLUDE PATCALLS.INC, or on a PATCALLS name
// (app/editor/goto.js), opens this tab: the text of app/editor/patcalls-inc.js,
// made again each time it opens. It is a reference, not a file: it is not kept
// in this browser (fsTabState, app/files/save.js), not in a zip, not
// downloaded, not assembled or uploaded, and it cannot be edited. A reload
// does not bring it back.

const PATCALLS_TAB = 'builtin:PATCALLS.INC';
let virtualReadOnly = false;   // this file set the editor read-only, and puts it back

function isVirtualKey(key) { return key === PATCALLS_TAB; }
function virtualActive() { return typeof activeTabKey !== 'undefined' && isVirtualKey(activeTabKey); }

// The tab, at its top or at the line of `name`, with the name selected.
function openPatcallsTab(name) {
  let text = patcallsIncText();
  syncActiveTab();
  let tab = openTabs.find(t => t.key === PATCALLS_TAB);
  if (!tab) { tab = { key: PATCALLS_TAB, content: text, virtual: true }; openTabs.push(tab); }
  else tab.content = text;
  showTab(PATCALLS_TAB, text, null);
  let line = name ? patcallsIncLine(name) : 0;
  if (line) {
    let pos = text.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
    ed.setSelectionRange(pos, pos + String(name).length);
    scrollToLine(line);
  } else {
    ed.setSelectionRange(0, 0);
    ed.scrollTop = 0;
    if (typeof syncScroll === 'function') syncScroll();
  }
  ed.focus();
  if (typeof updateStatusBarPos === 'function') updateStatusBarPos();
}

// Read-only while the tab is shown; another tab gets the editor back as the
// Markdown view (app/editor/mdview.js) wants it.
function virtualApply() {
  if (virtualActive()) { ed.readOnly = true; virtualReadOnly = true; }
  else if (virtualReadOnly) {
    virtualReadOnly = false;
    ed.readOnly = false;
    if (typeof mdSync === 'function') mdSync();
  }
}
if (typeof showTab === 'function') {
  const showTabVirtual = showTab;
  showTab = function () { let r = showTabVirtual.apply(this, arguments); virtualApply(); return r; };
}
if (typeof showNoTab === 'function') {
  const showNoTabVirtual = showNoTab;
  showNoTab = function () { let r = showNoTabVirtual.apply(this, arguments); virtualApply(); return r; };
}

// The Markdown view (mdSync, app/editor/mdview.js) sets the editor read-only or
// not for its own tabs, also while this one is shown: closing the pane kept
// beside the code, or a change to that .md file. Here it stays read-only.
if (typeof mdSync === 'function') {
  const mdSyncVirtual = mdSync;
  mdSync = function () { let r = mdSyncVirtual.apply(this, arguments); if (virtualActive()) ed.readOnly = true; return r; };
}

// And should anything still leave it writable: no input reaches the text, and a
// change that got in anyway is put back before the file code sees it (the
// capture listener runs before editorChanged, app/files/core.js).
ed.addEventListener('beforeinput', function (e) { if (virtualActive()) { e.preventDefault(); ed.readOnly = true; } }, true);
ed.addEventListener('input', function (e) {
  if (!virtualActive()) return;
  e.stopImmediatePropagation();
  let tab = openTabs.find(t => t.key === PATCALLS_TAB), at = ed.selectionStart;
  if (tab && ed.value !== tab.content) { ed.value = tab.content; ed.setSelectionRange(at, at); }
  ed.readOnly = true;
}, true);

// Assemble, Ctrl+Enter, the palette and Reset reach doAssemble: on this tab
// they say what it is and change nothing.
if (typeof doAssemble === 'function') {
  const doAssembleVirtual = doAssemble;
  doAssemble = function () {
    if (virtualActive()) {
      sLog('PATCALLS.INC (built-in) is a reference, not a program. Switch to your .asm tab to assemble.', 1);
      return false;
    }
    return doAssembleVirtual.apply(this, arguments);
  };
}

// A click on a line number sets a breakpoint of the program: not from here.
(function () {
  let lns = document.getElementById('lns');
  if (lns) lns.addEventListener('mousedown', function (e) { if (virtualActive()) e.stopImmediatePropagation(); }, true);
})();
