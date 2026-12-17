// Step effects: what the last Step wrote to memory, from where
// Settings > View, in the Memory card's row: "What a Step wrote" (hidden unless
// chosen). Shown, after a Step the Memory card shows the bytes the step wrote, a line under the
// card says what went there and by which address registers
// ("AL → DS:1004 (BX+SI+4)"), and the register cards mark the same registers:
// the value's register in one colour, the address registers in another. The
// bytes SI, DI, BX, BP and SP point at carry their names.
//
// Where it comes from: the top of the history (stepPast) is the state before
// the last Step or Run, and its journal (captureSnap, core/cpu/core.js) holds
// every byte written since, with the byte that was there. So the same reading
// serves a Step, Back (the step before) and Fwd (the step redone), and nothing
// runs during a Run. The instruction is decoded from that state's registers;
// what the line says about it is shown only when the bytes it would write are
// exactly the bytes the journal holds and IP went where it would go. Anything
// else (an interrupt taken in the step, an instruction this file does not
// know) gets the plain form: how many bytes, and where.

const MEMLINK_KEY = 'workbench86_mem_link';
let memLinkOn286 = (function() { try { return localStorage.getItem(MEMLINK_KEY) === 'on'; } catch (_) { return false; } })();
let memPinned286 = false;        // an address the user chose (View, Enter): the card stays there
let stepFxIds = new WeakMap(), stepFxNext = 1, stepFxMovedFor = '', stepFxCache = { key: '', fx: null };

const SREG_NAMES = ['ES', 'CS', 'SS', 'DS'];
const EA_TEXT = ['BX+SI', 'BX+DI', 'BP+SI', 'BP+DI', 'SI', 'DI', 'BP', 'BX'];

function memLink286() { return memLinkOn286; }
function setMemLink286(on) {
  memLinkOn286 = !!on;
  memPinned286 = false;
  try { if (on) localStorage.setItem(MEMLINK_KEY, 'on'); else localStorage.removeItem(MEMLINK_KEY); } catch (_) {}
  let el = document.getElementById('memLink');
  if (el) el.hidden = !on;
  stepFxMovedFor = '';   // the card goes to the last step's bytes once, now
  renderAll();
}

// The segment and offset of a place in memory, by the segment registers of the
// state given (DS first, as a program's data is there), else as a plain address.
function placeName286(lin, st, prefer) {
  for (let n of [prefer, 'DS', 'ES', 'SS', 'CS']) {
    if (!n) continue;
    let off = lin - st[n] * 16;
    if (off >= 0 && off <= 0xFFFF) return { seg: n, segv: st[n], off: off, text: n + ':' + hex16(off) };
  }
  return { seg: null, segv: lin >> 4, off: lin & 0xF, text: (lin >>> 0).toString(16).toUpperCase().padStart(5, '0') };
}

// Runs of consecutive addresses, for the plain form and the Run summary.
function linRuns286(addrs) {
  let a = addrs.slice().sort((x, y) => x - y), runs = [];
  for (let x of a) {
    let r = runs[runs.length - 1];
    if (r && x === r.end + 1) r.end = x; else runs.push({ start: x, end: x });
  }
  return runs;
}
function runText286(r, st, prefer) {
  let p = placeName286(r.start, st, prefer);
  if (r.end === r.start) return p.text;
  let q = placeName286(r.end, st, p.seg || prefer);
  return p.text + '–' + (q.seg === p.seg && p.seg ? hex16(q.off) : q.text);
}

// The data label a place belongs to (ARRAY, ARRAY[4]), from the last Assemble.
function dataName286(lin) {
  if (typeof asmOutput === 'undefined' || !asmOutput || typeof labels === 'undefined' || !labels) return '';
  let off = lin - 0x800;   // the program's segment, 0080
  if (off < 0 || off > 0xFFFF) return '';
  let names = new Map();
  for (let k in labels) if ((typeof asmLabelNames === 'undefined' || asmLabelNames.has(k)) && !names.has(labels[k])) names.set(labels[k], k);
  let best = null;
  for (let it of asmOutput) {
    if (it.type !== 'data') continue;
    let len = it.bytes ? it.bytes.length : (it.words ? it.words.length * 2 : 0);
    if (!len) continue;
    let nm = names.get(it.addr);
    if (nm) best = { name: nm, start: it.addr, end: it.addr + len };
    else if (best && best.end === it.addr) best.end += len;   // the rest of the same label's data
    else best = null;
    if (best && off >= best.start && off < best.end) return off === best.start ? best.name : best.name + '[' + (off - best.start) + ']';
  }
  return '';
}

