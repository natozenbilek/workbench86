// ============================================================
// workbench86 Files Dirs: folders in My files: make, rename, move,
// delete; their right-click items and keys (F2, Del)
// ============================================================
// A file in a folder is keyed by its path there (app/files/paths.js). A folder
// is there while a file is in it, and while it is in the 'dirs' record of this
// browser: one made with New folder, or by typing a path in the New or Rename
// box, stays until it is deleted, empty or not. A group of files is a `root`:
// 'local' (My files in this browser), 'disk' (a bound folder, whose folders are
// the folder's own, app/files/folder-io.js) or 'generated'. Moving a file or a
// folder is a rename of its path; nothing is copied. Files and their tabs keep
// their objects, so a changed tab stays changed, with its cursor, under the new
// name.

let dirsQueue = Promise.resolve();   // writes of the 'dirs' record, one after another
let dirsPending = [];                // changes made here and not written yet
const DIRS_MAX = 1000;               // folders kept in this browser
// Folders another tab renamed whose files here have not followed yet: folder -> until
// when (Date.now()). The files' moves come with that tab's next write (fsFollow,
// app/files/sync.js), within FS_MAX_WAIT; the fold leaves the folder alone till then.
let dirsAhead = new Map(), dirsAheadTimer = null;
const DIRS_AHEAD_WAIT = 5000;
// Folders another tab renamed or moved, from -> {to, at}, while this page lives: a Rename
// box open on one closes with the focus on it under its new name (dirRenameInline). The
// last move of a folder is last in the map.
let dirsWent = new Map();
// Where the folder dir went, by a move heard since the time `since`: the last move of
// it, else the last move of a file in it to the same place in another folder that this
// tab followed from another tab (fsMovedTo and fsFollow, app/files/sync.js), which can
// come before the move of the folder is heard of. Not a move this tab made itself, nor
// one heard before the box opened. null when neither says.
function dirWentTo(dir, since) {
  let w = Array.from(dirsWent).reverse().find(m => pathUnder(dir, m[0]) && m[1].at >= since);
  if (w) return w[1].to + dir.slice(w[0].length);
  let f = Array.from(fsMovedTo).reverse().find(m => pathUnder(m[0], dir) && m[0] !== dir && m[1].heard >= since && m[1].to.endsWith(m[0].slice(dir.length)));
  return f ? f[1].to.slice(0, f[1].to.length - (f[0].length - dir.length)) : null;
}

// === WHERE ===
// The root new files of My files go to, and the Explorer group a root shows in.
function mineRoot() { return folderBound() ? 'disk' : 'local'; }
function groupOf(root) { return root === 'local' ? (folderBound() ? FD_BROWSER : 'My files') : root === 'disk' ? 'My files' : root; }
function rootFiles(root) {
  return dynamicFiles.filter(f => root === 'disk' ? !!f.disk : !f.disk && f.folder === root);
}
// Every folder of a root: the kept ones and those its files are in.
function dirsAll(root) {
  let set = new Set();
  dirsOf(root).concat(rootFiles(root).map(f => fileDir(dynPath(f)))).forEach(function(d) {
    if (d) { set.add(d); pathAncestors(d + '/x').forEach(a => set.add(a)); }
  });
  return Array.from(set);
}
function dirFind(root, dir) {
  let all = dirsAll(root);
  return all.includes(dir) ? dir : all.find(d => pathSame(d, dir)) || null;
}
// A typed path with its folders spelled as they are already (Lab3 for lab3).
function dirCanon(root, path) {
  let dir = fileDir(path);
  if (!dir) return path;
  let out = '';
  dir.split('/').forEach(function(x) {
    let here = pathJoin(out, x), found = dirFind(root, here);
    out = found ? found : here;
  });
  return pathJoin(out, fileBase(path));
}
// Why path cannot be made in root: a folder or a file is there, or one of the
// folders in front of it is a file. '' when it can. `self`: a file or folder
// path that is being renamed, which does not count.
function dirClash(root, path, self) {
  let files = rootFiles(root).map(f => pathShown(dynPath(f))).filter(p => p !== self);
  let dir = dirsAll(root).find(d => pathSame(d, path) && d !== self);
  if (dir) return 'There is a folder named ' + dir + ' already.';
  let anc = pathAncestors(path).find(a => files.some(p => pathSame(p, a)));
  if (anc) return anc + ' is a file, not a folder.';
  return '';
}
// The file of root at path, in any spelling (pathFold: case, ı and i, accents written
// apart), or null. Windows and macOS would see one name, so New and Rename refuse it
// and Open takes it as that file. Two such files kept from before still open; they
// only cannot move together (pathMoveDir). `self`: the file being renamed.
function fileTwin(root, path, self) {
  return rootFiles(root).find(x => x !== self && pathSame(pathShown(dynPath(x)), path)) || null;
}
// A name the page picks itself (-2, -3 ... for a copy) skips what New refuses: a file
// of the root with that name in any spelling, and a folder of that name.
function nameClash(root, path) { return !!fileTwin(root, path) || !!dirFind(root, path); }
// A name typed in the New or Rename box: {path}, or {error} to show. The name
// gets .asm when it has no extension, as before (pathAsm, app/files/paths.js).
function nameCheck(input, root) {
  let c = pathAsm(input);
  if (c.error) return c;
  return {path: dirCanon(root, c.path)};
}

