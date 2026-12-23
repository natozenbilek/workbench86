// Engine regression tests.
//
// Two groups. The first is a differential check of flag and result semantics
// against hand computed 8086 values. The second pins defects that were found
// by differential testing and fixed, so they cannot come back silently. The
// line forms of the assembler are checked against NASM in assembler.test.js.

// 1. differential: results and flags against the 8086

assemble('MOV AL,40H\nSHL AL,1\nHLT'); step();
check('SHL 40H,1 result', AX & 0xFF, 0x80);
check('SHL 40H,1 CF/OF', [flags().CF, flags().OF], [0, 1]);

assemble('MOV AL,0C0H\nSHL AL,1\nHLT'); step();
check('SHL 0C0H,1 CF/OF', [flags().CF, flags().OF], [1, 0]);

assemble('MOV AL,81H\nROL AL,1\nHLT'); step();
check('ROL 81H,1 result/CF', [AX & 0xFF, flags().CF], [0x03, 1]);

assemble('MOV AL,81H\nSHR AL,1\nHLT'); step();
check('SHR 81H,1 result/CF', [AX & 0xFF, flags().CF], [0x40, 1]);

assemble('MOV AL,80H\nSAR AL,1\nHLT'); step();
check('SAR 80H,1 result/OF', [AX & 0xFF, flags().OF], [0xC0, 0]);

assemble('MOV AL,80H\nNEG AL\nHLT'); step();
check('NEG 80H CF/OF', [flags().CF, flags().OF], [1, 1]);

assemble('MOV AX,7FFFH\nADD AX,1\nHLT'); step();
check('ADD 7FFF+1', [AX, flags().OF, flags().SF, flags().CF], [0x8000, 1, 1, 0]);

assemble('STC\nMOV AX,7FFFH\nINC AX\nHLT'); step();
check('INC 7FFF preserves CF', [AX, flags().OF, flags().CF], [0x8000, 1, 1]);

assemble('MOV AL,9\nADD AL,9\nDAA\nHLT'); step();
check('DAA 9+9 is BCD 18', AX & 0xFF, 0x18);

assemble('MOV AL,50H\nADD AL,50H\nDAA\nHLT'); step();
check('DAA 50+50 is BCD 00 with carry', [AX & 0xFF, flags().CF], [0x00, 1]);
// AAA, AAS and DAS as the board's 80286 runs them (SingleStepTests 80286 records
// and Intel's pseudocode): AAA adds 106H to all of AX, AAS takes 6 from AX and 1
// from AH, and DAS sets CF on the borrow out of AL - 6. Earlier the simulator
// did what the 8086 does: AL alone, and CF only from the second step.
assemble('MOV AX,00FAH\nAAA\nHLT'); step();
check('AAA with AL=FAH carries into AH: AX=0200H', [AX, flags().CF, flags().AF], [0x0200, 1, 1]);
assemble('MOV AH,0\nSAHF\nMOV AX,0105H\nAAA\nHLT'); step();
check('AAA with AL=05H and AF=0 leaves AX', [AX, flags().CF, flags().AF], [0x0105, 0, 0]);
assemble('MOV AH,10H\nSAHF\nMOV AX,0103H\nAAS\nHLT'); step();
check('AAS with AL=03H and AF=1 borrows from AH: AX=FF0DH', [AX, flags().CF, flags().AF], [0xFF0D, 1, 1]);
assemble('MOV AH,10H\nSAHF\nMOV AL,03H\nDAS\nHLT'); step();
check('DAS with AL=03H and AF=1 sets CF on the borrow', [AX & 0xFF, flags().CF, flags().AF], [0xFD, 1, 1]);
assemble('MOV AL,23H\nSUB AL,05H\nDAS\nHLT'); step();
check('DAS 23-05 is BCD 18, no borrow', [AX & 0xFF, flags().CF], [0x18, 0]);

assemble('MOV AX,0FFFFH\nMOV BX,0FFFFH\nMUL BX\nHLT'); step();
check('MUL FFFF x FFFF', [DX, AX], [0xFFFE, 0x0001]);

assemble('MOV AL,0FFH\nMOV BL,2\nIMUL BL\nHLT'); step();
check('IMUL -1 x 2', [AX, flags().CF, flags().OF], [0xFFFE, 0, 0]);

