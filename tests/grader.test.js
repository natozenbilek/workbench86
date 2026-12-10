// The grader (grader/runner.js and grader/check.js) on the eight example
// assignments in grader/examples: five on memory and registers, three on the
// board's devices (PA19, PA24, PA28), with a timeline of events.
//
// - Every teacher's solution passes its own test.
// - Every program in tests/grader/programs.json gets the result it lists:
//   mistakes made by hand are caught (wrong, timeout, fault, assemble_error),
//   programs that reach the right result another way pass, and the mistakes the
//   tests cannot catch are listed as passing, with the reason in "what".
// - Programs marked "timing" differ from the solution in their timing only:
//   "right" ones are right on the board, "wrong" ones are not. A right one that
//   fails is a false fail of the time tolerance, a wrong one that passes a false
//   pass; both are counted.
// - The same seed gives the same inputs; a failing random input is made smaller.
// - A broken test definition is refused with a message.
// - Interrupts, objects, ports and the 8259 as the timeline drives them.
// - Each bug a review found, on the program that showed it: these checks fail
//   on the code before the fix.
// Runs share one scope here; grader/grade.js gives every run a fresh one.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
function dirOf(p) { return p.slice(0, p.lastIndexOf('/')); }

var G = WB86Grader;
// Not named run: osascript calls a global run() as the script's entry point.
function runOnce(src, plan) { return graderRun(src, plan); }

var specs = {}, solutions = {}, caches = {};
var IO_TESTS = ['pa19-pot-controls-motor', 'pa24-organ-keypad', 'pa28-timer-piezo-1khz'];
['pa04-add-4-bytes', 'pa09-copy-string', 'pa10-compare-with-7f', 'pa11-find-largest', 'pa12-bit-inspection'].concat(IO_TESTS).forEach(function (name) {
  var file = TEST_ROOT + '/grader/examples/' + name + '/assignment.test.json';
  var text = readFile(file), spec = null;
  check(name + ': the test is readable', text !== null, true);
  try { spec = G.parseSpec(text); } catch (e) { check(name + ': the test parses', e.message, 'parsed'); return; }
  var sol = readFile(dirOf(file) + '/' + spec.solution);
  check(name + ': the solution is readable', sol !== null, true);
  if (sol === null) return;
  specs[name] = spec; solutions[name] = sol;
  // The solution's runs, kept for every program graded on this test (as grade.js does).
  caches[name] = {};
  var self = G.gradeProgram(spec, sol, sol, runOnce, { shrink: false, cache: caches[name] });
  check(name + ': the solution passes its own test',
    [self.result, self.specErrors.length, self.casesPassed, self.randomPassed],
    ['pass', 0, spec.cases.length, spec.trials]);
  ['assignment.md', 'skeleton.asm'].forEach(function (f) {
    check(name + ': ' + f + ' is there', readFile(dirOf(file) + '/' + f) !== null, true);
  });
  // The skeleton assembles, and fails the test until it is filled in.
  var skel = readFile(dirOf(file) + '/skeleton.asm');
  if (skel !== null) check(name + ': the bare skeleton does not pass', G.gradeProgram(spec, skel, sol, runOnce, { shrink: false, cache: caches[name] }).result, 'wrong');
  // A test that names a label: its assignment tells the students the label is looked up in their own program.
  var namesLabel = spec.inputs.concat(spec.outputs).some(function (x) { return x.at !== undefined && typeof x.at !== 'number' && /(^|[^0-9A-Za-z_])[A-Za-z_]/.test(String(x.at)); });
  check(name + ': a label the test names is explained in the assignment', !namesLabel || /looked up in your own program/.test(readFile(dirOf(file) + '/assignment.md') || ''), true);
});

var programs = JSON.parse(readFile(TEST_ROOT + '/tests/grader/programs.json') || '[]');
check('there are hand-made programs', programs.length >= 20, true);
var caught = 0, caughtIo = 0, falsePass = 0, falseFail = 0, timingRight = 0, timingWrong = 0;
programs.forEach(function (p) {
  var spec = specs[p.test], src = readFile(TEST_ROOT + '/tests/grader/' + p.file);
  if (!spec || src === null) { check(p.file + ' can be graded', false, true); return; }
  var v = G.gradeProgram(spec, src, solutions[p.test], runOnce, { cache: caches[p.test] });
  check(p.file + ' (' + p.what + ')', v.result, p.expect);
  if (p.expect !== 'pass') { caught++; if (IO_TESTS.indexOf(p.test) >= 0) caughtIo++; }
  if (p.timing === 'right') { timingRight++; if (v.result !== 'pass') falseFail++; }
  if (p.timing === 'wrong') { timingWrong++; if (v.result === 'pass') falsePass++; }
  // A failure always says which input and what was wrong.
  if (v.result === 'wrong') check(p.file + ': the feedback says what is wrong', (v.firstFail && v.firstFail.diffs ? /Expected |It wrote past/ : /Keep the ORG|Unknown name/).test(G.feedback(spec, v, spec.seed)), true);
});
check('at least ten hand-made mistakes are caught', caught >= 10, true);
check('at least ten hand-made mistakes on the board\'s devices are caught', caughtIo >= 10, true);
// The time tolerance: no right program fails on its timing alone; two wrong
// ones pass (PA24 half a semitone flat, within the 5%; PA28 at 2 kHz, where
// the simulator's timer gives no times to compare).
check('timing: right programs that fail (false fails), of ' + timingRight, falseFail, 0);
check('timing: wrong programs that pass (false passes), of ' + timingWrong, falsePass, 2);

// The same seed, the same trials; another seed, other values.
(function () {
  var spec = specs['pa04-add-4-bytes'];
  if (!spec) return;
  var a = G.makeTrials(spec, 5, 20), b = G.makeTrials(spec, 5, 20), c = G.makeTrials(spec, 6, 20);
  check('same seed, same inputs', JSON.stringify(a.map(function (t) { return t.values; })), JSON.stringify(b.map(function (t) { return t.values; })));
  check('another seed, other inputs', JSON.stringify(a.map(function (t) { return t.values; })) === JSON.stringify(c.map(function (t) { return t.values; })), false);
  check('trial 7 does not depend on how many trials', JSON.stringify(G.makeTrials(spec, 5, 8)[spec.cases.length + 6].values), JSON.stringify(a[spec.cases.length + 6].values));
})();

// Shrinking: the signed compare in PA10 fails only from 80H up, and the smallest
// failing input found must still be one of those.
(function () {
  var spec = specs['pa10-compare-with-7f'];
  if (!spec) return;
  var src = readFile(TEST_ROOT + '/tests/grader/pa10-compare-with-7f/signed-compare.asm');
  var noCases = JSON.parse(JSON.stringify(spec));
  noCases.cases = [];
  var v = G.gradeProgram(noCases, src, solutions['pa10-compare-with-7f'], runOnce);
  check('shrink: a smaller failing input is reported', !!(v.shrunk && v.shrunk.diffs), true);
  if (v.shrunk) check('shrink: the smallest failing byte is 80H', v.shrunk.values.byte[0], 0x80);
  var s9 = specs['pa09-copy-string'];
  if (s9) {
    var src9 = readFile(TEST_ROOT + '/tests/grader/pa09-copy-string/starts-one-byte-early.asm');
    var n9 = JSON.parse(JSON.stringify(s9));
    n9.cases = [];
    var v9 = G.gradeProgram(n9, src9, solutions['pa09-copy-string'], runOnce);
    check('shrink: a failing string becomes one character', v9.shrunk && v9.shrunk.values.string, 'A');
  }
})();

// A test definition that cannot work is refused, and says why.
(function () {
  function refused(def) { try { G.parseSpec(def); return 'accepted'; } catch (e) { return e.message; } }
  var ok = { format: G.FORMAT, inputs: [], outputs: [{ register: 'AX' }], cases: [{ name: 'c' }] };
  function withField(k, v) { var d = JSON.parse(JSON.stringify(ok)); d[k] = v; return d; }
  check('a good definition is accepted', refused(ok), 'accepted');
  check('wrong format', /format/.test(refused(withField('format', 'x'))), true);
  check('nothing to compare', /outputs/.test(refused(withField('outputs', []))), true);
  check('SP cannot be set', /cannot|can set/.test(refused(withField('inputs', [{ register: 'SP' }]))), true);
  check('a value too big for a byte', /fit/.test(refused({ format: G.FORMAT, inputs: [{ register: 'AL' }], outputs: [{ register: 'AX' }], cases: [{ inputs: { AL: 300 } }] })), true);
  check('an unknown input in a case', /no input/.test(refused(withField('cases', [{ inputs: { BX: 1 } }]))), true);
  check('min above max', /min/.test(refused(withField('inputs', [{ register: 'AL', min: 9, max: 3 }]))), true);
  check('two outputs with one name', /two outputs/.test(refused(withField('outputs', [{ register: 'AX' }, { register: 'AX' }]))), true);
  check('an unknown field, with the one it was probably meant to be', /unknown field "expected".*"expect"/.test(refused(withField('cases', [{ expected: { AX: 1 } }]))), true);
  check('an unknown field at the top', /unknown field "tials"/.test(refused(withField('tials', 5))), true);
  check('a note field starting with _ is allowed', refused(withField('_note', 'for the TA')), 'accepted');
  check('an expected value too big for the register', /fit/.test(refused(withField('cases', [{ expect: { AX: 70000 } }]))), true);
  check('register and memory in one input', /more than one/.test(refused(withField('inputs', [{ register: 'AL', memory: '100H' }]))), true);
})();

// A label of the program keeps its own value (it is not filled), a missing
// label made of hex letters is still missing, and ports the simulator models
// cannot be set by a test.
(function () {
  var spec = G.parseSpec({ format: G.FORMAT, inputs: [{ name: 'n', memory: 'N', max: 9 }],
    outputs: [{ name: 'count', memory: 'COUNT' }], random: { trials: 10 } });
  var counter = '        ORG 0200H\n        JMP START\nCOUNT   DB 0\nSTART:  MOV CL,[N]\n        MOV CH,0\n        JCXZ DONE\n' +
    'AGAIN:  INC BYTE PTR [COUNT]\n        LOOP AGAIN\nDONE:   MOV AH,4\n        INT 28H\nN       DB 0\n';
  // Were COUNT filled, the solution's answer would follow the fill, and the
  // check of the solution against another fill would refuse it.
  var v = G.gradeProgram(spec, counter, counter, runOnce);
  check('a COUNT DB 0 the program counts in keeps its 0', [v.result, v.randomPassed, v.specErrors.length], ['pass', 10, 0]);
  var zeroesFirst = counter.replace('START:  MOV CL,[N]', 'START:  MOV BYTE PTR [COUNT],0\n        MOV CL,[N]');
  check('a student who zeroes COUNT first passes too', G.gradeProgram(spec, zeroesFirst, counter, runOnce).result, 'pass');
  var hexSpec = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: 'CC' }], random: { trials: 2 } });
  var noLabel = G.gradeProgram(hexSpec, '        ORG 0200H\n        MOV AH,4\n        INT 28H\n', '        ORG 0200H\n        MOV AH,4\n        INT 28H\nCC      DB 1\n', runOnce);
  check('a missing label CC is reported, not read as hex', /Unknown name CC/.test(noLabel.message), true);
  function refused(def) { try { G.parseSpec(def); return 'accepted'; } catch (e) { return e.message; } }
  check('Port 1 cannot be set by a test', /simulator itself/.test(refused({ format: G.FORMAT, inputs: [{ port: '90H' }], outputs: [{ register: 'AL' }] })), true);
  check('a 0 in a string alphabet is refused', /alphabet/.test(refused({ format: G.FORMAT, inputs: [{ memory: '100H', type: 'string', alphabet: 'A\u0000' }], outputs: [{ register: 'AL' }] })), true);
  check('values must fit the type', /fit/.test(refused({ format: G.FORMAT, inputs: [{ memory: '100H', values: [300] }], outputs: [{ register: 'AL' }] })), true);
})();

