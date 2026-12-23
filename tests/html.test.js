// Page code that takes text or names from a file or a program.
//
// The highlighters and the Memory card's ASCII column build HTML strings from
// text the user or a program controls: a line of a file, a byte in memory. A
// < or & in that text must reach the page as text, never as markup, and the
// coloured layer must hold the characters of the editor. A file name or a
// watch is looked up in tables of names, where constructor or __proto__ must
// find nothing. A Markdown document, or a zip of many entries, must not keep
// the page busy, and a zip's note must say why the rest of it was not read:
// the Markdown reader, app/render/markdown.js, comes with the engine
// (tests/run.sh). index.html must fetch its scripts ahead of its Content
// Security Policy. The day of the release is shown everywhere, its number nowhere.
//
// Run whole: app/highlighter/constants.js, app/highlighter/render.js,
// app/panels/display.js and app/examples.js. They touch no DOM when they load,
// so they are read here and run after the engine, in one eval, as they share
// their top-level names on the page.
// Run alone: fileLabel from app/files/core.js and evalWatch from
// app/editor/features.js, files that set up the page when they load,
// getFileIcon from app/files/tree.js, where it sits inside another function,
// and zipRead, zipData, zipAdd, zipCount and zipList from app/files/zip.js,
// with the limits they use from there and from app/files/folder.js.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// The text of one function in a page file: from "function name(" to the "}"
// at the start of a line with the same indent.
function pageFunction(path, name) {
  var text = readFile(TEST_ROOT + '/' + path) || '';
  var start = text.indexOf('function ' + name + '(');
  var lineStart = text.lastIndexOf('\n', start) + 1;
  var indent = text.slice(lineStart, start);
  var end = text.indexOf('\n' + indent + '}\n', start);
  if (start < 0 || end < 0 || /\S/.test(indent)) return 'function ' + name + '() { return "not found"; }';
  return text.slice(lineStart, end + indent.length + 2);
}

// What these files use from the rest of the page.
var activeTabKey = null, liveMarksNow = null;
var ed = __ed, edHL = { nodes: [] };
function liveMarks() { return liveMarksNow; }
function renderMem() {}
function memAddrTarget286() { return { seg: 0x80, off: 0x100 }; }
function folderEntry() { return null; }     // no folder is bound (app/files/folder.js)
function isUserFile() { return true; }      // the names below are the user's files
function segOffForm286() { return null; }   // no segment:offset form (app/render/core.js)

var EX_TABLES = eval(['app/highlighter/constants.js', 'app/highlighter/render.js',
  'app/panels/display.js', 'app/examples.js']
  .map(function (f) { return readFile(TEST_ROOT + '/' + f); })
  .concat([pageFunction('app/files/core.js', 'fileLabel'), pageFunction('app/editor/features.js', 'evalWatch'),
    pageFunction('app/files/tree.js', 'getFileIcon')])
  .join('\n') + '\n;[EX, EX_META];');
// fitScrollReach (render.js) sizes the editor's scroll area: there is none here.
fitScrollReach = function () {};

