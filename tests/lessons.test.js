// The lessons (app/lessons/data.js): their two rules, and each lesson taken
// through the assembler and the CPU.
//
// The rules: one step gives one new thing, and a step uses only what it or a step
// before it gave. The way through: here the student is a script that opens the
// program, steps, goes back, edits, assembles and steps, also at the wrong time.
// The lesson must move on only when the step is done, and the numbers in its
// sentences must be the ones the CPU gives. The strip and the ring
// (app/lessons/ui.js) are the page's.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
var L = new Function(readFile(TEST_ROOT + '/app/lessons/data.js') + '\nreturn { LESSONS: LESSONS, lessonNow: lessonNow, lessonNumber: lessonNumber };')();
var UI = readFile(TEST_ROOT + '/app/lessons/ui.js'), PAGE = readFile(TEST_ROOT + '/index.html');

// What a sentence may name only once a step has taught it: every instruction,
// register and flag, the buttons, and words with a meaning of their own here.
var WORDS = ['Step', 'Back', 'Fwd', 'Run', 'Reset', 'Assemble', 'Pause', 'instruction', 'register', 'memory', 'byte', 'hex', 'assembler',
  'simulator', 'machine code', 'breakpoint', 'comment', 'label', 'komut', 'bellek', 'bayt', 'simülatör', 'makine kodu', 'yorum', 'etiket'];
function names(text) {
  var plain = text.replace(/\*\*/g, '');
  return (plain.match(/\b[A-Z]{2,}\b/g) || []).concat(WORDS.filter(function (w) { return plain.indexOf(w) >= 0; }))
    .filter(function (w, i, all) { return all.indexOf(w) === i; });
}
function sentences(s) { return [s.say, s.then, s.stray].filter(Boolean); }

