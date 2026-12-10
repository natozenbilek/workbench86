// ============================================================
// workbench86 CPU Warnings: mistakes the board would not report
// ============================================================
// Watches the program while it runs and notes mistakes that the board either
// does not report or reports only as a crash. It never stops the program and
// never changes a register, a byte of memory or a port: it only looks at the
// addresses that rb(), rw(), wb() and ww() are given while an instruction
// executes, and at where each instruction starts.
//
//   pop   A POP, RET, IRET, POPF or POPA takes a stack word that nothing wrote
//         since Assemble: a RET too many, or a POP without its PUSH.
//   code  The program writes into its own instructions: the stack has grown
//         down into the code, or a pointer is wrong.
//   exec  An instruction starts where the program has no instruction: the
//         program ran past its last instruction (EXIT missing), or jumped or
//         returned to a wrong address. Noted when the run leaves the program,
//         not again for every step it stays out. docs/hardware-guide.md gives
//         this as the cause of ERROR 30 (Invalid Opcode) on the board.
//   read  A note, not a mistake: the program reads memory it never wrote and
//         that is not part of the program. Many lab programs do this on
//         purpose: their input is entered on the board with the monitor before
//         G. In the simulator that memory is 00. Noted once per address. The
//         system RAM below 0080:0000 (00000H-007FFH in the lab sheet's memory
//         map, vectors and monitor data) is left out.
//
// While the run is outside the program, only exec and code are noted: the
// pops and reads of whatever happens to be there would bury the cause.
//
// A warning belongs to the instruction (step) that caused it. Back undoes it
// with the step, because only warnings of steps up to the current one are
// shown, and a new step drops those of the steps Back has undone. Identical
// warnings are noted once. After an Import there is no assembled program to
// compare with, so nothing is noted until the next Assemble.
//
// Loads after core/cpu/timing.js and core/assembler/parser.js: it wraps rb,
// rw, wb, ww, checkInterrupts, execOne and doAssemble.

const WARN_LOW_286 = 0x800;                      // system RAM: vectors and monitor data
const WARN_MAX_286 = 200;
const WARN_RING_286 = 1024;                      // more than the 500 steps Back can undo
let warnImage286 = new Uint8Array(0x100000);     // 1 data byte, 2 instruction byte, 3 first byte of an instruction
let warnWritten286 = new Int32Array(0x100000);   // step of the first write since Assemble, 0 = never
let warnLine286 = new Map();                     // first byte of an instruction -> source line
let warnEnd286 = -1;                             // first byte after the program's last instruction
let warnLastLine286 = 0;                         // source line of that last instruction
let warnings286 = [];                            // {step, kind, text}, oldest first
let warnStep286 = 0;                             // the step being executed; 0 outside execOne
let warnInstr286 = null;                         // {start, len, pop, name, sp, outside} of that step
let warnSeen286 = 0;                             // kinds already noted for that step (bit mask)
let warnReadAt286 = new Map();                   // address -> step of its read note
let warnGen286 = -1;                             // runGen286 of the Assemble the image belongs to
let warnUndo286 = [];                            // [step, kind, address, old value]: lets a step taken again after Back start from the right records
let warnRingStep286 = new Int32Array(WARN_RING_286).fill(-1);   // per recent step: its number,
let warnRingOut286 = new Uint8Array(WARN_RING_286);              // whether it ran outside the program,
let warnRingEnd286 = new Int32Array(WARN_RING_286);              // and where its instruction ended
const WARN_BIT_286 = { pop: 1, code: 2, exec: 4, read: 8 };

function warnAddr286(a) {
  let off = a - 0x800;                             // segment 0080, where programs live
  return off >= 0 && off <= 0xFFFF ? '0080:' + hex16(off) : hex16(a >> 4) + ':' + hex16(a & 0xF);
}

function warnWhere286() {
  let ln = warnInstr286 ? warnLine286.get(warnInstr286.start) : undefined;
  return ln ? `Line ${ln}: ` : '';
}

