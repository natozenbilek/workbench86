// ============================================================
// workbench86 Files Tree: File browser tree, context menus,
// extra files, inline editing
// ============================================================

const EXTRA_FILES = [
  { folder: 'c', name: 'led_blink.c', content: '/* LED blink: workbench86 pseudo-C\n * This is educational pseudo-code.\n * Use "Translate to ASM" to convert to 8086 Assembly.\n */\n#include <workbench86.h>\n\nvoid main() {\n    port_init(PORT2, OUTPUT);\n    unsigned char val = 0x01;\n    while (1) {\n        outport(PORT2, val);\n        delay_ms(500);\n        val = (val << 1) | (val >> 7);\n    }\n}' },
  { folder: 'python', name: 'counter.py', content: '# Binary counter on D0-D7 LEDs\n# workbench86 pseudo-Python, educational\n# Use "Translate to ASM" to convert to 8086 Assembly\nfrom workbench86 import *\n\ndef main():\n    port_init(PORT2, OUTPUT)\n    i = 0\n    while True:\n        outport(PORT2, i)\n        delay_ms(200)\n        i = i + 1' },
  { folder: 'go', name: 'chase.go', content: '// LED chase: rotating light on D0-D7\n// workbench86 pseudo-Go, educational\n// Use "Translate to ASM" to convert to 8086 Assembly\npackage main\n\nimport "workbench86"\n\nfunc main() {\n    portInit(PORT2, OUTPUT)\n    val := 0x01\n    for {\n        outport(PORT2, val)\n        delayMs(300)\n        val = (val << 1) | (val >> 7)\n    }\n}' },
  { folder: 'java', name: 'blink.java', content: '// LED blink on/off cycle\n// workbench86 pseudo-Java, educational\n// Use "Translate to ASM" to convert to 8086 Assembly\nimport workbench86.*;\n\npublic class Blink {\n    public static void main(String[] args) {\n        portInit(PORT2, OUTPUT);\n        while (true) {\n            outport(PORT2, 0xFF);\n            delayMs(500);\n            outport(PORT2, 0x00);\n            delayMs(500);\n        }\n    }\n}' },
  { folder: 'cpp', name: 'counter.cpp', content: '// Binary counter with C++\n// workbench86 pseudo-C++, educational\n// Use "Translate to ASM" to convert to 8086 Assembly\n#include <workbench86.h>\n\nint main() {\n    port_init(PORT2, OUTPUT);\n    for (uint8_t i = 0; ; i++) {\n        outport(PORT2, i);\n        delay_ms(200);\n    }\n}' },
  { folder: 'asm', name: 'led_blink.asm', content: '; LED blink: all D0-D7 LEDs on, delay, off, EXIT\n        ORG     0100H\n        INCLUDE PATCALLS.INC\n        ; MUART init\n        MOV     AL,0FFH\n        OUT     UCRREG1,AL\n        OUT     UCRREG2,AL\n        OUT     UCRREG3,AL\n        OUT     UMODEREG,AL\n        OUT     UPORT1CTL,AL\n        ; LEDs on\n        MOV     AL,0FFH\n        OUT     UPORT2,AL\n        ; Delay\n        MOV     CX,0FFFFH\nWAIT1:  NOP\n        LOOP    WAIT1\n        ; LEDs off\n        MOV     AL,00H\n        OUT     UPORT2,AL\n        MOV     AH,EXIT\n        INT     28H' },
  { folder: 'asm', name: 'knight_rider.asm', content: '; LED Knight Rider: bouncing pattern D0-D7-D0 on Port 2\n        ORG     0100H\n        INCLUDE PATCALLS.INC\n        ; MUART init\n        MOV     AL,0FFH\n        OUT     UCRREG1,AL\n        OUT     UCRREG2,AL\n        OUT     UCRREG3,AL\n        OUT     UMODEREG,AL\n        OUT     UPORT1CTL,AL\nAGAIN:  ; Shift left D0 to D7\n        MOV     BL,01H\n        MOV     DL,8\nSLEFT:  MOV     AL,BL\n        OUT     UPORT2,AL\n        MOV     CX,0FFFFH\nDLY1:   NOP\n        LOOP    DLY1\n        SHL     BL,1\n        DEC     DL\n        JNZ     SLEFT\n        ; Shift right D7 to D0\n        MOV     BL,80H\n        MOV     DL,8\nSRIGHT: MOV     AL,BL\n        OUT     UPORT2,AL\n        MOV     CX,0FFFFH\nDLY2:   NOP\n        LOOP    DLY2\n        SHR     BL,1\n        DEC     DL\n        JNZ     SRIGHT\n        JMP     AGAIN' },
  { folder: 'asm', name: 'fibonacci.asm', content: '; Calculate first 10 Fibonacci numbers, store at DS:3000H\n        ORG     0100H\n        INCLUDE PATCALLS.INC\n        MOV     SI,3000H\n        MOV     CX,10\n        MOV     AL,00H\n        MOV     BL,01H\n        MOV     [SI],AL\n        INC     SI\n        DEC     CX\n        MOV     [SI],BL\n        INC     SI\n        DEC     CX\nNXTFIB: MOV     DL,AL\n        ADD     DL,BL\n        MOV     [SI],DL\n        MOV     AL,BL\n        MOV     BL,DL\n        INC     SI\n        LOOP    NXTFIB\n        MOV     AH,EXIT\n        INT     28H' }
];

// === ICONS ===
// 16px inline SVG, so they look the same on every OS (no font glyphs). 1px strokes on
// .5 coordinates land on whole pixels at 96 DPI.
const FB_ICONS = {
  chevron: '<path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  folder: '<path d="M1.5 3.5h4.5l1.5 1.5h7v8.5h-13z" fill="currentColor" fill-opacity=".3" stroke="currentColor"/>',
  folderOpen: '<path d="M1.5 13.5v-10h4.5l1.5 1.5h5.5v2" fill="none" stroke="currentColor"/><path d="M1.5 13.5l2.5-6h11l-2.5 6z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-linejoin="round"/>',
  asm: '<rect x="4.5" y="4.5" width="7" height="7" fill="currentColor" fill-opacity=".3" stroke="currentColor"/><path d="M6.5 2v2M9.5 2v2M6.5 12v2M9.5 12v2M2 6.5h2M2 9.5h2M12 6.5h2M12 9.5h2" stroke="currentColor"/>',
  code: '<path d="M3.5 1.5h6l3 3v10h-9z" fill="none" stroke="currentColor"/><path d="M7 8l-1.5 1.5L7 11M9 8l1.5 1.5L9 11" fill="none" stroke="currentColor"/>',
  text: '<path d="M3.5 1.5h6l3 3v10h-9z" fill="none" stroke="currentColor"/><path d="M5.5 7.5h5M5.5 9.5h5M5.5 11.5h3" stroke="currentColor"/>',
  newFile: '<path d="M3.5 1.5h6l3 3v10h-9z" fill="none" stroke="currentColor"/><path d="M8.5 7v5M6 9.5h5" stroke="currentColor"/>',
  download: '<path d="M8 1.5V10M4.5 7L8 10.5 11.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 11v2.5h11V11" fill="none" stroke="currentColor"/>',
  rename: '<path d="M10.5 2.5l3 3-7.5 7.5H2.5v-3.5z" fill="none" stroke="currentColor" stroke-linejoin="round"/>',
  trash: '<path d="M2.5 4.5h11M6.5 4.5v-2h3v2M4.5 4.5l.5 9h6l.5-9" fill="none" stroke="currentColor" stroke-linejoin="round"/>',
  sidebar: '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor"/><path d="M6 2.5v11" stroke="currentColor"/><path d="M3 5h1.5M3 7h1.5M3 9h1.5" stroke="currentColor"/>',
  sidebarRight: '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor"/><path d="M10 2.5v11" stroke="currentColor"/><path d="M11.5 5H13M11.5 7H13M11.5 9H13" stroke="currentColor"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8" fill="none" stroke="currentColor"/><path d="M3.5 10.5h-1v-8h8v1" fill="none" stroke="currentColor"/>',
  terminal: '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor"/><path d="M4.5 6l2 2-2 2M8 10.5h3.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/>'
};
function svgIcon(name) {
  return '<svg class="ico" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">' + (FB_ICONS[name] || FB_ICONS.text) + '</svg>';
}
// Icon placeholders in index.html (Explorer toolbar, welcome screen, status bar)
document.querySelectorAll('[data-icon]').forEach(function(el) { el.outerHTML = svgIcon(el.getAttribute('data-icon')); });