// A number as a program writes it: 4, 10H, 0AH (an array index stays decimal, as in ARR[16]).
function asmHex286(v) {
  if (v < 10) return String(v);
  let h = v.toString(16).toUpperCase();
  return (/^[A-F]/.test(h) ? '0' : '') + h + 'H';
}
function peekLin286(lin) { return typeof peek286 === 'function' ? peek286(lin) : rb(lin); }

// What the instruction at st's CS:IP writes, decoded: {set: [lin], src, dest,
// regs: {val, adr}, nextIp: [ip]} or null. st holds the registers before it.
function decodeWrite286(st) {
  let at = n => peekLin286(pa(st.CS, (st.IP + n) & 0xFFFF));
  // An instruction that wrote over its own bytes is read as it is now, which is
  // not what ran: it gets the plain form.
  if (typeof instrLen286 !== 'function') return null;
  let len = instrLen286(st.CS, st.IP);
  for (let k = 0; k < len; k++) if (st.jrnl && st.jrnl.has(pa(st.CS, (st.IP + k) & 0xFFFF))) return null;
  let n = 0, segOv = null, rep = false;
  for (; n < 15;) {
    let b = at(n);
    if (b === 0x26 || b === 0x2E || b === 0x36 || b === 0x3E) { segOv = SREG_NAMES[(b >> 3) & 3]; n++; continue; }
    if (b === 0xF2 || b === 0xF3) { rep = true; n++; continue; }
    if (b === 0xF0) { n++; continue; }
    break;
  }
  if (n > 14) return null;
  let op = at(n), after = (st.IP + len) & 0xFFFF;
  // ModRM forms that write their r/m operand to memory.
  let mrm = null;
  let isAluMR = op < 0x40 && (op & 7) < 2 && (op >> 3) !== 7;              // ADD..XOR r/m,reg (not CMP)
  let kind = null;
  if (op === 0x88 || op === 0x89) kind = 'mov';
  else if (op === 0xC6 || op === 0xC7) kind = 'imm';
  else if (isAluMR) kind = 'alu';
  else if (op === 0x86 || op === 0x87) kind = 'xchg';
  else if (op === 0x8C) kind = 'sreg';
  else if (op === 0x8F) kind = 'pop';
  else if (op === 0x80 || op === 0x81 || op === 0x83 || op === 0xFE || op === 0xFF || op === 0xF6 || op === 0xF7 ||
           (op >= 0xD0 && op <= 0xD3) || op === 0xC0 || op === 0xC1) kind = 'grp';
  if (kind) {
    let m = at(n + 1), mod = m >> 6, reg = (m >> 3) & 7, rm = m & 7;
    if (mod === 3) kind = null;
    else {
      if (kind === 'grp') {
        let names = (op === 0xFE || op === 0xFF) ? ['INC', 'DEC', null, null, null, null, null, null]
          : (op === 0xF6 || op === 0xF7) ? [null, null, 'NOT', 'NEG', null, null, null, null]
          : (op >= 0xD0 && op <= 0xD3) || op === 0xC0 || op === 0xC1 ? ['ROL', 'ROR', 'RCL', 'RCR', 'SHL', 'SHR', 'SAL', 'SAR']
          : ['ADD', 'OR', 'ADC', 'SBB', 'AND', 'SUB', 'XOR', null];
        if (!names[reg]) kind = null; else mrm = { opName: names[reg] };
      } else mrm = {};
    }
    if (kind) {
      let disp = 0, dlen = mod === 1 ? 1 : mod === 2 || (mod === 0 && rm === 6) ? 2 : 0;
      if (dlen === 1) { disp = at(n + 2); if (disp & 0x80) disp -= 0x100; }
      else if (dlen === 2) disp = at(n + 2) | (at(n + 3) << 8);
      let direct = mod === 0 && rm === 6, base = 0, adr = [];
      if (!direct) {
        adr = EA_TEXT[rm].split('+');
        base = adr.reduce((s, r) => s + st[r], 0);
      }
      let off = (base + (direct ? 0 : disp)) & 0xFFFF;
      if (direct) off = disp & 0xFFFF;
      let segN = segOv || (!direct && (rm === 2 || rm === 3 || rm === 6) ? 'SS' : 'DS');
      let wide = kind === 'sreg' || kind === 'pop' || (op & 1) === 1;   // 81 and 83 are odd too
      let set = [pa(st[segN], off)];
      if (wide) set.push(pa(st[segN], (off + 1) & 0xFFFF));
      let dshow = dlen === 2 && disp >= 0x8000 ? disp - 0x10000 : disp;   // [BP-2] is assembled as FFFE
      let expr = direct ? '' : adr.join('+') + (dshow > 0 ? '+' + asmHex286(dshow) : dshow < 0 ? '-' + asmHex286(-dshow) : '');
      let regName = wide ? rn16(reg) : rn8(reg), src;
      if (kind === 'mov' || kind === 'xchg') src = { reg: regName };
      else if (kind === 'sreg') src = { reg: SREG_NAMES[reg & 3] };
      else if (kind === 'imm') { let iv = at(n + 2 + dlen) | (wide ? at(n + 3 + dlen) << 8 : 0); src = { text: wide ? hex16(iv) : hex8(iv) }; }
      else if (kind === 'pop') src = { text: 'the word popped from SS:' + hex16(st.SP) };
      else if (kind === 'alu') src = { op: ['ADD', 'OR', 'ADC', 'SBB', 'AND', 'SUB', 'XOR'][op >> 3], reg: regName };
      else src = { op: mrm.opName };
      return { set: set, src: src, dest: { seg: segN, off: off, expr: expr, label: dataName286(set[0]) }, adrRegs: adr, nextIp: [after] };
    }
  }
  // MOV [addr],AL or AX: the address is in the instruction.
  if (op === 0xA2 || op === 0xA3) {
    let off = at(n + 1) | (at(n + 2) << 8), segN = segOv || 'DS', set = [pa(st[segN], off)];
    if (op === 0xA3) set.push(pa(st[segN], (off + 1) & 0xFFFF));
    return { set: set, src: { reg: op === 0xA3 ? 'AX' : 'AL' }, dest: { seg: segN, off: off, expr: '', label: dataName286(set[0]) }, adrRegs: [], nextIp: [after] };
  }
  // The stack: the bytes from the new SP up to the old one. ret: the word
  // pushed last is the address to come back to (CALL, INT).
  let pushSrc = null, next = [after], ret = false;
  if (op >= 0x50 && op <= 0x57) pushSrc = { reg: rn16(op - 0x50) };
  else if (op === 0x06 || op === 0x0E || op === 0x16 || op === 0x1E) pushSrc = { reg: SREG_NAMES[(op >> 3) & 3] };
  else if (op === 0x68 || op === 0x6A) pushSrc = { text: op === 0x68 ? hex16(at(n + 1) | (at(n + 2) << 8)) : hex16(((at(n + 1) ^ 0x80) - 0x80) & 0xFFFF) };
  else if (op === 0x9C) pushSrc = { reg: 'FLAGS' };
  else if (op === 0x60) pushSrc = { text: 'AX, CX, DX, BX, SP, BP, SI and DI' };
  else if (op === 0xE8) { pushSrc = { text: 'the return address ' + hex16(after) }; next = [(after + (at(n + 1) | (at(n + 2) << 8))) & 0xFFFF]; ret = true; }
  else if (op === 0xFF && ((at(n + 1) >> 3) & 7) === 2) { pushSrc = { text: 'the return address ' + hex16(after) }; next = null; ret = true; }
  else if (op === 0xFF && ((at(n + 1) >> 3) & 7) === 6) pushSrc = { text: 'a word from memory' };
  else if (op === 0xCD || op === 0xCC || op === 0xCE) { pushSrc = { text: 'FLAGS, CS and IP' }; next = null; ret = true; }
  if (pushSrc) return { stack: true, src: pushSrc, nextIp: next, retWord: ret ? after : null };
  // String stores: ES:DI, one element, or with REP all of them.
  if (op === 0xAA || op === 0xAB || op === 0xA4 || op === 0xA5) {
    let wide = (op & 1) === 1, src;
    if (op === 0xAA || op === 0xAB) src = { reg: wide ? 'AX' : 'AL' };
    else { let sn = segOv || 'DS'; src = { text: sn + ':' + hex16(st.SI) + ' (SI)', adr: ['SI'] }; }
    return { string: true, wide: wide, rep: rep, src: src, nextIp: rep ? [st.IP, after] : [after] };
  }
  return null;
}

