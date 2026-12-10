// ============================================================
// workbench86 Panel under the editor: the Terminal and Problems tabs
// ============================================================
//
// Terminal is the serial terminal (app/serial/core.js), and the tab the panel
// shows after every load: the choice is not stored. Problems lists the errors
// the check while typing found (app/editor/analysis.js), the ones the button at
// the right of the editor's tabs counts: it is drawn with that button, and the
// button opens it. Where the check does not run (off, a file too long for it,
// or an .inc or .txt file, which Assemble takes as assembly too) it lists the
// errors of the last Assemble of the tab, as the red line numbers show them,
// moved with the lines added or removed since. A row reads "Line n: message";
// a click on it, or Enter, puts the cursor at the start of that line, as F8
// does; Escape goes back to the editor. The terminal's log goes on growing
// behind Problems (its tab gets a dot); a coded message brings it to the front,
// and so does Upload and Run, but an upload refused for assembler errors (A02)
// shows Problems.

let termTab286 = 'terminal';   // the tab in front: 'terminal' or 'problems'
let probKey286 = null;         // the marks of the last drawing: a Run draws the line numbers at every step
let probInfo286 = null;        // what the list shows, or will show when it can be seen
let probDrawn286 = null;       // the info the rows were built from
let probSig286 = '';           // the rows drawn, so an unchanged list is left alone
let probAt286 = 0;             // the row that is the list's Tab stop
let probPress286 = false;      // a mouse button is down on a row: the list is drawn after the click
let probAsm286 = null;         // { tab, src, errors } of the last Assemble
let probAsmShown286 = null;    // { rec, text, errors, marks, info }: its errors as the text was at the last look
let probDrawnText286 = null, probDrawnTab286 = null;   // the text and the tab the rows were drawn for
let probWant286 = null;       // { ln, msg }: the Tab stop's error while its row is gone, at a line of probDrawnText286

// The tab in front. focus: the tab takes the focus (the arrow keys). A focus in
// the part that hides goes to the tab, so it does not vanish.
function showTermTab286(name, focus) {
  let panel = document.getElementById('termPanel');
  if (!panel) return;
  termTab286 = name;
  let lost = false;
  [['termSerial', 'terminal'], ['termSerialCtrls', 'terminal'], ['termProblems', 'problems']].forEach(function ([id, tab]) {
    let el = document.getElementById(id);
    if (!el) return;
    if (tab !== name && el.contains(document.activeElement)) lost = true;
    el.hidden = tab !== name;
  });
  panel.querySelectorAll('[data-term-tab]').forEach(function (t) {
    let on = t.dataset.termTab === name;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
    t.tabIndex = on ? 0 : -1;
    if (on && (focus || lost)) t.focus();
  });
  if (name === 'terminal') {
    let t = document.getElementById('termTabTerminal'), out = document.getElementById('serialLog');
    if (t) { t.classList.remove('unseen'); t.removeAttribute('aria-label'); }
    if (out) out.scrollTop = out.scrollHeight;   // what came while it was behind
  } else problemsDraw286();   // the rows wait while Problems is behind
  if (typeof termBtnState286 === 'function') termBtnState286();
}

// New text in the terminal's log (updateSerialTerminal): a dot on its tab while
// Problems is in front.
function termNewOutput286() {
  if (termTab286 === 'terminal') return;
  let t = document.getElementById('termTabTerminal');
  if (!t) return;
  t.classList.add('unseen');
  t.setAttribute('aria-label', 'Terminal, new output');
}

