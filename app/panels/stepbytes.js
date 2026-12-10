// ============================================================
// workbench86 Step bytes: the last instruction's bytes, field by field
// ============================================================
// With the bytes column on (Settings > View), Current instruction shows the
// bytes of the instruction it names, each under the name of its field (prefix,
// opcode, ModRM, displacement, immediate), and what the ModRM byte's three
// parts say. The encoding is late material in the course, so it comes with the
// bytes column. The box has two rows whatever the instruction (the ModRM
// byte's parts, or nothing), so the cards below do not move from one step to
// the next.
//
// The fields add up to instrLen286 (core/cpu/timing.js), the length the clock
// count uses; when they would not, the bytes are shown plainly, unnamed.
// Which instruction: checkInterrupts() runs first in execOne(), so CS:IP after
// it is the instruction that runs (after an interrupt is entered, the first
// instruction of the handler). Its bytes are kept as they are then, before it
// runs, so an instruction that writes over itself shows what it ran. The
// record is part of the state: every snapshot carries the one of its moment,
// so Back and Fwd bring back the instruction Current instruction names, as
// they bring back its mnemonic.

let sbLast = null;   // the instruction last run: { cs, ip, b, len, irq }
// The record of the instruction about to run. core/cpu/timing.js has just read
// its bytes and length. Without timing.js (a script that did not load) there is
// none: the box shows (none) and the step goes on.
function stepRecord286(irq) {
  let t = typeof timing286Start !== 'undefined' && timing286Start && timing286Start.b ? timing286Start : null;
  if (t) return { cs: t.cs, ip: t.ip, b: t.b, len: t.len, irq };
  if (typeof peek286 !== 'function' || typeof instrLen286 !== 'function') return null;
  let b = [];
  for (let k = 0; k < 16; k++) b.push(peek286(pa(CS, (IP + k) & 0xFFFF)));
  return { cs: CS, ip: IP, b, len: instrLen286(CS, IP), irq };
}
(function hookStepBytes286() {
  if (typeof checkInterrupts !== 'function') return;
  const checkInterruptsSb = checkInterrupts;
  checkInterrupts = function() {
    let cs = CS, ip = IP;
    let r = checkInterruptsSb.apply(this, arguments);
    try { sbLast = stepRecord286(cs !== CS || ip !== IP); } catch (e) { sbLast = null; stepBytesError286(e); }   // the box never stops a step
    return r;
  };
  if (typeof captureSnap === 'function' && typeof restoreSnap === 'function') {
    const captureSnapSb = captureSnap, restoreSnapSb = restoreSnap;
    captureSnap = function() { let s = captureSnapSb.apply(this, arguments); s.sbLast = sbLast; return s; };
    restoreSnap = function(s) { let r = restoreSnapSb.apply(this, arguments); sbLast = s && s.sbLast || null; return r; };
  }
})();