// === THE 'dirs' RECORD ===
// Changed by a function of the list, applied here and, in one transaction, to
// the record as it is: a folder another tab made meanwhile is kept. Other tabs
// hear {workbench86: 'dirs', moved} and read it again; `moved`: [from, to] for each
// folder renamed or moved here, whose files follow with this tab's next write. A
// change that leaves the record as it was writes nothing and tells no one.
function dirsNorm(list) {
  return Array.from(new Set(list.filter(p => typeof p === 'string' && pathClean(p, true).path === p))).slice(0, DIRS_MAX);
}
function dirsChange(fn, moved) {
  fsDirs = dirsNorm(fn(fsDirs.slice()));
  if (!fsKept || !fsDb || !fsDirsOwn) return dirsQueue;
  dirsPending.push(fn);
  dirsQueue = dirsQueue.then(() => new Promise(function(done) {
    let tx, changed = false, wrote = false;
    function end() { dirsPending = dirsPending.filter(g => g !== fn); }
    try { tx = fsDb.transaction('state', 'readwrite'); } catch (e) { end(); done(); return; }
    let st = tx.objectStore('state');
    st.get('dirs').onsuccess = function(e) {
      let rec = e.target.result;
      if (rec && rec.v !== 1) { fsDirsOwn = false; end(); return; }   // a newer build's: left as it is
      let was = rec && Array.isArray(rec.paths) ? rec.paths : [];
      let paths = dirsNorm(fn(was.slice()));
      wrote = paths.length !== was.length || paths.some((p, i) => p !== was[i]);
      if (wrote) st.put({v: 1, paths}, 'dirs');
      // what is stored, with the changes still on their way to it
      end();
      let now = dirsNorm(dirsPending.reduce((list, g) => g(list), paths.slice()));
      changed = now.join('\n') !== fsDirs.join('\n');
      fsDirs = now;
    };
    tx.oncomplete = function() {
      if (fsChannel && (wrote || (moved && moved.length))) try { fsChannel.postMessage({workbench86: 'dirs', moved: moved || []}); } catch (e) {}
      if (changed) fsRefresh();
      done();
    };
    tx.onabort = tx.onerror = function() { end(); done(); };
  }));
  return dirsQueue;
}
// Another tab changed the record. A folder it renamed, `moved`, waits for its files
// (dirsAhead above): until they follow, it and its new name show as two folders.
function dirsReload(moved) {
  if (Array.isArray(moved)) {
    let local = rootFiles('local');
    moved.forEach(function(m) {
      if (!Array.isArray(m) || typeof m[0] !== 'string') return;
      if (typeof m[1] === 'string') {
        dirsWent.delete(m[0]); dirsWent.set(m[0], {to: m[1], at: Date.now()});
        fbWent.push([fbFolderPath('local', m[0]), fbFolderPath('local', m[1]), true]);   // stays open, keeps the focus (app/files/tree.js)
      }
      if (local.some(f => pathUnder(fileDir(f.name), m[0]))) dirsAhead.set(m[0], Date.now() + DIRS_AHEAD_WAIT);
    });
  }
  let tx;
  try { tx = fsDb.transaction('state'); } catch (e) { return; }
  tx.objectStore('state').get('dirs').onsuccess = function(e) {
    let was = fsDirs.join('\n');
    fsDirsTake(e.target.result);
    if (dirsPending.length) fsDirs = dirsNorm(dirsPending.reduce((list, g) => g(list), fsDirs.slice()));
    if (dirsFoldCase()) return;
    if (fsDirs.join('\n') !== was) fsRefresh();
  };
}
// A folder whose files have followed, or whose wait is over, is let go; the fold runs
// again when the next wait ends.
function dirsAheadPrune() {
  let now = Date.now(), local = rootFiles('local');
  dirsAhead.forEach(function(until, d) { if (until <= now || !local.some(f => pathUnder(fileDir(f.name), d))) dirsAhead.delete(d); });
  clearTimeout(dirsAheadTimer); dirsAheadTimer = null;
  if (dirsAhead.size) dirsAheadTimer = setTimeout(function() { dirsAheadTimer = null; if (fsKept) dirsFoldCase(); },
    Math.min(...dirsAhead.values()) - now + 50);
}
// Folders of My files whose names differ only in case or in how accents are written
// (pathSame) are one folder. Two can still meet: two tabs made Lab8 and lab8 at the same
// moment, or an older build kept Lab1/b.asm and lab1/odev.asm. Each takes one spelling
// (pathFoldNames, app/files/paths.js): the one this browser keeps first, so every tab
// picks the same and a case-only rename made in another tab stands; otherwise the one
// most files are in. The files and kept folders follow, as a rename would move them,
// and the other tabs follow these moves. A file whose name its new folder has already,
// in any spelling, gets -2, and the note says so. Left as they are: names an older
// build wrote with an empty part (a//b.asm), the folders of dirsAhead, and a name this
// tab moved that another tab wrote again (fsMovedTo, app/files/sync.js). True when
// something moved. When no file can move, nothing is said, and only the kept folders
// may take the spelling chosen (a record written, a tree that looks the same).
function dirsFoldCase() {
  dirsAheadPrune();
  let ahead = Array.from(dirsAhead.keys()), held = d => ahead.some(a => pathUnder(d, a));
  let fine = d => pathClean(d, true).path === d.normalize('NFC') && !held(d);   // an NFD name from macOS too
  let local = rootFiles('local'), all = dirsAll('local').filter(fine);
  let names = pathFoldNames(all, fsDirs, local.map(f => pathShown(f.name)));
  if (!names.size) return false;
  let spell = function(dir) {   // dir in the spelling chosen, part by part
    let out = '', got = '';
    dir.split('/').forEach(function(x) { got = pathJoin(got, x); out = pathJoin(out, names.get(pathFold(got)) || x); });
    return out;
  };
  let from = new Set(), renamed = [];
  local.forEach(function(f) {
    let dir = fileDir(f.name), old = f.name;
    if (!dir || !fine(dir) || pathJoin(dir, fileBase(old)) !== old || fsMovedTo.has(old)) return;   // a//b.asm stays as it is
    let to = pathJoin(spell(dir), fileBase(old));
    if (to === old) return;
    // A name the folder has already, in any spelling, or a folder's: the fold picks the
    // -2 itself (a twin would be moved aside by fsWrite, as if another tab had made it).
    let busy = n => dynamicFiles.some(x => x !== f && x.name === n) || !!fileTwin('local', n, f) || !!dirFind('local', n);
    let free = busy(to) ? pathUnique(to, busy) : to;
    if (!fileRekey(f, free)) return;
    from.add(dir);
    if (free !== to) renamed.push(pathSay(old) + ' is ' + pathSay(free));
  });
  let kept = fsDirs.some(d => fine(d) && spell(d) !== d);
  if (!from.size && !kept) return false;   // only names that stay as they are: nothing to do
  dirsChange(list => list.map(d => fine(d) ? spell(d) : d), Array.from(from).map(d => [d, spell(d)]));
  // The note names a folder that is gone now (or one whose files moved, when an older
  // name keeps it), and every file that got a new name.
  let now = dirsAll('local'), changed = all.filter(d => spell(d) !== d);
  let shown = changed.filter(d => !now.includes(d));
  if (!shown.length) shown = Array.from(from);
  if (!shown.length) return false;   // only the kept list's spelling changed: nothing to tell
  shown.sort(pathOrder);
  // A name with its accents apart (NFD, from a Mac) looks like its NFC twin: said so.
  let d = shown[0], apart = x => x.normalize('NFC') !== x ? x + ' (with its accents written apart)' : x;
  fsNotice('Folders whose names differ only in case or in how accents are written are one folder here: ' + apart(d) + ' is ' + spell(d) + ' now' +
    (shown.length > 1 ? ', and ' + zipCount(shown.length - 1, 'other folder') + ' alike.' : '.') +
    (renamed.length ? ' ' + (renamed.length === 1 ? 'A file whose name was taken there has a new one: ' : 'Files whose names were taken there have new ones: ') + zipList(renamed, x => x) + '.' : ''), 'fold');
  filesSettled();
  return true;
}
// Keeps the folders of the paths a file had and has (New, Rename, a move, a delete): a
// folder stays when its last file goes, until it is deleted. Called once the file is
// gone from there.
function dirsKeep(root, ...paths) {
  let anc = dirsKeepNames(root, paths);
  if (root !== 'local' || !anc.length || anc.every(a => fsDirs.includes(a))) return;
  dirsChange(list => list.concat(anc));
}
// The folders paths are in, to keep. One left with no file whose twin in another case
// has files (an older build's lab1//c.asm next to Lab1/a.asm, deleted) is kept as the
// twin is spelled: the fold takes the kept spelling first (pathFoldNames), and every
// file of the twin would be renamed.
function dirsKeepNames(root, paths) {
  let files = rootFiles(root), all = dirsAll(root), has = d => files.some(f => pathUnder(fileDir(f.name), d));
  return [].concat(...paths.map(p => pathAncestors(p))).filter(a => pathClean(a, true).path === a)
    .map(a => has(a) ? a : all.find(d => d !== a && pathSame(d, a) && has(d)) || a);
}

