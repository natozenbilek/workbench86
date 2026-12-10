// 80286 clock counting (core/cpu/timing.js).
//
// 1. instrLen286 must give the length the assembler gave to every instruction
//    of every example program. The clock count needs it for m (the bytes of the
//    next instruction) and to tell a taken branch from a fall through.
// 2. Small programs whose clock counts were added up by hand from the real
//    address mode column of the 80C286 datasheet (Renesas FN2947, pages 51-62).
// 3. Back and Fwd carry the counters, and Assemble resets them.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// --- 1. instruction lengths against the assembler -------------------------
var manifest = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json') || '[]');
var lenChecked = 0, lenBad = [];
for (var i = 0; i < manifest.length; i++) {
  var src = readFile(TEST_ROOT + '/examples/' + manifest[i].file);
  if (src === null || !assemble(src).ok) continue;
  for (var j = 0; j < asmLines.length; j++) {
    var al = asmLines[j];
    if (!al.bytes || !al.bytes.length) continue;
    lenChecked++;
    var got = instrLen286(0x80, al.addr);
    if (got !== al.bytes.length) lenBad.push(manifest[i].file + ':' + al.ln + ' ' + got + '/' + al.bytes.length);
  }
}
check('instruction lengths checked', lenChecked >= 1400, true);
check('instruction lengths match the assembler', lenBad.slice(0, 5).join(', '), '');

// --- 2. clock counts -------------------------------------------------------
// Steps the program and returns the clocks of each instruction in order.
function clockTrace(src, cap) {
  var r = assemble(src);
  if (!r.ok) return 'does not assemble: ' + r.log;
  var out = [], n = 0;
  while (!halt && n < (cap || 200)) { var c0 = clk286; execOne(); out.push(clk286 - c0); n++; }
  return out.join(' ');
}

check('data transfer, ALU, MUL, shifts, stack, ports', clockTrace([
  'ORG 100H',
  'MOV AX,1234H',       // B8: 2
  'MOV BX,0200H',       // 2
  'ADD AX,BX',          // reg,reg: 2
  'MOV [BX],AX',        // mem,reg: 3
  'ADD AX,[BX]',        // reg,mem: 7
  'MOV SI,2',           // 2
  'ADD AX,[BX+SI+2]',   // base + index + disp: 7 + 1
  'CMP AX,[BX]',        // CMP reg,mem: 6
  'CMP [BX],AX',        // CMP mem,reg: 7
  'MUL BX',             // word register: 21
  'MOV CL,3',           // 2
  'SHL AL,CL',          // 5 + n, n = 3
  'SHL AL,4',           // C0 form: 5 + n, n = 4
  'SHL AL,1',           // 2
  'PUSH AX',            // 3
  'POP AX',             // 5
  'OUT 90H,AL',         // 3
  'IN AL,90H',          // 5
  'HLT'                 // 2
].join('\n')), '2 2 2 3 7 2 8 6 7 21 2 8 9 2 3 5 3 5 2');

check('LOOP, JMP and conditional jumps (m = bytes of the target)', clockTrace([
  'ORG 100H',
  'MOV CX,3',           // 2
  'L1: LOOP L1',        // taken twice: 8 + m (m = 2, the LOOP itself), then 4
  'JMP L2',             // 7 + m, m = 1 (NOP)
  'NOP',
  'L2: NOP',            // XCHG AX,AX: 3
  'CMP AX,AX',          // 2
  'JNZ L2',             // not taken: 3
  'JZ L4',              // taken: 7 + m, m = 1 (HLT)
  'NOP',
  'L4: HLT'             // 2
].join('\n')), '2 10 10 4 8 3 2 3 8 2');

var waits = clockTrace([
  'ORG 100H',
  'CLD',                // 2
  'MOV CX,5',           // 2
  'MOV SI,0200H',       // 2
  'MOV DI,0300H',       // 2
  'REP MOVSB',          // 5 + 4n, n = 5
  'CALL SUB1',          // 7 + m, m = 1 (RET)
  'MOV AH,0FH',         // 2
  'INT 28H',            // WT1MS: INT 23 + m and IRET 17 + m, m = 3 (MOV BX,5); waits 1 ms
  'MOV BX,5',           // 2
  'MOV AH,10H',         // 2
  'INT 28H',            // WTNMS: 23 + 1 + 17 + 1 (next is HLT); waits 5 ms
  'HLT',                // 2
  'SUB1: RET'           // 11 + m, m = 2 (MOV AH,0FH)
].join('\n'));
check('REP MOVSB, CALL, RET and INT 28H', waits, '2 2 2 2 25 8 13 2 46 2 2 42 2');
check('WT1MS and WTNMS add the time they wait', waitMs286, 6);
check('total clocks of that program', clk286, 150);

