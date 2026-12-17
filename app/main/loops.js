// Loops: the program's loops, for Next iteration and To the loop's end

// A jump back closes a loop: a conditional jump, JMP, LOOP, LOOPZ, LOOPNZ or
// JCXZ to an instruction at or before its own address, its head, from which
// the program can come round to the jump again. The jumps back to one head
// are one loop (PA24 jumps back to ORGAN from more than one place). The loop
// is every instruction on the way round: for each of its jumps back, those
// the program can reach from the head without passing that jump, and come to
// the jump from without passing the head again (so an inner loop is not the
// outer one too, also where the program enters it at its test). A CALL goes on to the instruction
// after it (what it calls is not in the loop), and RET, IRET, HLT and a jump
// through a register or memory go nowhere that is known. So a jump back to an
// error routine that ends with HLT is no loop, and code elsewhere that a loop
// jumps to and that jumps back into it is in the loop. They are read from the
// assembled instructions (asmLines, core/assembler/parser.js), so a loop is
// known before a step is taken, and the editor marks the one IP is in (updLn,
// app/main/editor.js). An imported program has no lines, so no loops. Next
// iteration and To the loop's end are in app/main/sim.js. The idea of stepping
// a loop by its iterations is Cyrus Omar's (app/panels/neteffect.js).
let loopsFor286 = null, loops286 = [];
const LOOP_PREFIX = new Set([0xF0, 0xF2, 0xF3, 0x26, 0x2E, 0x36, 0x3E]);
// Where an instruction can go next: { to: [addresses], out: it may leave by
// a way not known here (RET, IRET, HLT, INT, a jump through a register),
// call: it is a CALL }, and for a jump back, back: its target.
function loopsNext286(al, at) {
  let b = al.bytes, k = 0, next = (al.addr + b.length) & 0xFFFF, to = [], out = false, back = -1;
  while (k < b.length - 1 && LOOP_PREFIX.has(b[k])) k++;
  let op = b[k], rel = null, n = 0, fall = true;
  if (k === 0 && ((op >= 0x70 && op <= 0x7F) || (op >= 0xE0 && op <= 0xE3)) && b.length >= 2) { rel = b[1] << 24 >> 24; n = 2; }
  else if (k === 0 && op === 0xEB && b.length >= 2) { rel = b[1] << 24 >> 24; n = 2; fall = false; }
  else if (k === 0 && op === 0xE9 && b.length >= 3) { rel = (b[1] | b[2] << 8) << 16 >> 16; n = 3; fall = false; }
  else if (op === 0xC3 || op === 0xC2 || op === 0xCB || op === 0xCA || op === 0xCF || op === 0xF4 || op === 0xEA) { fall = false; out = true; }
  else if (op === 0xFF && ((b[k + 1] >> 3) & 7) >= 4 && ((b[k + 1] >> 3) & 7) <= 5) { fall = false; out = true; }
  else if (op === 0xCD || op === 0xCC || op === 0xCE) out = true;   // INT 28H with EXIT ends the program
  let call = op === 0xE8 || op === 0x9A || (op === 0xFF && ((b[k + 1] >> 3) & 7) >= 2 && ((b[k + 1] >> 3) & 7) <= 3);
  if (fall) { if (at.has(next)) to.push(next); else out = true; }
  if (rel !== null) {
    let target = (al.addr + n + rel) & 0xFFFF;
    if (at.has(target)) { to.push(target); if (rel <= -n) back = target; } else out = true;
  }
  return { to, out, back, call };
}
// The loops of the assembled program: { head, jumps (the addresses of the
// jumps back), addrs (its instructions), first and last (those on its first
// and last line), shut (no way out: no jump leaves it, and nothing in it is a
// RET, IRET, HLT, INT or CALL, which may end the program) }. Each search
// stays inside what the backward one found, so a program of thousands of
// loops is read at once.
function loopsFind286() {
  if (loopsFor286 === asmLines) return loops286;
  let at = new Map(), next = new Map(), prev = new Map(), heads = new Map();
  for (let al of asmLines) if (al.bytes && al.bytes.length) at.set(al.addr, al);
  for (let [a, al] of at) {
    let x = loopsNext286(al, at);
    next.set(a, x);
    for (let b of x.to) { if (!prev.has(b)) prev.set(b, []); prev.get(b).push(a); }
    if (x.back >= 0) { if (!heads.has(x.back)) heads.set(x.back, []); heads.get(x.back).push(a); }
  }
  // From a, along map, not going on from the address `stop` and, where it
  // is given, staying inside `within`.
  let reach = (a, map, stop, within) => {
    let seen = new Set([a]), todo = [a];
    while (todo.length) {
      let c = todo.pop();
      if (c === stop) continue;
      for (let b of (map(c) || [])) if (!seen.has(b) && (!within || within.has(b))) { seen.add(b); todo.push(b); }
    }
    return seen;
  };
  loops286 = [];
  for (let [head, js] of heads) {
    let addrs = new Set(), jumps = [];
    for (let j of js) {
      let bwd = reach(j, a => prev.get(a), head);   // what comes to the jump without passing the head
      if (!bwd.has(head)) continue;                  // the program cannot come round to it: no loop
      for (let a of reach(head, a => next.get(a).to, j, bwd)) addrs.add(a);
      jumps.push(j);
    }
    if (!jumps.length) continue;
    let first = head, last = head, shut = true;
    for (let a of addrs) {
      let ln = at.get(a).ln, x = next.get(a);
      if (ln < at.get(first).ln) first = a;
      if (ln > at.get(last).ln) last = a;
      if (x.out || x.call || x.to.some(b => !addrs.has(b))) shut = false;
    }
    loops286.push({ head, jumps: new Set(jumps), addrs, first, last, shut });
  }
  loopsFor286 = asmLines;
  return loops286;
}
// The innermost loop an address is in: the one with the fewest instructions.
function loopAt286(ip) {
  let best = null;
  for (let l of loopsFind286()) if (l.addrs.has(ip) && (!best || l.addrs.size < best.addrs.size)) best = l;
  return best;
}
// The editor lines of a loop, or of a region (app/main/regions.js), as they
// are now (lineNow, app/main/editor.js): a Set, or null where none is left.
function loopLines286(l) {
  let lines = new Set();
  for (let al of asmLines) if (l.addrs.has(al.addr)) { let n = typeof lineNow === 'function' ? lineNow(al.ln) : al.ln; if (n) lines.add(n); }
  return lines.size ? lines : null;
}
