// ============================================================
// workbench86 Transpiler Compiler: C/Python/Go/Java → ASM
// ============================================================

// What s.replace(/\/\/.*$/, '') (mark '//') and s.replace(/#.*$/, '') (mark '#')
// did on a line without \n (compileCtoASM splits on \n), without the pattern,
// which took seconds on a long line with many // and a U+2028 at its end: . stops
// at a line break, so the comment is the first mark after the last one.
function trCutLine(s, mark) {
  let t = Math.max(s.lastIndexOf('\r'), s.lastIndexOf('\u2028'), s.lastIndexOf('\u2029'));
  let k = s.indexOf(mark, t + 1);
  return k < 0 ? s : s.slice(0, k);
}

// What s.replace(/\/\*.*?\*\//, '') did on a line without \n, for the same
// reason: the first /* that has a */ after it before a line break, up to that */.
function trCutBlock(s) {
  let k = s.indexOf('/*'), e = -1;
  while (k >= 0) {
    let end = k;
    while (end < s.length && s[end] !== '\r' && s[end] !== '\u2028' && s[end] !== '\u2029') end++;
    if (e < k + 2) e = s.indexOf('*/', k + 2);
    if (e < 0) return s;
    if (e + 2 <= end) return s.slice(0, k) + s.slice(e + 2);
    k = s.indexOf('/*', end + 1);
  }
  return s;
}