assemble('MOV AL,7FH\nCMP AL,80H\nHLT'); step();
check('CMP 7F,80 signed flags', [flags().CF, flags().OF, flags().SF], [1, 1, 1]);

assemble('MOV AX,10\nMOV BL,0\nDIV BL\nHLT'); step();
check('DIV by zero faults', halt, true);

assemble('MOV SI,2000H\nMOV DI,3000H\nMOV BYTE PTR [2000H],0AAH\n' +
         'MOV BYTE PTR [1FFFH],0BBH\nSTD\nMOV CX,2\nREP MOVSB\nCLD\nHLT'); step();
check('REP MOVSB with DF set', [peek(0x80, 0x3000), peek(0x80, 0x2FFF)], [0xAA, 0xBB]);

// 2. pinned regressions

// SBB produced no borrow when the subtrahend plus carry overflowed the width.
assemble('MOV AL,05H\nSTC\nSBB AL,0FFH\nHLT'); step();
check('SBB byte borrow', [AX & 0xFF, flags().CF], [0x05, 1]);
assemble('MOV AX,0005H\nSTC\nSBB AX,0FFFFH\nHLT'); step();
check('SBB word borrow', [AX, flags().CF], [0x0005, 1]);

// ADC must stay correct while SBB is fixed.
assemble('MOV AX,1\nMOV BX,0FFFFH\nSTC\nADC AX,BX\nHLT'); step();
check('ADC carry out', [AX, flags().CF], [0x0001, 1]);

// DIV truncated an out of range quotient instead of faulting.
assemble('MOV DX,0010H\nMOV AX,0000H\nMOV BX,0002H\nDIV BX\nHLT'); step();
check('DIV quotient overflow faults before writing', [halt, DX], [true, 0x0010]);
// AAM with a base of 0 (written as DB 0D4H,0) stopped the program and left the
// status label at READY, where every other divide error says ERROR.
var stSeen = [], setStWas = setSt;
setSt = function (s) { stSeen.push(s); };
assemble('MOV AL,9\nDB 0D4H,0\nHLT'); step();
var aamSt = stSeen.slice(); stSeen = [];
assemble('MOV BL,0\nDIV BL\nHLT'); step();
setSt = setStWas;
check('AAM 0 stops with ERROR, as DIV by 0 does (before: READY)', [halt, aamSt.indexOf('ERROR') >= 0, stSeen.indexOf('ERROR') >= 0], [true, true, true]);

// An undefined label was silently resolved as a hex number.
check('undefined label is an error', assemble('MOV AX,1\nJMP DONE1\nHLT').ok, false);
check('undefined hex looking label is an error', assemble('MOV AX,1\nJMP CAFE\nHLT').ok, false);
check('real hex target still assembles', assemble('JMP 0100H\nHLT').ok, true);

// Segment register PUSH and POP were missing, which broke a shipped example.
check('PUSH DS assembles', assemble('PUSH DS\nHLT').ok, true);
check('PUSH DS is 1E', asmLines[0].bytes, [0x1E]);
check('POP DS assembles', assemble('POP DS\nHLT').ok, true);
check('POP DS is 1F', asmLines[0].bytes, [0x1F]);
check('POP CS is rejected', assemble('POP CS\nHLT').ok, false);

// MOV mem,imm dropped an explicit DS: on BP-based addresses, where SS is the default.
// On the board SS=0F80 and DS=0080, so the byte went to the stack segment.
assemble('MOV BYTE PTR DS:[BP+2],5\nHLT');
check('MOV DS:[BP+2],imm8 keeps 3E', asmLines[0].bytes, [0x3E, 0xC6, 0x46, 0x02, 0x05]);
assemble('MOV WORD PTR DS:[BP],1234H\nHLT');
check('MOV DS:[BP],imm16 keeps 3E', asmLines[0].bytes, [0x3E, 0xC7, 0x46, 0x00, 0x34, 0x12]);
assemble('MOV BYTE PTR SS:[BP+2],5\nHLT');
check('MOV SS:[BP+2],imm8 has no prefix', asmLines[0].bytes, [0xC6, 0x46, 0x02, 0x05]);
assemble('MOV BYTE PTR DS:[BX],5\nHLT');
check('MOV DS:[BX],imm8 has no prefix', asmLines[0].bytes, [0xC6, 0x07, 0x05]);
assemble('MOV BYTE PTR ES:[BX],5\nHLT');
check('MOV ES:[BX],imm8 keeps 26', asmLines[0].bytes, [0x26, 0xC6, 0x07, 0x05]);
assemble('MOV AX,0F80H\nMOV SS,AX\nMOV BP,10H\nMOV BYTE PTR DS:[BP],77H\nHLT'); step();
check('MOV DS:[BP],imm writes to DS, not SS', [peek(0x80, 0x10), peek(0xF80, 0x10)], [0x77, 0x00]);

