// ============================================================
// workbench86 Markdown: a small reader for assignment texts
// ============================================================
// Turns Markdown into HTML for the read-only view of a .md file, such as the
// odev.md a teacher puts in a zip next to the skeleton .asm. It knows headings
// (# and underlined), paragraphs, lists (nested by indentation), fenced code
// blocks, block quotes, tables, rules, and inside a line code, bold, italic,
// links and backslash escapes.
//
// Nothing in the text runs: every character is escaped before any markup is
// added, so HTML and scripts in the file show as text. Only http and https
// addresses become links, and they open in a new tab with rel="noopener
// noreferrer"; a javascript:, data: or any other address stays plain text.
// Images are not loaded; their alt text is shown instead.
//
// A file cannot hang the page: a line longer than MD_MAX_LINE is shown as plain
// text, quotes nest at most MD_MAX_DEPTH deep, the rest as text, and the lines
// of a document past MD_MAX_WORK show their [, * and _ as text.
//
// No DOM is used here, so tests/markdown.test.js runs it in node.

const MD_MAX_LINE = 4000;
const MD_MAX_FILL = 10000;   // empty cells the tables of one document may add to short rows
const MD_MAX_DEPTH = 8;
// The patterns for links, images, bold and italic look for the end of a mark
// from each [, * and _, so a line costs up to its length times their number.
// A document gets this much in all; a line that would go past it is shown as
// plain text. Before, 250 lines of *_a took 1.5 s a render in Chrome, and of
// ![ 10 s and more in JavaScriptCore.
const MD_MAX_WORK = 20000000;

function mdEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function mdSafeUrl(url) {
  return /^https?:\/\/[^\s\u0000]+$/i.test(url) ? url : null;
}

