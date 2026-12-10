# Grader

Grades students' `.asm` files against an assignment's test, on the teacher's
computer. The page has no "check" button: students write and run their
programs in workbench86 as before, and the teacher grades the collected files
in one go.

```bash
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json submissions/
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json --check
```

The first command grades every submission and writes `submissions-grades/grades.csv`
and `submissions-grades/feedback/<student>.txt`. The second only checks the
test: the teacher's solution must pass its own fixed cases and every random
input, and must write every output it is compared on (see below); with a
timeline, it must also pass with its times shorter and longer by the
tolerance, and its events must let an answer be told apart (below). Warnings
say when the floor lets one of its durations half or twice as long pass, and
when `steps` is under what a run to `until` may take. The first command makes the same check before grading
anyone. Both need Node.js, and nothing else.

## What is compared

Only what the test names, as Fredrik Nordvall Forsberg proposed:

- registers (`AX`, `AL`, ... and the flags `CF`, `ZF`, `SF`, `OF`, `PF`, `AF`, `DF`);
- memory from an address or a label: bytes, words, or a string up to its 0 byte;
- the text the program writes to the PAT display (INT 28H);
- the values it writes with `OUT` to chosen ports, in order;
- the levels it drives on Port 1 or Port 2, as the LEDs card draws them, and
  the values the motor's DAC gets, in order; with a timeline of events (below),
  each change with its time.

SP, IP and everything the test does not name are not compared, so a student
who gets the right result another way passes: other registers, a loop in place
of straight-line code, string instructions, a `PUSH` that is never popped.

Every test runs on fixed cases and on random inputs, and the teacher's
solution, run on the same inputs, gives the expected outputs.

- **Random inputs** come from a seeded generator, so a run can be repeated: the
  same seed gives the same inputs on every computer. A quarter of the values
  are edge values (the ends of the range, one in from them, and 7FH and 80H, or
  7FFFH and 8000H for a word), and a quarter of the strings have an edge length
  (the shortest, the longest, one in from them), where mistakes hide.
- **Output memory is filled first.** Before each run the memory the test
  compares gets random bytes, the same for the solution and the student, so a
  program that writes nothing cannot pass on a lucky zero; the feedback says so
  when the bytes it got are these, unchanged, or
  names the bytes that still hold them (checked on both fills, so a byte that
  matched by chance is not named). Each `assignment.md` with a memory output
  tells the student that memory does not start at 0. Every case and every random input runs
  twice, with two different fills, so nothing passes because a byte happened
  to be right.
- **Registers do not start at 0 either.** The first of the two runs starts with
  AX, BX, CX, DX, SI, DI, BP and the flags CF, PF, AF, ZF, SF and OF at 0, as
  the simulator does; the second with seeded random values in them, as the board
  may leave them. The segments, SP, DF, IF and TF start as the loader sets them
  (DF at 0); what the PAT monitor leaves in DF is not known. A program that
  adds into AL without setting it first fails the second run, and the
  feedback shows the registers it started with.
- **Bytes after an output can be kept.** With `"after": k` on a memory output,
  the k bytes after it (after a string's own 0 byte) are filled too and must
  hold the same bytes when the run ends. A program that stores AX where a byte
  is asked for, or writes past a string's 0, fails, and the feedback names the
  bytes it changed.
- **At a label, the program's own bytes are not filled.** An output at a
  label (`COUNT`) keeps the bytes the program defines there (a `COUNT DB 0` it
  counts in keeps its 0). So such an output is not protected by the fill: a
  program that never writes `RESULT DB 0` passes a case whose answer is 0.
  Give such a test cases whose answers are not the label's first value. An
  output at an address (`2000H`) is filled byte for byte, whatever the student
  defines there, so a `DB 64 DUP(0)` of the student's own does not count as
  the answer; the feedback says so.
- **The solution must write what is compared.** It also runs with other bytes
  in the output memory and random values in the registers; an output that
  changes with them is one it does not always write, or one that follows a
  register it never sets, and the test is refused, since the students would be
  graded against chance. So is a solution that changes the bytes after an
  output it has `after` on.
- **An input or output place may not lie on the program's code** (as with an
  `ORG` that puts the code there), and an address must be within the segment
  (0..0FFFFH); either is reported. A string output at a label is the exception:
  it is read only up to its 0 byte, so its `count` may reach past the buffer.
  Another `ORG` is fine as long as the code stays clear of them.

