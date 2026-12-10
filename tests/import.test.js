// Export and Import (app/main/editor.js), without a page.
//
// The EXPORT / IMPORT and OPEN LOCAL FILE sections of app/main/editor.js are
// read with one direct eval, here, where the engine's names are in scope, on a
// page made of plain objects: the dialog's box and message, the note above the
// editor and the live region beside it, My files as a list and a FileReader
// that reads at once (or fails, for a file the browser cannot read). The
// readers of Export's form and of Intel HEX are checked line by line, then what
// an Import loads and where it starts, the note and what a screen reader hears,
// Export's text, Export and Import again on every example program, a .hex or
// .bin from Browse and from Open, and Open's other files, which do not go to
// memory. Step (app/main/sim.js), F9 (bpToggleHere, app/main/editor.js) and
// "Open file here…" (app/files/dirs.js) are read the same way, each one function.

function readFile(path) {
  if (IS_JXA) {
    ObjC.import('Foundation');
    var s = $.NSString.alloc.initWithContentsOfFile(path);
    return s ? ObjC.unwrap(s) : null;
  }
  try { return require('fs').readFileSync(path, 'utf8'); } catch (e) { return null; }
}

// === The page ===
var EL = {};
function el(id) {
  if (!EL[id]) EL[id] = { id: id, value: '', textContent: '', hidden: true, title: '', style: {}, files: [] };
  return EL[id];
}
document.getElementById = function (id) { return id === 'ed' ? __ed : el(id); };
var closed = 0;
function closeSettings286() { closed++; }
// The second live region's wait (importNote): kept here, and run by runTimers.
var timers = {}, timerId = 0;
function setTimeout(f) { timers[++timerId] = f; return timerId; }
function clearTimeout(id) { delete timers[id]; }
function runTimers() { var t = timers; timers = {}; Object.keys(t).forEach(function (k) { t[k](); }); }
function stopRun() { running = false; }
// My files and the tabs, for Open (app/files/core.js and tree.js on the page)
var dynamicFiles = [], tabsOpened = [], asked = [];
function syncActiveTab() {}
function mineRoot() { return null; }
// fsSource (app/files/store.js): no name opened here is an example's or a page file's.
function fsSource(key) { return undefined; }
function fileTwin(root, name) { var l = name.toLowerCase(); return dynamicFiles.find(function (f) { return f.name.toLowerCase() === l; }) || null; }
function addDynamicFile(name, content) { dynamicFiles.push({ name: name, content: content }); }
function openFileInTab(name) { tabsOpened.push(name); }
function confirm(q) { asked.push(q); return true; }
// A file: a name and its text, or its bytes for a .bin. The reader gives the
// text as the browser would after decoding it. One the browser cannot read
// (unreadable) gives an error event instead, and nothing if no one listens.
function aFile(name, text, bytes) {
  return { name: name, text: text, bytes: bytes, size: bytes ? bytes.length : text.length };
}
var reads = [];
function FileReader() {}
FileReader.prototype.readAsText = function (f) { reads.push('text'); if (f.unreadable) { if (this.onerror) this.onerror({}); } else this.onload({ target: { result: f.text } }); };
FileReader.prototype.readAsArrayBuffer = function (f) { reads.push('buffer'); if (f.unreadable) { if (this.onerror) this.onerror({}); } else this.onload({ target: { result: (f.bytes || new Uint8Array(0)).buffer } }); };

// nameClean (app/files/core.js) and FD_MAX_SIZE (app/files/folder.js) as the page has them.
var FILES_CORE = readFile(TEST_ROOT + '/app/files/core.js'), FOLDER = readFile(TEST_ROOT + '/app/files/folder.js');
eval(FILES_CORE.slice(FILES_CORE.indexOf('function nameClean('), FILES_CORE.indexOf('\n}\n', FILES_CORE.indexOf('function nameClean(')) + 3));
eval('var FD_MAX_SIZE = ' + /const FD_MAX_SIZE = ([^;]+);/.exec(FOLDER)[1] + ';');

var MAIN = readFile(TEST_ROOT + '/app/main/editor.js');
var IMP = eval(MAIN.slice(MAIN.indexOf('// === EXPORT / IMPORT ==='), MAIN.indexOf('// === UNDO / REDO ===')) +
  '\n;({ span: function () { return importSpan; } })');

// === Helpers ===
function rec(type, addr, data, sumOff) {
  var b = [data.length, (addr >> 8) & 255, addr & 255, type].concat(data), s = 0;
  b.forEach(function (x) { s += x; });
  b.push((-s + (sumOff || 0)) & 255);
  return ':' + b.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16).toUpperCase(); }).join('');
}
var EOF = ':00000001FF', D3 = [0xB8, 0x34, 0x12];
function J() { return Array.prototype.slice.call(arguments).join('\n'); }
function h4(v) { return hex16(v); }
// What a reader gives, in short: the error, or "offset=byte ..." and the start.
function got(text) {
  var r = hexImportBytes(text);
  if (r.error) return r.error;
  return r.bytes.map(function (x) { return h4(x[0]) + '=' + hex8(x[1]); }).join(' ') + (r.start != null ? ' start ' + h4(r.start) : '');
}
var scrolled = [];
el('importNote').scrollIntoView = function (o) { scrolled.push(o.block); };
function freshPage() {
  __log = []; scrolled = []; closed = 0; reads = []; dynamicFiles.length = 0; tabsOpened.length = 0; asked.length = 0;
  el('hexMsg').textContent = ''; el('hexMsg').hidden = true; el('hexIn').value = '';
  el('importNote').hidden = true; el('importNoteMsg').textContent = '';
}
// Pastes a text into the box and presses Load Hex.
function loadText(text) {
  freshPage();
  el('hexIn').value = text;
  loadHexImport();
  var say0 = el('importSay').textContent;   // before the wait
  runTimers();
  return { log: __log.join(' | '), msg: el('hexMsg').hidden ? '' : el('hexMsg').textContent, ip: h4(IP), say0: say0 };
}
function segBytes() { return mem.slice(0x800, 0x10800); }
function sameBytes(a, b) { for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return a.length === b.length; }