// The button at the right of the tabs: the panel opens on Problems, with the
// focus on its first row, or on the panel when there is none. keepFocus: the
// focus stays where it is (an upload refused for assembler errors, A02).
function showProblems286(keepFocus) {
  showTermTab286('problems');
  if (typeof setTermPanelShown286 === 'function') setTermPanelShown286(true);
  problemsDraw286();
  probAt286 = 0;
  probWant286 = null;
  if (!keepFocus) probFocus286();
}
function probFocus286() {
  let rows = document.querySelectorAll('#probList .prob-row');
  if (rows.length) probRowAt286(probAt286, true);
  else { let pane = document.getElementById('termProblems'); if (pane) pane.focus(); }
}
// Row i becomes the list's one Tab stop.
function probRowAt286(i, focus) {
  let rows = document.querySelectorAll('#probList .prob-row');
  if (!rows.length) return;
  probAt286 = Math.max(0, Math.min(i, rows.length - 1));
  rows.forEach(function (r, k) { let t = k === probAt286 ? 0 : -1; if (r.tabIndex !== t) r.tabIndex = t; });   // rows kept from the last draw keep theirs
  if (focus) rows[probAt286].focus();
}

// The errors of the last Assemble of the active tab, moved to where their lines
// are now (liveShift, app/editor/analysis.js): an error on a line changed since
// waits for the next Assemble. They move from the text of the last look, an
// edit at a time (updLn looks at every edit), so an error between two edits
// keeps its line. null where Assemble did not run in this tab. The line numbers
// show the same where the check does not run (updLn, app/main/editor.js), so a
// row goes where a red number is. Back to the text it assembled (an Undo), all
// its errors are back.
function problemsAsmMarks286() {
  let a = probAsm286;
  if (!a || a.tab !== activeTabKey || typeof liveShift !== 'function') return null;
  let text = ed.value, s = probAsmShown286;
  if (!s || s.rec !== a) s = { rec: a, text: a.src, errors: a.errors, marks: null };
  if (s.marks && s.text === text) return s.marks;
  // The text moved on (an edit, Undo, another tab): a row's message was for the
  // text before, and so are the line numbers of the Assemble banner.
  if (s.marks && typeof hideTooltip === 'function') hideTooltip();
  if (s.marks && typeof liveBannerEdited === 'function') liveBannerEdited(activeTabKey);   // app/editor/analysis.js
  let from = text === a.src ? a : { src: s.text, errors: s.errors };
  let errors = liveShift({ src: from.src, result: { errors: from.errors } }, text), marks = new Map();
  for (let e of errors) {
    if (!marks.has(e.ln)) marks.set(e.ln, []);
    marks.get(e.ln).push(e.msg);
  }
  probAsmShown286 = { rec: a, text, errors, marks, info: null };
  return marks;
}

// What the check found for the active tab, as the button counts it: null while
// Assemble runs (the check after it draws again). Where the check does not run,
// the last Assemble of the tab: the same object while the text stays, as
// liveMarks gives the same Map.
function problemsInfo286() {
  if (typeof liveTab !== 'function') return { na: true };
  let tab = liveTab();
  if (!tab || tab.virtual || currentFileType() !== 'asm') return { na: true };
  let why = !liveAsmFile(tab) ? 'na' : !liveCheck ? 'off' : liveStopped(tab) ? 'stopped' : '';
  if (why) {
    let marks = problemsAsmMarks286();
    if (!marks) return why === 'off' ? { off: true } : why === 'stopped' ? { stopped: true } : { na: true };
    let s = probAsmShown286;
    if (!s.info || s.info.why !== why) s.info = { asm: marks, why, gone: s.rec.errors.length - s.errors.length };
    return s.info;
  }
  if (!tab.ana) return { waiting: true };
  let marks = liveMarks();
  return marks ? { marks } : null;
}

// Assemble's errors, for the tab it ran in (core/assembler/parser.js calls
// assembleSource; analysis.js says when it is Assemble that runs).
if (typeof assembleSource === 'function') {
  const assembleSourceProb = assembleSource;
  assembleSource = function () {
    let r = assembleSourceProb.apply(this, arguments);
    if (typeof liveAssembling !== 'undefined' && liveAssembling && r) probAsm286 = { tab: activeTabKey, src: ed.value, errors: r.errors };
    return r;
  };
}