// === OPEN FOLDERS ACROSS A REBUILD ===
// buildExDropdown keeps open the folders that were open; a renamed folder is
// open under its new path, a new one and the folders around it are opened.
let fbOpenAlso = [], fbOpenMoved = null;
function fbFolderPath(root, dir) { return dir ? groupOf(root) + '/' + dir : groupOf(root); }

// === FILES ===
// A file under a new key: its tabs, the active tab, the Markdown view and the
// check while typing follow (also app/files/folder.js). False, and nothing
// changes, when another file has that key: the stored record is keyed by name,
// so one of the two texts would be lost (the callers check before; this is the
// last guard).
function fileRekey(f, key) {
  let old = f.name;
  if (key === old) return true;
  if (dynamicFiles.some(x => x !== f && x.name === key)) {
    console.error('workbench86: ' + old + ' was not renamed to ' + key + ', which another file has.');
    return false;
  }
  f.name = key;
  // The other tabs hear the move with the next write and their open tabs follow (fsFollow,
  // app/files/sync.js). Keyed by the name last written: a file moved twice is one move.
  let first = [...fsMoved].find(m => m[1] === old);
  if (first) fsMoved.set(first[0], key); else fsMoved.set(old, key);
  // While this page lives: where a stored name went, with its record as this tab knew it
  // then, for a write of the old name from a tab that has not heard of the move (fsPull).
  fsMovedTo.forEach(m => { if (m.to === old) m.to = key; });
  fsMovedTo.delete(key);
  let known = fsWritten.get(old);
  if (known) fsMovedTo.set(old, {to: key, stamp: known.stamp || null, sig: known.sig});
  fileKeyFollow(old, key);
  return true;
}
// What the page keeps by a file's name follows it to a new one: its tab, the
// Markdown view, the red numbers and Problems rows of its last Assemble, its
// breakpoints and its line in the notice of moves (fsFollow, app/files/sync.js).
// fileRekey, and fsRename (app/files/sync.js) for a file another workbench86 tab
// made it move aside.
function fileKeyFollow(old, key) {
  let ex = openTabs.find(t => t.key === old && t.ex);   // an example's tab stays the example's
  openTabs.forEach(t => { if (t.key === old && !t.ex) t.key = key; });
  if (typeof fsFollowMoved === 'function') fsFollowMoved(old, key);   // its "moved" line (app/files/sync.js)
  if (activeTabKey === old && !ex) activeTabKey = key;
  fileViewsFollow(old, key);
  if (typeof bpRekey === 'function') bpRekey(old, key);   // its breakpoints (app/main/editor.js)
}
// The Markdown view, and the red numbers and Problems rows of the last
// Assemble: what a file takes to a new key, and what an example's copy takes
// from the example (copyOnEdit, app/files/save.js).
function fileViewsFollow(old, key) {
  if (typeof mdPinned !== 'undefined' && mdPinned === old) mdPinned = key;
  if (typeof mdMode !== 'undefined' && mdMode.has(old)) { mdMode.set(key, mdMode.get(old)); mdMode.delete(old); }
  if (typeof liveAsmTab !== 'undefined' && liveAsmTab === old) liveAsmTab = key;
  if (typeof probRekey286 === 'function') probRekey286(old, key);   // the rows of Problems (app/panels/bottom.js)
}
// And goes with it when the file is deleted, so a new file of that name starts
// with none of it: deleteFile (app/files/tree.js), dirDelete, a file deleted in
// another tab (app/files/sync.js), gone from the folder (app/files/folder-io.js)
// or left there when the folder is let go (app/files/folder.js).
function fileKeyForget(key) {
  if (typeof mdPinned !== 'undefined' && mdPinned === key) {
    mdPinned = null;
    if (typeof mdSync === 'function') mdSync();   // its pane beside the code goes at once (app/editor/mdview.js)
  }
  if (typeof mdMode !== 'undefined') mdMode.delete(key);
  if (typeof liveAsmTab !== 'undefined' && liveAsmTab === key) liveAsmTab = null;
  if (typeof probForget286 === 'function') probForget286(key);   // the rows of Problems (app/panels/bottom.js)
  if (typeof bpDrop === 'function') bpDrop(key);   // its breakpoints (app/main/editor.js)
}
// After keys changed: the tree, the tabs, the file's tooltip and type.
function filesMoved() {
  buildExDropdown(); renderTabs(); scheduleAutosave();
  if (activeTabKey && typeof updateBreadcrumb === 'function') { updateBreadcrumb(activeTabKey); updateStatusBarFileType(); }
  if (typeof mdSync === 'function') mdSync();
}
// The same after keys changed by another tab or on their own (fsFollow, dirsFoldCase):
// an open name box stays, and the tree follows with the next rebuild (fsRefresh).
function filesSettled() {
  fsRefresh(); scheduleAutosave();
  if (typeof mdSync === 'function') mdSync();
}