const SB_REG8 = ['AL', 'CL', 'DL', 'BL', 'AH', 'CH', 'DH', 'BH'];
const SB_REG16 = ['AX', 'CX', 'DX', 'BX', 'SP', 'BP', 'SI', 'DI'];
const SB_SREG = ['ES', 'CS', 'SS', 'DS', '?', '?', '?', '?'];
const SB_EA = ['BX+SI', 'BX+DI', 'BP+SI', 'BP+DI', 'SI', 'DI', 'BP', 'BX'];
const SB_PREFIX = { 0x26: 'ES:', 0x2E: 'CS:', 0x36: 'SS:', 0x3E: 'DS:', 0xF0: 'LOCK', 0xF2: 'REPNE', 0xF3: 'REP' };
const SB_GROUP = {
  0x80: ['ADD', 'OR', 'ADC', 'SBB', 'AND', 'SUB', 'XOR', 'CMP'],
  0xC0: ['ROL', 'ROR', 'RCL', 'RCR', 'SHL/SAL', 'SHR', 'SHL/SAL', 'SAR'],   // SAL is SHL's other name, /4; /6 is not in Intel's table, and core/cpu/exec.js runs it as SHL
  0xF6: ['TEST', '?', 'NOT', 'NEG', 'MUL', 'IMUL', 'DIV', 'IDIV'],           // /1: not run here
  0xFE: ['INC', 'DEC', '?', '?', '?', '?', '?', '?'],
  0xFF: ['INC', 'DEC', 'CALL', 'CALL far', 'JMP', 'JMP far', 'PUSH', '?'],
  0x8F: ['POP', '?', '?', '?', '?', '?', '?', '?'],
  0xC6: ['MOV', '?', '?', '?', '?', '?', '?', '?']
};
function sbGroup286(op) {
  if (op >= 0x80 && op <= 0x83) return SB_GROUP[0x80];
  if (op === 0xC0 || op === 0xC1 || (op >= 0xD0 && op <= 0xD3)) return SB_GROUP[0xC0];
  if (op === 0xF6 || op === 0xF7) return SB_GROUP[0xF6];
  if (op === 0xC6 || op === 0xC7) return SB_GROUP[0xC6];
  return SB_GROUP[op] || null;
}

// The fields of the instruction whose bytes are b (b[0] is its first byte), at
// ip. Returns { fields: [{ b: [...], name, val }], modrm } or null when the
// fields would not give instrLen's length.
function stepFields286(b, ip, len) {
  let f = [], i = 0;
  while (i < 15 && i < len - 1 && SB_PREFIX[b[i]] !== undefined) { f.push({ b: [b[i]], name: SB_PREFIX[b[i]] }); i++; }
  let op = b[i], start = i;
  if (op === 0xA6 || op === 0xA7 || op === 0xAE || op === 0xAF) f.forEach(x => { if (x.name === 'REP') x.name = 'REPE'; });   // F3 before CMPS and SCAS
  f.push({ b: op === 0x0F ? [op, b[i + 1]] : [op], name: 'opcode' });
  i += op === 0x0F ? 2 : 1;
  let hasModrm = (op < 0x40 && (op & 7) < 4) || op === 0x0F || op === 0x62 || (op >= 0x84 && op <= 0x8F) ||
    op === 0xC4 || op === 0xC5 || (op >= 0xD0 && op <= 0xD3) || (op >= 0xD8 && op <= 0xDF) || op === 0xFE || op === 0xFF ||
    op === 0x69 || op === 0x81 || op === 0xC7 || op === 0x6B || op === 0x80 || op === 0x82 || op === 0x83 ||
    op === 0xC0 || op === 0xC1 || op === 0xC6 || op === 0xF6 || op === 0xF7;
  let modrm = null;
  if (hasModrm) {
    let m = b[i], mod = m >> 6, reg = (m >> 3) & 7, rm = m & 7;
    modrm = { byte: m, mod, reg, rm, op };
    f.push({ b: [m], name: 'ModRM' });
    i++;
    if (mod === 1) { f.push({ b: [b[i]], name: 'disp8' }); i++; }
    else if (mod === 2 || (mod === 0 && rm === 6)) {
      f.push({ b: [b[i], b[i + 1]], name: mod === 0 ? 'address' : 'disp16', val: hex16(b[i] | b[i + 1] << 8) });
      i += 2;
    }
  }
  let imm = 0, kind = 'imm';
  if (op < 0x40 && (op & 7) === 4) imm = 1;
  else if (op < 0x40 && (op & 7) === 5) imm = 2;
  else if (op === 0x69 || op === 0x81 || op === 0xC7) imm = 2;
  else if (op === 0x6B || op === 0x80 || op === 0x82 || op === 0x83 || op === 0xC0 || op === 0xC1 || op === 0xC6) imm = 1;
  else if ((op === 0xF6 || op === 0xF7) && modrm && modrm.reg < 2) imm = op === 0xF6 ? 1 : 2;
  else if ((op >= 0x70 && op <= 0x7F) || (op >= 0xE0 && op <= 0xE3) || op === 0xEB) { imm = 1; kind = 'rel'; }
  else if (op === 0xE8 || op === 0xE9) { imm = 2; kind = 'rel'; }
  else if (op === 0xCD) { imm = 1; kind = 'type'; }
  else if (op >= 0xE4 && op <= 0xE7) { imm = 1; kind = 'port'; }
  else if (op >= 0xA0 && op <= 0xA3) { imm = 2; kind = 'address'; }
  else if (op === 0x6A || op === 0xA8 || (op >= 0xB0 && op <= 0xB7) || op === 0xD4 || op === 0xD5) imm = 1;
  else if (op === 0x68 || op === 0xA9 || (op >= 0xB8 && op <= 0xBF) || op === 0xC2 || op === 0xCA) imm = 2;
  else if (op === 0xC8) imm = 3;
  else if (op === 0x9A || op === 0xEA) imm = 4;
  if (imm === 3) {
    f.push({ b: [b[i], b[i + 1]], name: 'imm16', val: hex16(b[i] | b[i + 1] << 8) });
    f.push({ b: [b[i + 2]], name: 'imm8' });
  } else if (imm === 4) {
    f.push({ b: [b[i], b[i + 1]], name: 'offset', val: hex16(b[i] | b[i + 1] << 8) });
    f.push({ b: [b[i + 2], b[i + 3]], name: 'segment', val: hex16(b[i + 2] | b[i + 3] << 8) });
  } else if (imm) {
    let bytes = b.slice(i, i + imm), v = imm === 2 ? bytes[0] | bytes[1] << 8 : bytes[0];
    let end = (ip + i + imm) & 0xFFFF;
    if (kind === 'rel') f.push({ b: bytes, name: 'rel' + imm * 8, val: 'to ' + hex16((end + (imm === 1 ? (v << 24 >> 24) : v)) & 0xFFFF) });
    else if (kind === 'type' || kind === 'port') f.push({ b: bytes, name: kind });
    else f.push({ b: bytes, name: kind === 'address' ? 'address' : 'imm' + imm * 8, val: imm === 2 ? hex16(v) : null });
  }
  i += imm;
  if (i !== len) return null;
  return { fields: f, modrm };
}

