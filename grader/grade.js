#!/usr/bin/env node
// workbench86 grader, for the teacher. Grades every submission in a folder
// against one assignment's test, on the teacher's computer: students get no
// "check" button in the page.
//
//   node grader/grade.js <assignment.test.json> <submissions-folder> [options]
//   node grader/grade.js <assignment.test.json> --check
//
// A submission is an .asm file in the folder (the student's name is the file
// name) or a folder with one .asm file in it (the student's name is the
// folder's; folders inside it are not searched). Writes grades.csv and one
// feedback text per student into <submissions-folder>-grades/, or into --out.
// The feedback files an earlier run wrote (listed in feedback/.files) are
// deleted first, so it holds this run's only; other files there are kept.
//
// Options:
//   --out <folder>    where to write the CSV and the feedback
//   --seed <n>        the random inputs' seed (default: the test's)
//   --trials <n>      how many random inputs (default: the test's)
//   --check           only check the test and the solution, grade nobody
//
// Every run starts in a fresh copy of the engine (tests/stubs.js, the core/
// files listed in tests/engine-files.txt, and grader/runner.js), so no run
// sees what another left behind.

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const G = require('./check.js');

const ROOT = path.join(__dirname, '..');
// The engine without a page: the tests' stubs for the browser, core/ in the
// order tests/run.sh loads it, then grader/runner.js.
const ENGINE = ['tests/stubs.js']
  .concat(fs.readFileSync(path.join(ROOT, 'tests/engine-files.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean))
  .concat(['grader/runner.js']);
// A run gets 20 s plus 20 microseconds a step (one step takes about 4 here);
// longer, and it is cut off and counted as a timeout.
function runMs(steps) { return 20000 + Math.ceil(steps / 50); }

function usage(msg) {
  if (msg) console.error(msg + '\n');
  console.error('Usage: node grader/grade.js <assignment.test.json> <submissions-folder> [--out <folder>] [--seed <n>] [--trials <n>]\n' +
    '       node grader/grade.js <assignment.test.json> --check');
  process.exit(2);
}

function parseArgs(argv) {
  const a = { files: [] };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--check') a.check = true;
    else if (x === '--out' || x === '--seed' || x === '--trials') {
      if (i + 1 >= argv.length) usage(x + ' needs a value');
      a[x.slice(2)] = argv[++i];
    } else if (x === '-h' || x === '--help') usage();
    else if (x.startsWith('--')) usage('Unknown option ' + x);
    else a.files.push(x);
  }
  for (const k of ['seed', 'trials']) {
    if (a[k] !== undefined) {
      if (!/^\d+$/.test(a[k])) usage('--' + k + ' takes a whole number');
      a[k] = Number(a[k]);
    }
  }
  if (a.trials > 100000) usage('--trials is at most 100000');
  return a;
}

function readText(file) { return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); }
// A student's file: UTF-8, or UTF-16 with its byte order mark (Notepad's
// "Unicode"). null when it is not text.
function readSubmission(file) {
  let b = fs.readFileSync(file);
  if ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF)) { if (b.length % 2) b = b.slice(0, -1); }
  let s;
  if (b[0] === 0xFF && b[1] === 0xFE) s = b.slice(2).toString('utf16le');
  else if (b[0] === 0xFE && b[1] === 0xFF) { const c = Buffer.from(b.slice(2)); c.swap16(); s = c.toString('utf16le'); }
  else s = b.toString('utf8').replace(/^\uFEFF/, '');
  return s.indexOf('\0') >= 0 ? null : s;
}

function makeRunner() {
  const code = ENGINE.map(f => '// ' + f + '\n' + readText(path.join(ROOT, f))).join('\n;\n');
  const script = new vm.Script(code, { filename: 'workbench86-engine.js' });
  return function run(src, plan) {
    const ctx = vm.createContext({});
    script.runInContext(ctx);
    ctx.__src = src;
    ctx.__plan = JSON.stringify(plan);
    const ms = runMs(plan.steps || 100000);
    try {
      return JSON.parse(vm.runInContext('JSON.stringify(graderRun(__src, JSON.parse(__plan)))', ctx, { timeout: ms }));
    } catch (e) {
      if (/timed out/.test(e.message)) return { status: 'timeout', message: 'It did not end within ' + Math.round(ms / 1000) + ' s.', steps: 0, outputs: [] };
      return { status: 'fault', message: 'exception: ' + e.message, steps: 0, outputs: [] };
    }
  };
}

