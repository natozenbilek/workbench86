// Editor Features: Ghost autocomplete, tooltips UI,
// occurrence highlight, current-line bar, watch, ports, welcome

// Character width measurement
// Read from the editor's computed style, so a size change in the CSS or a fallback
// font (Consolas when JetBrains Mono does not load) keeps hover help and the
// current-line bar on the right column and line. So is the tab stop.
let _charWidth = 0;
let _lineHeight = 20;
let _padTop = 8, _padLeft = 10;
let _tabSize = 8;

function measureCharWidth() {
  let cs = getComputedStyle(ed);
  let ctx = document.createElement('canvas').getContext('2d');
  ctx.font = cs.fontSize + ' ' + cs.fontFamily;
  _charWidth = ctx.measureText('M').width;
  if (!(_charWidth >= 4)) _charWidth = 7.8;
  _lineHeight = parseFloat(cs.lineHeight) || 20;
  _padTop = parseFloat(cs.paddingTop) || 8;
  _padLeft = parseFloat(cs.paddingLeft) || 10;
  _tabSize = tabSizeOf(cs.tabSize);
}

// CSS tab-size as a number of columns: a whole number above 0 ("8"), else 8. A
// length ("16px") is not a number of columns.
function tabSizeOf(v) { return /^\s*\d+\s*$/.test(String(v)) && +v > 0 ? +v : 8; }

function getWordAtPos(text, lineNum, charIdx) {
  let lines = text.split('\n');
  if (lineNum < 0 || lineNum >= lines.length) return null;
  let line = lines[lineNum];
  if (charIdx < 0 || charIdx >= line.length) return null;
  let start = charIdx, end = charIdx;
  while (start > 0 && /[A-Za-z0-9_]/.test(line[start - 1])) start--;
  while (end < line.length && /[A-Za-z0-9_]/.test(line[end])) end++;
  if (start === end) return null;
  return { word: line.substring(start, end), start, end, line: lineNum };
}

// PATCALLS.INC is not a file workbench86 reads: the names are its own.
// Cmd+click (Ctrl+click off a Mac) shows them (app/editor/goto.js).
const GOTO_KEY = /Mac/.test(navigator.platform) ? '\u2318' : 'Ctrl';
const PATCALLS_INC_TOOLTIP = 'PATCALLS.INC (built-in): workbench86\'s own names for the PAT monitor\'s INT 28H services (WRCHAR, EXIT, ...) and the board\'s ports. No file is read; the names are always known. ' + GOTO_KEY + '+click shows them.';
// The file name under column col of an INCLUDE line (PATCALLS.INC), or null.
function includeNameAt(lineText, col) {
  let code = lineText.split(';')[0];
  let m = /^(\s*INCLUDE\s+)(?!(?:EQU|DB|DW|ORG)\b)(\S+)/i.exec(code);   // as core/assembler/parser.js reads it: no label before INCLUDE, no EQU or DB after it
  if (!m) return null;
  let from = m[1].length, to = from + m[2].length;
  return col >= from && col < to ? m[2] : null;
}

// The line (from 0) and the character of it (charIdx, from 0) under the pointer,
// a tab taken to its stop. Before, the column on screen was taken for the
// character, so on a line indented with a tab the tooltip named the word 7
// characters on (the Cmd+click hint and an error's message converted it).
function posFromMouse(e) {
  let rect = ed.getBoundingClientRect();
  let x = e.clientX - rect.left;
  let y = e.clientY - rect.top;
  let lineNum = Math.floor((y + ed.scrollTop - _padTop) / _lineHeight);
  let col = Math.floor((x + ed.scrollLeft - _padLeft) / _charWidth);
  let lineText = col >= 0 ? ed.value.split('\n')[lineNum] : undefined;
  let charIdx = lineText === undefined ? col : charAtColumn(lineText, col, _tabSize);   // app/editor/symbols.js
  return { lineNum, charIdx };
}

// Tooltip DOM
let tooltipEl = null;
function initTooltip() {
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'ed-tooltip';
  tooltipEl.hidden = true;
  document.querySelector('.ed-wrap').appendChild(tooltipEl);
}