// The ModRM byte's three parts: [bits, what they say] for mod, reg and r/m,
// as in ["01", "mod: disp8"], ["000", "reg: AL"], ["000", "r/m: BX+SI+d8"].
function modrmParts286(m) {
  let { mod, reg, rm, op } = m;
  let bits = [mod.toString(2).padStart(2, '0'), reg.toString(2).padStart(3, '0'), rm.toString(2).padStart(3, '0')];
  let word = op === 0x0F || op === 0x62 || op === 0x8D || op === 0xC4 || op === 0xC5 || op === 0x69 || op === 0x6B || op === 0x83 || (op & 1) === 1;
  if (op === 0x82) word = false;
  let regs = word ? SB_REG16 : SB_REG8;
  // In a group (80, D0, F6, FF and the rest) the reg part picks the operation, not a register: "op".
  let group = sbGroup286(op), regText, ext = false;
  if (op === 0x8C || op === 0x8E) regText = SB_SREG[reg];
  else if (op === 0x0F || (op >= 0xD8 && op <= 0xDF)) { regText = '/' + reg; ext = true; }
  else if (group) { regText = group[reg]; ext = true; }
  else regText = regs[reg];
  let rmText = mod === 3 ? (op === 0x8C || op === 0x8E ? SB_REG16[rm] : regs[rm])
    : mod === 0 && rm === 6 ? '[address]'
    : '[' + SB_EA[rm] + (mod === 1 ? '+d8' : mod === 2 ? '+d16' : '') + ']';   // memory, in brackets as in the source
  // mod 00 has no displacement, except with r/m 110, where the two together mean a direct address.
  let modText = mod === 3 ? 'register' : mod === 0 ? (rm === 6 ? 'memory' : 'no disp') : mod === 1 ? 'disp8' : 'disp16';
  return [[bits[0], 'mod: ' + modText], [bits[1], (ext ? 'op: ' : 'reg: ') + regText], [bits[2], 'r/m: ' + rmText]];
}

