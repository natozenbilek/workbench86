// Assembler line forms.
//
// Each row is one source line and the bytes it must assemble to, or null when
// it must be an error. The bytes were taken from NASM 3.02 (bits 16, cpu 286)
// assembling the same instruction, so this suite is a differential check
// against an independent assembler. Where NASM picks a different encoding of
// the same instruction (05 FE FF and 83 C0 FE are both ADD AX,-2), the row
// keeps the bytes workbench86 has always produced, marked 'same as NASM's'.
// Rows marked 'kept as before' differ from NASM on purpose: they keep what
// workbench86 read before (0100 and 1B are hex, 16-bit values wrap, division
// is JavaScript's), so a program that assembled before gives the same bytes.
// Every line is assembled at 0100H, followed by these definitions.

var LINE_TAIL = '\nHLT\nORG 120H\nL1: NOP\nORG 1000H\nVAR DB 0\nWVAR DW 0\n' +
  "MSG DB 'AB'\nTABLE DB 1,2,3\nPORTX EQU 80H\nCOUNT EQU 10\n";

function lineBytes(line) {
  var r = assemble('ORG 100H\n' + line + LINE_TAIL);
  if (!r.ok) return null;
  var it = asmOutput.filter(function (x) { return x.ln === 2; })[0];
  var b = it.bytes ? it.bytes.slice() : [];
  if (it.words) { b = []; it.words.forEach(function (w) { b.push(w & 0xFF, (w >> 8) & 0xFF); }); }
  return b.map(function (x) { return (x & 0xFF).toString(16).padStart(2, '0'); }).join(' ');
}