// The text a browser would show for html, if html holds no markup other than
// the tags that match allowed; otherwise what is left, marked.
function shownText(html, allowed) {
  var rest = html.replace(allowed, '');
  if (/[<>]/.test(rest)) return 'markup: ' + rest;
  return rest.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
             .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

// The highlighters

// In the 2026-11-14 release the text between the coloured words went into the page as HTML, so
// opening a .c, .cpp, .py, .java or .go file could run a script, and in an
// .asm file <!-- and --> could hide lines that were still assembled.
var HL_TAGS = /<span class="hl-[a-z]+( hl-occ)?">|<\/span>/g;
var HL_LINES = [
  '<img src=x onerror=PWN()>',
  'x = 1; // <script>PWN()</script>',
  'for(i=0;i<n;i++){',
  'if a<b: print("<b>")',
  'p = &reg_addr;',
  '<!-- MOV AL, 1',
  'MOV AL, 2 ; -->',
  "s = '<' + \"&amp;\" + `<i>`",
  '</span><i>x</i>',
  'DB "<style>", 0 ; a<b',
  '<b>' + new Array(4002).join('x')
];
['x.asm', 'x.c', 'x.py', 'x.java', 'x.go', 'x.md'].forEach(function (file) {
  activeTabKey = file;
  HL_LINES.forEach(function (line) {
    check(file + ' shows ' + line.slice(0, 40), shownText(highlightLine(line), HL_TAGS), line);
  });
});
// A line the check while typing marks, and a word the editor marks wherever
// it is used.
activeTabKey = 'x.asm';
window._highlightedSymbol = 'SPAN';
HL_LINES.forEach(function (line) {
  check('a marked line shows ' + line.slice(0, 40), shownText(highlightErrLine(line), HL_TAGS), line);
});
window._highlightedSymbol = undefined;
activeTabKey = null;

// What the escape turns quotes into, for text put inside an attribute.
check('the escape covers quotes', esc('"\'<&>'), '&quot;&#39;&lt;&amp;&gt;');

// The HTML parser drops U+0000, which the editor keeps, so the coloured layer
// lost a character on such a line. Here the layer is a plain object: setting
// its innerHTML gives text nodes as a browser's parser would, without the
// tags, with the entities read and U+0000 dropped. A fake tree walker walks
// them.
var NodeFilter = { SHOW_TEXT: 4 };
document.createTreeWalker = function (root) {
  var i = -1;
  return { nextNode: function () { i++; return root.nodes[i] || null; } };
};
Object.defineProperty(edHL, 'innerHTML', { set: function (html) {
  this.nodes = html.split(/<[^>]*>/).map(function (t) {
    return { data: t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
                    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\u0000/g, '') };
  }).filter(function (n) { return n.data; });
} });
var NUL_TEXT = '\u0000MOV AL, 1 ; a\u0000b<c\u0000\n\u0000\nx\u0000\u0000';
function layerText() { return edHL.nodes.map(function (n) { return n.data; }).join(''); }
ed.value = NUL_TEXT;
updateHighlight();
check('the coloured layer keeps U+0000', layerText(), NUL_TEXT + '\n');
liveMarksNow = new Set([1, 3]);
updateHighlight();
check('the coloured layer keeps U+0000 on a marked line', layerText(), NUL_TEXT + '\n');
liveMarksNow = null;
// A NUL between the two halves of a pair (pasted text can hold one): the pair
// is joined in the layer once the NUL is dropped.
var PAIR_TEXT = '; a\uD83D\u0000\uDE00b';
ed.value = PAIR_TEXT;
updateHighlight();
check('the coloured layer keeps U+0000 inside a pair', layerText(), PAIR_TEXT + '\n');
ed.value = '';

// The memory view's ASCII column

// In the 2026-11-14 release every byte from 20H to 7EH went into the column as it was, so a
// program's data, or a hex file loaded into memory, was written into the page
// as HTML.
var asciiCol = { innerHTML: '' };
var stubGetElementById = document.getElementById;
document.getElementById = function (id) {
  if (id === 'memAscii') return asciiCol;
  return stubGetElementById(id);
};
enhanceMemoryView();

// ma-h: each half of a row, a line of its own where the dump shows 4 bytes a row.
var MEM_TAGS = /<span class="ma-(ascii|h)">|<span class="ma-dot">\.<\/span>|<\/span>/g;
function dotsAfter(s) { return s + new Array(64 - s.length + 1).join('.'); }
function asciiShown() { return shownText(asciiCol.innerHTML.replace(/<span class="ma-dot">\.<\/span>/g, '.'), MEM_TAGS); }

// Data a program assembles.
assemble("ORG 100H\nDB '<i id=mx>&amp;'\nHLT");
renderMem();
check('assembled bytes show as text', asciiShown(), dotsAfter('<i id=mx>&amp;'));

