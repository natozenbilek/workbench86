// PATCALLS.INC (built-in) and the rules of Cmd+click / Ctrl+click.
//
// The text of the read-only tab (app/editor/patcalls-inc.js) must name every
// PATCALLS name once and nothing else, assemble without an error, and give
// each name the value of the table in core/cpu/core.js. The rules of a click
// (app/editor/symbols.js) are checked on small sources, and on the example
// programs and copies of them with a label defined a second time: for every
// JMP, conditional jump, CALL and LOOP to one name, the line the click goes to
// must be the one whose address the assembler put in the bytes.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}
// The three files of the page, read in one piece so their constants see each other,
// and here, where the engine's names are in scope.
eval(['app/highlighter/constants.js', 'app/editor/patcalls-inc.js', 'app/editor/symbols.js']
  .map(function (f) { return readFile(TEST_ROOT + '/' + f); }).join('\n'));

// === The text ===
var TEXT = patcallsIncText();
var NAMES = Object.keys(PATCALLS);
var eqLines = TEXT.split('\n').filter(function (l) { return /^\w+\s+EQU\b/.test(l); });
var named = eqLines.map(function (l) { return l.split(/\s/)[0]; });
check('51 names in the table', NAMES.length, 51);
check('every name once', NAMES.filter(function (n) { return named.filter(function (m) { return m === n; }).length !== 1; }), []);
check('no other name', named.filter(function (n) { return NAMES.indexOf(n) < 0; }), []);
var r = assembleSource(TEXT);
check('the text assembles', [r.ok, r.errors], [true, []]);
check('each name has the value of the table', NAMES.filter(function (n) { return r.labels[n] !== PATCALLS[n]; }), []);
check('the note is at the top', TEXT.indexOf("; PATCALLS.INC (built-in): workbench86's own definitions") === 0 &&
  TEXT.replace(/\n; /g, ' ').indexOf("This is not the board maker's or the course's file.") > 0, true);
check('the same text each time', patcallsIncText() === TEXT, true);
check('no line over 72 characters', TEXT.split('\n').filter(function (l) { return l.length > 72; }), []);
check('the line of a name', [patcallsIncLine('WRCHAR') > 0, TEXT.split('\n')[patcallsIncLine('wrchar') - 1].indexOf('WRCHAR') === 0, patcallsIncLine('NOPE')], [true, true, 0]);

// === The rules ===
var SRC = [
  'INCLUDE PATCALLS.INC',          // 1
  'START: MOV AL,COUNT ; START',   // 2
  'LOOP1 MOV BX,1',                // 3  a label with no colon
  'COUNT EQU 10',                  // 4
  "MSG DB 'START',0",              // 5
  '  JMP START',                   // 6
  '  JMP LATER',                   // 7  forward
  '  MOV AH,WRCHAR',               // 8
  '  INT 28H',                     // 9
  'EXIT: NOP',                     // 10 the program's own EXIT
  '  MOV AH,EXIT',                 // 11
  '  CALL NOWHERE',                // 12
  'LATER: NOP',                    // 13
  'dup2: NOP',                     // 14
  '  JMP DUP2',                    // 15
  'DUP2: NOP',                     // 16
  'DELY: LOOP DELY',               // 17 a use on the line that defines it
  'INCLUDE OTHER.INC',             // 18
  'END',                           // 19
  'AFTER: NOP'                     // 20
].join('\n');
var S = assembleSource(SRC);
function at(line, word, nth) {   // the column of the nth (from 0) word on the line
  var l = SRC.split('\n')[line - 1], i = -1;
  for (var k = 0; k <= (nth || 0); k++) i = l.indexOf(word, i + 1);
  return i;
}
function t(line, col) { return gotoTarget(SRC, S, line, col); }
check('INCLUDE PATCALLS.INC, on INCLUDE and on the name', [t(1, 0), t(1, 12)], [{ kind: 'include' }, { kind: 'include' }]);
check('another INCLUDE', t(18, 10), { kind: 'otherInclude', name: 'OTHER.INC' });
check('INCLUDE PATCALLS.INC.BAK is another file, as the assembler says (before: Cmd+click opened PATCALLS.INC)',
  gotoTarget('INCLUDE PATCALLS.INC.BAK', assembleSource('INCLUDE PATCALLS.INC.BAK'), 1, 10), { kind: 'otherInclude', name: 'PATCALLS.INC.BAK' });
var INC_NAME = 'INCLUDE EQU 5\nMOV AL,INCLUDE';
check('INCLUDE EQU 5 defines a name, as the assembler takes it: Cmd+click on it is the name (before: another file, EQU)',
  gotoTarget(INC_NAME, assembleSource(INC_NAME), 1, 0).kind, 'self');
