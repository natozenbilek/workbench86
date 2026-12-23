// The editor's word lists, the ISA guide, the column under the pointer, the
// breakpoints, the Watch list and the lines Translate to ASM leaves out.
//
// Read here with the engine, as they need no page: the keywords of the
// highlighter and the completion (app/highlighter/constants.js), its colouring
// (app/highlighter/render.js), the tooltips (app/editor/tooltips.js), the guide
// (app/guide/data.js) and the column helpers of app/editor/symbols.js. The
// mnemonics the assembler takes must be coloured, offered by the completion and
// explained, and a word it refuses must not look like one; a cycle count
// written in a tooltip or the guide must be the one core/cpu/timing.js counts;
// what the guide says of the engine must be what it does, its examples must
// assemble, and its shortcut table must be docs/manual.md's; and a column on screen
// must be the character the editor draws there, a tab reaching its stop.
// Parts of app/editor/features.js (the completion, the Watch list, the tab
// size), the breakpoints of app/main/editor.js and core/transpiler run here
// with stubs for the page; the places the page calls them are read from its
// files.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
// One eval, so the files see each other's constants, which it hands back.
// activeTabKey: what render.js asks for the file type (no tab is an .asm one).
var PAGE = eval('var activeTabKey = null;\n' + ['app/highlighter/constants.js', 'app/highlighter/render.js', 'app/editor/tooltips.js', 'app/guide/data.js', 'app/editor/patcalls-inc.js', 'app/editor/symbols.js']
  .map(function (f) { return readFile(TEST_ROOT + '/' + f); }).join('\n') +
  '\n;({HL_KEYWORDS: HL_KEYWORDS, HL_KEYWORDS_LATER: HL_KEYWORDS_LATER, HL_REGS: HL_REGS, HL_DIRS: HL_DIRS, HL_UNSUPPORTED: HL_UNSUPPORTED, INSTR_TOOLTIPS: INSTR_TOOLTIPS, REG_TOOLTIPS: REG_TOOLTIPS, GUIDE_HTML: GUIDE_HTML, PATCALLS_GROUPS: PATCALLS_GROUPS})');
var KW = PAGE.HL_KEYWORDS, TIPS = PAGE.INSTR_TOOLTIPS, GUIDE = PAGE.GUIDE_HTML;

// A mnemonic the assembler takes, as the completion asks it (wholeMnemonic, app/editor/features.js).
// It answers from the encoder's tables; what the encoder itself says is asked too.
function assemblerTakes(w) {
  var known;
  try { var r = assembleInstruction(w, 0x100, {}, {}, 1); known = !(r && r.err && /^Unknown instruction/.test(r.err)); } catch (e) { known = true; }
  if (known !== isInstruction(w)) throw new Error('isInstruction and the encoder differ on ' + w);
  return known;
}
function text(html) { return html.replace(/<[^>]+>/g, '').replace(/&rarr;/g, '->').replace(/&[a-z]+;/g, ' ').trim(); }
function rows(html) {   // the cells of each table row, as text
  return (html.match(/<tr>[\s\S]*?<\/tr>/g) || []).map(function (r) {
    return (r.match(/<td>[\s\S]*?<\/td>/g) || []).map(text);
  }).filter(function (c) { return c.length; });
}

// The eight mnemonics that were missing
var EIGHT = ['ADC', 'SBB', 'PUSHA', 'POPA', 'LAHF', 'SAHF', 'LOOPZ', 'LOOPNZ'];
var FORM = { ADC: 'ADC AX,BX', SBB: 'SBB AL,1', PUSHA: 'PUSHA', POPA: 'POPA', LAHF: 'LAHF', SAHF: 'SAHF', LOOPZ: 'L: LOOPZ L', LOOPNZ: 'L: LOOPNZ L' };
check('the eight assemble', EIGHT.filter(function (w) { return !assembleSource('ORG 100H\n' + FORM[w]).ok; }), []);
check('the eight are coloured and completed as instructions', EIGHT.filter(function (w) { return !KW.has(w); }), []);
check('the eight have a tooltip', EIGHT.filter(function (w) { return !TIPS[w]; }), []);
check('the eight are in the guide\'s instruction tables', EIGHT.filter(function (w) { return !new RegExp('<code>([A-Z]+ / )?' + w + '\\b').test(GUIDE.instructions); }), []);
check('Cmd+click on one of them goes nowhere (before: "ADC is not defined in this file")',
  gotoTarget('ORG 100H\nADC AX,BX', assembleSource('ORG 100H\nADC AX,BX'), 2, 1), null);

// The other names of eight jumps
// JNA is JBE, and so on: the assembler takes them (core/assembler/encoder.js),
// so they are coloured and explained as the jumps they are.
var JN = { JNA: 'JBE', JNAE: 'JB', JNB: 'JAE', JNBE: 'JA', JNG: 'JLE', JNGE: 'JL', JNL: 'JGE', JNLE: 'JG' };
var JNS = Object.keys(JN);
function bytesOf(src) {
  var r = assembleSource('ORG 100H\n' + src), b = [];
  if (!r.ok) return 'error: ' + r.errors.map(function (e) { return e.msg; }).join('; ');
  r.output.forEach(function (o) { if (o.bytes) b = b.concat(o.bytes); });
  return b.join(',');
}
check('each assembles to the jump it names (before: not coloured, no tooltip)',
  JNS.filter(function (w) { return bytesOf('L: ' + w + ' L') !== bytesOf('L: ' + JN[w] + ' L'); }), []);
check('they are coloured as instructions', JNS.filter(function (w) { return !KW.has(w); }), []);
check('their tooltip names the jump and its flags, as that jump\'s does',
  JNS.filter(function (w) { var t = TIPS[w] || ''; return t.indexOf('= ' + JN[w] + ')') < 0 || t.slice(t.lastIndexOf('. ') + 2) !== TIPS[JN[w]].slice(TIPS[JN[w]].lastIndexOf('. ') + 2); }), []);
check('the completion offers both groups after the rest', Array.from(PAGE.HL_KEYWORDS_LATER).sort(), EIGHT.concat(JNS, 'LOCK', 'JPE', 'JPO', 'XLATB').sort());
// What the completion offers (ghostCandidates, app/editor/features.js), run
// here with its own code: the word it shows first, and the others that
// Alt+Down and Alt+Up show after it. It showed the first alone, so a word
// sorted after another (ADC after ADD) was never offered.
var FEAT = readFile(TEST_ROOT + '/app/editor/features.js');
function featPart(from, to) {
  var a = FEAT.indexOf(from), b = FEAT.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error('app/editor/features.js has no ' + from);
  return FEAT.slice(a, b);
}
var gEd = { value: '', selectionStart: 0, selectionEnd: 0, readOnly: false }, gShown = [];
var GHOST = new Function('HL_KEYWORDS', 'HL_KEYWORDS_LATER', 'HL_REGS', 'ed', 'ghostEl', 'currentFileType', 'renderGhost', 'PATCALLS_GROUPS', 'PATCALLS', 'isDirective', 'isInstruction',
  'let _ghostText = "", _ghostLine = -1, _ghostCol = -1, _ghostPos = -1, _ghostBefore = "";\n' +
  featPart('function includeNameAt', '// The line (from 0) and the character') + featPart('function wholeMnemonic', 'function renderGhost') +
  'function clearGhost() { _ghostText = ""; _ghostList = []; _ghostPos = -1; }\n' +
  'return { ghostCandidates: ghostCandidates, updateGhostText: updateGhostText, ghostNext: ghostNext, extractLabels: extractLabels };')(
  KW, PAGE.HL_KEYWORDS_LATER, PAGE.HL_REGS, gEd, {}, function () { return 'asm'; }, function (l, c, t) { gShown.push(t); }, PAGE.PATCALLS_GROUPS, PATCALLS, isDirective, isInstruction);
function offers(prefix) { var g = GHOST.ghostCandidates(prefix, prefix.length); return g ? g.list : []; }
function completes(prefix) { return offers(prefix)[0] || null; }
check('AD still completes to ADD, JN to JNC, J to JA, XL to XLAT', [completes('AD'), completes('JN'), completes('J'), completes('XL')], ['ADD', 'JNC', 'JA', 'XLAT']);
check('SHORT is coloured as PTR is, and the label after it as a label', highlightLine('JMP SHORT L1'), '<span class="hl-k">JMP</span> <span class="hl-d">SHORT</span> <span class="hl-l">L1</span>');
// The file name of an INCLUDE line, under the pointer: not in INCLUDE EQU 5,
// which defines a name, as the assembler reads it (kod-3 #5).
var incNameAt = new Function(featPart('function includeNameAt', '// The line (from 0) and the character') + '\nreturn includeNameAt;')();
check('INCLUDE EQU 5 has no file name to show; INCLUDE PATCALLS.INC has', [incNameAt('INCLUDE EQU 5', 9), incNameAt('INCLUDE PATCALLS.INC', 10)], [null, 'PATCALLS.INC']);
// In the operands, registers first, then labels, then PATCALLS names; in a
// port's place the ports, then DX (tarayici-3 n4: MOV A offered ADECTO first).
check('MOV A offers AH, AL, AX first; OUT U and IN AL,U the ports first, USER, USRBSE and USRSEG last; OUT D and IN AL,D offer DX first, IN D a register; a label before a PATCALLS name',
  [offers('MOV A').slice(0, 3), completes('OUT U'), offers('OUT U').slice(-3), completes('IN AL,U'), completes('OUT D'), completes('IN AL,D'), completes('IN D'), completes('L: OUT U'), offers('ULTRA: NOP\nMOV AL,U')[0]],
  [['AH', 'AL', 'AX'], 'UCRREG1', ['USER', 'USRBSE', 'USRSEG'], 'UCRREG1', 'DX', 'DX', 'DH', 'UCRREG1', 'ULTRA']);
// Each mnemonic and statement directive can be reached: some prefix of it
// offers it. Before: ADC, PUSHA, POPA, LOOPZ, LOOPNZ and the eight JN forms never.
function reachable(w) { for (var i = 1; i < w.length; i++) if (offers(w.slice(0, i)).indexOf(w) >= 0) return true; return false; }
check('every word of the lists can be reached from a prefix of it', Array.from(KW).concat(['ORG', 'DB', 'DW', 'END', 'INCLUDE']).filter(function (w) { return !reachable(w); }), []);
gEd.value = 'AD'; gEd.selectionStart = gEd.selectionEnd = 2; gShown = [];
GHOST.updateGhostText();
var cycled = [GHOST.ghostNext(1), GHOST.ghostNext(1), GHOST.ghostNext(-1)];
check('Alt+Down shows the next word, round the list, and Alt+Up the one before: AD shows ADD, then ADC', [gShown, cycled], [['D', 'C', 'D', 'C'], [true, true, true]]);
function ghostAt(text, caret) { gEd.value = text; gEd.selectionStart = gEd.selectionEnd = caret; GHOST.updateGhostText(); }
ghostAt('CB', 2);
var one = GHOST.ghostNext(1);
ghostAt('AD', 2); gEd.selectionStart = gEd.selectionEnd = 1;
check('Alt+Down with one word that fits leaves it shown (CB: CBW; before, the ghost went and Tab put a tab), and does nothing after the caret moved', [one, GHOST.ghostNext(1)], [true, false]);
check('O at the start of a statement offers no OFFSET, which cannot start one (before: OFFSET)', [offers('O'), offers('E')], [['OR', 'ORG', 'OUT'], ['END']]);

// Every list against the assembler
// The assembler's words: every upper case word of its two files that it takes
// as an instruction.
var ASM_SRC = readFile(TEST_ROOT + '/core/assembler/encoder.js') + readFile(TEST_ROOT + '/core/assembler/parser.js');
var VOCAB = (ASM_SRC.match(/\b[A-Z][A-Z0-9]{1,6}\b/g) || []).filter(function (w, i, a) { return a.indexOf(w) === i && assemblerTakes(w); });
check('the assembler\'s words were found', VOCAB.length >= 100, true);
check('every word the assembler takes is coloured (before: JNA ... JNLE)',
  VOCAB.filter(function (w) { return !KW.has(w) && !PAGE.HL_DIRS.has(w); }), []);
check('every word coloured as an instruction is one it takes (before: MOVS, STOS, LODS, CMPS, SCAS)',
  Array.from(KW).filter(function (w) { return !assemblerTakes(w); }), []);
check('every mnemonic of the list that the assembler takes has a tooltip',
  Array.from(KW).filter(function (w) { return assemblerTakes(w) && !TIPS[w]; }), []);
check('every tooltip is for a word of the lists',
  Object.keys(TIPS).filter(function (w) { return !KW.has(w) && !PAGE.HL_DIRS.has(w) && !PAGE.HL_UNSUPPORTED.has(w); }), []);

// The MASM words this assembler refuses
// MOVS ... SCAS (the forms with operands) and SEG. They were coloured as an
// instruction and a directive, STO completed to STOS, and SEG's tooltip told
// how to use it.
var NO = Array.from(PAGE.HL_UNSUPPORTED);
check('the words', NO, ['MOVS', 'STOS', 'LODS', 'CMPS', 'SCAS', 'SEG']);
check('the assembler refuses each', NO.filter(function (w) {
  return assembleSource('ORG 100H\nX DB 1\n' + (w === 'SEG' ? 'MOV AX, SEG X' : w)).ok;
}), []);
check('none is coloured as an instruction or a directive', NO.filter(function (w) { return KW.has(w) || PAGE.HL_DIRS.has(w); }), []);
check('the line shows MOVS as plain text, not as a label, and MOVSB as an instruction',
  [highlightLine('        MOVS'), highlightLine('        MOVSB'), highlightLine('MOV AX, SEG L')],
  ['        MOVS', '        <span class="hl-k">MOVSB</span>', '<span class="hl-k">MOV</span> <span class="hl-r">AX</span>, SEG <span class="hl-l">L</span>']);
check('the tooltip says what to write', NO.filter(function (w) {
  return !/^Not supported here: /.test(TIPS[w] || '') || (w !== 'SEG' && TIPS[w].indexOf(w + 'B (byte) or ' + w + 'W (word)') < 0);
}), []);
check('STO completes to STOSB, which assembles (before: STOS)', [completes('STO'), completes('SCA'), completes('MOVS')], ['STOSB', 'SCASB', 'MOVSB']);
check('Cmd+click on MOVS goes nowhere', gotoTarget('ORG 100H\nMOVS', assembleSource('ORG 100H\nMOVS'), 2, 1), null);
// Out of the place of an instruction the assembler takes them as names: a
// label MOVS, JMP MOVS (before: plain text there too, with the advice).
check('a label named MOVS or SEG is drawn as a name; in the place of an instruction, plain',
  [assembleSource('ORG 100H\nMOVS: NOP\nJMP MOVS\nSEG: NOP\nJMP SEG').ok, highlightLine('MOVS: NOP'), highlightLine('        JMP MOVS'), highlightLine('L1: REP MOVS'), highlightLine('SEG: JMP SEG')],
  [true, '<span class="hl-l">MOVS</span>: <span class="hl-k">NOP</span>', '        <span class="hl-k">JMP</span> <span class="hl-l">MOVS</span>', '<span class="hl-l">L1</span>: <span class="hl-k">REP</span> MOVS',
    '<span class="hl-l">SEG</span>: <span class="hl-k">JMP</span> <span class="hl-l">SEG</span>']);
// The word is drawn as a name exactly where the assembler takes it as one
// (hlRefusedAt, app/highlighter/render.js). Before: MOVS EQU 6 was plain with
// "Not supported here", and MOV AX,SEG was drawn as a name.
var HL_PLACES = [['MOVS EQU 6', 'MOVS', ''], ['        SCAS EQU 3', 'SCAS', ''], ['LODS DB 5', 'LODS', ''], ['STOS DW 0', 'STOS', ''],
  ['SEG DB 1', 'SEG', ''], ['X: MOVS EQU 6', 'MOVS', ''], ['L1: SEG DB 1', 'SEG', ''], ['MOVS DD 1', 'MOVS', ''], ['        MOVS', 'MOVS', ''],
  ['L1: REP MOVS', 'MOVS', ''], ['MOV AL,SCAS', 'SCAS', 'SCAS EQU 3\n'], ['MOV AX,SEG', 'SEG', 'SEG: NOP\n'], ['MOV AX,OFFSET SEG', 'SEG', 'SEG: NOP\n'],
  ['DW SEG', 'SEG', 'SEG: NOP\n'], ['JMP SEG', 'SEG', 'SEG: NOP\n'], ['CALL SEG ; go', 'SEG', 'SEG: NOP\n'], ['JMP SEG+1', 'SEG', 'SEG: NOP\n'], ['JMP MOVS', 'MOVS', 'MOVS: NOP\n'],
  ['MOVS ORG 0100H', 'MOVS', ''], ['SEG ORG 0100H', 'SEG', '']];
check('a word the assembler refuses is drawn plain where it refuses it, and as a name where it takes it',
  HL_PLACES.filter(function (c) { return hlRefusedAt(c[0], c[0].indexOf(c[1]), c[1]) === assembleSource('ORG 100H\n' + c[2] + c[0]).ok; }).map(function (c) { return c[0]; }), []);
check('MOVS EQU 6 draws MOVS as a name, and its tooltip does not refuse it', [highlightLine('MOVS EQU 6').indexOf('<span class="hl-l">MOVS</span>') >= 0, /ownName \|\| !HL_UNSUPPORTED\.has\(upper\)/.test(FEAT)], [true, true]);