var LINES = [
  // Shift and rotate counts
  ['SHL AL,1', 'd0 e0'],
  ['SHL AL,4', 'c0 e0 04'],
  ['SHR BX,3', 'c1 eb 03'],
  ['ROL AL,2', 'c0 c0 02'],
  ['SAR DX,15', 'c1 fa 0f'],
  ['RCL CL,1', 'd0 d1'],
  ['SHL AL,CL', 'd2 e0'],
  ['SHL AL,BL', null],
  ['SHL AX,DX', null],
  ['SHL AL', 'd0 e0'],
  ['SHL BYTE PTR [BX],1', 'd0 27'],
  ['SHL BYTE PTR [BX],3', 'c0 27 03'],
  ['SHR WORD PTR [SI],CL', 'd3 2c'],
  ['ROR BYTE PTR [SI],CL', 'd2 0c'],
  ['SHL [BX],1', 'd1 27'],
  ['SHL AL,COUNT', 'c0 e0 0a'],
  ['SHL AL,0', 'c0 e0 00'],
  ['SHL AL,1+1', 'c0 e0 02'],
  ['ROL WORD PTR [BX+SI+2],4', 'c1 40 02 04'],
  ['SHL AL,256', null],
  ['SHL AL,-1', null],

  // IMUL
  ['IMUL BL', 'f6 eb'],
  ['IMUL BX', 'f7 eb'],
  ['IMUL BYTE PTR [SI]', 'f6 2c'],
  ['IMUL BX,CX', null],
  ['IMUL BX,10', '6b db 0a'],
  ['IMUL BX,CX,10', '6b d9 0a'],
  ['IMUL BX,[SI],300', '69 1c 2c 01'],
  ['IMUL AX,WORD PTR [BX+2],-5', '6b 47 02 fb'],
  ['IMUL AL,5', null],
  ['IMUL BX,200', '69 db c8 00'],
  ['IMUL BX,BYTE PTR [SI],3', null],
  ['IMUL AL,BL,3', null],
  ['IMUL BX,[SI]', null],
  ['IMUL BX,ES:[DI+4],-1000', '26 69 5d 04 18 fc'],

  // Operand count
  ['ADD AX,BX,CX', null],
  ['INC AX,BX', null],
  ['MOV AL,1,2', null],
  ['PUSH AX,BX', null],
  ['NOT AL,BL', null],
  ['MUL BL,CL', null],
  ['INT 21H,1', null],
  ['JMP L1,2', null],
  ['LOOP L1,CX', null],
  ['MOV AL', null],
  ['ADD AX', null],
  ['CMP AL,\',\'', '3c 2c'],
  ['MOV AL,\';\'', 'b0 3b'],
  ['XCHG AL,AH,BL', null],
  ['LEA SI,[BX],2', null],

  // DB and DW
  ['DB 4 DUP(0)', '00 00 00 00'],
  ['DB 3 DUP(1,2)', '01 02 01 02 01 02'],
  ['DW 2 DUP(1234H)', '34 12 34 12'],
  ['DB 2 DUP(3 DUP(7))', '07 07 07 07 07 07'],
  ['DB 5 DUP(?)', '00 00 00 00 00'],
  ['DB ?', '00'],
  ['DW ?', '00 00'],
  ['DB 1,?,3', '01 00 03'],
  ['DB \'A;B\'', '41 3b 42'],
  ['DB \'AB\',0', '41 42 00'],
  ['DB "it\'s"', '69 74 27 73'],
  ['DB 300', null],
  ['DB -1', 'ff'],
  ['DB 255', 'ff'],
  ['DW -1', 'ff ff'],
  ['DW 70000', '70 11'],  // kept as before: 16-bit values wrap (NASM: error)
  ['DB FOO', null],
  ['DW BAD', 'ad 0b'],  // kept as before: an unknown name of hex digits is hex (NASM: error)
  ['DB 10110B', '16'],
  ['DB 0FH AND 3', '03'],
  ['DW \'AB\'', '42 41'],
  ['DB \'it\'\'s\'', '69 74 27 73'],
  ['DB 1,,2', null],
  ['DB 1,2,', '01 02'],  // kept as before: a comma at the end is ignored (NASM: error)
  ['ORG FOO', null],
  ['DW $', '00 01'],

  // Numbers
  ['MOV AL,10110B', 'b0 16'],
  ['MOV AL,11111111B', 'b0 ff'],
  ['MOV AL,1B', 'b0 1b'],  // kept as before: 1B is hex (NASM: binary 1)
  ['MOV AL,0B', 'b0 0b'],  // kept as before: 0B is hex (NASM: binary 0)
  ['MOV AL,101b', null],  // 101B is hex 101BH as before, too big for a byte (NASM: binary 5)
  ['MOV AX,1010101010101010B', 'b8 aa aa'],
  ['MOV CX,0100', 'b9 00 01'],  // kept as before: a leading 0 means hex (NASM: decimal 100)
  ['MOV AL,017', 'b0 17'],  // kept as before: a leading 0 means hex (NASM: decimal 17)
  ['MOV AL,08', 'b0 08'],
  ['MOV AL,3FH', 'b0 3f'],
  ['MOV AL,0FFH', 'b0 ff'],
  ['MOV AL,FFH', 'b0 ff'],
  ['MOV AL,3F', 'b0 3f'],
  ['MOV AL,0x1F', 'b0 1f'],
  ['MOV AL,FF', 'b0 ff'],  // kept as before: hex without the H (NASM: error)
  ['MOV AL,0FFFFH', 'b0 ff'],  // kept as before: FFFFH is -1 (NASM: warning)
  ['MOV AL,-200', 'b0 38'],  // kept as before (NASM: warning, same byte)
  ['MOV AX,1E3', 'b8 e8 03'],  // kept as before: 1000 (NASM: hex 1E3)
  ['MOV AL,17O', 'b0 0f'],
  ['MOV AL,17Q', 'b0 0f'],
  ['MOV AL,12D', null],
  ['MOV AL,\'A\'', 'b0 41'],
  ['MOV AL,\'A\'+1', 'b0 42'],
  ['MOV AL,-1', 'b0 ff'],
  ['MOV AL,255', 'b0 ff'],
  ['MOV AL,300', null],
  ['MOV AL,-129', 'b0 7f'],
  ['MOV AX,-1', 'b8 ff ff'],
  ['MOV AX,70000', 'b8 70 11'],  // kept as before: 16-bit values wrap (NASM: warning)
  ['ADD AL,200', '04 c8'],
  ['ADD AL,256', null],
  ['ADD AX,-2', '05 fe ff'],  // same as NASM's 83 c0 fe
  ['ADD BX,5', '83 c3 05'],
  ['CMP BYTE PTR [SI],300', null],
  ['MOV AL,\'AB\'', null],
  ['MOV AX,\'AB\'', 'b8 42 41'],
  ['MOV AL,\'\'\'\'', 'b0 27'],
  ['MOV AL,1.5', null],
  ['MOV AL,08', 'b0 08'],
  ['MOV AL,00', 'b0 00'],
  ['MOV AX,1E5', 'b8 a0 86'],  // kept as before: 1E5 is 100000, wrapped (NASM: hex 1E5)
  ['MOV AL,0D', 'b0 0d'],
  ['MOV AL,10110B+1', 'b0 17'],
  ['ADD BX,-1', '81 c3 ff ff'],  // same as NASM's 83 c3 ff
  ['CMP AL,-128', '3c 80'],

  // Expressions
  ['MOV AL,0FH AND 3', 'b0 03'],
  ['MOV AL,0F0H OR 0FH', 'b0 ff'],
  ['MOV AL,1 SHL 3', 'b0 08'],
  ['MOV AL,80H SHR 4', 'b0 08'],
  ['MOV AL,10 MOD 3', 'b0 01'],
  ['MOV AL,NOT 0F0H', 'b0 0f'],
  ['MOV AL,5 XOR 3', 'b0 06'],
  ['MOV AL,1 SHL 2 + 1', 'b0 05'],
  ['MOV AL,2 + 3 * 4', 'b0 0e'],
  ['MOV AL,(2 + 3) * 4', 'b0 14'],
  ['MOV AL,7/2*2', 'b0 07'],  // kept as before: JavaScript division (NASM: 6)
  ['MOV AX,-7/2', 'b8 fc ff'],  // kept as before: JavaScript division, rounded down (NASM: -3)
  ['MOV AL,0FH & 3', 'b0 03'],
  ['MOV AL,1 << 3', 'b0 08'],
  ['MOV AL,2**3', 'b0 08'],  // kept as before: JavaScript's ** (NASM: error)
  ['MOV AL,16>>>2', 'b0 04'],  // kept as before: JavaScript's >>> (NASM: error)
  ['MOV AL,COUNT*2', 'b0 14'],
  ['MOV SI,OFFSET TABLE+1', 'be 06 10'],
  ['MOV AX,TABLE+2', 'b8 07 10'],
  ['MOV AL,HIGH 1234H', 'b0 12'],
  ['MOV AL,LOW 1234H', 'b0 34'],
  ['AND AL,NOT 80H', '24 7f'],
  ['MOV AL,~0F0H', 'b0 0f'],
  ['MOV AX,NOT 0', 'b8 ff ff'],
  ['MOV AL,101B SHL 1', null],  // 101B is hex, too big for a byte
  ['MOV AL,$', null],
  ['MOV AX,$', 'b8 00 01'],
  ['MOV AL,COUNT MOD 4 + 1', 'b0 03'],
  ['MOV AL,(1 SHL 4) OR 2', 'b0 12'],
  ['MOV AL,HIGH(1234H) + 1', 'b0 13'],
  ['MOV AL,10/0', null],
  ['MOV AL,AND 3', null],
  ['MOV AL,3 AND', null],
  ['MOV AL,(3', null],
  ['MOV AL,3)', null],

  // BYTE PTR and WORD PTR
  ['MUL BYTE PTR [BX]', 'f6 27'],
  ['MUL WORD PTR [BX]', 'f7 27'],
  ['DIV BYTE PTR [SI]', 'f6 34'],
  ['IDIV BYTE PTR [DI+2]', 'f6 7d 02'],
  ['NEG BYTE PTR [BX]', 'f6 1f'],
  ['NOT BYTE PTR [BX+SI]', 'f6 10'],
  ['MUL [BX]', 'f7 27'],
  ['INC [BX]', 'ff 07'],
  ['INC BYTE PTR [BX]', 'fe 07'],
  ['DEC BYTE PTR [VAR]', 'fe 0e 00 10'],
  ['MOV [BX],5', 'c7 07 05 00'],
  ['MOV BYTE PTR [BX],5', 'c6 07 05'],
  ['CMP BYTE PTR [SI],0', '80 3c 00'],
  ['ADD WORD PTR [DI],1', '83 05 01'],
  ['TEST BYTE PTR [BX],80H', 'f6 07 80'],
  ['MUL 5', null],
  ['NOT 5', null],
  ['INC 5', null],
  ['NEG 5', null],
  ['SHL 5,1', null],

  // IN and OUT
  ['IN AL,80H', 'e4 80'],
  ['IN AX,80H', 'e5 80'],
  ['IN AL,DX', 'ec'],
  ['IN AX,DX', 'ed'],
  ['OUT 80H,AL', 'e6 80'],
  ['OUT DX,AX', 'ef'],
  ['OUT PORTX,AL', 'e6 80'],
  ['IN BL,80H', null],
  ['OUT 80H,BL', null],
  ['IN BL,DX', null],
  ['OUT DX,BL', null],
  ['IN AL,300', null],
  ['OUT 100H,AL', null],
  ['OUT PORTZ,AL', null],
  ['IN AL,CX', null],
  ['IN AL,0FFH', 'e4 ff'],
  ['OUT 0FFH,AL', 'e6 ff'],

  // Names that are not defined
  ['MOV AL,FOO', null],
  ['MOV AL,DELAY', null],
  ['MOV CX,COUNTT', null],
  ['MOV AL,[DONE1]', null],
  ['MOV AL,[BX+FOO]', null],
  ['MOV AX,OFFSET NOPE', null],
  ['INT NOPE', null],
  ['ADD AL,BADC', null],
  ['MOV BYTE PTR [BX],ACE', null],

  // Memory operands
  ['MOV AL,[BX][SI]', '8a 00'],
  ['MOV AL,[BX][SI+2]', '8a 40 02'],
  ['MOV AL,[BP][DI]', '8a 03'],
  ['MOV AL,TABLE[BX]', '8a 87 05 10'],
  ['MOV AL,TABLE[BX][SI]', '8a 80 05 10'],
  ['MOV AL,[BX+SI+TABLE]', '8a 80 05 10'],
  ['MOV AL,[BX+BP]', null],
  ['MOV AL,[SI+DI]', null],
  ['MOV AL,[BX+(4-2)]', '8a 47 02'],
  ['MOV AL,[BX+2*3]', '8a 47 06'],
  ['MOV AL,[-40000|MSG]', 'a0 c3 73'],  // kept as before: (-40000)|MSG
  ['MOV AL,[BX--5]', '8a 87 fb ff'],  // kept as before: of two signs the last counts (NASM: [BX+5])
  ['MOV AL,[BX-1]', '8a 87 ff ff'],  // same as NASM's 8a 47 ff
  ['MOV AL,[BP]', '8a 46 00'],
  ['MOV AL,[1234H]', 'a0 34 12'],
  ['MOV AX,[VAR]', 'a1 00 10'],
  ['MOV AL,ES:[BX]', '26 8a 07'],
  ['MOV AL,[ES:BX]', '26 8a 07'],
  ['MOV AL,CS:TABLE[SI]', '2e 8a 84 05 10'],
  ['MOV AL,ES:BYTE PTR [BX]', '26 8a 07'],
  ['SHL ES:BYTE PTR [BX],2', '26 c0 27 02'],
  ['MOV AL,[AX]', null],
  ['MOV AL,[BX*2]', null],
  ['LEA SI,[TABLE]', '8d 36 05 10'],
  ['LEA SI,[BX+SI+3]', '8d 70 03'],
  ['BYTE PTR BX', null],
  ['MOV AL,BYTE PTR BX', null],
  ['MOV AL,ES:BX', null],
  ['MOV AL,[BX]+2', '8a 47 02'],
  ['MOV AL,TABLE[SI]+1', '8a 84 06 10'],
  ['MOV AL,[-BX]', null],
  ['MOV AL,[BX-SI]', null],
  ['MOV AL,[BX+SP]', null],
  ['MOV AL,[BX][BX]', null],
  ['MOV AL,[]', null],
  ['MOV AL,[BX', null],

  // Operand types and sizes
  ['MOV AL,BX', null],
  ['MOV AX,BL', null],
  ['ADD AL,BX', null],
  ['MOV DS,5', null],
  ['MOV ES,DS', null],
  ['MOV CS,AX', null],
  ['MOV DS,AX', '8e d8'],
  ['MOV AX,CS', '8c c8'],
  ['MOV [BX],DS', '8c 1f'],
  ['MOV AL,[BX]', '8a 07'],
  ['MOV [SI],AX', '89 04'],
  ['XCHG AL,AH', '86 c4'],
  ['XCHG AX,BX', '93'],
  ['XCHG BX,AX', '93'], ['XCHG AX,AX', '90'], ['XCHG CX,DX', '87 ca'],
  ['XCHG AX,BL', null],
  ['XCHG AL,[BX]', '86 07'], ['XCHG [BX],AL', '86 07'], ['XCHG DX,[SI+5]', '87 54 05'],
  ['XCHG AX,[200H]', '87 06 00 02'], ['XCHG ES:[DI],CH', '26 86 2d'], ['XCHG BYTE PTR [BP+2],BL', '86 5e 02'],
  ['XCHG AL,WORD PTR [BX]', null], ['XCHG [BX],[SI]', null], ['XCHG AL,5', null], ['XCHG AX,DS', null],
  ['TEST AL,BL', '84 d8'],
  ['TEST AL,0FH', 'a8 0f'],
  ['TEST AL,[BX]', '84 07'], ['TEST [BX],AL', '84 07'], ['TEST DX,[SI+5]', '85 54 05'], ['TEST ES:[DI],CH', '26 84 2d'], ['TEST BX,CX', '85 cb'],
  ['TEST AX,BYTE PTR [BX]', null], ['TEST [BX],[SI]', null], ['TEST AX,DS', null], ['TEST DS,[BX]', null],
  ['CMP AL,[SI]', '3a 04'],
  ['ADC AX,BX', '13 c3'],  // same as NASM's 11 d8
  ['SBB AL,1', '1c 01'],
  ['AND AL,0DFH', '24 df'],
  ['OR AX,8000H', '0d 00 80'],
  ['XOR AX,AX', '33 c0'],  // same as NASM's 31 c0
  ['ADD [BX],AL', '00 07'],
  ['SUB AX,[BX+SI+4]', '2b 40 04'],
  ['MOV [BX],[SI]', null],
  ['ADD 5,AL', null],
  ['ADD 5,6', null],
  ['ADD VAR,1', null],
  ['CMP VAR,0', null],
  ['TEST 5,6', null],
  ['TEST DS,1', null],
  ['ADD DS,1', null],
  ['MOV WORD PTR [BX],AL', null],
  ['MOV AL,WORD PTR [BX]', null],
  ['ADD BYTE PTR [BX],AX', null],
  ['TEST AL,BX', null],
  ['MOV DS,BYTE PTR [BX]', null],

  // Jumps, calls and INT
  ['JMP L1', 'eb 1e'],  // same as NASM's e9 1d 00
  ['JZ L1', '74 1e'],  // same as NASM's 75 03 e9 1b 00
  ['LOOP L1', 'e2 1e'],
  ['CALL L1', 'e8 1d 00'],
  ['JMP BX', 'ff e3'], ['CALL SI', 'ff d6'], ['JMP [BX]', 'ff 27'], ['CALL [BX]', 'ff 17'], ['CALL WORD PTR [BP+2]', 'ff 56 02'],
  ['JMP ES:[DI+5]', '26 ff 65 05'], ['CALL [200H]', 'ff 16 00 02'], ['JMP WORD PTR 200H', 'ff 26 00 02'], ['CALL 200H[BX]', 'ff 97 00 02'],
  ['JMP AL', null], ['JMP DS', null], ['CALL BYTE PTR [BX]', null], ['JMP [BX+BP]', null], ['JMP L1+2', null], ['CALL FAR PTR L1', null],
  ['JMP SHORT L1', 'eb 1e'], ['jmp short L1', 'eb 1e'], ['JMP SHORT NOWHERE', null], ['JMP SHORT BX', null], ['CALL SHORT L1', null],
  ['JPE L1', '7a 1e'], ['JPO L1', '7b 1e'],
  ['RET 4', 'c2 04 00'],
  ['INT 3', 'cd 03'],
  ['INT 28H', 'cd 28'],
  ['INT 300', null],
  ['JZ NOWHERE', null],
  ['RET 70000', 'c2 70 11'],  // kept as before: 16-bit values wrap (NASM: warning)

  // Other instructions
  ['AAM', 'd4 0a'],
  ['AAM 16', 'd4 10'],
  ['XLAT', 'd7'], ['XLATB', 'd7'],
  ['PUSH WORD PTR [BX]', 'ff 37'],
  ['POP [BX]', '8f 07'],
  ['PUSH CS', '0e'],
  ['PUSHA', '60'],
  ['mov al,4', 'b0 04'],
  ['AAM 300', null]
];