function warnNote286(kind, text) {
  let bit = WARN_BIT_286[kind];
  if (warnSeen286 & bit) return;
  warnSeen286 |= bit;
  for (let w of warnings286) if (w.kind === kind && w.text === text && w.step < warnStep286) return;
  warnings286.push({ step: warnStep286, kind, text });
  if (warnings286.length > WARN_MAX_286) {
    let i = warnings286.findIndex(w => w.kind === 'read');      // notes go first
    warnings286.splice(i >= 0 ? i : 0, 1);
  }
}

function warnRebuild286() {
  warnImage286.fill(0);
  warnWritten286.fill(0);
  warnLine286 = new Map();
  warnEnd286 = -1;
  warnLastLine286 = 0;
  warnings286 = [];
  warnReadAt286 = new Map();
  warnUndo286 = [];
  warnRingStep286.fill(-1);
  for (let item of asmOutput) {
    if (item.type === 'instr' && item.bytes) {
      let start = pa(0x80, item.addr);
      for (let j = 0; j < item.bytes.length; j++) warnImage286[pa(0x80, item.addr + j)] = j === 0 ? 3 : 2;
      if (item.ln) warnLine286.set(start, item.ln);
      let end = pa(0x80, item.addr + item.bytes.length);
      if (end > warnEnd286) { warnEnd286 = end; warnLastLine286 = item.ln || 0; }
    } else if (item.type === 'data' && item.bytes) {
      for (let j = 0; j < item.bytes.length; j++) warnImage286[pa(0x80, item.addr + j)] = 1;
    } else if (item.type === 'data' && item.words) {
      for (let j = 0; j < item.words.length * 2; j++) warnImage286[pa(0x80, item.addr + j)] = 1;
    }
  }
}

function warnRead286(a, n) {
  let ins = warnInstr286;
  if (ins && ins.outside) return;
  for (let k = 0; k < n; k++) {
    let b = (a + k) & 0xFFFFF;
    if (b < WARN_LOW_286 || warnImage286[b]) continue;
    if (ins && b >= ins.start && b < ins.start + ins.len) continue;     // fetching the instruction itself
    let w = warnWritten286[b];
    if (w !== 0 && w <= warnStep286) continue;
    if (ins && ins.pop) {
      warnNote286('pop', `${warnWhere286()}${ins.name} takes a stack word that nothing pushed (SS:SP ${hex16(SS)}:${hex16(ins.sp)}). Every RET needs its CALL and every POP its PUSH.`);
      return;
    }
    let seen = warnReadAt286.get(b);
    if (seen !== undefined && seen < warnStep286) continue;
    warnUndo286.push([warnStep286, 1, b, seen]);
    warnReadAt286.set(b, warnStep286);
    warnNote286('read', `${warnWhere286()}reads ${warnAddr286(b)}, which the program never wrote. Here it is ${hex8(mem[b])}; on the board it holds whatever was entered there before G.`);
    return;
  }
}

function warnWrite286(a, n) {
  for (let k = 0; k < n; k++) {
    let b = (a + k) & 0xFFFFF;
    if (warnImage286[b] >= 2) warnNote286('code', `${warnWhere286()}writes into the program's own instructions at ${warnAddr286(b)}. Check the stack (SS:SP) and the address.`);
    let w = warnWritten286[b];
    if (w === 0 || w > warnStep286) { warnUndo286.push([warnStep286, 0, b, w]); warnWritten286[b] = warnStep286; }
  }
}

const WARN_POPS_286 = { 0x58: 'POP', 0x59: 'POP', 0x5A: 'POP', 0x5B: 'POP', 0x5C: 'POP', 0x5D: 'POP', 0x5E: 'POP', 0x5F: 'POP',
  0x07: 'POP', 0x17: 'POP', 0x1F: 'POP', 0x8F: 'POP', 0x9D: 'POPF', 0x61: 'POPA', 0xC9: 'LEAVE',
  0xC2: 'RET', 0xC3: 'RET', 0xCA: 'RETF', 0xCB: 'RETF', 0xCF: 'IRET' };

const rb286w = rb, rw286w = rw, wb286w = wb, ww286w = ww;
rb = function(a) { if (warnStep286) warnRead286(a & 0xFFFFF, 1); return rb286w(a); };
rw = function(a) { if (warnStep286) warnRead286(a & 0xFFFFF, 2); return rw286w(a); };
wb = function(a, v) { if (warnStep286) warnWrite286(a & 0xFFFFF, 1); return wb286w(a, v); };
ww = function(a, v) { if (warnStep286) warnWrite286(a & 0xFFFFF, 2); return ww286w(a, v); };