// Cycle counts against core/cpu/timing.js
// A count in a tooltip, `(3 cycles ...)`, or in a row of the guide that names
// a mnemonic, must be what the clock count gives that instruction with no
// operands. NOP said 1 cycle; the 80286 takes 3.
function clocksOf(w) {
  var r = assembleSource('ORG 100H\n' + w), b = [];
  if (!r.ok) return null;
  r.output.forEach(function (o) { if (o.bytes) b = b.concat(o.bytes); });
  return b.length ? clocks286(b, { taken: false, n: 0, m: 0 }) : null;
}
var counted = [], wrong = [];
Object.keys(TIPS).forEach(function (w) {
  var m = /(\d+) (?:clock )?cycles?/.exec(TIPS[w]);
  if (!m) return;
  counted.push(w);
  if (clocksOf(w) !== +m[1]) wrong.push(w + ' says ' + m[1] + ', counts ' + clocksOf(w));
});
Object.keys(GUIDE).forEach(function (k) {
  rows(GUIDE[k]).forEach(function (c) {
    var m = /(\d+) (?:clock )?cycles?/.exec(c.join(' '));
    if (!m) return;
    var w = c[0].split(/[\s\/]+/)[0];
    counted.push('guide ' + w);
    if (clocksOf(w) !== +m[1]) wrong.push('guide ' + w + ' says ' + m[1] + ', counts ' + clocksOf(w));
  });
  // A count outside a table could not be checked here.
  if (/\d+ (clock )?cycles?/.test(text(GUIDE[k].replace(/<table>[\s\S]*?<\/table>/g, '')))) wrong.push('guide ' + k + ': a count outside a table');
});
check('the counts written down', counted, ['NOP']);
check('each is timing.js\'s', wrong, []);
check('the tooltips the eight got', EIGHT.map(function (w) { return TIPS[w]; }), [
  'Add src and CF to dst, set flags. ADC dst, src',
  'Subtract src and CF from dst. SBB dst, src',
  'Push AX, CX, DX, BX, SP (its value before), BP, SI, DI (80186)',
  'Pop DI, SI, BP, (skip SP), BX, DX, CX, AX (80186)',
  'Load AH from FLAGS low byte (SF ZF AF PF CF)',
  'Store AH into FLAGS low byte (SF ZF AF PF CF)',
  'Dec CX, jump if CX!=0 AND ZF=1 (= LOOPE)',
  'Dec CX, jump if CX!=0 AND ZF=0 (= LOOPNE)']);

// The guide against the engine
var all = Object.keys(GUIDE).map(function (k) { return GUIDE[k]; }).join('\n');
check('no Port Monitor, which the page does not have', /Port Monitor/i.test(all), false);
check('I/O is not memory-mapped', /memory-mapped/i.test(all), false);
check('I/O: port-mapped, the MUART at 80H to 9EH', /Port-mapped, with <code>IN<\/code> and <code>OUT<\/code>: the Intel 8256 MUART at 80H to 9EH/.test(GUIDE.overview), true);
// The cards the overview names are the page's own (app/panels/layout.js, board.js).
var panels = readFile(TEST_ROOT + '/app/panels/layout.js') + readFile(TEST_ROOT + '/app/panels/board.js');
check('the overview names cards the panel has', ['LEDs', 'I/O Log', 'PAT Display'].filter(function (n) {
  return GUIDE.overview.indexOf('the ' + n) < 0 || panels.indexOf('aria-label="' + n + '"') < 0;
}), []);
resetCpu286(0x100);
var SEGS = { CS: CS, DS: DS, SS: SS, ES: ES };
var segRows = rows(GUIDE.registers).filter(function (c) { return /^(CS|DS|SS|ES)$/.test(c[0]); });
check('the segment table has the four registers', segRows.map(function (c) { return c[0]; }), ['CS', 'DS', 'SS', 'ES']);
check('each segment register starts as the engine sets it (ES was 0000H)',
  segRows.filter(function (c) { return parseInt(c[1], 16) !== SEGS[c[0]]; }).map(function (c) { return c[0] + ' ' + c[1]; }), []);
check('the overview\'s user segment', /CS=DS=SS=ES=0080H/.test(GUIDE.overview) && CS === 0x80 && ES === 0x80, true);
// INT 28H: a call the simulator does not serve says so, and no other does.
var calls = rows(GUIDE.io_ports).filter(function (c) { return c.length === 3 && /^[0-9A-F]+H?$/.test(c[0]); });
check('the INT 28H rows', calls.length, 12);
check('each row\'s number is its name\'s in PATCALLS', calls.filter(function (c) { return PATCALLS[c[1]] !== parseInt(c[0], 16); }).map(function (c) { return c[1]; }), []);
var served = calls.map(function (c) {
  assemble('NOP'); setAH(PATCALLS[c[1]]); BX = 0; CX = 0; curDesc = '';
  handleInt28(); stopPiezo(); waitUntil = 0;
  return [c[1], !/unhandled/.test(curDesc), !/^Not implemented/.test(c[2])];
});
check('a row says Not implemented exactly when the simulator does not serve the call (RDCHAR)',
  served.filter(function (s) { return s[1] !== s[2]; }).map(function (s) { return s[0]; }), []);
check('RDCHAR in the guide\'s words', calls.filter(function (c) { return c[1] === 'RDCHAR'; })[0][2], 'Not implemented. The step reports unhandled and execution goes on');
check('the ES tooltip', PAGE.REG_TOOLTIPS.ES.indexOf('(0080H after Assemble)') > 0, true);

// The timer: a write to UTIMER1 starts a count to 0, one step every 50
// instructions while UIRQEN bit 0 is set; at 0 it raises INT 25H once (the
// engine's request bit IRQ_IR2) and stays.
// The guide called the value a reload value, which nothing reloads.
check('no reload value in the guide', /reload value/i.test(all), false);
check('the guide\'s timer, in the simulator\'s numbers', [/every 50 instructions while <code>UIRQEN<\/code> bit 0 is set/.test(GUIDE.io_ports), TIMER_CYCLES_PER_TICK], [true, 50]);
check('the guide names its source for the real 8256', /Intel 8256AH datasheet, order no\. 230759-002, pages 3-151 and 3-158/.test(GUIDE.io_ports), true);
resetCpu286(0x100);
ioWrite(PORT_TIMER, 2); ioWrite(PORT_IRQEN, 1);
for (var t = 0; t < 2 * 50; t++) timerTick();
var fired = (irqPending & 4) !== 0, atZero = timerValue;
irqPending = 0;
for (t = 0; t < 1000; t++) timerTick();
check('UTIMER1 = 2: INT 25H asked for after 100 instructions, once, and the count stays at 0', [fired, atZero, irqPending, timerValue], [true, 0, 0, 0]);
irqPending = 0; ioWrite(PORT_TIMER, 1); ioWrite(PORT_IRQEN, 0);
for (t = 0; t < 1000; t++) timerTick();
check('with UIRQEN bit 0 clear it does not count', [irqPending, timerValue], [0, 1]);
irqPending = 0; ioWrite(PORT_IRQEN, 0);

// The motor: the model has no RPM (the guide said 0 to 3000 RPM). DSC changes
// as Port 1 is read, more often for a larger DAC value.
check('no RPM in the guide', /RPM\b(?! *:)/.test(all.replace(/has no RPM/, '')), false);
function readsPerEdge(v) {
  resetCpu286(0x100);
  ioWrite(PORT_MODE, 0x03); ioWrite(PORT_P1CTL, 0x00); ioWrite(PORT_PORT2, v);
  var last = (ioRead(PORT_PORT1) >> 4) & 1, n = 0, gaps = [];
  for (var i = 0; i < 400 && gaps.length < 3; i++) {
    n++;
    var d = (ioRead(PORT_PORT1) >> 4) & 1;
    if (d !== last) { gaps.push(n); n = 0; last = d; }
  }
  return gaps.length ? gaps[gaps.length - 1] : 'never';
}
check('DSC changes every 2 reads at FFH, every 46 at 0BH, never at 0AH, as the guide says',
  [readsPerEdge(0xFF), readsPerEdge(0x0B), readsPerEdge(0x0A), /with the DAC at FFH, once every 2 reads of UPORT1; at 0BH, once every 46/.test(GUIDE.io_ports)],
  [2, 46, 'never', true]);

// The ADC: Port 2 gives the value only while RD (bit 3 of Port 1) is low. The
// guide's sequence had no RD step, so it read 0.
var adc = GUIDE.io_ports.split('<h4>ADC Read Sequence</h4>')[1].split('<h4>')[0];
check('the sequence has the RD steps of pa19, RD low with 02H, which leaves the piezo off', [/Write <code>UPORT1<\/code> = 02H: WR high, RD \(bit 3\) low, PZO at 0/.test(adc), /Write <code>UPORT1<\/code> = 00H, then 02H: WR low starts the conversion/.test(adc), /RD high again \(08H\)/.test(adc), /UPORT1CTL<\/code> = 0AH/.test(adc)], [true, true, true, true]);
// pa19 without its comments, in the guide's order.
var pa19 = readFile(TEST_ROOT + '/examples/assignments/pa19-pot-controls-motor.asm').replace(/;[^\n]*/g, '').replace(/\s+/g, ' ');
check('pa19 does it in that order', /OUT UMODEREG,AL MOV AL,0AH OUT UPORT1CTL,AL MOV AL,02H OUT UPORT1,AL MOV AL,00H OUT UPORT1,AL MOV AL,02H OUT UPORT1,AL WAITBSY: IN AL,UPORT1 AND AL,04H JZ WAITBSY IN AL,UPORT2 [\s\S]*?MOV AL,08H OUT UPORT1,AL/.test(pa19), true);
resetCpu286(0x100);
ioWrite(PORT_MODE, 0x00); ioWrite(PORT_P1CTL, 0x0A);
ioWrite(PORT_PORT1, 0x02); ioWrite(PORT_PORT1, 0x00); ioWrite(PORT_PORT1, 0x02);
for (t = 0; t < 10 && !((ioRead(PORT_PORT1) >> 2) & 1); t++);
ioWrite(PORT_PORT1, 0x0A);   // WR and RD high
var rdHigh = ioRead(PORT_PORT2);
ioWrite(PORT_PORT1, 0x02);
var rdLow = [ioRead(PORT_PORT2), piezoOn];
ioWrite(PORT_PORT1, 0xF7);
var rdPa19 = [ioRead(PORT_PORT2), piezoOn];
ioWrite(PORT_PORT1, 0x08);
check('in the engine: 0 with RD high, the pot (80H) with RD low; 02H leaves the piezo off, 0F7H turns it on (docs/KNOWN_ISSUES.md)', [rdHigh, rdLow, rdPa19], [0, [0x80, false], [0x80, true]]);
stopPiezo(); piezoOn = false;

// The guide's other statements against the engine
// Each example written in code in the guide assembles (before: OUT UIRQEN, 01H
// and JMP $ did not). A row of a table names a form, not an example, when it
// has a lower case word (MOV dst, src) or a slash (JZ / JE).
var GUIDE_CODE = (all.match(/<code>[^<]*<\/code>/g) || []).map(function (c) { return text(c).replace(/&amp;/g, '&'); }).filter(function (c, i, a) {
  var w = c.split(/[\s:]+/)[0].toUpperCase();
  return a.indexOf(c) === i && /\s/.test(c) && (KW.has(w) || /^[A-Z]\w*:\s/.test(c)) && !/[a-z]/.test(c.replace(/'[^']*'/g, '')) && c.indexOf(' / ') < 0 && c !== 'NOT 80H AND 0FFH';
});
check('the guide\'s examples were found', GUIDE_CODE.length >= 20, true);
check('each instruction the guide writes assembles', GUIDE_CODE.filter(function (c) {
  return !assembleSource('ORG 100H\n' + c + '\nHLT\nTABLE: DB 0\nMSG: DB 0').ok;
}), []);
var io = GUIDE.io_ports;
function rowIn(html, name) { return (rows(html).filter(function (c) { return c[0] === name; })[0] || []).join(' | '); }
function row(name) { return rowIn(io, name); }
resetCpu286(0x100);
check('the inputs the page has no control for read what the guide says (before: 0 to 255, attenuated, object detected)',
  [potValue, /always reads 80H/.test(row('Potentiometer')), opticalBlocked, /never blocked/.test(row('Optical Link')),
    objectNear, (ioWrite(PORT_P1CTL, 0x40), ioWrite(PORT_PORT1, 0x40), ioRead(PORT_PORT1) >> 7), /it reads 1/.test(row('PB7'))],
  [0x80, true, false, true, false, 1, true]);
// The timer clock (80H) and the mask (42H) are kept, and nothing reads them.
resetCpu286(0x100);
ioWrite(0x80, 0xFF); ioWrite(PORT_PIC_MASK, 0xFF); ioWrite(PORT_TIMER, 1); ioWrite(PORT_IRQEN, 1);
for (t = 0; t < 50; t++) timerTick();
check('the clock select and the mask change nothing, as the guide says (before: "clock select", a mask)',
  [irqPending, /keeps the value/.test(row('UCRREG1')), /uses only <code>20H<\/code> written to 40H/.test(GUIDE.overview)], [4, true, true]);
var acked = ioRead(PORT_IRQACK);
check('a read of UIRQADR gives 00H and clears every request (before: "IRQ address")', [acked, irqPending, /returns 00H and clears every pending request/.test(row('UIRQADR'))], [0, 0, true]);
irqPending = 3; ioWrite(PORT_PIC_CMD, 0x20);
check('20H to 40H clears every request, as the guide\'s note says', [irqPending, /20H<\/code> to 40H clears every pending request/.test(io)], [0, true]);
assemble('MOV AX,1234H\nMOV DX,191H\nOUT DX,AX\nMOV AX,0FFFFH\nIN AX,DX\nHLT'); step(20);
var inDx = AX;
var outAx = [ioPorts[0x91], ioPorts[0x92]];
assemble('MOV AL,34H\nOUT 91H,AL\nMOV AX,0FFFFH\nIN AX,91H\nHLT'); step(20);
check('IN and OUT with AX move one byte, to the port DL names, as the guide says; IN AX with a number sets AH to 00H too (before: AL/AX, then "IN AX,DX" alone)',
  [outAx[0], outAx[1], inDx, AX, /only DL counts\) into AL\. <code>IN AX,port<\/code> sets AH to 00H/.test(GUIDE.instructions), /With AX only AL is written/.test(GUIDE.instructions)],
  [0x34, 0, 0x34, 0x34, true, true]);
assemble('PUSHF\nPOP AX\nOR AX,100H\nPUSH AX\nPOPF\nMOV BX,1\nHLT');
var tfSteps = step(50);
check('TF set: the program runs on, no trap, as the guide says', [tfSteps, BX, (FLAGS >> 8) & 1, /never traps/.test(rowIn(GUIDE.registers, '8'))], [7, 1, 1, true]);
timerEnabled = 0; irqPending = 0;
assemble('STI\nHLT\nNOP'); step(10);
check('HLT with IF=1 and no timer stops the program (before: "wakes on interrupt")', [halt, IP, /else the program stops/.test(rowIn(GUIDE.instructions, 'HLT'))], [true, 0x102, true]);
check('the HLT row and tooltip say the handler runs only when its vector is set, as the engine does', [/handler when that vector is set; else the program stops/.test(rowIn(GUIDE.instructions, 'HLT')),
  /handler when that vector is set; else the program stops/.test(TIPS.HLT)], [true, true]);
check('the REP rows name forms that assemble (before: MOVS, STOS, LODS, CMPS, SCAS)', [/\((MOVS|STOS|LODS|CMPS|SCAS)[,)]/.test(GUIDE.instructions), /MOVSB\/W, STOSB\/W, LODSB\/W/.test(GUIDE.instructions)], [false, true]);
check('every conditional jump is in the guide\'s table (before: JNB and JNAE were not)', Array.from(KW).filter(function (w) {
  return /^J/.test(w) && w !== 'JMP' && !new RegExp('<code>[^<]*\\b' + w + '\\b').test(GUIDE.instructions);
}), []);
check('INT 25H is at 25H times 4, 94H, and the timer raises it once (before: "on overflow")', [INT_VEC_IR2, INT_VEC_IR2 * 4, /25H &times; 4 = 94H/.test(io),
  row('Timer')], [0x25, 0x94, true, 'Timer | UTIMER1 + UIRQEN | Fires INT 25H once when it counts down to 0, then stays at 0 until the next write']);
