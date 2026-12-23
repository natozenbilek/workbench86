// assembleSource, the assembler without its side effects.
//
// The Assemble button (doAssemble) is assembleSource(src) followed by loading
// the program. A check made while the student types would call assembleSource
// on every pause, so it must leave every global of the engine as it was: the
// simulator, the loaded program, the log, and the two globals the expression
// code reads while it works (exprFinalPass, asmLabelNames). The sources are the
// example programs and, made from each with a fixed seed, 36 broken copies:
// lines deleted, doubled, swapped, a label renamed or defined twice, a wrong line
// put in, an END in the middle, a line of about 4,000 characters, either side of
// the limit. Then Assemble on the same source must show and load what
// assembleSource returned: the same messages and red lines, or the same bytes
// in memory, labels and lines and no red line left. A failed Assemble keeps the
// program loaded before it and changes only the names, the red lines and the
// log. This suite cannot hold the code from before
// assembleSource existed, so the messages of each kind of error are pinned below
// as that code gave them. JavaScriptCore, the fallback of run.sh, is much
// slower, so under it every third source is tried.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// A small fixed generator, so every run tries the same sources.
var seed = 20261202;
function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; }

var BAD_LINES = ['MOV AX,', 'JMP NOWHERE', 'MOV AL,300H', 'POP CS', 'ADD [BX],1', 'DB 1,,2',
  'MOV AX,(((1)', "CMP AL,'AB'", 'SHL AL,CX', 'IN AL,DX,1', 'ORG FOO', 'X EQU Y',
  'MOV AX,BX+1', 'DW 1 DUP', 'LOOP', 'MOV CS,AX', 'INCLUDE OTHER.INC', 'MOV AL,K\nK EQU 300H'];

function broken(src) {
  var ls = src.split('\n'), n = ls.length, i = rnd(n), j = rnd(n);
  switch (rnd(8)) {
    case 0: ls.splice(i, 1); break;
    case 1: ls.splice(i, 0, ls[i]); break;
    case 2: var t = ls[i]; ls[i] = ls[j]; ls[j] = t; break;
    case 3: ls.splice(i, 0, BAD_LINES[rnd(BAD_LINES.length)]); break;
    case 4: ls.splice(i, 0, 'END'); break;
    // 3,982 to 4,024 characters: the limit is 4,000.
    case 5: ls.splice(i, 0, 'L' + i + ': DB ' + new Array(1988 + rnd(21)).join('1,') + '1'); break;
    case 6: case 7:
      // A label renamed where it is defined (its uses are left), or defined twice.
      var defs = [];
      for (var k = 0; k < n; k++) { var m = /^\s*(\w+)\s*:/.exec(ls[k]); if (m) defs.push([k, m[1]]); }
      if (!defs.length) { ls.splice(i, 1); break; }
      var d = defs[rnd(defs.length)];
      if (rnd(2)) ls[d[0]] = ls[d[0]].replace(d[1], d[1] + 'X');
      else ls.splice(i, 0, d[1] + ': NOP');
  }
  return ls.join('\n');
}

// No example has a DW line. These two do, and the second goes back with ORG
// over bytes it put earlier. They come first, so JavaScriptCore tries them too.
var MORE = [['words', 'MOV AX,[W]\nMOV BX,[W+2]\nHLT\nW DW 1234H, 0ABCDH\nT DW 3 DUP (7)'],
  ['words, ORG back', "ORG 200H\nJMP GO\nMSG DB 'HI',0\nTAB DW MSG, GO, -1\nGO: MOV SI,TAB\nHLT\nORG 202H\nDB 90H"]];
var manifest = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json'));
var SOURCES = [], found = 0;
MORE.forEach(function (e) { SOURCES.push(e); });
manifest.forEach(function (e) {
  var src = readFile(TEST_ROOT + '/examples/' + e.file);
  if (src === null) return;
  found++;
  SOURCES.push([e.file, src]);
  for (var k = 0; k < 36; k++) SOURCES.push([e.file + ' broken ' + k, broken(src)]);
});
MORE.forEach(function (e) { for (var k = 0; k < 36; k++) SOURCES.push([e[0] + ' broken ' + k, broken(e[1])]); });
check('every example is read', found, manifest.length);