// RET with an immediate silently assembled as a plain RET.
assemble('MOV AX,1234H\nPUSH AX\nMOV BX,5\nPUSH BX\nCALL SUB1\nHLT\nSUB1: RET 2'); step();
check('RET imm16 adjusts SP', SP, 0xFFEE);

// Mnemonics with no operands silently discarded whatever they were given.
check('NOP with an operand is an error', assemble('NOP 5\nHLT').ok, false);
check('AAM with a base assembles', assemble('AAM 16\nHLT').ok, true);

// The reverse debugger could not undo the first write to a clean page.
assemble('MOV AL,55H\nMOV [3000H],AL\nHLT');
var snap = captureSnap();
execOne(); execOne();
var afterWrite = peek(0x80, 0x3000);
restoreSnap(snap);
check('step back undoes a write to a fresh page', [afterWrite, peek(0x80, 0x3000)], [0x55, 0x00]);

// A pending IRQ with no installed vector corrupted the stack and cleared IF.
assemble('MOV AL,01H\nOUT UIRQEN,AL\nMOV AL,02H\nOUT UTIMER1,AL\nSTI\nL0: NOP\nJMP L0');
var spBefore = SP;
step(3000);
check('IRQ without a vector leaves the stack alone', SP, spBefore);
check('IRQ without a vector leaves IF set', (FLAGS >> 9) & 1, 1);

// A new program starts with Timer 1 stopped and no request pending
// (resetCpu286, then timerFresh286 in core/io/state.js; kod-2 #1). Before,
// the last program's timer ran on after Assemble and Import, and its request
// woke the new program's HLT: the next instruction ran.
assemble('MOV AL,5\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nL: JMP L'); step(400);
var oldTimer = [timerEnabled, irqPending & 4];
assemble('STI\nH1: HLT\nMOV BX,1\nHLT');
var freshTimer = [timerValue, timerReload, timerCount, timerEnabled, irqPending];
step(50);
check('Assemble stops the last program\'s timer and clears its request: the new program stops at its HLT', [oldTimer, freshTimer, halt, BX, IP], [[1, 4], [0, 0, 0, 0, 0], true, 0, labels.H1 + 1]);
timerValue = 3; timerReload = 3; timerCount = 7; timerEnabled = 1; irqPending = 4;
resetCpu286(0x100);
check('Import (resetCpu286 with the bytes\' start) does the same', [timerValue, timerReload, timerCount, timerEnabled, irqPending], [0, 0, 0, 0, 0]);
// HLT with the timer on wakes only for a request it can take (kod-2 #5a):
// with no INT 25H vector the program stops there. Before, it went on past
// the HLT, and every later HLT woke at once.
assemble('MOV AL,3\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nSTI\nH1: HLT\nMOV BX,1\nHLT'); step(100);
check('HLT, the timer on, no vector: the program stops at that HLT', [halt, BX, IP], [true, 0, labels.H1 + 1]);
assemble('MOV AL,1\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nMOV CX,60\nW: LOOP W\nSTI\nH2: HLT\nMOV BX,1\nHLT'); step(200);
check('so does a request that came before the HLT, with IF=0, and is still pending there', [halt, BX, IP, irqPending], [true, 0, labels.H2 + 1, 4]);
assemble('MOV AL,3\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nSTI\nHLT\nMOV CX,1\nHLT\nISR: MOV BX,2\nIRET');
mem[0x94] = labels.ISR & 0xFF; mem[0x95] = labels.ISR >> 8; mem[0x96] = 0x80; mem[0x97] = 0;
step(100);
check('with the vector set: it wakes, runs the handler, and goes on after the HLT', [halt, BX, CX], [true, 2, 1]);
// A vector whose low byte is 00H is set too (kod-3 #7, irq-lowbyte): PA28's
// handler is at 0080:0400. A test of that byte alone stopped PA28 at its
// first HLT.
assemble('MOV AL,3\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nSTI\nHLT\nMOV CX,1\nHLT\nORG 0300H\nISR: MOV BX,2\nIRET');
mem[0x94] = 0; mem[0x95] = 3; mem[0x96] = 0x80; mem[0x97] = 0;
step(100);
check('a vector of 0080:0300, whose low byte is 00H: it wakes and runs the handler', [labels.ISR, halt, BX, CX], [0x300, true, 2, 1]);

