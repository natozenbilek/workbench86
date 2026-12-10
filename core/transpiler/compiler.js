// ============================================================
// workbench86 Transpiler Compiler: C/Python/Go/Java → ASM
// ============================================================

// The code of each line, without its comments: a string, trimmed, or null for a
// line with none (blank, a comment, a line #if 0 leaves out, a docstring).
// left[i]: a line never translated, counted when it is in main: one under
// #ifdef, #ifndef, #if with a condition, or their #else (which part is built is
// not known here), or a line inside a string that runs over lines. other[i]: a
// line in the #else or #elif of such a part, whose braces are not counted: the
// two parts often open the same block in two ways. inStr[i]: a line that
// starts inside such a string, where main is not looked for. strBr[i]: the
// braces trBraces counts in the line that are in such a string, which do not
// open or close a block. C, C++, Java
// and Go: // and /* */, also over lines, outside strings and characters; # starts
// a line of the preprocessor. Python: # outside strings, and strings in three
// quotes over lines. Before, // was cut in Python too (5 // 2 is a floor
// division there), only a /* */ on one line was taken away, a line starting
// with * or /* was dropped whole (*p = 5 too), and the code in a comment over
// lines or under #if 0 was translated. A docstring is a string alone as the
// first line of a module, a class or a def. One pass over each line: the patterns
// used before took seconds on a long one.
function trCodeLines(lines, py) {
  // cond: each #if around the line: 'no' (none of its parts so far is built),
  // 'yes', 'done' (an earlier part was built), 'unknown' (its first part not
  // known), 'other' (a later part of one not known).
  let code = [], left = [], other = [], inStr = [], strBr = [], block = false, quote = null, doc = false, cond = [], last = null;
  let known = a => a === '0' || a === 'false' ? 'no' : a === '1' || a === 'true' ? 'yes' : 'unknown';
  for (let i = 0; i < lines.length; i++) {
    let raw = lines[i], out = '', bare = '', k = 0, n = raw.length, cont = quote !== null;   // bare: out without the strings over lines
    let dead = cond.includes('no') || cond.includes('done'), unknown = cond.includes('unknown') || cond.includes('other');
    if (!py && !block && !cont && raw.trimStart()[0] === '#') {
      let m = raw.trim().replace(/^#\s*/, '').match(/^(\w*)\s*(.*)$/), w = m[1], arg = m[2].replace(/\/[/*].*$/, '').trim(), top = cond.length - 1, c = cond[top];
      if (w === 'if') cond.push(known(arg));
      else if (w === 'ifdef' || w === 'ifndef') cond.push('unknown');
      else if ((w === 'elif' || w === 'else') && top >= 0)
        cond[top] = c === 'yes' || c === 'done' ? 'done' : c === 'no' ? (w === 'else' ? 'yes' : known(arg)) : 'other';
      else if (w === 'endif') cond.pop();
      code.push(null); left.push(false); other.push(false); inStr.push(false); strBr.push(0);
      continue;
    }
    while (k < n) {
      if (block) {
        let e = raw.indexOf('*/', k);
        if (e < 0) { k = n; break; }
        block = false; out += ' '; bare += ' '; k = e + 2;
        continue;
      }
      if (quote !== null) {   // a string over lines: Python's and Java's three quotes, Go's back quote
        let e = k;
        while (e < n && raw.substr(e, quote.length) !== quote) e += raw[e] === '\\' && quote !== '`' ? 2 : 1;
        if (e >= n) { if (!doc) out += raw.slice(k); k = n; break; }
        if (!doc) out += raw.slice(k, e + quote.length);
        bare += ' ';
        k = e + quote.length; quote = null;
        continue;
      }
      let c = raw[k], three = raw.substr(k, 3);
      if (!py && c === '/' && raw[k + 1] === '*') { block = true; k += 2; continue; }
      if (!py && c === '/' && raw[k + 1] === '/') break;
      if (py && c === '#') break;
      if (three === '"""' || (py && three === "'''") || (!py && c === '`')) {
        quote = c === '`' ? '`' : three;
        doc = py && /^[rbuf]{0,2}$/i.test(out.trim()) && !cont && (last === null || /:$/.test(last));   // a docstring: a comment
        if (doc) out = bare = '';
        else out += quote;
        k += quote.length;
        continue;
      }
      if (c === '"' || c === "'") {
        let e = k + 1;
        while (e < n && raw[e] !== c) e += raw[e] === '\\' ? 2 : 1;
        out += raw.slice(k, e + 1); bare += raw.slice(k, e + 1); k = e + 1;
        continue;
      }
      out += c; bare += c; k++;
    }
    let t = out.trim();
    if (py && (last === null || /:$/.test(last)) && /^[rbuf]{0,2}("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*')$/i.test(t)) t = '';   // a docstring on one line
    if (t && !dead) last = t;
    code.push(dead || !t ? null : t);
    left.push(!dead && !!t && (unknown || cont));
    other.push(cond.includes('other'));
    inStr.push(cont);
    strBr.push(dead || !t ? 0 : trBraces(t) - trBraces(bare.trim()));
  }
  return { code, left, other, inStr, strBr };
}

// report, when given, gets the lines of main it did not translate, each a `;`
// comment of the result: report.skipped = [line, ...], from 1, and
// report.noMain, true when there is no main to read. Translate to ASM says so
// (compileIfC, bridge.js). A line is translated only when the result does what
// it says; anything else becomes such a comment. Before, a = a * 3 became
// MOV BL,a * 3, which assembles with a read as 0AH, an if or a loop with a
// condition left its body to run once with no condition, and neither was
// counted. Now a value is a number or a variable, and a block it does not
// translate (if, else, switch, do, a loop with a condition) is a comment with
// every line in it. lang: the file's extension (py, c, cpp, java, go); without
// it, a line def main() says Python.
//
// Only main is read: from its { to the } that closes it, or in Python the lines
// indented more than def main(). A prototype or a call (main(...); ) is not main.
// Before, reading began at any line with main( in it, a comment or a prototype
// too, and never ended: the code of the functions after main was translated as
// if it were in main.
function compileCtoASM(code, report, lang) {
  let lines = code.split('\n');
  let py = lang ? /^py$/i.test(lang) : lines.some(l => /^\s*def\s+main\s*\(/.test(l));
  let { code: codes, left, other, inStr, strBr } = trCodeLines(lines, py);
  let skipped = [], lineNo = 0;
  if (report) report.skipped = skipped;
  let asm = [];
  let labelCounter = 0;
  function newLabel(prefix) { return prefix + (labelCounter++); }

  asm.push('; Auto-generated from source');
  asm.push('        ORG     0100H');
  asm.push('        INCLUDE PATCALLS.INC');

  let vars = Object.create(null);   // with no prototype: a name like constructor is not a variable
  let regUse = {BL: 0, DL: 0, BH: 0, DH: 0, CL: 0, CH: 0};   // how many variables have each register
  let inMain = false, pyMain = py;   // pyMain: def main(), where a block is the lines indented more
  let head = null;      // main( read, before its body: {depth: of its ( ), shut: its ) came, indent}
  let mainIndent = 0, mainAt = -1;   // Python: the indent of def main(); the line its body starts on
  let loopStack = [];   // the { } loops: {startLabel, endLabel, increment, depth: braceDepth inside it}
  let braceDepth = 0;
  let indentLoop = [];
  let refuse = null;    // the rest of a block it does not translate: {depth}, {indent} or {next: true}
  const MAX_LINE = 1000;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    let trimmed = codes[i];
    lineNo = i + 1;
    if (trimmed === null) continue;

    if (!inMain) {
      let from = 0;
      if (!head) {
        if (inStr[i]) continue;   // def main() in a string over lines, such as a file a program writes
        let m = (py ? /^(?:async\s+)?def\s+main\s*\(/ : /^(?:[\w\s*&[\]]*[\s*&])?main\s*\(/).exec(trimmed);
        if (!m) continue;
        head = {depth: 0, shut: false, indent: line.search(/\S/)};
        from = m[0].length - 1;
      }
      let k = from, shut = head.shut;
      for (; !head.shut && k < trimmed.length; k++) {
        if (trimmed[k] === '(') head.depth++;
        else if (trimmed[k] === ')' && --head.depth === 0) head.shut = true;
      }
      if (!head.shut) continue;   // its parameters go on to the next line
      let rest = trimmed.slice(shut ? 0 : k).trim(), open = rest.indexOf(py ? ':' : '{');
      if (!py && !shut && rest[0] === ';') { head = null; continue; }   // main(...); a prototype or a call
      if (open < 0) continue;   // the { comes on a line of its own (K&R declarations before it)
      inMain = true;
      mainAt = i;
      mainIndent = head.indent;
      if (!py) braceDepth = 1;
      trimmed = rest.slice(open + 1).trim();   // a body on the same line
      if (!trimmed) continue;
    }
    let indent = line.search(/\S/);
    if (py && i > mainAt && !left[i] && indent <= mainIndent) break;   // main ended
    if (left[i]) {   // under #ifdef or #if X, or inside a string over lines
      if (!other[i]) braceDepth += trBraces(trimmed) - strBr[i];
      skipLine(trimmed);
      if (!py && braceDepth <= 0) break;   // main's }
      continue;
    }
    // The patterns below take seconds on a line of thousands of characters. The
    // comment is cut off first, so a } with a long comment after it still counts.
    let tooLong = trimmed.length > MAX_LINE;
    let semi = /;$/.test(trimmed);   // an if or a loop with ; at its end has an empty body
    trimmed = trimmed.replace(/;$/, '').trim();
    if (!trimmed) continue;

    // Inside a block it does not translate: a comment, counted. A line of braces
    // alone is not counted; the braces are.
    if (refuse && refuse.indent !== undefined) {
      if (indent > refuse.indent) { skipLine(trimmed); continue; }
      refuse = null;
    }
    if (refuse && refuse.next) {   // the body of an if or a loop without braces
      if (trimmed[0] === '{') refuse = {depth: braceDepth + 1};
      else if (trimmed[0] === '}') refuse = null;
      else {
        let opens = trimmed.endsWith('{') && !inStr[i + 1];
        if (opens) braceDepth++;
        skipLine(trimmed);
        refuse = blockAfter(opens ? trimmed.slice(0, -1).trim() : trimmed, opens, indent, semi, i);
        continue;
      }
    }
    if (refuse && refuse.depth !== undefined) {
      braceDepth += trBraces(trimmed) - strBr[i];
      if (/[^{}\s;]/.test(trimmed)) skipLine(trimmed);
      if (braceDepth < refuse.depth) refuse = null;
      if (!py && braceDepth <= 0) break;   // main's }
      continue;
    }

    if (indentLoop.length > 0) {
      let curIndent = indent;
      while (indentLoop.length > 0 && curIndent <= indentLoop[indentLoop.length - 1].indent) {
        let loop = indentLoop.pop();
        if (loop.increment) emitStatement(loop.increment);
        asm.push('        JMP     ' + loop.startLabel);
        asm.push(loop.endLabel + ':');
      }
    }
    if (tooLong) { asm.push('        ; line ' + (i + 1) + ' not translated: over ' + MAX_LINE + ' characters'); skipped.push(i + 1); continue; }   // after the loops it closes

    // A } closes the { } loop it belongs to, not one around it. In Python a
    // brace is a dict's or a set's, code like the rest of the line.
    while (!py && trimmed[0] === '}') {
      closeBrace();
      trimmed = trimmed.slice(1).replace(/^[\s;]+/, '');
      if (!py && braceDepth <= 0) break;
    }
    if (!py && braceDepth <= 0) break;   // main's }: what comes after it is not read
    if (!trimmed) continue;
    // A } after a statement (x = 1; }): the line is left out, and the } still
    // closes its block (before, main was not ended there).
    let net = py ? 0 : trBraces(trimmed) - strBr[i];
    let strEnd = !!inStr[i + 1];   // the line ends inside a string over lines: its last { is the string's
    if (net < 0) {
      skipLine(trimmed);
      for (; net < 0 && braceDepth > 0; net++) closeBrace();
      if (braceDepth <= 0) break;
      continue;
    }
    if (!py && trimmed === '{') { braceDepth++; continue; }
    // Braces opened inside the line, such as an initializer over lines
    // (int a[2][2] = {{5, 1},): it is left out, with the lines up to the }
    // that closes them. Before, they were not counted, so main ended one }
    // early, and the lines after that were neither translated nor counted.
    if (!py && (net > 1 || (net === 1 && (!trimmed.endsWith('{') || strEnd)))) {
      skipLine(trimmed);
      refuse = {depth: braceDepth + 1};
      braceDepth += net;
      continue;
    }

    let opened = false;
    if (!py && trimmed.endsWith('{') && !strEnd) {
      trimmed = trimmed.slice(0, -1).trim();
      braceDepth++;
      opened = true;
    }

    refuseStatement(trimmed, opened, indent, i, semi);
  }

  while (indentLoop.length > 0) {
    let loop = indentLoop.pop();
    if (loop.increment) emitStatement(loop.increment);
    asm.push('        JMP     ' + loop.startLabel);
    asm.push(loop.endLabel + ':');
  }
  if (report) report.noMain = !inMain;   // then nothing was read

  asm.push('        MOV     AH,04H');
  asm.push('        INT     28H');
  return asm.join('\n');

  function closeBrace() {
    let loop = loopStack[loopStack.length - 1];
    if (loop && loop.depth === braceDepth) {
      if (loop.increment) emitStatement(loop.increment);
      asm.push('        JMP     ' + loop.startLabel);
      asm.push(loop.endLabel + ':');
      loopStack.pop();
    }
    braceDepth--;
  }
  function skipLine(stmt) {
    asm.push(stmt.length > MAX_LINE ? '        ; line ' + lineNo + ' not translated: over ' + MAX_LINE + ' characters' : '        ; ' + stmt);
    if (skipped[skipped.length - 1] !== lineNo) skipped.push(lineNo);
  }
  // A statement; when it is not translated, the block it starts is not either.
  function refuseStatement(stmt, opened, indent, at, semi) {
    if (emitStatement(stmt, opened, at, semi) === false) refuse = blockAfter(stmt, opened, indent, semi, at);
  }
  // The block a statement starts: up to its } (a { after it), the lines indented
  // more (a : in Python), or the next statement (an if or a loop without braces,
  // unless its body is empty: a ; after it, or alone on the next line).
  function blockAfter(stmt, opened, indent, semi, at) {
    if (opened) return {depth: braceDepth};
    if (pyMain) return /:$/.test(stmt) ? {indent: indent} : null;
    if (semi || trNextCode(codes, at) === ';') return null;
    if (/^(?:}\s*)?(?:else|do)$/.test(stmt) || (/^(?:}\s*)?(?:if|for|while|switch|else\s+if)\b/.test(stmt) && trBodyAfter(stmt) === '')) return {next: true};
    return null;
  }

  // Translates one statement, or writes it as a comment and counts it (false).
  function emitStatement(stmt, opened, at, semi) {
    stmt = stmt.replace(/;$/, '').trim();
    if (!stmt) return true;

    // Control flow: only the endless loops are translated.
    if (/^(?:if|else|elif|for|while|do|switch|case|default)\b/.test(stmt) || /^}\s*else\b/.test(stmt)) {
      let endless = /^while\s*\(\s*(?:1|true)\s*\)$|^while\s+True\s*:?$|^for$/.test(stmt);
      let forLoop = stmt.match(/^for\s*\(\s*(?:unsigned\s+)?(?:char|int|uint8_t|byte)\s+(\w+)\s*=\s*([^;]+?)\s*;\s*;\s*(\w+)\+\+\s*\)$/);
      let initVal = forLoop && forLoop[1] === forLoop[3] ? trValue(forLoop[2]) : null;
      // A { } loop needs its {: without one, only the next statement is its body.
      // An endless loop with an empty body (while (1); or a ; on the next line)
      // waits there for ever.
      let next = trNextCode(codes, at), braced = opened || /:$/.test(stmt) || next[0] === '{';
      if (endless && !opened && (semi || next === ';')) {
        let lbl = newLabel('LOOP');
        asm.push(lbl + ':  JMP     ' + lbl);
        return true;
      }
      if (endless && braced) {
        let startLbl = newLabel('LOOP');
        let endLbl = newLabel('ENDLP');
        asm.push(startLbl + ':');
        if (pyMain) {   // Python: its body is the lines indented more (before: as the first while of the file was)
          indentLoop.push({startLabel: startLbl, endLabel: endLbl, indent: lines[at].search(/\S/)});
        } else {
          loopStack.push({type: 'while', startLabel: startLbl, endLabel: endLbl, depth: opened ? braceDepth : braceDepth + 1});
        }
        return true;
      }
      let forReg = initVal !== null && braced ? assignReg(forLoop[1]) || vars[forLoop[1]] : null;
      if (forReg) {
        let vname = forLoop[1];
        setVar(vname, forReg);
        asm.push('        MOV     ' + vars[vname] + ',' + initVal);
        let startLbl = newLabel('FOR');
        let endLbl = newLabel('ENDFOR');
        asm.push(startLbl + ':');
        loopStack.push({type: 'for', startLabel: startLbl, endLabel: endLbl, increment: vname + '++', depth: opened ? braceDepth : braceDepth + 1});
        return true;
      }
      skipLine(stmt);
      return false;
    }

    let varDecl = stmt.match(/^(?:(?:const|static|volatile|register|final|unsigned|signed)\s+)*(?:char|int|byte|uint8_t|short|long)\s+(\w+)\s*=\s*(.+)$/);
    if (!varDecl) varDecl = stmt.match(/^var\s+(\w+)\s+\w+\s*=\s*(.+)$/);
    // ^: without it a long word was tried from each of its letters (seconds on a
    // long line).
    if (!varDecl) varDecl = stmt.match(/^(\w+)\s*:=\s*(.+)$/);
    if (varDecl) {
      let vname = varDecl[1];
      let val = trValue(varDecl[2]), reg = assignReg(vname) || vars[vname];
      if (val === null || !reg) { skipLine(stmt); return false; }
      setVar(vname, reg);
      asm.push('        MOV     ' + vars[vname] + ',' + val);
      return true;
    }

    // The MUART set for output, the only way it is translated.
    let portInit = stmt.match(/^[Pp]ort_?[Ii]nit\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)$/);
    if (portInit && /^PORT[12]$/.test(portInit[1]) && portInit[2] === 'OUTPUT') {
      asm.push('        ; port_init(' + portInit[1] + ', ' + portInit[2] + ')');
      asm.push('        MOV     AL,0FFH');
      asm.push('        OUT     UCRREG1,AL');
      asm.push('        OUT     UCRREG2,AL');
      asm.push('        OUT     UCRREG3,AL');
      asm.push('        OUT     UMODEREG,AL');
      asm.push('        OUT     UPORT1CTL,AL');
      return true;
    }

    // What /[Oo]utport\s*\(\s*(\w+)\s*,\s*(.+?)\s*\)/ matched, and the same value
    // once trimmed, without its overlapping runs of spaces, which took half a second
    // on a line of 1,000: the value runs from the first character after the spaces to
    // the next ), with a line break only in the spaces before that ); only spaces
    // before a ) give an empty value. The statement is that call alone.
    let outport = stmt.match(/^[Oo]utport\s*\(\s*(\w+)\s*,(?:\s*(\S[^)\r\n\u2028\u2029]*)(?:[\r\n\u2028\u2029]\s*)?\)|(?=\s*\))[\r\n\u2028\u2029]*[^\S\r\n\u2028\u2029]\s*\))$/);
    let outVal = outport && /^PORT[12]$/.test(outport[1]) ? trValue(outport[2] || '') : null;
    if (outVal !== null) {
      asm.push('        MOV     AL,' + outVal);
      asm.push('        OUT     U' + outport[1] + ',AL');
      return true;
    }

    // About 130 turns of LOOP a millisecond. More than CX holds (504 ms) goes
    // round an outer count in SI, which no variable has; before, it was cut to
    // 504 ms without a word. A variable in CL or CH is kept on the stack round
    // it (before, the delay left 0 in it).
    let delay = stmt.match(/^[Dd]elay_?[Mm]s\s*\(\s*(\d+)\s*\)$/);
    if (delay) {
      let ms = parseInt(delay[1]);
      let total = Math.max(Math.round(ms * 130), 1), outer = Math.ceil(total / 0xFFFF);
      if (outer > 0xFFFF) { skipLine(stmt); return false; }
      let keepCx = regUse.CL > 0 || regUse.CH > 0;
      if (keepCx) asm.push('        PUSH    CX');
      if (outer === 1) {
        let lbl = newLabel('DLY');
        asm.push('        MOV     CX,' + toHex16(total));
        asm.push(lbl + ':   LOOP    ' + lbl);
      } else {
        let lblOut = newLabel('DLY'), lbl = newLabel('DLY');
        asm.push('        MOV     SI,' + toHex16(outer));
        asm.push(lblOut + ':   MOV     CX,' + toHex16(Math.round(total / outer)));
        asm.push(lbl + ':   LOOP    ' + lbl);
        asm.push('        DEC     SI');
        asm.push('        JNZ     ' + lblOut);
      }
      if (keepCx) asm.push('        POP     CX');
      return true;
    }

    // (?:\(\s*)? rather than \(?\s*: the same text, but two runs of spaces side by
    // side took seconds on a long line.
    let rol = stmt.match(/^(\w+)\s*=\s*(?:\(\s*)?\1\s*<<\s*1\s*(?:\)\s*)?\|\s*(?:\(\s*)?\1\s*>>\s*7(?:\s*\))?$/);
    if (rol) {
      let reg = vars[rol[1]];
      if (reg) { asm.push('        ROL     ' + reg + ',1'); return true; }
      skipLine(stmt); return false;   // not a variable: a comment, as below (it was left out without a trace)
    }

    let incr = stmt.match(/^(\w+)\+\+$/);
    if (incr && vars[incr[1]]) { asm.push('        INC     ' + vars[incr[1]]); return true; }
    let decr = stmt.match(/^(\w+)--$/);
    if (decr && vars[decr[1]]) { asm.push('        DEC     ' + vars[decr[1]]); return true; }

    let addOne = stmt.match(/^(\w+)\s*=\s*\1\s*\+\s*1$/);
    if (addOne && vars[addOne[1]]) { asm.push('        INC     ' + vars[addOne[1]]); return true; }
    let subOne = stmt.match(/^(\w+)\s*=\s*\1\s*-\s*1$/);
    if (subOne && vars[subOne[1]]) { asm.push('        DEC     ' + vars[subOne[1]]); return true; }

    // The 80286 takes a shift count modulo 32: up to 31, SHL of a byte is
    // what C keeps of it in a byte (0 from 8 on); a larger count is left out
    // (before, a << 300 gave SHL BL,300, which does not assemble).
    let shl = stmt.match(/^(\w+)\s*=\s*\1\s*<<\s*(\d+)$/);
    if (shl && vars[shl[1]] && +shl[2] <= 31 && !/^0\d/.test(shl[2])) { asm.push('        SHL     ' + vars[shl[1]] + ',' + +shl[2]); return true; }

    let assign = stmt.match(/^(\w+)\s*=\s*(.+)$/);
    let val = assign ? trValue(assign[2]) : null;
    if (val !== null && (vars[assign[1]] || assignReg(assign[1]))) {
      let vname = assign[1];
      if (!vars[vname]) setVar(vname, assignReg(vname));
      asm.push('        MOV     ' + vars[vname] + ',' + val);
      return true;
    }

    skipLine(stmt);
    return false;
  }

  // A value as C means it: a number, a character, or a variable (its
  // register), also inside a cast. null for anything else (a * 3, f(x), a name
  // that is no variable), which the assembler would read in its own way: a as
  // 0AH. Every variable lives in an 8-bit register, so a number is one byte:
  // from -128 to 255 (-5 is 0FBH), or 00H to 0FFH in hex, and a character up
  // to U+00FF. One that does not fit is left out and counted, with or without a
  // cast; so is an octal number (010 is 8 in C, Java and Go). Before, 300 became
  // 2CH, its low byte, without a word, and 010 became 0AH.
  function trValue(s) {
    s = s.trim();
    let cast = s.match(/^(?:int|byte|uint8|uint8_t|char|short|long)\s*\((.+)\)$/) || s.match(/^\(\s*(?:unsigned\s+)?(?:char|int|byte|uint8_t|short|long)\s*\)\s*(.+)$/);
    if (cast) s = cast[1].trim();
    let hex = s.match(/^0[xX]([0-9a-fA-F]+)$/), n = null;
    if (hex) n = parseInt(hex[1], 16);
    else if (/^-?(?:0|[1-9]\d*)$/.test(s)) n = parseInt(s, 10);
    let ch = s.match(/^'([^'\\])'$/);
    if (ch) n = ch[1].charCodeAt(0);
    if (n !== null) return n >= (hex || ch ? 0 : -128) && n <= 0xFF ? '0' + (n & 0xFF).toString(16).toUpperCase() + 'H' : null;
    if (/^\w+$/.test(s) && vars[s]) return vars[s];
    return null;
  }
  function toHex16(n) { return '0' + (n & 0xFFFF).toString(16).toUpperCase() + 'H'; }
  // The first register no variable has; null when all six have one. It counted
  // them anew for every new name, which took minutes on a file of many
  // variables. A seventh variable shared BL with the first, and each changed
  // the other without a word: it is left out now, with the lines that use it.
  function assignReg(name) {
    for (let r of ['BL','DL','BH','DH','CL','CH']) { if (!regUse[r]) return r; }
    return null;
  }
  function setVar(name, reg) {
    if (vars[name]) regUse[vars[name]]--;
    vars[name] = reg;
    regUse[reg]++;
  }
}

// The text after the condition of an if, for, while or switch: its body on the
// same line, or '' when the body comes on the next lines.
function trBodyAfter(stmt) {
  let k = stmt.indexOf('(');
  if (k < 0) return '';
  for (let d = 0; k < stmt.length; k++) {
    if (stmt[k] === '(') d++;
    else if (stmt[k] === ')' && --d === 0) return stmt.slice(k + 1).trim();
  }
  return '';
}
// How many more { than } a line of code has, outside strings and characters.
function trBraces(t) {
  t = t.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '');
  return (t.match(/\{/g) || []).length - (t.match(/\}/g) || []).length;
}
// The next line with code after line `at`, trimmed ('' when there is none).
// codes: trCodeLines' code.
function trNextCode(codes, at) {
  if (at === undefined) return '';
  for (let j = at + 1; j < codes.length; j++) if (codes[j]) return codes[j];
  return '';
}