// Every name the engine declares at the top level (and the stubs), read from
// its files, so a global added later is watched too.
var NAMES = [];
(function () {
  var files = ['tests/stubs.js'].concat(readFile(TEST_ROOT + '/tests/engine-files.txt').split('\n').filter(Boolean));
  files.forEach(function (f) {
    var text = readFile(TEST_ROOT + '/' + f), re = /^(let|var|const|function)\s+([A-Za-z_$][\w$]*)/gm, m;
    while ((m = re.exec(text))) {
      NAMES.push(m[2]);
      if (m[1] === 'function') continue;
      // The other names of the same declaration: after a comma outside brackets
      // and strings, up to the semicolon that ends it.
      var depth = 0, q = '', at = m.index + m[0].length;
      for (; at < text.length; at++) {
        var c = text[at];
        if (q) { if (c === '\\') at++; else if (c === q) q = ''; continue; }
        if (c === "'" || c === '"' || c === '`') q = c;
        else if ('([{'.indexOf(c) >= 0) depth++;
        else if (')]}'.indexOf(c) >= 0) depth--;
        else if (c === ';' && depth === 0) break;
        else if (c === ',' && depth === 0) {
          var n = /^\s*([A-Za-z_$][\w$]*)/.exec(text.slice(at + 1, at + 80));
          if (n) NAMES.push(n[1]);
        }
      }
    }
    // A second function on the same line: function getAH(){...} function getAL(){...}
    var re2 = /\}[ \t]*function\s+([A-Za-z_$][\w$]*)\s*\(/g;
    while ((m = re2.exec(text))) NAMES.push(m[1]);
  });
})();
check('the engine\'s names are found', NAMES.length > 150 && NAMES.indexOf('asmLabelNames') >= 0 && NAMES.indexOf('stepFuture') >= 0 && NAMES.indexOf('mem') >= 0, true);

// One function that reads them all: an eval per name is slow under JavaScriptCore.
var readNames = eval('(function () { var v = [];\n' + NAMES.map(function (n) {
  return 'try { v.push(' + n + '); } catch (e) { v.push(undefined); }';
}).join('\n') + '\nreturn v; })');
function hashBytes(a, step) {
  var h = 2166136261;
  for (var i = 0; i < a.length; i += step) h = Math.imul(h ^ a[i], 16777619) >>> 0;
  return h;
}
function noBytes(k, x) { return ArrayBuffer.isView(x) ? 'bytes' + x.length : x; }
// A value and what is in it. Memory and other large arrays are sampled every
// 61st byte here (a fill or a clear shows) and read in full every 25th source.
function sig(v, full) {
  if (typeof v === 'function') return 'function';
  if (v === null || typeof v !== 'object') return typeof v + ':' + String(v);
  if (ArrayBuffer.isView(v)) return 'bytes:' + hashBytes(v, v.length > 4096 && !full ? 61 : 1);
  try {
    if (v instanceof Set || v instanceof Map) return v.constructor.name + ':' + JSON.stringify(Array.from(v), noBytes);
    return JSON.stringify(v, noBytes);
  } catch (e) { return 'object'; }
}
function snapshot(full) { return readNames().map(function (v) { return [v, sig(v, full)]; }); }
function changed(a, b, skip) {
  for (var i = 0; i < a.length; i++)
    if ((!skip || skip.indexOf(NAMES[i]) < 0) && (a[i][0] !== b[i][0] || a[i][1] !== b[i][1])) return NAMES[i];
  return null;
}
function setStr(s) { return JSON.stringify(Array.from(s)); }

// Memory outside segment 80H, where Assemble puts the program, gets a pattern,
// so a clear shows. Assemble clears memory, so the pattern is put back before
// every source: in full before a source read in full, else at the bytes the
// sampled hash reads. Segment 80H keeps the program, which then runs.
var LOAD_LO = pa(0x80, 0), LOAD_HI = pa(0x80, 0x10000);
function paint(every) {
  for (var a = 0; a < mem.length; a += every) if (a < LOAD_LO || a >= LOAD_HI) mem[a] = (a * 7 + (a >> 8) + 1) & 0xFF;
}
// What a good Assemble must have put in memory: the bytes of every item, a
// later item over an earlier one, and nothing else in the sampled bytes.
function loadedBadly(out) {
  var want = new Map(), bad = null;
  out.forEach(function (it) {
    if (it.type === 'data' && it.words) it.words.forEach(function (w, j) {
      var p = pa(0x80, it.addr + j * 2); want.set(p, w & 0xFF); want.set((p + 1) & 0xFFFFF, (w >> 8) & 0xFF);
    });
    else if (it.bytes) it.bytes.forEach(function (b, j) { want.set(pa(0x80, it.addr + j), b & 0xFF); });
  });
  want.forEach(function (v, p) { if (bad === null && mem[p] !== v) bad = p.toString(16) + 'H'; });
  for (var a = 0; a < mem.length && bad === null; a += 61) if (!want.has(a) && mem[a] !== 0) bad = a.toString(16) + 'H not cleared';
  return bad;
}
// What a failed Assemble may change: the names, the red lines, the log, and the
// editor the test writes the source into.
var MAY_CHANGE = ['asmLabelNames', 'asmErrLines', '__log', '__ed'];

var counts = { ok: 0, failed: 0, exception: 0 };
var firstImpure = null, firstUnlike = null;

