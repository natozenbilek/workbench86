// Main Sim: Step, run, reset, speed, UI interactions

// A hardware interrupt is a step of its own, for Step and Run alike: the
// interrupt is taken with checkInterrupts() (core/io/state.js) apart from
// execOne(), which calls it first and then finds nothing to take, and the
// handler's first instruction is the next step, so a breakpoint on the
// handler's first line stops a Run that enters it by an interrupt. The clock
// count, the warnings and the instruction count are not changed by the split:
// core/cpu/timing.js counts the entry where SP moved, and
// core/cpu/warnings.js and the step bytes look only inside execOne(). The idea
// is Cyrus Omar's (app/panels/neteffect.js).
function takeIrq286() {
  checkInterrupts();
  curInstr = 'Interrupt';   // curDesc says which: IRQ2 -> INT 25H -> 0080:0300
  if (typeof sbLast !== 'undefined') sbLast = null;   // no instruction ran (app/panels/stepbytes.js)
  if (typeof trackStack286 === 'function') trackStack286();   // the Stack card's lowest SP (app/panels/settings.js)
}
// One instruction, or the interrupt before it.
function stepOne286() {
  if (irqDue()) takeIrq286(); else execOne();
}
const STEP_REGS = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'CS', 'DS', 'SS', 'ES', 'IP', 'FLAGS'];
function doStep() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!pLen) { sLog('No program assembled.', 1); return; }
  if (halt || (typeof fold286 !== 'undefined' && fold286)) return;   // not inside a Step over: its RET would go by unseen (fold286 is below)
  if (typeof regionAhead286 === 'function' && regionAhead286()) { foldStart286('region'); return; }   // app/main/regions.js
  piezoBack();
  let prevState = {AX,BX,CX,DX,SI,DI,SP,BP,CS,DS,SS,ES,IP,FLAGS};
  // Snapshot first, execute second: captureSnap() hands the memory undo journal
  // to the new snapshot, so every byte execOne() writes is recorded there and
  // can be rolled back exactly. Dropping the oldest snapshot when the history is
  // full only shortens how far back we can go; each snapshot carries the journal
  // for its own step, so the remaining chain stays complete.
  keysAfterStep = 0;   // the keys waiting are part of the state before this step (core/io/state.js)
  stepPast.push(captureSnap());
  if (stepPast.length > 500) stepPast.shift();
  stepFuture = [];
  if (!running) waitUntil = 0;   // a Step runs at once after a Pause in a WT1MS, WTNMS or TONE wait; its own wait holds the next Run
  stepOne286();
  // For the Execution Trace; the card shows the net effect (app/panels/neteffect.js).
  let now = {AX,BX,CX,DX,SI,DI,SP,BP,CS,DS,SS,ES,IP,FLAGS};
  let diffs = STEP_REGS.filter(r => now[r] !== prevState[r]).map(r => `${r === 'FLAGS' ? 'FL' : r}:${hex16(prevState[r])}\u2192${hex16(now[r])}`);
  lastDiff = diffs.length ? diffs.join(' | ') : 'No change';
  execTrace.push({ip: prevState.IP, op: curInstr, diff: diffs.length ? diffs.join(', ') : ''});
  if (execTrace.length > TRACE_MAX) execTrace.shift();
  renderAll();
  if (halt) { stopRun(); sLog(`HALT. ${ic} instr.`, 0); }   // as a Run says it
}