// Row to give keyboard focus to after the next rebuild (a renamed file's new name)
let fbRefocusKey = null;
// Rows another tab renamed or moved, heard here: [from, to, folder] as the tree names
// them (a file's key, a folder's data-folder; fsFollow, app/files/sync.js, and dirsReload,
// app/files/dirs.js). A rebuild keeps such a folder open, and the keyboard focus on such
// a row, under the new name. Each goes once its old row is gone.
let fbWent = [];
// A Rename box whose name is being tried (startInlineEdit): the rebuild asked for meanwhile
// waits, so a refused name keeps the box.
let fbBoxWait = null;

function buildExDropdown() {
  if (fbBoxWait) { fbBoxWait.wbAsked = true; return; }
  // Asked for by a name box that a press away from it closed: once the press is over, and
  // with the focus that press gave (fbCommitPressed below).
  if (fbHold) {
    if (!fbHeld) { fbHeld = true; fbAfterPress(function() { fbHeld = false; fbRefocusKey = null; buildExDropdown(); fbHeldThen.splice(0).forEach(f => f()); }); }
    return;
  }
  let langFolders = {};
  for (let ef of EXTRA_FILES) {
    if (!langFolders[ef.folder]) langFolders[ef.folder] = [];
    langFolders[ef.folder].push(ef);
  }

  let dynFolders = new Map();   // not an object: a stored folder named __proto__ is just a name
  for (let df of dynamicFiles) {
    if (!dynFolders.has(df.folder)) dynFolders.set(df.folder, []);
    dynFolders.get(df.folder).push(df);
  }

  // My files first, then the examples by manifest category and order, then the
  // pseudo-language samples and generated files. While My files is a folder on this
  // computer (app/files/folder.js), the files kept in this browser follow it.
  // A group of files of yours shows its folders (app/files/paths.js); `root` is where
  // its files live: 'local' (this browser), 'disk' (the bound folder), or the group.
  let bound = folderBound();
  let folders = [
    { name: 'My files', dynamics: bound ? folderFiles() : (dynFolders.get('local') || []), user: true, root: bound ? 'disk' : 'local' },
    { name: 'assignments', keys: [] },
    { name: 'demos', keys: [] },
    { name: 'hardware', keys: [] },
    { name: 'scripts', keys: [] },
    { name: 'languages', children: [] }
  ];
  let meta = typeof EX_META !== 'undefined' ? EX_META : {};
  let byCat = { assignments: folders[1], demos: folders[2], hardware: folders[3], scripts: folders[4] };
  let order = Object.keys(meta).length ? Object.keys(meta) : Object.keys(EX);
  for (let k of order) {
    if (EX[k] === undefined) continue;
    let cat = meta[k] ? meta[k].category : (k.startsWith('PA') ? 'assignments' : k.startsWith('HW:') ? 'hardware' : 'demos');
    (byCat[cat] || folders[2]).keys.push(k);
  }

  for (let lang of Object.keys(langFolders)) {
    folders[5].children.push({ name: lang, extras: langFolders[lang] });
  }

  for (let [fn, list] of dynFolders) {
    if (fn !== 'local' && fn !== 'disk') folders.push({ name: fn, dynamics: list, root: fn });
  }
  if (bound && (dynFolders.has('local') || fsDirs.length)) folders.splice(1, 0, { name: FD_BROWSER, dynamics: dynFolders.get('local') || [], root: 'local' });

  let tree = document.getElementById('fbTree');
  if (!tree) return;
  // Keep open folders, and keyboard focus, across the rebuild. My files starts open.
  let openFolders = new Set();
  if (!tree.querySelector('.fb-folder')) openFolders.add('My files');
  tree.querySelectorAll('.fb-folder').forEach(f => {
    let items = f.querySelector('.fb-folder-items');
    if (items && !items.classList.contains('collapsed')) openFolders.add(f.getAttribute('data-folder'));
  });
  // A folder renamed or moved stays open under its new path; a new one opens (app/files/dirs.js).
  if (fbOpenMoved) {
    let [from, to] = fbOpenMoved;
    Array.from(openFolders).forEach(p => { if (pathUnder(p, from)) { openFolders.delete(p); openFolders.add(to + p.slice(from.length)); } });
  }
  fbOpenAlso.forEach(p => openFolders.add(p));
  fbWent.forEach(w => { if (w[2]) Array.from(openFolders).forEach(p => { if (pathUnder(p, w[0])) openFolders.add(w[1] + p.slice(w[0].length)); }); });
  fbOpenMoved = null; fbOpenAlso = [];
  let focusRow = tree.contains(document.activeElement) ? document.activeElement.closest('.fb-file, .fb-folder-hd') : null;
  let refocus = fbRefocusKey || (focusRow && (focusRow.getAttribute('data-key') || focusRow.parentElement.getAttribute('data-folder')));
  let refocusEx = !fbRefocusKey && !!focusRow && !!focusRow.wbEx;   // an example's row stays the example's
  let hadFocus = fbRefocusKey !== null || tree.contains(document.activeElement);
  // The rows around it, in order, for a focused row that another tab deleted: the focus
  // goes to the nearest of them that is still shown, not to the page.
  let rows = focusRow ? Array.from(tree.querySelectorAll('.fb-file, .fb-folder-hd')) : [], at = rows.indexOf(focusRow);
  let around = rows.slice(Math.max(0, at - 40), at + 41).map(r => r.classList.contains('fb-file')
    ? [r.getAttribute('data-key'), !!r.wbEx] : [r.parentElement.getAttribute('data-folder'), false]);
  at = Math.min(at, 40);
  fbRefocusKey = null;
  tree.innerHTML = '';

  function getFileIcon(name) {
    let ext = fileBase(name).includes('.') ? fileExt(name).toLowerCase() : 'asm';   // from the name, not its folder
    // __proto__: null, so that a name ending in .constructor finds nothing here.
    let icon = ({__proto__: null, asm:'asm', inc:'asm', c:'code', cpp:'code', py:'code', java:'code', go:'code'})[ext] || 'text';
    let classes = {__proto__: null, asm:'fb-icon-asm',inc:'fb-icon-asm',c:'fb-icon-c',cpp:'fb-icon-cpp',py:'fb-icon-py',go:'fb-icon-go',java:'fb-icon-java',txt:'fb-icon-file'};
    return {icon, cls: classes[ext] || 'fb-icon-file'};
  }

  // label: what the row shows; path: the file's path in its group, for the tooltip
  // (a file in a folder shows its name only).
  function makeFileEl(key, label, clickFn, user, path) {
    let file = document.createElement('div');
    file.className = 'fb-file';
    file.setAttribute('data-key', key);
    if (!user) file.wbEx = true;   // an example's or a sample's row (exShadowed): a property, not an attribute
    file.setAttribute('role', 'treeitem');
    file.tabIndex = -1;
    let full = path || label;
    file.title = key === full ? full : key + '  (' + full + ')';
    let fi = getFileIcon(label);
    let icon = document.createElement('span');
    icon.className = 'fb-icon ' + fi.cls;
    icon.innerHTML = svgIcon(fi.icon);
    file.appendChild(icon);
    let span = document.createElement('span');
    span.className = 'fb-name';
    span.textContent = label;
    file.appendChild(span);
    // Row buttons: shown on hover and keyboard focus. Tab reaches them from the focused row.
    let acts = document.createElement('span');
    acts.className = 'fb-acts';
    function act(ic, tip, fn) {
      let b = document.createElement('button');
      b.type = 'button'; b.className = 'fb-act'; b.tabIndex = -1;
      b.title = tip; b.setAttribute('aria-label', tip + ': ' + label);
      b.innerHTML = svgIcon(ic);
      b.addEventListener('click', function(e) {
        e.stopPropagation();
        if (!user && exShadowed(key)) return;
        if (user) { let k = fbKeyNow(key); if (!k) return; key = k; }   // a row older than its file's move
        fn();
      });
      acts.appendChild(b);
    }
    if (user) {
      act('rename', 'Rename (F2)', function() { renameFile(key); });
      if (!folderOnDisk(key)) act('trash', 'Delete (Del)', function() { deleteFile(key); });
    } else {
      act('copy', 'Make an editable copy in My files', function() { duplicateFile(key); });
    }
    act('download', 'Download to this computer', function() { downloadFile(key); });
    file.appendChild(acts);
    file.addEventListener('click', function() {
      if (activeFileEl) activeFileEl.classList.remove('active');
      file.classList.add('active'); activeFileEl = file;
      clickFn();
    });
    return file;
  }

  function makeFolder(folder, depth, parentPath) {
    depth = depth || 0;
    let path = parentPath ? parentPath + '/' + folder.name : folder.name;
    let div = document.createElement('div');
    div.className = 'fb-folder';
    div.setAttribute('data-folder', path);
    if (folder.dir !== undefined) {   // a folder in a group of files of yours
      div.classList.add('fb-dir');
      div.setAttribute('data-root', folder.root);
      div.setAttribute('data-dir', folder.dir);
    }

    let hd = document.createElement('div');
    hd.className = 'fb-folder-hd';
    hd.setAttribute('role', 'treeitem');
    hd.tabIndex = -1;
    hd.style.paddingLeft = (6 + depth * 16) + 'px';
    let arrow = document.createElement('span');
    arrow.className = 'fb-arrow';
    arrow.innerHTML = svgIcon('chevron');
    let folderIcon = document.createElement('span');
    folderIcon.className = 'fb-icon fb-icon-folder';
    let name = document.createElement('span');
    name.className = 'fb-name';
    name.textContent = folder.name;
    hd.appendChild(arrow);
    hd.appendChild(folderIcon);
    hd.appendChild(name);
    if (folder.dir !== undefined) { hd.title = folder.dir; dirRowActs(hd, folder.root, folder.dir); fbIndent(hd, hd.style.paddingLeft); }   // its path, as a file's row has (a long name is cut); app/files/dirs.js
    if (folder.drag && folder.root !== 'disk' && folder.root !== 'generated') hd.draggable = true;   // a folder of the bound folder moves there; generated's folders, like their names, stay as Translate made them

    let items = document.createElement('div');
    items.className = 'fb-folder-items';

    function setOpen(open) {
      items.classList.toggle('collapsed', !open);
      arrow.classList.toggle('open', open);
      folderIcon.innerHTML = svgIcon(open ? 'folderOpen' : 'folder');
      hd.setAttribute('aria-expanded', String(open));
    }
    setOpen(openFolders.has(path));
    hd.addEventListener('click', function() { setOpen(items.classList.contains('collapsed')); });

    let filePad = (26 + depth * 16) + 'px';
    if (folder.keys) {
      folder.keys.forEach(k => {
        let file = makeFileEl(k, exLabel(k), function() { loadExByKey(k, file); });
        file.style.paddingLeft = filePad;
        items.appendChild(file);
      });
    }

    if (folder.extras) {
      folder.extras.forEach(ef => {
        let file = makeFileEl(ef.name, ef.name, function() {
          if (exShadowed(ef.name, file)) return;   // a file of yours has its name (app/files/core.js)
          openFileInTab(ef.name, ef.content, file, false, true);
        });
        file.style.paddingLeft = filePad;
        items.appendChild(file);
      });
    }

    if (folder.dynamics) {
      // Its folders first, by name, then its files in their order.
      let node = folder.node || pathTree(folder.dynamics.map(df => [dynPath(df), df]), dirsOf(folder.root));
      // Rows can be dragged to another folder while the group has one (app/files/drag.js).
      let drag = folder.drag !== undefined ? folder.drag : node.dirs.size > 0;
      pathSubdirs(node).forEach(sub => {
        items.appendChild(makeFolder({ name: sub.name, node: sub, dynamics: [], root: folder.root, dir: sub.path, drag }, depth + 1, path).el);
      });
      node.files.forEach(df => {
        let p = dynPath(df);
        let file = makeFileEl(df.name, fileBase(p), function() {
          openFileInTab(df.name, df.content, file);
        }, true, p);
        if (drag) file.draggable = true;
        file.style.paddingLeft = filePad;
        if (depth) fbIndent(file, filePad);
        items.appendChild(file);
      });
      if (folder.user && !folder.dynamics.length && !node.dirs.size) {
        let empty = document.createElement('div');
        empty.className = 'fb-empty';
        empty.textContent = 'Your files go here. Use New or Open above.';
        items.appendChild(empty);
      }
    }

    if (folder.children) {
      folder.children.forEach(child => {
        items.appendChild(makeFolder(child, depth + 1, path).el);
      });
    }

    div.appendChild(hd);
    div.appendChild(items);
    return { el: div };
  }

  folders.forEach(f => { let r = makeFolder(f, 0); tree.appendChild(r.el); });
  folderDecorate(tree);

  if (activeTabKey) highlightFileInTree(activeTabKey);
  let find = (key, ex) => { let el = fbFileRow(key, ex) || tree.querySelector('.fb-folder[data-folder="' + CSS.escape(key) + '"] > .fb-folder-hd');
    return el && el.getClientRects().length ? el : null; };
  if (hadFocus && refocus) {
    let el = find(refocus, refocusEx);
    for (let i = fbWent.length - 1; !el && i >= 0; i--) if (pathUnder(refocus, fbWent[i][0])) el = find(fbWent[i][1] + refocus.slice(fbWent[i][0].length), false);
    for (let d = 1; !el && at >= 0 && d < around.length; d++) el = (around[at + d] && find(...around[at + d])) || (around[at - d] && find(...around[at - d]));
    if (!el) el = tree.querySelector('.fb-folder-hd');   // a group's row, which is always shown
    if (el) el.focus({ preventScroll: true });
  }
  fbWent = fbWent.filter(w => w[2] ? tree.querySelector('.fb-folder[data-folder="' + CSS.escape(w[0]) + '"]') : fbFileRow(w[0], false)).slice(-100);
}

