// Warnings and notes (core/cpu/warnings.js).
//
// Each kind must appear at the step that causes it and nowhere else, a correct
// program must give none, and none of the example programs may give a warning
// (notes about input read from memory are expected: the lab enters it on the
// board with the monitor).

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// Runs a program to HLT (or the cap) and lists 'step kind' for every warning.
function warnRun(lines, cap) {
  keyQueue = []; irqPending = 0;
  var r = assemble(lines.join('\n'));
  if (!r.ok) return 'does not assemble: ' + r.log;
  var n = 0; while (!halt && n < (cap || 200)) { execOne(); n++; }
  return warningsUpToNow286().map(function (w) { return w.step + ' ' + w.kind; }).join(', ');
}

check('a correct program gives no warning', warnRun([
  'ORG 100H',
  'MOV AX,1234H', 'PUSH AX', 'CALL SUB1', 'POP BX',
  'MOV [3000H],AL', 'MOV AL,[3000H]',       // written before it is read
  'MOV AL,[DATA1]',                         // the program's own data
  'MOV AX,0', 'MOV DS,AX', 'MOV AX,[0080H]', // vector table: left out
  'HLT',
  'SUB1: RET',
  'DATA1 DB 5'
]), '');

check('RET with nothing pushed, then running outside the program (noted once)', warnRun(['ORG 100H', 'MOV AL,1', 'RET'], 20), '2 pop, 3 exec');
check('POP without its PUSH', warnRun(['ORG 100H', 'POP AX', 'HLT']), '1 pop');
check('a write into the program\'s instructions', warnRun(['ORG 100H', 'MOV BYTE PTR [0100H],90H', 'HLT']), '1 code');
check('running into data after the last instruction', warnRun(['ORG 100H', 'MOV AL,1', 'DB 0F4H']), '2 exec');
check('a read of memory the program never wrote is a note, once per address', warnRun([
  'ORG 100H', 'MOV AL,[3000H]', 'MOV BL,[3000H]', 'MOV CL,[3001H]', 'HLT'
]), '1 read, 3 read');

// Back undoes a warning with its step; stepping again does not repeat it.
assemble(['ORG 100H', 'NOP', 'POP AX', 'HLT'].join('\n'));
execOne();
var snap = captureSnap();
execOne();
var before = warningsUpToNow286().length;
restoreSnap(snap);
var afterBack = warningsUpToNow286().length;
execOne();
check('Back hides the warning of the undone step, a new step notes it once',
      [before, afterBack, warningsUpToNow286().length].join(' '), '1 0 1');
assemble('ORG 100H\nHLT');
check('Assemble clears the warnings', warnings286.length, 0);

// A read note comes back when Back is followed by the same step again.
assemble(['ORG 100H', 'NOP', 'MOV AL,[3000H]', 'HLT'].join('\n'));
execOne(); snap = captureSnap(); execOne();
var n1 = warningsUpToNow286().length; restoreSnap(snap); execOne();
check('a read note is noted again after Back and Step', [n1, warningsUpToNow286().length].join(' '), '1 1');

// Back into the middle of a run outside the program does not repeat exec.
assemble(['ORG 100H', 'MOV AL,1', 'RET'].join('\n'));
var snaps = [];
for (var k = 0; k < 6; k++) { snaps.push(captureSnap()); execOne(); }
restoreSnap(snaps[4]); execOne(); execOne();
check('exec is noted once even after Back in the middle of it',
      warningsUpToNow286().map(function (w) { return w.step + ' ' + w.kind; }).join(', '), '2 pop, 3 exec');

// The same mistake again and again is noted once; a note never hides a warning.
check('the same write into the code, repeated, is noted once', warnRun([
  'ORG 100H', 'MOV CX,5', 'L1: MOV BYTE PTR [0100H],0B9H', 'LOOP L1', 'HLT'
]), '2 code');
assemble(['ORG 100H', 'POP AX', 'MOV AL,[3000H]', 'HLT'].join('\n'));
execOne(); execOne(); execOne();
check('the warning is shown, not the later note', (warningToShow286() || {}).kind, 'pop');

// After an Import there is no assembled program to compare with, and the
// previous program's warnings must not come back.
assemble(['ORG 100H', 'NOP', 'POP AX', 'HLT'].join('\n'));
execOne(); execOne();
runGen286++; ic = 0; IP = 0x100; halt = false;
execOne(); execOne();
check('nothing is noted or shown after an Import', warningsUpToNow286().length, 0);

// A step taken again after Back starts from the records of the step before it.
assemble(['ORG 100H', 'NOP', 'INC BYTE PTR [3000H]', 'HLT'].join('\n'));
execOne(); snap = captureSnap(); execOne();
restoreSnap(snap); execOne();
check('a note survives Back and the same step again (write after read)',
      warningsUpToNow286().map(function (w) { return w.step + ' ' + w.kind; }).join(', '), '2 read');

// A divide error stops before ic counts the step; its warning is still shown.
assemble(['ORG 100H', 'MOV AL,1', 'DB 0F6H,0F3H'].join('\n'));
execOne(); execOne();
check('a warning of the step that ends in a divide error is shown',
      warningsUpToNow286().map(function (w) { return w.kind; }).join(', '), 'exec');

// The example programs: no warning; the notes are the inputs read from memory.
var manifest = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json') || '[]');
var serious = [], notes = 0;
for (var i = 0; i < manifest.length; i++) {
  var src = readFile(TEST_ROOT + '/examples/' + manifest[i].file);
  keyQueue = []; irqPending = 0; timerValue = 0; timerEnabled = 0; timerCount = 0;
  if (src === null || !assemble(src).ok) continue;
  var n = 0; while (!halt && n < 100000) { if (n === 300) keyQueue.push(0x31); execOne(); n++; }
  warningsUpToNow286().forEach(function (w) {
    if (w.kind === 'read') notes++; else serious.push(manifest[i].file + ' ' + w.step + ' ' + w.kind);
  });
}
check('no example program gives a warning', serious.join(', '), '');
check('notes for input the examples read from memory', notes, 17);

report('warnings');