// A solution that leaves an output unwritten is refused: the students would
// be graded against random bytes. An input over the code is reported, and so
// is an address outside the segment.
(function () {
  var spec = G.parseSpec({ format: G.FORMAT, inputs: [{ name: 'x', memory: '1000H' }],
    outputs: [{ name: 'y', memory: '2000H' }], cases: [{ name: 'zero', inputs: { x: 0 } }], random: { trials: 30 } });
  var skipsZero = '        ORG 0200H\n        MOV AL,[1000H]\n        OR AL,AL\n        JZ DONE\n        MOV [2000H],AL\nDONE:   MOV AH,4\n        INT 28H\n';
  var v = G.gradeProgram(spec, skipsZero, skipsZero, runOnce, { shrink: false });
  check('a solution that does not always write its output is refused', v.specErrors.length > 0 && /does not write y/.test(v.specErrors[0]), true);
  var over = G.parseSpec({ format: G.FORMAT, inputs: [{ name: 'x', memory: '0200H' }], outputs: [{ register: 'AL' }], random: { trials: 2 } });
  var prog = '        ORG 0200H\n        MOV AL,[0200H]\n        MOV AH,4\n        INT 28H\n';
  check('an input over the code is reported', /lies on the program's code at 200H. Keep the ORG/.test(G.gradeProgram(over, prog, prog, runOnce).specErrors.join(' ')), true);
  var far = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: '10000H' }], random: { trials: 1 } });
  check('an address past 0FFFFH is reported', /outside the segment/.test(G.gradeProgram(far, prog, prog, runOnce).specErrors.join(' ')), true);
  function refused(def) { try { G.parseSpec(def); return 'accepted'; } catch (e) { return e.message; } }
  check('-200 does not fit in a byte', /fit/.test(refused({ format: G.FORMAT, inputs: [{ register: 'AL' }], outputs: [{ register: 'AX' }], cases: [{ inputs: { AL: -200 } }] })), true);
  check('-128 is 80H', G.parseSpec({ format: G.FORMAT, inputs: [{ register: 'AL' }], outputs: [{ register: 'AX' }], cases: [{ inputs: { AL: -128 } }] }).cases[0].values.AL, 0x80);
  check('a swapped letter gets a suggestion (tpye)', /did you mean "type"/.test(refused({ format: G.FORMAT, inputs: [{ memory: '100H', tpye: 'word' }], outputs: [{ register: 'AX' }] })), true);
})();

// A fixed case runs with two fills: a program that writes nothing cannot pass
// a case whose answer happens to be the first fill's byte. And a program that
// never ends is run on few inputs, not on every one.
(function () {
  var base = { format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: '2000H' }], cases: [{ name: 'one' }], random: { trials: 0 } };
  var first = G.planFor(G.parseSpec(base), G.makeTrials(G.parseSpec(base))[0]).prefill[0].bytes[0];
  var writes = '        ORG 0200H\n        MOV BYTE PTR [2000H],' + first + '\n        MOV AH,4\n        INT 28H\n';
  var nothing = '        ORG 0200H\n        MOV AH,4\n        INT 28H\n';
  check('a program that writes nothing fails although the first fill holds the answer', G.gradeProgram(G.parseSpec(base), nothing, writes, runOnce).result, 'wrong');
  var spec = specs['pa04-add-4-bytes'];
  if (spec) {
    var runs = 0, endless = '        ORG 0200H\nL:      JMP L\n';
    var v = G.gradeProgram(spec, endless, solutions['pa04-add-4-bytes'], function (src, plan) { if (src === endless) runs++; return runOnce(src, plan); });
    check('a program that never ends: timeout, and run on few inputs', [v.result, runs <= 2 * spec.cases.length + 3], ['timeout', true]);
  }
})();

// Names, addresses and long values at the edges.
(function () {
  function refused(def) { try { G.parseSpec(def); return 'accepted'; } catch (e) { return e.message; } }
  check('a name may not start with _ (a note)', /starts with _/.test(refused({ format: G.FORMAT, inputs: [{ memory: '_BUF' }], outputs: [{ register: 'AL' }] })), true);
  var prog = '        ORG 0200H\n        MOV AH,4\n        INT 28H\n';
  var far = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: 73728 }], random: { trials: 1 } });
  check('a numeric address past 0FFFFH is reported', /outside the segment/.test(G.gradeProgram(far, prog, prog, runOnce).specErrors.join(' ')), true);
  var edge = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: '0FFFEH', count: 4 }], random: { trials: 1 } });
  check('a range that runs past 0FFFFH is reported', /run past 0FFFFH/.test(G.gradeProgram(edge, prog, prog, runOnce).specErrors.join(' ')), true);
  var edgeIn = G.parseSpec({ format: G.FORMAT, inputs: [{ memory: '0FFFEH', count: 4 }], outputs: [{ register: 'AL' }], random: { trials: 1 } });
  check('an input that runs past 0FFFFH is reported', /run past 0FFFFH/.test(G.gradeProgram(edgeIn, prog, prog, runOnce).specErrors.join(' ')), true);
  var half = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: 4096.5 }], random: { trials: 1 } });
  check('an address that is not a whole number is reported', /not a whole number/.test(G.gradeProgram(half, prog, prog, runOnce).specErrors.join(' ')), true);
  var big = G.parseSpec({ format: G.FORMAT, inputs: [{ name: 'buf', memory: '1000H', count: 300 }], outputs: [{ name: 'y', memory: '3000H' }], random: { trials: 1 } });
  var writes = '        ORG 0200H\n        MOV BYTE PTR [3000H],1\n        MOV AH,4\n        INT 28H\n';
  var writes2 = writes.replace(',1', ',2');
  var detail = G.summary(big, G.gradeProgram(big, writes2, writes, runOnce, { shrink: false }));
  check('the CSV detail is at most 500 characters, and starts with what differs', [detail.length <= 500, /^[^(]*y expected 01H, got 02H/.test(detail)], [true, true]);
  var str = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 's', memory: '3000H', type: 'string', count: 120 }], random: { trials: 1 } });
  var long = 'X'.repeat(60), a1 = long + 'A' + 'Y'.repeat(39), a2 = long + 'B' + 'Y'.repeat(39);
  var mk = function (t) { return '        ORG 0200H\n        MOV SI,OFFSET T\n        MOV DI,3000H\nL:      MOV AL,[SI]\n        MOV [DI],AL\n        INC SI\n        INC DI\n        OR AL,AL\n        JNZ L\n        MOV AH,4\n        INT 28H\nT       DB \'' + t + '\',0\n'; };
  var vs = G.gradeProgram(str, mk(a2), mk(a1), runOnce, { shrink: false });
  var fb = G.feedback(str, vs, 1);
  check('a long string is shown from where it differs, with its whole length', /from character 51: "XXXXXXXXXXA.*\(100 characters\)/.test(fb), true);
  check('and the feedback says where they differ', /They differ from character 61; expected has 100 characters, got 100/.test(fb), true);
  check('the CSV shows it from there too', /from character 51/.test(G.summary(str, vs)), true);
  // Random trials run with two fills as well: nothing passes on a lucky byte.
  var rnd = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: '2000H' }], random: { trials: 1 } });
  var firstR = G.planFor(rnd, G.makeTrials(rnd)[0]).prefill[0].bytes[0];
  var constW = '        ORG 0200H\n        MOV BYTE PTR [2000H],' + firstR + '\n        MOV AH,4\n        INT 28H\n';
  check('a random trial does not pass on a lucky fill byte', G.gradeProgram(rnd, prog, constW, runOnce).randomPassed, 0);
  // A string with bytes 0AAH, 0FFH: shown as \xAA \xFF.
  var hi = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 's', memory: '3000H', type: 'string', count: 8 }], random: { trials: 1 } });
  var hiSol = '        ORG 0200H\n        MOV WORD PTR [3000H],0FFAAH\n        MOV BYTE PTR [3002H],0\n        MOV AH,4\n        INT 28H\n';
  var hiFb = G.feedback(hi, G.gradeProgram(hi, hiSol.replace('0FFAAH', '0FFABH'), hiSol, runOnce), 1);
  check('a byte above 7FH in a string is shown as \\xAA', /"\\xAA\\xFF"/.test(hiFb), true);
  // A 300-byte output: shown from where it differs, and the line says where.
  var lst = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'buf', memory: '3000H', count: 300 }], random: { trials: 1 } });
  var fill = '        ORG 0200H\n        MOV DI,3000H\n        MOV CX,300\n        MOV AL,5\nL:      MOV [DI],AL\n        INC DI\n        LOOP L\n        MOV BYTE PTR [3000H+250],X\n        MOV AH,4\n        INT 28H\n';
  var lfb = G.feedback(lst, G.gradeProgram(lst, fill.replace(',X', ',7'), fill.replace(',X', ',6'), runOnce, { shrink: false }), 1);
  check('a long byte list is shown from where it differs, with the address', /from value 248: 05H 05H 05H 06H/.test(lfb) && /differ first at value 251 of 300, at 30FAH/.test(lfb), true);
  // A word output of which only the low byte is written: the high byte is pointed out.
  var w = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'r', memory: '2800H', type: 'word' }], random: { trials: 1 } });
  var full = '        ORG 0200H\n        MOV WORD PTR [2800H],1234H\n        MOV AH,4\n        INT 28H\n';
  var half = '        ORG 0200H\n        MOV BYTE PTR [2800H],34H\n        MOV AH,4\n        INT 28H\n';
  check('a byte left unwritten is pointed out', /Byte 2801H still holds the random byte/.test(G.feedback(w, G.gradeProgram(w, half, full, runOnce), 1)), true);
  // A program that writes every byte, wrongly: never told it did not write, whatever the seed.
  var area = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'a', memory: '3000H', count: 256 }], random: { trials: 1 } });
  var put = function (b) { return '        ORG 0200H\n        MOV DI,3000H\n        MOV CX,256\n        MOV AL,' + b + '\nL:      MOV [DI],AL\n        INC DI\n        LOOP L\n        MOV AH,4\n        INT 28H\n'; };
  var claims = 0;
  for (var sd = 1; sd <= 8; sd++) if (/unchanged/.test(G.feedback(area, G.gradeProgram(area, put(0), put(5), runOnce, { seed: sd, shrink: false }), sd))) claims++;
  check('a byte written by chance like the fill is not called unwritten', claims, 0);
  // A program that always writes one value: never told it wrote nothing, even when that value is the fill's.
  var one = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: '2000H' }], cases: [{ name: 'c' }], random: { trials: 0 } });
  var fb1 = G.planFor(one, G.makeTrials(one)[0]).prefill[0].bytes[0];
  var writesFill = '        ORG 0200H\n        MOV BYTE PTR [2000H],' + fb1 + '\n        MOV AH,4\n        INT 28H\n';
  var other1 = '        ORG 0200H\n        MOV BYTE PTR [2000H],' + ((fb1 + 1) & 0xFF) + '\n        MOV AH,4\n        INT 28H\n';
  check('a written byte equal to the fill is not called untouched', /unchanged/.test(G.feedback(one, G.gradeProgram(one, writesFill, other1, runOnce), 1)), false);
  // Data of the student's own at an output address: said in the feedback.
  var own2 = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: '2000H' }], random: { trials: 1 } });
  var dataThere = '        ORG 0200H\n        MOV AH,4\n        INT 28H\n        ORG 2000H\nY       DB 0\n';
  var writes7 = '        ORG 0200H\n        MOV BYTE PTR [2000H],7\n        MOV AH,4\n        INT 28H\n';
  // An output at a label: a buffer the program jumps over is not 'code'.
  var lab = G.parseSpec({ format: G.FORMAT, inputs: [{ name: 's', memory: '1000H', type: 'string', length: [0, 15] }], outputs: [{ name: 'copy', memory: 'DEST', type: 'string' }], random: { trials: 5 } });
  var jumpOver = '        ORG 0200H\n        JMP START\nDEST    DB 20 DUP(0)\nSTART:  MOV SI,1000H\n        MOV DI,OFFSET DEST\nL:      MOV AL,[SI]\n        MOV [DI],AL\n        INC SI\n        INC DI\n        OR AL,AL\n        JNZ L\n        MOV AH,4\n        INT 28H\n';
  var vl = G.gradeProgram(lab, jumpOver, jumpOver, runOnce);
  check('an output at a label next to the code is not refused', [vl.result, vl.specErrors.length], ['pass', 0]);
  var res2 = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'r', memory: 'RES', count: 2 }], random: { trials: 1 } });
  var oneByte = '        ORG 0200H\n        JMP START\nRES     DB 0\nSTART:  MOV BYTE PTR [RES],5\n        MOV AH,4\n        INT 28H\n';
  var expr = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: '0200H+1' }], random: { trials: 1 } });
  check('an address with an offset is a number: keep the ORG', /Keep the ORG/.test(G.gradeProgram(expr, prog, prog, runOnce).specErrors.join(' ')), true);
  var strCode = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: 'START', type: 'string' }], random: { trials: 1 } });
  var startProg = '        ORG 0200H\nSTART:  MOV AH,4\n        INT 28H\n';
  check('a string output at a label on the code is reported as such', /START must name a place for data/.test(G.gradeProgram(strCode, startProg, startProg, runOnce).specErrors.join(' ')), true);
  check('a byte output at a label that runs onto the code is reported', /runs onto the program's code at .*too small/.test(G.gradeProgram(res2, oneByte, oneByte, runOnce).specErrors.join(' ')), true);
  var noFill = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ memory: '0200H', prefill: 'none' }], random: { trials: 1 } });
  check('an output at an address on the code is reported, also without a fill', /lies on the program's code at 200H/.test(G.gradeProgram(noFill, prog, prog, runOnce).specErrors.join(' ')), true);
  var s9 = specs['pa09-copy-string'];
  if (s9) {
    var skel9 = readFile(TEST_ROOT + '/grader/examples/pa09-copy-string/skeleton.asm');
    check('a string never written: the whole-output note', /unchanged: the result was not stored here/.test(G.feedback(s9, G.gradeProgram(s9, skel9, solutions['pa09-copy-string'], runOnce), 1)), true);
  }
  check('a DB of the student\'s own at the output address is pointed out', /defines data at 2000H/.test(G.feedback(own2, G.gradeProgram(own2, dataThere, writes7, runOnce), 1)), true);
  check('a fault without a failing input still says why', /could not grade/.test(G.feedback(str, { result: 'fault', message: 'The grader could not grade this file: x', casesPassed: 0, casesTotal: 0, randomPassed: 0, randomTotal: 1 }, 1)), true);
})();