// The ADC start of conversion edge was dead code, so BSY never went busy.
assemble('MOV AL,0FFH\nOUT UPORT1CTL,AL\nMOV AL,02H\nOUT UPORT1,AL\n' +
         'MOV AL,00H\nOUT UPORT1,AL\nHLT'); step();
check('ADC starts on the WR falling edge', [adcBusy, adcConvCount], [true, 3]);

// Enter queued 0DH from keydown and then 'E' (45H), the first letter of "Enter",
// from keypress. A browser fires keydown and then keypress for Enter and for a letter.
keyQueue = [];
fireDocEvent('keydown', { key: 'Enter' }); fireDocEvent('keypress', { key: 'Enter' });
fireDocEvent('keydown', { key: 'a' });     fireDocEvent('keypress', { key: 'a' });
fireDocEvent('keydown', { key: 'Shift' });
check('Enter queues only 0DH, a letter queues itself', keyQueue, [0x0D, 0x61]);
assemble('MOV AH,GETIN\nINT 28H\nMOV BL,AL\nINT 28H\nMOV BH,AL\nHLT');
keyQueue = [];
fireDocEvent('keydown', { key: 'Enter' }); fireDocEvent('keypress', { key: 'Enter' });
step();
check('GETIN after Enter reads 0DH, then no key', BX, 0xFF0D);
keyQueue = [];
// The queue's rule (core/io/state.js): printable ASCII and Enter only. Safari on a Mac
// can name Shift+F10 "\u0010" (code F10), a control character; DEL is one too. A
// space and a tilde, the first and last printable ASCII ones, are queued.
fireDocEvent('keydown', { key: '\u0010', code: 'F10', shiftKey: true });
fireDocEvent('keypress', { key: '\u0010', code: 'F10', shiftKey: true });
fireDocEvent('keypress', { key: '\u001B' }); fireDocEvent('keypress', { key: '\u007F' });
fireDocEvent('keypress', { key: ' ' }); fireDocEvent('keypress', { key: '~' });
check('a control character or DEL is not queued; a space and ~ are', keyQueue, [0x20, 0x7E]);
// A letter outside ASCII is not turned into another byte: the low byte of ı was 31H
// (the digit 1), of ğ 1FH (a control code), of the Mac's ∑ (Option+W) 11H.
keyQueue = [];
['ı', 'İ', 'ş', 'ğ', 'é', 'œ', '∑', '€'].forEach(k => fireDocEvent('keypress', { key: k }));
check('a letter outside ASCII is not queued', keyQueue, []);
// Ctrl or Cmd with a key: not for the program. Ctrl+Enter is Assemble; it left 0DH for
// the next run. AltGr, which Windows reports as Ctrl with Alt, types its character.
keyQueue = [];
fireDocEvent('keypress', { key: 'a', ctrlKey: true }); fireDocEvent('keypress', { key: 'a', metaKey: true });
fireDocEvent('keydown', { key: 'Enter', ctrlKey: true }); fireDocEvent('keydown', { key: 'Enter', metaKey: true });
fireDocEvent('keydown', { key: 'Enter', altKey: true });
fireDocEvent('keypress', { key: '@', ctrlKey: true, altKey: true });
fireDocEvent('keydown', { key: 'Enter', shiftKey: true }); fireDocEvent('keypress', { key: 'A', shiftKey: true });
check('Ctrl or Cmd with a key queues nothing; AltGr, Shift+Enter and Shift+a do', keyQueue, [0x40, 0x0D, 0x41]);
// A key typed in a text box or while a menu or a dialog is open is theirs.
keyQueue = [];
var __qs = document.querySelector;
document.activeElement = { tagName: 'TEXTAREA' }; fireDocEvent('keypress', { key: 'x' });
document.activeElement = { tagName: 'SELECT', id: 'spd' }; fireDocEvent('keypress', { key: '1' });   // the speed list picks 100 Hz
document.activeElement = { tagName: 'DIV', isContentEditable: true }; fireDocEvent('keypress', { key: 'x' });
document.activeElement = { tagName: 'DIV' };
document.querySelector = function (s) { return /\.ctx-menu/.test(s) ? {} : null; };
fireDocEvent('keypress', { key: 'r' }); fireDocEvent('keydown', { key: 'Enter' });
document.querySelector = __qs;
fireDocEvent('keypress', { key: 'r' });
document.activeElement = null;
check('a key in a text box or the speed list, or with a menu open, is not queued', keyQueue, [0x72]);
keyQueue = [];