check('MUL, DIV and REP STOSB', clockTrace([
  'ORG 100H',
  'MOV AL,7',           // 2
  'MOV BL,3',           // 2
  'MUL BL',             // byte register: 13
  'DIV BL',             // byte register: 14
  'MOV CX,4',           // 2
  'MOV DI,0300H',       // 2
  'REP STOSB',          // 4 + 3n, n = 4
  'MOV CX,0',           // 2
  'REP STOSB',          // n = 0: 4
  'HLT'
].join('\n')), '2 2 13 14 2 2 16 2 4 2');

// A transfer whose target is the next instruction is still a taken transfer.
check('JMP, Jcc, LOOP and CALL to the very next instruction', clockTrace([
  'ORG 100H',
  'JMP L1',             // EB 00: 7 + m, m = 1
  'L1: NOP',            // 3
  'CMP AX,AX',          // 2, ZF = 1
  'JZ L2',              // taken: 7 + 1
  'L2: NOP',            // 3
  'MOV CX,2',           // 2
  'LOOP L3',            // CX 2 -> 1, taken: 8 + 1
  'L3: NOP',            // 3
  'CALL L4',            // 7 + 1
  'L4: NOP',            // 3
  'JNZ L5',             // not taken (ZF still 1): 3
  'L5: HLT'             // 2
].join('\n')), '8 3 2 8 3 2 9 3 8 3 3 2');

// A hardware interrupt is counted like INT n: 23 + m, then the handler runs.
assemble(['ORG 100H', 'STI', 'NOP', 'HLT', 'ORG 200H', 'NOP', 'IRET'].join('\n'));
wb(0x25 * 4, 0x00); wb(0x25 * 4 + 1, 0x02); wb(0x25 * 4 + 2, 0x80); wb(0x25 * 4 + 3, 0x00);
execOne();                                   // STI: 2
irqPending = IRQ_IR2;
var c0 = clk286; execOne();                  // IR2 taken (23 + 1) and the handler's NOP (3)
check('hardware interrupt entry and first handler instruction', clk286 - c0, 27);
c0 = clk286; execOne();                      // IRET: 17 + m, m = 1 (the NOP after STI)
check('IRET back to the program', clk286 - c0, 18);


// An unknown opcode stops the program and takes no time; an interrupt whose
// vector points back at the interrupted instruction is still counted.
assemble(['ORG 100H', 'NOP', 'DB 0F1H', 'HLT'].join('\n'));
execOne(); var c1 = clk286; execOne();
check('an opcode the simulator does not run adds no clocks', clk286 - c1, 0);
assemble(['ORG 100H', 'STI', 'NOP', 'HLT'].join('\n'));
wb(0x25 * 4, 0x01); wb(0x25 * 4 + 1, 0x01); wb(0x25 * 4 + 2, 0x80); wb(0x25 * 4 + 3, 0x00);
execOne();                                   // STI; IP is now 0101H, the NOP
irqPending = IRQ_IR2;
c1 = clk286; execOne();                      // IR2 to 0080:0101 (the NOP itself), then the NOP
check('interrupt to the interrupted instruction', clk286 - c1, 27);

// --- 3. snapshots and reset --------------------------------------------------
assemble(['ORG 100H', 'MOV AX,1', 'MUL AX', 'MOV AH,0FH', 'INT 28H', 'HLT'].join('\n'));
execOne(); execOne();
var before = clk286;
var snap = captureSnap();
execOne(); execOne();                        // MOV AH, INT 28H (WT1MS)
var after = [clk286, waitMs286];
restoreSnap(snap);
check('Back restores the clock count and the wait time', [clk286, waitMs286].join(' '), before + ' 0');
check('the steps after the snapshot did count', after[0] > before && after[1] === 1, true);
assemble('ORG 100H\nHLT');
check('Assemble resets the counters', [clk286, waitMs286].join(' '), '0 0');

report('timing');
