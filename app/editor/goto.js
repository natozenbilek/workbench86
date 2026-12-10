// ============================================================
// workbench86 Go to definition: Cmd+click, or Ctrl+click off a Mac
// ============================================================
//
// On a Mac Cmd+click, elsewhere Ctrl+click: Ctrl+click on a Mac stays the
// right button. With Shift or Alt held, or text selected, a click does nothing
// here. What a place means is in app/editor/symbols.js: a name goes to its
// definition, INCLUDE PATCALLS.INC and a PATCALLS name open PATCALLS.INC
// (built-in) (app/files/virtual.js), and a name defined nowhere says so. While
// the key is held, the pointer over such a place says where a click goes.
// The command palette has Go to Definition and Open PATCALLS.INC (built-in).

const GOTO_MAC = /Mac/.test(navigator.platform);
let gotoHeld = false;     // the key, as its keydown and keyup tell it
let gotoLast = null;      // where the pointer was over the editor, for a key pressed without a move
let gotoCache = null;     // the definitions of the last text assembled here

function gotoModifier(e) { return GOTO_MAC ? e.metaKey : e.ctrlKey; }
// An assembly tab: an .asm, .inc or .txt file, an example, the built-in PATCALLS.INC.
function gotoApplies() { return !!activeTabKey && typeof currentFileType === 'function' && currentFileType() === 'asm'; }

// The definitions of the text: the check while typing has them when it has
// seen this very text (app/editor/analysis.js).
function gotoSymbols(text) {
  let tab = typeof liveTab === 'function' ? liveTab() : null;
  if (tab && tab.ana && tab.ana.src === text) return tab.ana.result;
  if (gotoCache && gotoCache.src === text) return gotoCache.result;
  let result = null;
  try { result = assembleSource(text); } catch (e) { result = null; }
  gotoCache = { src: text, result };
  return result;
}
// A file the check while typing leaves alone (too long, or too slow to check):
// the hint does not assemble it on a key press or a move; a click still does.
function gotoHeavy() {
  let tab = typeof liveTab === 'function' ? liveTab() : null;
  if (tab && tab.ana && tab.ana.src === ed.value) return false;
  if (gotoCache && gotoCache.src === ed.value) return false;
  return (typeof LIVE_STOP_SIZE !== 'undefined' && ed.value.length > LIVE_STOP_SIZE) || !!(tab && tab.liveSlow);
}
function gotoAt(line, col) {
  let text = ed.value, sym = gotoSymbols(text);
  return sym ? gotoTarget(text, sym, line, col) : null;
}
function gotoSay(text) { if (typeof liveAnnounce === 'function') liveAnnounce(text); }

// Does what the place means. line from 1, col from 0 (a character, not a
// column on screen). Returns true when there was something to do or say.
function gotoDo(line, col) {
  let t = gotoAt(line, col);
  if (!t) return false;
  if (t.kind === 'include') { openPatcallsTab(); gotoSay('PATCALLS.INC (built-in)'); return true; }
  if (t.kind === 'patcalls') { openPatcallsTab(t.name); gotoSay(t.name + ' in PATCALLS.INC (built-in)'); return true; }
  if (t.kind === 'def') {
    let lines = ed.value.split('\n'), pos = 0;
    for (let i = 0; i < t.line - 1; i++) pos += lines[i].length + 1;
    // During a Run the view then stays where this puts it, as after a scroll.
    if (typeof running !== 'undefined' && running && typeof followHold !== 'undefined') followHold = true;
    ed.focus();
    ed.setSelectionRange(pos + t.at, pos + t.at + t.name.length);
    scrollToLine(t.line);
    if (typeof updateStatusBarPos === 'function') updateStatusBarPos();
    gotoSay('Line ' + t.line);
    return true;
  }
  let msg = gotoMessage(t);
  if (!msg) return false;
  showTooltipAt(line, col, msg);
  gotoSay(msg);
  return true;
}

// Called first by the editor's mousemove (onEditorMouseMove, app/editor/features.js):
// with the key held over a place a click would go to, the hint, and true.
function gotoHover(e) {
  if (typeof e.metaKey === 'boolean') gotoHeld = gotoModifier(e);   // a real move knows the keys; a late one does not
  let hint = null;
  if (gotoHeld && !e.shiftKey && !e.altKey && gotoApplies() && !gotoHeavy()) {
    let p = posFromMouse(e);   // the character under the pointer, a tab taken to its stop
    if (ed.value.split('\n')[p.lineNum] !== undefined && p.charIdx >= 0) {
      let t = gotoAt(p.lineNum + 1, p.charIdx);
      hint = t && gotoHint(t, GOTO_KEY);
    }
  }
  ed.classList.toggle('goto-link', !!hint);
  if (hint) showTooltip(e, hint);
  return !!hint;
}
function gotoRefresh() {
  if (!gotoLast || typeof onEditorMouseMove !== 'function') return;
  _tooltipThrottle = 0;
  onEditorMouseMove({ clientX: gotoLast.clientX, clientY: gotoLast.clientY });
}

// From the palette: the name at the caret.
function gotoDefinitionCmd() {
  if (!gotoApplies()) { sLog('Go to Definition works in an .asm file.', 0, true); return; }
  let before = ed.value.slice(0, ed.selectionStart);
  let line = before.split('\n').length, col = before.length - before.lastIndexOf('\n') - 1;
  if (!gotoDo(line, col) && !(col > 0 && gotoDo(line, col - 1))) sLog('Put the cursor on a name first.', 0, true);
}

(function () {
  ed.addEventListener('click', function (e) {
    if (e.button !== 0 || !gotoModifier(e) || e.shiftKey || e.altKey) return;
    if (!gotoApplies() || ed.selectionStart !== ed.selectionEnd) return;
    let before = ed.value.slice(0, ed.selectionStart);
    let line = before.split('\n').length, col = before.length - before.lastIndexOf('\n') - 1;
    if (gotoDo(line, col)) e.preventDefault();
  });
  ed.addEventListener('mousemove', function (e) { gotoLast = { clientX: e.clientX, clientY: e.clientY }; });
  ed.addEventListener('mouseleave', function () { gotoLast = null; ed.classList.remove('goto-link'); });
  const KEY = GOTO_MAC ? 'Meta' : 'Control';
  document.addEventListener('keydown', function (e) { if (e.key === KEY && !gotoHeld) { gotoHeld = true; gotoRefresh(); } });
  document.addEventListener('keyup', function (e) { if (e.key === KEY) { gotoHeld = false; gotoRefresh(); } });
  window.addEventListener('blur', function () { gotoHeld = false; ed.classList.remove('goto-link'); });
})();
