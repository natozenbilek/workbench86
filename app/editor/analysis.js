// Check while typing: the errors of an .asm file as it is typed
//
// When typing stops for a moment in an .asm tab, its text is assembled with
// assembleSource (core/assembler/parser.js), which loads nothing and touches no
// register, memory or log. The lines with errors get a red number and a wavy
// line under their code, and the pointer on either shows the message. A button
// at the right of the tabs counts them and opens the Problems tab under the
// editor, which lists them (app/panels/bottom.js); F8 and Shift+F8 go to the next
// and the previous one. The line being typed is left alone until the cursor
// leaves it, and Assemble shows every error, as before. Where the check does not
// run (off, an .inc tab, a large file), the red numbers, the pointer and F8 show
// the errors of the tab's last Assemble, moved with the lines. Settings, View:
// Check while typing. Nothing here is stored: the result lives on the tab while
// it is open.

const LIVE_CHECK_KEY = 'workbench86_live_check';   // only 'off' is ever written: no key means on
let liveCheck = true;
try { liveCheck = localStorage.getItem(LIVE_CHECK_KEY) !== 'off'; } catch (_) {}

// The wait after the last key, longer for a file that takes long to check; a
// check that takes too long, or a very large file, stops the checking of that
// tab (the button shows …, and Assemble checks it).
const LIVE_WAIT = 400, LIVE_WAIT_MAX = 2000, LIVE_SLOW_MS = 50, LIVE_STOP_MS = 500, LIVE_STOP_SIZE = 256 * 1024;
const LIVE_NONE = new Map();

let liveTimer = null, liveWait = LIVE_WAIT;
let liveHidden = 0;          // the line being typed, not marked until the cursor leaves it
let liveAssembling = false;  // Assemble is running: the numbers show its errors (it scrolls to the first)
let liveSeen = { tab: null, text: null };   // what the last drawing saw, to notice an edit made any way
let liveBanner = null;       // { key, list }: the file whose Assemble errors the red banner shows, and that list (liveBannerEdited)
let liveAsmTab = null;       // the tab the last Assemble ran in
let liveAsmRan = false;      // Assemble got to the assembler (one in a .md tab is refused before it)
let liveCache = null;
let liveWarned = false;
let liveBadgeEl = null, liveSayEl = null;

function liveTab() { return activeTabKey ? openTabs.find(t => t.key === activeTabKey) || null : null; }
// Checked: an .asm file (an example too: its label ends in .asm), or one without a
// dot, which the page takes as assembly too (an older build's Lab.3/Odev1); not a
// reference tab, with the setting on. Not .inc, .txt, .md, C or the others.
function liveAsmFile(tab) {
  if (!tab || tab.virtual || currentFileType() !== 'asm') return false;
  let name = fileBase(fileLabel(tab.key));
  return /\.asm$/i.test(name) || !name.includes('.');
}
function liveApplies(tab) { return liveCheck && liveAsmFile(tab); }
function liveStopped(tab) { return !!tab.liveSlow || ed.value.length > LIVE_STOP_SIZE; }

function liveCursorLine() { return ed.value.slice(0, ed.selectionStart).split('\n').length; }

// The errors of the last check, moved to where their lines are now. The lines
// above the edited part keep their numbers, those below it move by the lines
// added or taken away, and those inside it wait for the next check. One step
// can change two places (an Undo of quick edits, Replace All): a line between
// them that is still there moves too (liveSame).
function liveShift(ana, text) {
  if (ana.src === text) return ana.result.errors;
  let a = ana.src.split('\n'), b = text.split('\n');
  let max = Math.min(a.length, b.length), top = 0, tail = 0;
  while (top < max && a[top] === b[top]) top++;
  while (tail < max - top && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  let moved = b.length - a.length, out = [], kept = null;
  for (let e of ana.result.errors) {
    if (e.ln <= top) out.push(e);
    else if (e.ln > a.length - tail) out.push({ ln: e.ln + moved, msg: e.msg });
    else {
      if (kept === null) kept = liveSame(a.slice(top, a.length - tail), b.slice(top, b.length - tail), LIVE_SAME_MAX) || new Map();
      let at = kept.get(e.ln - 1 - top);
      if (at !== undefined) out.push({ ln: at + 1 + top, msg: e.msg });
    }
  }
  return out;   // in the order of the errors: the kept lines keep theirs
}

// The lines of a that a shortest edit from a to b keeps (Myers' diff), as a Map
// from a line of a to its line in b (from 0); null when more than max lines
// differ, where the lines in between wait for the next check, as before.
const LIVE_SAME_MAX = 200;
function liveSame(a, b, max) {
  let n = a.length, m = b.length, off = max + 1, v = new Int32Array(2 * max + 3), trace = [];
  for (let d = 0; d <= max; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1, y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[off + k] = x;
      if (x < n || y < m) continue;
      let same = new Map();
      for (let e = d; e >= 0; e--) {   // back along the edit, keeping the diagonals
        let w = trace[e], c = x - y;
        let p = c === -e || (c !== e && w[off + c - 1] < w[off + c + 1]) ? c + 1 : c - 1;
        let px = e ? w[off + p] : 0, py = e ? px - p : 0;
        while (x > px && y > py) { x--; y--; same.set(x, y); }
        x = px; y = py;
      }
      return same;
    }
  }
  return null;
}