// A file of this browser (My files or generated) to path; a file of the bound
// folder goes through folderRename (app/files/folder-io.js), which moves it
// there too. False, with the reason in the status bar, when it cannot; null when the
// path is the one it has (the Rename box closes then, and stays after a refusal).
function fileMove(key, to) {
  let f = dynamicFiles.find(x => x.name === key);
  if (!f) return false;
  if (f.disk) { folderRename(key, to); return true; }
  let root = f.folder;
  to = dirCanon(root, to);
  if (to === key) { buildExDropdown(); return null; }   // the name it has
  let twin = fileTwin(root, to, f);
  let why = (dynamicFiles.some(x => x.name === to) || nameTaken(to)) && !(pathSame(to, key) && !dynamicFiles.some(x => x.name === to))
    ? 'A file named ' + to + ' already exists.' : twin ? 'A file named ' + pathShown(dynPath(twin)) + ' already exists.' : dirClash(root, to, key);
  if (why) { sLog(why, 1); buildExDropdown(); return false; }
  syncActiveTab();
  if (!fileRekey(f, to)) { sLog('A file named ' + to + ' already exists.', 1); buildExDropdown(); return false; }
  dirsKeep(root, key, to);
  // The file shows where it went, with the keyboard focus: its folders open.
  fbOpenAlso = pathAncestors(to).map(d => fbFolderPath(root, d));
  fbRefocusKey = to;
  filesMoved();
  sLog((fileDir(key) === fileDir(to) ? 'Renamed ' : 'Moved ') + key + ' to ' + to + '.', 0);
  return true;
}