// Bytes put into memory without assembling, as Import does.
mem.fill(0);
var HEX_BYTES = '<style>*{}</style>';
for (var k = 0; k < HEX_BYTES.length; k++) wb(pa(0x80, 0x100 + k), HEX_BYTES.charCodeAt(k));
renderMem();
check('bytes in memory show as text', asciiShown(), dotsAfter(HEX_BYTES));

document.getElementById = stubGetElementById;

// Names that every object has

// The examples were kept in plain objects, so a file named constructor was
// taken for one: fileLabel gave undefined, and the tab bar stopped drawing,
// also after a reload. A watch named constructor showed 0000 -> 00, and a file
// ending in .constructor got a broken icon class.
var OBJECT_NAMES = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__'];
check('such a name is not an example', OBJECT_NAMES.map(function (n) {
  return typeof EX_TABLES[0][n] + ' ' + typeof EX_TABLES[1][n];
}), OBJECT_NAMES.map(function () { return 'undefined undefined'; }));
check('such a name keeps its own label', OBJECT_NAMES.map(fileLabel), OBJECT_NAMES);
assemble('ORG 100H\nSTART: HLT');
check('a watch finds only the program\'s names', OBJECT_NAMES.concat(['start', 'START']).map(evalWatch),
  ['?', '?', '?', '?', '?', '0100 -> F4', '0100 -> F4']);
check('such an extension gets the plain icon', ['x.constructor', 'x.__proto__', 'x.asm', 'x.c', 'README'].map(function (n) {
  var fi = getFileIcon(n); return fi.icon + ' ' + fi.cls;
}), ['text fb-icon-file', 'text fb-icon-file', 'asm fb-icon-asm', 'code fb-icon-c', 'asm fb-icon-asm']);

// A Markdown document

// The patterns for links, images, bold and italic look for the end of a mark
// from each [, * and _: 250 lines of *_a took 1.5 s a render in Chrome, and
// more in JavaScriptCore. A document gets a fixed amount of that work; a line
// past it shows as plain text, and a line with none of these marks keeps its
// code and its link.
var MD_SLOW = new Array(1331).join('*_a');
var mdParas = renderMarkdown([MD_SLOW, MD_SLOW, MD_SLOW, 'see `x` at https://example.com'].join('\n\n')).split('</p>');
check('a Markdown document past its work shows the rest as plain text',
  [mdParas[0].indexOf('<em>') > 0, mdParas[2] === '<p>' + mdEsc(MD_SLOW), /<code>x<\/code>.*<a href/.test(mdParas[3])],
  [true, true, true]);

// A line that ends in two spaces breaks there, without them. / +$/ took them
// off, trying every space of a long run before the end: 250 lines of a, 3,990
// spaces, a and two spaces took 4 to 17 s a render in JavaScriptCore and 3 to
// 10 s in node. No count of work sees that, so it is timed here: under 5 s,
// and at most four times the same lines without the two spaces, and 0.2 s
// more. Both now take the same: 0.2 to 0.3 s in osascript, under 10 ms in
// node.
var MD_RUN = new Array(3991).join(' ');
var MD_SPACED = new Array(251).join('a' + MD_RUN + 'a  \n');
function mdTimed(doc) { var t = Date.now(), html = renderMarkdown(doc); return [Date.now() - t, html]; }
var mdUnspaced = mdTimed(MD_SPACED.replace(/a  \n/g, 'a\n')), mdTimedSpaced = mdTimed(MD_SPACED), mdSpaced = mdTimedSpaced[1];
check('250 Markdown lines that end in two spaces after a long run of spaces render in under 5 s, as fast as without the spaces',
  [mdTimedSpaced[0] < 5000, mdTimedSpaced[0] <= 4 * mdUnspaced[0] + 200], [true, true]);
check('such a line breaks after its last letter, and keeps its other spaces; one space is no break',
  [mdSpaced.split('<br>').length - 1, mdSpaced.indexOf('<p>a' + MD_RUN + 'a<br>\na' + MD_RUN + 'a<br>\n'),
   renderMarkdown('a \nb  \nc   \nd')], [249, 0, '<p>a \nb<br>\nc<br>\nd</p>']);

