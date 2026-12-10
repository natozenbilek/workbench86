// ============================================================
// workbench86 Files Sync: two workbench86 tabs keep the same
// files (app/files/store.js) without either losing a text
// ============================================================

// Every tab of this page reads and writes the same records. A record carries the stamp
// of its last write. A tab writes a file only while the record still has the stamp it
// last saw; otherwise another tab got there first, and both texts are kept (fsWrite).
// After each write the other tabs hear the names and take the files they have not
// changed themselves (fsPull), so they mostly show the same files.
let fsChannel = null;
let fsOtherTabs = false;        // another workbench86 tab answered
let fsOtherTabWarned = false;
let fsInFlight = new Map();     // file name -> writes of it not finished yet; fsPull leaves those alone
let fsMoved = new Map();        // name last written -> the name it was moved to here since (fileRekey, app/files/dirs.js)
let fsGone = new Set();         // names this tab deleted: one that comes back is explained (fsPull)
let fsKeptOpen = new Set();     // names deleted in another tab and kept here, open: told once until written again
let fsMovedTo = new Map();      // name moved from here -> {to, stamp, sig} of its record then (fileRekey, app/files/dirs.js)

// No other tab can write: the closing page then writes without reading first.
function fsAlone() { return fsChannel !== null && !fsOtherTabs; }

