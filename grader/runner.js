// workbench86 grader: one run of one program, inside the engine's scope.
//
// Loaded after core/. grader/grade.js loads tests/stubs.js, core/ and this file
// into a fresh scope for every run; tests/run.sh loads them once for the tests. It does not
// change the engine. It reads what core/ leaves in its globals, writes the
// inputs straight into memory and into the state the page's devices use
// (keyQueue, objectNear, potValue, irqPending, ioPorts), and wraps five hooks
// to listen to them, as core/cpu/core.js, core/cpu/timing.js and
// core/cpu/warnings.js already wrap wb, ww, execOne and checkInterrupts:
//   sLog            the assembler's messages (the errors when it fails),
//   setSt           ERROR, when the program stops on a fault,
//   ioWrite         the OUT writes a test compares (ioLog keeps only the last 200), with their time,
//   ioRead          a read of 8CH, which clears the engine's pending requests,
//   checkInterrupts which interrupt the processor took, for the 8259 below, and
//                   no interrupt in the instruction after STI, as on the 80286.
// grader/check.js decides what to run and compares the results.
//
// Time, in a run with a timeline of events: the time the board would take, as
// the page's Time shows it (core/cpu/timing.js): the 80286 clocks at the test's
// clock, plus the waits of WT1MS and WTNMS, plus the time a HLT waits for the
// next event. The MUART timer is not on this clock: it counts instructions.
//
// The 8259, in such a run, as the board has it and the page does not. Its
// requests are kept here, not in the engine's irqPending, which an end of
// interrupt clears all at once: before each instruction irqPending gets the one
// request the 8259 passes on, or none. An interrupt the processor took stays
// in service until the program sends an end of interrupt (OUT 40H with 20H, or
// 60H plus the level), and while it is in service a request at that level or a
// lower one waits; a request whose vector is empty is skipped and kept, as
// the page does. A mask the program writes to 42H holds the requests it
// masks; the initialization words (ICW1 to 40H, then ICW2 to ICW4 to 42H) are
// not masks, and ICW1 clears the mask. Before the program writes one, none is
// masked, as in the page. This applies to the requests of the timeline and to
// the timer's, which the board's 8259 gets on IR5. A HLT with interrupts
// enabled waits until a request is taken: one the 8259 passes on and whose
// vector is set. While it waits, the timer counts on and the timeline goes on.
// The page stops at a HLT unless Timer 1 runs and its INT 25H vector is set
// (docs/KNOWN_ISSUES.md).

// let, not var: in grade.js's vm context a var is a property of the global
// object, slower to read than the engine's own let globals.
let graderLog = null, graderStatus = '';
let graderClock = null, graderIdle = 0;   // {clock (MHz), scale}, and the time a HLT waited
let graderFloorT = 0;                      // the time a HLT waited to: now is never less
let graderRec = null;                      // per output: the writes or changes a run compares
let graderPic = null;                      // the 8259: {irr, isr, mask, masked, icw, ...}
let graderShadow = false, graderIfAtCheck = 0;   // the instruction after STI; IF before an instruction
const GRADER_LIST_MAX = 100000;            // the most writes or changes kept of one output
const GRADER_EPS = 1e-9;                   // ms: an event this close to now is due
(function () {
  var log0 = sLog, st0 = setSt, out0 = ioWrite, in0 = ioRead, ci0 = checkInterrupts;
  sLog = function (msg, lvl) { if (graderLog) graderLog.push({ msg: String(msg), err: !!lvl }); return log0(msg, lvl); };
  setSt = function (s) { graderStatus = s; return st0(s); };
  ioWrite = function (port, val) {
    // The time the OUT starts: timing.js adds its clocks after it ran.
    var t = graderClock ? graderNow() : undefined;
    if (graderPic) graderNoteTimer();   // an end of interrupt clears irqPending: keep the timer's request first
    var r = out0(port, val);
    if (graderPic) graderPicWrite(port & 0xFF, val & 0xFF, t);
    if (graderRec) graderRecord(port & 0xFF, val & 0xFF, t);
    return r;
  };
  ioRead = function (port) {
    if (graderPic) graderNoteTimer();   // so does a read of 8CH
    return in0(port);
  };
  checkInterrupts = function () {
    var p = irqPending, sp = SP;
    // The 80286 takes no interrupt in the instruction after an STI that set IF.
    if (graderShadow) { irqPending = 0; ci0(); irqPending = p; }
    else ci0();
    graderIfAtCheck = FLAGS & 0x200;   // IF
    if (SP !== sp && graderPic) graderPicTaken(p & ~irqPending);   // taking one pushes FLAGS, CS and IP
  };
})();

