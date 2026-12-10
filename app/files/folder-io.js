// ============================================================
// workbench86 Files Folder I/O: reading the bound folder and its
// folders, Ctrl+S, rename and move, New folder, and the bytes of a
// file (see app/files/folder.js)
// ============================================================

// === READ THE FOLDER ===
// Brings My files in line with the folder without losing a text: a file changed only
// in the folder is taken from there, one changed only here stays unsaved, and one
// changed in both keeps the text here and says so (Ctrl+S then asks before replacing).
function folderSync(report) {
  if (!fdDir || fdSyncQueued) return fdQueue;
  fdSyncQueued = true;
  return fdRun(async function() {
    fdSyncQueued = false;
    let dir = fdDir, found;
    if (!dir) return;
    try { found = await fdList(dir); }
    catch (e) { if (dir === fdDir) fdFailed(e); return; }
    if (dir !== fdDir) return;
    let was = fdState;
    fdState = 'ready';
    fdApply(found, report || was !== 'ready');
  });
}

// path -> what fdRead gives, or null for a file that did not change (or cannot be read
// now). The path is the file's in the folder: lab3/odev1.asm. found.dirs: its folders.
// What was not seen is not known to be gone: everything after the walk stopped early
// (found.more: 'files', or 'folders' when too many entries were looked at), and what is
// in a folder that was not read (found.skipped: too deep, one too many, a name My files
// cannot show). found.cut: a limit was reached, and found.refused: the folders with a
// name My files cannot show; a note says both.
async function fdList(dir) {
  let found = new Map(), count = 0;
  found.dirs = []; found.skipped = []; found.refused = [];
  await fdWalk(dir, found, async function(name, h) {
    if (++count > FD_MAX_FILES) { found.more = 'files'; found.cut = true; return false; }
    let f = dynamicFiles.find(x => x.disk && x.disk.name === name);
    try {
      let file = await h.getFile();
      if (file.size > FD_MAX_SIZE) { if (f) found.set(name, null); return; }
      let same = f && f.disk.text !== null && f.disk.mtime === file.lastModified && f.disk.size === file.size;
      found.set(name, same ? null : await fdRead(file));
    } catch (e) {
      if (e.name === 'NotAllowedError') throw e;
      // Open in another program on Windows, or just replaced by an editor's safe save
      // (NotFoundError): the next read sees it. A folder that is gone fails in entries().
      if (f) found.set(name, null);
    }
  });
  return found;
}

// The folder, then its folders, the outer ones first: each file the editor opens goes to
// fn(path, handle), which can stop the walk with false. Folders whose name starts with a
// dot are passed over (.git, .vscode). A home folder bound by mistake does not lock the
// page: at most FD_MAX_DEPTH folders deep, FD_MAX_DIRS folders and FD_MAX_SCAN entries
// of every kind are looked at.
async function fdWalk(dir, found, fn) {
  let queue = [[dir, '', 0]], scanned = 0;
  while (queue.length) {
    let [h, at, depth] = queue.shift();
    for await (let [name, e] of h.entries()) {
      if (++scanned > FD_MAX_SCAN) { found.more = found.more || 'folders'; found.cut = true; return; }
      if (name[0] === '.') continue;
      let path = at ? at + '/' + name : name;
      if (e.kind === 'directory') {
        if (pathClean(path, true).error) { found.skipped.push(path); found.refused.push(path); continue; }   // a name My files cannot show
        if (depth >= FD_MAX_DEPTH || found.dirs.length >= FD_MAX_DIRS) { found.skipped.push(path); found.cut = true; continue; }
        found.dirs.push(path);
        queue.push([e, path, depth + 1]);
        continue;
      }
      if (e.kind !== 'file' || !FD_TYPES.test(name)) continue;
      if (await fn(path, e) === false) return;
    }
  }
}