// === WRITE ===
// The writes of fsFlush (app/files/save.js). Each record is read first, in the same
// transaction, so no other tab writes in between. `blind`: the page is closing and no
// other tab is open, so the records are written without the reads, which need the page
// to live on until they answer.
// `moved`: {from, to, stamp, same, disk} for each file moved here since the last write
// (fsFlush, app/files/save.js); the other tabs hear those that went through as they were.
function fsWrite(tx, puts, dels, blind, moved) {
  let files = tx.objectStore('files');
  let names = puts.map(p => p.rec.name).concat(dels.map(d => d.name)), told = names.slice();
  let putAs = new Set(), deleted = new Set();   // written under its own name; deleted
  moved = moved || [];
  names.forEach(n => fsInFlight.set(n, (fsInFlight.get(n) || 0) + 1));
  function done(ok) {
    names.forEach(n => { let k = fsInFlight.get(n) - 1; if (k > 0) fsInFlight.set(n, k); else fsInFlight.delete(n); });
    fsWriteDone(puts, ok);
  }
  tx.oncomplete = function() {
    done(true);
    // A name a file moved from is not deleted: a write of it from another tab is told
    // apart in fsPull (fsMovedTo). A name written here is no longer gone, nor kept open,
    // and its note that it stays open here goes.
    let from = new Set(moved.map(m => m.from));
    deleted.forEach(n => { if (!from.has(n)) fsGone.add(n); });
    putAs.forEach(n => { fsGone.delete(n); fsKeptOpen.delete(n); fsNoticeDrop('kept\n' + n); });
    let went = moved.filter(m => putAs.has(m.to) && deleted.has(m.from));
    if (fsChannel && told.length) try { fsChannel.postMessage({workbench86: 'saved', names: told, moved: went}); } catch (e) {}
  };
  tx.addEventListener('abort', function() { done(false); });
  if (blind) {
    puts.forEach(p => { files.put(p.rec); putAs.add(p.rec.name); });
    dels.forEach(d => { files.delete(d.name); deleted.add(d.name); });
    if (tx.commit) tx.commit();
    return;
  }
  let cur = new Map();
  names.forEach(function(n) { files.get(n).onsuccess = function(e) { cur.set(n, e.target.result); }; });
  // Requests answer in order, so every record above is read when the keys arrive.
  files.getAllKeys().onsuccess = function(e) {
    let keys = new Set(e.target.result), notes = [], changed = false, pullAfter = [];
    let gone = new Set(dels.map(d => d.name));   // deleted by this write: odev.asm renamed ODEV.asm is no twin
    let taken = n => keys.has(n) || fsNameTaken(n);
    syncActiveTab();
    puts.forEach(function(p) {
      let name = p.rec.name, c = cur.get(name), f = p.f;
      // A new file of My files whose name another tab took meanwhile in another case
      // (race.asm and RACE.asm at once; this tab refuses such a name itself): Windows and
      // macOS would see one name, so this one moves aside. A file of the bound folder or
      // of generated is not My files'.
      let twin = !c && !p.known && !f.disk && f.folder === 'local' && f.name === name &&
        [...keys].find(k => k !== name && pathSame(k, name) && !gone.has(k) && !dynamicFiles.some(x => x.name === k && (x.disk || x.folder !== 'local')));
      if (twin) {
        let to = uniqueName(fileLabel(name), n => taken(n) || nameClash('local', n) || [...keys].some(k => pathSame(k, n)));
        fsRename(f, to);
        keys.add(to); told.push(to); changed = true;
        let rec = Object.assign({}, p.rec, {name: to, prev: null});
        files.put(rec); putAs.add(to);
        fsWritten.delete(name);
        fsWritten.set(to, {sig: fsSig(rec), stamp: rec.stamp});
        // A twin this tab has itself came from another tab earlier (an older build's).
        notes.push(dynamicFiles.some(x => x.name === twin) ? twin + ' is in My files already, in another case. ' + name + ' is kept as ' + to + '.'
          : 'Another workbench86 tab made ' + twin + ' at the same moment. Yours is kept as ' + to + '.');
        pullAfter.push(twin);
        return;
      }
      if (!c || (p.known && (c.stamp || null) === (p.known.stamp || null))) { files.put(p.rec); putAs.add(name); return; }
      // Renamed or deleted here since: the delete of this name meets the other tab's record
      // and leaves it, and the file's own next write has its text.
      if (f.name !== name || !dynamicFiles.includes(f)) return;
      changed = true;
      // The text here is safe elsewhere (the same text, or the folder's copy) and was not
      // changed since: the other tab's record is taken.
      let safe = c.content === p.rec.content || (f.disk && f.disk.text === p.rec.content);
      if (safe && f.content === p.rec.content) { fsAdopt(c); return; }
      // Both changed it, or both made a file of that name: this tab's text moves to a new name.
      let root = f.disk ? 'disk' : f.folder;
      let to = uniqueName(fileLabel(name), n => taken(n) || nameClash(root, n) || [...keys].some(k => pathSame(k, n)));   // in any case, and not a folder's name
      fsRename(f, to);
      keys.add(to); told.push(to);
      let rec = Object.assign({}, p.rec, {name: to, prev: null});
      if (f.disk) rec.disk = f.disk;
      files.put(rec);
      fsWritten.set(to, {sig: fsSig(rec), stamp: rec.stamp});
      fsAdopt(c);
      notes.push(p.known
        ? name + ' was also changed in another workbench86 tab. Both are kept: that tab\'s text as ' + name + ', yours as ' + to + '.'
        : 'Another workbench86 tab also made a file named ' + name + '. Yours is kept as ' + to + '.');
    });
    dels.forEach(function(d) {
      let c = cur.get(d.name);
      if (!c) { deleted.add(d.name); return; }
      if ((c.stamp || null) === (d.known.stamp || null)) { files.delete(d.name); deleted.add(d.name); return; }
      // Moved here, and changed meanwhile in a tab that had not heard of it, on top of the
      // record this tab moved: that change goes to the new name, when the file is as it
      // was here (fsPull does the same for a change that comes after this write).
      let m = moved.find(x => x.from === d.name), p = m && puts.find(q => q.rec.name === m.to);
      if (p && c.prev !== undefined && (c.prev || null) === (d.known.stamp || null) && putAs.has(m.to) && !p.f.disk && !c.disk &&
          (c.folder || 'local') === p.f.folder && fsSigText(p.sig) === fsSigText(d.known.sig) &&
          p.f.name === m.to && dynamicFiles.includes(p.f) && p.f.content === p.rec.content) {
        let rec = Object.assign({}, p.rec, {content: c.content});
        files.put(rec);
        files.delete(d.name); deleted.add(d.name);
        fsWritten.set(m.to, {sig: fsSig(rec), stamp: rec.stamp});
        setFileText(p.f, c.content);
        // Not the text the other tabs knew under the old name, but that tab's: a tab that
        // follows the move reads the new record (fsFollow) and does not write over it.
        m.same = false;
        changed = true;
        return;
      }
      // Changed in another tab since: it stays. A file made here under that name meanwhile
      // meets it at its own write.
      if (dynamicFiles.some(f => f.name === d.name)) return;
      fsAdopt(c);
      changed = true;
      notes.push(d.name + ' was changed in another workbench86 tab, so it stays in My files.');
    });
    if (tx.commit) tx.commit();
    if (pullAfter.length) tx.addEventListener('complete', function() { fsPull(pullAfter); });   // the other tab's file, here too
    if (!changed) return;
    notes.forEach(n => fsNotice(n));
    fsRefresh();
  };
}