// The last step's effect: {kind: 'none' | 'run' | 'plain' | 'known', ...}, or
// null with no history. Kept until the history or the state changes.
function stepFx286() {
  if (typeof stepPast === 'undefined' || !stepPast.length) return null;
  let st = stepPast[stepPast.length - 1];
  if (!stepFxIds.has(st)) stepFxIds.set(st, stepFxNext++);
  let key = stepFxIds.get(st) + ':' + ic + ':' + IP + ':' + (st.jrnl ? st.jrnl.size : 0);
  if (stepFxCache.key === key) return stepFxCache.fx;
  let fx = stepFxRead286(st);
  stepFxCache = { key: key, fx: fx };
  return fx;
}
function stepFxRead286(st) {
  let lins = st.jrnl ? Array.from(st.jrnl.keys()) : [];
  let fx = { id: stepFxIds.get(st), steps: ic - st.ic, lins: lins, st: st };
  if (fx.steps > 1) { fx.kind = 'run'; return fx; }
  if (!lins.length) { fx.kind = 'none'; return fx; }
  fx.kind = 'plain';
  // An interrupt taken before the instruction: FLAGS, CS and IP just below the
  // old SP. When those six bytes are all the step wrote, the line says so.
  let sp6 = (st.SP - 6) & 0xFFFF;
  if (SS === st.SS && st.SP >= 6 && rw(pa(SS, sp6)) === st.IP && rw(pa(SS, sp6 + 2)) === st.CS && rw(pa(SS, sp6 + 4)) === st.FLAGS && lins.length === 6) {
    let set = [0, 1, 2, 3, 4, 5].map(k => pa(SS, sp6 + k)), have = new Set(lins);
    if (set.every(x => have.has(x))) {
      Object.assign(fx, { kind: 'known', src: { text: 'the interrupt pushed FLAGS, CS and IP' }, dest: { seg: 'SS', off: sp6, expr: 'SP', label: '' }, adrRegs: ['SP'], first: set[0], bytes: 6, irq: true });
      return fx;
    }
  }
  let d = null;
  try { d = decodeWrite286(st); } catch (_) { d = null; }
  if (!d) return fx;
  let have = new Set(lins), same = set => set.length === have.size && set.every(x => have.has(x));
  if (d.nextIp && d.nextIp.indexOf(IP) < 0) return fx;
  if (d.set) {
    if (!same(d.set)) return fx;
    Object.assign(fx, { kind: 'known', src: d.src, dest: d.dest, adrRegs: d.adrRegs, first: d.set[0] });
    return fx;
  }
  if (d.stack) {
    if (SS !== st.SS || SP >= st.SP) return fx;
    let set = [];
    for (let o = SP; o !== st.SP; o = (o + 1) & 0xFFFF) set.push(pa(SS, o));
    if (!same(set)) return fx;
    if (d.retWord !== null && rw(pa(SS, SP)) !== d.retWord) return fx;   // the word pushed last is where to come back
    Object.assign(fx, { kind: 'known', src: d.src, dest: { seg: 'SS', off: SP, expr: 'SP', label: '' }, adrRegs: ['SP'], first: set[0], bytes: set.length });
    return fx;
  }
  if (d.string) {
    let size = d.wide ? 2 : 1, back = (st.FLAGS & 0x400) !== 0;
    let count = ((DI - st.DI) & 0xFFFF);
    if (back) count = (0x10000 - count) & 0xFFFF;
    if (!count || count % size) return fx;
    let set = [];
    for (let i = 0; i < count; i++) set.push(pa(st.ES, (back ? st.DI + size - 1 - i : st.DI + i) & 0xFFFF));
    if (!same(set)) return fx;
    // The address named is DI's at the start, where the first element went; going
    // down (STD), the card is sent to the lowest byte, so the window holds them all.
    Object.assign(fx, { kind: 'known', src: d.src, dest: { seg: 'ES', off: st.DI, expr: 'DI', label: dataName286(pa(st.ES, st.DI)) },
      adrRegs: ['DI'].concat(d.src.adr || []), first: back ? Math.max(lowest286(set), (pa(st.ES, st.DI) + size - 64 + 7) & ~7) : pa(st.ES, st.DI), bytes: count, down: back });
    return fx;
  }
  return fx;
}

