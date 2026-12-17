// Net effect: all that a step of the history changed
// Current instruction shows what the last step of the history changed, from
// the state before it to the state now: every register, each flag on its own,
// the memory it wrote, the ports it wrote and read, and, for a step of more
// than one instruction (a Run), how many instructions and interrupts it took.
// Showing a step of many instructions by its net effect is Cyrus Omar's idea
// (University of Michigan; the Hazel project), from his reply of 14 December
// 2026 on stepping in workbench86.
//
// Where it comes from: the top of the history (stepPast) is the state before
// the last step, and its journal (captureSnap, core/cpu/core.js) holds every
// byte written since, with the byte that was there. What a snapshot does not
// hold is kept here, in the record each snapshot gets (s.net): the ports
// written and read, with a count and the last value (the I/O log keeps only
// its last 200 lines), the interrupts taken, and the lowest SP, so the bytes
// a push left below SP and a pop took back are told apart. Back and Fwd carry
// the record with the step (app/main/sim.js), so the card says the same after
// Fwd as after the step itself.

const NET_REGS = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'SP', 'CS', 'DS', 'SS', 'ES', 'IP'];
const NET_FLAGS = [[OF, 'OF'], [DF, 'DF'], [IF_, 'IF'], [TF, 'TF'], [SF, 'SF'], [ZF, 'ZF'], [AF, 'AF'], [PF, 'PF'], [CF, 'CF']];
const NET_KINDS = { run: 'Run', over: 'Step over', out: 'Step out', iter: 'Next iteration', loopend: "To the loop's end", region: 'Region' };
// The same in the tooltips of Back and Fwd: "the last is a Step over of 245 instructions".
const NET_SAY = { run: 'a Run', over: 'a Step over', out: 'a Step out', iter: 'an iteration', loopend: "a run to the loop's end", region: 'a region' };
const NET_MEM_SHOWN = 4;   // memory places named on the card; the rest are counted

let netNow286 = null;      // the record of the snapshot taken last: what runs now goes there
// low: the fewest CALLs and interrupts open during the step (app/main/calls.js),
// for Back out (app/main/sim.js).
function netRecord286() {
  let low = typeof callsDepth286 === 'function' ? callsDepth286() : 0;
  return { outs: new Map(), ins: new Map(), irqs: 0, ss: SS, spLow: SP, kind: 'step', low };
}

(function hookNet286() {
  if (typeof captureSnap !== 'function') return;
  const captureSnapNet = captureSnap;
  captureSnap = function () {
    let s = captureSnapNet.apply(this, arguments);
    s.net = netNow286 = netRecord286();
    return s;
  };
  const pushWNet = pushW;
  pushW = function () {
    let r = pushWNet.apply(this, arguments);
    let n = netNow286;
    if (n && SS === n.ss && SP < n.spLow) n.spLow = SP;
    return r;
  };
  let tally = (map, port, val) => {
    let t = map.get(port);
    if (t) { t.n++; t.last = val; } else map.set(port, { n: 1, last: val });
  };
  const ioWriteNet = ioWrite;
  ioWrite = function (port, val) {
    let r = ioWriteNet.apply(this, arguments);
    if (netNow286) tally(netNow286.outs, port & 0xFF, val & 0xFF);
    return r;
  };
  const ioReadNet = ioRead;
  ioRead = function (port) {
    let v = ioReadNet.apply(this, arguments);
    if (netNow286) tally(netNow286.ins, port & 0xFF, v & 0xFF);
    return v;
  };
  // An interrupt taken pushes FLAGS, CS and IP: SP shows it (as in core/cpu/timing.js).
  // execOne() calls it before each instruction: the one it runs is at CS:IP after it.
  let next = null;
  const checkInterruptsNet = checkInterrupts;
  checkInterrupts = function () {
    let sp = SP, ss = SS;
    let r = checkInterruptsNet.apply(this, arguments);
    if (netNow286 && (SP !== sp || SS !== ss)) netNow286.irqs++;
    next = netNow286 && typeof callsOp286 === 'function' ? { o: callsOp286(CS, IP), sp: SP, ss: SS } : null;
    return r;
  };
  // Room a procedure makes for its locals with SUB SP and a number (or ADD SP
  // with a negative one) is below SP once it returns, like what a PUSH left.
  // A MOV SP is not: a program that moves SP down and back has written data
  // of its own there. The instruction is read before it runs, past its
  // prefixes; an ADD SP that wraps past FFFF to 0000 moved SP up, not down.
  const execOneNet = execOne;
  execOne = function () {
    next = null;
    let r = execOneNet.apply(this, arguments), n = netNow286, b = next;
    if (n && b && SS === b.ss && SS === n.ss && SP < b.sp && ((b.sp - SP) & 0xFFFF) <= 0x7FFF && SP < n.spLow) {
      let { op, next: m } = b.o;
      if ((op === 0x81 || op === 0x83) && (m === 0xEC || m === 0xC4)) n.spLow = SP;
    }
    if (n && typeof callsDepth286 === 'function') { let d = callsDepth286(); if (d < n.low) n.low = d; }
    return r;
  };
})();

