// The Problems tab under the editor: what it shows (app/editor/problems.js), and
// that its count is the one on the button at the right of the editor's tabs.
// app/editor/analysis.js, problems.js and app/panels/bottom.js are loaded
// together on a page made of plain objects: the button is one of them, and the
// test reads its text, the count the student sees. On the example programs and
// broken copies of them, the rows say what the Assemble banner says, line for
// line, with the button's count: after a check, while a line is being typed
// (its errors wait) and after a line added above. With Check while typing off,
// and in an .inc tab, Assemble fills the list, and its rows follow the edits,
// two places changed in one step too. The red numbers are checked as what
// updLn takes (problemsAsmMarks286, liveMarks); their drawing, the keys and the
// terminal beside the list are checked in a browser. So are the banner's
// look, the layouts and the find bar; the banner's going and what the status
// bar and a screen reader get of it (sLog, app/render/core.js), the pointer and
// F8 where the check does not run, the line being typed, the Tab stop's place,
// a row's click and the state a rename, a copy or a delete moves are checked
// here (fileKeyFollow, fileViewsFollow, fileKeyForget and copyOnEdit are taken
// from app/files/dirs.js and app/files/save.js).

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// The page: just what the three files touch
var __made = [];
function fakeEl(tag) {
  var el = {
    tag: tag, hidden: false, textContent: '', dataset: {}, style: {}, className: '', attrs: {},
    setAttribute: function (k, v) { this.attrs[k] = String(v); },
    getAttribute: function (k) { return this.attrs[k]; },
    removeAttribute: function (k) { delete this.attrs[k]; },
    addEventListener: function () {}, appendChild: function (c) { return c; },
    classList: { add: function () {}, remove: function () {}, toggle: function () {} }
  };
  __made.push(el);
  return el;
}
var localStorage = { getItem: function () { return null; }, setItem: function () {}, removeItem: function () {} };
function setTimeout() { return 0; }   // the check's wait: the test runs the check itself
function clearTimeout() {}
var ed = __ed;
__ed.addEventListener = function () {};
__ed.selectionStart = 0;
var openTabs = [], activeTabKey = null;
function fileLabel(key) { return key; }
function updateHighlight() {}
var __hid = 0;
function hideTooltip() { __hid++; }   // counts: the message of F8 or a row hidden
// What app/files/dirs.js and save.js touch: the Markdown view, and an
// example's copy (copyOnEdit), which gets the name copy.asm here.
var mdPinned = null, mdMode = new Map(), __md = 0;
function mdSync() { __md++; }
function uniqueName() { return 'copy.asm'; }
function fsNameTaken() { return false; }
function nameClash() { return false; }
function mineRoot() { return 'local'; }
function addDynamicFile() {}
function renderTabs() {}
// A function of a page file, as it is written there: from its line to the
// first line that is a lone }.
function fnText(path, name) {
  var s = readFile(TEST_ROOT + path) || '', at = s.indexOf('\nfunction ' + name + '(');
  return at < 0 ? '' : s.slice(at, s.indexOf('\n}\n', at) + 3);
}
var __tabBar = fakeEl('div');
document.querySelector = function (s) { return s === '.tab-bar-wrap' ? __tabBar : null; };
document.createElement = fakeEl;
var __byId = document.getElementById;
// The banner, its list, the alert and the status bar, which sLog writes (the
// page's own, below, after the stub that keeps __log).
var __els = {};
['errorBanner', 'errorMsg', 'errorSay', 'log'].forEach(function (id) {
  var e = fakeEl('span');
  e.title = ''; e.hasAttribute = function (k) { return k in this.attrs; };
  __els[id] = e;
});
__els.errorBanner.hidden = true;
document.getElementById = function (id) { return /^(term|prob)/.test(id) ? null : __els[id] || __byId(id); };   // no panel: bottom.js draws nothing
eval(fnText('/app/render/core.js', 'sLog').replace('function sLog(', 'function __pageSLog('));
eval(['errorSayTo', 'errorSay', 'errorBannerHide', 'errorBannerClose'].map(function (n) { return fnText('/app/render/core.js', n); }).join('\n'));
var __stubLog = sLog;
sLog = function (m, err, keep) { __stubLog(m, err); __pageSLog(m, err, keep); };
function bannerNow() { return [__els.errorBanner.hidden ? null : __els.errorMsg.textContent, __els.log.textContent]; }

// Reset (app/main/sim.js) and Upload's check (app/serial/upload.js), as they
// answer, for analysis.js to wrap: a Reset that is run counts, and Upload with
// no file open says A01.
var __resets = 0, __loadedResets = 0, __loaded = true;
function doReset() { __resets++; return doAssemble(); }
// resetLoaded (app/main/sim.js), Reset with no file open: false where no program was loaded.
function resetLoaded() { if (!__loaded) return false; __loadedResets++; return true; }
function assembleForUpload() {
  if (!activeTabKey) { sLog('Error A01: Upload cancelled: no file is open. Open the .asm tab, then Upload and Run.', 1); return false; }
  return doAssemble() === true;
}

// One eval: the three files share their top-level names, as on the page.
// __get and __set reach these let names, which stay inside the eval. Each
// name is written out: an eval inside them does not see the lets in
// JavaScriptCore.
var probLets = ['liveBanner', 'liveAsmTab', 'probAsm286', 'probAt286', 'probDrawnTab286',
  'probDrawnText286', 'probWant286'];