// === FOLDERS ===
// New folder: made at once, kept in this browser (in a bound folder, made there).
function dirNew(root, input) {
  let c = pathClean(input, true);
  if (c.error) { sLog(c.error, 1); return false; }
  let path = dirCanon(root, c.path);   // the folders it goes in, as they are spelled
  let file = fileTwin(root, path);   // named as it is there, in any case
  let why = dirClash(root, path) || (file ? 'There is a file named ' + pathShown(dynPath(file)) + ' already.' : '');
  if (why) { sLog(why, 1); return false; }
  if (root === 'disk') return folderMakeDir(path);   // app/files/folder-io.js
  if (root !== 'local') return false;
  if (fsDirs.length >= DIRS_MAX) { sLog('My files has ' + DIRS_MAX.toLocaleString('en-US') + ' folders already.', 1); return false; }
  dirsChange(list => list.concat(pathAncestors(path + '/x')));
  fbOpenAlso = pathAncestors(path).concat([path]).map(d => fbFolderPath(root, d));
  fbRefocusKey = fbFolderPath(root, path);
  buildExDropdown();
  sLog('Made the folder ' + path + '.', 0);
  return true;
}

// A folder of this browser (My files or generated) to a new path: a rename, or a
// move when its folders change. Every file in it and every folder under it move
// with it. False, with the reason, when it cannot; null when it is not there any more
// or the path is the one it has.
function dirRename(root, from, input) {
  if (root === 'disk') { sLog(from + ' is a folder in ' + fdDir.name + ' on this computer. Rename or move it there, in Explorer or Finder; My files follows.', 1); buildExDropdown(); return false; }
  // Its Rename box was open while another tab renamed, moved or deleted it.
  if (!dirsAll(root).includes(from)) { sLog('The folder ' + from + ' is not there any more: another workbench86 tab renamed, moved or deleted it. Nothing was renamed.', 1); buildExDropdown(); return null; }
  let c = pathClean(input, true);
  if (c.error) { sLog(c.error, 1); buildExDropdown(); return false; }
  let to = c.path;
  to = dirCanon(root, to);
  if (to === from) { buildExDropdown(); return null; }   // the name it has
  let file = rootFiles(root).find(f => pathSame(pathShown(dynPath(f)), to));   // named as it is there
  let why = pathUnder(to, from) && !pathSame(to, from) ? 'A folder cannot go into itself.'
    : pathSame(to, from) ? '' : dirClash(root, to) || (file ? 'There is a file named ' + pathShown(dynPath(file)) + ' already.' : '');
  let files = rootFiles(root).filter(f => pathUnder(fileDir(dynPath(f)), from));
  let mv = pathMoveDir(files.map(dynPath), from, to), moves = files.map((f, i) => [f, mv.paths[i]]);
  // Two files that would get one path: the move is refused, so neither text is lost.
  if (!why && mv.clash) why = 'Two files in ' + from + ' would get one name in ' + to + ': ' + files[mv.clash[0]].name + ' and ' +
    files[mv.clash[1]].name + '. Rename one of them first.';
  let taken = !why && moves.find(m => dynamicFiles.some(x => x.name === m[1] && !files.includes(x)) || fsSource(m[1]) !== undefined ||
    rootFiles(root).some(x => !files.includes(x) && pathSame(pathShown(dynPath(x)), m[1])));
  if (taken) why = 'A file named ' + taken[1] + ' already exists.';
  let long = !why && moves.find(m => pathClean(m[1]).path !== m[1]);
  if (long) why = pathSay(long[1]) + ': ' + (pathClean(long[1]).error || 'cannot be a name.');
  // The folders under it move too, the empty ones as well: each must still be a path.
  let subs = dirsAll(root).filter(d => pathUnder(d, from) && d !== from).map(d => to + d.slice(from.length));
  let deep = !why && subs.find(d => pathClean(d, true).path !== d);
  if (deep) why = pathSay(deep) + ': ' + (pathClean(deep, true).error || 'cannot be a name.');
  if (why) { sLog(why, 1); buildExDropdown(); return false; }
  syncActiveTab();
  let stuck = moves.filter(m => !fileRekey(m[0], m[1]));
  if (root === 'local') dirsChange(list => list.filter(d => !pathUnder(d, from)).concat(pathAncestors(from), pathAncestors(to + '/x'),
    list.filter(d => pathUnder(d, from) && d !== from).map(d => to + d.slice(from.length))), [[from, to]]);
  fbOpenMoved = [fbFolderPath(root, from), fbFolderPath(root, to)];
  fbOpenAlso = pathAncestors(to).map(d => fbFolderPath(root, d));
  fbRefocusKey = fbFolderPath(root, to);
  filesMoved();
  sLog((fileDir(from) === fileDir(to) ? 'Renamed the folder ' : 'Moved the folder ') + from + ' to ' + to + '.' +
    (stuck.length ? ' ' + zipCount(stuck.length, 'file') + ' stayed where ' + (stuck.length === 1 ? 'it was' : 'they were') + ', as another file has the name: ' + zipList(stuck.map(m => m[0].name)) + '.' : ''), stuck.length ? 1 : 0);
  return true;
}