// What changed from the state s was captured in to the state now:
// { regs: [{name, was, now}], flags: [{name, was, now}],
//   mem: [{start, end, was: [bytes], now: [bytes], stack}], below: bytes,
//   outs: [{port, n, last}], ins: [{port, n, last}], instrs, irqs, kind }.
// A byte written and put back to what it was is no change. The bytes from the
// lowest SP of the step up to SP now are what pushes left and pops took back:
// each written there counted apart (below), also one that got the value it
// had (PUSH AX of 0001 writes a 00 over a 00), not listed. The bytes from SP now up to SP before are
// on the stack (stack: true): each written there counts, also one that got the
// value it had, so a word pushed is one place.
function netEffect286(s) {
  let n = s.net || { outs: new Map(), ins: new Map(), irqs: 0, ss: s.SS, spLow: s.SP, kind: 'step' };
  let cur = { AX, BX, CX, DX, SI, DI, BP, SP, CS, DS, SS, ES, IP };
  let regs = NET_REGS.filter(r => s[r] !== cur[r]).map(r => ({ name: r, was: s[r], now: cur[r] }));
  let flags = NET_FLAGS.filter(([b]) => ((s.FLAGS ^ FLAGS) >> b) & 1)
    .map(([b, name]) => ({ name, was: (s.FLAGS >> b) & 1, now: (FLAGS >> b) & 1 }));
  let sameSS = SS === s.SS && SS === n.ss;
  let belowLo = pa(SS, n.spLow), belowHi = pa(SS, SP);
  let stackLo = pa(SS, SP), stackHi = sameSS && SP < s.SP ? pa(SS, s.SP) : stackLo;
  let lins = [], inBelow = lin => sameSS && n.spLow < SP && lin >= belowLo && lin < belowHi;
  if (s.jrnl) s.jrnl.forEach((prev, lin) => { if (prev !== mem[lin] || lin >= stackLo && lin < stackHi || inBelow(lin)) lins.push(lin); });
  lins.sort((a, b) => a - b);
  let below = 0, ranges = [];
  for (let lin of lins) {
    if (inBelow(lin)) { below++; continue; }
    let stack = lin >= stackLo && lin < stackHi, r = ranges[ranges.length - 1];
    if (r && lin === r.end + 1 && r.stack === stack) r.end = lin;
    else ranges.push({ start: lin, end: lin, stack });
  }
  for (let r of ranges) {
    r.was = []; r.now = [];
    for (let a = r.start; a <= r.end; a++) { r.was.push(s.jrnl.get(a)); r.now.push(mem[a]); }
  }
  let ports = map => Array.from(map, ([port, t]) => ({ port, n: t.n, last: t.last })).sort((a, b) => a.port - b.port);
  return { regs, flags, mem: ranges, below, outs: ports(n.outs), ins: ports(n.ins), instrs: ic - s.ic, irqs: n.irqs, kind: n.kind };
}

// A place in memory by the segment register it lies in: SS for the stack,
// else DS first, as a program's data is there, else as a linear address.
function netPlace286(lin, stack, only) {
  for (let [name, seg] of only ? [[only, only === 'ES' ? ES : SS]] : stack ? [['SS', SS]] : [['DS', DS], ['ES', ES], ['SS', SS], ['CS', CS]]) {
    let off = lin - seg * 16;
    if (off >= 0 && off <= 0xFFFF) return { seg: name, off, text: name + ':' + hex16(off) };
  }
  return { seg: null, off: lin, text: (lin >>> 0).toString(16).toUpperCase().padStart(5, '0') };
}
// A range by its first and last byte: DS:0300-0363.
function netRange286(r, only) {
  let p = netPlace286(r.start, r.stack, only), text = p.text;
  if (r.end > r.start) { let q = netPlace286(r.end, r.stack, only); text += '\u2013' + (q.seg === p.seg && p.seg ? hex16(q.off) : q.text); }
  return { seg: p.seg, text };
}
function netCount286(n, one, many) { return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many); }