// A zip of many entries

// A zip whose entries all point at one damaged file kept the page busy for
// seconds (4,000 entries) to minutes (65,535). No local header is read twice,
// at most 1,000 entries and 300 MB are checked (an entry costs its packed size
// when that is more), a file is unpacked no further than the size it claims,
// the page gets its turn every 50 ms, and a note says why the rest of the zip
// was not read. zipRead, zipData and zipAdd come from app/files/zip.js,
// without their awaits, with the entries, the reads, the clock and the page
// around them made up here.
var ZIP_JS = readFile(TEST_ROOT + '/app/files/zip.js') || '';
var ZIP_CONSTS = ((readFile(TEST_ROOT + '/app/files/folder.js') || '').match(/^const (OPEN_TYPES|FD_TYPES|FD_MAX_SIZE|FD_MAX_FILES) = .*$/gm) || [])
  .concat(ZIP_JS.match(/^const ZIP_MAX_(READS|BYTES) = .*$/gm) || []).join('\n') + '\n';
function zipNoAwait(name) {
  var start = ZIP_JS.indexOf('async function ' + name + '('), end = ZIP_JS.indexOf('\n}\n', start);
  return start < 0 || end < 0 ? 'function ' + name + '() { return "not found"; }' : ZIP_JS.slice(start + 6, end + 3).replace(/\bawait /g, '');
}
// A clock that moves `step` ms each time it is read.
function clockOf(step) { var t = 0; return { now: function () { return t += step; } }; }
var NO_TIME = clockOf(0);
// [entries read, files listed as unreadable, rest not read, turns given to the
// page] for the entries of one zip of `length` bytes. Each entry's path is its
// name.
function zipReadOf(entries, length, clock) {
  var reads = 0, turns = 0;
  var zipRead = Function('zipEntries', 'zipData', 'zipCanInflate', 'performance', 'setTimeout', 'zipEntryPath', 'zipKind',
    'nameClean', ZIP_CONSTS + zipNoAwait('zipRead') + '\nreturn zipRead;')(
    function () { return entries; }, function () { reads++; return null; }, function () { return true; }, clock || NO_TIME,
    function () { turns++; }, function (name) { return { path: name }; }, function () { return ''; },
    function (name) { return name; });
  var r = zipRead({ length: length });
  return [reads, r.unreadable.length, r.stopped, turns];
}
function zipEntriesOf(n, offset, size, csize) {
  var out = [];
  for (var i = 0; i < n; i++) {
    out.push({ name: 'a' + i + '.asm', flags: 0, method: 0, crc: 0, csize: csize || size, size: size, offset: offset(i) });
  }
  return out;
}
var MB = 1024 * 1024;
check('a zip is read once for each place in it, and at most 1,000 entries and 300 MB of it',
  [zipReadOf(zipEntriesOf(500, function () { return 0; }, MB), MB + 100),
   zipReadOf(zipEntriesOf(1001, function (i) { return 40 * i; }, 10), 50000),
   zipReadOf(zipEntriesOf(301, function (i) { return i; }, MB), MB + 400),
   zipReadOf(zipEntriesOf(301, function (i) { return i; }, 10, MB), MB + 400),
   zipReadOf(zipEntriesOf(2, function (i) { return i; }, 10, 200 * MB).concat(zipEntriesOf(1, function () { return 2; }, 10)), 200 * MB + 100),
   zipReadOf(zipEntriesOf(1, function () { return 900; }, 200).concat(zipEntriesOf(1, function () { return 0; }, 10)), 1000)],
  [[1, 500, false, 0], [1000, 1000, true, 0], [300, 300, true, 0], [300, 300, true, 0], [1, 1, true, 0], [1, 2, false, 0]]);
check('the page gets its turn every 50 ms while a zip is read',
  [zipReadOf(zipEntriesOf(10, function (i) { return i; }, 10), 100, clockOf(60))[3],
   zipReadOf(zipEntriesOf(10, function (i) { return i; }, 10), 100, clockOf(40))[3]], [10, 5]);
