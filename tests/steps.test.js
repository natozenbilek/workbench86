// Steps of the history: the net effect card (app/panels/neteffect.js), an
// interrupt as a step of its own, Step over and Step out (app/main/sim.js,
// with the frames of app/main/calls.js), the loops (app/main/loops.js), Back
// out, and the regions of ;@step and ;@end (app/main/regions.js), without a
// page.
//
// app/main/calls.js, app/main/loops.js, app/main/regions.js, app/main/sim.js
// and app/panels/neteffect.js are read whole with one direct eval each, here,
// where the engine's names are in scope: they wrap execOne, captureSnap,
// restoreSnap, resetCpu286, pushW, ioWrite, ioRead and checkInterrupts as on
// the page. A Run is driven by hand: setInterval
// keeps its callback, and tick() calls it as the browser would. The ideas
// checked here (a step by its net effect, an interrupt as its own step, steps
// that follow the program's calls) are Cyrus Omar's.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// The page's timer, by hand.
var __tick = null;
function setInterval(f) { __tick = f; return 1; }
function clearInterval() { __tick = null; }
function stopPiezo() {}
function startPiezo() {}
function tick(cap) { var n = 0; while (running && __tick && n < (cap || 2000)) { __tick(); n++; } return n; }

// A file of the page, its top-level let and const names made var: on the
// page every script sees them (sim.js reads calls.js's calls286, regions.js
// neteffect.js's NET_MEM_SHOWN), and so do the checks.
function pageScript(path) { return readFile(TEST_ROOT + path).replace(/^(let|const) /gm, 'var '); }
eval(pageScript('/app/main/calls.js'));
eval(pageScript('/app/main/loops.js'));
eval(pageScript('/app/main/regions.js'));
eval(pageScript('/app/main/sim.js'));
eval(pageScript('/app/panels/neteffect.js'));

var ARW = String.fromCharCode(0x2192), DASH = String.fromCharCode(0x2013);
function card() { return netCardText286().split('\n'); }
function load(src) { var r = assemble(src); if (!r.ok) throw new Error('does not assemble: ' + r.log); }
function lineOf(text) { for (var k in asmLines) if (asmLines[k].addr === labels[text]) return asmLines[k].ln; return 0; }

// The card after one Step
load('ORG 100H\nMOV SI,1234H\nMOV AX,90H\nMOV ES,AX\nHLT');
doStep();
var si = card();
doStep(); doStep();
check('a Step shows every register it changed: SI and ES too (before, AX, BX, CX, DX, SP, IP and FLAGS only)',
  [si, card()], [['SI:0000' + ARW + '1234 | IP:0100' + ARW + '0103'], ['ES:0080' + ARW + '0090 | IP:0106' + ARW + '0108']]);

load('ORG 100H\nMOV AL,0FFH\nADD AL,1\nHLT');
doStep(); doStep();
check('flags are shown one by one, as they changed (before, FL with the whole word)', card(),
  ['AX:00FF' + ARW + '0000 | IP:0102' + ARW + '0104 | ZF:0' + ARW + '1 | AF:0' + ARW + '1 | PF:0' + ARW + '1 | CF:0' + ARW + '1']);

load('ORG 100H\nMOV DI,300H\nMOV CX,100\nMOV AL,55H\nCLD\nREP STOSB\nHLT');
doStep(); doStep(); doStep(); doStep(); doStep();
check('REP STOSB: its 100 bytes are one place, with the value they all have', card(),
  ['CX:0064' + ARW + '0000 | DI:0300' + ARW + '0364 | IP:0109' + ARW + '010B', 'DS:0300' + DASH + '0363: 100 bytes, all 55H']);

load('ORG 100H\nMOV AX,90H\nMOV ES,AX\nMOV DI,300H\nMOV CX,4\nMOV AL,1\nREP STOSB\nHLT');
for (var k = 0; k < 6; k++) doStep();
check('where ES is not DS, a place both reach has both names', card()[1], 'DS:0400' + DASH + '0403 (ES:0300' + DASH + '0303): 4 bytes, all 01H');

load('ORG 100H\nMOV AX,1234H\nPUSH AX\nMOV BYTE PTR [200H],7\nHLT');
doStep(); doStep();
var pushed = card();
doStep();
check('a PUSH writes on the stack; a byte of data has its old and new value', [pushed, card()],
  [['SP:FFF0' + ARW + 'FFEE | IP:0103' + ARW + '0104', 'SS:FFEE' + DASH + 'FFEF (stack): 0000' + ARW + '1234'],
   ['IP:0104' + ARW + '0109', 'DS:0200: 00' + ARW + '07']]);
check('a step that changes nothing but IP, and none before the first Step', [(load('ORG 100H\nNOP\nHLT'), card()), (doStep(), card())],
  [['(none)'], ['IP:0100' + ARW + '0101']]);

// A Run is one step: its net effect
load('ORG 100H\nMOV AX,1\nCALL F\nMOV BX,2\nHLT\nF: PUSH AX\nPOP AX\nRET');
breakpoints.clear(); breakpoints.add(4);
startRun(); tick();
var bpRun = [running, IP, card()];
breakpoints.clear();
check('a Run stopped at a breakpoint: how many instructions, the registers, and the 4 bytes a CALL and a PUSH left below SP apart, a 00 written over a 00 too',
  bpRun, [false, 0x106, ['Run: 5 instructions', 'AX:0000' + ARW + '0001 | IP:0100' + ARW + '0106', 'Below SP: 4 bytes pushed and popped again']]);

load('ORG 100H\nMOV BYTE PTR [200H],5\nMOV BYTE PTR [200H],0\nHLT');
startRun(); tick();
check('a byte written and put back is no change', card(), ['Run: 3 instructions', 'IP:0100' + ARW + '010B']);

load('ORG 100H\nMOV CX,20\nL: MOV AL,CL\nOUT 0A0H,AL\nLOOP L\nOUT 0A2H,AL\nIN AL,9EH\nIN AL,9EH\nHLT');
startRun(); tick();
check('ports: each port written once, with a count and the last value; ports read on a line of their own', card(),
  ['Run: 65 instructions', 'IP:0100' + ARW + '0110', 'OUT A0H: 20 times, last 01H | OUT A2H: 01H', 'IN 9EH: 2 times, last 00H']);

var many = 'ORG 100H\n';
for (var k = 0; k < 6; k++) many += 'MOV BYTE PTR [' + (0x200 + k * 4).toString(16).toUpperCase() + 'H],1\n';
load(many + 'HLT');
startRun(); tick();
check('more than four places: the rest are counted', card().slice(1),
  ['IP:0100' + ARW + '011F', 'DS:0200: 00' + ARW + '01', 'DS:0204: 00' + ARW + '01', 'DS:0208: 00' + ARW + '01', 'DS:020C: 00' + ARW + '01', 'and 2 more places (2 bytes)']);

// Back and Fwd keep the step's record
load('ORG 100H\nMOV AL,3\nOUT 0A0H,AL\nHLT');
doStep(); doStep();
var stepped = card();
doStepBack();
var back = card();
doStepForward();
check('after Back and Fwd the card says what the step itself said, its port too', [stepped, back, card()],
  [['IP:0102' + ARW + '0104', 'OUT A0H: 03H'], ['AX:0000' + ARW + '0003 | IP:0100' + ARW + '0102'], ['IP:0102' + ARW + '0104', 'OUT A0H: 03H']]);