// A file's row by its key and by whose it is: an example's or a sample's row (wbEx), or
// that of a file of yours, which can have the same name (exShadowed, app/files/core.js).
function fbFileRow(key, ex) {
  return Array.from(document.querySelectorAll('#fbTree .fb-file[data-key="' + CSS.escape(key) + '"]')).find(r => !!r.wbEx === !!ex) || null;
}
// A row in a folder of yours: deep in a narrow Explorer, its indent gives way, so its name
// keeps 40 px; on a touch screen, beside its buttons (.fb-indent, utilities.css).
// Alignment: the same on hover and keyboard focus, so no row moves; the buttons take their
// room from the end of the name (.fb-acts, styles/base.css).
function fbIndent(row, pad) { row.classList.add('fb-indent'); row.style.setProperty('--fb-pad', pad); }
// A file's path in its group: in the bound folder, or its key.
function dynPath(f) { return f.disk ? f.disk.name : f.name; }
// The folders a group has without a file in them: kept in this browser for My files
// (app/files/dirs.js), read from the bound folder (app/files/folder-io.js).
function dirsOf(root) {
  if (root === 'local') return fsDirs;
  if (root === 'disk' && typeof fdDirs !== 'undefined') return Array.from(fdDirs);
  return [];
}

function setAllFolders(open) {
  document.querySelectorAll('#fbTree .fb-folder-hd').forEach(hd => {
    let isOpen = !hd.nextElementSibling.classList.contains('collapsed');
    if (isOpen !== open) hd.click();
  });
}