// A record another tab wrote: into the file of that name here, or as a new file.
function fsAdopt(c) {
  let f = dynamicFiles.find(x => x.name === c.name);
  if (!f) { f = {name: c.name, content: c.content}; dynamicFiles.push(f); }
  f.folder = c.folder || 'local';
  if (c.disk) f.disk = c.disk; else delete f.disk;
  fsOrder.set(f, c.order || 0);
  fsNextOrder = Math.max(fsNextOrder, (c.order || 0) + 1);
  if (typeof bpTextFrom === 'function') bpTextFrom(c.name, c.content);   // its breakpoints came moved (app/main/editor.js)
  setFileText(f, c.content);
  fsWritten.set(c.name, {sig: fsSig(c), stamp: c.stamp});
  fsKeptOpen.delete(c.name);   // there again: a later delete is news again
  fsNoticeDrop('kept\n' + c.name);
}

// A file deleted or moved in another tab and kept here because its tab was open (fsPull):
// when that tab closes with no change made, the file goes here too, and so does its note.
// Before, it stayed in the tree until the page was loaded again, and the note said it was
// open. From renderTabs (app/files/core.js), after any tab closes.
function fsKeptClosed() {
  let gone = false;
  fsKeptOpen.forEach(function(name) {
    if (openTabs.some(t => t.key === name)) return;
    fsKeptOpen.delete(name);
    fsNoticeDrop('kept\n' + name);
    let f = dynamicFiles.find(x => x.name === name), known = fsWritten.get(name);
    if (!f || !known || known.stamp !== null || fsSig(fsRecord(f)) !== known.sig) return;   // changed here: its write brings it back
    dynamicFiles = dynamicFiles.filter(x => x !== f);
    fsWritten.delete(name);
    gone = true;
  });
  if (gone) buildExDropdown();
  // A "moved" line goes on with the files whose tabs are still open (fsFollow below).
  Array.from(fsFollowSaid).forEach(function(e) {
    let left = e[1].filter(p => openTabs.some(t => t.key === p[1]));
    if (left.length < e[1].length) fsFollowSet(e[0], left);
  });
}

// This tab's file under a new name; a file of the bound folder becomes a new one there,
// written with Ctrl+S.
function fsRename(f, to) {
  let old = f.name;
  f.name = to;
  if (f.disk) fdSetDisk(f, {name: to, text: null, mtime: 0, size: 0});
  fileKeyFollow(old, to);   // app/files/dirs.js
}

