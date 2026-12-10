// ============================================================
// workbench86 Files Paths: folders in My files
// ============================================================
// A file in a folder of My files is keyed by its path there, with a / between
// the folders and the name: lab3/odev1.asm. A file of a bound folder has its
// path in that folder in disk.name (app/files/folder.js). The functions here
// only read and check such paths; they use nothing of the page, so
// tests/paths.test.js runs them as they are.
//
// Older builds took a / in a name as a plain character. Such names are shown
// without their empty parts (/x.asm at the top, a//b.asm in a) and are stored
// as they are until the file is renamed; a name that ends in / stays at the top,
// shown whole.

const PATH_MAX_DEPTH = 8;     // folders inside folders
const PATH_MAX_PART = 100;    // characters in one name
const PATH_MAX_LEN = 240;     // characters in a whole path
const PATH_SAY = 120;         // characters of a name a message shows
// A name as a message shows it (the status bar, the banner, a note): at most PATH_SAY
// characters, cut in the middle with "…", so its start and its end (the extension)
// stay. A pasted name of 200,000 characters filled the status bar and the banner,
// which a screen reader reads out.
function pathSay(name) {
  let s = String(name);
  if (s.length <= PATH_SAY) return s;
  let a = 70, z = s.length - (PATH_SAY - 71);
  if (/[\uDC00-\uDFFF]/.test(s[a])) a--;   // not between the two halves of an emoji
  if (/[\uDC00-\uDFFF]/.test(s[z])) z++;
  return s.slice(0, a) + '…' + s.slice(z);
}
// Names Windows keeps for devices, with any extension: a zip with one cannot be
// unpacked there, so they are refused in every browser. Spaces before the extension do
// not make it another name there (nul .asm is NUL before Windows 11).
const PATH_DEVICE = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$) *(\..*)?$/i;

// The folders of a path and its name. A path that ends in / is a name of its own.
function pathSplit(p) {
  p = String(p);
  if (p.endsWith('/') || !p.includes('/')) return {dir: '', base: p};
  let parts = p.split('/').filter(Boolean);
  return {dir: parts.slice(0, -1).join('/'), base: parts.length ? parts[parts.length - 1] : p};
}
function fileDir(p) { return pathSplit(p).dir; }
function fileBase(p) { return pathSplit(p).base; }
// The extension, read from the name only: lab.3/odev1 has none.
function fileExt(p) {
  let b = fileBase(p), d = b.lastIndexOf('.');
  return d >= 0 ? b.slice(d + 1) : '';
}
function pathJoin(dir, name) { return dir ? dir + '/' + name : name; }
// A path as the tree shows it: an older build's /x.asm or a//b.asm without its empty parts.
function pathShown(p) { return pathJoin(fileDir(p), fileBase(p)); }
// path is dir itself or inside it
function pathUnder(p, dir) { return p === dir || p.startsWith(dir + '/'); }
// The folders a path is in, outermost first: a/b/c.asm -> a, a/b
function pathAncestors(p) {
  let d = fileDir(p), out = [];
  if (!d) return out;
  d.split('/').forEach(function(x, i, all) { out.push(all.slice(0, i + 1).join('/')); });
  return out;
}
// Windows and macOS ignore case: Lab3 and lab3 are one folder there. macOS may
// give a name with its accents apart (NFD): it is the same name. Windows takes ı
// and i as one letter (it upper-cases both to I), so ı, I, İ and i are one here:
// folding too much can only refuse a name or pick another, never lose a file.
function pathFold(s) { return String(s).normalize('NFC').replace(/[ıİ]/g, 'i').toLowerCase(); }
function pathSame(a, b) { return pathFold(a) === pathFold(b); }
// Folders by name, numbers by value: lab2 before lab10.
function pathOrder(a, b) {
  return a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'}) || (a < b ? -1 : a > b ? 1 : 0);
}