// An interrupt is a step of its own
var IRQ_SRC = 'ORG 100H\nSTI\nNOP\nNOP\nHLT\nH: MOV BX,1234H\nIRET';
function irqProgram() { load(IRQ_SRC); ww(0x94, labels.H); ww(0x96, 0x80); }
irqProgram();
doStep();
irqPending = IRQ_IR2;
var before = [ic, clk286];
doStep();
var entered = [IP === labels.H, BX, ic - before[0], curInstr, card()];
doStep();
var split = [BX, ic - before[0], clk286 - before[1]];
check('a Step with an interrupt due takes only the interrupt; the handler\'s first instruction is the next Step (before, one Step did both)',
  entered, [true, 0, 0, 'Interrupt', ['0 instructions, 1 interrupt', 'SP:FFF0' + ARW + 'FFEA | IP:0101' + ARW + '0104 | IF:1' + ARW + '0', 'SS:FFEA' + DASH + 'FFEF (stack): 0101 0080 0202']]);
irqProgram();
execOne();
irqPending = IRQ_IR2;
before = [ic, clk286];
execOne();
check('the two Steps count the instructions and the clock as execOne() did taking both at once', split, [BX, ic - before[0], clk286 - before[1]]);

irqProgram();
breakpoints.clear(); breakpoints.add(lineOf('H'));
irqPending = IRQ_IR2;
startRun(); tick();
var bpIrq = [running, IP === labels.H, BX];
startRun(); tick();
breakpoints.clear();
check('a breakpoint on the handler\'s first line stops a Run that enters it by an interrupt; Run goes on from it, the breakpoint still there',
  [bpIrq, BX, halt], [[false, true, 0], 0x1234, true]);

irqProgram();
irqPending = IRQ_IR2;
startRun(); tick();
check('a Run counts the interrupts it took', card()[0], 'Run: 6 instructions, 1 interrupt');

// Step over and Step out
var OVER = 'ORG 100H\nMOV AX,1\nCALL F\nMOV BX,2\nHLT\nF: PUSH AX\nINC AX\nPOP AX\nRET';
function lastLog() { return __log[__log.length - 1]; }
function top() { return stepPast[stepPast.length - 1]; }
load(OVER);
doStepOver();
check('Step over on an instruction that calls nothing is a Step', [running, IP, top().net.kind, execTrace.length], [false, 0x103, 'step', 1]);
doStepOver(); tick();
var over = [running, IP, AX, calls286.length, top().net.kind, stepPast.length, card()[0], netStepSay286(top(), ic - top().ic)];
check('Step over on a CALL runs it to its RET as one step of the history, and says how many instructions',
  over, [false, 0x106, 1, 0, 'over', 2, 'Step over: 5 instructions', 'a Step over of 5 instructions']);
doStepBack();
var undone = [IP, AX, calls286.length];
doStepForward();
check('one Back undoes it, Fwd does it again', [undone, IP, AX], [[0x103, 1, 0], 0x106, 1]);

load(OVER);
doStep(); doStep(); doStep();
var inside = [IP, calls286.length];
doStepOut(); tick();
check('Step out after stepping into the CALL: to the line after it, one step of the history', [inside, IP, AX, calls286.length, card()[0]],
  [[0x10B, 1], 0x106, 1, 0, 'Step out: 3 instructions']);
load(OVER);
doStepOut();
check('Step out where no CALL is open says so and does nothing', [IP, stepPast.length, lastLog()],
  [0x100, 0, 'Step out: the program is in no CALL or interrupt handler, so there is nothing to return from.']);

load(OVER);
breakpoints.clear(); breakpoints.add(7);
doStep(); doStepOver(); tick();
var stopped = [running, IP, stepPast.length];
breakpoints.clear();
doStepBack();
check('a breakpoint inside the CALL stops Step over; Back goes back to before the CALL', [stopped, IP], [[false, 0x10B, 2], 0x103]);

load('ORG 100H\nMOV CX,3\nCALL R\nHLT\nR: DEC CX\nJZ D\nCALL R\nD: RET');
doStep(); doStepOver(); tick();
check('a CALL that calls itself: Step over ends when the first one returns', [IP, CX, calls286.length, card()[0]], [0x106, 0, 0, 'Step over: 12 instructions']);

load('ORG 100H\nMOV AX,5\nCALL F\nHLT\nF: PUSH AX\nRET');
doStep(); doStepOver(); tick();
check('a PUSH without its POP: Step over stops where the RET went, and says why', [IP, lastLog()],
  [5, 'ERR: RET at line 6 went to 0005, not back after the CALL at line 3 (line 4): the stack had 2 bytes more than the CALL left on it (a PUSH without its POP?).']);

load('ORG 100H\nCALL F\nHLT\nF: POP BX\nNOP');
doStepOver(); tick();
check('a return address taken off without a RET', [IP, lastLog()],
  [0x105, 'ERR: Line 4 took the return address of the CALL at line 2 off the stack without a RET. Step over stopped there.']);

load('ORG 100H\nCALL F\nHLT\nF: MOV AX,9000H\nMOV SS,AX\nRET');
doStepOver(); tick();
check('SS changed in the CALL', [IP, lastLog()], [0x109, 'ERR: Line 5 changed SS, so the CALL at line 2 cannot return through its stack. Step over stopped there.']);

load('ORG 100H\nCALL F\nHLT\nNOP\nF: MOV BP,SP\nMOV WORD PTR [BP],104H\nRET');
doStepOver(); tick();
check('a return address changed on the stack', [IP, lastLog()],
  [0x104, 'ERR: RET at line 7 went to line 4, not back after the CALL at line 2 (line 3): its return address was changed on the stack.']);

load('ORG 100H\nCALL F\nHLT\nF: IN AL,9EH\nJMP F');
doStepOver(); fold286.limit = 1000; tick();
check('a CALL that does not return: Step over stops after its limit and names the port read', [running, IP >= 0x103, stepPast.length, lastLog()],
  [false, true, 1, 'Step over: the CALL at line 2 has not returned after 1,000 instructions. It reads port 9EH: does it wait for an input?']);

load('ORG 100H\nMOV BX,0\nCALL T[BX]\nHLT\nF: MOV AL,5\nRET\nT DW F'); step(1);
var atCall = IP, spCall = SP; doStepOver(); tick(); var overT = [IP - atCall, AX & 0xFF, SP === spCall];
doStepBack();
check('Step over and Back work on a CALL through a table as on one to a label', [overT, IP - atCall], [[4, 5, true], 0]);

load('ORG 100H\nCALL F\nNOP\nF: HLT');
doStepOver(); tick();
check('HLT in the CALL stops Step over as it stops a Run', [halt, running, lastLog()], [true, false, 'HALT. 2 instr.']);

irqProgram();
doStep();
irqPending = IRQ_IR2;
doStepOver(); tick();
check('Step over with an interrupt due runs the handler to its IRET', [IP, BX, calls286.length, card()[0]], [0x101, 0x1234, 0, 'Step over: 2 instructions, 1 interrupt']);
load('ORG 100H\nCALL F\nHLT\nF: STI\nNOP\nRET\nH: MOV BX,1234H\nIRET');
ww(0x94, labels.H); ww(0x96, 0x80);
irqPending = IRQ_IR2;
doStepOver(); tick();
check('an interrupt taken in the CALL runs in the same Step over', [IP, BX, calls286.length, card()[0]], [0x103, 0x1234, 0, 'Step over: 6 instructions, 1 interrupt']);

load(OVER);
doStep(); doStep();
var into = calls286.length;
doStepBack();
var out = calls286.length;
doStepForward();
var again = calls286.length;
doStepOut(); tick();
check('Back and Fwd take the open CALLs with the step: Step out works after them', [into, out, again, IP], [1, 0, 1, 0x106]);