// The feedback: a program that never writes its result is told so, and a
// string is shown as typed, without doubled backslashes.
(function () {
  var spec = specs['pa11-find-largest'];
  if (spec) {
    var src = readFile(TEST_ROOT + '/tests/grader/pa11-find-largest/result-not-stored.asm');
    var text = G.feedback(spec, G.gradeProgram(spec, src, solutions['pa11-find-largest'], runOnce), spec.seed);
    check('feedback: untouched output memory is pointed out', /unchanged: the result was not stored here/.test(text), true);
  }
  var s9 = specs['pa09-copy-string'];
  if (s9) {
    var v = G.gradeProgram(s9, readFile(TEST_ROOT + '/tests/grader/pa09-copy-string/no-terminator.asm'), solutions['pa09-copy-string'], runOnce);
    var t9 = G.feedback(s9, v, s9.seed);
    check('feedback: no doubled backslashes in strings', /\\\\x/.test(t9), false);
    check('feedback: a long unterminated copy is cut short', /no 0 byte/.test(t9) && !/.{300}/.test(t9), true);
  }
})();

// The timeline and the 8259, on small programs of the kind of lab sheet 8:
// IR0 counts on Port 2. A HLT with interrupts enabled waits for the request
// (the page would stop there); without an end of interrupt, with IR0 masked or
// with interrupts disabled, the next requests are not passed on, and the
// feedback says why.
(function () {
  var irqSpec = G.parseSpec({ format: G.FORMAT, title: 'IR0 counter', time: { until: 20, react: 1 },
    events: [{ at: 5, irq: 0 }, { at: 10, irq: 0 }, { at: 15, irq: 0 }],
    inputs: [], outputs: [{ name: 'count', ports: ['92H'] }], cases: [{ name: 'three requests' }], random: { trials: 0 } });
  var good = '        INCLUDE PATCALLS.INC\n        ORG     0200H\n        CLI\n        PUSH    DS\n        MOV     AX,0000H\n        MOV     DS,AX\n        MOV     WORD PTR [0080H],0300H\n' +
    '        MOV     WORD PTR [0082H],0080H\n        POP     DS\n        MOV     BL,0\nMASK\n        STI\nIDLE:   HLT\n        JMP     IDLE\n' +
    '        ORG     0300H\n        INC     BL\n        MOV     AL,BL\n        OUT     92H,AL\nEOI\n        IRET\n';
  var make = function (mask, eoi, sti) {
    return good.replace('MASK\n', mask ? '        MOV     AL,01H\n        OUT     42H,AL\n' : '').replace('EOI\n', eoi ? '        MOV     AL,20H\n        OUT     40H,AL\n' : '').replace('        STI\n', sti ? '        STI\n' : '');
  };
  var sol = make(false, true, true);
  var r = graderRun(sol, G.planFor(irqSpec, G.makeTrials(irqSpec)[0]));
  check('IR0: a HLT with interrupts enabled waits for the request at 5 ms', [r.status, r.outputs[0].length, r.outputs[0][0][1], r.outputs[0][0][2] >= 5 && r.outputs[0][0][2] < 5.1], ['ok', 3, 1, true]);
  check('IR0: the solution passes its own test', G.gradeProgram(irqSpec, sol, sol, runOnce).result, 'pass');
  var fbOf = function (src) { var v = G.gradeProgram(irqSpec, src, sol, runOnce); return [v.result, G.feedback(irqSpec, v, 1)]; };
  var noEoi = fbOf(make(false, false, true));
  check('IR0: no end of interrupt is caught, and the feedback says so', [noEoi[0], /IR0, asked for at 10 ms, was never passed on: IR0 is still in service: no end of interrupt \(OUT 40H with 20H\) after the IR0 taken at 5.003 ms/.test(noEoi[1])], ['wrong', true]);
  var masked = fbOf(make(true, true, true));
  check('IR0: a masked IR0 is caught, and the feedback names the mask', [masked[0], /it is masked: the program wrote 01H to 42H/.test(masked[1])], ['wrong', true]);
  var noSti = fbOf(make(false, true, false));
  check('IR0: interrupts never enabled is caught', [noSti[0], /stopped in a HLT with interrupts disabled \(IF=0\)/.test(noSti[1])], ['wrong', true]);

  // Priority: IR0 is taken while IR1 is in service; IR1 waits until IR0 ends.
  var nest = '        INCLUDE PATCALLS.INC\n        ORG     0200H\n        CLI\n        PUSH    DS\n        MOV     AX,0000H\n        MOV     DS,AX\n        MOV     WORD PTR [0080H],0300H\n        MOV     WORD PTR [0082H],0080H\n        MOV     WORD PTR [0084H],0400H\n        MOV     WORD PTR [0086H],0080H\n' +
    '        POP     DS\n        STI\nIDLE:   HLT\n        JMP     IDLE\n        ORG     0300H\n        PUSH    AX\n        MOV     AL,01H\n        OUT     92H,AL\n        STI\n        MOV     AH,WT1MS\n' +
    '        INT     28H\n        MOV     AL,02H\n        OUT     92H,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        POP     AX\n        IRET\n        ORG     0400H\n        PUSH    AX\n        MOV     AL,11H\n' +
    '        OUT     92H,AL\n        STI\n        MOV     AH,WT1MS\n        INT     28H\n        MOV     AL,12H\n        OUT     92H,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        POP     AX\n        IRET\n';
  var order = function (events) {
    var spec = G.parseSpec({ format: G.FORMAT, time: { until: 20, react: 0.5 }, events: events, inputs: [], outputs: [{ ports: ['92H'] }], cases: [{}], random: { trials: 0 } });
    var res = graderRun(nest, G.planFor(spec, G.makeTrials(spec)[0]));
    return res.status === 'ok' ? res.outputs[0].map(function (w) { return w[1]; }) : res.status;
  };
  check('8259: IR0 is taken in the middle of IR1\'s handler', order([{ at: 5, irq: 1 }, { at: 5.5, irq: 0 }]), [0x11, 0x01, 0x02, 0x12]);
  check('8259: IR1 waits until IR0\'s handler ends it', order([{ at: 5, irq: 0 }, { at: 5.5, irq: 1 }]), [0x01, 0x02, 0x11, 0x12]);

  // A port the test drives, read with IN.
  var portSpec = G.parseSpec({ format: G.FORMAT, time: { until: 10, react: 1 }, events: [{ at: 3, port: '0A0H', value: 7 }], inputs: [], outputs: [{ ports: ['92H'] }], cases: [{}], random: { trials: 0 } });
  var poll = '        ORG     0200H\nL:      IN      AL,0A0H\n        OR      AL,AL\n        JZ      L\n        OUT     92H,AL\n        MOV     AH,4\n        INT     28H\n';
  var pr = graderRun(poll, G.planFor(portSpec, G.makeTrials(portSpec)[0]));
  check('a port event: IN reads its value from then on', [pr.status, pr.outputs[0].length, pr.outputs[0][0][1], pr.outputs[0][0][2] >= 3], ['ok', 1, 7, true]);

  // An object near and far (lab sheet 4, PA17): the alarm sounds while it is near.
  var pa17 = readFile(TEST_ROOT + '/examples/assignments/pa17-ultrasonic-proximity.asm');
  // One round of the alarm takes about 63 ms; the object goes away during the first.
  var objSpec = G.parseSpec({ format: G.FORMAT, title: 'PA17', time: { until: 150, react: 5 }, events: [{ at: 5, object: 'near' }, { at: 40, object: 'far' }],
    inputs: [], outputs: [{ name: 'piezo', lines: '90H', mask: '20H' }], cases: [{ name: 'near at 5 ms, far at 40 ms' }], random: { trials: 0 } });
  var o17 = G.gradeProgram(objSpec, pa17, pa17, runOnce);
  check('PA17: the alarm passes its own test with an object near and far', [o17.result, o17.specErrors.length], ['pass', 0]);
  var wrongBit17 = pa17.replace('        TEST    AL,80H', '        TEST    AL,40H');
  check('PA17: testing the wrong bit of Port 1 is caught', G.gradeProgram(objSpec, wrongBit17, pa17, runOnce).result, 'wrong');
  var nearRun = graderRun(pa17, G.planFor(objSpec, G.makeTrials(objSpec)[0]));
  check('PA17: no sound before the object comes, one round of the alarm while it is near', [nearRun.outputs[0][0][1] >= 5, nearRun.outputs[0].length], [true, 200]);

  // A test whose timeline is too tight for its own solution is refused: this
  // program looks at the port every 5 ms and writes a count each time, and the
  // event at 9.7 ms falls just before a look; 10% faster, it looks at 9 ms and
  // writes one count more.
  var slowPoll = '        INCLUDE PATCALLS.INC\n        ORG     0200H\n        MOV     CL,0\nL:      MOV     BX,5\n        MOV     AH,WTNMS\n        INT     28H\n        IN      AL,0A0H\n        OR      AL,AL\n        JNZ     SEEN\n' +
    '        INC     CL\n        MOV     AL,CL\n        OUT     92H,AL\n        JMP     L\nSEEN:   MOV     AL,0FFH\n        OUT     92H,AL\n        MOV     AH,EXIT\n        INT     28H\n';
  var tight = G.parseSpec({ format: G.FORMAT, time: { until: 30, react: 5 }, events: [{ at: 9.7, port: '0A0H', value: 1 }], inputs: [], outputs: [{ ports: ['92H'] }], cases: [{ name: 'c' }], random: { trials: 0 } });
  var vt = G.gradeProgram(tight, slowPoll, slowPoll, runOnce);
  check('a timeline too tight for the solution itself is refused', vt.specErrors.length > 0 && /too tight for the solution itself: 10% faster/.test(vt.specErrors[0]), true);
  var loose = JSON.parse(JSON.stringify(tight)); loose.events[0].t = 7.5;
  // With the event away from a look the times are not too tight; the test is
  // refused only as the solution looks every 5 ms, more than react, and with
  // the react the refusal asks for it is accepted.
  var loose7 = JSON.parse(JSON.stringify(loose)); loose7.time.react = 7;
  var vl = G.gradeProgram(loose, slowPoll, slowPoll, runOnce).specErrors.join(' ');
  check('and with the event away from a look the same test is not too tight: refused for its polling only, and accepted with the react asked for', [
    /too tight/.test(vl), /^On c, .* 2.523 ms later, just after one of its looks.* set time.react to at least 7 ms, so that every answer is a reaction$/.test(vl), G.gradeProgram(loose7, slowPoll, slowPoll, runOnce).specErrors.length], [false, true, 0]);

  // A count the solution does not reach, bytes after an output the solution
  // writes, and a register the solution never sets: the test is refused.
  var s28 = specs['pa28-timer-piezo-1khz'];
  if (s28) {
    var many = JSON.parse(JSON.stringify(s28)); many.outputs[0].count = 5000;
    check('a count the solution does not reach is refused', /makes only \d+ of the 5000 changes of piezo/.test(G.gradeProgram(many, solutions['pa28-timer-piezo-1khz'], solutions['pa28-timer-piezo-1khz'], runOnce).specErrors.join(' ')), true);
    var noEoiFb = G.feedback(s28, G.gradeProgram(s28, readFile(TEST_ROOT + '/tests/grader/pa28-timer-piezo-1khz/no-end-of-interrupt.asm'), solutions['pa28-timer-piezo-1khz'], runOnce, { cache: caches['pa28-timer-piezo-1khz'] }), 1);
    check('PA28 without EOI: the feedback says it waits in a HLT and why', /waited in a HLT that nothing would wake/.test(noEoiFb) && /IR5 is still in service/.test(noEoiFb), true);
  }
  var past = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'y', memory: '2000H', after: 2 }], random: { trials: 1 } });
  var wordW = '        ORG     0200H\n        MOV     WORD PTR [2000H],1234H\n        MOV     AH,4\n        INT     28H\n';
  check('a solution that writes past its output is refused', /The solution itself changes the bytes after y/.test(G.gradeProgram(past, wordW, wordW, runOnce).specErrors.join(' ')), true);
  var usesBL = '        ORG     0200H\n        MOV     AL,BL\n        MOV     AH,4\n        INT     28H\n';
  var regSpec = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ register: 'AL' }], random: { trials: 2 } });
  check('a solution that uses a register it never set is refused', /follows a register the solution never set/.test(G.gradeProgram(regSpec, usesBL, usesBL, runOnce).specErrors.join(' ')), true);
  var s24 = specs['pa24-organ-keypad'];
  if (s24) {
    var flat = G.gradeProgram(s24, readFile(TEST_ROOT + '/tests/grader/pa24-organ-keypad/flat-6-percent.asm'), solutions['pa24-organ-keypad'], runOnce, { cache: caches['pa24-organ-keypad'] });
    check('a duration out of the tolerance: the feedback gives both and what is allowed', /Change 2 came 1.131 ms after the one before it; the solution's came 1.065 ms after \(allowed: 1.007 ms to 1.124 ms\)/.test(G.feedback(s24, flat, 1)), true);
    check('and the CSV line too', /piezo change 2 came 1.131 ms after the one before, expected 1.065 ms/.test(G.summary(s24, flat)), true);
  }
})();