// The data segment the assembler loads the program into, and DS at the start.
var GRADER_SEG = 0x80;

// Registers by name, through the engine's own getReg16/getReg8 and names.
function graderReg(n) {
  for (let i = 0; i < 8; i++) {
    if (rn16(i) === n) return { get: function () { return getReg16(i); }, set: function (v) { setReg16(i, v); } };
    if (rn8(i) === n) return { get: function () { return getReg8(i); }, set: function (v) { setReg8(i, v); } };
  }
  var bit = { CF: CF, PF: PF, AF: AF, ZF: ZF, SF: SF, DF: DF, OF: OF }[n];
  if (bit !== undefined) return { get: function () { return gf(bit); } };
  throw new Error('unknown register ' + n);
}

// A place in the data segment, read as the assembler reads an operand:
// 4000H, a label or EQU name of the program, RESULT+2. A name must be the
// program's: the assembler would read a missing C or CC as hex, so a number
// in a test starts with a digit (0CCH).
function graderAddr(at) {
  if (typeof at === 'number') {
    if (Math.floor(at) !== at) throw new Error(at + ' is not a whole number');
    if (at < 0 || at > 0xFFFF) throw new Error(at + ' is outside the segment (0..0FFFFH)');
    return at;
  }
  var names = String(at).match(/(^|[^0-9A-Za-z_])[A-Za-z_][0-9A-Za-z_]*/g) || [];
  names.forEach(function (n) {
    n = n.replace(/^[^A-Za-z_]/, '').toUpperCase();
    var known = false;
    for (var k in labels) if (k.toUpperCase() === n) { known = true; break; }
    if (!known) throw new Error(String(at) + ': Unknown name ' + n + (/^[A-F][0-9A-F]*H$/.test(n)
      ? ' (if it is a number, start it with a 0: 0' + n + ')' : ' (the program has no such label)'));
  });
  var v;
  try { v = evalExpr(String(at), labels, labels); }
  catch (e) { throw new Error(String(at) + ': ' + e.message); }
  if (v < 0 || v > 0xFFFF) throw new Error(String(at) + ' is outside the segment (0..0FFFFH)');
  return v;
}
// The bytes the program itself puts in memory (its code and its DB and DW).
// 2000H, 0x2000, 8192 or 0200H+1: no label in it.
function graderNumeric(at) { return typeof at === 'number' || !/(^|[^0-9A-Za-z_])[A-Za-z_]/.test(String(at)); }
// 0A000H, as the assembler writes it.
function graderHex(v) { var h = v.toString(16).toUpperCase(); return (/^[A-F]/.test(h) ? '0' : '') + h + 'H'; }
// A byte: 01H, 0FFH.
function graderHex2(v) { var h = ('0' + v.toString(16).toUpperCase()).slice(-2); return (/^[A-F]/.test(h) ? '0' : '') + h + 'H'; }
// Why a place of the test meets the program's code, i bytes from its start.
function graderOnCode(what, at, a, i) {
  var where = graderHex((a + i) & 0xFFFF);
  if (graderNumeric(at)) return 'The ' + what + ' at ' + String(at) + ' lies on the program\'s code at ' + where + '. Keep the ORG of the skeleton.';
  if (!i) return 'The ' + what + ' at ' + String(at) + ' is on the program\'s code (' + where + '): ' + String(at) + ' must name a place for data, defined with DB or DW.';
  return 'The ' + what + ' at ' + String(at) + ' runs onto the program\'s code at ' + where + ': the place defined for it is too small.';
}
// own[a] is 'code' or 'data'.
function graderOwnBytes() {
  var own = {};
  asmOutput.forEach(function (it) {
    var n = it.words ? it.words.length * 2 : it.bytes ? it.bytes.length : 0;
    for (var i = 0; i < n; i++) own[(it.addr + i) & 0xFFFF] = it.type === 'instr' ? 'code' : 'data';
  });
  return own;
}
function graderPeek(off) { return rb(pa(GRADER_SEG, off & 0xFFFF)); }
function graderPoke(off, v) { mem[pa(GRADER_SEG, off & 0xFFFF)] = v & 0xFF; }   // not wb: no undo journal