check('the guide names the run buttons as the page draws them (before: Back / Step / Forward)',
  [/<strong>&larr;<\/strong> \(Back\)/.test(GUIDE.overview), /<strong>&rarr;<\/strong> \(Fwd\)/.test(GUIDE.overview), /aria-label="Fwd, redo step">&#8594;/.test(readFile(TEST_ROOT + '/index.html'))], [true, true, true]);
check('PB3 (RD) is an output', row('PB3'), 'PB3 | RD | Out | ADC read enable (active low)');
check('the Arithmetic table\'s column says what its rows hold (before: Flags Affected beside descriptions)', /<th>Action and flags<\/th>/.test(GUIDE.instructions), true);
check('the guide says what Translate to ASM leaves out (before: "a line it does not translate", while it wrote a * 3 into a MOV)', /It reads what is inside <code>main<\/code>\. A line there that it cannot translate exactly, such as <code>a = a \* 3<\/code>, becomes a <code>;<\/code> comment, and so does every line of an <code>if<\/code>, an <code>else<\/code> or a loop with a condition; the status bar says how many there are\./.test(GUIDE.overview), true);
check('no note for the maintainers in the guide', /README/.test(all), false);
// kod-2 #8: each statement against the engine.
check('TEST with memory and no PTR is a word, as the guide says (before: it read as if PTR were needed)',
  [bytesOf('TEST [BX],1'), /or memory; <code>BYTE PTR<\/code> or <code>WORD PTR<\/code> gives the size in memory \(without one, a word\)/.test(GUIDE.instructions)], ['247,7,1,0', true]);
check('INCLUDE takes PATCALLS.INC alone; any other name is an error, said as such (before: PATCALLS.INC.BAK passed, OTHER.INC was "Unknown instruction")',
  [bytesOf('INCLUDE PATCALLS.INC'), bytesOf('INCLUDE PATCALLS.INC.BAK'), bytesOf('INCLUDE OTHER.INC'), /any other name after <code>INCLUDE<\/code> is an error/.test(all), /any other name is an error/.test(TIPS.INCLUDE)],
  ['', 'error: INCLUDE takes PATCALLS.INC only: its names are built in', 'error: INCLUDE takes PATCALLS.INC only: its names are built in', true, true]);
check('TONE stops with BX = 0 too, and the waits are during Run, as the guide and PATCALLS.INC say',
  [(all.match(/until <code>NOTOFF<\/code> or a <code>TONE<\/code> with BX = 0/g) || []).length,
    /\['WT1MS', 'waits 1 ms during Run'\]/.test(readFile(TEST_ROOT + '/app/editor/patcalls-inc.js')), /\['TONE', 'BX Hz \(0: off\), waits CX ms in Run; sim only'\]/.test(readFile(TEST_ROOT + '/app/editor/patcalls-inc.js'))], [2, true, true]);
check('UCRREG1 and UTIMER1 are said one way everywhere (before: three wordings, and "a write starts a count")',
  [/a write starts a count/.test(all + readFile(TEST_ROOT + '/app/editor/patcalls-inc.js')), /control register 1; the simulator ignores it|keeps the value and counts instructions/.test(all + readFile(TEST_ROOT + '/app/editor/patcalls-inc.js')),
    (all.match(/it counts down to 0 while <code>UIRQEN<\/code> bit 0 is set/g) || []).length,
    /\['UCRREG1', 'control register 1; kept, not used here'\][\s\S]*\['UTIMER1', 'timer 1; counts down while UIRQEN bit 0 = 1'\]/.test(readFile(TEST_ROOT + '/app/editor/patcalls-inc.js'))], [false, false, 2, true]);
check('PUSHA and POPA: each order said (before: one order for both)', /PUSHA pushes AX, CX, DX, BX, SP, BP, SI, DI; POPA pops them in reverse and skips SP/.test(GUIDE.instructions), true);
assemble('MOV AL,5\nOUT UTIMER1,AL\nMOV AL,01H\nOUT UIRQEN,AL\nL: JMP L'); step(400); assemble('NOP');
check('the segment note says that Assemble and Import stop Timer 1 and clear a pending interrupt, as they do', [timerEnabled, irqPending,
  /Assemble and Import set the four to 0080H and SP to FFF0H, stop Timer 1 and clear a pending interrupt\./.test(GUIDE.registers)], [0, 0, true]);
check('the segment note says what Reset does, and that SP is 0000H too before the first Assemble', [/Reset assembles the editor's text again, also after an Import; with an error in the text it changes no register/.test(GUIDE.registers),
  /the panel shows CS, ES and SP as 0000H/.test(GUIDE.registers)], [true, true]);


// The assignments: 28, PA01 to PA29, no PA18 (examples/manifest.json).
var MANIFEST = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json'));
var PAS = MANIFEST.filter(function (e) { return e.category === 'assignments'; }).map(function (e) { return +/pa(\d+)/.exec(e.file)[1]; });
check('the guide\'s count of the assignments is the folder\'s', [PAS.length, PAS.indexOf(18), PAS[0], PAS[PAS.length - 1], /The 28 lab assignments, PA01 to PA29 \(there is no PA18\)/.test(GUIDE.overview)], [28, -1, 1, 29, true]);

// The shortcut table is the manual's (docs/manual.md), row for row.
function mdRows(md) {
  var sec = md.split('\n## Keyboard shortcuts\n')[1].split('\n## ')[0];
  return sec.split('\n').filter(function (l) { return /^\| /.test(l) && !/^\| Key \|/.test(l); }).map(function (l) {
    return l.replace(/^\| | \|$/g, '').split(' | ').map(function (c) { return c.replace(/`/g, '').replace(/\s+/g, ' ').trim(); });
  });
}
var guideKeys = rows(GUIDE.overview.split('<h4>Keyboard Shortcuts</h4>')[1].split('<h4>')[0]).map(function (c) { return c.map(function (x) { return x.replace(/\s+/g, ' '); }); });
var readmeKeys = mdRows(readFile(TEST_ROOT + '/docs/manual.md'));
check('the guide\'s shortcut table is the manual\'s (before: 6 rows, no Ctrl+S, F8, Cmd+click, Ctrl+Shift+P)', JSON.stringify(guideKeys), JSON.stringify(readmeKeys));
check('the manual\'s table has the keys asked for', ['Ctrl+S', 'F8 / Shift+F8', 'Ctrl+Shift+P'].filter(function (k) { return !readmeKeys.some(function (r) { return r[0] === k; }); }), []);

// The How to use page: the speaker note's count of each example folder.
var howto = readFile(TEST_ROOT + '/howto/index.html');
var noteCounts = /assignments'ta (\d+), demos'ta (\d+), hardware'de (\d+), scripts'te (\d+) dosya/.exec(howto);
var byFolder = ['assignments', 'demos', 'hardware', 'scripts'].map(function (c) { return MANIFEST.filter(function (e) { return e.category === c; }).length; });
check('How to use counts each example folder as the manifest does (demos said 9)', noteCounts ? noteCounts.slice(1).map(Number) : null, byFolder);

// A column on screen, a character of the line
// charAtColumn and columnOfChar (app/editor/symbols.js), as posFromMouse and
// showTooltipAt (app/editor/features.js) use them with the editor's tab-size.
var T = '\tMOV\tAL,5\t; x';   // MOV at columns 8 to 10, AL at 16
check('a column inside the first tab is the tab', [charAtColumn(T, 0, 8), charAtColumn(T, 7, 8)], [0, 0]);
check('column 8 is MOV, not character 8 (before: the 5 of AL,5)', [charAtColumn(T, 8, 8), charAtColumn(T, 10, 8)], [1, 3]);
check('the second tab reaches column 16', [charAtColumn(T, 11, 8), charAtColumn(T, 15, 8), charAtColumn(T, 16, 8)], [4, 4, 5]);
check('past the end: the length', charAtColumn(T, 200, 8), T.length);
check('with no tab, the column is the character', [charAtColumn('MOV AX,BX', 4, 8), charAtColumn('', 3, 8)], [4, 0]);
check('a tab size of 4', [charAtColumn(T, 4, 4), charAtColumn(T, 8, 4), charAtColumn('ab\tc', 3, 4), charAtColumn('ab\tc', 4, 4)], [1, 5, 2, 3]);
check('where a character starts', [columnOfChar(T, 0, 8), columnOfChar(T, 1, 8), columnOfChar(T, 5, 8), columnOfChar('ab\tc', 3, 4)], [0, 8, 16, 4]);
check('past the end, one column a character', columnOfChar('a\t', 4, 8), 10);
// The other way round, on lines made with a fixed seed: every character's own
// columns give it back, and the columns run on without a gap.
var seed = 7, bad = 0;
// The high bits: the low ones of this generator repeat every few calls, so
// rnd(4) gave 0 each time in some runs (before: seed % n).
function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 12) % n; }
for (var k = 0; k < 300; k++) {
  var L = '', n = rnd(30), tab = [2, 4, 8][rnd(3)];
  for (var j = 0; j < n; j++) L += 'ab\t ;'[rnd(5)];
  for (var i = 0; i < L.length; i++) {
    var c0 = columnOfChar(L, i, tab), c1 = columnOfChar(L, i + 1, tab);
    for (var c = c0; c < c1; c++) if (charAtColumn(L, c, tab) !== i) bad++;
  }
  if (charAtColumn(L, columnOfChar(L, L.length, tab), tab) !== L.length) bad++;
}
check('300 lines: each column gives the character drawn there', bad, 0);

// The Tab key, Backspace in the blanks, the find mark and the ghost count a tab
// to the editor's tab-size (_tabSize, read from its CSS in app/editor/features.js),
// as the editor draws it; they had 8 written in (TAB_STOP, visualCol).
var MAIN = readFile(TEST_ROOT + '/app/main/editor.js');
var stopsAt = function (size) {
  return new Function('_tabSize', MAIN.slice(MAIN.indexOf('function tabStop()'), MAIN.indexOf('// Leading blanks taken back')) +
    '\nreturn { visCol: visCol, prevStop: prevStop, tabStop: tabStop };')(size);
};
var S4 = stopsAt(4), S8 = stopsAt(8), SU = stopsAt(undefined);
check('visCol and prevStop follow the tab-size', [S4.visCol('\tA'), S4.visCol('ab\t'), S4.prevStop(6), S8.visCol('\tA'), S8.prevStop(6), SU.tabStop()], [5, 4, 4, 9, 0, 8]);

// Breakpoints follow the text
// linesFollow (app/editor/analysis.js), which app/main/editor.js applies to the
// breakpoints at each change of the text: typing, a paste, Undo, Replace All, a
// change from the folder. They stayed on their line numbers.
var ANA = readFile(TEST_ROOT + '/app/editor/analysis.js');
var follow = new Function(ANA.slice(ANA.indexOf('const LIVE_SAME_MAX'), ANA.indexOf('// A change of the text since the last drawing')) + '\nreturn { linesFollow: linesFollow, lineMapper: lineMapper };')();
var linesFollow = follow.linesFollow, lineMapper = follow.lineMapper;
function J() { return Array.prototype.slice.call(arguments).join('\n'); }
var TXT = J('ORG 100H', 'MOV AL,1', 'ADD AL,2', 'OUT 90H,AL', 'HLT');
check('a line added above moves them down; one below leaves them',
  [linesFollow(TXT, J('ORG 100H', '; new', 'MOV AL,1', 'ADD AL,2', 'OUT 90H,AL', 'HLT'), [3, 4]), linesFollow(TXT, TXT + '\nNOP', [3, 4])], [[4, 5], [3, 4]]);
check('a line taken away above moves them up, and one on it goes',
  [linesFollow(TXT, J('ORG 100H', 'ADD AL,2', 'OUT 90H,AL', 'HLT'), [2, 3, 5])], [[2, 4]]);
check('a line moved down past a blank line (Alt+Down): each keeps its breakpoint, the blank one too',
  [2, 3].map(lineMapper(J('ORG 100H', 'MOV AL,1', '', 'HLT'), J('ORG 100H', '', 'MOV AL,1', 'HLT'))), [3, 2]);
check('an edited line keeps its breakpoint', linesFollow(TXT, J('ORG 100H', 'MOV AL,1', 'ADD AL,7', 'OUT 90H,AL', 'HLT'), [3]), [3]);
check('Enter at the start of a line moves it with its text, at the end leaves it',
  [linesFollow(TXT, J('ORG 100H', 'MOV AL,1', '', 'ADD AL,2', 'OUT 90H,AL', 'HLT'), [3]), linesFollow(TXT, J('ORG 100H', 'MOV AL,1', 'ADD AL,2', '        ', 'OUT 90H,AL', 'HLT'), [3])], [[4], [3]]);
check('in an edited run, the i-th old line goes to the i-th new one while there is one',
  [linesFollow(TXT, J('ORG 100H', 'A', 'B', 'C', 'OUT 90H,AL', 'HLT'), [2, 3, 4]), linesFollow(TXT, J('ORG 100H', 'A', 'HLT'), [2, 3, 4, 5])], [[2, 3, 5], [2, 3]]);
check('Replace All: the edited lines and those between them stay',
  linesFollow(J('mov al,1', 'x', 'mov al,1', 'y', 'mov al,1'), J('MOV AL,1', 'x', 'MOV AL,1', 'y', 'MOV AL,1'), [1, 2, 3, 4, 5]), [1, 2, 3, 4, 5]);
check('two places changed in one step (an Undo): the lines between them move too',
  linesFollow(J('a', 'x', 'b', 'y', 'c'), J('top', 'a', 'x', 'B', 'y', 'c'), [1, 2, 3, 4, 5]), [2, 3, 4, 5, 6]);
check('a paste of three lines above', linesFollow(TXT, J('ORG 100H', 'p1', 'p2', 'p3', 'MOV AL,1', 'ADD AL,2', 'OUT 90H,AL', 'HLT'), [2, 5]), [5, 8]);
check('no change, and a line past the end', [linesFollow(TXT, TXT, [5, 2, 5]), linesFollow(TXT, '; x\n' + TXT, [9])], [[2, 5], [10]]);
var BIG_A = [], BIG_B = [];
for (var q = 0; q < 250; q++) { BIG_A.push('a' + q); BIG_B.push('b' + q); }
check('more than 200 lines changed: the part is one run', linesFollow(BIG_A.join('\n'), BIG_B.slice(0, 240).join('\n'), [1, 240, 241, 250]), [1, 240]);
// Random edits of distinct lines, lines taken away or lines added (with both
// in one place it is an edited run, above): a breakpoint on a line still there
// is on the same text after, and none is on a line that went.
seed = 11; var wrongFollow = 0;
for (var r = 0; r < 300; r++) {
  var oldL = [], n0 = 1 + rnd(30), adding = rnd(2);
  for (var i = 0; i < n0; i++) oldL.push('L' + r + '_' + i);
  var newL = [], made = 0;
  oldL.forEach(function (l) { if (adding || rnd(4)) newL.push(l); if (adding && !rnd(4)) newL.push('N' + r + '_' + made++); });
  if (adding && !rnd(3)) newL.unshift('N' + r + '_top');
  if (!newL.length) newL.push(oldL[n0 - 1]);   // an empty text is one empty line: an edited run
  var bps = []; for (i = 1; i <= n0; i++) if (!rnd(3)) bps.push(i);
  var want = bps.map(function (b) { return newL.indexOf(oldL[b - 1]) + 1; }).filter(function (x) { return x > 0; });
  var got = linesFollow(oldL.join('\n'), newL.join('\n'), bps);
  if (JSON.stringify(got) !== JSON.stringify(want.sort(function (x, y) { return x - y; }))) wrongFollow++;
}
check('300 random edits: each kept line keeps its breakpoint, a removed one loses it', wrongFollow, 0);

// Breakpoints: app/main/editor.js's own code, in pages made of stubs
// A page is one workbench86 tab: its files, its tabs, the editor and the status
// bar. Pages made on one storage are tabs of one browser: ev() hands a page the
// storage event the others caused, and flush() runs what it left for later
// (Promise.resolve().then). draw() is updLn: the breakpoints follow the text
// first, then the line numbers are drawn.
var BP_SRC = MAIN.slice(MAIN.indexOf('\n// Breakpoint support\n'), MAIN.indexOf('\n// Init\n'));
var BP_ENV = ['localStorage', 'window', 'document', 'navigator', 'Promise', 'dynamicFiles', 'openTabs', 'ed', 'EX', 'EXTRA_FILES', 'isVirtualKey',
  'linesFollow', 'lineMapper', 'fsNotice', 'filesKept', 'updLn', 'sLog', 'followTab', 'followText', 'breakpoints', 'activeTabKey', 'currentFileType', 'runGen286', 'sLogFit', 'fsLost'];
var BP_API = ['bpFiles', 'bpRead', 'bpToggle', 'bpToggleHere', 'bpShow', 'bpFollowText', 'bpEdit', 'bpTextFrom', 'bpProgram', 'lineNow', 'bpSay', 'bpSayAgain',
  'bpRekey', 'bpFollow', 'bpCopy', 'bpDuplicate', 'bpFresh', 'bpRestored', 'bpDrop', 'bpLetGo', 'bpFolderFile', 'bpLinkOut'];
var BP_MAKE = new Function(BP_ENV.join(', '), BP_SRC + '\nreturn { ' + BP_API.map(function (n) { return n + ': ' + n; }).join(', ') +
  ', shown: function () { return breakpoints; }, front: function (k) { activeTabKey = k; }, ran: function (t, s) { followTab = t; followText = s; runGen286++; }' +
  ', past: function () { return bpAsm ? bpAsm.chain.seen.size : 0; } };');
var BP_KEY = 'workbench86_breakpoints';
function bpStore(list) {
  var m = {}, s = { full: false };
  s.getItem = function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; };
  s.setItem = function (k, v) { if (s.full) throw new Error('QuotaExceededError'); m[k] = String(v); };
  s.removeItem = function (k) { delete m[k]; };
  s.list = function () { return JSON.parse(m[BP_KEY] || '[]').map(function (e) { return [e[0], e[1]]; }); };
  if (list) m[BP_KEY] = JSON.stringify(list);
  return s;
}
function sorted(s) { return Array.from(s || []).sort(function (a, b) { return a - b; }); }
var BP_EX = { EX1: J('ORG 100H', 'MOV AL,1', 'ADD AL,2', 'OUT 90H,AL', 'MOV AH,4', 'INT 28H') };
function bpPage(store, files) {
  var later = [], onStorage = null;
  var p = { files: files.map(function (f) { return { name: f[0], content: f[1] }; }), tabs: [], ed: { value: '', selectionStart: 0 },
    kept: true, said: [], notices: [], drawn: [], log: { textContent: 'Ready.' }, front: null };
  p.draw = function () { if (!p.api) return; p.api.bpFollowText(); p.api.bpSayAgain(); p.drawn = sorted(p.api.shown()); };
  p.api = BP_MAKE(store, { addEventListener: function (t, fn) { if (t === 'storage') onStorage = fn; } },
    { getElementById: function (id) { return id === 'log' ? p.log : null; } }, { platform: 'MacIntel' },
    { resolve: function () { return { then: function (fn) { later.push(fn); } }; } },
    p.files, p.tabs, p.ed, BP_EX, [], function (k) { return /^virtual:/.test(k); }, linesFollow, lineMapper,
    function (m) { p.notices.push(m); }, function () { return p.kept; }, p.draw,
    function (m, err, keep) { p.log.textContent = m; p.said.push(m); p.red = !!err; p.keep = !!keep; }, null, null, new Set(), null,
    function () { return /\.(c|cpp|py|java|go)$/.test(p.front) ? 'c' : /\.md$/i.test(p.front) ? 'md' : 'asm'; }, 0,
    function (forms, more, err, keep) { p.log.textContent = forms[0]; p.said.push(forms[0]); p.fit = [forms, more]; p.red = !!err; p.keep = !!keep; },
    function (kind) { p.notices.push(kind); });
  p.ev = function (k) { onStorage({ key: k === undefined ? BP_KEY : k }); };   // null: the storage was cleared
  p.flush = function () { while (later.length) later.shift()(); };
  p.tab = function (k) { return p.tabs.filter(function (t) { return t.key === k; })[0]; };
  p.file = function (k) { return p.files.filter(function (f) { return f.name === k; })[0]; };
  p.set = function (k) { return sorted(p.api.bpFiles.get(k)); };
  p.last = function () { return p.said[p.said.length - 1]; };
  // A tab of the file in front, as showTab does.
  p.open = function (key) {
    if (p.front !== null && p.front !== key && p.tab(p.front)) p.tab(p.front).content = p.ed.value;
    var t = p.tab(key);
    if (!t) { t = { key: key, content: p.file(key) ? p.file(key).content : BP_EX[key] }; p.tabs.push(t); }
    p.front = key; p.api.front(key); p.api.bpShow(key); p.ed.value = t.content; p.draw();
  };
  p.close = function () { p.tabs.splice(p.tabs.indexOf(p.tab(p.front)), 1); p.front = null; p.api.front(null); p.api.bpShow(null); };
  // An edit of the file in front.
  p.type = function (text) { p.ed.value = text; p.tab(p.front).content = text; if (p.file(p.front)) p.file(p.front).content = text; p.draw(); };
  // A rename or a move (fileRekey, then fileKeyFollow; from another tab: fsFollow).
  p.rename = function (from, to, other) {
    if (p.file(from)) p.file(from).name = to;
    if (p.tab(from)) p.tab(from).key = to;
    if (p.front === from) { p.front = to; p.api.front(to); }
    if (other) p.api.bpFollow(function () { p.api.bpRekey(from, to); }); else p.api.bpRekey(from, to);
    p.flush();
  };
  return p;
}
var R = J('ORG 100H', 'START: MOV CX,3', 'L1: ADD AX,1', 'ADC BX,0', 'LOOP L1', 'HLT');

var st = bpStore(), A = bpPage(st, [['r.asm', R]]), B = bpPage(st, [['r.asm', R]]);
A.open('r.asm'); B.open('r.asm');
A.api.bpToggle(4); B.ev();
check('a breakpoint set in one tab is drawn in the other', [A.drawn, B.drawn, st.list()], [[4], [4], [['r.asm', [4]]]]);
A.rename('r.asm', 'r2.asm'); B.ev(); B.rename('r.asm', 'r2.asm', true);
var B2 = bpPage(st, [['r2.asm', R]]), A2 = bpPage(st, [['r2.asm', R]]);
A2.open('r2.asm'); B2.open('r2.asm'); A2.rename('r2.asm', 'r3.asm'); A2.api.bpToggle(6); B2.rename('r2.asm', 'r3.asm', true); B2.ev();
check('renamed in one tab: the other draws the breakpoint it keeps, the event first or last, and writes nothing over the first tab\'s (before: kept, not drawn, and a click there took it away in both)',
  [B.drawn, B.set('r2.asm'), B.set('r.asm'), B2.drawn, st.list()], [[4], [4], [], [4, 6], [['r3.asm', [4, 6]]]]);
var st3 = bpStore([['b.asm', [2, 3]]]), C = bpPage(st3, [['a.asm', R]]);
C.open('a.asm'); C.rename('a.asm', 'b.asm');
check('renamed onto a name an older build left lines for: none (before: those lines, kept but not drawn)', [C.drawn, C.set('b.asm'), st3.list()], [[], [], []]);

var D = bpPage(bpStore(), []);
D.open('EX1'); D.api.bpToggle(2); D.api.bpToggle(4);
D.files.push({ name: 'my-ex1.asm', content: BP_EX.EX1 }); D.api.bpFresh('my-ex1.asm'); D.api.bpDuplicate('EX1', 'my-ex1.asm'); D.open('my-ex1.asm');
check('Make an editable copy and Duplicate: the copy starts with the original\'s, which keeps them (before: none)', [D.drawn, D.set('EX1')], [[2, 4], [2, 4]]);
var E = bpPage(bpStore(), []);
E.open('EX1'); E.api.bpToggle(3);
// The first edit of an example (copyOnEdit, app/files/save.js): its tab becomes the copy's.
E.ed.value = '; top\n' + BP_EX.EX1; E.tab('EX1').key = 'ex1.asm'; E.front = 'ex1.asm'; E.api.front('ex1.asm');
E.files.push({ name: 'ex1.asm', content: E.ed.value }); E.api.bpFresh('ex1.asm'); E.api.bpCopy('EX1', 'ex1.asm'); E.draw();
check('the copy an edit makes takes them, moved with that edit, and the example keeps its own', [E.drawn, E.set('EX1')], [[4], [3]]);

var st4 = bpStore(), F = bpPage(st4, []);
F.kept = false; F.open('EX1'); F.api.bpToggle(6); F.type('; a\n; b\n' + BP_EX.EX1);
var F2 = bpPage(st4, []); F2.open('EX1');
check('an example edited while files are not kept: its lines move here and are stored for its own text (before: a reload put them past its end)',
  [F.drawn, st4.list(), F2.drawn], [[8], [['EX1', [6]]], [6]]);

var G0 = J('ORG 100H', 'MOV AL,1', 'MOV BL,2', 'NOP', 'MOV CL,3', 'HLT'), G1 = J('; new 1', '; new 2', G0);
// A change of the bound folder read in a tab where the file is not in front (fdTake, app/files/folder-io.js).
function fdTakeIn(p, key, text) { var t = p.tab(key); p.api.bpEdit(key, t ? t.content : p.file(key).content, text); if (t) t.content = text; p.file(key).content = text; }
function twoFolderTabs() {
  var s = bpStore(), a = bpPage(s, [['g.asm', G0], ['h.asm', 'NOP']]), b = bpPage(s, [['g.asm', G0], ['h.asm', 'NOP']]);
  a.open('g.asm'); a.api.bpToggle(3); a.api.bpToggle(5); b.ev(); b.open('g.asm'); a.open('h.asm'); b.open('h.asm');
  return [s, a, b];
}
var T5 = twoFolderTabs();
fdTakeIn(T5[1], 'g.asm', G1); T5[2].ev(); fdTakeIn(T5[2], 'g.asm', G1); T5[1].ev();
var U5 = twoFolderTabs();
fdTakeIn(U5[1], 'g.asm', G1); fdTakeIn(U5[2], 'g.asm', G1); U5[2].ev(); U5[1].ev();
check('a folder change read in two tabs moves them once, whichever reads first (before: twice, onto MOV CL,3 and HLT)',
  [T5[1].set('g.asm'), T5[2].set('g.asm'), T5[0].list(), U5[2].set('g.asm'), U5[0].list()], [[5, 7], [5, 7], [['g.asm', [5, 7]]], [5, 7], [['g.asm', [5, 7]]]]);

// A tab sets one more breakpoint after its folder change; the other tab, whose
// folder change comes later, takes them all.
var W5 = twoFolderTabs();
fdTakeIn(W5[1], 'g.asm', G1); W5[1].open('g.asm'); W5[1].api.bpToggle(8); W5[2].ev(); fdTakeIn(W5[2], 'g.asm', G1);
check('a breakpoint set after the change in one tab is kept in the other (before: the other moved its own, and that one was lost)', [W5[2].set('g.asm'), W5[0].list()], [[5, 7, 8], [['g.asm', [5, 7, 8]]]]);

var st6 = bpStore(), A6 = bpPage(st6, [['lab/a.asm', G0]]), B6 = bpPage(st6, [['lab/a.asm', G0]]);
A6.open('lab/a.asm'); A6.api.bpToggle(3); B6.ev(); B6.open('lab/a.asm');
// Stop using the folder (folderDisconnect, app/files/folder.js): the tab closes, bpLetGo, then fileKeyForget.
A6.close(); A6.api.bpLetGo('lab/a.asm'); A6.files.length = 0; A6.api.bpDrop('lab/a.asm'); A6.flush(); B6.ev();
var letGo = [st6.list(), B6.drawn];
// The folder bound again (fdApply): the same text takes them back.
A6.files.push({ name: 'lab/a.asm', content: G0 }); A6.api.bpFolderFile('lab/a.asm', G0); A6.open('lab/a.asm');
var again = A6.drawn;
var H6 = bpPage(st6, []);
H6.files.push({ name: 'lab/a.asm', content: G1 }); H6.api.bpFolderFile('lab/a.asm', G1);
check('a folder let go keeps its files\' breakpoints stored, another tab keeps them, binding it again brings them back; a changed file does not take them (before: dropped everywhere)',
  [letGo, again, H6.set('lab/a.asm'), st6.list()], [[[['lab/a.asm', [3]]], [3]], [3], [], []]);
A6.api.bpDrop('lab/a.asm');
check('deleting a file still drops them', [A6.drawn, A6.set('lab/a.asm')], [[], []]);

var O = bpPage(bpStore(), [['x.asm', G0]]);
O.open('x.asm'); O.api.bpToggle(3); O.api.bpToggle(4);
// Open (app/main/editor.js): Replace answered OK, then the file takes the new text.
var NEWX = J('; h1', '; h2', '; h3', G0);
O.api.bpEdit('x.asm', O.ed.value, NEWX); O.file('x.asm').content = O.tab('x.asm').content = NEWX; O.ed.value = NEWX; O.open('x.asm');
check('Open over a file of My files: its breakpoints follow to the new text (before: lines 3 and 4 of it, two comments)', O.drawn, [6, 7]);

var st9 = bpStore([['x.asm', [2, 3]]]), W = bpPage(st9, []);
W.kept = false;
W.files.push({ name: 'x.asm', content: G0 }); W.api.bpFresh('x.asm'); W.open('x.asm');
var fresh = W.drawn;
W.api.bpToggle(5);
// The saved files are back late; the saved x.asm takes the name x-2.asm (fsStart, app/files/store.js).
W.kept = true; W.files.push({ name: 'x-2.asm', content: G0 }); W.api.bpRestored(new Map([['x.asm', 'x-2.asm']]));
check('a saved file renamed after a late restore takes its own breakpoints, and the new file keeps its own (before: the new file\'s)',
  [fresh, W.set('x-2.asm'), W.drawn, st9.list()], [[], [2, 3], [5], [['x.asm', [5]], ['x-2.asm', [2, 3]]]]);

var st10 = bpStore(), Q = bpPage(st10, [['q.asm', G0]]), Q2 = bpPage(st10, [['z.asm', G0]]);
Q.open('q.asm'); Q2.open('z.asm');
st10.full = true; Q.api.bpToggle(2); Q.api.bpToggle(3); Q.close();
st10.full = false; Q2.api.bpToggle(4); Q.ev(); Q.open('q.asm');
var full = [Q.notices.length, Q.drawn, st10.list()];
Q.api.bpToggle(6);
check('storage full: said once, the lines stay when another tab writes, and the next write that works stores them (before: not said, and gone at that write)',
  [full, st10.list()], [[1, [2, 3], [['z.asm', [4]]]], [['z.asm', [4]], ['q.asm', [2, 3, 6]]]]);

var st11 = bpStore(), A11 = bpPage(st11, [['x.asm', G0]]), B11 = bpPage(st11, [['x.asm', G0]]);
A11.open('x.asm'); B11.open('x.asm'); A11.api.bpToggle(4); A11.api.bpToggle(6); B11.ev();
A11.close(); A11.files.length = 0; A11.api.bpDrop('x.asm'); B11.ev();
var deleted = [B11.drawn, st11.list()];
B11.type(B11.ed.value + '\nNOP'); A11.ev();
check('deleted in another tab and open here: the lines stay, and the change that brings the file back brings them (before: gone at once)',
  [deleted, st11.list()], [[[4, 6], []], [['x.asm', [4, 6]]]]);

var st12 = bpStore(), A12 = bpPage(st12, [['w.asm', R]]), B12 = bpPage(st12, [['w.asm', R]]);
A12.open('w.asm'); B12.open('w.asm'); A12.api.bpToggle(3); A12.api.bpToggle(5); B12.ev();
var R3 = J('; 1', '; 2', '; 3', R);
A12.type(R3); B12.ev();
var waiting = B12.drawn;
// The text comes (fsAdopt, app/files/sync.js): bpTextFrom, then setFileText.
B12.api.bpTextFrom('w.asm', R3); B12.file('w.asm').content = B12.tab('w.asm').content = R3; B12.ed.value = R3; B12.draw();
check('another tab\'s edit: the moved lines wait here for its text (before: drawn on the old text, 3 lines down, until it came)', [waiting, B12.drawn], [[3, 5], [6, 8]]);

// The stop of a Run (bpStop, app/main/sim.js) and the line of IP after an edit.
var V = bpPage(bpStore(), [['s.asm', R]]);
V.open('s.asm'); V.api.ran({ key: 's.asm' }, R); V.api.bpSay(4);
var said = [V.last()];
V.type(J('; a', '; b', R)); said.push(V.last());
V.type(J('; a', '; b', R.replace('ADC BX,0\n', ''))); said.push(V.last());
V.log.textContent = 'Assembled 5 instructions'; V.type(R); said.push(V.log.textContent);
check('the status of a stop names the line as it is now, and says when it was deleted (before: the old number)',
  said, ['Breakpoint: line 4', 'Breakpoint: line 6', 'Breakpoint: its line was deleted since Assemble', 'Assembled 5 instructions']);
var ASM_T = J('ORG 100H', 'MOV AL,1', 'ADD AL,2', 'OUT 90H,AL', 'HLT'), NOW_T = J('ORG 100H', '; new', 'MOV AL,1', 'ADD AL,7', 'HLT');
V = bpPage(bpStore(), [['f.asm', ASM_T]]);
V.open('f.asm'); V.api.ran({ key: 'f.asm' }, ASM_T); V.type(NOW_T); V.api.bpToggle(3); V.api.bpToggle(4); V.api.bpToggle(5);
check('after an edit: the program\'s lines 2 to 5 are now at 3, 4, gone, 5; the breakpoints on 3, 4, 5 stop at its lines 2, 3, 5',
  [[1, 2, 3, 4, 5].map(V.api.lineNow), sorted(V.api.bpProgram())], [[1, 3, 4, 0, 5], [2, 3, 5]]);
V.type(ASM_T);
check('no edit: the same lines', [[1, 2, 3, 4, 5].map(V.api.lineNow), sorted(V.api.bpProgram())], [[1, 2, 3, 4, 5], [2, 3, 5]]);
// A line moved since Assemble (the two lines swapped): the Run stops at its
// instruction, and lineNow, which the status and the bar use, names the line
// the breakpoint is on. Then random edits: lines taken away, added, moved,
// swapped and copied.
var SW0 = J('ORG 100H', 'START: MOV CX,3', 'MOV AX,0', 'L1: ADD AX,1', 'ADC BX,0', 'NOP', 'LOOP L1', 'MOV DX,AX', 'NOP', 'HLT');
var SW1 = J('ORG 100H', 'START: MOV CX,3', 'MOV AX,0', 'L1: ADD AX,1', 'ADC BX,0', 'LOOP L1', 'NOP', 'MOV DX,AX', 'NOP', 'HLT');
V = bpPage(bpStore(), [['sw.asm', SW0]]);
V.open('sw.asm'); V.api.ran({ key: 'sw.asm' }, SW0); V.type(SW1); V.api.bpToggle(7);
check('a line moved since Assemble: the stop names the line it is on now (before: line 6, LOOP L1, and no bar)', sorted(V.api.bpProgram()).map(V.api.lineNow), [7]);
// The run map belongs to one Assemble. A line added since and Assembled again
// stops at once, also after the next edit; another file assembled with the
// same text starts its own map, also when its first change comes from another
// tab (bpTextFrom), not from the steps of the file assembled before.
var X3 = J('ORG 100H', 'MOV AL,1', 'HLT'), Y3 = J('ORG 100H', 'MOV AL,1', 'NOP', 'HLT');
var V3 = bpPage(bpStore(), [['g.asm', X3]]);
V3.open('g.asm'); V3.api.ran({ key: 'g.asm' }, X3); V3.type(Y3); V3.api.bpToggle(3);
var p3 = [sorted(V3.api.bpProgram())];
V3.api.ran({ key: 'g.asm' }, Y3); p3.push(sorted(V3.api.bpProgram()));
V3.type(Y3 + '\nNOP'); p3.push(sorted(V3.api.bpProgram()));
check('a line added since Assemble stops nowhere, then at once after the next Assemble, also after an edit below it', p3, [[], [3], [3]]);
var L3 = J('L1', 'L2', 'L3');
V3 = bpPage(bpStore(), [['a.asm', L3], ['b.asm', L3]]);
V3.open('a.asm'); V3.api.ran({ key: 'a.asm' }, L3); V3.type(J('L2', 'L3')); V3.api.lineNow(1);
V3.open('b.asm'); V3.api.ran({ key: 'b.asm' }, L3); V3.api.bpToggle(1);
V3.ed.value = J('L1', 'L2', 'L3', 'L4'); V3.tab('b.asm').content = V3.ed.value; V3.file('b.asm').content = V3.ed.value; V3.api.bpTextFrom('b.asm', V3.ed.value);
check('another file assembled with the same text, changed from another tab: its own map (before the check of the Assemble, a.asm\'s steps: no stop)', sorted(V3.api.bpProgram()), [1]);
// What the line numbers show is what a Run stops at (tarayici-2 #1). The
// breakpoints are set on the program's lines, then the text changes one step
// at a time, as typing, a cut and a paste come: each line shown stops at the
// instruction of the line it was set on, and the status and the bar name that
// line (lineNow). Before, Run took the text back to the assembled one in one
// diff, which after a move or a copy kept other lines than the steps had: it
// went past a breakpoint it showed.
seed = 23; var runWrong = 0, runMissed = 0;
for (r = 0; r < 300; r++) {
  var src = [], len = 3 + rnd(12);
  for (i = 0; i < len; i++) src.push(['NOP', 'INC AX', 'DEC BX', 'L' + i + ': NOP'][rnd(4)]);
  V.type(src.join('\n')); V.api.ran({ key: 'sw.asm' }, src.join('\n'));
  sorted(V.api.shown()).forEach(function (b) { V.api.bpToggle(b); });
  var want = new Set();
  for (i = 1; i <= len; i++) if (rnd(2)) { V.api.bpToggle(i); want.add(i); }
  var now = src.slice(), edits = 1 + rnd(3);
  for (var e = 0; e < edits; e++) {
    var at = rnd(now.length), kind = rnd(6);
    if (kind === 0 && now.length > 1) now.splice(at, 1);
    else if (kind === 1) now.splice(at, 0, 'NEW' + e);
    else if (kind === 2 && at + 1 < now.length) { var sw = now[at]; now[at] = now[at + 1]; now[at + 1] = sw; }
    else if (kind === 3) now.splice(rnd(now.length + 1), 0, now[at]);
    else if (kind === 4 && now.length > 1) { var cut = now.splice(at, 1)[0]; V.type(now.join('\n')); now.splice(rnd(now.length + 1), 0, cut); }
    else { var mv = now.splice(at, 1)[0]; now.splice(rnd(now.length + 1), 0, mv); }
    V.type(now.join('\n'));
  }
  var stops = sorted(V.api.bpProgram()), shown = sorted(V.api.shown());
  if (stops.some(function (n) { return !want.has(n); })) runWrong++;
  if (JSON.stringify(sorted(stops.map(V.api.lineNow))) !== JSON.stringify(shown)) runMissed++;
}
check('300 rounds of edits after Assemble: a Run stops only at the lines the breakpoints were set on, and at the instruction of each line shown, which the status names (before: it went past some)',
  [runWrong, runMissed], [0, 0]);
// Undo and Redo (tarayici-3 #1). A line deleted or cut and brought back by
// Undo, while the file has another change since Assemble, is the line it was:
// a breakpoint set on it stops there, and the line of IP and the bytes column
// find it. Before, the step back made it a new line, and Run passed it.
var U13 = J('; bp test', 'ORG 0100H', 'MOV AX,1', 'MOV BX,2', 'MOV CX,3', 'MOV DX,4', 'ADD AX,BX', 'ADD CX,DX', 'INC AX', 'INC BX', 'INC CX', 'INC DX', 'HLT');
function undoPage(name) { var p = bpPage(bpStore(), [[name, U13]]); p.open(name); p.api.ran({ key: name }, U13); return p; }
function without(t, n) { return t.split('\n').filter(function (l, k) { return k !== n - 1; }).join('\n'); }
var uA = undoPage('u1.asm'), noted = U13.split('\n');
' (my notes)'.split('').forEach(function (c) { noted[0] += c; uA.type(noted.join('\n')); });
var withNote = noted.join('\n');
uA.type(without(withNote, 5)); uA.type(withNote); uA.api.bpToggle(5);   // Home, Shift+Down, Backspace on line 5; Cmd+Z; F9
var uB = undoPage('u4.asm'), withX = U13.replace('; bp test', '; bp test x');
uB.type(withX); uB.type(without(withX, 8)); uB.type(withX); uB.api.bpToggle(8);   // Cmd+X on line 8, Cmd+Z, a click on 8
var cutBack = [uB.drawn, sorted(uB.api.bpProgram()), uB.api.lineNow(8)];
uB.type(without(withX, 8)); var redone = [uB.drawn, sorted(uB.api.bpProgram()), uB.api.lineNow(8)];   // Cmd+Shift+Z
uB.type(withX); var undone = [uB.drawn, uB.api.lineNow(8)];
var uC = undoPage('u5.asm'), longer = withX;   // the cut, 40 more texts typed elsewhere, all undone (past the 32 texts kept)
uC.type(withX); uC.type(without(withX, 8));
for (i = 0; i < 40; i++) { longer = without(withX, 8).replace('; bp test x', '; bp test x' + new Array(i + 2).join('y')); uC.type(longer); }
uC.type(without(withX, 8)); uC.type(withX); uC.api.bpToggle(8);
check('a line deleted or cut, then brought back by Undo while the file has another change: its breakpoint stops there, and the line of IP finds it; Redo takes it away again, also after 40 texts (before: no stop, no bar)',
  [[uA.drawn, sorted(uA.api.bpProgram()), uA.api.lineNow(5)], cutBack, redone, undone, [uC.drawn, sorted(uC.api.bpProgram()), uC.api.lineNow(8)]],
  [[[5], [5], 5], [[8], [8], 8], [[], [], 0], [[], 8], [[8], [8], 8]]);
// Random runs of edits with Undo and Redo of them. Each line is known by the
// line of the assembled text it came from (0: typed since); a Run stops at that
// line's instruction for each breakpoint shown on one, at no other, and the
// line of IP names it. The texts are all different, so the text alone decides
// what the line is.
// The text another tab saved comes (fsAdopt, app/files/sync.js): bpTextFrom, then setFileText.
function adopt(p, name, t) { p.api.bpTextFrom(name, t); p.file(name).content = p.tab(name).content = t; p.ed.value = t; p.draw(); }
function undoFuzz(pages, rounds) {
  var A = pages[0], wrong = 0, n = 0;
  for (var r = 0; r < rounds; r++) {
    var lines = [], len = 4 + rnd(10), name = A.front;
    for (i = 0; i < len; i++) lines.push({ t: 'MOV AX,' + (r * 100 + i) + 'H', id: i + 1 });
    var text = function () { return lines.map(function (l) { return l.t; }).join('\n'); };
    var asm = pages[pages.length - 1];
    A.type(text());
    if (asm !== A) { A.api.bpLinkOut([{ name: name, content: text() }]); adopt(asm, name, text()); }
    asm.api.ran({ key: name }, text());
    sorted(A.api.shown()).forEach(function (b) { A.api.bpToggle(b); });
    pages.forEach(function (p) { p.ev(); });
    var undo = [], redo = [], ops = 5 + rnd(25);
    for (var o = 0; o < ops; o++) {
      var k = rnd(lines.length), kind = rnd(9), snap = lines.map(function (l) { return { t: l.t, id: l.id }; });
      if (kind === 0) lines[k].t += ' ;' + (n++);
      else if (kind === 1) lines.splice(k, 0, { t: 'NOP ;n' + (n++), id: 0 });
      else if (kind === 2 && lines.length > 2) lines.splice(k, 1);
      else if (kind === 3 && k + 1 < lines.length) { var s = lines[k]; lines[k] = lines[k + 1]; lines[k + 1] = s; }
      else if ((kind === 4 || kind === 5) && undo.length) { redo.push(snap); lines = undo.pop(); }
      else if (kind === 6 && redo.length) { undo.push(snap); lines = redo.pop(); }
      else { A.api.bpToggle(k + 1); continue; }
      if (kind < 4) { undo.push(snap); redo = []; }
      A.type(text());
      if (pages.length > 1 && rnd(3) === 0) {   // the save: the other tab reads the text
        A.api.bpLinkOut([{ name: name, content: text() }]); asm.ev(); adopt(asm, name, text());
      }
      if (asm !== A && asm.ed.value !== text()) continue;
      var want = sorted(asm.api.shown()).map(function (j) { return lines[j - 1].id; }).filter(Boolean);
      var got = sorted(asm.api.bpProgram());
      if (JSON.stringify(got) !== JSON.stringify(sorted(want)) || got.some(function (q) { var ln = asm.api.lineNow(q); return !ln || lines[ln - 1].id !== q; })) wrong++;
    }
  }
  return wrong;
}
// Two tabs, one file, a line edited and a copy of its old text put below it
// at once (kod-3 #3): the tab that assembled gets the text after the save
// delay, in one, with the steps the other tab took (bpLinkOut, then
// bpTextFrom). Before, it took the text in one diff: the copy was the old
// line, the edited one was new, and Run passed the breakpoint shown on it.
var K5 = J('ORG 0100H', 'MOV AL,1', 'MOV AL,2', 'MOV AL,3', 'MOV AL,4', 'HLT'), K5b = J('ORG 0100H', 'MOV AL,1', 'MOV AL,9', 'MOV AL,3', 'MOV AL,4', 'HLT');
var K5c = J('ORG 0100H', 'MOV AL,1', 'MOV AL,9', 'MOV AL,2', 'MOV AL,3', 'MOV AL,4', 'HLT');
var st5 = bpStore(), A5 = bpPage(st5, [['k.asm', K5]]), B5 = bpPage(st5, [['k.asm', K5]]);
A5.open('k.asm'); B5.open('k.asm'); B5.api.ran({ key: 'k.asm' }, K5); B5.api.bpToggle(3); A5.ev();
A5.type(K5b); A5.type(K5c); A5.api.bpLinkOut([{ name: 'k.asm', content: K5c }]); B5.ev(); adopt(B5, 'k.asm', K5c);
check('two tabs: a line edited and a copy of its old text put below it, the text saved: the tab that assembled stops at the line it shows (before: no stop)',
  [B5.drawn, sorted(B5.api.bpProgram()), B5.api.lineNow(3), B5.api.lineNow(4)], [[3], [3], 3, 5]);
// The last breakpoint taken away in one tab goes in the other (before: the
// other tab took it for a delete of the file, kept it, and its next change
// stored it again).
var stRm = bpStore(), Arm = bpPage(stRm, [['x.asm', R]]), Brm = bpPage(stRm, [['x.asm', R]]);
Arm.open('x.asm'); Brm.open('x.asm'); Arm.api.bpToggle(4); Brm.ev(); var rm1 = Brm.drawn;
Arm.api.bpToggle(4); Brm.ev(); var rm2 = [Brm.drawn, stRm.list()];
Arm.api.bpToggle(4); Brm.ev(); var rm3 = Brm.drawn;
Arm.type(R.replace('ADC BX,0\n', '')); Brm.ev(); adopt(Brm, 'x.asm', R.replace('ADC BX,0\n', ''));
check('the last breakpoint taken away in one tab, by a click or with its line, goes in the other too, and stays gone',
  [rm1, rm2, rm3, Arm.drawn, Brm.drawn, stRm.list()], [[4], [[], [['x.asm', []]]], [4], [], [], [['x.asm', []]]]);
// Folder let go in one of two tabs, then bound again (tarayici-3 #5): the
// other tab gets the file back from My files (fsAdopt) and takes the lines
// stored for that very text. Before, it showed none, and its next breakpoint
// was stored over them.
var st15e = bpStore(), A15e = bpPage(st15e, [['lab/a.asm', G0]]), B15e = bpPage(st15e, [['lab/a.asm', G0]]);
A15e.open('lab/a.asm'); A15e.api.bpToggle(4); A15e.api.bpToggle(6); B15e.ev();
A15e.close(); A15e.api.bpLetGo('lab/a.asm'); A15e.files.splice(0, 1); A15e.api.bpDrop('lab/a.asm'); A15e.flush();
B15e.files.splice(0, 1); B15e.api.bpFollow(function () { B15e.api.bpDrop('lab/a.asm'); }); B15e.flush();
A15e.files.push({ name: 'lab/a.asm', content: G0 }); A15e.api.bpFolderFile('lab/a.asm', G0); A15e.open('lab/a.asm');
B15e.files.push({ name: 'lab/a.asm', content: G0 }); B15e.api.bpTextFrom('lab/a.asm', G0); B15e.open('lab/a.asm'); var b15e = B15e.drawn;
B15e.api.bpToggle(2); A15e.ev();
check('a folder let go in one tab and bound again: the other tab gets the file back with its breakpoints, and the next one adds to them (before: none there, and its next one replaced them)',
  [b15e, B15e.drawn, A15e.drawn, st15e.list()], [[4, 6], [2, 4, 6], [2, 4, 6], [['lab/a.asm', [2, 4, 6]]]]);
seed = 41;
var fz1 = bpPage(bpStore(), [['fz.asm', '']]); fz1.open('fz.asm');
var fzSt = bpStore(), fzA = bpPage(fzSt, [['fz.asm', '']]), fzB = bpPage(fzSt, [['fz.asm', '']]); fzA.open('fz.asm'); fzB.open('fz.asm');
check('random edits with Undo and Redo, in the tab that assembled and in another one that gets the text as it is saved: a Run stops at the line of each breakpoint shown, and only there (before: past lines brought back by Undo; in two tabs, past a line edited, then a copy put below it)',
  [undoFuzz([fz1], 200), undoFuzz([fzA, fzB], 200)], [0, 0]);
// How the steps find a line again. A block of 300 lines deleted and brought
// back by Undo is the program's again (the text is the assembled one, so the
// map is the plain one). Lines brought back between the same two lines are
// found by their text, in order, blank ones left out: one out of order is a
// line added since, as a pasted one is. Only the last 32 texts are kept.
var BIG = ['ORG 0100H'];
for (i = 1; i <= 400; i++) BIG.push('MOV AX,' + i + 'H');
BIG = J(BIG.join('\n'), 'HLT');
var bg = bpPage(bpStore(), [['big.asm', BIG]]);
bg.open('big.asm'); bg.api.ran({ key: 'big.asm' }, BIG);
bg.type(BIG.split('\n').filter(function (l, k) { return k < 50 || k >= 350; }).join('\n')); bg.type(BIG); bg.api.bpToggle(100);
var bigBack = [bg.drawn, sorted(bg.api.bpProgram()), bg.api.lineNow(100)];
for (i = 0; i < 50; i++) bg.type(BIG.replace('MOV AX,1H', 'MOV AX,1H ;' + i));
var OR0 = J('ORG 0100H', 'MOV AL,1', 'MOV AL,2', 'MOV AL,3', 'MOV AL,4', 'HLT'), orp = bpPage(bpStore(), [['o.asm', OR0]]);
orp.open('o.asm'); orp.api.ran({ key: 'o.asm' }, OR0);
orp.type(J('ORG 0100H', 'MOV AL,1', 'MOV AL,4', 'HLT')); orp.type(J('ORG 0100H', 'MOV AL,1', 'MOV AL,3', 'MOV AL,2', 'MOV AL,4', 'HLT'));
orp.api.bpToggle(3); orp.api.bpToggle(4);
var BL0 = J('ORG 0100H', 'MOV AL,1', 'MOV AL,2', '', 'MOV AL,4', 'HLT'), blp = bpPage(bpStore(), [['b.asm', BL0]]);
blp.open('b.asm'); blp.api.ran({ key: 'b.asm' }, BL0);
blp.type(J('ORG 0100H', 'MOV AL,1', 'MOV AL,4', 'HLT')); blp.type(J('ORG 0100H', 'MOV AL,1', '', 'MOV AL,2', 'MOV AL,4', 'HLT')); blp.api.bpToggle(4);
check('300 lines deleted and brought back by Undo: the program\'s lines; lines brought back in another order: the one in order only; a blank line brought back with them does not hide one; 32 texts kept',
  [bigBack, bg.api.past() <= 32, [orp.drawn, sorted(orp.api.bpProgram())], [blp.drawn, sorted(blp.api.bpProgram())]],
  [[[100], [100], 100], true, [[3, 4], [4]], [[4], [3]]]);
// A save whose steps give the lines one diff gives writes no steps for the
// other tab, which takes the text in one diff.
var stLk = bpStore(), lk = bpPage(stLk, [['l.asm', K5]]);
lk.open('l.asm'); lk.type(J('; top', K5.replace('MOV AL,4', 'MOV AL,7'))); lk.api.bpLinkOut([{ name: 'l.asm', content: lk.ed.value }]);
var lkPlain = stLk.getItem('workbench86_bp_links');
lk.type(J('; top', K5b.replace('MOV AL,4', 'MOV AL,7'))); lk.type(J('; top', K5c.replace('MOV AL,4', 'MOV AL,7'))); lk.api.bpLinkOut([{ name: 'l.asm', content: lk.ed.value }]);
check('a save that adds a line and edits one writes no steps; a line edited and a copy of its old text put below it does', [lkPlain, JSON.parse(stLk.getItem('workbench86_bp_links') || '[]').length], [null, 1]);
// The reviewer's cases, as the page gets them (t25, t26: Shift+Down and Cmd+X,
// then Cmd+V; one paste of two lines in the other order; a copy typed above).
var MV = J('; bp test', 'ORG 0100H', 'MOV AX,1', 'MOV BX,2', 'MOV CX,3', 'MOV DX,4', 'ADD AX,BX', 'ADD CX,DX', 'INC AX', 'INC BX', 'HERE: JMP HERE');
function mvPage(bp) { var p = bpPage(bpStore(), [['mv6.asm', MV]]); p.open('mv6.asm'); p.api.bpToggle(bp); p.api.ran({ key: 'mv6.asm' }, MV); return p; }
function mvLines(order) { var l = MV.split('\n'); return J.apply(null, order.map(function (n) { return n ? l[n - 1] : 'ADD     AX,BX'; })); }
var mA = mvPage(6);
mA.type(mvLines([1, 2, 3, 4, 6, 7, 8, 9, 10, 11])); mA.type(mvLines([1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11]));
var mB = mvPage(6), m3 = mvPage(5);
mB.type(mvLines([1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11])); m3.type(mvLines([1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11]));
var mC = mvPage(7), typed = 'ADD     AX,BX';
for (i = 0; i <= typed.length; i++) mC.type(J(mvLines([1, 2, 3, 4, 5, 6]), typed.slice(0, i), mvLines([7, 8, 9, 10, 11])));
check('a line cut and pasted below the breakpoint\'s, a swap in one paste, a copy typed above: the Run stops at the line shown, which the status names (before: it ran to HERE)',
  [[mA.drawn, sorted(mA.api.bpProgram()), mA.api.lineNow(6)], [mB.drawn, sorted(mB.api.bpProgram()), mB.api.lineNow(6), mB.api.lineNow(5)], [mC.drawn, sorted(mC.api.bpProgram()), mC.api.lineNow(7)]],
  [[[5], [6], 5], [[5], [6], 5, 6], [[8], [7], 8]]);
check('a swap in one paste keeps the breakpoint of the line that moved, on its line (tarayici-2 #3; before: gone, and the stored key removed)',
  [m3.drawn, m3.api.bpRead().map(function (e) { return [e[0], e[1]]; }), sorted(m3.api.bpProgram())], [[6], [['mv6.asm', [6]]], [5]]);
// A breakpoint set after an edit reaches the Run at once: the set changed, the
// map did not (bpRun's cache).
var mD = mvPage(9);
mD.type(J('; top', MV)); var stopsD = sorted(mD.api.bpProgram()); mD.api.bpToggle(4);
check('a breakpoint set after an edit is in the next Run (before the cache checked bpVer: only once the text changed)', [stopsD, sorted(mD.api.bpProgram())], [[9], [3, 9]]);

var K = bpPage(bpStore(), [['k.asm', R]]);
K.api.bpToggleHere(); var said9 = [K.last()];
K.open('k.asm'); K.ed.selectionStart = R.indexOf('ADC'); K.api.bpToggleHere(); said9.push(K.fit);
K.ed.selectionStart = 0; K.api.bpToggleHere(); said9.push(K.fit); K.api.bpToggleHere(); said9.push(K.fit);
K.ed.selectionStart = R.indexOf('ADC'); K.api.bpToggleHere(); said9.push(K.fit);
check('F9 toggles the caret\'s line, and the status bar, a live region, says it in a short form that fits; its tooltip and a screen reader have every line (before: no key, nothing said; then the list in the bar, cut at 1280 px)', [said9, K.drawn], [[
  'Open a file first.', [['Breakpoint on line 4 set (1 in all).', 'Set on line 4 (1 in all).', 'Line 4: breakpoint set.', 'Breakpoint set.'], 'Breakpoints: line 4.'],
  [['Breakpoint on line 1 set (2 in all).', 'Set on line 1 (2 in all).', 'Line 1: breakpoint set.', 'Breakpoint set.'], 'Breakpoints: lines 1, 4.'],
  [['Breakpoint on line 1 removed (1 left).', 'Removed from line 1 (1 left).', 'Line 1: breakpoint removed.', 'Breakpoint removed.'], 'Breakpoints: line 4.'],
  [['Breakpoint on line 4 removed (none left).', 'Removed from line 4 (0 left).', 'Line 4: breakpoint removed.', 'Breakpoint removed.'], '']], []]);

var names = [], st14 = bpStore();
for (i = 1; i <= 55; i++) names.push(['f' + i + '.asm', R]);
var M = bpPage(st14, names);
names.forEach(function (f) { M.open(f[0]); M.api.bpToggle(2); });
check('the 50 files changed last are kept', [st14.list().length, st14.list()[0][0], st14.list()[49][0]], [50, 'f6.asm', 'f55.asm']);
st14.setItem(BP_KEY, JSON.stringify([['a', [1, 0, -2, 2.5, '3', 4]], ['b'], 7, null, [5, [1]], ['c', 'x'], ['d', [2], 3]]));
check('what the storage holds is read with care', M.api.bpRead(), [['a', [1, 4], null], ['d', [2], null]]);

// Two tabs with the folder bound; it is let go in one (kod-2 #2). The other
// loses the file with it (fsPull, app/files/sync.js) and drops its lines on
// its page only; binding the folder there again takes them back from the
// storage. Before, it wrote the list without them: gone in both tabs and in
// the storage.
var st15 = bpStore(), A15 = bpPage(st15, [['lab/a.asm', G0], ['b.asm', R]]), B15 = bpPage(st15, [['lab/a.asm', G0], ['b.asm', R]]);
A15.open('lab/a.asm'); A15.api.bpToggle(3); A15.api.bpToggle(5); B15.ev(); B15.open('b.asm');
A15.close(); A15.api.bpLetGo('lab/a.asm'); A15.files.splice(0, 1); A15.api.bpDrop('lab/a.asm'); A15.flush();
B15.files.splice(0, 1); B15.api.bpFollow(function () { B15.api.bpDrop('lab/a.asm'); }); B15.flush();
var gone15 = [st15.list(), B15.set('lab/a.asm')];
B15.files.push({ name: 'lab/a.asm', content: G0 }); B15.api.bpFolderFile('lab/a.asm', G0); B15.open('lab/a.asm');
A15.files.push({ name: 'lab/a.asm', content: G0 }); A15.api.bpFolderFile('lab/a.asm', G0); A15.open('lab/a.asm');
check('a folder let go in one tab: the other tab drops its lines on its page only, the storage keeps them, and binding it again brings them back in either tab (before: gone in both and in the storage)',
  [gone15, B15.drawn, A15.drawn, st15.list()], [[[['lab/a.asm', [3, 5]]], []], [3, 5], [3, 5], [['lab/a.asm', [3, 5]]]]);
var st15b = bpStore(), A15b = bpPage(st15b, [['lab/a.asm', G0]]);
A15b.open('lab/a.asm'); A15b.api.bpToggle(2); A15b.close(); A15b.api.bpLetGo('lab/a.asm'); A15b.api.bpDrop('lab/a.asm'); A15b.flush();
var kept15b = st15b.list();
A15b.api.bpFolderFile('lab/a.asm', G0); A15b.api.bpDrop('lab/a.asm');
check('let go, bound again, then deleted: the delete drops them (the let go skips one drop only)', [kept15b, st15b.list()], [[['lab/a.asm', [2]]], []]);
var st15c = bpStore(), A15c = bpPage(st15c, [['lab/a.asm', G0]]);
A15c.open('lab/a.asm'); A15c.api.bpToggle(2); A15c.close(); A15c.api.bpLetGo('lab/a.asm'); A15c.flush(); A15c.api.bpDrop('lab/a.asm');
check('a let go with no drop right after it: a later delete still drops the lines', st15c.list(), []);
var st15d = bpStore(), A15d = bpPage(st15d, [['lab/a.asm', G0]]), B15d = bpPage(st15d, [['lab/a.asm', G0]]), G0e = J('; edited', G0);
A15d.open('lab/a.asm'); A15d.api.bpToggle(3); B15d.ev();
A15d.close(); A15d.api.bpLetGo('lab/a.asm'); A15d.files.splice(0, 1); A15d.api.bpDrop('lab/a.asm'); A15d.flush();
B15d.files.splice(0, 1); B15d.api.bpFollow(function () { B15d.api.bpDrop('lab/a.asm'); }); B15d.flush();
B15d.files.push({ name: 'lab/a.asm', content: G0e }); B15d.api.bpFolderFile('lab/a.asm', G0e); B15d.open('lab/a.asm');
check('bound again in the other tab after the file changed: the stored lines, set on the old text, are not taken', [B15d.drawn, st15d.list()], [[], [['lab/a.asm', [3]]]]);

// A breakpoint set in one tab while the other has typing not saved yet (kod-2
// #3): the typing tab moves the lines from the text they were set on, which it
// had a moment ago, to its own, and stores them so. Before, they waited for a
// text that was not coming, the next keystroke dropped them, and the tabs
// showed different lines for one text.
var WW = J('ORG 100H', 'MOV AL,1', 'MOV BL,2', 'MOV CL,3', 'MOV DL,4', 'ADD AL,BL', 'ADD CL,DL', 'NOP', 'NOP', 'HLT');
var WW1 = WW.replace('ORG 100H', 'ORG 100H ;x'), WW2 = WW.replace('ORG 100H', 'ORG 100H ;xy');
var WW3 = J('; top', WW);
var st16 = bpStore(), A16 = bpPage(st16, [['w.asm', WW]]), B16 = bpPage(st16, [['w.asm', WW]]);
A16.open('w.asm'); B16.open('w.asm'); A16.api.bpToggle(5); B16.ev();
A16.type(WW1); B16.api.bpToggle(9); A16.ev(); var a16 = A16.drawn; B16.ev();
A16.type(WW2); var a16b = A16.drawn;
B16.api.bpTextFrom('w.asm', WW2); B16.file('w.asm').content = B16.tab('w.asm').content = WW2; B16.ed.value = WW2; B16.draw();
var b16 = B16.drawn;
A16.api.bpToggle(3); B16.ev();
check('a breakpoint set in one tab while the other types: kept in both, also after the next keystroke (before: dropped there, then from the storage)',
  [a16, a16b, b16, B16.drawn, st16.list()], [[5, 9], [5, 9], [5, 9], [3, 5, 9], [['w.asm', [3, 5, 9]]]]);
// The typing tab stores the lines it moved (kod-3 #7, past-ahead-write): with
// a line added above, the other tab gets them on their new numbers with the
// text. Before the check, nothing showed that they were stored.
var st16b = bpStore(), A16b = bpPage(st16b, [['w.asm', WW]]), B16b = bpPage(st16b, [['w.asm', WW]]);
A16b.open('w.asm'); B16b.open('w.asm'); A16b.type(WW3); B16b.api.bpToggle(9); A16b.ev(); B16b.ev();
var a16c = [A16b.drawn, st16b.list()];
adopt(B16b, 'w.asm', WW3);
check('lines set in one tab while the other has a line typed above them: moved there, stored so, and the first tab takes them with the text',
  [a16c, B16b.drawn], [[[10], [['w.asm', [10]]]], [10]]);
// The other way: lines that wait here for another tab's text, and this tab's
// own edit comes first. The edit here wins, and the wait is dropped: the text
// that comes later does not bring them back.
var st17 = bpStore(), A17 = bpPage(st17, [['w.asm', R]]), B17 = bpPage(st17, [['w.asm', R]]);
A17.open('w.asm'); B17.open('w.asm'); A17.api.bpToggle(3); A17.api.bpToggle(5); B17.ev();
var R3b = J('; 1', '; 2', '; 3', R);
A17.type(R3b); B17.ev(); B17.type(R + '\nNOP'); var b17 = B17.drawn;
B17.api.bpTextFrom('w.asm', R3b);
check('lines waiting for another tab\'s text, and an edit here first: the edit here wins, and the text that comes later brings nothing', [b17, B17.set('w.asm')], [[3, 5], [3, 5]]);
// A rename here while lines wait for another tab's text: they wait under the new name.
var st18 = bpStore(), A18 = bpPage(st18, [['w.asm', R]]), B18 = bpPage(st18, [['w.asm', R]]);
A18.open('w.asm'); B18.open('w.asm'); A18.api.bpToggle(3); B18.ev(); A18.type(R3b); B18.ev();
B18.rename('w.asm', 'v.asm'); B18.api.bpTextFrom('v.asm', R3b);
check('renamed while lines wait for another tab\'s text: they wait under the new name, and the text takes them', B18.set('v.asm'), [6]);

// Same length, another text: the fingerprint's hash tells them apart, and the
// lines wait for their own text.
var st19 = bpStore(), A19 = bpPage(st19, [['f.asm', R]]), B19 = bpPage(st19, [['f.asm', R]]);
A19.open('f.asm'); B19.open('f.asm');
var Rx = R.replace('MOV CX,3', 'MOV CX,4');
A19.type(Rx); A19.api.bpToggle(2); B19.ev(); var b19 = B19.drawn;
B19.api.bpTextFrom('f.asm', Rx);
check('lines for a text of the same length as this one wait for their own text', [Rx.length === R.length, b19, B19.set('f.asm')], [true, [], [2]]);

// Storage: a write that fails, and what comes after.
var st20 = bpStore(), U20 = bpPage(st20, [['u.asm', R], ['v.asm', R]]);
U20.open('u.asm'); st20.full = true; U20.api.bpToggle(2); st20.full = false; U20.open('v.asm'); U20.api.bpToggle(3);
check('lines that could not be stored go with the next write that works, of any file', st20.list(), [['v.asm', [3]], ['u.asm', [2]]]);
var st21 = bpStore(), A21 = bpPage(st21, [['x.asm', R]]), B21 = bpPage(st21, [['x.asm', R]]);
A21.open('x.asm'); B21.open('x.asm'); st21.full = true; A21.api.bpToggle(2); st21.full = false; B21.api.bpToggle(4); A21.ev();
check('lines this tab could not store stay when another tab stores that file', A21.drawn, [2]);
var st22 = bpStore(); st22.full = true;
var N22 = bpPage(st22, [['n.asm', R]]); N22.kept = false; N22.open('n.asm'); N22.api.bpToggle(2);
check('storage blocked: the breakpoints are named once to the line of what is not kept (fsLost), which leaves it to the files\' line when that names them (tarayici-2 n1, tarayici-3 n7)', [N22.notices, N22.drawn], [['breakpoints'], [2]]);
var st23 = bpStore(), A23 = bpPage(st23, [['x.asm', R], ['y.asm', R]]);
A23.open('y.asm'); A23.api.bpToggle(3); A23.close(); A23.open('x.asm'); A23.api.bpToggle(2);
st23.removeItem(BP_KEY); A23.ev(null);
check('the storage cleared in another tab (an event with no key): a closed file\'s lines go, an open file keeps its', [A23.set('y.asm'), A23.drawn], [[], [2]]);

// Copies and names.
var st24 = bpStore(), D24 = bpPage(st24, []);
D24.open('EX1'); D24.api.bpToggle(2); D24.files.push({ name: 'my.asm', content: BP_EX.EX1 }); D24.api.bpFresh('my.asm'); D24.api.bpDuplicate('EX1', 'my.asm');
check('a copy\'s lines are stored at once, so a reload keeps them', st24.list(), [['EX1', [2]], ['my.asm', [2]]]);
var st25 = bpStore([['x.asm', [2, 3]]]), W25 = bpPage(st25, []);
W25.kept = false; W25.files.push({ name: 'x.asm', content: G0 }); W25.api.bpFresh('x.asm');
W25.kept = true; W25.files.push({ name: 'x-2.asm', content: G0 }); W25.api.bpRestored(new Map([['x.asm', 'x-2.asm']]));
check('a late restore with no line set on the new file: its name is stored with none, the saved file under its new name with its own', st25.list(), [['x-2.asm', [2, 3]]]);
var st26 = bpStore(), Y26 = bpPage(st26, [['EX1', J('; mine', BP_EX.EX1)]]);
Y26.open('EX1'); Y26.api.bpToggle(3);
check('a file of My files named like an example keeps its own lines, not mapped to the example\'s text', st26.list(), [['EX1', [3]]]);
var st27 = bpStore(), A27 = bpPage(st27, [['x.asm', R]]), B27 = bpPage(st27, [['x.asm', R]]);
A27.open('x.asm'); B27.open('x.asm'); A27.api.bpToggle(4); B27.ev();
A27.close(); A27.files.length = 0; A27.api.bpDrop('x.asm'); B27.ev();
B27.files.push({ name: 'x.asm', content: 'NOP' }); B27.rename('x.asm', 'y.asm');
B27.open('x.asm'); B27.type('NOP ;a');
check('a file deleted in another tab, renamed here: stored again under its new name; the file that has its old name now is not written by an edit that moves no line', st27.list(), [['y.asm', [4]]]);

// F9 and a click outside an .asm file (tarayici-2 n4, n7): refused, in red
// in the status bar and not in the banner of program errors. One that an
// older workbench86 set there can still be removed.
var N28 = bpPage(bpStore([['old.c', [2]]]), [['a.c', 'void main() {\n}\n'], ['old.c', 'int x;\nint y;\n'], ['n.md', '# x']]);
N28.api.bpToggleHere(); var said28 = [[N28.last(), N28.red, N28.keep]];
N28.open('a.c'); N28.api.bpToggle(1); said28.push([N28.drawn, N28.last(), N28.red, N28.keep]);
N28.ed.selectionStart = 0; N28.api.bpToggleHere(); said28.push([N28.drawn, N28.said.length]);
N28.open('n.md'); N28.api.bpToggle(1); said28.push(N28.drawn);
N28.open('virtual:PATCALLS.INC'); N28.api.bpToggle(3); said28.push(N28.drawn);
N28.open('old.c'); var old28 = N28.drawn; N28.api.bpToggle(2);
check('no breakpoint outside an .asm file, said in red in the status bar; an old one can be removed (before: "Breakpoint set on line 1" in a .c file)',
  [said28, old28, N28.drawn], [[['Open a file first.', true, true], [[], 'Breakpoints are for .asm files: a Run stops only in the program assembled from one.', true, true], [[], 3], [], []], [2], []]);

// Translate to ASM: the lines it leaves out are said
var TR = new Function(readFile(TEST_ROOT + '/core/transpiler/compiler.js') + '\n' +
  readFile(TEST_ROOT + '/core/transpiler/bridge.js').replace(/^function compileIfC[\s\S]*?\n}\n/m, '') + '\nreturn { compileCtoASM: compileCtoASM, trSkippedText: trSkippedText, trSaidText: trSaidText, trSaid: trSaid };')();
var trReport = {}, C_SRC = 'void main() {\n  unsigned char x = 5;\n  while (x > 0) {\n    outport(PORT1, x);\n    x = x - 1;\n  }\n  if (x == 3) {\n    x = 0;\n  }\n}';
var asmOut = TR.compileCtoASM(C_SRC, trReport);
check('a while and an if: none of their lines is translated, and the status counts them all (before: the bodies ran once, with no condition, and were not counted)',
  [trReport.skipped, /; while \(x > 0\)/.test(asmOut), /; outport\(PORT1, x\)/.test(asmOut), /; if \(x == 3\)/.test(asmOut), /; x = 0/.test(asmOut), TR.trSaidText('x.asm', trReport)],
  [[3, 4, 5, 7, 8], true, true, true, true, 'Translated \u2192 x.asm & assembled. 5 lines were not translated (lines 3, 4, 5, 7 and 8): they are ; comments in x.asm.']);
// What the guide says it reads: each of them, and nothing left out.
check('the constructs the guide lists are translated', [/Supported constructs: variable declarations, endless loops, port output \(<code>outport<\/code>\), delays \(<code>delay_ms<\/code>\), adding or subtracting 1, and shifts\./.test(GUIDE.overview),
  (TR.compileCtoASM('void main() {\n  unsigned char x = 1;\n  while (1) {\n    outport(PORT1, x);\n    delay_ms(10);\n    x = x + 1;\n    x = x - 1;\n    x = x << 2;\n    x = (x << 1) | (x >> 7);\n  }\n}', trReport), trReport.skipped)], [true, []]);
check('a rotate of a name that is no variable: a comment, said (before: left out, no trace)', (TR.compileCtoASM('void main() {\n  y = (y << 1) | (y >> 7);\n}', trReport), trReport.skipped), [2]);
check('every line translated: nothing more said', [(TR.compileCtoASM('void main() {\n  unsigned char x = 1;\n  while (1) {\n    outport(PORT1, x);\n  }\n}', trReport), trReport.skipped), TR.trSkippedText([], 'x.asm')], [[], '']);
check('no main: the status says nothing was translated, and does not start with "Translated" (before: "Translated → x.asm & assembled. Nothing was translated: …")',
  [(TR.compileCtoASM('unsigned char x = 3;\nwhile (x > 0) { x = x - 1; }\noutport(PORT1, x);\n', trReport), trReport.noMain), TR.trSaidText('x.asm', trReport), (TR.compileCtoASM(C_SRC, trReport), trReport.noMain)],
  [true, 'Nothing was translated into x.asm: only what is inside main is translated, and this file has no main.', false]);
check('one line, and many', [TR.trSkippedText([4], 'a.asm'), TR.trSkippedText([1, 2, 3, 4, 5, 6], 'a.asm')],
  ['. 1 line was not translated (line 4): it is a ; comment in a.asm.', '. 6 lines were not translated (lines 1, 2, 3, 4, 5, …): they are ; comments in a.asm.']);

// Translate again (kod-2 #4): compileIfC moves the generated file's
// breakpoints to the new text with bpEdit, as Open over a file does.
var TC1 = 'void main() {\n  unsigned char x = 1;\n  while (1) {\n    outport(PORT1, x);\n    delay_ms(10);\n  }\n}';
var TC2 = TC1.replace('unsigned char x = 1;', 'unsigned char x = 1;\n  unsigned char y = 2;\n  unsigned char z = 3;');
var TA1 = TR.compileCtoASM(TC1, {}), TA2 = TR.compileCtoASM(TC2, {});
function EXTRA_FILES_OF() { var t = readFile(TEST_ROOT + '/app/files/tree.js'), a = t.indexOf('const EXTRA_FILES'); return new Function(t.slice(a, t.indexOf('\n];', a) + 3) + '\nreturn EXTRA_FILES;')(); }
function lineOf(t, re) { return t.split('\n').findIndex(function (l) { return re.test(l); }) + 1; }
var st29 = bpStore(), P29 = bpPage(st29, [['t.asm', TA1], ['t.c', TC1]]);
P29.open('t.asm'); P29.api.bpToggle(lineOf(TA1, /OUT\s+UPORT1,AL/)); P29.open('t.c');
P29.api.bpEdit('t.asm', P29.tab('t.asm').content, TA2); P29.file('t.asm').content = P29.tab('t.asm').content = TA2; P29.open('t.asm');
var P29b = bpPage(st29, [['t.asm', TA2]]); P29b.open('t.asm');
check('Translate again: the generated file\'s breakpoint follows its line to the new text, also after a reload (before: on its old number, stored for the old text)',
  [lineOf(TA2, /OUT\s+UPORT1,AL/) - lineOf(TA1, /OUT\s+UPORT1,AL/), P29.drawn, P29b.drawn], [2, [lineOf(TA2, /OUT\s+UPORT1,AL/)], [lineOf(TA2, /OUT\s+UPORT1,AL/)]]);
check('a line of more than 1000 characters is left out and counted', (TR.compileCtoASM('void main() {\n  x' + new Array(1002).join('x') + ' = 1;\n}', trReport), trReport.skipped), [2]);
// Translated exactly, or left out and counted (tarayici-2 #2): a value is a
// number, a character or a variable; an if, an else or a loop with a
// condition is left out with all of its lines.
function trOut(src, lang) { var r = {}, a = TR.compileCtoASM(src, r, lang); return [r.skipped, a.split('\n').filter(function (l) { return /^\s*((MOV|OUT|DEC|INC|ROL|SHL|JMP|LOOP|JNZ)\b|[A-Z]+\d*:)/.test(l) && !/AH,04H/.test(l); }).map(function (l) { return l.trim().replace(/\s+/g, ' '); })]; }
check('arithmetic other than adding or taking 1 is left out, not written into a MOV (before: MOV BL,a * 3, which read a as 0AH)',
  trOut('int main() {\n    int a = 2;\n    int b = 3;\n    a = a * 3;\n    b = a + b;\n    outport(PORT1, a);\n}'), [[4, 5], ['MOV BL,02H', 'MOV DL,03H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('a number with arithmetic after it is left out too (before: MOV BL,2 * 3, as a number of the assembler)',
  trOut('void main() {\n  int a = 2 * 3;\n  outport(PORT1, 7 - 1);\n}'), [[2, 3], []]);
check('a for loop with a condition is left out with its body (before: MOV DL,0; i < 3; i++), its body once)',
  trOut('void main() {\n  unsigned char p = 1;\n  for (int i = 0; i < 3; i++) {\n    outport(PORT1, p);\n  }\n}'), [[3, 4], ['MOV BL,01H']]);
check('Python: an if and its else, by their indent', trOut('def main():\n    x = 1\n    if x == 1:\n        x = 2\n    else:\n        x = 3\n    outport(PORT1, x)\n'), [[3, 4, 5, 6], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('a body without braces goes with its if', trOut('void main() {\n  unsigned char x = 1;\n  if (x == 1)\n    x = 2;\n  outport(PORT1, x);\n}'), [[3, 4], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('values: a character and a variable are copied; another port, or a port set to input, is left out',
  trOut("void main() {\n  unsigned char a = 'A';\n  unsigned char b = a;\n  outport(PORT3, a);\n  port_init(PORT1, INPUT);\n  outport(PORT2, b);\n}"), [[4, 5], ['MOV BL,041H', 'MOV DL,BL', 'MOV AL,DL', 'OUT UPORT2,AL']]);
check('an endless loop with an empty body, and a delay longer than one count of CX',
  trOut('void main() {\n  while (1) {\n    delay_ms(1000);\n  }\n}'), [[], ['LOOP0:', 'MOV SI,02H', 'DLY2: MOV CX,0FDE8H', 'DLY3: LOOP DLY3', 'DEC SI', 'JNZ DLY2', 'JMP LOOP0', 'ENDLP1:']]);
check('a seventh variable is left out with the lines that use it (before: it shared BL with the first); a delay keeps a variable in CL or CH (before: it left 0 there)',
  trOut('void main() {\n  int a = 1;\n  int b = 2;\n  int c = 3;\n  int d = 4;\n  int e = 5;\n  int f = 6;\n  int g = 7;\n  outport(PORT1, g);\n  delay_ms(5);\n  outport(PORT2, e);\n}'),
  [[8, 9], ['MOV BL,01H', 'MOV DL,02H', 'MOV BH,03H', 'MOV DH,04H', 'MOV CL,05H', 'MOV CH,06H', 'MOV CX,028AH', 'DLY0: LOOP DLY0', 'MOV AL,CL', 'OUT UPORT2,AL']]);
check('the delay\'s PUSH CX and POP CX are there only when a variable is in CL or CH', [/PUSH\s+CX[\s\S]*LOOP[\s\S]*POP\s+CX/.test(TR.compileCtoASM('void main() {\n  int a = 1;\n  int b = 2;\n  int c = 3;\n  int d = 4;\n  int e = 5;\n  delay_ms(5);\n}', {})),
  /PUSH|POP/.test(TR.compileCtoASM('void main() {\n  int a = 1;\n  delay_ms(5);\n}', {}))], [true, false]);
check('every built-in sample translates to a program that assembles (before: counter.cpp\'s for loop gave MOV BL,0; ; i++), and no loop)',
  EXTRA_FILES_OF().filter(function (f) { return !/\.asm$/.test(f.name) && !assembleSource(TR.compileCtoASM(f.content, {})).ok; }).map(function (f) { return f.name; }), []);

// Each line translated exactly, or left out and counted; a comment is neither
// (kod-3 #1, #2, tarayici-3 #2, #3, n2, n3).
check('Python: // is a floor division, left out and counted (before: cut as a comment, x = 7); # and a docstring are comments, not counted',
  [trOut('def main():\n    """Blink."""\n    x = 7  # seven\n    # x = 1\n    x = x // 2\n    outport(PORT1, x)\n', 'py'), trOut('def main():\n    x = 7\n    x = x // 2\n')[0]],
  [[[5], ['MOV BL,07H', 'MOV AL,BL', 'OUT UPORT1,AL']], [3]]);
check('C: // is a comment there', trOut('void main() {\n  unsigned char x = 5; // 2\n  outport(PORT1, x);\n}', 'c'), [[], ['MOV BL,05H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('an octal number is left out and counted (before: 010 became 0AH; C, Java and Go mean 8)',
  trOut('void main() {\n  unsigned char x = 010;\n  unsigned char y = 0;\n  outport(PORT1, y);\n}', 'c'), [[2], ['MOV BL,00H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('comments over lines are not read or counted; code after a comment is; *p = 5 is counted (before: the code in the comment was translated, its last line counted, and /* c */ x++ and *p = 5 vanished)',
  trOut('void main() {\n  unsigned char x = 1;\n  /* all on\n     x = 5;\n     LEDs on */\n  /* c */ x++;\n  *p = 5;\n   * q = 6;\n  outport(PORT1, x);\n}', 'c'),
  [[7, 8], ['MOV BL,01H', 'INC BL', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('#if 0 is not read, its #else is; a part under #ifdef or #if X is left out and counted (before: x = 7 under #if 0 was translated)',
  trOut('void main() {\n  unsigned char x = 1;\n#if 0\n  x = 7;\n#else\n  x = 2;\n#endif\n#ifdef FAST\n  x = 3;\n#endif\n  outport(PORT1, x);\n}', 'c'),
  [[9], ['MOV BL,01H', 'MOV BL,02H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('#if 1 with #elif and #else, #if 0 with #elif 1; a head in each part of #if X / #else: the braces of the second are not counted, so main still ends at its }',
  [trOut('void main() {\n  unsigned char x = 1;\n#if 1\n  x = 2;\n#elif FOO\n  x = 3;\n#else\n  x = 4;\n#endif\n#if 0\n  x = 5;\n#elif 1\n  x = 6;\n#else\n  x = 7;\n#endif\n  outport(PORT1, x);\n}', 'c'),
   trOut('#if UTF8\nint main(int argc, char **argv){\n#else\nint wmain(int argc, wchar_t **wargv){\n  char **argv;\n#endif\n  int rc = 0;\n  outport(PORT1, rc);\n}\nvoid f() {\n  outport(PORT2, 1);\n}\n', 'c')],
  [[[], ['MOV BL,01H', 'MOV BL,02H', 'MOV BL,06H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[4, 5], ['MOV BL,00H', 'MOV AL,BL', 'OUT UPORT1,AL']]]);
check('only main is read: not a prototype, a comment that names main(), a function before it or after it, Allman or not (before: all of them)',
  [trOut('void blink(void);\nint main(void);\n/* main() is below */\nvoid helper(void) {\n  outport(PORT2, 0x55);\n}\nint main(void)\n{\n  unsigned char x = 1;\n  outport(PORT1, x);\n}\nvoid all_off(void)\n{\n  int y = 7;\n  outport(PORT2, y);\n}\n', 'c'),
   trOut('int main() { unsigned char x = 1; outport(PORT1, x); }\nvoid f() {\n  outport(PORT2, 9);\n}\n', 'c'),
   trOut('public class Blink {\n  static void f() { outport(PORT2, 1); }\n  public static void main(String[] args) {\n    int x = 3;\n    outport(PORT1, x);\n  }\n}\n', 'java')],
  [[[], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[1], []], [[], ['MOV BL,03H', 'MOV AL,BL', 'OUT UPORT1,AL']]]);
check('Python: main ends at the first line indented no more than its def (before: the code after it was translated)',
  trOut('x = 5\ndef main():\n    y = 1\n# all on\n    outport(PORT1, y)\n\ny = 9\noutport(PORT2, y)\nmain()\n', 'py'), [[], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('a main written in a string over lines is not main: Python, Go and Java (before: Python took it, and every line after it was counted)',
  [trOut('def make():\n    return """\\\ndef main():\n    x = 1\n"""\n\ndef main():\n    y = 2\n    outport(PORT1, y)\n', 'py'),
   trOut('var s = `\nfunc main() {\n}\n`\nfunc main() {\n  x := 1\n  outport(PORT1, x)\n}', 'go'),
   (function () { var r = {}; TR.compileCtoASM('class A {\n  String s = """\n    int main() {\n    """;\n}', r, 'java'); return r.noMain; })()],
  [[[], ['MOV BL,02H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']], true]);
check('braces opened inside a line, as in an initializer over lines, close where their } does, and an import in main is counted (before: main ended one } early, so the lines after that were neither translated nor counted, and an import in main was dropped without a word)',
  [trOut('int main(void) {\n  {\n    int A[2][2] = {{5, 1},\n                   {7, 2}};\n  }\n  int x = 1;\n  outport(PORT1, x);\n}', 'c'),
   trOut('def main():\n    import os\n    from math import comb\n    x = 1\n    outport(PORT1, x)\n', 'py')],
  [[[3, 4], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[2, 3], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]]);
check('a brace inside a string over lines opens and closes nothing: Java and Go (before: a } in a Java text block ended main, and the lines after it were neither translated nor counted; a { in a Go raw string kept main open into the next function)',
  [trOut('class A {\n  public static void main(String[] args) {\n    String s = """\n        }\n        """;\n    int x = 1;\n    outport(PORT1, x);\n  }\n}', 'java'),
   trOut('func main() {\n\ts := `\n{\n`\n\tx := 1\n\toutport(PORT1, x)\n}\nfunc other() {\n\ty := 2\n}', 'go')],
  [[[3, 4, 5], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[2, 3, 4], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]]);
check('a value that does not fit in a byte is left out and counted, with a cast too; -128 to 255, 00H to 0FFH and U+00FF fit (before: 300 became 2CH, its low byte, and a << 300 did not assemble)',
  trOut("void main() {\n  unsigned char a = 300;\n  unsigned char b = -200;\n  unsigned char c = 0x1234;\n  unsigned char d = '€';\n  unsigned char e = (unsigned char)300;\n  unsigned char f = -5;\n  unsigned char g = 0xFF;\n  unsigned char h = 'ÿ';\n  outport(PORT2, 256);\n  f = f << 300;\n  f = f << 9;\n  g = g << 32;\n  g = g << 31;\n}", 'c'),
  [[2, 3, 4, 5, 6, 10, 11, 13], ['MOV BL,0FBH', 'MOV DL,0FFH', 'MOV BH,0FFH', 'SHL BL,9', 'SHL DL,31']]);
check('Python: a loop\'s body is the lines indented more than it (before: more than the first while of the file)',
  trOut('def main():\n    x = 1\n    while True:\n        outport(PORT1, x)\n    outport(PORT1, x)\n', 'py')[1], ['MOV BL,01H', 'LOOP0:', 'MOV AL,BL', 'OUT UPORT1,AL', 'JMP LOOP0', 'ENDLP1:', 'MOV AL,BL', 'OUT UPORT1,AL']);
// Forms no check covered (kod-3 #7: tr-cast, tr-hex-mask, tr-semi-body,
// tr-endless-empty, tr-allman, tr-close-depth, tr-for-init-var, tr-outer-cap).
check('a cast of a value that fits: translated', trOut('void main() {\n  unsigned char x = (unsigned char)5;\n  unsigned char y = int(7);\n  outport(PORT1, x);\n}', 'c'),
  [[], ['MOV BL,05H', 'MOV DL,07H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('a loop with an empty body (while (x > 0);) is left out alone; the line after it is read',
  trOut('void main() {\n  unsigned char x = 1;\n  while (x > 0);\n  outport(PORT1, x);\n}', 'c'), [[3], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('while (1); is a loop to itself', trOut('void main() {\n  unsigned char x = 1;\n  outport(PORT1, x);\n  while (1);\n  x = 2;\n}', 'c'),
  [[], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL', 'LOOP0: JMP LOOP0', 'MOV BL,02H']]);
check('an Allman loop: the { on the next line opens its body', trOut('void main()\n{\n  unsigned char x = 1;\n  while (1)\n  {\n    outport(PORT1, x);\n    x++;\n  }\n}', 'c'),
  [[], ['MOV BL,01H', 'LOOP0:', 'MOV AL,BL', 'OUT UPORT1,AL', 'INC BL', 'JMP LOOP0', 'ENDLP1:']]);
check('a { } block inside a loop: its } does not close the loop', trOut('void main() {\n  unsigned char x = 1;\n  while (1) {\n    {\n      x++;\n    }\n    outport(PORT1, x);\n  }\n}', 'c'),
  [[], ['MOV BL,01H', 'LOOP0:', 'INC BL', 'MOV AL,BL', 'OUT UPORT1,AL', 'JMP LOOP0', 'ENDLP1:']]);
check('for (int i = 0; ; i++); is left out, and i takes no register', trOut('void main() {\n  unsigned char x = 1;\n  for (int i = 0; ; i++);\n  outport(PORT1, x);\n}', 'c'),
  [[3], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]);
check('a delay longer than FFFFH counts of FFFFH is left out (SI would overflow)', trOut('void main() {\n  delay_ms(5000000000);\n  delay_ms(60000);\n}', 'c'),
  [[2], ['MOV SI,078H', 'DLY0: MOV CX,0FDE8H', 'DLY1: LOOP DLY1', 'DEC SI', 'JNZ DLY0']]);
check('Python: a string alone in the middle of main is code, counted; r\"\"\"...\"\"\" right after def main(): is a docstring, not counted',
  [trOut('def main():\n    x = 1\n    "on"\n    outport(PORT1, x)\n', 'py'), trOut('def main():\n    r\"\"\"Blink \\d.\"\"\"\n    x = 1\n', 'py')],
  [[[3], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']], [[], ['MOV BL,01H']]]);
check('Python: the } that closes a dict over lines is counted, not a brace of main; C: comment marks in a string are not a comment',
  [trOut('def main():\n    d = {\n        1: 2,\n    }\n    x = 1\n', 'py'), trOut('void main() {\n  puts("/*");\n  unsigned char x = 1;\n  puts("*/");\n  outport(PORT1, x);\n}\n', 'c')],
  [[[2, 3, 4], ['MOV BL,01H']], [[2, 4], ['MOV BL,01H', 'MOV AL,BL', 'OUT UPORT1,AL']]]);
check('the status bar has the count in each form it can hold, and the full text as its tooltip (n1)',
  [TR.trSaid('x.asm', { skipped: [3, 7] }), TR.trSaid('x.asm', { skipped: [1, 2, 3, 4, 5, 6] }).more, TR.trSaid('x.asm', { skipped: [] }).forms, TR.trSaid('x.asm', { noMain: true }).forms.length],
  [{ forms: ['Translated → x.asm & assembled. 2 lines were not translated (lines 3 and 7): they are ; comments in x.asm.', 'Translated → x.asm: 2 lines not translated (3, 7).', 'Translated → x.asm: 2 lines not translated.', '2 lines not translated.', '2 not translated.'], more: '' },
   'Not translated: lines 1, 2, 3, 4, 5, 6.', ['Translated → x.asm & assembled.', 'Translated → x.asm.', 'Translated.'], 4]);

// Watch: kept for the next visit
var WATCH_STORE = bpStore(), wSaid = [], wInput = { value: '' };
var WATCH = new Function('localStorage', 'document', 'sLog', 'renderWatches', featPart('const WATCH_KEY', 'function evalWatch') +
  '\nreturn { add: addWatch, remove: removeWatch, list: function () { return watches; } };');
var W1 = WATCH(WATCH_STORE, { getElementById: function () { return wInput; } }, function (m) { wSaid.push(m); }, function () {});
['AX', 'BL', '  ', 'DS:1000'].forEach(function (x) { wInput.value = x; W1.add(); });
W1.remove(0);
var W2 = WATCH(WATCH_STORE, { getElementById: function () { return wInput; } }, function (m) { wSaid.push(m); }, function () {});
check('the Watch rows come back after a reload', [W2.list(), JSON.parse(WATCH_STORE.getItem('workbench86_watch'))], [['BL', 'DS:1000'], ['BL', 'DS:1000']]);
for (i = 0; i < 20; i++) { wInput.value = 'R' + i; W2.add(); }
check('a 17th row is refused with a word, and its text stays in the box (before: without a word)', [W2.list().length, wSaid, wInput.value], [16, ['Watch holds 16 rows. Remove one with its × first.', 'Watch holds 16 rows. Remove one with its × first.', 'Watch holds 16 rows. Remove one with its × first.', 'Watch holds 16 rows. Remove one with its × first.', 'Watch holds 16 rows. Remove one with its × first.', 'Watch holds 16 rows. Remove one with its × first.'], 'R19']);
check('each remove button names its row', /aria-label="Remove \$\{esc\(watches\[i\]\)\} from Watch"/.test(FEAT), true);
// Storage full (tarayici-3 n6): the rows stay, and the line of what is not
// kept names them. Before, they were gone after a reload without a word.
var WATCH2 = new Function('localStorage', 'document', 'sLog', 'renderWatches', 'fsLost', featPart('const WATCH_KEY', 'function evalWatch') +
  '\nreturn { add: addWatch, list: function () { return watches; } };');
var wFull = bpStore(), wLost = []; wFull.full = true;
var W3 = WATCH2(wFull, { getElementById: function () { return wInput; } }, function () {}, function () {}, function (k) { wLost.push(k); });
wInput.value = 'AX'; W3.add(); wInput.value = 'BX'; W3.add();
check('storage full: the Watch rows stay on the page, and the line above the editor names them', [W3.list(), wLost], [['AX', 'BX'], ['the Watch rows', 'the Watch rows']]);
// The line itself (fsLost, fsBlockedText in app/files/store.js).
var STORE_R = readFile(TEST_ROOT + '/app/files/store.js');
var LOST = new Function('localStorage', 'fsNotice', STORE_R.slice(STORE_R.indexOf('\n// Local storage\n'), STORE_R.indexOf('\n// Notice\n')) +
  '\nreturn { lost: fsLost, blocked: fsBlockedText };');
var lsOk = bpStore(), lsNo = bpStore(), nOk = [], nNo = []; lsNo.full = true;
var L1 = LOST(lsOk, function (m, k) { nOk.push([m, k]); }), L2 = LOST(lsNo, function (m, k) { nNo.push([m, k]); });
var lostSaid = [L1.blocked()]; L1.lost('breakpoints'); L1.lost('breakpoints'); L1.lost('the Watch rows');
lostSaid.push(L2.blocked()); L2.lost('breakpoints');
check('what local storage cannot keep: one line that names all of it; with the site\'s storage blocked from the start, the files\' line names it and no second line comes (tarayici-3 n6, n7)',
  [lostSaid, nOk, nNo], [['Files cannot be kept in this browser: its site storage is blocked or unavailable. Download what you want to keep.',
    'Files, breakpoints and the Watch rows cannot be kept in this browser: its site storage is blocked or unavailable. Download what you want to keep.'],
   [['Breakpoints cannot be kept in this browser now: its storage is full or blocked. They stay while this page is open.', 'lost'],
    ['Breakpoints and the Watch rows cannot be kept in this browser now: its storage is full or blocked. They stay while this page is open.', 'lost']], []]);

// The column helpers' tab size
var tabSizeOf = new Function(featPart('function tabSizeOf', 'function getWordAtPos') + '\nreturn tabSizeOf;')();
check('the CSS tab-size is a number of columns, else 8 (before: 16px read as 16)', ['8', '4', ' 2 ', '16px', '0', '', 'normal'].map(tabSizeOf), [8, 4, 2, 8, 8, 8, 8]);

// The status bar and the banner (sLog, app/render/core.js)
// A refusal said with keepBanner is red in the status bar, and the banner
// keeps the assembler's errors (kod-2 #11, tarayici-2 n6: the 17th Watch row
// replaced them there).
var CORE_R = readFile(TEST_ROOT + '/app/render/core.js'), sLogAt = CORE_R.indexOf('function sLog(');
var SLOG = new Function('document', CORE_R.slice(sLogAt, CORE_R.indexOf('\n}\n', sLogAt) + 3) + '\nreturn sLog;');
var sEls = { log: { className: '', textContent: '', title: '' }, errorBanner: { hidden: true }, errorMsg: { textContent: '', scrollTop: 0 } };
var sLogT = SLOG({ getElementById: function (id) { return sEls[id] || null; } });
sLogT('Line 3: Unknown instruction: FOO', 1);
sLogT('Watch holds 16 rows. Remove one with its × first.', 1, true);
var sNow = [sEls.log.className, sEls.log.textContent, sEls.errorBanner.hidden, sEls.errorMsg.textContent];
sLogT('Assembled 3 instructions', 0);
check('a refusal is red in the status bar and leaves the banner of program errors as it was; a message that is not an error still closes it',
  [sNow, sEls.errorBanner.hidden], [['sb-item sb-log sb-error', 'Watch holds 16 rows. Remove one with its × first.', false, 'Line 3: Unknown instruction: FOO'], true]);

// sLogFit: the first form the bar shows whole; the full text as its tooltip,
// and for a screen reader (tarayici-3 #4, n1). Here a character is 4 pixels
// and the bar 100.
var fitAt = CORE_R.indexOf('function sLogFit(');
var SLOGFIT = new Function('document', 'fitStatusBar', CORE_R.slice(sLogAt, CORE_R.indexOf('\n}\n', sLogAt) + 3) + CORE_R.slice(fitAt, CORE_R.indexOf('\n}\n', fitAt) + 3) + '\nreturn sLogFit;');
function fitBar() {
  var log = { className: '', textContent: '', title: '', clientWidth: 100, kids: [], hasAttribute: function () { return true; }, appendChild: function (c) { this.kids.push(c); } };
  Object.defineProperty(log, 'scrollWidth', { get: function () { return this.textContent.length * 4; } });
  return log;
}
function fitRun(forms, more) {
  var log = fitBar();
  SLOGFIT({ getElementById: function (id) { return id === 'log' ? log : null; }, createElement: function () { return { className: '', textContent: '' }; } }, null)(forms, more, 0);
  return [log.textContent, log.title, log.kids.map(function (k) { return [k.className, k.textContent]; })];
}
var A30 = new Array(31).join('a'), B20 = new Array(21).join('b'), C40 = new Array(41).join('c'), D30 = new Array(31).join('d');
check('the status bar shows the first form it holds whole; the tooltip and a screen reader have the full text (before: the full text, cut)',
  [fitRun([A30, B20, 'c'], 'more'), fitRun(['short'], ''), fitRun(['short'], 'more'), fitRun([C40, D30], '')],
  [[B20, A30 + ' more', [['sr-only', ' ' + A30 + ' more']]], ['short', 'short', []], ['short', 'short more', [['sr-only', ' more']]], [D30, C40, [['sr-only', ' ' + C40]]]]);

// The bytes column (renderBytesCol286, app/panels/settings.js)
// A line deleted since Assemble takes its row away; the others move with
// their lines (lineNow). fitScrollReach is the highlighter's, which the eval
// above made global under JavaScriptCore: here it does nothing.
var SETTINGS_SRC = readFile(TEST_ROOT + '/app/panels/settings.js');
var BYTES_COL = new Function('document', 'asmOutput', 'lineNow', 'followTab', 'activeTabObj', 'hex16', 'hex8', 'bytesSrc286', 'bytesColOn', 'fitScrollReach',
  SETTINGS_SRC.slice(SETTINGS_SRC.indexOf('function bytesColShown286'), SETTINGS_SRC.indexOf('\n// Stack strip\n')) + '\nreturn renderBytesCol286;');
var bcEl = { hidden: false, innerHTML: '', title: '', scrollTop: 0, classList: { toggle: function () {} } }, bcTab = { key: 'b.asm' };
BYTES_COL({ getElementById: function (id) { return id === 'bytesCol' ? bcEl : { value: 'ORG 100H\nMOV AL,1\nOUT 90H,AL', scrollTop: 0 }; } },
  [{ ln: 2, addr: 0x100, bytes: [0xB0, 1] }, { ln: 3, addr: 0x102, bytes: [0x04, 2] }, { ln: 4, addr: 0x104, bytes: [0xE6, 0x90] }],
  function (l) { return { 2: 2, 3: 0, 4: 3 }[l]; }, bcTab, function () { return bcTab; }, hex16, hex8, null, true, null)();
check('the bytes column: a deleted line\'s row is gone, the line below it takes its own row (before the check: the deleted line\'s bytes at its old number)',
  (bcEl.innerHTML.match(/<span class="bc-row"[^>]*>[^<]*<\/span>/g) || []).map(function (r) { return r.replace(/<[^>]+>/g, ''); }), ['', '0100  B0 01', '0104  E6 90']);

// The "?" sheet says what the guide says (tarayici-2 n3, kod-2 #8j)
var SHEET = MAIN.slice(MAIN.indexOf('function openShortcuts'), MAIN.indexOf('function closeShortcuts'));
check('the "?" sheet: Option on a Mac, Translate with Ctrl+Enter, the Explorer (before: Alt only, Assemble & Load, File Browser)',
  [/let alt = \/Mac\/\.test\(navigator\.platform\) \? 'Option' : 'Alt';/.test(SHEET), (SHEET.match(/\$\{alt\}\+/g) || []).length, /Assemble and load, or Translate to ASM on a high level tab/.test(SHEET),
    /Focus the Explorer \(showing it if hidden\)/.test(SHEET), /File Browser|Alt\+/.test(SHEET)], [true, 5, true, true, false]);

// Where the page calls them
// The pieces above are called from the page's code: the call sites, read from
// the files (a missing call made each fix of this layer a dead one).
function bodyOf(file, name) {
  var src = readFile(TEST_ROOT + '/' + file), a = src.search(new RegExp('^(async )?function ' + name + '\\(', 'm'));
  return a < 0 ? '' : src.slice(a, src.indexOf('\n}', a));
}
var CALLS = [
  ['app/main/editor.js', 'updLn', 'bpFollowText();'], ['app/main/editor.js', 'updLn', 'bpSayAgain();'], ['app/main/editor.js', 'updLn', 'curLine = lineNow(al.ln)'],
  ['app/main/editor.js', 'openLocalFile', 'bpEdit(name, bpText(name), content)'],
  ['app/main/sim.js', 'bpStop', 'bpProgram()'], ['app/main/sim.js', 'bpStop', 'bpSay(al.ln)'],
  ['app/editor/features.js', 'updateCurLineBar', 'lineNow(al.ln)'], ['app/editor/features.js', 'measureCharWidth', '_tabSize = tabSizeOf(cs.tabSize)'],
  ['app/editor/features.js', 'posFromMouse', 'charAtColumn(lineText, col, _tabSize)'], ['app/editor/features.js', 'showTooltipAt', 'columnOfChar('],
  ['app/editor/features.js', 'onEditorMouseMove', 'HL_UNSUPPORTED.has(upper) && !hlRefusedAt(lineText, info.start, info.word)'],
  ['app/editor/features.js', 'onEditorMouseMove', "errMsg && tip && HL_UNSUPPORTED.has(upper) ? errMsg + '. '"],
  ['app/editor/features.js', 'onEditorMouseMove', '(ownName || !HL_UNSUPPORTED.has(upper))'],
  ['app/editor/features.js', 'updateGhostText', 'ghostCandidates(ed.value, ed.selectionStart)'],
  ['app/editor/features.js', 'addWatch', 'saveWatches()'], ['app/editor/features.js', 'removeWatch', 'saveWatches()'],
  ['app/panels/settings.js', 'renderBytesCol286', 'lineNow(it.ln)'],
  ['app/files/core.js', 'showTab', 'bpShow(key)'], ['app/files/core.js', 'addDynamicFile', 'bpFresh(name)'], ['app/files/zip.js', 'zipAdd', 'bpFresh(f.name)'],
  ['app/files/dirs.js', 'fileKeyFollow', 'bpRekey(old, key)'], ['app/files/dirs.js', 'fileKeyForget', 'bpDrop(key)'],
  ['app/files/save.js', 'copyOnEdit', 'bpCopy(from, name)'], ['app/files/tree.js', 'duplicateFile', 'bpDuplicate(key, name)'],
  ['app/files/store.js', 'fsStart', 'bpRestored(renamed)'], ['app/files/sync.js', 'fsAdopt', 'bpTextFrom(c.name, c.content)'],
  ['app/files/sync.js', 'fsFollow', 'bpFollow(() => fileRekey(f, m.to))'], ['app/files/folder.js', 'folderDisconnect', 'bpLetGo(f.name)'],
  ['app/files/folder-io.js', 'fdApply', 'bpFolderFile(f.name, d.text)'], ['app/files/folder-io.js', 'fdTake', "if (f.name !== activeTabKey && typeof bpEdit === 'function') {\n    let t = openTabs.find(x => x.key === f.name);\n    bpEdit(f.name, t ? t.content : f.content, d.text)"],
  ['core/transpiler/bridge.js', 'compileIfC', 'sLogFit(said.forms, said.more, 0)'], ['core/transpiler/bridge.js', 'compileIfC', "compileCtoASM(cSrc, report, ext ? ext[1].toLowerCase() : '')"],
  ['core/transpiler/bridge.js', 'compileIfC', "if (was && typeof bpEdit === 'function') bpEdit(asmKey, typeof bpText === 'function' ? bpText(asmKey) : was.content, asmCode);\n  addDynamicFile(asmKey, asmCode, 'generated');"],
  ['app/files/sync.js', 'fsPull', "bpFollow(() => fileKeyForget(name))"], ['app/main/editor.js', 'bpEdit', 'bpAsmEdit(key, from, to, map); bpLinkEdit(key, from, to, map);'],
  ['app/files/save.js', 'fsFlush', 'bpLinkOut(puts.map(p => p.rec))'], ['app/main/editor.js', 'bpTextFrom', 'bpLinkIn(key, text);'],
  ['app/main/editor.js', 'bpFollowText', 'bpPastAdd(key, text);'], ['app/main/editor.js', 'bpTextFrom', 'bpPastAdd(key, text);'],
  ['app/main/sim.js', 'irqDue', 'irqTakeable()'], ['app/files/store.js', 'fsStart', 'fsBlockedText()'], ['app/editor/features.js', 'saveWatches', "fsLost('the Watch rows')"], ['app/main/editor.js', 'bpWrite', "fsLost('breakpoints')"]];
check('each is called where it belongs', CALLS.filter(function (c) { return bodyOf(c[0], c[1]).indexOf(c[2]) < 0; }).map(function (c) { return c[1] + ': ' + c[2]; }), []);
var HTML = readFile(TEST_ROOT + '/index.html'), PALETTE = readFile(TEST_ROOT + '/app/ui/command-palette.js');
check('F9 in the editor, the palette\'s command, a status bar that is read out, a click on a number (before: the mouse only, nothing read out)',
  [/e\.key === 'F9' && [^\n]*document\.activeElement === ed\)[\s\S]{0,80}bpToggleHere\(\)/.test(MAIN), /label: 'Toggle Breakpoint on This Line', key: 'F9', run: \(\) => bpToggleHere\(\)/.test(PALETTE),
    /id="log" role="status" aria-live="polite" aria-atomic="true"/.test(HTML), /if \(line\) bpToggle\(line\);/.test(MAIN), /window\.addEventListener\('storage', function\(e\)/.test(MAIN)],
  [true, true, true, true, true]);
check('the browser does not put back the speed box or the Memory address box after Back (before: Max shown at 20 Hz, 0080:2000 over a dump of 0080:0100)',
  [/<select id="spd" autocomplete="off"/.test(HTML), /<input id="memAddr" type="text" value="0080:0100" autocomplete="off"/.test(readFile(TEST_ROOT + '/app/panels/layout.js'))], [true, true]);
check('Alt+Down and Alt+Up in the editor show the other words', /e\.altKey && !e\.ctrlKey && !e\.metaKey && !e\.shiftKey && \(e\.key === 'ArrowDown' \|\| e\.key === 'ArrowUp'\) &&\s+ghostNext\(e\.key === 'ArrowDown' \? 1 : -1\)\) \{ e\.preventDefault\(\); return; \}/.test(FEAT), true);
check('How to use says what Cmd and Ctrl+click do, in both languages', [/<code>Cmd\+click<\/code> on a Mac, <code>Ctrl\+click<\/code> elsewhere, goes to where a name is defined/.test(howto),
  /Mac'te <code>Cmd\+t[^<]*<\/code>, [^<]* <code>Ctrl\+t[^<]*<\/code> bir ad/.test(howto)], [true, true]);

var SEARCH = readFile(TEST_ROOT + '/app/ui/search-replace.js');
check('no tab stop of 8 written in; the find mark counts with visCol itself (before: a copy of it, visualCol)', [/TAB_STOP|c \+ 8 - c % 8/.test(MAIN), /c \+ 8 - c % 8|function visualCol/.test(SEARCH), (SEARCH.match(/\bvisCol\(/g) || []).length], [false, false, 3]);

report('editor');
