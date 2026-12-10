// ============================================================
// workbench86 Files Drag: moving files and folders of My files with
// the mouse
// ============================================================
// A file or a folder of yours, dragged onto a folder's row, onto a file (its
// folder) or onto the group's own row (its top), moves there: the same move as
// a path typed in Rename. Only inside its group. A folder of the bound folder is
// moved in Explorer or Finder; its files can be dragged. Rows can be dragged
// only while their group has a folder (buildExDropdown, app/files/tree.js), so
// My files with no folder works as before. The drag carries a type of its own:
// files dragged in from this computer are left to the browser, as before.
const FB_DRAG = 'application/x-workbench86-path';
const FB_DROP_OPEN_MS = 600;               // a closed folder held under a drag opens
let fbDrag = null;                         // what is dragged: {root, key, path} or {root, dir}
let fbDropBox = null, fbDropWait = null, fbDropTimer = 0;

// What a row drags: a file of yours or a folder of yours; null otherwise.
function fbDragOf(row) {
  if (row.classList.contains('fb-file')) {
    let key = row.getAttribute('data-key'), f = dynamicFiles.find(x => x.name === key);
    return f ? {root: f.disk ? 'disk' : f.folder, key, path: dynPath(f)} : null;
  }
  let box = row.parentElement;
  return box && box.classList.contains('fb-dir') ? {root: box.getAttribute('data-root'), dir: box.getAttribute('data-dir')} : null;
}
// Where a drop on el goes: {root, dir, box}, box the .fb-folder that takes it;
// null on an example, outside the tree, or on a group that is not yours.
function fbDropAt(el) {
  let row = el && el.closest && el.closest('#fbTree .fb-file, #fbTree .fb-folder-hd');
  if (!row) return null;
  let box = row.classList.contains('fb-file') ? row.parentElement.closest('.fb-folder') : row.parentElement;
  if (!box) return null;
  if (box.classList.contains('fb-dir')) return {root: box.getAttribute('data-root'), dir: box.getAttribute('data-dir'), box};
  let g = box.getAttribute('data-folder');
  let root = g === 'My files' ? mineRoot() : g === FD_BROWSER ? 'local' : g === 'generated' ? 'generated' : null;
  return root ? {root, dir: '', box} : null;
}
// Why src cannot go to at: '' when it can.
function fbDropWhy(src, at) {
  if (!at) return 'not a folder of yours';
  if (at.root !== src.root) return 'another group';
  if (src.dir !== undefined) {
    if (pathUnder(at.dir, src.dir)) return 'into itself';
    if (fileDir(src.dir) === at.dir) return 'already there';
  } else if (fileDir(src.path) === at.dir) return 'already there';
  return '';
}
// The move a drop makes; false, with the reason in the status bar, when it cannot.
function fbDropMove(src, at) {
  if (src.dir !== undefined) return dirRename(src.root, src.dir, pathJoin(at.dir, fileBase(src.dir)));
  let c = pathClean(pathJoin(at.dir, fileBase(src.path)));
  if (c.error) { sLog(c.error, 1); return false; }
  fbOpenAlso = pathAncestors(c.path).map(d => fbFolderPath(src.root, d));
  return fileMove(src.key, c.path);
}
// The folder a drop would go to is marked; a closed one it is held over opens.
function fbDropShow(at, over) {
  let box = at ? at.box : null;
  if (box !== fbDropBox) {
    if (fbDropBox) fbDropBox.classList.remove('fb-drop');
    if (box) box.classList.add('fb-drop');
    fbDropBox = box;
  }
  let hd = at && fbDrag && at.root === fbDrag.root ? over.closest('.fb-folder-hd') : null;
  if (hd && !hd.nextElementSibling.classList.contains('collapsed')) hd = null;
  if (hd === fbDropWait) return;
  clearTimeout(fbDropTimer);
  fbDropWait = hd;
  if (hd) fbDropTimer = setTimeout(function() {
    if (hd.isConnected && hd.nextElementSibling.classList.contains('collapsed')) hd.click();
    fbDropWait = null;
  }, FB_DROP_OPEN_MS);
}
function fbDragEnd() {
  clearTimeout(fbDropTimer);
  fbDropWait = null;
  if (fbDropBox) fbDropBox.classList.remove('fb-drop');
  fbDropBox = null;
  document.querySelectorAll('#fbTree .fb-dragging').forEach(r => r.classList.remove('fb-dragging'));
  fbDrag = null;
}
document.addEventListener('dragstart', function(e) {
  let row = e.target.closest && !e.target.closest('.fb-inline-input') && e.target.closest('#fbTree [draggable="true"]');
  if (!row) return;   // text dragged out of a name box is the browser's own
  fbDragEnd();
  hideCtxMenu();
  // Not while a name box is open: its text is being typed.
  let src = document.querySelector('#fbTree .fb-inline-input') ? null : fbDragOf(row);
  if (!src) { e.preventDefault(); return; }
  fbDrag = src;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData(FB_DRAG, src.root + ':' + (src.dir !== undefined ? src.dir + '/' : src.key));
  row.classList.add('fb-dragging');
});
document.addEventListener('dragover', function(e) {
  if (!fbDrag || !e.dataTransfer.types.includes(FB_DRAG)) return;   // not ours: as before
  let at = fbDropAt(e.target);
  let ok = !!at && !fbDropWhy(fbDrag, at);
  fbDropShow(ok ? at : null, e.target);
  if (ok) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
});
document.addEventListener('drop', function(e) {
  if (!fbDrag || !e.dataTransfer.types.includes(FB_DRAG)) return;
  e.preventDefault();
  let src = fbDrag, at = fbDropAt(e.target);
  fbDragEnd();
  if (!at || fbDropWhy(src, at)) return;
  // what was dragged may have gone meanwhile (another tab)
  if (src.dir !== undefined ? !dirFind(src.root, src.dir) : !dynamicFiles.some(f => f.name === src.key)) return;
  fbDropMove(src, at);
});
document.addEventListener('dragend', fbDragEnd);
