// ============================================================
// workbench86 Files Core: Tabs, file loading, open/close
// ============================================================

let activeFileEl = null;
let openTabs = [];
let activeTabKey = null;

// A file name from outside (Open, a zip) without the marks that turn text
// around: with U+202E in it, odev4\u202Emsa.c showed as odev4c.asm.
function nameClean(name) {
  return name.replace(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
}

// The editor is the live copy of the active file. The tab's content, and for a file in
// My files its stored content, are refreshed from it here, before anything reads them.
function syncActiveTab() {
  if (!activeTabKey) return;
  let val = document.getElementById('ed').value;
  let cur = openTabs.find(t => t.key === activeTabKey);
  if (cur) cur.content = val;
  let df = dynamicFiles.find(f => f.name === activeTabKey);
  if (df && !(cur && cur.ex)) df.content = val;   // an example's tab is not your file of that name (getFileContent)
}

// Current text of any file: open tab first, then your file, example, built-in sample.
// A file of yours can have an example's title or a sample's name: an older build's Open
// kept a file's name as it was (Fibonacci, led_blink.asm). The name is then your file's
// everywhere, and the example's text never goes into its tab: one key typed there
// wrote the example's text over yours.
function getFileContent(key) {
  syncActiveTab();
  let tab = openTabs.find(t => t.key === key), df = dynamicFiles.find(f => f.name === key);
  if (tab && !(tab.ex && df)) return tab.content;   // an example's tab is not your file of its name
  if (df) return df.content;
  if (EX[key] !== undefined) return EX[key];
  let ef = EXTRA_FILES.find(f => f.name === key);
  return ef ? ef.content : '';
}
// An example or a sample is not opened, copied or downloaded from its row while a file
// of yours has its name: says so. The row clicked (fileEl) gives its mark back to the
// row of the open file.
function exShadowed(key, fileEl) {
  if (!isUserFile(key)) return false;
  if (fileEl && fileEl === activeFileEl) {
    fileEl.classList.remove('active');
    activeFileEl = activeTabKey && document.querySelector('.fb-file[data-key="' + CSS.escape(activeTabKey) + '"]');
    if (activeFileEl) activeFileEl.classList.add('active'); else activeFileEl = null;
  }
  let kind = EX[key] !== undefined ? 'example' : 'sample';
  sLog('My files has a file of yours named ' + key + ', the name of this ' + kind + '. Rename that file to use the ' + kind + '.', 1);
  let b = document.getElementById('errorBanner');
  exSaid = b && !b.hidden ? document.getElementById('errorMsg').textContent : null;
  return true;
}
// That refusal goes, red banner and red line, at the next press or key (not a modifier
// alone), as a name box's refusal goes when the box is left (fbBoxLeave, app/files/tree.js);
// one said again by that press comes back.
let exSaid = null;
function exSaidGoes(e) {
  if (exSaid === null || (e.type === 'keydown' && /^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key))) return;
  let said = exSaid;
  exSaid = null;
  fbBoxLeave(said);
}
document.addEventListener('pointerdown', exSaidGoes, true);
document.addEventListener('keydown', exSaidGoes, true);

function loadExByKey(key, fileEl) {
  if (!EX[key] || exShadowed(key, fileEl)) return;
  syncActiveTab();
  let existing = openTabs.find(t => t.key === key);
  if (!existing) {
    openTabs.push({key, content: EX[key], ex: true});
  }
  showTab(key, openTabs.find(t => t.key === key).content, fileEl, true);
}

// Shows tab key with text in the editor and marks its file in the tree (fileEl
// when the caller has it), then redraws the tabs, breadcrumb and status bar.
// reset: Reset the simulator too, as opening an example does.
function showTab(key, text, fileEl, reset) {
  if (typeof hideWelcome === 'function') hideWelcome();
  activeTabKey = key;
  if (typeof bpShow === 'function') bpShow(key);   // its own breakpoints (app/main/editor.js)
  document.getElementById('ed').value = text;
  if (typeof resetEditorHistory === 'function') resetEditorHistory();
  updLn(); updateHighlight();
  if (reset) doReset();
  if (activeFileEl) activeFileEl.classList.remove('active');
  if (fileEl) { fileEl.classList.add('active'); activeFileEl = fileEl; }
  else highlightFileInTree(key);
  renderTabs();
  if (typeof updateBreadcrumb === 'function') updateBreadcrumb(key);
  if (typeof updateStatusBarFileType === 'function') updateStatusBarFileType();
  if (typeof updateStatusBarPos === 'function') updateStatusBarPos();   // the cursor of this file, not the last one's
  if (typeof hideTooltip === 'function') hideTooltip();   // a message of F8 or of a row of Problems was for the file before
}