// === Intel HEX ===
check('a data record and the end record', got(J(rec(0, 0x100, D3), EOF)), '0100=B8 0101=34 0102=12');
check('a wrong checksum is refused with its line', got(J(rec(0, 0x100, D3), rec(0, 0x103, [0x90], 1), EOF)), 'Line 2: the checksum is wrong.');
check('a record longer or shorter than its count is refused',
  [got(J(rec(0, 0x100, D3).replace(/^:03/, ':02').slice(0, -2) + 'FF', EOF)).slice(0, 37), got(J(':0401000' + '0B83412FA', EOF))],
  ['Line 1: the record says 2 bytes of da', 'Line 1: the record says 4 bytes of data and has 3.']);
check('a record with one byte too many is refused (the count says 2)', got(':02010000B8341210'), 'Line 1: the record says 2 bytes of data and has 3.');
check('one byte of data is "1 byte" (it said "1 bytes")', got(':01010000B8341A'), 'Line 1: the record says 1 byte of data and has 2.');
check('an extended address record of 1 byte and a start address record of 3 are refused (they gave a base and a start of garbage)',
  [got(J(rec(2, 0, [0x80]), rec(0, 0x100, D3), EOF)), got(J(rec(0, 0x100, D3), rec(3, 0, [0, 0, 1]), EOF))],
  ['Line 1: an extended address record has 2 bytes of data.', 'Line 2: a start address record has 4 bytes of data.']);
check('nothing after the end record is read; the end record may be left out',
  [got(J(rec(0, 0x100, D3), EOF, rec(0, 0x200, [0x90]))), got(rec(0, 0x100, D3))], ['0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12']);
check('an end record with data is refused', got(J(rec(0, 0x100, D3), rec(1, 0, [0xAA]))), 'Line 2: an end record (01) has no data.');
check('another record type is refused', got(J(rec(0, 0x100, D3), rec(6, 0, [1]), EOF)), 'Line 2: record type 06 is not one of Intel HEX.');
check('a wrong line after the first record is refused with its line', got(J(rec(0, 0x100, D3), '0108: 90', EOF)), 'Line 2: not an Intel HEX record (a colon, then two hex digits a byte).');
check('lower case, CRLF, CR alone, blank and comment lines, spaces before',
  [got(rec(0, 0x100, D3).toLowerCase() + '\r\n' + EOF), got(rec(0, 0x100, D3) + '\r' + EOF + '\r'), got(J('; made by hand', '', '  ' + rec(0, 0x100, D3), '// end', EOF))],
  ['0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12']);
// A file of offsets: no extended address other than 0.
check('with no extended address, an address is an offset in 0080', got(J(rec(4, 0, [0, 0]), rec(0, 0x300, D3), EOF)), '0300=B8 0301=34 0302=12');
check('in a file of offsets a record may not run past FFFF (with 04 = 0000 too)',
  [got(J(rec(0, 0xFFFE, [1, 2, 3, 4]), EOF)), got(J(rec(4, 0, [0, 0]), rec(0, 0xFFFE, [1, 2, 3, 4]), EOF))],
  ['Line 1: the record runs past FFFF, the end of segment 0080.', 'Line 2: the record runs past FFFF, the end of segment 0080.']);
check('in a file of offsets, 03 0000:0300 and 05 00000300 start at 0300, 03 0070:0300 at 0200',
  [got(J(rec(0, 0x300, D3), rec(3, 0, [0, 0, 3, 0]), EOF)), got(J(rec(0, 0x300, D3), rec(5, 0, [0, 0, 3, 0]), EOF)), got(J(rec(0, 0x200, D3), rec(3, 0, [0, 0x70, 3, 0]), EOF))],
  ['0300=B8 0301=34 0302=12 start 0300', '0300=B8 0301=34 0302=12 start 0300', '0200=B8 0201=34 0202=12 start 0200']);
// A file with an extended address other than 0: places in memory.
check('02 0090: offset 0000 is 0080:0100', got(J(rec(2, 0, [0, 0x90]), rec(0, 0, D3), EOF)), '0100=B8 0101=34 0102=12');
check('04 0001: offset 0000 is 0080:F800', got(J(rec(4, 0, [0, 1]), rec(0, 0, D3), EOF)), 'F800=B8 F801=34 F802=12');
check('under 02 a record wraps in its segment, as the specification says', got(J(rec(2, 0, [0, 0x80]), rec(0, 0xFFFE, [1, 2, 3, 4]), EOF)), 'FFFE=01 FFFF=02 0000=03 0001=04');
check('under 04 it does not: 10800 is outside', got(J(rec(4, 0, [0, 1]), rec(0, 0x07FE, [1, 2, 3, 4]), EOF)),
  'Line 2: address 10800 is outside segment 0080 (00800 to 107FF), where Import loads. In a file with an extended address other than 0, every address is a place in memory.');