var inflateMax = [];
var zipData = Function('zipInflate', 'zipCrc32', ZIP_CONSTS + zipNoAwait('zipData') + '\nreturn zipData;')(
  function (raw, max) { inflateMax.push(max); return null; }, function () { return 0; });
var LOCAL_HEADER = new Uint8Array(100);
LOCAL_HEADER.set([0x50, 0x4B, 0x03, 0x04]);
[5, 70000].forEach(function (size) { zipData(LOCAL_HEADER, { offset: 0, csize: 20, size: size, method: 8, crc: 0 }); });
check('a compressed file is unpacked no further than the size it claims', inflateMax, [5, 70000]);
// zipAdd runs with the page it uses made up here: if it uses more of the page,
// the check below fails with what it missed, and the other suites still run.
var zipLog = [], noop = function () {}, none = function () { return []; };
try {
  // zipPaths and zipEmptyDirs: My files is empty here, so they name nothing.
  Function('syncActiveTab', 'folderBound', 'mineRoot', 'dynamicFiles', 'rootFiles', 'dirsAll', 'fsDirs', 'dirsChange', 'sLog', 'zipPaths', 'zipEmptyDirs',
    ZIP_CONSTS + ((readFile(TEST_ROOT + '/app/files/paths.js') || '').match(/^const PATH_SAY = .*$/m) || [''])[0] + '\n' +
    pageFunction('app/files/paths.js', 'pathSay') + pageFunction('app/files/zip.js', 'zipCount') + pageFunction('app/files/zip.js', 'zipList') +
    pageFunction('app/files/zip.js', 'zipAdd') + '\nreturn zipAdd;')(
    noop, function () { return false; }, function () { return 'local'; }, [], none, none, [], noop,
    function (msg, lvl) { zipLog.push((lvl ? 'ERR: ' : '') + msg); }, function () { return { file: noop, dir: noop, done: none }; }, none)(
    { files: [], dirs: [], skipped: [], unreadable: ['a.asm', 'b.asm'], outside: [], badName: [], dirsLeft: [], dirsMore: 0,
      packed: 0, more: false, stopped: true }, 'lab.zip');
} catch (e) { zipLog.push('zipAdd threw: ' + e); }
check('a note says why the rest of a zip was not read', zipLog,
  ['ERR: No file loaded from lab.zip. Left out of lab.zip: 2 files that are damaged, encrypted or too large (a.asm, b.asm). ' +
   'The rest of lab.zip was not read: at most 1000 of its files and 300 MB are read.']);

// index.html: the <link rel="preload"> lines above the Content Security Policy
// fetch the scripts at once; without them Chrome fetches them one after another.
var INDEX = readFile(TEST_ROOT + '/index.html') || '';
var preloads = [], scriptTags = [], tagMatch, tagRe = /<link rel="preload" as="script" href="([^"]+)">/g;
while ((tagMatch = tagRe.exec(INDEX))) preloads.push(tagMatch[1]);
tagRe = /<script src="([^"]+)"><\/script>/g;
while ((tagMatch = tagRe.exec(INDEX))) scriptTags.push(tagMatch[1]);
var cspAt = INDEX.indexOf('<meta http-equiv="Content-Security-Policy"');
check('index.html preloads its scripts, the same files in the same order, before the Content Security Policy',
  [preloads.length, preloads.join(' ') === scriptTags.join(' '), cspAt > 0 && INDEX.lastIndexOf('rel="preload"') < cspAt],
  [scriptTags.length, true, true]);

