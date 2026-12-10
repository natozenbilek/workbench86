// ============================================================
// workbench86 Assembler: Expressions, numbers, DB and DW lists
// ============================================================
//
// Every number the assembler reads goes through evalExpr: operands, ORG, EQU,
// DB and DW. It returns the value of the whole text or throws an error that
// names what it could not read. The evaluator it replaces handed the text to
// JavaScript and, when JavaScript could not parse it, read the leading hex
// digits instead, so a mistyped name, a binary number or a MASM operator became
// a wrong number without an error. What JavaScript did read is read the same
// way here: its operators and their precedence, its division (rounded down at
// the end) and the numbers it took, so no expression that worked changes value.

// False during the first pass: a name that is not defined yet counts as 0 there,
// because it may be a label further down. Every later pass knows all labels.
let exprFinalPass = true;
// The names the program defines as labels (addresses), not with EQU. Filled
// while assembling, for the error that says to write [NAME].
let asmLabelNames = new Set();

function asmError(msg) { let e = new Error(msg); e.asm = true; return e; }

const EXPR_REGS = new Set(['AX','BX','CX','DX','SP','BP','SI','DI',
  'AL','BL','CL','DL','AH','BH','CH','DH','CS','DS','ES','SS']);

// Binary operators and their precedence; a higher number binds tighter. The
// MASM keywords sit at MASM's levels (SHL with *, AND above OR and XOR), and the
// symbols keep the JavaScript order the README documented (<< below +).
const EXPR_BINOPS = {
  '**': 8,
  '*': 7, '/': 7, '%': 7, 'MOD': 7, 'SHL': 7, 'SHR': 7,
  '+': 6, '-': 6,
  '<<': 5, '>>': 5, '>>>': 5,
  '&': 4, 'AND': 4,
  '^': 3,
  '|': 2, 'OR': 2, 'XOR': 2
};
// NOT is MASM's low-precedence complement: NOT 1+1 is NOT 2.
const EXPR_NOT_OPERAND = 5;
const EXPR_UNSUPPORTED = new Set(['SEG','TYPE','SIZE','LENGTH','THIS','EQ','NE','LT','LE','GT','GE','DUP','PTR','BYTE','WORD']);

function exprTokens(s) {
  let toks = [], i = 0;
  while (i < s.length) {
    let c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1, text = '';
      for (;;) {
        if (j >= s.length) throw asmError(`Missing closing quote in ${s.trim()}`);
        if (s[j] === c) { if (s[j + 1] === c) { text += c; j += 2; continue; } break; }
        text += s[j++];
      }
      toks.push({t: 'chr', v: text}); i = j + 1; continue;
    }
    if (/[0-9]/.test(c)) {
      let m = s.slice(i).match(/^[0-9][0-9A-Za-z]*/)[0];
      toks.push({t: 'num', v: m}); i += m.length; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let m = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/)[0];
      toks.push({t: 'id', v: m}); i += m.length; continue;
    }
    let three = s.substr(i, 3), two = s.substr(i, 2);
    if (three === '>>>') { toks.push({t: 'op', v: three}); i += 3; continue; }
    if (two === '<<' || two === '>>' || two === '**') { toks.push({t: 'op', v: two}); i += 2; continue; }
    if ('+-*/%()&|^~$'.includes(c)) { toks.push({t: c === '$' ? '$' : 'op', v: c}); i++; continue; }
    throw asmError(`Unexpected '${c}' in ${s.trim()}`);
  }
  return toks;
}

// The number forms. Decimal is the default; the forms JavaScript read before
// (0x1F, 0b101, 1E3) and the hex it fell back to (0100, 3F, 1B) keep their value.
function exprNumber(text) {
  let u = text.toUpperCase();
  if (/^0X[0-9A-F]+$/.test(u)) return parseInt(u.slice(2), 16);
  if (/^0B[01]+$/.test(u)) return parseInt(u.slice(2), 2);
  if (/^0O[0-7]+$/.test(u)) return parseInt(u.slice(2), 8);
  if (/^[0-9][0-9A-F]*H$/.test(u)) return parseInt(u.slice(0, -1), 16);
  // A B suffix is binary from four digits on (0101B, 10110110B). Read as hex,
  // as before, those overflowed 16 bits; 1B or 11B stay hex, as they were.
  if (/^[01]{4,}B$/.test(u)) return parseInt(u.slice(0, -1), 2);
  if (/^[0-7]+[OQ]$/.test(u)) return parseInt(u.slice(0, -1), 8);
  if (/^[0-9]+E[0-9]+$/.test(u)) return Number(u);
  // A leading 0 before more digits was hex (0100 is 100H), as the monitor
  // writes addresses.
  if (/^0[0-9]+$/.test(u)) return parseInt(u, 16);
  if (/^[0-9]+$/.test(u)) return parseInt(u, 10);
  // Hex digits without the H, such as 3F, 0D or 1B.
  if (/^[0-9][0-9A-F]*$/.test(u)) return parseInt(u, 16);
  throw asmError(`${text} is not a number`);
}