var probGet = probLets.map(function (n) { return 'case "' + n + '": return ' + n + ';'; }).join(' ');
var probSet = probLets.map(function (n) { return 'case "' + n + '": ' + n + ' = value; return;'; }).join(' ');
eval([readFile(TEST_ROOT + '/app/editor/analysis.js'), readFile(TEST_ROOT + '/app/editor/problems.js'),
  readFile(TEST_ROOT + '/app/panels/bottom.js'), fnText('/app/files/dirs.js', 'fileKeyFollow'),
  fnText('/app/files/dirs.js', 'fileViewsFollow'), fnText('/app/files/dirs.js', 'fileKeyForget'),
  fnText('/app/files/save.js', 'copyOnEdit'),
  'function __get(name) { switch (name) { ' + probGet + ' } throw new Error(name); }',
  'function __set(name, value) { switch (name) { ' + probSet + ' } throw new Error(name); }'].join('\n'));

// The button, made by analysis.js: the count it shows, null when hidden.
var badge = __made.filter(function (e) { return e.tag === 'button'; })[0];
function badgeCount() {
  if (!badge || badge.hidden) return null;
  if (badge.dataset.state === 'ok') return 0;
  if (badge.dataset.state === 'err') return parseInt(badge.textContent, 10);
  return badge.dataset.state;
}
// What the Problems tab shows now, from the same functions as on the page.
function shown() { var info = problemsInfo286(); return info ? problemsView(info) : null; }
function texts(v) { return v.rows.map(function (r) { return r.text; }); }
function lineOf(text) { return parseInt(text.slice(5), 10); }
function marksOf(errors) {
  var m = new Map();
  errors.forEach(function (e) { if (!m.has(e.ln)) m.set(e.ln, []); m.get(e.ln).push(e.msg); });
  return m;
}

// Rows and words
var v = problemsView({ marks: marksOf([{ ln: 6, msg: 'Unknown label X' }, { ln: 4, msg: 'first' }, { ln: 4, msg: 'second' }]) });
check('a row a message, by line; a line keeps the order of its messages', texts(v), ['Line 4: first', 'Line 4: second', 'Line 6: Unknown label X']);
check('the line and the message of a row', [v.rows[0].ln, v.rows[0].msg], [4, 'first']);
check('three errors: the label, the name a screen reader reads, no empty text, no note', [v.label, v.name, v.empty, v.note], ['Problems (3)', 'Problems, 3 errors', '', '']);
v = problemsView({ marks: marksOf([{ ln: 2, msg: 'm' }]) });
check('one error', [v.label, v.name], ['Problems (1)', 'Problems, 1 error']);
v = problemsView({ marks: new Map() });
check('no error: a count of 0 and the empty text', [v.label, v.name, v.rows, v.empty], ['Problems (0)', 'Problems, no errors', [], 'No problems']);

// Not checked: no count, and why
function plain(info) { var w = problemsView(info); return [w.label, w.name, w.rows.length, w.empty]; }
check('Check while typing off, no Assemble yet', plain({ off: true }), ['Problems', 'Problems', 0, 'Check while typing is off (Settings, View). Assemble lists the errors here.']);
check('not an .asm tab, or no tab', plain({ na: true }), ['Problems', 'Problems', 0, 'Errors are found while typing in an .asm file.']);
check('too long or too slow to check, no Assemble yet', plain({ stopped: true }), ['Problems', 'Problems', 0, 'Not checked while typing: Assemble lists the errors here.']);
check('not checked yet', plain({ waiting: true }), ['Problems', 'Problems', 0, 'Checking…']);

// Assemble's errors where the check does not run
v = problemsView({ asm: marksOf([{ ln: 3, msg: 'm' }]), why: 'off' });
check('off: the rows of the last Assemble, a count, and a note that says so', [v.label, texts(v), v.note, v.empty],
  ['Problems (1)', ['Line 3: m'], 'Check while typing is off: these are the errors of the last Assemble.', '']);
v = problemsView({ asm: new Map(), why: 'stopped' });
check('too long: an Assemble with no error says so', [v.label, v.rows.length, v.note, v.empty],
  ['Problems (0)', 0, '', 'Not checked while typing: the last Assemble found no errors.']);
v = problemsView({ asm: marksOf([{ ln: 3, msg: 'm' }]), why: 'off', gone: 1 });
check('off: an error on a line changed since: the rows left, and a note that says the changed lines wait', [v.label, texts(v), v.note],
  ['Problems (1)', ['Line 3: m'], 'Check while typing is off: these are the errors of the last Assemble on lines not changed since. Assemble again to check the changed lines.']);
v = problemsView({ asm: new Map(), why: 'off', gone: 2 });
check('off: every error on a line changed since: no count, and no "found no errors"', [v.label, v.name, v.note, v.empty],
  ['Problems', 'Problems', '', 'Check while typing is off: the errors of the last Assemble were on lines changed since. Assemble again to check them.']);

// The examples and broken copies, on the page of plain objects
var seed = 20261207;
function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; }
var BAD = ['MOVV AX,1', 'ADD AL,', 'JMP NOWHERE', 'MOV AL,300H', 'POP CS', 'DB 1,,2', 'LOOP', 'MOV CS,AX', 'X EQU Y'];
function broken(src) {
  var ls = src.split('\n'), k = 1 + rnd(3);
  while (k--) ls.splice(rnd(ls.length + 1), 0, BAD[rnd(BAD.length)]);
  return ls.join('\n');
}
// The banner: Assemble's own message, a line an error, put in the order of the lines.
function bannerOf(s) {
  var a = assemble(s), banner = [];
  __log.forEach(function (m) { if (m.indexOf('ERR: Line ') === 0) banner = banner.concat(m.slice(5).split('\n')); });
  banner.sort(function (x, y) { return lineOf(x) - lineOf(y); });
  return { ok: a.ok, lines: banner };
}
var tabNo = 0;
function openTab(src) {
  var tab = { key: 'probs' + (++tabNo) + '.asm' };
  openTabs = [tab]; activeTabKey = tab.key;
  __ed.value = src; __ed.selectionStart = 0; document.activeElement = null;
  return tab;
}
// The tab's count and the button's agree, and the rows are as many.
function agrees(w) { return !!w && w.label === 'Problems (' + badgeCount() + ')' && w.rows.length === badgeCount(); }