check('under 04 0000, in a file of places, a record that crosses 0FFFF goes on at 10000 (0080:F800), not at 00000',
  got(J(rec(4, 0, [0, 1]), rec(4, 0, [0, 0]), rec(0, 0xFFFE, [1, 2, 3, 4]), EOF)), 'F7FE=01 F7FF=02 F800=03 F801=04');
check('04 0000 then 04 0001: bytes that follow in memory load in order (they went to FFF8 and F800)',
  got(J(rec(4, 0, [0, 0]), rec(0, 0xFFF8, [1, 2, 3, 4, 5, 6, 7, 8]), rec(4, 0, [0, 1]), rec(0, 0, [9, 10, 11, 12, 13, 14, 15, 16]), EOF)),
  'F7F8=01 F7F9=02 F7FA=03 F7FB=04 F7FC=05 F7FD=06 F7FE=07 F7FF=08 F800=09 F801=0A F802=0B F803=0C F804=0D F805=0E F806=0F F807=10');
check('02 0080 then 02 0000: the word for 0000:0008 is refused (it went to 0080:0008)',
  got(J(rec(2, 0, [0, 0x80]), rec(0, 0x100, D3), rec(2, 0, [0, 0]), rec(0, 8, [0, 1]), EOF)),
  'Line 4: address 00008 is outside segment 0080 (00800 to 107FF), where Import loads. In a file with an extended address other than 0, every address is a place in memory.');
check('a start address in such a file is a place in memory: 05 00000900 and 03 0000:0900 are 0100 (they gave 0900)',
  [got(J(rec(2, 0, [0, 0x80]), rec(0, 0x100, D3), rec(5, 0, [0, 0, 9, 0]), EOF)), got(J(rec(2, 0, [0, 0x80]), rec(0, 0x100, D3), rec(3, 0, [0, 0, 9, 0]), EOF))],
  ['0100=B8 0101=34 0102=12 start 0100', '0100=B8 0101=34 0102=12 start 0100']);
check('a start address outside the segment says it is the start address',
  got(J(rec(0, 0x100, D3), rec(3, 0, [0, 0x10, 0, 0]), EOF)), 'Line 2: the start address 00100 is outside segment 0080 (00800 to 107FF).');
check('two start addresses that differ are refused; the same one twice is not',
  [got(J(rec(0, 0x100, D3), rec(3, 0, [0, 0, 1, 0]), rec(3, 0, [0, 0, 1, 2]), EOF)), got(J(rec(0, 0x100, D3), rec(3, 0, [0, 0, 1, 0]), rec(5, 0, [0, 0, 1, 0]), EOF))],
  ['Line 3: a second start address, 0102, after 0100.', '0100=B8 0101=34 0102=12 start 0100']);
check('records of no data only: nothing found', got(J(rec(0, 0x100, []), EOF)), 'No bytes found: the Intel HEX records hold no data.');
// Which form: a text is Intel HEX when its first line is a record.
check('a colon and a word, or a short colon line, first: Export\'s form, as before Intel HEX',
  [got(J(':notes', '0100: B8 34 12')), got(J(':0100', '0100: B8 34 12'))], ['0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12']);
check('with no first record, a later one is skipped as a line of Export\'s form', got(J('0100: B8 34 12', rec(0, 0x200, [0x90]))), '0100=B8 0101=34 0102=12');
check('no row and a first line with a colon: named as a wrong record (a space in it, a comment after it, a colon alone)',
  [got(J(rec(0, 0x100, D3).replace('0100', '01 00'), EOF)), got(J(rec(0, 0x100, D3) + ' ; mov ax', EOF)), got(J(':', EOF))],
  ['Line 1: not an Intel HEX record (a colon, then two hex digits a byte).', 'Line 1: not an Intel HEX record (a colon, then two hex digits a byte).',
   'Line 1: not an Intel HEX record (a colon, then two hex digits a byte).']);

// === Export's form ===
check('rows, comments, the start line', got(J('; workbench86 dump, segment 0080', '; rows of zeros left out', '; start 0302', '0300: B0 80 2A // x', '0308: 90 ; y')),
  '0300=B0 0301=80 0302=2A 0308=90 start 0302');
check('a row with a wrong byte is refused (it was left out, and its program ran without it)',
  got(J('0100: B8 34 1 00 00 00 00 00', '0108: 90 90 90 90 90 90 90 F4')), 'Line 1: 1 is not a byte: a row holds bytes of two hex digits (0100: B8 34 12).');
check('so are an address of another form and a row with no colon',
  [got(J('0108: 90', '10000: B8')), got(J('0100h: B8')), got(J('0x0100: MOV AX,1')), got('0080:0100: B8 34 12'), got(J('0100 B8 34 12', '0108: 90'))],
  ['Line 2: 10000 is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: 0100h is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: 0x0100 is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: 0080:0100 is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: 0100 has no colon after it: a row has one after its address (0100: B8 34 12).']);
check('bytes after a mistyped address, after none, or in a comment after an address are refused (they were skipped, and the program ran without them)',
  [got(J('O100: B8 34 12', '0108: F4')), got(J('01 00: B8', '0108: F4')), got(J(': B8 34 12', '0108: F4')), got(J('0100; B8 34 12', '0108: F4')), got(J('0100 // B8', '0108: F4'))],
  ['Line 1: O100 is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: 01 00 is not an address: a row starts with up to four hex digits (0100: B8 34 12).',
   'Line 1: a row starts with its address, before the colon (0100: B8 34 12).',
   'Line 1: 0100 has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100 has no colon after it: a row has one after its address (0100: B8 34 12).']);