// Shift counts, three-operand IMUL and BYTE PTR

// SHL AL,4 assembled as SHL AL,1 (D0 E0): every count other than CL became 1.
// A count other than 1 is now the 80186 form C0/C1, which the board's 80286 runs.
assemble('MOV AL,81H\nSHL AL,4\nHLT'); step();
check('SHL 81H,4 result/CF', [AX & 0xFF, flags().CF], [0x10, 0]);
assemble('MOV AL,0A5H\nROL AL,4\nHLT'); step();
check('ROL 0A5H,4', AX & 0xFF, 0x5A);
assemble('MOV BX,8000H\nSAR BX,15\nHLT'); step();
check('SAR 8000H,15', BX, 0xFFFF);
// The 80286 uses the low 5 bits of the count, so a count of 33 shifts by 1.
assemble('MOV AL,1\nSHL AL,33\nHLT'); step();
check('SHL by 33 is SHL by 1 on the 80286', AX & 0xFF, 2);
// The count byte follows the displacement; the next instruction must still run.
assemble('MOV BX,2000H\nMOV BYTE PTR [BX+2],3\nSHL BYTE PTR [BX+2],2\nMOV AL,0AAH\nHLT'); step();
check('SHL BYTE PTR [BX+2],2 reads the count after the displacement', [peek(0x80, 0x2002), AX & 0xFF], [0x0C, 0xAA]);
assemble('MOV BX,3000H\nMOV BYTE PTR [BX],5\nSHL BYTE PTR [BX],3\nHLT');
execOne(); execOne();
var snapShift = captureSnap();
execOne();
var shifted = peek(0x80, 0x3000);
restoreSnap(snapShift);
check('step back undoes SHL BYTE PTR [BX],3', [shifted, peek(0x80, 0x3000)], [0x28, 0x05]);

// RCR by 1 set OF like RCL does. Intel defines it as the old MSB XOR the old CF,
// the XOR of the top two bits of the result; QEMU's x86 gives the same.
assemble('CLC\nMOV AL,01H\nRCR AL,1\nHLT'); step();
check('RCR 01H,1 with CF=0: result/CF/OF', [AX & 0xFF, flags().CF, flags().OF], [0x00, 1, 0]);
assemble('STC\nMOV AX,8000H\nRCR AX,1\nHLT'); step();
check('RCR 8000H,1 with CF=1: result/CF/OF', [AX, flags().CF, flags().OF], [0xC000, 0, 0]);

// IMUL BX,CX,10 assembled as IMUL BX: the other operands were dropped.
assemble('MOV BX,7\nIMUL BX,-3\nHLT'); step();
check('IMUL BX,-3', [BX, flags().CF, flags().OF], [0xFFEB, 0, 0]);
assemble('MOV CX,300\nIMUL BX,CX,300\nHLT'); step();
check('IMUL BX,CX,300 does not fit in 16 bits', [BX, flags().CF, flags().OF], [0x5F90, 1, 1]);
assemble('MOV SI,2000H\nMOV WORD PTR [SI],0FFFFH\nIMUL AX,WORD PTR [SI],1000\nHLT'); step();
check('IMUL AX,[SI],1000 with [SI]=-1 leaves DX', [AX, DX, flags().CF], [0xFC18, 0, 0]);
check('IMUL BX,CX is an 80386 instruction, an error', assemble('IMUL BX,CX\nHLT').ok, false);

