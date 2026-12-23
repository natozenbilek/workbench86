// The lessons (app/lessons/data.js), taken through the assembler and the CPU.
//
// Each step of a lesson waits for a state of the page, then says what the
// student sees. Here the student is a script: it opens the lesson's example,
// steps, goes back, runs, edits, assembles and steps, and at each step the
// lesson must move on, only then, and the numbers in its sentences must be the
// ones the CPU gives. The strip and the ring (app/lessons/ui.js) are the page's.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
var L = new Function(readFile(TEST_ROOT + '/app/lessons/data.js') + '\nreturn { LESSONS: LESSONS, lessonNow: lessonNow };')();
var UI = readFile(TEST_ROOT + '/app/lessons/ui.js'), PAGE = readFile(TEST_ROOT + '/index.html');
var EXAMPLES = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json'));
EXAMPLES = Array.isArray(EXAMPLES) ? EXAMPLES : EXAMPLES[Object.keys(EXAMPLES).filter(function (k) { return Array.isArray(EXAMPLES[k]); })[0]];

L.LESSONS.forEach(function (l) {
  var ex = EXAMPLES.filter(function (e) { return e.name === l.file; })[0] || { file: '' };
  check(l.id + ': its program is an example of that name, folder and file', ex.file, l.folder + '/' + l.row);
  check(l.id + ': every sentence is there in English and in Turkish, and marks the same words', l.steps.filter(function (s) {
    var marks = function (t) { return (t.match(/\*\*[^*]+\*\*/g) || []).sort().join(); };
    return [s.say, s.then].concat(s.stray ? [s.stray[1]] : []).some(function (t) {
      return t.length !== 2 || !t[0] || !t[1] || t[0] === t[1] || marks(t[0]) !== marks(t[1]) || t.join('').split('**').length % 2 !== 1;
    });
  }).length, 0);
  check(l.id + ': every place it marks is one ui.js knows', l.steps.filter(function (s) {
    return UI.indexOf('\n  ' + s.at + ': ') < 0 || UI.indexOf('\n  ' + s.look + ': ') < 0;
  }).length, 0);
});
var ids = (UI.match(/getElementById\('([^']+)'\)/g) || []).map(function (m) { return m.slice(16, -2); });
check('the page has the elements the lesson uses', [ids.length > 5, ids.filter(function (id) { return PAGE.indexOf('id="' + id + '"') < 0; })], [true, []]);

// lessonState of ui.js, over the engine; onFile and the history are the page's.
var page = { key: null, past: [], future: [] }, first = L.LESSONS[0], at = 0, done = false;
var stateOf = new Function('page', 'lesson', 'ed', 'g', UI.slice(UI.indexOf('function lessonState()'), UI.indexOf('// The places a ring')) +
  'var lesson286 = { lesson: lesson }, activeTabKey = page.key, asmLines = g.asmLines, ic = g.ic, halt = g.halt, stepFuture = page.future;' +
  'function getAL() { return g.al; } return lessonState();');
function look() {
  var now = L.lessonNow(first, at, done, stateOf(page, first, __ed, { asmLines: asmLines, ic: ic, halt: halt, al: getAL() }));
  at = now.at; done = now.done;
  return [at, done, now.away];
}
function next() { at++; done = false; return look(); }
function step() { page.past.push(captureSnap()); page.future = []; execOne(); }
function back() { page.future.push(captureSnap()); restoreSnap(page.past.pop()); }
function load(text) { page.past = []; page.future = []; return assemble(text).ok; }
var PA01 = readFile(TEST_ROOT + '/examples/' + first.folder + '/' + first.row), lines = PA01.split('\n');
var CHANGED = PA01.replace('MOV     AL,80H', 'mov al, 90h');

check('line 6 of the program is the one the lesson names', /^\s+MOV\s+AL,80H/.test(lines[5]), true);
load('ORG 100H\nMOV AL,1\nHLT'); page.key = 'mine.asm';
check('another file in front: the first step waits', look(), [0, false, false]);
page.key = first.file; load(CHANGED);
check('its copy, changed before: the first step waits for the example', look(), [0, false, false]);
load(PA01); __ed.value = CHANGED;
check('changed, with the old program still loaded: it waits too', look(), [0, false, false]);
load(PA01);
check('the example is open', look(), [0, true, false]);
check('Step: waits', next(), [1, false, false]);
step();
check('Step: done, and AX is 0080 as it says', [look(), AX], [[1, true, false], 0x80]);
check('the next instruction is the SUB it names', asmLines.filter(function (a) { return a.addr === IP; })[0].ln, 7);
check('Back: waits', next(), [2, false, false]);
back();
check('Back: done, and AL is 00 as it says', [look(), getAL()], [[2, true, false], 0]);
check('Run: waits', next(), [3, false, false]);
for (var i = 0; i < 100 && !halt; i++) step();
check('Run: done after the 6 instructions it says', [look(), ic, first.steps[3].then.every(function (t) { return / 6\.$/.test(t); })], [[3, true, false], 6, true]);
check('the change: waits, also for a wrong one', [next(), (__ed.value = PA01.replace('80H ', '91H '), look())], [[4, false, false], [4, false, false]]);
__ed.value = CHANGED; page.key = first.row;
check('the change: done, in the copy, in small letters and with spaces too', look(), [4, true, false]);
check('Assemble: waits', next(), [5, false, false]);
__ed.value = PA01;
check('the text put back before Assemble: back to the change', look(), [4, false, false]);
__ed.value = CHANGED; at = 5;
load(CHANGED);
check('Assemble: done, and the bytes are the B0 90 it says', [look(), asmLines[0].bytes], [[5, true, false], [0xB0, 0x90]]);
check('Step again: waits', next(), [6, false, false]);
__ed.value = PA01;
check('the text put back: the lesson goes back to the change', look(), [4, false, false]);
__ed.value = CHANGED; at = 6; done = false; load(PA01); __ed.value = CHANGED;
check('the old program loaded again: it goes back to Assemble', look(), [5, false, false]);
at = 6; done = false; load(CHANGED); step();
check('Step again: done, and AL is 90 as it says', [look(), getAL()], [[6, true, false], 0x90]);
page.key = 'mine.asm'; __ed.value = 'NOP';
check('another file in front: away, and the step is kept', look(), [6, true, true]);

report('lessons');