check('an address with another mark for its colon, or with no colon and then hex words, is refused (the row was skipped, and the program ran without it)',
  [got(J('0100. B8 34 12', '0108: F4')), got(J('0100, B8 34 12', '0108: F4')), got(J('0100 - B8 34 12', '0108: F4')), got(J('0100= B8 34 12', '0108: F4')),
   got(J('0100.B8 34 12', '0108: F4')), got(J('0100 B8 34 1', '0108: F4')), got(J('0100 B834 12', '0108: F4')), got(J('0100. B8', '0108. F4')),
   got(J('0100: 90', '0101\uFF1A F4'))],
  ['Line 1: 0100. has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100, has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100- has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100= has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100. has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100 has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100 has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 1: 0100. has no colon after it: a row has one after its address (0100: B8 34 12).',
   'Line 2: 0101\uFF1A has no colon after it: a row has one after its address (0100: B8 34 12).']);
check('prose with a number and a mark is skipped, and so is "//" before a ";" in a comment',
  [got(J('2024. was a year', '1. Add the bytes', '10 - 20 = 30', '0100: 90')), got('0100: 90 // a; b')], ['0100=90', '0100=90']);
check('an invisible character is read as a space: a zero-width space, a joiner, a word joiner, a BOM, a direction mark (it gave "B8 is not a byte")',
  [got('0100: B8\u200B 34 12'), got('0100: B8\u200D34\u2060 12'), got('\uFEFF0100: B8 34 12\u200E'), got(J(rec(0, 0x100, D3) + '\u200B', EOF))],
  ['0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12', '0100=B8 0101=34 0102=12']);
check('bytes alone are not a row: a readmemh line, an assembler DB line',
  [got(J('B8 34 12', '0108: F4')), got(J('ORG 100H', 'DB 12'))],
  ['Line 1: B8 34 12 is not a row: a row starts with its address and a colon (0100: B8 34 12).',
   'Line 2: DB 12 is not a row: a row starts with its address and a colon (0100: B8 34 12).']);
check('a row past FFFF is refused (it went on at 0000); one that ends at FFFF is not',
  [got('FFFC: 01 02 03 04 05'), got('FFFC: 01 02 03 04')], ['Line 1: the row runs past FFFF, the end of segment 0080.', 'FFFC=01 FFFD=02 FFFE=03 FFFF=04']);
check('a second start that differs is refused', got(J('; start 0100', '0100: 90', '; start 0200')), 'Line 3: a second start, 0200, after 0100.');
check('the start line in any case, after ; or //, with a comment after it; a comment that starts with the word is a comment',
  [got(J('; START 0300', '0300: F4')), got(J('; start 0300 ; main', '0300: F4')), got(J('  ;start 0300 // main', '0300: F4')), got(J('// start 0300', '0300: F4')),
   got(J('; start of the table', '; started', '; startup code at 0100', '0300: F4'))],
  ['0300=F4 start 0300', '0300=F4 start 0300', '0300=F4 start 0300', '0300=F4 start 0300', '0300=F4']);
check('a start line after a row is the row\'s comment', got('0100: 90 ; start 0300'), '0100=90');
check('a comment whose next word after start does not read as an address, or is a count of one or two digits and words, is a comment (some were refused, against KNOWN_ISSUES)',
  got(J('; start: add the two numbers', '; Start: a counter', '; start 2 loops', '; start: 12 bytes', '; start 2nd loop', '; start: FADE', '; start at the top', '0300: F4')), '0300=F4');
// Every form both audits of round 3 named, and more: each was a comment, and
// the program started at 0100 or at its lowest row.
var NOT_START = ['; start 0300H', '; start: 0300', '; Start: 300', '; start 300h', '; start 0x300', '; start at 0300', '; start = 0300', '; start 0300 main',
  '; start 00300', '; start 10300', '; start O300', '; start 3OO', '; start 0l00', ';start0300', '; start-0300', '; start #0300', '; start $0300', '; starts 0300',
  '; start from 0300', '; start address 0300', '; starts at 0300', '; starting at 0300', '; start (0300)', '; start 0300.', '// start O300', '; startO300', '; start 100 times', '; start\uFF1A 0300'];
check('a start line of another form is refused with its line (' + NOT_START.length + ' forms)',
  NOT_START.map(function (t) { return got(J('0100: 90', t, '0300: F4')); }),
  NOT_START.map(function (t) { return 'Line 2: ' + (t.length > 20 ? t.slice(0, 20) + '\u2026' : t) + ' is not a start line: a start line is ; start and up to four hex digits (; start 0300).'; }));
check('other lines are skipped: prose, a label with an empty row, a word and a colon, a word',
  got(J('My program', 'FADE:', 'Result: see below', 'ADD', '0100 ; the start', '0100: 90')), '0100=90');
check('assembler source: a hex-named label with an instruction is refused at its line; "add: db 12" alone is a row',
  [got(J('ORG 100H', 'fade: MOV AL,1', 'HLT')), got('add: db 12')], ['Line 2: MOV is not a byte: a row holds bytes of two hex digits (0100: B8 34 12).', '0ADD=DB 0ADE=12']);
check('a text with no row', [got(''), got('No program assembled.')], ['No bytes found. Use the form Export writes (0100: B8 34 12) or Intel HEX records.', 'No bytes found. Use the form Export writes (0100: B8 34 12) or Intel HEX records.']);