// MUL BYTE PTR [BX] assembled as MUL WORD PTR [BX]: BYTE PTR was dropped.
assemble('MOV BX,2000H\nMOV BYTE PTR [BX],3\nMOV AX,0105H\nMOV DX,7777H\nMUL BYTE PTR [BX]\nHLT'); step();
check('MUL BYTE PTR [BX] multiplies AL only', [AX, DX], [0x000F, 0x7777]);

// A B suffix was read as a hex digit, so 10110B loaded 0BH.
assemble('MOV AL,10110B\nHLT'); step();
check('10110B is binary', AX & 0xFF, 0x16);
// DB ? gave no byte and DUP was read as its count, so the labels after them moved.
assemble('MOV AL,[X]\nHLT\nV DB ?\nT DB 3 DUP(0FFH)\nX DB 5'); step();
check('DB ? and DUP keep the labels after them in place', [labels.X, AX & 0xFF], [0x108, 5]);
// A name that is not defined became a number: MOV AL,DELAY loaded 0DEH.
check('an undefined name is an error', assemble('MOV AL,DELAY\nHLT').ok, false);
check('IN BL,80H is an error, not IN AL,80H', assemble('IN BL,80H\nHLT').ok, false);

// The disc encoder's phase and the ADC's busy state used to survive Assemble,
// so a motor program counted differently depending on what ran before it in the
// page. A program must now run step for step as it does on a freshly opened page.
function runTrace(file, n) {
  var src = require('fs').readFileSync(TEST_ROOT + '/examples/assignments/' + file, 'utf8');
  keyQueue = []; timerValue = 0; timerReload = 0; timerCount = 0; timerEnabled = 0; irqPending = 0;
  assemble(src);
  var t = [];
  for (var i = 0; i < n && !halt; i++) { execOne(); t.push([AX, BX, CX, DX, IP, FLAGS, ioPorts[0x90], ioPorts[0x92], diskPulses].join(',')); }
  return t.join(';');
}
if (!IS_JXA) {
  diskPhase = 0; adcBusy = false; adcConvCount = 0;                 // a fresh page
  var fresh = runTrace('pa29-motor-speed-display.asm', 20000);
  runTrace('pa16-count-motor-disc.asm', 7777);
  runTrace('pa19-pot-controls-motor.asm', 3001);
  diskPhase = 7.68; adcBusy = true; adcConvCount = 2;                // what a program can leave behind
  check('pa29 after pa16 and pa19 runs as on a fresh page', runTrace('pa29-motor-speed-display.asm', 20000) === fresh, true);
  diskPhase = 0; adcBusy = false; adcConvCount = 0;
  var fresh17 = runTrace('pa17-ultrasonic-proximity.asm', 3000);
  diskPhase = 0; adcBusy = true; adcConvCount = 2;                   // an ADC conversion left unfinished
  check('pa17 after an unfinished ADC conversion runs as on a fresh page', runTrace('pa17-ultrasonic-proximity.asm', 3000) === fresh17, true);
}

// POPF and IRET kept every bit of the word they popped. The board's 80286 in
// real mode keeps bits 12-15 (IOPL, NT and a reserved bit), 5 and 3 at 0 and
// bit 1 at 1. The popped word sets IF, so nothing may be left pending from the
// checks above (under JavaScriptCore the block above does not run).
keyQueue = []; timerValue = 0; timerReload = 0; timerCount = 0; timerEnabled = 0; irqPending = 0;
assemble('MOV AX,0FFFFH\nPUSH AX\nPOPF\nHLT'); step();
check('POPF FFFFH gives 0FD7H', FLAGS, 0x0FD7);
assemble('MOV AX,0F02AH\nPUSH AX\nPOPF\nPUSHF\nPOP BX\nHLT'); step();
check('POPF F02AH, then PUSHF gives 0002H', BX, 0x0002);
assemble('MOV AX,0FFFFH\nPUSH AX\nPUSH CS\nMOV AX,OFFSET BACK\nPUSH AX\nIRET\nBACK: HLT'); step();
check('IRET FFFFH gives 0FD7H and returns', [FLAGS, IP, SP], [0x0FD7, labels.BACK + 1, 0xFFF0]);   // past the HLT at BACK