// [{id, file}] or [{id, error}], sorted by id. skip: the output folder, when
// it is inside the submissions folder.
function findSubmissions(dir, spec, skip) {
  const out = [];
  const ASM = /\.asm(\.txt)?$/i, stray = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.name === '__MACOSX') continue;   // a Mac's zip leaves __MACOSX
    const full = path.join(dir, ent.name);
    let st;
    try { st = fs.statSync(full); }
    catch (e) {   // a link to nothing, or no permission: a row, so the student is not lost
      const row = { id: ent.name.replace(ASM, ''), error: 'no_file', message: ent.name + ' ' + why(e, full) };
      if (ASM.test(ent.name)) out.push(row); else stray.push(row);   // veli (a stray link) beside veli.asm is not a second file of veli
      continue;
    }
    if (skip && st.isDirectory() && inside(skip, full)) continue;   // the output folder, or a folder that holds it
    if (st.isDirectory() && isFile(path.join(full, 'grades.csv')) && isFile(path.join(full, 'feedback', '.files'))) continue;   // an earlier run's output
    // Notepad's "x.asm.txt" is taken as x.asm.
    if (st.isFile() && ASM.test(ent.name)) out.push({ id: ent.name.replace(ASM, ''), file: full });
    else if (st.isDirectory()) {
      let names;
      try { names = fs.readdirSync(full); }
      catch (e) { out.push({ id: ent.name, error: 'no_file', message: 'The folder ' + why(e, full) }); continue; }
      const unreadable = names.filter(f => ASM.test(f) && !f.startsWith('.') && !isFile(path.join(full, f)) && !isDir(path.join(full, f)))
        .map(f => { try { fs.statSync(path.join(full, f)); return f + ' cannot be read'; } catch (e) { return f + ' ' + why(e, path.join(full, f)).replace(/\.$/, ''); } });
      const all = names.filter(f => ASM.test(f) && !f.startsWith('.') && isFile(path.join(full, f)));
      let asm = all;
      if (spec.submission && all.length > 1) asm = all.filter(f => f.toLowerCase() === spec.submission.toLowerCase());
      if (asm.length === 1) out.push({ id: ent.name, file: path.join(full, asm[0]) });
      else if (!all.length) {
        const sub = fs.readdirSync(full, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('.')).map(e => e.name);
        out.push({ id: ent.name, error: 'no_file', message: (unreadable.length ? 'In the folder, ' + unreadable.join('; ') : 'There is no .asm file in the folder') + (sub.length ? ' (folders inside it are not searched: ' + sub.join(', ') + ')' : '') + '.' });
      }
      else if (!asm.length) out.push({ id: ent.name, error: 'no_file', message: 'The folder has no ' + spec.submission + '; it has ' + all.join(', ') + '.' });
      else out.push({ id: ent.name, error: 'several_files', message: 'The folder has more than one .asm file (' + asm.join(', ') + '), and the grader cannot tell which to grade.' });
    }
  }
  const same1 = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();
  for (const r of stray) if (!out.some(s => same1(s.id, r.id))) out.push(r);
  // veli.asm and veli.asm.txt side by side: one student, two files. Where
  // the disk does not tell Ali from ali (a Mac, Windows), neither do we.
  const ci = caseBlind(dir);
  const byId = new Map();
  for (const s of out) {
    const k = ci ? s.id.normalize('NFC').toLowerCase() : s.id.normalize('NFC'), was = byId.get(k);
    if (!was) { byId.set(k, s); continue; }
    const files = [was, s].map(x => x.file ? path.basename(x.file) : x.id);
    byId.set(k, { id: was.id, error: 'several_files', message: 'There are several files for this student: ' + files.join(', ') + '.' });
  }
  return [...byId.values()].sort((x, y) => x.id.localeCompare(y.id));
}