// Both directions must capture the current state BEFORE restoring: the restore
// undoes memory through the wrapped wb, and those writes land in the journal of
// the snapshot just captured. That journal is the return ticket, which is what
// lets the opposite button replay the step byte for byte.
function doStepBack() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!stepPast.length) return;
  stopRun();
  waitUntil = 0;   // a WT1MS, WTNMS or TONE wait of the state left behind
  window.piezoHushed = 0;   // restoreSnap() sounds the state's own PZO
  stepBackOne286();
  renderAll();
}
function stepBackOne286() {
  let f = captureSnap(), s = stepPast.pop();
  f.net = s.net;   // the step's record (app/panels/neteffect.js) goes with it, for Fwd
  stepFuture.push(f);
  restoreSnap(s);
}
// Back out goes back to before the CALL, the INT or the interrupt the program
// is in (app/main/calls.js): as many Backs as that takes, so Fwd brings the
// steps again one by one. Each step of the history keeps the frames open
// before it, so the step before the CALL is the last one without its frame:
// the Step of the CALL, or the Run or Step over it was in. If that step is
// older than the 500 steps Back keeps, it goes to the oldest and says so.
function doBackOut() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (running) return;
  let fr = calls286[calls286.length - 1];
  if (!fr) { sLog(foldNoFrame286('Back out', 'go back out of'), 0); return; }
  if (!stepPast.length) return;
  waitUntil = 0;
  window.piezoHushed = 0;
  let n = 0, s, open = calls286.slice(), openDropped = callsDropped286, low = Infinity;
  do {
    s = stepPast[stepPast.length - 1]; stepBackOne286(); n++;
    if (s.net && s.net.low < low) low = s.net.low;
  } while (stepPast.length && (s.calls || []).indexOf(fr) >= 0);
  let what = foldFrame286(fr), steps = n.toLocaleString('en-US') + (n === 1 ? ' step' : ' steps');
  // A Step over or a Run that went into it from before an outer one went back
  // whole, to before that outer one: the frame open before at the depth the
  // program is at now, if the step began with it (its instruction count is
  // the step's). One that began elsewhere, in a procedure that has returned
  // since (fewer frames open during the steps gone back than now) or before
  // a CALL that returned, or whose outer frame was dropped at CALLS_MAX, went
  // back to the line where it began.
  let depth = callsDepth286(), outer = open[depth - openDropped], kind = s.net && s.net.kind;
  let step = kind === 'run' ? 'Run' : typeof FOLD_NAMES !== 'undefined' && FOLD_NAMES[kind] ? FOLD_NAMES[kind] : 'step';
  if ((s.calls || []).indexOf(fr) >= 0) sLog('Back out: ' + what + ' is older than the steps Back keeps, so it went ' + steps + ' back, to the oldest. Assemble again to start before it.', 0);
  else if (low < depth || !outer || outer.ic !== ic) sLog('Back out: ' + steps + ' back, to ' + foldWhere286(IP) + ', where the ' + step + ' that went into ' + what + ' began.', 0);
  else if (outer !== fr) sLog('Back out: ' + steps + ' back, to before ' + foldFrame286(outer) + ', where the ' + step + ' that went into ' + what + ' began.', 0);
  else sLog('Back out: ' + steps + ' back, to before ' + what + '.', 0);
  renderAll();
}
function doStepForward() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!stepFuture.length) return;
  stopRun();
  waitUntil = 0;
  window.piezoHushed = 0;
  let p = captureSnap(), f = stepFuture.pop();
  p.net = f.net;
  stepPast.push(p);
  if (stepPast.length > 500) stepPast.shift();
  restoreSnap(f);
  renderAll();
}