// Called with the button (liveBadge): the tab's label, and the rows when
// Problems can be seen (a file with hundreds of errors is not drawn behind the
// terminal at every key; showTermTab286 draws it) and no row is being pressed.
function problemsDraw286() {
  let tabEl = document.getElementById('termTabProblems'), list = document.getElementById('probList');
  let empty = document.getElementById('probEmpty'), note = document.getElementById('probNote');
  let pane = document.getElementById('termProblems'), panel = document.getElementById('termPanel');
  if (!tabEl || !list || !empty || !note || !pane || !panel) return;
  let info = problemsInfo286();
  if (!info) return;
  let key = info.marks || (info.asm ? info : JSON.stringify(info));
  if (key !== probKey286) {
    probKey286 = key;
    probInfo286 = info;
    let l = problemsLabel(info);
    if (tabEl.textContent !== l.label) tabEl.textContent = l.label;
    tabEl.setAttribute('aria-label', l.name);
  }
  if (pane.hidden || panel.hidden || probPress286 || probDrawn286 === probInfo286) return;
  probDrawn286 = probInfo286;
  let v = problemsView(probInfo286);
  let sig = JSON.stringify([v.rows.map(r => r.text), v.empty, v.note]);
  if (sig === probSig286) {
    if (probWant286) probWant286 = probWanted286(null);   // still away from its row: its line moves with the text
    probDrawnText286 = ed.value; probDrawnTab286 = activeTabKey;
    return;
  }
  probSig286 = sig;
  let had = pane.contains(document.activeElement);
  let items = list.children, stop = items[probAt286] && items[probAt286].firstChild;
  probPlaceStop286(v.rows, stop ? { ln: +stop.dataset.line, msg: stop.lastChild.textContent } : null);
  let said = had && document.activeElement.classList.contains('prob-row') ? document.activeElement.getAttribute('aria-label') : null;
  // The rows there are take the new texts, only where they differ: an edit that
  // moves every row (a line added at the top) changes their numbers, not the
  // rows. Rows are added or taken away at the end.
  v.rows.forEach(function (r, i) {
    let li = items[i];
    if (!li) {
      li = document.createElement('li');
      let b = document.createElement('button'), at = document.createElement('span'), msg = document.createElement('span');
      b.type = 'button';
      b.className = 'prob-row';
      at.className = 'prob-ln';
      at.textContent = ' ';
      msg.textContent = ' ';
      b.append(at, msg);
      li.appendChild(b);
      list.appendChild(li);
    }
    let b = li.firstChild, at = b.firstChild.firstChild, msg = b.lastChild.firstChild, lt = 'Line ' + r.ln + ':';
    if (b.dataset.line !== String(r.ln)) b.dataset.line = r.ln;
    if (b.getAttribute('aria-label') !== r.text) b.setAttribute('aria-label', r.text);   // the two parts are read as one line
    if (at.nodeValue !== lt) at.nodeValue = lt;
    if (msg.nodeValue !== r.msg) msg.nodeValue = r.msg;
  });
  while (items.length > v.rows.length) list.lastChild.remove();
  // The messages start in one column: "Line n:" as wide as the longest number makes it.
  let digits = v.rows.length ? String(v.rows[v.rows.length - 1].ln).length : 1;
  list.style.setProperty('--prob-ln', (digits + 6) + 'ch');
  list.hidden = !v.rows.length;
  empty.hidden = !!v.rows.length;
  empty.textContent = v.empty;
  note.hidden = !v.note;
  note.textContent = v.note;
  // An empty panel takes the focus itself, as a tab panel with nothing to focus does.
  if (v.rows.length) pane.removeAttribute('tabindex'); else pane.tabIndex = 0;
  probRowAt286(probAt286, false);
  if (!had) return;
  let was = document.activeElement;
  probFocus286();   // the row of its error, which may be another one now
  // The focus stayed on the same button, whose text changed: a screen reader
  // reads it only when told (a new focus is read by itself).
  let now = document.activeElement;
  if (said !== null && now === was && now.classList.contains('prob-row') && now.getAttribute('aria-label') !== said && typeof liveAnnounce === 'function')
    liveAnnounce(now.getAttribute('aria-label'));
}