// No tab open: an empty editor, nothing marked in the tree, the welcome page.
function showNoTab() {
  activeTabKey = null;
  if (typeof bpShow === 'function') bpShow(null);
  document.getElementById('ed').value = '';
  if (typeof resetEditorHistory === 'function') resetEditorHistory();
  document.getElementById('edHL').innerHTML = '';
  document.getElementById('lns').innerHTML = '';
  if (activeFileEl) { activeFileEl.classList.remove('active'); activeFileEl = null; }
  if (typeof showWelcome === 'function') showWelcome();
  if (typeof updateBreadcrumb === 'function') updateBreadcrumb(null);
  if (typeof updateStatusBarPos === 'function') updateStatusBarPos();
  if (typeof hideTooltip === 'function') hideTooltip();
}

function switchTab(key) {
  syncActiveTab();
  let tab = openTabs.find(t => t.key === key);
  if (!tab) return;
  if (EX[key] && !isUserFile(key)) {
    let fileEl = document.querySelector('.fb-file[data-key="' + CSS.escape(key) + '"]');
    loadExByKey(key, fileEl);
    return;
  }
  showTab(key, tab.content, null);
}

// Edits to an example or sample live only in its tab while files are not kept in this
// browser (otherwise the first edit makes a copy, see copyOnEdit). A file in My files keeps them.
function unsavedTabs(keys) {
  return openTabs.filter(t => keys.includes(t.key) && t.dirty && !isUserFile(t.key));
}
function confirmDiscard(tabs) {
  if (!tabs.length) return true;
  let names = tabs.map(t => fileLabel(t.key)).join(', ');
  return confirm(names + (tabs.length > 1 ? ' have' : ' has') + ' edits that are not saved anywhere.\nClose and lose them?\n\n(Cancel, then press Ctrl+S to download.)');
}

function closeTab(key, e) {
  if (e) { e.stopPropagation(); e.preventDefault(); }
  syncActiveTab();
  let idx = openTabs.findIndex(t => t.key === key);
  if (idx < 0) return;
  if (!confirmDiscard(unsavedTabs([key]))) return;
  openTabs.splice(idx, 1);
  if (activeTabKey === key) {
    if (openTabs.length > 0) {
      let newIdx = Math.min(idx, openTabs.length - 1);
      switchTab(openTabs[newIdx].key);
    } else {
      showNoTab();
    }
  }
  renderTabs();
}

function closeAllTabs() {
  syncActiveTab();
  if (!confirmDiscard(unsavedTabs(openTabs.map(t => t.key)))) return;
  openTabs = [];
  showNoTab();
  renderTabs();
  sLog('Ready.', 0);
}

function fileLabel(key) {
  if (typeof isVirtualKey === 'function' && isVirtualKey(key)) return 'PATCALLS.INC (built-in)';   // app/files/virtual.js
  if (typeof EX_META !== 'undefined' && EX_META[key] && !isUserFile(key)) return EX_META[key].file;
  let df = folderEntry(key);   // a file of the bound folder: its path there (app/files/folder.js)
  if (df) return df.disk.name;
  // A file's path in My files (app/files/paths.js), as it is: an older build's name
  // without a dot (Lab.3/Odev1) too, so its row, tab and download agree.
  if (fileBase(key).includes('.') || isUserFile(key)) return key;
  return exLabel(key);
}
// An example's file name, also while a file of yours has its title (getFileContent).
function exLabel(key) {
  if (typeof EX_META !== 'undefined' && EX_META[key]) return EX_META[key].file;
  let short = key.replace(/^PA(\d+):\s*/, 'pa$1_').replace(/^HW:\s*/, 'hw_');
  short = short.replace(/\s+/g, '_').toLowerCase();
  return short + '.asm';
}