// The instruction Current instruction names: { cs, ip, b, len, irq }, or null
// when it names none (before the first step, after Assemble, Reset or Import).
function stepBytesAt286() {
  return sbLast && curInstr !== '(none)' ? sbLast : null;
}

let stepBytesText286 = '', stepBytesFailed286 = false;
// A failure in the box is reported once, not at every instruction of a Run.
function stepBytesError286(e) { if (!stepBytesFailed286) console.error(e); stepBytesFailed286 = true; }
function renderStepBytes286() {
  let box = document.getElementById('stepBytes');
  if (!box) return;
  let on = typeof bytesColOn !== 'undefined' && bytesColOn;
  box.hidden = !on;
  if (!on) return;
  let at = stepBytesAt286(), html;
  // A field is never narrower than its bytes (ch: .sb-f has their font), so a narrow panel shortens only the names.
  let cell = (top, name, cls) => `<span class="sb-f${cls ? ' ' + cls : ''}" style="min-width: ${top.length}ch"><b>${top}</b><i>${esc(name)}</i></span>`;
  let none = `<span class="sb-row">${cell('(none)', '\u00a0', 'sb-none')}</span><span class="sb-row"></span>`;   // the same two lines as an instruction
  if (!at) html = none;
  else try {
    let len = at.len, b = at.b.slice(0, len);   // as they were when it ran
    let r = stepFields286(b, at.ip, len);
    // Only a jump's target is written out; the other values are the bytes read backwards (34 12 is 1234), as the line above shows.
    let cells = r ? r.fields.map(x => cell(x.b.map(hex8).join(' '), x.name + (/^rel/.test(x.name) ? ' ' + x.val : ''), x.name === 'ModRM' ? 'sb-m' : '')).join('')
      : cell(b.map(hex8).join(' '), 'bytes');
    let second = r && r.modrm ? modrmParts286(r.modrm).map(([bits, say]) => cell(bits, say, 'sb-m')).join('')
      : '<span class="sb-note">' + (at.irq ? 'the first instruction of an interrupt handler' : r ? 'no ModRM byte' : '') + '</span>';
    html = `<span class="sb-row">${cells}</span><span class="sb-row">${second}</span>`;
  } catch (e) { stepBytesError286(e); at = null; html = none; }   // (none), never the last step's bytes under a new mnemonic
  if (html !== stepBytesText286) { box.innerHTML = html; stepBytesText286 = html; box.title = at ? [...box.querySelectorAll('.sb-row')].map(x => x.querySelector('.sb-note') ? x.querySelector('.sb-note').textContent : [...x.querySelectorAll('.sb-f')].map(f => f.querySelector('b').textContent + ' ' + f.querySelector('i').textContent).join(', ')).filter(Boolean).join('\n') : ''; }   // the whole box, for a panel too narrow for it
}

// Drawn with the panel, and again when the bytes column is turned on or off.
(function hookStepBytesDraw286() {
  if (typeof renderAll === 'function') {
    const renderAllSb = renderAll;
    renderAll = function() { let r = renderAllSb.apply(this, arguments); try { renderStepBytes286(); } catch (e) { stepBytesError286(e); } return r; };
  }
  if (typeof setBytesCol286 === 'function') {
    const setBytesColSb = setBytesCol286;
    setBytesCol286 = function() { let r = setBytesColSb.apply(this, arguments); try { renderStepBytes286(); } catch (e) { stepBytesError286(e); } return r; };
  }
})();