// === INLINE EDITING ===
// The Rename box. `gone`: a function that says, once the file or folder is no longer
// there (another tab moved or deleted it), {msg, focus}; fsRefresh (app/files/sync.js)
// then closes the box without renaming (wbCancel) and says why. A name the callback
// refuses (it says why and gives false) keeps the box after Enter, as in the New box.
function startInlineEdit(el, currentName, callback, folder, gone) {
  let input = document.createElement('input');
  input.type = 'text';
  input.value = currentName;
  input.className = 'fb-inline-input';
  input.setAttribute('aria-label', 'New name for ' + currentName);
  // Alignment: its text where the name was, the box 2 px clear of the icon; its border and
  // 1 px are the rest of the gap (.fb-editing > .fb-name, styles/base.css).
  input.style.cssText = 'font:var(--fs-sm) var(--mono);font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0;padding:1px 4px 1px 1px;border:1px solid var(--blu);border-radius:var(--r);background:var(--bg);color:var(--text);width:100%;outline:none;box-sizing:border-box';
  let row = el.closest('.fb-file, .fb-folder-hd');
  if (row) row.classList.add('fb-editing');
  el.textContent = '';
  el.appendChild(input);
  input.focus();
  // The name is selected, without its folders and extension: typing replaces it,
  // and changing the folders in front of it moves the file (app/files/paths.js).
  // A folder's name is selected whole: lab.3 has no extension.
  let from = currentName.endsWith('/') ? 0 : currentName.lastIndexOf('/') + 1, dot = folder ? -1 : currentName.lastIndexOf('.');
  if (dot > from) input.setSelectionRange(from, dot);
  else if (from) input.setSelectionRange(from, currentName.length);
  else input.select();
  // Alignment: a deep row's box is narrow; it shows the selected name, not the end of the path
  // (its font is monospaced; 5 px are its side padding, 1 px and 4 px).
  input.scrollLeft = from * (input.scrollWidth - 5) / currentName.length;
  // Enter removes the box, which can also fire blur; commit only once.
  let done = false, refused = null, said = null;   // said: the banner of the refusal
  input.wbGone = gone || null;
  input.wbCancel = function() { done = true; };
  input.wbLeave = () => commit(false);   // another box opens (fbBoxFirst)
  function commit(enter) {
    if (done) return;
    done = true;
    let val = input.value.trim();
    // Left after a refused Enter, unchanged: the status bar says why already.
    if (!val || val === currentName || (!enter && val === refused)) { fbBoxLeave(said); buildExDropdown(); return; }
    fbBoxWait = enter ? input : null;
    let ok;
    try { ok = callback(val); } finally { fbBoxWait = null; }
    if (ok === false && enter && input.isConnected) { done = false; refused = val; said = fbBoxRefused(input, val); input.wbAsked = false; return; }
    if (input.wbAsked) buildExDropdown();
  }
  input.addEventListener('click', function(e) { e.stopPropagation(); });
  input.addEventListener('keydown', function(e) {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return;   // the input method's Enter or Escape (as in the editor)
    if (e.key === 'Enter') { e.preventDefault(); commit(true); }
    if (e.key === 'Escape') { e.preventDefault(); done = true; fbBoxLeave(said); buildExDropdown(); }
  });
  input.addEventListener('blur', function() { fbCommitPressed(() => commit(false)); });
}
// A name box whose name was refused on Enter keeps it, with the refused part selected:
// the parts refused on their own (a device name, a character Windows refuses), from the
// first to the last; else the name, the last part. Gives the banner of the refusal.
function fbBoxRefused(input, val) {
  let b = document.getElementById('errorBanner');
  let said = b && !b.hidden ? document.getElementById('errorMsg').textContent : null;
  input.value = val;
  input.focus();
  let parts = [], re = /[^\/\\]+/g, m;
  while ((m = re.exec(val))) if (m[0].trim() && pathClean(m[0], true).error) parts.push([m.index, m.index + m[0].length]);
  let from = pathLastFrom(pathTrimSlashes(val));   // (app/files/paths.js)
  if (parts.length) input.setSelectionRange(parts[0][0], parts[parts.length - 1][1]);
  else input.setSelectionRange(Math.min(from, val.length), val.length);
  return said;
}
// The box is left: the refusal's red banner goes, and so does its red line in the status
// bar, while nothing else was said since: Ready., as before the box. The line stayed red.
function fbBoxLeave(said) {
  let b = document.getElementById('errorBanner'), log = document.getElementById('log');
  if (said !== null && b && !b.hidden && document.getElementById('errorMsg').textContent === said) b.hidden = true;
  if (said !== null && log && log.textContent === said && log.classList.contains('sb-error')) sLog('Ready.', 0, true);
}
// A row's file by the name it has now. The row can be older than a move: its folder was
// renamed as a box left at the press on the row, its button or its menu. The name it
// moved to (fsMovedTo, app/files/sync.js), or null for a file no longer here. Such a
// row's Rename said "Examples cannot be renamed", its Download gave an empty file, and
// its menu was an example's, whose copy was empty.
function fbKeyNow(key) {
  if (isUserFile(key)) return key;
  let m = fsMovedTo.get(key);
  return m && isUserFile(m.to) ? m.to : null;
}
// A box asked for while another is open (a Rename box kept after a refused name, say):
// that one is left first, as a click away leaves it, and the tree it builds again is built
// before the new box goes in. True when that waits for the press under way (a click on
// New, on a row's Rename button): `open` then opens the box right after it. The new box
// went into the tree about to be replaced, and no box showed.
function fbBoxFirst(open) {
  let other = document.querySelector('#fbTree .fb-inline-input');
  if (other && other.wbLeave) other.wbLeave();
  if (!fbHeld) return false;
  fbHeldThen.push(open);
  return true;
}