When a random input gives a wrong result or a fault, the grader makes it as
small as it can (a number goes down to the lowest value that still fails, a
string loses characters) and the feedback shows both. This takes at most 300
more runs of the student's program, and stops after three of them time out. An
input on which the program did not end is not made smaller.

Long values are cut in the feedback, from where the expected and the actual
ones differ: a string at 40 characters, the display text at 200, the `OUT`
writes or the changes at 12, a list of bytes or words at 16 values; a line under them says
where they differ and how long each is. Input lists are shown whole, 16
values a line (up to 512). The CSV's `detail` is at most 500 characters,
with what differs first and the input after it. Numbers are written as in
the assembler (`0AAH`); a character in a string that cannot be printed is
written `\xAA`.

## Programs that use the board

A test can give a timeline of events, in ms of the board's time, and compare
what the program drives:

```json
"time": { "until": 100, "tolerance": 10, "react": 30 },
"events": [ { "at": 20, "pot": "40H" }, { "at": 50, "key": "3" }, { "at": 80, "irq": 0 } ],
"outputs": [ { "name": "motor", "dac": true }, { "name": "piezo", "lines": "90H", "mask": "20H" } ]
```

- **Events.** `key`: a string of characters, or a key code, put in the
  keypad's queue that `GETIN` reads. `object`: `"near"` or `"far"`, for the
  proximity sensor. `pot`: the potentiometer the ADC reads (it starts at 80H).
  `irq`: a request on IR0, IR1, IR3, IR4 or IR7 of the 8259. `port` with
  `value`: what `IN` reads from a port the simulator does not model, from then
  on. The grader writes them into the simulator's own state (`keyQueue`,
  `objectNear`, `potValue`, `ioPorts`), the state the page's devices use; a
  request goes to the grader's 8259 (below). IR2 cannot be raised: the
  simulator sends it to INT 25H, the timer's vector, not to 22H. IR5 and IR6
  are the MUARTs'.