// checkInterrupts() runs first in execOne(); after it, CS:IP is where the
// instruction of this step starts, even when an interrupt was just taken.
const checkInterruptsW286 = checkInterrupts;
checkInterrupts = function() {
  checkInterruptsW286();
  if (!warnStep286) return;
  let start = pa(CS, IP), i = 0, op;
  while (i < 15) {
    op = peek286(pa(CS, (IP + i) & 0xFFFF));
    if (isPrefix286(op)) i++;
    else break;
  }
  let len = instrLen286(CS, IP), outside = warnImage286[start] !== 3;
  warnInstr286 = { start, len, pop: !!WARN_POPS_286[op], name: WARN_POPS_286[op] || '', sp: SP, outside };
  let prev = (warnStep286 - 1) & (WARN_RING_286 - 1), cur = warnStep286 & (WARN_RING_286 - 1);
  let prevKnown = warnRingStep286[prev] === warnStep286 - 1;
  if (outside && !(prevKnown && warnRingOut286[prev])) {
    let pastEnd = prevKnown && warnRingEnd286[prev] === start && start === warnEnd286;
    warnNote286('exec', pastEnd
      ? `the program ran past its last instruction${warnLastLine286 ? ' (line ' + warnLastLine286 + ')' : ''} into ${warnAddr286(start)}. End it with EXIT (MOV AH,4 and INT 28H) or a loop. On the board this can end in ERROR 30 (Invalid Opcode).`
      : `runs ${warnAddr286(start)}, where the program has no instruction: a jump, CALL or RET went to a wrong address. On the board this can end in ERROR 30 (Invalid Opcode).`);
  }
  warnRingStep286[cur] = warnStep286;
  warnRingOut286[cur] = outside ? 1 : 0;
  warnRingEnd286[cur] = start + len;
};

function warnImported286() { return typeof runGen286 !== 'undefined' && runGen286 !== warnGen286; }

const execOneW286 = execOne;
execOne = function() {
  // Without core/cpu/timing.js (a file that did not load) there are no
  // warnings: the step runs as if this file were not there.
  if (halt || typeof instrLen286 !== 'function') return execOneW286();
  // After an Import there is no assembled program to compare with.
  if (warnImported286()) { warnings286 = []; return execOneW286(); }
  let step = ic + 1;
  // Steps Back has undone: drop their warnings and their records.
  while (warnings286.length && warnings286[warnings286.length - 1].step >= step) warnings286.pop();
  while (warnUndo286.length && warnUndo286[warnUndo286.length - 1][0] >= step) {
    let [, kind, b, old] = warnUndo286.pop();
    if (kind === 0) warnWritten286[b] = old;
    else if (old === undefined) warnReadAt286.delete(b);
    else warnReadAt286.set(b, old);
  }
  warnStep286 = step; warnSeen286 = 0; warnInstr286 = null;
  try { return execOneW286(); }
  finally {
    // A divide error stops the program before ic counts the step; its
    // warnings then belong to the step that is shown.
    if (ic < step) for (let w of warnings286) if (w.step === step) w.step = ic;
    warnStep286 = 0; warnInstr286 = null;
  }
};

const doAssembleW286 = doAssemble;
doAssemble = function() {
  let ok = doAssembleW286.apply(this, arguments);
  if (ok !== false) {
    warnRebuild286();
    if (typeof runGen286 !== 'undefined') warnGen286 = runGen286;
  }
  return ok;
};

// The warnings of the steps up to the current one, oldest first.
function warningsUpToNow286() {
  let out = [];
  if (warnImported286()) return out;
  for (let w of warnings286) if (w.step <= ic) out.push(w);
  return out;
}

// The one to show: the latest warning, or the latest note when there is no
// warning, so a note can never hide a mistake.
function warningToShow286() {
  let ws = warningsUpToNow286();
  for (let i = ws.length - 1; i >= 0; i--) if (ws[i].kind !== 'read') return ws[i];
  return ws.length ? ws[ws.length - 1] : null;
}