var manifest = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json'));
openTab('');   // Assemble needs an open file (the welcome screen has none)
var tried = 0, withErrors = 0, typed = 0, bad = [];
function fail(what) { if (bad.length < 4) bad.push(what); }
manifest.forEach(function (e, i) {
  var src = readFile(TEST_ROOT + '/examples/' + e.file);
  if (src === null || (IS_JXA && i % 3)) return;   // JavaScriptCore is slow: every third example
  [src, broken(src), broken(src), broken(src), broken(src)].forEach(function (s, k) {
    tried++;
    var banner = bannerOf(s);
    openTab(s);
    liveRun();   // the check, as when typing stops
    var w = shown();
    if (banner.lines.length) withErrors++;
    if (!agrees(w) || JSON.stringify(texts(w)) !== JSON.stringify(banner.lines) || banner.ok === !!badgeCount())
      fail({ file: e.file, copy: k, step: 'checked', rows: w && texts(w), banner: banner.lines, badge: badge.textContent });
    if (!banner.lines.length) return;
    typed++;
    // Typing on the first line with an error: its errors wait, on the button and in the list.
    var first = lineOf(banner.lines[0]), ls = s.split('\n');
    ls[first - 1] += ' ';
    __ed.value = ls.join('\n');
    __ed.selectionStart = ls.slice(0, first).join('\n').length;
    document.activeElement = __ed;
    liveBadge();   // as updLn does at every key
    w = shown();
    var rest = banner.lines.filter(function (t) { return lineOf(t) !== first; });
    if (!agrees(w) || JSON.stringify(texts(w)) !== JSON.stringify(rest)) fail({ file: e.file, copy: k, step: 'typing', rows: w && texts(w), rest: rest, badge: badge.textContent });
    // The check of the typed text, as when typing stops: the line is still being typed.
    liveRun();
    w = shown();
    if (!agrees(w) || JSON.stringify(texts(w)) !== JSON.stringify(rest)) fail({ file: e.file, copy: k, step: 'typed, checked', rows: w && texts(w), rest: rest, badge: badge.textContent });
    __ed.value = s; liveRun();   // typed back, and checked
    // A line added at the top: every row moves down one, before the check runs.
    __ed.value = '\n' + s; __ed.selectionStart = 0;
    liveBadge();
    w = shown();
    var moved = banner.lines.map(function (t) { return 'Line ' + (lineOf(t) + 1) + t.slice(t.indexOf(':')); });
    if (!agrees(w) || JSON.stringify(texts(w)) !== JSON.stringify(moved)) fail({ file: e.file, copy: k, step: 'line above', rows: w && texts(w), moved: moved, badge: badge.textContent });
  });
});
check('every source: the rows are the Assemble banner\'s lines, and the count is the button\'s, after a check, while typing, after the check of the typed text and after a line added above', bad, []);
check('sources tried, some with errors, and typed on', [tried > 40, withErrors > tried / 2, typed === withErrors], [true, true, true]);

// The assembler gives one message a line; a check that gave two would count two
// on the button and in the list.
var two = openTab('ORG 0100H\nX');
two.ana = { src: __ed.value, result: { errors: [{ ln: 2, msg: 'first' }, { ln: 2, msg: 'second' }] } };
liveBadge();
check('two messages on one line: two on the button, two rows', [badgeCount(), texts(shown())], [2, ['Line 2: first', 'Line 2: second']]);

// liveSame: the lines a shortest edit keeps
// On random texts of a few kinds of line and random edits: every kept line is
// the same text, in the same order, as many as the longest common subsequence;
// null only when more lines differ than allowed.
function lcsLength(a, b) {
  var row = [], i, j;
  for (j = 0; j <= b.length; j++) row.push(0);
  for (i = a.length - 1; i >= 0; i--) {
    var next = [0];
    for (j = b.length - 1; j >= 0; j--) next.unshift(0);
    for (j = b.length - 1; j >= 0; j--) next[j] = a[i] === b[j] ? row[j + 1] + 1 : Math.max(row[j], next[j + 1]);
    row = next;
  }
  return row[0];
}
var sameBad = [], sameNull = 0;
for (var t = 0; t < 400; t++) {
  var la = [], n = rnd(16), lb, ops;
  while (n--) la.push('L' + rnd(5));
  lb = la.slice(); ops = rnd(5);
  while (ops--) { var at = rnd(lb.length + 1), op = rnd(3); if (op === 0) lb.splice(at, 0, 'L' + rnd(5)); else if (op === 1) lb.splice(at, 1); else lb[at] = 'X'; }
  var cap = rnd(3) ? 200 : rnd(6), same = liveSame(la, lb, cap), L = lcsLength(la, lb);
  if (same === null) { sameNull++; if (la.length + lb.length - 2 * L <= cap) sameBad.push([la, lb, cap, 'null']); continue; }
  var px = -1, py = -1, pairs = Array.from(same).sort(function (p, q) { return p[0] - q[0]; });
  pairs.forEach(function (p) { if (la[p[0]] !== lb[p[1]] || p[0] <= px || p[1] <= py) sameBad.push([la, lb, p]); px = p[0]; py = p[1]; });
  if (same.size !== L) sameBad.push([la, lb, same.size, L]);
}
check('liveSame on 400 random edits: the same lines, in order, as many as the longest common part; null only past the limit', [sameBad.slice(0, 2), sameNull > 0], [[], true]);