load('ORG 100H\nL: NOP\nCALL L');
for (var k = 0; k < 2100; k++) execOne();
var capped = [calls286.length, calls286[0].sp, calls286[calls286.length - 1].sp, callsDepth286()];
doStep(); doStep();
check('a CALL used as a jump: at most 1,000 open CALLs are kept, the newest, the oldest dropped and counted (each step of the history keeps a copy)',
  [capped, calls286.length, top().calls.length, top().callsDropped, callsDropped286], [[1000, 0xFFF0 - 2 * 51, 0xFFF0 - 2 * 1050, 1050], 1000, 1000, 50, 51]);
doStep();
doStepOver(); fold286.limit = 1000; tick();
check('at 1,000 open CALLs, Step over still runs its CALL (before, it stopped at once inside it)', [ic - top().ic, calls286.length, lastLog()],
  [1000, 1000, 'Step over: the CALL at line 3 has not returned after 1,000 instructions. It may loop without end, or wait for a key.']);

load('ORG 100H\nSTI\nNOP\nNOP\nHLT\nH: PUSH AX\nMOV BX,1234H\nIRET');
ww(0x94, labels.H); ww(0x96, 0x80);
doStep(); irqPending = IRQ_IR2;
doStepOver(); tick();
var isrPush = lastLog();
load('ORG 100H\nPUSH AX\nCALL F\nHLT\nF: PUSH CX\nRET 2');
doStep(); doStepOver(); tick();
check('a PUSH without its POP before an IRET or a RET n, which take it off with more: the same message as for RET',
  [isrPush, lastLog()], ['ERR: IRET at line 8 went to 0101:0000, not back to line 3, where the interrupt came: the stack had 2 bytes more than the interrupt left on it (a PUSH without its POP?).',
   'ERR: RET at line 6 went to 0000, not back after the CALL at line 3 (line 4): the stack had 2 bytes more than the CALL left on it (a PUSH without its POP?).']);

load('ORG 100H\nSTI\nNOP\nNOP\nHLT\nH: MOV BX,1234H\nRET');
ww(0x94, labels.H); ww(0x96, 0x80);
doStep(); irqPending = IRQ_IR2;
doStepOver(); tick();
var isrRet = lastLog();
load('ORG 100H\nCALL F\nHLT\nF: IRET');
doStepOver(); tick();
check('a handler ended with RET, a procedure with IRET: each says which it needs',
  [isrRet, lastLog()], ['ERR: RET at line 7 ended the interrupt taken before line 3, which IRET ends: RET took only IP off the stack, and left CS and FLAGS on it.',
   'ERR: IRET at line 4 ended the CALL at line 2, which RET ends: IRET took CS and FLAGS off the stack too.']);

load('ORG 100H\nMOV SP,0\nCALL F\nHLT\nF: NOP\nRET');
doStep(); doStepOver(); tick();
var wrap0 = [IP, calls286.length, card()[0]];
load('ORG 100H\nMOV SP,2\nCALL F\nHLT\nF: CALL G\nRET\nG: RET');
doStep(); doStepOver(); tick();
check('SP round the stack segment: from 0000 a CALL pushes at FFFE, and a CALL nested below 0000 closes nothing',
  [wrap0, IP, calls286.length, card()[0], lastLog()], [[0x106, 0, 'Step over: 3 instructions'], 0x106, 0, 'Step over: 4 instructions', 'Assembled 6 instructions. CS:IP=0080:0100 SP=FFF0']);

load('ORG 100H\nCALL F\nCALL G\nHLT\nF: RET\nG: RET');
doStepOver(); doStep(); doStep(); tick();
check('Step pressed while a Step over runs does nothing: the Step over still stops after its own RET, one step of the history', [IP, stepPast.length, card()[0]], [0x103, 1, 'Step over: 2 instructions']);

load('ORG 100H\nCALL P\nHLT\nP: CALL Q\nRET\nQ: MOV SP,0FFF0H\nNOP');
doStep(); doStepOver(); tick();
var both = lastLog();
load('ORG 100H\nCALL P\nHLT\nP: CALL Q\nRET\nQ: RET 4');
doStep(); doStepOver(); tick();
check('one instruction that closes the CALL stepped over and the one outside: the message is about its own',
  [both, IP, lastLog()], ['ERR: Line 6 took the return address of the CALL at line 4 off the stack without a RET. Step over stopped there.', 0x107,
   'ERR: RET at line 6 went back after the CALL at line 4, but took the return address of the CALL at line 2 off the stack too (a RET n with too large an n?).']);

load('ORG 100H\nCALL F\nHLT\nF: DB 0CBH');
doStepOver(); tick();
check('an opcode this CPU does not have halts Step over as a Run, with no message about a return', [halt, running, /^HALT\./.test(lastLog())], [true, false, true]);

// Next iteration and To the loop's end
// PA15's shape: an outer loop that never ends and a delay loop on one line.
var COUNT = 'ORG 100H\nMOV AL,0\nOUTPUT: OUT 0A0H,AL\nINC AL\nMOV CX,3\nDELY: LOOP DELY\nJMP OUTPUT';
load(COUNT);
check('the loops are found from the jumps back, before any step; the innermost one around IP is the one', [loopsFind286().map(function (l) { return [l.head, l.last, l.jumps.size]; }),
  loopAt286(0x109).head, loopAt286(0x104).head, loopAt286(0x100), Array.from(loopLines286(loopAt286(0x104)))], [[[0x109, 0x109, 1], [0x102, 0x10B, 1]], 0x109, 0x102, null, [3, 4, 5, 6, 7]]);
doNextIteration();
check('Next iteration where no loop is: it says so', [IP, stepPast.length, lastLog()], [0x100, 0, "Next iteration: line 2 is in no loop: no jump back brings the program round to it again."]);
doStep(); doStep(); doStep(); doStep();
doNextIteration(); tick();
var iter1 = [IP, CX, top().net.kind, card()[0]];
doLoopEnd(); tick();
check('on DELY: Next iteration runs its LOOP once, and says so though it is one instruction; To the loop\'s end runs it till CX is 0', [iter1, IP, CX, card()[0]], [[0x109, 2, 'iter', 'Next iteration: 1 instruction'], 0x10B, 0, "To the loop's end: 2 instructions"]);
doStep();
doNextIteration(); tick();
check('Next iteration of the outer loop: once round, to its first line, the delay inside run whole, the port it wrote',
  [IP, card(), netStepSay286(top(), ic - top().ic)], [0x102, ['Next iteration: 7 instructions', 'AX:0001' + ARW + '0002', 'OUT A0H: 01H'], 'an iteration of 7 instructions']);
var before = [IP, stepPast.length];
doLoopEnd();
check('To the loop\'s end of a loop with no way out says so at once, and runs nothing', [running, IP, stepPast.length, lastLog()],
  [false, before[0], before[1], "To the loop's end: the loop at lines 3" + DASH + "7 has no way out: no jump in it leaves it, and it has no CALL, RET, IRET, HLT or INT."]);
load('ORG 100H\nMOV AL,0\nL: CMP AL,1\nJNE L\nHLT');
doStep();
doLoopEnd(); fold286.limit = 1000; tick();
check('To the loop\'s end of a loop that has a way out but never takes it: the limit, and the loop by its lines', [running, lastLog()],
  [false, "To the loop's end: the loop at lines 3" + DASH + "4 has not ended after 1,000 instructions. It may loop without end, or wait for a key."]);
load('ORG 100H\nCHECK: IN AL,9EH\nTEST AL,1\nJZ CHECK\nHLT');
doLoopEnd(); fold286.limit = 1000; tick();
check('a loop that waits for an input: the port it reads', lastLog(), "To the loop's end: the loop at lines 2" + DASH + "4 has not ended after 1,000 instructions. It reads port 9EH: does it wait for an input?");

