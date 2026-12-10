// workbench86 grader: the test definition, the inputs and the verdict.
//
// No engine and no files here, so the same file works in Node (grader/grade.js
// requires it) and in a page (a plain script; it sets WB86Grader). It is given a
// run(src, plan) function that runs one program once, the way grader/runner.js
// does, and returns what runner.js returns.
//
// What is compared, as Nordvall Forsberg proposed: only the outputs the test
// names (registers, memory from an address or label, the PAT display text, the
// OUT writes to chosen ports). SP, IP and everything else are ignored, so a
// student who gets the right result another way passes. Every input is tried
// with fixed cases and with random values from a seeded generator; the
// teacher's solution runs on the same inputs and its outputs are the expected
// ones. A failing random input is made as small as it can be before reporting.
//
// Every case and random input runs twice: once with AX..BP and the flags at 0,
// once with seeded random values in AX..BP and in CF, PF, AF, ZF, SF and OF,
// as the board may leave them. DF, IF and TF stay as the loader sets them.
//
// Programs that use the board's devices get a timeline of events (a key, an
// object near or far, the potentiometer, an interrupt request) at times in ms,
// and are compared on what they drive: the OUT writes, the levels on Port 1
// and Port 2, the motor's DAC, each change with its time. The order and the
// values must match; each duration (from the change before, or from the last
// event before the solution's change, on either side of the solution's
// answer) within the test's tolerance. Before
// anyone is graded, the solution itself must pass when all its times are that
// much longer or shorter, so the solution's own timing, a little off, does
// not fail.

