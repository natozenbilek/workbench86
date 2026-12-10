// ============================================================
// workbench86 Highlighter Render: Syntax highlighting functions
// ============================================================

function currentFileType() {
  if (!activeTabKey) return 'asm';
  if (activeTabKey.endsWith('.c') || activeTabKey.endsWith('.cpp')) return 'c';
  if (activeTabKey.endsWith('.py')) return 'py';
  if (activeTabKey.endsWith('.java')) return 'java';
  if (activeTabKey.endsWith('.go')) return 'go';
  if (/\.md$/i.test(activeTabKey)) return 'md';   // shown by app/editor/mdview.js
  return 'asm';
}
// C, C++, Python, Java and Go: what Translate to ASM takes. A .md file is neither.
function isHighLevelFile() { let t = currentFileType(); return t !== 'asm' && t !== 'md'; }

function highlightLineC(line) {
  let trimmed = line.trimStart();
  if (trimmed.startsWith('//')) return esc(line.substring(0, line.length - trimmed.length)) + `<span class="hl-c">${esc(trimmed)}</span>`;
  if (trimmed.startsWith('/*')) return `<span class="hl-c">${esc(line)}</span>`;
  if (trimmed.startsWith('*') || trimmed.startsWith('*/')) return `<span class="hl-c">${esc(line)}</span>`;
  if (trimmed.startsWith('#')) return `<span class="hl-d">${esc(line)}</span>`;

  let result = hlReplace(line, /("[^"]*"|'[^']*')|(0[xX][0-9A-Fa-f]+|\b[0-9]+\b)|(\b[A-Za-z_]\w*\b)(\s*\()?|(->|<<|>>|&&|\|\||[!=<>]=)/g,
    function(m, str, num, word, paren, op) {
      if (str) return `<span class="hl-s">${esc(str)}</span>`;
      if (num) return `<span class="hl-n">${esc(num)}</span>`;
      if (op) return `<span class="hl-p">${esc(op)}</span>`;
      if (word) {
        if (C_KEYWORDS.has(word)) return `<span class="hl-k">${esc(word)}</span>` + (paren || '');
        if (C_TYPES.has(word)) return `<span class="hl-d">${esc(word)}</span>` + (paren || '');
        if (paren) return `<span class="hl-d">${esc(word)}</span>` + paren;
        return esc(word);
      }
      return esc(m);
    }
  );
  return result;
}