// New text for a file from elsewhere (another tab, its folder): the open tab follows, and
// in the editor the cursor stays where it can. True when the editor changed. A tab of
// an example of that name is the file's from now on (openFileInTab, app/files/core.js).
function setFileText(f, text) {
  f.content = text;
  let tab = openTabs.find(t => t.key === f.name);
  if (tab) { tab.content = text; delete tab.ex; }
  if (f.name !== activeTabKey || ed.value === text) return false;
  let a = ed.selectionStart, b = ed.selectionEnd, top = ed.scrollTop;
  ed.value = text;
  ed.setSelectionRange(Math.min(a, text.length), Math.min(b, text.length));
  ed.scrollTop = top;
  resetEditorHistory(); updLn(); updateHighlight();
  return true;
}

function fsRefresh() {
  // An open name box would be lost with the rows; the next rebuild shows the changes. A
  // Rename box whose file or folder another tab moved or deleted closes, and says so.
  let box = document.querySelector('#fbTree .fb-inline-input'), gone = box && box.wbGone && box.wbGone();
  if (gone) { box.wbCancel(); fbRefocusKey = gone.focus; if (gone.open) fbOpenAlso = gone.open; sLog(gone.msg, 1); }
  if (!box || gone) buildExDropdown();
  renderTabs();
  if (activeTabKey && typeof updateBreadcrumb === 'function') { updateBreadcrumb(activeTabKey); updateStatusBarFileType(); }
}

// === TAKE WHAT ANOTHER TAB WROTE ===
// Only files this tab has not changed since it last wrote or read them. A file changed
// here too is sorted out by this tab's next write (fsWrite above). `moved`: the moves
// that came with the names (fsFollow), for a file this tab could not follow.
function fsPull(names, moved) {
  let tx;
  try { tx = fsDb.transaction('files'); } catch (e) { return; }
  let st = tx.objectStore('files'), got = new Map();
  names.forEach(function(n) { st.get(n).onsuccess = function(e) { got.set(n, e.target.result); }; });
  tx.oncomplete = function() {
    if (!fsKept) return;
    syncActiveTab();
    let changed = false;
    got.forEach(function(c, name) {
      if (fsInFlight.has(name)) return;   // its write reads the record again (fsWrite)
      let known = fsWritten.get(name), f = dynamicFiles.find(x => x.name === name);
      if (c && known && (c.stamp || null) === (known.stamp || null)) return;   // this tab has it
      if (f ? !known || fsSig(fsRecord(f)) !== known.sig : known) return;      // changed here
      if (c) {
        let m = !f && fsMovedTo.get(name), g = m && dynamicFiles.find(x => x.name === m.to);
        // Moved here, and changed in a tab that had not heard of it, on top of the record
        // moved: the change goes to the new name, when that file is as it was then. This
        // tab's next write takes the old name away, as the move did.
        if (g && c.prev !== undefined && (c.prev || null) === m.stamp && !g.disk && !c.disk &&
            (c.folder || 'local') === g.folder && fsSig(fsRecord(g)) === m.sig) {
          setFileText(g, c.content);
          fsWritten.set(name, {sig: fsSig(c), stamp: c.stamp});
          fsMoved.set(name, g.name);
          m.stamp = c.stamp; m.sig = fsSig(fsRecord(g));
          scheduleAutosave();
          changed = true; return;
        }
        // Deleted here, and back from a tab that had it open and changed it: say so, or
        // the folder that comes back with it is a riddle. A name moved from here, written
        // again by a tab of an older build or on another text, is kept next to the file it
        // moved to. A new file of that name is no news.
        // "Both" only while the file it moved to is there: one deleted since is not kept.
        if (!f && fsGone.has(name)) fsNotice(name + ' is back: it was open in another workbench86 tab, which changed it after it was deleted here.');
        else if (m && c.prev !== null) fsNotice('Another workbench86 tab wrote ' + name + ', which moved to ' + m.to + ' here' +
          (dynamicFiles.some(x => x.name === m.to) ? '. Both are kept.' : ' and was deleted since. ' + name + ' is back.'));
        fsGone.delete(name);
        // Deleted there while open here (kept, not changed since), and now made
        // again there: a new file, with none of the old one's Assemble rows,
        // red numbers and banner. Only those: the rest stays with the tab, as
        // it was.
        if (f && fsKeptOpen.has(name) && known && known.stamp === null) {
          if (typeof liveAsmTab !== 'undefined' && liveAsmTab === name) liveAsmTab = null;   // app/editor/analysis.js
          if (typeof probForget286 === 'function') probForget286(name);   // app/panels/bottom.js
          if (name === activeTabKey) { updLn(); updateHighlight(); }
        }
        fsAdopt(c); changed = true; return;
      }
      if (!f) return;
      // Deleted there, or moved there and not followed here. An open tab keeps it, and a
      // change here writes it back.
      if (openTabs.some(t => t.key === name)) {
        let went = Array.isArray(moved) && moved.find(x => x && x.from === name && typeof x.to === 'string');
        fsWritten.set(name, {sig: known.sig, stamp: null});
        if (!fsKeptOpen.has(name)) fsNotice(went ? name + ' moved in another workbench86 tab, to ' + went.to + '. It stays open here under its old name; a change to it brings that name back.'
          : name + ' was deleted in another workbench86 tab. It stays open here; a change to it brings it back.', 'kept\n' + name);
        fsKeptOpen.add(name);
        return;
      }
      dynamicFiles = dynamicFiles.filter(x => x !== f);
      // Its breakpoints go here only: that tab stored what it meant (app/main/editor.js, bpDrop).
      if (typeof bpFollow === 'function') bpFollow(() => fileKeyForget(name)); else fileKeyForget(name);   // app/files/dirs.js
      fsWritten.delete(name);
      changed = true;
    });
    if (changed && !dirsFoldCase()) fsRefresh();   // Lab8 from there and lab8 from here are one folder
  };
}

