// Assembler: Parser and passes (expressions are in expr.js)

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

// The regions of the program assembled last, the lines a Step runs as one
// step (app/main/regions.js): { lines: the asmLines they belong to, list }.
let asmRegions = null;
const REGION_REGS = { AX: ['AX', 0xFFFF], AL: ['AX', 0xFF], AH: ['AX', 0xFF00], BX: ['BX', 0xFFFF], BL: ['BX', 0xFF], BH: ['BX', 0xFF00],
  CX: ['CX', 0xFFFF], CL: ['CX', 0xFF], CH: ['CX', 0xFF00], DX: ['DX', 0xFFFF], DL: ['DX', 0xFF], DH: ['DX', 0xFF00],
  SI: ['SI', 0xFFFF], DI: ['DI', 0xFFFF], BP: ['BP', 0xFFFF], SP: ['SP', 0xFFFF], CS: ['CS', 0xFFFF], DS: ['DS', 0xFFFF], SS: ['SS', 0xFFFF], ES: ['ES', 0xFFFF] };
// What a ;@step line says its region may change: rest is changes, then
// registers (a half as AL too), FLAGS and places in memory (DS:1000H, DS:BUF+2,
// or DS:1000H..1003H for several bytes), or changes nothing. Returns { regs:
// { AX: the bits it may change, ... }, flags, mem: [{ seg, lo, hi }] }.
function regionChanges(rest, lbls) {
  let toks = rest.slice('changes'.length).split(/[\s,]+/).filter(Boolean), c = { regs: {}, flags: false, mem: [] };
  if (!toks.length) throw asmError('After changes comes what the region may change, such as AX DS:1000H, or nothing');
  for (let t of toks) {
    let u = t.toUpperCase(), r = REGION_REGS[u];
    if (u === 'NOTHING') { if (toks.length > 1) throw asmError('changes nothing cannot go with anything else'); continue; }
    if (u === 'FLAGS') { c.flags = true; continue; }
    if (u === 'IP') continue;   // every region changes it
    if (r) { c.regs[r[0]] = (c.regs[r[0]] || 0) | r[1]; continue; }
    let p = /^(DS|ES|SS|CS):(.+)$/i.exec(t), ends = p ? p[2].split('..') : [];
    if (!p || ends.length > 2 || !ends[0] || ends[1] === '') throw asmError(t + ' is not a register, FLAGS or a place in memory such as DS:1000H or DS:1000H..1003H, written without spaces');
    let v = ends.map(x => { try { return evalExpr(x, lbls, lbls, 0) & 0xFFFF; } catch (e) { throw asmError(t + ': ' + e.message); } });
    if (v.length > 1 && v[1] < v[0]) throw asmError(t + ': the range ends before it begins');
    c.mem.push({ seg: p[1].toUpperCase(), lo: v[0], hi: v[v.length - 1] });
  }
  return c;
}

// The patterns that read a line take seconds on one of many thousand characters
// (the comment after ; is not counted).
const ASM_MAX_LINE = 4000;
// The most passes an assembly takes (assembleSource, below).
const ASM_MAX_PASSES = 100;

// ES: before an instruction is an override, which this assembler takes in the
// operand. Read as a label it was dropped, and the instruction used DS. The
// instructions with no operand to put it in take it as a byte on the line above.
function segNotLabel(seg, rest) {
  let m = /^(?:LODS|MOVS|CMPS)[BW]\b|^XLAT\b/i.exec(rest);
  return `${seg} is a segment register, not a label. ` + (m
    ? `For ${m[0].toUpperCase()}, put DB ${{ ES: '26H', CS: '2EH', SS: '36H', DS: '3EH' }[seg]} on the line above it`
    : `Write the override in the operand, as in MOV AL,${seg}:[BX]`);
}