(function (root) {
  'use strict';

  var FORMAT = 'workbench86-test/1';
  var REG8 = ['AL', 'AH', 'BL', 'BH', 'CL', 'CH', 'DL', 'DH'];
  var REG16 = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP'];
  var FLAGS = ['CF', 'PF', 'AF', 'ZF', 'SF', 'DF', 'OF'];
  var MAX_TIMEOUTS = 3;     // a program that loops for ever is not run on every random input
  var SHRINK_RUNS = 300;    // the most runs of the student's program spent making a failing input smaller
  var MODELLED_PORTS = [0x8C, 0x90, 0x92];   // IN from these reads the simulator's devices (core/io/ports.js)
  var CLOCKS = [6, 8, 10, 12.5, 16];         // MHz, the choices of the page's clock
  var MAX_MS = 600000;                       // ten minutes of the board's time
  var START_FLAGS = 0x08D5;                  // CF PF AF ZF SF OF: the flags a run may start with set
  var MAX_STEPS = 10000000;                  // the most instructions of one run
  var MIN_CLOCKS = 2;                        // the fewest clocks an 80286 instruction takes (core/cpu/timing.js)
  var TIMELINE_TRIALS = 5;                   // random trials of a test with a timeline, by default: its runs are long
  var PROBE = 0.5;                           // ms: the first move of an event, to see where the solution looks; 1/16 of it, the finest
  var SPREAD = '\u0000spread ';               // the cache's key of a probe's verdict, for the trials with the same inputs and events
  var HINT = '\u0000hint ';                   // and of what a refusal says to do with react
  var MIX = '\u0000mix ';                     // and of which changes keep the solution's own time (mixInfo)
  var TIGHT = {};                             // a react the solution's own runs faster and slower fail (reactHint)
  var ORDER_FIX = 'Give the line that answers events its own output in the test: its own mask on the same lines, or its own port';
  var REACT_NEEDED = 'Give time.react: the longest a correct program may take to notice an event, e.g. its polling interval plus a margin';

  function fail(msg) { throw new Error(msg); }
  // 255, "0FFH", "0xFF" or "255".
  function num(v, what) {
    if (typeof v === 'number' && isFinite(v) && Math.floor(v) === v) return v;
    var s = String(v).trim().toUpperCase();
    if (/^-?[0-9][0-9A-F]*H$/.test(s)) return parseInt(s.slice(0, -1), 16);
    if (/^-?0X[0-9A-F]+$/.test(s)) return parseInt(s, 16);
    if (/^-?0[0-9]+$/.test(s)) fail(what + ': ' + JSON.stringify(v) + ' could be hex (as the assembler reads it) or decimal; write ' + s.replace(/^(-?)0+/, '$1') + 'H or a JSON number');
    if (/^-?[0-9]+$/.test(s)) return parseInt(s, 10);
    return fail(what + ': not a number: ' + JSON.stringify(v));
  }
  // As a student writes it: 0AAH, not AAH.
  function hex(v, digits) { var h = (v >>> 0).toString(16).toUpperCase().padStart(digits, '0'); return (/^[A-F]/.test(h) ? '0' : '') + h + 'H'; }
  function place(x) { return typeof x === 'number' ? hex(x, 4) : String(x); }

  // A field the definition does not know is an error, not ignored: "expected"
  // for "expect" would otherwise drop the values silently. Fields that start
  // with _ are the teacher's notes.
  function only(d, keys, what) {
    Object.keys(d).forEach(function (k) {
      if (k.charAt(0) === '_' || keys.indexOf(k) >= 0) return;
      var near = keys.filter(function (x) { return near1(k.toLowerCase(), x.toLowerCase()); })[0];
      fail(what + ': unknown field "' + k + '"' + (near ? ' (did you mean "' + near + '"?)' : ''));
    });
  }
  // Two names one letter apart, or one the start of the other.
  function near1(a, b) {
    if (a.indexOf(b) === 0 || b.indexOf(a) === 0) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; continue; }   // tpye, type
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  // A number that fits in the type; -1 is FFH or FFFFH.
  function fit(x, type, what) {
    var top = type === 'word' ? 0xFFFF : type === 'flag' ? 1 : 0xFF, n = num(x, what);
    if (n < 0 && type !== 'flag' && n >= -((top + 1) >> 1)) n += top + 1;   // -1..-128 in a byte
    if (n < 0 || n > top) fail(what + ': ' + x + ' does not fit in a ' + type);
    return n;
  }

  // ---- the test definition ---------------------------------------------------

  function normInput(d, k) {
    var what = 'inputs[' + k + ']';
    if (!d || typeof d !== 'object') fail(what + ' must be an object');
    only(d, ['name', 'register', 'memory', 'port', 'type', 'count', 'min', 'max', 'values', 'length', 'alphabet'], what);
    if ((d.register !== undefined) + (d.memory !== undefined) + (d.port !== undefined) > 1) fail(what + ' has more than one of register, memory and port');
    var x = { name: String(d.name || '') };
    if (d.register !== undefined) {
      x.kind = 'register'; x.reg = String(d.register).toUpperCase();
      if (REG8.indexOf(x.reg) >= 0) x.type = 'byte';
      else if (REG16.indexOf(x.reg) >= 0) x.type = 'word';
      else fail(what + ': a test can set AX, BX, CX, DX, SI, DI, BP or their halves, not ' + d.register);
      x.count = 1;
    } else if (d.memory !== undefined) {
      x.kind = 'memory'; x.at = d.memory;
      x.type = d.type || 'byte';
      if (['byte', 'word', 'string'].indexOf(x.type) < 0) fail(what + ': type is byte, word or string');
      x.count = d.count === undefined ? 1 : num(d.count, what + '.count');
      if (x.count < 1 || x.count > 4096) fail(what + ': count is 1 to 4096');
    } else if (d.port !== undefined) {
      x.kind = 'port'; x.port = fit(d.port, 'byte', what + '.port'); x.type = 'byte'; x.count = 1;
      if (MODELLED_PORTS.indexOf(x.port) >= 0) fail(what + ': the simulator itself gives what IN reads from port ' + hex(x.port, 2) + '; a test cannot set it (an event can move the potentiometer or an object)');
    } else fail(what + ' needs register, memory or port');
    var allowed = x.kind === 'memory' ? (x.type === 'string' ? ['length', 'alphabet', 'values', 'type'] : ['type', 'count', 'min', 'max', 'values']) : ['min', 'max', 'values'];
    ['type', 'count', 'min', 'max', 'values', 'length', 'alphabet'].forEach(function (f) {
      if (d[f] !== undefined && allowed.indexOf(f) < 0) fail(what + ': "' + f + '" does not apply to a ' + (x.kind === 'memory' ? x.type + ' in memory' : x.kind));
    });
    if (!x.name) x.name = x.kind === 'register' ? x.reg : x.kind === 'port' ? 'port ' + hex(x.port, 2) : place(x.at);
    var top = x.type === 'word' ? 0xFFFF : 0xFF;
    x.min = d.min === undefined ? 0 : num(d.min, what + '.min');
    x.max = d.max === undefined ? top : num(d.max, what + '.max');
    if (x.min < 0 || x.max > top) fail(what + ': min and max must be within 0..' + top);
    if (x.min > x.max) fail(what + ': min (' + x.min + ') is larger than max (' + x.max + ')');
    if (d.values !== undefined) {
      if (!Array.isArray(d.values) || !d.values.length) fail(what + '.values must be a list');
      x.values = d.values.map(function (v) { return x.type === 'string' ? checkValue(x, String(v), what + '.values') : fit(v, x.type, what + '.values'); });
    }
    if (x.type === 'string') {
      var len = d.length === undefined ? [0, 16] : d.length;
      if (!Array.isArray(len) || len.length !== 2) fail(what + '.length is [shortest, longest]');
      x.length = [num(len[0], what + '.length'), num(len[1], what + '.length')];
      if (x.length[0] < 0 || x.length[0] > x.length[1] || x.length[1] > 1000) fail(what + '.length must be 0..1000');
      x.alphabet = d.alphabet === undefined ? null : String(d.alphabet);
      if (x.alphabet !== null && !x.alphabet.length) fail(what + '.alphabet is empty');
      if (x.alphabet !== null && /[^\x01-\xFF]/.test(x.alphabet)) fail(what + '.alphabet: only characters 01H..FFH (a 0 would end the string)');
    }
    return x;
  }

  function normOutput(d, k) {
    var what = 'outputs[' + k + ']';
    if (!d || typeof d !== 'object') fail(what + ' must be an object');
    only(d, ['name', 'register', 'memory', 'type', 'count', 'prefill', 'after', 'display', 'ports', 'lines', 'mask', 'dac'], what);
    if ((d.register !== undefined) + (d.memory !== undefined) + (d.display !== undefined) + (d.ports !== undefined) + (d.lines !== undefined) + (d.dac !== undefined) > 1) fail(what + ' has more than one of register, memory, display, ports, lines and dac');
    var x = { name: String(d.name || '') };
    if (d.register !== undefined) {
      x.kind = 'register'; x.reg = String(d.register).toUpperCase();
      if (REG8.indexOf(x.reg) >= 0) x.type = 'byte';
      else if (REG16.indexOf(x.reg) >= 0 || x.reg === 'SP') x.type = 'word';
      else if (FLAGS.indexOf(x.reg) >= 0) x.type = 'flag';
      else fail(what + ': unknown register ' + d.register);
    } else if (d.memory !== undefined) {
      x.kind = 'memory'; x.at = d.memory; x.type = d.type || 'byte';
      if (['byte', 'word', 'string'].indexOf(x.type) < 0) fail(what + ': type is byte, word or string');
      x.count = d.count === undefined ? (x.type === 'string' ? 256 : 1) : num(d.count, what + '.count');
      if (x.count < 1 || x.count > 4096) fail(what + ': count is 1 to 4096');
      x.prefill = d.prefill === undefined ? 'random' : d.prefill;
      if (['random', 'zero', 'none'].indexOf(x.prefill) < 0) fail(what + '.prefill is random, zero or none');
      if (d.after !== undefined) {   // bytes after the output that must not change
        x.after = num(d.after, what + '.after');
        if (x.after < 1 || x.after > 256) fail(what + '.after is 1 to 256 bytes');
        if (x.prefill === 'none') fail(what + ': "after" needs a prefill, so the bytes after it hold something known');
      }
    } else if (d.display) {
      x.kind = 'display';
    } else if (d.ports !== undefined) {
      x.kind = 'ports';
      if (d.ports === 'all') x.ports = null;
      else if (Array.isArray(d.ports) && d.ports.length) x.ports = d.ports.map(function (p) { return fit(p, 'byte', what + '.ports'); });
      else fail(what + '.ports is a list of one or more ports, or "all"');
    } else if (d.lines !== undefined) {   // the levels a port drives, as the LEDs card draws them
      x.kind = 'lines'; x.port = fit(d.lines, 'byte', what + '.lines');
      if (x.port !== 0x90 && x.port !== 0x92) fail(what + '.lines is 90H (Port 1) or 92H (Port 2)');
      x.mask = d.mask === undefined ? 0xFF : fit(d.mask, 'byte', what + '.mask');
      if (!x.mask) fail(what + '.mask has no bit set: nothing would be compared');
    } else if (d.dac) {
      x.kind = 'dac';
    } else fail(what + ' needs register, memory, display, ports, lines or dac');
    ['type', 'prefill', 'after'].forEach(function (f) {
      if (d[f] !== undefined && x.kind !== 'memory') fail(what + ': "' + f + '" applies to memory outputs only');
    });
    if (d.mask !== undefined && x.kind !== 'lines') fail(what + ': "mask" applies to lines outputs only');
    if (d.count !== undefined && x.kind !== 'memory') {
      if (!isList(x)) fail(what + ': "count" applies to memory, ports, lines and dac outputs only');
      x.count = num(d.count, what + '.count');   // the first count writes or changes are compared
      if (x.count < 1 || x.count > 100000) fail(what + ': count is 1 to 100000');
    }
    if (!x.name) {
      x.name = x.kind === 'register' ? x.reg : x.kind === 'memory' ? place(x.at) : x.kind === 'display' ? 'display'
        : x.kind === 'lines' ? 'lines of ' + hex(x.port, 2) + (x.mask !== 0xFF ? ' (mask ' + hex(x.mask, 2) + ')' : '')
        : x.kind === 'dac' ? 'DAC'
        : 'OUT to ' + (x.ports ? x.ports.map(function (p) { return hex(p, 2); }).join(', ') : 'any port');
    }
    return x;
  }
  // An output that is a list of writes or changes in time.
  function isList(o) { return o.kind === 'ports' || o.kind === 'lines' || o.kind === 'dac'; }

  // A time in ms: a JSON number, 0 to MAX_MS, decimals allowed.
  function msValue(v, what) {
    if (typeof v !== 'number' || !isFinite(v)) fail(what + ' is a number of ms');
    if (v < 0 || v > MAX_MS) fail(what + ' must be 0 to ' + MAX_MS + ' ms');
    return v;
  }
  // A timeline: [{at, key|object|pot|irq|port (with value)}], sorted by time.
  function normEvents(list, what) {
    if (!Array.isArray(list)) fail(what + ' must be a list');
    return list.map(function (e, k) {
      var w = what + '[' + k + ']';
      if (!e || typeof e !== 'object' || Array.isArray(e)) fail(w + ' must be an object');
      only(e, ['at', 'key', 'object', 'pot', 'irq', 'port', 'value'], w);
      if (e.at === undefined) fail(w + ' needs "at", its time in ms');
      var x = { t: msValue(e.at, w + '.at'), n: k };
      var kinds = ['key', 'object', 'pot', 'irq', 'port'].filter(function (f) { return e[f] !== undefined; });
      if (kinds.length !== 1) fail(w + ' needs one of key, object, pot, irq and port');
      x.kind = kinds[0];
      if (e.value !== undefined && x.kind !== 'port') fail(w + ': "value" goes with port');
      if (x.kind === 'key') {   // "S" is the characters, 13 the code
        if (typeof e.key === 'number') x.codes = [fit(e.key, 'byte', w + '.key')];
        else if (typeof e.key === 'string' && e.key.length && !/[^\x01-\xFF]/.test(e.key)) x.codes = e.key.split('').map(function (c) { return c.charCodeAt(0); });
        else fail(w + '.key is a string of characters (01H..FFH) or a number (a key code)');
      } else if (x.kind === 'object') {
        if (e.object === 'near' || e.object === true) x.near = true;
        else if (e.object === 'far' || e.object === false) x.near = false;
        else fail(w + '.object is "near" or "far"');
      } else if (x.kind === 'pot') x.value = fit(e.pot, 'byte', w + '.pot');
      else if (x.kind === 'irq') {
        x.level = num(e.irq, w + '.irq');
        if (x.level === 2) fail(w + ': IR2 cannot be raised: the simulator sends it to INT 25H, not to 22H as the board does');
        if (x.level === 5 || x.level === 6) fail(w + ': IR5 and IR6 are the MUARTs\'; the timer raises IR5 itself');
        if ([0, 1, 3, 4, 7].indexOf(x.level) < 0) fail(w + '.irq is 0, 1, 3, 4 or 7');
      } else {
        x.port = fit(e.port, 'byte', w + '.port');
        if (MODELLED_PORTS.indexOf(x.port) >= 0) fail(w + ': the simulator itself gives what IN reads from port ' + hex(x.port, 2) + '; move the potentiometer or an object instead');
        if (e.value === undefined) fail(w + ' needs "value", what IN reads from the port from then on');
        x.value = fit(e.value, 'byte', w + '.value');
      }
      return x;
    }).sort(function (a, b) { return a.t - b.t || a.n - b.n; });
  }

  // Checks a parsed assignment.test.json and fills in the defaults. Throws an
  // Error that says what is wrong.
  function parseSpec(json) {
    var d = typeof json === 'string' ? JSON.parse(json) : json;
    if (!d || typeof d !== 'object') fail('the test is not a JSON object');
    if (d.format !== FORMAT) fail('format must be "' + FORMAT + '"');
    only(d, ['format', 'title', 'solution', 'submission', 'steps', 'endless', 'time', 'events', 'inputs', 'outputs', 'cases', 'random'], 'the test');
    var spec = {
      format: FORMAT,
      title: String(d.title || 'Assignment'),
      solution: String(d.solution || 'solution.asm'),
      submission: d.submission ? String(d.submission) : null,
      steps: d.steps === undefined ? 100000 : num(d.steps, 'steps'),
      stepsGiven: d.steps !== undefined,
      endless: !!d.endless
    };
    if (spec.steps < 1 || spec.steps > MAX_STEPS) fail('steps must be 1 to ' + MAX_STEPS);
    // The board's time: until (ms) is when a program that runs on is stopped
    // and read; tolerance (%) and floor (ms) how far a duration may be off;
    // react (ms) the longest a right program may take to notice an event;
    // clock (MHz) turns the 80286 clocks into time, as the page does.
    var anyEvents = d.events !== undefined || (Array.isArray(d.cases) && d.cases.some(function (c) { return c && (c.events !== undefined || c.until !== undefined); }));
    spec.time = null;
    if (d.time !== undefined || anyEvents) {
      var tm = d.time === undefined ? {} : d.time;
      if (!tm || typeof tm !== 'object' || Array.isArray(tm)) fail('time must be an object');
      only(tm, ['until', 'tolerance', 'floor', 'react', 'clock'], 'time');
      spec.time = {
        until: tm.until === undefined ? null : msValue(tm.until, 'time.until'),
        tolerance: tm.tolerance === undefined ? 10 : tm.tolerance === null ? null : num(tm.tolerance, 'time.tolerance'),
        floor: tm.floor === undefined ? 1 : msValue(tm.floor, 'time.floor'),
        clock: tm.clock === undefined ? 8 : tm.clock
      };
      spec.time.react = tm.react === undefined ? null : msValue(tm.react, 'time.react');
      if (spec.time.until === 0) fail('time.until must be more than 0 ms');
      if (spec.time.tolerance !== null && (spec.time.tolerance < 0 || spec.time.tolerance > 50)) fail('time.tolerance is 0 to 50 (%), or null to compare no durations');
      if (CLOCKS.indexOf(spec.time.clock) < 0) fail('time.clock is one of the page\'s clocks: ' + CLOCKS.join(', ') + ' (MHz)');
      if (spec.endless) fail(spec.time.until !== null ? '"endless" and time.until both say when a run ends; keep time.until'
        : '"endless" does not go with a timeline: a run that goes on for ever is stopped at time.until; give time.until instead');
    }
    spec.events = d.events === undefined ? [] : normEvents(d.events, 'events');
    if (!Array.isArray(d.inputs)) fail('inputs must be a list (it may be empty)');
    if (!Array.isArray(d.outputs) || !d.outputs.length) fail('outputs must name at least one thing to compare');
    spec.inputs = d.inputs.map(normInput);
    spec.outputs = d.outputs.map(normOutput);
    [spec.inputs, spec.outputs].forEach(function (list, i) {
      var seen = {};
      list.forEach(function (x) {
        if (x.name.charAt(0) === '_') fail((i ? 'outputs' : 'inputs') + ': the name ' + x.name + ' starts with _, which marks a note; give it a "name" that does not (a name taken from a label such as _BUF needs one too)');
        if (seen[x.name]) fail('two ' + (i ? 'outputs' : 'inputs') + ' are named ' + x.name);
        seen[x.name] = true;
      });
    });
    var r = d.random || {};
    only(r, ['trials', 'seed'], 'random');
    // A trial gets new values for the inputs, other bytes in the output memory
    // and other registers to start with, so a test with no inputs has them too.
    // A timeline's runs are long: a few by default.
    spec.trials = r.trials === undefined ? (spec.time ? TIMELINE_TRIALS : 100) : num(r.trials, 'random.trials');
    spec.seed = r.seed === undefined ? 1 : num(r.seed, 'random.seed');
    if (spec.trials < 0 || spec.trials > 100000) fail('random.trials must be 0 to 100000');
    if (!spec.trials && !(d.cases || []).length) fail('the test has no cases and no random trials: nothing would run');
    // With no tolerance the times say nothing, and a list is compared on its
    // first count writes or changes, however long the program takes for them.
    if (spec.time && spec.time.tolerance === null) {
      spec.outputs.forEach(function (o) {
        if (isList(o) && !o.count) fail('outputs: ' + o.name + ' needs a count: with no time tolerance, its first count writes or changes are compared');
      });
    }
    var caseNames = {};
    spec.cases = (d.cases || []).map(function (c, k) {
      var what = 'cases[' + k + ']';
      if (!c || typeof c !== 'object') fail(what + ' must be an object');
      only(c, ['name', 'inputs', 'expect', 'events', 'until'], what);
      var given = c.inputs || {}, values = {};
      Object.keys(given).filter(function (n) { return n.charAt(0) !== '_'; }).forEach(function (n) {
        var inp = spec.inputs.filter(function (x) { return x.name === n; })[0];
        if (!inp) fail(what + ': there is no input named ' + n);
        values[n] = checkValue(inp, given[n], what + '.inputs.' + n);
      });
      var expect = null;
      if (c.expect) {
        expect = {};
        Object.keys(c.expect).filter(function (n) { return n.charAt(0) !== '_'; }).forEach(function (n) {
          var o = spec.outputs.filter(function (x) { return x.name === n; })[0];
          if (!o) fail(what + ': there is no output named ' + n);
          expect[n] = expectValue(o, c.expect[n], what + '.expect.' + n);
        });
      }
      var out = { name: String(c.name || 'case ' + (k + 1)), values: values, expect: expect };
      if (caseNames[out.name]) fail('two cases are named ' + out.name);
      caseNames[out.name] = true;
      if (c.events !== undefined) out.events = normEvents(c.events, what + '.events');
      if (c.until !== undefined) {
        out.until = msValue(c.until, what + '.until');
        if (!out.until) fail(what + '.until must be more than 0 ms');
      }
      return out;
    });
    // With events and times compared, the teacher gives react: how long a
    // right program may take to notice an event. It has no default: it
    // depends on how often the programs look, which only the teacher knows.
    if (spec.time) {
      var hasEvents = spec.events.length > 0 || spec.cases.some(function (c) { return c.events && c.events.length; });
      if (hasEvents && spec.time.tolerance !== null) {
        if (spec.time.react === null) fail(REACT_NEEDED);
        if (!spec.time.react) fail('time.react must be more than 0 ms. ' + REACT_NEEDED);
      }
      if (spec.time.react === null) spec.time.react = 0;
    }
    // A run with until gets as many instructions as a program of the shortest
    // ones needs to get there, so a right program never stops short. The
    // solution's check with its times shorter by the tolerance needs the most.
    // A "steps" the test gives is the cap instead, on the teacher's word: a
    // program that waits in WT1MS or WTNMS needs few.
    if (spec.time && !spec.stepsGiven) {
      var tol = (spec.time.tolerance || 0) / 100;
      [{ until: spec.time.until, what: 'time.until' }].concat(spec.cases.map(function (c, k) { return { until: c.until, what: 'cases[' + k + '].until' }; })).forEach(function (x) {
        if (x.until === null || x.until === undefined) return;
        var end = endOf(spec, x.until), n = stepsTo(spec, end, 1 - tol);
        if (n <= MAX_STEPS) return;
        var most = Math.floor(((MAX_STEPS - 100) * MIN_CLOCKS / (spec.time.clock * 1000) * (1 - tol) - Math.max(spec.time.floor, spec.time.react)) / (1 + tol));
        fail(x.what + ' is too long: a run to ' + ms(end) + ' (until and the margin after it) at ' + spec.time.clock + ' MHz' + (tol ? ', ' + spec.time.tolerance + '% faster for the solution\'s check,' : '') +
          ' may take up to ' + n + ' instructions (' + MIN_CLOCKS + ' clocks each at the fewest), and a run takes ' + MAX_STEPS + ' at most. Make it ' + most + ' ms or less, or give "steps"' +
          ' if the program waits in WT1MS or WTNMS');
      });
    }
    return spec;
  }
  // When a run with until stops: past until by the tolerance and the larger
  // of floor and react, so a program a little slower than the solution still
  // shows its last change.
  function endOf(spec, until) { return until * (1 + (spec.time.tolerance || 0) / 100) + Math.max(spec.time.floor, spec.time.react); }
  // The most instructions a run to end can take, at a scale of its times:
  // every one takes MIN_CLOCKS or more; a few more for the rounding.
  function stepsTo(spec, end, scale) { return Math.ceil(end / scale * spec.time.clock * 1000 / MIN_CLOCKS) + 100; }

  function checkValue(inp, v, what) {
    if (inp.type === 'string') {
      if (typeof v !== 'string') fail(what + ' must be a string');
      if (/[^\x01-\xFF]/.test(v)) fail(what + ': only characters 01H..FFH');
      return v;
    }
    var list = (Array.isArray(v) ? v : [v]).map(function (x) { return fit(x, inp.type, what); });
    if (list.length !== inp.count) fail(what + ': ' + inp.count + ' value(s) expected, ' + list.length + ' given');
    return inp.count === 1 && inp.kind !== 'memory' ? list[0] : list;
  }
  // The same form runner.js returns.
  function expectValue(o, v, what) {
    if (o.kind === 'display') return String(v);
    if (o.kind === 'ports') {
      if (!Array.isArray(v)) fail(what + ' is a list of [port, value]');
      return v.map(function (pv) {
        if (!Array.isArray(pv) || pv.length !== 2) fail(what + ' is a list of [port, value]');
        return [fit(pv[0], 'byte', what), fit(pv[1], 'byte', what)];
      });
    }
    if (o.kind === 'lines' || o.kind === 'dac') {   // the values in order; their times come from no one, so they are not compared
      if (!Array.isArray(v)) fail(what + ' is a list of values, one per change');
      return v.map(function (x) { return [fit(x, 'byte', what)]; });
    }
    if (o.kind === 'register') return fit(v, o.type, what);
    if (o.type === 'string') {
      var s = String(v), out = [];
      if (/[^\x01-\xFF]/.test(s)) fail(what + ': only characters 01H..FFH');
      if (s.length >= o.count) fail(what + ': longer than the output\'s count (' + o.count + ' bytes with the 0)');
      for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
      out.push(0);
      return out;
    }
    var list = (Array.isArray(v) ? v : [v]).map(function (x) { return fit(x, o.type, what); });
    if (list.length !== o.count) fail(what + ': ' + o.count + ' value(s) expected, ' + list.length + ' given');
    return list;
  }

  // ---- inputs ----------------------------------------------------------------

  // A small seeded generator (mulberry32): the same seed gives the same inputs
  // on every computer, so a failing input can be tried again.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  var PRINTABLE = (function () { var s = ''; for (var c = 32; c < 127; c++) s += String.fromCharCode(c); return s; })();

  // One value. A quarter of them are edge values (the ends, one in from them,
  // and the middle where the sign changes), where mistakes hide.
  function genOne(inp, r) {
    if (inp.values) return inp.values[pick(r, 0, inp.values.length - 1)];
    if (r() < 0.25) {
      var mid = inp.type === 'word' ? 0x8000 : 0x80;
      var edges = [inp.min, inp.max, inp.min + 1, inp.max - 1, mid - 1, mid].filter(function (v) { return v >= inp.min && v <= inp.max; });
      return edges[pick(r, 0, edges.length - 1)];
    }
    return pick(r, inp.min, inp.max);
  }
  function genValue(inp, r) {
    if (inp.type === 'string') {
      if (inp.values) return inp.values[pick(r, 0, inp.values.length - 1)];
      // A quarter of the strings have an edge length: the shortest, the
      // longest, or one in from them.
      var lo = inp.length[0], hi = inp.length[1], abc = inp.alphabet || PRINTABLE, s = '';
      var n = r() < 0.25 ? [lo, hi, Math.min(hi, lo + 1), Math.max(lo, hi - 1)][pick(r, 0, 3)] : pick(r, lo, hi);
      for (var i = 0; i < n; i++) s += abc[pick(r, 0, abc.length - 1)];
      return s;
    }
    if (inp.kind !== 'memory') return genOne(inp, r);
    var list = [];
    for (var k = 0; k < inp.count; k++) list.push(genOne(inp, r));
    return list;
  }

  // The fixed cases first, then the random trials. Every trial has its own
  // generator, so trial 7 is the same whatever trials is.
  function makeTrials(spec, seed, trials) {
    seed = seed === undefined ? spec.seed : seed;
    trials = trials === undefined ? spec.trials : trials;
    // A random trial has the test's events and its until; with no until of
    // its own, the test's is the longest of the cases' (null if none has one).
    var out = [], until = randomUntil(spec);
    spec.cases.forEach(function (c, k) {
      var r = rng(seed * 7919 + 1000003 + k), values = {};
      spec.inputs.forEach(function (inp) { values[inp.name] = inp.name in c.values ? c.values[inp.name] : genValue(inp, r); });
      var events = c.events || spec.events, u = c.until !== undefined ? c.until : until;
      // A fixed case runs twice, with two different fills of the output
      // memory, so it cannot pass because a random byte happened to be right.
      // The first run starts with the registers at 0, the second with random
      // values in them.
      out.push({ name: c.name, fixed: true, values: values, expect: c.expect, events: events, until: u, fill: rng(seed * 31 + k + 17),
        second: { name: c.name, key: c.name + ' (second fill)', fixed: true, values: values, expect: c.expect, events: events, until: u, again: true,
          fill: rng(seed * 31 + k + 99991), regRng: rng(seed * 61 + k + 5) },
        other: rng(seed * 131 + k + 7), otherRegs: rng(seed * 67 + k + 11) });
    });
    for (var t = 0; t < trials; t++) {
      var r = rng(seed * 104729 + t), values = {};
      spec.inputs.forEach(function (inp) { values[inp.name] = genValue(inp, r); });
      out.push({ name: 'random #' + (t + 1), fixed: false, values: values, expect: null, events: spec.events, until: until,
        fill: rng(seed * 92821 + t + 5), other: rng(seed * 7121 + t + 3), otherRegs: rng(seed * 71 + t + 13) });
    }
    return out;
  }
  function randomUntil(spec) {
    if (!spec.time) return null;
    if (spec.time.until !== null) return spec.time.until;
    return spec.cases.reduce(function (m, c) { return c.until !== undefined && (m === null || c.until > m) ? c.until : m; }, null);
  }
  // The registers a run starts with: null (all 0), or random values drawn once
  // for the trial, the same for the solution and the student.
  function regsFor(trial) {
    if (trial.regValues) return trial.regValues;
    if (!trial.regRng) return null;
    var r = trial.regRng, w = function () { return Math.floor(r() * 65536); };
    return (trial.regValues = { AX: w(), BX: w(), CX: w(), DX: w(), SI: w(), DI: w(), BP: w(), flags: w() & START_FLAGS });
  }

  // What runner.js is given for one trial. The output places are filled first
  // (random bytes by default, the same for the solution and the student), so a
  // program that writes nothing cannot pass on a lucky zero.
  function planFor(spec, trial) {
    var fillBytes = trial.fillBytes || (trial.fillBytes = {});
    var prefill = [];
    spec.outputs.forEach(function (o, k) {
      if (o.kind !== 'memory' || o.prefill === 'none') return;
      if (!fillBytes[o.name]) {   // and the bytes after it, which must stay as they are
        var n = o.count * (o.type === 'word' ? 2 : 1) + (o.after || 0), b = [];
        for (var i = 0; i < n; i++) b.push(o.prefill === 'zero' ? 0 : Math.floor(trial.fill() * 256));
        fillBytes[o.name] = b;
      }
      prefill.push({ at: o.at, bytes: fillBytes[o.name], k: k });
    });
    var plan = {
      steps: spec.steps, endless: spec.endless, prefill: prefill, regs: regsFor(trial),
      inputs: spec.inputs.map(function (inp) {
        return { kind: inp.kind, reg: inp.reg, at: inp.at, port: inp.port, type: inp.type, value: trial.values[inp.name] };
      }),
      outputs: spec.outputs.map(function (o) {
        return { kind: o.kind, reg: o.reg, at: o.at, type: o.type, count: o.count, ports: o.ports, port: o.port, mask: o.mask, after: o.after };
      })
    };
    if (spec.time) {
      var u = trial.until === undefined ? spec.time.until : trial.until;
      var end = u === null ? null : endOf(spec, u), scale = trial.scale || 1;
      plan.time = { clock: spec.time.clock, scale: scale, until: u, end: end };
      plan.events = trial.events || spec.events;
      // Enough instructions to reach end, whatever the program runs
      // (parseSpec refused an until that would need more than MAX_STEPS),
      // unless the test gives its own steps.
      if (end !== null && !spec.stepsGiven) plan.steps = stepsTo(spec, end, scale);
    }
    return plan;
  }

  // ---- comparing -------------------------------------------------------------

  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // A write or change without its time: [port, value] or [value].
  function bare(o, x) { return o.kind === 'ports' ? [x[0], x[1]] : [x[0]]; }
  function timeOf(o, x) { return x[o.kind === 'ports' ? 2 : 1]; }
  function bareList(o, v) { return isList(o) && Array.isArray(v) ? v.map(function (x) { return bare(o, x); }) : v; }
  function ms(t) { return +t.toFixed(Math.abs(t) >= 100 ? 1 : 3) + ' ms'; }
  function untilOf(spec, trial) { return trial.until === undefined ? (spec.time ? spec.time.until : null) : trial.until; }

  // A list of writes or changes, in a run with a timeline. The values in order
  // first: each of the solution's, up to until (or its first count), must be
  // there and the same, and one more well before until is wrong too. Then the
  // times. A change of the solution that answers an event (answer(i) gives
  // which: the last event before it, after its change before, that it needs)
  // is timed from that event: if the solution's came within react of it, it
  // is a reaction, and anything after the event and within react passes;
  // if later, it is a deliberate delay, such as WTNMS 1000, and it must come
  // within the tolerance and react of the solution's. Any other change is timed
  // from the change before it (or the start), within the tolerance and the
  // floor. The durations of the changes both runs have are compared before a
  // change missing or one too many is told, so the first one off is named.
  // null when it matches, else {why: value|time|missing|extra, i, want, ...}.
  function compareChanges(spec, trial, o, want, got, answer) {
    var tm = spec.time, tol = tm.tolerance === null ? null : tm.tolerance / 100, until = untilOf(spec, trial);
    var timed = tol !== null && want.length > 0 && timeOf(o, want[0]) !== undefined;   // an "expect" list has no times
    var W = o.count ? want.slice(0, o.count) : timed && until !== null ? want.filter(function (x) { return timeOf(o, x) <= until; }) : want;
    var n = Math.min(W.length, got.length), i;
    for (i = 0; i < n; i++) {
      if (!same(bare(o, W[i]), bare(o, got[i]))) return { why: 'value', i: i, want: W };
    }
    if (timed) {
      var events = trial.events || spec.events;
      for (i = 0; i < n; i++) {
        var tw = timeOf(o, W[i]), tg = timeOf(o, got[i]);
        var pw = i ? timeOf(o, W[i - 1]) : 0, pg = i ? timeOf(o, got[i - 1]) : 0;
        var chain = Math.abs((tg - pg) - (tw - pw)) <= tol * (tw - pw) + tm.floor;
        var c = candidates(events, pw, tw), j = -1, ok = chain;
        if (c.length) {
          // Which event it answers matters only when the rules disagree, or
          // for the feedback when it fails: finding out runs the solution.
          var fits = c.map(function (x) { return answerFits(tm, tol, events[x], tw, tg); });
          if (!fits.every(function (f) { return f === chain; }) || !chain) {
            var a = answer ? answer(i) : c[c.length - 1], m = c.indexOf(a);
            j = m < 0 ? -1 : a;
            ok = m < 0 ? chain : fits[m];
          }
        }
        if (ok) continue;
        var d = { why: 'time', i: i, want: W, wantDur: tw - pw, gotDur: tg - pg, lo: (tw - pw) * (1 - tol) - tm.floor, hi: (tw - pw) * (1 + tol) + tm.floor };
        if (j >= 0) {
          var e = events[j], dw = tw - e.t;
          d.event = e; d.reaction = dw <= tm.react;
          d.elo = d.reaction ? 0 : Math.max(0, dw * (1 - tol) - tm.react); d.ehi = d.reaction ? tm.react : dw * (1 + tol) + tm.react;
        }
        return d;
      }
    }
    if (got.length < W.length) return { why: 'missing', i: got.length, want: W };
    if (!o.count) {
      // One more change after the solution's last is wrong while it is well
      // before until; near until, it may be the next one come a little early.
      var limit = until === null ? Infinity : until * (1 - (tol || 0)) - tm.floor;
      for (var k = W.length; k < got.length; k++) {
        var tk = timeOf(o, got[k]);
        if (tk === undefined || tk < limit) return { why: 'extra', i: k, want: W, limit: limit };
      }
    }
    return null;
  }
  // The events a change at tw may answer: after the change before it (at pw,
  // or the start) and before it. Their places in the timeline, in order.
  function candidates(events, pw, tw) {
    var out = [];
    events.forEach(function (x, j) { if (x.t > pw && x.t < tw) out.push(j); });
    return out;
  }
  // A change at tg as the answer to event e, which the solution answered at tw.
  function answerFits(tm, tol, e, tw, tg) {
    var dw = tw - e.t, dg = tg - e.t;
    if (dg <= 0) return false;                                  // never before the event
    if (dw <= tm.react) return dg <= tm.react;                  // a reaction: any time within react
    return Math.abs(dg - dw) <= tol * dw + tm.react;            // a deliberate delay
  }

  // The outputs that differ, by name, or [] when all match. got is the run's
  // result: its outputs, and the bytes after an output it changed.
  function diff(spec, trial, want, got, answer) {
    var out = [], outs = got.outputs;
    spec.outputs.forEach(function (o, k) {
      if (spec.time && isList(o)) {
        var c = compareChanges(spec, trial, o, want[k], outs[k], answer && function (i) { return answer(k, i); });
        if (c) { c.name = o.name; c.k = k; c.got = outs[k]; out.push(c); }
      } else if (isList(o) && o.count) {   // the first count writes or changes
        var w = want[k].slice(0, o.count), g = outs[k].slice(0, o.count);
        if (!same(w, g)) out.push({ name: o.name, k: k, want: w, got: g });
      } else if (!same(want[k], outs[k])) out.push({ name: o.name, k: k, want: want[k], got: outs[k] });
      var moved = got.after && got.after[k];
      if (moved && moved.length) out.push({ name: 'the bytes after ' + o.name, k: k, why: 'after', changed: moved });
    });
    return out;
  }

  // The expected outputs of a trial: the case's own "expect" where it gives
  // one, the solution's outputs for the rest.
  function expected(spec, trial, solve) {
    var sol = solve(trial);
    if (sol.status === 'label') return { error: 'The test does not fit the solution: ' + sol.message };
    if (sol.status !== 'ok') {
      var hint = '';
      if (sol.status === 'timeout' && spec.time && untilOf(spec, trial) === null) hint = '. A program that runs on needs time.until: the time its run is stopped and compared at';
      else if (sol.status === 'timeout' && spec.time && spec.stepsGiven) hint = '. The test\'s "steps" is too few for it: give more' + (stepsTo(spec, endOf(spec, untilOf(spec, trial)), 1 - (spec.time.tolerance || 0) / 100) <= MAX_STEPS ? ', or none' : '');
      return { error: 'The solution itself fails' + (sol.status === 'assemble' ? '' : ' on ' + trial.name + inputsText(spec, trial.values)) + ': ' + sol.status + (sol.message ? ' (' + sol.message + ')' : '') + hint };
    }
    var cut = spec.outputs.filter(function (o, k) { return sol.over && sol.over.indexOf(k) >= 0; });
    if (cut.length) return { error: 'The solution makes more than ' + cut.map(function (o) { return sol.outputs[spec.outputs.indexOf(o)].length + ' ' + (o.kind === 'ports' ? 'writes' : 'changes') + ' of ' + o.name; }).join(', ') +
      ' on ' + trial.name + ', more than the grader keeps: give ' + (cut.length > 1 ? 'them a count' : 'it a count') + (spec.time ? ' or a shorter until' : '') };
    var past = spec.outputs.filter(function (o, k) { return sol.after && sol.after[k] && sol.after[k].length; });
    if (past.length) return { error: 'The solution itself changes the bytes after ' + past.map(function (o) { return o.name; }).join(', ') + ' on ' + trial.name + ': make its "after" smaller, or the solution leave them' };
    var few = spec.outputs.filter(function (o, k) { return isList(o) && o.count && sol.outputs[k].length < o.count; });
    if (few.length) return { error: 'The solution makes only ' + few.map(function (o) { return sol.outputs[spec.outputs.indexOf(o)].length + ' of the ' + o.count + ' ' + (o.kind === 'ports' ? 'writes' : 'changes') + ' of ' + o.name; }).join(', ') +
      ' on ' + trial.name + (untilOf(spec, trial) !== null ? ' by ' + ms(untilOf(spec, trial)) : '') + ': give a smaller count' + (spec.time ? ' or a later until' : '') };
    // The solution once more with other bytes in the output memory and random
    // values in the registers: an output that changes with them is one the
    // solution does not write, and would grade the students against chance.
    if (trial.other) {
      var alt = trial.otherTrial || (trial.otherTrial = { name: trial.name, key: (trial.key || trial.name) + ' (other fill)', values: trial.values, fill: trial.other,
        regRng: trial.otherRegs, events: trial.events, until: trial.until, again: true });
      alt.values = trial.values;
      var sol2 = solve(alt);
      var moved = sol2.status === 'ok' ? spec.outputs.filter(function (o, k) { return !same(bareList(o, sol.outputs[k]), bareList(o, sol2.outputs[k])); }) : [];
      if (moved.length) return { error: 'The solution does not write ' + moved.map(function (o) { return o.name; }).join(', ') + ' on ' + trial.name + ': it holds what was in memory before the run, or follows a register the solution never set' };
    }
    // Which event each change of the solution answers (answerer), and events
    // placed so that an answer can be told apart (placement).
    var answer = null, placed = null;
    if (spec.time && spec.time.tolerance !== null && (trial.events || spec.events).length) {
      answer = answerer(spec, trial, sol, solve);
      if (!trial.again) {
        placed = placement(spec, trial, sol, answer);
        if (placed.error) return { error: placed.error };
      }
    }
    // The solution with all its times 10% (the tolerance) shorter, then
    // longer, must pass against itself: else a program right on the board
    // could fail on its timing alone. An answer to an event must be a
    // reaction in each of these runs, or a deliberate delay in each.
    var tol = spec.time && spec.time.tolerance ? spec.time.tolerance / 100 : 0;
    var runs = function () { return [{ scale: 1, run: sol }, { scale: 1 - tol, run: solve(scaledTrial(trial, 1 - tol)) }, { scale: 1 + tol, run: solve(scaledTrial(trial, 1 + tol)) }]; };
    // Trials with the same inputs, events and until share what a refusal
    // says to do with react (reactHint, for answer a), and the probe's verdict.
    var memo = solve.memo || (solve.memo = {}), inputsKey = JSON.stringify(trial.values) + '|' + JSON.stringify(trial.events || spec.events) + '|' + untilOf(spec, trial);
    var mix = placed && !trial.again ? memo[MIX + inputsKey] || (memo[MIX + inputsKey] = mixInfo(spec, trial, sol, solve)) : null;
    // Only the changes that answer their event (a blink after a lone event is
    // placed with it, unsure) count for the react a refusal gives.
    var hintFor = function (a, how) {
      var key = HINT + how + ' ' + a.k + ' ' + a.i + ' ' + inputsKey;
      if (key in memo) return memo[key];
      var answers = placed.answers.filter(function (b) { return b.sure || answer(b.k, b.i) === b.j; });
      return (memo[key] = reactHint(spec, trial, runs(), answers, a, solve, how, mix, answer));
    };
    // Changes that keep the solution's own time next to ones that come with
    // an answer, on one output (mixInfo): a right program that answers at
    // another time within react puts them in another order, or changes a
    // duration between them.
    var mixed = mix && mixOff(spec, trial, sol, mix, spec.time.react);
    if (mixed) return { error: mixText(spec, trial, sol, mixed, spec.time.react) };
    if (spec.time && spec.time.tolerance && !trial.again) {
      for (var s = 0; s < 2; s++) {
        var scale = s ? 1 + tol : 1 - tol;
        var st = scaledTrial(trial, scale);
        var r = solve(st), how = spec.time.tolerance + '% ' + (s ? 'slower' : 'faster');
        var near = r.status === 'ok' && placed ? nearReact(spec, trial, sol, r, placed.answers, answer) : null;
        if (near) {
          return { error: 'On ' + trial.name + ', the solution answers ' + eventName(trial.events || spec.events, near.a.j) + ' in about time.react (' + ms(spec.time.react) + '): ' + ms(near.d1) + ' after it as it is, ' + ms(near.d2) + ' ' + how +
            ', so it is a reaction in one run and a deliberate delay in the other. ' + hintFor(near.a, 'near') };
        }
        var d = r.status === 'ok' ? diff(spec, st, sol.outputs, r, answer) : [];
        if (r.status !== 'ok' || d.length) {
          var ev = d.length && d[0].event ? (trial.events || spec.events).indexOf(d[0].event) : -1;
          var fa = ev < 0 || !placed ? null : placed.answers.filter(function (a) { return a.k === d[0].k && a.i === d[0].i; })[0] || { k: d[0].k, i: d[0].i, j: ev };
          return { error: 'The test\'s times are too tight for the solution itself: ' + how + ', it fails on ' + trial.name + ' (' +
            (r.status !== 'ok' ? r.status + (r.message ? ': ' + r.message : '') : diffLine(spec, d[0])) + '). ' +
            (fa ? hintFor(fa, 'tight') : 'Give a larger time.floor or tolerance, or move the events') };
        }
      }
    }
    // Where an event falls between the solution's looks must not move its
    // answer by more than react (spreadOff): else a right program that looks
    // at other times fails.
    if (placed && !trial.again) {
      var off = memo[SPREAD + inputsKey] || (memo[SPREAD + inputsKey] = spreadOff(spec, trial, sol, placed.answers, answer, solve));
      if (off.p) {
        var p = off.p, evs = trial.events || spec.events, R = ms(spec.time.react);
        return { error: 'On ' + trial.name + ', the solution answers ' + eventName(evs, p.a.j) + (off.sooner ? ' at ' + ms(p.t + p.d) + ' whether it comes then or ' + ms(p.lo) + ' later, so a right program that looks right after the event answers it ' + ms(p.lo) + ' sooner' :
          ' ' + ms(p.d) + ' after it, and ' + ms(p.first) + ' after it when it comes ' + ms(p.hi) + ' later, just after one of its looks, so a right program that looks as often answers it up to ' +
          (p.d > spec.time.react ? ms(p.first - p.d) + ' later than the solution' : ms(p.first) + ' after it')) +
          ': where the event falls between its looks moves its answer by more than time.react (' + R + ') allows. ' + hintFor(p.a, 'spread') };
      }
    }
    var want = sol.outputs.slice();
    if (trial.expect) spec.outputs.forEach(function (o, k) { if (o.name in trial.expect) want[k] = trial.expect[o.name]; });
    return { want: want, answer: answer };
  }

  // Grades one program. run(src, plan) runs a program once; solution is the
  // teacher's source. cache (optional, shared between students) keeps the
  // solution's outputs for each trial, so it runs once per trial.
  function gradeProgram(spec, src, solution, run, opts) {
    opts = opts || {};
    var trials = opts.trials || makeTrials(spec, opts.seed, opts.count);
    var cache = opts.cache || {};
    function solve(trial) {
      var key = solveKey(trial);
      if (!(key in cache)) cache[key] = run(solution, planFor(spec, trial));
      return cache[key];
    }
    solve.memo = cache;   // and what the solution's runs gave (expected), for every trial and program
    var v = { result: 'pass', casesPassed: 0, casesTotal: 0, randomPassed: 0, randomTotal: 0, firstFail: null, shrunk: null, message: '', specErrors: [] };
    var timeouts = 0, firstRandomFail = null, firstRandomFailStatus = '';
    // A refusal is told once: the same one on other trials (random ones with
    // the same events, say), with only the trial's name different, names them.
    var told = [];
    function note(msg, trial) {
      var g = told.filter(function (x) { return x.msg === msg || x.name && trial.name !== x.name && x.msg.split(x.name).join(trial.name) === msg; })[0];
      if (!g) told.push(g = { msg: msg, name: trial.name, also: [] });
      else if (trial.name !== g.name && g.also.indexOf(trial.name) < 0) g.also.push(trial.name);
      v.specErrors = told.map(function (x) {
        var n = x.also.length;
        return x.msg + (n ? ' (the same on ' + (n > 1 ? x.also.slice(0, -1).join(', ') + ' and ' + x.also[n - 1] : x.also[0]) + ')' : '');
      });
    }
    for (var i = 0; i < trials.length; i++) {
      var t = trials[i];
      if (t.fixed) v.casesTotal++; else v.randomTotal++;
      if (timeouts >= MAX_TIMEOUTS && !t.fixed) { v.skipped = (v.skipped || 0) + 1; continue; }   // counted, not run
      var exp = expected(spec, t, solve);
      if (exp.error) { note(exp.error, t); continue; }
      var got = run(src, planFor(spec, t)), got1 = got;
      var f = judge(spec, t, exp.want, got, exp.answer);
      // The same input with the other fill, so no byte passes by luck: the
      // case's second fill, or the other fill the solution was checked with.
      var t2 = t.fixed ? t.second : t.otherTrial;
      if (!f && t2) {
        var exp2 = expected(spec, t2, solve);
        if (exp2.error) { note(exp2.error, t2); continue; }
        got = run(src, planFor(spec, t2));
        f = judge(spec, t2, exp2.want, got, exp2.answer);
        if (f) f.passedFirst = true;   // it passed with the registers at 0
      }
      if (!f) { if (t.fixed) v.casesPassed++; else v.randomPassed++; continue; }
      if (got.status === 'assemble') { v.result = 'assemble_error'; v.message = got.message; v.casesTotal = spec.cases.length; v.randomTotal = trials.length - spec.cases.length; return v; }
      if (got.status === 'timeout') timeouts++;
      if (!v.firstFail) {
        v.firstFail = f;
        // The run on the other fill too: a byte that follows the fill both
        // times is one the program did not write (not one that matched by chance).
        if (f.diffs && t2) {
          if (got === got1) {   // it failed on the first fill: run the other once
            var g2 = run(src, planFor(spec, t2));
            if (g2.status === 'ok') { f.other = g2.outputs; f.otherFill = t2.fillBytes; }
          } else if (got1.status === 'ok') { f.other = got1.outputs; f.otherFill = t.fillBytes; }   // it failed on the second: the first is the other
        }
      }
      if (!t.fixed && !firstRandomFail) { firstRandomFail = t; firstRandomFailStatus = got.status; }
    }
    if (v.firstFail) {
      v.result = { label: 'wrong', timeout: 'timeout', fault: 'fault', ok: 'wrong' }[v.firstFail.status] || 'wrong';
      v.message = v.firstFail.message;
      // A program that does not end is not shrunk: every try would run to the limit.
      // Nor is a missing label: no input would change that.
      if (firstRandomFail && opts.shrink !== false && firstRandomFailStatus !== 'timeout' && firstRandomFailStatus !== 'label') v.shrunk = shrink(spec, src, firstRandomFail, run, solve);
    }
    return v;
  }

  // A trial with all the program's times at scale, for the solution's check.
  function scaledTrial(trial, scale) {
    return { name: trial.name, key: (trial.key || trial.name) + ' (times x' + scale + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
      regValues: regsFor(trial), events: trial.events, until: trial.until, scale: scale, again: true };
  }

  // Which event a change of the solution answers: the last one before it,
  // after its change before, that it needs. The solution is run again without
  // that event, up to just past the change (so a solution that ends on a later
  // event still stops); if the change still comes, at the same time within the
  // floor, it does not need it, and the event before is tried. -1 when it
  // needs none of them, as a tone that goes on past a key it ignores: it is
  // timed from the change before it. answer(k, i) is for change i of output
  // k; the runs are kept in the cache.
  function answerer(spec, trial, sol, solve) {
    var events = trial.events || spec.events, memo = {};
    return function (k, i) {
      var key = k + ' ' + i;
      if (key in memo) return memo[key];
      var o = spec.outputs[k], list = sol.outputs[k], tw = timeOf(o, list[i]);
      var c = candidates(events, i ? timeOf(o, list[i - 1]) : 0, tw), j = -1;
      for (var m = c.length - 1; m >= 0 && j < 0; m--) {
        var r = solve({ name: trial.name, key: (trial.key || trial.name) + ' (without event ' + (c[m] + 1) + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
          regValues: regsFor(trial), events: events.filter(function (x, n) { return n !== c[m]; }), until: tw, again: true });
        var l = r.status === 'ok' && r.outputs[k], still = !!l && l.length > i && Math.abs(timeOf(o, l[i]) - tw) <= spec.time.floor;
        for (var x = 0; still && x <= i; x++) still = same(bare(o, l[x]), bare(o, list[x]));
        if (!still) j = c[m];
      }
      return (memo[key] = j);
    };
  }
  function eventName(events, j) { return 'event ' + (j + 1) + ' (' + eventText(events[j]) + ' at ' + ms(events[j].t) + ')'; }
  // A trial's events must let an answer be told apart: a change answers the
  // last event before it that it needs, so no event may come between an event
  // and the solution's answer to it; and two events the solution answers must
  // be react apart or more, as a right program may answer one as late as react
  // after it. {error}, or {answers: [{k, i, j, sure}]}: the changes that answer
  // an event; sure is false where that event is the only one before the
  // change, which is run without it only when it matters.
  function placement(spec, trial, sol, answer) {
    var tm = spec.time, events = trial.events || spec.events, until = untilOf(spec, trial), out = [];
    for (var k = 0; k < spec.outputs.length; k++) {
      var o = spec.outputs[k];
      if (!isList(o)) continue;
      var list = sol.outputs[k];
      for (var i = 0; i < list.length && (o.count ? i < o.count : until === null || timeOf(o, list[i]) <= until); i++) {
        var tw = timeOf(o, list[i]), c = candidates(events, i ? timeOf(o, list[i - 1]) : 0, tw);
        if (c.length === 1) out.push({ k: k, i: i, j: c[0], sure: false });
        if (c.length < 2) continue;
        var j = answer(k, i);
        if (j < 0) continue;
        if (j < c[c.length - 1]) {
          var b = c[c.indexOf(j) + 1];
          return { error: 'On ' + trial.name + ', the solution answers ' + eventName(events, j) + ' with ' + (o.kind === 'ports' ? 'write ' : 'change ') + (i + 1) + ' of ' + o.name + ' at ' + ms(tw) +
            ', after ' + eventName(events, b) + ' came, so an answer can\'t be told apart: a change answers the last event before it that it needs. Move event ' + (b + 1) + ' after ' + ms(tw) };
        }
        out.push({ k: k, i: i, j: j, sure: true });
      }
    }
    var answered = function (j) {
      return out.some(function (a) {
        if (a.j !== j) return false;
        if (!a.sure && answer(a.k, a.i) === j) a.sure = true;
        return a.sure;
      });
    };
    var js = out.map(function (a) { return a.j; }).filter(function (j, x, all) { return all.indexOf(j) === x; }).sort(function (a, b) { return a - b; });
    for (var x = 1; x < js.length; x++) {
      if (events[js[x]].t - events[js[x - 1]].t < tm.react && answered(js[x - 1]) && answered(js[x])) {
        return { error: 'On ' + trial.name + ', ' + eventName(events, js[x - 1]) + ' and ' + eventName(events, js[x]) + ' are closer than time.react (' + ms(tm.react) + '), and the solution answers both,' +
          ' so an answer can\'t be told apart: a right program may answer the first only after the second came. Move them ' + ms(tm.react) + ' apart or more' };
      }
    }
    return { answers: out };
  }
  // An answer that is a reaction (within react of its event) in one of the
  // solution's runs and a deliberate delay in another: the rule for it would
  // depend on the board's speed. {a, d1, d2}, or null.
  function nearReact(spec, trial, sol, run, answers, answer) {
    var tm = spec.time, events = trial.events || spec.events;
    for (var x = 0; x < answers.length; x++) {
      var a = answers[x], o = spec.outputs[a.k], l = run.outputs[a.k], e = events[a.j];
      if (!l || l.length <= a.i || !same(bare(o, l[a.i]), bare(o, sol.outputs[a.k][a.i]))) continue;
      var d1 = timeOf(o, sol.outputs[a.k][a.i]) - e.t, d2 = timeOf(o, l[a.i]) - e.t;
      if (d2 <= 0 || (d1 <= tm.react) === (d2 <= tm.react)) continue;
      if (!a.sure && answer(a.k, a.i) !== a.j) continue;
      return { a: a, d1: d1, d2: d2 };
    }
    return null;
  }
  // The solution's delays from the events it answers to its answers, in its
  // runs at the three speeds: the shortest (m) and the longest (M), how much
  // they vary once the speed is taken out (V: what looking only now and then
  // adds; a timed wait in a tight loop varies by nothing), and the least react
  // its own check needs for them as deliberate delays.
  function answerDelays(spec, trial, runs, answers) {
    var tol = spec.time.tolerance / 100, events = trial.events || spec.events, sol = runs[0].run;
    var m = Infinity, M = 0, lo = Infinity, hi = -Infinity, need = 0;
    answers.forEach(function (a) {
      var o = spec.outputs[a.k], e = events[a.j], d1 = timeOf(o, sol.outputs[a.k][a.i]) - e.t;
      runs.forEach(function (r) {
        var l = r.run.status === 'ok' && r.run.outputs[a.k];
        if (!l || l.length <= a.i || !same(bare(o, l[a.i]), bare(o, sol.outputs[a.k][a.i]))) return;
        var d = timeOf(o, l[a.i]) - e.t;
        if (d <= 0) return;
        m = Math.min(m, d); M = Math.max(M, d); lo = Math.min(lo, d / r.scale); hi = Math.max(hi, d / r.scale);
        need = Math.max(need, Math.abs(d - d1) - tol * d1);
      });
    });
    return M ? { m: m, M: M, V: hi - lo, need: need } : null;
  }
  // The place in l (the solution's output k in a run with an event moved) of
  // its change i: found by what it changes, the lines it sets (all low before
  // the first change) or its value, as another change of the output may come
  // before it now. The changes before it, before the event, must be as they
  // were. -1 when it answers otherwise, -2 when l ends before it.
  function findAnswer(o, list, i, l) {
    for (var x = 0; x < i; x++) {
      if (x >= l.length) return -2;
      if (!same(bare(o, l[x]), bare(o, list[x]))) return -1;
    }
    var m;
    if (o.kind !== 'lines') {
      for (m = i; m < l.length; m++) if (same(bare(o, l[m]), bare(o, list[i]))) return m;
      return -2;
    }
    var level = function (L, n) { return n ? L[n - 1][0] : 0; };
    var lines = list[i][0] ^ level(list, i), to = list[i][0] & lines;
    for (m = i; m < l.length; m++) {
      var changed = (l[m][0] ^ level(l, m)) & lines;
      if (changed) return changed === lines && (l[m][0] & lines) === to ? m : -1;
    }
    return -2;
  }
  // Changes of one output that keep the solution's own time (a line that
  // blinks on its clock) next to changes that answer an event: a right
  // program may answer the event at another time, anywhere react allows,
  // while the others stay, so the order of the output's changes can differ,
  // and so can a duration from one of each to the other. For each event, an
  // output with more than one change from the event to the next one (or
  // until) is compared with the solution's run without the event: a change
  // that comes there too, at the same time within the floor (and, on lines,
  // setting the same lines the same way), keeps its own time; the first one
  // that does not is the event's answer (f), and the others that do not come
  // with it. [{j, k, f, idx: [change], own: {change: bool}, queued, own3}]; the runs are
  // kept in the cache.
  function mixInfo(spec, trial, sol, solve) {
    var tm = spec.time, events = trial.events || spec.events, u = untilOf(spec, trial), out = [];
    events.forEach(function (e, j) {
      var stop = Math.min(j + 1 < events.length ? events[j + 1].t : Infinity, u === null ? Infinity : u);
      spec.outputs.forEach(function (o, k) {
        if (!isList(o)) return;
        var list = sol.outputs[k], idx = [];
        for (var i = 0; i < list.length; i++) {
          var t = timeOf(o, list[i]);
          if (t > e.t && t <= stop) idx.push(i);
        }
        if (idx.length < 2) return;
        var r = solve({ name: trial.name, key: (trial.key || trial.name) + ' (without event ' + (j + 1) + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
          regValues: regsFor(trial), events: events.filter(function (x, n) { return n !== j; }), until: timeOf(o, list[idx[idx.length - 1]]), again: true });
        if (r.status !== 'ok') return;
        var own = {}, f = -1;
        idx.forEach(function (i) {
          own[i] = keepsTime(o, list, i, r.outputs[k], tm.floor);
          if (!own[i] && f < 0) f = i;
        });
        if (f < 0) return;
        // An answer after other changes since the event is queued behind an
        // earlier event's answer when it stays where it is with the event
        // alone a little later (react, or less before the next event): PA23's
        // second S, which plays when the first tone ends, or an answer when
        // an earlier key's job ends. One that moves (or no longer comes)
        // answers the event itself, whatever came before it: a blink, or an
        // earlier key's change of its own. It is found by the changes before
        // it and what it changes (findAnswer), not by its time alone, as a
        // tone that plays there has a change near any time. A queued answer
        // moves with the earlier events' answers, so it is checked against
        // the changes that come without those events too (own3: the run
        // without events 1 to j + 1); none when that run fails.
        var pos = idx.indexOf(f), queued = false, own3 = null;
        if (pos > 0 && j > 0) {
          var dt = Math.min(tm.react, (j + 1 < events.length ? events[j + 1].t : Infinity) - e.t - tm.floor);
          if (dt > tm.floor) {
            var moved = events.map(function (v, n) {
              if (n !== j) return v;
              var c = {};
              Object.keys(v).forEach(function (p) { c[p] = v[p]; });
              c.t = v.t + dt;
              return c;
            });
            var r2 = solve({ name: trial.name, key: (trial.key || trial.name) + ' (event ' + (j + 1) + ' alone at ' + ms(e.t + dt) + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
              regValues: regsFor(trial), events: moved, until: timeOf(o, list[idx[idx.length - 1]]), again: true });
            var m = r2.status === 'ok' ? findAnswer(o, list, f, r2.outputs[k]) : -1;
            queued = m >= 0 && Math.abs(timeOf(o, r2.outputs[k][m]) - timeOf(o, list[f])) <= tm.floor;
          }
          if (queued) {
            var r3 = solve({ name: trial.name, key: (trial.key || trial.name) + ' (without events 1 to ' + (j + 1) + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
              regValues: regsFor(trial), events: events.filter(function (x, n) { return n > j; }), until: timeOf(o, list[idx[idx.length - 1]]), again: true });
            own3 = {};
            idx.forEach(function (i) { own3[i] = r3.status === 'ok' && keepsTime(o, list, i, r3.outputs[k], tm.floor); });
          }
        }
        out.push({ j: j, k: k, f: f, idx: idx, own: own, queued: queued, own3: own3 });
      });
    });
    return out;
  }
  // Whether change i of list comes in l too, at the same time within floor
  // (on lines, setting the lines it changes the same way).
  function keepsTime(o, list, i, l, floor) {
    var t = timeOf(o, list[i]), lines = o.kind === 'lines' ? list[i][0] ^ (i ? list[i - 1][0] : 0) : 0;
    for (var m = 0; m < l.length; m++) {
      var tl = timeOf(o, l[m]);
      if (tl < t - floor) continue;
      if (tl > t + floor) break;
      if (o.kind !== 'lines') return true;
      var changed = l[m][0] ^ (m ? l[m - 1][0] : 0);
      if ((changed & lines) === lines && (l[m][0] & lines) === (list[i][0] & lines)) return true;
    }
    return false;
  }
  // The first mix (mixInfo) a react of R cannot grade: a change that keeps
  // its own time within the range where a right program may put one that
  // comes with the answer ('order'), or a duration between one of each, next
  // to each other, that the answer's range moves by more than the tolerance
  // and the floor allow ('time'). A right program's answer comes anywhere
  // within react after the event (a reaction), or within react of the
  // solution's (a deliberate delay: the tolerance is for the board's speed,
  // which the solution's runs 10% faster and slower check). A deliberate
  // answer queued behind the answer to an earlier event (x.queued: PA23's
  // second S, after the first tone) moves with the earlier events' answers,
  // as do the changes since the event that need them: these are taken to
  // move by up to react either way, and the changes that stay are those
  // that come without the earlier events too (x.own3; the first tone's do
  // not). null when none.
  function mixOff(spec, trial, sol, info, R) {
    var tm = spec.time, tol = tm.tolerance / 100, events = trial.events || spec.events;
    for (var n = 0; n < info.length; n++) {
      var x = info[n], o = spec.outputs[x.k], list = sol.outputs[x.k], at = function (i) { return timeOf(o, list[i]); };
      var d = at(x.f) - events[x.j].t, lo = d > R ? -R : -d, hi = d > R ? R : R - d, base = { x: x, d: d, lo: lo, hi: hi };
      var queued = d > R && x.queued, own = queued ? x.own3 : x.own;
      base.queued = queued;
      var moves = x.idx.filter(function (i) { return (queued || i >= x.f) && !own[i]; }), stays = x.idx.filter(function (i) { return own[i]; });
      for (var a = 0; a < moves.length; a++) {
        for (var b = 0; b < stays.length; b++) {
          var gap = at(stays[b]) - at(moves[a]);
          if (gap >= lo && gap <= hi) return mixWith(base, { kind: 'order', moves: moves[a], stays: stays[b] });
        }
      }
      for (var q = 1; q < x.idx.length; q++) {
        var i = x.idx[q], h = x.idx[q - 1];
        if (own[i] === own[h]) continue;   // both keep their time, or both come with the answer
        var dur = at(i) - at(h);
        if (Math.max(-lo, hi) > tol * dur + tm.floor) return mixWith(base, { kind: 'time', moves: own[i] ? h : i, stays: own[i] ? i : h, dur: dur });
      }
    }
    return null;
  }
  function mixWith(a, b) { Object.keys(b).forEach(function (f) { a[f] = b[f]; }); return a; }
  // What a refusal says of such a mix.
  function mixText(spec, trial, sol, m, R, bare) {
    var on = bare ? '' : 'On ' + trial.name + ', ', events = trial.events || spec.events, o = spec.outputs[m.x.k], list = sol.outputs[m.x.k], unit = o.kind === 'ports' ? 'write' : 'change', tm = spec.time;
    var name = function (i) { return unit + ' ' + (i + 1) + ' of ' + o.name + ' at ' + ms(timeOf(o, list[i])); };
    var e = events[m.x.j], tf = timeOf(o, list[m.x.f]);
    var range = ms(Math.max(e.t, tf + m.lo)) + ' to ' + ms(tf + m.hi) + ' (react ' + ms(R) + ')';
    var answers = m.moves === m.x.f ? 'its answer to ' + eventName(events, m.x.j) + ', ' + name(m.moves) :
      m.queued ? name(m.moves) + ', which comes with its answers to the events before ' + eventName(events, m.x.j) : name(m.moves) + ', which comes with its answer to ' + eventName(events, m.x.j) + ' at ' + ms(tf);
    var stays = name(m.stays) + ' comes at a time of the solution\'s own (it comes without the event too)';
    var span = m.moves === m.x.f ? range : ms(timeOf(o, list[m.moves]) + m.lo) + ' to ' + ms(timeOf(o, list[m.moves]) + m.hi) + ' (react ' + ms(R) + ')';
    if (m.kind === 'order') {
      return on + stays + ', and ' + answers + ', may come anywhere from ' + span +
        ' in a right program: the two can then come in the other order, and the ' + unit + 's of ' + o.name + ' differ. ' + ORDER_FIX;
    }
    return on + stays + ', and ' + answers + ', which a right program may give anywhere from ' + span + ': the ' + ms(m.dur) +
      ' between them then changes by more than the tolerance and the floor allow there (' + ms(tm.tolerance / 100 * m.dur + tm.floor) + '). ' + ORDER_FIX;
  }
  // A probe of how the solution's answer a to event a.j moves with where the
  // event falls. p.look(dt) runs the solution with the event, and the events
  // after it, dt ms later, and says 'same' (answered at the same time: it
  // had not looked yet; lo grows), 'moved' (answered at another time: it
  // looked between; hi and first, the delay there, are set) or 'gone' (not
  // answered as it was: another value, or not at all; p.late when the
  // solution had not answered it by the end of the longest run it may make).
  // A run stops a little past the answer looked for; when the answer has not
  // come by then, the run goes on to the test's until, or twice the answer's
  // delay and react after it, then twice as far from the event each time, up
  // to the most a run may take (PROBE_STEPS instructions), until it comes or
  // the program stops. p.narrow(step, done) halves lo..hi down to step, or
  // until done(); hi is then just after a look, where it answers latest.
  function probeOf(spec, trial, sol, a, solve) {
    var tm = spec.time, events = trial.events || spec.events, o = spec.outputs[a.k], list = sol.outputs[a.k];
    var tw = timeOf(o, list[a.i]), e = events[a.j], d = tw - e.t, u = untilOf(spec, trial);
    var p = { a: a, d: d, t: e.t, lo: 0, hi: null, first: null, gone: null, late: false }, late = false;
    var tol = (tm.tolerance || 0) / 100, margin = Math.max(tm.floor, tm.react);
    var untilFor = function (end) { return Math.max(0, (end - margin) / (1 + tol)); };   // endOf's inverse
    // The latest end a run may reach: what MAX_STEPS covers at 2 clocks an
    // instruction, or the test's own end if later (with its steps).
    var cap = Math.max((MAX_STEPS - 100) * MIN_CLOCKS / (tm.clock * 1000), u === null ? 0 : endOf(spec, u));
    function delay(dt) {
      var moved = events.map(function (v, n) {
        if (n < a.j) return v;
        var c = {};
        Object.keys(v).forEach(function (f) { c[f] = v[f]; });
        c.t = v.t + dt;
        return c;
      });
      // The until whose run ends (endOf) just past where the answer is
      // looked for: its time, or react after the moved event (and its delay,
      // a deliberate one), whichever comes later.
      var past = Math.max(tw, e.t + dt + (d > tm.react ? d : 0) + tm.react) + PROBE, at = e.t + dt;
      var end = Math.min(cap, past), next = Math.max(u === null ? 0 : endOf(spec, u), endOf(spec, tw + 2 * (d + tm.react)));
      late = false;
      for (;;) {
        var r = solve({ name: trial.name, key: (trial.key || trial.name) + ' (event ' + (a.j + 1) + ' at ' + ms(at) + ')', values: trial.values, fill: trial.fill, fillBytes: trial.fillBytes,
          regValues: regsFor(trial), events: moved, until: untilFor(end), again: true });
        if (r.status === 'timeout') { late = true; return null; }   // out of instructions (the test's steps) first
        var l = r.status === 'ok' && r.outputs[a.k], m = l ? findAnswer(o, list, a.i, l) : -1;
        if (m >= 0) return timeOf(o, l[m]) - at;
        // -1: it answers otherwise. -2: not by the end of the run: on, while
        // the program runs (not ended, nor in a HLT nothing wakes) and a run
        // may go on.
        if (m === -1 || r.stop !== 'end') return null;
        if (end >= cap) { late = l.length <= a.i; return null; }   // late, unless another value came in its place
        end = Math.min(cap, next > end ? next : at + 2 * (end - at));
      }
    }
    p.look = function (dt) {
      var D = delay(dt);
      if (D === null) { if (p.gone === null || dt < p.gone) { p.gone = dt; p.late = late; } return 'gone'; }
      if (Math.abs(D + dt - d) <= 1e-6) { p.lo = Math.max(p.lo, dt); return 'same'; }
      if (p.hi === null || dt < p.hi) { p.hi = dt; p.first = D; }
      return 'moved';
    };
    p.narrow = function (step, done) {
      while (p.hi !== null && p.hi - p.lo > step && !(done && done())) {
        if (p.look((p.lo + p.hi) / 2) === 'gone') break;
      }
    };
    return p;
  }
  // How the solution answers a moved past its own answer's time: a solution
  // that polls answers it at its next look ('moved'), however far off that
  // is; one that answers at a set time (an LED shown at 500 ms if a key came
  // before), not at all ('gone'): where the event falls before then does not
  // move its answer. That is told in a warning (gone), not assumed.
  function pastAnswer(p) { return p.look(p.d + PROBE); }
  // What a warning says of an answer the probe could not follow.
  function goneNote(trial, events, p) {
    return 'On ' + trial.name + ', with ' + eventName(events, p.a.j) + ' ' + ms(p.gone) + ' later the solution ' +
      (p.late ? 'had not answered it by the end of the longest run the grader makes' : 'answers it otherwise (another value, or not at all)') +
      ', so where it falls between its looks is not checked for that answer' + (p.gone > p.d ? ' (right if it is answered at a set time, such as an LED shown at 500 ms if a key came before)' : '');
  }
  // A test whose answers move with where their events fall by more than
  // react: the solution answers an event that comes just after one of its
  // looks later, and, when it answers after a deliberate delay, one that
  // comes just before a look sooner, by up to its polling interval. A right
  // program that looks at other times then fails. {p, sooner} for the first
  // answer off, or {notes}: the answers the probe could not follow (gone),
  // for warnings.
  function spreadOff(spec, trial, sol, answers, answer, solve) {
    var R = spec.time.react, events = trial.events || spec.events, notes = [];
    for (var x = 0; x < answers.length; x++) {
      var a = answers[x], p = probeOf(spec, trial, sol, a, solve), delay = p.d > R, base = delay ? p.d : 0, s;
      var lateOff = function () { return p.first - base > R; };
      var decided = function () { return (lateOff() || p.first + p.hi - p.lo - base <= R) && (!delay || p.hi <= R) || delay && p.lo > R; };
      if (delay) {
        // Half react later, then react: an answer still as it is then came
        // from a look more than react after the event, or at a set time.
        s = p.look(R / 2);
        if (s === 'same') s = p.look(R + PROBE);
        if (s === 'same') {
          if (!a.sure && answer(a.k, a.i) !== a.j) continue;   // a change that ignores the event stays too
          s = pastAnswer(p);
          if (s === 'moved') return { p: p, sooner: true };
          if (s === 'gone') notes.push(goneNote(trial, events, p));
          continue;
        }
      } else s = pastAnswer(p);   // a reaction: only its latest matters
      if (s === 'same') continue;   // a reaction that stays when its event comes after it does not wait for it
      if (s === 'gone') { notes.push(goneNote(trial, events, p)); continue; }
      p.narrow(PROBE / 16, decided);
      if (delay && p.lo > R || lateOff()) {
        p.narrow(PROBE / 16);   // on to just after the look, for what the message says
        return { p: p, sooner: delay && p.lo > R };
      }
    }
    return { notes: notes };
  }
  // The solution's answers, each with its event moved (probeOf), for what to
  // say about react: first to PROBE / 2, then, the ones that may give the
  // most, to PROBE / 16. need: the most an answer comes sooner or later (the
  // react it needs as a deliberate delay); lowest and M: the soonest and
  // latest an answer comes; gap: how far apart those are for one answer (its
  // polling interval, at least); and the probe of a. Answers at a set time
  // move by nothing.
  function spreads(spec, trial, sol, answers, a, solve) {
    var out = { need: 0, lowest: Infinity, M: 0, gap: 0, pa: null }, ps = [], seen = {};
    answers.forEach(function (b) {
      if (seen[b.k + ' ' + b.i]) return;
      seen[b.k + ' ' + b.i] = true;
      var p = probeOf(spec, trial, sol, b, solve);
      for (var dt = PROBE; p.look(dt) === 'same' && dt < p.d; dt = Math.min(2 * dt, p.d)) {}
      if (p.hi === null && p.gone === null) pastAnswer(p);
      if (b.k === a.k && b.i === a.i) out.pa = p;
      if (p.hi !== null) ps.push(p);
    });
    var hiNeed = function (p) { return Math.max(p.hi, p.first + p.hi - p.lo - p.d); }, loNeed = function (p) { return Math.max(p.lo, p.first - p.d); };
    ps.forEach(function (p) { p.narrow(PROBE / 2); });
    var floorNeed = Math.max.apply(null, [0].concat(ps.map(loNeed))), floorM = Math.max.apply(null, [0].concat(ps.map(function (p) { return p.first; })));
    ps.forEach(function (p) {
      if (hiNeed(p) > floorNeed || p.first + p.hi - p.lo > floorM) p.narrow(PROBE / 16);
      out.need = Math.max(out.need, hiNeed(p)); out.lowest = Math.min(out.lowest, p.d - p.lo); out.M = Math.max(out.M, p.first + p.hi - p.lo); out.gap = Math.max(out.gap, p.first - p.d + p.lo);
    });
    return out;
  }
  // What to do with react, for a test refused for answer a to an event: how
  // is 'near' (a reaction in one of the solution's runs and a deliberate
  // delay in another), 'tight' (it fails its own check) or 'spread' (where
  // the event falls moves its answer by more than react).
  function reactHint(spec, trial, runs, answers, a, solve, how, mix, answer) {
    var tm = spec.time, tol = tm.tolerance / 100, all = answers.concat([a]), st = answerDelays(spec, trial, runs, all), tail = how === 'tight' ? ', or move the events' : '';
    var vague = how === 'near' ? 'The solution answers in about react; raise react well above its polling interval or well below its delay' : 'A solution that polls answers an event up to its polling interval later: raise time.react' + tail;
    if (!st) return vague;
    var sol = runs[0].run, sp = spreads(spec, trial, sol, all, a, solve), pa = sp.pa;
    var need = Math.max(st.need, sp.need), lowest = Math.min(st.m, sp.lowest), M = Math.max(st.M, sp.M), gap = Math.max(st.V, sp.gap);
    // Its delay to an event that comes right at its look (a's d less lo):
    // under the floor and the probe's step, it answers at once; over them,
    // after a wait. A wait is graded when every answer is over react and the
    // polling interval together (room), so that a program that forgets it
    // fails.
    var waits = !pa || pa.hi === null ? null : pa.d - pa.lo > PROBE + tm.floor, polls = gap > tm.floor;
    var up = Math.ceil(M + tm.floor), least = Math.ceil(Math.max(st.V, need, tm.floor)), most = Math.floor(st.m * (1 - tol));
    // A react the message gives must not be refused for a mix on an output
    // (mixOff), nor fail the solution's own runs faster and slower (tightAt,
    // on those runs as they are): none at least up when up is (every answer
    // a reaction then, so a larger react only widens where they may come),
    // and the deliberate delays from the first react from least on that is
    // not, to the last after it.
    var tightAt = function (r) {
      var sr = {}, t = {};
      Object.keys(spec).forEach(function (f) { sr[f] = spec[f]; });
      Object.keys(tm).forEach(function (f) { t[f] = tm[f]; });
      t.react = r; sr.time = t;
      return runs.slice(1).some(function (x) {
        return x.run.status !== 'ok' || !!nearReact(sr, trial, sol, x.run, answers, answer) || diff(sr, scaledTrial(trial, x.scale), sol.outputs, x.run, answer).length > 0;
      });
    };
    var mixAt = function (r) { return (mix && mixOff(spec, trial, sol, mix, r)) || (tightAt(r) ? TIGHT : null); }, upMix = mixAt(up), from = least, to = most;
    while (from <= most && mixAt(from)) from++;
    for (to = from; to < most && !mixAt(to + 1); to++) {}
    var room = from <= most && from + (polls ? gap : 0) <= to;
    var none = function (r, m) {
      return 'With every answer a reaction (react ' + r + ' ms) the test is ' + (m === TIGHT ? 'too tight for the solution itself too: give a larger time.floor or tolerance, or move the events' : 'refused too: ' + mixText(spec, trial, sol, m, r, true));
    };
    if (!room && waits && polls) {
      return 'Its answers come ' + ms(lowest) + ' to ' + ms(M) + ' after their events, as it looks only now and then: this solution polls and then waits; its wait can\'t be graded reliably.' +
        ' Make the solution read the input in a tight loop, so its delay is just the wait, or grade the order only ("tolerance": null). ' + (upMix ? none(up, upMix) : 'A react of ' + up +
        ' ms or more accepts the test, but a program that forgets the wait then passes');
    }
    if (!room && upMix) return none(up, upMix);
    if (!room && waits === false) return 'It answers at its next look, so it polls: set time.react to at least ' + up + ' ms, so that every answer is a reaction';
    if (how === 'near') return 'The solution answers in about react; raise react well above its polling interval or well below its delay: ' + (upMix ? '' : 'with react ' + up + ' ms or more every answer is a reaction' + (room ? ', ' : '')) +
      (room ? 'with react ' + from + ' to ' + to + ' ms every one is a deliberate delay' : '');
    if (!room) return 'Set time.react to at least ' + up + ' ms, so that every answer is a reaction' + tail;
    return (how === 'tight' ? 'A solution that polls answers an event up to its polling interval later: set' : 'Set') + ' time.react to at least ' + from + ' ms' + tail;
  }

  // The solution's run of a trial in the cache: a case is its name (cases have
  // different names), its inputs, its events and its until.
  function solveKey(trial) { return (trial.key || trial.name) + '|' + JSON.stringify(trial.values) + '|' + JSON.stringify(trial.events || null) + '|' + trial.until; }

  // A warning for the teacher: the test's steps, with until, under what a run
  // to until may take at 2 clocks an instruction. A right program that waits
  // in a loop of its own, not in WT1MS or WTNMS, can then time out.
  function stepsWarnings(spec) {
    if (!spec.time || !spec.stepsGiven) return [];
    var until = randomUntil(spec);
    spec.cases.forEach(function (c) { if (c.until !== undefined && (until === null || c.until > until)) until = c.until; });
    if (until === null) return [];
    var end = endOf(spec, until), need = stepsTo(spec, end, 1);
    if (spec.steps >= need || need > MAX_STEPS) return [];   // over MAX_STEPS: stepsNote
    return ['steps: ' + spec.steps + ' instructions may not take a run to ' + ms(end) + ' (until and the margin after it): a program that waits in a loop of its own, not in WT1MS or WTNMS, may need up to ' +
      need + ' at ' + spec.time.clock + ' MHz (' + MIN_CLOCKS + ' clocks an instruction). Such a program, right on the board, would get "did not end"'];
  }
  // A note, not a warning, when no steps a run may take is enough for until:
  // as expected for a long until whose programs wait in WT1MS or WTNMS.
  function stepsNote(spec) {
    if (!spec.time || !spec.stepsGiven) return null;
    var until = randomUntil(spec);
    spec.cases.forEach(function (c) { if (c.until !== undefined && (until === null || c.until > until)) until = c.until; });
    if (until === null) return null;
    var end = endOf(spec, until), need = stepsTo(spec, end, 1);
    if (need <= MAX_STEPS) return null;
    return 'a run to ' + ms(end) + ' with steps ' + spec.steps + ': as expected for a long until whose programs wait in WT1MS or WTNMS, no number of steps covers a program that waits in a loop of its own' +
      ' (it could need ' + need + ' at ' + spec.time.clock + ' MHz, more than the ' + MAX_STEPS + ' a run may take). The solution reached the end of its runs. Check that the students\' programs wait in WT1MS or WTNMS too:' +
      ' one that waits in a loop of its own gets "did not end", and its feedback says the limit is the test\'s';
  }

  // Warnings for the teacher, after the solution passed its own test (cache
  // holds its runs): a duration of the solution so short that the floor lets
  // one half or twice as long pass there, such as a tone an octave off. The
  // durations between two of its changes with no event between them are
  // looked at; the first, from the start, is what the floor is for.
  function floorWarnings(spec, trials, cache) {
    var tm = spec.time, out = [];
    if (!tm || tm.tolerance === null) return out;
    var tol = tm.tolerance / 100;
    spec.outputs.forEach(function (o, k) {
      if (!isList(o)) return;
      var best = null;
      trials.forEach(function (trial) {
        var sol = cache[solveKey(trial)];
        if (!sol || sol.status !== 'ok') return;
        var list = sol.outputs[k], until = untilOf(spec, trial), events = trial.events || spec.events;
        for (var i = 1; i < list.length && (o.count ? i < o.count : until === null || timeOf(o, list[i]) <= until); i++) {
          var a = timeOf(o, list[i - 1]), b = timeOf(o, list[i]);
          if (events.some(function (x) { return x.t > a && x.t <= b; })) continue;
          if (!best || b - a < best.d) best = { d: b - a, i: i, trial: trial.name };
        }
      });
      if (!best) return;
      var lo = best.d * (1 - tol) - tm.floor, hi = best.d * (1 + tol) + tm.floor;
      if (lo > best.d / 2 && hi < best.d * 2) return;
      out.push(o.name + ': the solution\'s shortest duration is ' + ms(best.d) + ' (from ' + (o.kind === 'ports' ? 'write' : 'change') + ' ' + best.i + ' to ' + (best.i + 1) + ' on ' + best.trial + '), and with time.floor ' + ms(tm.floor) +
        ' anything from ' + ms(Math.max(0, lo)) + ' to ' + ms(hi) + ' passes there: ' + (lo <= best.d / 2 && hi >= best.d * 2 ? 'half or twice as long' : lo <= best.d / 2 ? 'half as long' : 'twice as long') +
        ' too. Keep time.floor well under the shortest duration that matters: ' + (tol < 0.5 ? 'use a floor under ' + ms(best.d * (0.5 - tol)) : 'with a tolerance of 50% half as long always passes'));
    });
    return out;
  }
  // Warnings for the teacher, after the solution passed its own test (cache
  // holds what its runs gave): the answers whose spread over where their
  // event falls was not checked, as the solution answers otherwise when the
  // event comes a little later (spreadOff).
  function spreadWarnings(spec, trials, cache) {
    var out = [];
    Object.keys(cache).forEach(function (key) {
      if (key.indexOf(SPREAD) !== 0 || !cache[key].notes) return;
      cache[key].notes.forEach(function (n) { if (out.indexOf(n) < 0) out.push(n); });
    });
    return out;
  }

  // null when the run matches, else what went wrong.
  function judge(spec, trial, want, got, answer) {
    var base = { trial: trial.name, values: trial.values, fill: trial.fillBytes, status: got.status, steps: got.steps, dataAt: got.dataAt,
      regs: regsFor(trial), events: spec.time ? trial.events || spec.events : null, until: untilOf(spec, trial), time: got.time, stop: got.stop, irqNotes: got.irqNotes };
    if (got.status === 'ok') {
      var d = diff(spec, trial, want, got, answer);
      if (!d.length) return null;
      base.diffs = d; base.message = 'Wrong ' + d.map(function (x) { return x.why === 'time' ? 'timing of ' + x.name : x.name; }).join(', ') + ' on ' + trial.name + '.';
      return base;
    }
    base.message = got.status === 'fault' ? 'It stopped on an error: ' + got.message : got.message;
    // A cap the test set, not the grader's: the run may be right, only slower in instructions.
    if (got.status === 'timeout' && spec.time && spec.stepsGiven && untilOf(spec, trial) !== null) {
      base.message += ' That limit is the test\'s ("steps"), not the board\'s: a program that waits in a loop of its own, not in WT1MS or WTNMS, takes more instructions. Ask your teacher if your program is right.';
    }
    return base;
  }

  // Makes a failing random input smaller, one value at a time: a number goes
  // to the lowest value that still fails (halving between the low end and
  // it); a string loses characters, then its characters become 'A'. A change
  // is kept while the program still fails. SHRINK_RUNS runs at most, and it
  // stops after MAX_TIMEOUTS of them time out. null when nothing got smaller.
  function shrink(spec, src, trial, run, solve) {
    var budget = SHRINK_RUNS, cur = clone(trial.values), timeouts = 0;
    // Every smaller input keeps the trial's fill; the cache key says so, so
    // the solution runs once per input and students never share a fill.
    var key = trial.name + ' (smaller)';
    // The trial's other fill, kept the same for every smaller input.
    if (trial.other && !trial.otherTrial) expected(spec, trial, solve);
    function other(values) {
      var o = trial.otherTrial;
      return o ? { name: 'smallest failing input', key: key + ' (other fill)', values: values, fill: o.fill, fillBytes: o.fillBytes, regValues: regsFor(o), events: o.events, until: o.until, again: true } : undefined;
    }
    var last = null;   // the failure of the smallest input so far
    function fails(values) {
      if (budget-- <= 0 || timeouts >= MAX_TIMEOUTS) { budget = 0; return false; }
      var t = { name: 'smallest failing input', key: key, values: values, fixed: false, expect: null, fill: trial.fill, fillBytes: trial.fillBytes, other: trial.other, otherTrial: other(values),
        events: trial.events, until: trial.until };
      var exp = expected(spec, t, solve);
      if (exp.error) return false;
      var got = run(src, planFor(spec, t)), got1 = got;
      if (got.status === 'timeout') timeouts++;
      var f = judge(spec, t, exp.want, got, exp.answer);
      if (!f && t.otherTrial && budget-- > 0) {   // and with the other fill, as in grading
        var e2 = expected(spec, t.otherTrial, solve);
        if (!e2.error) {
          got = run(src, planFor(spec, t.otherTrial));
          if (got.status === 'timeout') timeouts++;
          f = judge(spec, t.otherTrial, e2.want, got, e2.answer);
          // It failed on the other fill: the first run is the one on the other fill for it.
          if (f) { exp = e2; f.passedFirst = true; if (got1.status === 'ok') { f.other = got1.outputs; f.otherFill = t.fillBytes; } }
        }
      }
      if (f) { f.want = exp.want; last = f; }
      return !!f;
    }
    var changed = true;
    while (changed && budget > 0) {
      changed = false;
      spec.inputs.forEach(function (inp) {
        if (inp.values) return;   // only the listed values are allowed
        var v = cur[inp.name];
        if (inp.type === 'string') {
          for (var i = v.length - 1; i >= 0 && budget > 0; i--) {
            var s = v.slice(0, i) + v.slice(i + 1);
            if (s.length >= inp.length[0] && tryIt(inp, s)) { v = s; changed = true; }
          }
          for (var j = 0; j < v.length && budget > 0; j++) {
            if (v[j] === 'A' || (inp.alphabet && inp.alphabet.indexOf('A') < 0)) continue;
            var s2 = v.slice(0, j) + 'A' + v.slice(j + 1);
            if (tryIt(inp, s2)) { v = s2; changed = true; }
          }
          return;
        }
        // A number: the low end if that still fails, else the lowest failing
        // value found by halving between the low end (passes) and it (fails).
        var list = Array.isArray(v) ? v.slice() : [v];
        for (var k = 0; k < list.length && budget > 0; k++) {
          var lo = inp.min, hi = list[k];
          if (hi <= lo) continue;
          var set = function (x) { var next = list.slice(); next[k] = x; return tryIt(inp, Array.isArray(v) ? next : next[0]) ? next : null; };
          var got = set(lo);
          if (got) { list = got; changed = true; continue; }
          while (hi - lo > 1 && budget > 0) {
            var mid = lo + ((hi - lo) >> 1);
            got = set(mid);
            if (got) { list = got; hi = mid; changed = true; } else lo = mid;
          }
        }
      });
    }
    function tryIt(inp, value) {
      var values = clone(cur); values[inp.name] = value;
      if (fails(values)) { cur = values; return true; }
      return false;
    }
    // The other fill for the smallest input too, to tell unwritten bytes for sure.
    if (last && last.diffs && !last.other && trial.otherTrial) {
      var o2 = other(last.values), g2 = run(src, planFor(spec, o2));
      if (g2.status === 'ok') { last.other = g2.outputs; last.otherFill = o2.fillBytes; }
    }
    return last;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ---- the student's feedback ------------------------------------------------

  var RESULT_TEXT = {
    pass: 'passed', wrong: 'wrong result', timeout: 'did not end', fault: 'stopped on an error',
    assemble_error: 'does not assemble', no_file: 'nothing to grade', several_files: 'several .asm files'
  };

  function showValue(o, v, from) {
    if (v === undefined) return '(nothing)';
    if (o.kind === 'display') {   // long text: 200 characters, from where it differs
      var t = String(v).slice(from || 0, (from || 0) + 200);
      return (from ? 'from character ' + (from + 1) + ': ' : '') + JSON.stringify(t) + (String(v).length > (from || 0) + 200 ? '... (' + String(v).length + ' characters)' : '');
    }
    if (isList(o)) {   // 12 writes or changes at most, from where they differ
      var unit = o.kind === 'ports' ? 'write' : 'change';
      if (!v.length) return o.kind === 'ports' ? '(no OUT)' : '(no change)';
      var w = v.slice(from || 0, (from || 0) + 12).map(function (x) { return itemText(o, x); }).join('; ');
      return (from ? 'from ' + unit + ' ' + (from + 1) + ': ' : '') + w + (v.length > (from || 0) + 12 ? '; ... (' + v.length + ' ' + unit + 's)' : '');
    }
    if (o.kind === 'register') return o.type === 'flag' ? String(v) : hex(v, o.type === 'word' ? 4 : 2);
    if (o.type === 'string') {
      var term = v.length && v[v.length - 1] === 0, body = v.slice(0, term ? -1 : v.length);
      return (from ? 'from character ' + (from + 1) + ': ' : '') + quote(body.slice(from || 0), term ? body.length : 0) + (term ? '' : ' (no 0 byte in the ' + v.length + ' bytes looked at)');
    }
    // Bytes or words: 16 at most, from where they differ.
    var vals = v.slice(from || 0, (from || 0) + 16).map(function (x) { return hex(x, o.type === 'word' ? 4 : 2); }).join(' ');
    return (from ? 'from value ' + (from + 1) + ': ' : '') + vals + (v.length > (from || 0) + 16 ? ' ... (' + v.length + ' values)' : '');
  }
  // OUT 90H,01H at 500 ms, or 01H at 500 ms.
  function itemText(o, x) {
    var t = timeOf(o, x);
    return (o.kind === 'ports' ? 'OUT ' + hex(x[0], 2) + ',' + hex(x[1], 2) : hex(x[0], 2)) + (t === undefined ? '' : ' at ' + ms(t));
  }
  function eventText(e) {
    if (e.kind === 'key') return 'key ' + (e.codes.length === 1 && (e.codes[0] < 32 || e.codes[0] > 126) ? hex(e.codes[0], 2) : quote(e.codes, 0, 20));
    if (e.kind === 'object') return 'object ' + (e.near ? 'near' : 'far');
    if (e.kind === 'pot') return 'potentiometer at ' + hex(e.value, 2);
    if (e.kind === 'irq') return 'IR' + e.level + ' request';
    return 'port ' + hex(e.port, 2) + ' reads ' + hex(e.value, 2);
  }
  // Why a list of writes or changes failed, in one or two sentences.
  function changeWhy(o, d, f) {
    var unit = o.kind === 'ports' ? 'write' : 'change', Unit = unit.charAt(0).toUpperCase() + unit.slice(1), n = d.i + 1, W = d.want;
    if (d.why === 'value') return 'They differ first at ' + unit + ' ' + n + '.';
    if (d.why === 'missing') {
      var tw = timeOf(o, W[d.i]);
      var end = f.time === undefined ? '' : f.stop === 'waiting' ? '; at ' + ms(f.time) + ' the program waited in a HLT that nothing would wake'
        : f.stop === 'ended' ? '; the program ended at ' + ms(f.time) : '; the run was stopped at ' + ms(f.time);
      return Unit + ' ' + n + ' never came' + (tw !== undefined ? ' (the solution\'s came at ' + ms(tw) + ')' : '') + end + '.';
    }
    if (d.why === 'extra') return 'One ' + unit + ' too many: ' + itemText(o, d.got[d.i]) + '. The solution makes ' + W.length + (f.until !== null && f.until !== undefined ? ' by ' + ms(f.until) : '') + '.';
    if (!d.event) return Unit + ' ' + n + ' came ' + ms(d.gotDur) + ' after ' + (d.i ? 'the one before it' : 'the start') + '; the solution\'s came ' + ms(d.wantDur) +
      ' after (allowed: ' + ms(Math.max(0, d.lo)) + ' to ' + ms(d.hi) + ').';
    // The answer to an event: timed from the event.
    var dw = timeOf(o, W[d.i]) - d.event.t, dg = timeOf(o, d.got[d.i]) - d.event.t;
    return 'The ' + eventText(d.event) + ' came at ' + ms(d.event.t) + '; ' + unit + ' ' + n + ' came ' + (dg <= 0 ? (dg ? ms(-dg) + ' before it' : 'at the same time') : ms(dg) + ' after it') +
      ', the solution\'s ' + ms(dw) + ' after it (allowed: ' + (d.reaction ? 'any time after it, up to ' + ms(d.ehi) + ', as the solution\'s is a reaction' : ms(d.elo) + ' to ' + ms(d.ehi) + ' after it') + ').';
  }
  // The bytes after an output that the program changed.
  function afterText(o, d, f) {
    var fill = f.fill && f.fill[o.name];
    var list = d.changed.slice(0, 8).map(function (c) { return offsetText(o, c[0]) + (fill ? ' (was ' + hex(fill[c[0]], 2) + ', now ' + hex(c[1], 2) + ')' : ' (now ' + hex(c[1], 2) + ')'); });
    return 'It wrote past ' + o.name + where(o) + ': ' + list.join(', ') + (d.changed.length > 8 ? ', ...' : '') + '. The ' + o.after + ' byte' + (o.after > 1 ? 's' : '') +
      ' after it' + (o.type === 'string' ? ' (after the string\'s own 0)' : '') + ' must stay as they were.';
  }
  // With no tolerance the times are not compared, so they are not shown.
  function untimed(spec, o, d) {
    if (!d.why || d.why === 'after' || !spec.time || spec.time.tolerance !== null) return d;
    var c = {};
    Object.keys(d).forEach(function (k) { c[k] = d[k]; });
    c.want = bareList(o, d.want); c.got = bareList(o, d.got);
    return c;
  }
  // One difference on one line, for the CSV and for a message to the teacher.
  function diffLine(spec, d) {
    var o = spec.outputs[d.k];
    d = untimed(spec, o, d);
    if (d.why === 'after') return o.name + ': wrote past it, at ' + d.changed.slice(0, 4).map(function (c) { return offsetText(o, c[0]); }).join(', ') + (d.changed.length > 4 ? ', ...' : '');
    if (d.why) {
      var unit = o.kind === 'ports' ? 'write' : 'change', n = d.i + 1;
      if (d.why === 'value') return o.name + ' ' + unit + ' ' + n + ' expected ' + itemText(o, d.want[d.i]) + ', got ' + itemText(o, d.got[d.i]);
      if (d.why === 'missing') return o.name + ' ' + unit + ' ' + n + ' (' + itemText(o, d.want[d.i]) + ') never came';
      if (d.why === 'extra') return o.name + ' one ' + unit + ' too many: ' + itemText(o, d.got[d.i]);
      if (d.event) {
        var dg = timeOf(o, d.got[d.i]) - d.event.t;
        return o.name + ' ' + unit + ' ' + n + ' came ' + (dg <= 0 ? ms(-dg) + ' before ' : ms(dg) + ' after ') + 'the ' + eventText(d.event) + ' at ' + ms(d.event.t) + ', expected ' + ms(timeOf(o, d.want[d.i]) - d.event.t) +
          ' after it (' + (d.reaction ? 'up to ' + ms(d.ehi) : ms(d.elo) + ' to ' + ms(d.ehi)) + ')';
      }
      return o.name + ' ' + unit + ' ' + n + ' came ' + ms(d.gotDur) + ' after ' + (d.i ? 'the one before' : 'the start') + ', expected ' + ms(d.wantDur) + ' (' + ms(Math.max(0, d.lo)) + ' to ' + ms(d.hi) + ')';
    }
    var from = diffFrom(o, d.want, d.got);
    return o.name + ' expected ' + showValue(o, d.want, from) + ', got ' + showValue(o, d.got, from);
  }
  function regsText(r) {
    var w = function (v) { return ('000' + v.toString(16).toUpperCase()).slice(-4); };
    var set = [['CF', 0x1], ['PF', 0x4], ['AF', 0x10], ['ZF', 0x40], ['SF', 0x80], ['OF', 0x800]].filter(function (x) { return r.flags & x[1]; }).map(function (x) { return x[0]; });
    return ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP'].map(function (n) { return n + '=' + w(r[n]); }).join(' ') + ', flags set: ' + (set.join(' ') || 'none');
  }
  // A string as the student would type it: "AB\x0D". Long ones are cut at 40.
  function quote(bytes, total, max) {
    var s = '', cut = max || 40;
    bytes.slice(0, cut).forEach(function (b) {
      s += b === 34 ? '\\"' : b === 92 ? '\\\\' : b >= 32 && b < 127 ? String.fromCharCode(b) : '\\x' + ('0' + b.toString(16).toUpperCase()).slice(-2);
    });
    return '"' + s + '"' + (bytes.length > cut ? '...' + (total ? ' (' + total + ' characters)' : '') : '');
  }
  // "They differ from character 71; expected is 70 characters, got 55."
  // An output's place plus n bytes: 411FH, or RESULT+287.
  function offsetText(o, n) {
    var base = null;
    try { base = num(o.at, ''); } catch (e) {}
    return base !== null ? hex(base + n, 4) : String(o.at) + (n ? '+' + n : '');
  }
  function differAt(o, want, got) {
    if (o.kind === 'register') return '';
    var isStr = o.type === 'string', A = o.kind === 'display' ? String(want) : want || [], B = o.kind === 'display' ? String(got) : got || [];
    var i = 0;
    while (i < A.length && same(A[i], B[i])) i++;
    var len = function (x) { return isStr && x.length && x[x.length - 1] === 0 ? x.length - 1 : x.length; };
    var list = o.kind === 'memory' && !isStr, unit = o.kind === 'ports' ? 'writes' : list ? 'values' : 'characters';
    if (list) return A.length > 1 ? 'They differ first at value ' + (i + 1) + ' of ' + A.length + ', at ' + offsetText(o, i * (o.type === 'word' ? 2 : 1)) + '.' : '';
    if (!i && len(A) === len(B)) return '';
    var ended = function (x) { return !isStr || (x.length && x[x.length - 1] === 0); };
    var many = function (n) { return n + ' ' + (n === 1 ? unit.replace(/s$/, '') : unit); };
    return 'They differ from ' + (o.kind === 'ports' ? 'write ' : 'character ') + (i + 1) + '; expected has ' + many(len(A)) + ', got ' +
      (ended(B) ? many(len(B)) : 'no 0 byte in the ' + B.length + ' looked at') + '.';
  }
  // Where two long values start to differ, less a little, to show them from there.
  function diffFrom(o, want, got) {
    if (o.kind === 'register') return 0;
    var A = o.kind === 'display' ? String(want) : want || [], B = o.kind === 'display' ? String(got) : got || [], i = 0;
    while (i < A.length && same(A[i], B[i])) i++;
    var near = o.kind === 'ports' || (o.kind === 'memory' && o.type !== 'string') ? 3 : 10;
    return i > 3 * near ? i - near : 0;
  }
  // max values at most; with wrap, 16 a line (for the feedback file).
  function showInput(inp, v, max, wrap) {
    if (inp.type === 'string') return quote(v.split('').map(function (c) { return c.charCodeAt(0); }), v.length, max || 40);
    var list = Array.isArray(v) ? v : [v], n = max || 32, rows = [];
    var vals = list.slice(0, n).map(function (x) { return hex(x, inp.type === 'word' ? 4 : 2); });
    for (var i = 0; i < vals.length; i += wrap ? 16 : vals.length) rows.push(vals.slice(i, i + (wrap ? 16 : vals.length)).join(' '));
    return rows.join(wrap || ' ') + (list.length > n ? ' ... (' + list.length + ' values)' : '');
  }
  function where(x) {
    return x.kind === 'memory' ? ' (' + place(x.at) + ')' : x.kind === 'port' ? '' : x.kind === 'register' && x.name !== x.reg ? ' (' + x.reg + ')' : '';
  }

  // The output memory still holds what was put there before the run.
  // Every byte kept the fill, on both fills.
  function untouched(o, got, fill, got2, fill2) {
    if (!fill || !fill2 || !got2 || o.kind !== 'memory' || !got || !got.length) return false;
    var bytesOf = function (list) { var b = []; list.forEach(function (w) { if (o.type === 'word') b.push(w & 0xFF, w >> 8); else b.push(w); }); return b; };
    var G = bytesOf(got), H = bytesOf(got2), i;   // a string is read up to its own 0 byte in each run
    for (i = 0; i < G.length; i++) if (G[i] !== fill[i]) return false;
    for (i = 0; i < H.length; i++) if (H[i] !== fill2[i]) return false;
    return true;
  }
  // The wrong bytes of a memory output that still hold the fill, as places.
  // Only where the run on the other fill also kept its fill byte; in a string,
  // only up to where the expected one ends.
  function unwritten(o, want, got, fill, got2, fill2) {
    if (!fill || !fill2 || !got2 || o.kind !== 'memory' || !got) return [];
    var bytesOf = function (list) { var b = []; list.forEach(function (w) { if (o.type === 'word') b.push(w & 0xFF, w >> 8); else b.push(w); }); return b; };
    var G = bytesOf(got), H = bytesOf(got2), W = bytesOf(want || []), out = [];
    for (var i = 0; i < G.length && i < W.length && i < H.length; i++) if (G[i] === fill[i] && H[i] === fill2[i] && G[i] !== W[i]) out.push(offsetText(o, i));
    return out;
  }
  function describeFail(spec, f, lines) {
    spec.inputs.forEach(function (inp) {
      if (inp.name in f.values) lines.push('  Input ' + inp.name + where(inp) + ': ' + showInput(inp, f.values[inp.name], 512, '\n    '));
    });
    if (f.events && f.events.length) {
      lines.push('  Events: ' + f.events.slice(0, 12).map(function (e) { return eventText(e) + ' at ' + ms(e.t); }).join('; ') + (f.events.length > 12 ? '; ... (' + f.events.length + ' events)' : ''));
    }
    if (f.regs) lines.push('  Registers at the start: ' + regsText(f.regs));
    if (f.diffs) {
      f.diffs.forEach(function (d) {
        var o = spec.outputs[d.k];
        if (d.why === 'after') { lines.push('  ' + afterText(o, d, f)); return; }
        if (d.why) {   // a list of writes or changes, in a run with a timeline
          d = untimed(spec, o, d);
          var at = d.i > 9 ? d.i - 3 : 0;
          lines.push('  Expected ' + o.name + ': ' + showValue(o, d.want, at));
          lines.push('  Got      ' + o.name + ': ' + showValue(o, d.got, at));
          lines.push('  ' + changeWhy(o, d, f));
          return;
        }
        var from = diffFrom(o, d.want, d.got);   // two long values alike at the start: shown from where they differ
        lines.push('  Expected ' + o.name + where(o) + ': ' + showValue(o, d.want, from));
        lines.push('  Got      ' + o.name + where(o) + ': ' + showValue(o, d.got, from));
        var at = differAt(o, d.want, d.got);
        if (at) lines.push('  ' + at);
        var fill = f.fill && f.fill[o.name];
        var got2 = f.other && f.other[d.k], fill2 = f.otherFill && f.otherFill[o.name];
        if (o.prefill === 'random' && untouched(o, d.got, fill, got2, fill2)) lines.push('  (These are the random bytes put there before the run, unchanged: the result was not stored here. Memory does not start at 0, on the board either.)');
        else if (o.prefill === 'random') {
          var left = unwritten(o, d.want, d.got, fill, got2, fill2);
          var many = left.length > 1;
          if (left.length) lines.push('  (Byte' + (many ? 's ' : ' ') + left.slice(0, 8).join(', ') + (left.length > 8 ? ', ...' : '') +
            (many ? ' still hold the random bytes' : ' still holds the random byte') + ' put there before the run, unchanged.)');
        }
      });
    } else lines.push('  ' + f.message);
    (f.irqNotes || []).forEach(function (n) { lines.push('  ' + n); });
    if (f.regs && f.passedFirst) lines.push('  (The run with the registers at 0 passed, this one did not. The board does not clear them before your program: set a register before you use it.)');
    if (f.diffs && f.dataAt && f.dataAt.length && !lines.some(function (l) { return /defines data at/.test(l); })) lines.push('  (The program defines data at ' + f.dataAt.join(', ') + ' with DB or DW. That place is filled before each run, so only what the program writes there counts.)');
  }

  // A short text for the student.
  function feedback(spec, v, seed) {
    var lines = [spec.title, 'Result: ' + (RESULT_TEXT[v.result] || v.result)];
    if (v.result === 'assemble_error') {
      lines.push('');
      if (/^Line \d+/.test(v.message)) lines.push('The assembler says:');
      lines.push(v.message);
      return lines.join('\n') + '\n';
    }
    if (v.result === 'no_file' || v.result === 'several_files') { lines.push('', v.message); return lines.join('\n') + '\n'; }
    if (v.casesTotal) lines.push('Fixed cases: ' + v.casesPassed + ' of ' + v.casesTotal + ' passed.');
    if (v.randomTotal) lines.push('Random inputs: ' + v.randomPassed + ' of ' + v.randomTotal + ' passed (the same inputs every time: seed ' + seed + ').' +
      (v.skipped ? ' After three runs that did not end, ' + v.skipped + ' were not run.' : ''));
    if (v.firstFail) {
      // A label or code problem before any run passed: it is the same for every input.
      if (v.firstFail.status === 'label' && !v.casesPassed && !v.randomPassed) lines.push('', 'The program could not be tested:', '  ' + v.firstFail.message);
      else {
        lines.push('', (/^random #/.test(v.firstFail.trial) ? 'First failing random input (' + v.firstFail.trial + ')' : 'First failing case: ' + v.firstFail.trial) + '.');
        describeFail(spec, v.firstFail, lines);
      }
    }
    if (!v.firstFail && v.message) lines.push('', v.message);
    if (v.shrunk && !same(v.shrunk.values, v.firstFail && v.firstFail.values)) {
      lines.push('', 'Smallest failing input found:');
      describeFail(spec, v.shrunk, lines);
    }
    lines.push('', 'Compared: ' + spec.outputs.map(function (o) { return o.name + where(o) + (o.after ? ' and the ' + o.after + ' byte' + (o.after > 1 ? 's' : '') + ' after it' : ''); }).join(', ') +
      '. SP, IP and everything else are not compared.' + timeText(spec));
    return lines.join('\n') + '\n';
  }
  // How a run with a timeline is compared, for the Compared line.
  function timeText(spec) {
    var tm = spec.time;
    if (!tm) return '';
    var s = tm.until !== null ? ' The run is compared up to ' + ms(tm.until) + ' of the board\'s time (at ' + tm.clock + ' MHz).' : ' Times are the board\'s, at ' + tm.clock + ' MHz.';
    if (tm.until !== null && spec.outputs.some(function (o) { return !isList(o); })) s += ' Registers, memory and the display are read when the run stops, a little after that.';
    if (tm.tolerance === null) return s + ' The order and the values of the changes are compared, not their times.';
    var events = spec.events.length || spec.cases.some(function (c) { return c.events && c.events.length; });
    return s + ' The changes must come in the same order with the same values.' + (events ? ' A change the solution makes in answer to an event is timed from that event, and never before it:' +
      ' if the solution\'s came within ' + ms(tm.react) + ' of the event (a reaction), any time up to ' + ms(tm.react) + ' after it passes; if later (a deliberate delay), ' + tm.tolerance + '% and ' + ms(tm.react) + ' sooner or later than the solution\'s.' +
      ' Any other change' : ' Each') + ' may come ' + tm.tolerance + '% (and ' + ms(tm.floor) + ') sooner or later than the solution\'s, counted from the one before it.';
  }

  // " (VALUE FFFFH, N 03H)": a trial's inputs, for a message to the teacher.
  function inputsText(spec, values) {
    var t = spec.inputs.filter(function (inp) { return inp.name in values; }).map(function (inp) { return inp.name + ' ' + showInput(inp, values[inp.name]); }).join(', ');
    return t ? ' (' + t + ')' : '';
  }

  // One line for the CSV: the first failure, with its input.
  function summary(spec, v) {
    if (v.result === 'pass') return '';
    var f = v.firstFail;
    if (f && f.diffs) {
      var ins = spec.inputs.filter(function (inp) { return inp.name in f.values; })
        .map(function (inp) { return inp.name + ' ' + showInput(inp, f.values[inp.name], inp.type === 'string' ? 40 : 8); }).join(', ');
      return (f.trial + ': ' + f.diffs.map(function (d) { return diffLine(spec, d); }).join('; ') + (ins ? ' (input ' + ins + ')' : '')).slice(0, 500);
    }
    return ((f && f.trial ? f.trial + ': ' : '') + String(v.message || '').split('\n')[0]).slice(0, 500);
  }

  var api = {
    FORMAT: FORMAT, parseSpec: parseSpec, makeTrials: makeTrials, planFor: planFor,
    gradeProgram: gradeProgram, feedback: feedback, summary: summary, floorWarnings: floorWarnings, spreadWarnings: spreadWarnings, stepsWarnings: stepsWarnings, stepsNote: stepsNote, RESULT_TEXT: RESULT_TEXT, rng: rng
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;   // require('./check.js') in Node
  (typeof globalThis !== 'undefined' ? globalThis : root).WB86Grader = api;    // a page, or tests/run.sh
})(this);