for (var s = 0; s < SOURCES.length; s += IS_JXA ? 3 : 1) {
  var name = SOURCES[s][0], src = SOURCES[s][1], full = s % 25 === 0;
  // Something loaded first now and then, so there is a program, a log and names to keep.
  if (s % 37 === 0) { assemble(SOURCES[s][1]); __log.push('kept'); }
  // A machine that has run, so a value put back to how Assemble leaves it shows.
  try { step(30); } catch (e) {}
  curInstr = curDesc = lastDiff = patDisplay = 'run ' + s;
  paint(full ? 1 : 61);
  var before = snapshot(full), r;
  try { r = assembleSource(src); } catch (e) { counts.exception++; continue; }
  var after = snapshot(full), what = changed(before, after);
  if (what && !firstImpure) firstImpure = name + ': ' + what;
  counts[r.ok ? 'ok' : 'failed']++;

  // Now Assemble, and compare what it did with what assembleSource returned.
  // Red lines from before, which a good Assemble clears.
  asmErrLines = new Set([1, 2]);
  var res = assemble(src), why = null;
  if (res.ok !== r.ok) why = 'ok';
  else if (setStr(asmLabelNames) !== setStr(r.labelNames)) why = 'names';
  else if (!r.ok) {
    if (__log[0] !== 'ERR: ' + r.errors.map(function (e) { return 'Line ' + e.ln + ': ' + e.msg; }).join('\n')) why = 'log';
    else if (setStr(asmErrLines) !== JSON.stringify(r.errors.map(function (e) { return e.ln; }).filter(function (ln, i, a) { return a.indexOf(ln) === i; }))) why = 'error lines';
    else if ((what = changed(after, snapshot(full), MAY_CHANGE))) why = 'a failed Assemble changed ' + what;
  } else if (JSON.stringify(asmOutput) !== JSON.stringify(r.output)) why = 'output';
  else if (JSON.stringify(labels) !== JSON.stringify(r.labels)) why = 'labels';
  else if (setStr(instrLines) !== setStr(r.instrLineSet) || progOrg !== r.org) why = 'lines or org';
  else if (asmErrLines.size) why = 'red lines left';
  else if ((what = loadedBadly(r.output))) why = 'memory at ' + what;
  if (why && !firstUnlike) firstUnlike = name + ' (' + why + ')';
}
check('assembleSource changes no global', firstImpure, null);
check('Assemble shows and loads what assembleSource returned', firstUnlike, null);
check('no source throws', counts.exception, 0);
// Both kinds of source must be there, or the checks above prove little.
check('some sources assemble and some fail', counts.ok > 100 && counts.failed > 100, true);
// The loaded words, read by the program itself.
assemble(MORE[0][1]);
step(10);
check('the program reads the words Assemble loaded', [AX, BX], [0x1234, 0xABCD]);

// The messages, as the code before assembleSource gave them.
function errorsOf(src) { return assembleSource(src).errors; }
[['JMP NOWHERE', 'Unknown label NOWHERE'],
 ['MOV AL,300H', 'Constant 300H (= 768) does not fit in a byte'],
 ['POP CS', 'POP CS is not a valid 8086 instruction'],
 ['MOV AX,', 'MOV takes two operands, not 1'],
 ['X9 EQU Y9', 'Unknown name Y9'],
 ['DB 1,,2', 'Empty item in the DB list'],
 ['MOV AX,(((1)', 'Missing ) in (((1)'],
 ['SHL AL,CX', 'The count of SHL is 1, CL or a number, not CX'],
 ['ORG', 'Unknown instruction: ORG'],
 ['DW 1 DUP', 'DUP belongs in a DB or DW line'],
 ['INCLUDE OTHER.INC', 'INCLUDE takes PATCALLS.INC only: its names are built in'],
 ['INCLUDE PATCALLS.INC.BAK', 'INCLUDE takes PATCALLS.INC only: its names are built in'],
 ['INCLUDE', 'INCLUDE takes PATCALLS.INC only: its names are built in'],
 ['START: INCLUDE PATCALLS.INC', 'INCLUDE goes on a line of its own, with no label'],
 ['IN AL,DX,1', 'IN takes two operands, not 3'],
 ['MOV CS,AX', 'MOV cannot load CS; the 80286 rejects it'],
 ['LOOP', 'LOOP takes one operand, not 0'],
 ['MOV AX,1AXH', '1AXH is not a number'],
 ["MOV AL,'AB'", "Constant 'AB' (= 16706) does not fit in a byte"],
 ['MOV AX,BX+1', 'Register BX cannot be part of a number'],
 ['MOV AX,[DX]', 'DX cannot address memory; use BX, BP, SI or DI'],
 ['DB 300', 'Value 300 does not fit in a byte']].forEach(function (c) {
  check('message: ' + c[0], errorsOf(c[0] + '\nHLT'), [{ ln: 1, msg: c[1] }]);
});
// INCLUDE as a name, as the 2026-11-14 release took it (kod-3 #5): a label, an EQU, a DB or a DW
// of that name. Before, each was "INCLUDE takes PATCALLS.INC only".
check('INCLUDE: NOP, INCLUDE EQU 5, INCLUDE DB 5 and INCLUDE DW 5 assemble, as in the 2026-11-14 release',
  ['INCLUDE: NOP\nJMP INCLUDE', 'INCLUDE EQU 5\nMOV AL,INCLUDE', 'INCLUDE DB 5\nMOV AL,[INCLUDE]', 'INCLUDE DW 5\nNOP', 'include: nop'].map(function (s) { var r = assembleSource('ORG 100H\n' + s); return r.ok ? r.symbols.has('INCLUDE') : r.errors; }),
  [true, true, true, true, true]);