// The marks that turn text around, the characters that take no room and control
// characters go, so two names that look the same are the same; a joiner after an
// emoji stays, it joins two into one.
function pathStrip(s) {
  return String(s).normalize('NFC').replace(/[؜‎‏‪-‮⁦-⁩\u200B\u200C\u2060\uFEFF\x00-\x1F\x7F]/g, '')
    .replace(/([\uDC00-\uDFFF\uFE0F\u2600-\u27BF]?)\u200D/g, (m, emoji) => emoji ? m : '');
}
// A name typed in the New or Rename box, or a folder's (dir): {path} or {error}.
// \ is taken as /, spaces around each part go, and what pathStrip drops is
// dropped. A name ends up in a zip and maybe on Windows, so what Windows refuses
// is refused here too.
function pathClean(input, dir) {
  let s = pathStrip(input).replace(/\\/g, '/');
  let parts = s.split('/').map(x => x.trim()).filter(Boolean);
  if (!parts.length) return {error: 'Type a name.'};
  for (let x of parts) {
    if (x === '.' || x === '..') return {error: '. and .. cannot be names.'};
    // Named as typed: </b> splits the name at its /, and its first part alone would puzzle.
    if (/[:*?"<>|]/.test(x)) return {error: pathSay(s.trim()) + ': a name cannot have : * ? " < > |'};
    if (PATH_DEVICE.test(x)) return {error: x + ': ' + x.split('.')[0].trim().toUpperCase() + ' is a device name on Windows. Choose another name.'};
    if (/^\.|\.$/.test(x)) return {error: pathSay(x) + ': a name cannot start or end with a dot.'};
    if (x.length > PATH_MAX_PART) return {error: 'A name can have at most ' + PATH_MAX_PART + ' characters.'};
  }
  if (parts.length - (dir ? 0 : 1) > PATH_MAX_DEPTH) return {error: 'Folders can go ' + PATH_MAX_DEPTH + ' deep at most.'};
  let path = parts.join('/');
  if (path.length > PATH_MAX_LEN) return {error: 'A path can have at most ' + PATH_MAX_LEN + ' characters.'};
  return {path};
}

// A name typed in the New or Rename box, as a file gets it: with .asm when it has
// no extension, as before. The .asm counts in the limits too, and a refusal that it
// makes says so (96 letters pass, 97 do not).
function pathAsm(input) {
  let c = pathClean(input);
  if (c.error || fileBase(c.path).includes('.')) return c;
  let a = pathClean(c.path + '.asm');
  if (!a.error) return a;
  let n = fileBase(c.path).length + 4 > PATH_MAX_PART ? ['name', fileBase(c.path).length] : ['path', c.path.length];
  return {error: a.error.replace(/\.$/, '') + ', the .asm it gets included: this ' + n[0] + ' has ' + n[1] + ', and .asm makes ' + (n[1] + 4) + '.'};
}

// A name box's text without the / or \ at its end, and where its last part starts. By
// loops: /[\/\\]+$/ and /[^\/\\]*$/ try again from each character of a long run, and a
// pasted name of 40,000 slashes or letters took 4 s in Safari's engine (0.9 s for 20,000).
function pathTrimSlashes(s) {
  let e = s.length;
  while (e > 0 && (s[e - 1] === '/' || s[e - 1] === '\\')) e--;
  return s.slice(0, e);
}
function pathLastFrom(s) { return Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\')) + 1; }

// Dots and white space at both ends go. By a loop: the regex /[\s.]+$/ tries again
// from each dot of a long run inside the name, and a zip of 20 names with 65,000 dots
// held the page for 31 s.
function pathTrimDots(s) {
  let a = 0, e = s.length;
  while (a < e && /[\s.]/.test(s[a])) a++;
  while (e > a && /[\s.]/.test(s[e - 1])) e--;
  return s.slice(a, e);
}
// A name from elsewhere (a zip) that pathClean refuses, made into one it takes:
// Windows' characters become _, dots and spaces at the ends go, a device name gets
// _ after it (aux.asm: aux_.asm, nul .asm: nul_ .asm), and a name that is too long is
// cut in front of its extension. '' when nothing is left.
function pathFix(name) {
  let s = pathTrimDots(pathStrip(name).replace(/[\\/:*?"<>|]/g, '_'));
  if (PATH_DEVICE.test(s)) s = s.replace(/^(conin\$|conout\$|[a-z]{3}[0-9¹²³]?)/i, '$1_');
  if (s.length > PATH_MAX_PART) {
    let d = s.lastIndexOf('.'), ext = d > 0 && s.length - d <= 10 ? s.slice(d) : '';
    s = pathTrimDots(s.slice(0, PATH_MAX_PART - ext.length)) + ext;
  }
  return s && pathClean(s).path === s ? s : '';
}
// The name a download and a zip give a file's own name: pathFix's, with .asm when it
// has no extension (an older build's Lab.3/Odev1, an opened Makefile, x.), so Open and
// Load files from a zip take it back. '_' stands for a name nothing is left of.
function pathSaveName(name) {
  let s = pathFix(name) || '_';
  return s.includes('.') ? s : s + '.asm';
}

// A folder that moves, from -> to: the new paths of the files in it (`paths`, as
// they are keyed). Older builds' names such as /lab3/x.asm or lab3//x.asm show in
// lab3 next to lab3/x.asm, and would get one path; so would two names that are
// one name on Windows and macOS. clash: the first two that would, by their
// place in `paths`, or null.
function pathMoveDir(paths, from, to) {
  let n = from.split('/').length, seen = new Map(), clash = null;
  let out = paths.map(p => pathJoin(to, p.split('/').filter(Boolean).slice(n).join('/')));
  out.forEach(function(p, i) {
    let k = pathFold(p);
    if (!clash && seen.has(k)) clash = [seen.get(k), i];
    else seen.set(k, i);
  });
  return {paths: out, clash};
}

// name, or name-2, name-3 ... before the extension, whichever `taken` leaves free.
// Only the file's own name is looked at: lab.3/odev1 gets lab.3/odev1-2.
function pathUnique(name, taken) {
  if (!taken(name)) return name;
  let s = name.lastIndexOf('/') + 1, d = name.lastIndexOf('.');
  let base = d > s ? name.slice(0, d) : name, ext = d > s ? name.slice(d) : '';
  for (let i = 2; ; i++) if (!taken(base + '-' + i + ext)) return base + '-' + i + ext;
}

// Folders that are one folder on Windows and macOS (pathFold) but spelled apart, as an
// older build or two tabs at once can leave them (dirsFoldCase, app/files/dirs.js).
// `dirs`: every folder path; `kept`: the folders this browser keeps, in the order they
// were made; `files`: the paths of the files. For each such folder, pathFold(path) ->
// the name its last part takes: the spelling `kept` has first, so every tab picks the
// same and a rename made in one stands; otherwise the spelling with the most files in
// it, then the one that sorts first. The name is in NFC: a folder macOS spelled with
// its accents apart (café) is one with café.
function pathFoldNames(dirs, kept, files) {
  let groups = new Map();   // pathFold -> Map(spelling of the last part -> its paths)
  dirs.forEach(function(d) {
    let k = pathFold(d), b = fileBase(d);
    if (!groups.has(k)) groups.set(k, new Map());
    let g = groups.get(k);
    if (!g.has(b)) g.set(b, []);
    g.get(b).push(d);
  });
  let out = new Map(), nfc = b => b.normalize('NFC');
  groups.forEach(function(g, k) {
    if (g.size < 2) return;
    let first = kept.find(d => pathFold(d) === k && g.has(fileBase(d)));
    let count = b => files.filter(p => g.get(b).some(d => pathUnder(fileDir(p), d))).length;
    let pick = first ? fileBase(first) : Array.from(g.keys()).map(b => [b, count(b)])
      .sort((x, y) => y[1] - x[1] || (nfc(x[0]) === x[0] ? 0 : 1) - (nfc(y[0]) === y[0] ? 0 : 1) || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))[0][0];
    out.set(k, nfc(pick));
  });
  return out;
}

// The folders of a group of files: entries are [path, file], dirs the folders
// that exist without a file (empty ones). A Map, not an object, so a folder named
// __proto__ or constructor is only a name. Each node: {name, path, dirs, files}.
function pathTree(entries, dirs) {
  let root = {name: '', path: '', dirs: new Map(), files: []};
  function node(dir) {
    let n = root;
    if (dir) dir.split('/').forEach(function(x) {
      if (!n.dirs.has(x)) n.dirs.set(x, {name: x, path: pathJoin(n.path, x), dirs: new Map(), files: []});
      n = n.dirs.get(x);
    });
    return n;
  }
  (dirs || []).forEach(d => node(d));
  entries.forEach(function(e) { node(fileDir(e[0])).files.push(e[1]); });
  return root;
}
// A node's folders in the order they are shown.
function pathSubdirs(n) { return Array.from(n.dirs.values()).sort((a, b) => pathOrder(a.name, b.name)); }
