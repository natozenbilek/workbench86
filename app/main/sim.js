// ============================================================
// workbench86 Main Sim: Step, run, reset, speed, UI interactions
// ============================================================

function doStep() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!pLen) { sLog('No program assembled.', 1); return; }
  if (halt) return;
  piezoBack();
  let prevState = {AX,BX,CX,DX,SI,DI,SP,BP,CS,DS,SS,ES,IP,FLAGS};
  // Snapshot first, execute second: captureSnap() hands the memory undo journal
  // to the new snapshot, so every byte execOne() writes is recorded there and
  // can be rolled back exactly. Dropping the oldest snapshot when the history is
  // full only shortens how far back we can go; each snapshot carries the journal
  // for its own step, so the remaining chain stays complete.
  stepPast.push(captureSnap());
  if (stepPast.length > 500) stepPast.shift();
  stepFuture = [];
  if (!running) waitUntil = 0;   // a Step runs at once after a Pause in a WT1MS, WTNMS or TONE wait; its own wait holds the next Run
  execOne();
  let diffs = [];
  if(AX!==prevState.AX) diffs.push(`AX:${hex16(prevState.AX)}→${hex16(AX)}`);
  if(BX!==prevState.BX) diffs.push(`BX:${hex16(prevState.BX)}→${hex16(BX)}`);
  if(CX!==prevState.CX) diffs.push(`CX:${hex16(prevState.CX)}→${hex16(CX)}`);
  if(DX!==prevState.DX) diffs.push(`DX:${hex16(prevState.DX)}→${hex16(DX)}`);
  if(SP!==prevState.SP) diffs.push(`SP:${hex16(prevState.SP)}→${hex16(SP)}`);
  if(IP!==prevState.IP) diffs.push(`IP:${hex16(prevState.IP)}→${hex16(IP)}`);
  if(FLAGS!==prevState.FLAGS) diffs.push(`FL:${hex16(prevState.FLAGS)}→${hex16(FLAGS)}`);
  lastDiff = diffs.length ? diffs.join(' | ') : 'No change';
  execTrace.push({ip: prevState.IP, op: curInstr, diff: diffs.length ? diffs.join(', ') : ''});
  if (execTrace.length > TRACE_MAX) execTrace.shift();
  renderAll();
  if (halt) { stopRun(); sLog(`HALT. ${ic} instr.`, 0); }   // as a Run says it (before: "1 instructions executed.")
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
  stepFuture.push(captureSnap());
  restoreSnap(stepPast.pop());
  renderAll();
}
function doStepForward() {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if (!stepFuture.length) return;
  stopRun();
  waitUntil = 0;
  window.piezoHushed = 0;
  stepPast.push(captureSnap());
  if (stepPast.length > 500) stepPast.shift();
  restoreSnap(stepFuture.pop());
  renderAll();
}

let spd = 20;
function updSpd() { spd = +document.getElementById('spd').value; if(running){stopRun();startRun(true)} }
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
// to where it started. Before, after a Back, the Run's writes went to the
// journal of the snapshot Fwd would have used, and Back left them in memory. A
// Run that executes nothing (a Pause before its first instruction) records
// nothing. A change of speed (resume) goes on with the same Run.
// Run goes on from a breakpoint: a Run that starts where a breakpoint stopped a
// Run (the same CS:IP after the same number of instructions of the same
// Assemble or Import, so also after Back or Fwd to it) does not check that
// instruction again. Before, it stopped there again at once. That holds through
// a change of speed before it runs (a WTNMS wait can last seconds), but not once
// a Step or an Assemble has moved IP. A breakpoint not yet hit (a Pause with the
// line on it, during a wait) stops the Run at once, as before.
// Taking an interrupt and the handler's first instruction are one step of
// execOne(), for Step and Run alike: a breakpoint on that first line does not
// stop a Run that enters it by an interrupt (docs/KNOWN_ISSUES.md).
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
function startRun(resume) {
  if (typeof simLocked === 'function' && simLocked()) { simLockedNotice(); return; }
  if(!pLen){sLog('No program.',1);return} if(halt)return;
  piezoBack();
  if (!resume) { runSnap = true; runFrom = CS + ':' + IP; runSkip = bpHits.has(runFrom + '@' + ic + '#' + runGen286); }
  running=true;
  if (typeof updBackFwd === 'function') updBackFwd();   // off while it runs, also after a change of speed
  document.getElementById('runBtn').textContent='Pause';
  document.getElementById('runBtn').className='b bg bg-on';   // filled while running (styles/base.css)
  setSt('RUNNING');
  let hint = spd < 9999 ? slowSpeedHint() : '';
  let log = document.getElementById('log');
  if (hint) sLog(hint, 0);
  else if (log && log.textContent.startsWith('Tip: use Max speed')) sLog('', 0);   // switched to Max
  let batch = spd >= 9999 ? 500 : 1;
  let delay = spd >= 9999 ? 1 : Math.max(1, Math.floor(1000/spd));
  tmr = setInterval(()=>{
    if(waitUntil>0&&performance.now()<waitUntil)return;
    waitUntil=0;
    for(let i=0;i<batch&&!halt&&running;i++){
      if(waitUntil>0)break;
      let at = CS + ':' + IP;
      if (runSnap && at !== runFrom) runSkip = false;   // a Step or an Assemble moved it before the Run began
      if (!irqDue()) {
        if (!(runSkip && at === runFrom) && bpStop()) return;
        if (at === runFrom) runSkip = false;   // the line the Run started on runs now
      }
      if (runSnap) {
        runSnap = false;
        stepPast.push(captureSnap());
        if (stepPast.length > 500) stepPast.shift();
        stepFuture = [];
      }
      execOne();
    }
    renderAll();
    if(halt){stopRun();sLog(`HALT. ${ic} instr.`,0)}
  }, delay);
}
function stopRun() {
  running=false;if(tmr){clearInterval(tmr);tmr=null}
  document.getElementById('runBtn').textContent='Run';
  document.getElementById('runBtn').className='b bg';
  if(!halt) setSt('READY');
  if (typeof updBackFwd === 'function') updBackFwd();   // a Pause leaves steps to undo
}
// Assemble stops a Run, as Reset does, and a new program silences the piezo.
// Before, the Run went on with the new program, after the old one's wait, under
// a READY status and a Pause button. A failed Assemble keeps the old program,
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
// Reset cut comes back, at its pitch, when the program goes on; before, it
// stayed silent until the program turned it off and on again. The wait it was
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
function doReset() {
  stopRun(); hushPiezo();   // a successful Assemble ends a wait (the wrapper above); a failed one keeps it, as a Pause
  keyQueue = [];
  if (typeof renderKeyQueue === 'function') renderKeyQueue();   // Assemble may fail and skip renderAll
  timerValue = 0; timerReload = 0; timerCount = 0; timerEnabled = 0;
  irqPending = 0;
  doAssemble();
}

// === UI INTERACTIONS ===
// The potentiometer slider (if present in a future UI) drives the ADC value
// read by Port-2 when UMODEREG=0. The peripheral SVG panel that used to host
// this slider was removed in build 15; the simulation still consults potValue,
// objectNear and opticalBlocked through ports.js, so the state lives on at
// its reset values until a future UI re-introduces controls.
function potChanged() {
  let el = document.getElementById('potSlider');
  if (el) potValue = +el.value;
}