let _tooltipThrottle = 0, _tooltipLate = null;
function onEditorMouseMove(e) {
  let now = Date.now();
  clearTimeout(_tooltipLate);
  if (now - _tooltipThrottle < 50) {
    // Too soon after the last one: this move is still shown, a little later,
    // so the pointer never rests on an old tooltip.
    let late = { clientX: e.clientX, clientY: e.clientY };
    _tooltipLate = setTimeout(function () { _tooltipThrottle = 0; onEditorMouseMove(late); }, 50 - (now - _tooltipThrottle));
    return;
  }
  _tooltipThrottle = now;

  // Cmd or Ctrl held over a name: where a click goes (app/editor/goto.js).
  if (typeof gotoHover === 'function' && gotoHover(e)) { updateOccHighlight(null); return; }
  let pos = posFromMouse(e);
  // Over the code of a line with an error (app/editor/analysis.js), its message
  // comes before the instruction's tooltip.
  let errMsg = typeof liveMessageAt === 'function' ? liveMessageAt(pos.lineNum + 1, pos.charIdx) : null;
  let info = getWordAtPos(ed.value, pos.lineNum, pos.charIdx);
  if (!info) { if (errMsg) showTooltip(e, errMsg); else hideTooltip(); updateOccHighlight(null); return; }

  let upper = info.word.toUpperCase();
  // The 8086 tooltips belong to assembly: in a C, Python, Java or Go file `int`
  // or `and` is not the instruction (before, `int` showed the INT tooltip).
  let asmFile = typeof isHighLevelFile !== 'function' || !isHighLevelFile();
  // The file name of an INCLUDE line is one name, not words: the INC of
  // PATCALLS.INC is not the instruction. So is a word right after a dot.
  let lineText = ed.value.split('\n')[info.line] || '';
  let incName = includeNameAt(lineText, pos.charIdx);
  if (asmFile && incName) {
    showTooltip(e, errMsg || (/^PATCALLS\.INC$/i.test(incName) ? PATCALLS_INC_TOOLTIP : 'INCLUDE: only PATCALLS.INC can be included.'));
    updateOccHighlight(null);
    return;
  }
  let afterDot = info.start > 0 && lineText[info.start - 1] === '.';
  // MOVS or SEG where the assembler takes it as a name (MOVS: NOP, MOVS EQU 6,
  // JMP MOVS) is one: no advice, and its other places are marked (hlRefusedAt,
  // app/highlighter/render.js, which draws it the same way).
  let ownName = HL_UNSUPPORTED.has(upper) && !hlRefusedAt(lineText, info.start, info.word);
  let tip = asmFile && !afterDot && !ownName ? INSTR_TOOLTIPS[upper] || REG_TOOLTIPS[upper] || null : null;

  if (errMsg || tip) {
    // On a word the assembler refuses (MOVS, SEG): the error, then what to write instead.
    showTooltip(e, errMsg && tip && HL_UNSUPPORTED.has(upper) ? errMsg + '. ' + tip.replace(/^Not supported here: w/, 'W') : errMsg || tip);
  } else {
    hideTooltip();
  }

  if (!HL_KEYWORDS.has(upper) && !HL_REGS.has(upper) && !HL_DIRS.has(upper) && (ownName || !HL_UNSUPPORTED.has(upper)) && info.word.length > 1) {
    updateOccHighlight(upper);
  } else {
    updateOccHighlight(null);
  }
}

function showTooltip(e, text) {
  if (!tooltipEl) return;
  tooltipEl.textContent = text;
  tooltipEl.hidden = false;
  let rect = ed.getBoundingClientRect();
  // Across first, kept inside the editor, so the box has its real width when
  // its height is read.
  tooltipEl.style.left = '0px';
  let x = Math.max(4, Math.min(e.clientX - rect.left + 12, rect.width - tooltipEl.offsetWidth - 4));
  tooltipEl.style.left = x + 'px';
  // Wholly above the line under the pointer, or below it when there is no
  // room above: a tall box never covers the name it explains. When it fits on
  // neither side, the side with more room, cut to fit it.
  tooltipEl.style.maxHeight = ''; tooltipEl.style.paddingBottom = '';
  let h = tooltipEl.offsetHeight;
  let ln = Math.floor((e.clientY - rect.top + ed.scrollTop - _padTop) / _lineHeight);
  let lineTop = _padTop + ln * _lineHeight - ed.scrollTop, lineBottom = lineTop + _lineHeight;
  let above = lineTop - 4, below = rect.height - lineBottom - 4;
  let y;
  if (h <= above) y = lineTop - h - 4;
  else if (h <= below) y = lineBottom + 4;
  else {   // fits on neither side
    // Cut at a whole line of its text, not through one, and without its bottom
    // padding, where the next line would show. frame: its top padding and borders.
    let cs = getComputedStyle(tooltipEl), lh = parseFloat(cs.lineHeight) || 18;
    let frame = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    // No room for one line of text: no tooltip rather than one over the line.
    if (Math.max(above, below) < frame + lh) { hideTooltip(); return; }
    tooltipEl.style.paddingBottom = '0px';
    let fit = function (room) { return frame + Math.floor((room - frame) / lh) * lh; };
    if (below >= above) { y = lineBottom + 4; tooltipEl.style.maxHeight = fit(below) + 'px'; }
    else { let m = fit(above); tooltipEl.style.maxHeight = m + 'px'; y = lineTop - 4 - m; }
  }
  tooltipEl.style.top = y + 'px';
}

function hideTooltip() {
  if (tooltipEl) tooltipEl.hidden = true;
}

// The tooltip for a place in the text rather than under the pointer: F8 and the
// line numbers (app/editor/analysis.js). line counts from 1, col from 0: a
// character, put where the editor draws it (after a tab, at its stop).
function showTooltipAt(line, col, text) {
  let rect = ed.getBoundingClientRect();
  let x = columnOfChar(ed.value.split('\n')[line - 1] || '', col, _tabSize);   // app/editor/symbols.js
  showTooltip({
    clientX: rect.left + _padLeft + x * _charWidth - ed.scrollLeft,
    clientY: rect.top + _padTop + (line - 1) * _lineHeight - ed.scrollTop + _lineHeight / 2
  }, text);
}

// Occurrence highlighting
let _highlightedSymbol = null;
window._highlightedSymbol = null;

function updateOccHighlight(symbol) {
  if (symbol === _highlightedSymbol) return;
  _highlightedSymbol = symbol;
  window._highlightedSymbol = symbol;
  updateHighlight();
}

// Ghost text autocomplete
let ghostEl = null;
let _ghostText = '';
let _ghostLine = -1;
let _ghostCol = -1;
let _ghostPos = -1, _ghostBefore = '';   // the caret, and the line up to it, the suggestion was made for

function initGhost() {
  ghostEl = document.getElementById('edGhost');
}