// Where the given lines of `from` are in `to` (from 1), for the breakpoints
// (app/main/editor.js), which follow the text as the rows of Problems do. A
// line that is still there moves with it: above and below the changed part by
// the lines added or taken away, inside it as liveSame keeps it. A line taken
// away in the changed part and put back there with the same text, in the same
// change (two lines pasted in the other order), goes with its text; before, it
// was gone. Between two kept lines, the i-th line of the old run left goes to
// the i-th of the new run left while there is one, so an edited line keeps its
// place, and the rest of the old run is gone. With more than LIVE_SAME_MAX
// lines changed, the changed part is one run. A line past the end of `from`
// moves as the end does. The result is sorted, each line once.
function linesFollow(from, to, lines) {
  let at = lineMapper(from, to), out = new Set();
  for (let ln of lines) { let n = at(ln); if (n > 0) out.add(n); }
  return [...out].sort((x, y) => x - y);
}
// The same rule as a function of one line: where line ln of `from` is in `to`,
// 0 when it went. The texts are compared once, so asking for many lines costs
// little more than one (lineNow, app/main/editor.js, asks on every frame of a Run).
function lineMapper(from, to) {
  if (from === to) return ln => ln;
  let a = from.split('\n'), b = to.split('\n');
  let max = Math.min(a.length, b.length), top = 0, tail = 0;
  while (top < max && a[top] === b[top]) top++;
  while (tail < max - top && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  let moved = b.length - a.length, mid = null;
  return function (ln) {
    if (ln <= top) return ln;
    if (ln > a.length - tail) return ln + moved;
    if (mid === null) {
      // The changed part, old line (from 0) -> new line (from 0), or absent when it went.
      let am = a.slice(top, a.length - tail), bm = b.slice(top, b.length - tail);
      let same = liveSame(am, bm, LIVE_SAME_MAX), kept = [...(same || new Map())].sort((p, q) => p[0] - q[0]), used = new Set();
      mid = new Map();
      for (let [kx, ky] of kept) { mid.set(kx, ky); used.add(ky); }
      if (same) {   // moved: the same text, not blank, taken away and put in
        let put = new Map();
        bm.forEach((t, j) => { if (!used.has(j) && t.trim()) { if (!put.has(t)) put.set(t, []); put.get(t).push(j); } });
        am.forEach((t, i) => { let q = !mid.has(i) && put.get(t); if (q && q.length) { let j = q.shift(); mid.set(i, j); used.add(j); } });
      }
      kept.push([am.length, bm.length]);   // the end of the part closes the last run
      let x = 0, y = 0;
      for (let [kx, ky] of kept) {
        let olds = [], news = [];
        for (let i = x; i < kx; i++) if (!mid.has(i)) olds.push(i);
        for (let j = y; j < ky; j++) if (!used.has(j)) news.push(j);
        for (let k = 0; k < olds.length && k < news.length; k++) mid.set(olds[k], news[k]);
        x = kx + 1; y = ky + 1;
      }
    }
    let at = mid.get(ln - 1 - top);
    return at === undefined ? 0 : at + 1 + top;
  };
}

// A change of the text since the last drawing, made any way: typing, a paste,
// Replace, Undo, the Tab of a suggestion, another tab's Save. The line where
// the cursor is, while the editor has the focus, is left alone when the change
// reached it: another tab's Save of lines elsewhere leaves its errors shown.
// A line being typed already stays the cursor's line: another tab's lines added
// above it move it, and the error now on its old number shows.
function liveNoteEdit(tab, text) {
  if (liveSeen.tab === tab && liveSeen.text === text) return;
  if (typeof hideTooltip === 'function') hideTooltip();   // the message of a row of Problems or F8 was for the text before
  let edited = liveSeen.tab === tab && tab !== null, before = liveSeen.text;
  liveSeen = { tab, text };
  if (!edited) { liveHidden = 0; liveSchedule(0); return; }   // another tab, or the first look: checked at once
  if (document.activeElement === ed && (liveHidden || liveEditReaches(before, text, ed.selectionStart))) liveHidden = liveCursorLine();
  liveBannerEdited(tab && tab.key);
  liveSchedule(liveWait);
}
// The change from a to b reaches the line of b that holds pos: the part of b
// between its first and its last changed character touches that line.
function liveEditReaches(a, b, pos) {
  let n = Math.min(a.length, b.length), p = 0, s = 0;
  while (p < n && a.charCodeAt(p) === b.charCodeAt(p)) p++;
  while (s < n - p && a.charCodeAt(a.length - 1 - s) === b.charCodeAt(b.length - 1 - s)) s++;
  let from = pos > 0 ? b.lastIndexOf('\n', pos - 1) + 1 : 0, to = b.indexOf('\n', pos);
  return p <= (to < 0 ? b.length : to) && b.length - s >= from;
}
// The banner of an Assemble that found errors is about one file as it was
// assembled: its line numbers are those of that text. It goes at the first
// change of the file's text, with Check while typing on or off, and when
// another file, or none, comes to the front (liveBadge). The red numbers, the
// pointer on them, F8 and Problems keep the errors, moved with the lines;
// where the check does not run, app/panels/bottom.js calls this at an edit.
// The status bar's copy goes with it (errorBannerHide, app/render/core.js).
// key: a file (its tab can be closed and opened again), or none. An Assemble's
// refusal (with no file open, in a Markdown file) and an Upload's (A01, A02 of
// app/serial/upload.js: the list under a line of its own) are of the file in
// front, or of none, too (liveBannerOwn). Another message that took the banner
// since (a file not saved) is not theirs: it stays, and so does the status
// bar's.
function liveBannerEdited(key) {
  if (!liveBanner || liveBanner.key !== key) return;
  let list = liveBanner.list;
  liveBanner = null;
  let msg = document.getElementById('errorMsg');
  if (!msg) return;
  let shown = msg.textContent;
  if (shown !== list && !shown.endsWith('\n' + list)) return;
  if (typeof errorBannerHide === 'function') errorBannerHide();
}
// What the banner shows (null: hidden), and the message an Assemble or an
// Upload refusal left there since: it is the file in front's, or none's.
function liveBannerNow() {
  let b = document.getElementById('errorBanner'), msg = document.getElementById('errorMsg');
  return b && msg && !b.hidden ? msg.textContent : null;
}
function liveBannerOwn(was) {
  let now = liveBannerNow();
  if (now !== null && now !== was) liveBanner = { key: activeTabKey, list: now, text: ed.value };
}
// With no file open (the welcome screen) there is no text to assemble: the
// message says so, and it goes when a file comes to the front.
function liveNoFile(text) {
  let was = liveBannerNow();
  if (typeof sLog === 'function') sLog(text, 1);
  liveBannerOwn(was);
  liveBannerInView();
}
// The one-column layout (640 px wide or less, styles/utilities.css) scrolls:
// after an Assemble that shows the banner, the editor's part is brought into
// the window from its tabs to the status bar, or where it does not fit, from
// the banner's top as far down as fits. Before, the banner pushed the status
// bar out of the window, or came in above it.
function liveBannerInView() {
  let mn = document.querySelector('.mn'), b = document.getElementById('errorBanner'), log = document.getElementById('log');
  if (!mn || !b || b.hidden || !log || mn.scrollHeight <= mn.clientHeight) return;
  let box = mn.getBoundingClientRect(), lo = box.top, hi = Math.min(box.bottom, window.innerHeight);
  let top = (b.closest('.ep') || b).getBoundingClientRect().top, end = (log.closest('.status-bar') || log).getBoundingClientRect().bottom;
  let d = Math.min(Math.max(0, end - hi), b.getBoundingClientRect().top - lo);   // down to the status bar, not past the banner's top
  if (top - d < lo && end - top <= hi - lo) d = top - lo;                          // the tabs too, where it all fits
  if (d) mn.scrollTop += d;
}

// What the line numbers and the colours show for the active tab: a Map from a
// line to its messages, or null where the check does not run. For null, updLn
// (app/main/editor.js) shows the errors of this tab's last Assemble, moved
// with the lines (problemsAsmMarks286, app/panels/bottom.js), and
// updateHighlight (app/highlighter/render.js) draws no wavy line. Called by
// both, whichever runs first. liveShownMarks below is what updLn shows.
function liveMarks() {
  if (!liveCheck || liveAssembling) return null;
  let tab = liveTab(), text = ed.value;
  liveNoteEdit(tab, text);
  if (!liveApplies(tab) || liveStopped(tab)) {
    // Not checked here: the red of an Assemble in this very tab, none from another.
    return liveAsmTab !== null && liveAsmTab === activeTabKey ? null : LIVE_NONE;
  }
  if (!tab.ana) return LIVE_NONE;
  if (liveCache && liveCache.text === text && liveCache.ana === tab.ana && liveCache.hidden === liveHidden) return liveCache.shown;
  let shown = new Map();
  for (let e of liveShift(tab.ana, text)) {
    if (e.ln === liveHidden) continue;
    if (!shown.has(e.ln)) shown.set(e.ln, []);
    shown.get(e.ln).push(e.msg);
  }
  liveCache = { text, ana: tab.ana, hidden: liveHidden, shown };
  return shown;
}

// The marks the line numbers show (updLn): the check's, or where it does not
// run the errors of this tab's last Assemble, moved with the lines. The pointer
// reads the same, so a red number always has its message.
function liveShownMarks() {
  return liveMarks() || (typeof problemsAsmMarks286 === 'function' ? problemsAsmMarks286() : null);
}

// The message for a place in the text: over the code of a marked line, not over
// its indent or its comment. line from 1, col from 0.
function liveMessageAt(line, col) {
  let marks = liveShownMarks();
  if (!marks || !marks.has(line)) return null;
  let text = ed.value.split('\n')[line - 1] || '', code = stripComment(text);
  let from = code.length - code.trimStart().length, to = code.trimEnd().length;
  return col >= from && col < to ? marks.get(line).join('\n') : null;
}
function liveCodeStart(line) {
  let text = ed.value.split('\n')[line - 1] || '';
  return text.length - text.trimStart().length;
}

function liveSchedule(ms) {
  clearTimeout(liveTimer);
  liveTimer = null;
  if (liveApplies(liveTab())) liveTimer = setTimeout(liveRun, ms);
}

function liveRun() {
  liveTimer = null;
  let tab = liveTab();
  if (liveApplies(tab) && !liveStopped(tab)) {
    let text = ed.value;
    if (!tab.ana || tab.ana.src !== text) {
      let t0 = performance.now(), result = null;
      try { result = assembleSource(text); }
      catch (e) {
        tab.liveSlow = true;
        if (!liveWarned) { liveWarned = true; console.error('Check while typing stopped:', e); }
      }
      let ms = performance.now() - t0;
      if (result) {
        tab.ana = { src: text, result, ms };
        if (ms > LIVE_STOP_MS) tab.liveSlow = true;
        liveWait = ms > LIVE_SLOW_MS ? Math.min(LIVE_WAIT + 4 * ms, LIVE_WAIT_MAX) : LIVE_WAIT;
      }
    }
  }
  liveRedraw();
}

function liveRedraw() {
  if (typeof updLn === 'function' && activeTabKey) { updLn(); updateHighlight(); }
  liveBadge();
}

// The button at the right of the tabs: ✓, "N errors" or …; and the Problems
// tab, drawn with it, so the two always count the same errors.
function liveBadge() {
  if (liveBanner && (liveBanner.key !== activeTabKey || 'text' in liveBanner && liveBanner.text !== ed.value))
    liveBannerEdited(liveBanner.key);   // another file, or none, in front; a refusal's file edited (where no check or Assemble record sees it)
  liveBadgeDraw();
  if (typeof problemsDraw286 === 'function') problemsDraw286();   // app/panels/bottom.js
}
function liveBadgeDraw() {
  if (!liveBadgeEl) return;
  let tab = liveTab();
  if (!liveApplies(tab) || (!tab.ana && !liveStopped(tab))) { liveBadgeEl.hidden = true; return; }
  let txt, tip, state;
  if (liveStopped(tab)) { txt = '…'; tip = 'Assemble checks it'; state = 'stopped'; }
  else {
    let marks = liveMarks();
    if (!marks) return;   // Assemble is running; the check after it draws the button
    let n = 0;
    for (let msgs of marks.values()) n += msgs.length;
    if (!n) { txt = '✓'; tip = 'No errors'; state = 'ok'; }
    else { txt = n + (n === 1 ? ' error' : ' errors'); tip = 'Opens Problems (F8 goes to the next)'; state = 'err'; }
  }
  liveBadgeEl.hidden = false;
  liveBadgeEl.dataset.state = state;
  if (liveBadgeEl.textContent !== txt) liveBadgeEl.textContent = txt;
  liveBadgeEl.dataset.tip = tip;
  liveBadgeEl.setAttribute('aria-label', (txt === '✓' ? 'No errors' : txt === '…' ? 'Not checked while typing' : txt) + '. ' + tip);
}

function liveAnnounce(text) {
  if (!liveSayEl) return;
  liveSayEl.textContent = '';
  setTimeout(function () { liveSayEl.textContent = text; }, 30);   // the same text twice is read twice
}

// F8 and Shift+F8: the cursor to the start of the next or the previous marked
// line, round the end of the file, and its message shown. Where the check does
// not run, the lines of this tab's last Assemble, as the red numbers show them;
// with none, F8 is not taken there, as before.
function liveGo(dir) {
  let tab = liveTab(), checked = liveApplies(tab) && !liveStopped(tab), marks;
  if (checked) marks = liveMarks() || LIVE_NONE;
  else {
    marks = typeof problemsAsmMarks286 === 'function' ? problemsAsmMarks286() : null;
    if (!marks && !liveApplies(tab)) return false;
  }
  marks = marks || LIVE_NONE;
  let lines = Array.from(marks.keys()).sort((a, b) => a - b);
  if (!lines.length) {
    liveAnnounce(checked ? 'No errors' : liveApplies(tab) ? 'Not checked while typing: Assemble checks it' : 'No errors marked: Assemble checks the text');
    return true;
  }
  let cur = liveCursorLine(), target;
  if (dir > 0) target = lines.find(l => l > cur) || lines[0];
  else target = lines.slice().reverse().find(l => l < cur) || lines[lines.length - 1];
  liveShowLine(target, marks.get(target).join('\n'));
  return true;
}

// The cursor to the start of a line, its messages shown and read out (F8, a row
// of Problems), and those of the line typed before. The message waits for the
// frame after the scroll, whose event hides it (app/editor/features.js).
function liveShowLine(target, text) {
  let all = ed.value.split('\n'), pos = 0, src = ed.value;
  target = Math.max(1, Math.min(target, all.length));
  for (let i = 0; i < target - 1; i++) pos += all[i].length + 1;
  ed.focus();
  ed.setSelectionRange(pos, pos);
  scrollToLine(target);
  if (typeof updateStatusBarPos === 'function') updateStatusBarPos();
  if (liveHidden && liveHidden !== target) { liveHidden = 0; liveRedraw(); }
  requestAnimationFrame(function () { if (ed.value === src && typeof showTooltipAt === 'function') showTooltipAt(target, liveCodeStart(target), text); });
  liveAnnounce('Line ' + target + ': ' + text);
}

// Settings, View: on runs a check at once, off takes every mark away at once.
function setLiveCheck(on) {
  liveCheck = !!on;
  try { if (liveCheck) localStorage.removeItem(LIVE_CHECK_KEY); else localStorage.setItem(LIVE_CHECK_KEY, 'off'); } catch (_) {}
  openTabs.forEach(t => { delete t.liveSlow; delete t.ana; });
  liveHidden = 0; liveCache = null; liveSeen = { tab: null, text: null };
  clearTimeout(liveTimer); liveTimer = null;
  if (liveCheck && liveApplies(liveTab())) { liveSeen = { tab: liveTab(), text: ed.value }; liveRun(); }
  else liveRedraw();
}

// Assemble shows every error: the line being typed too. While it runs, the line
// numbers show its own errors, as before; then the check of the same text says
// the same, and the banner stays until the next edit of that file, or until
// another file comes to the front (liveBannerEdited).
if (typeof showNoTab === 'function') {
  const showNoTabLive = showNoTab;
  showNoTab = function () { let r = showNoTabLive.apply(this, arguments); liveBadge(); return r; };
}

if (typeof assembleSource === 'function') {
  const assembleSourceLive = assembleSource;
  assembleSource = function () { if (liveAssembling) liveAsmRan = true; return assembleSourceLive.apply(this, arguments); };
}
if (typeof doAssemble === 'function') {
  const doAssembleLive = doAssemble;
  doAssemble = function () {
    // No file open (the welcome screen): there is no text to assemble, and the
    // program loaded before stays, running or not. Ctrl+Enter, the button, the
    // palette (Reset: below).
    if (!activeTabKey) { liveNoFile('Open a file to assemble it.'); return false; }
    let was = liveBannerNow();
    liveAssembling = true;
    liveAsmRan = false;
    let r;
    try { r = doAssembleLive.apply(this, arguments); }
    finally { liveAssembling = false; }
    if (liveAsmRan) liveAsmTab = activeTabKey;   // a refused one leaves the red numbers of the tab before
    liveHidden = 0;
    let tab = liveTab();
    if (liveAsmRan) {   // its banner: the list it shows, of that file (liveBannerEdited)
      let msg = document.getElementById('errorMsg');
      liveBanner = !r && msg ? { key: activeTabKey, list: msg.textContent } : null;
    } else if (r !== true) liveBannerOwn(was);   // a refusal: of that file too
    if (r !== true) liveBannerInView();
    if (liveApplies(tab)) {
      liveSeen = { tab, text: ed.value };
      clearTimeout(liveTimer); liveTimer = null;
      liveRun();
    }
    return r;
  };
}
// Reset with no file open has no text to assemble: the program in memory
// starts again as it was loaded (resetLoaded, app/main/sim.js). Before, it
// reset nothing and said so, and a Run went on. On a page where nothing was
// loaded, it says to open a file.
if (typeof doReset === 'function') {
  const doResetLive = doReset;
  doReset = function () {
    if (!activeTabKey) {
      if (typeof resetLoaded === 'function' && resetLoaded()) return;
      liveNoFile('Nothing was reset: no program is loaded. Open a file to assemble it.');
      return;
    }
    return doResetLive.apply(this, arguments);
  };
}
// Upload's refusals (A01, A02, A03: app/serial/upload.js) are of the file in
// front, or of none, as an Assemble's: they go at its first edit, or when
// another file comes to the front.
if (typeof assembleForUpload === 'function') {
  const assembleForUploadLive = assembleForUpload;
  assembleForUpload = function () {
    let was = liveBannerNow(), r = assembleForUploadLive.apply(this, arguments);
    if (r !== true) liveBannerOwn(was);
    return r;
  };
}

(function () {
  let wrap = document.querySelector('.tab-bar-wrap');
  if (wrap) {
    liveBadgeEl = document.createElement('button');
    liveBadgeEl.type = 'button';
    liveBadgeEl.className = 'live-badge';
    liveBadgeEl.hidden = true;
    liveBadgeEl.setAttribute('aria-controls', 'termProblems');
    liveBadgeEl.addEventListener('click', function () { if (typeof showProblems286 === 'function') showProblems286(); });
    wrap.appendChild(liveBadgeEl);
  }
  liveSayEl = document.createElement('div');
  liveSayEl.className = 'sr-only';
  liveSayEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(liveSayEl);

  // The cursor left the line being typed, or the editor lost the focus.
  function cursorMoved() {
    if (!liveHidden) return;
    if (document.activeElement === ed && liveCursorLine() === liveHidden) return;
    liveHidden = 0;
    liveRedraw();
  }
  ed.addEventListener('keyup', cursorMoved);
  ed.addEventListener('mouseup', cursorMoved);
  ed.addEventListener('blur', cursorMoved);

  // The line numbers: the message of a marked line.
  let lnsEl = document.getElementById('lns');
  if (lnsEl) {
    lnsEl.addEventListener('mousemove', function (e) {
      let row = e.target.closest && e.target.closest('.ln-row');
      let line = row ? +row.dataset.line : 0;
      let marks = line ? liveShownMarks() : null;
      if (marks && marks.has(line)) showTooltipAt(line, liveCodeStart(line), marks.get(line).join('\n'));
      else hideTooltip();
    });
    lnsEl.addEventListener('mouseleave', hideTooltip);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'F8' || e.ctrlKey || e.metaKey || e.altKey) return;
    let a = document.activeElement;
    if (a && a !== document.body && !(a.closest && a.closest('.ep'))) return;   // a box elsewhere keeps its keys
    if (liveGo(e.shiftKey ? -1 : 1)) e.preventDefault();
  });
})();