// A release shows the day it went live, WB_DATE in app/serial/core.js, and never
// its number, which is for the browser's cache (?v=) and the note above the editor.
var SERIAL_SRC = readFile(TEST_ROOT + '/app/serial/core.js') || '';
var relDate = (SERIAL_SRC.match(/^const WB_DATE = '(\d{4}-\d\d-\d\d)';$/m) || [])[1] || 'no WB_DATE';
var relNumber = (SERIAL_SRC.match(/^const WB_VERSION = 'v(\d+)';$/m) || [])[1] || 'no WB_VERSION';
function relDay(months) { var d = relDate.split('-'); return Number(d[2]) + ' ' + months.split(' ')[d[1] - 1] + ' ' + d[0]; }
var dayEn = relDay('January February March April May June July August September October November December');
var dayTr = relDay('Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık');
check('the files that show the release show its day', [
  ['CHANGELOG.md', '\n## ' + relDate + '\n'], ['README.md', dayEn], ['README.tr.md', dayTr],
  ['docs/manual.md', 'describes the version of ' + dayEn], ['docs/manual.tr.md', dayTr],
  ['howto/index.html', '<p class="hero-ver"><code>' + relDate + '</code></p>'], ['howto/index.html', 'workbench86 ' + relDate],
  ['howto/img/d-version-check.en.svg', '>workbench86 ' + relDate + ' | ...<'], ['howto/img/d-version-check.tr.svg', '>workbench86 ' + relDate + ' | ...<']
].filter(function (f) { return (readFile(TEST_ROOT + '/' + f[0]) || '').indexOf(f[1]) < 0; }), []);
check('no file a reader opens shows a version number (a folder named v1. is an example, ?v= is for the cache)',
  ['README.md', 'README.tr.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'index.html', 'howto/index.html', 'docs/manual.md', 'docs/manual.tr.md',
    'docs/KNOWN_ISSUES.md', 'docs/hardware-guide.md', 'docs/lab-hizli-kullanim.md', 'paper/paper.md', 'howto/img/d-version-check.en.svg',
    'howto/img/d-version-check.tr.svg'].reduce(function (seen, f) {
    var text = readFile(TEST_ROOT + '/' + f);
    if (!text) return seen.concat(f + ': not read');
    return seen.concat((text.replace(/`v1\.`/g, '').match(/(^|[^\w?=.\/-])v\d+(\.\d+)?(?![\w-])/gm) || []).map(function (m) { return f + ': ' + m; }));
  }, []), []);
check('every ?v= of the page and of How to use is the number of the release, or a fix of it',
  ['index.html', 'howto/index.html'].map(function (f) {
    var all = (readFile(TEST_ROOT + '/' + f) || '').match(/\?v=[\d.]+/g) || [];
    return all.length > 0 && all.every(function (q) { return q === '?v=' + relNumber || q.indexOf('?v=' + relNumber + '.') === 0; });
  }), [true, true]);
var noteText = '';
try {
  noteText = [["path: '", "path: '"], ["path: '", "path: '../"]].map(function (r) {
    var note = { hidden: true }, msg = { textContent: '', appendChild: function (n) { this.textContent += n.textContent; } };
    new Function('localStorage', 'document', SERIAL_SRC.match(/^const WB_VERSION = .*$/m)[0] + SERIAL_SRC.match(/^const WB_DATE = .*$/m)[0] +
      SERIAL_SRC.match(/^const WB_PREVIOUS = .*$/m)[0].replace(r[0], r[1]) + '\n' +
      pageFunction('app/serial/core.js', 'versionDay') + pageFunction('app/serial/core.js', 'versionNoteShow') + 'versionNoteShow();')(
      { getItem: function () { return null; } },
      { getElementById: function (id) { return id === 'versionNote' ? note : msg; }, createElement: function () { return {}; },
        createTextNode: function (t) { return { textContent: t }; } });
    return [note.hidden, msg.textContent];
  });
} catch (e) { noteText = 'the note threw: ' + e; }
check('the note above the editor gives the day of this version and of the earlier one, here and in a dated copy', noteText, [
  [false, 'This is a new version, of ' + dayEn + '. If something goes wrong in it, the version of 14 November 2026 is still there, with your files.'],
  [false, 'This is the version of ' + dayEn + ', kept here as it was. If something goes wrong in it, the version of 14 November 2026 is still there, with your files.']]);

report('html');