// A box that closes while the pointer is pressed (a click or a tap away from it) keeps
// its room, hidden, until the click: the rows under the pointer do not move, so the click
// or the right-click lands on the row it was aimed at. A touch's mouse events (mousedown,
// and so the box's blur, then mouseup and click) come after its pointerup: its press
// lasts until that click. Before, a tap gave the room up at once, and missed.
let fbPressed = false, fbUp = false, fbUpTimer = null, fbDragging = false;
function fbPressOver() { clearTimeout(fbUpTimer); fbPressed = false; fbUp = false; }
document.addEventListener('pointerdown', function() { clearTimeout(fbUpTimer); fbPressed = true; fbUp = false; }, true);
document.addEventListener('pointerup', function(e) {
  if (e.pointerType === 'mouse') { fbPressOver(); return; }
  clearTimeout(fbUpTimer);
  fbUp = true;
  fbUpTimer = setTimeout(fbPressOver, 400);
}, true);
document.addEventListener('pointercancel', fbPressOver, true);
['click', 'contextmenu', 'auxclick'].forEach(t => window.addEventListener(t, function() { if (fbUp) fbPressOver(); }, true));
// After drag.js's dragstart, which may refuse the drag.
window.addEventListener('dragstart', function(e) { if (!e.defaultPrevented) fbDragging = true; });
window.addEventListener('dragend', function() { fbDragging = false; });
// fn, once the press under way is over: after its click (or right-click, or the end of the
// drag it began), else 300 ms after the pointer came up (a press that ends in no click: on
// a row button, or dragged away).
function fbAfterPress(fn) {
  let timer = null, kinds = ['click', 'contextmenu', 'auxclick', 'dragend'];
  function end() {
    kinds.forEach(t => window.removeEventListener(t, end));
    ['pointerup', 'pointercancel'].forEach(t => document.removeEventListener(t, soon, true));
    clearTimeout(timer);
    fn();
  }
  function soon() { if (fbDragging) return; clearTimeout(timer); timer = setTimeout(end, 300); }
  kinds.forEach(t => window.addEventListener(t, end));
  if (fbUp) soon();
  else ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, soon, true));
}
function fbBoxClose(input) {
  if (!fbPressed || !input.isConnected) { input.remove(); return; }
  input.className = 'fb-inline-closing';   // no longer a name box (fsRefresh, drag.js)
  input.style.visibility = 'hidden';
  input.readOnly = true; input.tabIndex = -1;
  fbAfterPress(() => input.remove());
}
// A name box left by a press elsewhere (a click on another row) is committed at once: the
// file is renamed or made. The tree is built again only when the press is over
// (buildExDropdown waits while fbHold): the click lands on the row it was aimed at, which
// it missed when the rows were replaced under it, and the focus stays where the click put
// it; it went to the renamed row.
let fbHold = 0, fbHeld = false, fbHeldThen = [];   // fbHeldThen: boxes that open after it (fbBoxFirst)
function fbCommitPressed(fn) {
  if (!fbPressed) { fn(); return; }
  fbHold++;
  try { fn(); } finally { fbHold--; }
}

// The box goes where the file will be: at the top of My files, or with `at`
// ({root, dir, folder}, app/files/dirs.js) at the top of that folder, with its path
// already typed. `at.folder`: the box names a new folder. A name the callback refuses
// (it says why and gives false) keeps the box after Enter, with what was typed and the
// part that was refused selected (CON in CON/odev; else the name); leaving the box then
// closes it, and the red banner of that refusal goes with it. Escape closes it and gives
// the focus back: to where it was, or to the folder the box was in.
function startNewFileInline(tree, callback, at) {
  let back = document.activeElement;
  let input = document.createElement('input');
  input.type = 'text';
  input.placeholder = at && at.folder ? 'folder name' : 'filename.asm';
  input.className = 'fb-inline-input';
  input.setAttribute('aria-label', at && at.folder ? 'Name of the new folder' : 'Name of the new file');
  let depth = at && at.dir ? at.dir.split('/').length : 0;
  // In a folder: indented as the folder's rows, but never narrower than 80 px (deep in a
  // narrow Explorer the box moves left instead). At the top, with no such limit, as it
  // was before folders.
  // Alignment: its text where the new row's name will be (a folder's one step further in
  // than a file's): the box starts where the row's icon ends (26 px and the 16 px icon),
  // its border and 3 px are the 4 px gap; it ends 4 px from the edge, as a row's buttons.
  let left = 26 + 16 + (depth + (at && at.folder ? 1 : 0)) * 16;
  input.style.cssText = 'font:var(--fs-sm) var(--mono);font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0;padding:2px 6px 2px 3px;margin:2px 4px 2px ' +
    (depth ? 'min(' + left + 'px, calc(100% - 84px))' : left + 'px') + ';border:1px solid var(--blu);border-radius:var(--r);background:var(--bg);color:var(--text);width:' +
    (depth ? 'max(80px, calc(100% - ' + (left + 4) + 'px))' : 'calc(100% - ' + (left + 4) + 'px)') + ';outline:none;box-sizing:border-box';
  // Alignment: where the rows' indent gives way (deep in a narrow Explorer, and on a touch
  // screen: 90 and 168 px, styles/utilities.css), the box gives way as theirs, so its text
  // still lands on the new row's name while it keeps 80 px. A browser without round()
  // ignores these two and keeps the box as above. A new folder at the top is one deep: its
  // row gives way too (left 58).
  if (left > 42) {
    let ml = 'min(' + left + 'px, calc(42px + max(0px, round(down, 100% - ' + (matchMedia('(hover: none)').matches ? 168 : 90) + 'px, 16px))), calc(100% - 84px))';
    input.style.setProperty('margin-left', ml);
    input.style.setProperty('width', 'calc(100% - 4px - ' + ml + ')');
  }
  let mine = at ? (at.dir ? tree.querySelector('.fb-dir[data-root="' + at.root + '"][data-dir="' + CSS.escape(at.dir) + '"]') : tree.querySelector('.fb-folder[data-folder="' + CSS.escape(groupOf(at.root)) + '"]'))
    : tree.querySelector('.fb-folder[data-folder="My files"]');
  let items = mine && mine.querySelector('.fb-folder-items');
  if (items) {
    // the folders around it open, and it
    for (let it = items; it; it = it.parentElement.closest('.fb-folder-items'))
      if (it.classList.contains('collapsed')) it.previousElementSibling.click();
    items.insertBefore(input, items.firstChild);
  } else {
    tree.insertBefore(input, tree.firstChild);
  }
  let typed = at && at.dir ? at.dir + '/' : '';
  input.value = typed;
  input.scrollIntoView({block: 'nearest'});
  input.focus();
  if (typed) input.setSelectionRange(typed.length, typed.length);
  let done = false, refused = null, said = null;   // said: the banner of the refusal
  function leave() { fbBoxLeave(said); }
  input.wbLeave = () => commit(false);   // another box opens (fbBoxFirst)
  function commit(enter) {
    if (done) return;
    done = true;
    let val = input.value.trim();
    // Left after a refused Enter, unchanged: the status bar says why already.
    if (!val || val === typed || val + '/' === typed || (!enter && val === refused)) { leave(); fbBoxClose(input); return; }
    // The box stays while the callback runs: a name made rebuilds the tree without it.
    if (callback(val) !== false || !enter || !input.isConnected) { fbBoxClose(input); return; }
    done = false;
    refused = val;
    said = fbBoxRefused(input, val);
  }
  input.addEventListener('click', function(e) { e.stopPropagation(); });
  input.addEventListener('keydown', function(e) {
    e.stopPropagation();
    if (e.isComposing || e.keyCode === 229) return;   // the input method's Enter or Escape (as in the editor)
    if (e.key === 'Enter') { e.preventDefault(); commit(true); }
    if (e.key === 'Escape') {
      e.preventDefault(); done = true; leave(); input.remove();
      let hd = mine && (mine.querySelector(':scope > .fb-folder-hd'));
      let to = back && back !== document.body && back.isConnected ? back : hd;
      if (to && to.focus) to.focus();
    }
  });
  input.addEventListener('blur', function() { fbCommitPressed(() => commit(false)); });
}

