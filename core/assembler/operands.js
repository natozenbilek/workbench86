// ============================================================
// workbench86 Assembler: Operands (registers, constants, memory)
// ============================================================

const SEG_REGS = {'ES':0,'CS':1,'SS':2,'DS':3};

// === RESOLVE HELPERS ===
function resolveLabel(name, defs, lbls) {
  if (!name) return null;
  let u = name.toUpperCase();
  if (lbls[u] !== undefined) return lbls[u];
  if (defs[u] !== undefined) return defs[u];
  // Numeric literal fallback, limited to the number syntax the rest of the
  // assembler uses: decimal digits, or hex digits + H with a leading digit
  // (0FFH / 1A90H / 100). Not parseInt(name, 16): it stops at the first
  // character that is not hex, so a mistyped label such as DONE1 would be 0x0D.
  let hm = u.match(/^([0-9][0-9A-F]*)H$/);
  if (hm) return parseInt(hm[1], 16) & 0xFFFF;
  if (/^[0-9]+$/.test(u)) return parseInt(u, 10) & 0xFFFF;
  return null;
}

// The value of a constant operand, unmasked; the caller checks its range.
function resolveImm(s, defs, lbls, addr) {
  s = (s || '').trim().replace(/,$/, '').trim();
  if (!s) throw asmError('Missing value');
  return evalExpr(s, defs, lbls, addr);
}

function parseReg16(s) {
  if (!s) return -1;
  s = s.toUpperCase().replace(/,/g, '').trim();
  return {'AX':0,'CX':1,'DX':2,'BX':3,'SP':4,'BP':5,'SI':6,'DI':7}[s] ?? -1;
}
function parseReg8(s) {
  if (!s) return -1;
  s = s.toUpperCase().replace(/,/g, '').trim();
  return {'AL':0,'CL':1,'DL':2,'BL':3,'AH':4,'CH':5,'DH':6,'BH':7}[s] ?? -1;
}
function isAnyReg(s) {
  let u = (s || '').trim().toUpperCase();
  return parseReg16(u) !== -1 || parseReg8(u) !== -1 || SEG_REGS[u] !== undefined;
}

// Operand size in bits: 16 or 8 for a register, the size given by BYTE PTR or
// WORD PTR for memory, 0 when nothing fixes it.
function opBits(op) {
  if (!op) return 0;
  if (op.type === 'reg16' || op.type === 'seg') return 16;
  if (op.type === 'reg8') return 8;
  if (op.type === 'mem' && op.wide !== undefined) return op.wide ? 16 : 8;
  return 0;
}
function checkSizes(mn, a, b) {
  let x = opBits(a), y = opBits(b);
  if (x && y && x !== y) throw asmError(`${mn}: one operand is ${x === 8 ? 'a byte' : 'a word'} and the other ${y === 8 ? 'a byte' : 'a word'}`);
}
// Checks a constant against the operand it goes into; memory with no BYTE PTR
// or WORD PTR is a word, as the encoder assembles it.
function checkImmFor(dst, imm) {
  if (!imm || imm.type !== 'imm') return;
  let bits = opBits(dst) || 16;
  let name = (imm.text || '').trim();
  // MOV AL,COLOR where COLOR is a DB variable: a bare label is its address here,
  // and saying so is more use than "does not fit".
  if (!fitsBits(imm.raw, bits) && asmLabelNames.has(name.toUpperCase())) {
    let pc = PATCALLS[name.toUpperCase()];
    if (pc !== undefined) {
      throw asmError(`${name} is a label of this program, which replaces the PATCALLS constant ${name} (${hex8(pc)}H): give the label another name`);
    }
    throw asmError(`${name} is an address, which does not fit in a byte. To read the memory there, write [${name}]`);
  }
  checkFits(imm.raw, bits, 'Constant', imm.text);
}

