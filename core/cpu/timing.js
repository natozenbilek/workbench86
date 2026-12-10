// ============================================================
// workbench86 CPU Timing: 80286 clock count and elapsed time
// ============================================================
// Counts the 80286 processor clocks of each executed instruction, so the page
// can show how long a program would take on the board. The counts are the real
// address mode column of the instruction set summary in the 80C286 datasheet
// (Renesas FN2947, Rev.3.00, 2008, pages 50 to 62). That table assumes no wait
// states, an instruction already fetched and no exceptions; the datasheet adds
// that real programs average about 5% more. The time is the clock count divided
// by the processor clock, which the page lets you choose: the board's clock has
// not been confirmed yet.
//
// Rules taken from the datasheet notes (page 50):
//   - Two counts (register, memory): the memory one applies when mod != 11.
//   - Add one clock when the offset sums three elements: base + index + disp.
//     Page 50 marks that rule with an asterisk, which the table itself never
//     uses; the memory forms carry "(Note 59)" in its place, and page 65's
//     note 59 is the unrelated effective address footnote. The rule is applied
//     to every form so marked.
//   - n is the number of times repeated (REP strings, shift counts).
//   - m is the number of bytes of the next instruction (control transfers).
// NEG's real mode cell on page 54 shows only 2; NOT, its neighbour, is 2 and 7,
// and NEG is counted the same way.
// INT 28H is served by the simulator, not by monitor code, so its body is not
// counted: the call counts as INT and IRET, and WT1MS, WTNMS and TONE add the
// time they wait (waitMs286). A hardware interrupt is counted like INT n.
//
// The engine is not changed. This file wraps execOne() and checkInterrupts(),
// so it must load after core/cpu/exec.js and core/io/state.js.

// Reads memory without going through rb(), so that looking ahead at the next
// instruction is never mistaken for a read by the program (core/cpu/warnings.js
// watches rb() and rw() while an instruction runs).
function peek286(addr) { return mem[addr & 0xFFFFF]; }

// A segment override, LOCK or REP prefix byte.
function isPrefix286(op) {
  return op === 0x26 || op === 0x2E || op === 0x36 || op === 0x3E ||
         op === 0xF0 || op === 0xF2 || op === 0xF3;
}

// Length in bytes of the instruction at cs:ip, prefixes included. Used for m
// and to tell a taken branch from a fall through.
function instrLen286(cs, ip) {
  let n = 0, op;
  for (;;) {
    op = peek286(pa(cs, (ip + n) & 0xFFFF));
    if (n < 15 && isPrefix286(op)) { n++; continue; }
    break;
  }
  n++;                                              // the opcode
  let modrmAt = -1, imm = 0;
  if (op < 0x40 && (op & 7) < 4 && op !== 0x0F) modrmAt = n;              // ALU r/m forms
  else if (op < 0x40 && (op & 7) === 4) imm = 1;                          // ALU AL,imm8
  else if (op < 0x40 && (op & 7) === 5) imm = 2;                          // ALU AX,imm16
  else if (op === 0x0F) { n++; modrmAt = n; }                             // 80286 system ops
  else if (op === 0x62 || (op >= 0x84 && op <= 0x8F) || op === 0xC4 || op === 0xC5 ||
           (op >= 0xD0 && op <= 0xD3) || (op >= 0xD8 && op <= 0xDF) || op === 0xFE || op === 0xFF) modrmAt = n;
  else if (op === 0x69 || op === 0x81 || op === 0xC7) { modrmAt = n; imm = 2; }
  else if (op === 0x6B || op === 0x80 || op === 0x82 || op === 0x83 || op === 0xC0 || op === 0xC1 || op === 0xC6) { modrmAt = n; imm = 1; }
  else if (op === 0xF6 || op === 0xF7) modrmAt = n;                       // TEST adds an immediate
  else if (op === 0x6A || op === 0xA8 || (op >= 0x70 && op <= 0x7F) || (op >= 0xB0 && op <= 0xB7) ||
           op === 0xCD || op === 0xD4 || op === 0xD5 || (op >= 0xE0 && op <= 0xE7) || op === 0xEB) imm = 1;
  else if (op === 0x68 || op === 0xA9 || (op >= 0xA0 && op <= 0xA3) || (op >= 0xB8 && op <= 0xBF) ||
           op === 0xC2 || op === 0xCA || op === 0xE8 || op === 0xE9) imm = 2;
  else if (op === 0xC8) imm = 3;
  else if (op === 0x9A || op === 0xEA) imm = 4;
  if (modrmAt >= 0) {
    let modrm = peek286(pa(cs, (ip + modrmAt) & 0xFFFF));
    let mod = modrm >> 6, rm = modrm & 7, reg = (modrm >> 3) & 7;
    n++;
    if (mod === 1) n += 1;
    else if (mod === 2 || (mod === 0 && rm === 6)) n += 2;
    if ((op === 0xF6 || op === 0xF7) && reg < 2) imm = op === 0xF6 ? 1 : 2;
  }
  return n + imm;
}

