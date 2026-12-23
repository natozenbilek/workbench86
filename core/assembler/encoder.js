// Assembler: Instruction encoding

// The string instructions, alone or after a REP prefix.
const STRING_OP_BYTES = {
  'MOVSB':[0xA4],'MOVSW':[0xA5],'STOSB':[0xAA],'STOSW':[0xAB],
  'LODSB':[0xAC],'LODSW':[0xAD],'CMPSB':[0xA6],'CMPSW':[0xA7],
  'SCASB':[0xAE],'SCASW':[0xAF]
};
// The REP prefixes, which go before those alone.
const REP_PREFIXES = {'REP':0xF3,'REPE':0xF3,'REPZ':0xF3,'REPNE':0xF2,'REPNZ':0xF2};
// The instructions with no operands (RET, AAM and AAD may take one).
const SIMPLE_OPS = {
  'NOP':[0x90],'RET':[0xC3],'IRET':[0xCF],'HLT':[0xF4],
  'CLI':[0xFA],'STI':[0xFB],'CLC':[0xF8],'STC':[0xF9],'CMC':[0xF5],
  'CLD':[0xFC],'STD':[0xFD],
  'PUSHA':[0x60],'POPA':[0x61],'PUSHF':[0x9C],'POPF':[0x9D],
  ...STRING_OP_BYTES,
  'CBW':[0x98],'CWD':[0x99],
  'XLAT':[0xD7],'XLATB':[0xD7],'LAHF':[0x9F],'SAHF':[0x9E],
  'DAA':[0x27],'DAS':[0x2F],'AAA':[0x37],'AAS':[0x3F],
  'AAM':[0xD4,0x0A],'AAD':[0xD5,0x0A]
};
// The conditional jumps, and those on CX.
const JCC_OPS = {'JO':0x70,'JNO':0x71,'JB':0x72,'JC':0x72,'JNAE':0x72,'JNB':0x73,'JNC':0x73,'JAE':0x73,
  'JZ':0x74,'JE':0x74,'JNZ':0x75,'JNE':0x75,'JBE':0x76,'JNA':0x76,'JA':0x77,'JNBE':0x77,
  'JS':0x78,'JNS':0x79,'JP':0x7A,'JPE':0x7A,'JNP':0x7B,'JPO':0x7B,'JL':0x7C,'JNGE':0x7C,'JGE':0x7D,'JNL':0x7D,
  'JLE':0x7E,'JNG':0x7E,'JG':0x7F,'JNLE':0x7F};
const LOOP_OPS = {'LOOPNZ':0xE0,'LOOPNE':0xE0,'LOOPZ':0xE1,'LOOPE':0xE1,'LOOP':0xE2,'JCXZ':0xE3};

function assembleInstruction(text, addr, defs, lbls, ln) {
  text = text.trim();
  if (!text) return {err:'Empty instruction'};

  let spIdx = text.search(/\s/);
  let mn, operandStr;
  if (spIdx === -1) { mn = text; operandStr = ''; }
  else { mn = text.slice(0, spIdx); operandStr = text.slice(spIdx).trim(); }
  mn = mn.toUpperCase();

  // LOCK goes before any instruction but a jump or a call, REP included. The
  // instruction keeps the line's address, which $ in its operands means.
  if (mn === 'LOCK') {
    let inner = (operandStr.match(/^\w+/) || [''])[0].toUpperCase();
    if (!inner || inner === 'LOCK') return {err: 'LOCK goes before an instruction, on the same line'};
    if (inner === 'JMP' || inner === 'CALL' || JCC_OPS[inner] || LOOP_OPS[inner]) return {err: `LOCK does not go before ${inner}`};
    let r = assembleInstruction(operandStr, addr, defs, lbls, ln);
    return r.err ? r : {bytes: [0xF0, ...r.bytes]};
  }

  if (REP_PREFIXES[mn]) {
    let prefixByte = REP_PREFIXES[mn];
    let innerMn = operandStr.trim().toUpperCase();
    let innerBytes = STRING_OP_BYTES[innerMn];
    if (innerBytes) return {bytes: [prefixByte, ...innerBytes]};
    return {err: `${mn} requires a string instruction (MOVSB/STOSB/etc.)`};
  }

  let operands = splitOperands(operandStr);

  try {
    return encodeInstruction(mn, operands, addr, defs, lbls);
  } catch(e) {
    return {err: (e && e.message) || String(e)};
  }
}