LINES.forEach(function (row) { check(row[0], lineBytes(row[0]), row[1]); });

// Whole programs: labels, passes and names.
// A label defined twice is not an error, as before: each backward jump goes to the
// nearest definition above it, which copied delay loops rely on.
assemble('L: NOP\nLOOP L\nL: NOP\nLOOP L\nHLT');
check('a label defined twice: each LOOP goes back to its own L', [asmLines[1].bytes, asmLines[3].bytes], [[0xE2, 0xFD], [0xE2, 0xFD]]);
// A label named like a PATCALLS.INC constant is the label, as before.
assemble('MOV SI,OFFSET CRLF\nHLT\nCRLF DB 0DH,0AH');
check('a label named CRLF is the label', asmLines[0].bytes, [0xBE, 0x04, 0x01]);
check('EXIT: then MOV AH,EXIT is an error: the address does not fit in a byte', assemble('EXIT: MOV AH,EXIT\nINT 28H').ok, false);
check('EXIT as a label and a jump target assembles', assemble('JMP EXIT\nEXIT: HLT').ok, true);
assemble('MOV AL,K\nHLT\nK EQU 5');
check('a constant defined further down', asmLines[0].bytes, [0xB0, 0x05]);
assemble('DW LATER\nLATER: HLT');
check('DW of a label further down', [asmOutput[0].words, labels.LATER], [[0x102], 0x102]);
assemble("MSG DB 'A;B' ; the comment starts after the string\nHLT");
check('a ; inside quotes is text', asmOutput[0].bytes, [0x41, 0x3B, 0x42]);
assemble('M1 EQU -1\nMOV AL,M1\nMOV AX,M1\nHLT');
check('a negative constant as a byte and as a word', [asmLines[0].bytes, asmLines[1].bytes], [[0xB0, 0xFF], [0xB8, 0xFF, 0xFF]]);
assemble('JMP FAR1\nDB 200 DUP(0)\nFAR1: HLT');
check('JMP over a DUP block is near', asmLines[0].bytes, [0xE9, 0xC8, 0x00]);
assemble('TBL DB 4 DUP(0FFH)\nLEN EQU $-TBL\nMOV CX,LEN\nHLT');
check('$-TBL after a DUP block', asmLines[0].bytes, [0xB9, 0x04, 0x00]);
var colorRun = assemble('MOV AL,COLOR\nHLT\nCOLOR DB 3');
check('MOV AL,variable is an error that says to write [COLOR]', [colorRun.ok, /write \[COLOR\]/.test(colorRun.log)], [false, true]);