// Files another tab moved (renamed, or moved with their folder), in My files, generated
// or a bound folder: a file here that was there before follows, under its new name, with
// its tab, edits, cursor and undo, so the old name does not come back with the next
// change. A file of the bound folder takes its new path there (`m.disk`): the other tab
// moved it on the disk. Its text is settled by fsPull and fsWrite as for any file:
// unchanged on both sides, it is the same; changed only there, it takes that text;
// changed only here, this text is written under the new name; changed on both, both are
// kept. `m.same`: the move did not change the text there.
function fsFollow(moved) {
  let followed = [], any = false;
  moved.forEach(function(m) {
    if (!m || typeof m.from !== 'string' || typeof m.to !== 'string') return;
    let f = dynamicFiles.find(x => x.name === m.from), known = fsWritten.get(m.from);
    if (!f || !known || fsInFlight.has(m.from) || dynamicFiles.some(x => x.name === m.to)) return;   // as before: fsPull and fsWrite
    if (f.disk && typeof m.disk !== 'string') return;   // from a build that does not say where it went on the disk
    let mine = fsSig(fsRecord(f)) === known.sig;   // not changed here since
    // Its breakpoints: the other tab stored them under the new name (app/main/editor.js).
    if (!(typeof bpFollow === 'function' ? bpFollow(() => fileRekey(f, m.to)) : fileRekey(f, m.to))) return;
    let went = fsMovedTo.get(m.from);
    if (went) went.heard = Date.now();   // a move followed from another tab (dirWentTo, app/files/dirs.js)
    fbWent.push([m.from, m.to, false]);   // its row keeps the focus (app/files/tree.js)
    if (f.disk) { fdSetDisk(f, {name: m.disk}); pathAncestors(m.disk).forEach(d => fdDirs.add(d)); }   // app/files/folder.js
    any = true;
    fsMoved.delete(m.from);   // this tab only follows: nothing to tell the others
    fsWritten.delete(m.from);
    fsWritten.set(m.to, {sig: mine ? fsSig(fsRecord(f)) : null, stamp: m.same ? m.stamp : null});
    if (openTabs.some(t => t.key === m.to)) followed.push(m);
  });
  if (!any) return;
  // One line for each file, the latest: a file moved five times is one note, not five,
  // and two files moved one after the other are two. Files moved at once (with their
  // folder) are one line, and a line of one of them before goes.
  let pairs = followed.map(m => [m.from, m.to]), key = 'follow\n' + pairs.map(p => p[1]).join('\n');
  if (pairs.length > 1) pairs.forEach(p => fsFollowSet('follow\n' + p[1], []));
  if (pairs.length) { fsFollowSaid.set(key, pairs); fsNotice(fsFollowSay(pairs), key); }
  if (!dirsFoldCase()) filesSettled();   // a folder renamed there is let go (dirsAhead, app/files/dirs.js)
}
// The "moved" lines of the notice: line key -> the moves it tells of, [from, to] each.
// A line goes on with the files whose tabs are open under the names it gives (fsKeptClosed
// above, after any change of the tabs): one whose tab closes or that moves again leaves a
// line of several; a line of its own goes on under its new name, and the next move told
// replaces it. A line left with no file goes.
let fsFollowSaid = new Map();
function fsFollowSay(pairs) {
  if (pairs.length === 1) return pathSay(pairs[0][0]) + ' moved in another workbench86 tab, to ' + pathSay(pairs[0][1]) + '. Its tab follows.';
  return zipCount(pairs.length, 'open file') + ' moved in another workbench86 tab: ' +
    zipList(pairs.map(p => pathSay(p[0]) + ' to ' + pathSay(p[1])), x => x) + '. Their tabs follow.';
}
function fsFollowSet(key, pairs) {
  let had = fsFollowSaid.get(key), line = fsNoticeLine(key);
  if (!had) return;
  fsFollowSaid.delete(key);
  if (!pairs.length) { fsNoticeDrop(key); return; }
  let to = 'follow\n' + pairs.map(p => p[1]).join('\n');
  fsFollowSaid.set(to, pairs);
  if (line) { line.dataset.key = to; line.textContent = fsFollowSay(pairs); }
}
// A file under a new key (fileKeyFollow, app/files/dirs.js): its line of its own goes on
// under the new key.
function fsFollowMoved(old, key) {
  fsNoticeRekey('follow\n' + old, 'follow\n' + key);
  let one = fsFollowSaid.get('follow\n' + old);
  if (one) { fsFollowSaid.delete('follow\n' + old); fsFollowSaid.set('follow\n' + key, [[one[0][0], key]]); }
}