// === What an Import loads, and where it starts ===
var r = loadText(J(rec(0, 0x100, D3), rec(0, 0x100, D3), EOF));
check('the same record twice is 3 bytes, not 6', [r.log, pLen], ['Start 0100: imported 3 bytes.', 3]);
r = loadText(J('0300: B0 80', '0200: 01'));
check('no start given and nothing at 0100: the lowest row', [r.ip, r.log], ['0200', 'Start 0200: imported 3 bytes.']);
r = loadText(J('00F0: AA', '0300: B0 80', '0100: 00'));
check('a byte at 0100: there, also with a row below it', r.ip, '0100');
r = loadText(J('0200:', '0300: B0 80'));
check('a row with no bytes is not where it starts', r.ip, '0300');
r = loadText(J('; start 0301', '0100: 00', '0300: B0 80'));
check('Export\'s start line wins', r.ip, '0301');
r = loadText(J(rec(2, 0, [0, 0x80]), rec(0, 0xFFFE, [1, 2, 3, 4]), EOF));
check('a record that wraps starts at its first byte, not in its middle', r.ip, 'FFFE');
r = loadText(J(rec(0, 0x300, D3), rec(3, 0, [0, 0, 3, 1]), EOF));
check('an Intel HEX start address; the registers as after Assemble',
  [r.ip, CS, DS, SS, ES, h4(SP), FLAGS, asmLines.length, r.msg, closed], ['0301', 0x80, 0x80, 0x80, 0x80, 'FFF0', 2, 0, '', 1]);
// A screen reader hears what the note says, once: the status bar says the
// Import with its start first (a phone shows some 20 characters of it), and
// the second live region, which is not seen, the rest of the note.
check('the note says the Import, its start and what applies; the status bar says the Import and the start; the second live region the rest',
  [el('importNote').hidden, el('importNoteMsg').textContent, r.log, el('importSay').textContent],
  [false, 'Imported 3 bytes, starting at 0301. The editor\'s text and its breakpoints do not apply to them. Assemble or Reset replaces them with the editor\'s program if that assembles.',
   'Start 0301: imported 3 bytes.', 'The editor\'s text and its breakpoints do not apply to them. Assemble or Reset replaces them with the editor\'s program if that assembles.']);
check('the note is scrolled into view, as little as it takes (on a phone the page may be scrolled down to Step and Run)', scrolled, ['nearest']);
r = loadText('0100: 90 F4');
check('a start at 0100 is said too, in the note and the status bar (the status bar left it out)', [el('importNoteMsg').textContent.split('. ')[0], r.log],
  ['Imported 2 bytes, starting at 0100', 'Start 0100: imported 2 bytes.']);
loadText('0300: F4');
r = loadText('0300: F4');
var sayTwice = [r.say0, el('importSay').textContent];
r = loadText('0300: F4');
sayTwice.push(r.say0, el('importSay').textContent);
check('the second live region is emptied, then says it a moment later, so the same Import twice is read twice', sayTwice,
  ['', 'The editor\'s text and its breakpoints do not apply to it. Assemble or Reset replaces it with the editor\'s program if that assembles.',
   '', 'The editor\'s text and its breakpoints do not apply to it. Assemble or Reset replaces it with the editor\'s program if that assembles.']);
check('one byte is "it" in the note', [el('importNoteMsg').textContent, el('importSay').textContent],
  ['Imported 1 byte, starting at 0300. The editor\'s text and its breakpoints do not apply to it. Assemble or Reset replaces it with the editor\'s program if that assembles.',
   'The editor\'s text and its breakpoints do not apply to it. Assemble or Reset replaces it with the editor\'s program if that assembles.']);
running = true;
loadText('0300: F4');
check('an Import stops a Run', running, false);
// It starts its program as Reset does (resetCpu286, core/cpu/core.js): where
// that stops the last program's timer and clears its pending interrupt, so
// does an Import.
function timerNow() { return [timerValue, timerReload, timerCount, timerEnabled, irqPending]; }
function timerRun() { timerValue = 3; timerReload = 3; timerCount = 7; timerEnabled = 1; irqPending = 4; }
timerRun(); resetCpu286(0x300);
var afterReset = timerNow();
timerRun(); loadText('0300: F4');
check('an Import leaves the timer and a pending interrupt as Reset\'s resetCpu286 does', timerNow(), afterReset);
// A Step that reaches HLT (app/main/sim.js, doStep) says it as a Run does.
function piezoBack() {}
var SIM = readFile(TEST_ROOT + '/app/main/sim.js'), SIM_AT = SIM.indexOf('function doStep() {');
eval(SIM.slice(SIM_AT, SIM.indexOf('\n}\n', SIM_AT) + 3));
loadText('0100: F4');
doStep();
check('a Step that reaches HLT says "HALT. 1 instr." (it said "1 instructions executed.")', [halt, __log[__log.length - 1]], [true, 'HALT. 1 instr.']);
assemble('ORG 100H\nNOP\nNOP\nHLT');
doStep(); doStep();
genExportHex();
check('after two Steps Export still writes where the program starts, not where it is', [h4(IP), el('expOut').textContent.split('\n')[2]], ['0102', '; start 0100']);
// F9 (app/main/editor.js, bpToggleHere) while an imported program is in memory:
// the status bar, which a screen reader reads, says when the breakpoint applies.
var activeTabKey = 'bp.asm', ed = __ed;   // breakpoints: the engine's (core/cpu/core.js)
function bpToggle(line) { if (breakpoints.has(line)) breakpoints.delete(line); else breakpoints.add(line); return true; }
// sLogFit (app/render/core.js): a wide status bar shows the first, longest form.
var sLogFit = function (forms, more, err) { sLog(forms[0], err); };
var BP_AT = MAIN.indexOf('function bpToggleHere() {');
eval(MAIN.slice(BP_AT, MAIN.indexOf('\n}\n', BP_AT) + 3));
__ed.value = 'ORG 100H\nNOP\nHLT'; __ed.selectionStart = 9;
loadText('0100: 90 F4');
bpToggleHere(); var f9 = [__log[__log.length - 1]];
bpToggleHere(); f9.push(__log[__log.length - 1]);
assemble('ORG 100H\nNOP\nHLT');
bpToggleHere(); f9.push(__log[__log.length - 1]);
check('F9 over an imported program says the breakpoint applies after Assemble or Reset; removed, or after an Assemble, as before', f9,
  ['Breakpoint on line 2 set (1 in all). It applies after Assemble or Reset.', 'Breakpoint on line 2 removed (none left).', 'Breakpoint on line 2 set (1 in all).']);