function wholeMnemonic(w) {
  if (typeof isDirective === 'function' && isDirective(w)) return true;
  if (typeof isInstruction === 'function' && isInstruction(w)) return true;   // REP and the other prefixes too
  if (typeof encodeInstruction !== 'function') return HL_KEYWORDS.has(w);
  try {
    let r = encodeInstruction(w, [], 0x100, {}, {});
    return !(r && r.err && /^Unknown instruction/.test(r.err));
  } catch (_) { return true; }   // it got as far as the instruction's own encoder
}
// The directives that can start a statement. BYTE, WORD, PTR and OFFSET go in
// the operands, and EQU after a name: at the start of a statement O offered
// OFFSET, which the assembler refuses there.
const GHOST_STATEMENT_DIRS = new Set(['ORG', 'DB', 'DW', 'END', 'INCLUDE']);
// The PATCALLS names of the board's ports: those of the groups of ports in
// PATCALLS.INC's text (app/editor/patcalls-inc.js).
let ghostPortSet = null;
function ghostPorts() {
  if (!ghostPortSet) ghostPortSet = new Set(typeof PATCALLS_GROUPS === 'undefined' ? [] : PATCALLS_GROUPS.filter(g => /\bports\b/i.test(g[0])).flatMap(g => g[1].map(n => n[0])));
  return ghostPortSet;
}
// What the completion offers at the caret of text: { prefix, list, lineNum, col,
// lineText }, the words that go on from the word before the caret in the order
// they are offered, or null when nothing is offered there. The first is shown;
// Alt+Down and Alt+Up show the others (ghostNext), so each word of the lists can
// be reached from a prefix: AD shows ADD, and Alt+Down ADC.
function ghostCandidates(text, cursorPos) {
  let before = text.substring(0, cursorPos);
  let lineStart = before.lastIndexOf('\n') + 1;
  let lineText = before.substring(lineStart);
  let col = lineText.length;
  let lineNum = before.split('\n').length - 1;

  let afterCursor = text.substring(cursorPos);
  let restOfLine = afterCursor.split('\n')[0];
  if (restOfLine.trim().length > 0) return null;

  // The word is looked for in the last 64 characters only: searched from every
  // place of a very long line, it took a second a key. A word longer than that
  // gets no suggestion.
  let tail = lineText.slice(-64), tailAt = lineText.length - tail.length;
  if (tailAt > 0 && /^\w+$/.test(tail) && /\w/.test(lineText[tailAt - 1])) return null;
  let tokenMatch = tail.match(/([A-Za-z_]\w*)$/);
  if (!tokenMatch || tokenMatch[1].length < 1) return null;
  let tokenStart = tailAt + tokenMatch.index;
  // After a dot (PATCALLS.IN) or in an INCLUDE line's file name: nothing to complete.
  if (lineText[tokenStart - 1] === '.' || includeNameAt(lineText, tokenStart)) return null;
  let prefix = tokenMatch[1].toUpperCase();

  let beforeToken = lineText.substring(0, tokenStart).trim();
  let candidates = [];
  // A word that is already whole is not stretched to a longer one: Tab after
  // MOV goes to the next tab stop, not to MOVS, and after READ not to READLN.
  // Whole is an instruction the assembler takes (MOVS is not: it still
  // completes to MOVSB), or in the operands a register, label or PATCALLS name.
  // The mnemonic's place: the start of the line, after a label (START: or
  // START :, as the assembler reads it), or after a REP prefix, where only a
  // string instruction can follow. ES: in the operands is not a label.
  let atMnemonic = !beforeToken || /^(\w+\s*:\s*)?(REP|REPE|REPZ|REPNE|REPNZ)?$/i.test(beforeToken);
  let afterRep = /(^|[\s:])REP(E|Z|NE|NZ)?$/i.test(beforeToken);
  const STRING_OP = /^(MOVS|STOS|LODS|CMPS|SCAS)[BW]$/;   // all that may follow REP
  if (atMnemonic ? (afterRep ? STRING_OP.test(prefix) : wholeMnemonic(prefix))
      : HL_REGS.has(prefix) || Object.keys(PATCALLS).some(pc => pc.toUpperCase() === prefix) ||
        [...extractLabels(text)].some(l => l.toUpperCase() === prefix)) return null;

  if (atMnemonic) {
    for (let k of HL_KEYWORDS) { if (k.startsWith(prefix) && k !== prefix && (!afterRep || STRING_OP.test(k))) candidates.push(k); }
    if (!afterRep) for (let d of GHOST_STATEMENT_DIRS) { if (d.startsWith(prefix) && d !== prefix) candidates.push(d); }
  }
  // In the operands: the registers, then the program's labels, then the
  // PATCALLS names; in a port's place (OUT's first operand, IN's second) the
  // board's ports first, then DX, and the other registers last. Before, one list in the order of the
  // alphabet: MOV A offered ADECTO, a service number, before AL and AX, and
  // OUT U offered USER, USRBSE and USRSEG among the ports.
  let rank = () => 0;
  if (!atMnemonic) {
    let stmt = beforeToken.replace(/^\w+\s*:\s*/, ''), mn = (stmt.match(/^[A-Za-z]+/) || [''])[0].toUpperCase(), commas = (stmt.match(/,/g) || []).length;
    let port = (mn === 'OUT' && commas === 0) || (mn === 'IN' && commas === 1), lbls = new Set();
    for (let r of HL_REGS) { if (r.startsWith(prefix) && r !== prefix) candidates.push(r); }
    let labels = extractLabels(text);
    for (let lbl of labels) {
      let u = lbl.toUpperCase();
      if (u.startsWith(prefix) && u !== prefix) { candidates.push(lbl); lbls.add(lbl); }
    }
    for (let pc of Object.keys(PATCALLS)) {
      if (pc.toUpperCase().startsWith(prefix) && pc.toUpperCase() !== prefix) candidates.push(pc);
    }
    let ports = port ? ghostPorts() : null;
    rank = w => port ? (ports.has(w) ? 0 : w === 'DX' ? 1 : lbls.has(w) ? 2 : HL_REGS.has(w) ? 4 : 3) : (HL_REGS.has(w) ? 0 : lbls.has(w) ? 1 : 2);
  }

  if (candidates.length === 0) return null;
  // In order, but HL_KEYWORDS_LATER after the rest: AD stays ADD (app/highlighter/constants.js).
  candidates.sort((a, b) => (rank(a) - rank(b)) || (HL_KEYWORDS_LATER.has(a) - HL_KEYWORDS_LATER.has(b)) || (a < b ? -1 : a > b ? 1 : 0));
  return { prefix, list: candidates, lineNum, col, lineText };
}