load('ORG 100H\nMOV CX,2\nL: CALL F\nLOOP L\nHLT\nF: NOP\nRET');
doStep();
doNextIteration(); tick();
var callIter = [IP, CX, card()[0]];
doLoopEnd(); tick();
check('a CALL in the loop runs whole, though F is outside it', [callIter, IP, CX, calls286.length], [[0x103, 1, 'Next iteration: 4 instructions'], 0x108, 0, 0]);

var RETLOOP = 'ORG 100H\nCALL F\nHLT\nF: MOV CX,5\nL: DEC CX\nCMP CX,2\nJNE C\nRET\nC: JMP L';
load(RETLOOP);
doStep(); doStep();
doLoopEnd(); tick();
var retEnd = [IP, CX, calls286.length, lastLog()];
load(RETLOOP);
doStep(); doStep();
doNextIteration(); tick(); doNextIteration(); tick();
doNextIteration(); tick();
check('a loop left by a jump that falls through to a RET: both stop at the RET, and Next iteration says the loop has ended',
  [retEnd.slice(0, 3), IP, CX, lastLog()], [[0x10D, 2, 1], 0x10D, 2, 'Next iteration: the loop at lines 5' + DASH + '9 has ended.']);

// Back out
load('ORG 100H\nCALL F\nHLT\nF: NOP\nCALL G\nRET\nG: NOP\nRET');
doBackOut();
var noFrame = lastLog();
doStep(); doStep(); doStep(); doStep();
var inG = [IP, calls286.length];
doBackOut();
var outG = [IP, calls286.length, stepPast.length, stepFuture.length, lastLog()];
doBackOut();
check('Back out: to before the innermost CALL, then the next; Fwd has the steps again', [noFrame, inG, outG, IP, calls286.length, stepPast.length, stepFuture.length, lastLog()],
  ['Back out: the program is in no CALL or interrupt handler, so there is nothing to go back out of.', [0x10A, 2],
   [0x105, 1, 2, 2, 'Back out: 2 steps back, to before the CALL at line 5.'], 0x100, 0, 0, 4, 'Back out: 2 steps back, to before the CALL at line 2.']);
doStepForward(); doStepForward();
check('after Back out, Fwd brings each step again with its frames', [IP, calls286.length], [0x105, 1]);

load('ORG 100H\nMOV AX,1\nCALL F\nHLT\nF: NOP\nNOP\nRET');
doStep();
breakpoints.add(6); doToggleRun(); tick(); breakpoints.clear();
var ran = [IP, stepPast.length];
doBackOut();
check('a CALL inside a Run: Back out undoes the whole Run, the step it was in', [ran, IP, AX, stepPast.length, lastLog()],
  [[0x108, 2], 0x103, 1, 1, 'Back out: 1 step back, to before the CALL at line 3.']);

load('ORG 100H\nCALL F\nHLT\nF: NOP\nJMP F');
for (var k = 0; k < 600; k++) doStep();
doBackOut();
check('a CALL older than the 500 steps Back keeps: back to the oldest, and it says so', [stepPast.length, stepFuture.length, calls286.length, lastLog()],
  [0, 500, 1, 'Back out: the CALL at line 2 is older than the steps Back keeps, so it went 500 steps back, to the oldest. Assemble again to start before it.']);

// The loops by the way round, not by the addresses from the head to the jump.
load('ORG 100H\nMOV CX,4\nMOV AL,0\nL: CMP AL,1\nJE SPECIAL\nBACK: INC AL\nLOOP L\nHLT\nSPECIAL: MOV BL,1\nJMP BACK');
var special = Array.from(loopLines286(loopAt286(labels.SPECIAL)));
doStep(); doStep(); doNextIteration(); tick(); doNextIteration(); tick();
var round2 = [IP === labels.L, CX, BX & 0xFF];
doLoopEnd(); tick();
check('code elsewhere that the loop jumps to and that jumps back into it is in the loop: Next iteration comes round through it',
  [special, round2, IP === labels.L + 8, CX], [[4, 5, 6, 7, 9, 10], [true, 2, 1], true, 0]);
load('ORG 100H\nSTART: MOV AL,0\nMAIN: OUT 0A0H,AL\nCALL DELAY\nINC AL\nCMP AL,3\nJNE MAIN\nJMP RESET\nDELAY: MOV CX,2\nD: LOOP D\nRET\nRESET: MOV AL,0\nJMP MAIN');
var mainLines = Array.from(loopLines286(loopAt286(labels.MAIN)));
doStep(); doStep(); doStep();
doNextIteration();
check('a procedure the loop calls is not in it, though it lies between its lines; a way back round from below is',
  [mainLines, IP === labels.DELAY, loopAt286(IP), lastLog()], [[3, 4, 5, 6, 7, 8, 12, 13], true, null, 'Next iteration: line 9 is in no loop: no jump back brings the program round to it again.']);
load('ORG 100H\nJMP START\nERR: MOV AL,0EEH\nOUT 0A0H,AL\nHLT\nSTART: MOV AL,3\nCMP AL,9\nJA ERR\nHLT');
var errLoops = loopsFind286().length;
load('ORG 100H\nJMP X\nORG 300H\nX: MOV AX,1\nJMP Y\nORG 150H\nY: MOV BX,2\nHLT');
check('a jump back to code that does not come round to it is no loop: an error routine that ends in HLT, ORG blocks out of order', [errLoops, loopsFind286().length], [0, 0]);
load('ORG 100H\nMOV CX,3\nL: NOP\nLOOP L\nHLT');
doStep(); asmLines = [];
doNextIteration();
check('an imported program: its loops are not known, and Next iteration says why', lastLog(), 'Next iteration: an imported program has no assembled lines, so its loops are not known.');
load('ORG 100H\nCALL A\nHLT\nA: NOP\nCALL B\nRET\nB: NOP\nNOP\nRET');
breakpoints.add(8); doStepOver(); tick(); breakpoints.clear();
var inB = [IP === labels.B + 1, calls286.length];
doBackOut();
check('Back out from a CALL that a Step over went into from before an outer one: it names the outer one, where the Step over began',
  [inB, IP, calls286.length, lastLog()], [[true, 2], 0x100, 0, 'Back out: 1 step back, to before the CALL at line 2, where the Step over that went into the CALL at line 5 began.']);

// Regions: ;@step ... ;@end
function asmErrs(src) { return assembleSource(src).errors.map(function (e) { return e.ln + ' ' + e.msg; }); }
check('the marks: one region may not begin inside another, and each needs its other end and an instruction',
  [asmErrs('NOP\n;@step\nNOP\n;@step\nNOP\n;@end\n;@end'), asmErrs(';@end\nNOP'), asmErrs(';@step\nNOP'), asmErrs('NOP\n;@step\n; a note\nX DB 1\n;@end')],
  [['4 ;@step inside the region that begins at line 2: regions may not be nested or overlap, so end that one with ;@end first', '7 ;@end with no ;@step above it'],
   ['1 ;@end with no ;@step above it'], ['1 This ;@step has no ;@end below it'], ['2 The region from line 2 to line 5 has no instruction']]);