function exprName(name, defs, lbls) {
  let u = name.toUpperCase();
  if (EXPR_REGS.has(u)) throw asmError(`Register ${u} cannot be part of a number`);
  if (EXPR_UNSUPPORTED.has(u)) throw asmError(`${u} is not supported in an expression`);
  let v = (defs && defs[u] !== undefined) ? defs[u] : (lbls && lbls[u] !== undefined) ? lbls[u] : undefined;
  if (v !== undefined) return v;
  // Hex that starts with a letter, such as FFH or FF, when no such name exists:
  // read as hex before, and kept. Any other unknown name used to become the hex
  // digits it starts with (DELAY was 0DEH); now it is an error.
  if (/^[A-F][0-9A-F]*H?$/.test(u)) return parseInt(u.replace(/H$/, ''), 16);
  if (!exprFinalPass) return 0;
  throw asmError(`Unknown name ${name}`);
}

function exprChars(text) {
  if (text.length === 1) return text.charCodeAt(0);
  if (text.length === 2) return (text.charCodeAt(0) << 8) | text.charCodeAt(1);
  throw asmError(`'${text}' holds ${text.length} characters; a constant holds one or two`);
}

// Returns the value of expr as a plain integer, without masking it to 16 bits:
// the caller knows the operand size and checks the range.
function evalExpr(expr, defs, lbls, curAddr) {
  let src = String(expr).trim();
  if (!src) throw asmError('Missing value');
  let toks = exprTokens(src), pos = 0;
  const peek = () => toks[pos];
  const isWord = (tk, w) => tk && tk.t === 'id' && tk.v.toUpperCase() === w;

  function binop(tk) {
    if (!tk) return null;
    if (tk.t === 'op' && EXPR_BINOPS[tk.v] !== undefined) return tk.v;
    if (tk.t === 'id' && EXPR_BINOPS[tk.v.toUpperCase()] !== undefined) return tk.v.toUpperCase();
    return null;
  }
  function apply(op, a, b) {
    switch (op) {
      case '**': return a ** b;
      case '*': return a * b;
      // JavaScript's division, with the result rounded down at the end, as before:
      // 7/2 is 3, and 7/2*2 is 7.
      case '/': if (b === 0) throw asmError(`Division by zero in ${src}`); return a / b;
      case '%': case 'MOD': if (b === 0) throw asmError(`Division by zero in ${src}`); return a % b;
      case 'SHL': case '<<': return a << b;
      case 'SHR': case '>>': return a >> b;
      case '>>>': return a >>> b;
      case '+': return a + b;
      case '-': return a - b;
      case '&': case 'AND': return a & b;
      case '^': case 'XOR': return a ^ b;
      case '|': case 'OR': return a | b;
    }
  }
  function primary() {
    let tk = toks[pos++];
    if (!tk) throw asmError(`Missing value at the end of ${src}`);
    if (tk.t === 'op' && tk.v === '(') {
      let v = binary(0);
      let close = toks[pos++];
      if (!close || close.v !== ')') throw asmError(`Missing ) in ${src}`);
      return v;
    }
    if (tk.t === 'op' && tk.v === '-') return -primary();
    if (tk.t === 'op' && tk.v === '+') return primary();
    if (tk.t === 'op' && tk.v === '~') return ~primary();
    if (tk.t === 'num') return exprNumber(tk.v);
    if (tk.t === 'chr') return exprChars(tk.v);
    if (tk.t === '$') return curAddr;
    if (tk.t === 'id') {
      let u = tk.v.toUpperCase();
      if (u === 'OFFSET') return primary();
      if (u === 'HIGH') return (primary() >> 8) & 0xFF;
      if (u === 'LOW') return primary() & 0xFF;
      if (u === 'NOT') return ~binary(EXPR_NOT_OPERAND);
      if (EXPR_BINOPS[u] !== undefined) throw asmError(`${u} needs a value before it in ${src}`);
      return exprName(tk.v, defs, lbls);
    }
    throw asmError(`Unexpected ${tk.v} in ${src}`);
  }
  function binary(minPrec) {
    let left = primary();
    for (;;) {
      let op = binop(peek());
      if (!op || EXPR_BINOPS[op] < minPrec) return left;
      pos++;
      left = apply(op, left, binary(EXPR_BINOPS[op] + (op === '**' ? 0 : 1)));
    }
  }

  let v = binary(0);
  if (pos < toks.length) {
    let tk = toks[pos];
    if (isWord(tk, 'DUP')) throw asmError('DUP belongs in a DB or DW line');
    throw asmError(`Unexpected ${tk.v} in ${src}`);
  }
  if (!Number.isFinite(v)) throw asmError(`${src} has no value`);
  return Math.floor(v);
}

