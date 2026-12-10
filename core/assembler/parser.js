// ============================================================
// workbench86 Assembler: Parser and passes (expressions are in expr.js)
// ============================================================

// Cuts the comment off a line: the first ; that is not inside quotes, so
// CMP AL,';' and DB 'A;B' keep their text.
function stripComment(l) {
  let q = '';
  for (let i = 0; i < l.length; i++) {
    let c = l[i];
    if (q) { if (c === q) q = ''; continue; }
    if (c === "'" || c === '"') q = c;
    else if (c === ';') return l.slice(0, i);
  }
  return l;
}

// The patterns that read a line take seconds on one of many thousand characters
// (the comment after ; is not counted).
const ASM_MAX_LINE = 4000;

// Assembles a source text and touches nothing else: not the simulator's memory
// or registers, not the editor, not the log. A check made while the student
// types, or a grader, can call it as often as it likes. The expression code
// reads two globals of expr.js while it works, exprFinalPass and asmLabelNames,
// so they are set for the run and put back afterwards, even after an exception.
//
// Returns {ok, errors, output, labels, org, instrLineSet, labelNames, symbols,
// includeLines}:
//   errors        [{ln, msg}], in the order Assemble lists them
//   output        every DB, DW and instruction line, with its address and bytes
//   labels        name -> value, the PATCALLS names included
//   labelNames    the names that are addresses (labels and DB/DW lines), not EQU
//   symbols       Map: name in capitals -> [{ln, kind}], every place the source
//                 defines it before END; kind is 'label', 'data' or 'equ'
//   includeLines  the lines of INCLUDE PATCALLS.INC
function assembleSource(src) {
  const savedFinal = exprFinalPass, savedNames = asmLabelNames;
  try {
    let lines = src.split('\n');
    let errs = [];
    let defs = {...PATCALLS};
    asmLabelNames = new Set();

    function parseLine(l) {
      l = stripComment(l).trim();
      if (!l) return {type:'empty'};
      // PATCALLS.INC exactly: before, PATCALLS.INC.BAK passed too, and another
      // file was "Unknown instruction: INCLUDE". INCLUDE followed by a name;
      // INCLUDE: NOP, INCLUDE EQU 5 and INCLUDE DB 5 define a name INCLUDE, as in v4.
      if (/^INCLUDE\s+PATCALLS\.INC$/i.test(l)) return {type:'directive',dir:'INCLUDE'};
      if (/^INCLUDE(?:\s+(?!(?:EQU|DB|DW|ORG)\b)\S.*)?$/i.test(l)) return {type:'include'};
      if (/^END\b/i.test(l)) return {type:'end'};
      let label = null;
      let lm = l.match(/^(\w+)\s*:\s*(.*)/);
      if (lm) { label = lm[1]; l = lm[2].trim(); }
      else {
        let fm = l.match(/^(\w+)\s+(EQU|DB|DW|ORG)\b/i);
        if (fm && !isInstruction(fm[1])) { label = fm[1]; l = l.slice(fm[1].length).trim(); }
        else {
          let fm2 = l.match(/^(\w+)\s+/);
          if (fm2 && !isInstruction(fm2[1]) && !isDirective(fm2[1])) {
            let rest = l.slice(fm2[1].length).trim();
            let nextTok = rest.split(/[\s,]+/)[0];
            if (isInstruction(nextTok)) { label = fm2[1]; l = rest; }
          }
        }
      }
      if (!l && label) return {type:'label', label};
      if (/^INCLUDE\s+\S/i.test(l)) return {type:'include', label, msg:'INCLUDE goes on a line of its own, with no label'};   // it said "Unknown instruction: INCLUDE"
      let om = l.match(/^ORG\s+(.+)/i);
      if (om) return {type:'directive', dir:'ORG', expr:om[1], label};
      let em = l.match(/^EQU\s+(.+)/i);
      if (em) return {type:'directive', dir:'EQU', expr:em[1], label};
      let dm = l.match(/^DB\s+(.+)/i);
      if (dm) return {type:'data', dir:'DB', expr:dm[1], label};
      let dwm = l.match(/^DW\s+(.+)/i);
      if (dwm) return {type:'data', dir:'DW', expr:dwm[1], label};
      return {type:'instr', text:l, label};
    }

    let items = [];
    for (let i = 0; i < lines.length; i++) {
      let p = stripComment(lines[i]).length > ASM_MAX_LINE ? {type:'long'} : parseLine(lines[i]);   // a long comment is fine
      p.ln = i + 1;
      items.push(p);
      if (p.type === 'end') break;
    }

    function assemblyPass(passNum) {
      exprFinalPass = passNum === 2;
      let lbls2 = {...defs};
      let org = 0x100, curAddr = org, lastOrg = org;
      let entrySet = false;
      let output = [];
      let instrLineSet = new Set();
      let dataBytes = 0;
      const lineErr = (item, e) => {
        if (passNum === 2) errs.push({ln: item.ln, msg: `${(e && e.message) || e}`});
      };
      // The program runs in segment 0080: a line whose bytes go past FFFF is
      // refused, the first one only (before, they went to 1080:0000 and on,
      // where IP never comes, and Export and Import lost them).
      let past = false;
      const pastEnd = (item, from) => {
        if (past || curAddr <= 0x10000) return;
        past = true;
        lineErr(item, from > 0xFFFF ? 'This line starts after FFFF, the end of segment 0080' :
          `This line runs past FFFF, the end of segment 0080: it starts at ${hex16(from)} and has ${curAddr - from} bytes`);
      };

      for (let item of items) {
        if (item.type === 'long') { lineErr(item, `More than ${ASM_MAX_LINE} characters on one line`); continue; }
        if (item.type === 'include') { lineErr(item, item.msg || 'INCLUDE takes PATCALLS.INC only: its names are built in'); continue; }
        if (item.label) {
          let u = item.label.toUpperCase();
          lbls2[u] = curAddr;
          if (!(item.type === 'directive' && item.dir === 'EQU')) asmLabelNames.add(u);
        }

        if (item.type === 'directive') {
          try {
            // 16-bit values, as before: ORG and EQU keep the low 16 bits. But
            // an ORG past FFFF is refused, as a line that runs past FFFF is
            // (before, ORG 10000H put the program at 0000); ORG -1 is FFFFH.
            if (item.dir === 'ORG') {
              let v = evalExpr(item.expr, lbls2, lbls2, curAddr);
              if (v > 0xFFFF) lineErr(item, `This ORG is past FFFF, the end of segment 0080: it gives ${v.toString(16).toUpperCase()}H`);
              v &= 0xFFFF;
              curAddr = v; lastOrg = v;
            } else if (item.dir === 'EQU' && item.label) {
              let v = evalExpr(item.expr, lbls2, lbls2, curAddr) & 0xFFFF;
              lbls2[item.label.toUpperCase()] = v; baseDefs[item.label.toUpperCase()] = v;
            }
          } catch (e) { lineErr(item, e); }
          continue;
        }
        if (item.type === 'data') {
          let vals = [];
          // Past 64 KB the values are not worked out: the program is refused anyway.
          if (dataBytes <= 0x10000) {
            try { vals = dataValues(item.expr, item.dir === 'DB' ? 8 : 16, lbls2, lbls2, curAddr); }
            catch (e) { lineErr(item, e); }
            dataBytes += vals.length * (item.dir === 'DB' ? 1 : 2);
            if (dataBytes > 0x10000) lineErr(item, 'The DB and DW lines make more than 64 KB of data in all');
          }
          let from = curAddr;
          if (item.dir === 'DB') {
            output.push({type:'data', addr:curAddr, bytes: vals, ln:item.ln});
            curAddr += vals.length;
          } else {
            output.push({type:'data', addr:curAddr, words: vals, ln:item.ln});
            curAddr += vals.length * 2;
          }
          if (dataBytes > 0x10000) past = true;   // more than 64 KB in all is the error, here and after
          else pastEnd(item, from);
          continue;
        }
        if (item.type !== 'instr') continue;

        if (!entrySet) { org = lastOrg; entrySet = true; }

        let result = assembleInstruction(item.text, curAddr, lbls2, lbls2, item.ln);
        if (result.err) {
          if (passNum === 2) errs.push({ln: item.ln, msg: `${result.err}`});
          output.push({type:'instr', addr:curAddr, bytes:[0x90], ln:item.ln});
          curAddr += 1;
        } else {
          output.push({type:'instr', addr:curAddr, bytes:result.bytes, ln:item.ln});
          instrLineSet.add(item.ln);
          curAddr += result.bytes.length;
          pastEnd(item, curAddr - result.bytes.length);
        }
      }
      return {output, lbls: lbls2, org, instrLineSet};
    }

    let pResult = null;
    let prevLabels = {};
    let baseDefs = {...defs};
    for (let pass = 0; pass < 8; pass++) {
      errs = [];
      defs = {...baseDefs, ...prevLabels};
      pResult = assemblyPass(pass >= 1 ? 2 : 1);
      let converged = true;
      for (let k in pResult.lbls) {
        if (prevLabels[k] !== pResult.lbls[k]) { converged = false; break; }
      }
      prevLabels = {...pResult.lbls};
      if (converged && pass >= 1) break;
    }

    // The symbol table, for the editor: where each name is defined.
    let symbols = new Map(), includeLines = [];
    for (let item of items) {
      if (item.type === 'directive' && item.dir === 'INCLUDE') includeLines.push(item.ln);
      if (!item.label) continue;
      let u = item.label.toUpperCase();
      let kind = item.type === 'data' ? 'data' : (item.type === 'directive' && item.dir === 'EQU') ? 'equ' : 'label';
      if (!symbols.has(u)) symbols.set(u, []);
      symbols.get(u).push({ln: item.ln, kind});
    }

    return {ok: errs.length === 0, errors: errs, output: pResult.output, labels: pResult.lbls,
            org: pResult.org, instrLineSet: pResult.instrLineSet, labelNames: asmLabelNames,
            symbols, includeLines};
  } finally {
    exprFinalPass = savedFinal; asmLabelNames = savedNames;
  }
}