check('the marks: what may follow them; ;@step with words other than changes is an ordinary comment, ;@end with other words ends an open region and is an ordinary comment elsewhere (before: errors, also for a program of the 2026-12-10 release), and a ; with a blank beside it begins a comment',
  [asmErrs(';@step\nNOP\n;@end PLAY'), asmErrs(';@step PLAY\nNOP\n;@end'), asmErrs(';@step changes\nNOP\n;@end'), asmErrs(';@step changes QX\nNOP\n;@end'),
   asmErrs(';@step changes nothing AX\nNOP\n;@end'), asmErrs(';@step changes DS:5..3\nNOP\n;@end'), asmErrs(';@step changes DS:NOPE\nNOP\n;@end'), asmErrs(';@stepping\nNOP\n;@step-by-step\n; @END'),
   asmErrs('NOP ;@end of setup\nNOP ;@step by step\nHLT'), asmErrs(';@step\nNOP\n;@end PLAY\nNOP\n;@end'), asmErrs(';@step changes AX;BX\nNOP\n;@end'),
   asmErrs('BUF DB 0,0\n;@step changes DS:BUF + 1\nNOP\n;@end'),
   assembleSource(';@step changes AX ; keeps BX\nNOP\n;@end ; done').regions, assembleSource(';@step changes AX;\nNOP\n;@end of it').regions],
  [[], ['3 ;@end with no ;@step above it (the comment on line 1 is no ;@step: only changes may follow ;@step)'],
   ['1 After changes comes what the region may change, such as AX DS:1000H, or nothing'], ['1 QX is not a register, FLAGS or a place in memory such as DS:1000H or DS:1000H..1003H, written without spaces'],
   ['1 changes nothing cannot go with anything else'], ['1 DS:5..3: the range ends before it begins'], ['1 DS:NOPE: ' + (function () { try { evalExpr('NOPE', {}, {}, 0); } catch (e) { return e.message; } })()], ['4 ;@end with no ;@step above it'],
   [], ['5 ;@end with no ;@step above it'], ['1 AX;BX is not a register, FLAGS or a place in memory such as DS:1000H or DS:1000H..1003H, written without spaces'],
   ['2 + is not a register, FLAGS or a place in memory such as DS:1000H or DS:1000H..1003H, written without spaces'],
   [{ first: 1, last: 3, changes: { regs: { AX: 0xFFFF }, flags: false, mem: [] } }], [{ first: 1, last: 3, changes: { regs: { AX: 0xFFFF }, flags: false, mem: [] } }]]);
var parsed = assembleSource('ORG 100H\nBUF DB 0,0,0,0\nMOV AX,1 ;@step changes AL, DS:BUF..BUF+3 FLAGS IP\nNOP\nRET ; @END').regions;
check('the marks: the lines of the region, ;@step and ;@end on lines with code too, and what it may change', parsed,
  [{ first: 3, last: 5, changes: { regs: { AX: 0xFF }, flags: true, mem: [{ seg: 'DS', lo: 0x100, hi: 0x103 }] } }]);

var REGION = 'ORG 100H\nMOV AX,1\n;@step changes AX\nMOV AX,5\nMOV BX,7\n;@end\nHLT';
load(REGION);
doStep();
var come = [IP, top().net.kind];
doStep(); tick();
check('Step at a region the program has come to runs it whole, one step; with what ;@step lists, it says what else it changed',
  [come, IP, stepPast.length, card()[0], lastLog()], [[0x103, 'step'], 0x109, 2, 'Region: 2 instructions', 'ERR: The region at lines 4' + DASH + '5 changed BX too, which its ;@step line does not list.']);
load(REGION);
doStep(); doStepOver(); tick();
check('Step over at a region the program has come to runs it too', [IP, top().net.kind], [0x109, 'region']);
load(REGION);
breakpoints.add(4); doToggleRun(); tick(); breakpoints.clear();
var atBp = IP;
doStep();
var plain = [IP, top().net.kind];
doStep();
check('after a Run stopped at a breakpoint on its first line, Step goes into the region one instruction at a time, to its end', [atBp, plain, IP, top().net.kind], [0x103, [0x106, 'step'], 0x109, 'step']);
load(REGION);
breakpoints.add(5); doToggleRun(); tick(); breakpoints.clear();
doStep(); doStepBack();
var inside = [IP, regionPass286 !== null];
doStep();
check('Back keeps where the program is in a region: the Step after it is still one instruction', [inside, IP, top().net.kind], [[0x106, true], 0x109, 'step']);
doStepBack(); doStepBack();
var undone = [IP, regionPass286];
doStep();
check('and Back to before the region: it is to come again', [undone, IP, regionAhead286() !== null], [[0x100, null], 0x103, true]);

load('ORG 200H\n;@step changes DS:1000H..1001H\nPUSHA\nPUSHF\nMOV AX,1234H\nADD AX,AX\nMOV [1000H],AX\nPOPF\nPOPA\n;@end\nHLT');
doStep(); tick();
var pa20 = [IP, lastLog()];
load('ORG 200H\n;@step changes DS:1000H\nPUSHA\nMOV AX,0C000H\nADD AX,AX\nMOV [1000H],AX\nPOPA\n;@end\nHLT');
doStep(); tick();
check('PA20\'s shape: the program starts in the region; what PUSHA, PUSHF, POPF and POPA put back is no change, and a byte not listed is',
  [pa20, lastLog()], [[0x20C, 'The region at lines 3' + DASH + '9 changed only what its ;@step line lists.'],
   'ERR: The region at lines 3' + DASH + '7 changed FLAGS (SF, PF, CF) and DS:1001 too, which its ;@step line does not list.']);
load('ORG 100H\n;@step changes AL\nMOV AX,0102H\nMOV BX,3\nMOV [300H],AX\nMOV [304H],AX\nMOV [308H],AX\nMOV [30CH],AX\nMOV [310H],AX\n;@end\nHLT');
doStep(); tick();
check('half a register listed: the other half is named; more than four places are counted', lastLog(),
  'ERR: The region at lines 3' + DASH + '9 changed AH, BX, DS:0300' + DASH + '0301, DS:0304' + DASH + '0305, DS:0308' + DASH + '0309, DS:030C' + DASH + '030D and 1 more place too, which its ;@step line does not list.');

var PLAYSRC = 'ORG 100H\nMOV SI,2\nCALL PLAY\nHLT\n;@step changes AL\nPLAY: MOV AL,0FFH\nMOV CX,SI\nP1: LOOP P1\nRET\n;@end';
load(PLAYSRC);
doStep(); doStep();
var inPlay = [IP === labels.PLAY, calls286.length];
doStep(); tick();
var played = [IP, calls286.length, card()[0], lastLog()];
load(PLAYSRC);
doStep(); doStepOver(); tick();
check('a routine marked as a region: Step into its CALL comes to it, the next Step runs it to its RET, and the return takes no SP to list; Step over runs the CALL as always',
  [inPlay, played, IP, top().net.kind], [[true, 1], [0x106, 0, 'Region: 5 instructions', 'The region at lines 6' + DASH + '9 changed only what its ;@step line lists.'], 0x106, 'over']);
load('ORG 100H\nSTI\nNOP\nNOP\nHLT\n;@step changes BX\nH: MOV BX,1234H\nIRET\n;@end');
ww(0x94, labels.H); ww(0x96, 0x80);
doStep(); irqPending = IRQ_IR2; doStep();
var took = [IP === labels.H, curInstr];
doStep(); tick();
check('an interrupt handler marked as a region: the Step takes the interrupt, the next runs the handler to its IRET, which puts back FLAGS',
  [took, IP, BX, lastLog()], [[true, 'Interrupt'], 0x101, 0x1234, 'The region at lines 7' + DASH + '8 changed only what its ;@step line lists.']);