// A step of more than one instruction by its name (app/main/sim.js, fold286):
// "The Step over", "The Next iteration"; a Run's, or one with no name, "The Run".
function stepFxWhat286(kind) {
  let names = { over: 'Step over', out: 'Step out', iter: 'Next iteration', loopend: "run to the loop's end", region: 'region' };
  return 'The ' + (names[kind] || 'Run');
}
// The line under the Memory card.
function stepFxLine286(fx) {
  if (!fx) return { html: '<span class="ml-dim">Step a program to see what each instruction writes to memory.</span>' };
  let lins = fx.lins, st = fx.st;
  let was = lins.map(l => st.jrnl.get(l)), now = lins.map(l => rb(l));
  let sorted = lins.map((l, i) => [l, was[i], now[i]]).sort((a, b) => a[0] - b[0]);
  let bytesWord = n => n === 1 ? '1 byte' : n.toLocaleString('en-US') + ' bytes';
  if (fx.kind === 'run') {
    let what = stepFxWhat286(st.net && st.net.kind);
    if (!lins.length) return { html: '<span class="ml-dim">' + what + ' (' + fx.steps.toLocaleString('en-US') + ' instructions) wrote no memory.</span>' };
    let runs = linRuns286(lins).map(r => '<span class="ml-nb">' + esc(runText286(r, { DS: DS, ES: ES, SS: SS, CS: CS })) + '</span>');
    let list = runs.slice(0, 3).join(', ') + (runs.length > 3 ? ' and ' + (runs.length - 3).toLocaleString('en-US') + ' more' : '');
    return { html: '<span class="ml-dim">' + what + ' (' + fx.steps.toLocaleString('en-US') + ' instructions) wrote ' + bytesWord(lins.length) + ':</span> ' + list };
  }
  if (fx.kind === 'none') return { html: '<span class="ml-dim">The last step wrote no memory.</span>' };
  if (fx.kind === 'plain') {
    // A run between the new SP and the old one is on the stack (an interrupt
    // taken in the step pushes FLAGS, CS and IP there).
    let lo = pa(SS, SP), hi = pa(st.SS, st.SP), onStack = r => SS === st.SS && SP < st.SP && r.start >= lo && r.end < hi;
    let runs = linRuns286(lins).map(r => '<span class="ml-nb">' + esc(runText286(r, st, onStack(r) ? 'SS' : null) + (onStack(r) ? ' (stack)' : '')) + '</span>');
    return { html: '<span class="ml-dim">The last step wrote ' + bytesWord(lins.length) + ':</span> ' + runs.slice(0, 3).join(', ') + (runs.length > 3 ? ' and more' : '') };
  }
  // known: what went there, and where.
  let s = fx.src, src;
  if (s.op) src = s.op + (s.reg ? ' with <span class="ml-val">' + s.reg + '</span>' : '');
  else if (s.reg) src = `<span class="ml-val">${s.reg}</span>`;
  else if (s.adr) src = esc(s.text).replace('(SI)', '(<span class="ml-adr">SI</span>)');
  else src = `<span class="ml-val">${esc(s.text)}</span>`;
  let d = fx.dest, expr = d.expr ? d.expr.replace(/\b(BX|SI|DI|BP|SP)\b/g, '<span class="ml-adr">$1</span>') : '';
  let place = `<button type="button" class="ml-place" data-lin="${fx.first}" data-seg="${d.seg}" title="Show it in the Memory card">${d.seg}:${hex16(d.off)}</button>`;
  let where = (d.label ? `<span class="ml-val">${esc(d.label)}</span>, ` : '') + place + (expr ? ` (${expr})` : '');
  let n = sorted.length, change = '';
  if (n <= 2) {
    let hexOf = arr => n === 2 ? hex16(arr[1] << 8 | arr[0]) : hex8(arr[0]);
    change = ` <span class="ml-dim">was ${hexOf(sorted.map(x => x[1]))}, now</span> <span class="ml-val">${hexOf(sorted.map(x => x[2]))}</span>`;
  } else change = ` <span class="ml-dim">${bytesWord(n)}${fx.down ? ', going down' : ''}</span>`;
  return { html: `<span class="ml-dim">Last step:</span> ${src} → ${where},${change}` };
}