function fdApply(found, report) {
  syncActiveTab();
  let notes = [], changed = report;
  let unseen = p => !!found.more || (found.skipped || []).some(d => pathUnder(p, d));
  dynamicFiles.filter(f => f.disk).forEach(function(f) {
    let d = found.get(f.disk.name);
    if (d === null) return;
    changed = true;
    if (d === undefined) { if (!unseen(f.disk.name)) fdGone(f, notes); return; }
    if (d.text === f.disk.text) { fdSetDisk(f, d); return; }
    if (f.content === f.disk.text || f.content === d.text) { fdTake(f, d); return; }
    if (fdTold.has(f.disk.name + '@' + d.mtime)) return;
    fdTold.add(f.disk.name + '@' + d.mtime);
    notes.push(f.disk.name + ' changed in the folder and here. The text here is kept; Ctrl+S asks before it replaces the folder\'s copy.');
  });
  found.forEach(function(d, name) {
    if (!d || dynamicFiles.some(f => f.disk && f.disk.name === name)) return;
    let f = {name: fdKey(name), content: d.text, folder: 'disk'};
    fdSetDisk(f, Object.assign({name}, d));
    dynamicFiles.push(f);
    if (typeof bpFolderFile === 'function') bpFolderFile(f.name, d.text);   // breakpoints kept for this text only (app/main/editor.js)
    changed = true;
  });
  // Its folders: the empty ones show too. Those not seen this time are kept.
  let dirs = Array.from(new Set(found.dirs.concat(Array.from(fdDirs).filter(unseen))));
  if (dirs.join('\n') !== Array.from(fdDirs).join('\n')) { fdDirs = new Set(dirs); changed = true; }
  if (found.more === 'files') notes.push('Only the first ' + FD_MAX_FILES + ' files of the folder ' + fdDir.name + ' are listed.');
  else if (found.cut) notes.push('Only part of the folder ' + fdDir.name + ' is listed: My files reads at most ' + FD_MAX_DEPTH +
    ' folders deep, ' + FD_MAX_DIRS + ' folders and ' + FD_MAX_FILES + ' files.');
  // Said once for each set of such folders, not at every reading of the folder.
  let refused = found.refused || [];
  if (refused.length && !fdTold.has('refused@' + refused.join('\n'))) {
    fdTold.add('refused@' + refused.join('\n'));
    let one = refused.length === 1;
    notes.push((one ? 'The folder ' : 'The folders ') + zipList(refused) + ' in ' + fdDir.name + (one ? ' has a name' : ' have names') +
      ' My files does not take (the New box would refuse ' + (one ? 'it' : 'them') + '), so ' + (one ? 'it and its' : 'they and their') +
      ' files are not listed. Rename ' + (one ? 'it' : 'them') + ' in Explorer or Finder.');
  }
  if (notes.length) fsNotice(notes.join(' '));
  if (!changed) return;
  // An open rename box would be lost with the rows; the next rebuild shows the changes.
  if (!document.querySelector('#fbTree .fb-inline-input')) buildExDropdown();
  renderTabs();
  if (report) { let n = folderFiles().length; sLog('My files shows ' + (n ? 'the ' + zipCount(n, 'file') : 'no file') + ' of the folder ' + fdDir.name + '.', 0); }
}

// Changed only in the folder: the page takes the new text, keeping the cursor where it can.
function fdTake(f, d) {
  fdSetDisk(f, d);
  // Its breakpoints follow the new text (app/main/editor.js); in the tab in front, updLn moves them.
  if (f.name !== activeTabKey && typeof bpEdit === 'function') {
    let t = openTabs.find(x => x.key === f.name);
    bpEdit(f.name, t ? t.content : f.content, d.text);
  }
  if (setFileText(f, d.text)) sLog(f.disk.name + ' changed in the folder. The editor shows the new text.', 0);
}

// Deleted or renamed in the folder. With no changes here and no open tab it goes from
// My files too; otherwise it stays, and Ctrl+S writes it there again.
function fdGone(f, notes) {
  if (f.disk.text === null) return;
  if (f.content === f.disk.text && !openTabs.some(t => t.key === f.name)) {
    dynamicFiles = dynamicFiles.filter(x => x !== f);
    fileKeyForget(f.name);   // app/files/dirs.js
    return;
  }
  fdSetDisk(f, {text: null, mtime: 0, size: 0});
  notes.push(f.disk.name + ' is no longer in the folder ' + fdDir.name + '. Its text stays here; Ctrl+S writes it there again.');
}

function fdFailed(e) {
  let was = fdState;
  if (e.name === 'NotAllowedError') fdState = 'locked';
  else if (e.name === 'NotFoundError') fdState = 'missing';
  else sLog('Could not read the folder ' + fdDir.name + ': ' + (e.message || e.name), 1);
  if (was !== fdState) buildExDropdown();
}

