// Regions: lines a Step runs as one step (;@step ... ;@end)
// A region is the lines from one whose comment is ;@step to one whose comment
// is ;@end, both in (core/assembler/parser.js reads the marks, and refuses one
// region begun inside another). The marks are comments, so Merlin assembles
// the file as before, and a routine given to the lab ready made, such as PLAY
// in PA24, can be marked once for everyone.
//
// When the program has come to a region, Step (and Step over) runs it to its
// end as one step of the history: until the program leaves its lines at the
// depth of CALLs it came in at, or returns from it. A CALL or an interrupt
// inside runs whole, as in a loop (app/main/sim.js, foldDone286). "Come to"
// means that no instruction of the region has run since the program got
// there: so the program can start in one (PA20), and a Step over that
// returns to the first line of one stops there, and the next Step runs it. A
// Step after a Run stopped at a breakpoint in a region goes on one
// instruction at a time, and so does every Step after it, until the program
// leaves the region: so a breakpoint is how to look inside one.
//
// ;@step changes AX DS:1000H says what the region may change. After a Step
// that ran it to its end, the status bar compares that with what the step
// changed (netEffect286, app/panels/neteffect.js): registers, FLAGS and
// memory, not IP, not the bytes pushes left below SP, not ports. One that
// returns out of the region takes the return address off the stack, so SP
// is not compared then, nor CS and FLAGS after an IRET, which takes them off
// the stack too. A routine that changes what its caller keeps in a register
// is a known mistake (PA20 saves them with PUSHA and POPA): the list catches
// it.
//
// The idea of regions the programmer marks is Cyrus Omar's (University of
// Michigan), from his reply of 14 December 2026 on stepping in workbench86.
let regionsFor286 = null, regions286 = [], regionsBy286 = new Map();
// The region the program is going through: { r, depth }, from the first of
// its instructions that ran to when the program leaves it. Each step of the
// history keeps it, so Back and Fwd bring it back.
let regionPass286 = null;
let regionExecAt286 = -1, regionExecDepth286 = 0;

// The regions of the assembled program: { region: true, from and to (the
// lines of ;@step and ;@end), changes (null, or what ;@step lists), addrs
// (its instructions), first and last (those on its first and last line) }.
function regionsFind286() {
  if (regionsFor286 === asmLines) return regions286;
  regionsFor286 = asmLines; regions286 = []; regionsBy286 = new Map();
  let list = typeof asmRegions !== 'undefined' && asmRegions && asmRegions.lines === asmLines ? asmRegions.list || [] : [];
  for (let m of list) {
    let r = { region: true, from: m.first, to: m.last, changes: m.changes, addrs: new Set(), first: -1, last: -1, head: -1, jumps: new Set() }, lo = Infinity, hi = -1;
    for (let al of asmLines) {
      if (al.ln < m.first || al.ln > m.last) continue;
      r.addrs.add(al.addr); regionsBy286.set(al.addr, r);
      if (al.ln < lo) { lo = al.ln; r.first = r.head = al.addr; }
      if (al.ln > hi) { hi = al.ln; r.last = al.addr; }
    }
    if (r.addrs.size) regions286.push(r);
  }
  return regions286;
}
function regionAt286(ip) { regionsFind286(); return regionsBy286.get(ip) || null; }

// The region Step and Step over run whole now, or null: the one IP is in, if
// the program has come to it, no interrupt is about to be taken (Step takes
// that first), and no breakpoint is on IP's line (a breakpoint is where one
// looks inside: Step goes on one instruction at a time from there).
function regionAhead286() {
  let r = regionAt286(IP);
  if (!r || (regionPass286 && regionPass286.r === r)) return null;
  if (typeof irqDue === 'function' && irqDue()) return null;
  if (typeof bpHits !== 'undefined' && typeof runGen286 !== 'undefined' && bpHits.has(CS + ':' + IP + '@' + ic + '#' + runGen286)) return null;
  let bps = typeof bpProgram === 'function' ? bpProgram() : typeof breakpoints !== 'undefined' ? breakpoints : null;
  if (bps && bps.size) for (let al of asmLines) if (al.addr === IP && bps.has(al.ln)) return null;
  return r;
}

// True while an interrupt taken during a region's step is being handled: what
// its handler writes is not the region's (regionSay286).
function regionInIrq286() {
  let f = typeof fold286 !== 'undefined' ? fold286 : null;
  if (!f || f.kind !== 'region') return false;
  for (let d = f.depth, n = callsDepth286(); d < n; d++) { let fr = callsAt286(d); if (fr && fr.kind === 'irq') return true; }
  return false;
}

// After an instruction that ran at address at, at depth depth: the pass
// begins with the first instruction of a region, and ends when the program is
// out of its lines at that depth, or returned from it.
function regionAfter286(at, depth) {
  let p = regionPass286;
  if (!p) { let r = regionsBy286.get(at); if (r) p = { r, depth }; }
  if (p) { let d = callsDepth286(); if (d < p.depth || (d === p.depth && !p.r.addrs.has(IP))) p = null; }
  regionPass286 = p;
}