// The error for a constant where a register or memory is needed. A bare label
// is an address here, so INC COUNT names the number COUNT; say how to write
// the memory there.
function needRegOrMem(mn, text, rest) {
  let t = (text || '').trim(), r = rest ? ',' + rest.trim() : '';
  if (asmLabelNames.has(t.toUpperCase())) {
    return `${mn} needs a register or memory: ${t} is an address, so write ${mn} BYTE PTR [${t}]${r} or ${mn} WORD PTR [${t}]${r}`;
  }
  return `${mn} needs a register or a memory operand`;
}

// === OPERAND PARSING ===
function parseOperand(s, defs, lbls, addr) {
  if (!s) return null;
  s = s.trim().replace(/,$/, '').trim();
  if (!s) return null;

  let r16 = parseReg16(s);
  if (r16 !== -1) return {type:'reg16', reg:r16};
  let r8 = parseReg8(s);
  if (r8 !== -1) return {type:'reg8', reg:r8};
  let sr = SEG_REGS[s.toUpperCase()];
  if (sr !== undefined) return {type:'seg', reg:sr};

  let wide = undefined;
  let ms = s;
  let pm = ms.match(/^(BYTE|WORD)\s+PTR\b\s*/i);
  if (pm) { wide = pm[1].toUpperCase() === 'WORD' ? 1 : 0; ms = ms.slice(pm[0].length); }

  let segOvr = undefined;
  let sm = ms.match(/^(CS|DS|SS|ES)\s*:\s*/i);
  if (sm) { segOvr = SEG_REGS[sm[1].toUpperCase()]; ms = ms.slice(sm[0].length); }
  // ES:BYTE PTR [BX], the override written before the size.
  let pm2 = wide === undefined && ms.match(/^(BYTE|WORD)\s+PTR\b\s*/i);
  if (pm2) { wide = pm2[1].toUpperCase() === 'WORD' ? 1 : 0; ms = ms.slice(pm2[0].length); }

  if (ms.includes('[') || ms.includes(']')) return parseMemOperand(ms, wide, segOvr, defs, lbls, addr);
  if (segOvr !== undefined || wide !== undefined) {
    // BYTE PTR VAR and ES:VAR name the memory at that address, as in MASM.
    if (isAnyReg(ms) || /\b(BX|BP|SI|DI)\b/i.test(ms)) throw asmError(`Put the register in brackets: ${s.replace(ms, '[' + ms + ']')}`);
    return parseMemExpr(ms, wide, segOvr, defs, lbls, addr);
  }

  let raw = evalExpr(s, defs, lbls, addr);
  return {type:'imm', val: raw & 0xFFFF, raw, text: s};
}

// ms split as /^([^\[\]]*)((?:\[[^\[\]]*\]\s*)+)([^\[\]]*)$/ would split it: the text
// before the first [, the [..] groups with the spaces after them, and the rest,
// none of them holding another [ or ]. By hand, because that pattern took
// seconds on a line with many spaces before a stray ].
function memParts(ms) {
  let a = ms.indexOf('['), i = a;
  if (a < 0 || ms.slice(0, a).includes(']')) return null;
  while (ms[i] === '[') {
    let e = ms.indexOf(']', i + 1);
    if (e < 0 || ms.slice(i + 1, e).includes('[')) return null;
    i = e + 1;
    while (i < ms.length && /\s/.test(ms[i])) i++;
  }
  let rest = ms.slice(i);
  if (/[\[\]]/.test(rest)) return null;
  return [ms, ms.slice(0, a), ms.slice(a, i), rest];
}

