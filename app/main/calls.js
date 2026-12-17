// Calls: the CALLs and interrupts not yet returned from

// Step over and Step out (app/main/sim.js) run until a CALL or an interrupt
// returns. Which ones are open is kept here, a frame for each, as the program
// runs: by Step, Run, Step over and Step out alike, and Back and Fwd bring the
// frames of their step back with it. A frame is the place of its return
// address on the stack, SS:SP right after the CALL, the INT or the interrupt
// pushed it. It closes when SP goes above that place: by its RET or IRET, or by
// a POP, an ADD SP or a MOV SP that takes the address off; and when SS
// changes. Above and below count round the 64 KB of the stack segment (SP 0000
// pushes to FFFE), up to half of it. So a RET that finds more bytes on the
// stack than its CALL left (a PUSH without its POP) closes nothing, or, as a
// RET n or an IRET that takes off more, closes it from the wrong place, and
// Step over can say so (SP before the return is kept for it). Only near
// CALLs, RETs and the INT n form exist in this CPU (core/cpu/exec.js), so CS
// changes only by an INT, an interrupt or an IRET. The idea of steps that
// follow the program's structure is Cyrus Omar's (app/panels/neteffect.js).
let calls286 = [];
// At most this many: a CALL used as a jump (CALL L in a loop, with no RET)
// opens one each time round, and every step of the history keeps a copy.
// The outermost go first, and are counted (callsDropped286), so that how deep
// the program is stays right for Step over and Step out.
const CALLS_MAX = 1000;
let callsDropped286 = 0;
function callsDepth286() { return callsDropped286 + calls286.length; }
// The frame at a depth (0 the outermost), or undefined if it was dropped.
function callsAt286(d) { return calls286[d - callsDropped286]; }
// Whether stack offset a is above b: by 1 to 32 KB, round the segment.
function callsAbove286(a, b) { let d = (a - b) & 0xFFFF; return d >= 1 && d <= 0x7FFF; }
// What the last instruction did to the frames, for Step over and Step out:
// null, or { closed: frame, op, at, sp } when it closed one (the outermost if
// more), or { bad: frame, op, at, sp } when a RET or IRET closed none; sp is
// SP before it ran.
let callsEnd286 = null;

// The opcode at CS:IP after its prefixes, and the byte after it.
function callsOp286(cs, ip) {
  let n = 0, op;
  while (n < 15 && isPrefix286(op = peek286(pa(cs, (ip + n) & 0xFFFF)))) n++;
  return { op, next: peek286(pa(cs, (ip + n + 1) & 0xFFFF)) };
}
// A CALL near (E8, FF /2) or an INT the program handles; INT 28H, the
// monitor's calls (PATCALLS.USER), runs whole in one instruction.
function callsIsCall286(o) {
  if (o.op === 0xE8) return true;
  if (o.op === 0xCD) return o.next !== PATCALLS.USER;
  return o.op === 0xFF && ((o.next >> 3) & 7) === 2;
}
function callsIsRet286(op) { return op === 0xC3 || op === 0xC2 || op === 0xCF; }

// Close the frames whose return address is no longer on the stack: the
// outermost one closed, or null.
function callsClose286() {
  let closed = null;
  while (calls286.length) {
    let f = calls286[calls286.length - 1];
    if (f.ss === SS && !callsAbove286(SP, f.sp)) break;
    calls286.pop(); closed = f;
  }
  return closed;
}
// A frame: where its return address is (ss, sp), the instruction that opened
// it (cs, at; for an interrupt the one it came before), where it returns to
// (rcs, ret), the instruction count then (ic) and how it was opened.
function callsOpen286(kind, cs, at, c) {
  let ret = rw(pa(SS, SP)), rcs = kind === 'call' ? cs : rw(pa(SS, (SP + 2) & 0xFFFF));
  if (calls286.length >= CALLS_MAX) { calls286.shift(); callsDropped286++; }
  calls286.push({ kind, ss: SS, sp: SP, cs, at, rcs, ret, ic: c });
}

(function hookCalls286() {
  if (typeof execOne !== 'function') return;
  const exec = execOne, irq = checkInterrupts, cap = captureSnap, rest = restoreSnap, reset = resetCpu286;
  execOne = function() {
    let cs = CS, at = IP, ss = SS, sp = SP, c = ic, n = callsDepth286(), o = callsOp286(cs, at);
    let r = exec.apply(this, arguments);
    callsEnd286 = null;
    if (callsDepth286() !== n || halt) return r;   // an interrupt taken before it (the wrapper below), or it did not run
    let closed = callsClose286();
    if (closed) callsEnd286 = { closed, op: o.op, at, sp };
    else if (callsIsRet286(o.op) && calls286.length) callsEnd286 = { bad: calls286[calls286.length - 1], op: o.op, at, sp };
    let kind = o.op === 0xCD ? 'int' : 'call';
    if (SS === ss && ((sp - SP) & 0xFFFF) === (kind === 'int' ? 6 : 2) && callsIsCall286(o)) callsOpen286(kind, cs, at, c);
    return r;
  };
  checkInterrupts = function() {
    let cs = CS, at = IP, ss = SS, sp = SP;
    let r = irq.apply(this, arguments);
    if (SS === ss && ((sp - SP) & 0xFFFF) === 6) { callsOpen286('irq', cs, at, ic); callsEnd286 = null; }
    return r;
  };
  captureSnap = function() {
    let s = cap.apply(this, arguments);
    s.calls = calls286.slice(); s.callsDropped = callsDropped286;
    return s;
  };
  restoreSnap = function(s) {
    let r = rest.apply(this, arguments);
    calls286 = (s.calls || []).slice(); callsDropped286 = s.callsDropped || 0; callsEnd286 = null;
    return r;
  };
  resetCpu286 = function() {
    calls286 = []; callsDropped286 = 0; callsEnd286 = null;
    return reset.apply(this, arguments);
  };
})();
