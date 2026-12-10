// Folders in My files (app/files/paths.js): a file is keyed by its path, and a
// name typed in the New or Rename box is checked before it becomes one. The
// extension comes from the file's own name only, old names with a / in them show
// without their empty parts, a folder named __proto__ is only a name, and what
// Windows cannot hold is refused.

// --- the parts of a path ---------------------------------------------------
check('a plain name', [fileDir('odev1.asm'), fileBase('odev1.asm'), fileExt('odev1.asm')], ['', 'odev1.asm', 'asm']);
check('a path', [fileDir('lab3/odev1.asm'), fileBase('lab3/odev1.asm'), fileExt('lab3/odev1.asm')], ['lab3', 'odev1.asm', 'asm']);
check('a deeper path', [fileDir('a/b/c.inc'), fileBase('a/b/c.inc')], ['a/b', 'c.inc']);
check('a dot in a folder is not an extension', [fileExt('lab.3/odev1'), fileExt('lab.3/odev1.asm'), fileExt('v1.2/notes')], ['', 'asm', '']);
check('the last dot of the name', [fileExt('a.b.c'), fileExt('x/.asm'), fileExt('Makefile')], ['c', 'asm', '']);
check('old names: a / at the start', [fileDir('/x.asm'), fileBase('/x.asm')], ['', 'x.asm']);
check('old names: // in the middle', [fileDir('a//b.asm'), fileBase('a//b.asm')], ['a', 'b.asm']);
check('old names: a / at the end stays whole, at the top', [fileDir('a.b/'), fileBase('a.b/')], ['', 'a.b/']);
check('an older name as the tree shows it', [pathShown('/x.asm'), pathShown('a//b.asm'), pathShown('lab3/x.asm'), pathShown('a.b/')], ['x.asm', 'a/b.asm', 'lab3/x.asm', 'a.b/']);
check('join', [pathJoin('', 'x.asm'), pathJoin('lab3', 'x.asm'), pathJoin('a/b', 'c')], ['x.asm', 'lab3/x.asm', 'a/b/c']);
check('under', [pathUnder('lab3/x.asm', 'lab3'), pathUnder('lab3', 'lab3'), pathUnder('lab30/x.asm', 'lab3'), pathUnder('lab/x', 'lab3')], [true, true, false, false]);
check('ancestors', [pathAncestors('a/b/c.asm'), pathAncestors('c.asm'), pathAncestors('a//b/c.asm')], [['a', 'a/b'], [], ['a', 'a/b']]);
check('case is the same folder', [pathSame('Lab3', 'lab3'), pathSame('lab3', 'lab4')], [true, false]);
check('accents apart (NFD, from macOS) are the same name', [pathSame('o\u0308dev', '\u00F6dev'), pathSame('O\u0308DEV', '\u00F6dev')], [true, true]);
check('Turkish: i, I, ı and İ are one letter, as on Windows', [pathSame('Işık', 'ışık'), pathSame('İş', 'iş'), pathSame('lab1', 'LAB1'), pathSame('ılık', 'ILIK'), pathSame('isik', 'ışık')], [true, true, true, true, false]);
check('Turkish: ş and Ş, ğ and Ğ, written whole or apart (NFD)', [pathSame('Şekil', 'şekil'), pathSame('s\u0327ekil', 'Şekil'), pathSame('I\u0307z', 'iz'), pathSame('Ğ', 'g\u0306')], [true, true, true, true]);
check('folders by number', ['lab10', 'lab2', 'Lab1', 'b', 'a'].sort(pathOrder), ['a', 'b', 'Lab1', 'lab2', 'lab10']);
check('Lab5 and lab5 keep one order', [pathOrder('Lab5', 'lab5') < 0, pathOrder('lab5', 'Lab5') > 0], [true, true]);