// The card's text, a line for each kind of change.
function netText286(e) {
  let lines = [];
  if (e.instrs !== 1 || e.irqs || (e.kind !== 'run' && NET_KINDS[e.kind])) {   // a Step over or a Next iteration of one instruction says so too
    let what = netCount286(e.instrs, 'instruction', 'instructions') + (e.irqs ? ', ' + netCount286(e.irqs, 'interrupt', 'interrupts') : '');
    lines.push((NET_KINDS[e.kind] ? NET_KINDS[e.kind] + ': ' : '') + what);
  }
  let regs = e.regs.map(r => r.name + ':' + hex16(r.was) + '\u2192' + hex16(r.now))
    .concat(e.flags.map(f => f.name + ':' + f.was + '\u2192' + f.now));
  if (regs.length) lines.push(regs.join(' | '));
  for (let r of e.mem.slice(0, NET_MEM_SHOWN)) {
    let size = r.end - r.start + 1, p = netRange286(r), place = p.text;
    // Where ES is not DS, a place both reach has two names: a string
    // instruction writes at ES:DI, a MOV at DS.
    if (p.seg === 'DS' && ES !== DS) { let e = netRange286(r, 'ES'); if (e.seg) place += ' (' + e.text + ')'; }
    if (r.stack) place += ' (stack)';
    let val;
    if (size === 1) val = hex8(r.was[0]) + '\u2192' + hex8(r.now[0]);
    else if (size === 2) val = hex16(r.was[1] << 8 | r.was[0]) + '\u2192' + hex16(r.now[1] << 8 | r.now[0]);
    else if (r.stack && size % 2 === 0 && size <= 8) {   // the words pushed, from SP up: an interrupt's IP, CS and FLAGS
      let w = [];
      for (let k = 0; k < size; k += 2) w.push(hex16(r.now[k + 1] << 8 | r.now[k]));
      val = w.join(' ');
    }
    else val = netCount286(size, 'byte', 'bytes') + (r.now.every(b => b === r.now[0]) ? ', all ' + hex8(r.now[0]) + 'H' : '');
    lines.push(place + ': ' + val);
  }
  if (e.mem.length > NET_MEM_SHOWN) {
    let rest = e.mem.slice(NET_MEM_SHOWN), bytes = rest.reduce((t, r) => t + r.end - r.start + 1, 0);
    lines.push('and ' + netCount286(rest.length, 'more place', 'more places') + ' (' + netCount286(bytes, 'byte', 'bytes') + ')');
  }
  if (e.below) lines.push('Below SP: ' + netCount286(e.below, 'byte', 'bytes') + ' pushed and popped again');
  let ports = (dir, list) => list.map(t => dir + ' ' + hex8(t.port) + 'H: ' + (t.n === 1 ? hex8(t.last) + 'H' : netCount286(t.n, 'time', 'times') + ', last ' + hex8(t.last) + 'H')).join(' | ');
  if (e.outs.length) lines.push(ports('OUT', e.outs));
  if (e.ins.length) lines.push(ports('IN', e.ins));
  if (!lines.length) lines.push('No change');
  return lines.join('\n');
}

// What the card shows: the last step of the history, or (none) with none.
// During a Run it is read again at most four times a second: the journal of
// a long Run can hold thousands of bytes.
let netCard286 = { at: 0, text: '(none)', top: null };
// A step of the history in words, for the Back and Fwd buttons
// (app/render/core.js): n is how many instructions it holds.
function netStepSay286(s, n) {
  let kind = s.net && NET_SAY[s.net.kind];
  if (!kind) return n ? 'a Step' : 'an interrupt taken';
  return kind + ' of ' + n.toLocaleString('en-US') + (n === 1 ? ' instruction' : ' instructions');
}
function netCardText286() {
  let top = typeof stepPast !== 'undefined' && stepPast.length ? stepPast[stepPast.length - 1] : null;
  if (!top) { netCard286 = { at: 0, text: '(none)', top: null }; return '(none)'; }
  let now = Date.now();
  if (running && netCard286.top === top && now - netCard286.at < 250) return netCard286.text;
  netCard286 = { at: now, text: netText286(netEffect286(top)), top };
  return netCard286.text;
}