(function hookRegions286() {
  if (typeof execOne !== 'function') return;
  const exec = execOne, irq = checkInterrupts, cap = captureSnap, rest = restoreSnap, reset = resetCpu286, jr = jrnl;
  // Each byte written during a region's step, by the handler of an interrupt
  // taken in it or by the rest (fold286, app/main/sim.js).
  // A byte written to a place the ;@step line lists, by the segment register as
  // it is when the byte is written (a region may load ES, use it and put it
  // back), is listed.
  jrnl = function (a) {
    let f = typeof fold286 !== 'undefined' ? fold286 : null;
    if (f && f.kind === 'region') {
      if (!f.irqLins) { f.irqLins = new Set(); f.ownLins = new Set(); f.listedLins = new Set(); }
      let lin = a & 0xFFFFF, c = f.loop.changes, segs = { DS, ES, SS, CS };
      (regionInIrq286() ? f.irqLins : f.ownLins).add(lin);
      if (c && c.mem.some(m => lin >= pa(segs[m.seg], m.lo) && lin <= pa(segs[m.seg], m.hi))) f.listedLins.add(lin);
    }
    return jr.apply(this, arguments);
  };
  // execOne() takes an interrupt due first (core/cpu/exec.js): the
  // instruction it runs is the one IP is at after that.
  checkInterrupts = function () {
    let r = irq.apply(this, arguments);
    regionExecAt286 = IP; regionExecDepth286 = callsDepth286();
    return r;
  };
  execOne = function () {
    if (!regionsFind286().length) return exec.apply(this, arguments);
    let at = IP, depth = callsDepth286();
    regionExecAt286 = -1;
    let r = exec.apply(this, arguments);
    if (regionExecAt286 >= 0) { at = regionExecAt286; depth = regionExecDepth286; }
    regionAfter286(at, depth);
    return r;
  };
  captureSnap = function () {
    let s = cap.apply(this, arguments);
    s.region = regionPass286;
    return s;
  };
  restoreSnap = function (s) {
    let r = rest.apply(this, arguments);
    regionPass286 = s.region || null;
    return r;
  };
  resetCpu286 = function () {
    regionPass286 = null;
    return reset.apply(this, arguments);
  };
})();

// After a Step ran region l to its end: what its ;@step line lists against
// what the step changed. ret: how it left, if by returning (callsEnd286,
// app/main/calls.js). Returns [message, error].
function regionSay286(l, ret) {
  let c = l.changes, top = stepPast[stepPast.length - 1];
  if (!c || !top || typeof netEffect286 !== 'function') return ['', 0];
  let e = netEffect286(top), iret = !!(ret && ret.op === 0xCF), skip = new Set(['IP']), extra = [];
  if (ret) skip.add('SP');
  if (iret) skip.add('CS');
  for (let r of e.regs) {
    if (skip.has(r.name)) continue;
    let d = (r.was ^ r.now) & ~(c.regs[r.name] || 0) & 0xFFFF;
    if (!d) continue;
    // AH where AL is listed: the half that is not.
    let half = /^[ABCD]X$/.test(r.name) && c.regs[r.name] && !((d & 0xFF00) && (d & 0xFF)) ? (d & 0xFF00 ? 'H' : 'L') : '';
    extra.push(half ? r.name.charAt(0) + half : r.name);
  }
  if (e.flags.length && !c.flags && !iret) extra.push('FLAGS (' + e.flags.map(f => f.name).join(', ') + ')');
  // A place listed is read with the segment register as it was when the byte
  // was written (the jrnl hook above), and as it is now.
  let f = typeof fold286 !== 'undefined' && fold286 && fold286.kind === 'region' ? fold286 : null;
  let segs = { DS, ES, SS, CS }, listed = lin => (f && f.listedLins && f.listedLins.has(lin)) || c.mem.some(m => lin >= pa(segs[m.seg], m.lo) && lin <= pa(segs[m.seg], m.hi));
  let byIrq = a => f && f.irqLins && f.irqLins.has(a) && !f.ownLins.has(a);   // an interrupt handler's, not the region's
  let runs = [];
  for (let m of e.mem) {
    if (m.stack) continue;   // SP says it
    for (let a = m.start; a <= m.end; a++) {
      if (listed(a) || byIrq(a)) continue;
      let r = runs[runs.length - 1];
      if (r && r.end === a - 1) r.end = a; else runs.push({ start: a, end: a, stack: false });
    }
  }
  let places = runs.map(r => netRange286(r).text), more = places.length - NET_MEM_SHOWN;
  if (more > 0) places = places.slice(0, NET_MEM_SHOWN).concat([more.toLocaleString('en-US') + (more === 1 ? ' more place' : ' more places')]);
  extra = extra.concat(places);
  let what = foldLoop286(l);
  what = what.charAt(0).toUpperCase() + what.slice(1);
  if (!extra.length) return [what + ' changed only what its ;@step line lists.', 0];
  let list = extra.length === 1 ? extra[0] : extra.slice(0, -1).join(', ') + ' and ' + extra[extra.length - 1];
  return [what + ' changed ' + list + ' too, which its ;@step line does not list.', 1];
}
