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
var L = new Function(readFile(TEST_ROOT + '/app/lessons/data.js') + '\nreturn { LESSONS: LESSONS, lessonNow: lessonNow, lessonNumber: lessonNumber, lessonLoaded: lessonLoaded };')();
var UI = readFile(TEST_ROOT + '/app/lessons/ui.js'), PAGE = readFile(TEST_ROOT + '/index.html');

// What a sentence may name only once a step has taught it: every instruction,
// register and flag, the buttons, and words with a meaning of their own here.
var WORDS = ['processor', 'Step', 'Back', 'Fwd', 'Run', 'Reset', 'Assemble', 'Pause', 'instruction', 'register', 'memory', 'byte', 'hex', 'assembler',
  'simulator', 'machine code', 'breakpoint', 'comment', 'label', 'komut', 'bellek', 'bayt', 'simülatör', 'makine kodu', 'yorum', 'etiket'];
function names(text) {
  var plain = text.replace(/\*\*/g, '');
  return (plain.match(/\b[A-Z]{2,}\b/g) || []).concat(WORDS.filter(function (w) { return plain.indexOf(w) >= 0; }))
    .filter(function (w, i, all) { return all.indexOf(w) === i; });
}
function sentences(s) { return [s.say, s.then, s.stray].filter(Boolean); }