// Check while typing off: Assemble fills the list
var three = 'ORG 0100H\nSTART: MOV AL,5\n  MOVV BX,1\n  ADD AL,\n  JMP NOWHERE\n  HLT';
openTab(three);
setLiveCheck(false);
check('off: no button, and the list waits for Assemble', [badgeCount(), shown().empty], [null, 'Check while typing is off (Settings, View). Assemble lists the errors here.']);
var b3 = bannerOf(three);
check('off: after Assemble, the rows are the banner\'s lines, with the note', [texts(shown()), shown().label, shown().note],
  [b3.lines, 'Problems (3)', 'Check while typing is off: these are the errors of the last Assemble.']);
// Lines added above move the rows and the red numbers (problemsAsmMarks286 is
// what updLn marks); a line changed since leaves both until the next Assemble.
var offTab = activeTabKey;
__ed.value = '\n\n' + three;
check('off: two lines added at the top move every row, and the lines updLn marks red, down two', [texts(shown()), Array.from(problemsAsmMarks286().keys())],
  [b3.lines.map(function (t) { return 'Line ' + (lineOf(t) + 2) + t.slice(t.indexOf(':')); }), b3.lines.map(function (t) { return lineOf(t) + 2; })]);
__ed.value = '\n\n' + three.replace('  ADD AL,', '  ADD AL,1');
check('off: the line changed since leaves the list and the red lines; the errors above and below it stay', [texts(shown()), problemsAsmMarks286().has(lineOf(b3.lines[1]) + 2)],
  [[b3.lines[0], b3.lines[2]].map(function (t) { return 'Line ' + (lineOf(t) + 2) + t.slice(t.indexOf(':')); }), false]);
// One step that changes two places (an Undo of quick edits, Replace All): the
// error on the line between them, which did not change, stays.
bannerOf(three);
__ed.value = three.replace('ORG 0100H', '; top').replace('  HLT', '  NOP');
check('off: one step changes the first and the last line: the three rows between stay, with their red lines',
  [texts(shown()), Array.from(problemsAsmMarks286().keys())], [b3.lines, b3.lines.map(lineOf)]);
__ed.value = '\n' + three.replace('  ADD AL,', '  ADD AL,1');
check('off: one step adds a line at the top and changes a line below: the rows above and below that line move down one',
  [texts(shown())], [[b3.lines[0], b3.lines[2]].map(function (t) { return 'Line ' + (lineOf(t) + 1) + t.slice(t.indexOf(':')); })]);
// The message a row showed goes when the text moves on without typing (Undo,
// Redo, another workbench86 tab): no input event hides it then.
bannerOf(three);
problemsAsmMarks286();
var hid0 = __hid;
problemsAsmMarks286();
var hidSame = __hid - hid0;
__ed.value = '\n' + three;
problemsAsmMarks286();
check('off: a row\'s message is hidden when the text changes with no typing, not while it stays', [hidSame, __hid - hid0], [0, 1]);
// The banner goes at the first edit with the check off too, as with it on:
// its line numbers are those of the text it assembled. The status bar shows
// how many and the first, its tooltip the same (a screen reader takes the
// tooltip for its name), and keeps the whole list apart (A02 reads it); it
// goes with the banner.
function msgOf(t) { return t.slice(t.indexOf(': ') + 2); }
var sum3 = '3 errors. ' + b3.lines[0];
bannerOf(three);
var bannerThen = bannerNow(), tipThen = [__els.log.title, __els.log.whole];
problemsAsmMarks286();
var bannerSame = bannerNow();
__ed.value = '\n' + three;
problemsAsmMarks286();
check('off: the banner of an Assemble with errors, and the status bar\'s count and first error (its tooltip too, the list kept apart), stay while the text stays and go at the first edit',
  [bannerThen, tipThen, bannerSame, bannerNow(), __get('liveBanner')],
  [[b3.lines.join('\n'), sum3], [sum3, b3.lines.join('\n')], [b3.lines.join('\n'), sum3], [null, ''], null]);
// The red numbers keep their messages: the pointer on one (liveShownMarks, as
// updLn) and F8 read the errors of the last Assemble at their lines now.
var f8To = [], showLine0 = liveShowLine;
liveShowLine = function (ln, text) { f8To.push([ln, text]); };
__ed.selectionStart = 0;
var f8Took = [liveGo(1), liveGo(-1)];
check('off: after an edit, the pointer on a red number or its code, and F8 and Shift+F8, give the Assemble\'s messages at their lines now',
  [Array.from(liveShownMarks().keys()), liveShownMarks().get(4), liveMessageAt(4, 2), f8Took, f8To],
  [[4, 5, 6], [msgOf(b3.lines[0])], msgOf(b3.lines[0]), [true, true], [[4, msgOf(b3.lines[0])], [6, msgOf(b3.lines[2])]]]);
// Back to the text it assembled (an Undo): every error of that Assemble again.
bannerOf(three);
__ed.value = three.replace('MOVV BX,1', 'MOVV BX,1X');
var oneGone = shown().rows.length;
__ed.value = three;
check('off: an Undo back to the assembled text brings back its rows, its red numbers and the plain note',
  [oneGone, texts(shown()), Array.from(problemsAsmMarks286().keys()), shown().note],
  [2, b3.lines, b3.lines.map(lineOf), 'Check while typing is off: these are the errors of the last Assemble.']);
// Each error's line typed on, still wrong: Problems does not say the program
// is clean.
bannerOf(three);
__ed.value = three.split('\n').map(function (l, i) { return b3.lines.some(function (t) { return lineOf(t) === i + 1; }) ? l + ' ; check' : l; }).join('\n');
check('off: every error\'s line changed since: no row, no count, and words that say to Assemble again',
  [shown().rows.length, shown().label, shown().empty],
  [0, 'Problems', 'Check while typing is off: the errors of the last Assemble were on lines changed since. Assemble again to check them.']);
openTab('ORG 0100H\n  HLT');
check('off: another tab has no Assemble of its own, no red numbers from it, and F8 is not taken there', [shown().empty, problemsAsmMarks286(), liveGo(1)],
  ['Check while typing is off (Settings, View). Assemble lists the errors here.', null, false]);