// The registers that point into memory and where, in the state now. DI is
// read in DS, as [DI] is, and also in ES, where a string instruction writes,
// when the two differ.
function pointers286() {
  let p = [['SI', DS, SI], ['DI', DS, DI], ['BX', DS, BX], ['BP', SS, BP], ['SP', SS, SP]];
  if (ES !== DS) p.push(['DI', ES, DI]);
  return p.map(([n, s, o]) => ({ name: n, lin: pa(s, o) }));
}

// After the dump is drawn (renderMem): the bytes the last step wrote, the
// names of the pointer registers on their bytes, and the line under the card.
let memLinkText286 = '';
function stepFxDrawMem286() {
  let line = document.getElementById('memLink'), grid = document.getElementById('memGrid');
  if (!line) return;
  line.hidden = !memLinkOn286;
  let wrap = grid && grid.closest('.mem-view-wrap');
  if (wrap) wrap.classList.toggle('mg-ptr', memLinkOn286);
  if (!memLinkOn286) return;
  let html;
  if (running) html = '<span class="ml-dim">Running. When it stops, this line says what ' + stepFxWhat286(typeof fold286 !== 'undefined' && fold286 ? fold286.kind : 'run').replace(/^The/, 'the') + ' wrote.</span>';   // app/main/sim.js
  else html = stepFxLine286(stepFx286()).html;
  if (html !== memLinkText286) { line.innerHTML = html; memLinkText286 = html; line.title = line.textContent; }   // the whole line, when it is cut short
  if (running || !grid) return;
  let fx = stepFx286(), { seg, off } = memAddrTarget286(), base = off & ~7, at = new Map();
  grid.querySelectorAll('.mv').forEach((c, i) => at.set(pa(seg, base + i), c));
  if (fx && (fx.kind === 'known' || fx.kind === 'plain')) fx.lins.forEach(l => { let c = at.get(l); if (c) c.classList.add('wr'); });
  let tags = new Map();
  for (let p of pointers286()) {
    let c = at.get(p.lin);
    if (!c) continue;
    let t = tags.get(c) || [];
    if (t.indexOf(p.name) < 0) t.push(p.name);
    tags.set(c, t);
  }
  tags.forEach((t, c) => { c.dataset.p = t.length > 1 ? t[0] + '+' : t[0]; c.dataset.ptrs = t.join(' '); c.title = t.join(', ') + (t.length > 1 ? ' point here' : ' points here'); });
}