function mdLink(url, inner) {
  return `<a href="${mdEsc(url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
}

// One line of text: escapes, code spans, links, images, bold and italic. Parts
// that are done are kept aside as numbered slots (NUL n NUL), so that later
// patterns never look inside them; no address may contain a NUL. doc.work is
// what the document has left of MD_MAX_WORK (renderMarkdown).
function mdInline(text, doc) {
  text = String(text).replace(/\u0000/g, '');
  if (text.length > MD_MAX_LINE) return mdEsc(text);
  let work = doc ? text.length * (text.match(/[[*_]/g) || []).length : 0;
  if (work && (doc.work -= work) < 0) return mdEsc(text);
  let slots = [];
  const keep = html => '\u0000' + (slots.push(html) - 1) + '\u0000';
  const fill = s => s.replace(/\u0000(\d+)\u0000/g, (m, n) => slots[+n]);
  // Code spans: nothing inside them is markup, and \ stays a backslash.
  let out = '', parts = text.split(/(`+)/);
  for (let i = 0; i < parts.length; i++) {
    let p = parts[i];
    if (/^`+$/.test(p)) {
      let close = parts.indexOf(p, i + 2);
      if (close > i) {
        out += keep('<code>' + mdEsc(fill(parts.slice(i + 1, close).join('')).trim()) + '</code>');
        i = close;
        continue;
      }
    }
    // \* and the like: the character itself, never markup.
    out += p.replace(/\\([\\*_{}[\]()#+\-.!|<>~])/g, (m, c) => keep(mdEsc(c)));
  }
  // Images, then links: the address is checked as written (an address may hold
  // balanced parentheses: https://en.wikipedia.org/wiki/X_(Y)); the label may
  // hold code or an image, which are filled in at once.
  out = out.replace(/!\[([^\]\u0000]*)\]\(\s*<?((?:[^()\s<>\u0000]|\([^()\s\u0000]*\))*)>?(?:\s+"[^"\u0000]*")?\s*\)/g,
    (m, alt) => keep('<span class="md-img" title="Images are not shown">[image' + (alt ? ': ' + mdEsc(alt) : '') + ']</span>'));
  out = out.replace(/\[([^\]]+)\]\(\s*<?((?:[^()\s<>\u0000]|\([^()\s\u0000]*\))*)>?(?:\s+"[^"\u0000]*")?\s*\)/g, (m, label, url) => {
    let safe = mdSafeUrl(url), inner = fill(mdInlineMarks(mdEsc(label)));
    return keep(safe ? mdLink(safe, inner) : inner);
  });
  out = out.replace(/<(https?:\/\/[^\s<>\u0000]+)>/gi, (m, url) => keep(mdLink(url, mdEsc(url))));
  out = out.replace(/(^|[\s(])(https?:\/\/[^\s<>()\u0000]+[^\s<>()\u0000.,;:!?'"])/gi,
    (m, pre, url) => pre + keep(mdLink(url, mdEsc(url))));
  out = mdInlineMarks(mdEsc(out));
  // A line that ends in two spaces breaks there. A loop, not / +$/, which
  // tried every space of a long run before the end: 250 lines of a, 3,990
  // spaces, a and two spaces took 4 to 17 s a render in JavaScriptCore.
  let end = out.length;
  while (end > 0 && out[end - 1] === ' ') end--;
  if (out.length - end >= 2) out = out.slice(0, end) + '<br>';
  return fill(out);
}

// Bold and italic on text that is already escaped.
function mdInlineMarks(s) {
  return s.replace(/\*\*\*(?=\S)(.*?\S)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(?=\S)(.*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w])__(?=\S)(.*?\S)__(?=[^\w]|$)/g, '$1<strong>$2</strong>')
    .replace(/\*(?=\S)([^*]*?\S)\*/g, '<em>$1</em>')
    .replace(/(^|[^\w])_(?=\S)(.*?\S)_(?=[^\w]|$)/g, '$1<em>$2</em>');
}

const MD_LIST = /^([ \t]*)([-*+]|\d{1,9}[.)])[ \t]+([^]*)$/;
const MD_FENCE = /^ {0,3}(`{3,}|~{3,})([^]*)$/;
const MD_RULE = /^ {0,3}([-*_])( *\1){2,} *$/;

// A table's delimiter row: | --- | :-: | --: |, as many cells as the head.
function mdIsTableSep(line, head) {
  if (line.length > MD_MAX_LINE || !line.includes('-')) return false;
  let cells = mdCells(line);
  return cells.length === mdCells(head).length && cells.every(c => /^:?-+:?$/.test(c));
}

// The cells of a table row; \| is a | inside a cell. (No look-behind in the
// regular expressions: Safari before 16.4 rejects the whole file for one.)
function mdCells(line) {
  let s = line.trim(), cells = [], cur = '';
  if (s.startsWith('|')) s = s.slice(1);
  for (let k = 0; k < s.length; k++) {
    if (s[k] === '\\' && s[k + 1] === '|') { cur += '\\|'; k++; }
    else if (s[k] === '|') { cells.push(cur.trim()); cur = ''; }
    else cur += s[k];
  }
  if (cur.trim() || !s.endsWith('|')) cells.push(cur.trim());
  return cells;
}

function mdHeading(line) {
  let m = line.match(/^ {0,3}(#{1,6})(?:[ \t]+|$)/);
  if (!m) return null;
  // The text, without a closing run of #s that follows a space (# C# keeps its #).
  let t = line.slice(m[0].length).trimEnd(), k = t.length;
  while (k > 0 && t[k - 1] === '#') k--;
  if (k === 0 || t[k - 1] === ' ' || t[k - 1] === '\t') t = t.slice(0, k).trimEnd();
  return { level: m[1].length, text: t };
}

function mdIsBlockStart(line, next) {
  if (line.length > MD_MAX_LINE) return true;
  return !!mdHeading(line) || MD_FENCE.test(line) || /^ {0,3}>/.test(line) || MD_LIST.test(line) ||
    MD_RULE.test(line) || (line.includes('|') && next !== undefined && mdIsTableSep(next, line));
}

// The list that starts at lines[i]: items nested by their indentation.
function mdList(lines, i, fill) {
  let html = '', stack = [];   // {indent, tag}
  let item = null;
  const flush = () => { if (item !== null) { html += mdInline(item, fill); item = null; } };
  for (; i < lines.length; i++) {
    let line = lines[i], m = line.length > MD_MAX_LINE ? null : line.match(MD_LIST);
    if (!m) {
      if (!line.trim()) { if (i + 1 < lines.length && lines[i + 1].length <= MD_MAX_LINE && MD_LIST.test(lines[i + 1])) continue; break; }
      if (item !== null && /^\s+\S/.test(line)) { item += ' ' + line.trim(); continue; }   // the item goes on
      break;
    }
    let indent = m[1].replace(/\t/g, '    ').length, tag = /\d/.test(m[2]) ? 'ol' : 'ul';
    flush();
    while (stack.length && indent < stack[stack.length - 1].indent) html += `</li></${stack.pop().tag}>`;
    let top = stack[stack.length - 1];
    if (!top || indent > top.indent) {
      let start = tag === 'ol' && parseInt(m[2], 10) !== 1 ? ` start="${parseInt(m[2], 10)}"` : '';
      html += `<${tag}${start}><li>`;
      stack.push({ indent, tag });
    } else if (top.tag !== tag) {
      html += `</li></${stack.pop().tag}><${tag}><li>`;
      stack.push({ indent, tag });
    } else html += '</li><li>';
    item = m[3];
  }
  flush();
  while (stack.length) html += `</li></${stack.pop().tag}>`;
  return { html, next: i };
}

function renderMarkdown(src, depth, fill) {
  depth = depth || 0;
  fill = fill || { left: MD_MAX_FILL, work: MD_MAX_WORK };   // shared with the quotes inside it
  let lines = String(src == null ? '' : src).replace(/\r\n?/g, '\n').split('\n');   // tabs stay, so code keeps its columns
  let html = '', i = 0;
  while (i < lines.length) {
    let line = lines[i], next = lines[i + 1], m, h;
    if (!line.trim()) { i++; continue; }
    if (line.length > MD_MAX_LINE) { html += `<p>${mdEsc(line)}</p>`; i++; continue; }
    if ((m = line.match(MD_FENCE)) && !(m[1][0] === '`' && m[2].includes('`'))) {
      let ch = m[1][0], len = m[1].length, body = [];
      for (i++; i < lines.length; i++) {
        let c = lines[i].match(/^ {0,3}(`{3,}|~{3,}) *$/);
        if (c && c[1][0] === ch && c[1].length >= len) break;
        body.push(lines[i]);
      }
      i++;
      html += `<pre class="md-code"><code>${mdEsc(body.join('\n'))}</code></pre>`;
      continue;
    }
    if ((h = mdHeading(line))) { html += `<h${h.level}>${mdInline(h.text, fill)}</h${h.level}>`; i++; continue; }
    if (MD_RULE.test(line)) { html += '<hr>'; i++; continue; }
    if (line.includes('|') && next !== undefined && mdIsTableSep(next, line)) {
      let head = mdCells(line), aligns = mdCells(next).map(c => /^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : /^:/.test(c) ? 'left' : '');
      const cell = (tag, c, k) => `<${tag}${aligns[k] ? ` style="text-align:${aligns[k]}"` : ''}>${mdInline(c, fill)}</${tag}>`;
      html += '<table><thead><tr>' + head.map((c, k) => cell('th', c, k)).join('') + '</tr></thead><tbody>';
      // A short row gets empty cells up to the header's width, as on GitHub, as long
      // as the document's tables stay within MD_MAX_FILL added cells; a row that
      // would go past that keeps only its own cells. Under a wide header many short
      // rows, or many such tables, would make the page huge.
      for (i += 2; i < lines.length && lines[i].trim() && lines[i].includes('|') && lines[i].length <= MD_MAX_LINE; i++) {
        let cells = mdCells(lines[i]).slice(0, head.length), pad = head.length - cells.length;
        if (pad > 0 && pad <= fill.left) { fill.left -= pad; while (cells.length < head.length) cells.push(''); }
        html += '<tr>' + cells.map((c, k) => cell('td', c, k)).join('') + '</tr>';
      }
      html += '</tbody></table>';
      continue;
    }
    if (/^ {0,3}>/.test(line)) {
      let inner = [];
      for (; i < lines.length && /^ {0,3}>/.test(lines[i]); i++) inner.push(lines[i].replace(/^ {0,3}> ?/, ''));
      html += depth < MD_MAX_DEPTH ? `<blockquote>${renderMarkdown(inner.join('\n'), depth + 1, fill)}</blockquote>`
        : `<blockquote><p>${mdEsc(inner.join('\n'))}</p></blockquote>`;
      continue;
    }
    if (MD_LIST.test(line)) {
      let r = mdList(lines, i, fill);
      html += r.html; i = r.next;
      continue;
    }
    let para = [], level = 0;
    for (; i < lines.length && lines[i].trim(); i++) {
      // A line of = or - under a paragraph makes it a heading.
      if (para.length && /^ {0,3}(=+|-+) *$/.test(lines[i])) { level = lines[i].trim()[0] === '=' ? 1 : 2; i++; break; }
      if (para.length && mdIsBlockStart(lines[i], lines[i + 1])) break;
      para.push(lines[i]);
    }
    if (level) html += `<h${level}>${para.map(l => mdInline(l.trim(), fill)).join(' ')}</h${level}>`;
    else html += '<p>' + para.map((l, k) => mdInline(k < para.length - 1 ? l.replace(/^\s+/, '') : l.trim(), fill)).join('\n') + '</p>';
  }
  return html;
}