// Step over, Step out
// Step over runs a CALL, an INT the program handles, or the interrupt about to
// be taken, until it returns; on any other instruction it is a Step. Step out
// runs until the CALL or the interrupt the program is in returns. Each is one
// step of the history, as a Run is, so one Back undoes it, and the Current
// instruction card says what it changed and how many instructions it ran. It
// is a Run that stops by itself (fold286): chunks of 500 instructions, about
// 12 ms of them between two draws of the page at any speed setting, so a long
// call does not freeze the page and Pause stops it; a breakpoint, HLT and a
// wait of the monitor act as in a Run. It also stops, and says why, when a RET
// does not go back where its CALL came from, when the return address leaves
// the stack without a RET, and after FOLD_LIMIT instructions. The frames are
// those of app/main/calls.js. The idea is Cyrus Omar's (app/panels/neteffect.js).
const FOLD_LIMIT = 5000000;
let fold286 = null;   // the step a Run carries out: { kind, depth, frame, ic, limit }, and loop for a loop's
const FOLD_NAMES = { over: 'Step over', out: 'Step out', iter: 'Next iteration', loopend: "To the loop's end", region: 'Step' };
function foldStart286(kind) {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!pLen) { sLog('No program assembled.', 1); return; }
  if (halt || running) return;
  waitUntil = 0;   // as a Step: it runs at once after a Pause in a WT1MS, WTNMS or TONE wait
  let depth = callsDepth286();   // app/main/calls.js
  let region = kind !== 'out' && kind !== 'iter' && kind !== 'loopend' && typeof regionAhead286 === 'function' ? regionAhead286() : null;
  if (region) {   // a region the program has come to (app/main/regions.js): Step and Step over run it whole
    startRun(false, { kind: 'region', depth, loop: region, frame: null, ic, limit: FOLD_LIMIT });
  } else if (kind === 'region') {
    return;
  } else if (kind === 'over') {
    if (!irqDue() && !callsIsCall286(callsOp286(CS, IP))) { doStep(); return; }
    startRun(false, { kind, depth, frame: null, ic, limit: FOLD_LIMIT });
  } else if (kind === 'iter' || kind === 'loopend') {
    let loop = typeof loopAt286 === 'function' ? loopAt286(IP) : null;   // app/main/loops.js
    if (!loop) { sLog(FOLD_NAMES[kind] + ': ' + (asmLines.length ? foldWhere286(IP) + ' is in no loop: no jump back brings the program round to it again.' : 'an imported program has no assembled lines, so its loops are not known.'), 0); return; }
    if (kind === 'loopend' && loop.shut) { sLog(FOLD_NAMES[kind] + ': ' + foldLoop286(loop) + ' has no way out: no jump in it leaves it, and it has no CALL, RET, IRET, HLT or INT.', 0); return; }
    startRun(false, { kind, depth, loop, frame: null, ic, limit: FOLD_LIMIT });
  } else {
    let fr = depth ? callsAt286(depth - 1) : null;
    if (!fr) { sLog(foldNoFrame286('Step out', 'return from'), 0); return; }
    startRun(false, { kind, depth: depth - 1, frame: fr, ic, limit: FOLD_LIMIT });
  }
}
// With no frame open, or only ones dropped at the 1,000 kept (app/main/calls.js).
function foldNoFrame286(name, what) {
  return name + (callsDropped286 ? ': the program is more than ' + CALLS_MAX.toLocaleString('en-US') + ' CALLs deep, and where the oldest return to is not kept.' : ': the program is in no CALL or interrupt handler, so there is nothing to ' + what + '.');
}
function doStepOver() { foldStart286('over'); }
function doStepOut() { foldStart286('out'); }
// Next iteration runs the loop IP is in (app/main/loops.js) until one of its
// jumps back is taken again, so it stops at the loop's first instruction, or
// until it ends. To the loop's end runs until IP leaves the loop. A CALL or an
// interrupt inside runs whole; a RET out of the loop ends it too.
function doNextIteration() { foldStart286('iter'); }
function doLoopEnd() { foldStart286('loopend'); }
function foldLoop286(l) {
  let a = foldWhere286(l.first), b = foldWhere286(l.last), w = l.region ? 'the region at ' : 'the loop at ';
  return a === b ? w + a : /^line /.test(a) && /^line /.test(b) ? w + 'lines ' + a.slice(5) + '\u2013' + b.slice(5) : w + a + '\u2013' + b;
}
// A place of the program by its line, if the assembled file has one there.
function foldWhere286(addr) {
  let al = asmLines.find(a => a.addr === addr), n = al ? (typeof lineNow === 'function' ? lineNow(al.ln) : al.ln) : 0;
  return n ? 'line ' + n : hex16(addr);
}
function foldFrame286(fr) {
  return fr.kind === 'irq' ? 'the interrupt taken before ' + foldWhere286(fr.at) : (fr.kind === 'int' ? 'the INT at ' : 'the CALL at ') + foldWhere286(fr.at);
}
function foldBack286(fr) { return fr.kind === 'irq' ? 'not back to ' + foldWhere286(fr.ret) + ', where the interrupt came' : 'not back after ' + foldFrame286(fr) + ' (' + foldWhere286(fr.ret) + ')'; }
const FOLD_RETS = { 0xC3: 'RET', 0xC2: 'RET', 0xCF: 'IRET' };
function foldWho286(fr) { return fr.kind === 'irq' ? 'the interrupt' : fr.kind === 'int' ? 'the INT' : 'the CALL'; }
// After each instruction or interrupt of a Step over, a Step out, a Next
// iteration or a To the loop's end (was: the IP it ran at; irq: it was an
// interrupt): whether it ends here, and then the message that says why, if
// one is needed.
function foldDone286(was, irq) {
  // The Run says HALT, as for a Run; after a region it halted in at its own
  // level (not in a CALL or a handler), with what it changed.
  if (halt) { if (fold286.kind === 'region' && callsDepth286() <= fold286.depth) fold286.haltSay = regionSay286(fold286.loop, null); return false; }
  let f = fold286, e = callsEnd286, loop = f.loop, depth = callsDepth286();
  if (!loop && !f.frame && depth > f.depth) f.frame = callsAt286(f.depth);   // Step over's, once its CALL ran
  // A RET that closes nothing, at the level the step started on too for a loop.
  if (e && e.bad && depth > f.depth - (loop ? 1 : 0)) return foldEnd286(foldExtra286(e, e.bad), 1);
  if (loop && depth <= f.depth) {
    let left = depth < f.depth || !loop.addrs.has(IP);
    if (left && f.kind === 'region') return foldEnd286(...regionSay286(loop, depth < f.depth ? e : null));   // app/main/regions.js
    if (left) return foldEnd286(f.kind === 'iter' ? 'Next iteration: ' + foldLoop286(loop) + ' has ended.' : '', 0);
    if (f.kind === 'iter' && !irq && IP === loop.head && loop.jumps.has(was)) return foldEnd286('', 0);
  }
  if (!loop && depth <= f.depth) {
    if (!e || !e.closed) return foldEnd286('', 0);
    // Its own frame, though the instruction closed outer ones too.
    let fr = f.frame || e.closed, how = FOLD_NAMES[f.kind], R = FOLD_RETS[e.op];
    if (R) {
      let at = R + ' at ' + foldWhere286(e.at);
      if ((e.op === 0xCF) !== (fr.kind !== 'call')) return foldEnd286(e.op === 0xCF
        ? at + ' ended ' + foldFrame286(fr) + ', which RET ends: IRET took CS and FLAGS off the stack too.'
        : at + ' ended ' + foldFrame286(fr) + ', which IRET ends: RET took only IP off the stack, and left CS and FLAGS on it.', 1);
      if (e.sp !== fr.sp) return foldEnd286(foldExtra286(e, fr), 1);
      if (CS !== fr.rcs || IP !== fr.ret) return foldEnd286(at + ' went to ' + foldWent286(fr) + ', ' + foldBack286(fr) + ': its return address was changed on the stack.', 1);
      if (depth < f.depth) return foldEnd286(at + ' went back after ' + foldFrame286(fr) + ', but took the return address of ' + foldFrame286(e.closed) + ' off the stack too (a RET n with too large an n?).', 1);
      return foldEnd286('', 0);
    }
    let at = foldWhere286(e.at); at = at.charAt(0).toUpperCase() + at.slice(1);
    if (SS !== fr.ss) return foldEnd286(at + ' changed SS, so ' + foldFrame286(fr) + ' cannot return through its stack. ' + how + ' stopped there.', 1);
    return foldEnd286(at + ' took the return address of ' + foldFrame286(fr) + ' off the stack without a RET. ' + how + ' stopped there.', 1);
  }
  if (ic - f.ic >= f.limit) {
    let top = stepPast[stepPast.length - 1], most = null;
    if (top && top.net) top.net.ins.forEach((v, p) => { if (!most || v.n > most.n) most = { p, n: v.n }; });
    let what = loop ? foldLoop286(loop) + (f.kind === 'iter' ? ' has not come round again' : ' has not ended') : (f.frame ? foldFrame286(f.frame) : 'it') + ' has not returned';
    return foldEnd286(FOLD_NAMES[f.kind] + ': ' + what + ' after ' + f.limit.toLocaleString('en-US') + ' instructions. ' +
      (most ? 'It reads port ' + hex8(most.p) + 'H: does it wait for an input?' : 'It may loop without end, or wait for a key.'), 0);
  }
  return false;
}
// Where a return went, with CS where it is not the frame's.
function foldWent286(fr) { return (CS !== fr.rcs ? hex16(CS) + ':' : '') + foldWhere286(IP); }
// A RET or IRET that found more bytes on the stack than the frame's CALL, INT
// or interrupt left: it closed nothing, or (RET n, IRET) closed it from the wrong place.
function foldExtra286(e, fr) {
  let at = FOLD_RETS[e.op] + ' at ' + foldWhere286(e.at), n = (fr.sp - e.sp) & 0xFFFF;
  let went = CS === fr.rcs && IP === fr.ret ? ' went back after ' + foldFrame286(fr) + ', but' : ' went to ' + foldWent286(fr) + ', ' + foldBack286(fr) + ':';
  return at + went + ' the stack had ' + n + ' bytes more than ' + foldWho286(fr) + ' left on it (a PUSH without its POP?).';
}
function foldEnd286(msg, err) {
  stopRun();
  if (msg) sLog(msg, err);
  renderAll();
  return true;
}