liveShowLine = showLine0;
setLiveCheck(true);

// An .inc or .txt tab: Assemble takes it, the check does not. Its Assemble
// (and an upload refused for it, A02) fills the list.
openTabs = [{ key: 'macros.inc' }]; activeTabKey = 'macros.inc';
__ed.value = three;
liveBadge();
check('an .inc tab before Assemble: no count, errors are found in .asm files', [badgeCount(), shown().label, shown().empty], [null, 'Problems', 'Errors are found while typing in an .asm file.']);
bannerOf(three);
check('an .inc tab after Assemble: its rows, with a note', [texts(shown()), shown().label, shown().note],
  [b3.lines, 'Problems (3)', 'Only .asm files are checked while typing: these are the errors of the last Assemble.']);
check('an .inc tab after Assemble: updLn takes the red lines from that Assemble', [liveMarks(), Array.from(problemsAsmMarks286().keys())], [null, b3.lines.map(lineOf)]);

// Assemble refused in a .md tab (and Reset, which assembles) leaves the .inc tab's
// rows and red lines as they were.
var fileType = currentFileType;
openTabs = [{ key: 'macros.inc' }, { key: 'notes.md' }]; activeTabKey = 'notes.md';
currentFileType = function () { return 'md'; };
var refused = assemble('# notes');
currentFileType = fileType;
activeTabKey = 'macros.inc'; __ed.value = three;
check('a refused Assemble in a .md tab: the .inc tab keeps its rows and the red lines updLn takes',
  [refused.ok, texts(shown()), liveMarks(), Array.from(problemsAsmMarks286().keys())], [false, b3.lines, null, b3.lines.map(lineOf)]);

// The line of the cursor
// Its errors wait while it is typed on (above), not when another tab changes
// a line far from it.
openTab(three);
liveRun();
__ed.selectionStart = three.indexOf('MOVV'); document.activeElement = __ed;
__ed.value = three + '\n; from another tab';
liveBadge();
var farOff = Array.from(liveMarks().keys());
__ed.value = three.replace('MOVV BX,1', 'MOVV BX,1 ') + '\n; from another tab';
liveBadge();
liveRun();   // and checked, as when typing stops: still being typed
check('on: another tab changes a line far from the cursor: the errors of the cursor\'s line stay; typed on, they wait, after the check too',
  [farOff, Array.from(liveMarks().keys())], [b3.lines.map(lineOf), b3.lines.map(lineOf).filter(function (l) { return l !== 3; })]);
// The line being typed moves down when another tab adds a line above it: it
// stays unmarked, and the error now on its old number shows.
openTab(three);
liveRun();
document.activeElement = __ed;
var typedAdd = three.replace('  ADD AL,', '  ADD AL, ');
__ed.value = typedAdd; __ed.selectionStart = typedAdd.indexOf('ADD AL, ') + 8;
liveBadge(); liveRun();
var typing = Array.from(liveMarks().keys());
__ed.value = '\n' + typedAdd; __ed.selectionStart += 1;
liveBadge(); liveRun();
check('on: another tab adds a line above the line being typed: that line stays unmarked, the error above it shows',
  [typing, Array.from(liveMarks().keys())], [[3, 5], [4, 6]]);
document.activeElement = null;
// Where a change is, against the cursor's line: a Backspace at its end and a
// character deleted at its start reach it; a change on another line does not.
check('a change reaches the cursor\'s line: a Backspace at its end, a character deleted at its start; not one on another line',
  [liveEditReaches('MOV AX,1\nNOP', 'MOV AX,\nNOP', 7), liveEditReaches('NOP\n; MOVV', 'NOP\n MOVV', 4), liveEditReaches('NOP\nNOP\nX', 'NOP\nNOP\nY', 2)],
  [true, true, false]);

// The Tab stop of the list
// Rows of one message on lines 3, 5 and 7, the stop on line 5. Its line typed
// on: the row goes and the stop waits on another; the row back: the stop too.
var orr = 'ORG 0100H\nX: NOP\n  ORR AX,1\n  NOP\n  ORR AX,1\n  NOP\n  ORR AX,1\n  HLT';
function rowsAt(lines) { return lines.map(function (ln) { return { ln: ln, msg: 'M' }; }); }
function stopAt(ln) { return { ln: ln, msg: 'M' }; }
openTab(orr);
__set('probDrawnText286', null); __set('probWant286', null);
probPlaceStop286(rowsAt([3, 5, 7]), null);
__set('probAt286', 1);
var orrLs = orr.split('\n'), stops = [];
orrLs[4] += ' ';
__ed.value = orrLs.join('\n');
probPlaceStop286(rowsAt([3, 7]), stopAt(5)); stops.push(__get('probAt286'));
__ed.value = '\n' + orrLs.join('\n');   // a line at the top while it waits: its line moves on
probPlaceStop286(rowsAt([4, 8]), stopAt(4)); stops.push(__get('probAt286'));
probPlaceStop286(rowsAt([4, 6, 8]), stopAt(4)); stops.push(__get('probAt286'), __get('probWant286'));
check('the Tab stop: its row gone, it waits on another; back, the stop is back, also after a line added above meanwhile', stops, [0, 0, 1, null]);
// 300 rows of one message, the stop on line 7; a change of 111 lines around it
// is too large to follow, so rows 2-112 wait for the next check.
var many = [], manyLs = [];
for (var i = 1; i <= 300; i++) { many.push(i); manyLs.push('  MOVV AX,1'); }
openTab(manyLs.join('\n'));
probPlaceStop286(rowsAt(many), null);
__set('probAt286', 6);
for (i = 1; i <= 111; i++) manyLs[i] = '  MOVV AX,9';
__ed.value = manyLs.join('\n');
stops = [];
probPlaceStop286(rowsAt([1].concat(many.slice(112))), stopAt(7)); stops.push(__get('probAt286'));
probPlaceStop286(rowsAt(many), stopAt(1)); stops.push(__get('probAt286'));
check('the Tab stop: after a change too large to follow, back on its row when the check brings it back', stops, [0, 6]);
// Another tab: the stop goes to the row of its message nearest the line it
// was on, not by the error wanted in the tab before (line 9 here), and that
// line, of the tab before, is not wanted in this one.
openTab(orr);
probPlaceStop286(rowsAt([3, 5, 7]), null);
__set('probAt286', 1);
__set('probWant286', stopAt(9));
openTab('ORG 0100H\n  ORR AX,1\n  NOP\n  NOP\n  NOP\n  NOP\n  NOP\n  NOP\n  ORR AX,1');
probPlaceStop286(rowsAt([2, 9]), stopAt(5));
var otherTab = [__get('probAt286'), __get('probWant286')];
// The want goes when a row is clicked, or the button opens Problems.
var showLine1 = liveShowLine;
liveShowLine = function () {};
__set('probWant286', stopAt(9));
probGo286({ dataset: { line: '2' }, lastChild: { textContent: 'M' } });
var afterClick = __get('probWant286');
__set('probWant286', stopAt(9));
showProblems286();
liveShowLine = showLine1;
check('the Tab stop in another tab: placed by the row it was on, not by the error wanted in that tab, and with no want from it; a click and the button take a want away',
  [otherTab, afterClick, __get('probWant286')], [[0, null], null, null]);