// === SAVE (Ctrl+S) ===
// The folder's copy is read first: one changed since it was read here, or a file of
// that name the page did not know, is replaced only after a confirm. The browser writes
// a temporary file and swaps it in on close, so a failed save leaves the old file whole.
function folderSave(key) {
  let f = folderEntry(key), dir = fdDir;
  if (!f || !dir) return Promise.resolve();
  syncActiveTab();
  let ready = fdState === 'ready';
  return (ready ? Promise.resolve(true) : fdPermission(true)).then(function(ok) {
    if (dir !== fdDir) return;   // the folder was stopped meanwhile
    if (!ok) { sLog('Not saved: no permission for the folder ' + dir.name + '. The text stays here.', 1); return; }
    if (!ready) folderSync();   // runs before the save, so the save sees the folder as it is
    return fdRun(() => fdWrite(f));
  });
}

// The folder may be stopped, or the file renamed or removed, while a save waits.
function fdStill(dir, f, name) { return dir === fdDir && !!f.disk && f.disk.name === name && dynamicFiles.includes(f); }

async function fdWrite(f) {
  if (!fdDir || !f.disk || !dynamicFiles.includes(f)) return;
  syncActiveTab();
  let dir = fdDir, name = f.disk.name, text = f.content, w = null;
  try {
    let fh = await fdHandle(dir, name);
    let d = fh ? await fdRead(await fh.getFile()) : null;
    if (!fdStill(dir, f, name)) return;
    if (d && d.text === text) { fdSetDisk(f, d); fdSaved(f); return; }
    if (d && d.text !== f.disk.text && !confirm(f.disk.text === null
        ? 'The folder ' + dir.name + ' already has a file named ' + name + '.\nReplace it with the text here?'
        : name + ' was changed in the folder ' + dir.name + ' after it was read here.\nReplace the folder\'s copy with the text here?')) {
      sLog('Not saved. To keep both, use Duplicate: the copy gets its own name.', 1);
      return;
    }
    let how = d || (f.disk.enc ? f.disk : {crlf: /Windows/.test(navigator.userAgent)});
    let bytes = fdEncode(text, how);
    if (!bytes) {
      if (!confirm(name + ' is stored as Windows-1254 (Turkish) text, which cannot hold every character typed here.\nSave it as UTF-8 instead?')) { sLog('Not saved.', 1); return; }
      how = Object.assign({}, how, {enc: 'utf-8', bom: false});
      bytes = fdEncode(text, how);
    }
    fh = fh || await (await fdDirOf(dir, name, true)).getFileHandle(fdBase(name), {create: true});   // its folders too
    w = await fh.createWritable();
    await w.write(bytes);
    await w.close();
    w = null;
    let file = await fh.getFile();
    if (!fdStill(dir, f, name)) return;
    fdSetDisk(f, {text, mtime: file.lastModified, size: file.size, crlf: !!how.crlf, bom: !!how.bom, enc: how.enc || 'utf-8'});
    fdSaved(f);
  } catch (e) {
    if (w) w.abort().catch(function() {});
    if (dir !== fdDir) return;
    if (e.name === 'NotAllowedError') fdState = 'locked';
    if (e.name === 'NotFoundError') fdState = 'missing';
    buildExDropdown();
    sLog('Could not save ' + name + ' in the folder ' + dir.name + ' (' + (e.message || e.name) + '). The text stays here.', 1);
  }
}

function fdSaved(f) {
  renderTabs();
  folderMarkRows();
  sLog('Saved ' + f.disk.name + ' in the folder ' + fdDir.name + '.', 0);
}

// A file of the folder by its path there, or null. Its folders are made with `create`.
async function fdHandle(dir, name) {
  try { return await (await fdDirOf(dir, name)).getFileHandle(fdBase(name)); }
  catch (e) { if (e.name === 'NotFoundError') return null; throw e; }
}
async function fdDirOf(dir, path, create) {
  let parts = path.split('/');
  parts.pop();
  for (let p of parts) dir = await dir.getDirectoryHandle(p, {create: !!create});
  return dir;
}
function fdBase(path) { return path.slice(path.lastIndexOf('/') + 1); }