load('ORG 100H\nSTI\n;@step\nNOP\nNOP\n;@end\nHLT\nH: IRET');
ww(0x94, labels.H); ww(0x96, 0x80);
doStep(); irqPending = IRQ_IR2; doStep();
var first = [IP === labels.H, curInstr];
doStep(); doStep(); tick();
check('an interrupt due when the program comes to a region: Step takes the interrupt first, and the region is to come after its IRET', [first, IP, top().net.kind], [[true, 'Interrupt'], 0x103, 'region']);
load('ORG 100H\n;@step\nL: JMP L\n;@end');
doStep(); fold286.limit = 1000; tick();
check('a region that never ends: the limit, and the region by its line', [running, lastLog()], [false, 'Step: the region at line 3 has not ended after 1,000 instructions. It may loop without end, or wait for a key.']);
load('ORG 100H\n;@step\nMOV AX,1\nJMP OUT\nMOV AX,2\n;@end\nOUT: HLT');
__log = [];
doStep(); tick();
check('a region left by a jump out of it, with nothing listed: no message', [IP === labels.OUT, AX, card()[0], __log.length], [true, 1, 'Region: 2 instructions', 0]);

// The third review's cases.
load('ORG 100H\nMAIN: MOV CX,3\nJMP TST\nBODY: INC AX\nTST: DEC CX\nJNZ BODY\nOUT 0A0H,AL\nJMP MAIN');
doStep(); doStep();
var inner = [IP === labels.TST, Array.from(loopLines286(loopAt286(IP))), loopAt286(IP).shut, Array.from(loopLines286(loopAt286(labels.MAIN)))];
__log = [];
doLoopEnd(); tick();
check('an inner loop the program enters at its test, inside an outer loop: its own lines (before: the outer loop\'s, with no way out), and To the loop\'s end runs it out with no message',
  [inner, IP === labels.TST + 3, __log.length], [[true, [4, 5, 6], false, [2, 3, 4, 5, 6, 7, 8]], true, 0]);
load('ORG 100H\nMAIN: CALL CHK\nJMP MAIN\nCHK: RET');
var called = loopAt286(labels.MAIN).shut;
doLoopEnd(); var runs = running; stopRun();
check('a loop with a CALL in it has a way out, as what it calls may end the program (before: "no way out")', [called, runs], [false, true]);
var many = 'ORG 100H\n';
for (var i = 0; i < 8000; i++) many += 'MOV CX,3\nL' + i + ': DEC CX\nJNZ L' + i + '\n';
load(many + 'HLT');
var t0 = Date.now(), nLoops = loopsFind286().length, took = Date.now() - t0;
check('8,000 loops in 24,000 instructions are found at once (before: 4 s in node, 16 s in JavaScriptCore)', [nLoops, took < 3000], [8000, true]);

load(REGION);
breakpoints.add(4);
doStep(); doStep();
var bpStep = [IP, top().net.kind];
breakpoints.clear();
check('a breakpoint on a region\'s first line: Step there goes in one instruction, as at a breakpoint inside (before: only after a Run stopped there)', bpStep, [0x106, 'step']);
load(REGION);
breakpoints.add(5); doToggleRun(); tick(); breakpoints.clear();
doStep(); doStepBack(); doStepBack(); doStepForward();
var fwdIn = [IP, regionPass286 !== null];
doStep();
check('Fwd brings back where the program is in a region too: the Step after it is one instruction', [fwdIn, IP, top().net.kind], [[0x106, true], 0x109, 'step']);
load('ORG 100H\nSTI\n;@step changes CX\nMOV CX,5\nL: LOOP L\n;@end\nDONE: HLT\nH: INC BYTE PTR [300H]\nIRET');
ww(0x94, labels.H); ww(0x96, 0x80);
doStep(); doStep(); irqPending = IRQ_IR2; tick();
check('an interrupt taken during a region\'s step: what its handler writes is not the region\'s (before: "changed DS:0300 too")',
  [IP === labels.DONE, top().net.irqs, mem[pa(DS, 0x300)], lastLog()], [true, 1, 1, 'The region at lines 4' + DASH + '5 changed only what its ;@step line lists.']);
load('ORG 100H\nMOV SP,0FFF0H\nCALL P\nHLT\n;@step changes AX FLAGS\nP: PUSH BP\nMOV BP,SP\nSUB SP,4\nMOV WORD PTR [BP-2],1\nMOV WORD PTR [BP-4],2\nMOV AX,3\nMOV SP,BP\nPOP BP\nRET\n;@end');
doStep(); doStep(); doStep(); tick();
check('room for locals made with SUB SP is below SP once the procedure returns, as a PUSH is (before: "changed DS:FFE8' + DASH + 'FFEB too")',
  [IP, AX, lastLog()], [0x106, 3, 'The region at lines 6' + DASH + '14 changed only what its ;@step line lists.']);
load('ORG 100H\n;@step changes ES:0..3 DI CX AX\nPUSH ES\nMOV AX,0A00H\nMOV ES,AX\nMOV DI,0\nMOV CX,4\nMOV AL,7\nREP STOSB\nPOP ES\n;@end\nHLT');
doStep(); tick();
check('a place listed is read with the segment register as it is when the byte is written: a region that loads ES and puts it back (before: "changed DS:9800' + DASH + '9803 too")',
  [mem[0xA000], lastLog()], [7, 'The region at lines 3' + DASH + '10 changed only what its ;@step line lists.']);
load('ORG 100H\n;@step changes nothing\nMOV BX,5\nHLT\n;@end');
doStep(); tick();
check('a region that ends the program: HALT, and what it changed (before: HALT alone)', [halt, lastLog()],
  [true, 'ERR: HALT. 2 instr. The region at lines 3' + DASH + '4 changed BX too, which its ;@step line does not list.']);
load('ORG 100H\nCALL A\nCALL C\nHLT\nA: NOP\nRET\nC: NOP\nCALL D\nRET\nD: NOP\nNOP\nRET');
doStep();
breakpoints.add(11); doToggleRun(); tick(); breakpoints.clear();
var inD = [IP === labels.D + 1, calls286.length];
doBackOut();
check('Back out after a Run that began in another procedure: it names the line the Run began on (before: a CALL it had not reached)',
  [inD, IP === labels.A, lastLog()], [[true, 2], true, 'Back out: 1 step back, to line 5, where the Run that went into the CALL at line 8 began.']);

load('ORG 100H\nMOV AX,SP\nMOV SP,0400H\nMOV BYTE PTR [0500H],7\nMOV SP,AX\nHLT');
doToggleRun(); tick();
var movSp = card();
load('ORG 100H\n;@step changes AX\nMOV AX,SP\nMOV SP,0400H\nMOV BYTE PTR [0500H],7\nMOV SP,AX\n;@end\nHLT');
doStep(); tick();
check('data written below SP by a program that moves SP down with MOV and back is its own, not room for locals (the card and the region name it)',
  [movSp[movSp.length - 1], lastLog()], ['DS:0500: 00' + ARW + '07', 'ERR: The region at lines 3' + DASH + '6 changed DS:0500 too, which its ;@step line does not list.']);
load('ORG 100H\n;@step changes AX\nCALL F\n;@end\nHLT\nF: MOV AX,1\nHLT');
doStep(); tick();
check('a region that the program ends in a CALL it makes: HALT alone, as SP has the CALL\'s return address (before: "changed SP too")', [halt, lastLog()], [true, 'HALT. 3 instr.']);
load('ORG 100H\nSTI\nMOV CX,1005\nL: CALL N\nN: LOOP L\n;@step changes CX\nMOV CX,5\nW: LOOP W\n;@end\nDONE: HLT\nH: INC BYTE PTR [300H]\nIRET');
ww(0x94, labels.H); ww(0x96, 0x80);
for (var dk = 0; dk < 5000 && IP !== labels.N + 2; dk++) doStep();
var deep = [callsDepth286(), callsDropped286];
doStep(); irqPending = IRQ_IR2; tick();
check('an interrupt taken in a region\'s step past the 1,000 open CALLs kept: its handler\'s writes are still not the region\'s', [deep, IP === labels.DONE, lastLog()],
  [[1005, 5], true, 'The region at lines 7' + DASH + '8 changed only what its ;@step line lists.']);