// Clocks for one instruction. b holds its bytes from the first prefix on.
// x = { taken, n, m } as measured around the execution.
function clocks286(b, x) {
  let i = 0, rep = false;
  while (i < b.length - 1 && isPrefix286(b[i])) {
    if (b[i] === 0xF2 || b[i] === 0xF3) rep = true;
    i++;
  }
  let op = b[i], modrm = b[i + 1], mod = modrm >> 6, rm = modrm & 7, reg = (modrm >> 3) & 7;
  let mem = mod !== 3;
  // r/m form: register count, memory count (+1 for base + index + displacement)
  let rmc = (r, m) => mem ? m + ((mod === 1 || mod === 2) && rm < 4 ? 1 : 0) : r;
  let m = x.m, taken = x.taken, n = x.n;

  // ADD OR ADC SBB AND SUB XOR CMP: opcode rows 0-5 of 00H-3FH
  if (op < 0x40 && (op & 7) < 6) {
    if ((op & 7) >= 4) return 3;                                         // acc,imm
    if (op === 0x3A || op === 0x3B) return rmc(2, 6);                    // CMP reg,r/m
    return rmc(2, 7);                                                    // r/m,reg and reg,r/m
  }
  switch (op) {
    case 0x06: case 0x0E: case 0x16: case 0x1E: return 3;              // PUSH seg
    case 0x07: case 0x17: case 0x1F: return 5;                         // POP seg
    case 0x27: case 0x2F: case 0x37: case 0x3F: return 3;              // DAA DAS AAA AAS
    case 0x60: return 17;                                              // PUSHA
    case 0x61: return 19;                                              // POPA
    case 0x62: return rmc(13, 13);                                     // BOUND
    case 0x68: case 0x6A: return 3;                                    // PUSH imm
    case 0x69: case 0x6B: return rmc(21, 24);                          // IMUL r,r/m,imm
    case 0x6C: case 0x6D: case 0x6E: case 0x6F: return rep ? 5 + 4 * n : 5;   // INS OUTS
    case 0x80: case 0x81: case 0x82: case 0x83: return reg === 7 ? rmc(3, 6) : rmc(3, 7);
    case 0x84: case 0x85: return rmc(2, 6);                            // TEST r/m,reg
    case 0x86: case 0x87: return rmc(3, 5);                            // XCHG r/m,reg
    case 0x88: case 0x89: return rmc(2, 3);                            // MOV r/m,reg
    case 0x8A: case 0x8B: return rmc(2, 5);                            // MOV reg,r/m
    case 0x8C: return rmc(2, 3);                                       // MOV r/m,seg
    case 0x8D: return rmc(3, 3);                                       // LEA
    case 0x8E: return rmc(2, 5);                                       // MOV seg,r/m
    case 0x8F: return rmc(5, 5);                                       // POP r/m
    case 0x98: case 0x99: return 2;                                    // CBW CWD
    case 0x9A: return 13 + m;                                          // CALL far
    case 0x9B: return 3;                                               // WAIT
    case 0x9C: return 3;                                               // PUSHF
    case 0x9D: return 5;                                               // POPF
    case 0x9E: case 0x9F: return 2;                                    // SAHF LAHF
    case 0xA0: case 0xA1: return 5;                                    // MOV acc,mem
    case 0xA2: case 0xA3: return 3;                                    // MOV mem,acc
    case 0xA4: case 0xA5: return rep ? 5 + 4 * n : 5;                  // MOVS
    case 0xA6: case 0xA7: return rep ? 5 + 9 * n : 8;                  // CMPS
    case 0xA8: case 0xA9: return 3;                                    // TEST acc,imm
    case 0xAA: case 0xAB: return rep ? 4 + 3 * n : 3;                  // STOS
    case 0xAC: case 0xAD: return rep ? 5 + 4 * n : 5;                  // LODS
    case 0xAE: case 0xAF: return rep ? 5 + 8 * n : 7;                  // SCAS
    case 0xC0: case 0xC1: case 0xD2: case 0xD3: return rmc(5 + n, 8 + n);   // shift by count or CL
    case 0xD0: case 0xD1: return rmc(2, 7);                            // shift by 1
    case 0xC2: case 0xC3: return 11 + m;                               // RET near
    case 0xCA: case 0xCB: return 15 + m;                               // RET far
    case 0xC4: case 0xC5: return rmc(7, 7);                            // LES LDS
    case 0xC6: case 0xC7: return rmc(2, 3);                            // MOV r/m,imm
    case 0xC8: { let L = b[i + 3] & 0x1F; return L === 0 ? 11 : L === 1 ? 15 : 16 + 4 * (L - 1); }   // ENTER
    case 0xC9: return 5;                                               // LEAVE
    case 0xCC: return 23 + m;                                          // INT 3
    case 0xCD: return 23 + m;                                          // INT n (INT 28H: see timedExecOne)
    case 0xCE: return taken ? 24 + m : 3;                              // INTO
    case 0xCF: return 17 + m;                                          // IRET
    case 0xD4: return 16;                                              // AAM
    case 0xD5: return 14;                                              // AAD
    case 0xD7: return 5;                                               // XLAT
    case 0xE0: case 0xE1: case 0xE2: case 0xE3: return taken ? 8 + m : 4;   // LOOPNZ LOOPZ LOOP JCXZ
    case 0xE4: case 0xE5: case 0xEC: case 0xED: return 5;              // IN
    case 0xE6: case 0xE7: case 0xEE: case 0xEF: return 3;              // OUT
    case 0xE8: case 0xE9: case 0xEB: return 7 + m;                     // CALL near, JMP near/short
    case 0xEA: return 11 + m;                                          // JMP far
    case 0xF4: return 2;                                               // HLT
    case 0xF5: case 0xF8: case 0xF9: case 0xFC: case 0xFD: case 0xFB: return 2;   // CMC CLC STC CLD STD STI
    case 0xFA: return 3;                                               // CLI
    case 0xF6: case 0xF7: {
      let w = op & 1;
      switch (reg) {
        case 0: case 1: return rmc(3, 6);                              // TEST r/m,imm
        case 2: case 3: return rmc(2, 7);                              // NOT NEG
        case 4: case 5: return w ? rmc(21, 24) : rmc(13, 16);          // MUL IMUL
        case 6: return w ? rmc(22, 25) : rmc(14, 17);                  // DIV
        case 7: return w ? rmc(25, 28) : rmc(17, 20);                  // IDIV
      }
      return 0;
    }
    case 0xFE: return reg < 2 ? rmc(2, 7) : 0;                         // INC DEC r/m8
    case 0xFF:
      switch (reg) {
        case 0: case 1: return rmc(2, 7);                              // INC DEC r/m16
        case 2: return rmc(7, 11) + m;                                 // CALL near indirect
        case 3: return rmc(16, 16) + m;                                // CALL far indirect
        case 4: return rmc(7, 11) + m;                                 // JMP near indirect
        case 5: return rmc(15, 15) + m;                                // JMP far indirect
        case 6: return rmc(3, 5);                                      // PUSH r/m
      }
      return 0;
  }
  if (op >= 0x40 && op <= 0x4F) return 2;                              // INC DEC reg
  if (op >= 0x50 && op <= 0x57) return 3;                              // PUSH reg
  if (op >= 0x58 && op <= 0x5F) return 5;                              // POP reg
  if (op >= 0x70 && op <= 0x7F) return taken ? 7 + m : 3;              // Jcc
  if (op >= 0x90 && op <= 0x97) return 3;                              // XCHG AX,reg (90 is NOP)
  if (op >= 0xB0 && op <= 0xBF) return 2;                              // MOV reg,imm
  return 0;                                                            // not an 80286 real mode instruction
}

