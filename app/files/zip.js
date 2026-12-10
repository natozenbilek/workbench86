// ============================================================
// workbench86 Files Zip: Download all as zip, Load from zip
// ============================================================

// The zip that is downloaded stores its files as they are (no compression): lab files
// are small, and storing needs no compressor in the page. Loading reads stored and
// deflated files. Deflated ones need DecompressionStream('deflate-raw') (Chrome and
// Edge 103, Firefox 113, Safari 16.4); an older browser loads only the stored ones.
const ZIP_NAME = 'workbench86-files.zip';
// The comment of a zip a folder's own Download as zip saves: its first folder is that
// folder, even one named My files, In this browser or generated (zipKind).
const ZIP_DIR_NOTE = 'workbench86: one folder of My files';
const ZIP_MAX_SIZE = 64 * 1024 * 1024;   // a larger zip is not read at all
// A zip could make the page check the same bytes thousands of times (entries
// that all point at one damaged file): no local header is read twice, at most
// ZIP_MAX_READS entries and ZIP_MAX_BYTES bytes (packed or unpacked, whichever is
// more) are checked, and the page gets its turn while they are.
const ZIP_MAX_READS = 1000;
const ZIP_MAX_BYTES = FD_MAX_FILES * FD_MAX_SIZE;
// Code page 857 (Turkish DOS) from 0x80. Windows Explorer writes file names in the DOS
// code page of its language unless the zip marks them as UTF-8.
const ZIP_CP857 = 'ÇüéâäàåçêëèïîıÄÅÉæÆôöòûùİÖÜø£ØŞşáíóúñÑĞğ¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ºªÊËÈ_ÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµ_×ÚÛÙìÿ¯´\u00AD±_¾¶§÷¸°¨·¹³²■\u00A0';
let zipCrcTable = null;

FB_ICONS.zip = '<path d="M1.5 2.5h13v3h-13z" fill="currentColor" fill-opacity=".3" stroke="currentColor"/><path d="M2.5 5.5v8h11v-8M6 8.5h4" fill="none" stroke="currentColor"/>';