load('ORG 100H\nR: CALL R');
for (var rk = 0; rk < 1005; rk++) doStep();
doBackOut();
check('Back out past the 1,000 open CALLs kept: the CALL that comes back is not taken for a new one', lastLog(), 'Back out: 1 step back, to before the CALL at line 2.');

load('ORG 100H\nMOV SP,0\nPUSH AX\n;@step changes AX FLAGS\nCALL P\nADD SP,2\nMOV BYTE PTR [200H],7\nPUSH AX\n;@end\nHLT\nP: RET');
doStep(); doStep(); doStep(); tick();
check('an ADD SP that wraps past FFFF to 0000 moved SP up: what the region writes after it is still its own (before: hidden as room below SP)',
  lastLog(), 'ERR: The region at lines 5' + DASH + '8 changed DS:0200 too, which its ;@step line does not list.');
load('ORG 100H\nCALL P\nHLT\nP: DB 0F3H\nSUB SP,4\nMOV BP,SP\nMOV WORD PTR [BP],1234H\nADD SP,4\nRET');
doToggleRun(); tick();
var prefixed = card();
check('room for locals made by a SUB SP with a prefix before it is below SP too', prefixed[prefixed.length - 1], 'Below SP: 4 bytes pushed and popped again');
load('ORG 100H\nCALL X\nMOV CX,1005\nR: DEC CX\nJZ STOP\nCALL R\nSTOP: NOP\nHLT\nX: NOP\nRET');
doStep();
spd = 99999;   // Max: a tick runs a batch, enough for the 3,000 instructions
breakpoints.clear(); breakpoints.add(7); doToggleRun(); tick(); breakpoints.clear();
doBackOut();
check('Back out after a Run that began in a procedure that returned and then went past the 1,000 open CALLs kept: back to where it began', [IP === labels.X, lastLog()],
  [true, 'Back out: 1 step back, to line 9, where the Run that went into the CALL at line 6 began.']);
load('ORG 100H\nCALL A\nHLT\nA: MOV CX,1005\nR: DEC CX\nJZ STOP\nCALL R\nSTOP: NOP\nRET');
breakpoints.clear(); breakpoints.add(8); doToggleRun(); tick(); breakpoints.clear(); spd = 20;
doBackOut();
check('Back out after a Run whose first CALL is older than the 1,000 open CALLs kept: back to where it began, as that CALL cannot be named', [IP, lastLog()],
  [0x100, 'Back out: 1 step back, to line 2, where the Run that went into the CALL at line 7 began.']);

load('ORG 100H\nCALL A\nCALL B\nHLT\nA: NOP\nRET\nB: NOP\nCALL C\nRET\nC: NOP\nNOP\nRET');
breakpoints.clear(); breakpoints.add(11); doToggleRun(); tick(); breakpoints.clear();
doBackOut();
check('Back out after a Run that went through a CALL that returned before the outer one: back to the line it began on, not before that outer CALL', [IP, lastLog()],
  [0x100, 'Back out: 1 step back, to line 2, where the Run that went into the CALL at line 8 began.']);
load('ORG 100H\nCALL P\nCALL F\nHLT\nP: MOV CX,1001\nR: DEC CX\nJZ STOP\nCALL R\nSTOP: NOP\nRET\nF: NOP\nNOP\nRET');
doStep();
spd = 99999;
breakpoints.clear(); breakpoints.add(12); doToggleRun(); tick(); breakpoints.clear(); spd = 20;
doBackOut();
check('Back out after a Run that began in a procedure whose return the 1,000 open CALLs kept did not see: back to where it began', [IP === labels.P, lastLog()],
  [true, 'Back out: 1 step back, to line 5, where the Run that went into the CALL at line 3 began.']);

var EDITOR_JS = readFile(TEST_ROOT + '/app/main/editor.js'), PAL = readFile(TEST_ROOT + '/app/ui/command-palette.js'), PAGE = readFile(TEST_ROOT + '/index.html');
// The keys' block of the page's keydown listener, run with a made-up event.
var KEYS = EDITOR_JS.match(/\n  let fk = [\s\S]*?\n    return;\n  \}/)[0];
var keyFn = new Function('e', 'doStepOver', 'doStepOut', 'doStep', 'stepMenuClose286', 'document', KEYS), keyDid;
function press(ev, dialog) {
  keyDid = [];
  ev.preventDefault = function () { keyDid.push('no default'); };
  keyFn(ev, function () { keyDid.push('over'); }, function () { keyDid.push('out'); }, function () { keyDid.push('step'); },
    function () { keyDid.push('menu closed'); }, { querySelector: function (sel) { return dialog && sel.split(', ').indexOf(dialog) >= 0 ? {} : null; } });
  return keyDid.join(', ');
}
check('the keys: F10 Step over, F11 Step, Shift+F11 Step out, by code too (Safari); Shift+F10, Ctrl and Alt left alone; nothing behind a dialog, the palette or another menu',
  [press({ key: 'F10', code: 'F10' }), press({ key: 'F11', code: 'F11' }), press({ key: 'F11', code: 'F11', shiftKey: true }),
   press({ key: String.fromCharCode(16), code: 'F11', shiftKey: true }), press({ key: 'F10', code: 'F10', shiftKey: true }),
   press({ key: 'F10', code: 'F10', ctrlKey: true }), press({ key: 'F11', code: 'F11', altKey: true }), press({ key: 'a', code: 'KeyA' }),
   ['.exp-ov:not([hidden])', '.guide-ov:not([hidden])', '.cmd-palette', '.ctx-menu', '#overflowMenu.open', '.step-menu'].map(function (d) { return press({ key: 'F11', code: 'F11' }, d); })],
  ['no default, menu closed, over', 'no default, menu closed, step', 'no default, menu closed, out', 'no default, menu closed, out', '', '', '', '',
   ['no default', 'no default', 'no default', 'no default', 'no default', 'no default, menu closed, step']]);
check('the palette and the two items of the menu beside Step',
  [/label: 'Step Over', +key: 'F10', +run: \(\) => doStepOver\(\)/.test(PAL), /label: 'Step Out', +key: 'Shift\+F11', +run: \(\) => doStepOut\(\)/.test(PAL),
   /id="stepOverBtn" onclick="stepMenuDo\(doStepOver, event\)"/.test(PAGE), /id="stepOutBtn" onclick="stepMenuDo\(doStepOut, event\)"/.test(PAGE)],
  [true, true, true, true]);
check('Next iteration and To the loop\'s end: the palette, the menu beside Step, and the line of updLn that marks the loop\'s lines',
  [/label: 'Next Loop Iteration', +key: '', +run: \(\) => doNextIteration\(\)/.test(PAL), /label: "Run to the Loop's End", +key: '', +run: \(\) => doLoopEnd\(\)/.test(PAL),
   /id="stepIterBtn" onclick="stepMenuDo\(doNextIteration, event\)"/.test(PAGE), /id="stepLoopEndBtn" onclick="stepMenuDo\(doLoopEnd, event\)"/.test(PAGE),
   /if \(inLoop && inLoop\.has\(i\)\) cl \+= ' ln-loop';/.test(EDITOR_JS)],
  [true, true, true, true, true]);
check('Back out: the palette and the menu beside Step', [/label: 'Back Out of the Call', +key: '', +run: \(\) => doBackOut\(\)/.test(PAL), /id="backOutBtn" onclick="stepMenuDo\(doBackOut, event\)"/.test(PAGE)], [true, true]);