// [BX+SI+2], [BX][SI+2], TABLE[BX], TABLE[BX][SI], [BX]+2 and [ES:BX] each name
// one address: the parts inside and outside the brackets are added up.
function parseMemOperand(ms, wide, segOvr, defs, lbls, addr) {
  let opens = (ms.match(/\[/g) || []).length, closes = (ms.match(/\]/g) || []).length;
  if (opens > closes) throw asmError(`Missing ] in ${ms}`);
  if (closes > opens) throw asmError(`Missing [ in ${ms}`);
  let m = memParts(ms);
  if (!m) throw asmError(`Cannot read the memory operand ${ms}`);
  let prefix = m[1].trim(), suffix = m[3].trim();
  let groups = m[2].match(/\[[^\[\]]*\]/g).map(g => g.slice(1, -1).trim());
  if (suffix && !/^[+-]/.test(suffix)) throw asmError(`Cannot read the memory operand ${ms}`);
  let inner = groups[0].match(/^(CS|DS|SS|ES)\s*:\s*([\s\S]*)$/i);
  if (inner) {
    if (segOvr !== undefined) throw asmError(`Two segment overrides in ${ms}`);
    segOvr = SEG_REGS[inner[1].toUpperCase()];
    groups[0] = inner[2].trim();
  }
  if (groups.some(g => !g)) throw asmError(`Empty brackets in ${ms}`);
  let expr = [prefix, ...groups].filter(Boolean).join(' + ') + (suffix ? ' ' + suffix : '');
  return parseMemExpr(expr, wide, segOvr, defs, lbls, addr);
}

function parseMemExpr(expr, wide, segOvr, defs, lbls, addr) {
  expr = expr.trim();
  // Split at the + and - outside parentheses. A term that is only a register
  // picks the base or the index; every other term adds to the displacement.
  // The sign is read with its term (-40000|MSG is (-40000)|MSG) and, of two
  // signs in a row, the last one counts, as the old splitter read them.
  let terms = [], cur = '', sign = '+', depth = 0;
  for (let c of expr) {
    if (c === '(') depth++;
    if (c === ')') depth--;
    if ((c === '+' || c === '-') && depth === 0) {
      if (cur.trim()) { terms.push({sign, text: cur.trim()}); cur = ''; }
      sign = c;
      continue;
    }
    cur += c;
  }
  if (cur.trim()) terms.push({sign, text: cur.trim()});
  if (!terms.length) throw asmError('Missing address');

  let base = -1, idx = -1, sum = 0;
  for (let t of terms) {
    if (isAnyReg(t.text)) {
      let u = t.text.toUpperCase(), r = parseReg16(u);
      if (t.sign === '-') throw asmError(`${u} cannot be subtracted in a memory address`);
      if (r === 3 || r === 5) {
        if (base !== -1) throw asmError(`A memory address takes BX or BP, not both: [${expr}]`);
        base = r;
      } else if (r === 6 || r === 7) {
        if (idx !== -1) throw asmError(`A memory address takes SI or DI, not both: [${expr}]`);
        idx = r;
      } else throw asmError(`${u} cannot address memory; use BX, BP, SI or DI`);
      continue;
    }
    let v;
    try { v = evalExpr((t.sign === '-' ? '-' : '') + t.text, defs, lbls, addr); }
    catch (e) {
      if (/^Register /.test(e.message)) throw asmError(`A memory address is BX or BP, plus SI or DI, plus a number: [${expr}] is not`);
      throw e;
    }
    sum += v;
  }
  let disp = sum & 0xFFFF;

  let rm = -1, mod = 0;
  if (base === 3 && idx === 6) rm = 0;
  else if (base === 3 && idx === 7) rm = 1;
  else if (base === 5 && idx === 6) rm = 2;
  else if (base === 5 && idx === 7) rm = 3;
  else if (idx === 6 && base === -1) rm = 4;
  else if (idx === 7 && base === -1) rm = 5;
  else if (base === 5 && idx === -1) { rm = 6; mod = disp === 0 ? 1 : (disp >= -128 && disp <= 127 ? 1 : 2); }
  else if (base === 3 && idx === -1) rm = 7;
  else { rm = 6; mod = 0; }

  if (rm !== 6 || base !== -1) {
    if (disp === 0 && rm !== 6) mod = 0;
    else if (disp >= -128 && disp <= 127 && !(mod === 0 && rm === 6 && base === -1)) mod = 1;
    else mod = 2;
  }

  return {type:'mem', mod, rm, disp, wide, segOvr};
}
