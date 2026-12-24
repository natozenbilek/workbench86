// The errors found while typing (app/editor/analysis.js), or why there are none to go to.
function liveGoCmd(dir) {
  if (typeof liveGo === 'function' && liveGo(dir)) return;
  sLog(typeof liveCheck !== 'undefined' && !liveCheck ? 'Check while typing is off (Settings, View).' : 'Errors are found while typing in an .asm file.', 0, true);
}

(function () {
  const COMMANDS = [
    { label: 'Assemble',           key: 'Ctrl+Enter', run: () => { if (!compileIfC()) doAssemble(); } },
    { label: 'Go to Next Error',     key: 'F8',       run: () => liveGoCmd(1) },
    { label: 'Go to Previous Error', key: 'Shift+F8', run: () => liveGoCmd(-1) },
    { label: 'Show Problems',        key: '',         run: () => showProblems286() },   // app/panels/bottom.js
    { label: 'Go to Definition',     key: '',         run: () => gotoDefinitionCmd() },
    { label: 'Open PATCALLS.INC (built-in)', key: '', run: () => openPatcallsTab() },
    { label: 'Run',                key: '',           run: () => doToggleRun() },
    { label: 'Step',               key: 'F11',        run: () => doStep() },
    { label: 'Step Over',          key: 'F10',        run: () => doStepOver() },
    { label: 'Step Out',           key: 'Shift+F11',  run: () => doStepOut() },
    { label: 'Back Out of the Call', key: '',         run: () => doBackOut() },
    { label: 'Next Loop Iteration', key: '',          run: () => doNextIteration() },
    { label: "Run to the Loop's End", key: '',        run: () => doLoopEnd() },
    { label: 'Step Back',          key: '',           run: () => doStepBack() },
    { label: 'Step Forward',       key: '',           run: () => doStepForward() },
    { label: 'Toggle Breakpoint on This Line', key: 'F9', run: () => bpToggleHere() },   // app/main/editor.js
    { label: 'Reset',              key: '',           run: () => (typeof simLocked === 'function' && simLocked()) ? simLockedNotice() : doReset() },
    { label: 'Toggle Theme',       key: '',           run: () => toggleTheme() },
    { label: 'Open Ports',         key: '',           run: () => openPorts() },
    { label: 'Export/Import',      key: '',           run: () => openExport() },
    { label: 'ISA Guide',          key: 'F1',         run: () => openGuide() },
    { label: 'Connect Device',     key: '',           run: () => serialConnect() },
    { label: 'Upload Program',     key: '',           run: () => uploadProgram() },
    { label: 'How to use: lessons', key: '',           run: () => lessonStart() },   // app/lessons/ui.js
    { label: 'New File',           key: '',           run: () => newEmptyFile() },
    { label: 'Open File from Computer', key: '',      run: () => document.getElementById('openFile').click() },
    { label: 'Download Current File',   key: 'Ctrl+S', run: () => downloadCurrent() },
    { label: 'Download All as Zip',     key: '',       run: () => downloadAllZip() },
    { label: 'Load Files from Zip',     key: '',       run: () => document.getElementById('openZip').click() },
    { label: 'Make a Copy of Current File', key: '',  run: () => activeTabKey ? duplicateFile(activeTabKey) : sLog('Open a file first.', 1) },
    { label: 'Close Tab',          key: '',           run: () => closeTab(activeTabKey) },
    { label: 'Collapse All Panels',key: '',           run: () => document.querySelectorAll('.cd:not(.cd-hero)').forEach(el => el.classList.add('collapsed')) },   // Current instruction has no header to open it again
    { label: 'Expand All Panels',  key: '',           run: () => document.querySelectorAll('.cd').forEach(el => el.classList.remove('collapsed')) },
    { label: 'Settings',                            key: '', run: () => openSettings286() },   // app/panels/settings.js
    { label: 'Show or Hide the Files',               key: '', run: () => toggleExplorer() },
    { label: 'Show or Hide the Debug Panel',         key: '', run: () => toggleDebugPanel() },
    { label: 'Show or Hide the Bytes Column',       key: '', run: () => { setBytesCol286(!bytesColOn); prefSet286(BYTES_KEY, bytesColOn ? 'on' : ''); } },   // a lasting choice, as in Settings
  ];

  let overlay = null, input = null, list = null, activeIdx = 0, filtered = [];

  function fuzzy(query, str) {
    let qi = 0;
    const q = query.toLowerCase(), s = str.toLowerCase();
    for (let i = 0; i < s.length && qi < q.length; i++) if (s[i] === q[qi]) qi++;
    return qi === q.length;
  }

  function render() {
    const q = input.value.trim();
    filtered = q ? COMMANDS.filter(c => fuzzy(q, c.label)) : COMMANDS.slice();
    activeIdx = 0;
    list.innerHTML = '';
    filtered.forEach((cmd, i) => {
      const item = document.createElement('div');
      item.className = 'cmd-palette-item' + (i === 0 ? ' active' : '');
      item.innerHTML = `<span class="cmd-palette-label">${cmd.label}</span>${cmd.key ? `<span class="cmd-palette-key">${cmd.key}</span>` : ''}`;
      item.addEventListener('mousedown', e => { e.preventDefault(); execute(i); });
      item.addEventListener('mousemove', () => setActive(i));
      list.appendChild(item);
    });
  }

  function setActive(i) {
    const items = list.querySelectorAll('.cmd-palette-item');
    items[activeIdx] && items[activeIdx].classList.remove('active');
    activeIdx = i;
    items[activeIdx] && items[activeIdx].classList.add('active');
    items[activeIdx] && items[activeIdx].scrollIntoView({ block: 'nearest' });
  }

  function execute(i) {
    const cmd = filtered[i], from = opener;
    close();
    if (cmd) { try { cmd.run(); } catch (e) { console.warn('[palette]', e); } }
    if (typeof refreshSettings286 === 'function') refreshSettings286();   // an open Settings shows what the command changed
    // A dialog the command opened (Settings, the guide) gives the focus back, when
    // it closes, to where it was before the palette, not to the page. Its
    // app/ui/dialog-keys.js observer has run by now and noted the page.
    Promise.resolve().then(function() {
      let ov = [...document.querySelectorAll('.exp-ov, .guide-ov')].find(o => !o.hidden && o.backTo === document.body);
      if (ov && from && from !== document.body && from.isConnected) ov.backTo = from;
    });
  }

  let opener = null;   // a control in a dialog the palette was opened over, to get the focus back on close
  function open() {
    if (overlay) return;
    opener = document.activeElement;
    overlay = document.createElement('div');
    overlay.className = 'cmd-palette';
    overlay.innerHTML = `
      <div class="cmd-palette-box">
        <input class="cmd-palette-input" type="text" placeholder="Type a command…" autocomplete="off" spellcheck="false">
        <div class="cmd-palette-list"></div>
      </div>`;
    document.body.appendChild(overlay);
    input = overlay.querySelector('.cmd-palette-input');
    list  = overlay.querySelector('.cmd-palette-list');
    render();
    input.focus();
    input.addEventListener('input', render);
    input.addEventListener('keydown', onKey);
    overlay.addEventListener('mousedown', e => { if (e.target === overlay) { e.preventDefault(); close(); } });   // the focus does not drop to the page first
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = input = list = null;
    let to = opener;
    opener = null;
    // Only into a dialog: elsewhere the focus stays off the editor, as before,
    // so keys typed for a program run from the palette still reach the program.
    if (to && to.closest && to.closest('.exp-ov, .guide-ov') && to.isConnected && to.getClientRects().length) to.focus();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }   // this Escape is the palette's alone, not the find bar's under it
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((activeIdx + 1) % (filtered.length || 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((activeIdx - 1 + (filtered.length || 1)) % (filtered.length || 1)); }
    // stopPropagation: the board's key queue (core/io/state.js) must not take this Enter as 0DH.
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); execute(activeIdx); }
  }

  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && e.key === 'P') { e.preventDefault(); overlay ? close() : open(); }
  });

  window.openCommandPalette = open;
  window.closeCommandPalette = close;
})();
