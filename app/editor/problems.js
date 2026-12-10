// ============================================================
// workbench86 Problems: what the Problems tab under the editor shows
// ============================================================
//
// The rows and the words of the Problems tab, from what the check while typing
// (app/editor/analysis.js) found, or Assemble where the check does not run;
// app/panels/bottom.js draws them. Nothing here touches the page, so
// tests/problems.test.js runs it without one.
//
// info is one of:
//   { marks }       the marks of the line numbers: a Map from a line to its messages
//   { asm, why, gone }  the same Map, from the last Assemble of this tab, where
//                   the check does not run: why is 'off' (Settings, View),
//                   'stopped' (a file too long or too slow to check) or 'na'
//                   (an .inc or .txt file: Assemble takes it, the check does
//                   not); gone counts its errors on lines changed since, which
//                   wait for the next Assemble
//   { off }         Check while typing is off, and no Assemble yet
//   { stopped }     too long or too slow to check, and no Assemble yet
//   { na }          no tab, or a tab that is not an .asm file
//   { waiting }     an .asm tab not checked yet
// The count is the one the button at the right of the tabs shows: a message is
// one row, also when a line has two. Where nothing found errors there is no count.

// The tab's label and the name a screen reader reads. No count when every
// error of the last Assemble was on a line changed since: none is known.
function problemsLabel(info) {
  let marks = info.marks || info.asm;
  if (!marks) return { label: 'Problems', name: 'Problems' };
  let n = 0;
  for (let msgs of marks.values()) n += msgs.length;
  if (!n && info.gone) return { label: 'Problems', name: 'Problems' };
  return { label: 'Problems (' + n + ')', name: 'Problems, ' + (n ? n + (n === 1 ? ' error' : ' errors') : 'no errors') };
}

// The rows, the text where there is no row, and the note above the rows.
function problemsView(info) {
  let v = problemsLabel(info), marks = info.marks || info.asm;
  v.rows = [];
  v.note = '';
  if (marks) {
    for (let [ln, msgs] of marks) {
      for (let msg of msgs) v.rows.push({ ln, msg, text: 'Line ' + ln + ': ' + msg });
    }
    v.rows.sort((a, b) => a.ln - b.ln);   // stable: the messages of a line keep their order
    let why = info.why === 'off' ? 'Check while typing is off' : info.why === 'na' ? 'Only .asm files are checked while typing' : 'Not checked while typing';
    if (info.asm && v.rows.length) v.note = why + ': these are the errors of the last Assemble' +
      (info.gone ? ' on lines not changed since. Assemble again to check the changed lines.' : '.');
    v.empty = v.rows.length ? '' : !info.asm ? 'No problems'
      : info.gone ? why + ': the errors of the last Assemble were on lines changed since. Assemble again to check them.'
      : why + ': the last Assemble found no errors.';
    return v;
  }
  v.empty = info.off ? 'Check while typing is off (Settings, View). Assemble lists the errors here.'
    : info.stopped ? 'Not checked while typing: Assemble lists the errors here.'
    : info.waiting ? 'Checking…'
    : 'Errors are found while typing in an .asm file.';
  return v;
}