// Fixes after review, each checked on the program that showed the bug.
(function () {
  var plan = function (events, until) {
    return { steps: 400000, prefill: [], inputs: [], outputs: [{ kind: 'ports', ports: [0x90] }], time: { clock: 8, scale: 1, until: until, end: until + 1 }, events: events };
  };
  var vals = function (r) { return r.status === 'ok' ? r.outputs[0].map(function (w) { return w[1]; }) : r.status; };
  // IR0 counts in BL; after each HLT the count goes to Port 1.
  var ir0 = '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        CLI\n        PUSH    DS\n        MOV     AX,0000H\n        MOV     DS,AX\n        MOV     WORD PTR [0080H],0400H\n        MOV     WORD PTR [0082H],0080H\n        POP     DS\n' +
    '        MOV     BL,0\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\nINIT\n        STI\nL:      HLT\n        MOV     AL,BL\n        OUT     UPORT1,AL\n        JMP     L\n' +
    '        ORG     0400H\n        INC     BL\n        PUSH    AX\n        MOV     AL,20H\n        OUT     40H,AL\n        POP     AX\n        IRET\n';
  var plain = ir0.replace('INIT\n', '');

  // A request right after a HLT is due at its own time, not a rounding error later.
  var rr = G.rng(7), missed = 0;
  for (var k = 0; k < 150; k++) {
    var ts = [], t = 0.05 + rr() * 0.5;
    for (var i = 0; i < 5; i++) { ts.push(+t.toFixed(6)); t += 0.3 + rr() * 3; }
    var p = plan(ts.map(function (x) { return { t: x, kind: 'irq', level: 0 }; }), 20);
    p.time.scale = [1, 0.9, 1.1][k % 3];
    if (JSON.stringify(vals(graderRun(plain, p))) !== '[1,2,3,4,5]') missed++;
  }
  check('HLT: no request is missed after a HLT, on 150 timings', missed, 0);
  // Only an interrupt that is taken wakes a HLT.
  check('HLT: a masked request does not wake it', vals(graderRun(ir0.replace('INIT\n', '        MOV     AL,01H\n        OUT     42H,AL\n'), plan([{ t: 2, kind: 'irq', level: 0 }], 10))), []);
  check('HLT: a key and the potentiometer do not wake it', vals(graderRun(plain, plan([{ t: 2, kind: 'key', codes: [0x31] }, { t: 5, kind: 'pot', value: 3 }], 10))), []);
  // STI; HLT with a request waiting: the HLT runs, the interrupt wakes it, IRET returns after it.
  check('STI: no interrupt in the instruction after it', vals(graderRun(plain, plan([{ t: 0, kind: 'irq', level: 0 }], 10))), [1]);
  // ICW1 to 40H, then ICW2 and ICW4 to 42H: not masks; a mask after them is one.
  var icw = '        MOV     AL,13H\n        OUT     40H,AL\n        MOV     AL,20H\n        OUT     42H,AL\n        MOV     AL,01H\n        OUT     42H,AL\n';
  check('8259: ICW2 and ICW4 written to 42H are not masks', vals(graderRun(ir0.replace('INIT\n', icw), plan([{ t: 2, kind: 'irq', level: 0 }], 10))), [1]);
  check('8259: a mask written after them is one', vals(graderRun(ir0.replace('INIT\n', icw + '        OUT     42H,AL\n'), plan([{ t: 2, kind: 'irq', level: 0 }], 10))), []);

  // Requests of the timeline and the timer's, waiting together. The engine
  // clears every pending request at an end of interrupt and takes the timer's
  // before IR3; the 8259 keeps them all and passes on IR0, IR3, then IR5.
  var pile = function (events) {
    var src = '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        CLI\n        PUSH    DS\n        MOV     AX,0000H\n        MOV     DS,AX\n' +
      '        MOV     WORD PTR [0094H],0400H\n        MOV     WORD PTR [0096H],0080H\n        MOV     WORD PTR [008CH],0500H\n        MOV     WORD PTR [008EH],0080H\n        MOV     WORD PTR [0080H],0600H\n        MOV     WORD PTR [0082H],0080H\n' +
      '        POP     DS\n        MOV     AL,02H\n        OUT     UCRREG1,AL\n        MOV     AL,08H\n        OUT     UTIMER1,AL\n        MOV     AL,01H\n' +
      '        OUT     UIRQEN,AL\n        MOV     CX,2000\nD:      LOOP    D\n        STI\nL:      JMP     L\n        ORG     0400H\n' +
      '        MOV     AL,55H\n        OUT     90H,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        IRET\n        ORG     0500H\n' +
      '        MOV     AL,33H\n        OUT     90H,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        IRET\n        ORG     0600H\n' +
      '        MOV     AL,11H\n        OUT     90H,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        IRET\n';
    return vals(graderRun(src, { steps: 2000000, prefill: [], inputs: [], outputs: [{ kind: 'ports', ports: [0x90] }], time: { clock: 8, scale: 1, until: 10, end: 11 }, events: events }));
  };
  check('8259: IR3 and the timer waiting together, both are taken, IR3 first', pile([{ t: 0.1, kind: 'irq', level: 3 }]), [0x33, 0x55]);
  check('8259: after IR0\'s handler, IR3 and the timer are both taken', pile([{ t: 0.05, kind: 'irq', level: 0 }, { t: 0.1, kind: 'irq', level: 3 }]), [0x11, 0x33, 0x55]);

  // While a HLT waits, the MUART timer counts on: 65H counts take longer than the page's HLT counts.
  var s28 = specs['pa28-timer-piezo-1khz'], sol28 = solutions['pa28-timer-piezo-1khz'];
  if (s28) {
    check('HLT: the timer counts on while it waits (PA28 with 65H)', G.gradeProgram(s28, sol28.replace(/MOV     AL,08H/g, 'MOV     AL,65H'), sol28, runOnce).result, 'pass');
    var wv = G.gradeProgram(s28, readFile(TEST_ROOT + '/tests/grader/pa28-timer-piezo-1khz/wrong-vector.asm'), sol28, runOnce, { cache: caches['pa28-timer-piezo-1khz'] });
    check('HLT: an empty vector does not wake it, and the feedback says so', /was never taken: its vector, INT 25H at 0000:0094H, is empty/.test(G.feedback(s28, wv, 1)), true);
  }

  // The display is read when the run stops, not at until: a program that
  // looks at the keypad every 2 ms shows the key within react.
  var shows = '        INCLUDE PATCALLS.INC\n        ORG     0300H\nL:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,0FFH\n        JZ      L\n        MOV     AH,WRCHAR\n        INT     28H\n        JMP     L\n';
  var slowShows = '        INCLUDE PATCALLS.INC\n        ORG     0300H\nL:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,0FFH\n        JNZ     SHOW\n        MOV     BX,2\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     L\n' +
    'SHOW:   MOV     AH,WRCHAR\n        INT     28H\n        JMP     L\n';
  var dispSpec = G.parseSpec({ format: G.FORMAT, time: { until: 10, react: 5 }, events: [{ at: 8.5, key: 'A' }], inputs: [], outputs: [{ name: 'shown', display: true }], cases: [{ name: 'key A' }] });
  check('the display is read when the run stops, after until', G.gradeProgram(dispSpec, slowShows, shows, runOnce).result, 'pass');

  // A run with until gets the instructions a program of 2-clock ones needs
  // to get there (a too long until is refused below); a list longer than the
  // grader keeps is refused for the solution.
  var incs = '        ORG     0300H\nL:      ' + new Array(41).join('INC     AX\n        ') + 'JMP     L\n';
  var incSpec = G.parseSpec({ format: G.FORMAT, time: { until: 20 }, inputs: [], outputs: [{ ports: ['92H'] }], cases: [{ name: 'c' }] });
  var ri = graderRun(incs, G.planFor(incSpec, G.makeTrials(incSpec)[0]));
  check('a run of 2-clock instructions reaches the end of the run', [ri.status, ri.stop], ['ok', 'end']);
  var flood = '        ORG     0300H\nL:      OUT     92H,AL\n        INC     AL\n        JMP     L\n';
  var floodSpec = G.parseSpec({ format: G.FORMAT, time: { until: 180 }, inputs: [], outputs: [{ name: 'p2', ports: ['92H'] }], cases: [{ name: 'c' }] });
  check('more than 100000 writes: the list is cut, and the test refused', /The solution makes more than 100000 writes of p2 on c, more than the grader keeps/.test(G.gradeProgram(floodSpec, flood, flood, runOnce).specErrors.join(' ')), true);
  // A run that stops at its count does not look through its whole list on every instruction.
  var countSpec = G.parseSpec({ format: G.FORMAT, time: { until: 1000, tolerance: null }, inputs: [], outputs: [{ ports: ['92H'], count: 50000 }], cases: [{ name: 'c' }] });
  var t0 = Date.now(), rc = graderRun(flood, G.planFor(countSpec, G.makeTrials(countSpec)[0])), took = Date.now() - t0;
  check('a run that stops at a count of 50000 writes takes time in proportion', [rc.status, rc.stop, rc.outputs[0].length, took < 10000], ['ok', 'count', 50000, true]);

  // count on a list is honoured without a timeline too.
  var three = function (last) { return '        ORG     0300H\n        MOV     AL,1\n        OUT     90H,AL\n        MOV     AL,2\n        OUT     90H,AL\n        MOV     AL,' + last + '\n        OUT     90H,AL\n        HLT\n'; };
  var firstTwo = G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ name: 'w', ports: ['90H'], count: 2 }], cases: [{ name: 'c' }] });
  check('count without a timeline: only the first count writes are compared', [G.gradeProgram(firstTwo, three(9), three(3), runOnce).result, G.gradeProgram(firstTwo, three(9).replace('MOV     AL,2', 'MOV     AL,7'), three(3), runOnce).result], ['pass', 'wrong']);

  // The solution's runs are kept by case, inputs, events and until: two tests
  // with one cache and the same case name do not share a run.
  var echoKey = '        INCLUDE PATCALLS.INC\n        ORG     0300H\nL:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,0FFH\n        JZ      L\n        OUT     92H,AL\n        JMP     L\n';
  var at = function (ms) { return G.parseSpec({ format: G.FORMAT, time: { until: 10, react: 1 }, events: [{ at: ms, key: 'A' }], inputs: [], outputs: [{ ports: ['92H'] }], cases: [{ name: 'c' }] }); };
  var shared = {};
  G.gradeProgram(at(1), echoKey, echoKey, runOnce, { cache: shared });
  check('the solution\'s runs are kept apart by their events', G.gradeProgram(at(5), echoKey, echoKey, runOnce, { cache: shared }).result, 'pass');

  // The second run keeps DF as the loader sets it: LODSB and STOSB without CLD copy forward.
  var s9 = specs['pa09-copy-string'];
  if (s9) {
    var noCld = '        ORG     0200H\n        MOV     SI,1000H\n        MOV     DI,2000H\nL:      LODSB\n        STOSB\n        CMP     AL,0\n        JNZ     L\n        MOV     BX,0000H\n        MOV     AH,04H\n        INT     28H\n';
    check('random registers: DF is not set at random', G.gradeProgram(s9, noCld, solutions['pa09-copy-string'], runOnce, { cache: caches['pa09-copy-string'] }).result, 'pass');
  }

  // react counts only after the event: a program that never reads the keypad
  // and beeps at once fails a test that waits for S.
  var pa23 = readFile(TEST_ROOT + '/examples/assignments/pa23-piezo-on-s-key.asm');
  if (pa23 !== null) {
    var sSpec = G.parseSpec({ format: G.FORMAT, title: 'PA23', time: { until: 300, react: 20 }, events: [{ at: 5, key: 'A' }, { at: 15, key: 'S' }], inputs: [],
      outputs: [{ name: 'piezo', lines: '90H', mask: '20H' }], cases: [{ name: 'A, then S' }], random: { trials: 0 } });
    var noKeys = '        ORG     0800H\n        INCLUDE PATCALLS.INC\n        MOV     AL,20H\n        OUT     UPORT1CTL,AL\n        MOV     CX,100\nP:      MOV     AL,00H\n        OUT     UPORT1,AL\n        MOV     AH,WT1MS\n' +
      '        INT     28H\n        MOV     AL,20H\n        OUT     UPORT1,AL\n        MOV     AH,WT1MS\n        INT     28H\n        LOOP    P\nL:      JMP     L\n';
    var vk = G.gradeProgram(sSpec, noKeys, pa23, runOnce);
    check('react: a change before the event does not count as its answer', vk.result, 'wrong');
    check('and the feedback says how much before the event it came', /The key "S" came at 15 ms; change 1 came [0-9.]+ ms before it/.test(G.feedback(sSpec, vk, 1)), true);
    // A second S while the first tone plays is answered after that tone: the
    // answer is timed from the change before it, so the first tone's changes,
    // which keep their time, do not refuse the test.
    var twoS = G.parseSpec({ format: G.FORMAT, title: 'PA23', time: { until: 300, react: 20 }, events: [{ at: 10, key: 'S' }, { at: 25, key: 'S' }], inputs: [],
      outputs: [{ name: 'piezo', lines: '90H', mask: '20H' }], cases: [{ name: 'S twice' }], random: { trials: 0 } });
    check('PA23 with S at 10 and 25 ms: the answer queued behind the first tone does not refuse the test', G.gradeProgram(twoS, pa23, pa23, runOnce).specErrors.join(' '), '');
  }

  // The durations of the changes both runs have come first: reversed keys are
  // told by the first half period that is off, not by a change too many.
  var s24 = specs['pa24-organ-keypad'];
  if (s24) {
    var rv = G.gradeProgram(s24, readFile(TEST_ROOT + '/tests/grader/pa24-organ-keypad/reversed-keys.asm'), solutions['pa24-organ-keypad'], runOnce, { cache: caches['pa24-organ-keypad'] });
    check('the first duration off is named before a change too many', /piezo change 2 came 0.803 ms after the one before/.test(G.summary(s24, rv)), true);
  }

  // An interrupt whose vector is empty is skipped and kept, as the page does:
  // IR1 below it is still taken, and the note names the empty vector.
  var ir1 = '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        CLI\n        PUSH    DS\n        MOV     AX,0000H\n        MOV     DS,AX\n        MOV     WORD PTR [0084H],0400H\n' +
    '        MOV     WORD PTR [0086H],0080H\n        POP     DS\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     BL,0\n        STI\nL:      JMP     L\n' +
    '        ORG     0400H\n        INC     BL\n        MOV     AL,BL\n        OUT     UPORT1,AL\n        MOV     AL,20H\n        OUT     40H,AL\n        IRET\n';
  var re = graderRun(ir1, plan([{ t: 1, kind: 'irq', level: 0 }, { t: 2, kind: 'irq', level: 1 }, { t: 4, kind: 'irq', level: 1 }], 10));
  check('8259: a request with an empty vector does not hold the ones below it', [vals(re), re.irqNotes.length, /IR0, asked for at 1 ms, was never taken: its vector, INT 20H at 0000:0080H, is empty/.test(re.irqNotes.join(' '))], [[1, 2], 1, true]);
  // With no inputs the random trials still start with other registers: a
  // program that tests BX without setting it fails on every seed.
  var setsAX = '        ORG     0300H\n        MOV     AX,5\n        HLT\n';
  var testsBX = '        ORG     0300H\n        TEST    BX,1\n        JNZ     BAD\n        MOV     AX,5\n        HLT\nBAD:    MOV     AX,6\n        HLT\n';
  check('no inputs: the random trials try other registers, on seeds 1 to 6', [1, 2, 3, 4, 5, 6].map(function (seed) {
    return G.gradeProgram(G.parseSpec({ format: G.FORMAT, inputs: [], outputs: [{ register: 'AX' }], cases: [{ name: 'c' }], random: { seed: seed } }), testsBX, setsAX, runOnce).result;
  }), ['wrong', 'wrong', 'wrong', 'wrong', 'wrong', 'wrong']);
  if (pa23 !== null) {
    // A change counts from the last event before the solution's change, not
    // from an earlier one the solution ignored: a program that answers A,
    // where the solution answers S, fails.
    var answer = function (key, half) {
      return '        ORG     0800H\n        INCLUDE PATCALLS.INC\nK:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,0FFH\n        JE      K\n        CMP     AL,' + key + '\n        JNE     K\n' +
        '        MOV     AL,20H\n        OUT     UPORT1CTL,AL\n        MOV     CX,100\nP:      MOV     AL,00H\n        OUT     UPORT1,AL\n        MOV     BX,' + half + '\n        MOV     AH,WTNMS\n        INT     28H\n' +
        '        MOV     AL,20H\n        OUT     UPORT1,AL\n        MOV     BX,' + half + '\n        MOV     AH,WTNMS\n        INT     28H\n        LOOP    P\n        JMP     K\n';
    };
    var va = G.gradeProgram(sSpec, answer('041H', 1), pa23, runOnce);
    check('react: a change after an earlier event the solution ignored does not count', va.result, 'wrong');
    check('the CSV line times change 1 from the key, as the feedback does', /piezo change 1 came [0-9.]+ ms before the key "S" at 15 ms, expected [0-9.]+ ms after it \(up to 20 ms\)/.test(G.summary(sSpec, vk)), true);
    // A floor as long as the half period lets a tone an octave low pass; the
    // check warns of it, and a floor well under it catches the tone.
    var low = answer('053H', 2), cache23 = {};
    var floored = function (floor) {
      return G.parseSpec({ format: G.FORMAT, title: 'PA23', time: { until: 500, react: 20, floor: floor }, events: [{ at: 5, key: 'A' }, { at: 15, key: 'S' }], inputs: [],
        outputs: [{ name: 'piezo', lines: '90H', mask: '20H' }], cases: [{ name: 'A, then S' }], random: { trials: 0 } });
    };
    G.gradeProgram(floored(1), pa23, pa23, runOnce, { cache: cache23 });
    var warns = typeof G.floorWarnings === 'function' ? G.floorWarnings(floored(1), G.makeTrials(floored(1)), cache23) : [];
    check('the floor: a tone an octave low passes floor 1 ms, and --check warns of it', [G.gradeProgram(floored(1), low, pa23, runOnce, { cache: cache23 }).result, warns.length,
      /piezo: the solution's shortest duration is 1.00[0-9] ms .* half or twice as long too\. .*: use a floor under 0\.40[0-9] ms/.test(warns.join(' '))], ['pass', 1, true]);
    check('and fails floor 0.2 ms', G.gradeProgram(floored(0.2), low, pa23, runOnce).result, 'wrong');
  }

  // An answer to an event is bounded on both sides: a counter that starts
  // without waiting for the key, and so changes sooner after it than the
  // solution's, fails; one that looks at the keypad every 5 ms passes.
  var counter1 = function (wait) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\nW:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,0FFH\n' + wait +
      '        MOV     DL,0\nC:      MOV     AL,DL\n        OUT     UPORT1,AL\n        MOV     BX,100\n        MOV     AH,WTNMS\n        INT     28H\n        INC     DL\n        JMP     C\n';
  };
  var keyStart = G.parseSpec({ format: G.FORMAT, time: { until: 500, react: 10 }, events: [{ at: 30, key: 'A' }], inputs: [], outputs: [{ name: 'count', lines: '90H' }], cases: [{ name: 'A at 30 ms' }], random: { trials: 0 } });
  var waits = counter1('        JZ      W\n'), noWait = counter1('        JNZ     W\n');
  var slowPoll = counter1('        JNZ     GO\n        MOV     BX,5\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     W\nGO:\n');
  check('react: an answer much sooner after the event than the solution\'s fails, one a little later passes', [G.gradeProgram(keyStart, noWait, waits, runOnce).result, G.gradeProgram(keyStart, slowPoll, waits, runOnce).result], ['wrong', 'pass']);
  // steps the test gives, under what a run to until may take: --check warns
  // with the number, and a student who reaches it is told the limit is the test's.
  var blink = function (wait) { return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     AL,0\nL:      XOR     AL,1\n        OUT     UPORT1,AL\n' + wait + '        JMP     L\n'; };
  var fewSteps = G.parseSpec({ format: G.FORMAT, steps: 20000, time: { until: 100 }, inputs: [], outputs: [{ name: 'led', lines: '90H', mask: '01H' }], cases: [{ name: 'blink' }], random: { trials: 0 } });
  var vb = G.gradeProgram(fewSteps, blink('        MOV     CX,8000\nD:      LOOP    D\n'), blink('        PUSH    AX\n        MOV     BX,10\n        MOV     AH,WTNMS\n        INT     28H\n        POP     AX\n'), runOnce);
  var sw = typeof G.stepsWarnings === 'function' ? G.stepsWarnings(fewSteps) : [];
  check('steps under what until needs: --check warns with the number, and the feedback says the limit is the test\'s', [vb.result, sw.length, /steps: 20000 instructions .* may need up to 44410[01] at 8 MHz/.test(sw.join(' ')),
    /That limit is the test's \("steps"\), not the board's/.test(G.feedback(fewSteps, vb, 1))], ['timeout', 1, true, true]);

  // React is the teacher's, and the solution's answer to an event is a
  // reaction (within react of it: anything after the event and within react
  // passes) or a deliberate delay (later: within the tolerance and react of
  // the solution's). poller(ms, wait, phase): waits phase ms at the start,
  // then looks at the keypad every ms ms; after a "1", waits wait ms and
  // toggles the LED.
  var poller = function (ms, wait, phase) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     DL,0\n' +
      (phase ? '        MOV     BX,' + phase + '\n        MOV     AH,WTNMS\n        INT     28H\n' : '') + 'L:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     W\n' +
      (wait ? '        MOV     BX,' + wait + '\n        MOV     AH,WTNMS\n        INT     28H\n' : '') +
      '        XOR     DL,1\n        MOV     AL,DL\n        OUT     UPORT1,AL\nW:      MOV     BX,' + ms + '\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     L\n';
  };
  var presses = function (keys, react, until) {
    return G.parseSpec({ format: G.FORMAT, time: { until: until || 300, react: react }, events: keys.map(function (t) { return { at: t, key: '1' }; }), inputs: [], outputs: [{ name: 'led', lines: '90H', mask: '01H' }],
      cases: [{ name: 'presses' }], random: { trials: 0 } });
  };
  var results = function (spec, sol, list) { return list.map(function (x) { return G.gradeProgram(spec, poller(x[0], x[1]), sol, runOnce).result; }); };
  var refusal = function (spec, sol) { return G.gradeProgram(spec, sol, sol, runOnce).specErrors.join(' '); };
  // One key, a solution that looks every 60 ms, react 100: one that looks at
  // once, or every 30 or 90 ms, passes; every 110 ms, slower than react, fails.
  check('react: a reaction passes anywhere within react after the event, sooner than the solution\'s too', results(presses([1], 100, 200), poller(60), [[1], [30], [90], [110]]), ['pass', 'pass', 'pass', 'wrong']);
  // Two keys react apart or more: the same, on each.
  check('and on two keys 130 ms apart', results(presses([1, 130], 100), poller(60), [[1], [45], [66], [90]]), ['pass', 'pass', 'pass', 'pass']);
  // A deliberate delay: 200 ms after the key, react 20. Forgetting the wait,
  // or waiting 140 ms, fails; waiting 200 ms after a look every 15 ms passes.
  check('react: a deliberate delay is timed within the tolerance and react, and forgetting it fails', results(presses([10], 20, 400), poller(1, 200), [[1, 200], [15, 200], [1, 140], [1]]), ['pass', 'pass', 'wrong', 'wrong']);
  // The events must let an answer be told apart.
  check('events the solution answers closer than react are refused', /event 1 \(key "1" at 1 ms\) and event 2 \(key "1" at 100 ms\) are closer than time.react \(100 ms\), and the solution answers both/.test(refusal(presses([1, 100], 100), poller(60))), true);
  check('an event before the solution\'s answer to the one before it is refused', /answers event 1 \(key "1" at 1 ms\) with change 1 of led at 110 ms, after event 2 \(key "1" at 100 ms\) came.* Move event 2 after 110 ms/.test(refusal(presses([1, 100], 70), poller(60, 50))), true);
  // An answer a reaction at one speed and a delay at another
  // is refused, and the message says what to do: a solution that polls and
  // then waits cannot have its wait graded; one that polls needs react over
  // its polling interval; a timed wait, react well above or below it.
  var ptw = /this solution polls and then waits; its wait can't be graded reliably\. Make the solution read the input in a tight loop, so its delay is just the wait, or grade the order only/;
  check('poll then wait: refused in about react, or too tight, the message says its wait can\'t be graded', [
    /answers event 1 \(key "1" at 1 ms\) in about time.react \(100 ms\): 109 ms after it as it is, 98.0[0-9]* ms 10% faster/.test(refusal(presses([1, 300], 100, 500), poller(60, 50))),
    ptw.test(refusal(presses([1, 300], 100, 500), poller(60, 50))), ptw.test(refusal(presses([1, 300], 20, 500), poller(60, 50)))], [true, true, true]);
  check('a solution that polls: the message gives the react it needs', /It answers at its next look, so it polls: set time.react to at least 67 ms, so that every answer is a reaction/.test(refusal(presses([1, 300], 20, 500), poller(60))), true);
  check('a timed wait in about react: react well above it or well below it', /in about time.react \(100 ms\).* raise react well above its polling interval or well below its delay: with react 112 ms or more every answer is a reaction, with react 1 to 81 ms every one is a deliberate delay/.test(refusal(presses([5], 100), poller(1, 100))), true);
  check('a long wait after a poll every 50 ms, react 20: too tight, and the message says how much react it needs', /too tight for the solution itself: 10% slower.*polling interval later: set time.react to at least 50 ms, or move the events/.test(refusal(presses([300], 20, 1500), poller(50, 1000))), true);
  // A solution that ends on a later key, with no until: the run without an
  // event stops just past the change, so the right event is found.
  var endsOn9 = function (wait) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\nL:      MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JZ      ONE\n        CMP     AL,39H\n        JZ      FIN\n' +
      '        MOV     BX,1\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     L\nONE:    MOV     BX,' + wait + '\n        MOV     AH,WTNMS\n        INT     28H\n        MOV     AL,1\n        OUT     UPORT1,AL\n        JMP     L\nFIN:    MOV     AH,EXIT\n        INT     28H\n';
  };
  var keysTo9 = function (keys) {
    return G.parseSpec({ format: G.FORMAT, time: { react: 20 }, events: keys.map(function (k) { return { at: k[0], key: k[1] }; }), inputs: [], outputs: [{ name: 'led', lines: '90H', mask: '01H' }], cases: [{ name: 'keys' }], random: { trials: 0 } });
  };
  check('no until, a solution that ends on a later key: the event it answers is found', [
    /answers event 1 \(key "1" at 10 ms\) with change 1 of led at 310.[0-9]* ms, after event 2 \(key "2" at 200 ms\) came/.test(refusal(keysTo9([[10, '1'], [200, '2'], [400, '9']]), endsOn9(300))),
    [300, 260, 345, 355].map(function (w) { return G.gradeProgram(keysTo9([[10, '1'], [400, '9']]), endsOn9(w), endsOn9(300), runOnce).result; }).join(' ')], [true, 'pass pass pass wrong']);
  // Where an event falls between the solution's looks must
  // not move its answer by more than react: the event is moved later until
  // the solution answers it at another time, and a test whose answers move
  // by more is refused, with the react it needs. A react under the solution's
  // polling interval would fail a right program that looks at other times.
  check('poll then wait, react 40 or 20: refused, as where the key falls moves the answer by more than react, and the message says its wait can\'t be graded', [
    /answers event 1 \(key "1" at 1 ms\) at 110 ms whether it comes then or 40.5 ms later, so a right program that looks right after the event answers it 40.5 ms sooner: where the event falls between its looks moves its answer by more than time.react \(40 ms\) allows/.test(refusal(presses([1, 150], 40), poller(60, 50))),
    ptw.test(refusal(presses([1, 150], 40), poller(60, 50))), ptw.test(refusal(presses([1, 150], 20), poller(60, 50)))], [true, true, true]);
  check('a solution that polls, react under its polling interval: refused, with the react it needs, which is accepted', [
    /answers event 1 \(key "1" at 100 ms\) 20.0[0-9]* ms after it, and 60.0[0-9]* ms after it when it comes 20.0[0-9]* ms later, just after one of its looks.* It answers at its next look, so it polls: set time.react to at least 62 ms, so that every answer is a reaction$/.test(refusal(presses([100], 40), poller(60))),
    /at 60.0[0-9]* ms whether it comes then or 40.5 ms later.* set time.react to at least 67 ms, so that every answer is a reaction$/.test(refusal(presses([1, 100], 40), poller(60))),
    refusal(presses([100], 62), poller(60)), refusal(presses([1, 100], 67), poller(60))], [true, true, '', '']);
  check('a long wait after a poll every 50 ms, react 40: refused, with the react it needs; with it, the wait is graded', [
    /answers event 1 \(key "1" at 300 ms\) 1000.1 ms after it, and 10(49.[0-9]*|50) ms after it when it comes 0.[0-9]* ms later, just after one of its looks, so a right program that looks as often answers it up to 49.[0-9]* ms later than the solution.* Set time.react to at least 50 ms$/.test(refusal(presses([300], 40, 1500), poller(50, 1000))),
    results(presses([300], 50, 1500), poller(50, 1000), [[50, 1000], [1, 1000], [1], [50]]).join(' ')], [true, 'pass pass wrong wrong']);
  // Still accepted: sheet 3 (a count every second after an object comes)
  // with a solution that reads the sensor all the time and react 5, or every
  // 50 ms and react 60 (with 20 it is too tight, and the message says 50);
  // a tight loop with a timed wait and react 5; PA23 with react 20.
  var sensor = function (poll) {
    return '        ORG     0500H\n        INCLUDE PATCALLS.INC\n        MOV     AL,40H\n        OUT     UPORT1CTL,AL\n        MOV     AL,40H\n        OUT     UPORT1,AL\nWAITO:  IN      AL,UPORT1\n        TEST    AL,80H\n' +
      (poll ? '        JZ      GO\n        MOV     BX,' + poll + '\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     WAITO\nGO:     NOP\n' : '        JNZ     WAITO\n') +
      '        MOV     AL,03H\n        OUT     UMODEREG,AL\n        MOV     DL,00H\nCOUNT:  MOV     AL,DL\n        OUT     UPORT2,AL\n        MOV     BX,1000\n        MOV     AH,WTNMS\n        INT     28H\n        INC     DL\n        JMP     COUNT\n';
  };
  var objectAt = function (react) {
    return G.parseSpec({ format: G.FORMAT, steps: 1300000, time: { until: 2500, react: react }, events: [{ at: 300, object: 'near' }], inputs: [], outputs: [{ name: 'LEDs', lines: '92H' }],
      cases: [{ name: 'an object comes at 300 ms' }], random: { trials: 0 } });
  };
  check('still accepted: sheet 3 with react 5 (sensor read all the time) and 60 (every 50 ms), a timed wait with react 5, PA23 with react 20', [
    refusal(objectAt(5), sensor(0)), G.gradeProgram(objectAt(5), sensor(20), sensor(0), runOnce).result, refusal(objectAt(60), sensor(50)), G.gradeProgram(objectAt(60), sensor(0), sensor(50), runOnce).result,
    /set time.react to at least 50 ms, or move the events/.test(refusal(objectAt(20), sensor(50))), refusal(presses([1, 150], 5), poller(1, 50)), pa23 === null ? '' : refusal(sSpec, pa23)], ['', 'pass', '', 'pass', true, '', '']);
  // The answer to a moved event is found by the lines it changes, not by its
  // place in the list. A line that blinks on the solution's own clock on the
  // output that answers the keys keeps its time when the key moves, and a
  // right program may answer anywhere within react: with react 62 or 200 the
  // answer can come on the other side of the blink, so the order of the
  // output's changes differs; with react 20 the time between the answer and
  // the blink changes by more than the tolerance allows. Both are refused
  // from the solution's own run, with what to do. With the blink on an
  // output of its own, react must cover the polling interval, and then
  // programs that look at other times pass. An answer at a set time (an LED
  // shown at the 200th tick of 1 ms if a key came before) does not move with
  // the key, so it is not refused for that, and --check warns that a key
  // after the set time is not checked. Every react a refusal suggests is
  // accepted.
  var blinker = function (look) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     DL,0\nL:      MOV     BX,' + look + '\n        MOV     AH,WTNMS\n        INT     28H\n        MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     W\n' +
      '        XOR     DL,1\n        MOV     AL,DL\n        OUT     UPORT1,AL\nW:      MOV     BX,' + (30 - look) + '\n        MOV     AH,WTNMS\n        INT     28H\n        XOR     DL,2\n        MOV     AL,DL\n        OUT     UPORT1,AL\n        MOV     BX,30\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     L\n';
  };
  var blinks = function (react, outputs) {
    return G.parseSpec({ format: G.FORMAT, time: { until: 300, react: react }, events: [{ at: 50, key: '1' }, { at: 200, key: '1' }], inputs: [], outputs: outputs, cases: [{ name: 'presses' }], random: { trials: 0 } });
  };
  var oneLed = [{ name: 'led', lines: '90H', mask: '03H' }], twoLeds = [{ name: 'led', lines: '90H', mask: '01H' }, { name: 'blink', lines: '90H', mask: '02H' }];
  var ownOutput = / Give the line that answers events its own output in the test: its own mask on the same lines, or its own port$/;
  check('a line that blinks on the solution\'s own clock on the output that answers keys: refused at 20, 62 and 200 ms, with what to do', [
    /^On presses, change 3 of led at 90.0[0-9]* ms comes at a time of the solution's own \(it comes without the event too\), and its answer to event 1 \(key "1" at 50 ms\), change 2 of led at 61.0[0-9]* ms, which a right program may give anywhere from 50 ms to 70 ms \(react 20 ms\): the 29.0[0-9]* ms between them then changes by more than the tolerance and the floor allow there/.test(refusal(blinks(20, oneLed), blinker(1))),
    [62, 200].map(function (r) {
      var m = refusal(blinks(r, oneLed), blinker(1));
      return new RegExp('change 2 of led at 61.0[0-9]* ms, may come anywhere from 50 ms to ' + (50 + r) + ' ms \\(react ' + r + ' ms\\) in a right program: the two can then come in the other order, and the changes of led differ\\.').test(m) && ownOutput.test(m);
    }).join(' '), ownOutput.test(refusal(blinks(20, oneLed), blinker(1)))], [true, 'true true', true]);
  check('the blink on an output of its own: refused under the polling interval, with the react it needs; with it, programs that look at other times pass', [
    / set time.react to at least 67 ms, so that every answer is a reaction$/.test(refusal(blinks(20, twoLeds), blinker(1))), refusal(blinks(67, twoLeds), blinker(1)),
    [15, 25].map(function (k) { return G.gradeProgram(blinks(67, twoLeds), blinker(k), blinker(1), runOnce).result; }).join(' ')], [true, '', 'pass pass']);
  // The same on a clock of 1 ms ticks: bit 1 blinks at tick 15 of every 100,
  // and the key, looked at every 20 ticks, toggles bit 0. A key at 10 ms is
  // answered at 20, after the blink at 15, where a program that looks more
  // often answers it before the blink; a key at 30 is answered at 40, and
  // the blink at 116 keeps its time, so the time between them changes by up
  // to react. Both are refused from the solution's own run. With react 5 the
  // refusal says that react 22, which covers the polling, is refused too, so
  // it suggests none. With the blink on a mask of its own, programs that
  // look every 1, 5 or 20 ticks pass. ticker(look, blink): the blink at tick
  // blink (15 if not given).
  var ticker = function (look, blink) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     DL,0\n        MOV     SI,0\n        MOV     DI,0\nL:      MOV     AH,WT1MS\n        INT     28H\n        INC     SI\n        CMP     SI,100\n        JB      K0\n        MOV     SI,0\n' +
      'K0:     CMP     SI,' + (blink || 15) + '\n        JNZ     K1\n        XOR     DL,2\n        MOV     AL,DL\n        OUT     UPORT1,AL\nK1:     INC     DI\n        CMP     DI,' + look + '\n        JB      L\n        MOV     DI,0\n        MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     L\n' +
      '        XOR     DL,1\n        MOV     AL,DL\n        OUT     UPORT1,AL\n        JMP     L\n';
  };
  var tickKeys = function (keys, react, outputs) {
    return G.parseSpec({ format: G.FORMAT, time: { until: 300, react: react }, events: keys.map(function (t) { return { at: t, key: '1' }; }), inputs: [], outputs: outputs, cases: [{ name: 'a key' }], random: { trials: 0 } });
  };
  var oneKey = function (at, react, outputs) { return tickKeys([at], react, outputs); };
  var m5 = refusal(oneKey(30, 5, oneLed), ticker(20));
  check('a blink on 1 ms ticks on the output that answers a key: refused where the answer may come on the other side of it or move away from it, and no react suggested where none would do', [
    /^On a key, change 1 of led at 15.1[0-9]* ms comes at a time of the solution's own .* change 2 of led at 20.2[0-9]* ms, may come anywhere from 10 ms to 35 ms \(react 25 ms\) in a right program: the two can then come in the other order/.test(refusal(oneKey(10, 25, oneLed), ticker(20))),
    /^On a key, change 3 of led at 116.2 ms .* change 2 of led at 40.4[0-9]* ms, which a right program may give anywhere from 30 ms to 55 ms \(react 25 ms\): the 75.8[0-9]* ms between them/.test(refusal(oneKey(30, 25, oneLed), ticker(20))),
    / 5.5 ms later, .* With every answer a reaction \(react 22 ms\) the test is refused too: change 3 of led at 116.2 ms .*\(react 22 ms\)/.test(m5) && ownOutput.test(m5), /set time.react|at least/.test(m5),
    /^On a key, change 3 of led at 116.2 ms .*\(react 22 ms\)/.test(refusal(oneKey(30, 22, oneLed), ticker(20)))], [true, true, true, false, true]);
  check('the blink on a mask of its own: accepted, and programs that look every 1, 5 or 20 ticks pass', [10, 30].map(function (at) {
    var s = oneKey(at, 25, twoLeds);
    return refusal(s, ticker(20)) + [1, 5, 20].map(function (k) { return G.gradeProgram(s, ticker(k), ticker(20), runOnce).result; }).join(' ');
  }), ['pass pass pass', 'pass pass pass']);
  // A deliberate answer after a blink on the same output: bit 1 blinks at
  // tick 15 of every 100; the key, looked at every 20 ticks, starts a
  // countdown of 100 ticks, and bit 0 toggles when it ends. A key at 10 ms is
  // answered at 121.6, after the blink at 116.5, where a program that looks
  // every tick answers before it. There is no earlier event to queue behind,
  // so the answer is not taken as queued: refused on one mask. On masks
  // of their own, programs that look every 1, 5 or 20 ticks pass, and one
  // that counts 60 ticks fails. countdown(look, wait).
  var countdown = function (look, wait) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     DL,0\n        MOV     SI,0\n        MOV     DI,0\n        MOV     BP,0\n' +
      'L:      MOV     AH,WT1MS\n        INT     28H\n        INC     SI\n        CMP     SI,100\n        JB      K0\n        MOV     SI,0\n' +
      'K0:     CMP     SI,15\n        JNZ     K1\n        XOR     DL,2\n        MOV     AL,DL\n        OUT     UPORT1,AL\n' +
      'K1:     CMP     BP,0\n        JZ      K3\n        DEC     BP\n        JNZ     K3\n        XOR     DL,1\n        MOV     AL,DL\n        OUT     UPORT1,AL\n' +
      'K3:     INC     DI\n        CMP     DI,' + look + '\n        JB      L\n        MOV     DI,0\n        MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     L\n        MOV     BP,' + wait + '\n        JMP     L\n';
  };
  var cdRef = refusal(oneKey(10, 25, oneLed), countdown(20, 100));
  check('a deliberate answer after a blink on the same mask is not taken as queued: refused; on masks of their own the right programs pass and a short count fails', [
    /^On a key, change 2 of led at 116.5[0-9]* ms comes at a time of the solution's own .*its answer to event 1 \(key "1" at 10 ms\), change 3 of led at 121.6[0-9]* ms/.test(cdRef) && ownOutput.test(cdRef),
    [[1, 100], [5, 100], [20, 100], [1, 60]].map(function (kw) { return G.gradeProgram(oneKey(10, 25, twoLeds), countdown(kw[0], kw[1]), countdown(20, 100), runOnce).result; }).join(' ')], [true, 'pass pass pass wrong']);
  // Two keys with jobs of their own on one output: key 1 turns bit 1 on at
  // once and off 190 ticks later, key 2 turns bit 0 on 200 ticks after it.
  // Key 2's answer comes after key 1's off but keeps its time without key 1,
  // so it is not taken as queued behind it: refused on one mask. On masks of
  // their own, programs that look every 1 or 20 ticks pass, and one that
  // waits 100 ticks fails. The same when key 2 starts its count only after
  // key 1: its answer does not come without key 1, so it is not queued
  // either. twoJobs(look, wait, armed).
  var twoJobs = function (look, wait, armed) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        XOR     DX,DX\n        XOR     SI,SI\n        XOR     DI,DI\n        XOR     CX,CX\n        XOR     BX,BX\n' +
      'L:      MOV     AH,WT1MS\n        INT     28H\n        CMP     SI,0\n        JZ      K1\n        DEC     SI\n        JNZ     K1\n        AND     DL,0FDH\n        MOV     AL,DL\n        OUT     UPORT1,AL\n' +
      'K1:     CMP     DI,0\n        JZ      K2\n        DEC     DI\n        JNZ     K2\n        OR      DL,1\n        MOV     AL,DL\n        OUT     UPORT1,AL\n' +
      'K2:     INC     CX\n        CMP     CX,' + look + '\n        JB      L\n        XOR     CX,CX\n        MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     K3\n        MOV     BL,1\n        OR      DL,2\n        MOV     AL,DL\n        OUT     UPORT1,AL\n        MOV     SI,190\n        JMP     L\n' +
      'K3:     CMP     AL,32H\n        JNZ     L\n' + (armed ? '        CMP     BL,1\n        JNZ     L\n' : '') + '        MOV     DI,' + wait + '\n        JMP     L\n';
  };
  var twoKeys = function (outputs) {
    return G.parseSpec({ format: G.FORMAT, time: { until: 300, react: 25 }, events: [{ at: 9, key: '1' }, { at: 41, key: '2' }], inputs: [], outputs: outputs, cases: [{ name: 'two keys' }], random: { trials: 0 } });
  };
  var tjRef = refusal(twoKeys(oneLed), twoJobs(1, 200));
  check('a key\'s deliberate answer after another key\'s change of its own on the same mask is not taken as queued: refused; on masks of their own the right programs pass and a short wait fails', [
    /its answer to event 2 \(key "2" at 41 ms\)/.test(tjRef) && ownOutput.test(tjRef),
    [[1, 200], [20, 200], [1, 100]].map(function (kw) { return G.gradeProgram(twoKeys(twoLeds), twoJobs(kw[0], kw[1]), twoJobs(1, 200), runOnce).result; }).join(' ')], [true, 'pass pass wrong']);
  var tjArmed = refusal(twoKeys(oneLed), twoJobs(1, 200, true));
  check('and when that answer comes only after the other key, it is not taken as queued either: refused; on masks of their own the right programs pass and a short wait fails', [
    /its answer to event 2 \(key "2" at 41 ms\)/.test(tjArmed) && ownOutput.test(tjArmed),
    [[1, 200], [20, 200], [1, 100]].map(function (kw) { return G.gradeProgram(twoKeys(twoLeds), twoJobs(kw[0], kw[1], true), twoJobs(1, 200, true), runOnce).result; }).join(' ')], [true, 'pass pass wrong']);
  var asmOf = function (a) { return a.map(function (l) { return /^\S/.test(l) ? l : '        ' + l; }).join('\n') + '\n'; };
  // An answer when an earlier key's job ends: key 1 turns bit 1 on for 50
  // ticks of 1 ms; key 2, if it comes during that job, turns bit 0 on gap
  // ticks after the job ends, and is ignored otherwise. That answer stays
  // where it is with key 2 a little later, so it is queued behind key 1's job
  // and moves with it, as the job's end does: accepted on one mask, where
  // programs that look every 1, 5 or 20 ticks pass and ones that wait 15
  // ticks longer or not at all fail. jobEnd(look, gap).
  var jobEnd = function (look, gap) {
    return asmOf(['INCLUDE PATCALLS.INC', 'ORG     0300H', 'MOV     AL,0FFH', 'OUT     UPORT1CTL,AL', 'XOR     DX,DX', 'XOR     SI,SI', 'XOR     DI,DI', 'XOR     BX,BX', 'XOR     CX,CX',
      'L:      MOV     AH,WT1MS', 'INT     28H', 'CMP     SI,0', 'JZ      K1', 'DEC     SI', 'JNZ     K1', 'AND     DL,0FDH', 'MOV     AL,DL', 'OUT     UPORT1,AL', 'CMP     DI,0', 'JZ      K1', 'MOV     BX,' + (gap + 1),
      'K1:     CMP     BX,0', 'JZ      K2', 'DEC     BX', 'JNZ     K2', 'OR      DL,1', 'MOV     AL,DL', 'OUT     UPORT1,AL',
      'K2:     INC     CX', 'CMP     CX,' + look, 'JB      L', 'XOR     CX,CX', 'MOV     AH,GETIN', 'INT     28H', 'CMP     AL,31H', 'JNZ     K3', 'OR      DL,2', 'MOV     AL,DL', 'OUT     UPORT1,AL', 'MOV     SI,50', 'JMP     L',
      'K3:     CMP     AL,32H', 'JNZ     L', 'CMP     SI,0', 'JZ      L', 'MOV     DI,1', 'JMP     L']);
  };
  var jobSpec = G.parseSpec({ format: G.FORMAT, time: { until: 200, react: 20 }, events: [{ at: 1, key: '1' }, { at: 21, key: '2' }], inputs: [], outputs: oneLed, cases: [{ name: '1 then 2' }], random: { trials: 0 } });
  check('an answer when an earlier key\'s job ends is queued behind that job: accepted on one mask, where the right programs pass and a longer or no wait fails', [
    refusal(jobSpec, jobEnd(1, 2)),
    [[1, 2], [5, 2], [20, 2], [1, 17], [1, 0]].map(function (kw) { return G.gradeProgram(jobSpec, jobEnd(kw[0], kw[1]), jobEnd(1, 2), runOnce).result; }).join(' ')], ['', 'pass pass pass wrong wrong']);
  // PA23's queue with a blink: key 1 turns bit 0 on for 50 ticks, and a
  // second press while it is on turns it on again gap ticks after it goes
  // off; bit 1 blinks at tick 80 of every 100, between the two. The queued
  // answer and the first one's end move with the first press, the blink does
  // not: refused on one mask. On masks of their own, programs that look every
  // 1, 5, 10 or 20 ticks pass, and ones that forget the queue or wait 30
  // ticks fail. pulseQueue(look, gap).
  var pulseQueue = function (look, gap) {
    return asmOf(['INCLUDE PATCALLS.INC', 'ORG     0300H', 'MOV     AL,0FFH', 'OUT     UPORT1CTL,AL', 'XOR     DX,DX', 'XOR     SI,SI', 'XOR     DI,DI', 'XOR     BP,BP', 'XOR     BX,BX', 'XOR     CX,CX',
      'L:      MOV     AH,WT1MS', 'INT     28H', 'INC     SI', 'CMP     SI,100', 'JB      K0', 'XOR     SI,SI',
      'K0:     CMP     SI,80', 'JNZ     K1', 'XOR     DL,2', 'MOV     AL,DL', 'OUT     UPORT1,AL',
      'K1:     CMP     BP,0', 'JZ      K2', 'DEC     BP', 'JNZ     K4', 'AND     DL,0FEH', 'MOV     AL,DL', 'OUT     UPORT1,AL', 'CMP     DI,0', 'JZ      K4', 'DEC     DI', 'MOV     BX,' + gap, 'JMP     K4',
      'K2:     CMP     BX,0', 'JZ      K4', 'DEC     BX', 'JNZ     K4', 'OR      DL,1', 'MOV     AL,DL', 'OUT     UPORT1,AL', 'MOV     BP,50',
      'K4:     INC     CX', 'CMP     CX,' + look, 'JB      L', 'XOR     CX,CX', 'MOV     AH,GETIN', 'INT     28H', 'CMP     AL,31H', 'JNZ     L', 'CMP     BP,0', 'JNZ     Q', 'CMP     BX,0', 'JNZ     Q',
      'OR      DL,1', 'MOV     AL,DL', 'OUT     UPORT1,AL', 'MOV     BP,50', 'JMP     L',
      'Q:      INC     DI', 'JMP     L']);
  };
  var pulseSpec = function (outputs) {
    return G.parseSpec({ format: G.FORMAT, time: { until: 250, react: 20 }, events: [{ at: 1, key: '1' }, { at: 21, key: '1' }], inputs: [], outputs: outputs, cases: [{ name: 'keys' }], random: { trials: 0 } });
  };
  var pqRef = refusal(pulseSpec(oneLed), pulseQueue(1, 40));
  check('a queued answer with a blink between it and the answer it is queued behind: refused on one mask; on masks of their own the right programs pass, and forgetting the queue or a wrong wait fails', [
    /its answer to event 2 \(key "1" at 21 ms\)/.test(pqRef) && ownOutput.test(pqRef),
    [[1, 40], [5, 40], [10, 40], [20, 40], [1, 10000], [1, 30]].map(function (kw) { return G.gradeProgram(pulseSpec(twoLeds), pulseQueue(kw[0], kw[1]), pulseQueue(1, 40), runOnce).result; }).join(' ')], [true, 'pass pass pass pass wrong wrong']);
  var atTick = '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     AL,0FFH\n        OUT     UPORT1CTL,AL\n        MOV     DL,0\n        MOV     CX,200\nTICK:   MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     SPIN\n' +
    '        MOV     DL,1\nSPIN:   MOV     BX,1\n        MOV     AH,WTNMS\n        INT     28H\n        LOOP    TICK\n        MOV     AL,DL\n        OUT     UPORT1,AL\n        MOV     AH,EXIT\n        INT     28H\n';
  var tickSpec = presses([50], 20), tickTrials = G.makeTrials(tickSpec), tickCache = {}, vt20 = G.gradeProgram(tickSpec, atTick, atTick, runOnce, { trials: tickTrials, cache: tickCache });
  check('an answer at a set time does not move with its key: accepted with react 20 or 60, with a warning that it is not checked past the set time; in about react, refused with the values around it', [
    vt20.specErrors.join(' '), refusal(presses([50], 60), atTick),
    /in about time.react \(150 ms\).* with react 175 ms or more every answer is a reaction, with react 11 to 119 ms every one is a deliberate delay$/.test(refusal(presses([50], 150), atTick)),
    G.spreadWarnings(tickSpec, tickTrials, tickCache).join(' ')], ['', '', true,
    'On presses, with event 1 (key "1" at 50 ms) 153.4 ms later the solution answers it otherwise (another value, or not at all), so where it falls between its looks is not checked for that answer (right if it is answered at a set time, such as an LED shown at 500 ms if a key came before)']);
  // A count of its looks, written 100 ms after the key: a key that comes
  // after one more look gets another count, so the probe cannot follow the
  // answer, and --check warns that it is not checked.
  var counter = '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     DL,0\nL:      INC     DL\n        MOV     AH,GETIN\n        INT     28H\n        CMP     AL,31H\n        JNZ     W\n        MOV     BX,100\n        MOV     AH,WTNMS\n        INT     28H\n' +
    '        MOV     AL,DL\n        OUT     92H,AL\nW:      MOV     BX,10\n        MOV     AH,WTNMS\n        INT     28H\n        JMP     L\n';
  var countSpec = G.parseSpec({ format: G.FORMAT, time: { until: 300, react: 20 }, events: [{ at: 25, key: '1' }], inputs: [], outputs: [{ name: 'count', ports: ['92H'] }], cases: [{ name: 'a key' }], random: { trials: 0 } });
  var countTrials = G.makeTrials(countSpec), countCache = {}, vc = G.gradeProgram(countSpec, counter, counter, runOnce, { trials: countTrials, cache: countCache });
  check('an answer the probe cannot follow (another value when its event comes later): not refused for it, and a warning says it is not checked', [vc.result, vc.specErrors.length, G.spreadWarnings(countSpec, countTrials, countCache).join(' ')],
    ['pass', 0, 'On a key, with event 1 (key "1" at 25 ms) 10 ms later the solution answers it otherwise (another value, or not at all), so where it falls between its looks is not checked for that answer']);
  // An answer that moves past until: a solution that looks once a second, a
  // key at 750 ms, until 1200. A key just after the look at 1000 is answered
  // at 2000, so the probe runs on until the answer comes: the test is
  // refused with react 100, not taken for an answer at a set time, and with
  // the react the refusal asks for (and steps, as the runs are long) it is
  // accepted, and programs that look every 1 or 100 ms, or once a second
  // from 760 ms, pass. A next look after the longest run the grader makes is
  // not refused for it, and a warning says that answer is not checked.
  var slowKey = function (react, steps) {
    var o = { format: G.FORMAT, time: { until: 1200, react: react }, events: [{ at: 750, key: '1' }], inputs: [], outputs: [{ name: 'led', lines: '90H', mask: '01H' }], cases: [{ name: 'a key' }], random: { trials: 0 } };
    if (steps) o.steps = steps;
    return G.parseSpec(o);
  };
  var lateSpec = slowKey(100), lateTrials = G.makeTrials(lateSpec), lateCache = {}, vlate = G.gradeProgram(lateSpec, poller(5000, 0, 1000), poller(5000, 0, 1000), runOnce, { trials: lateTrials, cache: lateCache });
  check('an answer that moves past until when its event comes later: refused with the react it needs, accepted with it; past the longest run, a warning', [
    /^On a key, the solution answers event 1 \(key "1" at 750 ms\) at 1000 ms whether it comes then or 100.5 ms later, .* set time.react to at least 1002 ms, so that every answer is a reaction$/.test(refusal(slowKey(100), poller(1000))),
    refusal(slowKey(1002, 2000000), poller(1000)), [poller(1), poller(100), poller(1000, 0, 760)].map(function (p) { return G.gradeProgram(slowKey(1002, 2000000), p, poller(1000), runOnce).result; }).join(' '),
    vlate.result, vlate.specErrors.length, G.spreadWarnings(lateSpec, lateTrials, lateCache).join(' ')],
    [true, '', 'pass pass pass', 'pass', 0, 'On a key, with event 1 (key "1" at 750 ms) 250.5 ms later the solution had not answered it by the end of the longest run the grader makes, so where it falls between its looks is not checked for that answer (right if it is answered at a set time, such as an LED shown at 500 ms if a key came before)']);
  var suggested = function (msg) {
    var out = [];
    msg.replace(/at least (\d+) ms|react (?:of )?(\d+) ms or more|react (\d+) to (\d+) ms/g, function (m, a, b, c, d) { [a, b, c, d].forEach(function (n) { if (n) out.push(+n); }); return m; });
    return out;
  };
  var follows = function (mk, sol, react) {
    var msg = refusal(mk(react), sol), n = suggested(msg);
    return msg !== '' && n.length > 0 && n.every(function (r) { return refusal(mk(r), sol) === ''; });
  };
  // What a refusal suggests counts only the changes that answer their event,
  // not a blink on a mask of its own that comes after a key (with keys at 66
  // and 133 ms it asked for 108 ms, which puts them closer than react), and
  // skips a react the solution's own runs faster and slower fail: a key at
  // 62 ms looked at every 10 ticks, with the blink at tick 52 on the same
  // mask, asked for 12 ms, where the solution is too tight for itself.
  var m62 = refusal(oneKey(62, 5, oneLed), ticker(10, 52));
  check('the react a refusal suggests: from the changes that answer events only, and none the solution\'s own runs fail', [
    / set time.react to at least 32 ms, so that every answer is a reaction$/.test(refusal(tickKeys([66, 133], 15, twoLeds), ticker(30))), refusal(tickKeys([66, 133], 32, twoLeds), ticker(30)),
    /With every answer a reaction \(react 12 ms\) the test is too tight for the solution itself too: give a larger time.floor or tolerance, or move the events$/.test(m62), suggested(m62).length,
    /^The test's times are too tight for the solution itself/.test(refusal(oneKey(62, 12, oneLed), ticker(10, 52)))], [true, '', true, 0, true]);
  check('every react a refusal suggests is accepted: a set time, the blink on its own output, polling, a timed wait, poll then wait, a long wait after a poll, an answer past until, a blink on a mask of its own on 1 ms ticks', [
    follows(function (r) { return presses([50], r); }, atTick, 150), follows(function (r) { return blinks(r, twoLeds); }, blinker(1), 20),
    follows(function (r) { return presses([100], r); }, poller(60), 40), follows(function (r) { return presses([1, 300], r); }, poller(60), 40),
    follows(function (r) { return presses([5], r); }, poller(1, 100), 100), follows(function (r) { return presses([1, 300], r, 500); }, poller(60, 50), 40),
    follows(function (r) { return presses([300], r, 1500); }, poller(50, 1000), 40), follows(function (r) { return slowKey(r, 2000000); }, poller(1000), 100),
    follows(function (r) { return tickKeys([66, 133], r, twoLeds); }, ticker(30), 15), follows(function (r) { return oneKey(30, r, twoLeds); }, ticker(20), 5)],
    [true, true, true, true, true, true, true, true, true, true]);
  // A long until with steps: a note, not a warning, as no steps would do.
  var longSteps = G.parseSpec({ format: G.FORMAT, steps: 1300000, time: { until: 5000 }, inputs: [], outputs: [{ lines: '92H' }], cases: [{ name: 'c' }] });
  check('steps under a long until: a note that it is expected, not a warning', [G.stepsWarnings(longSteps).length, typeof G.stepsNote === 'function' && /as expected for a long until .* Check that the students' programs wait in WT1MS or WTNMS too/.test(G.stepsNote(longSteps) || '')], [0, true]);

  // A timeline that never stops: the message asks for time.until.
  var noUntil = G.parseSpec({ format: G.FORMAT, steps: 1000, time: { react: 1 }, events: [{ at: 1, key: 'A' }], inputs: [], outputs: [{ ports: ['92H'] }], cases: [{ name: 'c' }] });
  check('a solution that runs on with no until: the message asks for time.until', /needs time.until/.test(G.gradeProgram(noUntil, flood, flood, runOnce).specErrors.join(' ')), true);
})();

// The timeline in the test definition: what it refuses.
(function () {
  function refused(def) { try { G.parseSpec(def); return 'accepted'; } catch (e) { return e.message; } }
  var base = { format: G.FORMAT, inputs: [], outputs: [{ ports: ['92H'] }], cases: [{ name: 'c' }] };
  function w(extra) { var d = JSON.parse(JSON.stringify(base)); Object.keys(extra).forEach(function (k) { d[k] = extra[k]; }); return d; }
  check('timeline: a good one is accepted', refused(w({ time: { until: 10, react: 1 }, events: [{ at: 1, key: '1' }, { at: 2, irq: 0 }, { at: 3, pot: '40H' }, { at: 4, object: 'near' }, { at: 5, port: '0A0H', value: 1 }] })), 'accepted');
  check('timeline: IR2 is refused, with the reason', /IR2 cannot be raised: the simulator sends it to INT 25H/.test(refused(w({ events: [{ at: 1, irq: 2 }] }))), true);
  check('timeline: a port the simulator models is refused', /simulator itself gives what IN reads from port 90H/.test(refused(w({ events: [{ at: 1, port: '90H', value: 1 }] }))), true);
  check('timeline: an event of two kinds is refused', /one of key, object, pot, irq and port/.test(refused(w({ events: [{ at: 1, key: '1', pot: 3 }] }))), true);
  check('timeline: an event without a time is refused', /needs "at"/.test(refused(w({ events: [{ key: '1' }] }))), true);
  check('timeline: a clock the page does not have is refused', /time.clock is one of/.test(refused(w({ time: { clock: 7 } }))), true);
  check('timeline: no tolerance and a list without a count is refused', /needs a count/.test(refused(w({ time: { tolerance: null } }))), true);
  check('timeline: endless and until together are refused', /endless/.test(refused(w({ endless: true, time: { until: 5 } }))), true);
  check('timeline: lines of a port other than 90H and 92H are refused', /90H \(Port 1\) or 92H/.test(refused({ format: G.FORMAT, inputs: [], outputs: [{ lines: '91H' }], cases: [{}] })), true);
  check('"after" on a register is refused', /applies to memory outputs only/.test(refused({ format: G.FORMAT, inputs: [], outputs: [{ register: 'AL', after: 2 }], cases: [{}] })), true);
  check('events are sorted by time', G.parseSpec(w({ time: { react: 1 }, events: [{ at: 5, key: 'B' }, { at: 1, key: 'A' }] })).events.map(function (e) { return e.codes[0]; }), [0x42 - 1, 0x42]);
  // react has no default: with events whose times are compared, the test gives it.
  var oneKey = [{ at: 1, key: '1' }];
  check('react: required with events, and the message says what it is; not needed without events or times', [
    refused(w({ events: oneKey })), /time.react must be more than 0 ms/.test(refused(w({ time: { react: 0 }, events: oneKey }))),
    G.parseSpec(w({ time: { react: 9 }, events: oneKey })).time.react, G.parseSpec(w({ time: { until: 10 } })).time.react, refused(w({ time: { tolerance: null }, events: oneKey, outputs: [{ ports: ['92H'], count: 1 }] }))],
    ['Give time.react: the longest a correct program may take to notice an event, e.g. its polling interval plus a margin', true, 9, 0, 'accepted']);
  check('timeline: endless with a timeline and no until is refused', /does not go with a timeline/.test(refused(w({ endless: true, time: {} }))), true);
  check('two cases with one name are refused', /two cases are named c/.test(refused(w({ cases: [{ name: 'c' }, { name: 'c', events: [{ at: 1, key: 'A' }] }] }))), true);
  check('random trials: 100 by default, 5 with a timeline, or as given', [G.parseSpec(w({})).trials, G.parseSpec(w({ time: { until: 10 } })).trials, G.parseSpec(w({ random: { trials: 3 } })).trials], [100, 5, 3]);
  // An until a busy program could not reach within 10000000 instructions is
  // refused, and the message gives the longest that fits.
  check('a too long until is refused, with the longest that fits', [/time.until is too long: .* Make it 2044 ms or less/.test(refused(w({ time: { until: 10000 } }))), refused(w({ time: { until: 2044 } })), /cases\[0\].until is too long/.test(refused(w({ time: {}, cases: [{ name: 'c', until: 2045 }] })))], [true, 'accepted', true]);
  // With "steps" the teacher sets the cap: a 1 Hz counter that waits in
  // WTNMS (sheet 3) can be tested over seconds.
  var counter = function (ms) {
    return '        INCLUDE PATCALLS.INC\n        ORG     0300H\n        MOV     CL,0\nL:      MOV     AL,CL\n        OUT     UPORT2,AL\n        MOV     BX,' + ms + '\n        MOV     AH,WTNMS\n        INT     28H\n        INC     CL\n        JMP     L\n';
  };
  var sheet3 = w({ steps: 100000, time: { until: 4500 }, outputs: [{ name: 'count', ports: ['92H'] }], random: { trials: 1 } });
  var s3 = refused(sheet3) === 'accepted' ? G.parseSpec(sheet3) : null;
  check('steps with a long until: accepted, a counter in WTNMS passes, one at 2 s fails', s3 ? [G.gradeProgram(s3, counter(1000), counter(1000), runOnce).result, G.gradeProgram(s3, counter(2000), counter(1000), runOnce).result] : refused(sheet3), ['pass', 'wrong']);
  // With until on the cases only, the random trials take the longest of them.
  var raw19 = readFile(TEST_ROOT + '/grader/examples/pa19-pot-controls-motor/assignment.test.json');
  if (raw19 !== null) {
    var d19 = JSON.parse(raw19), sol19 = readFile(TEST_ROOT + '/examples/assignments/pa19-pot-controls-motor.asm');
    delete d19.time.until; delete d19.random;
    d19.cases.forEach(function (c) { c.until = 100; });
    var s19 = G.parseSpec(d19), v19 = G.gradeProgram(s19, sol19, sol19, runOnce);
    check('until on the cases only: the random trials run to it', [G.makeTrials(s19)[2].until, v19.result, v19.randomTotal, v19.specErrors.length], [100, 'pass', 5, 0]);
  }
})();

report('grader');
