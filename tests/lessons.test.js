// The lessons (app/lessons/data.js): their two rules, and each lesson taken
// through the assembler and the CPU.
//
// The rules: one step gives one new thing, and a step uses only what it or a step
// before it gave. The way through: here the student is a script that opens the
// program, steps, goes back, edits, assembles and steps, also at the wrong time.
// The lesson must move on only when the step is done, and the numbers in its
// sentences must be the ones the CPU gives. The balloon and the ring
// (app/lessons/ui.js) are the page's.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
var L = new Function(readFile(TEST_ROOT + '/app/lessons/data.js') + '\nreturn { LESSONS: LESSONS, lessonNow: lessonNow, lessonNumber: lessonNumber, lessonLoaded: lessonLoaded, lessonFilesNow: lessonFilesNow, lessonStill: lessonStill, lessonAhead: lessonAhead };')();
var UI = readFile(TEST_ROOT + '/app/lessons/ui.js'), PAGE = readFile(TEST_ROOT + '/index.html'), PANELS = readFile(TEST_ROOT + '/app/panels/layout.js') + readFile(TEST_ROOT + '/app/panels/board.js');

// What a sentence may name only once a step has taught it: every instruction,
// register and flag, the buttons, and words with a meaning of their own here.
var WORDS = ['processor', 'Step', 'Back', 'Fwd', 'Run', 'Reset', 'Assemble', 'Pause', 'Max', 'instruction', 'register', 'memory', 'byte', 'hex', 'assembler',
  'simulator', 'machine code', 'breakpoint', 'comment', 'label', 'komut', 'bellek', 'bayt', 'yorum', 'etiket', 'editor', 'Explorer', 'Debug',
  'F8', 'Problems', 'Ctrl+Enter', 'Ctrl+click', 'status bar', 'Current instruction', 'JMP short',
  'Step out', 'Back out', 'Step over', 'Next iteration', 'loop', 'hardware', 'Download', 'Ctrl+S', 'baud', 'start bit', 'data bit', 'stop bit', 'frame', '8N2',
  'Device', 'monitor', 'Terminal', 'Upload and Run', 'segment', 'offset', 'U01', 'Simulate anyway', 'Copy'];
var TURKISH = { 'simülatör': 'simulator', 'makine kodu': 'machine code', 'editör': 'editor', 'durum çubuğu': 'status bar' };
function names(text) {
  var plain = text.replace(/\*\*/g, '');
  for (var t in TURKISH) plain = plain.replace(t, TURKISH[t]);
  return (plain.match(/\b[A-Z]{2,}\b/g) || []).concat(WORDS.filter(function (w) { return plain.indexOf(w) >= 0; }))
    .filter(function (w, i, all) { return all.indexOf(w) === i; });
}
function sentences(s) { return [s.say, s.then, s.stray].filter(Boolean); }