let _ghostList = [], _ghostIdx = 0, _ghostPrefix = '';
function updateGhostText() {
  if (!ghostEl) return;
  if (currentFileType() !== 'asm' || ed.readOnly || (typeof virtualActive === 'function' && virtualActive())) { clearGhost(); return; }   // read-only: PATCALLS.INC (built-in), the .md view
  let g = ghostCandidates(ed.value, ed.selectionStart);
  if (!g) { clearGhost(); return; }
  _ghostList = g.list; _ghostIdx = 0; _ghostPrefix = g.prefix;
  _ghostText = g.list[0].substring(g.prefix.length);
  _ghostLine = g.lineNum;
  _ghostCol = g.col;
  _ghostPos = ed.selectionStart;
  _ghostBefore = g.lineText;
  renderGhost(g.lineNum, g.col, _ghostText);
}
// Alt+Down (step 1) and Alt+Up (-1) while a suggestion shows: the next or the
// previous word that fits, round the list. With one word it stays as it is
// (before, the keys took it away, and Tab then put in a tab). False when no
// suggestion shows here.
function ghostNext(step) {
  if (!_ghostText) return false;
  let p0 = ed.selectionStart, v0 = ed.value;
  if (p0 !== _ghostPos || ed.selectionEnd !== p0 || v0.slice(v0.lastIndexOf('\n', p0 - 1) + 1, p0) !== _ghostBefore) { clearGhost(); return false; }
  if (_ghostList.length < 2) return true;
  _ghostIdx = (_ghostIdx + step + _ghostList.length) % _ghostList.length;
  _ghostText = _ghostList[_ghostIdx].substring(_ghostPrefix.length);
  renderGhost(_ghostLine, _ghostCol, _ghostText);
  return true;
}

function extractLabels(text) {
  let labels = new Set();
  let lines = text.split('\n');
  for (let line of lines) {
    let m = line.match(/^([A-Za-z_]\w*)\s*:/);
    if (m) labels.add(m[1]);
    let equ = line.match(/^([A-Za-z_]\w*)\s+EQU\b/i);
    if (equ) labels.add(equ[1]);
  }
  return labels;
}

function renderGhost(lineNum, col, text) {
  if (!ghostEl) return;
  let html = '';
  for (let i = 0; i < lineNum; i++) html += '\n';
  // Columns as the editor draws them: a tab reaches its next stop, the editor's
  // tab-size (visCol, app/main/editor.js); the layer is all spaces.
  let lines = ed.value.split('\n'), widest = 0;
  let cols = typeof visCol === 'function' ? visCol : function (t) { return t.length; };
  let at = cols((lines[lineNum] || '').slice(0, col));
  html += ' '.repeat(at) + text;
  // A suggestion past the right edge is brought into view, as the caret is,
  // but never so far that the word being typed leaves on the left: a dozen
  // columns before the caret stay in view.
  let cw = _charWidth || 8, endX = _padLeft + (at + text.length) * cw, caretX = _padLeft + at * cw;
  if (endX > ed.scrollLeft + ed.clientWidth - cw) {
    let keep = Math.min(12 * cw, ed.clientWidth / 3);
    let want = Math.min(endX - ed.clientWidth + 2 * cw, caretX - _padLeft - keep);
    if (want > ed.scrollLeft) ed.scrollLeft = want;
  }
  // As many lines, and as wide, as the editor's text, so the layer can scroll
  // as far as the editor: else, near the end of a long file, the suggestion
  // showed lines below the caret.
  for (let l of lines) { let w = cols(l); if (w > widest) widest = w; }
  html += '\n'.repeat(Math.max(0, lines.length - lineNum - 1)) + '\n' + ' '.repeat(widest);
  ghostEl.textContent = html;
  ghostEl.hidden = false;
  ghostEl.scrollTop = ed.scrollTop;
  ghostEl.scrollLeft = ed.scrollLeft;
}

function clearGhost() {
  _ghostText = '';
  _ghostList = [];
  _ghostPos = -1;
  _ghostLine = -1;
  _ghostCol = -1;
  if (ghostEl) { ghostEl.textContent = ''; ghostEl.hidden = true; }
}

window._acceptGhost = function() {
  if (!_ghostText || ed.readOnly || (typeof virtualActive === 'function' && virtualActive())) return false;
  // The caret has moved since (a click, Ctrl+A on a Mac, any key): the suggestion is not for here.
  let p0 = ed.selectionStart, v0 = ed.value;
  if (p0 !== _ghostPos || ed.selectionEnd !== p0 || v0.slice(v0.lastIndexOf('\n', p0 - 1) + 1, p0) !== _ghostBefore) { clearGhost(); return false; }
  let pos = ed.selectionStart, text = _ghostText, end = pos + text.length;
  clearGhost();
  // Through editText (app/main/editor.js): the letters typed before it are one
  // step of Ctrl+Z and the completion another, and near the right edge the
  // caret stays in view.
  if (typeof editText === 'function') { editText(ed, pos, pos, text, end, end); return true; }
  ed.value = ed.value.substring(0, pos) + text + ed.value.substring(pos);
  ed.selectionStart = ed.selectionEnd = end;
  return true;
};