var manyJumps = 'ORG 100H\nMAIN: NOP\n';
for (var mj = 0; mj < 1000; mj++) manyJumps += 'MOV CX,3\nJMP T' + mj + '\nB' + mj + ': INC AX\nT' + mj + ': DEC CX\nJNZ B' + mj + '\n';
var manyRun = assemble(manyJumps + 'JMP MAIN');
check('1,000 short jumps forward settle, each to its label (before: after 8 passes, from about 760 on, some went 1 to 126 bytes off)',
  [manyRun.ok, asmLines.filter(function (a) { return a.bytes[0] === 0xEB && a.bytes[1] !== 1; }).length], [true, 0]);
var denseJumps = 'ORG 100H\n';
for (var dj = 0; dj < 20000; dj++) denseJumps += 'JMP D' + dj + '\nD' + dj + ':\n';
var denseRun = assemble(denseJumps + 'HLT');
check('20,000 jumps forward, each to the next line, settle (before: 763 went to the wrong place)',
  [denseRun.ok, asmLines.filter(function (a) { return a.bytes[0] === 0xEB && a.bytes[1] === 0; }).length], [true, 20000]);
var pastJumps = 'ORG 100H\n';
for (var pj = 0; pj < 12900; pj++) pastJumps += 'JZ N' + pj + '\nJMP E\nN' + pj + ':\n';
var pastRun = assemble(pastJumps + 'E: HLT'), pastBad = [];
var pastTo = function (a) { return a.bytes[0] === 0xE9 ? (a.addr + 3 + (a.bytes[1] | a.bytes[2] << 8)) & 0xFFFF : a.addr + 2 + (a.bytes[1] << 24 >> 24); };
for (var pk = 0; pk + 1 < asmLines.length; pk += 2) {
  var pz = asmLines[pk], pm = asmLines[pk + 1];
  if (pz.bytes[0] !== 0x74 || pastTo(pz) !== pm.addr + pm.bytes.length || pastTo(pm) !== asmLines[asmLines.length - 1].addr) pastBad.push(pz.addr);
}
check('12,900 JZ each past a JMP to the end settle, each JZ over its JMP and each JMP to the end (before: Assemble errors)',
  [pastRun.ok, asmLines.length, pastBad.length], [true, 25801, 0]);