// The Tab stop, and the focus, stay with their error. rows: the new rows
// ({ ln, msg }); stop: the line and message of the row it is on, or null. It
// goes to the row of its error, at its line moved with the text since the
// rows were drawn (a row added above moves it down one; an error above with
// the same message is another error), or else to the same message nearest
// that line, or it keeps its place. Away from its own row (its line typed on,
// a change too large to follow), that error stays wanted: the stop comes back
// when its row does. Only in its own file: a row of the tab before places the
// stop in this one, and is not wanted here.
function probPlaceStop286(rows, stop) {
  let want = probWanted286(stop), best = -1, same = probDrawnTab286 === activeTabKey;
  probWant286 = null;
  if (want) {
    rows.forEach(function (r, i) { if (r.msg === want.msg && (best < 0 || Math.abs(r.ln - want.ln) < Math.abs(rows[best].ln - want.ln))) best = i; });
    if (best >= 0) probAt286 = best;
    if (same && (best < 0 || rows[best].ln !== want.ln)) probWant286 = want;
  }
  probDrawnText286 = ed.value; probDrawnTab286 = activeTabKey;
}
// The error the Tab stop belongs to, at its line in the text now: the one it
// is away from, or else stop, the row it is on.
function probWanted286(stop) {
  let w = probWant286 && probDrawnTab286 === activeTabKey ? probWant286 : stop;
  return w ? { ln: probLineNow286(w.ln) || w.ln, msg: w.msg } : null;
}
// Line ln of the text the rows were drawn for, in the text now (liveShift):
// 0 when that line changed since. The rows of another tab: ln as it is.
function probLineNow286(ln) {
  if (probDrawnTab286 !== activeTabKey || probDrawnText286 === null || typeof liveShift !== 'function') return ln;
  let m = liveShift({ src: probDrawnText286, result: { errors: [{ ln: ln, msg: '' }] } }, ed.value);
  return m.length ? m[0].ln : 0;
}

// A row: the cursor to its line in the editor, with the line's messages. The
// list waits for the click while a row is pressed, and another tab can change
// the text meanwhile: the row's line moves with it. When that line changed
// too, the click does nothing; the list drawn after it shows the errors now.
function probGo286(row) {
  let rows = Array.from(document.querySelectorAll('#probList .prob-row'));
  probRowAt286(rows.indexOf(row), false);
  probWant286 = null;   // the row clicked is the stop's error now
  let ln = probLineNow286(+row.dataset.line);
  if (!ln) return;
  let marks = typeof liveMarks === 'function' ? liveMarks() : null;
  let text = marks && marks.has(ln) ? marks.get(ln).join('\n') : row.lastChild.textContent;
  if (typeof liveShowLine === 'function') liveShowLine(ln, text);
}

// A file under a new name, or an example's copy (fileViewsFollow,
// app/files/dirs.js): its Assemble rows go with it, and so does the text the
// rows were drawn for, which the Tab stop's line follows, and its banner.
function probRekey286(old, key) {
  if (probAsm286 && probAsm286.tab === old) probAsm286.tab = key;
  if (probDrawnTab286 === old) probDrawnTab286 = key;
  if (typeof liveBanner !== 'undefined' && liveBanner && liveBanner.key === old) liveBanner.key = key;   // app/editor/analysis.js
}
// A file deleted (fileKeyForget, app/files/dirs.js): a new file of that name
// starts with none of it, and the Assemble banner of the old one goes too.
function probForget286(key) {
  if (probAsm286 && probAsm286.tab === key) probAsm286 = null;
  if (probDrawnTab286 === key) { probDrawnTab286 = null; probDrawnText286 = null; probWant286 = null; }
  if (typeof liveBannerEdited === 'function') liveBannerEdited(key);   // app/editor/analysis.js
}