// The expression reader (core/assembler/expr.js) reads numbers, the names a
// program defines and the assembler's operators, and runs nothing. The 2026-11-14 release ran an
// expression as JavaScript, so a shared .asm file could call a function of the
// page on Assemble, read the page into its bytes, or keep the tab busy with
// BigInt arithmetic. PWN stands in for a page function, PAGE_STATE and
// PAGE_TABS for what the page holds. Like the page's names they are properties
// of the global object; node runs this file as a module, where a top-level var
// is not one.
var GLOBAL_OBJECT = (function () { return this; })();
GLOBAL_OBJECT.PWN_CALLS = 0;
GLOBAL_OBJECT.PWN = function () { GLOBAL_OBJECT.PWN_CALLS++; return 4; };
GLOBAL_OBJECT.PAGE_STATE = 1234;
GLOBAL_OBJECT.PAGE_TABS = ['a', 'b', 'c'];
function exprResult(e) {
  try { return evalExpr(e, { X: 5 }, {}, 0x100); } catch (x) { return x.asm ? 'error' : 'exception: ' + x; }
}
['X EQU (PWN(), 4)', 'X EQU (PWN)(1)', 'X EQU [PWN][0](1)', 'X EQU PWN/**/(1)', 'X EQU PWN?.()',
 'X EQU new PWN', 'MOV AX, PWN()', 'DB 1, PWN(), 2', 'DW [PWN][0](1)', 'MOV AX, 1/* c */+PWN(2)'].forEach(function (line) {
  var before = GLOBAL_OBJECT.PWN_CALLS, r = assemble('ORG 100H\n' + line + '\nHLT');
  check('no call in ' + line, [GLOBAL_OBJECT.PWN_CALLS - before, r.ok], [0, false]);
});
assemble('X EQU PAGE_STATE = 9\nY EQU PAGE_STATE += 1\nHLT');
check('an expression assigns nothing', GLOBAL_OBJECT.PAGE_STATE, 1234);
check('a name of the page or of JavaScript is an error',
  ['PAGE_STATE', "PAGE_TABS['length']", "[/'/, PAGE_STATE, /'/][1]", 'Infinity', 'true+1', 'constructor'].map(exprResult),
  ['error', 'error', 'error', 'error', 'error', 'error']);
check('a BigInt is an error', ['10n', '10n*3n', '(1n<<500000000n)*(1n<<500000000n)'].map(exprResult),
  ['error', 'error', 'error']);
check('numbers keep their values',
  ['0x1F', '1e3', '0FFH', '1Fh', '1010B', "'a' ^ 20H", 'X*2+1', '(X+1)/2', '$+2'].map(exprResult),
  [31, 1000, 255, 31, 10, 0x41, 11, 3, 0x102]);
// In the 2026-11-14 release, X EQU ++Math set Math to NaN, and every later expression lost its
// value until the page was reloaded.
var mathBefore = Math;
assemble('X EQU ++Math\nHLT');
check('X EQU ++Math leaves Math and later lines alone', [Math === mathBefore, exprResult('$+1')], [true, 0x101]);
// A chain that starts from a quote or a bracket needs no name: in the 2026-11-14 release,
// ''['constructor']['constructor'] was Function. These lines must be errors,
// call nothing and add no property to Object or Array.
function protoKeys() {
  return Object.getOwnPropertyNames(Object.prototype).concat(Object.getOwnPropertyNames(Array.prototype)).sort();
}
var keysBefore = protoKeys();
["X EQU ''['constructor']['constructor']('PWN()')()",
 "MOV AX, [] ['constructor'] ['constructor'] ('PWN()') ()",
 "X EQU []['constructor']['constructor']`PWN()```",
 "X EQU [`'`, PWN``, '`'][2] == '`'",
 "X EQU ('a' (1))"].forEach(function (line) {
  var before = GLOBAL_OBJECT.PWN_CALLS, r = assemble('ORG 100H\n' + line + '\nHLT');
  check('no call in ' + line, [GLOBAL_OBJECT.PWN_CALLS - before, r.ok], [0, false]);
});
var writes = assemble("X EQU []['constructor']['prototype']['pw'] = 1\n" +
  "Y EQU ++[]['constructor']['prototype']['pi']\nZ EQU []['constructor']['prototype']['pd']--\n" +
  "V EQU ([]['__proto__']['__proto__']['polluted'] = 7)\nW EQU ++[]['__proto__']['__proto__']['counter']\nHLT");