let spd = 20;
function updSpd() { spd = +document.getElementById('spd').value; if(running){let f=fold286;stopRun();fold286=f;startRun(true)} }   // a Step over goes on as one
function doToggleRun() { if(running) stopRun(); else startRun(); }

// The simulated MUART timer counts executed instructions (one tick per 50), and a
// WTNMS loop also runs at the instruction rate, so below Max such programs take
// minutes. Checked on the assembled bytes: OUT to UIRQEN or UTIMER1..5 (or MOV DX
// with one of them), or MOV AH,WTNMS together with INT 28H.
const TIMER_PORTS = [PATCALLS.UIRQEN, PATCALLS.UTIMER1, PATCALLS.UTIMER2, PATCALLS.UTIMER3, PATCALLS.UTIMER4, PATCALLS.UTIMER5];
function slowSpeedHint() {
  let int28 = false, wtnms = false, timer = false;
  for (let al of asmLines) {
    let b = al.bytes;
    if (b[0] === 0xCD && b[1] === 0x28) int28 = true;
    else if (b[0] === 0xB4 && b[1] === PATCALLS.WTNMS) wtnms = true;
    else if ((b[0] === 0xE6 || b[0] === 0xE7) && TIMER_PORTS.includes(b[1])) timer = true;
    else if (b[0] === 0xBA && b[2] === 0 && TIMER_PORTS.includes(b[1])) timer = true;
  }
  let what = timer ? 'the MUART timer' : (int28 && wtnms) ? 'WTNMS' : '';
  // The advice comes first: the status bar is narrow and cuts long messages.
  return what ? `Tip: use Max speed (this program uses ${what})` : '';
}