// Current execution line bar
let curLineBar = null;
let curLineDrawn = -1;   // the line the bar was last drawn on
let curLineGlide = -1, curLineGlideAt = -1e9, curLineGlideScroll = 0;   // the line it last moved to, when, and the view's scroll at its last draw
let curLineHeld = false;   // a fast Run kept it on an earlier line: a stop draws it on its own
// The next instruction's line (the bar here, the bold number in updLn) belongs
// to the tab whose program was assembled: kept as the tab itself, since the
// first edit of an example or a rename changes its key. After a failed Assemble
// the old program stays loaded, but its line is hidden until it moves again.
// Step, Back, Fwd and Run follow the line when it leaves the view; Assemble and
// Reset do not move the view. During a Run, the wheel, a key typed in the editor
// or any scroll the follow did not make (the scrollbar, the find bar) holds the
// view where it is, through a stop, a change of speed or a trip to another tab,
// until you press Run, Step, Back or Fwd (that brings the line back into view,
// even when it has not changed: a one-line loop) or Assemble again.
// At 100 Hz and above the view moves at most five times a second: a program
// that jumps between the top and the bottom of a long file would otherwise make
// the whole editor flash 30 to 60 times a second. At 5 and 20 Hz it moves at
// every step that needs it.
let followTab = null, followHold = false, followSkip = false, followSet = -1, followForce = false;
let followText = null;   // the text the last Assemble read, which asmLines number (bpProgram, app/main/editor.js)
let staleIP = null, followRebase = false, followDue = false, followAt = 0, tabSwitch = false, quietSwitch = false;
const FOLLOW_GAP = 200;   // ms between two moves of the view during a fast Run
function activeTabObj() { return typeof openTabs !== 'undefined' ? openTabs.find(t => t.key === activeTabKey) || null : null; }
function nextLineShown() {
  // The assembled tab was closed and its file opened again: the new tab takes its place
  if (followTab && typeof openTabs !== 'undefined' && !openTabs.includes(followTab)) {
    let t = activeTabObj();
    if (t && t.key === followTab.key) followTab = t;
  }
  if (followTab && activeTabObj() !== followTab) return false;
  if (staleIP !== null) { if (IP === staleIP) return false; staleIP = null; }
  return true;
}
function quietly(fn, self, args, after) {   // runs Assemble or Reset without following
  followSkip = true;
  try { let r = fn.apply(self, args); if (after) after(r); if (typeof updLn === 'function') updLn(); updateCurLineBar(); return r; }
  finally { followSkip = false; }
}
const doAssembleFollow = doAssemble;
doAssemble = function() {
  return quietly(doAssembleFollow, this, arguments, function(r) {
    if (r === true) { followTab = activeTabObj(); followText = ed.value; followHold = false; followSet = ed.scrollTop; staleIP = null; }   // the view as it is is the follow's own: no hold
    else if (asmLines.length && (!followTab || activeTabObj() === followTab)) staleIP = IP;   // only the assembled tab's own failure
  });
};
const doResetFollow = doReset;
doReset = function() { return quietly(doResetFollow, this, arguments); };
// Run, Step, the steps of Step's menu, Back and Fwd pressed by you end a hold and bring the line into
// view, even when it has not changed. One that does nothing (no history, the
// board connected) leaves the hold as it was.
function stepState() { return [ic, running, IP, stepPast.length, stepFuture.length].join(); }
function released(fn) {
  return function() {
    let held = followHold, before = stepState();
    followHold = false; followForce = true; followSet = ed.scrollTop;
    let r = fn.apply(this, arguments);
    if (stepState() === before) { followHold = held; followForce = false; }
    return r;
  };
}
const doToggleRunFollow = doToggleRun, startFromToggle = released(doToggleRunFollow);
doToggleRun = function() { return running ? doToggleRunFollow.apply(this, arguments) : startFromToggle.apply(this, arguments); };   // Pause keeps the view
// A stop of a Run (Pause, a breakpoint, a speed change) makes the move the
// five-a-second limit put off, or the one Run asked for when it stopped before
// its first step, so the line is in view and your next scroll is your own; and
// it draws the bar on its line if that limit kept it on an earlier one.
const stopRunFollow = stopRun;
stopRun = function() {
  let was = running, r = stopRunFollow.apply(this, arguments);
  if (was && (followDue || followForce || curLineHeld)) updateCurLineBar();
  return r;
};
doStep = released(doStep);
doStepOver = released(doStepOver);   // they run as a Run does: the line is followed till they stop
doStepOut = released(doStepOut);
doNextIteration = released(doNextIteration);
doLoopEnd = released(doLoopEnd);
doBackOut = released(doBackOut);
doStepBack = released(doStepBack);
doStepForward = released(doStepForward);
// Only a wheel or a key in the assembled tab's own editor holds (not in the
// pinned assignment, a Markdown preview or another tab); a touch scroll is seen
// by the view having moved. During a Run the wheel scrolls the editor here, at
// once: the browser's smooth scroll, started while the follow was moving the
// view, sometimes stopped after a pixel and the notch was lost.
function ownView(e) { return running && activeTabObj() === followTab && !(e.target.closest && e.target.closest('.md-side, .md-view')); }
document.querySelector('.ew').addEventListener('wheel', function(e) {
  if (!ownView(e)) return;
  followHold = true;
  if (e.ctrlKey || e.defaultPrevented || (e.target.closest && e.target.closest('.ln, .bc'))) return;   // a pinch zooms; the line numbers scroll it already (app/main/editor.js)
  let unit = e.deltaMode === 1 ? parseFloat(getComputedStyle(ed).lineHeight) || 20 : e.deltaMode === 2 ? ed.clientHeight : 1;
  ed.scrollTop += e.deltaY * unit;
  ed.scrollLeft += e.deltaX * unit;
  e.preventDefault();
}, { passive: false });
ed.addEventListener('keydown', function(e) { if (ownView(e)) followHold = true; });
// Every tab keeps its own view and caret: back on a tab, the editor is where
// you left it (a new tab starts at the top). Before, the view of the tab before
// was kept, cut short by a shorter file, and the caret went to the end. A rename
// keeps the tab, and its view. A view cannot be set while a Markdown preview
// hides the editor: app/editor/mdview.js calls tabViewBack() again once it has
// shown it. Until then the follow waits (tabSwitch); it then takes the view as
// it is, and brings the line into view only if it moved while you were away
// (a Step pressed in another tab), as it would have without the switch.
let shownTab = null, viewWant = null;
function tabViewBack() {
  if (viewWant && viewWant.tab === activeTabObj() && ed.getClientRects().length) {
    let n = ed.value.length;
    ed.setSelectionRange(Math.min(viewWant.sel[0], n), Math.min(viewWant.sel[1], n));
    ed.scrollTop = viewWant.top;
    viewWant = null;
    if (typeof updateStatusBarPos === 'function') updateStatusBarPos();   // Ln, Col of this tab's own cursor
  }
  if (!tabSwitch || viewWant) return;   // still hidden: mdview.js comes back
  tabSwitch = false;
  followRebase = true;
  // An example opened with a Reset (app/files/core.js showTab) assembled during
  // the switch: its new line is drawn without moving the view, as quietly() does.
  let quiet = quietSwitch;
  quietSwitch = false;
  if (quiet) followSkip = true;
  try {
    if (typeof syncScroll === 'function') syncScroll();
    updateCurLineBar();
  } finally { if (quiet) followSkip = false; }
}
const showTabFollow = showTab;
showTab = function() {
  let prev = shownTab || activeTabObj(), top = ed.scrollTop, seen = ed.getClientRects().length > 0;
  let sel = [ed.selectionStart, ed.selectionEnd];
  tabSwitch = true;
  let r;
  try { r = showTabFollow.apply(this, arguments); }
  finally {
    let cur = activeTabObj();
    viewWant = null;
    if (prev && cur !== prev) {
      if (seen) { prev.scrollTop = top; prev.sel = sel; }
      viewWant = { tab: cur, top: cur && cur.scrollTop || 0, sel: cur && cur.sel || [0, 0] };
    }
    shownTab = cur;
    tabViewBack();
    // From one Markdown preview to another the editor stays hidden: the follow
    // must not wait for ever.
    if (tabSwitch) Promise.resolve().then(function() { if (tabSwitch) { viewWant = null; tabViewBack(); } });
  }
  return r;
};
function initCurLineBar() {
  curLineBar = document.getElementById('edCurLine');
}