breakpoints.clear();
r = loadText(J('0100: B8 34 1'));
check('a refused text changes nothing outside the dialog', [r.msg, r.log, el('importNote').hidden], ['Line 1: 1 is not a byte: a row holds bytes of two hex digits (0100: B8 34 12).', '', true]);
loadText('0300: F4');
var aRes = assemble('ORG 100H\nNOP\nHLT');
runTimers();
check('an Assemble over an imported program says it is gone, in the note and in the second live region',
  [aRes.ok, el('importNote').hidden, el('importNoteMsg').textContent, el('importSay').textContent],
  [true, false, 'The imported program is no longer in memory: the editor\'s program is in its place. Import it again to run it.',
   'The imported program is no longer in memory: the editor\'s program is in its place. Import it again to run it.']);
var dataOver = [];
['ORG 100H\nDB 1,2,3', 'ORG 100H\nDW 1234H'].forEach(function (src) { loadText('0300: F4'); assemble(src); dataOver.push(el('importNoteMsg').textContent); });
check('a program of data alone over it is the editor\'s program in its place, DB or DW', dataOver,
  ['The imported program is no longer in memory: the editor\'s program is in its place. Import it again to run it.',
   'The imported program is no longer in memory: the editor\'s program is in its place. Import it again to run it.']);
loadText('0300: F4');
assemble('; nothing yet');
check('an Assemble of a text with no program over it (Reset with no tab open) says memory is empty', [el('importNoteMsg').textContent, mem[0x800 + 0x300]],
  ['The imported program is no longer in memory: there was no program to assemble in its place, so memory is empty. Import it again to run it.', 0]);
assemble('ORG 100H\nHLT');
check('the next Assemble takes the note away, and the second live region says nothing', [el('importNote').hidden, el('importSay').textContent], [true, '']);
// The page (index.html): the note's close button is not a second "Dismiss"
// beside the error banner's (nor beside the new version note's), the second
// live region is polite, and the page
// around the editor is not a main landmark around the editor's own
// (app/ui/keyboard-nav.js), as it was in v4.
var HTML = readFile(TEST_ROOT + '/index.html'), names = HTML.match(/class="error-banner-close"[^>]*aria-label="[^"]*"/g).map(function (b) { return /aria-label="([^"]*)"/.exec(b)[1]; });
check('index.html: three close buttons with three names, the second live region, no main landmark around the editor\'s',
  [names.length, new Set(names).size === names.length, /<div class="sr-only" id="importSay" aria-live="polite"><\/div>/.test(HTML), (HTML.match(/role="main"/g) || []).length],
  [3, true, true, 0]);
loadText('0300: F4');
assemble('ORG 100H\nMOV AL,\nHLT');
check('a failed Assemble (and so Reset) keeps the imported program and its note, which says so', [IP, mem[0x800 + 0x300], el('importNote').hidden, el('importNoteMsg').textContent],
  [0x300, 0xF4, false, 'Imported 1 byte, starting at 0300. The editor\'s text and its breakpoints do not apply to it. Assemble or Reset replaces it with the editor\'s program if that assembles.']);

// === Export ===
function exportSrc(src) {
  var res = assemble(src);
  if (!res.ok) return 'does not assemble: ' + res.log;
  genExportHex();
  return el('expOut').textContent;
}
function exportOf(file) { return exportSrc(readFile(TEST_ROOT + '/examples/' + file)); }
var HEAD = '; workbench86 dump, segment 0080\n; zero rows left out (start kept)\n';
check('PA01: what it is, where it starts, its rows', exportOf('assignments/pa01-subtract-byte.asm'),
  HEAD + '; start 0300\n0300: B0 80 2A 06 00 10 A2 00 \n0308: 20 BB 00 00 B4 04 CD 28 \n');
check('rows start at a multiple of 8; a DW counts its two bytes; data alone is a program (it gave "No program assembled.")',
  [exportSrc('ORG 103H\nHLT'), exportSrc('ORG 100H\nHLT\nORG 107H\nDW 1234H'), exportSrc('ORG 100H\nDB 1,2,3'), exportSrc('ORG 100H\nX EQU 5'), exportSrc('')],
  [HEAD + '; start 0103\n0100: 00 00 00 F4 00 00 00 00 \n', HEAD + '; start 0100\n0100: F4 00 00 00 00 00 00 34 \n0108: 12 00 00 00 00 00 00 00 \n',
   HEAD + '; start 0100\n0100: 01 02 03 00 00 00 00 00 \n', 'No program assembled.', 'No program assembled.']);