// What Assemble leaves as it was: the keypad queue, the interrupt controller,
// the timer and the sensors start as on a freshly opened page. Only matters when
// several runs share one scope (tests/grader.test.js).
function graderFreshIo() {
  try {
    keyQueue.length = 0; irqPending = 0; irqMask = 0xFF;
    timerValue = 0; timerReload = 0; timerClockSel = 0; timerEnabled = 0; timerCount = 0;
    potValue = 128; objectNear = false; opticalBlocked = false; adcValue = 0; piezoFreq = 0;
  } catch (e) {}
  graderClock = null; graderIdle = 0; graderFloorT = 0; graderRec = null; graderPic = null; graderShadow = false;
}

// ---- time, the timeline and the 8259 ----------------------------------------

// Milliseconds since the run began, as the board would take them. scale makes
// every clock and wait of the program longer or shorter (check.js uses it to
// try the solution 10% faster and slower); a HLT's wait for an event is not
// the program's, and is not scaled. After such a wait, now is the event's
// time exactly, not a rounding error below it.
function graderRaw() { return (clk286 / (graderClock.clock * 1000) + waitMs286) * graderClock.scale + graderIdle; }
function graderNow() { var t = graderRaw(); return t < graderFloorT ? graderFloorT : t; }
// The board's 8259 has the MUART timer on IR5; the simulator raises it on bit 2
// and sends it to INT 25H, the board's vector of IR5.
function graderLevel(bit) { return bit === 2 ? 5 : bit; }
function graderBit(level) { return level === 5 ? 2 : level; }
// The interrupt the engine takes for a bit of irqPending (core/io/state.js).
function graderVector(bit) { return bit === 0 ? INT_VEC_IR0 : bit === 1 ? INT_VEC_IR1 : bit === 2 ? INT_VEC_IR2 : INT_VEC_IR0 + bit; }
function graderVectorSet(bit) { var a = graderVector(bit) * 4; return (mem[a] | mem[a + 1] | mem[a + 2] | mem[a + 3]) !== 0; }
// A request at a level; a second one before it is taken is the same request.
function graderAsk(level, t) {
  var p = graderPic;
  if ((p.irr >> level) & 1) return;
  p.irr |= 1 << level; p.askedAt[level] = t;
}
// The level the 8259 passes on now, or -1: the highest priority (IR0 first)
// that is asked for, not masked and whose vector is set, unless a level up to
// it is in service. A request whose vector is empty is kept and skipped, as
// the engine skips it (core/io/state.js), so it does not hold the lower ones.
function graderPending() {
  var p = graderPic;
  for (var level = 0; level < 8; level++) {
    if ((p.isr >> level) & 1) return -1;
    if (((p.irr >> level) & 1) && !(p.masked && (p.mask >> level) & 1) && graderVectorSet(graderBit(level))) return level;
  }
  return -1;
}
// Whether the processor takes an interrupt now: one is passed on and IF is 1.
function graderWakes() { return graderPending() >= 0 && !!gf(IF_); }
// The timer's request, which the engine puts in irqPending, goes to IR5.
function graderNoteTimer() { if (irqPending & IRQ_IR2) graderAsk(5, graderNow()); }
function graderPicTaken(bits) {
  for (var b = 0; b < 8; b++) {
    if (!((bits >> b) & 1)) continue;
    var level = graderLevel(b);
    graderPic.irr &= ~(1 << level);
    graderPic.isr |= 1 << level;
    graderPic.takenAt[level] = graderNow();
    return;
  }
}
function graderPicWrite(port, val, t) {
  var p = graderPic;
  if (port === 0x40) {
    if (val & 0x10) {   // ICW1: ICW2 next, ICW3 unless single (bit 1), ICW4 if asked for (bit 0); the mask is cleared
      p.icw = 1 + ((val & 2) ? 0 : 1) + (val & 1);
      p.mask = 0; p.masked = false;
      return;
    }
    if (val & 0x08) return;   // OCW3: what a read of 40H returns
    // OCW2: 20H ends the one of highest priority, 60H+n ends level n
    var level = -1;
    if (val === 0x20) { for (var i = 0; i < 8; i++) if ((p.isr >> i) & 1) { level = i; break; } }
    else if ((val & 0xF8) === 0x60) level = val & 7;
    if (level >= 0) { p.isr &= ~(1 << level); p.eoiAt[level] = t; }
  } else if (port === 0x42) {
    if (p.icw) { p.icw--; return; }   // ICW2, ICW3 or ICW4, not a mask
    p.mask = val; p.masked = true; p.maskAt = t;
  }
}
// Why requests were still waiting when the run ended, in words.
function graderPicNotes() {
  var p = graderPic, out = [], ms = function (t) { return +t.toFixed(3) + ' ms'; };
  function why(level) {
    if (p.masked && (p.mask >> level) & 1) return 'it is masked: the program wrote ' + graderHex2(p.mask) + ' to 42H' + (p.maskAt !== undefined ? ' at ' + ms(p.maskAt) : '');
    for (var i = 0; i <= level; i++) {
      if ((p.isr >> i) & 1) return 'IR' + i + ' is still in service: no end of interrupt (OUT 40H with 20H) after the IR' + i + ' taken at ' + ms(p.takenAt[i]);
    }
    if (!gf(IF_)) return 'interrupts were disabled (IF=0)';
    var bit = graderBit(level);
    if (!graderVectorSet(bit)) return 'its vector, INT ' + graderHex2(graderVector(bit)) + ' at 0000:' + ('000' + (graderVector(bit) * 4).toString(16).toUpperCase()).slice(-4) + 'H, is empty';
    return 'it came too late to be taken';
  }
  for (var level = 0; level < 8; level++) {
    if (!((p.irr >> level) & 1)) continue;
    var w = why(level);
    out.push((level === 5 ? 'The timer\'s interrupt (IR5 on the board)' : 'IR' + level) + ', asked for at ' + ms(p.askedAt[level]) + ', was never ' + (/^its vector/.test(w) ? 'taken' : 'passed on') + ': ' + w + '.');
  }
  return out;
}
// The level a port drives on its lines, as the LEDs card draws it: Port 1 only
// on the bits UPORT1CTL makes outputs, Port 2 only when UMODEREG is not 00H.
function graderLines(port) {
  if (port === PORT_PORT1) return ioPorts[PORT_PORT1] & ioPorts[PORT_P1CTL];
  return ioPorts[PORT_MODE] !== 0 ? ioPorts[PORT_PORT2] : 0;
}
// After an OUT: the writes to the ports an output compares, and the changes
// of the lines and of the DAC. GRADER_LIST_MAX of each at most; one more marks
// the list as cut.
function graderRecord(port, val, t) {
  graderRec.forEach(function (r) {
    if (!r) return;
    var x;
    if (r.kind === 'ports') {
      if (r.ports && r.ports.indexOf(port) < 0) return;
      x = t === undefined ? [port, val] : [port, val, t];
    } else {
      var v = r.kind === 'dac' ? motorDacVal : graderLines(r.port) & r.mask;
      if (v === r.last) return;
      r.last = v;
      x = t === undefined ? [v] : [v, t];
    }
    if (r.list.length < GRADER_LIST_MAX) r.list.push(x); else r.over = true;
  });
}
function graderApply(e) {
  if (e.kind === 'key') e.codes.forEach(function (c) { keyQueue.push(c); });
  else if (e.kind === 'object') objectNear = e.near;
  else if (e.kind === 'pot') potValue = e.value;
  else if (e.kind === 'port') ioPorts[e.port] = e.value;
  else if (e.kind === 'irq') graderAsk(e.level, e.t);   // an edge: one request, kept until it is taken
}