var longLine = 'X: DB ' + new Array(2101).join('1,') + '1';
r = assembleSource(longLine + '\nMOV AX,X\nHLT');
check('a line over 4,000 characters is an error, and its label is not defined', [r.errors, r.symbols.has('X')],
  [[{ ln: 1, msg: 'More than 4000 characters on one line' }, { ln: 2, msg: 'Unknown name X' }], false]);
check('a long comment is not', assembleSource('NOP ; ' + new Array(5001).join('x') + '\nHLT').ok, true);
check('message: more than 64 KB of data', errorsOf('DB 40000 DUP (0)\nDB 30000 DUP (0)\nHLT'),
  [{ ln: 2, msg: 'The DB and DW lines make more than 64 KB of data in all' }]);

// The symbol table: every definition before END, in any case, of any form.
var SYM = [
  'INCLUDE PATCALLS.INC',   // 1
  'START: MOV AX,COUNT',    // 2
  'LOOP1 MOV BX,1',         // 3  a label without a colon, before an instruction
  'COUNT EQU 10',           // 4
  "MSG DB 'HI'",            // 5
  'TABLE: DW 1,2',          // 6
  '; INCLUDE PATCALLS.INC', // 7  a comment
  'ORG 200H',               // 8
  'HERE:',                  // 9  a label alone on its line
  'loop2: nop',             // 10 small letters
  'HLT',                    // 11
  'END',                    // 12
  'AFTER: NOP'              // 13 after END: not defined
].join('\n');
r = assembleSource(SYM);
check('symbols: the program assembles', [r.ok, r.errors], [true, []]);
check('symbols: names, lines and kinds', Array.from(r.symbols.entries()), [
  ['START', [{ ln: 2, kind: 'label' }]],
  ['LOOP1', [{ ln: 3, kind: 'label' }]],
  ['COUNT', [{ ln: 4, kind: 'equ' }]],
  ['MSG', [{ ln: 5, kind: 'data' }]],
  ['TABLE', [{ ln: 6, kind: 'data' }]],
  ['HERE', [{ ln: 9, kind: 'label' }]],
  ['LOOP2', [{ ln: 10, kind: 'label' }]]]);
check('symbols: the INCLUDE line', r.includeLines, [1]);
check('symbols: an EQU name is not an address', [r.labelNames.has('COUNT'), r.labelNames.has('MSG'), r.labelNames.has('HERE')], [false, true, true]);
check('symbols: the values', [r.labels.START, r.labels.COUNT, r.labels.HERE, r.labels.LOOP2, r.labels.AFTER], [0x100, 10, 0x200, 0x200, undefined]);
check('symbols: a name defined twice has both lines', assembleSource('L: NOP\nl: NOP\nHLT').symbols.get('L'), [{ ln: 1, kind: 'label' }, { ln: 2, kind: 'label' }]);

// Errors come with their line, and the message is the text Assemble shows.
r = assembleSource('MOV AX,1\nJMP NOWHERE\nMOV AL,300H\nHLT');
check('errors: lines', r.errors.map(function (e) { return e.ln; }), [2, 3]);
assemble('MOV AX,1\nJMP NOWHERE\nMOV AL,300H\nHLT');
check('errors: Assemble shows the same', __log[0], 'ERR: Line 2: ' + r.errors[0].msg + '\nLine 3: ' + r.errors[1].msg);

// An exception inside still puts the two globals back.
var keepEncoder = assembleInstruction, namesBefore = asmLabelNames, thrown = null;
assembleInstruction = function () { throw new Error('made to fail'); };
try { assembleSource('X: NOP\nHLT'); } catch (e) { thrown = e.message; }
assembleInstruction = keepEncoder;
check('an exception comes through', thrown, 'made to fail');
check('after it the globals are put back', [exprFinalPass, asmLabelNames === namesBefore], [true, true]);
check('and the assembler still works', assemble('X: NOP\nJMP X').ok, true);

report('assemble-source');