// The name a row and a tab show: the file's own name, without its folders
// (fileLabel keeps them; a copy, a translation and a zip need them).
function fileDisplayName(key) { return fileBase(fileLabel(key)); }
// The name a download and a zip give a file. A name without a dot (an older build's
// Lab.3/Odev1 or x., an opened Makefile) is assembly here, as its tab says, so it gets
// .asm: Open and Load files from a zip take only names with an extension. What Windows
// refuses is made safe as a zip makes it (pathSaveName, app/files/paths.js).
function fileSaveName(key) { return pathSaveName(fileDisplayName(key)); }

function updateAsmBtnLabel() {
  let btn = document.getElementById('asmBtn');
  if (!btn) return;
  let hl = isHighLevelFile();
  btn.innerHTML = hl ? '&#9654; Translate to ASM' : '&#9654; Assemble';
  btn.className = hl ? 'b b-blu' : 'b bp';
  updateEditorPlaceholder();
}

// What an empty editor says, by the file's type: before, a new .c, .py or .md
// file also said "8086 Assembly".
function updateEditorPlaceholder() {
  let ed = document.getElementById('ed');
  if (!ed) return;
  let ext = fileExt(activeTabKey || '').toLowerCase();
  if (!/^[a-z0-9]+$/.test(ext)) ext = 'asm';
  let lang = isHighLevelFile() && { c: 'C', cpp: 'C++', py: 'Python', java: 'Java', go: 'Go' }[ext];   // as the button: Translate to ASM only where it is offered
  ed.placeholder = lang ? (ext === 'py' ? '# ' : '// ') + lang + ': press Translate to ASM'   // short: a phone shows some 38 characters
    : ext === 'md' ? 'Markdown text' : ext === 'txt' ? 'Text' : '; 8086 Assembly (workbench86)';
}