var known = [];   // what the lessons before gave, too
L.LESSONS.forEach(function (l) {
  var twice = [], early = [];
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
check('the number on line 2', [P, P.replace('3', '4'), 'mov al, 5\n\n add al,04h ; four', P.replace('3', ''), P.replace('3', '44'), P + ' HLT', P.replace('5', '6'), 'NOP', ''].map(function (t) { return L.lessonNumber(t, L.LESSONS[0]); }),
  [3, 4, 4, NaN, NaN, NaN, NaN, NaN, NaN]);

// lessonState of ui.js, over the engine; the tab in front and the history are the page's.
var first = L.LESSONS[0], lesson = first, spd = 20, at = 0, done = false, tab = null, past = [], future = [];
var stateOf = new Function('lesson', 'activeTabKey', 'ed', 'asmLines', 'ic', 'running', 'spd', 'lessonNumber', 'lessonLoaded',
  UI.slice(UI.indexOf('function lessonState()'), UI.indexOf('// The places a ring')) + 'var lesson286 = { lesson: lesson }; return lessonState();');
var runs = false;
// AL in the CPU, and in the sentence in the balloon, in both languages.
function al() {
  var s = lesson.steps[at];
  return [getAL()].concat((s.then || s.say).map(function (t) { return parseInt((/\b0\d\b/.exec(t) || [])[0], 16); }));
}
function look() {
  var now = L.lessonNow(lesson, at, done, stateOf(lesson, tab, __ed, asmLines, ic, runs, spd, L.lessonNumber, L.lessonLoaded));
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
// the number a sentence of the step gives, in both languages
function says(n, what, number) { return lesson.steps[n - 1][what].every(function (t) { return new RegExp('(^|[^0-9])' + number + '([^0-9]|$)').test(t); }); }
var barLine = function () { var l = asmLines.filter(function (a) { return a.addr === IP; })[0]; return l ? l.ln : null; };
check('1: the program adds the two numbers of its sentence', [says(1, 'say', 5), says(1, 'say', 3), asmLines[0].bytes[1], asmLines[1].bytes[1]], [true, true, 5, 3]);
check('2: the processor is read', next(), [2, true, null]);
check('3: AL is read, and is 0 as it says', [next(), getAL(), says(3, 'say', 0)], [[3, true, null], 0, true]);
step();
check('3: Step too early: back first, and no Next', look(), [3, false, 'back']);
back();
check('4: MOV is read, not done yet as it says', [next(), barLine(), getAL()], [[4, true, null], 1, 0]);
check('5: waits for Step', next(), [5, false, null]);
step(); step();
check('5: two Steps: back first', look(), [5, false, 'back']);
back();
check('5: done, and AL is 5 as it says', [look(), getAL(), says(5, 'then', 5)], [[5, true, null], 5, true]);
step();
check('5: stays done while the student goes on', look(), [5, true, null]);
check('6: ahead: back first', next(), [6, false, 'back']);
back();
check('6: AL is 05 as it says', [look(), al()], [[6, true, null], [5, 5, 5]]);
check('7: the bar is on the second line as it says', [next(), barLine()], [[7, true, null], 2]);
check('8: ADD is read', next(), [8, true, null]);
load(P);
check('8: after a Reset: Step first', look(), [8, false, 'step']);
step(); look();
check('9: waits for Step', next(), [9, false, null]);
runs = true;
check('9: Run pressed: Pause first', look(), [9, false, 'pause']);
runs = false; step();
check('9: done, AL is 08 and the bar is gone as it says', [look(), al(), says(9, 'then', 8), barLine()], [[9, true, null], [8, 8, 8], true, null]);
check('10: waits for Back', next(), [10, false, null]);
back();
check('10: done, and AL is 05 as it says', [look(), al()], [[10, true, null], [5, 5, 5]]);
check('11: that the processor has a copy is read', next(), [11, true, null]);
check('12: waits for the change', next(), [12, false, null]);
__ed.value = P.replace('3', '7'); tab = first.file;
check('12: another number: waits', look(), [12, false, null]);
__ed.value = NEW;
check('12: done, in the copy, and the processor still has 3 as it says', [look(), asmLines[1].bytes], [[12, true, null], [4, 3]]);
check('13: waits for Assemble', next(), [13, false, null]);
__ed.value = P;
check('13: the text put back: the change again', look(), [12, false, null]);
__ed.value = NEW; look(); next(); load(NEW);
check('13: done, the bar is on line 1 and AL is 00 as it says', [look(), barLine(), al(), asmLines[1].bytes], [[13, true, null], 1, [0, 0, 0], [4, 4]]);
check('14: waits for two Steps', next(), [14, false, null]);
step();
check('14: one is not enough', look(), [14, false, null]);
tab = 'mine.asm';
check('14: another file in front: away', look(), [14, false, 'away']);
tab = 'first-lesson-2.asm'; load(P); __ed.value = NEW;
check('14: the old program loaded: Assemble first', look(), [14, false, 'assemble']);
load(NEW); step(); step();
check('14: done, and AL is 09 as it says', [look(), al(), says(14, 'then', 9)], [[14, true, null], [9, 9, 9], true]);
check('15: the goodbye is there', next(), [15, true, null]);
tab = 'mine.asm'; __ed.value = 'NOP'; back(); runs = true;
check('15: whatever the student does', look(), [15, true, null]);
runs = false; load(NEW); tab = first.file; __ed.value = NEW;
at = 3; done = false;
check('before the change, a changed copy in front: away', look(), [4, false, 'away']);

// The second lesson: Run, Pause, the speed and Reset.
var second = L.LESSONS[1], Q = second.program;
check('the second program, in the ways a student may write it', [Q, 'again: mov al,01h\nmov al , 2 ; two\n\njmp again', Q.replace('2', '3'), Q.replace('AGAIN:', ''), P, ''].map(function (t) { return L.lessonNumber(t, second); }),
  [0, 0, NaN, NaN, NaN, NaN]);
lesson = second; at = 0; done = false; spd = 20; tab = first.file; __ed.value = NEW; load(NEW);
check('2.1: waits for its program', look(), [1, false, null]);
tab = second.key; __ed.value = Q; load(Q);
check('2.1: the program is open, and puts 1 and 2 in AL as it says', [look(), says(1, 'say', 1), says(1, 'say', 2), asmLines.map(function (a) { return a.bytes.join(); })], [[1, true, null], true, true, ['176,1', '176,2', '235,250']]);
check('2.2, 2.3: the name and JMP are read', [next(), next()], [[2, true, null], [3, true, null]]);
check('2.4: waits for two Steps', next(), [4, false, null]);
step(); var one = getAL(); look();
check('2.4: one is not enough, and AL is 01', [look(), one], [[4, false, null], 1]);
step();
check('2.4: done, and AL is 02 as it says', [look(), getAL(), says(4, 'then', '01'), says(4, 'then', '02')], [[4, true, null], 2, true, true]);
check('2.5: waits for the JMP on line 3', [next(), barLine()], [[5, false, null], 3]);
step();
check('2.5: done, the bar is on line 1 and AL did not change, as it says', [look(), barLine(), getAL()], [[5, true, null], 1, 2]);
check('2.6: that it never ends is read', next(), [6, true, null]);
check('2.7: waits for Run', next(), [7, false, null]);
step();
check('2.7: a Step more does not matter', look(), [7, false, null]);
runs = true;
check('2.7: done while it runs', look(), [7, true, null]);
check('2.8: waits for Pause', next(), [8, false, null]);
tab = 'mine.asm';
check('2.8: another file in front: away', look(), [8, false, 'away']);
tab = second.key; for (var n = 0; n < 40; n++) execOne();
runs = false;
check('2.8: done, and there is a next job as it says', [look(), barLine() !== null], [[8, true, null], true]);
check('2.9: waits for 5 Hz', next(), [9, false, null]);
spd = 100;
check('2.9: another speed: waits', look(), [9, false, null]);
spd = 5;
check('2.9: done, and the list has the speed it says', [look(), lesson.steps[8].say.every(function (t) { return (t.match(/\d+/g) || []).join() === '5,5'; }), PAGE.indexOf('<option value="5">5 Hz</option>') > 0], [[9, true, null], true, true]);
check('2.10: waits for Run', next(), [10, false, null]);
runs = true;
check('2.10: done while it runs', look(), [10, true, null]);
check('2.11: waits for Reset', next(), [11, false, null]);
runs = false;
check('2.11: a Pause is not enough', look(), [11, false, null]);
load(Q);
check('2.11: done, the bar is on line 1 and AL is 00 as it says', [look(), barLine(), getAL(), says(11, 'then', '00')], [[11, true, null], 1, 0, true]);
check('2.12: the goodbye is there', next(), [12, true, null]);
at = 6; done = false; load(P); __ed.value = Q;
check('2.7: another program in the processor: Assemble first', look(), [7, false, 'assemble']);
runs = true;
check('2.7: and it runs: Pause first', look(), [7, false, 'pause']);
runs = false; load(Q); __ed.value = Q.replace('2', '3');
check('2.7: the text changed: away', look(), [7, false, 'away']);

report('lessons');