// Kept for the callers that read OFFSET name; evalExpr understands OFFSET too.
function parseNum(s, defs, lbls, curAddr) {
  return evalExpr(s, defs, lbls, curAddr);
}

// Values are 16-bit and wrap, as before: -1 is FFFFH. A byte operand takes a
// value whose 16-bit form has 00 or FF above the byte: 255, -1 and NOT 80H fit,
// 300 does not. Those were cut to their low byte without an error before.
function fitsBits(v, bits) {
  if (bits === 16) return true;
  let hi = v & 0xFF00;
  return hi === 0 || hi === 0xFF00;
}
function checkFits(v, bits, what, text) {
  if (!fitsBits(v, bits)) {
    let t = text ? String(text).trim() : '';
    let shown = (t && t !== String(v)) ? `${t} (= ${v})` : String(v);
    let hint = /^[01]{1,3}B$/i.test(t) ? `; for binary write at least four digits, such as 000${t}` : '';
    throw asmError(`${what} ${shown} does not fit in a byte${hint}`);
  }
  return v & (bits === 8 ? 0xFF : 0xFFFF);
}

// === DB AND DW LISTS ===

// Splits a list at the commas that are outside quotes and parentheses.
function splitDataList(s) {
  let parts = [], cur = '', depth = 0, q = '';
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (q) { cur += c; if (c === q) q = ''; continue; }
    if (c === "'" || c === '"') { q = c; cur += c; continue; }
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if (q) throw asmError(`Missing closing quote in ${s.trim()}`);
  parts.push(cur.trim());
  return parts;
}

// count DUP (list) split at its first DUP, as /^(.+?)\s+DUP\s*\(([\s\S]*)\)$/i
// would split it: that pattern took seconds on a long run of spaces.
function dupParts(item) {
  if (!item.endsWith(')')) return null;
  let k = item.search(/\sDUP\s*\(/i);
  if (k < 1) return null;
  let count = item.slice(0, k).trimEnd();
  if (!count || /[\n\r\u2028\u2029]/.test(count)) return null;   // what the pattern's . did not take
  return [count, item.slice(item.indexOf('(', k) + 1, -1)];
}

// The values of a DB (bits 8) or DW (bits 16) list: numbers and expressions,
// strings, ? for a byte or word left at 0, and count DUP (list), nested.
function dataValues(argStr, bits, defs, lbls, curAddr) {
  let out = [];
  let items = splitDataList(argStr);
  // A comma at the end of the list was ignored before, and still is.
  if (items.length > 1 && items[items.length - 1] === '') items.pop();
  for (let item of items) {
    if (!item) throw asmError(`Empty item in the ${bits === 8 ? 'DB' : 'DW'} list`);
    if (item === '?') { out.push(0); continue; }
    if (bits === 8 && (item === "''" || item === '""')) continue;
    let dup = dupParts(item);
    if (dup) {
      let n = evalExpr(dup[0], defs, lbls, curAddr);
      if (n < 0 || n > 0xFFFF) throw asmError(`DUP count ${n} must be between 0 and 65535`);
      let inner = dataValues(dup[1], bits, defs, lbls, curAddr);
      if (n * inner.length * (bits / 8) > 0x10000) throw asmError('DUP makes more than 64 KB of data');
      if ((out.length + n * inner.length) * (bits / 8) > 0x10000) throw asmError(`This ${bits === 8 ? 'DB' : 'DW'} line makes more than 64 KB of data`);
      for (let k = 0; k < n; k++) for (let x of inner) out.push(x);
      continue;
    }
    let str = item.match(/^(['"])([\s\S]*)\1$/);
    if (bits === 8 && str && item.length > 3) {
      // A string longer than one character: every character is one byte.
      let toks = exprTokens(item);
      if (toks.length === 1 && toks[0].t === 'chr') {
        for (let ch of toks[0].v) out.push(ch.charCodeAt(0) & 0xFF);
        continue;
      }
    }
    try {
      out.push(checkFits(evalExpr(item, defs, lbls, curAddr), bits, 'Value', item));
    } catch (e) {
      if (exprFinalPass) throw e;
      out.push(0);
    }
  }
  return out;
}