// --- a typed name ----------------------------------------------------------
function ok(s, dir) { var r = pathClean(s, dir); return r.path !== undefined ? r.path : 'ERR'; }
function err(s, dir) { return pathClean(s, dir).error !== undefined; }
check('a plain name passes', ok('odev1.asm'), 'odev1.asm');
check('a path passes', ok('lab3/odev1.asm'), 'lab3/odev1.asm');
check('\\ is /', ok('lab3\\odev1.asm'), 'lab3/odev1.asm');
check('empty parts go', [ok('/lab3//odev1.asm/'), ok('lab3/')], ['lab3/odev1.asm', 'lab3']);
check('spaces around a part go, inside stay', ok(' lab 3 / odev 1.asm '), 'lab 3/odev 1.asm');
check('nothing but slashes', [err(''), err('/'), err(' / / ')], [true, true, true]);
check('. and .. are refused', [err('./x.asm'), err('../x.asm'), err('a/../x.asm'), err('..')], [true, true, true, true]);
check('Windows characters are refused', [err('a:b.asm'), err('a*.asm'), err('a?.asm'), err('"a".asm'), err('a<b>.asm'), err('a|b.asm'), err('c:/x.asm')], [true, true, true, true, true, true, true]);
check('device names are refused, with any extension, in any part', [err('con'), err('CON.asm'), err('nul.tar.gz'), err('lab3/aux.asm'), err('com1/x.asm'), err('lpt9.txt'), err('com\u00B9.asm')], [true, true, true, true, true, true, true]);
check('names that only start like one pass', [ok('console.asm'), ok('com10.asm'), ok('null.asm'), ok('auxx/x.asm')], ['console.asm', 'com10.asm', 'null.asm', 'auxx/x.asm']);
check('COM0, LPT0, CONIN$ and CONOUT$ are device names too', [err('com0.asm'), err('LPT0'), err('conin$'), err('lab3/CONOUT$.txt'), ok('conin.asm')], [true, true, true, true, 'conin.asm']);
// Windows before 11 drops the spaces before the extension: nul .asm is NUL.
check('spaces before the extension do not hide a device name', [err('nul .asm'), err('CON  .txt'), err('lab3/aux .asm/x.asm'), ok('nul_ .asm'), ok('null .asm')], [true, true, true, 'nul_ .asm', 'null .asm']);
check('and the refusal names the device', pathClean('nul .asm').error, 'nul .asm: NUL is a device name on Windows. Choose another name.');
check('a dot at either end is refused', [err('.gizli/x.asm'), err('lab3./x.asm'), err('x.'), err('.asm')], [true, true, true, true]);
check('marks that turn text around go', ok('odev4\u202Emsa.c'), 'odev4msa.c');
check('control characters go', ok('od\u0007ev\u0000.asm'), 'odev.asm');
check('characters that take no room go', [ok('lab3\u200B/x.asm'), ok('\uFEFFa\u2060b\u200C.asm'), ok('a\u200Db.asm')], ['lab3/x.asm', 'ab.asm', 'ab.asm']);
check('a joiner inside an emoji stays', ok('\uD83D\uDC68\u200D\uD83D\uDCBB.asm'), '\uD83D\uDC68\u200D\uD83D\uDCBB.asm');
check('NFC: a decomposed name is stored composed', ok('o\u0308dev.asm'), '\u00F6dev.asm');
check('Turkish letters pass', ok('ödev çalışma/şekil-ğüı İ.asm'), 'ödev çalışma/şekil-ğüı İ.asm');
var part100 = new Array(97).join('x') + '.asm';
check('a name of 100 characters passes, 101 not', [ok(part100) === part100, err('y' + part100)], [true, true]);
check('8 folders deep pass, 9 not', [ok('1/2/3/4/5/6/7/8/x.asm') !== 'ERR', err('1/2/3/4/5/6/7/8/9/x.asm')], [true, true]);
check('a folder: 8 parts pass, 9 not', [ok('1/2/3/4/5/6/7/8', true) !== 'ERR', err('1/2/3/4/5/6/7/8/9', true)], [true, true]);
var long = ['a', 'b', 'c'].map(function (c) { return new Array(80).join(c); }).join('/') + '/x.asm';
check('a path of more than 240 characters is refused', [long.length > 240, err(long)], [true, true]);
check('the error says why', pathClean('a:b').error.indexOf(': * ? " < > |') > 0, true);

// --- a name for New and Rename: .asm, counted in the limits -----------------
function asm(s) { var r = pathAsm(s); return r.path !== undefined ? r.path : r.error; }
check('.asm when there is no extension, not after a dot in a folder', [asm('odev1'), asm('lab3/odev1'), asm('lab.3/odev1'), asm('notes.md')], ['odev1.asm', 'lab3/odev1.asm', 'lab.3/odev1.asm', 'notes.md']);
check('96 characters and .asm make 100 and pass; 97 do not, and the refusal says the .asm did it', [asm(new Array(97).join('x')).length, asm('lab3/' + new Array(98).join('x'))], [100, 'A name can have at most 100 characters, the .asm it gets included: this name has 97, and .asm makes 101.']);
var near = ['a', 'b', 'c'].map(function (c) { return new Array(79).join(c); }).join('/') + '/xx';   // 239 characters
check('a path the .asm takes over 240 says so; one over by itself does not', [near.length, asm(near), asm(near + 'xx')], [239, 'A path can have at most 240 characters, the .asm it gets included: this path has 239, and .asm makes 243.', 'A path can have at most 240 characters.']);
// A name a message shows: cut in the middle to 120 characters, its start and
// its end kept.
var said = pathClean(new Array(200001).join('.') + 'b.asm').error, colon = pathClean('a:' + new Array(200001).join('z') + '.asm').error;
check('a long refused name is shown cut in the middle, with its start and its extension', [said.length, /^\.{70}…\.+b\.asm: a name cannot start or end with a dot\.$/.test(said), colon.length, /^a:z+…z+\.asm: a name cannot have/.test(colon), pathSay('x.asm'), pathSay(new Array(122).join('y')).length], [160, true, 154, true, 'x.asm', 120]);
check('the cut does not split an emoji', /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(pathSay(new Array(101).join('\uD83D\uDE00')) + pathSay('a' + new Array(101).join('\uD83D\uDE00'))), false);