// Why a file or folder cannot be read, in words.
function why(e, p) {
  let link = false;
  try { link = fs.lstatSync(p).isSymbolicLink(); } catch (x) {}
  if (link && e.code === 'ENOENT') return 'is a link to something that is not there.';
  if (e.code === 'EACCES' || e.code === 'EPERM') return 'cannot be read: no permission to read it.';
  if (e.code === 'ELOOP') return 'is a link that leads round in a circle.';
  if (e.code === 'EISDIR') return 'is a folder, not a file.';
  if (e.code === 'ENOTDIR' || (link && e.code === 'ENOENT')) return 'is a link to something that is not there.';
  return 'cannot be read (' + (e.code || e.message) + ').';
}
function isFile(p) { try { return fs.statSync(p).isFile(); } catch (e) { return false; } }
function isDir(p) { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } }
// Does this folder's disk ignore the case of names? Tried on a name in it.
function caseBlind(dir) {
  const swap = n => n.replace(/[A-Za-z]/g, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase());
  let names;
  try { names = fs.readdirSync(dir); } catch (e) { return false; }
  for (const name of names.filter(n => /[A-Za-z]/.test(n)).slice(0, 20)) {
    let a;
    try { a = fs.lstatSync(path.join(dir, name)); } catch (e) { continue; }
    try { const b = fs.lstatSync(path.join(dir, swap(name))); return a.ino === b.ino && a.dev === b.dev; }
    catch (e) { if (e.code === 'ENOENT') return false; }
  }
  return false;
}
// a is b or inside it, also when the names differ only in case on a Mac.
function real(p) { try { return fs.realpathSync.native(p); } catch (e) { return path.resolve(p); } }
function inside(a, b) {
  const ra = real(a), rb = real(b);
  return ra === rb || ra.startsWith(rb.endsWith(path.sep) ? rb : rb + path.sep);
}
function csvField(v) {
  let s = String(v === undefined || v === null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // a spreadsheet must not read it as a formula
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
// A file name for the student's feedback: the name as it is, without the
// characters a file system refuses. Two students whose names give the same
// file (Ali and ali on a Mac) get ali.txt and ali-2.txt.
function feedbackNames(ids) {
  const used = new Set();
  return ids.map(id => {
    const base = (id.normalize('NFC').replace(/[\/\\:*?"<>|\x00-\x1f]/g, '_').replace(/^[.=+\-@]+/, '_') || '_').slice(0, 120);
    let name = base, n = 1;
    while (used.has(name.toLowerCase())) name = base + '-' + (++n);
    used.add(name.toLowerCase());
    return name + '.txt';
  });
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.files.length) usage();
  const testFile = path.resolve(args.files[0]);
  let spec;
  try { spec = G.parseSpec(readText(testFile)); }
  catch (e) { console.error('The test cannot be used: ' + path.basename(testFile) + ': ' + e.message); process.exit(2); }
  const solFile = path.resolve(path.dirname(testFile), spec.solution);
  if (!fs.existsSync(solFile)) { console.error('The test cannot be used: the solution is missing: ' + solFile); process.exit(2); }
  let solution;
  try { solution = readText(solFile); }
  catch (e) { console.error('The test cannot be used: the solution ' + path.basename(solFile) + ' ' + why(e, solFile)); process.exit(2); }
  const seed = args.seed !== undefined ? args.seed : spec.seed;
  const trials = G.makeTrials(spec, seed, args.trials);
  if (!trials.length) usage('With --trials 0 this test has nothing to run: it has no fixed cases.');
  const run = makeRunner();
  const cache = {};

  // The teacher's solution against the test's own cases and every trial.
  const self = G.gradeProgram(spec, solution, solution, run, { trials, cache, shrink: false });
  if (self.specErrors.length || self.result !== 'pass') {
    console.error('The test cannot be used:');
    (self.specErrors.length ? self.specErrors : [G.summary(spec, self)]).slice(0, 5).forEach(m => console.error('  ' + m));
    process.exit(1);
  }
  console.log(spec.title + ': the solution passes ' + self.casesTotal + ' case(s) and ' + self.randomTotal + ' random input(s) (seed ' + seed + ').');
  G.stepsWarnings(spec).concat(G.floorWarnings(spec, trials, cache), G.spreadWarnings(spec, trials, cache)).forEach(w => console.log('Warning: ' + w + '.'));
  const note = G.stepsNote(spec);
  if (note) console.log('Note: ' + note + '.');
  if (args.check) return;

  if (args.files.length < 2) usage('Give the submissions folder, or --check.');
  const subDir = path.resolve(args.files[1]);
  if (!fs.existsSync(subDir) || !fs.statSync(subDir).isDirectory()) usage('Not a folder: ' + subDir);
  const outDir = path.resolve(args.out || subDir.replace(/[\\/]+$/, '') + '-grades');
  if (inside(subDir, outDir)) usage('--out must not be the submissions folder or a folder around it.');
  const fbDir = path.join(outDir, 'feedback');
  fs.mkdirSync(fbDir, { recursive: true });
  if (inside(subDir, outDir)) usage('--out must not be the submissions folder or a folder around it.');
  // The files an earlier run wrote are listed in .files; only those are deleted.
  const list = path.join(fbDir, '.files');
  let old = 0;
  if (fs.existsSync(list)) {
    for (const f of fs.readFileSync(list, 'utf8').split('\n')) {
      if (f && !f.includes('/') && !f.includes('\\') && fs.existsSync(path.join(fbDir, f))) { fs.unlinkSync(path.join(fbDir, f)); old++; }
    }
  }

  const rows = [['student', 'result', 'cases_passed', 'cases_total', 'random_passed', 'random_total', 'seed', 'feedback', 'detail']];
  const counts = {};
  const subs = findSubmissions(subDir, spec, outDir);
  const names = feedbackNames(subs.map(s => s.id));
  const tty = process.stderr.isTTY;
  if (!subs.length) console.log('No submissions found in ' + subDir);
  subs.forEach((s, k) => {
    if (tty) process.stderr.write('\rGrading ' + (k + 1) + ' of ' + subs.length + ' ');
    let v;
    const none = { casesPassed: 0, casesTotal: spec.cases.length, randomPassed: 0, randomTotal: trials.length - spec.cases.length };
    if (s.error) v = { result: s.error, message: s.message, casesPassed: 0, casesTotal: 0, randomPassed: 0, randomTotal: 0 };
    else {
      try {   // one file that cannot be read or graded is its own row; the others go on
        let src;
        try { src = readSubmission(s.file); }
        catch (e) { throw Object.assign(new Error(path.basename(s.file) + ' ' + why(e, s.file)), { unreadable: true }); }
        v = src === null ? Object.assign({ result: 'assemble_error', message: 'The file is not text (' + path.basename(s.file) + ').' }, none)
          : G.gradeProgram(spec, src, solution, run, { trials, cache });
      } catch (e) {
        v = e.unreadable ? { result: 'no_file', message: e.message, casesPassed: 0, casesTotal: 0, randomPassed: 0, randomTotal: 0 }
          : Object.assign({ result: 'fault', message: 'The grader could not grade this file: ' + e.message }, none);
      }
    }
    counts[v.result] = (counts[v.result] || 0) + 1;
    rows.push([s.id, v.result, v.casesPassed, v.casesTotal, v.randomPassed, v.randomTotal, seed, names[k], G.summary(spec, v)]);
    fs.writeFileSync(path.join(fbDir, names[k]), G.feedback(spec, v, seed));
  });
  if (tty) process.stderr.write('\r\x1b[K');
  fs.writeFileSync(list, names.join('\n') + '\n');
  // With a byte order mark, so Excel reads the Turkish letters as UTF-8.
  fs.writeFileSync(path.join(outDir, 'grades.csv'), '\uFEFF' + rows.map(r => r.map(csvField).join(',')).join('\n') + '\n');
  if (old) console.log('Replaced the feedback of an earlier run (' + old + ' file(s)) in ' + fbDir + '.');
  console.log(subs.length + ' submission(s): ' + Object.keys(counts).sort().map(k => counts[k] + ' ' + k).join(', ') + '.');
  console.log('Written: ' + path.join(outDir, 'grades.csv') + ' and feedback/');
}

main();