var twoLayouts = assemble('ORG 100H\nMOV AX,L6\nL1:\nJC L5\nJZ L4\nL6:\nLOOPZ L4\nJCXZ L0\nJZ L6\nL7:\nJNZ L1\nL3:\nDB (L3-L7) AND 7FH DUP(0)\nL4:\nJZ L0\nJC L6\nDB 96 DUP(0)\nL5:\nCALL L0\nADD BX,L1-L5\nMOV AX,L1\nJNZ L6\nJZ L1\nDB (L0-L1) AND 7FH DUP(0)\nL0:');
var typoRun = assemble('ORG 100H\nL3: ADD BX,TYPO-L3\nNOP\nNOP\nADD BX,137-(L2-L3)\nL2: HLT');
check('a program with a layout where a short jump is out of reach and one where all reach still assembles, and a typo gives its own error alone',
  [twoLayouts.ok, typoRun.ok, typoRun.log.indexOf('does not settle') < 0, typoRun.log.indexOf('TYPO') >= 0], [true, false, true, true]);
// A body with two layouts, then ADDs each of which grows by 3 bytes one pass
// after the one before: in the eighth pass the last grows, and all that moves
// after it moves together, so the bytes were right; they stay as they were.
var cascade = 'ORG 100H\nL2:\nCALL L1\nADD BX,115-(L2-L0)\nL1:\nLOOP L2\nJMP L2\nJCXZ L2\nL0:\nHLT\nADD BX,B1-A1\nA1:\n';
for (var ck = 2; ck <= 7; ck++) cascade += 'ADD BX,B' + ck + '-A' + ck + '\nDB 124 DUP(0)\nB' + (ck - 1) + ':\nA' + ck + ':\n';
var cascadeRun = assemble(cascade + 'ADD BX,300\nDB 124 DUP(0)\nB7:');
check('a program whose eighth pass gave the right bytes gets the same bytes (before the fix: L0 one byte further down, so the ADD came to 80H, in 4 bytes)',
  [cascadeRun.ok, asmLines[0].bytes, asmLines[1].bytes], [true, [0xE8, 0x03, 0x00], [0x83, 0xC3, 0x7F]]);