// --- a name from a zip that the boxes would refuse ---------------------------
check('a device name gets _ after it', [pathFix('aux.asm'), pathFix('CON'), pathFix('nul.tar.gz'), pathFix('com0.asm')], ['aux_.asm', 'CON_', 'nul_.tar.gz', 'com0_.asm']);
check('a device name with spaces before its extension gets _ after the device', [pathFix('nul .asm'), pathFix('AUX  .txt'), pathFix('conin$ .asm'), pathSaveName('nul .asm')], ['nul_ .asm', 'AUX_  .txt', 'conin$_ .asm', 'nul_ .asm']);
check('Windows characters become _, dots at the ends go', [pathFix('a:b?.asm'), pathFix('x.'), pathFix('..'), pathFix(' ')], ['a_b_.asm', 'x', '', '']);
var longName = new Array(131).join('y') + '.asm';
// A run of dots or spaces inside a long name (a zip's): the time grows with the
// length, not its square. 200,000 dots took the regex before 26 s in node.
(function () {
  var dots = 'a' + new Array(200001).join('.') + 'b1.asm', gaps = 'a' + new Array(100001).join('. ') + 'b1.asm';
  var t0 = Date.now(), out = [pathFix(dots), pathFix(gaps), pathSaveName(dots), pathFix(' ..x.. ')], ms = Date.now() - t0;
  check('a long run of dots or spaces inside a name: fixed in well under a second', [out, ms < 1000], [['a.asm', 'a.asm', 'a.asm', 'x'], true]);
})();
// The New and Rename boxes: the / at the end of a pasted name and where its
// last part starts, in time that grows with the length. The regexes before took
// 4 s for 40,000 characters in JavaScriptCore, and more with each character.
(function () {
  var letters = new Array(200001).join('a') + '/b', slashes = 'x' + new Array(200001).join('/') + 'y/', back = 'lab3\\' + new Array(200001).join('\\');
  var t0 = Date.now(), out = [pathLastFrom(pathTrimSlashes(letters)), pathTrimSlashes(slashes).length, pathTrimSlashes(back), pathLastFrom(''), pathLastFrom('a/b\\c')], ms = Date.now() - t0;
  check('a long pasted name in the New or Rename box: its last part found in well under a second', [out, ms < 1000], [[200001, 200002, 'lab3', 0, 4], true]);
})();
check('a long name is cut in front of its extension', [pathFix(longName).length, pathFix(longName).slice(-4), pathClean(pathFix(longName)).path === pathFix(longName)], [100, '.asm', true]);

// --- a folder that moves ------------------------------------------------------
check('a folder moves with its files and folders', pathMoveDir(['lab3/a.asm', 'lab3/alt/b.asm'], 'lab3', 'x/lab4'), {paths: ['x/lab4/a.asm', 'x/lab4/alt/b.asm'], clash: null});
check('older names that would get one path: the move is refused', [pathMoveDir(['a/b.asm', 'a//b.asm'], 'a', 'c'), pathMoveDir(['lab3/x.asm', '/lab3/x.asm'], 'lab3', 'lab4').clash], [{paths: ['c/b.asm', 'c/b.asm'], clash: [0, 1]}, [0, 1]]);
check('a folder with Işık.asm and ışık.asm cannot move', pathMoveDir(['ders/Işık.asm', 'ders/ışık.asm'], 'ders', 'ders2').clash, [0, 1]);
check('names that are one on Windows and macOS: refused too', [pathMoveDir(['lab3/Odev.asm', 'lab3/ok.asm', 'lab3/odev.ASM'], 'lab3', 'lab4').clash, pathMoveDir(['lab3/\u00F6.asm', 'lab3/o\u0308.asm'], 'lab3', 'lab4').clash], [[0, 2], [0, 1]]);

// --- a free name -----------------------------------------------------------
function takenOf(list) { return function (n) { return list.indexOf(n) >= 0; }; }
check('a free name stays', pathUnique('x.asm', takenOf([])), 'x.asm');
check('-2 before the extension', pathUnique('x.asm', takenOf(['x.asm'])), 'x-2.asm');
check('-3 when -2 is taken', pathUnique('x.asm', takenOf(['x.asm', 'x-2.asm'])), 'x-3.asm');
check('in a folder', pathUnique('lab3/x.asm', takenOf(['lab3/x.asm'])), 'lab3/x-2.asm');
check('a dot in the folder is not the extension', pathUnique('lab.3/odev1', takenOf(['lab.3/odev1'])), 'lab.3/odev1-2');
check('a name with no extension', pathUnique('Makefile', takenOf(['Makefile'])), 'Makefile-2');
check('a name that starts with a dot', pathUnique('a/.asm', takenOf(['a/.asm'])), 'a/.asm-2');