(function () {
  let panel = document.getElementById('termPanel'), tabs = panel && panel.querySelector('.term-tabs');
  let list = document.getElementById('probList');
  if (!panel || !tabs || !list) return;

  tabs.addEventListener('click', function (e) {
    let t = e.target.closest('[data-term-tab]');
    if (t) showTermTab286(t.dataset.termTab);
  });
  list.addEventListener('click', function (e) {
    let row = e.target.closest('.prob-row');
    if (row) probGo286(row);
  });
  // A press on a row, with any button, keeps the focus where it is: the
  // editor's blur would draw the list again under the pointer (the row of the
  // line being typed comes back), and the click would be lost, or a right or
  // middle press would leave the focus and the Tab stop on another row. A check
  // that ends between the press and the click waits for the click too (the
  // label does not). A press whose release never comes (a context menu, a
  // drag, the page left) waits no longer than the next key or the next of those.
  list.addEventListener('mousedown', function (e) {
    if (!e.target.closest('.prob-row')) return;
    e.preventDefault();
    probPress286 = true;
  });
  function released() { if (probPress286) setTimeout(function () { probPress286 = false; problemsDraw286(); }); }   // after the click
  ['mouseup', 'contextmenu', 'dragstart', 'keydown'].forEach(function (t) { window.addEventListener(t, released, true); });
  window.addEventListener('blur', released);
  document.addEventListener('visibilitychange', released);

  // The arrow keys, Home and End move along the tabs and along the rows. Enter
  // and Space press a tab or a row as any button (and stop at <body>, before the
  // board's key queue, app/main/editor.js). Escape anywhere in the panel but the
  // terminal's input line goes back to the editor, the panel left open (with no
  // file open, to the first button of the welcome screen; with a Markdown file
  // shown as a page, to the first button above it); it is not the board's key
  // either.
  panel.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    let tab = e.target.closest('[data-term-tab]'), row = e.target.closest('.prob-row'), k = e.key, to = null;
    if (k === 'Escape' && !e.target.closest('input, textarea')) {
      let back = typeof ed !== 'undefined' && activeTabKey && ed.getClientRects().length ? ed
        : document.querySelector('#mdBar:not([hidden]) button') || document.querySelector('#edWelcome:not([hidden]) .ew-action');
      if (!back) return;
      e.preventDefault();
      e.stopPropagation();
      if (typeof searchBarClose === 'function') searchBarClose();   // the find bar too (app/ui/search-replace.js)
      back.focus();
      return;
    }
    if (tab) {
      let all = Array.from(tabs.querySelectorAll('[data-term-tab]')), i = all.indexOf(tab);
      to = k === 'ArrowRight' ? (i + 1) % all.length : k === 'ArrowLeft' ? (i + all.length - 1) % all.length
        : k === 'Home' ? 0 : k === 'End' ? all.length - 1 : null;
      if (to === null) return;
      e.preventDefault();
      showTermTab286(all[to].dataset.termTab, true);
    } else if (row) {
      to = k === 'ArrowDown' ? probAt286 + 1 : k === 'ArrowUp' ? probAt286 - 1
        : k === 'Home' ? 0 : k === 'End' ? list.querySelectorAll('.prob-row').length - 1 : null;
      if (to === null) return;
      e.preventDefault();
      probWant286 = null;   // the row moved to is the stop's error now
      probRowAt286(to, true);
    }
  });
  // A row clicked or reached with Tab becomes the Tab stop.
  list.addEventListener('focusin', function (e) {
    let row = e.target.closest('.prob-row');
    if (!row) return;
    let i = Array.from(list.querySelectorAll('.prob-row')).indexOf(row);
    if (i !== probAt286) probWant286 = null;   // another row: the stop's error now
    probRowAt286(i, false);
  });

  problemsDraw286();
})();