check('Assemble refuses a line that runs past FFFF, the end of the segment (it put its bytes at 1080:0000, which Export left out)',
  [assemble('ORG 0FFFEH\nMOV AX,1234H\nHLT').log, assemble('ORG 0FFFFH\nDW 1234H').log, assemble('ORG 0FFFFH\nDB 1\nHLT').log],
  ['ERR: Line 2: This line runs past FFFF, the end of segment 0080: it starts at FFFE and has 3 bytes',
   'ERR: Line 2: This line runs past FFFF, the end of segment 0080: it starts at FFFF and has 2 bytes',
   'ERR: Line 3: This line starts after FFFF, the end of segment 0080']);
check('so does an ORG past FFFF (ORG 10000H put the program at 0000), while ORG -1 is still FFFFH; more than 64 KB of data is said once, not as a line past FFFF',
  [assemble('ORG 10000H\nHLT').log, assemble('ORG 0FFFFH+2\nDB 1').log, assemble('ORG -1\nDB 1').ok, assemble('DB 40000 DUP (0)\nDB 30000 DUP (0)\nHLT').log],
  ['ERR: Line 1: This ORG is past FFFF, the end of segment 0080: it gives 10000H', 'ERR: Line 1: This ORG is past FFFF, the end of segment 0080: it gives 10001H', true,
   'ERR: Line 2: The DB and DW lines make more than 64 KB of data in all']);
assemble('ORG 0FFF8H\nDB 1,2,3,4,5,6,7\nHLT');
mem[0x10800] = 0xAA;   // 1080:0000, the byte after the segment
genExportHex();
check('a program that ends at FFFF: Export ends with row FFF8, and has no row 0000', [el('expOut').textContent.split('\n').slice(2).join('\n')],
  ['; start FFF8\nFFF8: 01 02 03 04 05 06 07 F4 \n']);
mem[0x10800] = 0;
check('the heading says what the dump is', el('expHead').textContent, 'Hex dump of the assembled program, code and data:');
check('Hello serial keeps "T!" after its code (row 0120)', /\n0120: 54 21 00 /.test(exportOf('hardware/hw-hello-serial.asm')), true);
check('PA27 keeps its BUFFER at ORG 2000H', /\n2000: 4E 4F 20 49 4E 54 00 00 \n/.test(exportOf('assignments/pa27-display-interrupts.asm')), true);
// Every example: Export, then Import of that text, gives Assemble's memory and
// start, and Export after it gives the same text.
var MANIFEST = JSON.parse(readFile(TEST_ROOT + '/examples/manifest.json')), rtBad = [];
MANIFEST.forEach(function (e) {
  var res = assemble(readFile(TEST_ROOT + '/examples/' + e.file));
  if (!res.ok) { rtBad.push(e.file + ' does not assemble'); return; }
  var img = segBytes(), ip = IP;
  genExportHex();
  var t1 = el('expOut').textContent;
  loadText(t1);
  genExportHex();
  if (!sameBytes(segBytes(), img) || IP !== ip || el('expOut').textContent !== t1) rtBad.push(e.file);
});
check(MANIFEST.length + ' examples: Export and Import give the same memory, start and text', rtBad, []);
check('after an Import the heading says so', el('expHead').textContent, 'Hex dump of the imported program:');
// A start address and a first row of zeros come back.
loadText(J(rec(0, 0x100, D3), rec(3, 0, [0, 0x80, 1, 2]), EOF));
genExportHex();
var t3 = el('expOut').textContent;
loadText(t3);
check('an Intel HEX start address comes back from Export (it came back as 0100)', [t3.split('\n')[2], h4(IP)], ['; start 0102', '0102']);
var zeros = new Uint8Array(24); zeros[16] = 0xF4;
freshPage(); importFile(aFile('z.bin', null, zeros), true); genExportHex();
var t4 = el('expOut').textContent;
loadText(t4);
check('a .bin whose first row is zeros comes back at 0100 (it came back at 0110)', [t4, h4(IP)],
  [HEAD + '; start 0100\n0100: 00 00 00 00 00 00 00 00 \n0110: F4 00 00 00 00 00 00 00 \n', '0100']);
var full = new Uint8Array(0x10000 - 0x100); full[full.length - 1] = 0x77;
freshPage(); importFile(aFile('max.bin', null, full), true);
mem[0x10800] = 0xAA;   // 1080:0000, the byte after the segment
genExportHex();
var t5 = el('expOut').textContent.split('\n');
check('Export stops at FFFF: no row 0000 from the next segment', [t5[t5.length - 2], el('expOut').textContent.indexOf('\n0000:') < 0], ['FFF8: 00 00 00 00 00 00 00 77 ', true]);
mem[0x10800] = 0;

// === A file from Browse and from Open ===
freshPage(); el('hexIn').value = '0100: 90 90 F4';
importFile(aFile('p.bin', null, new Uint8Array([0xB8, 0x34, 0x12, 0xF4])), true);
check('a .bin: its bytes from 0100, read as bytes', [h4(IP), mem[0x900], mem[0x903], reads, __log.join()], ['0100', 0xB8, 0xF4, ['buffer'], 'Start 0100: imported 4 bytes from p.bin.']);
check('a .bin leaves the text typed in the box (it was emptied)', el('hexIn').value, '0100: 90 90 F4');
freshPage(); el('hexIn').value = 'typed'; importFile(aFile('big.bin', null, new Uint8Array(0x10000 - 0xFF)), true);
check('a .bin over 65,280 bytes is refused in the dialog, the box as it was',
  [el('hexMsg').textContent, el('hexIn').value, reads], ['big.bin: larger than the 65,280 bytes from 0100 to the end of the segment.', 'typed', []]);