// A click on a row
// Another tab adds two lines at the top while the row is pressed (the list
// waits for the click): it goes to the error's line now. Its line changed
// too: it goes nowhere.
var wentTo = null, showLine = liveShowLine;
liveShowLine = function (ln, text) { wentTo = [ln, text]; };
var q = 'ORG 0100H\nX: NOP\n  MOVV BX,1\n  ADD AL,\n  JMP NOWHERE\n  HLT';
openTab(q);
setLiveCheck(false);
probPlaceStop286(rowsAt([3, 4, 5]), null);
var pressed = { dataset: { line: '5' }, lastChild: { textContent: 'Unknown label NOWHERE' } };
__ed.value = '\n\n' + q;
probGo286(pressed);
var clicks = [wentTo];
wentTo = null;
__ed.value = q.replace('JMP NOWHERE', 'JMP NOWHERE2');
probGo286(pressed);
clicks.push(wentTo);
check('a row clicked while another tab changes the text: its error\'s line now; nowhere when that line changed', clicks,
  [[7, 'Unknown label NOWHERE'], null]);
liveShowLine = showLine;
setLiveCheck(true);

// A rename, an example's copy, a delete
// The rows of the last Assemble, its red numbers, the Markdown view and the
// text the Tab stop follows go with a rename (fileKeyFollow) and an example's
// copy (copyOnEdit), and go when the file is deleted (fileKeyForget).
function heldBy() {
  var a = __get('probAsm286');
  return [a && a.tab, __get('liveAsmTab'), __get('probDrawnTab286'), Array.from(mdMode.keys()).join(), mdPinned];
}
openTabs = [{ key: 'old.inc' }]; activeTabKey = 'old.inc'; __ed.value = three;
bannerOf(three);
probPlaceStop286(rowsAt([3]), null);
mdMode.set('old.inc', 'text'); mdPinned = 'old.inc';
fileKeyFollow('old.inc', 'new.inc');
check('a rename: the rows, the red numbers, the Markdown view and the Tab stop\'s text go with the file', heldBy().concat(activeTabKey),
  ['new.inc', 'new.inc', 'new.inc', 'new.inc', 'new.inc', 'new.inc']);
var bannerKeys = [__get('liveBanner') && __get('liveBanner').key];
fileKeyForget('other.inc');
var otherKept = heldBy();
bannerKeys.push(__get('liveBanner') && __get('liveBanner').key);
fileKeyForget('new.inc');
bannerKeys.push(__get('liveBanner'));
check('a delete: all of it goes, the pinned pane at once; another file\'s delete leaves it', [otherKept, heldBy(), __get('probDrawnText286'), __md],
  [['new.inc', 'new.inc', 'new.inc', 'new.inc', 'new.inc'], [null, null, null, '', null], null, 1]);
check('a delete: the Assemble banner of the file goes too; another file\'s delete leaves it', bannerKeys, ['new.inc', 'new.inc', null]);
openTabs = [{ key: 'PA01: Subtract byte' }]; activeTabKey = 'PA01: Subtract byte'; __ed.value = three;
bannerOf(three);
probPlaceStop286(rowsAt([3]), null);
mdMode.set('PA01: Subtract byte', 'text');
copyOnEdit();
check('an example\'s copy takes its rows, red numbers, Markdown view and the Tab stop\'s text', heldBy().concat(activeTabKey),
  ['copy.asm', 'copy.asm', 'copy.asm', 'copy.asm', null, 'copy.asm']);
mdMode.clear();