// === NEW FOLDER ===
// From dirNew (app/files/dirs.js): made in the folder at once, as an empty folder.
// Files go into it with Ctrl+S, as everywhere.
function folderMakeDir(path) {
  let dir = fdDir;
  if (!dir) return false;
  (fdState === 'ready' ? Promise.resolve(true) : fdPermission(true)).then(function(ok) {
    if (dir !== fdDir) return;
    if (!ok) { sLog('Not made: no permission for the folder ' + dir.name + '.', 1); return; }
    fdState = 'ready';
    fdRun(async function() {
      try { await fdDirOf(dir, path + '/x', true); }
      catch (e) {
        if (dir !== fdDir) return;
        if (e.name === 'NotAllowedError') fdState = 'locked';
        if (e.name === 'NotFoundError') fdState = 'missing';
        buildExDropdown();
        sLog('Could not make the folder ' + path + ' in ' + dir.name + ' (' + (e.message || e.name) + ').', 1);
        return;
      }
      if (dir !== fdDir) return;
      pathAncestors(path + '/x').forEach(d => fdDirs.add(d));
      fbOpenAlso = pathAncestors(path).concat([path]).map(d => fbFolderPath('disk', d));
      fbRefocusKey = fbFolderPath('disk', path);
      buildExDropdown();
      sLog('Made the folder ' + path + ' in ' + dir.name + '.', 0);
    });
  });
  return true;
}

// === RENAME AND MOVE ===
// From renameFile (app/files/tree.js) and a move (app/files/dirs.js): n is the file's
// new path in the folder. A file the folder has is renamed or moved there too: with
// move() where the browser has it, otherwise by writing the same bytes under the new
// path and then removing the old file.
function folderRename(key, n) {
  let f = folderEntry(key), dir = fdDir;
  if (!f || !dir) { buildExDropdown(); return; }
  let c = pathClean(n);
  if (!c.error) n = dirCanon('disk', c.path);   // into a folder that is there, as it is spelled
  if (n === f.disk.name) { buildExDropdown(); return; }
  let twin = c.error ? null : dynamicFiles.find(x => x.disk && x !== f && pathSame(x.disk.name, n));   // named as it is there
  let bad = c.error ? pathSay(n) + ': ' + c.error
    : twin ? 'The folder already has a file named ' + twin.disk.name + '.'
    : dirClash('disk', n, f.disk.name);
  if (bad) { sLog(bad, 1); buildExDropdown(); return false; }   // the Rename box stays (startInlineEdit)
  let onDisk = f.disk.text !== null, ready = !onDisk || fdState === 'ready';
  (ready ? Promise.resolve(true) : fdPermission(true)).then(function(ok) {
    if (dir !== fdDir) return;
    if (!ok) { sLog('Not renamed: no permission for the folder ' + dir.name + '.', 1); buildExDropdown(); return; }
    if (onDisk) fdState = 'ready';
    fdRun(async function() {
      let old = f.disk && f.disk.name;
      if (!fdStill(dir, f, old)) return;
      if (onDisk) {
        try { await fdMove(dir, old, n); }
        catch (e) {
          if (dir !== fdDir) return;
          if (e.name === 'NotAllowedError') fdState = 'locked';
          if (e.name === 'NotFoundError') fdState = 'missing';
          // A file in the way that the tree does not list is named as such, and two names
          // that look the same are told apart.
          let there = e.there, why = there ? 'it already has a file named ' + there +
            (there !== old && there.normalize('NFC') === old.normalize('NFC') ? ' (the same name with its accents written another way)' : '') +
            (dynamicFiles.some(x => x.disk && x.disk.name === there) ? '' : ', which My files does not list: it is too large, not a type the editor opens, or new since the folder was read')
            : String(e.message || e.name).replace(/\.?$/, '');
          sLog('Could not rename ' + old + ' in the folder: ' + why + '.', 1);
          buildExDropdown();
          return;
        }
        // Renamed there even if the folder was stopped meanwhile; the page follows if it can.
        if (!fdStill(dir, f, old)) return;
      }
      fdSetDisk(f, {name: n});
      fdRekey(f, fdKey(n, f.name));
      pathAncestors(n).forEach(d => fdDirs.add(d));
      fbOpenAlso = pathAncestors(n).map(d => fbFolderPath('disk', d));   // it shows where it went
      fbRefocusKey = f.name;
      buildExDropdown(); renderTabs();
      if (activeTabKey === f.name && typeof updateBreadcrumb === 'function') { updateBreadcrumb(f.name); updateStatusBarFileType(); }
      if (typeof mdSync === 'function') mdSync();
      sLog((fileDir(old) === fileDir(n) ? 'Renamed ' : 'Moved ') + old + ' to ' + n + '.', 0);
    });
  });
}