// The counters clk286 and waitMs286 live in core/cpu/core.js next to cy and
// ic, are reset with them and travel in the step snapshots.
let timing286Start = null;

// checkInterrupts() runs first in execOne(). Wrapping it marks where the
// instruction about to run starts, after any interrupt has been taken.
const checkInterrupts286 = checkInterrupts;
checkInterrupts = function() {
  let sp = SP;
  checkInterrupts286();
  // Taking an interrupt pushes FLAGS, CS and IP; SP shows it even when the
  // vector points back at the interrupted instruction.
  if (SP !== sp) clk286 += 23 + instrLen286(CS, IP);   // like INT n
  if (!timing286Start) return;
  let b = [];
  for (let k = 0; k < 16; k++) b.push(peek286(pa(CS, (IP + k) & 0xFFFF)));
  timing286Start = { cs: CS, ip: IP, b, len: instrLen286(CS, IP), cx: CX, cl: CX & 0xFF, ah: AX >> 8, bx: BX, sp: SP, flags: FLAGS };
};

// Whether a conditional transfer is taken, from the flags and CX it saw before
// it ran. Comparing IP with the fall-through address is not enough: a jump to
// the very next instruction lands there too.
function condTaken286(op, flags, cx) {
  let cf = flags & 0x0001, pf = (flags >> 2) & 1, zf = (flags >> 6) & 1, sf = (flags >> 7) & 1, of = (flags >> 11) & 1;
  if (op >= 0x70 && op <= 0x7F) {
    let c = op & 0x0E, r;
    if (c === 0x0) r = of;                  // JO
    else if (c === 0x2) r = cf;             // JB
    else if (c === 0x4) r = zf;             // JZ
    else if (c === 0x6) r = cf | zf;        // JBE
    else if (c === 0x8) r = sf;             // JS
    else if (c === 0xA) r = pf;             // JP
    else if (c === 0xC) r = sf ^ of;        // JL
    else r = (sf ^ of) | zf;                // JLE
    return (op & 1) ? !r : !!r;
  }
  let left = (cx - 1) & 0xFFFF;
  if (op === 0xE2) return left !== 0;                  // LOOP
  if (op === 0xE1) return left !== 0 && !!zf;          // LOOPZ
  if (op === 0xE0) return left !== 0 && !zf;           // LOOPNZ
  if (op === 0xE3) return cx === 0;                    // JCXZ
  if (op === 0xCE) return !!of;                        // INTO
  return false;
}