// The active tab scrolled into the strip, if it is out of it.
function tabsShowActive(bar) {
  let act = bar.querySelector('.tab.active');
  if (!act) return;
  let r = act.getBoundingClientRect(), b = bar.getBoundingClientRect();
  if (r.left < b.left) bar.scrollLeft -= b.left - r.left;
  else if (r.right > b.right) bar.scrollLeft += r.right - b.right;
}
function renderTabs() {
  let bar = document.getElementById('tabBar');
  if (!bar) return;
  // The strip is built again. The focus stays in it (Enter on a tab's ×, a tab's menu by
  // keyboard): on that tab's ×; when it closed, on the × of the tab now in its place (the
  // next one, or the last), else the active tab's, else the welcome page's first button.
  // The strip keeps its scroll, and the active tab is brought into view.
  let fe = document.activeElement, inBar = bar.contains(fe), was = inBar && fe.closest('.tab') ? fe.closest('.tab').wbKey : null, sx = bar.scrollLeft;
  let wasAt = was !== null ? Array.from(bar.children).indexOf(fe.closest('.tab')) : -1;
  bar.innerHTML = '';
  updateAsmBtnLabel();
  // Two open files of one name in different folders: their tabs add the folder.
  let named = new Map();
  openTabs.forEach(t => { let n = fileDisplayName(t.key); named.set(n, (named.get(n) || 0) + 1); });
  openTabs.forEach(t => {
    // For a file of the bound folder the dot means: not saved in the folder yet.
    let inFolder = isFolderFile(t.key), dirty = inFolder ? folderUnsaved(t.key) : t.dirty;
    let tab = document.createElement('div');
    tab.className = 'tab' + (t.key === activeTabKey ? ' active' : '') + (dirty ? ' dirty' : '');
    let label = document.createElement('span');
    label.className = 'tab-label';
    label.textContent = fileDisplayName(t.key);
    let dir = fileDir(fileLabel(t.key));
    if (dir && named.get(label.textContent) > 1) {
      let d = document.createElement('span');
      d.className = 'tab-dir';
      d.textContent = dir;
      label.appendChild(d);
    }
    let where = typeof filePath286 === 'function' ? filePath286(t.key) : t.key;   // folder and name (app/main/editor.js)
    label.title = dirty ? where + (inFolder ? ' (not saved in the folder yet, Ctrl+S saves it)' : ' (changed since it was opened or downloaded)') : where;
    let close = document.createElement('button');
    close.type = 'button';
    close.className = 'tab-close';
    close.setAttribute('aria-label', 'Close ' + fileLabel(t.key));
    close.textContent = '\u00D7';
    close.addEventListener('click', function(e) { closeTab(t.key, e); });
    tab.appendChild(label);
    tab.appendChild(close);
    tab.wbKey = t.key;   // for the focus above: a property, not an attribute
    tab.addEventListener('click', function() { switchTab(t.key); });
    tab.addEventListener('contextmenu', function(e) {
      e.preventDefault(); e.stopPropagation();
      showTabContextMenu(e, t.key);
    });
    bar.appendChild(tab);
  });
  bar.scrollLeft = sx;
  tabsShowActive(bar);
  // The strip also changes width after it is built (the check-while-typing badge beside
  // it comes and goes, the window is turned): the active tab stays in view then too. A
  // new tab hides the badge and its first check shows it again, often before the next
  // frame, which the ResizeObserver then does not see as a change: so once more at that
  // frame, when the badge is settled.
  if (!bar.wbSized && typeof ResizeObserver === 'function') { bar.wbSized = true; new ResizeObserver(() => tabsShowActive(bar)).observe(bar); }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => tabsShowActive(bar));
  let act = bar.querySelector('.tab.active');
  if (inBar) {
    let t = Array.from(bar.children).find(x => x.wbKey === was) || (wasAt >= 0 && bar.children[Math.min(wasAt, bar.children.length - 1)]) || act || bar.querySelector('.tab');
    let to = t ? t.querySelector('.tab-close') : document.querySelector('#edWelcome:not([hidden]) button');
    if (to) to.focus();
  }
  let dl = document.getElementById('fbDownloadBtn');
  if (dl) dl.disabled = !activeTabKey || (typeof isVirtualKey === 'function' && isVirtualKey(activeTabKey));
  // A file kept only while its tab was open goes with it (app/files/sync.js).
  if (typeof fsKeptClosed === 'function') fsKeptClosed();
  scheduleAutosave();   // the open tabs and the active one are saved too (app/files/save.js)
}

function showTabContextMenu(e, key) {
  hideCtxMenu();
  newCtxMenu(e.clientX, e.clientY);
  let addItem = ctxAdd, addSep = ctxSep;

  addItem('Close', function() { closeTab(key); });
  addItem('Close others', function() {
    syncActiveTab();
    if (!confirmDiscard(unsavedTabs(openTabs.map(t => t.key).filter(k => k !== key)))) return;
    let keep = openTabs.find(t => t.key === key);
    openTabs = keep ? [keep] : [];
    if (keep) showTab(key, keep.content, null);
    else { activeTabKey = key; renderTabs(); }
  });
  addItem('Close all', function() { closeAllTabs(); });
  // The built-in PATCALLS.INC is not a file: nothing to copy, save or download.
  if (typeof isVirtualKey === 'function' && isVirtualKey(key)) { showCtxMenu(); return; }
  addSep();
  addItem('Copy path', function() {
    navigator.clipboard.writeText(key).then(() => sLog('Copied: ' + key, 0));
  });
  if (isFolderFile(key)) addItem('Save in the folder (Ctrl+S)', function() { folderSave(key); });
  addItem(isFolderFile(key) ? 'Download' : 'Download (Ctrl+S)', function() { downloadFile(key); });
  addItem(isUserFile(key) ? 'Duplicate' : 'Make an editable copy', function() { duplicateFile(key); });

  showCtxMenu();
}

function highlightFileInTree(key) {
  if (activeFileEl) activeFileEl.classList.remove('active');
  let el = document.querySelector('.fb-file[data-key="' + CSS.escape(key) + '"]');
  if (!el) return;
  el.classList.add('active'); activeFileEl = el;
  // Open the folders around it (through their own click handler) and bring it into view.
  for (let it = el.closest('.fb-folder-items'); it; it = it.parentElement.closest('.fb-folder-items'))
    if (it.classList.contains('collapsed') && it.previousElementSibling) it.previousElementSibling.click();
  el.scrollIntoView({block: 'nearest'});
}