// The Assemble banner, the status bar, and what is read out
// redraw: what updLn does at every key and at a tab switch (app/main/editor.js).
function redraw() { if (!liveMarks()) problemsAsmMarks286(); liveBadge(); }
// What a screen reader is told: the status bar's short line, once and
// politely, in one live region (errorSayTo): the status bar where it is one
// itself (as this tree's index.html has it, or not), #errorSay otherwise.
// Timers run here when the test says: the 30 ms after which #errorSay gets the
// line, emptied first so that the same line is read again.
var html = readFile(TEST_ROOT + '/index.html') || '', logLive = /id="log"[^>]*aria-live="polite"/.test(html);
var timers = [], timer0 = setTimeout, clear0 = clearTimeout;
setTimeout = function (f, ms) { if (ms !== 30) return 0; timers.push(f); return timers.length; };   // the check's wait stays the test's
clearTimeout = function (n) { if (n) timers[n - 1] = null; };
function runTimers() { var t = timers; timers = []; t.forEach(function (f) { if (f) f(); }); }
function pending() { return timers.filter(Boolean).length; }
function liveAs(on) { if (on) __els.log.setAttribute('aria-live', 'polite'); else __els.log.removeAttribute('aria-live'); }
function sayName() { var t = errorSayTo(); return t === __els.log ? 'log' : t === __els.errorSay ? 'errorSay' : null; }
liveAs(!logLive);
var sayOther = sayName();
liveAs(logLive);
check('a screen reader is told in one polite live region: the status bar where it is one (as in this tree), #errorSay otherwise, whose role is status',
  [sayName(), sayOther, (/id="errorSay"[^>]*role="(\w+)"/.exec(html) || [])[1]], [logLive ? 'log' : 'errorSay', logLive ? 'errorSay' : 'log', 'status']);
function said() { return errorSayTo().textContent; }
var focusTo = null;
__ed.getClientRects = function () { return [1]; };
__ed.focus = function () { focusTo = 'ed'; };
// The same steps with the status bar live and not: this tree's way, and the
// other tree's, so that both paths of errorSay are run in each. A page never
// changes its way, so what the other way left in #errorSay is emptied here.
function toldIn(live) {
  liveAs(live); focusTo = null; __els.errorSay.textContent = '';
  openTab(three);
  bannerOf(three);
  var told = [pending(), said()];
  runTimers();
  told.push(said());
  errorBannerClose();
  var closed = [__els.errorSay.textContent, __els.log.textContent, __els.errorBanner.hidden, focusTo];
  bannerOf(three);
  told.push(said(), pending());
  runTimers();
  told.push(said());
  return [told, closed];
}
function toldWant(live) { return [live ? [0, sum3, sum3, sum3, 0, sum3] : [1, '', sum3, '', 1, sum3], ['', '', true, 'ed']]; }
var toldOther = toldIn(!logLive), toldHere = toldIn(logLive);
check('the line once, read again after the banner\'s x empties it (the editor gets the focus back), the same line at the next Assemble; with the status bar live and not',
  [toldHere, toldOther], [toldWant(logLive), toldWant(!logLive)]);
// It goes when the errors are gone, at the first edit and when another file
// comes to the front; another error is told as it is.
bannerOf(three); runTimers();
assemble('ORG 0100H\n  HLT'); runTimers();
var gone = [__els.errorSay.textContent, __els.errorBanner.hidden];
openTab(three); bannerOf(three); runTimers();
__ed.value = three + '\n'; redraw(); runTimers();
gone.push(__els.errorSay.textContent, __els.log.textContent);
var ccc = openTab(three); bannerOf(three); runTimers();
openTabs = [ccc, { key: 'dee.asm' }]; activeTabKey = 'dee.asm'; __ed.value = 'ORG 0100H\n  HLT'; redraw(); runTimers();
gone.push(__els.errorSay.textContent, __els.log.textContent);
sLog('Line 10: Unknown name ALX', 1); runTimers();
var one = [__els.log.textContent, __els.log.title, said()];
check('the line goes when the errors are gone, at the first edit, when another file comes to the front; one error is told as it is, with no count',
  [gone, one], [['', true, '', '', '', ''], ['Line 10: Unknown name ALX', 'Line 10: Unknown name ALX', 'Line 10: Unknown name ALX']]);
// No file in front any more (the last tab closed): the banner and its status
// bar line go too.
ccc = openTab(three); bannerOf(three); runTimers();
openTabs = []; activeTabKey = null; redraw(); runTimers();
check('the banner and the status bar\'s line go when no file is left in front', [bannerNow(), __els.errorSay.textContent], [[null, ''], '']);
// Another message since stays at the edit: Go to Definition's word in the
// status bar, a file not saved in the banner. A refused Assemble's (a Markdown
// file) is of that file: it goes when the file assembled before comes back to
// the front, and at its own first edit.
var aaa = openTab(three);
bannerOf(three);
sLog('Put the cursor on a name first.', 0, true);
__ed.value = three + '\n'; redraw(); runTimers();
var afterWord = bannerNow().concat(__els.errorSay.textContent);   // a screen reader's line goes with the banner
aaa = openTab(three);
bannerOf(three);
sLog('Not saved.', 1);
__ed.value = three + '\n'; redraw(); runTimers();
var notSaved = bannerNow();
aaa = openTab(three);
bannerOf(three);
openTabs = [aaa, { key: 'notes.md' }]; activeTabKey = 'notes.md'; __ed.value = '# notes';
currentFileType = function () { return 'md'; };
assemble('# notes');
var refusedSays = bannerNow()[0];
activeTabKey = aaa.key; __ed.value = three; redraw();
var backInAsm = bannerNow();
activeTabKey = 'notes.md'; assemble('# notes');
setLiveCheck(false);
__ed.value = '# notes\n'; redraw();
var mdEdited = bannerNow();
setLiveCheck(true);
currentFileType = fileType;
check('an Assemble\'s banner goes at the first edit, and a screen reader\'s line with it, but not another message since (Go to Definition\'s, a file not saved); a refused Assemble\'s (a Markdown file) goes when another file comes to the front, and at its own file\'s first edit with the check off too',
  [afterWord, notSaved, refusedSays !== null, backInAsm, mdEdited], [[null, 'Put the cursor on a name first.', ''], ['Not saved.', 'Not saved.'], true, [null, ''], [null, '']]);