L.LESSONS.forEach(function (l) {
  var known = [], twice = [], early = [];
  l.steps.forEach(function (s, i) {
    if (s.teaches && known.indexOf(s.teaches) >= 0) twice.push(i + 1);
    var own = s.teaches ? [s.teaches] : [];
    sentences(s).forEach(function (t) { t.forEach(function (one) {
      names(one).forEach(function (w) { if (known.concat(own, s.sees || []).indexOf(w) < 0) early.push([i + 1, w]); });
    }); });
    known = known.concat(own);
  });
  check(l.id + ': every step says what it teaches, one thing or nothing', l.steps.filter(function (s) {
    return s.teaches !== null && !(typeof s.teaches === 'string' && /^\w+$/.test(s.teaches));
  }).length, 0);
  check(l.id + ': no step teaches a thing again', twice, []);
  check(l.id + ': no sentence names what no step has taught yet', early, []);
  check(l.id + ': what is taught by its name is named in that step', l.steps.filter(function (s) {
    return /^[A-Z]/.test(s.teaches || '') && !s.say.every(function (t) { return names(t).indexOf(s.teaches) >= 0; });
  }).length, 0);
  check(l.id + ': its program uses only the taught names', names(l.program).filter(function (w) { return known.indexOf(w) < 0; }), []);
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
    return (s.at && UI.indexOf('\n  ' + s.at + ': ') < 0) || (s.then && UI.indexOf('\n  ' + s.look + ': ') < 0);
  }).length, 0);
});
check('the names check sees an instruction, a register and a word', names('**SUB** takes BX, see memory'), ['SUB', 'BX', 'memory']);
var ids = (UI.match(/getElementById\('([^']+)'\)/g) || []).map(function (m) { return m.slice(16, -2); });
check('the page has the elements the lesson uses', [ids.length > 5, ids.filter(function (id) { return PAGE.indexOf('id="' + id + '"') < 0; })], [true, []]);

// The program's number, in the ways a student may write it.
var P = L.LESSONS[0].program;
check('the number on line 2', [P, P.replace('3', '4'), 'mov al, 5\n\n add al,04h ; four', P.replace('3', ''), P.replace('3', '44'), P + ' HLT', P.replace('5', '6'), 'NOP', ''].map(L.lessonNumber),
  [3, 4, 4, NaN, NaN, NaN, NaN, NaN, NaN]);

// lessonState of ui.js, over the engine; the tab in front and the history are the page's.
var first = L.LESSONS[0], at = 0, done = false, tab = null, past = [], future = [];
var stateOf = new Function('lesson', 'activeTabKey', 'ed', 'asmLines', 'ic', 'running', 'lessonNumber',
  UI.slice(UI.indexOf('function lessonState()'), UI.indexOf('// The places a ring')) + 'var lesson286 = { lesson: lesson }; return lessonState();');
var runs = false;
// AL in the CPU, and in the sentence on the strip, in both languages.
function al() {
  var s = first.steps[at];
  return [getAL()].concat((s.then || s.say).map(function (t) { return parseInt((/\b0\d\b/.exec(t) || [])[0], 16); }));
}
function look() {
  var now = L.lessonNow(first, at, done, stateOf(first, tab, __ed, asmLines, ic, runs, L.lessonNumber));
  at = now.at; done = now.done;
  return [at + 1, done, now.away ? 'away' : now.fix];
}
function next() { at++; done = false; return look(); }
function step() { past.push(captureSnap()); future = []; execOne(); }
function back() { future.push(captureSnap()); restoreSnap(past.pop()); }
function load(text) { past = []; future = []; return assemble(text).ok; }
var NEW = P.replace('3', '4');

load('ORG 100H\nMOV AL,1\nHLT'); tab = 'mine.asm';
check('1: waits for the program', look(), [1, false, null]);
tab = first.key; load(P); step();
check('1: waits while its first line has run', look(), [1, false, null]);
back();
check('1: the program is open', look(), [1, true, null]);
check('2: AL is read', next(), [2, true, null]);
check('3: AL is 00 as it says', [next(), al()], [[3, true, null], [0, 0, 0]]);
step();
check('3: Step too early: back first, and no Next', look(), [3, false, 'back']);
back();
var barLine = function () { var l = asmLines.filter(function (a) { return a.addr === IP; })[0]; return l ? l.ln : null; };
check('4: the bar is on line 1 as it says', [next(), barLine()], [[4, true, null], 1]);
check('5: MOV is read', next(), [5, true, null]);
check('6: waits for Step', next(), [6, false, null]);
step(); step();
check('6: two Steps: back first', look(), [6, false, 'back']);
back();
check('6: done, and AL is 05 as it says', [look(), al()], [[6, true, null], [5, 5, 5]]);
step();
check('6: stays done while the student goes on', look(), [6, true, null]);
check('7: ahead: back first', next(), [7, false, 'back']);
back();
check('7: ADD is read, with the bar on line 2 as it says', [look(), barLine()], [[7, true, null], 2]);
load(P);
check('7: after a Reset: Step first', look(), [7, false, 'step']);
step(); look();
check('8: waits for Step', next(), [8, false, null]);
runs = true;
check('8: Run pressed: Pause first', look(), [8, false, 'pause']);
runs = false; step();
check('8: done, AL is 08 and the bar is gone as it says', [look(), al(), barLine()], [[8, true, null], [8, 8, 8], null]);
check('9: waits for Back', next(), [9, false, null]);
back();
check('9: done, and AL is 05 as it says', [look(), al()], [[9, true, null], [5, 5, 5]]);
check('10: that it is loaded is read', next(), [10, true, null]);
check('11: waits for the change', next(), [11, false, null]);
__ed.value = P.replace('3', '7'); tab = first.file;
check('11: another number: waits', look(), [11, false, null]);
__ed.value = NEW;
check('11: done, in the copy, and the processor still has 3 as it says', [look(), asmLines[1].bytes], [[11, true, null], [4, 3]]);
check('12: waits for Assemble', next(), [12, false, null]);
__ed.value = P;
check('12: the text put back: the change again', look(), [11, false, null]);
__ed.value = NEW; look(); next(); load(NEW);
check('12: done, the bar is on line 1 and AL is 00 as it says', [look(), barLine(), al(), asmLines[1].bytes], [[12, true, null], 1, [0, 0, 0], [4, 4]]);
check('13: waits for two Steps', next(), [13, false, null]);
step();
check('13: one is not enough', look(), [13, false, null]);
tab = 'mine.asm';
check('13: another file in front: away', look(), [13, false, 'away']);
tab = 'first-lesson-2.asm'; load(P); __ed.value = NEW;
check('13: the old program loaded: Assemble first', look(), [13, false, 'assemble']);
load(NEW); step(); step();
check('13: done, and AL is 09 as it says', [look(), al()], [[13, true, null], [9, 9, 9]]);
at = 3; done = false; tab = first.file;
check('before the change, a changed copy in front: away', look(), [4, false, 'away']);

report('lessons');