// A Run (not its own instructions) is one step of the history, as a Step is: the
// snapshot taken before its first instruction gets the memory journal, so every
// byte the Run writes is recorded there and Back after the Run returns exactly
// to where it started. A Run that executes nothing (a Pause before its first instruction) records
// nothing. A change of speed (resume) goes on with the same Run.
// Run goes on from a breakpoint: a Run that starts where a breakpoint stopped a
// Run (the same CS:IP after the same number of instructions of the same
// Assemble or Import, so also after Back or Fwd to it) does not check that
// instruction again. That holds through
// a change of speed before it runs (a WTNMS wait can last seconds), but not once
// a Step or an Assemble has moved IP. A breakpoint not yet hit (a Pause with the
// line on it, during a wait) stops the Run at once.
// An interrupt is a step of its own (takeIrq286, above): a breakpoint on a
// handler's first line stops a Run that enters it by an interrupt.
let runSnap = false, runFrom = '', runSkip = false;
const bpHits = new Set();
function bpStop() {
  let bps = typeof bpProgram === 'function' ? bpProgram() : breakpoints;   // the assembled file's (app/main/editor.js)
  if (!bps.size || !asmLines.length) return false;
  for (let al of asmLines) {
    if (al.addr === IP && bps.has(al.ln)) {
      if (bpHits.size > 1000) bpHits.clear();
      bpHits.add(CS + ':' + IP + '@' + ic + '#' + runGen286);
      stopRun();
      if (typeof bpSay === 'function') bpSay(al.ln); else sLog('Breakpoint: line ' + al.ln, 0);   // the line it is on now (app/main/editor.js)
      renderAll(); return true;
    }
  }
  return false;
}
// Whether execOne() takes an interrupt before its instruction: the test of
// checkInterrupts() in core/io/state.js, without taking it. The breakpoint check
// waits for that line's turn: the handler runs first. The rule for a vector
// that is set is irqTakeable's, the one HLT uses (it was a copy here).
function irqDue() {
  return !!irqPending && !!gf(IF_) && irqTakeable();
}
function startRun(resume, fold) {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if(!pLen){sLog('No program.',1);return} if(halt)return;
  piezoBack();
  // A Step over or Step out runs its first instruction as a Step does, a
  // breakpoint on it or not.
  if (!resume && typeof stepMenuClose286 === 'function') stepMenuClose286();   // app/main/editor.js: its items are off while it runs
  if (!resume) { runSnap = true; runFrom = CS + ':' + IP; fold286 = fold || null; runSkip = !!fold286 || bpHits.has(runFrom + '@' + ic + '#' + runGen286); }
  running=true;
  if (typeof updBackFwd === 'function') updBackFwd();   // off while it runs, also after a change of speed
  document.getElementById('runBtn').textContent='Pause';
  document.getElementById('runBtn').className='b bg bg-on';   // filled while running (styles/base.css)
  setSt('RUNNING');
  let hint = spd < 9999 && !fold286 ? slowSpeedHint() : '';
  let log = document.getElementById('log');
  if (hint) sLog(hint, 0);
  else if (log && log.textContent.startsWith('Tip: use Max speed')) sLog('', 0);   // switched to Max
  let fast = spd >= 9999 || fold286;
  // The speed is instructions a second. A browser fires a timer at most every
  // 4 ms (250 times a second), so 500 Hz runs 2 instructions each 4 ms. Safari
  // fires it every 8 ms, so above 60 Hz, faster than the screen draws, a turn
  // runs what the time since the last one owes, at most four turns' worth.
  let delay = fast ? 1 : Math.max(4, Math.floor(1000/spd));
  let batch = fast ? 500 : Math.max(1, Math.round(spd * delay / 1000));
  let last = performance.now(), owed = 0;
  tmr = setInterval(()=>{
    let now = performance.now(), count = batch;
    if(waitUntil>0&&now<waitUntil){last=now;return}
    waitUntil=0;
    if (!fast && spd > 60) {
      owed = Math.min(owed + (now - last) * spd / 1000, 4 * batch);
      count = Math.max(1, Math.round(owed));
      owed -= count;
    }
    last = now;
    let until = fold286 ? performance.now() + 12 : 0;   // a Step over or Step out: more chunks till then
    do for(let i=0;i<count&&!halt&&running;i++){
      if(waitUntil>0)break;
      let at = CS + ':' + IP;
      if (runSnap && at !== runFrom) runSkip = false;   // a Step or an Assemble moved it before the Run began
      let irq = irqDue(), was = IP;
      if (!irq) {
        if (!(runSkip && at === runFrom) && bpStop()) return;
        if (at === runFrom) runSkip = false;   // the line the Run started on runs now
      }
      if (runSnap) {
        runSnap = false;
        keysAfterStep = 0;   // as in doStep
        let s = captureSnap();
        if (s.net) s.net.kind = fold286 ? fold286.kind : 'run';
        stepPast.push(s);
        if (stepPast.length > 500) stepPast.shift();
        stepFuture = [];
      }
      if (irq) takeIrq286(); else execOne();
      if (fold286 && foldDone286(was, irq)) return;
    } while (until && running && !halt && !(waitUntil > 0) && performance.now() < until);
    renderAll();
    if(halt){let say=fold286&&fold286.haltSay;stopRun();sLog(`HALT. ${ic} instr.`+(say&&say[0]?' '+say[0]:''),say?say[1]:0)}
  }, delay);
}
function stopRun() {
  running=false;if(tmr){clearInterval(tmr);tmr=null}
  fold286=null;   // a Step over or Step out ends with it (Pause, HLT, a breakpoint)
  document.getElementById('runBtn').textContent='Run';
  document.getElementById('runBtn').className='b bg';
  if(!halt) setSt('READY');
  if (typeof updBackFwd === 'function') updBackFwd();   // a Pause leaves steps to undo
}
// Assemble stops a Run, as Reset does, and a new program silences the piezo.
// A failed Assemble keeps the old program,
// paused, with its wait and its sound. (On a Markdown tab, which has nothing to
// assemble, app/editor/mdview.js answers before this. With no file open,
// app/editor/analysis.js answers before both: Assemble and Reset leave the
// program as it is, running or not.)
const doAssembleSim = doAssemble;
doAssemble = function() {
  if (running) stopRun();
  let r = doAssembleSim.apply(this, arguments);
  if (r === true) {
    waitUntil = 0;
    window.piezoHushed = 0;
    if (typeof stopPiezo === 'function') stopPiezo();
    bpHits.clear();   // a new start: a breakpoint on it stops the first Run
  }
  return r;
};
// A sound (PZO or TONE) that the board lock (app/serial/core.js) or a failed
// Reset cut comes back, at its pitch, when the program goes on. The wait it was
// sounding through (WT1MS, WTNMS, TONE) goes on as after a Pause. hushPiezo()
// keeps only a sound that was playing: a program's own NOTOFF or TONE 0 stays
// silent. Back, Fwd, Import and a new program forget it.
function hushPiezo() {   // a second cut (two locks, no Run between) keeps the first one
  if (typeof piezoOsc !== 'undefined' && piezoOsc) window.piezoHushed = piezoOsc.frequency.value || 1000;
  if (typeof stopPiezo === 'function') stopPiezo();
}
function piezoBack() {
  let f = window.piezoHushed;
  window.piezoHushed = 0;
  if (f && typeof piezoOsc !== 'undefined' && !piezoOsc && typeof startPiezo === 'function') startPiezo(f);
}
// Reset's first half: no Run, sound, key or timer goes on.
function resetStop() {
  stopRun(); hushPiezo();   // a successful Assemble ends a wait (the wrapper above); a failed one keeps it, as a Pause
  keyQueueClear();
  if (typeof renderKeyQueue === 'function') renderKeyQueue();   // Assemble may fail and skip renderAll
  timerFresh286();
}
function doReset() {
  resetStop();
  doAssemble();
}
// Reset with no file open (app/editor/analysis.js): there is no text to
// assemble, so the program in memory starts again as it was loaded, as Reset
// with its file open starts it. The last Assemble's bytes, or the last
// Import's, come back into a cleared memory, and the registers, ports, cards
// and history start as after that load (core/assembler/parser.js, importBytes
// in app/main/editor.js). The editor and its breakpoints stay as they are.
// False on a page where no
// program was loaded: nothing is reset then.
function resetLoaded() {
  let imp = typeof importedProgram === 'function' ? importedProgram() : null;
  if (!imp && !asmOutput.length) return false;
  resetStop();
  waitUntil = 0;
  window.piezoHushed = 0;
  if (typeof stopPiezo === 'function') stopPiezo();
  bpHits.clear();   // a new start: a breakpoint on it stops the first Run
  mem.fill(0); ioPorts.fill(0); ioLog = []; patDisplay = ''; execTrace = [];
  if (imp) for (let [a, b] of imp.bytes) wb(pa(0x80, a), b);
  else for (let item of asmOutput) {
    if (item.type === 'data' && item.words) {
      for (let j = 0; j < item.words.length; j++) ww(pa(0x80, item.addr + j * 2), item.words[j]);
    } else if (item.bytes) {
      for (let j = 0; j < item.bytes.length; j++) wb(pa(0x80, item.addr + j), item.bytes[j]);
    }
  }
  let ip = imp ? imp.start : progOrg;
  resetCpu286(ip);
  if (imp) imp.gen = runGen286;   // still the imported program (importedNow)
  else if (typeof warnRebuild286 === 'function') { warnRebuild286(); warnGen286 = runGen286; }
  curInstr = '(none)'; curDesc = '(none)'; lastDiff = '(none)';
  stepPast = []; stepFuture = [];
  sLog('Reset: no file is open, so the program in memory starts again at ' + hex16(ip) + ', as it was loaded.', 0);
  setSt('READY');
  renderAll();
  return true;
}

// UI interactions
// A potentiometer slider, where the page has one, drives the ADC value read
// by Port-2 when UMODEREG=0. The page has none now: ports.js reads potValue,
// objectNear and opticalBlocked at their reset values.
function potChanged() {
  let el = document.getElementById('potSlider');
  if (el) potValue = +el.value;
}
