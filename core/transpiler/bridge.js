// ============================================================
// workbench86 Transpiler Bridge: UI integration for transpiler
// ============================================================

function compileIfC() {
  if (!isHighLevelFile()) return false;
  let cSrc = document.getElementById('ed').value;
  let report = {};
  let sourceKey = activeTabKey;
  // The language is the file's: // is a comment in C and a floor division in Python.
  let ext = /\.(\w+)$/.exec(sourceKey ? fileLabel(sourceKey) : '');
  let asmCode = compileCtoASM(cSrc, report, ext ? ext[1].toLowerCase() : '');
  // The file's own name: a file of a bound folder can have a longer key (app/files/folder.js).
  let baseName = (sourceKey ? fileLabel(sourceKey) : 'output').replace(/\.(c|cpp|py|java|go)$/, '');
  // The last translation's file is replaced; a file of yours, of the bound folder or a
  // sample with that name is not (blink.asm next to blink.c gives blink-2.asm).
  let asmKey = uniqueName(baseName + '.asm', n => fsSource(n) !== undefined || folderHas(n) ||
    dynamicFiles.some(f => f.name === n && f.folder !== 'generated'));

  // Save current source tab content
  if (sourceKey) {
    let cur = openTabs.find(t => t.key === sourceKey);
    if (cur) cur.content = cSrc;
  }

  // Generate the .asm file in the tree, open it in its tab and assemble it there.
  // doAssemble only works while an .asm tab is active, and Upload and Run sends what
  // that tab assembles. On assembler errors doAssemble's message stays in the log.
  // replace: a second translation must overwrite the .asm tab that is already open.
  // The last translation's breakpoints follow its lines to the new text, as for
  // Open over a file (before, they stayed on their numbers, and were stored
  // for the old text).
  let was = dynamicFiles.find(f => f.name === asmKey);
  if (was && typeof bpEdit === 'function') bpEdit(asmKey, typeof bpText === 'function' ? bpText(asmKey) : was.content, asmCode);
  addDynamicFile(asmKey, asmCode, 'generated');
  openFileInTab(asmKey, asmCode, null, true);
  // Lines it does not translate become ; comments in the .asm: said, so a loop
  // with a condition or an if is not taken for translated (before, the message
  // was the same as for a whole translation).
  // The count is in each form the status bar can hold; the full text is its
  // tooltip (before, at 1280 and 1366 pixels the bar cut it off before the count).
  if (doAssemble() === true) { let said = trSaid(asmKey, report); sLogFit(said.forms, said.more, 0); }
  return true;
}
// What the status bar says after Translate to ASM: "Translated → x.asm &
// assembled", then the lines it did not translate. With no main, nothing was
// translated, and it says that alone (before: "Translated → x.asm & assembled.
// Nothing was translated: …").
function trSaidText(asmKey, report) { return trSaid(asmKey, report).forms[0]; }
// The same in shorter forms, for a narrow status bar (the last one fits at
// 375 px), the count kept in each; more: every line left out, when the text
// names only the first 5.
function trSaid(asmKey, report) {
  if (report.noMain) return { forms: ['Nothing was translated into ' + asmKey + ': only what is inside main is translated, and this file has no main.',
    'Nothing translated: this file has no main.', 'No main: nothing translated.', 'No main.'], more: '' };
  let k = report.skipped, n = k.length, done = 'Translated \u2192 ' + asmKey;
  if (!n) return { forms: [done + ' & assembled.', done + '.', 'Translated.'], more: '' };
  let count = n === 1 ? '1 line' : n + ' lines';
  return { forms: [done + ' & assembled' + trSkippedText(k, asmKey), done + ': ' + count + ' not translated (' + (n > 5 ? k.slice(0, 5).join(', ') + ', \u2026' : k.join(', ')) + ').',
    done + ': ' + count + ' not translated.', count + ' not translated.', n + ' not translated.'], more: n > 5 ? 'Not translated: lines ' + k.join(', ') + '.' : '' };
}
// ". 2 lines were not translated (lines 3 and 7): they are ; comments in x.asm.",
// or nothing when every line was translated.
function trSkippedText(lines, asmKey) {
  let n = lines.length;
  if (!n) return '';
  let at = n === 1 ? 'line ' + lines[0] : n > 5 ? 'lines ' + lines.slice(0, 5).join(', ') + ', \u2026'
    : 'lines ' + lines.slice(0, -1).join(', ') + ' and ' + lines[n - 1];
  return '. ' + (n === 1 ? '1 line was' : n + ' lines were') + ' not translated (' + at + '): ' +
    (n === 1 ? 'it is a ; comment' : 'they are ; comments') + ' in ' + asmKey + '.';
}