const execOne286 = execOne;
execOne = function() {
  if (halt) return execOne286();
  timing286Start = {};
  execOne286();
  let s = timing286Start;
  timing286Start = null;
  if (!s || !s.b) return;
  // An opcode the simulator does not run stops the program; it takes no time.
  if (/^\?\?\?/.test(curInstr) || /Unimplemented/.test(curDesc)) return;
  let b = s.b, i = 0;
  while (i < 15 && isPrefix286(b[i])) i++;
  let op = b[i];
  // Conditional transfers decide from their condition; every other instruction
  // counts as a transfer when CS:IP did not end at the next instruction. The
  // unconditional ones (CALL, JMP, RET, IRET) take m from where they landed
  // even when that is the next instruction.
  let conditional = (op >= 0x70 && op <= 0x7F) || (op >= 0xE0 && op <= 0xE3) || op === 0xCE;
  let alwaysJumps = op === 0xE8 || op === 0xE9 || op === 0xEB || op === 0xEA || op === 0x9A ||
                    op === 0xC2 || op === 0xC3 || op === 0xCA || op === 0xCB || op === 0xCF ||
                    (op === 0xFF && ((b[i + 1] >> 3) & 7) >= 2 && ((b[i + 1] >> 3) & 7) <= 5);
  let fallCS = s.cs, fallIP = (s.ip + s.len) & 0xFFFF;
  let taken = conditional ? condTaken286(op, s.flags, s.cx)
            : alwaysJumps || CS !== fallCS || IP !== fallIP;
  let n = 0;
  if (op === 0xD2 || op === 0xD3) n = s.cl & 0x1F;
  else if (op === 0xC0 || op === 0xC1) {
    let mod = b[i + 1] >> 6, rm = b[i + 1] & 7;
    let disp = mod === 1 ? 1 : (mod === 2 || (mod === 0 && rm === 6)) ? 2 : 0;
    n = b[i + 2 + disp] & 0x1F;
  }
  else n = (s.cx - CX) & 0xFFFF;                     // REP iterations
  let m = taken ? instrLen286(CS, IP) : 0;
  if (op === 0xCD && b[i + 1] === 0x28) {
    // Served by the simulator: count the INT and the monitor's IRET back to
    // the next instruction, not the monitor's own code. EXIT does not return.
    let next = instrLen286(CS, IP);
    clk286 += s.ah === 0x04 ? 23 : (23 + next) + (17 + next);
    if (s.ah === 0x0F) waitMs286 += 1;                 // WT1MS
    else if (s.ah === 0x10) waitMs286 += s.bx;         // WTNMS
    else if (s.ah === 0x15) waitMs286 += s.cx;         // TONE (simulator only)
    return;
  }
  // INT n with no vector set does nothing in the simulator (nothing pushed).
  if ((op === 0xCD || op === 0xCC) && SP === s.sp) return;
  clk286 += clocks286(b.slice(0, i + 8), { taken, n, m });
};