var swingRun = assemble('ORG 100H\nL1: ADD BX,131-(L2-L1)\nL2: HLT');
var swingEqu = assemble('SZ EQU L2-L1\nORG 100H\nNOP\nL1: ADD BX,131-SZ\nL2: NOP\nHLT');
check('a label whose address moves back and forth from one pass to the next is an error at once, on its line, not on an EQU that follows it (before: a wrong number in ADD)',
  [swingRun.ok, swingRun.log.indexOf('The address of L2 does not settle') >= 0, swingEqu.ok, /Line 5\b[^\n]*The address of L2 does not settle/.test(swingEqu.log)], [false, true, false, true]);

check('the status bar counts one instruction as one (before: "Assembled 1 instructions.")',
  [assemble('HLT').log.split('.')[0], assemble('NOP\nHLT').log.split('.')[0]], ['Assembled 1 instruction', 'Assembled 2 instructions']);

// LOCK, a prefix before an instruction.
function lineOf(l) { var r = assembleSource('ORG 100H\n' + l + '\nHLT'); return r.ok ? hexBytes(r.output[0].bytes) : r.errors[0].msg; }
function hexBytes(b) { return b.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(' '); }
check('LOCK puts F0 before the instruction, its segment override and REP included (before: "Unknown instruction: LOCK", and in the 2026-12-17 release a label, with the instruction left without it)',
  ['LOCK INC BYTE PTR [200H]', 'lock add [200H],al', 'LOCK ADD ES:[BX],AX', 'LOCK REP MOVSB', 'L1: LOCK INC BX', 'L1 LOCK NOT WORD PTR [SI]'].map(lineOf),
  ['f0 fe 06 00 02', 'f0 00 06 00 02', 'f0 26 01 07', 'f0 f3 a4', 'f0 43', 'f0 f7 14']);