function updateCurLineBar() {
  if (!curLineBar) return;
  if (tabSwitch) { if (followSkip) quietSwitch = true; return; }   // a tab switch under way: tabViewBack() draws it
  if (!asmLines || !asmLines.length || halt) {
    curLineBar.hidden = true; curLineHeld = false;
    return;
  }
  let curLine = -1;
  for (let al of asmLines) {
    if (al.addr === IP) { curLine = typeof lineNow === 'function' ? lineNow(al.ln) : al.ln; break; }   // where that line is now, after an edit (app/main/editor.js)
  }
  if (curLine <= 0) { curLineBar.hidden = true; curLineHeld = false; curLineDrawn = -1; return; }   // 0: the edit took the line away
  if (!nextLineShown()) { curLineBar.hidden = true; curLineHeld = false; return; }   // another tab, or a failed Assemble
  // A Step, Back or Run that moves to a line out of view scrolls it into view,
  // a third from the top. Only when the line changes (or after a hold): a scroll
  // of your own, with the program paused, stays where you put it.
  // During a Run, a view moved since the follow last set it was moved by you:
  // checked here, not on the scroll event, which can come after the next
  // instruction has already moved it back.
  if (followRebase) { followRebase = false; followSet = ed.scrollTop; }
  if (running && Math.abs(ed.scrollTop - followSet) > 1) followHold = true;
  if (followSkip) { curLineDrawn = curLine; followForce = false; followDue = false; }
  if (curLine !== curLineDrawn || followForce || followDue) {
    let forced = followForce;
    followForce = false; followDue = false;
    curLineDrawn = curLine;
    let y = (curLine - 1) * _lineHeight + _padTop;
    if (!followHold && (y < ed.scrollTop || y + _lineHeight > ed.scrollTop + ed.clientHeight)) {
      let now = performance.now();
      if (running && spd >= 100 && !forced && now - followAt < FOLLOW_GAP) followDue = true;   // moves a little later
      else {
        ed.scrollTop = Math.max(0, y - _padTop - ed.clientHeight / 3);
        followSet = ed.scrollTop;
        followAt = now;
      }
    }
  }
  // During a fast Run (100 Hz and up) it moves at most once in FOLLOW_GAP, as
  // the view does: on every frame it would only flicker from line to line. A
  // move of the view moves it at once, so it never stays out of view.
  let line = curLine, now = performance.now(), wasHeld = curLineHeld;
  curLineHeld = running && spd >= 100 && curLineGlide > 0 && curLine !== curLineGlide && now - curLineGlideAt < FOLLOW_GAP && Math.abs(ed.scrollTop - curLineGlideScroll) < 1;
  if (curLineHeld) line = curLineGlide;
  // Its place in the text glides to the next line after a Step, Back or
  // Forward of up to three lines, with the view where it was at its last
  // draw; the scroll moves it at once. Otherwise it goes to its line at once
  // too: during a Run, or with Steps quicker than the glide, it would never
  // catch up and would stay between two lines; a longer move would sweep
  // across the text; after Reset, Assemble or a switch of tabs (drawn
  // quietly, followSkip) there is no step to show; and from a line a fast
  // Run held it on, the stop (or a change of speed) is no step either.
  if (line !== curLineGlide) {
    let near = curLineGlide > 0 && Math.abs(line - curLineGlide) <= 3 && Math.abs(ed.scrollTop - curLineGlideScroll) < 1;
    curLineBar.style.transition = !running && !followSkip && !wasHeld && near && now - curLineGlideAt >= 150 ? '' : 'none';
    curLineGlide = line; curLineGlideAt = now;
  }
  curLineGlideScroll = ed.scrollTop;
  curLineBar.style.top = ((line - 1) * _lineHeight + _padTop) + 'px';
  curLineBar.style.transform = 'translateY(' + (-ed.scrollTop) + 'px)';
  curLineBar.hidden = false;
  // The bold line number (updLn, app/main/editor.js) goes with it: held on
  // the same line during a fast Run, not a line ahead of it.
  let num = lns && lns.children[line - 1];
  if (num && !num.classList.contains('ln-cur')) {
    let was = lns.querySelector('.ln-cur');
    if (was) was.classList.remove('ln-cur');
    num.classList.add('ln-cur');
  }
}