// Delete a folder: an empty one after a confirm; one with files after a dialog
// that says how many and offers them as a zip first.
function dirDeleteAsk(root, dir) {
  if (root === 'disk') { sLog(dir + ' is a folder in ' + fdDir.name + ' on this computer. Delete it there, in Explorer or Finder; My files follows.', 1); return; }
  let files = rootFiles(root).filter(f => pathUnder(fileDir(dynPath(f)), dir));
  let subs = dirsAll(root).filter(d => d !== dir && pathUnder(d, dir)).length;
  if (!files.length) {
    if (confirm('Delete the folder ' + dir + '?' + (subs ? '\n' + (subs === 1 ? 'The empty folder in it goes too.' : 'The ' + subs + ' empty folders in it go too.') : ''))) dirDelete(root, dir);
    return;
  }
  dirDeleteDialog(root, dir, files.length, subs);
}

// `fromDialog`: the dialog below asked, and the focus goes to the tree in any case.
function dirDelete(root, dir, fromDialog) {
  let files = rootFiles(root).filter(f => pathUnder(fileDir(dynPath(f)), dir));
  // Keyboard focus moves to the folder around it.
  let hd = document.querySelector('#fbTree .fb-dir[data-root="' + root + '"][data-dir="' + CSS.escape(dir) + '"] > .fb-folder-hd');
  if (fromDialog || (hd && hd.contains(document.activeElement))) fbRefocusKey = fbFolderPath(root, fileDir(dir));
  syncActiveTab();
  // As Delete does for one file: the tab closes first, so closing asks nothing.
  files.forEach(f => { if (openTabs.some(t => t.key === f.name)) closeTab(f.name); });
  dynamicFiles = dynamicFiles.filter(f => !files.includes(f));
  files.forEach(f => fileKeyForget(f.name));
  // The folder around it stays, empty or not: also one an older build's names only implied
  // (lab3/sub/x.asm with no folder kept), where the focus goes next.
  let keep = dirsKeepNames(root, [dir]);
  if (root === 'local') dirsChange(list => list.filter(d => !pathUnder(d, dir)).concat(keep));
  filesMoved();
  sLog('Deleted the folder ' + dir + (files.length ? ' and ' + zipCount(files.length, 'file') + ' in it' : '') + '.', 0);
}