check('$ after LOCK is the address of the line, and the lines after it come in their place',
  [lineOf('LOCK MOV WORD PTR [200H],$'), assembleSource('ORG 100H\nLOCK INC BX\nL2: JMP L2').labels.L2], ['f0 c7 06 00 02 00 01', 0x102]);
check('LOCK XCHG with memory, the way a program takes a semaphore (before: "XCHG: unsupported")', lineOf('LOCK XCHG AL,[200H]'), 'f0 86 06 00 02');
check('XCHG with a bare label says to write it in brackets', lineOf('XCHG AL,SEM\nSEM DB 0'), 'XCHG swaps with a register or memory: SEM is an address, so write [SEM]');
check('LOCK alone, twice, before a jump or a call, or before a word that is no instruction is an error',
  ['LOCK', 'LOCK LOCK INC BX', 'LOCK JMP L1', 'LOCK CALL L1', 'LOCK JNZ L1', 'LOCK LOOP L1', 'LOCK FOO'].map(lineOf),
  ['LOCK goes before an instruction, on the same line', 'LOCK goes before an instruction, on the same line', 'LOCK does not go before JMP', 'LOCK does not go before CALL', 'LOCK does not go before JNZ', 'LOCK does not go before LOOP', 'Unknown instruction: FOO']);
check('LOCK is still a name: a label with its colon, a DB line, an EQU; and a label without a colon still goes before an instruction',
  ['JMP LOCK\nLOCK: INC BX', 'MOV AL,[LOCK]\nLOCK DB 7', 'LOCK EQU 5\nMOV AL,LOCK', 'JMP LOCK1\nLOCK1 INC BX'].map(function (l) { var r = assemble('ORG 100H\n' + l); return [r.ok, asmOutput[asmOutput.length - 1].bytes]; }),
  [[true, [0x43]], [true, [7]], [true, [0xB0, 5]], [true, [0x43]]]);

// A segment register is no label: ES: before an instruction is an override, which goes in the operand.
var OVR = 'Line 2: ES is a segment register, not a label. ';
check('a segment override before an instruction, or alone on a line, is an error that says how to write it (before: taken for a label, and the instruction read DS)',
  ['ES: MOV AL,[BX]', 'es mov al,[bx]', 'ES:\nMOV AL,[BX]', 'L1: ES: MOV AL,[BX]', 'ES DB 1', 'ES EQU 5'].map(function (l) {
    var r = assemble('ORG 100H\n' + l + '\nHLT'); return [r.ok, r.log.indexOf(OVR + 'Write the override in the operand, as in MOV AL,ES:[BX]') >= 0]; })
  .concat(['CS: INC BX', 'SS: INC BX', 'DS: INC BX'].map(function (l) { return /is a segment register, not a label/.test(assemble(l).log); })),
  [[false, true], [false, true], [false, true], [false, true], [false, true], [false, true], true, true, true]);
var viaDb = [['CS', '2EH'], ['DS', '3EH'], ['ES', '26H'], ['SS', '36H']].map(function (s) {
  return assemble(s[0] + ': LODSB').log.indexOf('For LODSB, put DB ' + s[1] + ' on the line above it') >= 0; });