// Watch panel
// The list is kept in localStorage and comes back after a reload: one list for
// the page, as the panel has one. Two workbench86 tabs each keep their own list
// while open, and a reload brings back the one changed last. Its 16 rows are
// kept, a row of up to 100 characters (a longer one stays for the visit).
// Nothing is written before a row is added.
const WATCH_KEY = 'workbench86_watch';
let watches = (function() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(WATCH_KEY) || '[]'); } catch (_) {}
  return Array.isArray(v) ? v.filter(w => typeof w === 'string' && w.trim() && w.length <= 100).slice(0, 16) : [];
})();
// Storage full or blocked: the rows stay while the page is open, and a line
// above the editor says so (fsLost, app/files/store.js). Before, nothing did.
function saveWatches() {
  let keep = watches.filter(w => w.length <= 100);
  try { if (keep.length) localStorage.setItem(WATCH_KEY, JSON.stringify(keep)); else localStorage.removeItem(WATCH_KEY); }
  catch (_) { if (typeof fsLost === 'function') fsLost('the Watch rows'); }
}

function addWatch() {
  let input = document.getElementById('watchInput');
  if (!input) return;
  let expr = input.value.trim();
  if (!expr) return;
  if (watches.length >= 16) { sLog('Watch holds 16 rows. Remove one with its \u00d7 first.', 1, true); return; }
  watches.push(expr);
  saveWatches();
  input.value = '';
  renderWatches();
}

function removeWatch(idx) {
  watches.splice(idx, 1);
  saveWatches();
  renderWatches();
}

function evalWatch(expr) {
  let u = expr.toUpperCase().trim();
  let regMap = {AX:()=>AX,BX:()=>BX,CX:()=>CX,DX:()=>DX,SI:()=>SI,DI:()=>DI,SP:()=>SP,BP:()=>BP,
    CS:()=>CS,DS:()=>DS,SS:()=>SS,ES:()=>ES,IP:()=>IP,FLAGS:()=>FLAGS,
    AH:()=>getAH(),AL:()=>getAL(),BH:()=>getBH(),BL:()=>getBL(),
    CH:()=>getCH(),CL:()=>getCL(),DH:()=>getDH(),DL:()=>getDL()};
  if (regMap[u]) return hex16(regMap[u]());

  // 0080:1000, DS:1000, DS:1000H, 0080:[1000] (app/render/core.js).
  let lab = segOffForm286(u);
  if (lab) return hex8(rb(pa(lab.seg, lab.off))) + ' (' + hex16(rw(pa(lab.seg, lab.off))) + ')';

  let dsOff = u.match(/^\[?([0-9A-F]+)H?\]?$/);
  if (dsOff) {
    let off = parseInt(dsOff[1], 16);
    let b = rb(pa(DS, off));
    let w = rw(pa(DS, off));
    return hex8(b) + ' (' + hex16(w) + ')';
  }

  let indirect = u.match(/^\[(\w+)\]$/);
  if (indirect && regMap[indirect[1]]) {
    let addr = regMap[indirect[1]]();
    let b = rb(pa(DS, addr));
    return hex8(b) + ' @' + hex16(addr);
  }

  if (typeof labels !== 'undefined' && labels) {
    // Only the program's own names: a watch named constructor is not one.
    let own = k => Object.prototype.hasOwnProperty.call(labels, k) ? labels[k] : undefined;
    let lbl = own(u) || own(expr);
    if (lbl !== undefined) {
      let b = rb(pa(CS, lbl));
      return hex16(lbl) + ' -> ' + hex8(b);
    }
  }

  return '?';
}

