// ============================================================
// workbench86 Go to definition: what a Cmd+click or Ctrl+click on a place means
// ============================================================
//
// The rules only: app/editor/goto.js does the click. The definitions come from
// assembleSource (core/assembler/parser.js), so a file with errors works too.
// tests/patcalls.test.js checks the rules and, on the example programs, that
// the definition chosen for a jump is the one the assembler jumps to.

// Words that are never a name of the program: mnemonics, registers, directives
// and the operators of expressions.
const GOTO_RESERVED = new Set(['DUP', 'SHORT', 'NEAR', 'FAR', 'MOD', 'SHL', 'SHR', 'AND', 'OR', 'XOR', 'NOT', 'HIGH', 'LOW', 'SEG', 'OFFSET', 'PTR', 'BYTE', 'WORD']);
function gotoReserved(u) {
  return GOTO_RESERVED.has(u) ||
    (typeof HL_KEYWORDS !== 'undefined' && HL_KEYWORDS.has(u)) ||
    (typeof HL_REGS !== 'undefined' && HL_REGS.has(u)) ||
    (typeof HL_DIRS !== 'undefined' && HL_DIRS.has(u)) ||
    (typeof HL_UNSUPPORTED !== 'undefined' && HL_UNSUPPORTED.has(u));   // MOVS, SEG: not names either
}

// Of the places a name is defined, the one a use on `line` means: the nearest
// above it (or on the line itself, as in DELY: LOOP DELY), or when there is
// none, the last in the file. The assembler does the same: a use after a
// definition gets the value of the one above it, a use before every one gets
// the value the last one left.
function pickDefinition(defs, line) {
  let above = defs.filter(d => d.ln <= line);
  return (above.length ? above[above.length - 1] : defs[defs.length - 1]).ln;
}

// What is at column col (from 0) of line `line` (from 1) of the text, for a
// click there. sym is assembleSource(text) (its symbols are used). Returns null
// for nothing (a comment, a string, a number, $, a register, an instruction) or
//   {kind: 'include'}                 INCLUDE PATCALLS.INC: open the built-in file
//   {kind: 'otherInclude', name}      any other INCLUDE
//   {kind: 'def', name, line, at}     go to that line; `at` is where the name starts there
//   {kind: 'self', name, others}      the name's own definition; others: its other lines
//   {kind: 'patcalls', name}          a PATCALLS name the program does not define
//   {kind: 'unknown', name}           a name defined nowhere
function gotoTarget(text, sym, line, col) {
  let lines = text.split('\n'), lineText = lines[line - 1];
  if (lineText === undefined) return null;
  let code = stripComment(lineText);
  if (col >= code.length) return null;   // in the comment, or past the end
  // An INCLUDE statement, anywhere on its code: as the assembler reads it, with no label before it,
  // and not INCLUDE EQU 5 or INCLUDE DB 5, which define a name (core/assembler/parser.js).
  let inc = /^\s*INCLUDE\s+(?!(?:EQU|DB|DW|ORG)\b)(\S+)/i.exec(code);
  if (inc && col >= code.search(/\S/)) {
    return /^PATCALLS\.INC$/i.test(inc[1]) ? { kind: 'include' } : { kind: 'otherInclude', name: inc[1] };
  }
  // Inside quotes: text, not a name.
  let q = '';
  for (let i = 0; i < col; i++) {
    let c = code[i];
    if (q) { if (c === q) q = ''; }
    else if (c === "'" || c === '"') q = c;
  }
  if (q) return null;
  let s = col, e = col;
  while (s > 0 && /\w/.test(code[s - 1])) s--;
  while (e < code.length && /\w/.test(code[e])) e++;
  if (s === e || /^\d/.test(code[s]) || code[s - 1] === '.') return null;
  let name = code.slice(s, e), u = name.toUpperCase();
  let defs = sym.symbols.get(u);
  if (defs && defs.length) {
    // On the defining word itself: the first word of a line that defines the name.
    let here = s === code.search(/\S/) && defs.some(d => d.ln === line);
    if (here) return { kind: 'self', name, others: defs.filter(d => d.ln !== line).map(d => d.ln) };
    let to = pickDefinition(defs, line);
    let at = Math.max(0, stripComment(lines[to - 1] || '').search(new RegExp('\\b' + u + '\\b', 'i')));
    return { kind: 'def', name, line: to, at };
  }
  if (Object.prototype.hasOwnProperty.call(PATCALLS, u)) return { kind: 'patcalls', name: u };
  if (gotoReserved(u)) return null;
  return { kind: 'unknown', name };
}

// The words for a result: the message a click shows when it goes nowhere, and
// the hint while the key is held over a name.
function gotoMessage(t) {
  if (t.kind === 'otherInclude') return 'Only PATCALLS.INC can be included';
  if (t.kind === 'unknown') return t.name + ' is not defined in this file';
  if (t.kind === 'self') return t.name + ' is defined here' + (t.others.length ? ' (also on line' + (t.others.length > 1 ? 's ' : ' ') + t.others.join(', ') + ')' : '');
  return null;
}
function gotoHint(t, key) {
  if (t.kind === 'def') return key + '+click: go to line ' + t.line;
  if (t.kind === 'include') return key + '+click: open PATCALLS.INC (built-in)';
  if (t.kind === 'patcalls') return key + '+click: ' + t.name + ' in PATCALLS.INC (built-in)';
  return null;
}

// A column on screen and a character of the line, as the editor draws the line:
// a tab reaches the next stop, every `tab` columns (the editor's CSS tab-size,
// read in app/editor/features.js). Both count from 0. The pointer gives a
// column: over a line indented with a tab, column 8 is its second character.
function charAtColumn(lineText, col, tab) {
  let v = 0;
  for (let i = 0; i < lineText.length; i++) {
    let w = lineText[i] === '\t' ? tab - v % tab : 1;
    if (col < v + w) return i;
    v += w;
  }
  return lineText.length;   // past the end
}
// Where character i starts on screen: the other way round.
function columnOfChar(lineText, i, tab) {
  let v = 0;
  for (let k = 0; k < i && k < lineText.length; k++) v = lineText[k] === '\t' ? v + tab - v % tab : v + 1;
  return v + Math.max(0, i - lineText.length);
}