// The Assemble button: assembles the editor's text and, if it assembled, loads
// the program into the simulator.
function doAssemble() {
  if (typeof currentFileType === 'function' && currentFileType() !== 'asm') {
    sLog('Cannot assemble: current file is not .asm. Use "Translate to ASM" first.', 1);
    return false;
  }
  let r = assembleSource(document.getElementById('ed').value);
  // The Memory card's Program view reads the names, after a failed Assemble too.
  asmLabelNames = r.labelNames;

  if (!r.ok) {
    asmErrLines = new Set(r.errors.map(e => e.ln));
    let firstErr = updLn();
    if (firstErr > 0) scrollToLine(firstErr);
    sLog(r.errors.map(e => `Line ${e.ln}: ${e.msg}`).join('\n'), 1);
    return false;
  }

  mem.fill(0); ioPorts.fill(0); ioLog = []; patDisplay = ''; execTrace = [];
  for (let item of r.output) {
    // Every item is data or an instruction; data has bytes or words.
    if (item.type === 'data' && item.words) {
      for (let j = 0; j < item.words.length; j++) ww(pa(0x80, item.addr + j * 2), item.words[j]);
    } else if (item.bytes) {
      for (let j = 0; j < item.bytes.length; j++) wb(pa(0x80, item.addr + j), item.bytes[j]);
    }
  }

  asmErrLines.clear();
  labels = r.labels;
  instrLines = r.instrLineSet;
  asmLines = r.output.filter(x => x.type === 'instr');
  asmOutput = r.output;
  pLen = asmLines.length;
  progOrg = r.org;

  resetCpu286(r.org);
  curInstr='(none)'; curDesc='(none)'; lastDiff='(none)';
  stepPast=[]; stepFuture=[];
  motorDacVal=0; piezoOn=false; diskPulses=0; motorAngle=0;
  // The encoder and the ADC start as on a freshly opened page, whatever ran before.
  diskPhase=0; adcBusy=false; adcConvCount=0;

  sLog(`Assembled ${pLen} instruction${pLen === 1 ? '' : 's'}. CS:IP=${hex16(CS)}:${hex16(IP)} SP=${hex16(SP)}`, 0);
  setSt('READY');
  renderAll();
  return true;
}