// The error of a move refused because `there` is a file already (folderRename says so).
function fdTaken(there) { let e = new Error('the folder already has a file named ' + there); e.there = there; return e; }
async function fdMove(dir, from, to) {
  if (from === to) return;
  if (!pathSame(from, to)) {
    if (await fdHandle(dir, to)) throw fdTaken(to);
    return fdMoveOne(dir, from, to);
  }
  // Only the case changes (pathSame). Windows and macOS see one file under both
  // names, so it goes by a temporary name, and back if the second step fails.
  // pathSame also joins names a disk keeps apart (ı and i, İ and i, NFC and NFD,
  // or any case on Linux): there move() would write over the other file, which
  // My files may not list (too big, past the limits, written since the last read).
  // An entry spelled exactly as the new name is that other file.
  let dst = null;
  try { dst = await fdDirOf(dir, to); }
  catch (e) { if (e.name !== 'NotFoundError' && e.name !== 'TypeMismatchError') throw e; }
  if (dst) for await (const n of dst.keys())
    if (n === fdBase(to) && !(n === fdBase(from) && fileDir(from) === fileDir(to)))
      throw fdTaken(to);
  let tmp = pathJoin(fileDir(to), '~' + Date.now().toString(36) + '-' + fdBase(to));
  await fdMoveOne(dir, from, tmp);
  try { await fdMoveOne(dir, tmp, to); }
  catch (e) { await fdMoveOne(dir, tmp, from).catch(function() {}); throw e; }
}

// from and to are paths in the folder; the folder `to` goes into is made if need be.
async function fdMoveOne(dir, from, to) {
  let src = await fdDirOf(dir, from), same = fileDir(from) === fileDir(to);
  let dst = same ? src : await fdDirOf(dir, to, true);
  let fh = await src.getFileHandle(fdBase(from));
  if (typeof fh.move === 'function') {
    try { await (same ? fh.move(fdBase(to)) : fh.move(dst, fdBase(to))); return; }
    catch (e) { if (e.name === 'NotAllowedError' || e.name === 'NotFoundError') throw e; }
  }
  let th = await dst.getFileHandle(fdBase(to), {create: true});
  // The same file under another spelling: removing the old name would delete it.
  if (await th.isSameEntry(fh)) throw new Error('this browser cannot rename ' + from + ' to ' + to);
  let bytes = await (await fh.getFile()).arrayBuffer();
  let w = await th.createWritable();
  await w.write(bytes);
  await w.close();
  await src.removeEntry(fdBase(from));
}

// === TEXT AND BYTES ===
async function fdRead(file) {
  let d = fdDecode(new Uint8Array(await file.arrayBuffer()));
  d.mtime = file.lastModified; d.size = file.size;
  return d;
}

// UTF-8 when the bytes are valid UTF-8, otherwise Windows-1254 (Turkish Windows; old
// lab files and Notepad before Windows 10). Each byte has its own character there, so
// such a file is written back byte for byte where it was not edited. Also for the
// files of a zip (app/files/zip.js).
function fdDecode(b) {
  let bom = b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF, enc = 'utf-8', text;
  try { text = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bom ? b.subarray(3) : b); }
  catch (e) { text = new TextDecoder('windows-1254').decode(b); enc = 'windows-1254'; bom = false; }
  return {text: text.replace(/\r\n?/g, '\n'), crlf: text.includes('\r\n'), bom, enc};
}

// null when Windows-1254 cannot hold a character of the text.
function fdEncode(text, how) {
  if (how.crlf) text = text.replace(/\n/g, '\r\n');
  if (how.enc === 'windows-1254') {
    if (!fdCp1254) {
      let all = new TextDecoder('windows-1254').decode(Uint8Array.from({length: 256}, (_, i) => i));
      fdCp1254 = new Map(Array.from(all, (c, i) => [c, i]));
    }
    let out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) {
      let v = fdCp1254.get(text[i]);
      if (v === undefined) return null;
      out[i] = v;
    }
    return out;
  }
  let u = new TextEncoder().encode(text);
  if (!how.bom) return u;
  let out = new Uint8Array(u.length + 3);
  out.set([0xEF, 0xBB, 0xBF]);
  out.set(u, 3);
  return out;
}