// An Upload refused for errors (A02, app/serial/upload.js): its line, then the
// list. The status bar has that line, how many and the first; the banner the
// whole list; both go at the first edit, as the Assemble's. A screen reader is
// told once, the A02 line with how many and the first.
aaa = openTab(three);
bannerOf(three);
var a02 = 'Error A02: Upload cancelled. Fix the assembler errors first:';
sLog(a02 + '\n' + __els.log.whole, 1);
var a02Shown = [__els.log.textContent, __els.errorMsg.textContent, pending()];
runTimers();
a02Shown.push(said());
__ed.value = three + '\n'; redraw();
check('an Upload refused for errors (A02): the status bar has its line, how many and the first, the banner all of them, a screen reader that line once; all go at the first edit',
  [a02Shown, bannerNow()], [[a02 + ' ' + sum3, a02 + '\n' + b3.lines.join('\n'), logLive ? 0 : 1, a02 + ' ' + sum3], [null, '']]);
// Another file in front: the banner and its status bar line go, and stay gone
// back in that file.
aaa = openTab(three);
bannerOf(three);
openTabs = [aaa, { key: 'bee.asm' }]; activeTabKey = 'bee.asm'; __ed.value = 'ORG 0100H\n  HLT';
redraw();
var overBee = bannerNow();
activeTabKey = aaa.key; __ed.value = three; redraw();
check('the banner and the status bar\'s copy go when another file comes to the front, and stay gone back in that file',
  [overBee, bannerNow()], [[null, ''], [null, '']]);
// The banner is of a file: closed and opened again (another tab object), its
// first edit takes the banner away; a rename keeps it until then.
aaa = openTab(three);
bannerOf(three);
openTabs = [{ key: aaa.key }];
redraw();   // the first look of the tab opened again
__ed.value = '\n' + three; redraw();
var reopened = bannerNow();
aaa = openTab(three);
bannerOf(three);
fileKeyFollow(aaa.key, 'renamed.asm'); redraw();
var renamed = bannerNow()[0] !== null;
__ed.value = '\n' + three; redraw();
check('a file closed and opened again loses its banner at its first edit; a renamed one keeps it until then',
  [reopened, renamed, bannerNow()], [[null, ''], true, [null, '']]);
// No file open (the welcome screen): Assemble says so, and the program loaded
// stays. So does Upload (A01). Reset starts the program loaded again without
// an Assemble, and where none was loaded, says so. Each message goes when a
// file comes to the front (opened, or made).
openTab('ORG 0100H\n  MOV AX,1\n  HLT');
assemble('ORG 0100H\n  MOV AX,1\n  HLT');
var loaded = pLen;
openTabs = []; activeTabKey = null;
var noFile = assemble('ORG 0100H\n  NOP\n  NOP\n  NOP\n  HLT');
check('no file open: Assemble says to open one, and the program loaded stays', [noFile.ok, __log, pLen, loaded > 0], [false, ['ERR: Open a file to assemble it.'], loaded, true]);
redraw();
var keptNoFile = bannerNow();
openTab('ORG 0100H\n  HLT'); redraw();
var opened = [bannerNow()];
openTabs = []; activeTabKey = null; redraw();
var upNoFile = assembleForUpload();
var upSays = bannerNow()[0];
openTab('ORG 0100H\n  HLT'); redraw();
opened.push(bannerNow());
openTabs = []; activeTabKey = null; redraw();
__log = [];
var resets = __resets;
doReset();
var resetSays = [__resets - resets, __loadedResets, __log.slice(), bannerNow()[0]];
__loaded = false;
doReset();
resetSays.push(__resets - resets, __loadedResets, __log.slice(), pLen, bannerNow()[0]);
__loaded = true;
openTab('ORG 0100H\n  HLT'); redraw();
opened.push(bannerNow());
check('no file open: Upload says A01 and Reset starts the program loaded again without an Assemble, or says none is loaded; each message stays while no file is open, and goes when one comes to the front (before, Reset reset nothing)',
  [keptNoFile, upNoFile, /^Error A01: .*no file is open/.test(upSays), resetSays, opened],
  [['Open a file to assemble it.', 'Open a file to assemble it.'], false, true,
   [0, 1, [], null, 0, 1, ['ERR: Nothing was reset: no program is loaded. Open a file to assemble it.'], loaded, 'Nothing was reset: no program is loaded. Open a file to assemble it.'],
   [[null, ''], [null, ''], [null, '']]]);
// F8 says why it does not move where nothing is marked: no error found by the
// check; not checked (a file too long or too slow), with no Assemble; the
// check off, after an Assemble with no error. A stopped file's Assemble
// errors are F8's, not the check's.
var sayEl = __made.filter(function (e) { return e.tag === 'div' && e.attrs['aria-live'] === 'polite'; })[0];
function f8Says() { sayEl.textContent = ''; var took = liveGo(1); runTimers(); return [took, sayEl.textContent]; }
var f8 = [], f8Lines = [], showLine2 = liveShowLine;
liveShowLine = function (ln) { f8Lines.push(ln); };
var clean = 'ORG 0100H\n  MOV AX,1\n  HLT';
var ttt = openTab(clean); redraw(); liveRun();
f8.push(f8Says());
ttt = openTab(clean); ttt.liveSlow = true;
f8.push(f8Says());
ttt = openTab(three); ttt.liveSlow = true;
bannerOf(three);
__ed.selectionStart = 0;
var stoppedTook = liveGo(1);
setLiveCheck(false);
openTab(clean); assemble(clean);
f8.push(f8Says());
setLiveCheck(true);
liveShowLine = showLine2;
check('F8 where nothing is marked: "No errors", "Not checked while typing" (no Assemble), "No errors marked" (check off, a clean Assemble); in a stopped file, the Assemble\'s errors',
  [f8, stoppedTook, f8Lines], [[[true, 'No errors'], [true, 'Not checked while typing: Assemble checks it'], [true, 'No errors marked: Assemble checks the text']], true, [lineOf(b3.lines[0])]]);
setTimeout = timer0; clearTimeout = clear0;

report('problems');