freshPage(); importFile(aFile('E.BIN', null, new Uint8Array(0)), true);
check('an empty .BIN is refused', el('hexMsg').textContent, 'E.BIN: the file is empty.');
freshPage(); importFile(aFile('bad.hex', J(rec(0, 0x100, D3), rec(0, 0x103, [0x90], 1), EOF)), true);
check('a refused text file shows its text and the line', [el('hexMsg').textContent, el('hexIn').value.slice(0, 9)], ['bad.hex: Line 2: the checksum is wrong.', ':03010000']);
freshPage(); importFile({ name: 'huge.txt', size: FD_MAX_SIZE + 1, text: '' }, true);
check('a text file over 1 MB is refused before it is read', [el('hexMsg').textContent, reads], ['huge.txt: too large to import (over 1 MB).', []]);
var ipNow = IP;
freshPage(); el('hexIn').value = 'typed'; importFile({ name: 'locked.hex', size: 30, unreadable: true }, true);
var noRead = [el('hexMsg').textContent, el('hexIn').value];
freshPage(); importFile({ name: 'locked.bin', size: 4, unreadable: true }, true);
noRead.push(el('hexMsg').textContent, IP === ipNow);
check('a file the browser cannot read is named in the dialog, nothing loaded (it said nothing)', noRead,
  ['locked.hex: the file could not be read.', 'typed', 'locked.bin: the file could not be read.', true]);
// Open (openLocalFile): .hex and .bin go to memory, any case, also with an
// invisible mark after the name; other files go to My files, as before.
function openIt(f, dir) { freshPage(); var input = { files: [f], value: 'C:\\fakepath\\' + f.name }; openLocalFile(input, dir); return input; }
openIt(aFile('P.HEX', J(rec(0, 0x300, D3), EOF)));
check('Open with P.HEX: to memory, not to My files', [h4(IP), __log.join(), dynamicFiles.length, tabsOpened.length], ['0300', 'Start 0300: imported 3 bytes from P.HEX.', 0, 0]);
assemble('ORG 100H\nHLT');
check('an Assemble after it names the file in the note', el('importNoteMsg').textContent,
  'The imported program (P.HEX) is no longer in memory: the editor\'s program is in its place. Import it again to run it.');
openIt(aFile('p.bin\u200F', null, new Uint8Array([0x90, 0xF4])));
check('Open with p.bin and a right-to-left mark: its bytes, not text in My files', [reads, h4(IP), mem[0x901], dynamicFiles.length], [['buffer'], '0100', 0xF4, 0]);
var oldIP = IP;
openIt(aFile('p.hex', J(rec(0, 0x300, D3), EOF)), 'lab3');
check('"Open file here…" with a .hex: refused, nothing loaded, nothing in the folder',
  [__log.join(), IP === oldIP, dynamicFiles.length, reads], ['ERR: p.hex holds a program\'s bytes, which go to memory, not to a folder: load it with Open or with Import.', true, 0, []]);
// "Open file here…" (app/files/dirs.js, openFileHere): the chooser it makes.
var DIRS = readFile(TEST_ROOT + '/app/files/dirs.js'), DIRS_AT = DIRS.indexOf('function openFileHere(');
eval(/const OPEN_TYPES = [^;]+;/.exec(FOLDER)[0].replace('const', 'var'));
eval(DIRS.slice(DIRS_AT, DIRS.indexOf('\n}\n', DIRS_AT) + 3));
var chooser = null;
document.createElement = function (tag) {
  chooser = { tag: tag, on: {}, addEventListener: function (e, f) { this.on[e] = f; }, remove: function () {}, click: function () { this.clicked = true; } };
  return chooser;
};
document.body = { appendChild: function () {} };
openFileHere('lab3');
check('"Open file here…" offers the files of My files, not .hex and .bin', [chooser.type, chooser.accept, chooser.clicked], ['file', '.asm,.inc,.c,.cpp,.py,.java,.go,.txt,.md', true]);
freshPage(); chooser.files = [aFile('q.hex', J(rec(0, 0x300, D3), EOF))]; chooser.on.change();
check('and a .hex chosen there anyway is refused', [__log.join(), dynamicFiles.length], ['ERR: q.hex holds a program\'s bytes, which go to memory, not to a folder: load it with Open or with Import.', 0]);
openIt({ name: 'locked.hex', size: 30, unreadable: true });
var openNoRead = [__log.join()];
openIt({ name: 'locked.asm', size: 30, unreadable: true });
openNoRead.push(__log.join(), dynamicFiles.length);
check('Open with a file the browser cannot read says so in the status bar (it said nothing)', openNoRead,
  ['ERR: locked.hex: the file could not be read.', 'ERR: locked.asm: the file could not be read.', 0]);
var exportText = '; workbench86 hex dump\n0300: B0 80 2A 06 00 10 A2 00 \n';
openIt(aFile('prog.txt', exportText));
check('Open with a .txt of Export\'s text: to My files, as before', [dynamicFiles.map(function (f) { return f.name + '=' + f.content.length; }), tabsOpened, __log.join(), IP === 0x100], [['prog.txt=' + exportText.length], ['prog.txt'], 'Opened: prog.txt', true]);
openIt(aFile('lab.asm', 'ORG 100H\r\nHLT\r\n'), 'lab3');
check('Open file here with an .asm: into the folder, CRLF read as LF', [dynamicFiles.map(function (f) { return f.name + '=' + JSON.stringify(f.content); }), __log.join()], [['lab3/lab.asm="ORG 100H\\nHLT\\n"'], 'Opened: lab3/lab.asm']);

report('import');