function isInstruction(tok) {
  if (!tok) return false;
  const instrs = 'MOV,ADD,SUB,MUL,IMUL,DIV,IDIV,AND,OR,XOR,NOT,TEST,CMP,INC,DEC,NEG,PUSH,POP,PUSHA,POPA,PUSHF,POPF,JMP,JZ,JNZ,JC,JNC,JE,JNE,JB,JNB,JA,JAE,JBE,JG,JGE,JL,JLE,JO,JNO,JS,JNS,JP,JNP,JCXZ,CALL,RET,IRET,INT,CLI,STI,HLT,LOOP,LOOPZ,LOOPNZ,IN,OUT,NOP,LEA,XCHG,CLC,STC,CMC,CLD,STD,ROL,ROR,RCL,RCR,SHL,SHR,SAR,SAL,MOVSB,MOVSW,STOSB,STOSW,LODSB,LODSW,CMPSB,CMPSW,SCASB,SCASW,CBW,CWD,REP,REPE,REPZ,REPNE,REPNZ,OFFSET'.split(',');
  return instrs.includes(tok.toUpperCase());
}
function isDirective(tok) {
  return ['ORG','EQU','DB','DW','END','INCLUDE','OFFSET','BYTE','WORD','PTR'].includes((tok||'').toUpperCase());
}
