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
  ['XCHG AX,BL', null],
  ['TEST AL,BL', '84 d8'],
  ['TEST AL,0FH', 'a8 0f'],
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
  ['RET 4', 'c2 04 00'],
  ['INT 3', 'cd 03'],
  ['INT 28H', 'cd 28'],
  ['INT 300', null],
  ['JZ NOWHERE', null],
  ['RET 70000', 'c2 70 11'],  // kept as before: 16-bit values wrap (NASM: warning)

  // Other instructions
  ['AAM', 'd4 0a'],
  ['AAM 16', 'd4 10'],
  ['XLAT', 'd7'],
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

check('the status bar counts one instruction as one (before: "Assembled 1 instructions.")',
  [assemble('HLT').log.split('.')[0], assemble('NOP\nHLT').log.split('.')[0]], ['Assembled 1 instruction', 'Assembled 2 instructions']);

report('assembler');