// === OTHER TABS ===
// A new tab says hello, the open ones answer, and each shows the notice once.
function fsWatchOtherTabs() {
  try { fsChannel = new BroadcastChannel(FS_DB); } catch (e) { return; }
  fsChannel.onmessage = function(e) {
    let m = e.data && e.data.workbench86;
    if (m === 'saved' && fsKept && Array.isArray(e.data.names)) {
      fsOtherTabs = true;
      if (Array.isArray(e.data.moved) && e.data.moved.length) fsFollow(e.data.moved);
      fsPull(e.data.names, e.data.moved);
    }
    if (m === 'dirs' && fsKept) { fsOtherTabs = true; dirsReload(e.data.moved); }   // the folders of My files (app/files/dirs.js)
    if (m === 'hello') fsChannel.postMessage({workbench86: 'here'});
    if (m !== 'hello' && m !== 'here') return;
    fsOtherTabs = true;
    if (!fsKept || fsOtherTabWarned) return;
    fsOtherTabWarned = true;
    fsNotice('workbench86 is open in another tab too; both keep the same files.', null,
      'workbench86 is open in another tab too. Both tabs keep the same files: a change in one shows in the other, and when both change a file at once, both texts are kept.');
  };
  fsChannel.postMessage({workbench86: 'hello'});
}