var keysAfter = protoKeys();
['pw', 'pi', 'pd'].forEach(function (k) { delete Array.prototype[k]; });
['polluted', 'counter'].forEach(function (k) { delete Object.prototype[k]; });
check('an expression adds no property to Object or Array', [keysAfter, writes.ok], [keysBefore, false]);

// LOCK runs as nothing: the state after the instruction and its clocks are
// those without it (before: "Unknown opcode F0", and the program stopped).
function afterLine(l) {
  assemble('ORG 100H\nMOV BX,300H\nMOV WORD PTR [BX],0FFFFH\nMOV SI,300H\nMOV DI,310H\nMOV CX,3\nCLD\n' + l + '\nHLT'); step(7);
  return [AX, BX, CX, SI, DI, FLAGS, rw(pa(DS, 0x300)), rw(pa(DS, 0x310)), clk286, halt, curInstr];
}
var LOCKED = ['XCHG AL,[BX]', 'INC BYTE PTR [BX]', 'ADD ES:[BX],BX', 'NOT WORD PTR [300H]', 'REP MOVSB', 'INC BX'];
check('LOCK before an instruction changes nothing it does', LOCKED.map(function (l) { return afterLine('LOCK ' + l); }), LOCKED.map(afterLine));
assemble('MOV AX,1234H\nMOV WORD PTR [300H],5678H\nXCHG AH,[300H]\nXCHG [300H],AX\nHLT'); step(20);
// A table of procedures, the way a program picks one by number.
assemble('MOV BX,2\nCALL TABLE[BX]\nMOV SI,OFFSET TABLE\nCALL [SI]\nMOV DX,OFFSET LAST\nJMP DX\nHLT\nP0: ADD AL,1\nRET\nP1: MOV AL,40H\nRET\nLAST: JMP SHORT DONE\nHLT\nDONE: MOV AH,7\nHLT\nTABLE DW P0,P1');
var spWas = SP; step(30);
check('CALL TABLE[BX], CALL [SI] and JMP DX go to the address held there and come back', [AX, SP === spWas, IP === labels.DONE + 3], [0x0741, true, true]);
var testFlags = ['TEST AL,[300H]', 'TEST [300H],AL', 'AND AL,[300H]'].map(function (l) { assemble('MOV AL,81H\nMOV BYTE PTR [300H],0F0H\nSTC\n' + l + '\nHLT'); step(20); return [FLAGS, rb(pa(DS, 0x300))]; });
check('TEST with memory, either way round, sets the flags AND sets and writes nothing', [testFlags[0], testFlags[1], AX & 0xFF], [testFlags[2], testFlags[2], 0x80]);
assemble('MOV AX,1234H\nMOV WORD PTR [300H],5678H\nXCHG AH,[300H]\nXCHG [300H],AX\nHLT'); step(20);
check('XCHG with memory swaps a byte, then a word', [AX, rw(pa(DS, 0x300))], [0x5612, 0x7834]);
// Four segments with a byte of their own at 300H: each override, with LOCK or
// REPNE before it too, reads its own, and LOCK alone reads DS.
function readBy(prefix) {
  assemble('HLT'); DS = 0x1000; ES = 0x2000; SS = 0x3000; BX = 0x300;
  [[ES, 0xE5], [CS, 0xC5], [SS, 0x55], [DS, 0xD5]].forEach(function (x) { mem[pa(x[0], 0x300)] = x[1]; });
  prefix.concat(0x8A, 0x07).forEach(function (b, i) { mem[pa(CS, 0x100 + i)] = b; });   // MOV AL,[BX]
  execOne();
  return AX & 0xFF;
}
check('ES, CS, SS, DS overrides and LOCK: the segment read', [[0x26], [0x2E], [0x36], [0x3E], [0xF0], [0xF0, 0x26], [0x2E, 0xF0], [0xF2, 0x36], []].map(readBy),
  [0xE5, 0xC5, 0x55, 0xD5, 0xD5, 0xE5, 0xC5, 0x55, 0xD5]);

report('engine');