// Mnemonics that are a name too, as ADC EQU 98H (the board's converter), AAA DB 5
// or LOCK DB 0: before EQU, DB or DW, or (but LOCK) as a label without a colon.
const NAME_TOO = new Set(['LOCK','ADC','SBB','AAA','AAS','AAM','AAD','DAA','DAS','LAHF','SAHF','XLAT',
  'JNA','JNAE','JNBE','JNG','JNGE','JNL','JNLE','LOOPE','LOOPNE']);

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
      // PATCALLS.INC exactly (not PATCALLS.INC.BAK); INCLUDE with another name is
      // its own error. INCLUDE: NOP, INCLUDE EQU 5 and INCLUDE DB 5 define a name
      // INCLUDE.
      if (/^INCLUDE\s+PATCALLS\.INC$/i.test(l)) return {type:'directive',dir:'INCLUDE'};
      if (/^INCLUDE(?:\s+(?!(?:EQU|DB|DW|ORG)\b)\S.*)?$/i.test(l)) return {type:'include'};
      if (/^END\b/i.test(l)) return {type:'end'};
      let label = null;
      let lm = l.match(/^(\w+)\s*:\s*(.*)/);
      if (lm) { label = lm[1]; l = lm[2].trim(); }
      else {
        let fm = l.match(/^(\w+)\s+(EQU|DB|DW|ORG)\b/i);
        if (fm && (!isInstruction(fm[1]) || NAME_TOO.has(fm[1].toUpperCase())) && !/^OFFSET$/i.test(fm[1])) { label = fm[1]; l = l.slice(fm[1].length).trim(); }
        else {
          let fm2 = l.match(/^(\w+)\s+/);
          // LOCK is a prefix there, never a label: taken for one, it left the
          // instruction without it, and nothing said so.
          if (fm2 && !isDirective(fm2[1]) && !/^LOCK$/i.test(fm2[1])) {
            let rest = l.slice(fm2[1].length).trim();
            let nextTok = rest.split(/[\s,]+/)[0];
            // ADC MOV AL,5 has a label ADC, but DAA DAS is two instructions.
            let name = !isInstruction(fm2[1]) || (NAME_TOO.has(fm2[1].toUpperCase()) && !NAME_TOO.has(nextTok.toUpperCase()));
            if (name && isInstruction(nextTok)) { label = fm2[1]; l = rest; }
          }
        }
      }
      let sg = /^[CDES]S$/i.test(label || '') ? [label, l] : (/^([CDES]S)\s*:\s*(.*)/i.exec(l) || []).slice(1);
      if (sg.length) return {type:'error', msg: segNotLabel(sg[0].toUpperCase(), sg[1])};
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

    let sizeOf = new Map();   // the size each instruction line had in the pass before
    let guess = false, keep = false;   // how the passes size a line that is an error (below)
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
        if (item.type === 'error') { lineErr(item, item.msg); continue; }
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
          // A line that is an error takes a NOP's one byte. With guess, in the
          // first pass a jump or a CALL to a label further down, an error as
          // the label has no address yet, takes its short size instead; with
          // keep, a short jump that the addresses of the pass before put out
          // of reach keeps the size it had then, as the jumps before it that
          // grew have moved its label too. So the labels after it are near
          // where the next pass finds them.
          let mn = passNum === 1 && guess ? (/^\s*([A-Za-z]+)/.exec(item.text) || ['', ''])[1].toUpperCase() : '';
          let size = mn === 'CALL' ? 3 : /^(J[A-Z]*|LOOP[A-Z]*)$/.test(mn) ? 2 : 1;
          if (passNum === 2 && keep && / too far\b/.test(result.err) && sizeOf.get(item) === 2) size = 2;
          sizeOf.set(item, size);
          output.push({type:'instr', addr:curAddr, bytes:new Array(size).fill(0x90), ln:item.ln});
          curAddr += size;
        } else {
          sizeOf.set(item, result.bytes.length);
          output.push({type:'instr', addr:curAddr, bytes:result.bytes, ln:item.ln});
          instrLineSet.add(item.ln);
          curAddr += result.bytes.length;
          pastEnd(item, curAddr - result.bytes.length);
        }
      }
      return {output, lbls: lbls2, org, instrLineSet};
    }

    // A pass reads the addresses of the labels further down from the pass
    // before, so when they move the size of an instruction may change again,
    // and the pass after it reads them once more: most programs take 2 or 3
    // passes. Labels that go back to where they were two passes before will
    // move back and forth for ever, as in L1: ADD BX,131-(L2-L1).
    let defs0 = {...defs}, baseDefs;
    let movedIn = (a, b) => { for (let k in a) if (b[k] !== a[k]) return k; return null; };
    function settle(g, k, max) {
      guess = g; keep = k; sizeOf.clear(); baseDefs = {...defs0};
      let prevLabels = {}, beforeLabels = null, moved = null, swings = false, base = {}, pr = null;
      for (let pass = 0; pass < max; pass++) {
        errs = [];
        defs = {...baseDefs, ...prevLabels};
        pr = assemblyPass(pass >= 1 ? 2 : 1);
        base = prevLabels;
        moved = movedIn(pr.lbls, prevLabels);
        if (!moved && pass >= 1) break;
        if (moved && pass >= 2 && !movedIn(pr.lbls, beforeLabels)) { swings = true; break; }
        beforeLabels = prevLabels;
        prevLabels = {...pr.lbls};
      }
      return { pr, errs, moved, swings, base, max };
    }
    // First as before, so that a program that assembled before gives the same
    // bytes: an error is one byte, and 8 passes, and one more, in which a
    // program whose eighth pass already gave the right bytes moves no label.
    // Where that does not settle, or settles with a short jump out of reach
    // and no other error, with guess and keep: thousands of jumps forward
    // settle in fewer than ten passes (20,000 each to the next line in 2),
    // where before 8 were not enough. A program can have two layouts in which
    // no label moves, one with every jump in reach and one with a short jump
    // out of it; where keep stops on the second, without it. The third try is
    // for that alone: an error no size can mend, such as a name typed wrong,
    // does not send it through 100 passes. The first try that settles with no
    // error is the one; if none does, the errors of the first that settles,
    // or else of the second, with what did not settle.
    let tries = [settle(false, false, 9)], done = t => !t.moved && !t.errs.length;
    let mendable = t => t.moved || t.errs.every(e => / too far\b/.test(e.msg));
    if (!done(tries[0]) && mendable(tries[0])) {
      tries.push(settle(true, true, ASM_MAX_PASSES));
      if (!done(tries[1]) && mendable(tries[1])) tries.push(settle(true, false, ASM_MAX_PASSES));
    }
    let won = tries.find(done) || tries.find(t => !t.moved) || tries[1];
    let pResult = won.pr, moved = won.moved, swings = won.swings, base = won.base;
    errs = won.errs;
    if (moved) {
      // The first label in the program that moved, not an EQU at the top
      // whose value follows it.
      let it = items.find(i => i.label && i.dir !== 'EQU' && base[i.label.toUpperCase()] !== pResult.lbls[i.label.toUpperCase()]);
      if (it) moved = it.label.toUpperCase();
      else it = items.find(i => i.label && i.label.toUpperCase() === moved.toUpperCase());
      errs.push({ln: it ? it.ln : 1, msg: swings
        ? `The address of ${moved} does not settle: an instruction before it changes size with it from one pass to the next, and it moves back and forth`
        : `The address of ${moved} still moved after ${won.max} passes: the sizes of the instructions before it did not settle`});
    }

    // The regions: from a line whose comment is ;@step to one whose comment is
    // ;@end, both lines in. The marks are comments, so Merlin assembles the
    // file as before. One may not begin inside another.
    let regions = [], open = null, wordy = 0;   // wordy: the line of the last ;@step that words made a comment
    for (let item of items) {
      // A mark is ;@step or ;@end with a blank, a ; or nothing after it
      // (;@step-by-step is a comment), and a ; with a blank before or after it
      // begins a comment after the mark (AX;BX is not one). A program of before
      // may have such a comment with words after it (;@step by step, ;@end of
      // setup), so ;@step with words other than changes is an ordinary comment,
      // and so is ;@end with words where no region is open above it; where one
      // is, it ends it.
      let raw = lines[item.ln - 1], m = /^;\s*@(step|end)(?=\s|;|$)(.*)$/i.exec(raw.slice(stripComment(raw).length).trim());
      let instr = item.type === 'instr', tail = m ? m[2] : '', cut = tail.search(/\s;|;(?=\s|$)/);
      let rest = (cut >= 0 ? tail.slice(0, cut) : tail).trim(), step = m && m[1].toLowerCase() === 'step';
      if (m && rest && (step ? !/^changes(?=[\s,]|$)/i.test(rest) : !open)) { if (step && !open) wordy = item.ln; m = null; }
      if (!m) { if (open && instr) open.instr = true; continue; }
      if (m[1].toLowerCase() === 'step') {
        if (open) { errs.push({ln: item.ln, msg: `;@step inside the region that begins at line ${open.first}: regions may not be nested or overlap, so end that one with ;@end first`}); if (instr) open.instr = true; continue; }
        open = { first: item.ln, changes: null, instr }; wordy = 0;
        if (rest) { try { open.changes = regionChanges(rest, pResult.lbls); } catch (e) { errs.push({ln: item.ln, msg: `${e.message}`}); } }
      } else {
        if (!open) { errs.push({ln: item.ln, msg: ';@end with no ;@step above it' + (wordy ? ` (the comment on line ${wordy} is no ;@step: only changes may follow ;@step)` : '')}); continue; }
        if (!open.instr && !instr) errs.push({ln: open.first, msg: `The region from line ${open.first} to line ${item.ln} has no instruction`});
        else regions.push({ first: open.first, last: item.ln, changes: open.changes });
        open = null;
      }
    }
    if (open) errs.push({ln: open.first, msg: 'This ;@step has no ;@end below it'});
    errs.sort((a, b) => a.ln - b.ln);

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
            symbols, includeLines, regions};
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
  asmRegions = { lines: asmLines, list: r.regions };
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

function isDirective(tok) {
  return ['ORG','EQU','DB','DW','END','INCLUDE','OFFSET','BYTE','WORD','PTR'].includes((tok||'').toUpperCase());
}