// After the whole panel is drawn: the registers of the line, in the register
// cards: the value's in one colour, the address registers in the other.
let stepFxRegsMarked = false;
function stepFxDrawRegs286() {
  if ((!memLinkOn286 || running) && !stepFxRegsMarked) return;
  document.querySelectorAll('.rc.lk-val, .rc.lk-adr').forEach(e => e.classList.remove('lk-val', 'lk-adr'));
  stepFxRegsMarked = false;
  if (!memLinkOn286 || running) return;
  let fx = stepFx286();
  if (!fx || fx.kind !== 'known') return;
  let mark = (name, cls) => {
    let full = /^[ABCD][LH]$/.test(name) ? name[0] + 'X' : name;
    document.querySelectorAll('#rgGP .rc, #rgSeg .rc, #rgCtl .rc').forEach(rc => { let n = rc.querySelector('.rn'); if (n && n.textContent === full) rc.classList.add(cls); });
  };
  (fx.adrRegs || []).forEach(r => mark(r, 'lk-adr'));
  if (fx.src.reg) mark(fx.src.reg, 'lk-val');
  stepFxRegsMarked = true;
}

// Before the panel is drawn: after a Step that wrote outside the 64 bytes the
// card shows, the card goes there (to the lowest byte, in the plain form), once
// for each step, unless it follows IP or SP or shows an address the user chose.
const lowest286 = a => a.reduce((m, x) => x < m ? x : m, Infinity);   // no spread: a REP can write 128 KB
function stepFxMove286() {
  if (typeof stepPast !== 'undefined' && !stepPast.length) memPinned286 = false;   // Reset, Assemble, Import
  if (!memLinkOn286 || running || memFollowMode || memPinned286) return;
  let fx = stepFx286();
  if (!fx || (fx.kind !== 'known' && fx.kind !== 'plain') || fx.steps !== 1) return;
  let k = String(fx.id);
  if (stepFxMovedFor === k) return;
  stepFxMovedFor = k;
  let first = fx.kind === 'known' ? fx.first : lowest286(fx.lins);
  let last = fx.lins.reduce((m, x) => x > m && x < first + 64 ? x : m, first);   // a word across the end of the view counts
  stepFxShow286(first, false, fx.kind === 'known' ? fx.dest.seg : null, last);
}
function stepFxShow286(lin, force, prefer, last) {
  let { seg, off } = memAddrTarget286(), top = pa(seg, off & ~7);
  if (last === undefined) last = lin;
  if (!force && lin >= top && last < top + 64) return;
  let p = placeName286(lin, { DS: DS, ES: ES, SS: SS, CS: CS }, prefer);
  let input = document.getElementById('memAddr');
  if (input) input.value = hex16(p.segv) + ':' + hex16(p.off & ~7);
}