function loadEx() {
  let s = document.getElementById('ex').value;
  if (EX[s]) loadExByKey(s, null);
}

// An open tab keeps its text. Only `replace` (Open from PC, Translate to ASM) overwrites
// it, and a file of yours replaces the example or sample of its name open in a tab (`ex`:
// a tab of one; a file of that name came from another tab since).
function openFileInTab(key, content, fileEl, replace, ex) {
  syncActiveTab();
  let existing = openTabs.find(t => t.key === key);
  if (!existing) { existing = {key, content}; if (ex) existing.ex = true; openTabs.push(existing); }
  else if (replace || (existing.ex && !ex && isUserFile(key))) {
    existing.content = content; existing.dirty = false; delete existing.ex;
    let df = dynamicFiles.find(f => f.name === key);
    if (df) df.content = content;
  }
  showTab(key, existing.content, fileEl);
}

// A tab opened as an example or a sample before your saved files came back (a slow start),
// when one of them has its name: from now on it is your file's tab, so that name never
// shows the example's text. Edits made in it first go to a copy, as copy on edit makes
// one. Returns the copies, "name as copy" (fsStart, app/files/store.js).
function exTabsYield() {
  syncActiveTab();
  let copies = [], changed = false;
  openTabs.forEach(function(t) {
    let df = t.ex && dynamicFiles.find(f => f.name === t.key);
    if (!df) return;
    changed = true;
    if (!t.dirty) { setFileText(df, df.content); return; }   // drops ex, shows your text
    let from = EX[t.key] !== undefined ? exLabel(t.key) : t.key;
    let name = uniqueName(from, n => fsNameTaken(n) || nameClash(mineRoot(), n));
    copies.push(pathSay(from) + ' as ' + pathSay(name));
    if (activeTabKey === t.key) activeTabKey = name;
    t.key = name; delete t.ex;
    addDynamicFile(name, t.content, 'local');
  });
  if (!changed) return copies;
  renderTabs();
  if (activeTabKey && typeof updateBreadcrumb === 'function') { updateBreadcrumb(activeTabKey); updateStatusBarFileType(); }
  return copies;
}

// Dynamic files
let dynamicFiles = [];

function addDynamicFile(name, content, folder) {
  let existing = dynamicFiles.find(f => f.name === name);
  if (existing) { existing.content = content; }
  else {
    let f = {name, content, folder: folder || 'generated'};
    folderAdopt(f);   // into the bound folder, if My files is one (app/files/folder.js)
    dynamicFiles.push(f);
    if (typeof bpFresh === 'function') bpFresh(name);   // a new file has no breakpoints yet (app/main/editor.js)
  }
  buildExDropdown();
  scheduleAutosave();
}

// Files made in this page (New, Open from PC, copies, Translate to ASM). They can be
// renamed and deleted; examples and the built-in samples cannot. Download and Ctrl+S
// are in app/files/save.js.
function isUserFile(key) { return dynamicFiles.some(f => f.name === key); }

// Any change to the editor text: typing, Replace, and from app/main/editor.js Tab, undo
// and redo. The first change to an example makes it a copy in My files while files are
// kept (copyOnEdit, app/files/save.js). The tab shows a dot until the file is downloaded, or for a
// file of a bound folder, until it is saved there.
function editorChanged() {
  if (typeof isVirtualKey === 'function' && isVirtualKey(activeTabKey)) return;   // PATCALLS.INC (built-in): not a file (app/files/virtual.js)
  let t = openTabs.find(x => x.key === activeTabKey);
  if (activeTabKey && (!isUserFile(activeTabKey) || (t && t.ex)) && filesKept()) copyOnEdit();
  t = openTabs.find(x => x.key === activeTabKey);
  if (t && !t.dirty) { t.dirty = true; renderTabs(); }
  folderEdited();
  scheduleAutosave();
}
document.getElementById('ed').addEventListener('input', editorChanged);
