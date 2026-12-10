// grader/grade.js from the command line: the folders, the files, the CSV and
// the feedback. Node only; under osascript this suite checks nothing.

if (!IS_JXA) (function () {
  var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
  var tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb86-grader-'));
  try {
    var test = TEST_ROOT + '/grader/examples/pa10-compare-with-7f/assignment.test.json';
    var good = fs.readFileSync(TEST_ROOT + '/examples/assignments/pa10-compare-with-7f.asm', 'utf8');
    var bad = fs.readFileSync(TEST_ROOT + '/tests/grader/pa10-compare-with-7f/signed-compare.asm', 'utf8');
    var subs = path.join(tmp, 'subs'), out = path.join(tmp, 'out');
    fs.mkdirSync(subs);
    var put = function (name, text) { fs.mkdirSync(path.dirname(path.join(subs, name)), { recursive: true }); fs.writeFileSync(path.join(subs, name), text); };
    put('Ayşe.asm', good);
    put('Ayçe.asm', bad);
    put('a:b/x.asm', good);           // a folder with one file; ':' cannot be in a feedback file name
    put('a_b.asm', bad);              // ...so these two would clash
    put('veli.asm', good);
    put('veli.asm.txt', bad);         // one student, two files
    put('Can.asm', good);
    put('can.asm.txt', bad);          // the same student on a disk that ignores case (a Mac)
    put('=x.asm', good);              // a formula in a spreadsheet
    put('bos.asm', '');
    fs.mkdirSync(path.join(subs, 'klasor', 'odev.asm'), { recursive: true });   // a folder named like a file
    put('klasor/odev2.asm', good);
    put('kilitli/odev.asm', good);
    fs.chmodSync(path.join(subs, 'kilitli'), 0o300);                    // a folder that cannot be read
    fs.symlinkSync(path.join(tmp, 'nowhere.asm'), path.join(subs, 'kayip.asm'));   // a link to nothing
    put('__MACOSX/._x.asm', 'junk');
    fs.writeFileSync(path.join(subs, 'u16.asm'), Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(good.replace(/\n/g, '\r\n'), 'utf16le')]));
    var grade = function (args) { return cp.spawnSync(process.execPath, [TEST_ROOT + '/grader/grade.js', test].concat(args), { encoding: 'utf8' }); };

    var r = grade([subs, '--out', out]);
    check('cli: grades the folder', r.status, 0);
    var csv = fs.readFileSync(path.join(out, 'grades.csv'), 'utf8');
    check('cli: the CSV starts with a byte order mark', csv.charCodeAt(0), 0xFEFF);
    var rows = {};
    csv.slice(1).trim().split('\n').slice(1).forEach(function (line) { var f = line.split(','); rows[f[0]] = f; });
    check('cli: one row per student, __MACOSX skipped', Object.keys(rows).sort().filter(function (k) { return k.toLowerCase() !== 'can'; }), ["'=x", 'Ayçe', 'Ayşe', 'a:b', 'a_b', 'bos', 'kayip', 'kilitli', 'klasor', 'u16', 'veli']);
    var caseBlindDisk = fs.existsSync(path.join(subs, 'CAN.ASM'));
    check('cli: Can.asm and can.asm.txt', Object.keys(rows).filter(function (k) { return k.toLowerCase() === 'can'; }).map(function (k) { return rows[k][1]; }).sort(), caseBlindDisk ? ['several_files'] : ['pass', 'wrong']);
    check('cli: an unreadable folder and a broken link are rows, not a crash', [rows['kilitli'] && rows['kilitli'][1], rows['kayip'] && rows['kayip'][1]], ['no_file', 'no_file']);
    check('cli: a folder named odev.asm is not taken for a file', rows['klasor'] && rows['klasor'][1], 'pass');
    check('cli: results', ['Ayşe', 'Ayçe', 'a:b', 'a_b', 'veli', 'bos', 'u16', "'=x"].map(function (k) { return rows[k] && rows[k][1]; }),
      ['pass', 'wrong', 'pass', 'wrong', 'several_files', 'assemble_error', 'pass', 'pass']);
    var files = fs.readdirSync(path.join(out, 'feedback')).sort();
    check('cli: a feedback file each, none overwritten', files.filter(function (f) { return f.toLowerCase().indexOf('can') !== 0; }), ['.files', 'Ayçe.txt', 'Ayşe.txt', '_x.txt', 'a_b-2.txt', 'a_b.txt', 'bos.txt', 'kayip.txt', 'kilitli.txt', 'klasor.txt', 'u16.txt', 'veli.txt']);
    check('cli: the feedback of the wrong one is its own', /wrong result/.test(fs.readFileSync(path.join(out, 'feedback', rows['Ayçe'][7]), 'utf8')), true);

    // A second run with fewer students: the old feedback goes, a file of the teacher's stays.
    fs.writeFileSync(path.join(out, 'feedback', 'notes.txt'), 'mine');
    ['Ayçe.asm', 'a_b.asm', 'bos.asm', 'veli.asm', 'veli.asm.txt', '=x.asm', 'u16.asm', 'Can.asm', 'can.asm.txt'].forEach(function (f) { fs.unlinkSync(path.join(subs, f)); });
    fs.rmSync(path.join(subs, 'klasor'), { recursive: true });
    fs.chmodSync(path.join(subs, 'kilitli'), 0o700);
    fs.rmSync(path.join(subs, 'kilitli'), { recursive: true });
    fs.unlinkSync(path.join(subs, 'kayip.asm'));
    r = grade([subs, '--out', out]);
    check('cli: the second run', r.status, 0);
    check('cli: only this run\'s feedback and the teacher\'s file', fs.readdirSync(path.join(out, 'feedback')).sort(), ['.files', 'Ayşe.txt', 'a_b.txt', 'notes.txt']);

    var inner = path.join(subs, 'eski-notlar');
    grade([subs, '--out', inner]);
    r = grade([subs, '--out', out]);
    check('cli: an earlier run\'s output folder inside the submissions is not a student', r.status === 0 && !/eski-notlar/.test(fs.readFileSync(path.join(out, 'grades.csv'), 'utf8')), true);
    check('cli: --out may not be the submissions folder', grade([subs, '--out', subs]).status, 2);
    check('cli: --out may not hold the submissions folder', grade([subs, '--out', tmp]).status, 2);
    check('cli: --check', grade(['--check']).status, 0);
    check('cli: --trials 0 on a test with cases still grades', grade([subs, '--out', out, '--trials', '0']).status, 0);
  } finally {
    try { fs.chmodSync(path.join(tmp, 'subs', 'kilitli'), 0o700); } catch (e) {}
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})();

report('grader-cli');