function renderWatches() {
  let el = document.getElementById('watchList');
  if (!el) return;
  if (!watches.length) {
    el.innerHTML = '<span class="watch-empty">Add expressions above (registers, addresses, labels)</span>';
    return;
  }
  let html = '';
  for (let i = 0; i < watches.length; i++) {
    let val = evalWatch(watches[i]);
    html += `<div class="watch-row"><span class="watch-expr">${esc(watches[i])}</span><span class="watch-val">${val}</span><button class="watch-del" onclick="removeWatch(${i})" aria-label="Remove ${esc(watches[i])} from Watch">&times;</button></div>`;
  }
  el.innerHTML = html;
}

// Ports panel
const PORT_DEFS = [
  ['UCRREG1', 0x80], ['UCRREG2', 0x82], ['UCRREG3', 0x84],
  ['UMODEREG', 0x86], ['UPORT1CTL', 0x88], ['UIRQEN', 0x8A],
  ['UPORT1', 0x90], ['UPORT2', 0x92],
  ['UTIMER1', 0x94], ['USTATUS', 0x9E]
];

// The Ports tab of Settings (app/panels/settings.js): the simulator's MUART
// registers, read from the simulator when the tab is drawn.
function buildPortsModal() {
  let box = document.getElementById('setPorts');
  if (!box) return;
  let locked = typeof simLocked === 'function' && simLocked();
  let foot = document.getElementById('setPortsFoot');
  if (foot) foot.hidden = locked;
  if (locked) {   // the board is connected: the simulator's ports are not the board's
    box.innerHTML = '<p class="set-note">Ports edits the simulator only, never the board. Disconnect (or Simulate anyway) to use it.</p>';
    return;
  }
  let rows = PORT_DEFS.map(([name, addr]) =>
    `<div class="port-row"><label for="port_${name}">${name}</label><span class="port-addr">${hex8(addr)}H</span><input id="port_${name}" type="text" class="port-val" maxlength="2" spellcheck="false"></div>`
  ).join('');
  box.innerHTML = `<h4 class="set-h">MUART port settings</h4><div class="port-grid">${rows}</div>`;
  readPortValues();
}

function openPorts() { if (typeof openSettings286 === 'function') openSettings286('ports'); }
function closePorts() { if (typeof closeSettings286 === 'function') closeSettings286(); }

function readPortValues() {
  for (let [name, addr] of PORT_DEFS) {
    let input = document.getElementById('port_' + name);
    if (input) input.value = hex8(ioPorts[addr]);
  }
}

function writePortValues() {
  for (let [name, addr] of PORT_DEFS) {
    let input = document.getElementById('port_' + name);
    if (input) {
      let val = parseInt(input.value, 16);
      if (!isNaN(val)) ioPorts[addr] = val & 0xFF;
    }
  }
  renderAll();
  sLog('Port values written.', 0);
}

// Empty editor state
let welcomeEl = null;

function initWelcome() {
  welcomeEl = document.getElementById('edWelcome');
}

// The editor stays under the welcome screen, empty, and inert: Tab, a click
// or a key does not reach it, so nothing is typed into a file that is not
// there. A focus in it goes to the screen's first button.
function showWelcome() {
  if (welcomeEl) welcomeEl.hidden = false;
  document.querySelector('.ew').classList.add('ew-empty');
  let wrap = document.querySelector('.ed-wrap'), had = wrap && wrap.contains(document.activeElement);
  if (wrap) wrap.inert = true;
  let first = had && welcomeEl && welcomeEl.querySelector('.ew-action');
  if (first) first.focus();
}

function hideWelcome() {
  if (welcomeEl) welcomeEl.hidden = true;
  document.querySelector('.ew').classList.remove('ew-empty');
  let wrap = document.querySelector('.ed-wrap');
  if (wrap) wrap.inert = false;
}

// Init
(function initEditorFeatures() {
  measureCharWidth();
  document.fonts.ready.then(measureCharWidth);
  initTooltip();
  initGhost();
  initCurLineBar();
  initWelcome();
  buildPortsModal();   // nothing until Settings shows the Ports tab

  ed.addEventListener('mousemove', onEditorMouseMove);
  // Scrolling moves the text under a still pointer: the tooltip no longer belongs to it.
  ed.addEventListener('scroll', function() { clearTimeout(_tooltipLate); hideTooltip(); });
  ed.addEventListener('mouseleave', function() {
    clearTimeout(_tooltipLate);   // a move held back must not bring the tooltip back
    hideTooltip();
    updateOccHighlight(null);
  });

  ed.addEventListener('input', function() {
    clearTimeout(_tooltipLate); hideTooltip();   // the text under a tooltip may have moved
    updateGhostText();
  });

  ed.addEventListener('blur', clearGhost);
  // Alt+Down and Alt+Up (Option on a Mac) show the next and the previous word
  // that fits, and leave a single one as it is. Any other key that moves the
  // caret leaves the suggestion behind: Tab must not put it at the new place.
  ed.addEventListener('keydown', function (e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        ghostNext(e.key === 'ArrowDown' ? 1 : -1)) { e.preventDefault(); return; }
    if (e.key === 'Escape' || /^(Home|End|PageUp|PageDown|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.key)) clearGhost();
  });
  ed.addEventListener('click', function() { clearGhost(); updateGhostText(); });

  let origSync = syncScroll;
  syncScroll = function() {
    origSync();
    if (ghostEl) {
      ghostEl.scrollTop = ed.scrollTop;
      ghostEl.scrollLeft = ed.scrollLeft;
    }
    updateCurLineBar();
  };

  let watchInput = document.getElementById('watchInput');
  if (watchInput) {
    watchInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); addWatch(); }
    });
  }
  if (watches.length) renderWatches();   // the list kept from the last visit

  // The welcome screen waits for the saved tabs (restoreSavedFiles, app/files/store.js).
})();