assemble('ORG 100H\nDB 26H\nLODSB\nHLT'); ES = 0x90; SI = 0x10; wb(pa(0x90, 0x10), 0x77); wb(pa(0x80, 0x10), 0x11); execOne();
check('a string instruction has no operand for it: the error gives the DB line, and that line works', [viaDb, AX & 0xFF], [[true, true, true, true], 0x77]);
check('the override in the operand, and a name that begins like a segment register, are as before',
  ['MOV AL,ES:[BX]', 'MOV AL,[ES:BX]', 'ES1: INC BX', 'ESC1 INC BX', 'MOV ES,AX', 'PUSH CS'].map(function (l) { var r = assemble('ORG 100H\n' + l); return [r.ok, asmLines[0].bytes]; }),
  [[true, [0x26, 0x8A, 0x07]], [true, [0x26, 0x8A, 0x07]], [true, [0x43]], [true, [0x43]], [true, [0x8E, 0xC0]], [true, [0x0E]]]);

// A label without a colon goes before every instruction. The words that make
// one were a second list, without these (L1 ADC AX,BX: "Unknown instruction: L1").
var FORMS = { INT: 'INT 21H', PUSH: 'PUSH AX', POP: 'POP AX', INC: 'INC AX', DEC: 'DEC AX', NOT: 'NOT AX', NEG: 'NEG AX', MUL: 'MUL BX', DIV: 'DIV BX', IDIV: 'IDIV BX', IMUL: 'IMUL BX',
  JMP: 'JMP L1', CALL: 'CALL L1', IN: 'IN AL,DX', OUT: 'OUT DX,AL', LEA: 'LEA AX,[BX]', REP: 'REP MOVSB', REPE: 'REPE CMPSB', REPZ: 'REPZ CMPSB', REPNE: 'REPNE SCASB', REPNZ: 'REPNZ SCASB', LOCK: 'LOCK INC BX' };
function formOf(w) { return FORMS[w] || (SIMPLE_OPS[w] ? w : JCC_OPS[w] || LOOP_OPS[w] ? w + ' L1' : /^(RO|RC|SH|SA)/.test(w) ? w + ' AX,1' : w + ' AX,BX'); }
check('a label without a colon goes before each instruction, with the bytes it has with a colon (before: not before ADC, SBB, LAHF, XLAT, JNA and fifteen more)',
  Array.from(MNEMONICS).filter(function (w) { var a = assembleSource('ORG 100H\nL1 ' + formOf(w)), b = assembleSource('ORG 100H\nL1: ' + formOf(w)); return !a.ok || !b.ok || a.labels.L1 !== 0x100 || JSON.stringify(a.output) !== JSON.stringify(b.output); }), []);
check('ADC and AAA are names as before: before EQU and DB, and as a label without a colon; two instructions on a line are still an error',
  ['ADC EQU 98H\nIN AL,ADC', 'MOV AL,[AAA]\nAAA DB 5', 'JMP ADC\nADC MOV AL,5', 'DAA DAS', 'LAHF SAHF', 'NOP NOP'].map(function (l) { return assembleSource('ORG 100H\n' + l).ok; }), [true, true, true, false, false, false]);

// JMP and CALL through a register or memory, and JMP SHORT.
check('a label comes first, as before: JMP TABLE is a jump to TABLE, JMP SHORT one to a label SHORT; a name the program does not have is still an unknown label',
  [lineOf('JMP TABLE\nTABLE DW 5'), lineOf('JMP SHORT\nSHORT: NOP'), lineOf('JMP NOWHERE'), lineOf('CALL NOWHERE'), lineOf('JMP SHORT NOWHERE')],
  ['eb 00', 'eb 00', 'Unknown label NOWHERE', 'Unknown label NOWHERE', 'Unknown label NOWHERE']);
check('JMP AL says what a jump takes', lineOf('JMP AL'), 'JMP takes a label, a 16-bit register or a word in memory, not AL');
var shortTo = function (n) { return lineOf('JMP SHORT L\nDB ' + new Array(n).fill('0').join(',') + '\nL: NOP'); };
check('JMP SHORT reaches 127 bytes on, and one more is an error, where JMP takes its three-byte form', [shortTo(127), shortTo(128)], ['eb 7f', 'Branch too far (128)']);
check('XLATB, JPE and JPO are names too, as before: before EQU and DB, and as a label without a colon',
  ['JPO EQU 5\nMOV AL,JPO', 'MOV AL,[XLATB]\nXLATB DB 5', 'JMP JPE\nJPE MOV AL,5'].map(function (l) { return assembleSource('ORG 100H\n' + l).ok; }), [true, true, true]);
check('ES: XLATB gives the DB line, as ES: XLAT does', assemble('ES: XLATB').log.indexOf('For XLATB, put DB 26H on the line above it') >= 0, true);

report('assembler');