- **Time** is the board's: the 80286's clocks at `clock` MHz (8 by default;
  one of the page's 6, 8, 10, 12.5 and 16), plus the waits of `WT1MS` and
  `WTNMS`, as the page's Time shows it. A program the timeline drives usually
  never ends: `until` is the time the test compares up to. The run goes on a
  little past it (below) and is stopped there; registers, memory and the
  display are read then, so a program a little slower than the solution is
  read as late as it. Without `until` it runs to `EXIT` or `HLT`, within
  `steps`, and the solution must end. A case can have its own `events` and
  `until`. A run with `until` gets as many instructions as it can take to get
  there (every instruction takes 2 clocks or more), so a right program always
  does, however it waits. That is 10,000,000 at most: a longer `until` is
  refused, and the message gives the longest that fits (about 2 s at 8 MHz).
  A test whose programs spend their time in `WT1MS` or `WTNMS`, which takes
  no instructions, can give `steps` instead: that is then the cap, and the
  teacher answers for it. A right program that waits another way, in a loop
  of its own, can run out of steps before `until` and get `timeout`: `--check`
  warns when `steps` is under what a run to `until` may take at 2 clocks an
  instruction, with that number, and such a student's feedback says the limit
  is the test's. When that number is over 10,000,000, as for an `until` of
  several seconds, no `steps` covers such a program; `--check` says so in a
  note, not a warning: the solution reached the end of its runs, and the
  teacher checks that the students' programs wait in `WT1MS` or `WTNMS` too.
- **Outputs.** `lines` of `90H` (Port 1) or `92H` (Port 2), with an optional
  `mask`; `dac`; and `ports` as before. Each is the list of changes (or
  writes), with the time of each. The grader keeps 100,000 of each list; a
  solution that makes more is refused: give the output a `count`.
- **Order first, then durations.** Every change the solution makes up to
  `until` must come, with the same value, in the same order; one more change
  well before `until` is wrong too. A change the solution makes in answer to
  an event is timed from that event (next). Any other change, a tone or a
  count going on by itself, is timed from the change before it (or the
  start): within `tolerance` percent (10 by default) and `floor` ms (1 by
  default) of the solution's. The durations are compared on the changes both
  runs have before a change missing or one too many is told, so the feedback
  names the first duration that is off. The run goes on past `until` by the
  tolerance and the larger of floor and react, so a slower program still
  shows its last change.
- **`react`, and the answer to an event.** A test with events whose times are
  compared must give `react`: the longest a correct program may take to
  notice an event, such as its polling interval plus a margin. It has no
  default. A change of the solution answers the last event before it (after
  its change before) that it needs: the grader runs the solution again
  without that event, and a change that still comes is not its answer. With
  `d` the time from the event to the solution's answer:
  - `d` up to `react`: a reaction. An answer passes any time after the event
    and up to `react` after it: sooner than the solution's is fine, later
    than `react` fails.
  - `d` over `react`: a deliberate delay. An answer must come within
    `tolerance` percent and `react` ms of `d`, sooner or later, and after the
    event.

  An answer is timed from the event the solution answers, not from an
  earlier one it ignored, so a program that answers the wrong key, or starts
  without waiting for the event, fails.

  Where an event falls between the solution's looks must not move its
  answer by more than `react`. The grader moves each event the solution
  answers later, with the events after it, until the solution answers it at
  another time, and finds that answer by the lines it changes (or its
  value). A solution that looks at its inputs only now and then answers an
  event that comes just after one of its looks later, by up to its polling
  interval, and, after a deliberate delay, one that comes just before a look
  sooner. A right program that looks at other times answers the same way,
  so a test where that is more than `react` is refused, and the message
  gives the `react` it needs. An answer that stays where it is however late
  its event comes, up to the answer itself (an LED shown at a set time if a
  key came before), moves by nothing and is not refused for this. When the
  moved answer comes after `until`, the run goes on until it comes, up to
  the longest run the grader makes (what 10,000,000 instructions of 2 clocks
  cover, or the test's `steps`). An answer the solution has not given by
  then, or gives with another value or not at all when its event comes
  later (after the set time, say), cannot be followed: it is not refused
  for this, and `--check` warns of it.

  A change of the same output that keeps the solution's own time (it comes
  without the event too, such as a line that blinks on the solution's clock
  under the same mask as the line that answers) must not sit where a right
  program may give the answer: anywhere within `react` after the event for a
  reaction, within `react` of the solution's answer for a deliberate delay
  (its runs faster and slower by the tolerance cover the rest). There the two
  can come in the other order, so the output's changes differ; next to the
  answer but outside that range, the time between them can change by more
  than the tolerance and the floor allow. Either way the test is refused from
  the solution's own run, and the message says to give the line that answers
  events its own output in the test: its own mask on the same lines, or its
  own port. A deliberate answer queued behind the answer to an earlier event
  (PA23's second S while the first tone plays, or an answer when an earlier
  key's job ends) moves with that answer, not with its own event: the grader
  takes an answer as queued when it stays where it is with its event alone a
  little later (by `react`, or less when the next event is closer). Such an
  answer, and the changes since its event that come with the earlier events'
  answers, are checked against the changes that come without the earlier
  events too, taken to move by up to `react` either way: a blink between the
  first tone's end and the queued answer is refused; the first tone's own
  changes are not in the way. An answer that moves with its event is checked
  as above, whatever came before it: a blink, or another key's change of its
  own. When the solution's run without the earlier events fails, a queued
  answer is not checked. A `react` a refusal suggests is worked out from the
  changes that answer events only, and is one the test is not refused at for
  this, nor too tight at for the solution's own runs faster and slower; when
  even a `react` that covers the solution's polling would be, the message
  says so and suggests none.

  Three examples, with the default tolerance of 10%:
  - *Keypad polling, `"react": 100`.* A solution that reads the keypad every
    60 ms answers a key 1 to 60 ms after it, a reaction. A program that reads
    the keypad all the time passes, and so do ones that read it every 30 or
    90 ms. One that reads it every 110 ms answers up to 110 ms late and fails
    when a key falls just after one of its looks: set `react` to the slowest
    polling you accept. Under the solution's own 60 ms (`"react": 40`) the
    test is refused, and the message asks for at least 67 ms with keys at 1
    and 300 ms (62 ms with a key at 100 ms: the number depends on where the
    keys fall between the solution's looks).
  - *Sheet 3's 1 s, `"react": 20`.* The solution looks at the sensor all the
    time and shows its first count 1000 ms (`WTNMS`) after the object comes,
    a deliberate delay: an answer from 880 to 1120 ms after the object passes,
    and a counter whose first count comes 700 ms after it fails. A solution
    that looks at the sensor every 50 ms answers 1000 to 1050 ms after it, so
    `react` must cover those 50 ms too (60, say): with 20 the test fails its
    own check, and with 40 its answer moves by more than `react` with where
    the object falls; both times the message says to set `react` to at least
    50 ms.
  - *Poll, then wait.* A solution that reads the keypad every 60 ms and then
    waits 50 ms answers 50 to 110 ms after the key, depending on where the
    key falls between its looks. The wait counts as deliberate only when that
    delay is over `react`, in the solution's run and in its runs with the
    times shorter and longer, while `react` must still cover the 60 ms of
    polling, so no `react` grades this solution right. Under its polling
    interval (`"react": 40`, keys at 1 and 300 ms) the test is refused: the
    solution answers the first key at 110 ms whether it comes at 1 ms or
    40.5 ms later, so a correct program that reads the keypad all the time
    and waits 50 ms would answer it more than `react` sooner, and fail.
    Between its polling interval and its longest answer (70 to 120) most
    placements of the keys are refused, as answers in about `react`; with
    keys at 1 and 330 ms and `"react": 70` the test is accepted, and
    forgetting the wait fails only for a program that reads the keypad all
    the time. Above its answers (`"react": 200`) it is accepted, and
    forgetting the wait passes. When the test is refused for such a solution,
    the message says so: this solution polls and then waits; its wait can't
    be graded reliably. Make the solution read the input in a tight loop, so
    its delay is just the wait, or grade the order only (`"tolerance": null`).
    It also gives the `react` above its answers that accepts the test, with
    the wait no longer graded (122 ms here).
    That is the limit: a wait after a poll is checked only when it is well
    over `react` and the polling interval together, as sheet 3's 1 s after a
    look every 50 ms (`"react": 60`); a shorter one cannot be told from
    polling. When a refusal comes for a solution that only polls, the
    message gives the `react` it needs (at least its longest answer); for a
    long wait after a poll, at least its polling interval (sheet 3's 50 ms);
    for a timed wait in about `react`, the values above and below it.

  The events must let an answer be told apart, and a test whose events do
  not is refused, with the events named: two events the solution answers
  must be `react` apart or more (keys at 1 and 100 ms with `"react": 100`
  are refused), and no event may come between an event and the solution's
  answer to it (keys at 1 and 100 ms for the poll-then-wait solution, whose
  answer to the first comes at 110 ms). An event the solution ignores may
  come closer: PA23's A, 5 ms before the S it answers. The random trials
  use the test's events, so the same holds for them. The closeness refusal
  covers answers that follow their event directly; a queued answer, timed
  from the change before it, is not refused: PA23 with S at 10 and 25 ms is
  accepted, and its answer to the second S, a tone after the first one
  ends, is timed from that tone's last change.
- **Keep the floor well under the shortest duration that matters.** A
  duration may be off by `floor` ms, whatever its length: in a test of
  `examples/assignments/pa23-piezo-on-s-key.asm`, whose tone has 1 ms half
  periods, the default floor of 1 ms lets a tone an octave low (2 ms half
  periods) pass. `--check` warns when a duration between two of the
  solution's changes is so short that the floor lets one half or twice as long
  pass, says what passes there, and gives a floor that keeps half as long out
  (under 0.4 times that duration, with the default tolerance).
- **Every edge counts.** A line that starts or ends on the other level than
  the solution's makes one change more or less, and every change after it
  shifts: a right tone that ends low, where the solution's ends high, fails at
  the next note, and the feedback names a duration. So `assignment.md` must
  say which level a line has before, between and after (below), or the
  output compares only its first `count` changes.
- **No times.** With `"tolerance": null` no times are compared: a list needs a
  `count`, and its first `count` changes are compared, however long they take.
  For the MUART timer this is the only fair choice: in the simulator it counts
  instructions, not time, so a correct handler of another length would come
  out at another frequency.
- **The solution checks the test.** The solution must pass against itself with
  all its times shorter by the tolerance, then longer by it. If it does not,
  the test is refused as too tight: an event falls too close to the moment the
  solution looks, the floor is too small for its timing, or `react` is under
  the solution's polling interval (the message says about how much `react`
  it needs). An answer that is a reaction in one of these runs and a
  deliberate delay in another is refused too (the message says what to do,
  as above). So a program that does what the solution does, only that much
  faster or slower, passes. A program that looks at its inputs less often
  than the solution is what `react` is for. A program that differs in more than speed (an edge more, a
  pause of another length) can fail although it is right on the board.
- **The 8259, as the board has it** (the page does not). The grader keeps the
  requests itself and passes on one at a time, the highest priority first (IR0
  before IR3 before the timer's IR5), so an end of interrupt does not clear
  the others as the engine's does. An interrupt the processor took stays in
  service until an end of interrupt (`OUT 40H` with 20H, or 60H plus the
  level), and while it is in service a request at its level or below waits.
  A request whose vector is empty is skipped and kept, as the page does, so
  the requests below it are still taken. A mask written to 42H holds the
  requests it masks; the initialization words (ICW1 to 40H, then ICW2, ICW3
  and ICW4 to 42H as ICW1 asks) are not masks, and ICW1 clears the mask. The
  vectors stay the simulator's, whatever ICW2 says. This applies to the
  timeline's requests and to the timer's, which the board's 8259 gets on IR5.
  As on the 80286, no interrupt is taken in the instruction after an `STI`.
- **A `HLT` with interrupts enabled waits until an interrupt is taken**: one
  the 8259 passes on and whose vector is set. A key, the pot, or a masked
  request does not wake it. While it waits, the timer counts on and the
  timeline goes on. The page stops at a `HLT` unless Timer 1 runs
  (`docs/KNOWN_ISSUES.md`). The feedback says which request was never taken,
  and why: no end of interrupt, masked, interrupts disabled, or an empty
  vector.

## Results

| `result` | Meaning |
|---|---|
| `pass` | Every case and every random input gave the expected outputs |
| `wrong` | An output differed, a label the test needs is missing, or an input or output place lies on the program's code |
| `timeout` | It did not reach `EXIT` or `HLT` within the test's `steps` (with a timeline and an `until`: it did not run that far), or a run took longer than 20 s plus 20 microseconds a step |
| `fault` | It stopped on an error: unknown opcode, divide error |
| `assemble_error` | It does not assemble (the feedback has the assembler's message), has no instructions, or is not a text file |
| `no_file` | Nothing to grade: a student's folder has no `.asm` file or not the one `submission` names, or the file or folder cannot be read |
| `several_files` | A student's folder has more than one `.asm` file, and the test's `submission` does not say which to grade |

For `no_file` and `several_files` nothing ran, so the CSV's counts are 0 of 0;
for the others they count every case and random input, run or not.

A submission is an `.asm` file in the folder (the student is the file name) or
a folder with one `.asm` file in it (the student is the folder name; folders
inside it are not searched, so unzip nested folders first). `name.asm.txt`, as
Notepad saves it, counts as `name.asm`; both side by side are `several_files`,
and so are `Ali.asm` and `ali.asm.txt` on a disk that does not tell Ali from
ali (a Mac, Windows). `__MACOSX` and names starting with `.` are skipped. A
file or folder that cannot be read, or a link to nothing, is a `no_file` row
that says so; the others are graded. Files may be UTF-8 or UTF-16 (Notepad's
"Unicode"), with Windows line ends or not.

The CSV has a row per student: `student`, `result`, `cases_passed`,
`cases_total`, `random_passed`, `random_total`, `seed`, `feedback` (the
student's file in `feedback/`) and a one-line `detail` with the first failing
input. It is UTF-8 with a byte order mark and commas; in Excel with a Turkish
locale, open it with Data > From Text/CSV. A cell that starts with `=`, `+`,
`-` or `@` gets a `'` in front, so a spreadsheet does not run it as a formula.
Feedback files are named after the students (a leading `=`, `+`, `-`, `@` or
`.` becomes `_`); two names that would give the same file get `-2`. The
feedback files an earlier run wrote (listed in `feedback/.files`) are deleted
first; other files there are kept. After three timeouts a submission's other
random inputs are counted as failed without running them; the fixed cases all
run.

Options: `--out <folder>` for the output, `--seed <n>` and `--trials <n>` to
override the test's. `--out` must not be the submissions folder or a folder
that holds it; an output folder inside the submissions folder is skipped, not
graded as a student, and so is a folder holding an earlier run's `grades.csv`.
A file that cannot be graded is reported in its own row, and the others are
graded.

## An assignment

An assignment is four files. The student gets the first two; the teacher keeps
the other two.

| File | |
|---|---|
| `assignment.md` | The task. workbench86 opens `.md` files beside the code |
| `skeleton.asm` | Where the student starts: the `ORG` and the lines that end the program |
| `assignment.test.json` | The test |
| `solution.asm` | The teacher's solution. `"solution"` is a path from the test file's folder; in the examples here it points at the program in `examples/assignments` instead of a copy |

`grader/examples` has eight. Five on memory and registers: PA04 (add four
bytes), PA09 (copy a string), PA10 (compare with 7FH), PA11 (the largest of
three words) and PA12 (bit inspection). Three on the board, with a timeline:
PA19 (the pot sets the motor's speed, lab sheet 5), PA24 (an organ on the
keypad, sheet 7) and PA28 (the timer drives the piezo, sheet 9).

### Writing `assignment.md`

What the test does shapes what the task must say. The students do not see the
test, so `assignment.md` tells them:

- with a memory output, that memory does not start at 0: the program writes
  every byte it is graded on;
- that registers do not start at 0 either: set a register before using it
  (every test runs twice, once with them at 0 and once with random values);
- for a label the test names, its name, and that it is looked up in the
  student's own program; `skeleton.asm` defines it;
- with `lines`, the level each line has before, between and after what the
  program does ("the piezo line is low when no note sounds"), since every
  edge counts (above);
- with a timeline, what the program answers and how fast, in words.

It does not tell them what the test leaves out.

### The test

```json
{
  "format": "workbench86-test/1",
  "title": "PA04: Add four bytes",
  "solution": "solution.asm",
  "steps": 10000,
  "inputs": [
    { "name": "bytes", "memory": "4000H", "type": "byte", "count": 4 }
  ],
  "outputs": [
    { "name": "sum", "memory": "4004H", "type": "byte" }
  ],
  "cases": [
    { "name": "sum wraps past FFH", "inputs": { "bytes": ["0FFH", 1, 0, 0] }, "expect": { "sum": 0 } }
  ],
  "random": { "trials": 100, "seed": 1 }
}
```

- `solution`: the solution's path from the test file's folder (default
  `solution.asm`).
- `steps`: the most instructions a run may take (default 100000; at most
  10000000). With `"endless": true`, reaching it is how a program ends, and
  the outputs are compared then. `endless` does not go with a timeline: there
  `until` says when a run ends. With `time.until`, `steps` replaces the cap
  the grader works out (above).
- `submission`: the file name to take from a student's folder that has several.
- An input is a `register` (`AX`, `BX`, `CX`, `DX`, `SI`, `DI`, `BP` or a half),
  `memory` or a `port` (what `IN` reads from a port the simulator does not
  model; Port 1 (90H), Port 2 (92H) and 8CH are refused: an event moves the
  pot or an object instead). Memory inputs have a
  `type` (`byte`, `word`, `string`) and a `count`. Random values stay within
  `min` and `max`, or come from `values`; a string's `length` is
  `[shortest, longest]` (default `[0, 16]`) and its characters come from
  `alphabet` (default: printable ASCII).
- An output is a `register`, `memory` (with `type` and `count`; a `string`
  output is compared up to its 0 byte, and `count`, 256 by default, is how far
  to look), `display`
  (`true`), `ports` (a list of ports, or `"all"`), `lines` (90H or 92H, with
  `mask`) or `dac` (`true`). A memory output is filled with random bytes before
  the run; `"prefill": "zero"` or `"none"` changes that, and `"after": k` (1 to
  256) keeps the k bytes after it. A list of writes or changes may have a
  `count`: its first `count` are compared, with a timeline or without, and a
  run whose outputs all have one stops when it has them.
- A `name` may not start with `_`, which marks a note; an input or output on a
  label such as `_BUF` needs a `name` of its own.
- An address is what you would write in an operand: `4000H`, a label or an
  `EQU` name, `RESULT+2`. It is in the data segment the program is loaded into
  (0080H), which is DS when the program starts. A number starts with a digit
  (`0CCH`, not `CCH`): a word made of letters is a label. A label is looked up
  in each student's own program, so a test that uses one makes it part of the
  task: `assignment.md` names it and says so, and `skeleton.asm` defines it.
  Labels are matched in any case (`result` is `RESULT`). A student without one
  gets `wrong`, with "Unknown name" and every missing label.
- `cases` give some inputs by hand (the others are random) and, in `expect`,
  outputs by hand. Values are numbers, or strings such as `"0FFH"`; a negative
  number is two's complement (`-1` is `0FFH` in a byte and `0FFFFH` in a word;
  a byte takes -1 to -128). Two cases may not have the same `name`.
- `random` has `trials`, the number of random trials (100 by default; 5 in a
  test with a timeline, whose runs are long), and `seed` (1 by default). A
  trial gets new values for every input, other bytes in the output memory and
  other registers to start with, so a test with no inputs has random trials
  too; the events stay the test's, and so does `until` (with `until` on the
  cases only, the longest of them). `--seed` and `--trials` override them.
- A number in a string with a leading 0 and no `H` (`"0090"`) is refused: the
  assembler would read it as hex. Write `"90H"` or a JSON number.
- A field the format does not know, or one that does not apply (`count` on a
  register, `prefill` on a display output), is an error, so a misspelt
  `"expected"` is not skipped. Fields that start with `_` are notes and are
  ignored, also inside a case's `inputs` and `expect`.
- A test needs at least one fixed case or one random trial, and `ports` names
  at least one port.
- `time` has `until`, `tolerance` (0 to 50, or `null`), `floor`, `react` and
  `clock`; `react` is required when the test has events and a tolerance, and
  is more than 0. `events` is a list of `{ "at": ms, ... }`, sorted by time. A test
  with events and no `until` needs a solution that ends; the message says so.
  In a case's `expect`, a list of `lines` or `dac` is the values only, and
  must list every change up to `until`, or the output needs a `count`.

## Lab sheets 3 to 9

What of the lab sheets the grader can test, as the simulator models the board
today:

| Sheet | | |
|---|---|---|
| 3. Ports: a 1 Hz binary counter on Port 2, started by the proximity sensor | Yes | `object` events with a `react` (20 ms for a solution that looks at the sensor all the time), `lines` of 92H, the 1 s from `WTNMS`. A few counts need an `until` of several seconds, longer than the grader allows by itself, so give `steps` too, sized for the wait before the object comes: a program polling the sensor runs up to 4,000 instructions a ms at 8 MHz (8,000 clocks, 2 an instruction at the fewest), so an object at 300 ms needs 1,200,000; the counting in `WTNMS` adds few. A counter that waits in a loop of its own still runs out (`--check` notes it). Slow: see below the table. No example here, so as not to publish a solution |
| 4. The application module: a proximity alarm on the piezo (PA17) | Yes, but not the pitch | The order and the durations of the piezo's changes (the PA17 check in `tests/grader.test.js`). The piezo always sounds at 1 kHz in the simulator, and the echo is a level, not a 40 kHz wave, with no distance |
| 5. ADC and DAC: the pot sets the motor's speed (PA19) | Yes | Example `pa19-pot-controls-motor`. Only the pot: the light on the optical receiver is not modelled. BSY stays low for three reads of Port 1 after a conversion starts, but Port 2 has the new value at once, so a program that does not wait for BSY passes |
| 6. Motor speed, shown in hex | No | The disc's pulses come with each read of Port 1, not with time, so the number a right program shows depends on its own loop, not on the motor |
| 7. An organ on the keypad (PA24) | Yes, with delay loops | Example `pa24-organ-keypad`: the pitch is compared through the half periods, in the board's time, not by sound. An organ timed by the MUART timer only on its order (see sheet 9) |
| 8. Interrupts and the 8259 (PA27) | Yes | `irq` events on IR0 and IR1, the grader's 8259 (end of interrupt, mask, priority) and a `HLT` that waits; the IR0 checks in `tests/grader.test.js`. Not IR2, which the simulator sends to INT 25H. The page itself does not model the 8259, so a program can behave otherwise there |
| 9. The MUART timer: motor speed in turns a second (PA29) | Only the order | Example `pa28-timer-piezo-1khz` drives the piezo from Timer 1. The speed in turns a second cannot be graded: the timer counts instructions and the disc's pulses come with reads of Port 1. Timers 2 to 5 and the counter mode are not modelled |

Sheet 3 is slow to grade: a run of 1,000,000 instructions takes about 3 s,
and each student runs each case and each random trial twice. With the object
at 300 ms and 5 random trials, 3 students took 70 s; `"random": { "trials": 0 }`
cuts that.

## Files

| File | |
|---|---|
| `grade.js` | The command line. Every run gets a fresh copy of the engine (`tests/stubs.js`, the `core/` files in `tests/engine-files.txt`, `runner.js`) in a Node `vm` context |
| `runner.js` | One run of one program inside the engine's scope. It does not change the engine: it writes the inputs and the events into memory and the devices' state, and listens to `sLog`, `setSt`, `ioWrite`, `ioRead` and `checkInterrupts`. The board's time and the grader's 8259 are here |
| `check.js` | The test definition, the random inputs, the comparison, the smallest failing input and the feedback. It uses no engine and no files, so it also loads in a page |
| `examples/` | The eight assignments |

In a browser the same files run in a Web Worker: `importScripts` of
`tests/stubs.js`, the files in `tests/engine-files.txt`, `runner.js` and
`check.js`, then `WB86Grader.gradeProgram(spec, src, solution, graderRun)`. Not
in the page itself, whose editor and simulator they would take over.

`tests/grader.test.js` checks the grader on the examples and on the 56 programs
in `tests/grader/`: 42 mistakes made by hand, all caught (25 on memory and
registers, 17 on the board's devices: wrong port, wrong bit, no end of
interrupt, a masked IR5, the handler in the wrong vector, keys mapped the wrong
way round, a note too high or too low, an answer that comes too late...); 10
programs that are right another way, all pass; and 4 mistakes these tests
cannot catch, which pass and are listed there with the reason. 10 of the
programs differ from the solution mainly in their timing: of the 5 that are
right on the board, none fails (no false fail of the tolerance); of the 5 that
are wrong, 2 pass (false passes: a note 3% flat, within PA24's 5%, and PA28's
timer at twice the frequency, where no times are compared). It also checks IR0
and IR1 with and without an end of interrupt, a mask, priority, an object near
and far (PA17) and a port event; and, each on the program that showed it, the
bugs a review found: a request lost when another handler ends its interrupt, a
`HLT` woken by a key or a masked request, a request missed after a `HLT` on 150
timings, the instruction after `STI`, the ICWs, the timer during a `HLT`, the
display read at `until`, a long `until` and a long list, a run slowed by its
own list, `count` without a timeline, two tests sharing a cache, DF set at
random, an answer before its event, and the order of the messages. Later checks
added: a request with an empty vector that held the ones below it, random
trials with no inputs, an answer to the wrong key, the floor's warning, an
`until` too long for the instructions a run may take, random trials with
`until` on the cases only, `steps` with a long `until`, an answer too soon
after its event, a `steps` too small for `until`, the note for `steps` with a
long `until`; `react` as the teacher's: a reaction anywhere within it, a
deliberate delay, and the events refused as too close, between an event and its
answer, or answered in about `react`; the event answered by a solution that
ends on a later key, and what a refusal says to do with `react`; a `react`
under the solution's polling interval refused, with the `react` it needs, and
the tests that stay accepted; a line that blinks on the output that answers
keys, refused where the answer may come on the other side of it or move away
from it (every 60 ms, and on 1 ms ticks), and accepted with the blink under a
mask of its own; an answer at a set time accepted, with the warning for the
keys after it; PA23 with S at 10 and 25 ms accepted, its second answer queued
behind the first tone, and a deliberate answer after a blink on the same mask,
or after another key's change of its own (also one that comes only after that
key), refused, as it is not queued; an answer when an earlier key's job ends,
queued behind it, accepted on one mask; a queued answer with a blink between it
and the answer it is queued behind, refused; an answer that moves past `until`,
refused with the `react` it needs; the warnings for an answer that cannot be
followed; the `react` a refusal suggests, counted from the changes that answer
events only and never one the solution's own runs fail; and every `react` a
refusal suggests accepted. `tests/grader-cli.test.js` runs `grade.js` on a
folder of submissions: names, file types, the CSV, the feedback files, a second
run and the `--out` checks (with Node only).

## What it does not do yet

- A page for the teacher to grade in the browser.
- Measuring how many mutated solutions the tests catch.
- Links to GitHub Classroom, PrairieLearn or Gradescope.
- Random timelines: the events are the test's own; only registers, memory and
  ports get random inputs.
- What the simulator does not model cannot be graded: the timer's real
  frequency (it counts instructions), the piezo's pitch, Timers 2 to 5, the
  ADC's value coming late (a program that does not wait for BSY passes), the
  vectors an ICW2 would move, and an interrupt whose vector is empty in a
  program that does not wait for it (it is not taken; the board would jump
  through whatever is there). `docs/KNOWN_ISSUES.md` lists them.