// === CRC-32, DOS TIME, NAMES ===
function zipCrc32(b) {
  if (!zipCrcTable) {
    zipCrcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      zipCrcTable[n] = c;
    }
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = zipCrcTable[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// Local time in two-second steps. The format starts in 1980.
function zipDosTime(d) {
  let y = d.getFullYear();
  if (y < 1980) return {time: 0, date: (1 << 5) | 1};
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  };
}

// A name every file manager takes, and the one Load from a zip gives it back under
// (pathFix, app/files/paths.js): no \ / : * ? " < > | or control characters, no device
// name of Windows (aux.asm is aux_.asm), no dot or space at the ends, and none of the
// marks nameClean takes out. An older build's names can need it.
function zipSafe(name) {
  return pathFix(name) || nameClean(name).replace(/[\\/:*?"<>|\x00-\x1F]+/g, '_').replace(/^\.+$/, '_');
}

function zipCount(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

// The first three, each name cut as a message shows it (pathSay, app/files/paths.js),
// and how many more. A pair ("old as new") comes cut already: say is then x => x.
function zipList(names, say = pathSay) {
  return names.slice(0, 3).map(say).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : '');
}

// === DOWNLOAD ALL AS ZIP ===
// Every file of yours under its Explorer folder: My files (a bound folder's files under
// that folder's name, the others under In this browser), generated, and edits to an
// example that has no copy in My files (only while files are not kept, see copyOnEdit).
// A file in a folder of My files keeps its folders (app/files/paths.js), and an empty
// folder is a folder entry of its own: the zip unpacks as the Explorer shows them.
function zipUserFiles() {
  syncActiveTab();
  let z = zipPaths();
  dynamicFiles.forEach(f => z.file(folderLabel(f), dynPath(f), f.content));
  openTabs.forEach(function(t) {
    if (!t.virtual && !isUserFile(t.key) && t.content !== fsSource(t.key)) z.file('edited examples', fileLabel(t.key), t.content, true);
  });
  ['local', 'disk'].forEach(function(root) {
    let label = root === 'local' ? (folderBound() ? FD_BROWSER : 'My files') : fdDir ? fdDir.name : '';
    if (label) zipEmptyDirs(root, '').forEach(d => z.dir(label, d));
  });
  return z.done();
}

// The paths in a zip: each part made safe, and a name that is taken there (by a file,
// or by a folder, in any case (pathFold): they unpack as one on Windows and macOS) gets -2, -3 ...
// A file is named as a download names it (pathSaveName, app/files/paths.js). Every name
// that stays as it is is kept first, by the first file that has it in any case, and the
// -2 of another name skips them all: an older dotless Lab.3/Odev1 next to Lab.3/Odev1.asm
// is Lab.3/Odev1-2.asm, so a zip loaded back gives each its own text, and a-2.asm next to
// the twins a.asm and A.asm keeps its name (A.asm is A-3.asm); it was a-2-2.asm.
// An old name with a / at its end is one name; `flat`: the whole name is one (an
// example's). `of`: given back with the entry. done() gives the entries.
function zipPaths() {
  let list = [];
  return {
    file(top, path, text, flat, of) { list.push({top, dir: flat ? '' : fileDir(path), name: flat ? path : fileBase(path), text, of}); },
    dir(top, dir) { list.push({top, dir, isDir: true}); },
    done() {
      let at = (top, dir) => [zipSafe(top)].concat(dir ? dir.split('/').map(zipSafe) : []).join('/');
      let folders = new Set(), used = new Set(), out = [], names = new Map();
      list.forEach(function(e) {   // the folders first: a file cannot take a folder's name
        let parts = at(e.top, e.dir).split('/');
        for (let i = 1; i <= parts.length; i++) folders.add(pathFold(parts.slice(0, i).join('/')));
      });
      list.forEach(function(e) {   // the names that stay as they are, kept first
        if (e.isDir) return;
        let d = at(e.top, e.dir), k = pathFold(d + '/' + e.name);
        if (pathSaveName(e.name) !== e.name || folders.has(k) || used.has(k)) return;
        used.add(k);
        names.set(e, d + '/' + e.name);
      });
      [true, false].forEach(function(asIs) {   // then their twins, then the names that change
        list.forEach(function(e) {
          if (e.isDir || names.has(e)) return;
          let d = at(e.top, e.dir), own = pathSaveName(e.name);
          if ((own === e.name) !== asIs) return;
          let base = uniqueName(own, n => used.has(pathFold(d + '/' + n)) || folders.has(pathFold(d + '/' + n)));
          used.add(pathFold(d + '/' + base));
          names.set(e, d + '/' + base);
        });
      });
      list.forEach(function(e) {
        let d = at(e.top, e.dir);
        if (e.isDir) {
          if (!used.has(pathFold(d) + '/')) { used.add(pathFold(d) + '/'); out.push({path: d + '/', dir: true}); }
          return;
        }
        out.push({path: names.get(e), text: windowsLineEnds(e.text), of: e.of});
      });
      return out;
    }
  };
}
// The folders of root under dir with nothing in them: no file, no folder.
function zipEmptyDirs(root, dir) {
  let files = rootFiles(root).map(f => fileDir(dynPath(f))), all = dirsAll(root);
  return all.filter(d => (!dir || (d !== dir && pathUnder(d, dir))) && !files.some(p => pathUnder(p, d)) && !all.some(e => e !== d && pathUnder(e, d)))
    .sort(pathOrder);
}

// One folder of My files (its menu, and before it is deleted, app/files/dirs.js): its
// files under its own name, with the folders in it.
function zipDirName(dir) { return zipSafe(fileBase(dir)) + '.zip'; }
function zipDirOf(root, dir) {
  syncActiveTab();
  let z = zipPaths(), top = fileBase(dir), n = dir.split('/').length;
  let rel = p => p.split('/').filter(Boolean).slice(n).join('/');
  rootFiles(root).forEach(function(f) {
    let p = dynPath(f);
    if (pathUnder(fileDir(p), dir)) z.file(top, rel(p), f.content);
  });
  zipEmptyDirs(root, dir).forEach(d => z.dir(top, rel(d)));
  return z.done();
}
// The name of the zip, or '' when the folder has no file.
function zipDownloadDir(root, dir) {
  let files = zipDirOf(root, dir), name = zipDirName(dir), n = files.filter(f => !f.dir).length;
  if (!n) { sLog('Nothing to download: the folder ' + dir + ' has no file.', 1); return ''; }
  saveBlob(new Blob([zipBuild(files, null, ZIP_DIR_NOTE)], {type: 'application/zip'}), name);
  sLog('Downloaded ' + name + ' with ' + zipCount(n, 'file') + ' (see your browser downloads).', 0);
  return name;
}

// Stored entries with UTF-8 text. Bit 11 marks a name that is not plain ASCII as UTF-8.
// {path, dir: true} is a folder: its path ends in /, it has no bytes, and its DOS
// attributes say directory (0x10). `comment`, plain ASCII: the zip's comment.
function zipBuild(files, when, comment) {
  let enc = new TextEncoder(), t = zipDosTime(when || new Date()), note = enc.encode(comment || ''), size = 22 + note.length;
  let items = files.map(function(f) {
    let name = enc.encode(f.path), data = enc.encode(f.dir ? '' : f.text);
    size += 30 + 46 + 2 * name.length + data.length;
    return {name, data, crc: zipCrc32(data), flags: /[^\x00-\x7F]/.test(f.path) ? 0x0800 : 0, attr: f.dir ? 0x10 : 0};
  });
  let out = new Uint8Array(size), v = new DataView(out.buffer), p = 0;
  function u16(x) { v.setUint16(p, x, true); p += 2; }
  function u32(x) { v.setUint32(p, x, true); p += 4; }
  function bytes(b) { out.set(b, p); p += b.length; }
  // From "version needed" to "extra field length": the same in both headers.
  function common(it) {
    u16(20); u16(it.flags); u16(0); u16(t.time); u16(t.date);
    u32(it.crc); u32(it.data.length); u32(it.data.length); u16(it.name.length); u16(0);
  }
  items.forEach(function(it) {
    it.offset = p;
    u32(0x04034B50); common(it); bytes(it.name); bytes(it.data);
  });
  let cd = p;
  items.forEach(function(it) {
    u32(0x02014B50); u16(20); common(it);
    u16(0); u16(0); u16(0); u32(it.attr); u32(it.offset);   // comment, disk, attributes, offset
    bytes(it.name);
  });
  let cdSize = p - cd;
  u32(0x06054B50); u16(0); u16(0); u16(items.length); u16(items.length); u32(cdSize); u32(cd); u16(note.length); bytes(note);
  return out;
}

function downloadAllZip() {
  let files = zipUserFiles();
  if (!files.some(f => !f.dir)) { sLog('Nothing to download yet: My files is empty.', 1); return; }
  saveBlob(new Blob([zipBuild(files)], {type: 'application/zip'}), ZIP_NAME);
  // As after Download: the dot shows changes since. For a file of a bound folder it
  // means "not saved in the folder", which a zip does not change.
  openTabs.forEach(function(t) { if (!isFolderFile(t.key)) t.dirty = false; });
  renderTabs();
  sLog('Downloaded ' + ZIP_NAME + ' with ' + zipCount(files.filter(f => !f.dir).length, 'file') + ' (see your browser downloads).', 0);
}

// === LOAD FROM ZIP ===
function loadZipFile(input) {
  let file = input.files[0];
  input.value = '';
  if (file) zipImport(file);
}

async function zipImport(file) {
  let name = nameClean(file.name);
  if (file.size > ZIP_MAX_SIZE) { sLog(name + ' is too large to load here (over 64 MB).', 1); return; }
  let r;
  try { r = await zipRead(new Uint8Array(await file.arrayBuffer())); }
  catch (e) { sLog(name + ' cannot be read: it is not a zip file, or it is damaged.', 1); return; }
  zipAdd(r, name);
}

// Where an entry of a zip goes in My files: {path}, {dir} for a folder entry, {hidden}
// for what macOS and Windows add by themselves (__MACOSX/, .DS_Store, ._name) and
// folders whose name starts with a dot, {outside} for a path from the root or with ..,
// which is not taken. The group a backup of workbench86 puts first (My files/, In this
// browser/) is not a folder of yours, except in a folder's own zip (kind 'folder',
// zipKind). In a backup (kind 'backup'), a translation (generated/) goes to the top
// under its name, where builds before folders put it. A name Windows refuses, of the
// file or of a folder it is in, gets one My files takes (pathFix: lab3/aux/con.asm is
// lab3/aux_/con_.asm), and a path still too deep or too long goes to the top under
// its name: {path, was} says where it was. {dirLeft} is a folder entry My files
// cannot take, {badName} a file whose name cannot be made one.
function zipEntryPath(name, kind) {
  let s = nameClean(name).replace(/\\/g, '/'), isDir = s.endsWith('/');
  if (s.startsWith('/') || /^[A-Za-z]:/.test(s)) return {outside: true};
  let parts = s.split('/').filter(x => x && x !== '.');
  if (parts.includes('..')) return {outside: true};
  if (parts.some(x => x[0] === '.' || x === '__MACOSX')) return {hidden: true};
  if (kind !== 'folder' && parts.length && (parts[0] === 'My files' || parts[0] === FD_BROWSER) && (parts.length > 1 || isDir)) parts.shift();
  else if (kind === 'backup' && parts[0] === 'generated' && (parts.length > 1 || isDir)) { if (isDir) return {hidden: true}; parts = parts.slice(-1); }
  if (!parts.length) return {hidden: true};
  let whole = parts.join('/'), c = pathClean(whole, isDir);
  let fix = x => pathClean(x, true).error ? pathFix(x) : x.trim();
  if (isDir) {
    if (!c.error) return {dir: c.path};
    let d = parts.map(fix);
    return d.every(Boolean) && !pathClean(d.join('/'), true).error ? {dir: pathClean(d.join('/'), true).path} : {dirLeft: whole};
  }
  if (!c.error) return {path: c.path};
  let base = parts.pop(), b = pathClean(base);
  b = b.error ? pathFix(base) : b.path;
  if (!b) return {badName: base};
  let dirs = parts.map(fix);
  let d = parts.length && dirs.every(Boolean) ? pathClean(dirs.concat([b]).join('/')) : {};
  return {path: d.path || b, was: whole};
}
// 'folder' for a zip a folder's own Download as zip saved, 'backup' for one Download
// all as zip saved (its first folders are the Explorer's groups), '' for any other.
function zipKind(list) {
  if (list.comment === ZIP_DIR_NOTE) return 'folder';
  let tops = new Set();
  list.forEach(function(x) {
    let t = nameClean(x.name).replace(/\\/g, '/').split('/').filter(p => p && p !== '.')[0];
    if (t && t[0] !== '.' && t !== '__MACOSX') tops.add(t);
  });
  let groups = Array.from(tops).every(t => t === 'generated' || t === 'edited examples');
  return tops.has('My files') || tops.has(FD_BROWSER) || (tops.size && groups) ? 'backup' : '';
}

// The text files the editor opens, with their folders, and what was left out: other
// files (skipped), damaged, encrypted or too large ones (unreadable), deflated ones this
// browser cannot unpack, ones whose path leaves the zip (outside). Folder entries go in
// dirs: a folder with nothing in it is kept too.
async function zipRead(b) {
  let r = {files: [], dirs: [], skipped: [], unreadable: [], outside: [], badName: [], dirsLeft: [], dirsMore: 0, packed: 0, more: false, stopped: false};
  let inflate = zipCanInflate();
  let read = new Set(), bytes = 0, turn = performance.now();
  let list = zipEntries(b), kind = zipKind(list);
  for (let x of list) {
    let at = zipEntryPath(x.name, kind), path = x.name.replace(/\\/g, '/'), base = nameClean(path.slice(path.lastIndexOf('/') + 1));
    if (at.hidden) continue;
    if (at.dirLeft !== undefined) { r.dirsLeft.push(at.dirLeft); continue; }
    if (at.dir !== undefined) { if (r.dirs.length < DIRS_MAX) r.dirs.push(at.dir); else r.dirsMore++; continue; }
    if (at.outside) { r.outside.push(base || path); continue; }
    if (!FD_TYPES.test(base)) { r.skipped.push(base); continue; }
    if (at.badName !== undefined) { r.badName.push(at.badName); continue; }
    if ((x.flags & 1) || (x.method !== 0 && x.method !== 8) || x.size > FD_MAX_SIZE) { r.unreadable.push(base); continue; }
    if (x.method === 8 && !inflate) { r.packed++; continue; }
    if (r.files.length >= FD_MAX_FILES) { r.more = true; continue; }
    if (x.offset + 30 + x.csize > b.length) { r.unreadable.push(base); continue; }   // its bytes cannot all be in the file
    if (read.has(x.offset)) { r.unreadable.push(base); continue; }   // a second entry for the same local header
    // A compressed entry costs its compressed size to unpack, whatever size it claims.
    let cost = Math.max(x.size, x.csize);
    if (read.size >= ZIP_MAX_READS || bytes + cost > ZIP_MAX_BYTES) { r.stopped = true; break; }
    read.add(x.offset); bytes += cost;
    if (performance.now() - turn > 50) { await new Promise(res => setTimeout(res)); turn = performance.now(); }
    let data = await zipData(b, x);
    if (!data) r.unreadable.push(base);
    else if (data.includes(0)) r.skipped.push(base);   // a binary file with a text file's name
    else r.files.push({name: at.path, text: fdDecode(data).text, was: at.was});
  }
  return r;
}

function zipCanInflate() {
  try { new DecompressionStream('deflate-raw'); return true; } catch (e) { return false; }
}

// The central directory at the end of the file (zip64 included) lists every entry;
// the list's `comment` is the zip's comment.
function zipEntries(b) {
  let v = new DataView(b.buffer, b.byteOffset, b.byteLength), u64 = p => v.getUint32(p, true) + v.getUint32(p + 4, true) * 0x100000000;
  let e = b.length - 22, stop = Math.max(0, e - 0xFFFF);   // the zip comment is at most 64 KB
  while (e >= stop && v.getUint32(e, true) !== 0x06054B50) e--;
  if (e < stop) throw new Error('no end of central directory');
  let count = v.getUint16(e + 10, true), at = v.getUint32(e + 16, true), cl0 = v.getUint16(e + 20, true);
  let comment = zipName(b.subarray(e + 22, Math.min(b.length, e + 22 + cl0)));
  if ((count === 0xFFFF || at === 0xFFFFFFFF) && e >= 20 && v.getUint32(e - 20, true) === 0x07064B50) {
    let z = u64(e - 12);
    if (v.getUint32(z, true) !== 0x06064B50) throw new Error('damaged zip64 record');
    count = u64(z + 32); at = u64(z + 48);
  }
  let list = [];
  for (let i = 0; i < count; i++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014B50) throw new Error('damaged central directory');
    let nl = v.getUint16(at + 28, true), xl = v.getUint16(at + 30, true), cl = v.getUint16(at + 32, true);
    let x = {flags: v.getUint16(at + 8, true), method: v.getUint16(at + 10, true), crc: v.getUint32(at + 16, true),
      csize: v.getUint32(at + 20, true), size: v.getUint32(at + 24, true), offset: v.getUint32(at + 42, true),
      name: zipName(b.subarray(at + 46, at + 46 + nl))};
    // Zip64 extra field: the 64-bit values, in this order, of the fields set to 0xFFFFFFFF.
    for (let p = at + 46 + nl, end = p + xl; p + 4 <= end; p += 4 + v.getUint16(p + 2, true)) {
      if (v.getUint16(p, true) !== 1) continue;
      let q = p + 4;
      ['size', 'csize', 'offset'].forEach(function(k) { if (x[k] === 0xFFFFFFFF && q + 8 <= end) { x[k] = u64(q); q += 8; } });
    }
    list.push(x);
    at += 46 + nl + xl + cl;
  }
  list.comment = comment;
  return list;
}

// UTF-8 when the bytes are UTF-8, otherwise code page 857. macOS writes names decomposed.
function zipName(raw) {
  let s;
  try { s = new TextDecoder('utf-8', {fatal: true}).decode(raw); }
  catch (e) { s = Array.from(raw, c => c < 0x80 ? String.fromCharCode(c) : ZIP_CP857[c - 0x80]).join(''); }
  return s.normalize('NFC');
}

// The bytes of an entry, or null when they do not match its size and CRC-32.
async function zipData(b, x) {
  let v = new DataView(b.buffer, b.byteOffset, b.byteLength), p = x.offset;
  if (p + 30 > b.length || v.getUint32(p, true) !== 0x04034B50) return null;
  p += 30 + v.getUint16(p + 26, true) + v.getUint16(p + 28, true);   // its own name and extra field
  if (p + x.csize > b.length) return null;
  let raw = b.subarray(p, p + x.csize);
  let data = x.method === 0 ? raw : await zipInflate(raw, x.size);   // more than its size would not match anyway
  return data && data.length === x.size && zipCrc32(data) === x.crc ? data : null;
}

// Stops at `max` bytes, so a file that unpacks to gigabytes costs nothing.
async function zipInflate(raw, max) {
  let reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  let parts = [], n = 0;
  try {
    for (;;) {
      let c = await reader.read();
      if (c.done) break;
      n += c.value.length;
      if (n > max) { reader.cancel().catch(function() {}); return null; }
      parts.push(c.value);
    }
  } catch (e) { return null; }
  let out = new Uint8Array(n), p = 0;
  parts.forEach(function(c) { out.set(c, p); p += c.length; });
  return out;
}

// Into My files, as New would put them (in a bound folder they wait for Ctrl+S there),
// in their folders: a folder that is there already takes them, in any case (Lab3 into
// lab3). A file My files already has with the same path (in any case) and text is not
// added again; a name that is taken, in any case, gets -2, unless a -2 (-3 ...) on the way
// has that text already: the same zip loaded twice adds nothing. What is there is looked up
// in sets made once, so a zip of 300 files and 1,000 folders does not hold the page up.
function zipAdd(r, zipFile) {
  syncActiveTab();
  let bound = folderBound(), root = mineRoot();
  let added = [], renamed = [], same = 0, moved = [];
  let keys = new Set(dynamicFiles.map(f => f.name));   // every file's key: one record each
  let disk = new Set(dynamicFiles.filter(f => f.disk).map(f => pathFold(f.disk.name)));   // folderHas
  let files = new Map(), folders = new Map();   // pathFold -> texts there; -> the folder as spelled
  let exact = new Set();   // the folders as spelled: an older Lab3 and lab3 both kept, lab3/c.asm goes into lab3
  let addFile = function(p, text) {
    let k = pathFold(pathShown(p));
    if (!files.has(k)) files.set(k, []);
    files.get(k).push(text);
  };
  let addDir = d => pathAncestors(d + '/x').forEach(a => { exact.add(a); if (!folders.has(pathFold(a))) folders.set(pathFold(a), a); });
  rootFiles(root).forEach(f => addFile(dynPath(f), f.content));
  dirsAll(root).forEach(addDir);
  let isFile = p => files.has(pathFold(p));
  // dirCanon (app/files/dirs.js) with the set: each folder as it is spelled already
  let canon = function(p) {
    let out = '';
    fileDir(p).split('/').filter(Boolean).forEach(function(x) { let here = pathJoin(out, x); out = exact.has(here) ? here : folders.get(pathFold(here)) || here; });
    return pathJoin(out, fileBase(p));
  };
  let taken = n => keys.has(n) || disk.has(pathFold(n)) || isFile(n) || folders.has(pathFold(n)) || fsSource(n) !== undefined;
  // Each file here under the name Download all as zip gives it (zipPaths), with its text:
  // a backup of this browser, loaded back, finds a file also where the zip had to name it
  // otherwise (an older dotless Lab.3/Odev1 is Lab.3/Odev1-2.asm there). It added a copy.
  let zipped = new Map();
  if (root === 'local') {
    let z = zipPaths();
    rootFiles(root).forEach(f => z.file('My files', f.name, f.content, false, f));
    zipEmptyDirs(root, '').forEach(d => z.dir('My files', d));
    z.done().forEach(function(e) {
      if (!e.of) return;
      let k = pathFold(e.path.slice(e.path.indexOf('/') + 1));
      if (!zipped.has(k)) zipped.set(k, []);
      zipped.get(k).push(e.of.content);
    });
  }
  r.files.forEach(function(z) {
    let path = canon(z.name);
    if (pathAncestors(path).some(isFile)) path = fileBase(path);   // a folder of it is a file here
    if ((files.get(pathFold(path)) || []).includes(z.text) || (zipped.get(pathFold(z.name)) || []).includes(z.text)) { same++; return; }
    let dup = false, name = uniqueName(path, function(n) {
      if (!taken(n)) return false;
      if ((files.get(pathFold(n)) || []).includes(z.text)) dup = true;
      return true;
    });
    if (dup) { same++; return; }
    let f = {name, content: z.text, folder: 'local'};
    folderAdopt(f);   // what addDynamicFile does, without rebuilding the tree for each file
    dynamicFiles.push(f); added.push(f);
    if (typeof bpFresh === 'function') bpFresh(f.name);   // a new file has no breakpoints yet (app/main/editor.js)
    keys.add(f.name); addFile(dynPath(f), f.content); addDir(fileDir(pathShown(dynPath(f))));
    if (f.disk) disk.add(pathFold(f.disk.name));
    if (f.name !== path) renamed.push(f.name);
    if (z.was) moved.push(pathSay(z.was) + ' as ' + pathSay(f.name));   // its path was one My files cannot take
  });
  // Folders: kept in this browser, the empty ones of the zip too. A bound folder gets
  // only the files' folders, at Ctrl+S.
  let dirs = [];
  if (root === 'local') {
    let seen = new Set();
    (r.dirs || []).forEach(function(d) {
      d = fileDir(canon(d + '/x'));
      if (d && !folders.has(pathFold(d)) && !isFile(d) && !pathAncestors(d).some(isFile) && !seen.has(pathFold(d))) { seen.add(pathFold(d)); dirs.push(d); }
    });
    let keep = added.map(f => fileDir(f.name)).filter(Boolean).concat(dirs);
    if (keep.length) dirsChange(list => list.concat(...keep.map(d => pathAncestors(d + '/x'))));
  }
  // My files keeps at most DIRS_MAX folders: the empty ones past that are not made, and
  // the messages count only the folders that were.
  let kept = new Set(fsDirs);
  let lost = dirs.filter(d => !kept.has(d)).length + (root === 'local' ? r.dirsMore || 0 : 0);
  dirs = dirs.filter(d => kept.has(d));
  let left = [], skip = r.skipped.length, bad = r.unreadable.length, out = (r.outside || []).length;
  let badName = (r.badName || []).length, dirsLeft = (r.dirsLeft || []).length;
  if (skip) left.push(zipCount(skip, 'file') + (skip === 1 ? ' that is not a text file' : ' that are not text files') +
    ' the editor opens (' + zipList(r.skipped) + ')');
  if (bad) left.push(zipCount(bad, 'file') + (bad === 1 ? ' that is' : ' that are') + ' damaged, encrypted or too large (' + zipList(r.unreadable) + ')');
  if (r.packed) left.push(zipCount(r.packed, 'compressed file') + ': this browser cannot unpack ' + (r.packed === 1 ? 'it' : 'them') +
    '. Chrome, Edge, Firefox and Safari 16.4 or newer can');
  if (out) left.push(zipCount(out, 'file') + ' with a path that leads out of the zip (' + zipList(r.outside) + ')');
  if (badName) left.push(zipCount(badName, 'file') + ' whose name My files cannot take (' + zipList(r.badName) + ')');
  if (dirsLeft) left.push(zipCount(dirsLeft, 'folder') + ' whose path My files cannot take (' + zipList(r.dirsLeft) + ')');
  let leftNote = ((left.length ? 'Left out of ' + zipFile + ': ' + left.join('; ') + '.' : '') +
    (r.more ? ' Only the first ' + FD_MAX_FILES + ' files were loaded.' : '') +
    (lost ? ' My files keeps at most ' + DIRS_MAX.toLocaleString('en-US') + ' folders: ' + zipCount(lost, 'empty folder') + ' of ' + zipFile + (lost === 1 ? ' was' : ' were') + ' not made.' : '') +
    (r.stopped ? ' The rest of ' + zipFile + ' was not read: at most ' + ZIP_MAX_READS + ' of its files and ' +
      ZIP_MAX_BYTES / 1048576 + ' MB are read.' : '')).trim();
  let movedNote = moved.length ? zipCount(moved.length, 'file') + ' of ' + zipFile + (moved.length === 1 ? ' had a path' : ' had paths') +
    ' My files cannot take (a name Windows refuses, folders too deep) and ' + (moved.length === 1 ? 'is' : 'are') + ' in My files as: ' + zipList(moved, x => x) + '.' : '';
  let note = (leftNote + ' ' + movedNote).trim();
  let see = leftNote ? ' Some were left out, see the note above the editor.' : movedNote ? ' Some have another path, see the note above the editor.' : '';
  if (!added.length && dirs.length) {
    buildExDropdown();
    if (note) fsNotice(note);
    sLog('Loaded ' + zipCount(dirs.length, 'empty folder') + ' from ' + zipFile + ' into My files.' + (same ? ' ' + zipCount(same, 'file') + (same === 1 ? ' was' : ' were') + ' already there.' : '') +
      see, 0);
    return;
  }
  if (!added.length) {
    // Nothing new is no error when its files are there already (a zip loaded again), with
    // what it leaves out or not: red only when it holds nothing My files takes.
    if (same && !note) sLog('Nothing new in ' + zipFile + ': My files already has ' + (same === 1 ? 'its file.' : 'all ' + same + ' of its files.'), 0);
    else sLog((same ? zipFile + ' has nothing new for My files. ' : 'No file loaded from ' + zipFile + '. ') +
      (note || 'It holds no file the editor opens.'), same ? 0 : 1);
    return;
  }
  buildExDropdown(); scheduleAutosave();
  openFileInTab(added[0].name, added[0].content);
  if (note) fsNotice(note);
  sLog('Loaded ' + zipCount(added.length, 'file') + (dirs.length ? ' and ' + zipCount(dirs.length, 'empty folder') : '') + ' from ' + zipFile + ' into My files' +
    (bound ? ' (Ctrl+S saves each one in the folder ' + fdDir.name + ')' : '') + '.' +
    (renamed.length ? ' New names where the name was taken: ' + zipList(renamed) + '.' : '') +
    (same ? ' ' + zipCount(same, 'file') + (same === 1 ? ' was' : ' were') + ' already there.' : '') +
    see, 0);
}

// === EXPLORER ===
// From folderDecorate (app/files/folder.js), on the My files row in every browser: one
// button for both, so the row keeps room for the name of a bound folder and its buttons.
function zipActs(act) {
  act('zip', 'Download all as zip, or load files from a zip', zipMenu);
}

// The two actions in a menu under that button. Enter or Space on the button (a click
// with no mouse, detail 0) opens it as a keyboard menu (ctxKeyFocus, app/files/tree.js):
// the focus on its first item, the arrows move, Escape goes back to the button.
function zipMenu(e) {
  let r = e.currentTarget.getBoundingClientRect();
  hideCtxMenu();
  newCtxMenu();
  zipMenuItems(ctxAdd);
  document.body.appendChild(ctxMenu);
  ctxMenu.style.left = Math.max(4, Math.min(r.left, window.innerWidth - ctxMenu.offsetWidth - 4)) + 'px';
  ctxMenu.style.top = (r.bottom + 2) + 'px';
  ctxByKey = e.detail === 0;
  ctxKeyFocus();
  // The button stays in sight while its menu is open (hideCtxMenu lets it go), so
  // Escape can give it the focus back.
  let acts = e.currentTarget.closest('.fb-acts');
  if (acts) acts.classList.add('fb-acts-held');
}

// Also from the Explorer's context menu (app/files/tree.js).
function zipMenuItems(addItem) {
  addItem('Download all as zip', downloadAllZip);
  addItem('Load files from a zip…', function() { document.getElementById('openZip').click(); });
}