// The dialog: Download as zip (stays open), Delete, Cancel. Escape cancels.
function dirDeleteDialog(root, dir, n, subs) {
  let ov = document.querySelector('.dir-del-ov');
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'exp-ov dir-del-ov';
    ov.hidden = true;
    ov.setAttribute('role', 'alertdialog');
    ov.setAttribute('aria-modal', 'true');
    // Cancel and Delete keep together: a long folder name sends them under its button.
    ov.innerHTML = '<div class="exp-pan dir-del-pan"><div class="exp-hd"><h3 id="dirDelTitle"></h3></div>' +
      '<div class="exp-body"><p id="dirDelMsg"></p><p class="dir-del-done" id="dirDelDone" role="status" hidden></p></div>' +
      '<div class="exp-foot"><button type="button" class="b" data-dirdel="zip"></button><span class="flex-spacer"></span>' +
      '<span class="dir-del-acts"><button type="button" class="b" data-dirdel="cancel">Cancel</button><button type="button" class="b b-danger" data-dirdel="delete">Delete</button></span></div></div>';
    ov.setAttribute('aria-labelledby', 'dirDelTitle');
    ov.setAttribute('aria-describedby', 'dirDelMsg');
    document.body.appendChild(ov);
    ov.addEventListener('click', function(e) {
      let b = e.target.closest('[data-dirdel]');
      if (e.target === ov) { ov.hidden = true; return; }
      if (!b) return;
      let act = b.dataset.dirdel, at = ov.dirDel;
      if (act === 'zip') {
        let name = zipDownloadDir(at.root, at.dir);
        let done = document.getElementById('dirDelDone');
        done.textContent = 'Downloaded ' + name + ' (see your browser downloads). Delete the folder now?';
        done.hidden = false;
        ov.querySelector('[data-dirdel=delete]').focus();
        return;
      }
      ov.hidden = true;
      // Hidden, the dialog gives the focus back to what opened it (app/ui/dialog-keys.js,
      // a microtask from now). The folder goes after that, so the focus moves on from
      // its row to the folder around it, as when an empty folder is deleted.
      if (act === 'delete') Promise.resolve().then(() => dirDelete(at.root, at.dir, true));
    });
    if (typeof dialogKeys === 'function') dialogKeys(ov, function() { ov.hidden = true; });
  }
  ov.dirDel = {root, dir};
  document.getElementById('dirDelTitle').textContent = 'Delete the folder ' + fileBase(dir) + '?';
  document.getElementById('dirDelMsg').textContent = dir + ' has ' + zipCount(n, 'file') +
    (subs ? ' and ' + zipCount(subs, 'folder') : '') + ' in it. ' + (n === 1 ? 'It goes' : 'They go') +
    ' with the folder, and this cannot be undone. To keep a copy, download ' + (n === 1 ? 'it' : 'them') + ' as a zip first.';
  document.getElementById('dirDelDone').hidden = true;
  ov.querySelector('[data-dirdel=zip]').textContent = 'Download ' + zipDirName(dir);
  ov.hidden = false;
}