// --- the name a download and a zip give a file -------------------------------
check('a download name: .asm when there is no extension', [pathSaveName('Odev1'), pathSaveName('Makefile'), pathSaveName('x.'), pathSaveName('.hidden')], ['Odev1.asm', 'Makefile.asm', 'x.asm', 'hidden.asm']);
check('a download name: as it is, or made safe as a zip makes it', [pathSaveName('odev1.asm'), pathSaveName('notes.md'), pathSaveName('aux.asm'), pathSaveName('a:b.asm'), pathSaveName('...')], ['odev1.asm', 'notes.md', 'aux_.asm', 'a_b.asm', '_.asm']);
check('a download name is one Load files from a zip takes back', ['x.', '.hidden', 'Odev1', 'aux.asm', 'a:b.asm'].map(function (n) { return pathClean(pathSaveName(n)).path === pathSaveName(n) && fileExt(pathSaveName(n)) !== ''; }), [true, true, true, true, true]);

// --- folders that are one on Windows and macOS --------------------------------
function foldOf(dirs, kept, files) { var out = []; pathFoldNames(dirs, kept, files).forEach(function (v, k) { out.push(k + '=' + v); }); return out.sort(); }
check('one spelling each: nothing to fold', foldOf(['lab1', 'lab2', 'lab1/sub'], [], ['lab1/a.asm']), []);
check('the spelling kept first wins, so a case-only rename stands', foldOf(['Lab3', 'lab3'], ['lab3'], ['Lab3/x.asm', 'Lab3/y.asm']), ['lab3=lab3']);
check('kept in both spellings: the one kept first', foldOf(['Lab8', 'lab8'], ['lab8', 'Lab8'], ['Lab8/a.asm']), ['lab8=lab8']);
check('kept in neither: the one most files are in', foldOf(['LAB1', 'Lab1', 'lab1'], [], ['Lab1/a.asm', 'Lab1/b.asm', 'lab1/c.asm', 'LAB1/d.asm']), ['lab1=Lab1']);
check('as many files: the one that sorts first', foldOf(['Lab1', 'lab1'], [], ['Lab1/b.asm', 'lab1/odev.asm']), ['lab1=Lab1']);
check('files deeper in count for the folder', foldOf(['a', 'A', 'a/x', 'A/x'], [], ['a/x/1.asm', 'a/x/2.asm', 'A/3.asm']), ['a=a']);
check('a folder with its accents apart (NFD, from macOS) is one with its NFC twin, named in NFC', foldOf(['Cafe\u0301', 'Caf\u00E9'], [], ['Cafe\u0301/a.asm', 'Cafe\u0301/b.asm', 'Caf\u00E9/c.asm']), ['caf\u00E9=Caf\u00E9']);
check('ı, I, İ and i are one letter: one folder', foldOf(['Iş', 'iş'], [], ['Iş/a.asm', 'iş/b.asm']), ['iş=Iş']);
check('each level on its own', foldOf(['Lab1', 'lab1', 'Lab1/Sub', 'lab1/sub'], ['lab1/sub'], []), ['lab1/sub=sub', 'lab1=Lab1']);

// --- the tree --------------------------------------------------------------
var t = pathTree([['lab3/a.asm', 'A'], ['b.asm', 'B'], ['lab3/alt/c.asm', 'C'], ['__proto__/p.asm', 'P'], ['constructor/q.asm', 'Q'], ['/x.asm', 'X'], ['a.b/', 'AB']], ['bos', 'lab3/bos']);
check('files at the top keep their order', t.files, ['B', 'X', 'AB']);
check('folders in order, empty ones too', pathSubdirs(t).map(function (n) { return n.name; }), ['__proto__', 'bos', 'constructor', 'lab3']);
var lab3 = t.dirs.get('lab3');
check('a folder: its files, its folders, its path', [lab3.files, pathSubdirs(lab3).map(function (n) { return n.path; }), lab3.dirs.get('alt').files], [['A'], ['lab3/alt', 'lab3/bos'], ['C']]);
check('__proto__ and constructor are folders like others', [t.dirs.get('__proto__').files, t.dirs.get('constructor').files, Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted')], [['P'], ['Q'], false]);
check('no folders: one level, nothing else', (function () { var r = pathTree([['a.asm', 1], ['b.asm', 2]], []); return [r.files, r.dirs.size]; })(), [[1, 2], 0]);

report('paths');