(function hookStepFx286() {
  if (typeof renderAll !== 'function' || typeof renderMem !== 'function' || typeof viewMemAddr286 !== 'function') return;
  const renderAllFx = renderAll;
  renderAll = function() {
    stepFxMove286();
    let r = renderAllFx.apply(this, arguments);
    stepFxDrawRegs286();
    return r;
  };
  // A Pause draws no panel: the line says what the Run wrote.
  if (typeof stopRun === 'function') {
    const stopRunFx = stopRun;
    stopRun = function() {
      let r = stopRunFx.apply(this, arguments);
      if (memLinkOn286) { stepFxDrawMem286(); stepFxDrawRegs286(); }
      return r;
    };
  }
  const renderMemFx = renderMem;
  renderMem = function() {
    let r = renderMemFx.apply(this, arguments);
    stepFxDrawMem286();
    return r;
  };
  // The address box: View or Enter keeps the card on the address chosen; an
  // empty box gives the card back to the steps.
  const viewFx = viewMemAddr286;
  viewMemAddr286 = function() {
    if (!memLinkOn286) return viewFx.apply(this, arguments);   // hidden: as before
    let input = document.getElementById('memAddr');
    memPinned286 = !!(input && input.value.trim());
    if (input && !input.value.trim()) input.value = '0080:0100';
    return viewFx.apply(this, arguments);
  };
  // The place on the line: the card shows it in the dump (switching from the
  // program's data to All if need be), and goes on with the steps.
  document.addEventListener('click', function(e) {
    let b = e.target.closest && e.target.closest('#memLink .ml-place');
    if (!b) return;
    if (memFollowMode) toggleFollow(memFollowMode);
    memPinned286 = false;
    stepFxShow286(+b.dataset.lin, true, b.dataset.seg || null);
    if (typeof memView286 !== 'undefined' && memView286 === 'focus') { memView286 = 'all'; drawMemViewSel286(); renderAll(); }
    else renderMem();
  });
  // A pointer register under the mouse: the byte it points at in the dump.
  let hi = null;
  document.addEventListener('mouseover', function(e) {
    if (!memLinkOn286) return;
    let rc = e.target.closest && e.target.closest('#rgGP .rc'), n = rc && rc.querySelector('.rn'), name = n ? n.textContent : '';
    if (name === hi) return;
    hi = name;
    document.querySelectorAll('#memGrid .mv.ptr-hi').forEach(c => c.classList.remove('ptr-hi'));
    if (!/^(SI|DI|BX|BP|SP)$/.test(name)) return;
    document.querySelectorAll('#memGrid .mv[data-ptrs]').forEach(c => { if (c.dataset.ptrs.split(' ').indexOf(name) >= 0) c.classList.add('ptr-hi'); });
  });
})();