// === THE NAME BOXES ===
// New folder, and New file in a folder: the box opens in that folder, with its path
// in front (New file); Rename a folder: in its row, with its path, its name selected.
function dirNewInline(root, dir) {
  if (fbBoxFirst(() => dirNewInline(root, dir))) return;   // (app/files/tree.js)
  showFiles();
  startNewFileInline(document.getElementById('fbTree'), function(path) { return dirNew(root, path); }, {root, dir, folder: true});
}
function dirRenameInline(root, dir) {
  if (fbBoxFirst(() => dirRenameInline(root, dir))) return;
  showFiles();
  let hd = document.querySelector('#fbTree .fb-dir[data-root="' + root + '"][data-dir="' + CSS.escape(dir) + '"] > .fb-folder-hd');
  if (!hd) return;
  if (root === 'disk') { dirRename(root, dir, dir); return; }
  // Closed when another tab renames, moves or deletes the folder meanwhile (fsRefresh). The
  // focus goes to the folder under its new name, else to the nearest folder around it that
  // is there: what was being typed then goes to the tree, not to My files at its top.
  let opened = Date.now();
  startInlineEdit(hd.querySelector('.fb-name'), dir, function(n) { return dirRename(root, dir, n); }, true, function() {
    if (dirsAll(root).includes(dir)) return null;
    let all = dirsAll(root), to = dir;
    for (let i = 0; i < 20 && !all.includes(to); i++) {
      let w = dirWentTo(to, opened);
      if (w === null || w === to) break;
      to = w;
    }
    if (!all.includes(to)) to = pathAncestors(dir).reverse().find(a => all.includes(a)) || '';
    return {msg: 'Another workbench86 tab renamed, moved or deleted the folder ' + dir + ', so its Rename box closed. Nothing was renamed.',
      focus: fbFolderPath(root, to), open: pathAncestors(to).map(d => fbFolderPath(root, d))};
  });
}

// === MENU, ROW BUTTONS, KEYS ===
// From the Explorer's context menu (app/files/tree.js), on a folder of My files.
function dirMenuItems(addItem, addSep, root, dir, hd) {
  let open = !hd.nextElementSibling.classList.contains('collapsed');
  addItem(open ? 'Close folder' : 'Open folder', function() { hd.click(); });
  addSep();
  if (root === mineRoot()) {
    addItem('New file here', function() { newEmptyFile(dir); });
    addItem('New folder', function() { dirNewInline(root, dir); });
    addItem('Open file here…', function() { openFileHere(dir); });
  } else {
    addItem('New folder', function() { dirNewInline(root, dir); });
  }
  if (root !== 'disk') {
    addSep();
    addItem('Rename (F2)', function() { dirRenameInline(root, dir); });
    addItem('Delete (Del)', function() { dirDeleteAsk(root, dir); });
  }
  addItem('Download as zip', function() { zipDownloadDir(root, dir); });
  addSep();
  addItem('Collapse all', function() { setAllFolders(false); });
  addItem('Expand all', function() { setAllFolders(true); });
}

// Rename and Delete on a folder's row, on hover and keyboard focus, as on a file's.
function dirRowActs(hd, root, dir) {
  if (root === 'disk' || root === 'generated') return;
  let acts = document.createElement('span');
  acts.className = 'fb-acts';
  [['rename', 'Rename (F2)', () => dirRenameInline(root, dir)], ['trash', 'Delete (Del)', () => dirDeleteAsk(root, dir)]].forEach(function(a) {
    let b = document.createElement('button');
    b.type = 'button'; b.className = 'fb-act'; b.tabIndex = -1;
    b.title = a[1]; b.setAttribute('aria-label', a[1] + ': ' + fileBase(dir));
    b.innerHTML = svgIcon(a[0]);
    b.addEventListener('click', function(e) { e.stopPropagation(); a[2](); });
    acts.appendChild(b);
  });
  hd.appendChild(acts);
}

// F2 and Del on a folder's row (app/ui/keyboard-nav.js); false when it is not one of yours.
function dirKey(hd, key) {
  let el = hd.parentElement;
  if (!el || !el.classList.contains('fb-dir')) return false;
  let root = el.getAttribute('data-root'), dir = el.getAttribute('data-dir');
  if (root === 'generated') return false;
  if (key === 'F2') dirRenameInline(root, dir); else dirDeleteAsk(root, dir);
  return true;
}

// "Open file here…": the file from this computer goes into that folder.
function openFileHere(dir) {
  let input = document.createElement('input');
  input.type = 'file';
  input.hidden = true;
  input.accept = OPEN_TYPES.map(t => '.' + t).join(',');   // not .hex or .bin: a program's bytes go to memory, not to a folder
  input.addEventListener('change', function() { openLocalFile(input, dir); input.remove(); });
  input.addEventListener('cancel', function() { input.remove(); });
  document.body.appendChild(input);
  input.click();
}