function highlightLineGeneric(line, keywords, commentStr, blockComment, builtins) {
  let trimmed = line.trimStart();
  if (trimmed.startsWith(commentStr)) return esc(line.substring(0, line.length - trimmed.length)) + `<span class="hl-c">${esc(trimmed)}</span>`;
  if (blockComment && (trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/'))) return `<span class="hl-c">${esc(line)}</span>`;
  if (trimmed.startsWith('@')) return `<span class="hl-d">${esc(line)}</span>`;

  let result = hlReplace(line, /("[^"]*"|'[^']*'|`[^`]*`)|(0[xX][0-9A-Fa-f]+|\b[0-9]+(?:\.[0-9]+)?\b)|(\b[A-Za-z_]\w*\b)(\s*\()?|(:=|->|<<|>>|&&|\|\||[!=<>]=)/g,
    function(m, str, num, word, paren, op) {
      if (str) return `<span class="hl-s">${esc(str)}</span>`;
      if (num) return `<span class="hl-n">${esc(num)}</span>`;
      if (op) return `<span class="hl-p">${esc(op)}</span>`;
      if (word) {
        if (keywords.has(word)) return `<span class="hl-k">${esc(word)}</span>` + (paren || '');
        if (builtins && builtins.has(word)) return `<span class="hl-d">${esc(word)}</span>` + (paren || '');
        if (paren) return `<span class="hl-d">${esc(word)}</span>` + paren;
        if (/^[A-Z]/.test(word)) return `<span class="hl-l">${esc(word)}</span>`;
        return esc(word);
      }
      return esc(m);
    }
  );
  return result;
}

// Colouring a very long line costs more than it is worth: it is shown as
// plain text.
const HL_MAX_LINE = 4000;

function highlightLine(line) {
  if (line.length > HL_MAX_LINE) return esc(line);
  let ft = currentFileType();
  if (ft === 'c') return highlightLineC(line);
  if (ft === 'py') return highlightLineGeneric(line, PY_KEYWORDS, '#', false, PY_BUILTINS);
  if (ft === 'java') return highlightLineGeneric(line, JAVA_KEYWORDS, '//', true, JAVA_TYPES);
  if (ft === 'go') return highlightLineGeneric(line, GO_KEYWORDS, '//', false, GO_BUILTINS);
  if (ft === 'md') return esc(line);

  // ASM highlighting
  let ci = -1;
  let inStr = false, strCh = '';
  for (let i = 0; i < line.length; i++) {
    let c = line[i];
    if (inStr) { if (c === strCh) inStr = false; }
    else if (c === "'" || c === '"') { inStr = true; strCh = c; }
    else if (c === ';') { ci = i; break; }
  }
  let code = ci >= 0 ? line.substring(0, ci) : line;
  let comment = ci >= 0 ? line.substring(ci) : '';

  let result = hlReplace(code, /('[^']*'|"[^"]*")|(\$)|(\b[0-9][0-9A-Fa-f]*[Hh]\b|\b0[Xx][0-9A-Fa-f]+\b|\b[0-9]+[Bb]\b|\b[0-9]+\b)|(\.[A-Za-z_]\w*)|(\b[A-Za-z_]\w*\b)/g,
    function(m, str, dollar, num, dotword, word, at, whole) {
      if (str) return `<span class="hl-s">${esc(str)}</span>`;
      if (dollar) return `<span class="hl-n">$</span>`;
      if (num) return `<span class="hl-n">${esc(num)}</span>`;
      if (dotword) return `<span class="hl-l">${esc(dotword)}</span>`;
      if (word) {
        let u = word.toUpperCase();
        if (HL_KEYWORDS.has(u)) return `<span class="hl-k">${esc(word)}</span>`;
        if (HL_REGS.has(u)) return `<span class="hl-r">${esc(word)}</span>`;
        if (HL_DIRS.has(u)) return `<span class="hl-d">${esc(word)}</span>`;
        // Refused by the assembler where an instruction or SEG goes: plain text,
        // not a label. Elsewhere (MOVS: NOP, JMP MOVS) it is a name, as it takes it.
        if (HL_UNSUPPORTED.has(u) && hlRefusedAt(whole, at, word)) return esc(word);
        // PATCALLS of PATCALLS.INC is part of a file name, not the label PATCALLS.
        let occCls = (window._highlightedSymbol && u === window._highlightedSymbol && whole[at + word.length] !== '.') ? ' hl-occ' : '';
        return `<span class="hl-l${occCls}">${esc(word)}</span>`;
      }
      return esc(m);
    }
  );

  if (comment) result += `<span class="hl-c">${esc(comment)}</span>`;
  return result;
}

// MOVS, STOS, LODS, CMPS, SCAS and SEG where the assembler refuses them: in
// the place of the mnemonic (at the start, after a label or a REP prefix),
// unless the word starts the line as a label (MOVS:) or as the name of an
// EQU, DB, DW or ORG (MOVS EQU 6, MOVS ORG 0100H). SEG is refused in an operand too, except as the
// whole target of a jump, a call or a loop (JMP SEG). Elsewhere they are
// names, as the assembler takes them. Before, MOVS EQU 6 was drawn plain with
// "Not supported here", and MOV AX,SEG as a name.
function hlRefusedAt(line, at, word) {
  let before = line.slice(0, at), after = line.slice(at + word.length);
  if (/^\s*$/.test(before) && /^(?:\s*:|\s+(?:EQU|DB|DW|ORG)\b)/i.test(after)) return false;
  if (/^\s*(?:[A-Za-z_]\w*\s*:\s*)?(?:REP(?:E|Z|NE|NZ)?\s+)?$/i.test(before)) return true;
  if (word.toUpperCase() !== 'SEG') return false;
  return !(/^\s*(?:[A-Za-z_]\w*\s*:\s*)?(?:J[A-Z]+|CALL|LOOP[A-Z]*)\s+$/i.test(before) && /^\s*(?:;.*)?$/.test(after));
}

function esc(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

// line.replace(re, fn) for the highlighters, except that the text between the
// matches is escaped too: a <, > or & there is written as text, never as part
// of a tag. fn gets what replace gives it: the match, the groups, where the
// match starts and the whole line.
function hlReplace(line, re, fn) {
  let out = '', last = 0, m;
  re.lastIndex = 0;
  while ((m = re.exec(line))) {
    if (!m[0]) { re.lastIndex++; continue; }
    out += esc(line.slice(last, m.index)) + fn.apply(null, [...m, m.index, line]);
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}

function updateHighlight() {
  let lines = ed.value.split('\n');
  // A line the check while typing marks (app/editor/analysis.js) gets a wavy
  // line under its code.
  let marks = typeof liveMarks === 'function' ? liveMarks() : null;
  edHL.innerHTML = lines.map((l, i) => marks && marks.has(i + 1) ? highlightErrLine(l) : highlightLine(l)).join('\n') + '\n';
  if (ed.value.includes('\0')) hlKeepNul(edHL, ed.value);
  fitScrollReach();   // a long line can bring in a scrollbar without any scroll
}

// The HTML parser drops U+0000, which the editor keeps. Each one goes back
// into the coloured layer as text, so that both layers hold the same
// characters and a browser draws them alike under the caret. The walk goes by
// UTF-16 code unit, as the text does, so that a NUL between the two halves of
// a pair (an emoji) goes back too.
function hlKeepNul(root, text) {
  let walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), node, pos = 0;
  while ((node = walk.nextNode())) {
    let data = node.data, out = '';
    for (let i = 0; i < data.length; i++) {
      while (text[pos] === '\0') { out += '\0'; pos++; }
      out += data[i];
      pos++;
    }
    node.data = out;
  }
}

// The code of a line, without its indent, the spaces after it and its comment
// (cut as the assembler cuts it), inside the span that draws the wavy line.
function highlightErrLine(l) {
  let code = stripComment(l), body = code.trim();
  if (!body) return highlightLine(l);
  let lead = code.length - code.trimStart().length;
  return esc(code.slice(0, lead)) + '<span class="hl-err">' + highlightLine(body) + '</span>' +
    esc(code.slice(lead + body.length)) + (code.length < l.length ? highlightLine(l.slice(code.length)) : '');
}

function syncScroll() {
  fitScrollReach();
  lns.scrollTop = ed.scrollTop;
  edHL.scrollTop = ed.scrollTop;
  edHL.scrollLeft = ed.scrollLeft;
}

// Scrollbars that take up room (a mouse on macOS, Windows) let the editor
// scroll further than the colours, the line numbers and the bytes column next
// to it, which have none: by the scrollbar's height at the end of a long file,
// so the selection and the coloured text drift a line apart. The layers on top
// stop where the editor's own scrollbars start, and the columns beside it get
// that much more room at the bottom, so all of them scroll as far as it does.
function fitScrollReach() {
  let sbH = ed.offsetHeight - ed.clientHeight, sbW = ed.offsetWidth - ed.clientWidth;
  for (let el of [edHL, document.getElementById('edGhost')]) {
    if (!el) continue;
    el.style.bottom = sbH > 0 ? sbH + 'px' : '';
    el.style.right = sbW > 0 ? sbW + 'px' : '';
  }
  for (let el of [lns, document.getElementById('bytesCol')]) {
    if (el) el.style.paddingBottom = sbH > 0 ? 'calc(var(--sp-4) + ' + sbH + 'px)' : '';
  }
}