// === FILE BROWSER CONTEXT MENU ===
let ctxMenu = null;
let ctxBack = null;      // the element that had the focus when a menu opened by keyboard
let ctxBackAt = null;    // where that was (ctxPlace), to find it again after a rebuild
let ctxByKey = false;    // the next menu comes from a key (ContextMenu, Shift+F10, Enter on the zip button)
// Closed: by keyboard, the focus goes back to where it was (a row, a tab, the zip button);
// when another tab's change rebuilt the tree meanwhile, to the row in its place
// (ctxRefocus). It dropped to the page.
function hideCtxMenu() {
  if (!ctxMenu) return;
  let had = ctxMenu.contains(document.activeElement), back = ctxBack, place = ctxBackAt;
  ctxMenu.remove(); ctxMenu = null; ctxBack = null; ctxBackAt = null;
  if (had && back && back.isConnected && back.focus) back.focus();
  else if (had && back) ctxRefocus(back, place);
  document.querySelectorAll('.fb-acts-held').forEach(a => a.classList.remove('fb-acts-held'));   // the zip button's (app/files/zip.js)
}
// The right-click menus (file tree, tabs, the zip button): a new empty menu, at
// x, y when given; its items and separators; and showing it inside the window.
function newCtxMenu(x, y) {
  ctxMenu = document.createElement('div');
  ctxMenu.className = 'ctx-menu';
  ctxMenu.setAttribute('role', 'menu');
  if (x !== undefined) { ctxMenu.style.left = x + 'px'; ctxMenu.style.top = y + 'px'; }
}
function ctxAdd(label, fn) {
  let item = document.createElement('div');
  item.className = 'ctx-item';
  item.setAttribute('role', 'menuitem');
  item.tabIndex = -1;
  item.textContent = label;
  item.addEventListener('click', function() {
    let back = ctxBack, place = ctxBackAt;   // set for a menu the keyboard opened
    hideCtxMenu(); fn();
    if (back) setTimeout(function() { ctxRefocus(back, place); });
  });
  ctxMenu.appendChild(item);
}
// Where a keyboard menu was opened, to find it again after a rebuild: a row of the tree
// (a file's key, a folder's path) or a tab.
function ctxPlace(el) {
  let row = el && el.closest && el.closest('#fbTree .fb-file, #fbTree .fb-folder-hd');
  if (row) return {file: row.classList.contains('fb-file'), ex: !!row.wbEx, key: row.getAttribute('data-key') || row.parentElement.getAttribute('data-folder')};
  return el && el.closest && el.closest('#tabBar') ? {tab: true} : null;
}
// After an item of a keyboard menu the focus stays where the item put it (a box, a
// dialog), else it goes back where the menu was opened. When that is gone or hidden (a
// tab closed, Collapse all), it goes to the nearest place like it: the active tab (the
// welcome page's first button when no tab is left), or the folder around the row that
// is shown.
function ctxRefocus(back, place) {
  let shown = e => !!e && e.isConnected && e.getClientRects().length > 0, a = document.activeElement, to = null;
  if (a && a !== document.body && shown(a)) return;
  if (shown(back)) to = back;
  else if (place && place.tab) to = document.querySelector('#tabBar .tab.active .tab-close') || document.querySelector('#tabBar .tab-close') || document.querySelector('#edWelcome:not([hidden]) button');
  else if (place) {
    let el = back && back.isConnected ? back : place.file ? fbFileRow(place.key, place.ex)
      : document.querySelector('#fbTree .fb-folder[data-folder="' + CSS.escape(place.key) + '"] > .fb-folder-hd');
    for (let f = el && el.parentElement.closest('.fb-folder'); el && !shown(el) && f; f = f.parentElement.closest('.fb-folder')) el = f.querySelector(':scope > .fb-folder-hd');
    if (shown(el)) to = el;
  }
  if (to) to.focus();
}
function ctxSep() { let s = document.createElement('div'); s.className = 'ctx-sep'; s.setAttribute('role', 'separator'); ctxMenu.appendChild(s); }
function showCtxMenu() {
  document.body.appendChild(ctxMenu);
  let rect = ctxMenu.getBoundingClientRect();
  if (rect.right > window.innerWidth) ctxMenu.style.left = (window.innerWidth - rect.width - 4) + 'px';
  if (rect.bottom > window.innerHeight) ctxMenu.style.top = (window.innerHeight - rect.height - 4) + 'px';
  rect = ctxMenu.getBoundingClientRect();   // and never above or left of the window
  if (rect.left < 0) ctxMenu.style.left = '4px';
  if (rect.top < 0) ctxMenu.style.top = '4px';
  ctxKeyFocus();
}
// A menu opened by a key takes the focus on its first item; one opened by the mouse
// leaves the focus where it is, as before.
function ctxKeyFocus() {
  let byKey = ctxByKey;
  ctxByKey = false;
  if (!byKey || !ctxMenu) return;
  ctxBack = document.activeElement !== document.body ? document.activeElement : null;
  ctxBackAt = ctxPlace(ctxBack);   // read now: a row taken out by a rebuild has no #fbTree around it
  let first = ctxMenu.querySelector('.ctx-item');
  if (first) first.focus();
}
document.addEventListener('click', hideCtxMenu);
document.addEventListener('mousedown', function(e) { ctxByKey = false; if (ctxMenu && !ctxMenu.contains(e.target)) hideCtxMenu(); }, true);
// A contextmenu event after a menu the keyboard opened (Windows sends one when the key
// is let go) leaves that menu as it is.
document.addEventListener('contextmenu', function(e) {
  if (ctxMenu && ctxMenu.contains(document.activeElement)) { e.preventDefault(); e.stopPropagation(); }
}, true);
// In the menu: the arrows, Home and End move, Enter and Space choose, Escape and Tab
// close it. Taken first, so the tree and the board's keys (core/io/state.js) do not.
document.addEventListener('keydown', function(e) {
  if (!ctxMenu || !ctxMenu.contains(e.target)) return;
  let items = Array.from(ctxMenu.querySelectorAll('.ctx-item')), at = items.indexOf(e.target);
  let go = i => { let it = items[(i + items.length) % items.length]; if (it) it.focus(); };
  if (e.key === 'ArrowDown') go(at + 1);
  else if (e.key === 'ArrowUp') go(at - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(items.length - 1);
  else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) items[at].click(); }
  else if (e.key === 'Escape' || e.key === 'Tab') hideCtxMenu();
  else return;
  e.preventDefault(); e.stopPropagation();
}, true);
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') hideCtxMenu(); });
// The ContextMenu key and Shift+F10 on a row of the tree or a tab open its menu by
// keyboard; a Mac has no such key, and Chrome there sends no contextmenu for Shift+F10.
// F10 is known by its key or by its place on the keyboard (`code`): Safari on a Mac can
// name Shift+F10 "\u0010", the Mac's old character for every function key. The F10 of
// a Mac without Fn is the volume key, whose code is not F10, so it opens nothing.
// Not in a text box (the Rename box sits in its row): the key is the box's. A row
// scrolled out of sight comes into it first, so its menu opens next to it.
document.addEventListener('keydown', function(e) {
  if (!(e.key === 'ContextMenu' || ((e.key === 'F10' || e.code === 'F10') && e.shiftKey)) || e.ctrlKey || e.metaKey || e.altKey) return;
  let t = e.target;
  if (t.closest && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
  let row = t.closest && t.closest('#fbTree .fb-file, #fbTree .fb-folder-hd, #tabBar .tab');
  if (!row) return;
  e.preventDefault();
  row.scrollIntoView({block: 'nearest', inline: 'nearest'});
  let r = row.getBoundingClientRect();
  ctxByKey = true;
  row.dispatchEvent(new MouseEvent('contextmenu', {bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.bottom}));
  ctxByKey = false;
}, true);
document.addEventListener('contextmenu', function(e) {
  let tree = document.getElementById('fbTree');
  if (!tree || !tree.contains(e.target)) return;
  if (e.target.closest('.fb-inline-input')) return;
  e.preventDefault();
  hideCtxMenu();

  let fileEl = e.target.closest('.fb-file');
  // An example folder (demos, hardware, languages/c...) and generated get their
  // own short menu: the explorer's New file and Open would put the file in My
  // files, not here.
  let folderHd = !fileEl && e.target.closest('.fb-folder-hd');
  let folderPath = folderHd ? folderHd.parentNode.getAttribute('data-folder') || '' : '';
  let exampleFolder = ['assignments', 'demos', 'hardware', 'scripts', 'languages', 'generated'].includes(folderPath.split('/')[0]);
  let dirEl = folderHd && !exampleFolder && folderHd.parentNode.classList.contains('fb-dir') ? folderHd.parentNode : null;   // a folder of My files (app/files/dirs.js)

  newCtxMenu(e.clientX, e.clientY);
  let addItem = ctxAdd, addSep = ctxSep;

  if (exampleFolder) {
    let open = !folderHd.nextElementSibling.classList.contains('collapsed');
    addItem(open ? 'Close folder' : 'Open folder', function() { folderHd.click(); });
    addSep();
    addItem('Collapse all', function() { setAllFolders(false); });
    addItem('Expand all', function() { setAllFolders(true); });
  } else if (dirEl) {
    dirMenuItems(addItem, addSep, dirEl.getAttribute('data-root'), dirEl.getAttribute('data-dir'), folderHd);
  } else if (fileEl) {
    let key = fileEl.getAttribute('data-key');
    // An example's row while a file of yours has its title: not that file's menu.
    let ex = !!fileEl.wbEx;
    if (!ex) key = fbKeyNow(key) || key;   // a row older than its file's move: an example's menu, and a copy of nothing
    let user = !ex && isUserFile(key);
    let its = fn => function() { if (!(ex && exShadowed(key))) fn(); };
    addItem('Open', function() { fileEl.click(); });
    addItem('Download', its(function() { downloadFile(key); }));
    addSep();
    addItem(user ? 'Duplicate' : 'Make an editable copy', its(function() { duplicateFile(key); }));
    if (user) {
      addItem('Rename (F2)', function() { renameFile(key); });
      if (!folderOnDisk(key)) addItem('Delete (Del)', function() { deleteFile(key); });
    }
    addSep();
    addItem('Copy content', its(function() {
      navigator.clipboard.writeText(getFileContent(key))
        .then(() => sLog('Copied: ' + fileLabel(key), 0))
        .catch(() => sLog('Copy failed.', 1));
    }));
  } else {
    addItem('New file', newEmptyFile);
    let root = folderPath === FD_BROWSER ? 'local' : mineRoot();   // In this browser, while My files is a folder on this computer
    addItem('New folder', function() { dirNewInline(root, ''); });
    addItem('Open file from this computer…', function() { document.getElementById('openFile').click(); });
    zipMenuItems(addItem);
    folderMenuItems(addItem);
    addSep();
    addItem('Collapse all', function() { setAllFolders(false); });
    addItem('Expand all', function() { setAllFolders(true); });
  }

  showCtxMenu();
});

function showFiles() {   // the name box sits in the Explorer: hidden files come back (app/main/editor.js)
  if (typeof setExplorerHidden === 'function' && document.querySelector('.mn.lp-hidden')) setExplorerHidden(false);
}
// dir: the folder of My files it goes in ("New file here"); the box shows its path,
// and a path typed in it (lab5/x.asm) makes the folders too (app/files/dirs.js). A
// path that ends in / (lab7/) names no file: it makes the folder alone.
function newEmptyFile(dir) {
  if (fbBoxFirst(() => newEmptyFile(dir))) return;
  showFiles();
  let tree = document.getElementById('fbTree');
  let root = mineRoot();
  // False when the name is refused: the box stays, with the reason in the status bar.
  startNewFileInline(tree, function(name) {
    if (!name) return false;
    if (/[\/\\]$/.test(name)) return dirNew(root, name);
    let c = nameCheck(name, root);
    if (c.error) { sLog(c.error, 1); return false; }
    name = c.path;
    // The file that is there, in any case, as the tree shows it: in a bound folder its
    // name there, in My files its path (fileTwin, app/files/dirs.js).
    let there = fileTwin(root, name);
    if (nameTaken(name) || there) { sLog((there ? fileLabel(there.name) : name) + ' already exists. Choose another name.', 1); return false; }
    let why = dirClash(root, name);
    if (why) { sLog(why, 1); return false; }
    // Only an .asm file starts from the skeleton; any other file starts empty.
    let content = /\.asm$/i.test(name) ? '; ' + fileBase(name) + '\n        ORG     0100H\n        INCLUDE PATCALLS.INC\n\n' : '';
    dirsKeep(root, name);
    addDynamicFile(name, content, 'local');
    openFileInTab(name, content);
    ed.focus();
    ed.selectionStart = ed.selectionEnd = ed.value.length;
    if (typeof updateStatusBarPos === 'function') updateStatusBarPos();
    sLog('Made ' + fileLabel(name) + '.', 0);   // and an old refusal leaves the banner
  }, typeof dir === 'string' && dir ? {root, dir} : null);
}

// === FILE ACTIONS (row buttons, context menu, keyboard) ===
function nameTaken(n) {
  return /^builtin:/i.test(n) || isUserFile(n) || folderHas(n) || EXTRA_FILES.some(f => f.name === n) || Object.keys(EX).some(k => k === n || exLabel(k) === n);
}
// `taken` replaces nameTaken where a looser rule applies (copy on edit, app/files/save.js).
function uniqueName(name, taken) { return pathUnique(name, taken || nameTaken); }   // app/files/paths.js

function duplicateFile(key) {
  if (typeof isVirtualKey === 'function' && isVirtualKey(key)) {
    sLog('PATCALLS.INC (built-in) is part of workbench86, not a file: there is nothing to copy.', 1);
    return;
  }
  let user = isUserFile(key);
  let name = uniqueName(user ? (isFolderFile(key) ? fileLabel(key) : key) : 'my-' + fileLabel(key), n => nameTaken(n) || nameClash(mineRoot(), n));   // in any case, and not a folder's name
  let content = getFileContent(key);
  addDynamicFile(name, content, 'local');
  if (typeof bpDuplicate === 'function') bpDuplicate(key, name);   // the copy starts with the original's breakpoints (app/main/editor.js)
  openFileInTab(name, content);
  sLog('Copied to My files as ' + name + '.' + (user ? '' : ' The example itself stays unchanged.'), 0);
}

// ex: from an example's row (app/ui/keyboard-nav.js), whose title a file of yours may have.
function renameFile(key, ex) {
  if (ex) { sLog('Examples cannot be renamed. Make an editable copy first.', 1); return; }
  if (fbBoxFirst(() => renameFile(key, ex))) return;
  key = fbKeyNow(key);
  if (!key) return;
  showFiles();
  let row = fbFileRow(key, false);
  if (!row) return;
  let inFolder = isFolderFile(key);
  // The box has the file's path, its name selected: changing the folders in front
  // of the name moves the file (fileMove, app/files/dirs.js). Another tab that moves or
  // deletes the file meanwhile closes the box (fsRefresh, app/files/sync.js).
  let gone = function() {
    if (dynamicFiles.some(x => x.name === key)) return null;
    let m = fsMovedTo.get(key), g = m && dynamicFiles.find(x => x.name === m.to), to = g ? g.name : '';
    let root = g ? (g.disk ? 'disk' : g.folder) : 'local';   // its folders open, so its row can take the focus
    return {msg: (to ? key + ' moved in another workbench86 tab, to ' + to : key + ' is not in My files any more') + ', so its Rename box closed. Nothing was renamed.',
      focus: to || 'My files', open: g ? pathAncestors(pathShown(dynPath(g))).map(d => fbFolderPath(root, d)).concat([groupOf(root)]) : []};
  };
  startInlineEdit(row.querySelector('.fb-name'), inFolder ? fileLabel(key) : key, function(n) {
    let f = dynamicFiles.find(x => x.name === key);
    if (!f) { let why = gone(); sLog(why ? why.msg.replace(', so its Rename box closed.', '.') : key + ' is not in My files any more.', 1); buildExDropdown(); return; }
    // A path that ends in / names a folder: the file goes into it under its own name, as mv does.
    if (/[\/\\]$/.test(n.trimEnd())) {
      let to = pathTrimSlashes(n.trim());   // (app/files/paths.js)
      n = (to ? to + '/' : '') + fileBase(inFolder ? fileLabel(key) : key);
    }
    let c = nameCheck(n, f.disk ? 'disk' : f.folder);
    if (c.error) { sLog(c.error, 1); buildExDropdown(); return false; }
    n = c.path;
    if (inFolder) return folderRename(key, n);   // renamed in the folder too
    return fileMove(key, n);
  }, false, gone);
}

function deleteFile(key, ex) {
  if (ex) { sLog('Examples cannot be deleted.', 1); return; }
  key = fbKeyNow(key);
  if (!key) return;
  if (folderOnDisk(key)) { sLog(fileLabel(key) + ' is in the folder ' + fdDir.name + ' on this computer. Delete it there, in Explorer or Finder; My files follows.', 1); return; }
  if (!confirm('Delete ' + key + ' from My files?\nThis cannot be undone. Download it first if you need it.')) return;
  // Keyboard focus moves to the next file, else the one before, else the folder it was in
  // (a folder's last file leaves the folder, empty), instead of being lost.
  let row = fbFileRow(key, false), f = dynamicFiles.find(x => x.name === key);
  if (row && row.contains(document.activeElement)) {
    let near = [row.nextElementSibling, row.previousElementSibling].find(r => r && r.classList.contains('fb-file'));
    fbRefocusKey = near ? near.getAttribute('data-key') : fbFolderPath(f ? f.folder : 'local', fileDir(key));
  }
  closeTab(key);   // before removing the file, so closing does not ask about unsaved edits
  dynamicFiles = dynamicFiles.filter(f => f.name !== key);
  // Its folder stays, empty, until it is deleted (app/files/dirs.js).
  if (f && !f.disk) dirsKeep(f.folder, key);
  fileKeyForget(key);   // app/files/dirs.js
  buildExDropdown(); scheduleAutosave();
  sLog('Deleted ' + key + '.', 0);
}

// Alignment: a row deep in a narrow Explorer shows only the buttons that fit beside its name
// (.fb-acts, styles/base.css); its tooltip then says where the others are, once the pointer is
// on it (with the buttons shown: they show on hover).
document.addEventListener('mouseover', function(e) {
  let row = e.target && e.target.closest && e.target.closest('#fbTree .fb-file, #fbTree .fb-folder-hd');
  let acts = row && row.querySelector(':scope > .fb-acts');
  if (!acts || getComputedStyle(acts).display === 'none') return;
  let hid = Array.from(acts.children).filter(b => !b.getClientRects().length).map(b => b.title);
  let tip = (row.title || '').replace(/\n?More: right-click.*$/, '');
  if (hid.length) tip += (tip ? '\n' : '') + 'More: right-click' + (hid.some(t => t.startsWith('Rename')) ? ', F2' : '') + (hid.some(t => t.startsWith('Delete')) ? ', Del' : '');
  if (tip !== (row.title || '')) row.title = tip;
});