function compileCtoASM(code) {
  let lines = code.split('\n');
  let asm = [];
  let labelCounter = 0;
  function newLabel(prefix) { return prefix + (labelCounter++); }

  asm.push('; Auto-generated from source');
  asm.push('        ORG     0100H');
  asm.push('        INCLUDE PATCALLS.INC');

  let vars = Object.create(null);   // with no prototype: a name like constructor is not a variable
  let regUse = {BL: 0, DL: 0, BH: 0, DH: 0, CL: 0, CH: 0};   // how many variables have each register
  let inMain = false;
  let loopStack = [];
  let braceDepth = 0;
  let indentLoop = [];
  const MAX_LINE = 1000;
  let firstWhile;   // the first line that starts with while (null: none), looked up once

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    let trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) continue;
    if (trimmed.startsWith('//') || trimmed.startsWith('#')) continue;
    if (/^(import|from|package)\b/.test(trimmed)) continue;

    if (/\bmain\s*\(/.test(trimmed) || /^def\s+main\s*\(/.test(trimmed) || /^func\s+main\s*\(/.test(trimmed)) {
      inMain = true;
      if (trimmed.includes('{')) braceDepth++;
      continue;
    }
    if (/^(public\s+)?class\b/.test(trimmed)) continue;
    if (!inMain) continue;

    trimmed = trCutBlock(trCutLine(trCutLine(trimmed, '//'), '#')).trim();
    // The patterns below take seconds on a line of thousands of characters. The
    // comment is cut off first, so a } with a long comment after it still counts.
    let tooLong = trimmed.length > MAX_LINE;
    trimmed = trimmed.replace(/;$/, '').trim();
    if (!trimmed) continue;

    if (indentLoop.length > 0) {
      let curIndent = line.search(/\S/);
      while (indentLoop.length > 0 && curIndent <= indentLoop[indentLoop.length - 1].indent) {
        let loop = indentLoop.pop();
        if (loop.increment) emitStatement(loop.increment);
        asm.push('        JMP     ' + loop.startLabel);
        asm.push(loop.endLabel + ':');
      }
    }
    if (tooLong) { asm.push('        ; line ' + (i + 1) + ' not translated: over ' + MAX_LINE + ' characters'); continue; }   // after the loops it closes

    if (trimmed === '{') { braceDepth++; continue; }
    if (trimmed === '}') {
      braceDepth--;
      if (loopStack.length > 0) {
        let loop = loopStack[loopStack.length - 1];
        if (loop.increment) emitStatement(loop.increment);
        asm.push('        JMP     ' + loop.startLabel);
        asm.push(loop.endLabel + ':');
        loopStack.pop();
      }
      continue;
    }

    if (trimmed.endsWith('{')) {
      trimmed = trimmed.slice(0, -1).trim();
      braceDepth++;
    }

    emitStatement(trimmed);
  }

  while (indentLoop.length > 0) {
    let loop = indentLoop.pop();
    if (loop.increment) emitStatement(loop.increment);
    asm.push('        JMP     ' + loop.startLabel);
    asm.push(loop.endLabel + ':');
  }

  asm.push('        MOV     AH,04H');
  asm.push('        INT     28H');
  return asm.join('\n');

  function emitStatement(stmt) {
    stmt = stmt.replace(/;$/, '').trim();
    if (!stmt) return;

    let varDecl = stmt.match(/(?:unsigned\s+)?(?:char|int|byte|uint8_t|short|long)\s+(\w+)\s*=\s*(.+)/);
    if (!varDecl) varDecl = stmt.match(/var\s+(\w+)\s+\w+\s*=\s*(.+)/);
    // \b: without it a long word was tried from each of its letters (seconds on a
    // long line); a match that starts inside a word is the tail of a name.
    if (!varDecl) varDecl = stmt.match(/\b(\w+)\s*:=\s*(.+)/);
    if (varDecl) {
      let vname = varDecl[1];
      let val = parseVal(varDecl[2].trim());
      setVar(vname, assignReg(vname));
      asm.push('        MOV     ' + vars[vname] + ',' + val);
      return;
    }

    let portInit = stmt.match(/[Pp]ort_?[Ii]nit\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)/);
    if (portInit) {
      asm.push('        ; port_init(' + portInit[1] + ', ' + portInit[2] + ')');
      asm.push('        MOV     AL,0FFH');
      asm.push('        OUT     UCRREG1,AL');
      asm.push('        OUT     UCRREG2,AL');
      asm.push('        OUT     UCRREG3,AL');
      asm.push('        OUT     UMODEREG,AL');
      asm.push('        OUT     UPORT1CTL,AL');
      return;
    }

    // What /[Oo]utport\s*\(\s*(\w+)\s*,\s*(.+?)\s*\)/ matched, and the same value
    // once trimmed, without its overlapping runs of spaces, which took half a second
    // on a line of 1,000: the value runs from the first character after the spaces to
    // the next ), with a line break only in the spaces before that ); only spaces
    // before a ) give an empty value.
    let outport = stmt.match(/[Oo]utport\s*\(\s*(\w+)\s*,(?:\s*(\S[^)\r\n\u2028\u2029]*)(?:[\r\n\u2028\u2029]\s*)?\)|(?=\s*\))[\r\n\u2028\u2029]*[^\S\r\n\u2028\u2029]\s*\))/);
    if (outport) {
      let port = outport[1] === 'PORT1' ? 'UPORT1' : 'UPORT2';
      let val = (outport[2] || '').trim();
      if (vars[val]) {
        asm.push('        MOV     AL,' + vars[val]);
      } else {
        asm.push('        MOV     AL,' + parseVal(val));
      }
      asm.push('        OUT     ' + port + ',AL');
      return;
    }

    let delay = stmt.match(/[Dd]elay_?[Mm]s\s*\(\s*(\d+)\s*\)/);
    if (delay) {
      let ms = parseInt(delay[1]);
      let loops = Math.min(Math.max(Math.round(ms * 130), 1), 0xFFFF);
      let lbl = newLabel('DLY');
      asm.push('        MOV     CX,' + toHex16(loops));
      asm.push(lbl + ':   LOOP    ' + lbl);
      return;
    }

    let whileLoop = stmt.match(/while\s*\(\s*(1|true)\s*\)|while\s+True|^for\s*$/);
    if (whileLoop) {
      let startLbl = newLabel('LOOP');
      let endLbl = newLabel('ENDLP');
      asm.push(startLbl + ':');
      // Looked up once: once a loop, it took seconds on a file of many loops.
      if (firstWhile === undefined) firstWhile = lines.find(l => l.trim().startsWith('while')) || null;
      let origLine = firstWhile;
      if (origLine && origLine.trim().endsWith(':')) {
        let indent = origLine.search(/\S/);
        indentLoop.push({startLabel: startLbl, endLabel: endLbl, indent: indent});
      } else {
        loopStack.push({type: 'while', startLabel: startLbl, endLabel: endLbl});
      }
      return;
    }

    // Not reached: varDecl above takes every line this takes. setVar keeps the count of
    // the registers right all the same.
    let forLoop = stmt.match(/for\s*\(\s*(?:unsigned\s+)?(?:char|int|uint8_t|byte)\s+(\w+)\s*=\s*([^;]+)\s*;\s*;\s*(\w+)\+\+\s*\)/);
    if (forLoop) {
      let vname = forLoop[1];
      let initVal = parseVal(forLoop[2].trim());
      setVar(vname, assignReg(vname));
      asm.push('        MOV     ' + vars[vname] + ',' + initVal);
      let startLbl = newLabel('FOR');
      let endLbl = newLabel('ENDFOR');
      asm.push(startLbl + ':');
      loopStack.push({type: 'for', startLabel: startLbl, endLabel: endLbl, increment: vname + '++'});
      return;
    }

    // (?:\(\s*)? rather than \(?\s*: the same text, but two runs of spaces side by
    // side took seconds on a long line. \b here and below: as for := above, and
    // xa = a + 1 was read as a = a + 1.
    let rol = stmt.match(/\b(\w+)\s*=\s*(?:\(\s*)?\1\s*<<\s*1\s*(?:\)\s*)?\|\s*(?:\(\s*)?\1\s*>>\s*7(?:\s*\))?/);
    if (rol) {
      let reg = vars[rol[1]];
      if (reg) asm.push('        ROL     ' + reg + ',1');
      return;
    }

    let incr = stmt.match(/^(\w+)\+\+$/);
    if (incr && vars[incr[1]]) { asm.push('        INC     ' + vars[incr[1]]); return; }
    let decr = stmt.match(/^(\w+)--$/);
    if (decr && vars[decr[1]]) { asm.push('        DEC     ' + vars[decr[1]]); return; }

    let addOne = stmt.match(/\b(\w+)\s*=\s*\1\s*\+\s*1$/);
    if (addOne && vars[addOne[1]]) { asm.push('        INC     ' + vars[addOne[1]]); return; }
    let subOne = stmt.match(/\b(\w+)\s*=\s*\1\s*-\s*1$/);
    if (subOne && vars[subOne[1]]) { asm.push('        DEC     ' + vars[subOne[1]]); return; }

    let shl = stmt.match(/\b(\w+)\s*=\s*\1\s*<<\s*(\d+)/);
    if (shl && vars[shl[1]]) { asm.push('        SHL     ' + vars[shl[1]] + ',' + shl[2]); return; }

    let assign = stmt.match(/^(\w+)\s*=\s*(.+)$/);
    if (assign) {
      let vname = assign[1];
      let val = parseVal(assign[2].trim());
      if (!vars[vname]) setVar(vname, assignReg(vname));
      asm.push('        MOV     ' + vars[vname] + ',' + val);
      return;
    }

    asm.push('        ; ' + stmt);
  }

  function parseVal(s) {
    s = s.trim();
    let cast = s.match(/^\w+\((.+)\)$/);
    if (cast) s = cast[1].trim();
    if (s.startsWith('0x') || s.startsWith('0X')) return '0' + s.slice(2).toUpperCase() + 'H';
    if (/^\d+$/.test(s)) {
      let n = parseInt(s);
      return '0' + n.toString(16).toUpperCase() + 'H';
    }
    return s;
  }
  function toHex16(n) { return '0' + (n & 0xFFFF).toString(16).toUpperCase() + 'H'; }
  // The first register no variable has. It counted them anew for every new name,
  // which took seconds on a file of many variables.
  function assignReg(name) {
    for (let r of ['BL','DL','BH','DH','CL','CH']) { if (!regUse[r]) return r; }
    return 'BL';
  }
  function setVar(name, reg) {
    if (vars[name]) regUse[vars[name]]--;
    vars[name] = reg;
    regUse[reg]++;
  }
}