// Runs src once. plan (made by grader/check.js):
//   steps     the most instructions it may run
//   endless   true: reaching steps is how it ends (a program that loops for ever)
//   regs      null, or the registers it starts with: {AX, BX, CX, DX, SI, DI, BP, flags}
//   prefill   [{at, bytes}]  written first (the output places, so nothing passes by luck)
//   inputs    [{kind: 'register'|'memory'|'port', reg|at|port, type, value}]
//   outputs   [{kind: 'register'|'memory'|'display'|'ports'|'lines'|'dac', reg|at|ports|port, type, count, mask, after}]
//   time      null, or {clock, scale, until, end}: the board's clock in MHz; until,
//             the time the test is compared up to (for the messages);
//             end, the time the run stops at (null: at EXIT or HLT)
//   events    [{t, kind: 'key'|'object'|'pot'|'irq'|'port', ...}], by time
// Returns {status, message, steps, outputs}. status is ok, assemble (it did not
// assemble), label (an input or output label is missing), timeout (it did not
// end within steps) or fault (it stopped on an error: unknown opcode, divide
// error). outputs follow plan.outputs, and are there only when status is ok.
// The registers, the memory and the display are read when the run stops. A
// list of OUT writes or changes has the time of each, in ms, when plan.time is
// given; over lists the outputs whose list was cut at GRADER_LIST_MAX.
// after[k] lists the bytes after output k that changed, as [offset from the
// output's place, byte]. With a time, also time (when it stopped), stop (how:
// waiting, ended, end or count) and, from the 8259, notes on requests that were
// never taken.
function graderRun(src, plan) {
  var res = { status: 'ok', message: '', steps: 0, outputs: [] };
  graderLog = []; graderStatus = '';
  graderFreshIo();
  document.getElementById('ed').value = String(src).replace(/\r\n?/g, '\n');
  var ok = false;
  try { ok = doAssemble(); } catch (e) { graderLog.push({ msg: 'exception: ' + e, err: true }); }
  var errs = graderLog.filter(function (m) { return m.err; }).map(function (m) { return m.msg; });
  graderLog = null;
  if (!ok) { res.status = 'assemble'; res.message = errs.join('\n') || 'It did not assemble.'; return res; }
  if (!pLen) { res.status = 'assemble'; res.message = 'There are no instructions in the file.'; return res; }

  // Every place the test names, first, so all the missing labels are told at once.
  var bad = [], codeAt = {}, own0 = graderOwnBytes();
  for (var k in own0) if (own0[k] === 'code') codeAt[k] = true;
  (plan.inputs || []).concat(plan.outputs || []).forEach(function (x) {
    if (x.at === undefined) return;
    try {
      // An input's size is its value's; an output's is its count.
      var count = x.value !== undefined ? (x.type === 'string' ? x.value.length + 1 : Array.isArray(x.value) ? x.value.length : 1) : (x.count || 1);
      var a = graderAddr(x.at), n = x.type === 'string' ? count : count * (x.type === 'word' ? 2 : 1);
      if (a + n + (x.after || 0) - 1 > 0xFFFF) throw new Error(String(x.at) + ': ' + (n + (x.after || 0)) + ' bytes from there run past 0FFFFH');
      // An output at an address the task names may not lie on the code: the
      // answer would overwrite the program. (At a label the program's own bytes
      // are left as they are.)
      // A string output is only read up to its 0 byte, so its count may reach
      // past a label's buffer; bytes and words are all compared.
      if (x.value === undefined) {   // a string at a label: only its first byte (it is read up to its 0 byte)
        var m = graderNumeric(x.at) || x.type !== 'string' ? n : 1;
        for (var i = 0; i < m; i++) if (codeAt[(a + i) & 0xFFFF]) throw new Error(graderOnCode('output', x.at, a, i));
      }
    } catch (e) { if (bad.indexOf(e.message) < 0) bad.push(e.message); }
  });
  if (bad.length) { res.status = 'label'; res.message = bad.join('; '); return res; }

  // The registers it starts with: AX..BP and the flags as the plan says, the
  // segments and SP as Assemble sets them. An input register is set after this.
  if (plan.regs) {
    var r = plan.regs;
    [['AX', 0], ['CX', 1], ['DX', 2], ['BX', 3], ['BP', 5], ['SI', 6], ['DI', 7]].forEach(function (x) { setReg16(x[1], r[x[0]]); });
    FLAGS = (FLAGS & ~0x08D5) | (r.flags & 0x08D5);   // CF PF AF ZF SF OF; DF, IF and TF stay as Assemble sets them
  }

  var fills = {};   // output k: the bytes put there first, for the bytes after it
  try {
    // The output places get the plan's bytes. At a label of the program (a
    // COUNT DB 0 it counts in) its own bytes keep their values; at an address
    // the task names (2000H) everything is filled, so a DB the student puts
    // there does not count as the answer.
    var own = graderOwnBytes();
    res.dataAt = [];
    (plan.prefill || []).forEach(function (p) {
      var a = graderAddr(p.at), atLabel = !graderNumeric(p.at);
      fills[p.k] = { a: a, bytes: p.bytes, atLabel: atLabel };
      for (var i = 0; i < p.bytes.length; i++) {
        var o = own[(a + i) & 0xFFFF];
        if (o === 'data' && !atLabel && res.dataAt.indexOf(String(p.at)) < 0) res.dataAt.push(String(p.at));
        if (!(atLabel && o)) graderPoke(a + i, p.bytes[i]);
      }
    });
    (plan.inputs || []).forEach(function (inp) {
      if (inp.kind === 'memory') {   // an input written over the program's code would change the program
        var a0 = graderAddr(inp.at), n = inp.type === 'string' ? inp.value.length + 1 : (Array.isArray(inp.value) ? inp.value.length : 1) * (inp.type === 'word' ? 2 : 1);
        for (var j = 0; j < n; j++) if (own[(a0 + j) & 0xFFFF] === 'code') throw new Error(graderOnCode('input', inp.at, a0, j));
      }
      if (inp.kind === 'register') graderReg(inp.reg).set(inp.value);
      else if (inp.kind === 'port') ioPorts[inp.port & 0xFF] = inp.value & 0xFF;
      else {
        var a = graderAddr(inp.at), v = inp.value, i;
        if (inp.type === 'string') {
          for (i = 0; i < v.length; i++) graderPoke(a + i, v.charCodeAt(i));
          graderPoke(a + v.length, 0);
        } else {
          var list = Array.isArray(v) ? v : [v], w = inp.type === 'word' ? 2 : 1;
          for (i = 0; i < list.length; i++) {
            graderPoke(a + i * w, list[i]);
            if (w === 2) graderPoke(a + i * w + 1, list[i] >> 8);
          }
        }
      }
    });
    // Resolved now, so a missing output label is reported before the run.
    var places = (plan.outputs || []).map(function (o) { return o.kind === 'memory' ? graderAddr(o.at) : null; });
  } catch (e) { res.status = 'label'; res.message = e.message; return res; }

  // The registers, the memory and the display: read when the run stops, so a
  // program a little slower than the solution is read as late as it.
  function readState() {
    res.after = {};
    return (plan.outputs || []).map(function (o, k) {
      if (o.kind === 'register') return graderReg(o.reg).get();
      if (o.kind === 'display') return patDisplay;
      if (o.kind !== 'memory') return null;   // a list of writes or changes, filled at the end
      var a = places[k], out = [], i;
      if (o.type === 'string') {   // up to and with the 0 that ends it
        for (i = 0; i < o.count; i++) { var b = graderPeek(a + i); out.push(b); if (!b) break; }
      } else {
        for (i = 0; i < o.count; i++) {
          out.push(o.type === 'word' ? graderPeek(a + 2 * i) | (graderPeek(a + 2 * i + 1) << 8) : graderPeek(a + i));
        }
      }
      // The bytes after it (after a string's own 0 byte) must still hold what
      // was put there. The program's own bytes there are not looked at: at a
      // label they are not filled, and code is never an output's.
      var f = fills[k];
      if (o.after && f) {
        var from = o.type === 'string' ? out.length : out.length * (o.type === 'word' ? 2 : 1), changed = [];
        for (i = from; i < from + o.after; i++) {
          var mine = own[(a + i) & 0xFFFF];
          if (mine === 'code' || (f.atLabel && mine) || i >= f.bytes.length) continue;
          var now = graderPeek(a + i);
          if (now !== f.bytes[i]) changed.push([i, now]);
        }
        res.after[k] = changed;
      }
      return out;
    });
  }

  var tm = plan.time || null, events = plan.events || [], ev = 0;
  var hasEnd = !!tm && tm.end !== null && tm.end !== undefined;
  if (tm) {
    graderClock = { clock: tm.clock || 8, scale: tm.scale || 1 };
    graderPic = { irr: 0, isr: 0, mask: 0, masked: false, icw: 0, takenAt: [], eoiAt: [], askedAt: [] };
  }
  // What the outputs that are lists record, each on its own.
  var rec = (plan.outputs || []).map(function (o) {
    if (o.kind === 'ports') return { kind: 'ports', ports: o.ports, count: o.count, list: [] };
    if (o.kind === 'lines') return { kind: 'lines', port: o.port, mask: o.mask, count: o.count, last: graderLines(o.port) & o.mask, list: [] };
    if (o.kind === 'dac') return { kind: 'dac', count: o.count, last: motorDacVal, list: [] };
    return null;
  });
  graderRec = rec.some(Boolean) ? rec : null;
  // A run of only lists with a count can stop once it has them all.
  var counted = rec.length > 0 && rec.every(function (r) { return r && r.count; });
  function enough() { for (var k = 0; k < rec.length; k++) if (rec[k].list.length < rec[k].count) return false; return true; }

  var cap = plan.steps || 100000, waiting = false, gotAll = false;
  graderShadow = false;
  // What every instruction needs, in locals, which are faster than the
  // engine's globals in a vm context: the clock for graderNow(), the 8259,
  // irqPending as it was last read or set, and whether the STI shadow is on.
  var perMs = tm ? graderClock.clock * 1000 : 1, scale = tm ? graderClock.scale : 1, pic = graderPic, irq = -1, shadow = false, IR2 = IRQ_IR2;
  try {
    while (res.steps < cap) {
      if (tm) {
        var t = (clk286 / perMs + waitMs286) * scale + graderIdle;   // graderNow()
        if (t < graderFloorT) t = graderFloorT;
        if (hasEnd && t >= tm.end) break;
        while (ev < events.length && events[ev].t <= t + GRADER_EPS) graderApply(events[ev++]);
      }
      if (counted && ev >= events.length && enough()) { gotAll = true; break; }
      // A HLT with interrupts enabled waits until an interrupt is taken, as on
      // the board. The timer counts on meanwhile, in no time (as the page's HLT
      // counts it), and the timeline goes on.
      if (graderPic && halt && curInstr === 'HLT' && curDesc === 'HALT' && gf(IF_)) {
        if (graderWakes()) halt = false;
        else if ((timerEnabled & 1) && timerValue > 0) {
          timerValue = 0; timerCount = 0;
          graderAsk(5, graderNow());
          continue;
        } else if (ev < events.length && (!hasEnd || events[ev].t < tm.end)) {
          var at = events[ev].t;
          graderIdle += at - graderRaw();
          graderFloorT = at;
          while (ev < events.length && events[ev].t <= at) graderApply(events[ev++]);
          continue;
        } else { waiting = true; break; }   // nothing will wake it: it waits for ever
      }
      if (halt) break;
      if (pic) {
        var lv = pic.irr ? graderPending() : -1, want = lv < 0 ? 0 : 1 << graderBit(lv);
        if (want !== irq) irqPending = irq = want;
      }
      execOne(); res.steps++;
      var ins = curInstr;
      if ((ins === 'STI' && !graderIfAtCheck) !== shadow) graderShadow = shadow = !shadow;
      if (pic) {
        irq = irqPending;
        if (irq & IR2) graderAsk(5, graderNow());   // graderNoteTimer
        // The engine's HLT wakes on a pending request whose vector is set
        // (core/cpu/exec.js), which the 8259 may still hold back; the processor
        // stays halted unless it takes one.
        if (ins === 'HLT' && !halt && /woke/.test(curDesc) && !graderWakes()) { halt = true; curDesc = 'HALT'; }
      }
    }
  } catch (e) { res.status = 'fault'; res.message = 'exception: ' + e; }
  graderShadow = false;
  graderRec = null;
  if (tm) {
    res.time = graderNow(); res.irqNotes = graderPicNotes();
    // A HLT with interrupts disabled stops the processor for good, on the board too.
    if (halt && curInstr === 'HLT' && !gf(IF_) && events.some(function (e) { return e.kind === 'irq'; })) {
      res.irqNotes.push('At ' + +res.time.toFixed(3) + ' ms the program stopped in a HLT with interrupts disabled (IF=0): no request can wake it.');
    }
    // How it stopped: in a HLT nothing would wake, at its end (EXIT or HLT), at end, or with all it is compared on.
    res.stop = waiting ? 'waiting' : gotAll ? 'count' : halt ? 'ended' : 'end';
  }
  graderClock = null; graderPic = null; graderFloorT = 0;
  if (res.status !== 'ok') return res;
  var faulted = graderStatus === 'ERROR' || /^\?\?\?/.test(curInstr) ||
    /Unknown opcode|Division by zero|divide error|divide by 0/i.test(curDesc);
  if (halt && faulted) { res.status = 'fault'; res.message = curDesc; return res; }
  // It ran on as it should: to end, to a HLT nothing will wake, or to the last write it is compared on.
  var ranOn = gotAll || (tm && (waiting || (hasEnd && res.time >= tm.end)));
  if (!halt && !plan.endless && !ranOn) {
    res.status = 'timeout';
    res.message = hasEnd
      ? 'It did not run to ' + +tm.until.toFixed(3) + ' ms within ' + cap + ' instructions.'
      : 'It did not end (EXIT or HLT) within ' + cap + ' instructions.';
    return res;
  }

  res.outputs = readState().map(function (v, k) { return rec[k] ? rec[k].list : v; });
  res.over = [];
  rec.forEach(function (r, k) { if (r && r.over) res.over.push(k); });
  return res;
}