check('a use goes to the definition above', t(6, at(6, 'START')), { kind: 'def', name: 'START', line: 2, at: 0 });
check('a forward use goes to the definition below', t(7, at(7, 'LATER')).line, 13);
check('an EQU name', t(2, at(2, 'COUNT')).line, 4);
check('the definition itself', t(2, 0), { kind: 'self', name: 'START', others: [] });
check('a label without a colon, a DB label', [t(3, 0).kind, t(5, 0).kind], ['self', 'self']);
check('a PATCALLS name the program does not define', t(8, at(8, 'WRCHAR')), { kind: 'patcalls', name: 'WRCHAR' });
check('the program\'s own EXIT wins', t(11, at(11, 'EXIT')), { kind: 'def', name: 'EXIT', line: 10, at: 0 });
check('a name defined nowhere', t(12, at(12, 'NOWHERE')), { kind: 'unknown', name: 'NOWHERE' });
check('a name defined twice, in another case: the one above', t(15, at(15, 'DUP2')).line, 14);
check('its definition knows the other one', t(14, 0), { kind: 'self', name: 'dup2', others: [16] });
check('nothing on a comment, a string, a number, $, a register, an instruction',
  [t(2, at(2, 'START', 1)), t(5, at(5, 'START')), t(9, at(9, '28H')), t(9, at(9, 'INT')), t(2, at(2, 'AL')), t(6, at(6, 'JMP'))],
  [null, null, null, null, null, null]);
check('a use on the line of its own definition', [t(17, at(17, 'DELY', 1)), t(17, 0).kind], [{ kind: 'def', name: 'DELY', line: 17, at: 0 }, 'self']);
check('$', gotoTarget('  JMP $', assembleSource('  JMP $'), 1, 6), null);
check('a name after END is not defined', t(20, 0), { kind: 'unknown', name: 'AFTER' });
check('the messages', [gotoMessage(t(12, at(12, 'NOWHERE'))), gotoMessage(t(14, 0)), gotoMessage(t(18, 10)), gotoMessage(t(2, 0))],
  ['NOWHERE is not defined in this file', 'dup2 is defined here (also on line 16)', 'Only PATCALLS.INC can be included', 'START is defined here']);
check('the hints', [gotoHint(t(6, at(6, 'START')), 'Ctrl'), gotoHint(t(1, 0), '⌘'), gotoHint(t(8, at(8, 'WRCHAR')), 'Ctrl')],
  ['Ctrl+click: go to line 2', '⌘+click: open PATCALLS.INC (built-in)', 'Ctrl+click: WRCHAR in PATCALLS.INC (built-in)']);

// === Against the assembler ===
// The address of a line: its own item, or for a label alone on its line, the next item.
function lineAddr(out, ln) {
  for (var i = 0; i < out.length; i++) if (out[i].ln >= ln) return out[i].ln === ln || out[i].type ? out[i].addr : null;
  return null;
}
function jumpTarget(it) {
  var b = it.bytes, d;
  if (!b) return null;
  if (b.length === 2 && ((b[0] >= 0x70 && b[0] <= 0x7F) || (b[0] >= 0xE0 && b[0] <= 0xE3) || b[0] === 0xEB)) d = b[1] << 24 >> 24;
  else if (b.length === 3 && (b[0] === 0xE8 || b[0] === 0xE9)) d = (b[1] | b[2] << 8) << 16 >> 16;
  else return null;
  return (it.addr + b.length + d) & 0xFFFF;
}
var seed = 20261203;
function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; }
var manifest = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json'));
var sources = [];
manifest.forEach(function (e) {
  var src = readFile(TEST_ROOT + '/examples/' + e.file);
  if (src === null) return;
  sources.push([e.file, src]);
  // A label of the program defined a second time somewhere else.
  for (var k = 0; k < 4; k++) {
    var ls = src.split('\n'), defs = [];
    ls.forEach(function (l, i) { var m = /^(\w+):/.exec(l); if (m) defs.push(m[1]); });
    if (!defs.length) break;
    ls.splice(rnd(ls.length + 1), 0, defs[rnd(defs.length)] + ': NOP');
    sources.push([e.file + ' twice ' + k, ls.join('\n')]);
  }
});
var jumps = 0, twice = 0, wrong = null;
sources.forEach(function (s) {
  var a = assembleSource(s[1]);
  if (!a.ok) return;
  var ls = s[1].split('\n');
  a.output.forEach(function (it) {
    if (it.type !== 'instr') return;
    var m = /^(?:\w+\s*:)?\s*(J\w+|CALL|LOOP\w*)\s+(?:SHORT\s+)?([A-Za-z_]\w*)\s*$/i.exec(stripComment(ls[it.ln - 1]));
    if (!m) return;
    var to = jumpTarget(it), defs = a.symbols.get(m[2].toUpperCase());
    if (to === null || !defs) return;
    var g = gotoTarget(s[1], a, it.ln, stripComment(ls[it.ln - 1]).replace(/\s+$/, '').length - m[2].length);   // the operand, last on the line
    jumps++;
    if (defs.length > 1) twice++;
    if (!g || g.kind !== 'def' || lineAddr(a.output, g.line) !== to) {
      if (!wrong) wrong = s[0] + ' line ' + it.ln + ': ' + JSON.stringify(g) + ' vs ' + to.toString(16);
    }
  });
});
check('every jump goes where the assembler jumps', wrong, null);
// README.md, README.tr.md and CHANGELOG.md give these two numbers: change them there too.
check('jumps checked, and how many go to a name defined twice', [jumps, twice], [1215, 383]);

report('patcalls');