function splitOperands(s) {
  if (!s.trim()) return [];
  let parts = [], depth = 0, cur = '', inQ = false, qc = '';
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (inQ) { cur += c; if (c === qc) inQ = false; continue; }
    if (c === "'" || c === '"') { cur += c; inQ = true; qc = c; continue; }
    if (c === '[') { depth++; cur += c; continue; }
    if (c === ']') { depth--; cur += c; continue; }
    if (c === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

// How many operands each mnemonic takes. A line with more or fewer is an error:
// ADD AX,BX,CX is not ADD AX,BX.
const OPERAND_COUNTS = {
  INT:[1,1], PUSH:[1,1], POP:[1,1], INC:[1,1], DEC:[1,1], NOT:[1,1], NEG:[1,1],
  MUL:[1,1], DIV:[1,1], IDIV:[1,1], IMUL:[1,3], JMP:[1,1], CALL:[1,1],
  IN:[2,2], OUT:[2,2], MOV:[2,2], ADD:[2,2], OR:[2,2], ADC:[2,2], SBB:[2,2],
  AND:[2,2], SUB:[2,2], XOR:[2,2], CMP:[2,2], TEST:[2,2], LEA:[2,2], XCHG:[2,2],
  ROL:[1,2], ROR:[1,2], RCL:[1,2], RCR:[1,2], SHL:[1,2], SAL:[1,2], SHR:[1,2], SAR:[1,2]
};
// Every mnemonic the assembler takes, read from the tables above: an
// instruction added to one of them is known everywhere that asks (a label
// without a colon before it, the editor's colours and completion).
const MNEMONICS = new Set(['LOCK', ...[REP_PREFIXES, SIMPLE_OPS, JCC_OPS, LOOP_OPS, OPERAND_COUNTS].flatMap(t => Object.keys(t))]);
function isInstruction(tok) { return MNEMONICS.has((tok || '').toUpperCase()); }
function operandCountError(mn, n, min, max) {
  if (n >= min && n <= max) return null;
  const words = ['no operands', 'one operand', 'two operands', 'three operands'];
  let want = min === max ? words[min] : (min === 1 && max === 2 ? 'one or two operands' : 'one to three operands');
  return `${mn} takes ${want}, not ${n}`;
}

function encodeInstruction(mn, operands, addr, defs, lbls) {
  if (SIMPLE_OPS[mn]) {
    let ops = operands.filter(o => o.trim());
    // RET/AAM/AAD are the only ones here that take an operand; every other
    // mnemonic must reject one instead of silently discarding it.
    let optImm = (mn === 'RET' || mn === 'AAM' || mn === 'AAD');
    if (ops.length === 1 && optImm) {
      let v = resolveImm(ops[0], defs, lbls, addr);
      if (mn === 'RET') return {bytes: [0xC2, v & 0xFF, (v >> 8) & 0xFF]};
      return {bytes: [mn === 'AAM' ? 0xD4 : 0xD5, checkFits(v, 8, 'The base', ops[0])]};
    }
    if (ops.length) return {err: optImm ? `${mn} takes at most one immediate operand` : `${mn} takes no operands`};
    return {bytes: SIMPLE_OPS[mn].slice()};   // a fresh array per line, as before STRING_OP_BYTES was shared
  }

  let counts = OPERAND_COUNTS[mn];
  if (counts) {
    let cerr = operandCountError(mn, operands.length, counts[0], counts[1]);
    if (cerr) return {err: cerr};
  }

  if (mn === 'INT') {
    let v = resolveImm(operands[0], defs, lbls, addr);
    return {bytes: [0xCD, checkFits(v, 8, 'The interrupt number', operands[0])]};
  }

  if (mn === 'PUSH' || mn === 'POP') {
    let r16 = parseReg16(operands[0]);
    if (r16 !== -1) return {bytes: [mn === 'PUSH' ? 0x50 + r16 : 0x58 + r16]};
    let op = parseOperand(operands[0], defs, lbls, addr);
    if (op && op.type === 'seg') {
      // PUSH ES/CS/SS/DS = 06/0E/16/1E, POP ES/SS/DS = 07/17/1F. The 8086 has no POP CS.
      if (mn === 'POP' && op.reg === 1) return {err: 'POP CS is not a valid 8086 instruction'};
      return {bytes: [(mn === 'PUSH' ? 0x06 : 0x07) | (op.reg << 3)]};
    }
    if (op && op.type === 'mem') {
      // PUSH r/m16 = FF /6, POP r/m16 = 8F /0
      let modrm = encodeModRM(mn === 'PUSH' ? 6 : 0, op);
      return {bytes: [...segPrefixBytes(op), mn === 'PUSH' ? 0xFF : 0x8F, ...modrm]};
    }
    return {err: `Bad operand for ${mn}`};
  }

  if (mn === 'INC' || mn === 'DEC') {
    let r16 = parseReg16(operands[0]);
    if (r16 !== -1) return {bytes: [mn === 'INC' ? 0x40 + r16 : 0x48 + r16]};
    let r8 = parseReg8(operands[0]);
    if (r8 !== -1) return {bytes: [mn === 'INC' ? 0xFE : 0xFE, 0xC0 | (mn === 'INC' ? 0 : 8) | r8]};
    let op = parseOperand(operands[0], defs, lbls, addr);
    if (op && op.type === 'mem') {
      let wide = op.wide !== undefined ? op.wide : 1;
      let modrm = encodeModRM(mn === 'INC' ? 0 : 1, op);
      return {bytes: [...segPrefixBytes(op), wide ? 0xFF : 0xFE, ...modrm]};
    }
    return {err: needRegOrMem(mn, operands[0])};
  }

  // JMP SHORT L is the jump of two bytes, an error where L is out of its reach.
  // SHORT with nothing after it is a label of that name.
  let short = mn === 'JMP' ? /^SHORT\s+(.+)$/i.exec(operands[0]) : null;
  let rel8 = JCC_OPS[mn] || LOOP_OPS[mn] || (short ? 0xEB : 0);
  if (rel8) {
    let cerr = operandCountError(mn, operands.length, 1, 1);
    if (cerr) return {err: cerr};
    let name = short ? short[1] : operands[0], target = resolveLabel(name, defs, lbls);
    if (target === null) return {err: `Unknown label ${name}`};
    let disp = target - (addr + 2);
    if (disp < -128 || disp > 127) return {err: LOOP_OPS[mn] ? 'Loop too far' : `Branch too far (${disp})`};
    return {bytes: [rel8, disp & 0xFF]};
  }

  if (mn === 'JMP') {
    let target = resolveLabel(operands[0], defs, lbls);
    if (target !== null) {
      let disp = target - (addr + 2);
      if (disp >= -128 && disp <= 127) return {bytes: [0xEB, disp & 0xFF]};
      disp = target - (addr + 3);
      return {bytes: [0xE9, disp & 0xFF, (disp >> 8) & 0xFF]};
    }
    return assembleIndirect(mn, operands[0], defs, lbls, addr);
  }

  if (mn === 'CALL') {
    let target = resolveLabel(operands[0], defs, lbls);
    if (target !== null) {
      let disp = target - (addr + 3);
      return {bytes: [0xE8, disp & 0xFF, (disp >> 8) & 0xFF]};
    }
    return assembleIndirect(mn, operands[0], defs, lbls, addr);
  }

  if (mn === 'IN' || mn === 'OUT') {
    // The data goes through AL or AX only, and the port is DX or a number up
    // to 255: IN BL,80H is an error, not a read into AL.
    let isIn = mn === 'IN';
    let accStr = (isIn ? operands[0] : operands[1]).trim();
    let portStr = (isIn ? operands[1] : operands[0]).trim();
    let acc = /^AL$/i.test(accStr) ? 0 : (/^AX$/i.test(accStr) ? 1 : -1);
    if (acc === -1) return {err: isIn ? `IN reads into AL or AX, not ${accStr}` : `OUT sends AL or AX, not ${accStr}`};
    if (/^DX$/i.test(portStr)) return {bytes: [isIn ? (acc ? 0xED : 0xEC) : (acc ? 0xEF : 0xEE)]};
    if (isAnyReg(portStr)) return {err: `The port of ${mn} is DX or a number from 0 to 255, not ${portStr}`};
    let port = resolveImm(portStr, defs, lbls, addr);
    if (!fitsBits(port, 8)) return {err: `Port ${portStr} (= ${port}) is above 255: put it in DX and write ${isIn ? 'IN ' + accStr + ',DX' : 'OUT DX,' + accStr}`};
    return {bytes: [isIn ? (acc ? 0xE5 : 0xE4) : (acc ? 0xE7 : 0xE6), port & 0xFF]};
  }

  if (mn === 'MOV') {
    let dst = parseOperand(operands[0], defs, lbls, addr);
    let src = parseOperand(operands[1], defs, lbls, addr);
    if (!dst || !src) return {err:'Bad MOV operands: '+operands.join(', ')};
    return assembleMOV(dst, src, defs, lbls, addr);
  }

  const aluMap = {'ADD':0,'OR':1,'ADC':2,'SBB':3,'AND':4,'SUB':5,'XOR':6,'CMP':7};
  if (aluMap[mn] !== undefined || mn === 'TEST') {
    let dst = parseOperand(operands[0], defs, lbls, addr);
    let src = parseOperand(operands[1], defs, lbls, addr);
    if (!dst || !src) return {err: `Bad ${mn} operands`};
    // The first operand is a register or memory. A constant or a segment register
    // there is an error; encoded as it stands it would be [BX+SI], so ADD COUNT,1
    // for a variable COUNT would add to the word at [BX+SI].
    if (dst.type !== 'reg16' && dst.type !== 'reg8' && dst.type !== 'mem') return {err: needRegOrMem(mn, operands[0], operands[1])};
    return mn === 'TEST' ? assembleTEST(dst, src) : assembleALU(mn, aluMap[mn], dst, src);
  }

  if (['MUL','IMUL','DIV','IDIV','NOT','NEG'].includes(mn)) {
    if (mn === 'IMUL' && operands.length > 1) return assembleIMUL3(operands, defs, lbls, addr);
    let op = parseOperand(operands[0], defs, lbls, addr);
    if (!op || (op.type !== 'reg16' && op.type !== 'reg8' && op.type !== 'mem')) return {err: needRegOrMem(mn, operands[0])};
    let grp = {MUL:4,IMUL:5,DIV:6,IDIV:7,NOT:2,NEG:3}[mn];
    // BYTE PTR picks the byte form: op.wide is 0 then, which op.wide||1 would lose.
    let wide = (op.type==='reg16')?1:(op.type==='reg8'?0:(op.wide!==undefined?op.wide:1));
    if (op.type==='reg16'||op.type==='reg8') return {bytes:[wide?0xF7:0xF6, 0xC0|(grp<<3)|op.reg]};
    let modrm = encodeModRM(grp, op);
    return {bytes: [...segPrefixBytes(op), wide ? 0xF7 : 0xF6, ...modrm]};
  }

  const shiftMap = {'ROL':0,'ROR':1,'RCL':2,'RCR':3,'SHL':4,'SAL':4,'SHR':5,'SAR':7};
  if (shiftMap[mn] !== undefined) {
    let op = parseOperand(operands[0], defs, lbls, addr);
    if (!op || (op.type !== 'reg16' && op.type !== 'reg8' && op.type !== 'mem')) return {err: needRegOrMem(mn, operands[0], operands[1])};
    let grp = shiftMap[mn];
    let wide = (op.type==='reg16'?1:(op.type==='reg8'?0:(op.wide!==undefined?op.wide:1)));
    let base = wide ? 0xD1 : 0xD0, tail = [];
    if (operands.length > 1) {
      let cnt = operands[1].trim();
      if (/^CL$/i.test(cnt)) base = wide ? 0xD3 : 0xD2;
      else if (isAnyReg(cnt)) return {err: `The count of ${mn} is 1, CL or a number, not ${cnt}`};
      else {
        let n = resolveImm(cnt, defs, lbls, addr);
        if (n < 0 || n > 0xFF) return {err: `Shift count ${n} is outside 0 to 255`};
        // A count other than 1 is the 80186 form C0/C1 with the count as a byte,
        // which the board's 80286 runs.
        if (n !== 1) { base = wide ? 0xC1 : 0xC0; tail = [n]; }
      }
    }
    if (op.type==='reg16'||op.type==='reg8') return {bytes:[base, 0xC0|(grp<<3)|op.reg, ...tail]};
    let modrm = encodeModRM(grp, op);
    return {bytes: [...segPrefixBytes(op), base, ...modrm, ...tail]};
  }

  if (mn === 'LEA') {
    let dst = parseReg16(operands[0]);
    if (dst === -1) return {err: 'LEA needs reg16 dest'};
    let src = parseOperand(operands[1], defs, lbls, addr);
    if (!src || src.type !== 'mem') return {err: 'LEA needs memory src'};
    let modrm = encodeModRM(dst, src);
    return {bytes: [...segPrefixBytes(src), 0x8D, ...modrm]};
  }

  if (mn === 'XCHG') {
    let a = parseOperand(operands[0], defs, lbls, addr), b = parseOperand(operands[1], defs, lbls, addr);
    let isReg = o => o && (o.type === 'reg16' || o.type === 'reg8'), isMem = o => o && o.type === 'mem';
    let bad = !isReg(a) && !isMem(a) ? 0 : !isReg(b) && !isMem(b) ? 1 : -1;
    if (bad >= 0) {
      let t = (operands[bad] || '').trim();
      if (asmLabelNames.has(t.toUpperCase())) return {err: `XCHG swaps with a register or memory: ${t} is an address, so write [${t}]`};
      return {err: 'XCHG takes two registers, or a register and memory'};
    }
    if (isMem(a) && isMem(b)) return {err: 'XCHG cannot swap memory with memory: one of the two must be a register'};
    checkSizes('XCHG', a, b);
    // AX with a word register has a form of one byte.
    if (a.type === 'reg16' && b.type === 'reg16' && (a.reg === 0 || b.reg === 0)) return {bytes: [0x90 + (a.reg || b.reg)]};
    let [reg, rm] = isReg(a) ? [a, b] : [b, a];   // the order does not matter to a swap
    return {bytes: [...segPrefixBytes(rm), reg.type === 'reg16' ? 0x87 : 0x86, ...encodeModRM(reg.reg, rm)]};
  }

  return {err: `Unknown instruction: ${mn}`};
}

// JMP and CALL to the address a word register or a word in memory holds, FF /4
// and FF /2: JMP BX, CALL [BX], CALL TABLE[BX]. Only text written as a register
// or as memory is one; any other is a label the program does not have.
function assembleIndirect(mn, text, defs, lbls, addr) {
  if (!isAnyReg(text) && !/\[|\]|^(?:BYTE|WORD)\s+PTR\b|^[CDES]S\s*:/i.test(text)) return {err: `Unknown label ${text}`};
  let op = parseOperand(text, defs, lbls, addr);
  if (!op || !(op.type === 'reg16' || (op.type === 'mem' && op.wide !== 0))) return {err: `${mn} takes a label, a 16-bit register or a word in memory, not ${text}`};
  return {bytes: [...segPrefixBytes(op), 0xFF, ...encodeModRM(mn === 'JMP' ? 4 : 2, op)]};
}

// IMUL reg16,r/m16,constant and IMUL reg16,constant (the same as
// IMUL reg16,reg16,constant) are 80186 additions, 69 with a word or 6B with a
// sign-extended byte, which the board's 80286 runs. IMUL reg16,r/m16 without a
// constant is an 80386 instruction, so it is an error here.
function assembleIMUL3(operands, defs, lbls, addr) {
  let dst = parseOperand(operands[0], defs, lbls, addr);
  if (!dst || dst.type !== 'reg16') return {err: 'IMUL with more than one operand starts with a 16-bit register'};
  let src = dst;
  if (operands.length === 3) src = parseOperand(operands[1], defs, lbls, addr);
  else {
    let second = parseOperand(operands[1], defs, lbls, addr);
    if (!second || second.type !== 'imm') {
      let a = operands[0].trim(), b = operands[1].trim();
      return {err: `IMUL ${a},${b} is an 80386 instruction, which the board's 80286 does not have: multiply by a number (IMUL ${a},${b},10) or use IMUL ${b}`};
    }
  }
  if (!src || !(src.type === 'reg16' || (src.type === 'mem' && src.wide !== 0))) return {err: 'The second operand of IMUL is a 16-bit register or a word in memory'};
  let imm = parseOperand(operands[operands.length - 1], defs, lbls, addr);
  if (!imm || imm.type !== 'imm') return {err: 'The last operand of IMUL is a number'};
  let v = checkFits(imm.raw, 16, 'Constant', imm.text);
  let sv = (v & 0x8000) ? v - 0x10000 : v;
  let small = sv >= -128 && sv <= 127;
  let modrm = src.type === 'reg16' ? [0xC0 | (dst.reg << 3) | src.reg] : encodeModRM(dst.reg, src);
  let pfx = src.type === 'mem' ? segPrefixBytes(src) : [];
  return {bytes: [...pfx, small ? 0x6B : 0x69, ...modrm, ...(small ? [sv & 0xFF] : [v & 0xFF, (v >> 8) & 0xFF])]};
}

function segPrefixBytes(op) {
  if (!op || op.segOvr === undefined) return [];
  let bpBased = (op.rm === 2 || op.rm === 3 || (op.rm === 6 && op.mod !== 0));
  let defaultSeg = bpBased ? 2 : 3; // SS=2, DS=3
  if (op.segOvr !== defaultSeg) return [segPrefix286(op.segOvr)];
  return [];
}

function encodeModRM(reg, op) {
  let bytes = [];
  if (op.type === 'reg16' || op.type === 'reg8') {
    bytes.push(0xC0 | (reg << 3) | op.reg);
  } else {
    let modrm = (op.mod << 6) | (reg << 3) | op.rm;
    bytes.push(modrm);
    if (op.mod === 0 && op.rm === 6) {
      bytes.push(op.disp & 0xFF, (op.disp >> 8) & 0xFF);
    } else if (op.mod === 1) {
      bytes.push(op.disp & 0xFF);
    } else if (op.mod === 2) {
      bytes.push(op.disp & 0xFF, (op.disp >> 8) & 0xFF);
    }
  }
  return bytes;
}

// MOV encoding
function assembleMOV(dst, src, defs, lbls, addr) {
  if (dst.type === 'seg' && dst.reg === 1) return {err: 'MOV cannot load CS; the 80286 rejects it'};
  checkSizes('MOV', dst, src);
  checkImmFor(dst, src);
  if (dst.type === 'seg') {
    if (src.type === 'reg16') return {bytes: [0x8E, 0xC0 | (dst.reg << 3) | src.reg]};
    if (src.type === 'mem') { let modrm = encodeModRM(dst.reg, src); return {bytes: [...segPrefixBytes(src), 0x8E, ...modrm]}; }
  }
  if (src.type === 'seg') {
    if (dst.type === 'reg16') return {bytes: [0x8C, 0xC0 | (src.reg << 3) | dst.reg]};
    if (dst.type === 'mem') { let modrm = encodeModRM(src.reg, dst); return {bytes: [...segPrefixBytes(dst), 0x8C, ...modrm]}; }
  }
  if (dst.type === 'reg16' && src.type === 'imm') {
    let v = src.val & 0xFFFF;
    return {bytes: [0xB8 + dst.reg, v & 0xFF, (v >> 8) & 0xFF]};
  }
  if (dst.type === 'reg8' && src.type === 'imm') {
    return {bytes: [0xB0 + dst.reg, src.val & 0xFF]};
  }
  if (dst.type === 'reg16' && src.type === 'reg16') return {bytes: [0x8B, 0xC0 | (dst.reg << 3) | src.reg]};
  if (dst.type === 'reg8' && src.type === 'reg8') return {bytes: [0x8A, 0xC0 | (dst.reg << 3) | src.reg]};
  if ((dst.type === 'reg16' || dst.type === 'reg8') && src.type === 'mem') {
    let wide = dst.type === 'reg16' ? 1 : 0;
    if (src.mod === 0 && src.rm === 6 && dst.reg === 0) {
      let pfx = [];
      if (src.segOvr !== undefined && src.segOvr !== 3) pfx.push(segPrefix286(src.segOvr));
      return {bytes: [...pfx, wide ? 0xA1 : 0xA0, src.disp & 0xFF, (src.disp >> 8) & 0xFF]};
    }
    let modrm = encodeModRM(dst.reg, src);
    return {bytes: [...segPrefixBytes(src), wide ? 0x8B : 0x8A, ...modrm]};
  }
  if (dst.type === 'mem' && (src.type === 'reg16' || src.type === 'reg8')) {
    let wide = src.type === 'reg16' ? 1 : 0;
    if (dst.mod === 0 && dst.rm === 6 && src.reg === 0) {
      let pfx = [];
      if (dst.segOvr !== undefined && dst.segOvr !== 3) pfx.push(segPrefix286(dst.segOvr));
      return {bytes: [...pfx, wide ? 0xA3 : 0xA2, dst.disp & 0xFF, (dst.disp >> 8) & 0xFF]};
    }
    let modrm = encodeModRM(src.reg, dst);
    return {bytes: [...segPrefixBytes(dst), wide ? 0x89 : 0x88, ...modrm]};
  }
  if (dst.type === 'mem' && src.type === 'imm') {
    let wide = dst.wide !== undefined ? dst.wide : 1;
    let pfx = segPrefixBytes(dst);   // BP-based: SS is the default, so DS: needs 3E
    let modrm = encodeModRM(0, dst);
    let immBytes = wide ? [src.val & 0xFF, (src.val >> 8) & 0xFF] : [src.val & 0xFF];
    return {bytes: [...pfx, wide ? 0xC7 : 0xC6, ...modrm, ...immBytes]};
  }
  return {err: 'Unsupported MOV combination'};
}

// ALU encoding
function assembleALU(mn, grp, dst, src) {
  checkSizes(mn, dst, src);
  checkImmFor(dst, src);
  if ((dst.type === 'reg8' && dst.reg === 0 || dst.type === 'reg16' && dst.reg === 0) && src.type === 'imm') {
    let wide = dst.type === 'reg16' ? 1 : 0;
    let base = (grp << 3) | 4 | wide;
    if (wide) return {bytes: [base, src.val & 0xFF, (src.val >> 8) & 0xFF]};
    return {bytes: [base, src.val & 0xFF]};
  }
  if (src.type === 'imm') {
    let wide = (dst.type==='reg16')?1:(dst.type==='reg8'?0:(dst.wide!==undefined?dst.wide:1));
    let pfx = (dst.type==='mem') ? segPrefixBytes(dst) : [];
    let modrm;
    if (dst.type==='reg16'||dst.type==='reg8') modrm=[0xC0|(grp<<3)|dst.reg];
    else modrm=encodeModRM(grp, dst);
    let sv = src.val;
    if (wide && sv >= -128 && sv <= 127 && grp !== 1 && grp !== 4 && grp !== 6) {
      return {bytes: [...pfx, 0x83, ...modrm, sv & 0xFF]};
    }
    if (wide) return {bytes: [...pfx, 0x81, ...modrm, sv & 0xFF, (sv >> 8) & 0xFF]};
    return {bytes: [...pfx, 0x80, ...modrm, sv & 0xFF]};
  }
  if ((dst.type==='reg16'||dst.type==='reg8') && (src.type==='mem'||src.type==='reg16'||src.type==='reg8')) {
    let wide = dst.type==='reg16'?1:0;
    let base = (grp<<3)|2|wide;
    if (src.type==='reg16'||src.type==='reg8') return {bytes:[base, 0xC0|(dst.reg<<3)|src.reg]};
    let modrm = encodeModRM(dst.reg, src);
    return {bytes: [...segPrefixBytes(src), base, ...modrm]};
  }
  if (dst.type==='mem'&&(src.type==='reg16'||src.type==='reg8')) {
    let wide = src.type==='reg16'?1:0;
    let base = (grp<<3)|wide;
    let modrm = encodeModRM(src.reg, dst);
    return {bytes: [...segPrefixBytes(dst), base, ...modrm]};
  }
  return {err: `Unsupported ${mn} combination`};
}

// TEST encoding
function assembleTEST(dst, src) {
  checkSizes('TEST', dst, src);
  checkImmFor(dst, src);
  if ((dst.type==='reg8'&&dst.reg===0||dst.type==='reg16'&&dst.reg===0)&&src.type==='imm') {
    let wide=dst.type==='reg16'?1:0;
    if(wide)return{bytes:[0xA9,src.val&0xFF,(src.val>>8)&0xFF]};
    return{bytes:[0xA8,src.val&0xFF]};
  }
  if (src.type==='imm') {
    let wide=(dst.type==='reg16')?1:(dst.type==='reg8'?0:(dst.wide!==undefined?dst.wide:1));
    let pfx = (dst.type==='mem') ? segPrefixBytes(dst) : [];
    let modrm;
    if(dst.type==='reg16'||dst.type==='reg8')modrm=[0xC0|dst.reg];
    else modrm=encodeModRM(0,dst);
    if(wide)return{bytes:[...pfx,0xF7,...modrm,src.val&0xFF,(src.val>>8)&0xFF]};
    return{bytes:[...pfx,0xF6,...modrm,src.val&0xFF]};
  }
  // One form for a register with a register or memory, whichever comes first.
  let isReg = o => o.type === 'reg16' || o.type === 'reg8';
  let [reg, rm] = isReg(src) ? [src, dst] : [dst, src];
  if (isReg(reg) && (isReg(rm) || rm.type === 'mem')) return {bytes: [...segPrefixBytes(rm), reg.type === 'reg16' ? 0x85 : 0x84, ...encodeModRM(reg.reg, rm)]};
  return{err:'Unsupported TEST combination'};
}