var known = [];   // what the lessons before gave, too
L.LESSONS.forEach(function (l) {
  var twice = [], early = [], labels = ((l.program || '').match(/^\w+(?=:)/gm) || []);   // the names the program itself gives
  l.steps.forEach(function (s, i) {
    if (s.teaches && known.indexOf(s.teaches) >= 0) twice.push(i + 1);
    var own = s.teaches ? [s.teaches] : [];
    sentences(s).forEach(function (t) { t.forEach(function (one) {
      names(one).forEach(function (w) { if (known.concat(own, labels, s.sees || []).indexOf(w) < 0) early.push([i + 1, w]); });
    }); });
    known = known.concat(own);
  });
  check(l.id + ': every step says what it teaches, one thing or nothing', l.steps.filter(function (s) {
    return s.teaches !== null && !(typeof s.teaches === 'string' && /^[\w +]+$/.test(s.teaches));
  }).length, 0);
  check(l.id + ': no step teaches a thing again', twice, []);
  check(l.id + ': no sentence names what no step has taught yet', early, []);
  check(l.id + ': what is taught by its name is named in that step', l.steps.filter(function (s) {
    return /^[A-Z]/.test(s.teaches || '') && !sentences(s).some(function (both) { return both.every(function (t) { return names(t).indexOf(s.teaches) >= 0; }); });
  }).length, 0);
  check(l.id + ': its program uses only the taught names', names(l.program || '').filter(function (w) { return known.concat(labels).indexOf(w) < 0; }), []);
  check(l.id + ': no sentence is over 90 characters, no step says over two', l.steps.filter(function (s) {
    return sentences(s).some(function (t) { return t.some(function (one) {
      var parts = one.split(/[.:] /); return parts.length > 3 || parts.some(function (p) { return p.length > 90; });
    }); });
  }).length, 0);
  check(l.id + ': every sentence is there in English and in Turkish, with the same marked words', l.steps.filter(function (s) {
    var marks = function (t) { return (t.match(/\*\*[^*]+\*\*/g) || []).sort().join(); };
    return sentences(s).some(function (t) {
      return t.length !== 2 || !t[0] || !t[1] || t[0] === t[1] || marks(t[0]) !== marks(t[1]) ||
        t.join('').split('**').length % 2 !== 1;
    });
  }).length, 0);
  check(l.id + ': every place it marks is one ui.js knows', l.steps.filter(function (s) {
    return [s.at, s.also].some(function (p) { return p && UI.indexOf('\n  ' + p + ': ') < 0; }) || (s.then && !l.drawn && UI.indexOf('\n  ' + s.look + ': ') < 0);
  }).length, 0);
});
check('a button of the balloon with its own name is named in the sentence before it', L.LESSONS.map(function (l) { return l.steps.filter(function (s) { return s.btn && !s.say.every(function (t, i) { return t.indexOf(s.btn[i]) > 0; }); }).length; }).filter(Boolean), []);
check('the names check sees an instruction, a register and a word', names('**SUB** takes BX, see memory'), ['SUB', 'BX', 'memory']);
check('every line of a program is a place, for the ring around all of it', L.LESSONS.filter(function (l) {
  return l.program && l.program.trim().split('\n').some(function (t, i) { return UI.indexOf('\n  line' + (i + 1) + ': ') < 0; });
}).length, 0);
var ids = (UI.match(/getElementById\('([^']+)'\)/g) || []).map(function (m) { return m.slice(16, -2); });
check('the page has the elements the lesson uses', [ids.length > 5, ids.filter(function (id) { return (PAGE + PANELS).indexOf('id="' + id + '"') < 0; })], [true, []]);

// The program's number, in the ways a student may write it.
var P = L.LESSONS[0].program;
check('the number on line 2', [P, P.replace('3', '4'), 'mov al, 5\n\n add al,04h ; four', P.replace('3', ''), P.replace('3', '44'), P + ' HLT', P.replace('5', '6'), 'NOP', ''].map(function (t) { return L.lessonNumber(t, L.LESSONS[0]); }),
  [3, 4, 4, NaN, NaN, NaN, NaN, NaN, NaN]);

// lessonState of ui.js, over the engine; the tab in front and the history are the page's.
var first = L.LESSONS[0], lesson = first, spd = 20, at = 0, done = false, tab = null, past = [], future = [];
var stateOf = new Function('lesson', 'activeTabKey', 'ed', 'asmLines', 'ic', 'running', 'spd', 'lessonNumber', 'lessonLoaded', 'liveCheck', 'lessonShown', 'document', 'keyQueue', 'getAL',
  UI.slice(UI.indexOf('function lessonState()'), UI.indexOf('// The places a ring')) + 'var lesson286 = { lesson: lesson }; return lessonState();');
var runs = false;
// The page beside the engine: the banner, the status bar, the check while typing and
// whether the rows of Problems are shown. An Assemble that finds an error leaves the
// program that is in the processor.
var page = { card: '', banner: false, log: '', checks: true, rows: false, marked: false, memory: false, keypad: false };
var paper = { getElementById: function (id) { return id === 'log' ? { textContent: page.log } : id === 'diffBox' ? { textContent: page.card } : id === 'stepFwdBtn' ? { disabled: !future.length } : { hidden: !page.banner }; }, querySelector: function (q) { return q === '.hl-err' ? page.marked : q === '#rpContent .cd[aria-label="Memory"]:not(.collapsed)' ? page.memory : q === '#rpContent .cd[aria-label="Keypad"]:not(.collapsed)' ? page.keypad : page.rows; } };
function edit(text) { __ed.value = text; page.banner = false; page.log = ''; page.marked = page.checks && assembleSource(text).errors.length > 0; }
function pressAssemble() {
  var errors = assembleSource(__ed.value).errors;
  page.banner = errors.length > 0;
  if (page.banner) { page.log = 'Line ' + errors[0].ln + ': ' + errors[0].msg; return errors.length; }
  load(__ed.value);
  return 0;
}
// AL in the CPU, and in the sentence in the balloon, in both languages.
function al() {
  var s = lesson.steps[at];
  return [getAL()].concat((s.then || s.say).map(function (t) { return parseInt((/\b0\d\b/.exec(t) || [])[0], 16); }));
}
function look() {
  var now = L.lessonNow(lesson, at, done, stateOf(lesson, tab, __ed, asmLines, ic, runs, spd, L.lessonNumber, L.lessonLoaded, page.checks, Boolean, paper, keyQueue, getAL));
  at = now.at; done = now.done;
  return [at + 1, done, now.away ? 'away' : now.fix];
}
function next() { at++; done = false; return look(); }
function step() { past.push(captureSnap()); future = []; execOne(); page.card = ''; }
// An item of the list beside Step: it runs until there, as one step.
function fold(name, there) {
  past.push(captureSnap()); future = [];
  var n = 0; do { execOne(); n++; } while (!there() && n < 100);
  page.card = name + ': ' + n + ' instructions\nAX';
  return n;
}
function back() { page.card = ''; future.push(captureSnap()); restoreSnap(past.pop()); }
function load(text) { past = []; future = []; page.banner = false; var ok = assemble(text).ok; page.log = 'Assembled ' + asmLines.length + ' instructions.'; return ok; }
var NEW = P.replace('3', '2');

var all = L.LESSONS.map(function (l) { return l.id; });
check('the lesson ahead: the first not finished, and the first of all when all are', [[], [all[0]], [all[1]], all.slice(0, 3), all].map(function (d) { return all.indexOf(L.lessonAhead(d).id); }), [0, 1, 0, 3, 0]);
// What the browser keeps of the finished lessons (ui.js), with a storage that works and one that throws.
function kept(storage) {
  var words = { textContent: 'as in the page' };
  var ui = new Function('LESSONS', 'lessonAhead', 'localStorage', 'document', UI.slice(UI.indexOf('const LESSON_DONE_KEY'), UI.indexOf('const LESSON_WORDS')) + 'return { done: lessonsDone, mark: lessonMark, welcome: lessonWelcome };')(L.LESSONS, L.lessonAhead, storage, { getElementById: function () { return words; } });
  ui.welcome();
  var out = [ui.done().slice(), words.textContent];
  ui.mark(all[0]); ui.mark(all[0]);
  out.push(ui.done().join(), words.textContent);
  all.forEach(ui.mark);
  return out.concat(ui.done().join(), words.textContent);
}
function box(first) { var v = first; return { getItem: function () { return v; }, setItem: function (k, x) { v = x; } }; }
var broken = { getItem: function () { throw new Error('no'); }, setItem: function () { throw new Error('no'); } };
var keeps = [[], 'as in the page', all[0], 'Next lesson: ' + L.LESSONS[1].title[0], all.join(), 'Lessons: open one again'];
check('a finished lesson is kept once, and the welcome screen names the next', kept(box(null)), keeps);
check('and without a storage, until the page closes', kept(broken), keeps);
check('a lesson the page does not know is left out', kept(box('gone,' + all[1])).slice(0, 2), [[all[1]], 'Next lesson: ' + L.LESSONS[0].title[0]]);
check('no two lessons share an id, a key or a file', ['id', 'key', 'file'].filter(function (k) {
  var own = L.LESSONS.map(function (l) { return l[k]; }).filter(Boolean);   // a lesson of drawings has no file
  return new Set(own).size < own.length;
}), []);
// The drawings are there, in both languages, and the machine code drawn is the assembler's.
var pics = L.LESSONS.reduce(function (all, l) { return all.concat(l.steps.filter(function (s) { return s.pic; })); }, []);
check('every drawing is a file of the How to use page, in both languages', [pics.length > 1, pics.filter(function (s) {
  return !['en', 'tr'].every(function (l) {
    var svg = readFile(TEST_ROOT + '/howto/img/' + s.pic + '.' + l + '.svg');
    return svg && svg.indexOf('viewBox="0 0 ') > 0;
  });
}).length], [true, 0]);
load(P);
check('the machine code drawn is what the assembler gives for the program', ['en', 'tr'].map(function (l) {
  var svg = readFile(TEST_ROOT + '/howto/img/d-machine-code.' + l + '.svg').replace(/<defs>[\s\S]*<\/defs>|<desc[\s\S]*<\/desc>/g, '').replace(/<[^>]+>/g, '');
  return svg.split('\n').map(function (t) { return t.trim(); }).filter(function (t) { return /^([0-9A-F]{2} [0-9A-F]{2}|(MOV|ADD) .*)$/.test(t); }).join('|');
}), ['en', 'tr'].map(function () {
  return P.trim().split('\n').map(function (t, i) {
    return t.trim().replace(/\s+/, ' ') + '|' + asmLines[i].bytes.map(function (b) { return ('0' + b.toString(16)).slice(-2).toUpperCase(); }).join(' ');
  }).join('|');
}));

check('and its description, which a reader hears, says the same codes', ['en', 'tr'].filter(function (l) {
  var desc = /<desc[^>]*>([^<]*)/.exec(readFile(TEST_ROOT + '/howto/img/d-machine-code.' + l + '.svg'))[1];
  return !asmLines.every(function (a) { return desc.indexOf(a.bytes.map(function (b) { return ('0' + b.toString(16)).slice(-2).toUpperCase(); }).join(' ')) > 0; });
}), []);
load('ORG 100H\nMOV AL,1\nHLT'); tab = 'mine.asm';
check('1: the drawing is read, whatever is open', look(), [1, true, null]);
check('2: waits for the program', next(), [2, false, null]);
tab = first.key; load(P); step();
check('2: waits while its first line has run', look(), [2, false, null]);
back();
check('2: the program is open', look(), [2, true, null]);
// the number a sentence of the step gives, in both languages
function says(n, what, number) { return lesson.steps[n - 1][what].every(function (t) { return new RegExp('(^|[^0-9])' + number + '([^0-9]|$)').test(t); }); }
var barLine = function () { var l = asmLines.filter(function (a) { return a.addr === IP; })[0]; return l ? l.ln : null; };
check('2: the program adds the two numbers of its sentence', [says(2, 'say', 5), says(2, 'say', 3), asmLines[0].bytes[1], asmLines[1].bytes[1]], [true, true, 5, 3]);
check('3: the lines are read', next(), [3, true, null]);
check('4: AL is read, and is 0 as it says', [next(), getAL(), says(4, 'say', 0)], [[4, true, null], 0, true]);
step();
check('4: Step too early: back first, and no Next', look(), [4, false, 'back']);
back();
check('5: MOV is read, not done yet as it says', [next(), barLine(), getAL()], [[5, true, null], 1, 0]);
check('6: waits for Step', next(), [6, false, null]);
step(); step();
check('6: two Steps: back first', look(), [6, false, 'back']);
back();
check('6: done, and AL is 5 as it says', [look(), getAL(), says(6, 'then', 5)], [[6, true, null], 5, true]);
step();
check('6: stays done while the student goes on', look(), [6, true, null]);
check('7: ahead: back first', next(), [7, false, 'back']);
back();
check('7: AL is 05 as it says', [look(), al()], [[7, true, null], [5, 5, 5]]);
check('8: the bar is on the second line as it says', [next(), barLine()], [[8, true, null], 2]);
check('9: ADD is read', next(), [9, true, null]);
load(P);
check('9: after a Reset: Step first', look(), [9, false, 'step']);
step(); look();
check('10: waits for Step', next(), [10, false, null]);
runs = true;
check('10: Run pressed: Pause first', look(), [10, false, 'pause']);
runs = false; step();
check('10: done, AL is 08 and the bar is gone as it says', [look(), al(), says(10, 'then', 8), barLine()], [[10, true, null], [8, 8, 8], true, null]);
check('11: waits for Back', next(), [11, false, null]);
back();
check('11: done, and AL is 05 as it says', [look(), al()], [[11, true, null], [5, 5, 5]]);
check('12, 13: the processor and the Debug panel are read', [next(), next()], [[12, true, null], [13, true, null]]);
check('14: the goodbye is there', next(), [14, true, null]);
tab = 'mine.asm'; __ed.value = 'NOP'; back(); runs = true;
check('14: whatever the student does', look(), [14, true, null]);
runs = false;

// The second lesson: the change and Assemble.
function begin(n) { lesson = L.LESSONS[n]; at = 0; done = false; tab = 'mine.asm'; __ed.value = 'NOP'; }
begin(1);
check('b1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(P); step();
check('b1: waits while a line has run', look(), [1, false, null]);
back();
check('b1: it adds the numbers it says, and no line has run', [look(), says(1, 'then', 5), says(1, 'then', 3), barLine()], [[1, true, null], true, true, 1]);
check('b2 to b4: the copy, the machine code and its digits are read', [next(), next(), next()], [[2, true, null], [3, true, null], [4, true, null]]);
check('b4: the code is the one it says', lesson.steps[3].say.every(function (t) { return t.indexOf(asmLines[0].bytes[0].toString(16).toUpperCase()) > 0; }), true);
check('b5: waits for the change, to the number it says', [next(), says(5, 'say', 2), says(5, 'stray', 2)], [[5, false, null], true, true]);
__ed.value = P.replace('3', '7'); tab = lesson.file;
check('b5: another number: waits', look(), [5, false, null]);
__ed.value = NEW;
check('b5: done, in the copy, and the processor still has 3 as it says', [look(), asmLines[1].bytes, says(5, 'then', 3)], [[5, true, null], [4, 3], true]);
check('b6: waits for Assemble', next(), [6, false, null]);
__ed.value = P;
check('b6: the text put back: the change again', look(), [5, false, null]);
__ed.value = NEW; look(); next(); load(NEW);
check('b6: done, and both have 2 as it says', [look(), asmLines[1].bytes, says(6, 'then', 2)], [[6, true, null], [4, 2], true]);
check('b7: the status bar says what the sentence quotes', [next(), lesson.steps[6].say.every(function (t) { return t.indexOf(': ' + page.log) > 0; })], [[7, true, null], true]);
check('b8: waits for two Steps, from the start as it says', [next(), barLine()], [[8, false, null], 1]);
step();
check('b8: one is not enough', look(), [8, false, null]);
tab = 'mine.asm';
check('b8: another file in front: away', look(), [8, false, 'away']);
tab = 'second-lesson-2.asm'; load(P); __ed.value = NEW;
check('b8: the old program loaded: Assemble first', look(), [8, false, 'assemble']);
load(NEW); step(); step();
check('b8: done, and AL is 07 as it says', [look(), al(), says(8, 'then', 7)], [[8, true, null], [7, 7, 7], true]);
check('b9, b10: the Explorer is read, and the goodbye is there', [next(), next()], [[9, true, null], [10, true, null]]);
tab = lesson.file; __ed.value = NEW; at = 1; done = false;
check('before the change, a changed copy in front: away', look(), [2, false, 'away']);

// The third lesson: Run, Pause, the speed and Reset.
begin(2); spd = 20;
var Q = lesson.program, third = lesson;
check('its program, in the ways a student may write it', [Q, 'again: mov al,01h\nmov al , 2 ; two\n\njmp again', Q.replace('2', '3'), Q.replace('AGAIN:', ''), P, ''].map(function (t) { return L.lessonNumber(t, third); }),
  [0, 0, NaN, NaN, NaN, NaN]);
check('c1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(Q);
check('c1: it puts 1 and 2 in AL as it says', [look(), says(1, 'say', 1), says(1, 'say', 2), asmLines.map(function (a) { return a.bytes.join(); })], [[1, true, null], true, true, ['176,1', '176,2', '235,250']]);
check('c2: the JMP is read', next(), [2, true, null]);
check('c3: waits for three Steps', next(), [3, false, null]);
step(); step();
check('c3: two are not enough', [look(), barLine()], [[3, false, null], 3]);
step();
check('c3: done, and the bar is on line 1 as it says', [look(), barLine()], [[3, true, null], 1]);
check('c4: waits for Run', next(), [4, false, null]);
step();
check('c4: a Step more does not matter', look(), [4, false, null]);
runs = true;
check('c4: done while it runs', look(), [4, true, null]);
check('c5: waits for Pause', next(), [5, false, null]);
tab = 'mine.asm';
check('c5: another file in front: away', look(), [5, false, 'away']);
tab = lesson.key; for (var n = 0; n < 40; n++) execOne();
runs = false;
check('c5: done, and there is a next job as it says', [look(), barLine() !== null], [[5, true, null], true]);
// The speed a step waits for is the one it names, and the list has it.
function speeds(n) {
  var s = lesson.steps[n - 1], name = ((s.say[0].match(/\*\*([^*]+)\*\*/) || [])[1]);
  return [PAGE.indexOf('<option value="' + s.hz + '">' + name + '</option>') > 0, s.say.every(function (t) { return (t.match(/\d+/g) || []).every(function (d) { return +d === s.hz; }); })];
}
check('c6: waits for 5 Hz', next(), [6, false, null]);
spd = 100;
check('c6: another speed: waits', look(), [6, false, null]);
spd = 5;
check('c6: done, and the list has the speed it says', [look(), speeds(6)], [[6, true, null], [true, true]]);
check('c7: waits for Run', next(), [7, false, null]);
runs = true;
check('c7: done while it runs', look(), [7, true, null]);
check('c8: waits for Max', next(), [8, false, null]);
spd = 9999;
check('c8: done, and the list has the speed it says', [look(), speeds(8)], [[8, true, null], [true, true]]);
check('c9: the drawing is read while the program runs', [next(), lesson.steps[8].pic], [[9, true, null], 'l-wait']);
check('c9: the page has the words it quotes, and the speed', [readFile(TEST_ROOT + '/app/main/sim.js').indexOf('`Tip: use Max speed (this program uses ${what})`') > 0, tells(9, 'say', ['use Max speed'])], [true, true]);
check('c10: waits for Reset', next(), [10, false, null]);
runs = false;
check('c10: a Pause is not enough', look(), [10, false, null]);
load(Q);
check('c10: done, the bar is on line 1 and AL is 00 as it says', [look(), barLine(), getAL(), says(10, 'then', '00')], [[10, true, null], 1, 0, true]);
check('c11: the goodbye is there', next(), [11, true, null]);
at = 3; done = false; load(P); __ed.value = Q;
check('c4: another program in the processor: Assemble first', look(), [4, false, 'assemble']);
runs = true;
check('c4: and it runs: Pause first', look(), [4, false, 'pause']);
runs = false; load(Q); __ed.value = Q.replace('2', '3');
check('c4: the text changed: away', look(), [4, false, 'away']);

// The fourth lesson: an error, where it is shown, and the way out.
begin(3); page.rows = false;
var R = lesson.program, W = R.replace('JMP     AGAIN', 'JMP     AGAIN1');
check('its program, and the one with the mistake', [R, W, W.toLowerCase(), W + '1', W.replace('AGAIN1', 'AGAIN2'), R.replace('AGAIN:', 'AGAIN1:'), P].map(function (t) { return L.lessonNumber(t, lesson); }), [0, 1, 1, NaN, NaN, NaN, NaN]);
check('d1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(R);
check('d1: the program of the last lesson, as it says', [look(), R === Q, barLine()], [[1, true, null], true, 1]);
check('d2: the label is read', next(), [2, true, null]);
check('d3: waits for the mistake', next(), [3, false, null]);
edit(R.replace('2', '3')); tab = lesson.file;
check('d3: another change: waits', look(), [3, false, null]);
edit(W);
check('d3: done', look(), [3, true, null]);
check('d4, d5: the marked line and F8 are read', [next(), next()], [[4, true, null], [5, true, null]]);
page.marked = false;
check('d5: not marked yet: waits', look(), [5, false, null]);
page.marked = true; page.checks = false;
check('d5: no check while typing: Settings first', look(), [5, false, 'checks']);
page.checks = true;
check('d6: waits for Problems', [look(), next()], [[5, true, null], [6, false, null]]);
load(P); edit(W);   // another file was run in between
check('d6: another program in the processor does not matter', look(), [6, false, null]);
page.rows = true;
check('d6: done with its rows shown', look(), [6, true, null]);
load(R); edit(W);
check('d7: waits for Assemble', next(), [7, false, null]);
check('d7: one error, on the line and of the kind it says', [pressAssemble(), page.log, says(7, 'then', 3)], [1, 'Line 3: Unknown label AGAIN1', true]);
check('d7: done, and the program before is still in the processor', [look(), L.lessonLoaded(asmLines, lesson)], [[7, true, null], 0]);
check('d8: waits for the text put right', next(), [8, false, null]);
edit(R);
check('d8: done, with no error left as it says', [look(), page.marked, page.banner], [[8, true, null], false, false]);
check('d9: waits for Assemble, though the processor has the program', [next(), L.lessonLoaded(asmLines, lesson)], [[9, false, null], 0]);
edit(W);
check('d9: the mistake again: back to putting it right', look(), [8, false, null]);
edit(R); look(); next(); pressAssemble();
check('d9: done, and no banner as it says', [look(), page.banner], [[9, true, null], false]);
var target = new Function('stripComment', readFile(TEST_ROOT + '/app/editor/symbols.js') + '\nreturn gotoTarget;')(stripComment)(R, assembleSource(R), 3, R.split('\n')[2].indexOf('AGAIN') + 2);
check('d10: Ctrl+click goes to the line it says', [next(), target.kind, target.line, says(10, 'say', 1)], [[10, true, null], 'def', 1, true]);
check('d11: the goodbye is there', next(), [11, true, null]);
at = 4; done = false; edit(R);
check('d5: the mistake taken back: the change again', look(), [3, false, null]);

// The fifth lesson: the box of the last instruction, what changed, IP and Fwd.
begin(4); page.rows = false;
var V = lesson.program;
function hex(n, d) { return ('000' + n.toString(16)).slice(-d).toUpperCase(); }
var LAYOUT = readFile(TEST_ROOT + '/app/panels/layout.js');
function tells(n, what, words) { return lesson.steps[n - 1][what].every(function (t) { return words.every(function (w) { return t.indexOf(w) >= 0; }); }); }
check('its program, in the ways a student may write it', [V, 'again: mov al,05h\nadd al , 3 ; three\njmp again', V.replace('3', '4'), Q, P, ''].map(function (t) { return L.lessonNumber(t, lesson); }), [0, 0, NaN, NaN, NaN, NaN]);
check('e1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(V);
check('e1: it adds the numbers it says, and nothing has run', [look(), says(1, 'say', 5), says(1, 'say', 3), barLine()], [[1, true, null], true, true, 1]);
check('e2: waits for Step', next(), [2, false, null]);
var old = hex(AX, 4);
step();
check('e2: done, and it was the instruction it says', [look(), tells(2, 'then', ['MOV AL,' + hex(asmLines[0].bytes[1], 2)])], [[2, true, null], true]);
check('e3: the bar is on the instruction it says', [next(), barLine(), tells(3, 'say', [V.split('\n')[1].trim().replace(/\s+/, ' ')])], [[3, true, null], 2, true]);
check('e4: AX changed as it says', [next(), tells(4, 'say', [old, hex(AX, 4)]), old !== hex(AX, 4)], [[4, true, null], true, true]);
check('e5: IP is as it says', [next(), tells(5, 'say', [hex(IP, 4)])], [[5, true, null], true]);
check('e6, e7: hex and its H are read', [next(), next()], [[6, true, null], [7, true, null]]);
check('e8: the places are the ones it says', [next(), tells(8, 'say', [hex(asmLines[0].addr, 4), hex(asmLines[1].addr, 4)]), asmLines[0].bytes.length], [[8, true, null], true, 2]);
check('e8: the drawing has the places, the codes and the text of the program, and IP beside the next', ['en', 'tr'].filter(function (l) {
  var svg = readFile(TEST_ROOT + '/howto/img/d-instruction-places.' + l + '.svg'), plain = svg.replace(/<defs>[\s\S]*<\/defs>|<desc[\s\S]*<\/desc>/g, ''), desc = /<desc[^>]*>([^<]*)/.exec(svg)[1];
  var texts = (plain.match(/<text[^>]*>[^<]*/g) || []).map(function (t) { return t.replace(/<[^>]*>/, ''); }).filter(function (t) { return /^([0-9A-F]{4}|[0-9A-F]{2} [0-9A-F]{2}|[A-Z]{3} .*)$/.test(t); });
  var want = V.trim().split('\n').map(function (t, i) { return [hex(asmLines[i].addr, 4), asmLines[i].bytes.map(function (b) { return hex(b, 2); }).join(' '), t.replace(/^\w+:/, '').trim().replace(/\s+/, ' ')]; });
  var y = function (w) { return +new RegExp('y="(\\d+)"[^>]*>' + w + '<').exec(plain)[1]; };
  return texts.join() !== want.map(function (w) { return w.join(); }).join() || y('IP') !== y(hex(IP, 4)) || !want.every(function (w) { return desc.indexOf(w[0] + ': ' + w[1] + ', ' + w[2]) > 0; }) || desc.indexOf('IP') < 0 || desc.lastIndexOf(hex(IP, 4)) < desc.indexOf('IP');
}), []);
check('e9: waits for the Memory section', next(), [9, false, null]);
page.memory = true;
check('e9: done when it is open, and the code at IP is the one it says', [look(), tells(9, 'then', [hex(asmLines[0].addr, 4), hex(rb(pa(CS, IP)), 2)])], [[9, true, null], true]);
check('e9: the card is on the page by that name, and marks the byte at IP', [LAYOUT.indexOf('<div class="cd" role="region" aria-label="Memory">') > 0, LAYOUT.indexOf('value="0080:0100"') > 0], [true, true]);
check('e10: the green code is the one at IP', [next(), tells(10, 'say', [hex(rb(pa(CS, IP)), 2) + ',', hex(IP, 4)])], [[10, true, null], true]);
check('e11: waits for two Steps', next(), [11, false, null]);
step();
check('e11: one is not enough, and IP is first what it says', [look(), tells(11, 'then', [hex(IP, 4)])], [[11, false, null], true]);
step();
check('e11: done, and IP and the bar are back as it says', [look(), tells(11, 'then', [hex(IP, 4)]), barLine()], [[11, true, null], true, 1]);
check('e12: the JMP is a short one to the place it says', [next(), asmLines[2].bytes[0], tells(12, 'say', [hex(IP, 4)])], [[12, true, null], 0xEB, true]);
check('e13: waits for Back', next(), [13, false, null]);
back();
check('e13: done, and IP is the place of the line it says', [look(), tells(13, 'then', [hex(IP, 4)]), barLine(), says(13, 'then', 3)], [[13, true, null], true, 3, true]);
check('e14: waits for Fwd', next(), [14, false, null]);
future = [];
check('e14: nothing to do again: Step', look(), [14, false, 'step']);
step(); back();
check('e14: after it, Fwd again', look(), [14, false, null]);
past.push(captureSnap()); restoreSnap(future.pop());
check('e14: done, and IP is as it says', [look(), tells(14, 'then', [hex(IP, 4)])], [[14, true, null], true]);
check('e15: the goodbye is there', next(), [15, true, null]);

// The sixth lesson: into a CALL and out, over it, and once around the loop.
begin(5);
var C = lesson.program;
check('its program, in the ways a student may write it', [C, 'again: mov al,05h\ncall plus3\n jmp again\nplus3: add al , 3 ; three\nret', C.replace(',3', ',4'), C.replace('RET', ''), V, ''].map(function (t) { return L.lessonNumber(t, lesson); }), [0, 0, NaN, NaN, NaN, NaN]);
check('f1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(C);
check('f1: it adds the numbers it says', [look(), says(1, 'say', 5), says(1, 'say', 3), barLine()], [[1, true, null], true, true, 1]);
check('f2, f3: CALL and RET are read', [next(), next()], [[2, true, null], [3, true, null]]);
var S0 = SP;
// Where a CALL, a RET and the JMP go: the lines the arrows of the steps end at.
var ways = lesson.steps.filter(function (s) { return s.arrow; }).map(function (s) { return s.arrow; });
var gone = [];
for (var k = 0; k < 5; k++) { var was = barLine(); step(); if (barLine() !== was + 1) gone.push([was, barLine()]); }
check('the arrows go where the CPU goes', ways, [gone[0], gone[1], gone[2]]);
load(C);
check('f4: waits for two Steps', next(), [4, false, null]);
step(); step();
check('f4: done, in PLUS3', [look(), barLine(), C.split('\n')[3].indexOf('PLUS3:')], [[4, true, null], 4, 0]);
check('f5: waits for Step out', next(), [5, false, null]);
step(); step();
check('f5: the same by Step: back first', [look(), barLine()], [[5, false, 'back'], 3]);
back();
check('f5: and all the way back', look(), [5, false, 'back']);
back();
check('f5: then Step out again', look(), [5, false, null]);
fold('Step out', function () { return SP === S0; });
check('f5: done, on the line after the CALL', [look(), barLine(), getAL()], [[5, true, null], 3, 8]);
check('f6: waits for Back', next(), [6, false, null]);
back();
check('f6: done, one Back is enough as it says', [look(), barLine()], [[6, true, null], 4]);
check('f7: waits for Step', next(), [7, false, null]);
step();
check('f7: done, the RET is next', [look(), barLine()], [[7, true, null], 5]);
check('f8: waits for Back out', next(), [8, false, null]);
back();
check('f8: one Back is not enough', look(), [8, false, null]);
back();
check('f8: done, the CALL is the next one', [look(), barLine()], [[8, true, null], 2]);
check('f9: waits for Step over', next(), [9, false, null]);
step();
check('f9: Step went in: back first', look(), [9, false, 'back']);
back();
var ax = hex(AX, 4), ran = fold('Step over', function () { return SP === S0; });
check('f9: done, on the line after the CALL', [look(), barLine()], [[9, true, null], 3]);
check('f10: the box as it says', [next(), says(10, 'say', ran), tells(10, 'say', [ax, hex(AX, 4)]), ax !== hex(AX, 4)], [[10, true, null], true, true, true]);
check('f11: waits for Step', next(), [11, false, null]);
step();
check('f11: done, at the start', [look(), barLine()], [[11, true, null], 1]);
check('f12: waits for Next iteration', next(), [12, false, null]);
ran = fold('Next iteration', function () { return barLine() === 1; });
check('f12: done, with as many instructions as it says', [look(), barLine(), says(12, 'then', ran)], [[12, true, null], 1, true]);
check('f13, f14: the end of a loop is read, and the goodbye is there', [next(), next()], [[13, true, null], [14, true, null]]);
// The items by their name on the page, and what the box says after them.
var items = { out: 'stepOutBtn', over: 'stepOverBtn', backout: 'backOutBtn', iteration: 'stepIterBtn' }, NAMES = /FOLD_NAMES = .*/.exec(readFile(TEST_ROOT + '/app/main/sim.js'))[0];
check('each item of the list is on the page under the name it says, and the box names it so', lesson.steps.filter(function (s) { return s.kind === 'menu'; }).filter(function (s) {
  return !new RegExp('id="' + items[s.at] + '"[^>]*>' + s.teaches + ' ?<').test(PAGE) || UI.indexOf(s.at + ": () => lessonItem('" + items[s.at] + "')") < 0 || (s.did && (s.did !== s.teaches || NAMES.indexOf("'" + s.did + "'") < 0));
}), []);
check('and the last one too', [PAGE.indexOf("To the loop's end</button>") > 0, tells(13, 'say', ["To the loop's end"])], [true, true]);

// The seventh lesson: the Explorer, the copy of an example, and the download. Nothing
// runs in it; the state is the page's, over the open tabs and the tree.
begin(6);
var tabs = [], front = null, shown = true;   // the open tabs, the one in front, whether the folder is closed
var filesOf = new Function('lesson', 'openTabs', 'activeTabKey', 'document',
  UI.slice(UI.indexOf('function lessonFiles()'), UI.indexOf("// The page's state, as lessonNow")) + 'var lesson286 = { lesson: lesson }; return lessonFiles();');
var lookRun = look;   // of a lesson with a program
look = function () {
  var tree = { querySelector: function (q) { return q === '#fbTree .fb-folder[data-folder="hardware"] > .fb-folder-items' ? { classList: { contains: function () { return shown; } } } : null; } };
  var now = L.lessonNow(lesson, at, done, filesOf(lesson, tabs, front, tree));
  at = now.at; done = now.done;
  return [at + 1, done, now.away ? 'away' : now.fix];
};
var EXAMPLES = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json')), mineOf = function (n) { return 'hw-led-all-on' + n + '.asm'; };
check('its example is one of the page, in the folder and with the name it says', EXAMPLES.filter(function (e) { return e.name === lesson.key && e.category === lesson.files && e.file.split('/').pop() === lesson.file; }).length, 1);
check('its first line is a comment, as it says', readFile(TEST_ROOT + '/examples/hardware/' + lesson.file).charAt(0), ';');
check('g1: read', look(), [1, true, null]);
check('g2: the folders are read', next(), [2, true, null]);
['en', 'tr'].forEach(function (l) {
  var tree = readFile(TEST_ROOT + '/app/files/tree.js'), list = tree.slice(tree.indexOf("{ name: 'My files'"), tree.indexOf("{ name: 'languages'") + 30);
  check('g2 ' + l + ': the folders drawn are those of the page, in its order', said('l-folders', l).filter(function (t) { return /^[a-z]+$/.test(t); }), list.match(/name: '[^']+'/g).map(function (t) { return t.slice(7, -1); }).slice(1));
  check('g2 ' + l + ': no folder of the examples is left out', EXAMPLES.filter(function (e) { return said('l-folders', l).indexOf(e.category) < 0; }).length, 0);
  check('c9 ' + l + ': the line drawn is the one of the page', said('l-wait', l).indexOf('Tip: use Max speed (this program uses WTNMS)') > 0, true);
});
check('g3: waits for the folder', next(), [3, false, null]);
shown = false;
check('g3: done when it is open', look(), [3, true, null]);
check('g4: waits for the example', next(), [4, false, null]);
tabs.push({ key: 'mine.asm' }); front = 'mine.asm';
check('g4: another file: waits', look(), [4, false, null]);
tabs.push({ key: lesson.key }); front = lesson.key;
check('g4: done in its tab', look(), [4, true, null]);
check('g5: the comment is read', next(), [5, true, null]);
front = 'mine.asm';
check('g5: another file in front: away', look(), [5, false, 'away']);
front = lesson.key;
check('g6: waits for the edit', [look(), next()], [[5, true, null], [6, false, null]]);
tabs[1] = { key: mineOf(''), dirty: true }; front = mineOf('');
check('g6: done in the copy', look(), [6, true, null]);
check('g7, g8: read', [next(), next()], [[7, true, null], [8, true, null]]);
front = 'mine.asm';
check('g8: another file in front: away', look(), [8, false, 'away']);
front = mineOf('');
check('g9: waits for Download', [look(), next()], [[8, true, null], [9, false, null]]);
front = 'mine.asm';
check('g9: the other file is downloaded: that does not count', look(), [9, false, 'away']);
front = mineOf('');
tabs[1].dirty = false;
check('g9: done', look(), [9, true, null]);
check('g10 to g14: read, and the goodbye is there', [next(), next(), next(), next(), next()], [[10, true, null], [11, true, null], [12, true, null], [13, true, null], [14, true, null]]);
at = 7; done = false; tabs.splice(1, 1); front = 'mine.asm';
check('g9: the copy closed: the edit again, in the example', [look(), look()], [[6, false, null], [6, false, 'away']]);
tabs.push({ key: mineOf('-2'), dirty: true }, { key: mineOf('-x'), dirty: true }); front = mineOf('-2'); at = 8; done = false;
front = mineOf('-2'); tabs.push({ key: mineOf('-3'), dirty: false }); at = 8; done = false;
check('of two copies the one in front counts', look(), [9, false, null]);
check('a second copy is known by its number', [look(), (front = mineOf('-x'), look())], [[9, false, null], [9, false, 'away']]);

// Looking back: the page still shows what a step says, or it is past it.
(function () {
  var still = function (n, k, s) { return L.lessonStill(L.LESSONS[n], k - 1, Object.assign({ onFile: true, text: 3, prog: 3, ic: 0, running: false, spd: 20, fwd: false, checks: true }, s)); };
  check('back in the first lesson: AL is read while nothing has run, and not after', [still(0, 4, {}), still(0, 4, { ic: 1 }), still(0, 6, { ic: 1 }), still(0, 6, { ic: 2 }), still(0, 6, { ic: 0 }), still(0, 1, { ic: 2, prog: NaN })], [true, false, true, false, false, true]);
  check('back, with another file in front or the program running', [still(0, 4, { onFile: false }), still(0, 4, { running: true })], [false, false]);
  check('back before the change of the second lesson', [still(1, 2, {}), still(1, 2, { text: 2, prog: 2 }), still(1, 5, { text: 2 }), still(1, 5, { text: 2, prog: 2 })], [true, false, true, false]);
  check('back in the fourth lesson, where the mistake is put right again', [still(3, 4, { text: 1, prog: 0, marked: true }), still(3, 4, { text: 0, prog: 0 })], [true, false]);
  check('back over a menu: the box tells it, or no longer', [still(5, 9, { text: 0, prog: 0, ic: 4, did: 'Step over' }), still(5, 9, { text: 0, prog: 0, ic: 4 })], [true, false]);
})();

// The eighth lesson: drawings, some of which the student sets moving.
begin(7);
var sentAt = null;
look = function () {
  var now = L.lessonNow(lesson, at, done, { sent: sentAt === at });
  at = now.at; done = now.done;
  return [at + 1, done, now.away ? 'away' : now.fix];
};
var sends = lesson.steps.map(function (s, i) { return s.kind === 'send' ? i + 1 : 0; }).filter(Boolean);
check('h: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('h: what is sent is a drawing that moves, and the others stand still', lesson.steps.filter(function (s, i) {
  return ['en', 'tr'].some(function (l) { return (readFile(TEST_ROOT + '/howto/img/' + s.pic + '.' + l + '.svg').indexOf('data-go=') > 0) !== (sends.indexOf(i + 1) >= 0); });
}).length, 0);
function drawn(name, l) { return readFile(TEST_ROOT + '/howto/img/' + name + '.' + l + '.svg').replace(/<defs>[\s\S]*<\/defs>/, ''); }
function parts(name, l) {   // the bits that move: the digit, where from, where to, when and for how long
  return (drawn(name, l).match(/<g data-go=[\s\S]*?<\/g>/g) || []).map(function (g) {
    var m = /data-go="(-?\d+),(-?\d+)" data-at="(\d+)" data-dur="(\d+)"/.exec(g), r = /<rect[^>]* x="(\d+)" y="(\d+)"/.exec(g);
    return { v: />([01])</.exec(g)[1], x: +r[1], y: +r[2], to: [+r[1] + +m[1], +r[2] + +m[2]], at: +m[3], dur: +m[4] };
  });
}
function boxes(name, l) { return (drawn(name, l).match(/<rect class="n s-text3"[^>]*>/g) || []).map(function (r) { return / x="(\d+)" y="(\d+)"/.exec(r).slice(1).map(Number).join(); }); }
var five = ('0000000' + (5).toString(2)).slice(-8);
['en', 'tr'].forEach(function (l) {
  check('h ' + l + ': the bits drawn are those of 5', [(drawn('l-bits', l).match(/>[01]</g) || []).join('').replace(/[<>]/g, ''), parts('l-serial', l).map(function (p) { return p.v; }).join(''), parts('l-parallel', l).map(function (p) { return p.v; }).join('')], [five, five, five]);
  check('h ' + l + ': every bit ends in a box of the other side', ['l-serial', 'l-parallel'].map(function (n) { return parts(n, l).filter(function (p) { return boxes(n, l).indexOf(p.to.join()) < 0; }).length; }), [0, 0]);
  var s = parts('l-serial', l).slice().reverse(), p = parts('l-parallel', l);
  check('h ' + l + ': serial goes one by one, the rightmost first, on one line', [s.every(function (b, i) { return !i || (b.at > s[i - 1].at && b.x < s[i - 1].x); }), new Set(s.map(function (b) { return b.y; })).size], [true, 1]);
  check('h ' + l + ': one bit follows another at an even pace', new Set(s.slice(1).map(function (b, i) { return b.at - s[i].at; })).size, 1);
  check('h ' + l + ': parallel leaves at once, each on its line, and one is late', [new Set(p.map(function (b) { return b.at; })).size, new Set(p.map(function (b) { return b.y; })).size, p.filter(function (b) { return b.dur > Math.min.apply(null, p.map(function (q) { return q.dur; })); }).length], [1, 8, 1]);
  check('h ' + l + ': TX is at the page on the way there, and at the board on the way back', [parts('l-rx', l)[0].to[0] > parts('l-rx', l)[0].x, parts('l-back', l)[0].to[0] < parts('l-back', l)[0].x], [true, true]);
});
check('h3: the bits are worth what it says', [lesson.steps[2].say.every(function (t) { return / 1, 2 .* 4\b.*: 5\.$/.test(t); }), parseInt('00000101', 2)], [true, 5]);
var rate = 1000 / (parts('l-serial', 'en')[0].at - parts('l-serial', 'en')[1].at);
check('h12: the bits went at the baud it says, in the step it says, and the board is at its own', [says(12, 'say', rate), /step 4 .*4 baud/.test(lesson.steps[11].say[0]) && /4\. adım.*4 baud/.test(lesson.steps[11].say[1]) && lesson.steps[3].pic === 'l-serial', says(12, 'say', 9600), /SERIAL_BAUD = 9600\b/.test(readFile(TEST_ROOT + '/app/serial/core.js'))], [true, true, true, true]);
check('h13: a bit is as long as it says', says(13, 'say', Math.round(1e6 / 9600)), true);

// The ninth lesson: the frame. The line drawn must be the one the letter makes.
begin(8); sentAt = null;
check('i: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('i: what is sent is a drawing that moves, and the others stand still', lesson.steps.filter(function (s) {
  return ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
var core = readFile(TEST_ROOT + '/app/serial/core.js'), STOPS = +/SERIAL_STOP_BITS = (\d)/.exec(core)[1], letter = 'P'.charCodeAt(0);
var P2 = ('0000000' + letter.toString(2)).slice(-8), LINE = [0].concat(P2.split('').reverse().map(Number)); for (var q = 0; q < STOPS; q++) LINE.push(1);
// The pieces of the line in a drawing: how high each is, the digit under it, and when it comes.
function pieces(name, l) {
  var out = [], re = /(?:<g data-go="0,0" data-at="(\d+)"[^>]*>)?<path class="n s-\w+"[^>]* d="M(\d+),\d+ (?:V(\d+) )?H(\d+)"\/>\s*(?:<text class="tm[^>]* y="138"[^>]*>([01])<)?/g, m;
  var body = drawn(name, l);
  while ((m = re.exec(body))) if (m[5]) out.push({ at: m[1] === undefined ? null : +m[1], x: +m[2], y: m[3] === undefined ? null : +m[3], bit: +m[5] });
  return out;
}
['en', 'tr'].forEach(function (l) {
  ['l-start', 'l-data', 'l-stop', 'l-frame', 'l-frame-all'].forEach(function (n) {
    var p = pieces(n, l), level = 54;   // it waits at 1, which is up
    check('i ' + l + ' ' + n + ': the line is start, the letter from the right, stop, and as high as its bits', [p.map(function (b) { return b.bit; }).join(''), p.every(function (b, i) { if (b.y !== null) level = b.y; return (level === 54) === (b.bit === 1) && (!i || b.x === p[i - 1].x + 46); })], [LINE.slice(0, { 'l-start': 1, 'l-data': 9 }[n]).join(''), true]);
  });
  check('i ' + l + ': only the new part is sent, bit after bit', ['l-start', 'l-data', 'l-stop', 'l-frame'].map(function (n) { var t = pieces(n, l).map(function (b) { return b.at; }).filter(function (a) { return a !== null; }); return t.every(function (a, i) { return a === 250 * i; }) ? t.length : 'uneven'; }), [1, 8, STOPS, LINE.length]);
  check('i ' + l + ': the letter drawn, and its bits in the bar of the time', [(drawn('l-letter', l).match(/>[01]</g) || []).join('').replace(/[<>]/g, ''), (drawn('l-frame-time', l).match(/>[01]</g) || []).join('').replace(/[<>]/g, '')], [P2, LINE.join('')]);
  var ms = (1000 * LINE.length / 9600).toFixed(3).replace('.', l === 'tr' ? ',' : '.'), cps = String(Math.floor(9600 / LINE.length)), t = l === 'tr' ? 1 : 0;
  check('i ' + l + ': the times are those of the frame', [lesson.steps[10].say[t], drawn('l-frame-time', l)].map(function (x) { return [x.split(ms).length - 1, x.split(cps).length - 1]; }).concat(drawn('l-teletype', l).indexOf(cps) > 0), [[1, 1], [2, 2], true]);
  var bars = (drawn('l-teletype', l).match(/<rect class="f-\w+" x="236"[^>]* width="(\d+)"/g) || []).map(function (r) { return +/ width="(\d+)"/.exec(r)[1]; });
  check('i ' + l + ': the two bars are as long as the two speeds', Math.abs(bars[1] / bars[0] - 872 / 10) < 5, true);
});
check('i: the letter and its bits in the sentences', [tells(1, 'say', [P2]), tells(5, 'then', [P2.split('').reverse().join(' ')]), says(8, 'then', LINE.length), says(8, 'then', STOPS)], [true, true, true, true]);
check('i: the page opens the port as the lesson says', [/dataBits: 8/.test(core), /parity: 'none'/.test(core), STOPS], [true, true, 2]);

// The tenth lesson: the converter, Device and PAT:. The board is in the drawings; three
// steps mark the real places of the page.
begin(9); sentAt = null;
check('j: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('j: a step shows a drawing or a place of the page, and only what is sent moves', lesson.steps.filter(function (s) {
  if (!s.pic) return !s.at || s.kind;
  return s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
function said(name, l) { return (drawn(name, l).match(/<text[^>]*>[^<]*/g) || []).map(function (t) { return t.replace(/<[^>]*>/, ''); }); }
['en', 'tr'].forEach(function (l) {
  check('j ' + l + ': the words of the page in the drawings are the page\'s', [
    said('l-port', l).filter(function (t) { return ['Upload and Run', 'Device', 'Disconnect', 'READY', 'BOARD'].indexOf(t) >= 0; }).length,
    core.indexOf("'" + said('l-pat', l)[1] + ',') > 0, />Device<\/button>/.test(PAGE), /'Disconnect'/.test(core), /: 'BOARD';/.test(readFile(TEST_ROOT + '/app/render/core.js'))], [5, true, true, true, true]);
  check('j ' + l + ': the pins drawn are those of the sentence', ['RX', 'TX', 'GND'].map(function (w) {
    var x = +new RegExp(' x="(\\d+)"[^>]*>' + w + '<').exec(drawn('l-plug', l))[1];
    return +new RegExp(' x="' + x + '"[^>]*>(\\d)<').exec(drawn('l-plug', l))[1];
  }), [2, 3, 5]);
  check('j ' + l + ': after PAT RESET first [FF], then PAT:', (drawn('l-pat', l).match(/data-at="(\d+)"[^>]*><text[^>]*>([^<]*)/g) || []).map(function (t) { return t.replace(/^.*>/, ''); }), ['[FF]', 'PAT:']);
});
check('j: the pins in the sentence', lesson.steps[2].say.map(function (t) { return [/2 (is )?RX/, /3 (is )?TX/, /5 (is )?GND/].every(function (r) { return r.test(t); }); }), [true, true]);

// The eleventh lesson: an upload, drawn. The program is that of the fifth lesson, and
// each line of the Terminal must be one the page writes (app/serial/).
begin(10); sentAt = null;
check('k: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('k: a step shows a drawing or a place of the page, and only what is sent moves', lesson.steps.filter(function (s) {
  if (!s.pic) return !s.at || s.kind;
  return s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
load(V);
var up = readFile(TEST_ROOT + '/app/serial/upload.js'), CODES = asmLines.reduce(function (a, l) { return a.concat(l.bytes.map(function (b) { return hex(b, 2); })); }, []), START = hex(asmLines[0].addr, 4);
['en', 'tr'].forEach(function (l) {
  var codes = function (n) { return said(n, l).filter(function (t) { return /^[0-9A-F]{2}$/.test(t); }).join(' '); };
  check('k ' + l + ': the bytes drawn are those of the program', [codes('l-six'), codes('l-bytes'), codes('l-go'), codes('l-segoff'), said('l-six', l).slice(0, 7).filter(function (t) { return /^[A-Z]{3} /.test(t); }).length], [CODES.join(' '), CODES.join(' '), CODES.join(' '), CODES.join(' '), 3]);
  check('k ' + l + ': the page counts to the last byte', said('l-bytes', l).filter(function (t) { return /^Uploading/.test(t); }), ['0'].concat(CODES).map(function (c, i) { return 'Uploading ' + i + '/' + CODES.length; }));
  check('k ' + l + ': the header is the one of this upload', said('l-ask', l).indexOf('=== UPLOAD: ' + CODES.length + 'B @ ' + hex(asmLines[0].addr, 3) + 'H (C + ESC exit) ===') > 0, true);
  check('k ' + l + ': C and G name the place the program starts at', [said('l-c', l).indexOf('TX: C 0080:' + START) > 0, said('l-go', l).indexOf('TX: G 0080:' + START) > 0, said('l-segoff', l).slice(0, 3).join(''), said('l-offset', l).slice(0, 3).join('')], [true, true, '0080:' + START, '0080:' + START]);
  check('k ' + l + ': one byte after another, each with its answer', (function () {
    var t = (drawn('l-bytes', l).match(/<g data-go="-?\d+,0" data-at="\d+"/g) || []).map(function (g) { return /"(-?\d+),0" data-at="(\d+)"/.exec(g); }).filter(function (m) { return +m[1]; });
    return t.length === 2 * CODES.length && t.every(function (m, i) { return (+m[1] > 0) === (i % 2 === 0) && (!i || +m[2] > +t[i - 1][2]); });
  })(), true);
  var sum = said('l-segadd', l).filter(function (t) { return /^[0-9]$/.test(t); }).join('');
  check('k ' + l + ': the sum drawn is segment times 16 plus offset', sum, ('0080' + '0' + START + ('0000' + (0x80 * 16 + asmLines[0].addr).toString(16)).slice(-5)));
});
check('k: the lines of the Terminal are those the page writes', [
  up.indexOf("'UPLOAD: ' + total + 'B @ '") > 0, up.indexOf("' (C + ESC exit) ===") > 0, up.indexOf("'TX: C 0080:'") > 0, up.indexOf("'TX: G 0080:'") > 0, up.indexOf("'Uploading ' + sent + '/' + total") > 0,
  core.indexOf('=== SUCCESS ===') > 0, core.indexOf('--- Program is running on the board.') > 0, core.indexOf('=== FAILED: ') > 0, /'BOARD RUNNING'/.test(readFile(TEST_ROOT + '/app/render/core.js'))], [true, true, true, true, true, true, true, true, true]);
check('k: the commands and the number of bytes in the sentences', [tells(8, 'say', ['C 0080:' + START]), tells(10, 'say', ['G 0080:' + START]), CODES.length], [true, true, 6]);

// The twelfth lesson: the errors of an upload. The codes, the lines and the seconds in
// its drawings must be those of the page.
begin(11); sentAt = null;
check('l: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('l: every step is a drawing, and only what is sent moves', lesson.steps.filter(function (s) {
  return !s.pic || s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
var RESULTS = new Function(/const NO_PROMPT_HELP = .*;/.exec(core)[0] + core.slice(core.indexOf('const BOARD_RESULT_MSG'), core.indexOf('function reportBoardResult')) + 'return BOARD_RESULT_MSG;')();
// How long an upload waits, in the order it sends (upload.js), and G (core.js).
var WAITS = (up.slice(up.indexOf('async function uploadSegmentsAndRun')).match(/sendAndWait\([^\n]*?, (\d+), gen\)/g) || []).map(function (w) { return +/, (\d+), gen/.exec(w)[1] / 1000; });
var WAIT_G = +/'G 0080:' \+ addrStr \+ '\\r\\n', PAT_PROMPT, (\d+), gen/.exec(core)[1] / 1000;
['en', 'tr'].forEach(function (l) {
  var w = said('l-waits', l);
  check('l ' + l + ': the waits drawn are the page\'s', w.filter(function (t) { return / \d+ sn?$/.test(t); }).map(function (t) { return +/\d+/.exec(t)[0]; }), [WAITS[0], WAITS[1], WAITS[2], WAITS[3] + WAITS[4], WAIT_G]);
  check('l ' + l + ': and so are the codes', w.filter(function (t) { return /^U0/.test(t); }), ['no-prompt', 'no-c', 'no-exit'].map(function (r) { return RESULTS[r][0]; }));
  check('l ' + l + ': the lines of U01 are those of the page', [up.indexOf('[WARN] No PAT: prompt.') > 0 && said('l-u01', l).indexOf('[WARN] No PAT: prompt.') > 0, said('l-u01', l).some(function (t) { return t === '[Error ' + RESULTS['no-prompt'][0] + '] ' + RESULTS['no-prompt'][1].split('. ')[0] + '.'; }), said('l-code', l).slice(-3).filter(function (t) { return RESULTS['no-prompt'][1].indexOf(t.replace(' ...', '').slice(0, 30)) > 0; }).length], [true, true, 2]);
  check('l ' + l + ': and the line of the fix', core.indexOf(said('l-u01-fix', l).filter(function (t) { return /^\[OK\]/.test(t); })[0]) > 0, true);
  check('l ' + l + ': the marked byte and its warning', [said('l-mark', l).filter(function (t) { return t === '[!]'; }).length, up.indexOf(" byte(s) got no reply from the board.") > 0 && said('l-mark', l).some(function (t) { return t === '[Warning W02] 1 byte(s) got no reply from the board.'; }), said('l-mark', l).join(' ').replace('[!] ', '').indexOf(CODES.join(' ')) > 0, drawn('l-mark', l).indexOf(' ' + CODES.join(' ').replace('05', '05 [!]') + '.') > 0], [1, true, true, true]);
  check('l ' + l + ': the program is at 0100, and G goes elsewhere', [said('l-e30', l).slice(0, 7).join(' '), said('l-e30', l).indexOf('&gt; G 0080:0500') > 0], [CODES.join(' ') + ' ' + START, true]);
});
assemble('ORG 0500H\nMOV AL,5\nORG 0600H\nMOV AL,1');
check('l: a command of your own is written after a >, as the drawing shows it', /serialRxLog \+= '> ' \+ cmd/.test(core), true);
check('l: G goes to the first instruction, not to data before it', (function () { load('ORG 0500H\nX DB 1\nORG 0600H\nMOV AL,1'); return hex(progOrg, 4); })(), '0600');
assemble('ORG 0500H\nMOV AL,5\nORG 0600H\nMOV AL,1');
check('l: what has not been seen on a board is what the hardware guide says', [/tried on a board yet/.test(lesson.steps[7].say[0]), /Uploads at other ORGs have been checked against the model only/.test(readFile(TEST_ROOT + '/docs/hardware-guide.md'))], [true, true]);
check('l: ORG puts the program where the drawings say', asmLines.filter(function (a) { return a.bytes.length; }).map(function (a) { return hex(a.addr, 4); }), ['0500', '0600']);
check('l: an error of the board has the code it says', [RESULTS.error[0], tells(11, 'say', [RESULTS.error[0]]), readFile(TEST_ROOT + '/docs/hardware-guide.md').indexOf(said('l-e30', 'en').filter(function (t) { return /^ERROR/.test(t); })[0]) > 0], ['B01', true, true]);

// The thirteenth lesson: board mode, the label and the codes.
begin(12); sentAt = null;
check('m: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('m: a step shows a drawing or a place of the page, and only what is sent moves', lesson.steps.filter(function (s) {
  if (!s.pic) return !s.at || s.kind;
  return s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
var pill = readFile(TEST_ROOT + '/app/render/core.js'), GUIDE = readFile(TEST_ROOT + '/docs/hardware-guide.md'), source = core + up;
['en', 'tr'].forEach(function (l) {
  check('m ' + l + ': the strip, its button and the closed buttons are the page\'s', [said('l-lock', l).indexOf('Board connected.') > 0 && PAGE.indexOf('<b>Board connected.</b>') > 0, said('l-lock', l).indexOf('Simulate anyway') > 0 && PAGE.indexOf('>Simulate anyway</button>') > 0,
    said('l-open-shut', l).slice(1, 5).filter(function (t) { return ['stepBtn', 'stepBackBtn', 'runBtn', 'simResetBtn'].some(function (id) { return new RegExp('id="' + id + '"[^\\n]*(>|Step )' + t, 'i').test(PAGE); }); }).length], [true, true, 4]);
  check('m ' + l + ': the labels are those the page has', said('l-pill-sim', l).concat(said('l-pill-board', l)).filter(function (t) { return /^[A-Z]{5,}( [A-Z]+)?$/.test(t); }).map(function (t) { return pill.indexOf("'" + t + "'") > 0 || pill.indexOf(t + ":'") > 0; }), [true, true, true, true, true]);
  check('m ' + l + ': the letters are all the letters of the codes, and no other', said('l-families', l).filter(function (t) { return /^[A-Z]$/.test(t); }).sort().join(''), Array.from(new Set((source.match(/'[A-Z]\d\d'/g) || []).map(function (c) { return c[1]; }).concat((source.match(/\[Warning W/g) || []).map(function () { return 'W'; })))).sort().join(''));
  check('m ' + l + ': each code drawn is one the page writes, and is in the guide', said('l-c-codes', l).concat(said('l-a-codes', l)).filter(function (t) { return /^[A-Z]\d\d$/.test(t); }).filter(function (c) { return source.indexOf("'" + c + "'") < 0 || GUIDE.indexOf('| ' + c + ' |') < 0; }), []);
  check('m ' + l + ': the first line of the log is the one Copy writes', [' | last code: ', ' | last upload: ', 'workbench86 '].map(function (t) { return core.indexOf("'" + t) > 0 && said('l-copy', l).some(function (x) { return x.indexOf(t) >= 0; }); }), [true, true, true]);
});
check('m: the log Copy takes has the bytes of the program, as the lesson warns', up.indexOf("serialRxLog += val + ' ';") > 0, true);
check('m: with a board the page picks among the labels drawn', (/s = serialBusy[^\n]*/.exec(pill)[0].match(/'[A-Z ]{5,}'/g) || []).join(), "'UPLOADING','BOARD RUNNING','BOARD'");
check('m: the menu it marks has the source code, and the Terminal has Copy', [/Source/.test(PAGE.slice(PAGE.indexOf('id="overflowMenu"'))), />Copy<\/button>/.test(PAGE)], [true, true]);

// The fourteenth lesson: the whole way, and the simulator before the board.
begin(13); sentAt = null;
check('n: each step in turn, and the one that sends waits for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('n: every step shows a drawing, and only what is sent moves', lesson.steps.filter(function (s) {
  return !s.pic || s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
['en', 'tr'].forEach(function (l) {
  var map = ['l-map-page', 'l-map-cable', 'l-map-board', 'l-map-all'].map(function (p) { return said(p, l); });
  check('n ' + l + ': each drawing of the way keeps all that the one before has', map.map(function (m, i) { return i ? map[i - 1].filter(function (t) { return m.indexOf(t) < 0; }).length + (m.length > map[i - 1].length ? '+' : '=') : '0+'; }), ['0+', '0+', '0+', '0+']);
  check('n ' + l + ': the bytes on the way are those of the lesson about the upload', said('l-map-all', l).filter(function (t) { return /^([0-9A-F]{2}|C|G)$/.test(t); }), ['C'].concat(CODES, 'G'));
  check('n ' + l + ': the knob of the simulator is where the page keeps it', [said('l-inputs', l).indexOf('80') > 0, potValue === 0x80 && PAGE.indexOf('id="potSlider"') < 0, said('l-inputs', l).some(function (t) { return t.indexOf('128') > 0; }) && readFile(TEST_ROOT + '/howto/img/l-inputs.' + l + '.svg').match(/[0-9A-F]{2}H/g).every(function (t) { return t === '80H'; })], [true, true, true]);
  check('n ' + l + ': the buttons in the drawings are on the page', ['Assemble', 'Download'].filter(function (t) { return said('l-home', l).indexOf(t) < 0 || PAGE.indexOf(t) < 0; }).concat(['Device'].filter(function (t) { return said('l-lab', l).indexOf(t) < 0 || PAGE.indexOf(t) < 0; })), []);
  // the lesson at the end of each line is the one where its words are first said
  var lines = said('l-abilities', l), at14 = lines.filter(function (t) { return /^(lesson|ders) \d+$/.test(t); }).map(function (t) { return +t.split(' ')[1]; });
  var words = ['Step', 'F8', 'Download', '8N2', 'PAT RESET', '=== UPLOAD', '0080:0100', 'A02'];
  check('n ' + l + ': each line of what you can do names its lesson', at14, words.map(function (w) {
    return L.LESSONS.findIndex(function (x) { return x.steps.some(function (s) { return (s.say || []).concat(s.then || []).some(function (t) { return t.indexOf(w) >= 0; }) || (s.pic && s.pic.indexOf('l-') === 0 && said(s.pic, l).join(' ').indexOf(w) >= 0); }); }) + 1;
  }));
});

// The fifteenth lesson: a region, the lines a Step runs as one.
begin(14); look = lookRun;
var G = lesson.program;
check('its program, in the ways a student may write it', [G, G.replace(/;@\w+\n/g, ''), G.toLowerCase(), G.replace('AL,2', 'AL,3'), V, ''].map(function (t) { return L.lessonNumber(t, lesson); }), [0, 0, 0, NaN, NaN, NaN]);
check('o1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(G);
check('o1: it puts and adds what it says', [look(), says(1, 'then', 1), says(1, 'then', 2), barLine()], [[1, true, null], true, true, 1]);
check('o2, o3: the marks are read, on their lines', [next(), next(), lesson.steps[1].at, lesson.steps[2].at].concat(G.split('\n')[1], G.split('\n')[5]), [[2, true, null], [3, true, null], 'line2', 'line6', ';@step', ';@end']);
check('o3: the assembler has the region, with the ADDs between the marks', [asmRegions.list.length, asmLines.filter(function (a) { return a.ln > 2 && a.ln < 6; }).length, asmLines.length], [1, 3, 5]);
check('o4: waits for Step', next(), [4, false, null]);
step();
check('o4: done, at the start of the region', [look(), barLine(), hex(getAL(), 2)], [[4, true, null], 3, '01']);
check('o5: waits for the Step of the region', next(), [5, false, null]);
step(); step(); step();
check('o5: the same by three Steps: back first', look(), [5, false, 'back']);
back(); back(); back();
var ran = fold('Region', function () { return barLine() === 7; });
check('o5: done, and AL went as it says', [look(), ran, tells(5, 'then', ['01', hex(getAL(), 2)])], [[5, true, null], 3, true]);
check('o6: the name and the count are those of the card', [next(), tells(6, 'say', ['**Region**', ran + ' instruction']), readFile(TEST_ROOT + '/app/panels/neteffect.js').indexOf("region: 'Region'") > 0], [[6, true, null], true, true]);
check('o7: waits for Back', next(), [7, false, null]);
back();
check('o7: done, and AL is as it says', [look(), tells(7, 'then', [hex(getAL(), 2)])], [[7, true, null], true]);
check('o8, o9: where the marks go, and the goodbye', [next(), next()], [[8, true, null], [9, true, null]]);

var SIM = readFile(TEST_ROOT + '/app/main/sim.js');
// The sixteenth lesson: interrupts, all in drawings. What they say is what the engine does.
begin(15); sentAt = null;
look = function () { var now = L.lessonNow(lesson, at, done, { sent: sentAt === at }); at = now.at; done = now.done; return [at + 1, done, now.away ? 'away' : now.fix]; };
check('p: each step in turn, and the ones that send wait for it', lesson.steps.map(function (s, i) {
  at = i; done = false; var before = look(); sentAt = i; var after = look();
  return before[1] === (s.kind !== 'send') && after[1] && before[2] === null;
}).indexOf(false), -1);
check('p: every step shows a drawing, and only what is sent moves', lesson.steps.filter(function (s) {
  return !s.pic || s.at || ['en', 'tr'].some(function (l) { return (drawn(s.pic, l).indexOf('data-go=') > 0) !== (s.kind === 'send'); });
}).length, 0);
load(readFile(TEST_ROOT + '/examples/assignments/pa28-timer-piezo-1khz.asm'));
for (var u = 0; u < 5000 && !irqPending; u++) execOne();
var from = hex(CS, 4) + ':' + hex(IP, 4); checkInterrupts();
var way = curDesc, mark = [hex(rw(pa(SS, (SP + 2) & 0xFFFF)), 4), hex(rw(pa(SS, SP)), 4)].join(':');
check('p: the timer sends the interrupt, and the place is kept to come back to', [u < 5000, mark === from], [true, true]);
check('p: with the door closed the request waits, and STI lets it in', (function () {
  irqPending = 4; sf(IF_, 0); checkInterrupts(); var shut = irqPending; sf(IF_, 1); checkInterrupts(); return [shut, irqPending];
})(), [4, 0]);
check('p: an INT of the program does not wait at the door, so the step speaks of the timer', (function () {
  load('CLI\nINT 28H\n'); execOne(); var shut = gf(IF_); execOne(); return [shut, tells(11, 'say', ['timer'])];
})(), [0, true]);
check('p: STI and CLI are what the drawings say, and the example closes, writes and opens', [['l-int-sti', 'STI', 'en'], ['l-int-cli', 'CLI', 'en'], ['l-int-sti', 'STI', 'tr'], ['l-int-cli', 'CLI', 'tr']].filter(function (d) { return said(d[0], d[2]).indexOf(d[1]) < 0; }).concat(/\n\s+CLI\b[\s\S]*ES:\[0094H\][\s\S]*\n\s+STI\b/.test(readFile(TEST_ROOT + '/examples/assignments/pa28-timer-piezo-1khz.asm'))), [true]);
var pa26 = readFile(TEST_ROOT + '/examples/assignments/pa26-irq2-counter.asm'); assemble(pa26);
['en', 'tr'].forEach(function (l) {
  check('p ' + l + ': Current instruction is named as at an interrupt', [said('l-int-step', l).indexOf('Interrupt') > 0, SIM.indexOf("curInstr = 'Interrupt'") > 0], [true, true]);
  check('p ' + l + ': the list has its number and place', [said('l-int-list', l).indexOf('25H') > 0, said('l-int-list', l).filter(function (t) { return t === way.split(' → ')[2]; }).length], [true, 2]);
  check('p ' + l + ': the empty place is empty in the example it comes from', [said('l-int-empty', l).indexOf('22H') > 0, /INT 22H/.test(pa26), /ES:\[0088H\],0800H/.test(pa26), said('l-int-empty', l).indexOf('0080:0800') > 0, asmLines.some(function (a) { return a.addr <= 0x800 && a.addr + a.bytes.length > 0x800; })], [true, true, true, true, false]);
  check('p ' + l + ': ERROR 30 is written as in the lesson about it', said('l-int-empty', l).filter(function (t) { return /^ERROR/.test(t); })[0], said('l-e30', l).filter(function (t) { return /^ERROR/.test(t); })[0]);
});

// The seventeenth lesson: a key, from the card to AL.
begin(16); look = lookRun; keyQueueClear();
var K = lesson.program, KEY5 = '5'.charCodeAt(0);
check('its program, in the ways a student may write it', [K, 'again: mov ah , 14\nint 40\njmp again', K.replace('0EH', '0CH'), K.replace('28H', '25H'), G, ''].map(function (t) { return L.lessonNumber(t, lesson); }), [0, 0, NaN, NaN, NaN, NaN]);
check('q1: waits for its program', look(), [1, false, null]);
tab = lesson.key; load(K); setAL(0);
check('q1: the middle line is the one it says', [look(), asmLines.length, asmLines[1].bytes], [[1, true, null], 3, [0xCD, 0x28]]);
check('q2: AH is read', next(), [2, true, null]);
check('q3: the 0 in front is read', next(), [3, true, null]);
check('q4: the number is that of the call that gives a key', [next(), asmLines[0].bytes[1], tells(4, 'say', ['0' + hex(PATCALLS.GETIN, 2)[1] + 'H'])], [[4, true, null], PATCALLS.GETIN, true]);
check('q5: waits for two Steps', next(), [5, false, null]);
step(); step();
check('q5: done, and AL is as it says', [look(), tells(5, 'then', [hex(getAL(), 2)])], [[5, true, null], true]);
check('q6: waits for the card', next(), [6, false, null]);
page.keypad = true;
check('q6: done when it is open', look(), [6, true, null]);
check('q7: waits for the key', next(), [7, false, null]);
keyQueueAdd('3'.charCodeAt(0)); keyQueueAdd(KEY5);
check('q7: another key in front of it: Clear first', look(), [7, false, 'clear']);
keyQueueClear(); check('q7: and the key again', look(), [7, false, null]);
keyQueueAdd(KEY5);
check('q7: done, and what waits is as it says', [look(), tells(7, 'then', [hex(keyQueue[0], 2)])], [[7, true, null], true]);
check('q8: the codes are those of the keys', [next(), tells(8, 'say', ['0', '1', '5'].map(function (c) { return hex(c.charCodeAt(0), 2); }))], [[8, true, null], true]);
check('q9: waits for three Steps', next(), [9, false, null]);
keyQueueClear(); step(); step(); step();
check('q9: the key was cleared: back to where it is pressed', look(), [7, false, 'back']);
back(); back(); back(); keyQueueAdd(KEY5);
check('q9: pressed again', [look(), next(), next()], [[7, true, null], [8, true, null], [9, false, null]]);
var went = []; for (var kk = 0; kk < 3; kk++) { went.push(K.split('\n')[barLine() - 1].replace(/^\w+:/, '').trim().split(' ')[0]); step(); }
check('q9: done, by the instructions it says, and the key is in AL', [look(), tells(9, 'say', [went.join(', ')]), tells(9, 'then', [hex(getAL(), 2)]), keyQueue.length], [[9, true, null], true, true, 0]);
check('q10 to q12: the codes of the board, the end, then the drawing', [next(), next(), next()], [[10, true, null], [11, true, null], [12, true, null]]);
check('q11: the job of the end has the number it says', tells(11, 'say', [' ' + hex(PATCALLS.EXIT, 2) + 'H']), true);
check('q12: the drawing has the key, its code twice and the call', ['en', 'tr'].map(function (l) { var t = said('l-key', l); return [t.indexOf('5') >= 0, t.filter(function (x) { return x === hex(KEY5, 2); }).length, t.indexOf('INT 28H') > 0]; }), [[true, 2, true], [true, 2, true]]);
var BOARD = readFile(TEST_ROOT + '/app/panels/board.js');
check('the speed a reload of the page goes back to is the one the third lesson says', [/<option value="20" selected/.test(readFile(TEST_ROOT + '/index.html')), L.LESSONS[2].steps[10].say.every(function (t) { return / 20 Hz/.test(t); })], [true, true]);
check('q: with the 0 in front it is a number, without it the box', ['0AH', 'AH'].map(function (n) { load('MOV AH,' + n); return asmLines[0].bytes; }), [[0xB4, 0x0A], [0x8A, 0xE4]]);
check('q: the card, its Queue and its Clear are on the page by those names', ['aria-label="Keypad"', '>Queue<', '>Clear<', 'id="kpClear"', 'id="kpQueue"', 'data-key="'].filter(function (x) { return BOARD.indexOf(x) < 0; }), []);

var MENU = readFile(TEST_ROOT + '/index.html').split('id="overflowMenu"')[1].split('</div>')[0];
check('How to use in the menu opens the lessons, and nothing else there does', [/lessonStart\(\)">How to use</.test(MENU), MENU.split('lessonStart').length, MENU.indexOf('howto/')], [true, 2, -1]);
check('the slides are one link away, in the lesson', /<a [^>]*id="lessonSlides" href="howto\/"/.test(readFile(TEST_ROOT + '/index.html')), true);

report('lessons');