// Back and Fwd give the whole state, compared byte for byte: the memory, the
// ports and every variable a step can change, the interrupt mask (42H), the
// clock select (80H), the keyboard queue and the I/O log among them.
var STATE = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'SP', 'BP', 'CS', 'DS', 'SS', 'ES', 'IP', 'FLAGS',
  'halt', 'cy', 'ic', 'clk286', 'waitMs286', 'patDisplay', 'patDisplayBuf', 'ioLog', 'motorAngle', 'motorDacVal',
  'piezoOn', 'piezoFreq', 'potValue', 'objectNear', 'opticalBlocked', 'diskPulses', 'diskPhase',
  'adcBusy', 'adcValue', 'adcConvCount', 'timerValue', 'timerReload', 'timerClockSel', 'timerEnabled',
  'timerCount', 'irqPending', 'irqMask', 'keyQueue', 'curInstr', 'curDesc', 'lastDiff', 'calls286'];
function stateNow() {
  var s = { mem: mem.slice(), ioPorts: ioPorts.slice() };
  STATE.forEach(function (n) { s[n] = JSON.stringify(eval(n)); });
  return s;
}
function stateDiff(a) {
  var b = stateNow(), d = [];
  for (var n in a) {
    var same = a[n] === b[n];
    if (typeof a[n] !== 'string') { same = true; for (var i = 0; i < a[n].length; i++) if (a[n][i] !== b[n][i]) { same = false; break; } }
    if (!same) d.push(n);
  }
  return d;
}
// n Steps, then Back, Fwd, Back and Step again over them; what differs, by direction.
function thereAndBack(n) {
  var at = [stateNow()], bad = [], k;
  function cmp(dir) { stateDiff(at[k]).forEach(function (v) { if (bad.indexOf(dir + ' ' + v) < 0) bad.push(dir + ' ' + v); }); }
  for (k = 1; k <= n; k++) { doStep(); at.push(stateNow()); }
  for (k = n - 1; k >= 0; k--) { doStepBack(); cmp('back'); }
  for (k = 1; k <= n; k++) { doStepForward(); cmp('fwd'); }
  for (k = n - 1; k >= 0; k--) doStepBack();
  for (k = 1; k <= n; k++) { doStep(); cmp('again'); }
  return bad;
}
function typeKeys(s) { s.split('').forEach(function (c) { fireDocEvent('keypress', { key: c }); }); }

// 250 OUTs first, so the log is full (200) and each step drops its oldest line.
load('ORG 100H\nMOV CX,250\nFILL: OUT 90H,AL\nLOOP FILL\n' +
  'MOV AL,0\nOUT 42H,AL\nMOV AL,5AH\nOUT 42H,AL\nMOV AL,13H\nOUT 80H,AL\nMOV AL,24H\nOUT 80H,AL\n' +
  'MOV AH,GETIN\nINT 28H\nMOV [300H],AL\nMOV AH,GETIN\nINT 28H\nMOV [301H],AL\nMOV AH,GETIN\nINT 28H\nMOV [302H],AL\nHLT');
for (var k = 0; k < 501; k++) stepOne286();
keyQueueClear(); typeKeys('AB');
var logFull = ioLog.length, wrong = thereAndBack(18);
check('Back, Fwd and the steps taken again over OUT 42H, OUT 80H and GETIN: the whole state, byte for byte (before: the mask, the clock select, the queue and all but 50 lines of the log stayed)',
  [logFull, wrong, halt, irqMask, timerClockSel, [0x300, 0x301, 0x302].map(function (a) { return rb(pa(0x80, a)); })],
  [200, [], true, 0x5A, 0x24, [0x41, 0x42, 0xFF]]);

// A Run is one step: the keys pressed during it go with it, the one waiting before it comes back.
load('ORG 100H\nWAIT1: MOV AH,GETIN\nINT 28H\nCMP AL,\'S\'\nJNE WAIT1\nHLT');
keyQueueClear(); typeKeys('w');
var beforeRun = stateNow();
startRun(); __tick(); typeKeys('xSy'); tick();
var ranTo = [halt, keyQueue.slice()], afterRun = stateNow();
doStepBack(); var runBack = stateDiff(beforeRun);
doStepForward();
check('keys pressed during a Run: Back takes them away with it and gives back the one pressed before it, Fwd brings the state after it', [ranTo, runBack, stateDiff(afterRun)], [[true, [0x79]], [], []]);

// GETIN found no key, so press one, go Back and Step again: the key is read.
load('ORG 100H\nMOV AH,GETIN\nINT 28H\nMOV AH,GETIN\nINT 28H\nHLT');
keyQueueClear(); doStep(); doStep();
var none = AX & 0xFF;
typeKeys('K'); doStepBack();
var kept = keyQueue.slice(); typeKeys('L');
doStepForward(); var fwdKeys = keyQueue.slice();
doStepBack(); doStepBack(); var backKeys = keyQueue.slice();
doStep(); doStep();
var read = AX & 0xFF; doStepBack();
check('a key pressed after the step that Back undoes stays in the queue, for the step taken again', [none, kept, fwdKeys, backKeys, read, keyQueue],
  [0xFF, [0x4B], [0x4B, 0x4C], [0x4B, 0x4C], 0x4B, [0x4B, 0x4C]]);

// What sounds after a step: the pitch the program set, by TONE or PZO.
var sounding = 0;
startPiezo = function (f) { sounding = f || 1000; };
stopPiezo = function () { sounding = 0; };
load('ORG 100H\nMOV AH,TONE\nMOV BX,440\nMOV CX,0\nINT 28H\nMOV BX,880\nINT 28H\nMOV AH,NOTOFF\nINT 28H\n' +
  'MOV AL,20H\nOUT 90H,AL\nMOV AH,NOTOFF\nINT 28H\nMOV AL,0\nOUT 90H,AL\nHLT');
var tones = [sounding], tonesBack = [], tonesFwd = [];
for (k = 0; k < 14; k++) { doStep(); tones.push(sounding); }
for (k = 0; k < 14; k++) { doStepBack(); tonesBack.unshift(sounding); }
tonesFwd.push(sounding);
for (k = 0; k < 14; k++) { doStepForward(); tonesFwd.push(sounding); }
check('Back and Fwd sound the TONE of the step they come to, at its pitch, and stay silent after a NOTOFF with PZO set (before: nothing, or 1 kHz)',
  [tones, tonesBack, tonesFwd], [[0, 0, 0, 0, 440, 440, 880, 880, 0, 0, 1000, 1000, 0, 0, 0], tones.slice(0, 14), tones]);
piezoFreq = 440; resetCpu286(0x100);
check('a new program starts silent', piezoFreq, 0);

// How many instructions a second Run gives when the browser fires the timer every
// ms milliseconds: Safari does it every 8 ms, and 500 Hz gave half its speed there.
function perSecond(hz, ms) {
  load('L1: NOP\nJMP L1');
  var clock = 0, now = performance.now;
  performance.now = function () { return clock; };
  spd = hz; startRun();
  for (var t = ms; t <= 1000; t += ms) { clock = t; __tick(); }
  stopRun(); spd = 20; performance.now = now;
  return ic;
}
check('100 and 500 Hz keep their speed when the timer comes late', [perSecond(500, 4), perSecond(500, 8), perSecond(100, 10), perSecond(100, 12.5)], [500, 500, 100, 100]);
check('at 20 Hz each turn of the timer is one instruction, a late one too', [perSecond(20, 50), perSecond(20, 62.5)], [20, 16]);
check('after a stall (a tab in the background) a turn runs at most four turns of work', [perSecond(500, 1000), perSecond(100, 1000)], [8, 4]);

report('steps');
