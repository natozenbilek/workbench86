# Changelog

All notable changes to workbench86 are documented in this file.
The format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
A release is named for the day it went live and has no number, because each one
is a single deployed build of the static asset.

The day is in the note above the editor, in the first line of the terminal's Copy
log and on the first slide of the How to use page. The `?v=N` query strings of
`index.html` only tell the browser to fetch the files again. The releases are the
public commits of the same days, but for the first, committed on 2026-08-14.
2026-12-10 has two entries: the security fix of the 2026-11-14 release, which is
the copy kept in the folder `2026-12-10/`, and the release of that day. The builds before 2026-08-13 are not in the public history. Until
2026-12-23 the releases had numbers too, which the older entries used.

## Unreleased

### Changed
- How to use in the ⋮ menu opens the lessons. The slides are one link away:
  Slides, on the first step of a lesson.

## 2026-12-24

### Page
- Lessons on the page itself, with the real buttons. A balloon says one thing
  beside a ring that marks where, and the rest of the page is dimmed; when
  there is something to do, the balloon says what happened once it is done.
  Each step gives one new thing at most. They are the How to use page done
  instead of read, and three more; seventeen in all. In the first the student runs a program that
  adds two numbers and goes back, in the second changes a number and assembles
  it, and in the third a program that never ends shows Run, Pause, the speed
  and Reset. In the fourth the student makes a mistake on purpose, sees where
  the page shows it, and puts it right, the fifth reads what a Step did and the
  place of the next instruction, the sixth goes into a `CALL`, out of it and
  over it with the list beside Step, the seventh is about the Explorer, where
  the files are kept, and Download, the eighth and the ninth show in moving
  drawings how bits, and then a letter in its frame, go over the cable to the
  board, and in the next four the student connects a board that is drawn,
  uploads a program to it, meets Error U01 and `ERROR 30`, and learns to read
  the status and the codes of the page. The fourteenth puts the whole way into
  one drawing. The last three are new: a step of the student's own with
  `;@step`, what an interrupt is, and a key from the Keypad card to AL. A
  drawing shows the browser and the board, another a text and
  its machine code, a third the place of each line, and an arrow where a `JMP`,
  a `CALL` or a `RET` goes. A number flies from its line to AL when the line
  runs, and the text is shown beside the copy in the processor. Previous brings
  an earlier step back to read. The finished lessons are marked in the list of
  the lessons, and the welcome screen opens the next. In English and Turkish,
  from the welcome screen, and from Lessons in the ⋮ menu and the command
  palette.
- In Safari, Run at 500 Hz ran about 250 instructions a second and at 100 Hz
  about 83, because Safari fires a page's timers less often. Both keep their
  speed now.

## 2026-12-23

### Assembler
- `JMP` and `CALL` go through a register or memory: `JMP BX`, `CALL [BX]`,
  `CALL TABLE[BX]`, with a segment override too. The processor model ran these
  instructions already; the assembler refused them with "Unknown label". A bare
  label is still the place itself: `JMP TABLE` goes to `TABLE`, `JMP [TABLE]` to
  the address the word there holds.
- `TEST` takes a register with memory, either one first (`TEST AL,[BX]`), and
  `XCHG` a register with memory (`XCHG AL,[BX]`).
- `JMP SHORT L` is the two-byte jump, and an error where `L` is out of its reach.
  `XLATB`, `JPE` and `JPO` are taken as `XLAT`, `JP` and `JNP`.
- `LOCK` goes before an instruction (`LOCK INC BYTE PTR [200H]`,
  `LOCK XCHG AL,[SEM]`), and the simulator runs it as the instruction without it.
  Before, `LOCK` was read as a label and left out, without a word. Before a jump or
  a call it is an error.
- A segment override before an instruction (`ES: MOV AL,[BX]`) is an error that
  shows how to write it, `MOV AL,ES:[BX]`. Before, `ES` was read as a label and the
  instruction used DS. For `LODSB`, `XLAT` and the others with no operand to put it
  in, the error gives the `DB` line to write above. So `CS`, `DS`, `ES` and `SS` can
  no longer be the name of a label, a `DB` or an `EQU`.
- A label without a colon goes before every instruction: `L1 ADC AX,BX` said
  "Unknown instruction: L1", and so did the lines with `SBB`, `LAHF`, `XLAT`, `JNA`
  and fifteen more.
- Every other line that assembled before gives the same bytes: 453,024 generated
  lines were compared with the 2026-12-17 release, and the only differences are
  those of `LOCK` and of the segment registers above. The new forms were compared
  with NASM.

### Stepping
- Back and Fwd bring back the keys waiting for `GETIN`, so a program stepped again
  reads the same ones; a key pressed while the program is paused stays in the queue.
  They also bring back the I/O log whole, where it came back with its last 50 lines
  of 200.
- Back and Fwd sound the `TONE` of the step they come to, at its own pitch, where it
  was the piezo's 1 kHz.

### Look and layout
- The versions have no number any more. The note above the editor, the Copy log and
  the How to use page give the day the version went live.
- `SHORT` is coloured, completed words and tooltips cover the new forms, and so do
  the guide and both manuals.
- Two figures of the How to use page that no slide used are gone.

### Paper
- `paper/paper.md`: emu8086 steps back too, which the paper had denied, and Saturn is
  cited beside it.

## 2026-12-17

### Stepping
The ideas in this section are Cyrus Omar's (University of Michigan, the
Hazel project), from his reply of 14 December 2026 on stepping through
programs in workbench86. Thank you.

- Current instruction shows the net effect of the last step of the history,
  a Step, a Run or one of the bigger steps below but Back out, which only goes back, a line for each kind of change: every register that
  changed, where it showed AX, BX, CX, DX, SP, IP and FLAGS only, so SI, DI,
  BP and the segment registers too; each flag on its own (`ZF:0→1`), where it
  showed the FLAGS word; the memory written, bytes next to each other as one
  place (`DS:0300–0363: 100 bytes, all 55H`), the words pushed on the stack,
  and the bytes a push left below SP and a pop took back counted apart; the
  ports written and read, with a count and the last value
  (`OUT 90H: 20 times, last 00H`); and, for a Run, a Step over or a Step
  out, how many instructions and interrupts it took. A byte written and put back to what it had is not
  shown. The card follows a Run while it runs, where it said nothing of one,
  and says after Back and Fwd what it said after the step
  (`app/panels/neteffect.js`).
- An interrupt is a step of its own: a Step with an interrupt due enters the
  handler and stops before its first instruction, which the next Step runs.
  Before, one Step did both, and Current instruction showed only the
  handler's instruction. A Run takes the interrupt apart too, so a breakpoint
  on a handler's first line now stops it (`docs/KNOWN_ISSUES.md` said to put
  it on the second). The Cycle and Instr counts are the same as before.
- The Execution Trace names every register a Step changed, not only AX, BX,
  CX, DX, SP, IP and FLAGS.
- Step over and Step out, in the menu of a new `▾` beside Step and on `F10`
  and `Shift+F11`, with `F11` for Step. Step over runs a `CALL`, an `INT` the
  program handles or the interrupt about to be taken until it returns, and is
  a Step on any other instruction; Step out runs until the `CALL` or
  interrupt the program is in returns. Each is one step of the history: one
  Back undoes it, and Current instruction shows its net effect and how many
  instructions it ran. They run at full speed at any speed setting, in chunks
  that leave the page free, and stop at a breakpoint, `HLT` and Pause. They
  stop and say why when a `RET` does not go back where its `CALL` came from
  (a `PUSH` without its `POP`, a return address changed on the stack), when
  an interrupt handler ends with `RET` or a procedure with `IRET`, when
  the return address leaves the stack without a `RET` or `SS` changes, and
  after 5,000,000 instructions without a return, naming the port the program
  reads if it reads one. Which `CALL`s and interrupts are open is kept as the program runs,
  by Step and Run too, at most 1,000 of them, and goes back and forward with
  Back and Fwd (`app/main/calls.js`). The run bar has no more rows than
  before at any width of the panel: the `▾` is narrower in a narrow panel and
  on a phone, where the bar gives up a few pixels more, and a click or a
  touch on it takes 24 px. The menu stays inside a narrow panel. An item
  chosen with the mouse that starts a run gives the keys to the program, as
  Run does, and the `▾` does nothing while a run goes. `F10` and `F11` do
  nothing behind a dialog, the palette or another menu.
- Back's and Fwd's tooltips say what the step they would undo or redo is:
  `(52 steps to undo; the last is a Step over of 245 instructions)`.
- Where ES is not DS, a place in memory both reach is shown by both names:
  `DS:0400–0403 (ES:0300–0303): 4 bytes, all 01H`.
- Next iteration and To the loop's end, in the same menu, for the loop the
  program is in. A loop is a jump back (a conditional jump, `JMP`, `LOOP`,
  `LOOPZ`, `LOOPNZ` or `JCXZ` to itself or an earlier instruction) from where the
  program can come round to the jump again, and its lines are those on the
  way round: not a procedure it calls, but code elsewhere it jumps to and
  comes back from. A jump back to an error routine that ends with `HLT` is
  no loop. They are found after Assemble, before a step, and the line
  numbers of the innermost one around the next line have a green bar
  (`app/main/loops.js`). Next iteration runs until a jump back of the loop
  is taken again or the loop ends; To the loop's end runs until the program
  leaves it. A `CALL` or an interrupt inside runs whole. To the loop's end
  says at once that a loop has no way out (`HERE: JMP HERE`: no jump leaves
  it, and it has no `CALL`, `RET`, `IRET`, `HLT` or `INT`); a loop that
  never takes its way out stops after 5,000,000 instructions, naming the
  port it reads if it reads one.
- Back out, in the same menu, goes back to before the `CALL` or the interrupt
  the program is in, as many Backs as that takes, so Fwd brings each step
  again; past the 500 steps Back keeps, it goes to the oldest and says so.
  Where a Step over or a Run went into it from before an outer `CALL`, it
  names that one, or the line the step began on where it began elsewhere
  (in a procedure that has returned since, say) or the outer `CALL` is older
  than the 1,000 open `CALL`s the simulator keeps.
- Regions: the lines from one whose comment is `;@step` to one whose comment
  is `;@end`. When the program comes to one, Step (and Step over) runs it to
  its end as one step, until the program leaves its lines or returns from
  it; with a breakpoint in it, a Step or a Run stops there and Step goes on
  one instruction at a time. The marks are comments, so Merlin assembles the
  file as before, and a routine given ready made, such as PLAY in PA24, can
  be marked once. `;@end` with other words after it ends the region open
  above it, and is an ordinary comment where none is open (`;@end of
  setup`), as before; `;@step` with words other than `changes` after it
  (`;@step by step`) is an ordinary comment, as before. One region begun inside another, a mark with
  no other end and a region with no instruction are Assemble errors
  (`core/assembler/parser.js`; the steps are in `app/main/regions.js`).
- `;@step changes AX DS:1000H..1001H`: what the region may change
  (registers, a half of one, `FLAGS`, places and ranges in memory, or
  `nothing`). After Step has run the region, and after `HALT` when the
  program ends in its lines, the status bar says it changed only that, or names the
  rest: `The region at lines 4–9 changed BX too, which its ;@step line does
  not list.` What a routine puts back (`PUSHA` and `POPA`) is no change, and
  neither are the room a procedure makes for its locals below SP with
  `SUB SP` and a number nor what an interrupt handler writes during the step.
- The ideas of Step over, Step out, the loop steps, the regions and the net
  effect are Cyrus Omar's (University of Michigan).
- `tests/steps.test.js` (96 checks) is a new suite for these.

### Import
- More mistyped start lines are refused with their line, where they were a
  comment and the program started at 0100: an address after `addr`, `offset`,
  `cs` or `ip`, also after two such words (`; start IP=0300`,
  `; start CS:IP 0080:0300`, `; start at address 0300`), after `.`, `_`, `@`,
  `>`, `[`, `<`, a quote, an arrow (`->`, `=>`, `→`, `⇒`), a dash or minus
  sign, or the full-width form of any mark, and one in full-width digits.
  Letters alone after `start` are a word, so `; start add` is a comment again,
  where it started the program at 0ADD; four hex letters are a start, as Export
  writes one (`; start FADE`). A count with a colon after it, as a label has,
  is a comment (`; start 1: outer loop`, which the 2026-12-10 release refused).
- The message for a start line of another form names `// start` too, and says
  that a comment should not begin with `start` and a number
  (`; start 8086 code` is refused, since it reads as a start line).
- A row with no colon after its address is refused with its line also when it
  has one more slip, where it was skipped without a word: a one-digit address
  before two bytes or more (`8 B8 34 12`), O, l or I typed in an address that
  has a digit or in a byte (`O100 B8 34 12`, `0100 B8 34 O2`), or a dash, two
  hyphens, or a full-width stop or comma in place of the colon. A word with O,
  l or I and no digit (`Code 1`, `al 12`), a letter before bytes and a digit
  before one byte (`0 3F`, as in a table of 7-segment codes) are still
  skipped.
- The import note's × gives the focus back to the editor, as the error
  banner's does, and empties the live region a screen reader hears the note
  from. That region is also emptied some seconds after it speaks, so the
  note's last sentences are no longer on the page twice.
- `tests/import.test.js` (now 112 checks) checks these, and nine behaviours
  the docs give that no check held: `; start 300`, `I` typed for 1,
  `; start 0080:0300`, `; start 1 2 3`, two Imports within the live region's
  wait, a soft hyphen or a bidi mark between bytes, `; start at #0300`,
  `; start 0X300` and the same start line twice. The check of the close
  buttons checks their names, so the import note's button named "Dismiss"
  again fails it. Each of 232 changes made to the code the suite checks fails
  at least one of its checks; three more cannot change what the code does.

### Assembler
- A program with many short jumps forward could get some of them sent to
  the wrong place, from one byte to more than a hundred off (241 of 1,000
  jumps): the assembler stopped after 8 passes, before the addresses had
  settled, which about 760 jumps forward in one program were enough for. It
  now tries as before first, with one more pass, so that a program that
  came out right gives the same bytes. Where that does not settle, it
  starts again with a better guess of the jumps' sizes (a jump to a label
  further down gets its short size, not one byte, and keeps it while its
  label is out of reach), and thousands of jumps forward settle in a few
  more passes. A program whose addresses move back and forth from one pass
  to the next (`L1: ADD BX,131-(L2-L1)`), which got a wrong number before,
  or that has not settled after 100 passes gets an error
  (`tests/assembler.test.js`, now 312 checks).

### Simulator
- Reset with no file open starts the program in memory again as it was
  loaded: the last Assemble's bytes, or the last Import's, come back, the
  registers, ports, cards and history start as after that load, and a Run
  stops. Before, it reset nothing and a Run went on. On a page where no
  program was loaded it says so (`tests/problems.test.js`,
  `tests/import.test.js`).
- `AAA`, `AAS` and `DAS` give what the 80286 gives where it differs from the
  8086. `AAA` adds 106H to the whole of AX, so AL=FAH gives AX=0200H where the
  simulator gave 0100H; `AAS` takes 6 from AX and then 1 from AH; `DAS` sets
  CF when AL - 6 borrows, where it set CF only in its second step. The
  simulator now agrees with all 5,000 cases of each of `DAA`, `DAS`, `AAA` and
  `AAS` in the SingleStepTests records of a real 80286, with thanks to that
  project. It has not yet been run on the board (`docs/KNOWN_ISSUES.md`).
  `tests/engine.test.js` has five new checks for them.
- `AAM` with a base of 0 (written as `DB 0D4H,0`) stopped the program and
  left the status label at READY; it says ERROR now, as a division by 0 does
  (`core/cpu/exec.js`, `tests/engine.test.js`, now 102 checks).
- The speed menu is instructions a second, and 500 Hz now runs 500 of them.
  It ran about 250: one instruction a tick, and a browser fires a timer at
  most every 4 ms. It runs 2 each 4 ms now (`app/main/sim.js`).

### Documentation
- `README.md` and `README.tr.md` are a short start now: what workbench86
  is, the quick start and where the rest is. The rest, the description of
  everything the page does, is `docs/manual.md`, in Turkish
  `docs/manual.tr.md`. `README.tr.md` is written in Turkish, not translated.
- `CONTRIBUTING.md` says how to report a bug, run the tests, the three rules
  of the code and the contributor agreement. The steps of a release are a
  comment at `WB_VERSION` (`app/serial/core.js`).
- Many comments that only told what an older version of the code did are
  gone, and the files open with one line instead of a box of `=` signs.
- The READMEs, the manuals, the lab note (`docs/lab-hizli-kullanim.md`), the
  guide and the How to use page are rewritten for a student who has not used
  workbench86 before: each starts with the first steps and a whole small
  program, says what a word means before it uses it, and leaves the rare
  cases and the details for the end. The screenshots show the page as it is
  now. The How to use page has 57 slides, and working in the simulator comes
  first, before the serial line. Slide 9 and the manual show the Step menu
  and what Current instruction says after a Step over
  (`docs/screenshots/step-over.png`). The test plan for whoever sets up the
  lab is in `docs/hardware-guide.md` now.
- The docs say to upload with Chrome or Edge, where the upload is tested, and
  no longer that no other browser can: Firefox 151 and later has WebSerial
  behind a per-site add-on prompt. Where a browser has no WebSerial, the
  tooltip of Device and Upload and Run says `No WebSerial here: upload with
  Chrome or Edge, over https or localhost` (`app/serial/core.js`).

### My files
- When an example you had edited is no longer in workbench86, your text comes
  back as a file in My files, as before, but its name now differs from your
  files' names in any case: with `ZZ-GONE.asm` in My files, the example
  `zz-gone.asm` comes back as `zz-gone-2.asm`, not as a second file that
  differs only in case. Duplicate, New, Rename and the other copies already
  did this (`app/files/store.js`).

### Page
- When this version is kept in a dated folder of its own, after the next
  release, the note above the editor there says that the version is kept as
  it was, and its link goes one folder up, to the copy of the version before
  it, not into a folder inside its own (`WB_PREVIOUS`, `app/serial/core.js`).
- The 2026-12-10 release was slow to load. Its Content Security Policy is a
  `<meta>` in `index.html`, and once a page has one, Chrome no longer fetches
  the page's scripts ahead: the 59 scripts came one after another, a round trip
  each. On a connection where a request takes 300 ms, the page was ready after
  about 18 seconds; the 2026-12-10 security fix, which has no policy, after
  1.5. `index.html` now names the same scripts in `<link rel="preload">` lines
  above the policy, so they are fetched at once. The policy is the same. A new
  check in `tests/html.test.js` (now 95 checks) fails when the preload lines
  and the `<script>` tags do not name the same files in the same order, or when
  a preload line comes after the policy.

## 2026-12-10

### License
- workbench86 moves from the MIT License to the GNU Affero General Public
  License, version 3 only (AGPL-3.0-only); see `LICENSE`. For uses the AGPL
  does not allow, a commercial license is available from the author.
  Every public commit up to 17 November 2026 stays available under the MIT
  License.
- A pull request is merged after its author signs the contributor license
  agreement in `CLA.md`.
- The header's ⋮ menu links to the source code.

### Security
A security review of this version found the problems below. Each was tried
with the review's own example before and after the fix. `SECURITY.md` says how
to report a problem privately.

- Opening a .c, .cpp, .py, .java or .go file could run a script in the page,
  and again after every reload, because the highlighters wrote the text between
  the coloured words into the page as HTML. The 2026-11-14 release had it too,
  until the 2026-12-10 security fix. The C, asm and other highlighters now
  write all of a line as text, and the escape covers `"` and `'` too. A file
  with six such tricks raised six alerts before and none now; on more than
  115,000 lines the highlighted text is the source, character for character.
- In an .asm file `<!--` and `-->` could hide lines from the editor while they
  were still assembled and uploaded. The 2026-11-14 release had it too, until
  the 2026-12-10 security fix. Every line now shows.
- A `<` or `&` in memory was written into the Memory card's ASCII column as
  HTML. The 2026-11-14 release had it too, until the 2026-12-10 security fix.
  It is text now.
- Two Markdown documents of a few lines could lock the page: a table with a
  wide header and many short rows (4.8 s, now 22 ms: the tables of a document
  add at most 10,000 empty cells to short rows), and a list whose lines hold
  U+2028 (5.6 s, now 0 ms). A list item or a code fence whose line holds U+2028
  or U+2029 is now read as one. The Markdown files of the repository, and 9,600
  others found on disk, look as before.
- A Markdown document of a few hundred long lines full of `[`, `*` or `_` kept
  the page busy on every render: for 250 lines of 3,990 characters, up to 2 s in
  Chrome and 15 to 55 s in JavaScriptCore, Safari's engine. The patterns for
  links, images, bold and italic now get a fixed amount of work a document, and
  the lines past it show as plain text: the same documents take at most 0.35 s
  in JavaScriptCore. None of the 10,029 different Markdown files found on disk
  uses a tenth of that amount, and each looks as before. Lines that end in two
  spaces after a long run of spaces did the same in JavaScriptCore: 250 lines of
  `a`, 3,990 spaces, `a` and two spaces took 4 to 17 s a render. The spaces at
  the end of a line are now taken off with a loop, not a pattern, and the same
  lines take as long as without the two spaces, 0.2 to 0.3 s, with the same
  HTML.
- A zip whose entries all point at one damaged file kept the page busy for
  seconds (4,000 entries) to minutes (65,535). The 2026-11-14 release had it
  too, until the 2026-12-10 security fix. No local header is read twice (a
  second entry that points at the same one is listed as unreadable), at most
  1,000 entries and 300 MB (packed or unpacked, whichever is more) are checked,
  and the page gets its turn every 50 ms: 6 ms and 31 ms. An entry whose size
  does not fit in the zip is listed as unreadable and does not count. When the
  rest of a zip is not read, a note says so:
  `at most 1000 of its files and 300 MB are read`. A normal zip loads with the
  same messages as before.
- A zip whose entry names hold a long run of dots or spaces froze the page:
  the pattern that trimmed dots and spaces from the ends of a name tried again
  from each dot of the run. The review's zip of 20 names of 65,000 dots held
  Chrome for 20 to 31 s; the ends are trimmed by a loop now, and it loads in
  20 ms.
- A file of yours named as an example (`Fibonacci` or `PA01: Subtract byte`,
  which Open kept as they were) or as a sample (`fibonacci.asm`, a sample's
  download opened again) was taken for it, as in the 2026-11-14 release, live
  then: clicking it, or a reload with its tab open, showed the example's text,
  and one key typed then wrote that text over yours. Under its name your file
  now comes first; the example's row says so instead of opening, and its menu,
  its buttons and F2 do not act on your file. Open gives such a file `-2`, as a
  copy of the example gets. A tab opened under the name of one of your files
  while they were still loading (a slow start) is that file's once they are
  back: it shows your text, and Download and Duplicate from your row give it;
  it kept the example's text under your name, and edits made in it before go to
  a copy. The keyboard focus on the example's row stays there when the tree is
  drawn again; it went to your row of that name, where Delete deleted your
  file. The example row's refusal goes at the next click or key; it stayed red.
  Opened again with the same text, such a file is its `-2` again; it made `-3`.
- File names from Open and from a zip, and the zip's own name in its messages,
  lose the marks that turn text around (U+202A–U+202E, U+2066–U+2069, U+200E,
  U+200F, U+061C): `odev4`, U+202E and `msa.c` showed as `odev4c.asm`. The
  files of a bound folder keep the names they have on the disk.
- Open refuses a file over 1 MB, as a zip and a bound folder already did.
- The assembler has three new errors: `More than 4000 characters on one line`
  (a comment after `;` is not counted; the 2026-12-10 security fix has this one
  too), `This DB line makes more than 64 KB of data` (or DW), and
  `The DB and DW lines make more than 64 KB of data in all`. `DUP` is found
  without the pattern that took seconds on a long run of spaces, and a memory
  operand is read without the one that took 4 s on 255 long lines of a file
  under 1 MB (now 39 ms). 146 programs found on disk and 20,000 random source
  programs were assembled with the code before and after: 19,782 give the same
  result, and each of the other 364 meets one of the new limits.
- Translate to ASM leaves a line of more than 1,000 characters out, with a
  comment that says so (it took seconds); its comment is not counted, so a `}`
  with a long comment after it still closes its block. Two patterns slowed down
  on long runs of spaces in a shorter line: the one for a rotate
  (`x = (x << 1) | (x >> 7)`) took 16 s on a line of 908 characters, the one for
  `outport(...)` up to half a second. Both were rewritten and find the same
  text. A 1 MB file of the lines that were slow (many `while`, `for {` or
  `} while(1);` lines, many variables, long words, long runs of spaces) took
  from seconds to minutes and now takes under half a second. A statement like
  `xa = a + 1` is no longer read as `a = a + 1`, and a name like `constructor`
  is no longer taken for a variable. The example programs and 5,000 random
  programs translate as before.
- Lines of more than 4,000 characters are shown without colours, and the
  number pattern of the Python, Java and Go highlighter no longer slows down on
  long lines. Its one visible change: in `1.x`, `2.0f` or `1.2e-3` the dot
  after the first digits is no longer coloured with them.
- The editor's suggestion looks at the last 64 characters of the line: on a line
  of 80,000 letters it took 1.8 s a key, now under a millisecond. A word longer
  than 64 characters gets no suggestion. Import reads a hex dump line without
  the pattern that took a second on a line of many `;`.
- A stored folder named `__proto__` no longer stops the Explorer from drawing.
- `index.html` and the How to use page carry a Content Security Policy:
  scripts, styles, fonts and requests come only from the site itself, and
  images from the site or from `data:` and `blob:` URLs; plugins, frames in the
  page, `<base>` and form posts are blocked. Inline scripts and styles are still
  allowed because `index.html` uses `onclick=` and `style=`. A policy in the
  page cannot stop another site from showing it in a frame; that needs a
  header, which GitHub Pages does not send.
- The fonts are in `fonts/` (SIL Open Font License 1.1, see `fonts/FONTS.md`)
  instead of coming from Google Fonts, so opening the page sends no request to
  another host.
- Not in this build yet, though the 2026-12-10 security fix has it (its last
  point, below): a file saved under the name of an example or a sample before,
  or by a tab of the 2026-11-14 release, keeps that name when the page loads,
  so that opening that example or sample and typing a key puts its text in
  place of the file's own. A file opened with Open gets a name of its own, as
  in the 2026-12-10 security fix.

### Grader
- `node grader/grade.js <test.json> <submissions>` grades students' `.asm`
  files on the teacher's computer and writes a CSV with a row per student and
  a feedback file for each. Only the outputs the test names are compared
  (registers, memory from an address or label, the PAT display text, the
  values written with `OUT`), on fixed cases and on random inputs from a
  seeded generator (100 trials by default, 5 with a timeline; each also starts
  with other registers and other bytes in memory, so a test with no inputs has
  them too), against the teacher's solution on the same inputs. The
  compared memory is filled with random bytes before each run, twice, so a
  program that writes nothing cannot pass by luck. A failing random input is
  made as small as it can be. The page has no check button.
- Every input runs twice: once with AX..BP and the flags at 0, as the
  simulator starts them, and once with seeded random values in AX..BP and in
  CF, PF, AF, ZF, SF and OF, as the board may leave them; DF, IF and TF stay as
  the loader sets them. A memory output can keep the bytes after it (`"after"`): storing
  AX where a byte is asked for, or writing past a string's 0, is caught.
- Programs that use the board: a test gives a timeline of events in ms of the
  board's time (a key, an object near or far, the potentiometer, a request on
  IR0, IR1, IR3, IR4 or IR7, a port's value), written into the simulator's own
  state, and compares what the program drives: the levels on Port 1 and Port 2,
  the motor's DAC, the `OUT` writes, each change with its time. The order and
  the values come first, then each duration within the test's tolerance (10%
  by default, plus a floor). A test with events gives `react`, the longest a
  right program may take to notice one: the solution's answer to an event
  (the last event before it that it needs, found by running it without the
  event) is a reaction when it comes within `react`, and then any answer up
  to `react` after the event passes, or a deliberate delay, timed within the
  tolerance and `react`. A test whose events are too close, come between an
  event and its answer, or are answered in about `react` is refused, and so
  is one whose answers move with where their events fall between the
  solution's looks by more than `react` (most `react`s under the solution's
  polling interval): the message says how much `react` is needed, or, for a
  solution that polls and then waits, that its wait can't be graded reliably.
  So is one where a change that keeps the solution's own time (a line that
  blinks on its clock) shares an output with an answer and sits where a right
  program may give the answer, within `react`, or next to it where the time
  between them would change by more than the tolerance allows: the message
  says to give the line that answers events its own output in the test, its
  own mask on the same lines or its own port. An answer that moves past
  `until` is waited for, up to the longest run the grader makes. A refusal
  that hits several trials is told once, with the trials named. `--check`
  warns when the floor lets a duration of the solution half or twice as long
  pass, and gives a floor that does not, and of an answer whose move with its
  event cannot be followed (another value, none, or none by the end of the
  longest run).
  Registers, memory and the display are read when the run stops, a little
  after `until`.
  The solution must pass with all its times shorter and longer by the
  tolerance, or the test is refused as too tight. The MUART timer counts
  instructions in the simulator, so its tests compare the order only
  (`"tolerance": null`). A run with `until` gets the instructions a program of
  2-clock instructions needs to get there, 10,000,000 at most: a longer
  `until` is refused, unless the test gives `steps`, which is then the cap
  (for a program that waits in `WTNMS`, such as sheet 3's 1 Hz counter):
  `--check` warns when it is under what a run may take (a note when no
  `steps` could be enough, as for an `until` of seconds), and a student who
  reaches it is told the limit is the test's. A list keeps 100,000 changes.
- The grader models the board's 8259, which the page does not: it keeps the
  requests itself, so an end of interrupt does not lose the others, and passes
  on the highest priority first; an interrupt stays in service until an end of
  interrupt, a request at its level or below waits, a request whose vector is
  empty is skipped and kept (as the page does), a mask written to 42H holds
  requests (the initialization words are not masks), and no interrupt comes in
  the instruction after `STI`. A `HLT` with interrupts enabled waits until an
  interrupt is taken, while the timer counts on. The feedback says why a
  request was never taken. `core/` is unchanged; the grader also listens to
  `checkInterrupts` and `ioRead`.
- Eight example assignments in `grader/examples`: PA04, PA09, PA10, PA11 and
  PA12 on memory and registers, and PA19 (the pot sets the motor's speed),
  PA24 (an organ on the keypad) and PA28 (the timer drives the piezo) on the
  board, each with the task, a skeleton and a test. `grader/README.md` says
  what an `assignment.md` must tell the students: memory and registers do not
  start at 0, a label the test names is looked up in their own program, and
  the level of a line the test watches.
- Two test suites: `tests/grader.test.js` (311 checks), where 42 mistakes made
  by hand are caught (17 on the board's devices), 10 programs that are right
  another way pass, and 4 mistakes the tests cannot catch are listed with the
  reason; of 10 programs that differ mainly in their timing, no right one fails
  and 2 wrong ones pass. Each bug a review found has a check on the program
  that showed it. And `tests/grader-cli.test.js` (16 checks, Node only) for the
  command line.
- The engine's files for the tests are listed once, in
  `tests/engine-files.txt`; `tests/run.sh` and the grader read it.

### Assembler
The assembler no longer turns a line it cannot read into wrong bytes. Each line
below now assembles to what it says, or it is an error that says what to write.
A program that assembled before gives the same bytes unless those bytes did not
do what the line says: 41,146 generated lines were assembled with the code of
the 2026-11-14 release and with this code, and every difference was sorted by
its cause into the cases below. The 52 example programs give the same bytes as
before.

- Shifts and rotates by a number: `SHL AL,4` assembled as `SHL AL,1` (`D0 E0`),
  and so did the transpiler's `x = x << 4`. A count other than 1 now assembles to
  the 80186 form `C0`/`C1` with the count as a byte, which the board's 80286
  runs. A count register other than CL (`SHL AL,BL`) is an error.
- `IMUL BX,CX,10` and `IMUL BX,10` assembled as `IMUL BX`. They now assemble to
  the 80186 forms `69`/`6B`. `IMUL BX,CX` without a constant is an 80386
  instruction and an error.
- `BYTE PTR` was dropped on the memory operand of `MUL`, `IMUL`, `DIV`, `IDIV`,
  `NOT`, `NEG`, a shift or a rotate, so `MUL BYTE PTR [BX]` multiplied words and
  overwrote DX.
- Numbers and expressions have their own reader. JavaScript evaluated the text,
  and when it could not, the leading hex digits of the whole text were read
  instead. So `10110110B` was a hex number cut to 16 bits, the MASM operators
  were dropped with everything after them (`0FH AND 3` was `0FH`), and `0100+1`
  was `100H`. Now a `B` suffix with at least four digits is binary, `O` and `Q`
  are octal, `MOD`, `SHL`, `SHR`, `AND`, `OR` and `XOR` work with MASM's
  precedence, and `NOT`, `HIGH` and `LOW` are added. What JavaScript read keeps
  its value: its operators and their precedence, its division rounded down at
  the end (`7/2*2` is still 7), and its numbers. So do the hex forms read before:
  a leading `0` (`0100` is `100H`) and hex digits without the `H` (`3F`, `1B`,
  `FF`), which is why `11B` is still `11BH` and binary needs four digits.
- A name that is not defined became a number: `MOV AL,DELAY` loaded `0DEH`,
  `OUT PORTA,AL` wrote to port 0 and `MOV AL,[DONE1]` read `[000DH]`. It is now
  an error, `Unknown name DELAY`, in `DB`, `DW`, `ORG` and `EQU` too. A name made
  of hex digits only, such as `FF`, is still hex.
- A defined name `B`, `D`, `H` or `O`, in either case, did not mean its label or
  constant. `B` and `D` were the hex digits: for a variable `B`, `MOV AL,[B]` read
  `[000BH]`, and after `D EQU 10`, `MOV AL,D` loaded `0DH`. `H` and `O` were taken
  for number suffixes and gave 0: `[H]` and `[O]` read `[0000H]`, and `MOV BX,H`
  was an error. Such a name now means its label or constant, like any other name.
  An undefined `B` or `D` is still the hex digit.
- A variable named like a register, such as `BH DB 5`, was read as the variable
  in `[BH]`. `[BH]` is now the register, and an error.
- These forms only JavaScript knew are errors now: `5.5` and `.5`, which loaded
  5 and 0, `1_0` (0AH), `1?2:3`, `1&&2` (2), `Math.PI` (3) and `Infinity` (0).
  The other JavaScript forms keep their value, as said above.
- Two quotes inside a string are one quote, as in MASM: `DB 'it''s'` gives the
  four bytes of `it's`, where it gave `its`, and `CMP AL,''''` gives `3C 27`,
  where it was an error. In `DB` and `DW`, an empty item before or between items
  (`DB 1,,2`, `DW ,1`) is an error; it was left out. A comma at the end is still
  accepted. `DB --1` and `DW --1` give 1; they gave nothing.
- A byte that did not fit was cut to its low byte: `MOV AL,300` loaded `2CH`, and
  `DB 300` and `INT 300` did the same. These are errors now. Values are still
  16-bit and wrap, so `-1`, `0FFFFH` and `NOT 80H` fit in a byte, and a word is
  never an error. For `MOV AL,COLOR`, where `COLOR` is a variable, the error says
  to write `[COLOR]`; for `MOV AH,EXIT` after a label `EXIT:`, it says that the
  label replaces the `PATCALLS.INC` constant.
- A constant or a segment register as the first operand of `ADD`, `SUB`, `CMP`,
  `TEST` and the like was encoded as the word at `[BX+SI]`, so `ADD COUNT,1` for a
  variable `COUNT` added 1 to `[BX+SI]`. It is an error now that says to write
  `ADD BYTE PTR [COUNT],1`. `INC 5`, `MUL 5` and `SHL 5,1` did the same, and
  `MOV CS,AX`, which the 80286 rejects, assembled. These are errors too.
- `DB 4 DUP(0)` gave the single byte `04` and `DB ?` gave no byte at all, so the
  labels after them moved. `DUP`, nested too, and `?` now work in `DB` and `DW`.
  `DW 'AB'` gave no word and `DB 'A'+1` gave two bytes; a quoted constant is now
  a number, as in MASM.
- `X EQU OFFSET VAR` and `X EQU 'A'` gave `X` the address of the `EQU` line
  itself, without an error. `X` now gets the address of `VAR` and 41H.
- A `;` inside quotes started a comment: `DB 'A;B'` gave only `A`, and
  `CMP AL,';'` was an error.
- `IN BL,80H` and `OUT 80H,BL` used AL, and a port above 255 was cut to a byte.
  `IN` and `OUT` now take AL or AX, and a port up to 255 or DX.
- Operands beyond the ones an instruction takes were dropped (`ADD AX,BX,CX` was
  `ADD AX,BX`). Every instruction now checks how many it has.
- `ADD AL,BX` assembled as `ADD AL,BL`. Operands of different sizes, and a
  `BYTE PTR` or `WORD PTR` that disagrees with the register, are errors now.
- `[BX][SI]` and `[ES:BX]` were read as the direct addresses `[000BH]` and
  `[000EH]`, `[BX+(4-2)]` as `[BX-2]`, `[BX+BP]` as `[BP]` and `[SI+DI]` as `[DI]`.
  The first three now mean what they say, and so do `TABLE[BX][SI]`, `[BX]+2` and
  `ES:BYTE PTR [BX]`; the last two are errors.
- `INCLUDE` takes `PATCALLS.INC` exactly. `INCLUDE PATCALLS.INC.BAK` and
  `INCLUDE PATCALLS.INCX` assembled, and `INCLUDE OTHER.INC` was "Unknown
  instruction: INCLUDE"; each is now "INCLUDE takes PATCALLS.INC only: its
  names are built in", and Cmd+click on it says "Only PATCALLS.INC can be
  included" instead of opening PATCALLS.INC (built-in). No program found on
  this computer has such a line. A name `INCLUDE` is still a name, as in the
  2026-11-14 release: `INCLUDE: NOP`, `INCLUDE EQU 5`, `INCLUDE DB 5` and
  `INCLUDE DW 5` assemble, and Cmd+click on such a line goes to the name.
  `START: INCLUDE PATCALLS.INC` says "INCLUDE goes on a line of its own, with
  no label" (it was "Unknown instruction: INCLUDE"). Each of the 358 distinct
  `.asm` texts found on this computer that the 2026-11-14 release assembles
  gives the same bytes now; 188 of them have an `INCLUDE` line.
- After Assemble the status bar says `Assembled 1 instruction.` for one (it
  said "1 instructions").
- Kept on purpose, as the README says: a label may still be defined twice (a
  jump goes to the nearest definition above it), and a label named like a
  `PATCALLS.INC` constant still replaces it.
- The expression reader is `core/assembler/expr.js` and the operand reader
  `core/assembler/operands.js`; `index.html` loads both.
- A line whose bytes would go past FFFF, the end of segment 0080, is an error,
  the first such line only (`ORG 0FFFEH` then `MOV AX,1234H`). In the
  2026-11-14 release those bytes went to 1080:0000 and on, which the program
  never reaches, as IP wraps within its segment, and Export showed them as a
  row 0000. No example program comes near FFFF. An `ORG` past FFFF is an error
  too (`ORG 10000H` put the program at 0000 in the 2026-11-14 release);
  `ORG -1` is still FFFFH, as values wrap. None of the 373 programs found on
  this computer has either.

### Transpiler
- A value that does not fit in a variable, which is one byte, is left out and
  counted: a number outside -128 to 255, a hex number above `0xFF` and a
  character above U+00FF, with a cast too. So is an octal number such as `010`,
  which C, Java and Go read as 8, and `x = x << n` with n above 31 (the 80286
  takes a shift count modulo 32). In the 2026-11-14 release `x = 300` went to
  the assembler, which kept `2CH` without a word, `010` became `0AH`, and
  `x << 300` became `SHL BL,300`, which does not assemble.
- A hex number such as `0x01` appears in the generated assembly as `01H`, where
  it was `001H`. The bytes are the same.
- Translate to ASM translates a line only when the assembly does what the line
  does. The rest become `;` comments, and the status bar counts them:
  `Translated → x.asm & assembled. 2 lines were not translated (lines 4 and 5): they are ; comments in x.asm.`
  In the 2026-11-14 release it said `Translated → x.asm & assembled` alone. It
  also wrote `a = a * 3` as `MOV BL,a * 3`, which the assembler read with `a`
  as 0AH, ran the body of an `if` or of a loop with a condition once, with no
  condition, and turned `for (int i = 0; i < 3; i++)` into
  `MOV DL,0; i < 3; i++)`. Now a value is a number, a character or a variable;
  an `if`, an `else`, a `switch` and a loop with a condition are left out with
  each line of their body (in braces, without braces, or by Python's indent);
  `outport` takes `PORT1` and `PORT2`, where any other name went to `UPORT2`,
  and `port_init` takes them with `OUTPUT`; a seventh variable, which shared BL
  with the first, is left out with the lines that use it. A rotate of a name
  that is no variable, which left no trace, is such a comment too. The sample
  `counter.cpp` now gets the loop its `for (uint8_t i = 0; ; i++)` asks for (it
  was `MOV BL,0; ; i++)` and no loop). Of the 1,941 distinct C, C++, Python,
  Java and Go texts with a `main` (as it is read now, below) found on this
  computer, 579 of them in virtual environments, each now gives a program that
  assembles; the 2026-11-14 release's translation of 702 did. In each, every
  line of `main` that has code is translated or counted. 462 give the same text
  as in the 2026-11-14 release. The others differ in lines now left out and
  counted, or no longer read (outside `main`, in a comment), and some also in
  where a loop ends and in the register a variable gets after one left out.
- Translate to ASM reads `main` alone: from its `{` to the `}` that closes it,
  also with the `{` on the next line, or in Python the lines indented more than
  `def main():`. In the 2026-11-14 release it started at any line with `main(`
  in it, a prototype, a call, a string or a comment too, and never stopped: the
  functions after `main` were translated into it, and in Python the code after
  it. It reads the language of the file's name: `//` is a comment in C, C++,
  Java and Go, and a floor division in Python (`x = x // 2` lost its `// 2` and
  became `MOV BL,x`; it is left out and counted). A comment over lines is not
  read, where the 2026-11-14 release translated the code in it and dropped
  whole any line that started with `/*` or `*`, so `/* c */ x++` and `*p = 5`
  went without a word. A part under `#if 0` is not read, its `#else` is; a part
  under `#ifdef`, `#ifndef` or `#if` with a condition is left out and counted.
  Comments and a docstring are not counted. An `import` in `main` is left out
  and counted; the 2026-11-14 release dropped it without a word. Braces opened
  inside a line, as in an initializer over lines, count to the `}` that closes
  them, and a `def main():` or `main() {` inside a string over lines is not
  `main`; a brace inside such a string opens and closes nothing. On the files
  found on this computer, 881 texts the 2026-11-14 release took for a `main`
  have none (721 of them in virtual environments): it was in a string, a
  comment, a docstring, a call such as `cli.main()` or a method's name.
- The status bar says Translate's count in each form it can hold:
  `Translated → x.asm: 2 lines not translated (3, 7).`, then without the
  lines, then `2 lines not translated.` and `2 not translated.`; its tooltip
  has the full text, and the list of lines when there are more than five. At
  1366, 1280 and 375 px it cut the count off.
- A file with no `main` gives an empty program, as before, and the status bar
  now says `Nothing was translated into x.asm: only what is inside main is
  translated, and this file has no main.`
- `delay_ms` of more than 504 ms goes round an outer count in SI; it was cut
  to FFFFH turns of `LOOP` (504 ms) without a word. A delay keeps a variable in
  CL or CH with `PUSH CX` and `POP CX`; it left 0 there.
- Translate to ASM again moves the breakpoints of the file it replaces to
  their lines in the new text, as Open over a file does.

### Simulator
- The speed box could show Max while a program ran at 20 Hz, its speed on a
  fresh page: Firefox put the box back after a reload, and Chrome after Back
  from How to use, but the simulator kept its own 20 Hz. The browser no longer
  puts the box back, so it always shows the speed in use. Found in the
  cross-browser run; the 2026-11-14 release has it too. The Memory card's
  address box had the same fault: after Back it showed a typed `0080:2000` over
  the dump of `0080:0100`. The other boxes the browser puts back are drafts the
  page reads only when used (Watch, the serial terminal, the hex box), or are
  filled again when shown (the Ports tab).
- Runs `C0`/`C1` (a shift or rotate by a count byte) and `69`/`6B` (`IMUL` with a
  constant), the 80186 forms the assembler now produces. Like the 80286, it uses
  the low 5 bits of a shift count. They have not been run on a board yet
  (`docs/KNOWN_ISSUES.md`).
- `RCR` by 1 set OF the way `RCL` does. It is now the old MSB XOR the old CF, as
  Intel defines it.
- Checked once against QEMU's x86, with a script outside the repository: 8,100
  random cases of the shifts and rotates (`D0`-`D3`, `C0`, `C1`), `IMUL` with a
  constant and `MUL`, `IMUL`, `DIV`, `IDIV`, `NOT` and `NEG`, on registers and
  memory, ran from the same state in both. Registers, memory and every flag Intel
  defines for the instruction agree; the `RCR` flag above was the one difference.
- Assemble, and so Reset, now also puts the disc encoder's phase and the ADC's
  busy state back to where a freshly opened page has them. Before, they carried
  over from the program that ran before, so a motor or ADC program (`pa16`,
  `pa17`, `pa19`, `pa29`) could read other values from port 1 depending on what
  ran earlier in the page. Of the 108 programs found on disk, run one after
  another with Reset between them, 4 (copies of these four) read other values
  than on a fresh page, and so did 3 of 20,000 random programs. Now a run after
  Reset is step for step the run of a fresh page, and on a fresh page nothing
  changed (all 108 and all 20,000 run the same before and after). Assemble alone
  still keeps the key queue, as before; the timer and pending interrupts it now
  clears too (below).
- Assemble and Import now stop Timer 1 and clear a pending interrupt
  (`timerFresh286` in `core/io/state.js`, from `resetCpu286`). Before, the
  last program's timer ran on, and its request woke the new program's `HLT`,
  where UIRQEN read 00H; `STI` then took the old request. Reset already
  cleared both. Of the 373 assembly programs found on this computer, run one
  after another with only Assemble between them, from 309 to 347 ended in
  another state than on a fresh page, and from 7 to 13 did something else
  (PA28 and PA29 among them), as the order they ran in changed; now none does.
  On a fresh page all run as before but 3 copies of `wrong-vector.asm` (next
  bullet).
- `HLT` with interrupts enabled and Timer 1 on now wakes only for a request
  it can take, with its vector set. With no `INT 25H` vector it woke, ran
  into the next instruction, and every later `HLT` woke at once, as the
  request stayed; now the program stops at the `HLT`, as the guide says.
  `tests/engine.test.js` pins both.
- `POPF` and `IRET` kept every bit of the word they popped, so `MOV AX,0FFFFH`,
  `PUSH AX`, `POPF` gave FLAGS FFFFH. They now keep bits 12-15, 5 and 3 at 0 and
  bit 1 at 1, as Intel describes the 80286 in real mode (not yet seen on a
  board, `docs/KNOWN_ISSUES.md`). Of the 146 programs found on disk, only one, a
  board test that pops such a word on purpose, runs differently; of 20,000
  random programs, 203 do, and each first differs at a `POPF` (163) or `IRET`
  (40) in those bits only. `tests/engine.test.js` pins both.
- The README has a Model and simplifications section, under How the simulator
  works: no prefetch queue or bus, Cycle and Time counted beside the model, the
  timer counting instructions, INT 28H served by the simulator, an interrupt
  taken in the same Step as the handler's first instruction, and a panel that
  only reads, the Keypad aside. `docs/KNOWN_ISSUES.md` links to it.

### Debug panel
- A LEDs card draws the two LED bars of the Applications Module, on `UPORT1`
  (90H) and `UPORT2` (92H). It follows the simulator's own rules: a bit is lit
  when the model drives it as an output and the program wrote a 1 there, so a
  program that forgets `UPORT1CTL` shows no lit Port 1 LEDs, as on the board.
  Input bits are drawn as dashed rings. The card only reads the port array; it
  never reads a port through the I/O handlers, which would change the ADC and
  encoder state. After `EXIT` it keeps the last pattern, while the board's
  monitor resets the ports.
- A Keypad card has keys 0 to F. A key adds the ASCII code of its label, letters
  in upper case, to the queue that `INT 28H` `GETIN` reads, and the card shows
  the queue. Which codes the board's own keypad gives is not known yet.
- Cycle now counts 80286 clock cycles instead of repeating the instruction count,
  and a Time readout divides it by a processor clock chosen next to it (6, 8, 10,
  12.5 or 16 MHz; 8 MHz unless changed, kept in the browser). The counts are the
  real address mode column of the 80C286 datasheet (Renesas FN2947), with no wait
  states; `WT1MS`, `WTNMS` and `TONE` add the time they wait. The engine itself is
  unchanged: `core/cpu/timing.js` wraps it, and the counters travel in the step
  snapshots, so Back and Fwd move them too. The board's clock is not confirmed.

- Warnings under the Current instruction card (`core/cpu/warnings.js`): a
  `POP`, `RET` or `IRET` that takes a stack word nothing pushed, a write into the
  program's own instructions, and an instruction that starts where the program
  has none (past its end, in its data, after a wrong jump or return). A note,
  not a warning, when the program reads memory it never wrote, as lab programs
  do with input entered on the board. They never stop the program or change
  anything: 108 programs found on disk and 20,000 random machine code programs
  run the same, step by step, with and without the file. None of the 53
  examples gives a warning.
- A Stopwatch next to Time, with a Zero button: the time since Zero (or since
  Assemble), to measure one part of a program between two breakpoints.
- Watch and the Memory address box take the lab sheet's form of an address: a
  segment register and an `H`, as in `DS:1000H`, or brackets around the offset.
  Watch suggested `DS:1000` but showed `?` for it, and the Memory box read
  `DS:1000` as the offset 000DH in segment 0080. The Memory box also takes a bare
  offset in brackets, `[1000]`, which went to 0100. The forms that worked before
  give the same address.
- View, or `Enter` in the Memory address box, now stops the IP or SP follow
  and shows the typed address. Before, the typed address was ignored while the
  card followed IP or SP.
- What a Step wrote, a second choice in the Memory card's row of Settings >
  View, hidden unless chosen (`app/panels/stepfx.js`); the two share one row,
  as Cards does, so View still fits a 1366×768 screen at 125%. Shown, after a
  Step the Memory card marks the bytes the step wrote, and goes to them when
  they are out of view. A line under the card says what went there and through
  which address registers, as in `Last step: AL → DS:1006 (BX+SI+4), was 00,
  now 34`, and the register cards mark the same registers: the value's in
  purple, the address registers in blue. In the dump, the bytes SI, DI, BX, BP
  and SP point at carry their names. The line reads the bytes the step itself
  recorded as written, so after Back it says the step before and after Fwd the
  step redone, and nothing extra runs during a Run; after one, it says how many
  bytes the Run wrote and where. It names the registers only when the bytes the
  instruction would write are exactly the bytes written (MOV, the ALU forms,
  INC, DEC, NOT, NEG, shifts and rotates, XCHG, PUSH, CALL, INT, the string
  instructions, and an interrupt taken before the instruction, which pushes
  FLAGS, CS and IP); otherwise it says how many bytes the step wrote and where.
  Over the first 1,000 steps of each of the 53 examples, every step that writes
  memory gets the full line. A Run at Max is as fast with it on.
- With the bytes column on, Current instruction shows under the mnemonic the
  bytes of the instruction just run, each under the name of its field: a prefix
  such as `ES:` or `REP` (`REPE` before `CMPS` and `SCAS`), the opcode, ModRM,
  disp8 or disp16, an immediate, or a jump's rel8 or rel16 with its target
  (`app/panels/stepbytes.js`). A second row gives the ModRM byte's three parts
  in bits and what each says, as `01` over `mod: disp8`; in a group such as `80`
  or `F6` the middle part picks the operation, so it says `op: ADD`, not `reg:`.
  The fields always add up to the length the clock count uses (`instrLen286`);
  where they would not, the bytes are shown unnamed. The bytes are recorded just
  before the instruction runs, so one that wrote over its own bytes shows the
  bytes it ran with, and the step snapshots carry them: after Back or Fwd the
  box shows the instruction Current instruction names, also when that step
  entered an interrupt handler or ended a Run. The box keeps one height,
  `(none)` included, so the cards under it do not move. In a panel dragged
  narrow the names under the bytes are shortened with an ellipsis, the last
  one first, before any byte is cut, and the box's tooltip shows it all.
  Checked with scripts outside the repository:
  all 256 opcodes with prefixes and every mod (11,033 cases) and the first 150
  steps of each of the 53 examples give fields that fit, and after Step, Back,
  Fwd, a Run, a breakpoint, an interrupt, a divide error and 510 Steps the box
  names the instruction the card names.
- Breakpoints are kept, and each file has its own (`app/main/editor.js`).
  Before, one set of line numbers stood beside every tab, so a breakpoint set in
  one file showed, and stopped a Run, on the same line of another, and a reload
  lost them all. They are kept by the file's path in My files, or an example's
  title, in `localStorage` (`workbench86_breakpoints`): up to 100 lines in each
  of the 50 files changed last, each set with a short fingerprint of the text it
  is for. A rename or a move takes them along. A copy starts with the
  original's, and the original keeps its own: the copy an edit of an example
  makes, Make an editable copy and Duplicate. Deleting the file or its folder
  drops them. Stop using the folder keeps them, and binding the folder again, in
  this tab or in another, gives them back to a file whose text has not changed
  since; another tab that loses the file with the folder drops them on its page
  only, and takes them back when the file comes back with that text (it showed
  none, and its next breakpoint was stored over them). Run stops at those of the
  file that was assembled, whichever tab is in front. Two workbench86 tabs share
  them as they share the files: a change in one shows in the other, on the
  other's text once that text is the same, and for one file the change made last
  wins. One set in a tab while the other has typing not saved yet is moved onto
  that typing there, and stored so. Nothing is written before a breakpoint is
  set. When the storage is full or blocked, a line above the editor says so
  once, and the breakpoints last while the page is open; when the site's storage
  is blocked from the start, the files' line names them, and there is no second
  one. The last breakpoint of a file taken away in one tab goes in the other tab
  too; it stayed there, and came back with that tab's next change.
- Breakpoints are for `.asm` files. In a `.c` or `.md` file, or in
  PATCALLS.INC (built-in), a click on a line number or `F9` says so in red in
  the status bar: a Run never stops there, and PATCALLS.INC's was not kept.
  One set there earlier can still be removed.
- `F9` in the editor, and Toggle Breakpoint on This Line in the command
  palette, set or clear a breakpoint on the caret's line, and the status bar
  then says the line and how many the file has:
  `Breakpoint on line 12 set (5 in all).` When the bar is too narrow for that,
  as at 1280 px, it says `Set on line 12 (5 in all).`; its tooltip has the long
  form and the list, `Breakpoints: lines 3, 5, 7, 9, 12.` The status bar is a
  live region (`role="status"`), so a screen reader reads the long form and the
  list, and a stop at a breakpoint, out. Before, the list was in the bar and
  was cut at 1280 px with 3 breakpoints. In the 2026-11-14 release only a click
  on a line number set one, and nothing was read out. With no file open, `F9`
  says `Open a file first.` in red in the status bar.
- The Watch list comes back after a reload (`workbench86_watch`, its 16 rows of
  up to 100 characters each). When the storage is full or blocked, the rows
  last while the page is open, and the line above the editor that names the
  breakpoints names them too; when the site's storage is blocked from the
  start, the files' line names both. It is one list, as the card is; two
  workbench86 tabs keep their own while open, and a reload brings back the list
  changed last. Nothing is written before a row is added. A 17th row is refused
  with a word in red in the status bar, where the 2026-11-14 release said
  nothing; the banner above the editor keeps the assembler's errors, and each
  remove button is named for a screen reader (`Remove AX from Watch`; it was
  `×`).
- Breakpoints follow the text, as the rows of Problems do (`linesFollow` in
  `app/editor/analysis.js`). A line added or deleted above a breakpoint moves
  it, one on an edited line stays, one on a deleted line goes, and where
  several lines were replaced at once the first old line goes to the first new
  one, and so on while there are new ones; a line moved within one change, such
  as two lines pasted in the other order, takes its breakpoint along. That
  holds for typing, a paste, Undo and Redo, Replace All, Open over a file of My
  files, Translate to ASM again, and a change from the bound folder or from
  another workbench86 tab, and the moved lines are saved. In the 2026-11-14
  release a breakpoint kept its line number, so a line added above it put it on
  another line, and a Run stopped at the instruction that had that number.
- When the assembled file has changed since Assemble, the lines of the program
  move with each change by the same steps as the breakpoints (`bpAsm` in
  `app/main/editor.js`), so a Run stops at the instruction of the line a
  breakpoint is drawn on, also after a line was moved, cut and pasted or
  copied, or deleted and brought back by Undo or Redo; one on a line added
  since stops nowhere until the next Assemble. A line that a step finds new is
  the line it was the last time the text was the same (of the last 32 texts),
  or else the assembled line of the same text that the program has lost between
  the same two lines. The tab that assembled takes the steps of another
  workbench86 tab with its saved text (`bpLinkOut`, `bpLinkIn`), so there too
  Run stops where the gutter shows, also when a line was edited and a copy of
  its old text put below it in one save. The line of IP (its bar and bold
  number), the rows of the bytes column and `Breakpoint: line n` show where
  that instruction's line is now (`lineNow`), and there is no bar when the edit
  took the line away. One diff from the text back to the assembled one, instead
  of the same steps, keeps other lines after a move or a copy than the line
  numbers do: in 43 of 300 random rounds of edits a Run then stopped at other
  lines than the ones drawn. With Undo and Redo in the random edits, in one tab
  and in two, a Run stops at each line drawn, and only there, in 200 rounds of
  each in the suite and 2,000 with a script outside it; before, a line deleted
  and brought back by Undo while the file had another change was a line added
  since. An edit after the stop renumbers the status, or says the line was
  deleted. In the 2026-11-14 release they showed the line's old number, a line
  that might hold other text by then.
- A file made under a name that still has breakpoints stored (New, Open, a
  zip) starts with none (`bpFresh`), and so does a file renamed onto such a
  name. They are left by a file deleted where they were not dropped, such as
  a dated copy of an older workbench86 on the same site. While the saved files
  are still coming back after a reload, a new file of that name waits for
  them: the saved file, renamed, keeps its own.

### Settings and cards
- A Settings button in the header opens a window with four tabs. General holds
  the theme, the language of How to use and the processor clock for Time (the
  Theme item of the ⋮ menu, the TR | EN switch and the clock list next to Time
  are the same choice). View holds the bytes column next to the line numbers
  (each line's address and bytes from the last Assemble), the Memory card's
  view (the 64-byte dump, or the program's data by its label and the bytes it
  wrote), the Stack card's view (the words from SP up, or a marked view: four
  free words below SP, SP and the words pushed) and a button that opens the
  cards as at first. Ports and Export / Import, before separate dialogs
  opened from the ⋮ menu, are its other two tabs; the command palette's Open
  Ports and Export/Import open them.
  Every choice is remembered; with none made, the editor, Memory and Stack look
  as before (`app/panels/settings.js`). The board's lock no longer closes the
  window: its Ports tab shows a note in place of the ports, since it edits only
  the simulator.
- The cards: at first the registers are open (Current instruction, General
  purpose and Control registers, with the flags) and the other cards are
  closed, and the browser remembers each card you open or close. Before, most
  cards were open on every visit and nothing was remembered.
- The Settings window works from the keyboard: it takes the
  focus when it opens and gives it back when it closes, Tab stays inside it,
  Escape closes it alone, and its keys do not reach a running program. A dialog
  opened over another one (F1 in Settings) comes on top of it, and the command
  palette opened over a dialog gives the focus back to it. The Guide and
  Keyboard Shortcuts now work the same way (`app/ui/dialog-keys.js`), so keys
  typed in them, and the hex typed in Export / Import, no longer reach a running program, and
  neither does `Enter` on a command of the palette.
- A new example, `demos/array-sum.asm`, adds the ten bytes of an array; with
  the Memory card on the program's data it lists ARRAY and SUM by name.
- Import reads Intel HEX and binary files. Besides the form Export writes, it
  takes Intel HEX records (data, extended address and start address), pasted or
  from a `.hex` or `.txt` file, and a `.bin` file as its bytes from 0100. A
  record with a wrong length or checksum, or an address outside segment 0080,
  is named by its line, in the dialog or, for Open, in the status bar, and
  nothing is loaded; before, in the 2026-11-14 release, the digits of a `:`
  line were loaded as bytes from 0000. Comment lines (`;` or `//`) are skipped
  in both forms. Open takes `.hex` and `.bin` files too and loads them into
  memory as Import does; they do not go to My files.
- An imported program starts where the text says (Export's `; start` line or an
  Intel HEX start address), or at 0100 when bytes were loaded there, or else at
  the lowest address a row or record starts at. The note above the editor says
  where, and so does the status bar, first
  (`Start 0300: imported 18 bytes from prog.hex.`). In the 2026-11-14 release
  it always started at 0100: an Import of PA01's Export (`ORG 0300H`) ran the
  empty memory at 0100.
- Export writes the program's code and data, from its lowest address to its
  highest, and a line `; start 0300` that Import reads back, so Export and
  Import give the same memory and start on all 53 example programs. A row of
  zeros is left out, as in the 2026-11-14 release, but not the row the program
  starts in. In the 2026-11-14 release the dump stopped at the row 8 bytes past
  the start of the last instruction, so the end of Hello serial's text and
  PA27's BUFFER at `ORG 2000H` were lost, and its last row could pass FFFF and
  show memory of the next segment as row 0000. A program of data alone is
  exported too (the 2026-11-14 release said "No program assembled."). A dump
  without the start line, as the 2026-11-14 release wrote it, starts at 0100
  when a byte is there, else at its lowest row. The line above the dump says
  whether it is the assembled program or an imported one (the 2026-11-14
  release said "Assembled hex dump:").
- Import refuses, with the line, a text it cannot read as it is meant. In the
  2026-11-14 release every line was read: the hex digit pairs after a colon
  went to the number its leading hex digits made (`0100H:` to 0100, `01 00:` to
  0001), or to 0000 when there was none (`O100:`, `: B8`), a line with no colon
  gave its digit pairs from 0000, and a row past FFFF went on in the next
  segment, without a word. Now refused in Export's form: a row with a wrong
  byte (`0100: B8 34 1`, of which the 2026-11-14 release loaded B8 34); bytes
  after an address of another form (`10000:`, `0100H:`, `O100:`, `01 00:`) or
  after none; an address with no colon after it, or another mark in its place
  (`0100 B8 34 12`, `0100; B8 34 12`, `0100. B8 34 12`: on a Turkish Q keyboard
  the colon is Shift and the full stop; also a full-width colon, `：`); bytes
  alone (`B8 34 12`); a row past FFFF; and a start line of another form. A
  comment line that begins with `start` is a start line when its next word,
  after a mark (`:` `=` `#` `$` `(` `-` `：`) or `at`, `from`, `address` or
  `is`, reads as an address (hex digits, at least one of them a digit, also
  with O, l or I typed for 0 or 1, `0x` before or `h` after), as in
  `; start 0300H`, `; start: 0300`, `;start0300`, `; start O300` and
  `; start at 0300`; another word, or a count followed by words
  (`; start of the table`, `; start 2nd loop`, `; start 2 loops`), leaves it a
  comment, and `// start 0300` is read as `; start 0300`. In Intel HEX, which
  the 2026-11-14 release did not read: a wrong length or checksum, an end
  record with data, two start addresses that differ, and a record past FFFF in
  a file of offsets. A text whose first line starts with a colon but is not a
  record (`:notes`) is read as Export's form, as the 2026-11-14 release read
  it; one with no row is read as Intel HEX, so a wrong first record is named by
  its line. An invisible character, such as a zero-width space copied from a
  PDF or a chat, is read as a space (the 2026-11-14 release passed over it
  between bytes). A place given twice is counted once; the 2026-11-14 release
  counted a row given twice twice.
- After an Import, a note above the editor says how many bytes came, from which
  file and where the program starts, and that the editor's text and its
  breakpoints do not apply to them. The status bar says the Import and its
  start, the start first, so that a phone shows it, and a screen reader hears
  the rest of the note, and its later changes, from a second live region that
  is not seen. In the 2026-11-14 release only the status bar said it ("Imported
  18 bytes."). After an Assemble, Reset, a click on an example or Upload and
  Run, the note says that the imported program is no longer in memory and what
  is in its place; when the editor's text does not assemble, the imported
  program stays, and so does the note. `F9` while a program is imported says
  that the breakpoint applies after Assemble or Reset. After an Import the note
  is scrolled into view, also on a phone scrolled down to Step and Run, and its
  close button is named "Dismiss the import note", not "Dismiss" as the error
  banner's was.
- Open takes a `.hex` or `.bin` whose name ends in an invisible mark as a
  program's bytes too. Open file here… in a folder of My files does not offer
  `.hex` and `.bin`, and refuses one with a message. A `.bin` from Browse is
  read as bytes and leaves the text typed in Import's box; the 2026-11-14
  release read it as text, put that in the box and loaded its hex digit pairs.
  A file the browser cannot read (no permission to read it, a drive taken out)
  is named in the dialog or the status bar; the 2026-11-14 release said
  nothing. A long file name in the dialog's message wraps, so the reason stays
  in view at 375 px. A Step that reaches `HLT` says `HALT. 1 instr.`, as a Run
  does (the 2026-11-14 release said "1 instructions executed.").

### Markdown files
- A `.md` file opens as a read-only document: headings, lists, tables, code
  blocks, quotes, bold, italic and links (`app/render/markdown.js`, no library;
  the view is `app/editor/mdview.js`). Edit as text shows the editor, Preview
  the document, and Keep beside the code keeps it in a pane next to the editor
  while another tab is open. Open, a bound folder and Load files from a zip take
  `.md` files, so a teacher's zip with `odev.md` and a skeleton `.asm` opens in
  one step.
- Nothing in a `.md` file runs: HTML and scripts show as text, only `http` and
  `https` addresses are links (a new tab, `rel="noopener noreferrer"`), and
  images show their alt text. A `.md` file is never assembled.
- A sixth test suite, `tests/markdown.test.js` (46 checks), covers the reader,
  including input made to hang it: a line over 4,000 characters is shown as
  plain text and quotes nest at most 8 deep.
  Every other file type opens, highlights, assembles and translates as before.

### Folders in My files
- My files can have folders. New folder is in the Explorer's right-click menu,
  on My files, on its empty part and on a folder of yours; New keeps its one
  button and its box. A path typed in the New or Rename box makes the folders
  too: `lab3/odev1` gives `lab3/odev1.asm`, and a name that ends in `/`
  (`lab7/`) gives the folder alone in the New box and moves the file into that
  folder in the Rename box. A file is kept under its path (`lab3/odev1.asm`);
  the `folder` field of its record is as before.
- The tree draws the folders first, by name with numbers in order (`lab2`
  before `lab10`), then the files in their order. A row and a tab show the
  name, the tooltip the path; two tabs with one name show their folders. My
  files with no folder draws, works, downloads and zips byte for byte as before.
- Case does not make a second name, as on Windows and macOS: `LAB3/x.asm` goes
  into `lab3`, the New and Rename boxes refuse `Odev.asm` next to `odev.asm`
  (`odev.asm already exists.`), and Open takes such a name as that file and asks
  before it replaces it. `ı`, `I` and `i` count as one letter, as Windows
  upper-cases both `ı` and `i` to `I`, and `İ` does too here, so a name Windows
  or a Mac would take may be refused; accents written apart (NFD) are the same
  name. Duplicate, copy on edit and the copies the page names itself (two tabs
  changing one file, a change waiting from before, a folder no longer used) skip
  a name another file has in any case, and a folder's name. Two such files kept
  from before still load and open. The boxes refuse, and say why:
  `: * ? " < > |`, Windows device names (`CON`, `NUL`, `COM0` to `COM9`, `LPT0`
  to `LPT9`, `CONIN$`, `CONOUT$` ... with any extension, and with spaces before
  it: `nul .asm` is NUL on Windows before 11), a name that starts or ends with a
  dot, `.` and `..`, more than 8 folders inside each other, more than 100
  characters in one name (with the `.asm` the box adds) or 240 in a path. Spaces
  around a part go, `\` is `/`, the marks that turn text around, the characters
  that take no room (U+200B to U+200D, U+2060, U+FEFF; a joiner inside an emoji
  stays) and control characters are dropped, and a name is put in NFC. This
  holds for a file at the top too, so New and Rename now refuse `a:b.asm` or
  `x.`, which a zip could not carry to Windows. A name that is taken is refused,
  not changed.
- A folder's menu: Open or Close folder, New file here, New folder, Open file
  here…, Rename (F2), Delete (Del), Download as zip, Collapse all, Expand all.
  Its row has Rename and Delete on hover and keyboard focus, as a file's has.
- The name boxes: a name the New or New folder box refuses keeps the box open
  with what was typed and the reason in the status bar. The part that was
  refused is selected: `CON` in `CON/odev`, all of `<b>bold</b>`; else the name.
  Leaving the box then closes it. A New that works says `Made lab3/odev1.asm.`
  and takes away the red banner of a refusal before it, which stayed above the
  new file. Escape, or a click away, takes that banner away too, and the
  refusal's red line in the status bar with it; that stayed red. Escape gives
  the focus back to where it was, or to the box's folder; it went to the page. A
  box that closes because of a click keeps its room until the click is over, so
  the click lands on the row it was aimed at; before, the rows moved up under
  the pointer and the next row was opened, or its menu shown. A tap on a touch
  screen does the same: its click comes after the finger is lifted, and it was
  lost. A click on another row while a Rename box is open opens that row, and
  the rename is made at once; the tree is drawn again when the click is over,
  and the click was lost when the rows were replaced under it. A refusal names
  the file or folder that is there as the tree spells it
  (`ılık.asm already exists.` for `ILIK`), in a folder on this computer, in the
  New folder box and in a folder's Rename box too (`There is a file named
  odev.asm already.` for `ODEV.ASM`). A name with `: * ? " < > |` is named as
  typed (`<b>bold</b>`), not by its part before a `/`. A
  folder's row has its path as tooltip, as a file's row has. A name the Rename
  box refuses keeps the box open with what was typed, as New does; it closed,
  and the name had to be typed again. New, New folder or another row's Rename
  asked for while a Rename box is open leaves that box and opens its own; no box
  showed. The Rename or Delete of a file in a folder whose Rename box takes a
  new name as the press leaves it acts on the file under that name; it said
  "Examples cannot be renamed". The Enter and Escape with which an input method
  ends a word do not commit or close a box. 97 letters are refused with "the
  .asm it gets included: this name has 97, and .asm makes 101". A long name is
  shown cut in the middle to 120 characters, its start and end kept, in the
  status bar, the red banner and the notes; 200,000 dots pasted into a box
  filled them, and a screen reader read them out. In a note such a name breaks
  to the next line; on a phone it ran past the note's edge. A name of 40,000
  slashes pasted into a box is taken at once in Safari; it took 4 s.
- The right-click menus of the Explorer and of the tabs open from the keyboard
  too: the ContextMenu key or Shift+F10 on a row or a tab (the page takes
  Shift+F10 itself, so it works on a Mac too, which has no ContextMenu key;
  Safari there can report that key under another name, `\u0010`, and the page
  knows it by its place on the keyboard too). The first item takes the focus;
  the arrows (they wrap), Home and End move, Enter or Space chooses, Escape or
  Tab closes the menu and gives the focus back. So New folder, Open file here
  and a folder's Download as zip need no mouse. Enter or Space on the zip button
  of My files opens its menu the same way. After an item the focus goes back to
  the row or tab, or, when that is gone or hidden (Close, Close all, Collapse
  all), to the active tab, the welcome page or the nearest folder shown; it went
  to the page. A row scrolled out of sight comes into it first, and the menu
  stays inside the window; it opened above it. In a Rename box the two keys are
  the box's: they committed the rename and opened a menu for the old name.
  Escape on a menu whose row was drawn again meanwhile (another tab saved) gives
  the focus back to that row; it went to the page. A menu opened by the mouse
  leaves the focus where it was. Delete on a folder's last file, or on a file
  whose only neighbour is a folder, gives the focus to the folder it was in;
  it went to My files at the top. A row another tab renames, moves or deletes
  keeps the focus under its new name, or gives it to the nearest row still
  there; it went to the page.
- Renaming a folder, or changing the folders in front of a name in the Rename
  box, moves everything in it. The files keep their objects: an open tab keeps
  its edits, its dot, its cursor and undo, a `.md` kept beside the code and
  the tab that was assembled follow the new name. Rename selects the name
  without its folders and extension, a folder's name whole (`lab.3`). A file
  an older build named without a dot (`Lab.3/Odev1`) keeps that name on its
  row and tab, and is assembly as before: it is checked while typing, and a
  download or a zip names it `Odev1.asm` (it said `odev1.asm`), so Open and
  Load files from a zip take it back. So is a file without a dot at the top
  (an opened `Makefile`, now `Makefile.asm`). A file renamed into a folder
  shows there: the folder opens and the row keeps the focus.
- A move that would give two files one name is refused as a whole, and the
  status bar names both: two names that differ only in case or in how their
  accents are written, or names an older build wrote with an empty part
  (`/lab3/x.asm` beside `lab3/x.asm`), which show in one folder. Before, one of
  the two files was lost. A move that would put a folder inside it more than 8
  deep is refused too; before, that empty folder was dropped.
- Drag and drop, once My files has a folder: a file or a folder onto a folder,
  onto a file (into its folder) or onto My files (to the top). A drag stays in
  its group (My files, In this browser, `generated`), a folder does not go
  into itself, a drag does not start while a name box is open, and a closed
  folder held under a drag opens after 600 ms. The dragged row is dimmed and
  the folder that would take it gets a dashed outline. The drag carries a type
  of its own: files dragged in from the computer are left to the browser, as
  before.
- Deleting a folder with files opens a dialog that says how many files and
  folders go with it, offers them as `<folder>.zip` first and stays open after
  the download; Escape cancels. An empty folder only asks. The dialog's download
  button wraps a long folder name, at any width. After a folder is deleted from
  the keyboard, the focus is on its parent folder's row. A folder stays, empty,
  after its last file is moved out or deleted, until it is deleted. So does the
  folder around a deleted folder when an older build made it and the folder list
  does not have it (`lab3` of `lab3/sub/x.asm`): it went too, and the focus to
  the page. A folder kept so is kept in the spelling its twin with files has:
  deleting an older build's `lab1//c.asm` next to `Lab1/a.asm` kept `lab1`, and
  the next load renamed `Lab1` to `lab1`.
- The folders without a file are kept in IndexedDB, in a `dirs` record of the
  `state` store (`{v: 1, paths: [...]}`), written by read, merge and write in
  one transaction, so two tabs that make folders at once keep both. Other tabs
  hear `{workbench86: 'dirs', moved}` and read it again; `moved` names the
  folders renamed or moved, whose files there wait up to 5 s for their own
  moves. A change that leaves the record as it was writes nothing and tells no
  one. A record of a file says which stored version it replaces (`prev`), so a
  tab that moved the file can put a change made elsewhere on the new name. A
  folder made in the first moment after the page opens, before the record was
  read, is merged into it. No new localStorage key.
- Two workbench86 tabs: a file or folder moved in one tab moves in the other
  too, where a file of it is open, in My files, in `generated` and in a bound
  folder (there the file takes its new path on the disk); its tab follows with
  its edits, cursor and undo, and a note says so, one line for each file however
  often it moved, in either tab. Before, the other tab wrote the old name back
  with its next change, and the folder came back; in a bound folder the note
  said the file was deleted, and a save put the old name back on the disk. A
  folder renamed only in case (`Lab3` to `lab3`) stays renamed in both tabs; the
  second tab undid it. A change made in the other tab before it heard of the
  move goes to the new name, also when it is saved in the same moment as the
  move, as long as the file has not changed under its new name; else both texts
  are kept, with a note, as for any file. A third tab that has the file open
  then shows that change and goes on from it; it kept its own text, and its next
  save wrote over the change, without a word. A Rename box open on a file or
  folder another tab moves or deletes closes, and the status bar says why; it
  renamed nothing, or made an empty folder, and said it had renamed. The focus
  then goes to the file or folder under its new name, or else to the nearest
  folder that is there; it went to My files, and the keys typed next went to the
  tree. A file deleted in one tab while open in another stays open there, with a
  note that a change brings it back; when one does, the first tab says why the
  file is back. A second delete is told again. When the tab of such a file is
  closed with no change made, the file and its note go there too; they stayed
  until the page was loaded again, and the note said the file was open. A note
  that says a file stays open goes when the file is written again. A new file
  under the old name of a file renamed in another tab is no news; it was told as
  a file that came back. When the renamed file was deleted since, the note says
  the old name is back; it said both were kept. Two tabs that make `race.asm`
  and `RACE.asm` at the same moment end with the same two files in both, the
  second one written with `-2` (`RACE-2.asm`), and the tab whose file moved
  aside says so. A file moved aside so, or because both tabs changed it, keeps
  its Markdown view and the red numbers of its last Assemble, as a renamed
  file does; they stayed with the old name. A folder renamed in the other tab
  stays open there, with its open folders; it came back closed. The note of
  files moved at once says where each went; a file of it that moves again
  leaves it, and a moved file's note goes when its tab is closed. A saved file
  renamed on a slow start, as a file made before the files came back took its
  name, is told of.
- Folders whose names differ only in case or in how their accents are written
  (`Café` from a Mac), made by two tabs at once or kept from an older build
  (`Lab1/b.asm` and `lab1/odev.asm`), become one folder, with a note. It is
  spelled as the folder list kept in the browser has it first, so every tab
  picks the same and a rename stands; otherwise as most of its files have it,
  then in NFC, then the spelling that sorts first. A file whose name is taken
  there gets `-2`, and the note names it (`lab1/odev.asm is Lab1/odev-2.asm`);
  with one tab open the note said another tab had made the file. A name whose
  accents are written apart is said to be so (`Ödev (with its accents written
  apart) is Ödev now`); the two looked the same. A folder that keeps a file with
  an older name such as `a//b.asm` stays as it is, and nothing is said: the note
  came on every load, and two tabs folded each other's folders without end.
  Nothing is said either when only the folder list's spelling changes; that
  threw an error, and on a slow start left the "not loaded yet" line up, and a
  bound folder did not come back.
- The notes above the editor show at most five lines; more scroll, the newest
  in view, and the oldest go after 20. A note told again moves to the end.
- Older builds (the 2026-11-14 release and before) keep working on the same
  storage: they show a file of a folder under its whole path, flat, and can
  open, change, rename and delete it; they do not read the `dirs` record and
  leave it as it is; their zip writes `lab3_odev1.asm`. Checked by opening the
  same profile in this build, the dated copy of the 2026-11-14 release and this
  build again, with both open at once, and with 200 random steps over the two.
  A tab of an older build that has a file open whose folder this build joined
  to its twin (`lab1/odev.asm` into `Lab1`) writes the old name again with its
  next change; that change is kept under the old name, next to the moved file,
  with one note. Before, each save added a copy (`Lab1/odev-2.asm`, `-3`, `-4`
  ...). See `docs/KNOWN_ISSUES.md`.
- Download all as zip keeps the folders: `My files/lab3/odev1.asm`, each part
  made safe as Load files from a zip gives it back (an older build's `aux.asm`
  is `aux_.asm`, `x.` is `x.asm`, `.hidden` is `hidden.asm`), and an empty
  folder as a folder entry (DOS attribute 0x10). The download of one file gets
  the same name. A file and a folder with one name in any case, or two files
  that differ only in case (`ı` and `i` too), get `-2`; every name that stays as
  it is is kept first, by the first file that has it in any case, so an older
  dotless `Lab.3/Odev1` next to `Lab.3/Odev1.asm` is `Lab.3/Odev1-2.asm`, and
  each comes back with its own text; `a-2.asm` next to the twins `a.asm` and
  `A.asm` keeps its name (`A.asm` is `A-3.asm`; it was `a-2-2.asm`). A folder's
  own Download as zip saves that folder alone and says so in the zip's comment,
  so Load files from a zip puts it back as that folder, whatever its name
  (`My files` too).
- Load files from a zip puts files back in their folders: a leading `My files/`
  or `In this browser/` is dropped, so a backup comes back where it was; the
  translated files of its `generated/` go to the top of My files under their
  names, as before; its `edited examples/` becomes a folder of My files; a
  folder My files has takes the files in any case, a name a file has in any case
  gets `-2`, and a file with the same text there, under the `-2` it would get,
  or under the name Download all as zip gives a file there, is not added again,
  so a zip loaded twice adds nothing, and nor does a backup loaded back where it
  was made (an older dotless `Lab.3/Odev1` is `Lab.3/Odev1-2.asm` in it, and was
  added again); a zip with nothing new for My files is no error then, also when
  the note names what it left out; folder entries make empty folders (not in a
  bound folder). A path from the root, with a drive letter or with `..` is not
  loaded, and the note names it; a hidden folder (`.git/`, `__MACOSX/`) is
  passed over. A name Windows refuses, of the file or of a folder it is in, gets
  `_` for what it refuses and keeps its folders (`aux.asm` becomes `aux_.asm`,
  `x<y>.asm` becomes `x_y_.asm`, `lab3/aux/x.asm` goes into `lab3/aux_`); a file
  more than 8 folders deep goes to the top under its name; the note above the
  editor names the new paths, the first three and how many more, and the status
  bar names the first three new names in the same way. A folder entry My files
  cannot take, and the empty folders past the 1,000 My files keeps, are named in
  the note, and the status bar counts only the folders made. A zip of 300 files
  and 1,000 folders loads in about 0.45 s, where it took 0.9 s: what My files
  has is looked up in sets made once; most of the rest is drawing the tree. The
  300-file limit is unchanged.
- My files in a folder on this computer reads its folders, outer ones first:
  at most 4 deep, 200 folders and 3,000 entries looked at, besides the 300
  files, so binding a home folder by mistake does not lock the page; folders
  whose name starts with a dot are passed over, and a note says when a limit
  was reached. A folder whose name the New box would refuse (`aux`, `v1.`) is
  left out with its files, and the note names it. A file in a folder that was
  not read is not taken as deleted. `Ctrl+S` writes a file into its folder
  and makes the folder if need be. New folder makes the folder there at once.
  Rename and a drag move a file between its folders with `move()`, or by
  copying and removing. A rename onto a file that is there is refused, and the
  status bar names that file, says when My files does not list it (too large,
  not a type the editor opens, new since the folder was read) and when the two
  names differ only in how their accents are written. Renaming, moving and
  deleting a folder there is left to Explorer or Finder, as deleting a file is.
  An older build reads only the top level: it drops the files of the folders
  from its list and its copies in the browser without touching the disk, and
  keeps a file with changes not saved there.

### Editor and How to use
- Check while typing (`app/editor/analysis.js`). A moment after typing stops in
  an `.asm` tab, the text is assembled with `assembleSource`, which loads
  nothing. A line that would not assemble gets a red number and a wavy line
  under its code, and the pointer on either shows the message; the line being
  typed waits until the cursor leaves it (a change that does not reach it, such
  as another tab's, leaves its marks, and lines it adds above move the line
  being typed, which still waits), and a line added or deleted above a mark
  moves it at once. A button at the right of the tabs shows ✓ or the number of
  errors, and opens the Problems tab (below). `F8` and `Shift+F8` (in the
  command palette too) go to the next and the previous marked line and show its
  message, which a screen reader reads out, also when the editor scrolls to the
  line. Assemble shows every error as before, and its banner stays until the
  next edit of that file, with the check off too, or until another file, or
  none, comes to the front: its line numbers are those of the text it assembled
  (before, one file's banner stayed over another's code). An Assemble refused in
  a `.md` tab or with no file open, and an Upload refused (A01, A02), go the
  same way, at the first edit of their file or when another file comes to the
  front; a message that took the banner since, such as a folder's error, stays.
  With two or more errors the status bar shows how many and the first, "3
  errors. Line 6: Unknown name SZTABLEX", and its tooltip that line too (before,
  the whole list was there, and a screen reader took it for the status bar's
  name or description), and that line goes with the banner, its × too; an Upload
  refused for errors (A02) puts its own line before it. The banner shows one
  error a line (before, they ran together). A long list scrolls inside it, about
  five errors high, so the editor, Problems and the status bar stay in the
  window (before, 50 errors or so pushed them out of it at 1366×768). A new list
  starts at its first error, and its last line is cut, so the banner shows there
  is more. In a window 600 px high or less (a laptop at 150 to 200 % zoom) the
  banner is at most one and a half lines high, and in three columns the panel
  under the editor lower, so with both open the editor keeps four lines and the
  status bar stays in the window (before, a 1366×768 laptop at 200 % in a
  browser window left the editor none and the status bar below the window). In
  one column (640 px wide or less), an Assemble with errors scrolls the banner,
  the editor and the status bar into the window, the status bar where the panel
  under the editor is closed (before, the banner pushed the status bar out of
  it). The banner is not a live region and its list is not a `Tab` stop: a
  screen reader is told the status bar's line once, politely, in one live
  region, which is emptied when the banner goes (before, an alert read the whole
  list); `Tab` goes to the banner's ×, Dismiss the errors, which gives the
  editor the focus back (before, the focus was lost and typing went nowhere);
  and Problems lists the errors one row each. A click on the list still focuses
  it, to select and copy it; it is a region named Errors (before, a screen
  reader read all of it as its name). The wait is 400 ms, longer for a file that
  takes long to check, up to 2 s. A file longer than 256 K characters is not
  checked while it is that long, and a check over half a second stops it for
  that tab (the button shows … for both). Settings, View: Check while typing, on
  at first; only "off" is stored. In the browser, on 500 broken sources, the
  marked lines and messages were the ones Assemble gave each time. A check of
  the longest example (297 lines) takes 9 ms with the CPU slowed six times.
- The panel under the editor has two tabs, Terminal and Problems
  (`app/panels/bottom.js`, `app/editor/problems.js`). Problems lists the errors
  the button at the right of the tabs counts, one row each, "Line n: message",
  in the order of the lines; its tab shows the same count, "Problems (3)". The
  button opens it. A click on a row, or `Enter`, puts the cursor at the start of
  that line and shows the message, as `F8` does; `Escape` anywhere in the panel
  but the terminal's input line goes back to the editor and leaves the panel
  open (with no file open, to the welcome screen; with a Markdown file shown as
  a page, to the button above it). It also closes the find bar, as `Escape` does
  elsewhere; in the input line the focus stays there. The list changes with the
  button: while typing, and when another tab comes to the front. It is built
  only while it can be seen. With no error it says No problems. A tab that is
  not an `.asm` file has no count, and the list says that errors are found in
  `.asm` files. Where the check does not run (off, a file too long for it, or an
  `.inc` or `.txt` file, which Assemble takes as assembly too) Assemble fills
  the list: the errors of the last Assemble of that file, the lines the red
  numbers show, until the next Assemble, under a line that says so. The pointer
  on a red number and `F8` show their messages there too (before, after the
  first edit they showed none). Lines added or removed above an error move its
  row and its red number (before, the red numbers stayed where they were until
  the next Assemble, and another tab showed them too); an error on a line
  changed since leaves both until the next Assemble, and the line above the rows
  says the changed lines wait for it; when every error has left that way, the
  tab has no count and the list says to Assemble again, not that none was found.
  One step that changes two places (an Undo of quick edits, Replace All) keeps
  the errors on the lines between them, which stay as they were (`liveSame`, a
  shortest edit between the two texts, up to 200 lines added or removed, a
  changed line counting as two); the check while typing moves its marks the same
  way until it runs again. An Undo back to the text of the last Assemble brings
  back all its errors. A rename or a move of the file keeps its rows, red
  numbers and Tab stop, and so does the copy an example becomes at its first
  edit (its Markdown view too), and a file kept under a new name because another
  workbench86 tab made or changed a file of that name. A file deleted (here, in
  another tab or from the folder) takes them with it: a new file of that name
  starts with none, also when the deleted one was still open here, and the
  banner of its Assemble goes too. A `.md` file kept beside the code leaves its
  pane when it is deleted. When rows come or go above it, the Tab stop and the
  focus stay on their error, also when an error above it has the same message.
  They come back to it when its row was gone for a moment (its own line typed
  on, a change too large to follow), in its own file only. A row whose text
  changes under the focus is read out. After a reload the panel opens on
  Terminal: the choice is not stored. Connecting a board, every coded message
  except U05 and A02, and Upload and Run bring the terminal to the front. A02,
  an upload refused for assembler errors, brings Problems to the front instead,
  and the focus stays where it was. Disconnect leaves Problems open. Behind
  Problems the terminal still receives everything, and its tab gets a dot when
  new text comes; the dot sits in the tab's padding, so nothing moves. The
  terminal button in the status bar is lit only while the terminal shows, and
  with Problems in front it brings the terminal forward; × at the right of the
  panel hides the panel, either tab. The arrow keys move along the tabs and
  along the rows, and a screen reader reads a row as one line; the shortcut list
  says so. In a column 370 px wide or less the terminal's G, T and Copy go to a
  second row of the panel's header, × after Copy, so Tab goes along the rows as
  the eye does. The panel grows by that row (234 px instead of 200), so the
  terminal's text keeps the height it had; Problems takes the same height, with
  × on the first row. At 640 px or less the editor's part grows when the banner
  and the panel need room, so at least six lines of code and a horizontal
  scrollbar show (before, 300 px wide, the editor was 8 px high under them). The
  command palette has Show Problems. The message that `F8` or a row shows now
  goes away when the text or the tab changes, with the check off too. An
  Assemble refused in a `.md` tab leaves the red numbers of the file before. A
  press on a row keeps the focus where it is and the list waits for the click,
  so a click right after typing a line with an error is not lost; if another tab
  changes the text before the release, the click goes to the error's line as it
  is then, and nowhere when that line changed; the tab's count does not wait,
  and a press that never gets its release (a context menu, a drag) waits only
  until the next key. A right or a middle press keeps the focus where it is too
  (before, while a line with an error was typed, it left the focus and the Tab
  stop on another row).
- With no file open, the editor behind the welcome screen takes no focus
  (`inert`): `Tab` goes to the welcome buttons. Before, `Tab` from the Explorer
  went into it, and typed text went there unseen. Assemble says to open a file
  and keeps the program loaded (before, `Ctrl+Enter` there assembled the empty
  editor behind the screen, and the program was gone). Upload and Run there
  stops with A01, "no file is open", and keeps the program loaded too (before:
  A03, after the same empty Assemble). Reset there resets nothing and says so
  (before, it stopped a Run and cleared the timer and the keys, and the program
  went on where it was). The message goes when a file comes to the front
  (before, it stayed over the file opened next).
- Ln and Col in the status bar follow a file opened from the Explorer or a
  tab; they kept the cursor of the file before until the next click in the
  editor.
- Go to definition (`app/editor/goto.js`, `app/editor/symbols.js`). Cmd+click
  on a Mac, Ctrl+click elsewhere, on a name in assembly code goes to the line
  that defines it. For a name defined twice it is the definition a jump
  there uses: the nearest one above, or else the last. On the definition
  itself, or on a name defined nowhere, a short message says so. While the key
  is held, the pointer over a name says where a click goes (in a file too long
  or too slow for the check while typing, only after a click there, until the
  next edit). On
  `INCLUDE PATCALLS.INC`, or on a `PATCALLS.INC` name the program does not
  define, the click opens PATCALLS.INC (built-in) (`app/files/virtual.js`,
  `app/editor/patcalls-inc.js`): a read-only tab of workbench86's own
  definitions, written from its own table each time it opens, with a line on
  each name. It is not kept in the browser, zipped, downloaded, assembled or
  uploaded, and a reload closes it. The command palette has Go to Definition
  and Open PATCALLS.INC (built-in). On the example programs, and copies of them
  with a label defined a second time, the line chosen for each of 1,215 jumps
  (383 of them to a name defined twice) is the one the assembler jumps to.
  Ctrl+click was tried in a Mac browser acting as Windows, not yet on a Windows
  PC.
- `Enter` keeps the indentation of the line above; after a label at the start of
  an `.asm` line the new line starts at the code column. `Shift+Enter` starts
  at the left edge.
- New gives only an `.asm` file the `ORG 0100H` / `INCLUDE PATCALLS.INC`
  skeleton; a file with another extension (`.md`, `.c`, `.txt`) starts empty.
  Before, every new file got the skeleton. An empty editor's grey hint names
  the file's language (`// C: press Translate to ASM`,
  Markdown, text); before, it said "8086 Assembly" for every file.
- The How to use page opens in English. `?lang=tr` still opens it in Turkish,
  and the TR | EN switch and the How to use language in Settings choose Turkish
  for good; the browser's language no longer does.
- `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ` and `LOOPNZ` are
  coloured as instructions, have a tooltip as their neighbours do, and are
  offered by the completion. The assembler and the simulator took all eight
  before; the editor drew them as plain names, and Cmd+click on `ADC` said it
  was not defined in the file. The completion offers them after the others
  that start the same way, so `AD` still completes to `ADD`, `PUS` to `PUSH`
  and `LOOPN` to `LOOPNE`, as before.
- When more than one word fits, `Alt+Down` and `Alt+Up` (`Option` on a Mac)
  show the next and the previous one, so every word the completion knows can be
  reached: `AD` then `Alt+Down` gives `ADC`. The completion shows one word for
  a prefix, and none for a whole word such as `PUSH` or `JNA`; without the two
  keys `PUSHA`, `LOOPZ` and the `JN` forms above could not be reached. With
  only one word that fits, the two keys leave it shown. At the start of a
  statement only the directives that can start one are offered (`ORG`, `DB`,
  `DW`, `END`, `INCLUDE`); in the 2026-11-14 release `O` offered `OFFSET`. The
  "?" sheet and the guide list the two keys, and the "?" sheet gains `Ctrl+Y`,
  `Ctrl+Shift+Z`, `Enter` and `Shift+Enter` in the find box, and `←` `→` on the
  Explorer's folders. The sheet now words its rows as the guide does: `Option`
  on a Mac, Translate to ASM on `Ctrl+Enter`, and the Explorer for `Alt+1`.
- In the operands the completion offers registers first, then labels and `EQU`
  names, then the `PATCALLS.INC` names; in the 2026-11-14 release `MOV A`
  offered the constant `ADECTO` first, before `AH`, `AL` and `AX`. Where a port
  goes, after `OUT` and after `IN AL,`, the board's ports come first, then
  `DX`: `OUT U` offers `UCRREG1` before `USER`, and `OUT D` offers `DX`.
- On a line indented with a tab, the tooltip under the pointer named the word
  7 characters on: the column on screen was taken for the character. The
  pointer's column now goes through the editor's tab stops, read from its CSS
  `tab-size` (`charAtColumn` in `app/editor/symbols.js`), and the tooltip that
  `F8` and the line numbers show is placed after the tab too. Cmd+click and an
  error's message already converted the column, with a stop of 8 written in;
  they use the same reading now.
- The How to use page's Assemble card says what `Cmd+click` (Mac) or
  `Ctrl+click` does, in both languages.
- The ISA guide (`F1`) said four things the page does not do: a Port Monitor
  (the cards are LEDs, I/O Log with its timeline, PAT Display and the Ports
  tab of Settings), memory-mapped I/O (it is `IN` and `OUT`, the 8256 at 80H
  to 9EH and the interrupt controller at 40H and 42H), ES starting at 0000H
  (Assemble sets CS, DS, SS and ES to 0080H; the ES tooltip said the same) and
  `RDCHAR` reading a character (it is not implemented: the step reports
  `unhandled` and execution goes on). It also no longer says that PB3 of Port
  1 is an input (PA19 drives it as an output), that the timer fires on
  overflow (it counts down to 0), that the transpiler takes any loop and basic
  arithmetic (endless loops, adding or subtracting 1 and shifts; `.cpp` was
  missing from its list) or that the user segment leaves out ES; and it says
  that each file keeps its own breakpoints.
- The whole guide was then read row by row against the engine, and each row that
  told a student something the page does not do was reworded; the engine's
  changes are under Simulator. `HLT` waits only for the timer, and only when it
  reaches 0 within 100 counts with its vector set; otherwise the program stops
  (it said any interrupt wakes it). `IN` and `OUT` move one byte, through AL, to
  the port DL names, and `IN AX` sets AH to 00H; `OUT UIRQEN,01H` and `JMP $`,
  which the assembler refuses, became `MOV AL,01H` / `OUT UIRQEN,AL` and `HERE:
  JMP HERE`. The potentiometer reads 80H, the optical sensor is never blocked
  and the ultrasonic receiver reads 1, as the simulator has no control for them.
  The clock select (`UCRREG1`) and the mask at 42H are kept and change nothing;
  a read of `UIRQADR` gives 00H and clears every request, and so does `20H` to
  40H. `TF` never traps. The `REP` rows name `MOVSB`, `MOVSW` and the other
  forms that assemble, and the jump table names `JNAE` and `JNB`. The timer's
  interrupt is named by its vector, INT 25H (25H × 4 = 94H), not IRQ2. `TEST`,
  `XCHG`, `INCLUDE`, `WT1MS` and `WTNMS` (they wait during Run only), `TONE` and
  `WRITE` say what the simulator does with them; the run buttons are named as
  the page draws them (`←` Back, `→` Fwd); the segment table says its values are
  those after Assemble and Import (a fresh page shows 0000H in CS, ES and SP),
  and that Reset assembles the editor's text again and changes no register when
  it has an error; and the Arithmetic table's column is Action and flags, as its
  `ADC` row describes the action. `TEST` with memory is a word without `PTR`;
  `PUSHA` and `POPA` each have their order; `TONE` stops with BX = 0 too;
  `INCLUDE` with any other name is an error; `UCRREG1` is kept and not used, and
  `UTIMER1` counts while `UIRQEN` bit 0 is set, in the guide and in PATCALLS.INC
  (built-in) alike. A sentence says what Translate to ASM leaves out as `;`
  comments and counts. The note for maintainers in the shortcut tab is gone, and
  its lists are indented from the panel's edge.
- `JNA`, `JNAE`, `JNB`, `JNBE`, `JNG`, `JNGE`, `JNL` and `JNLE`, which the
  assembler takes as `JBE`, `JB`, `JAE`, `JA`, `JLE`, `JL`, `JGE` and `JG`, are
  coloured as instructions and have a tooltip that names the twin and the
  flags it tests; they were drawn as label names. The completion offers them
  after the others, so `JN` still completes to `JNC`.
- `MOVS`, `STOS`, `LODS`, `CMPS`, `SCAS` and the operator `SEG` were coloured as
  an instruction and a directive and offered by the completion (`STO` gave
  `STOS`, `SE` gave `SEG`), though the assembler refuses all six. They are plain
  text now, `STO` completes to `STOSB`, and the tooltip says what to write
  instead: `MOVSB` or `MOVSW`, and so on, and for `SEG` the program's segment,
  0080H. That holds exactly where the assembler refuses them: a label named
  `MOVS`, a name defined at the start of a line as `MOVS EQU 6`, `SCAS DB 3`,
  `STOS DW 0` or `MOVS ORG 0100H`, and `JMP SEG` to a label `SEG`, which it
  takes, are coloured and found as names; `SEG` in an operand such as `MOV
  AX,SEG` is plain. With Check while typing on, the error comes first in the
  same tooltip. Plain, not red: the check while typing already marks the line,
  and with the check off the tooltip says it in words, where a colour of its own
  would be one more colour to learn for six words.
- The tooltip of `NOP` said 1 cycle. Cycle counts 80286 clocks, and `NOP` takes
  3 (`timing.js`); the tooltip says so. No other tooltip or row of the guide
  gives a number of cycles.
- `Tab`, `Shift+Tab` and `Backspace` in the blanks at the start of a line, and
  the find bar's mark on a match, counted a tab as 8 columns written into the
  code (`TAB_STOP` and `visCol` in `app/main/editor.js`, `visualCol` in
  `app/ui/search-replace.js`). They read the editor's CSS `tab-size` now, as
  the pointer does. The page sets 8, so nothing moves; under a style that sets
  4, `Tab` now stops every 4 columns, and the find mark sits on the match
  instead of 31 pixels to its right. A `tab-size` given as a length, such as
  `16px`, counts as 8; only a number of columns is read.
- The ISA guide's table of keyboard shortcuts is README's, 25 rows; it had 6,
  without `Ctrl+S`, `F8`, Cmd+click or `Ctrl+Shift+P`. Its timer rows called
  `UTIMER1` a reload value: it is a start value, which counts down to 0 while
  `UIRQEN` bit 0 is set, raises INT 25H once and stays at 0. A note says how the
  simulator counts (1 every 50 instructions while `UIRQEN` bit 0 is set) and, in
  one sentence, how the real 8256 does (Intel 8256AH datasheet, order no.
  230759-002, pages 3-151 and 3-158). The DC motor row said 00 to FF gave 0 to
  3000 RPM; the simulator has no RPM, and the row now says what it models, the
  encoder bit `DSC` changing every 2 reads at FFH and every 46 at 0BH. The ADC
  sequence gains the steps with RD that PA19 takes (with RD high, Port 2 reads
  0), in PA19's order; RD goes low with 02H, which leaves the piezo off. It said
  "PA01 to PA29" for 28 assignments; it says there is no PA18.
- The How to use page's note on the explorer said `demos` holds 9 files; it
  holds 10. Its other numbers that come from the page were checked against it:
  the other folders, the 9 instructions of `hw-led-all-on.asm`, the 142 bytes
  in 2 blocks that PA29 sends, the waits of an upload (2, 3 and 8 seconds,
  200 ms between blocks) and the speed menu.
- The app's page (index.html) has one main landmark, the editor, beside the
  files (navigation) and the debug panel (complementary). In the 2026-11-14
  release the page around all three was a main landmark too, so a screen reader
  listed two, one inside the other.

### Look and layout
- A note above the editor says that this is a new version and links to the
  previous one at its dated copy, which opens the same files. Closed with its
  ×, it stays closed in that browser until the next version.
- One type system for the app and the How to use page: Atkinson Hyperlegible
  Next for text and JetBrains Mono for code, the fonts the How to use page
  already had, from one `fonts/` folder of 108 KB (the two held 404 KB). IBM Plex
  Mono and Source Sans 3 are gone: their licences reserve the names "Plex" and
  "Source", which a subset like the ones Google Fonts serves may not carry. The
  sizes are six steps, each for named uses (`styles/variables.css`); the
  weights are 400, 500 and 600, and 700 only for part of the app's name, bold
  text and Markdown headings; code shows the characters typed (JetBrains Mono's
  `===` and `->` ligatures are off, the new and rename boxes of Explorer
  included). Beside Cycle, Instr, Time and Stopwatch the words are now in the
  text font and the numbers in the code font. On a phone the six buttons from
  Assemble to Reset have a little less padding, so on one 375 pixels wide or
  more they stay on one row (the speed list keeps its own row below them, as
  before), and Explorer's New, Open and Download have less side padding at
  every width, so Download does not wrap.
  Screenshots at 1400, 1024, 768 and 390 pixels show the same layout, and the
  How to use page is the same pixel for pixel.
- The header keeps Upload and Run, Device and Settings. How to use, the ISA
  Guide and the theme (Dark/Light) moved into the ⋮ menu, which is now there at
  every width, and Ports and Export / Import into Settings. READY and the board's dot moved to
  the left of the status bar. A button left of the title hides the files and
  gives their room to the editor; `Alt+1`, the button or the palette brings them
  back, and the choice is remembered. A closed Control or Memory card shows the
  set flags or the address in its header, as Stack already showed SS:SP.
- Scrolling a long file keeps the line of the next instruction, the colours,
  the line numbers and the bytes column with the text. Before, the line of the
  next instruction stayed where it was, and with scrollbars that take room (a
  mouse on macOS, Windows) the colours ended up about half a line away from the
  selection at the end of the file. `Enter` also scrolls to keep the new line in view.
- Between 641 and 1024 px the three columns stay side by side; before, the
  debug panel was squeezed into a strip under the file list (225 px at the
  default sizes). At 640 px
  or less the page is one column that scrolls; before, the editor got no height
  at all and the header ran into the panel under it.
- The dark theme is a neutral grey instead of blue-black, and the colours are
  the page's own: copper, steel blue, phosphor green, LED amber, red, lavender
  and teal, each kept for the same kinds of things; the syntax colours come from
  the same set, with sand for numbers and rose for labels, and a breakpoint is
  lavender, apart from the red of an error line. Text reaches 4.5:1 on the
  surfaces it is drawn on in both themes (the completion suggestion, the dots
  for unprintable bytes and the labels of disabled buttons stay faint on
  purpose), and the hover colours no longer need color-mix(). Corners
  are rounder and the cards a little more spaced; in a narrow debug panel they
  tighten again, and a register row that still does not fit scrolls sideways.
- Run is outlined in green and filled while the program runs (Pause), so
  Assemble is the one filled button. Dialog titles use the page's own font, and
  Crimson Pro is no longer loaded. Flags and card headers are set apart by their
  background instead of a line.
- On screens wider than 768 px, Zero and the clock list are one height, and so
  are the Memory address box and the buttons next to it. At 768 px or less,
  where the buttons are 44 px tall for touch, the Memory box and the find boxes
  are 44 px too. Measured at 1440, 1280 and 390 px, no card or button outside
  those rows moved.
- Export has Download, then Copy, as Ports has Read Current, then Write: the main
  action is on the right. The find bar closes with ×, as the tabs do.
- `Enter` or Space on a button or a link, and Space on a list, no longer reach
  the board's key queue as 0DH or 20H; before, a program started with `Enter` on
  Run got a CR as its first key. A mouse click on Run leaves the focus on the
  page, so the keys typed next go to the program instead of pausing it. The
  status bar's workbench86 says what it opens, the ISA Guide (F1), and shows
  whenever the message fits beside it. Enter and Space on a row of the file tree
  no longer reach the key queue either. One rule now says what reaches it, for
  every key typed on the page and in the clock list next to Time: a printable
  ASCII character (20H to 7EH) as its code, and Enter as 0DH; nothing else. So
  no control character (Safari on a Mac can name Shift+F10 `\u0010`, and the
  program got 10H, in the clock list too), no DEL, no letter outside ASCII (the
  program got its low byte: 31H, the digit 1, for `ı`, and 1FH for `ğ`), nothing
  typed with Ctrl or Cmd held (Ctrl+Enter is Assemble, and left a 0DH for the
  next run), and nothing while a menu or a dialog is open or the focus is in a
  text box: the key is theirs (a letter typed in the file tree's menu went to
  the program too). AltGr, which Windows reports as Ctrl with Alt, still types
  its character (`@` on a Turkish keyboard). Alt+Enter gives nothing, and a key
  typed in the speed list is the list's alone; it was queued too. `?` opens the
  list of keyboard shortcuts while no program runs; while one runs, it goes to
  the program as 3FH, which could not read it. `tests/engine.test.js` checks
  each part. A tooltip near the edge of the window or the debug panel opens
  toward the inside. A disabled button is dimmed by its colour instead of its
  opacity, so its tooltip stays readable. The palette's `Escape` closes the
  palette alone, and the focus goes back into the dialog it was opened over. A
  new, empty `.md` file opens as text, ready to write in.
- The find bar has two rows, find above and replace below, with the page's own
  buttons; before, × and Replace All sat past the editor's edge and could not be
  clicked. Typing in it keeps the focus there and marks the match in the editor;
  before, the focus jumped into the editor at the first match and the next keys
  replaced code. The mark keeps its match when lines above it are typed, pasted
  or deleted. Cmd+F opens it on a Mac too, and Replace All puts the replace
  text in as typed (`$&` or `$1` in it used to be read as a pattern). The wheel over the line numbers scrolls the editor, and a swipe
  there moves nothing; before, both scrolled the numbers alone, away from the
  text.
- The right-click menus use one style (Close others, Copy path, Collapse all,
  and … after an item that opens a picker), the error banner's × is a button,
  a long status bar message ends in …, and the Keyboard Shortcuts dialog has
  room around its table and lists Enter and Shift+Enter.
- The label rule of `Enter` works in assembly files only, not in a `.txt`.
- Tab stops every 8 columns: Tab moves to the next stop, indents the selected
  lines by 8 (a selection inside one line indents that line), and Shift+Tab takes the line or the lines back to the previous
  stop. Backspace in the blanks at the start of a line goes back to the
  previous stop. Each is one step of Ctrl+Z. Before, Tab always added 8 spaces,
  in place of a selection too, Shift+Tab did the same, and Backspace took the
  spaces away one by one. A tab character counts to its stop, as the editor
  draws it. The completion no longer stretches a whole word to a longer one:
  an instruction the assembler takes (`MOV`, `LOOP`, `REP`), or in the
  operands a register, label or `PATCALLS.INC` name. So `MOV` and Tab go to
  the next stop; before, they gave `MOVS`, and `READ` gave `READLN`. `MOVS`
  still completes to `MOVSB`.
- Step, Back, Fwd and Run scroll the tab that was assembled to the next
  instruction when its line is out of view, and Assemble and Reset keep the view
  where it is. A scroll of your own while paused is left alone. During a Run,
  the wheel, a key typed in the editor or the find bar holds the view where you
  put it, through a Pause, a breakpoint, a change of speed or a visit to another
  tab, until you press Run, Step, Back or Fwd (or a new Assemble succeeds, as
  with Reset or opening an example). Run, Step,
  Back and Fwd bring the line back into view even in a one-line loop. During a
  Run at 100 Hz and above the view moves at most five times a second, so a
  program that jumps between the top and the bottom of a long file no longer
  makes the editor flash, and a wheel notch during a Run is never lost. The next instruction's
  bar and bold line number show only in that tab (before, they were drawn on
  the same line number of any tab), and after a failed Assemble the old
  program's line is hidden until it moves again. Before, the highlighted line
  could be far below the visible lines.
- Back and Fwd are enabled after a Pause when there is a step to undo or redo;
  before, they stayed off until the next Step. A Run is one step of the
  history: Back after a Run returns to where the Run started (before, to the
  state before the last Step), and a Run drops the steps Fwd could redo (Fwd
  after a Run went back to a state from before it). This also fixes the memory
  after Back, Run, Pause and Back: the Run's writes stayed in memory. A Run
  that executes nothing records nothing. Back, Fwd, Step, Import and a successful
  Assemble also end a `WT1MS`, `WTNMS` or `TONE` wait left by a Pause, as a
  Reset does when its Assemble succeeds; before, the next Run sat idle for the
  rest of it.
- Assemble in a program tab and Import stop a Run, as Reset does, and a new
  program silences the piezo (an empty Import, or Assemble on a Markdown tab,
  changes nothing). Before, the Run went on with the new program, after the old
  one's wait, with READY in the status bar and Pause on the button. Import also
  starts as Assemble does: an empty history (Back after an Import went to the
  old program's registers over a memory with neither program in it), and the
  ports, the motor, the disc encoder, the ADC and the cards as after Assemble.
  The old program's source no longer applies to the imported bytes: before, a
  breakpoint on its line 4 stopped the imported code at the same address, and
  its lines were highlighted. A text with no bytes in it changes nothing
  and says so in the dialog; before, it emptied memory, and a word such as
  "assembled" counted as a byte (only lines in the form Export writes count
  now). An imported program also runs on a page where
  nothing was assembled, and Export after an Import writes its bytes.
- A sound (`PZO` or `TONE`) that the board lock or a failed Reset cut comes
  back, at its pitch, at the next Run or Step; before, it stayed silent until
  the program turned it off and on again. A `WT1MS`, `WTNMS` or `TONE` wait
  goes on through them as through a Pause; before, a failed Reset ended it.
- Run goes on from the breakpoint it stopped at (also after Back or Fwd to
  it): that Run does not check the instruction again. A breakpoint not yet hit
  still stops a Run at once. When an interrupt is due, the breakpoint waits
  for the handler: the Run stops when IRET comes back to the line. Before, Run stopped at once on the
  breakpoint it had stopped at, and only a Step got past it.
- Every editor tab keeps its own view and caret: back on a tab, the editor is
  where you left it, and a new tab opens at the top. Before, a tab took the
  view of the tab before, cut short by a shorter file, and the caret went to
  the end of the file.
- A breakpoint is set on the press of the mouse button. During a Run the line
  numbers are drawn again at every step, and a click held a little too long
  was lost.
- `Escape` and then `Tab` or `Shift+Tab` leaves the editor, where `Tab` indents;
  before, only `Alt+1` and `Alt+3` got the focus out.
- The speed list looks disabled while the board is connected, as the buttons
  beside it do.
- Assemble's spinner is drawn while it works; the tooltip on the same button
  hid it.
- Right-clicking an example folder (demos, hardware..., and generated) opens a menu of its own:
  open or close it, collapse or expand all. The explorer's menu, with New file
  and Open, still opens on My files and on the empty part of the tree.
- The active tab is scrolled into the tab strip when it is out of it: after a
  click on a row, a followed rename, or when the strip gets narrower (the
  check-while-typing button beside it comes). On a phone the sixth tab was
  outside the strip. Enter on a tab's × leaves the focus on the next tab's ×, or
  on the welcome page; it went to the page, and, for a tab that was not the
  active one, to the active tab's ×, so a second Enter closed the file being
  worked on. A tab wider than the strip (a long name on a phone) is cut to it,
  its name ending in …, with its dot and its × in view; one end of it was always
  out of the strip.
- At 640 px and narrower, where the page scrolls as one column, the editor's
  status line stays at the foot of the window while the editor is in sight. At
  390×844 it was just below the window. When the line the caret is on would be
  under it (typing at the end of a long file), the page scrolls the rest of the
  editor into view, so the line stays above it: at 375×812, 360×740 and 300×650
  the whole line was under the status line.
- In a short window, as a phone at 200% or a laptop at 300% to 500%, the header
  and the bar above the debug panel no longer fill it. At 640 px wide or less,
  where the two would take more than half the window's height, the header
  scrolls away with the page (the page scrolls, not the column under the
  header); at any width, where the bar alone would, it scrolls with the cards
  too. So the cards keep at least half the window: on phones at 200%, 177 to 284
  px (before, nothing on a 320×568, 360×740, 375×667 or 390×664 phone, where the
  header and the bar were taller than the window, and 42 and 50 px on a 390×844
  and a 412×780 one); at 400% and 500% on a 1366×768 laptop, the whole window,
  192 and 154 px (before, nothing). With a board connected its lock notice makes
  the bar tall above 640 px too: at 200% on a 1366×768 laptop, 398 px in a 384
  px window, and it now scrolls with the cards. In such a window the Explorer's
  list keeps three rows (before, 4 px of it at 400% on a 1366×768 laptop) and
  the editor 176 px, five lines, or the whole window (before, 60% of the window:
  less than a line of code at 500% on a 1366×650 laptop).
- More of the debug panel lines up. In the LEDs card a port's name, its eight
  LEDs and its latch value stand on one line, and the port's address, the bit
  numbers and "latch" on the next; before, they were 3 to 11 px apart, and the
  card is 13 px shorter. In a debug panel under 312 px wide the LEDs and their
  bit numbers have a line of their own under the port's name and its latch, full
  size and at least 7.25 px apart, as on one line in a 312 px panel; before,
  they stood between them, 7.13 px apart or less, and in a panel under about 245
  px ran into each other, by up to 5.25 px. The card is 67 px taller there. The
  rows of Stack, Execution Trace and Watch start at their card title's edge, as
  Memory's do, and so do the rows of Memory's program view (before, 2 to 4 px to
  the right); the lines between the rows, and the tint under the pointer, reach
  4 px past that edge on each side, and are drawn alike in the three lists, in
  Trace's colours (before, they kept to the edge, Watch's were heavier and
  Stack's fainter). The value at SS:SP stands in the column of the values under
  it, with its tint around it. In the light theme Stack's lines and tint show;
  before, they were white on white. In a narrow panel a Trace row puts its
  changes at the right, on a line of their own when they do not fit beside the
  instruction, and its instruction breaks only when it is longer than the line;
  before, the instruction broke first ("PUSH", then "BX"), and the list scrolled
  sideways in a 200 px panel (with a long instruction, as `MOV [1234H],AX`, in a
  panel up to about 235 px, or on a 320 px phone at 150%). On screen a row's
  changes are a space apart (before, a comma and a space); copied, they are one
  line with the comma, as before. They are all as wide, so when they take two
  lines or more they stand in columns, each line ending at the row's right edge.
  In a panel 264 px wide or more a line of changes of its own keeps right of the
  addresses' column; in a narrower one it takes the row's width and may start
  under an address (kept right of the column, most rows of a long program there
  would take a line more). So a row can be up to 19.5 px shorter (an instruction
  that no longer breaks) or up to 19.5 px taller (its changes on lines of their
  own under it: in a panel about 200 px wide, most rows; in one of about 305 to
  450 px, and on a phone at 100%, a row with many changes, as MUL's, up to 5
  rows of 24; elsewhere 1.5 px at most). Where Memory's dump does not fit beside
  its text (a debug panel under 320 px wide; a screen under 328 px, as a 320 px
  phone, or a 360 or 375 px one at 125%), it shows 4 bytes a row, each row with
  its address and its text; before, the text, and in a 200 px panel the last
  byte, were out of sight to the right, in a box that scrolled sideways. The
  card is 160 px taller there. In a debug panel 192 px wide or less (200% on a
  phone 375 px wide or less) the dump, 164 px wide with its text, still scrolls
  sideways (by 34 px on a 320 px phone at 200%). In a panel too narrow for a
  card's registers on one row (200% on a phone 375 px wide or less) they stand
  two a row, the physical address under IP and FLAGS (before, the card scrolled
  sideways: General purpose from 192 px down, Segment from 187 px, Control from
  177 px); from 166 px down Watch's columns are 4 px apart and a value breaks
  only where it does not fit (before, the list scrolled sideways there); PAT
  Display's eight digits get smaller where they do not fit the card, instead of
  being cut at its edges (200% on a 320 or 360 px phone); and Keypad's "empty"
  is whole, with Clear under it where the three do not fit a row (before, cut to
  "em…" at 160 px). In a debug panel 260 px wide or less a card's title, and I/O
  Log's rows, keep to the same 8 px edge as its body (before, 12 px). The Watch
  box is as tall as Add beside it (before, 3 px shorter, and 19 px at 768 px or
  less), in a narrow panel it gets narrower instead of pushing Add past the
  card's edge, and its example ends in one "…", or is cut with one; before, it
  was cut mid-letter. The empty Watch card is 3 px shorter (6 px when its hint
  takes two lines): the hint's lines are 18 px, as its size needs, not 21. At
  768 px or less, and on any touch screen, Add and a watch's × take a tap 44 px
  wide (before, 41.6 px and 15 px), the × one as tall as its row (before, 12
  px); both look the same. Time's clock list, and Zero above 768 px, are 24 px
  tall (before, 22 px). The names of Settings' tabs start at the title's edge
  (before, 4 px to the right), and each tab is as wide as its name in bold, so
  no name moves when another tab is chosen (before, up to 2 px). At 150% on a
  320 px phone Settings' View lists and its Cards button are as narrow as the
  pane (before, they ran up to 45 px past its edge and were cut), and a choice
  longer than its list ends in "…" (before, it was cut mid-letter); Ports no
  longer scrolls sideways: in a pane that narrow its columns are as wide as the
  longest name and address, 4 px apart; and Export's Browse… goes under Load Hex
  (before, it ran 12 px into the pane's padding). In a window 300 px wide or
  less (150% and 200% on a phone) a dialog has 4 px around it, not 20, and 8 px
  inside, and its buttons wrap; in one also 500 px tall or less Settings scrolls
  as a whole, its title, tabs and buttons with its pane. So at 200% on a phone
  Settings fits its window; before, its Close was cut from 177 px down, its
  lists ran past it from 241 px down and Ports' values from 228 px down, Ports
  scrolling sideways, as Export did from 207 px down. Below 170 px Ports' values
  are as wide as their two characters. Export's hex dump, whose lines are 254 px
  wide, still scrolls sideways in its box where they do not fit (a window under
  281 px, or from 301 to 328 px; before, under 329 px).
- The header at 768 px or less, where buttons are sized for touch: the buttons
  that hide the files and the debug panel are 36 px tall, as the others (before,
  44 px, the height of the one-row header, which cut off the top of their focus
  ring), and every button takes a tap 44 px tall and at least 24 px wide; with
  one row, from the header's top to its foot. From 641 to 768 px the debug panel
  button stands 4 px from the site link, as the buttons before it stand from
  each other; before, it went 2 px over the link. At 640 px or less it is at the
  right end of the first row, after the site link, as at the other widths;
  before, it ended the second row, 2 px over ⋮. It never stands alone on a row:
  where the first row cannot hold it, it is beside ⋮ on the last; before, it had
  a row to itself, at the screen's left edge, from 300 to 331 px and from 179 to
  195 px (with a board connected, from 327 to 358 px and from 206 to 221 px).
  The header keeps two rows, 89 px, down to 278 px, or 305 px with a board
  connected (before, 105 px, down to 332 px, or 359 px). From 278 to 310 px
  (125% on a phone 360 or 375 px wide) its buttons have 2 px less padding on
  each side and stand 4 px apart, and so they do up to 326 px with a board
  connected, whose Disconnect is wider than Device. Narrower it has three rows,
  129 px, from 234 px (125% on a 320 px phone); four, 169 px, from 186 px, or
  from 212 px with a board connected (150% on a 320 px phone), the site link on
  a row of its own; and five, 209 px, down to 141 px (before: three, 145 px,
  from 246 px; four, 185 px, from 196 px, or from 222 px; five, 225 px, down to
  147 px).
- In the Explorer a file's name starts where its folder's name does (before, 2
  px to the right), and so does the text in the Rename box, in the empty My
  files hint and in the Reconnect row; before, a Rename box's text was 5 px
  right of the name, the hint and the Reconnect row 20 px left of it. A Rename
  box stands 2 px clear of the icon. The text in the New and New folder boxes
  starts where the new row's name will be (before, 15 px left of a file's name
  and 29 px left of a folder's) while the box keeps 80 px; deeper in a narrow
  Explorer the box moves left (in a 220 px Explorer, for a new file from six
  folders deep, for a new folder from five; before, it kept 120 px). A folder's
  buttons and the Rename and New boxes end 4 px from the edge, as a file's
  buttons (before, 8 px), so a long folder name shows 4 px more before its "…".
  No row moves when its buttons come, on hover or keyboard focus, or when its
  Rename box opens: the buttons take their room from the end of the name, which
  ends in "…" before them, and a row shows as many of them as leave its name
  whole, or 34 px of it. So deep in a narrow Explorer a row shows fewer buttons,
  Download the first to go, then Delete (in a 220 px Explorer main.asm shows two
  four or five folders deep, one six deep and none from seven, and a folder with
  a two-letter name keeps Rename eight deep; at the narrowest, 150 px, main.asm
  shows two at the top, one in the first two folders and none from the third);
  the row's tooltip then says where the others are ("More: right-click, F2,
  Del"), and the right-click menu, F2, Del and the Download above the tree do
  what they did. Before, deep in a narrow Explorer a row moved left as far as
  its buttons needed (75 px eight folders deep in a 220 px Explorer), and a
  Rename box opened left of the name. A row deep in folders keeps its whole
  indent while its name has 40 px; narrower, the indent gives way, the same for
  a folder and its files, and by whole 16 px steps, so the rows it stops stand
  in the column of a folder above them (at the narrowest, 150 px, from four
  folders deep); the name and its Rename box stay in sight, and the box shows
  the part of the name it selects, not the end of the path. On a touch screen,
  where every row shows its buttons, a file's Download goes first, so a file's
  Rename and Delete stand over a folder's and over My files' two buttons, at the
  row's end (before, a folder's stood 21 px right of a file's); there the indent
  also leaves room for the buttons, and a file's name stays at its folder's
  (before, 9 to 18 px left of it, four or more folders deep in a 220 px
  Explorer, where the fifth folder stood 9 px right of the fourth). On a touch
  screen in the narrowest Explorer, 150 to 162 px, a file shows only Rename and
  Delete, so its name keeps 46 px (before, 34 px inside a folder, and at the top
  17 px in a 150 px Explorer and 29 px in a 162 px one). My files' name is whole
  in the narrowest Explorer, also beside its buttons (before, then its last 5 px
  were cut). The focus ring of a row's button inside a folder is whole (before,
  1 px of it was cut off).
- The × of an editor tab takes a tap 24 px square (before, 20 px), and the
  check-while-typing button beside the tabs one 24 px tall (before, 22 px);
  they look the same.

### Room for the code
The editor shows more lines and the debug panel fits more at once. At
1366×768 the editor shows 32 lines of a program instead of 21, at the lab's
1366×657 27 instead of 15, and at 1920×1080 48 instead of 36. At these sizes
the debug panel's cards that are open at first now fit without scrolling.

- The header is 40 px tall instead of 48 px; its buttons keep their size.
- The breadcrumb above the text is gone. The folder and the file show when
  the pointer is on a tab, or on the file type at the right of the status bar.
- The notice that the files are open in another tab takes one line.
- The terminal shows when the board connects and hides on Disconnect. Every
  coded message (W01, U01 and the rest) opens it too, except U05, which
  follows your own Disconnect. A terminal button at the left of the status
  bar, beside the board dot, shows or hides it at any time, and the log is
  kept while it is hidden. Before, the terminal was always open and took
  200 px under the editor.
- The bytes column shows only beside the tab that was assembled. Before, the
  other tabs, PATCALLS.INC (built-in) included, showed the last program's
  bytes, faded.
- Tighter spacing in the debug panel. Assemble lines up with the cards. The
  small label in a card's header (INT 28H output, last 30 and the rest) sits
  next to the title, not halfway to the arrow, and the I/O Log's lines no
  longer touch the card's left edge.
- The general purpose registers stand in one row when the panel is 420 px
  wide or more.
- Cycle and Instr are in the Current instruction header. When the numbers
  grow they wrap to a second line; they are not cut. Time and Stopwatch stay
  above the cards.
- The flags are in the Control registers card, under IP and FLAGS, and the
  Flags card is gone. A browser that kept Flags open opens Control instead,
  once.
- Closed cards go to a row at the bottom of the panel, so the open cards
  stand together at the top. An opened card goes back to its place, and only
  that card moves: the panel and the scroll boxes in the cards keep their
  scroll, and a card opened with the mouse stays under the pointer. Settings >
  View has a Cards choice: "Closed cards at the bottom" (the default) or
  "Closed cards in place". The closed Stack card still shows SS:SP, and the
  closed Trace its count.
- A card's header opens and closes it with `Enter` or `Space` too. These keys
  do not reach a running program.
- A button at the right end of the header hides the debug panel, and the
  editor takes its room. `Alt+3` or the button brings it back, and so do Run,
  Step, Back and Fwd from the command palette; the choice is remembered.
- The "workbench86" at the right of the status bar, which opens the ISA
  Guide, is a button now, so it can be reached with `Tab`.
- How to use: the text of slides 20 and 21, and the speaker note of slide
  53, follow these changes. Its pictures of the page are updated later.
- The run bar (Assemble, Back, Step, Fwd, Run, Reset and the speed) and the
  board's lock banner stay at the top of the debug panel while the cards
  scroll, with a shadow once they do. A card brought into view from the
  keyboard is not hidden under the bar. In a panel narrower than 490 px the
  bar has less padding.
- Back and Fwd always read `← Back` and `Fwd →`. How many steps you can undo
  or redo is in their tooltip, as in `(3 steps to undo)`, and screen readers
  read it too. Before, the number was on the button, as in `← Back (3)`, and
  at 110% zoom it broke the bar into two rows. Run is as wide as Pause, so the
  bar does not move when a Run starts.

### Steadier while a program runs
Measured on all 53 examples at 1366×768, with a Run at 20 Hz, a Run at Max and
ten Steps each. Chrome's own record of layout shifts was used, along with the
place of each card, the status bar and the editor's current-line bar in every
frame.

- **The current-line bar stays on its line.** In the editor, the bar went from
  line to line in a 0.1 s glide. A Run at 20 Hz moves on every 0.05 s, so the
  bar never caught up: in a loop it sat between two lines, over half of each.
  This happened in all 53 examples. A jump to a far line, such as a CALL, also
  swept the bar across the whole editor, by up to about 5000 px. Now the bar
  goes straight to its line in these cases:
  - during a Run;
  - for Steps that come within 0.15 s of its last move;
  - for any move of more than three lines, or one that scrolls the view;
  - on Reset, Assemble and a switch of tab.

  A lone Step, Back or Forward of up to three lines still glides. During a Run
  at 100 Hz or more, the bar moves at most five times a second, as the view
  does. Before, it went to a new line on every frame, too fast to read: 134
  moves in 3 s at Max in Port Bit Scanner, now 17. The bold line number beside
  it moves with it, so the two are always on the same line; before, the number
  went on every frame and was often a line ahead. When the Run stops, the bar
  goes straight to the line of the next instruction.
- **The status pill has one width.** READY, RUNNING, HALTED and ERROR all get
  the width of RUNNING. The connection dot, the terminal button and the
  message no longer move 15 px when a Run starts and stops.
- **No coloured line on the left of boxes and banners.** These had a 3 px line
  on the left side, which looked like a crescent where it met the round
  corners:
  - the Current instruction box: now a plain background;
  - the warning box: a thin amber border all round (`--amb-line`, new in both
    themes);
  - the note box: the usual border colour;
  - the ISA Guide's notes: a thin blue border all round (`--blu-line`);
  - the banner over the editor that says a file changed, and the banner over
    the cards when a board is connected: now a plain background.

  The text of the boxes stays where it was. In the two banners it now starts
  12 px from the edge, as in the error banner (it was 13 px).

### Code
- The assembler can be called without the side effects of the Assemble button:
  `assembleSource(src)` (`core/assembler/parser.js`) returns the errors with
  their lines, the bytes, the labels and a table of where each name is defined,
  and changes nothing else, so a program can be checked without loading it.
  Assemble is now that call followed by loading the program; nothing a user
  sees changes. Before and after, 149 programs found on disk, 20,000 random
  programs and 20,000 random source programs (broken copies of the programs on
  disk and generated ones; 4,792 assemble, 15,208 give errors) give the same
  errors word for word, the same red lines, bytes, labels and names, and run
  the same for 3,000 steps.
- Code that was written out more than once now lives in one place: the prefix
  test of the clock count and the warnings, the string instruction table, the
  register reset of Assemble and Import, the ALU names, the address reader of
  the Memory card and Watch, the right-click menus, the download of a file, a
  zip and an Export, the editor's tab display, the key queue's focus rule, the
  board's ERROR line and the list of file types Open, a folder and a zip take.
  `render7SegInline` and a style that nothing used were removed. Before and
  after, 108 programs found on disk and 20,000 random programs run the same
  step by step, clock count and warnings included.
- `Ctrl+Enter` in the editor ran Assemble twice, through two listeners; it runs
  once now, as the button does. The program and the machine are the same; on a
  C, C++, Python, Java or Go tab the status bar now keeps "Translated → … &
  assembled", which the second Assemble used to replace.

### Tests
- A fifteenth suite, `tests/html.test.js` (94 checks), from the 2026-12-10
  security fix: the highlighters of the six file types, lines over 4,000
  characters and a line the check while typing marks show as text; the escape
  covers quotes; the coloured layer keeps U+0000; the Memory card's ASCII
  column shows memory as text; a file or a watch named like `constructor` finds
  nothing among the examples or the labels; a Markdown document past its share
  of pattern work shows the rest as plain text, and 250 lines that end in two
  spaces after a long run of spaces render in under 5 s and as fast as without
  the two spaces (at most four times as long, and 0.2 s); and a zip is read
  once for each place in it and at most 1,000 entries and 300 MB of it (an
  entry costs its packed size when that is more), with a turn for the page
  every 50 ms and a note that says why the rest was not read.
  `tests/engine.test.js` checks that an expression calls, assigns and reads
  nothing of the page, also through a chain built from quotes and brackets, and
  that a BigInt is an error.
- A fourteenth suite, `tests/import.test.js` (98 checks): Export, Import and
  Open's `.hex` and `.bin` (`app/main/editor.js`) on a page made of plain
  objects, with Step (`app/main/sim.js`), `F9` and "Open file here…"
  (`app/files/dirs.js`), one function each. The readers of Export's form and
  of Intel HEX line by line, where an Import starts and what it counts, the
  note above the editor and what a screen reader hears, Export's text, the
  assembler's refusal of a line or an `ORG` past FFFF, and Export and Import
  again on every example program, which must give Assemble's memory and start
  and the same text; a `.bin` and a `.hex` from Browse and from Open, files
  the browser cannot read, and Open's other files, which go to My files as
  before. Each of 152 changes made to the code it checks, to test the suite (a
  checksum not checked, Open's `.hex` in one case only, a start line of
  another form taken as a comment, and 149 more), fails at least one of its
  checks; two more cannot change what the code does, and one, the import
  note's button named "Dismiss" again, fails none (this said 155 changes
  before the count was taken again on this release). It runs in node and in
  JavaScriptCore.
- A thirteenth suite, `tests/editor.test.js` (217 checks): the editor's word
  lists, completion, tooltips and ISA guide against the engine, the column under
  the pointer, the breakpoints and where a Run stops, the Watch list and what
  Translate to ASM translates. The eight mnemonics above assemble, are in the
  list, have a tooltip and are in the guide's tables; every mnemonic of the list
  that the assembler takes has a tooltip, and every tooltip a word of the lists.
  The guide's segment registers are as `resetCpu286` and Assemble set them, and
  its `INT 28H` rows say Not implemented exactly for the calls the simulator
  reports as `unhandled`, with each number the one PATCALLS gives the name. The
  column helpers are checked by hand with tab sizes 8 and 4, and on 300 lines
  made with a fixed seed with sizes 2, 4 and 8. Against the files before the
  change it stops at its first lines, which read a list they do not have. Of 247
  changes that each undo one fix of this release, made one at a time on a copy,
  228 still apply, and the suites fail on all but 2, which change nothing a user
  can see; the 19 others were written again for the code that replaced theirs.
  Of 65 two reviewers wrote apart, 56 apply and the suites fail on 46; each of
  the other 10 is one its reviewer found changes nothing a user can see. The
  rest: the `JN` forms give the bytes of their twins and are coloured; every
  word the highlighter colours is one the assembler takes and every one it takes
  is coloured; the six it refuses are plain exactly where it refuses them, not
  completed and not a jump target; the only cycle count written down is
  `clocks286`'s; the timer, motor and ADC rows match the engine, and so do the
  `HLT`, `TEST`, `INCLUDE` and segment rows; the shortcut table is README's; the
  PA note and the How to use page's folder counts match the manifest; no tab
  stop of 8 is written into the code; `linesFollow` and `lineNow` on hand-made
  edits and 300 random ones; the breakpoints of `app/main/editor.js` on a page
  of plain objects with two tabs (renames, copies, a folder let go and bound
  again in either tab, a delete, Open over a file, a late restore, full storage,
  a file deleted in the other tab, typing not saved in the other tab, a file
  that is not `.asm`, `F9`), and where a Run stops after 300 random rounds of
  edits that move, cut and paste and copy lines, and 200 rounds with Undo and
  Redo in one tab and in two; every word reachable in the completion; the
  guide's rows on the inputs, the interrupt controller, `IN`, `OUT`, `HLT`,
  `TF`, `REP` and the jumps against the engine, and each instruction it writes
  assembled; Translate to ASM's values (one that does not fit in a byte left
  out), blocks left out, delays and registers, its count of lines left out,
  `main` read alone with its comments, strings and `#if` parts, and a file with
  no `main`; the Watch list; the speed box and the Memory address box, which the
  browser must not put back; and each call the page makes to these, read from
  its file. It runs in node and in JavaScriptCore.
- A twelfth suite, `tests/problems.test.js` (55 checks): what the Problems tab
  shows (`app/editor/problems.js`). It loads `app/editor/analysis.js`,
  `problems.js` and `app/panels/bottom.js` together on a page made of plain
  objects, and reads the count on the button itself. A row a message, in the
  order of the lines, and the messages of one line in their order; the count and
  the words for one, three and no errors; the text when the check is off, the
  file is not `.asm`, is too long, or is not checked yet. On the example
  programs and four broken copies of each (265 sources), the rows are the lines
  of the Assemble banner and their count is the button's, after a check, while a
  line with an error is typed and after a line added above. With the check off,
  Assemble fills the list, its rows move with lines added above and the error of
  a changed line leaves; an `.inc` tab is listed the same way, another tab not
  at all. Also: one step changing two places keeps the errors between them, the
  message goes on a change with no typing, `liveSame` keeps a longest common
  part on 400 random edits, the red numbers of an `.inc` tab and of an Assemble
  refused in a `.md` tab, the banner goes at the first edit, and with it the
  status bar's line and a screen reader's (one polite region, emptied and told
  again), a refused Assemble's or Upload's message when another file comes to
  the front, Reset with no file open resets nothing, `F8` says why nothing is
  marked, the Tab stop comes back to its error, a click on a row follows a
  change made meanwhile, and a rename, an example's copy or a delete takes the
  rows, red numbers and Markdown view with the file. It runs in node and in
  JavaScriptCore.
- An eleventh suite, `tests/paths.test.js` (82 checks): the paths of My files'
  folders (`app/files/paths.js`), what the boxes accept and refuse, the names
  of older builds (`/x.asm`, `a//b.asm`, `a.b/`), `-2` in a folder, case (`ı`,
  `I`, `İ` and `i` as one letter) and accents written apart, a folder named
  `__proto__` or `constructor`, the new name a zip's `aux.asm` gets, a folder
  move that would give two files one name, the name a download and a zip give
  a file (`x.` is `x.asm`), and the spelling two folders that are one on
  Windows and macOS take. It runs in node and in JavaScriptCore, as the
  others.
- A tenth suite, `tests/patcalls.test.js`: the text of PATCALLS.INC (built-in)
  names each of the 51 names once and nothing else, in lines of 72 characters
  at most, and assembles to the value the table gives each; the rules of a
  Cmd+click or Ctrl+click on a small program; and the jumps above.
- A ninth suite, `tests/assemble-source.test.js`: on the example programs, two
  programs with DW lines and 36 broken copies of each, `assembleSource` leaves
  every global of the engine as it was, and Assemble shows and loads what it
  returned; a failed Assemble keeps the program loaded before it. It also pins the
  21 error messages as they were (the 4,000-character limit among
  them), the table of where names are defined, and the globals put back after
  an exception.
- GitHub runs `tests/run.sh` with Node 26 on Ubuntu for every push and pull
  request (`.github/workflows/test.yml`, read-only access to the repository).
  The ten suites were also run on a case-sensitive disk and under `dash`, as
  Ubuntu has them, and all passed.
- A fifth suite, `tests/warnings.test.js`: each kind of warning at the step that
  causes it, none for a correct program, none for any example program, Back and
  Assemble.
- A fourth suite, `tests/timing.test.js`, checks the clock count: the length it
  decodes for each of the more than 1,400 instructions of the example programs
  against the assembler, and the clocks of small programs against counts added
  up by hand from the datasheet, including jumps to the next instruction, `REP`
  strings, `INT 28H` waits, a hardware interrupt, Back and Assemble.
- A third suite, `tests/assembler.test.js`, assembles 294 line forms and compares
  the bytes with what NASM 3.02 gives for them (bits 16, cpu 286), or requires an
  error; rows marked 'kept as before' hold the bytes workbench86 always gave where
  they differ from NASM's on purpose. It also checks whole programs for label
  placement, forward references and labels defined twice. `tests/engine.test.js` runs the new shift and `IMUL` forms
  and pins the `BYTE PTR`, binary, `DUP` and undefined-name fixes, and the
  encoder and ADC reset.

## 2026-12-10, security fix

A security fix for the 2026-11-14 release, deployed between two releases. Where
the same fault also changed how a line showed, that is fixed too, and so are
faults of the same kind found while the fix was checked: text and zips that
kept the page busy, and a file name that could cost a file its text. The
version in the Copy log and on the How to use page did not change. In
`index.html` the eleven files the fix changes load as `?v=4.1`, so that a
browser that kept the old files fetches them again.

- Opening a .c, .cpp, .py, .java or .go file could run a script in the page,
  and again after every reload, because the highlighters wrote the text
  between the coloured words into the page as HTML. In an .asm file `<!--` and
  `-->` could hide lines from the editor that were still assembled and
  uploaded. The highlighters now write all of a line as text, and the escape
  covers `"` and `'` too. The same fault cut lines short or changed them on
  screen, and they now show as typed: `for(i=0;i<n;i++){` showed as
  `for(i=0;i`, `if a<b:` as `if a`, and `&reg_addr` as `®_addr`. A line that
  showed right before keeps its text and colours; on more than 108,000 lines
  without `<`, `>`, `&`, `"` or `'`, from the example programs and random
  text, the HTML is the same as before.
- The coloured layer lost each NUL character (U+0000) of a line, as the HTML
  parser drops it, while the editor keeps it. Both now hold the same
  characters. Chrome draws NUL with no width, so there nothing moved; in a
  browser that gives it a width, the colours after a NUL would have been one
  place to the left of the text for each NUL before them on the line.
- The memory view's ASCII column wrote the bytes 20H to 7EH into the page as
  HTML. A program's data, or a hex file loaded under Export (Load Hex or
  Browse...), could add elements and styles to the page: six `DB` lines made
  the whole page ten times smaller. The column now shows these bytes as text.
- The assembler worked out expressions (EQU, ORG, DB, DW and numbers in
  instructions) by running them as JavaScript, so a line like `X EQU
  (alert(1), 4)` ran a script on Assemble. `/* */` comments are now taken out
  first, and an expression runs only if it is made of names, numbers, quotes,
  spaces, the brackets `( )` and `[ ]` and the operators `+ - * / % & | ^ ~ !
  < > = ? : , .`, with no call, `new`, `delete`, dot property (`a.b`, `?.`),
  spread (`...`), assignment, `++`, `--` or line comment. The rules read the
  text in quotes too.
- A BigInt such as `10n` is not worked out: one line of them kept the page
  busy for seconds (6 to 18 in the measurements). Nor is a `/` where a value
  should start, which JavaScript reads as the start of a regular expression.
- A name the program does not define no longer reads the page or JavaScript.
  Before, a name of the page (`innerWidth`, `localStorage['length']`,
  `openTabs`) or of JavaScript (`Infinity`, `true`, `Math`) gave a value, so a
  program could copy the page's state into its bytes. Now any such name makes
  the expression one that JavaScript cannot read (next point), unless it is in
  a branch of `||`, `&&` or `?:` that is not taken. The text is read a token
  at a time, so a number with letters in it (`0x1F`, `1e3`, `0FFH`) keeps its
  value and a word in quotes stays text.
- An expression these rules turn away is handled like one JavaScript cannot
  read, as before. Its value is the hex number it starts with, if it starts
  with one: `10n*3n` is 10H, `CF` is 0CFH and `Date` 0DAH. If it does not, it
  has no value, as a name the program does not define has none. Most
  instructions then report an error, but an IN or OUT port, the number of INT
  and the operand of RET, AAM or AAD become 0, and in a memory operand such as
  `[BX+name]` it adds nothing, all without a message. A `DB` or `DW` item is
  left out without a message, `ORG` is ignored, and an `EQU` name keeps the
  address of its line.
- `X EQU ++Math` changed `Math` for the page until a reload, and every later
  expression gave a wrong value. It is turned away now.
- A file named like a property every JavaScript object has (such as
  `constructor`, `toString`, `valueOf`, `hasOwnProperty` or `__proto__`) was
  taken for an example program: its tab and path showed no name, Download
  failed, and once its tab was closed Copy content and Duplicate gave
  JavaScript source instead of its text. A watch named `constructor` showed
  `0000 -> 00`, and a file ending in `.constructor` got a broken icon class.
  Such a name now finds only the user's own file, and a watch only the
  program's names. Translate to ASM took a C variable with such a name for one
  it already had, and wrote `MOV function Object() { [native code] },05H`; it
  is a variable like any other now.
- The 52 example programs, 367 `.asm` files from past lab work and 5,000
  random programs written the way students write expressions assemble to the
  same bytes and messages as before. Of 5,000 random programs that also put
  quoted characters and `/* */` comments in expressions, 58 differ, each for
  one of the forms below. Text that is not assembler can give another value
  now:
  - a name of the page or of JavaScript, as above. `MOV AX, Date` was an error
    and is `MOV AX, 0DAH`; `X EQU CF` was 0, a constant of the page, and is
    0CFH; `innerWidth` was the window's width and has no value.
  - a character outside the list above, or a quoted `.x`, `..`, `++`, `--`,
    `//`, `?.`, `new` or `delete`; a quoted `(` or `=` can be enough too: `'#'
    ^ 20H` was 20H, as JavaScript read `'#'` as 0 there and not as its code,
    and `('..' == '..') + 0` and `[{}]['length']` were 1. These have no value
    now.
  - `1.e3` was 1000 and is 1.
  - `10//* c */2` was 10H, as `//` began a JavaScript comment, and is 5.
  - `/*` in quotes is taken out with the comment: `('/*' < '*/') ? 1 : 2` was
    2 and is 1.
  - `delete X`, with X defined, was an error and is 0DEH. `A=>B`, with A not
    defined, was an error and is 0AH.
  - `10n` was an error and is 10H. `Infinity` was 0 and `true+1` was 2; both
    have no value now, so `OUT true+1, AL` was `E6 02` and is `E6 00`.
- A long line kept the page busy for 2 to 16 seconds in the measurements: on
  Assemble, a comment of many `;` on a line that also holds U+2028 or U+2029;
  in Import hex (Load Hex or Browse... under Export), the same with `;` or
  `/`; on Translate to ASM, a line of 60,000 letters; on opening a .py, .java
  or .go file and at every key, a line of 100,000 digits; and in an .asm file,
  at every key typed at the end of a line of 80,000 letters, where the editor
  looks for a word to suggest. Assemble and Import hex now cut the comment at
  the first `;` (or `//`) without a pattern, which also cuts one that holds
  U+2028 or U+2029: before, it stayed, and Import hex loaded its hex digits
  as bytes. Translate to ASM cuts its comments without a pattern too, to the
  same text as before, and leaves a line over 1,000 characters out, with a
  note in the `.asm` it writes. The editor shows a line over 4,000 characters
  without colours, and looks for the word to suggest in the last 64
  characters of the line: a longer word gets no suggestion.
- Many shorter lines did the same, in Chrome: 100 lines of 4,000 digits in a
  .py, .java or .go file took 0.4 s at every key, and on Translate to ASM 20
  `outport(` lines with long runs of spaces took 2 s and a file of 8,000
  variables 6 s (of 8,000 loops, 1 s). The patterns behind them now read the
  text in one way only, as in the 2026-12-10 release, and the first `while`
  line and the registers in use are no longer looked up again for every loop
  and every variable: 3 ms, 9 ms, 0.35 s and 0.2 s, the last two with the
  assembling of the 8,000 lines written. They colour and translate as before,
  but for one change: Translate to ASM no longer takes the end of a name for a
  name, so `xa = a + 1` is no longer `a = a + 1` (`INC` of the register of
  `a`), nor are `xa = a - 1`, `xa = a << 2` and a rotate of `a`. Of 40,000
  random programs made of the statements it knows, 356 translate otherwise,
  each for this alone: such a line is now translated as `xa = a + 2` always
  was, `MOV DL,a + 1`, which Assemble takes without a message as `MOV DL,0AH`
  (the hex number `a`). Translate to ASM does not support a variable in such an
  expression, in the 2026-11-14 release as in this one; the 2026-12-10 release
  leaves such a line out, as a `;` comment, and counts it in its message.
  59,207 C, C++, Python, Java and Go files from other projects translate as
  before, but for 5 with a line over 1,000 characters, and the 22 million lines
  of up to 4,000 characters in them and in 1,054 `.asm` and `.inc` files are
  coloured as before.
- On Assemble, a line of more than 4,000 characters, the comment after `;` not
  counted, is now an error, `More than 4000 characters on one line`, as in the
  2026-12-10 release, and a label on it is not defined. One line of 1 MB
  holding a memory operand of many `+` and `-` parts, `[BX+-+-…1]`, took 11 s
  in Chrome; the error now comes in 63 ms. Known issue, fixed in the 2026-12-10
  release: each part of such an operand is still worked out on its own, so many
  lines under the limit still take long. A file of 255 lines of 3,999
  characters (1 MB), each `MOV AX,[BX-----…-1]`, keeps the page busy for 35 s
  in Chrome on Assemble, and for 111 s when a label in it moves on every pass,
  so that the assembler makes all eight passes; the 2026-11-14 release took 30
  s and 98 s. The 2026-12-10 release reads expressions another way and
  assembles the same two files in 0.17 s and 0.33 s.
- A zip whose entries all point at one damaged file kept the page busy, as each
  entry was unpacked and checked again: in Chrome, 2.4 s for one of 28 KB with
  500 entries for one damaged 1 MB file, and 20 s with 4,000. As in the
  2026-12-10 release, no local header is read twice (a second entry that points
  at the same one is listed as unreadable), at most 1,000 entries and 300 MB
  (packed or unpacked, whichever is more) are checked, a compressed file is
  unpacked no further than the size it claims, and the page gets its turn every
  50 ms: 7 ms, 12 ms, and 76 ms with 65,535 entries. An entry whose size does
  not fit in the zip is listed as unreadable and does not count. When the rest
  of a zip is not read, a note says so:
  `at most 1000 of its files and 300 MB are read`. 945 zips found on disk load
  the same 9,888 files with the same messages as before.
- A file opened with Open under the name of an example (`Fibonacci`, which has
  no extension) or of a built-in sample (`fibonacci.asm`) shared its name with
  it. Opening that example or sample and typing a key put its text in place of
  the file's own, also in the copy kept in the browser; and once the file's tab
  was closed, Copy content gave the example. Such a file now gets the name an
  edited copy of that example gets, free of your own files too, as a file from
  a zip already did: `fibonacci-2.asm`, or `fibonacci-3.asm` when you have
  edited the example. The status bar says so. A file saved like this before
  gets its new name when the page loads, with a note above the editor. A tab of
  the 2026-11-14 release still open next to one of this fix can save such a
  file again: the newer tab leaves it out, with a note, and gives it its name
  at its next load.

## 2026-11-14

### Upload and the serial link
- Error U01 also says what to do when the board itself is stuck: if PAT RESET
  prints `[00]` instead of `PAT:` and the status LED stays on, move to another
  board. A group hit this in the lab on 2026-10-23; the same program uploaded
  on another board.

### Version numbers
- The version now follows the public commits: the count leaves out the builds
  made before the code went public. The `?v=N` query strings, the first line of
  the Copy log, the How to use page and the README carry it.
- The screenshot of the How to use page in the README still shows the old
  number; it will be retaken.

## 2026-10-17

Your files now stay in the browser, and My files can be a folder on your
computer. The new file code was checked in headless Chrome against the whole
page: saving and restoring, copy on edit, two tabs editing the same files,
blocked, slow and failing storage, writes cut off by a reload, the zip round
trip, and the folder binding, with the browser's private file system standing
in for a folder picked from the disk. W03 was checked with stubbed serial
ports, not with a Prolific adapter on Windows. The upload path of the
2026-10-10 release is still to be seen on a board (`docs/KNOWN_ISSUES.md`).

### Files
- My files, the `generated` folder, the open tabs, the active tab with its
  cursor, and every edit are kept in this browser (IndexedDB, database
  `workbench86`) and come back after a reload or a browser restart. A change is
  written 300 ms after the last one, at least every 2 seconds while typing goes
  on, and at once when the page is hidden or closed. Only changed files are
  written. The files stay in this browser on this computer: another browser or
  computer does not have them, a private window keeps them until it is closed,
  and clearing the site data deletes them, as Safari does after seven days
  without a visit.
- On a reload or close, the changes not yet written also go to `localStorage`
  (`workbench86_pending`), because a browser may end the page before the
  database has them. The next start applies them where the file has not
  changed since, and otherwise brings them back as a copy.
- Copy on edit: the first change to an example or a built-in sample turns its
  tab into a copy in My files, under the example's file name with `-2`, `-3`
  added when that name is taken (`pa01-subtract-byte.asm`, `fibonacci-2.asm`).
  The edit, the cursor and undo stay, the example does not change, and the
  status bar names the copy. An assembler error stays in its banner.
- When the browser gives the page no storage (site data blocked, some private
  windows), or storage fails later (a full disk), the page works as the
  2026-10-10 release did: edits to an example stay in its tab, and closing an
  edited example asks first. A line above the editor says once that files
  cannot be kept in this browser. If the saved files cannot all be restored,
  that tab does not save, so it cannot delete them.
- A database that has not opened after 3 seconds is waited for: the page starts
  without the saved files and says so, and when the database answers they come
  back into My files next to the files made meanwhile, and saving starts. A
  database left by a newer build is not touched; the line asks for a reload.
- Two workbench86 tabs share the files, and both show a notice. Every record
  carries a stamp of its last write, and a tab writes a file only while the
  record still has the stamp it last saw, reading and writing in one
  transaction. After a write the other tabs hear the names over the
  `BroadcastChannel` and take the files they have not changed. When both tabs
  change a file before either saved it, or both make a file of the same name,
  the text saved second moves to `<name>-2` with a note, so neither is lost.
  A file deleted in one tab goes from the other unless it is open there or
  changed there.
- The first time a file exists, the page asks the browser once to keep its
  storage (`navigator.storage.persist()`), so the files are less likely to be
  cleared when the disk runs low.
- The welcome screen waits until the saved tabs are known, so it does not flash
  on a reload. The editor takes no typing until they are back, so nothing typed
  in that moment is replaced. A file made meanwhile (New, Open) under the name of
  a saved file keeps it, and the saved file comes back as `<name>-2`.
- The line above the editor holds one line per message, so a later note (a zip
  that left files out, say) no longer hides the storage warning.
- My files in a folder on this computer, in Chrome and Edge (File System Access
  API): a button on the My files row, shown on hover and keyboard focus, and
  "Use a folder on this computer..." in the Explorer's right-click menu. My
  files then lists the folder's `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`,
  `.go` and `.txt` files by name: the top level only, without hidden files,
  files over 1 MB or anything past the first 300. The files kept in the browser
  move to an "In this browser" folder. The row reads `My files · <folder>` and
  gets Read the folder again and Stop using this folder.
- With a folder in use, `Ctrl+S` writes the open file there, and on any other
  file it downloads as before. Nothing else writes to the folder except Rename.
  Edits are kept in the browser until then, and the dot on a tab or a row means
  "not saved in the folder yet". New, Open, Duplicate, copy on edit and Load
  from zip add their files to the folder's list; they reach the disk with
  `Ctrl+S`. A file that is in the folder is deleted in Explorer or Finder, not
  from the page.
- The folder is read again when the window gets focus. A file changed only
  there takes the new text, one changed only here stays unsaved, and one changed
  in both keeps the text here, says so once, and `Ctrl+S` asks before it
  replaces the folder's copy. A file deleted there drops off the list unless it
  has changes here or an open tab; then `Ctrl+S` writes it back. Saving over a
  file the page did not know about asks first, and Rename and New refuse a name
  the folder already has, ignoring case. Rename can change only the case of a
  name (`Lab.asm` to `lab.asm`): it goes through a temporary name, since Windows
  and macOS see one file under both, and a browser that cannot move the file
  gets an error instead of a deleted file. A file that disappears while the
  folder is read (an editor's safe save) waits for the next read instead of
  marking the whole folder missing.
- A save reads the folder's copy first, then swaps the new file in whole, so a
  failed save leaves the old file as it was. It keeps the file's CRLF line ends
  and UTF-8 BOM. A file that is not UTF-8 is read and written back as
  Windows-1254 (Turkish Windows), and a new file gets CRLF line ends on Windows.
- The folder is remembered. On the next visit it reconnects by itself where
  Chrome allows it on every visit; otherwise My files shows the last copies of
  its files and a Reconnect button, and `Ctrl+S` asks for permission too. A
  folder that cannot be found (a USB stick unplugged) shows Try again. Stopping
  reads the folder once more, then leaves it as it is; files with changes not
  saved there stay in My files as browser files (all of its files, if the
  folder cannot be reached). A save or rename that is still running when the
  folder is stopped no longer ties its file to the folder again.
- Download all as zip saves `workbench86-files.zip` with every file of yours
  under its Explorer folder: `My files/`, `generated/`, and with a folder in
  use, the folder's name and `In this browser/`. When the browser keeps no
  files, edited examples go in as `edited examples/`. Files are stored
  uncompressed as UTF-8, with CRLF line ends on Windows.
- Load files from a zip puts the zip's text files (the types Open accepts) into
  My files, flattening its folders. A taken name gets `-2`, `-3`; a file with
  the same name and the same text is not added again. It reads stored and
  deflated entries, zip64, and zips from Windows Explorer (Turkish file names),
  macOS Finder and the `zip` tool, up to 300 files of 1 MB each from a zip of at
  most 64 MB, and says what it left out.
- Both zip actions are under a zip button on the My files row, in the Explorer's
  right-click menu and in the command palette, in every browser.
- Tab, an accepted ghost completion, undo and redo now mark the tab as changed,
  as typing does, and are saved.
- Translate to ASM no longer replaces a file of yours, of the folder or a sample
  that has the result's name: translating `blink.c` next to your own
  `blink.asm` gives `generated/blink-2.asm`, and the `led_blink.c` sample gives
  `led_blink-2.asm` instead of taking the name of the `led_blink.asm` sample.
  The previous result in `generated` is still replaced.

### Upload and the serial link
- Warning W03: on Windows, when the port picked in Device is a Prolific PL2303
  adapter (USB vendor 067B), the terminal and the status bar say before the port
  opens that copies of this chip do not open with Prolific's current driver, and
  that the hardware guide has the steps if C07 follows. The page then opens the
  port as usual: a genuine chip, or one with the old driver, works. It is said
  once per page.
- Error C07 names what Device Manager shows (`THIS IS NOT PROLIFIC`,
  `PHASED OUT` or Code 10) and the fix that worked in the lab on 2026-10-16:
  remove the device with its driver, then install an older Prolific driver,
  first the 3.8.38.2 package, which Microsoft signed, and only if the adapter
  still shows `THIS IS NOT PROLIFIC`, the unsigned 3.3.2.105 installer, which a
  student got working. The hardware guide has a new section with the steps, and
  the lab handout the same in Turkish.
- The guides explain the board's `ERROR 33 : Uninitialized Interrupt Vector`,
  also seen in the lab on 2026-10-16.

### Appearance
- `favicon.svg`: the page and How to use have a tab icon, so browsers no longer
  ask for a missing `/favicon.ico`.
- Bumped the cache-busting query string in `index.html` and `howto/index.html`
  from `?v=18` to `?v=19`.

### Documentation
- `README.md` and `README.tr.md`: how files are kept and what that does not
  cover, copy on edit, the folder, the zip backup and W03.
- `docs/KNOWN_ISSUES.md`: "My files lost on a reload" is replaced by the limits
  of keeping files in the browser (Safari's seven-day deletion and two tabs
  among them), of the folder and of the zip.
- `docs/hardware-guide.md` and `docs/lab-hizli-kullanim.md`: W03 in the error
  codes and the Prolific section; the handout's file notes.
- How to use: the Explorer and saving cards and their notes describe the files
  kept in the browser, and the Saving (2) drawing now has clearing the site
  data, not a reload, wipe the board. W03 is in the code table; both "All codes"
  tables have slightly tighter rows so that eleven fit.
- `CONTRIBUTING.md`: names of what the page stores in the browser, and working
  without storage.

## 2026-10-10

Board verification of the new upload path is still pending. The upload and
serial changes below were checked with the offline harness, which runs this
build's code against a modelled PAT monitor, and in Chrome against a fake serial
port, not on a real board.

### Upload and the serial link
- Every failure the page can detect now carries a short code in the terminal
  and the status bar (`Error U01`, `Error C04`, `Warning W01`, ...), so a report
  from the lab says where it stopped. The codes and what to do are listed in
  docs/hardware-guide.md and docs/lab-hizli-kullanim.md. Copy puts one line in
  front of the log: build version, browser, last code and last upload.
- Error C07 (added 2026-10-16): on Windows, when a Prolific PL2303 adapter (USB
  vendor 067B) is listed but does not open, the page says it is most likely
  the driver refusing the chip, not a busy port, and what to do. Several
  groups hit this in the lab on 2026-10-16; `chrome://device-log` showed
  `Failed to open serial port: FILE_ERROR_FAILED`.
- When some bytes of an upload got no reply, the terminal says how many
  (`Warning W02`) instead of leaving only `[!]` marks in the byte stream.
- Restored the segment prefix of the April 2026 build: every `C` and `G` of
  Upload and Run, and the terminal's G button, now send `C 0080:hhhh` and
  `G 0080:hhhh`. The prefix was added on 2026-04-09 while testing on a real
  board, after the monitor's segment was seen at FFFF following some resets. It
  was lost in the module split of 2026-04-11 and was missing until the
  2026-08-13 build, that one included. In the offline harness the bytes sent
  for an ORG 0100H program are again identical to that build's; for another ORG
  only the address digits differ.
- The terminal's T button sends `T 0080:` and the ORG of the last upload instead
  of always `T 0100`. G and T use the ORG of the last upload, not that of
  whichever program is open.
- Upload and Run assembles the code in the editor itself. With assembler errors,
  or from a tab that is not `.asm`, it sends nothing and says why.
- One job at a time on the line. Upload, G, T, Send and the console helpers share
  a busy flag; while it is set the Upload button shows `Uploading n/N` or
  `Waiting for PAT:` and is disabled, and the others refuse. Disconnect stops a
  running job at once. Leaving the page during an upload asks first.
- A program that keeps running after `G` is no longer reported as
  `--- G TIMEOUT ---`. The terminal says it is running on the board and asks for
  PAT RESET before the next upload, and the page reports `Board is back at PAT:`
  when the prompt returns. An `ERROR` line after `G` is reported as a failure.
- When the first CR LF gets no `PAT:`, nothing else is sent and the message says
  to press PAT RESET.
- The upload stops without `G` when the board leaves change-memory mode part way
  through (PAT RESET pressed, or an error).
- Serial line errors (`BreakError`, `FramingError`, `ParityError`,
  `BufferOverrunError`) no longer stop the read loop. They are printed in the
  terminal and reading goes on. Earlier builds stopped reading at the first such
  error while still showing "connected". That is the most likely cause of the
  "serial port error" reported in the October 2026 lab, but it was reproduced
  only offline. A lost link now disconnects with
  `Board link lost`, a port that cannot be opened gets a message naming the
  likely cause, and a write error stops the job.
- Trimming the receive buffer in a long session no longer produces false `[!]`
  markers or false aborts. The buffer is cleared on connect.
- Multi-ORG uploads wait 200 ms before each later `C`.
- `probeDisplay()` ends with EXIT again, as in the April 2026 build.

### Simulator
- Board mode: while a board is connected the debug panel is locked, with a banner,
  Step, Run, Reset and the speed menu disabled, and the header pill showing
  BOARD, UPLOADING or BOARD RUNNING. Connecting stops a running simulation and
  the Ports dialog is blocked. Disconnect or Simulate anyway unlocks; the next
  Upload locks again.
- Enter put 0DH and then a stray `E` (45H) into the keyboard queue read by
  `GETIN`. It now puts only 0DH.
- The PAT Display card starts open. Enter in the Memory address box does what the
  View button does.
- Running a program that uses the MUART timer or `WTNMS` below Max speed shows a
  hint in the status bar. The default speed is unchanged.
- `MOV mem,imm` dropped an explicit `DS:` on BP-based addresses, so on the board
  (SS=0F80, DS=0080) the byte went to the stack segment.
- The Current instruction card shows `(none)` before the first step instead of a
  dash. An emptied I/O log shows `No I/O activity yet.`, as it does on load.

### Editor and files
- The welcome screen, shown when no tab is open, has three buttons: New file,
  Open a file from this computer, and Start with assignment PA01. The Open
  dialog also accepts `.inc` files.
- Ctrl+Z acts only in the editor, and switching tabs starts a fresh undo history.
  Before, undo in one tab could write another tab's text into it. Ctrl+F also opens the find
  bar only from the editor.
- Explorer: a toolbar with New, Open and Download, a My files folder, per-row
  Rename, Delete, Download and Copy buttons, context menus, F2 and Del, and
  keyboard navigation that no longer captures Enter in the editor. Ctrl+S
  downloads the open file under its real file name.
- Clicking your own file in the tree no longer resets it to its template. Close,
  Close All and Close Others ask before discarding edits, and Close Others no
  longer reverts the active tab.
- Translate to ASM opens the generated `.asm` tab and assembles it there.

### How to use page
- A new page at `howto/`: a step-by-step guide in 57 cards, in Turkish and
  English, with screenshots and diagrams. It covers serial basics (RS-232, TX
  and RX, 9600 8N2), working in the simulator, uploading to the board (PAT
  RESET, a fresh `PAT:`, `C` and `G` with the 0080 segment and the address
  arithmetic), board mode and the error codes.
- The app header links to it as **How to use**. At a window width of 1024 px or
  less it is the first item of the overflow menu; on wider screens the overflow
  button is hidden, because Ports, Export and Guide are already shown.
- The TR | EN switch is remembered by the browser, and `?lang=tr` or `?lang=en`
  in the address picks the language. The page opens in the app's theme.
- **Present** (or the F key) shows one card at a time, full screen. The arrow
  keys, Page Up and Page Down, Home and End move between cards; on a touch
  screen, a tap or a sideways swipe.
- Speaker notes, in Turkish only, are shown when the address has `?notes`.
- The page ships its own fonts, Atkinson Hyperlegible Next and JetBrains Mono,
  under the SIL Open Font License 1.1 (`howto/fonts/FONTS.md`), so it looks the
  same offline.

### Appearance
- Larger type: no visible text is below 12px (it was 8px to 11px in places), with
  font fallbacks for Windows lab PCs. Checked text reaches a contrast of 4.5:1 or
  more in both themes. Header tooltips open below the buttons.
- Bumped the cache-busting query string in `index.html` from `?v=17` to `?v=18`.

### Documentation
- `docs/hardware-guide.md` and `docs/lab-hizli-kullanim.md` describe the new
  messages, the `0080:` forms, board mode, PAT RESET before every upload, and what
  to do after a serial port error. The READMEs describe board mode and the new
  shortcuts. The ISA guide and the hardware guide carry the April 2026 board notes:
  the `WRITE` call to the keypad display through `INT 28H` (not checked on a
  board), `KYDBUF`, and registers clobbered by `INT 28H`.
- Corrected the ERROR 30 explanation in the hardware guide. Loading at 0100H did
  not by itself make `G` run empty memory; the recorded cases were interrupt
  vectors set to the handler's ORG (pa28, pa29) and `G` to an ORG where nothing
  was loaded.
- `docs/KNOWN_ISSUES.md` now lists only open items, including what still needs a
  board and the pa26 vector that points at unloaded memory.
- The ISA guide, the READMEs and `docs/KNOWN_ISSUES.md` mark `TONE` (15H) and
  `NOTOFF` (16H) as simulator only. The PAT monitor does not support them; on the board the piezo is toggled
  through `UPORT1`, as the songs in `examples/scripts/` do.
- The hardware guide, the ISA guide and the lab handout add two more April 2026
  board observations. While the board is connected to the PC, `INT 28H` `WRCHAR`
  text goes to the serial terminal, not to the 7-segment display; a way to light
  the display through `KYDBUF` is still unconfirmed. The monitor resets the MUART
  ports on EXIT, so LEDs go off when a program exits.
- Dashes in UI text, log lines, comments, example headers and docs were replaced
  with colons, commas or parentheses. Ranges read `0 to 255`.
- Correction to the 2026-05-27 build: see the note under it below.
- Documentation pass of 2026-10-16. Apart from Error C07 above, the app's
  behaviour did not change and the release is the same:
  - `README.md` and `README.tr.md` brought up to date with the release, with
    new screenshots.
  - `docs/KNOWN_ISSUES.md`: lines the assembler accepts but encodes wrongly
    (shift and rotate counts other than 1 or `CL`, two- and three-operand
    `IMUL`, extra operands, `DUP`, binary literals, operator keywords,
    `BYTE PTR` on `MUL`, `DIV`, `NOT`, `NEG`, shifts and rotates) and the
    forms it rejects; the import and export limits; Run not recorded for Back;
    the Watch `DS:` form; the ignored PIC mask; the fixed peripheral inputs;
    IR0 and IR1 never raised; the fixed piezo tone; the simulator's SS and SP
    against the board's; the console-only Intel HEX path; two more items to see
    on a board; My files lost on a reload; the pa26 vector in the simulator.
  - `docs/hardware-guide.md`: a link to the How to use page, the browser
    requirement as the code checks it, the Intel HEX path's `G 0100` without a
    segment, what Copy copies, and the keypad item reworded.
  - `docs/lab-hizli-kullanim.md`: the same browser wording, a link to the
    Turkish How to use page, Back and Fwd, a greyed-out Device button told
    apart from an empty port list, the pa24 note, and My files lost on a
    reload.
  - `CONTRIBUTING.md`: the broken sentence about new instructions,
    `./tests/run.sh` in the pull request flow, the Turkish files, the Google
    Fonts request, the Ports dialog, and a release checklist of every place
    the version appears.
  - `tests/run.sh` now works from a path that contains spaces;
    `tests/README.md` says it needs a POSIX shell.
  - A new `examples/README.md`.
  - `index.html` has a description and Open Graph tags. `howto/index.html`
    loads `howto.css` and `howto.js` with `?v=18`.
  - `docs/figures/`: the memory map's stack and segment-end addresses (107F0H,
    107FFH, 10800H), the retired name PAT-286, the example count, C++ in the
    transpiler box, and the order of the interrupt and timer steps.
  - This file: the How to use page, the welcome screen, the note on versions
    and commits at the top, and notes on the 2026-05-27, 2026-06-03 and
    2026-08-13 builds.

## 2026-08-13

### Added
- The headless engine harness now ships in the repository as `tests/`, with a
  runner (`tests/run.sh`), a differential suite that checks results and flags
  against hand computed 8086 values, a pinned regression for every defect fixed
  in this release, and a suite that assembles and runs the whole example corpus.
- Added screenshots to the README.

### Changed
- Renamed the project to **workbench86**, "the bench for the
  DIGIAC 2000 lab trainer". This retires the earlier names used during
  development: "PAT-286 Workbench", "PAT-286 Virtual Lab" and "RealMode
  Workbench". Hardware names are deliberately untouched: the DIGIAC 2000
  board, the PAT ROM monitor, the `PAT:` serial prompt, `PATCALLS.INC` and the
  PAT RESET button belong to the trainer, not to this tool, and keep their
  names.
- Bumped the cache-busting query string on every `<link>` and `<script>` in
  `index.html` from `?v=14` to `?v=17`. It had not been touched since before
  the 2026-05-27 build, so returning visitors kept being served the older
  cached files after the 2026-05-27 and 2026-06-03 deploys.
- Renamed `examples/pratikler/` to `examples/assignments/` (28 programs), with
  the matching paths and category values in `examples/manifest.json` and the
  references in `app/files/tree.js` and `app/main/editor.js`.
- Translated the remaining Turkish content in the code, the code comments and
  the example programs to English. `docs/lab-hizli-kullanim.md` stays in
  Turkish on purpose: it is the quick-start handout for the lab students who
  use the tool.

### Fixed
Engine and assembler defects, each reproduced with a headless harness before
being fixed:

- Segment register `PUSH` and `POP` (`PUSH ES/CS/SS/DS`, `POP ES/SS/DS`) were
  missing entirely, which broke one of the shipped example programs.
- The reverse debugger could not undo the first write to a memory page that
  was still clean when the snapshot was taken.
- A pending IRQ with no installed vector was dispatched anyway: it pushed a
  return frame onto the stack and cleared the interrupt flag permanently.
- `SBB` computed the wrong borrow when the subtrahend plus the incoming carry
  overflowed the operand width.
- An undefined label whose name looked like a hexadecimal number was silently
  resolved as a number instead of raising an unknown-label error.
- The start-of-conversion edge detection for the ADC was dead code, so the
  converter never went through its busy cycle.
- Shift and rotate instructions never set the overflow flag.
- `DIV` and `IDIV` silently truncated an out-of-range quotient instead of
  raising a divide error.
- Mnemonics served by the no-operand table silently discarded any operands
  written after them. `RET 2` became a plain `RET`, so the stack was not
  adjusted on return; it now assembles to `C2 iw`, and `NOP 5` is an error.
- The Intel HEX upload path emitted a single record whose length field
  overflowed past 255 bytes.

User interface:

- `app/ui/resize-handles.js` read the grid column widths from
  `getComputedStyle` before layout had settled, got no usable value and fell
  back to its minimum constants, so a fresh visit rendered the three panels at
  200px each and left most of the window empty. The initialiser now measures
  the container and sizes the columns to fill it, keeps the proportions the
  user has dragged, and refits on window resize.

### Documentation
- `README.md` is now bilingual: English in `README.md`, Turkish in
  `README.tr.md`.
- `docs/ANALYSIS.md` deleted and replaced by `docs/KNOWN_ISSUES.md`. The old
  file was an internal self-assessment whose summary table claimed zero
  serious bugs. The defects listed above show that the claim was wrong, so the
  document was replaced by an honest list of what is fixed and what is still
  open, with no severity scores and no metrics.
- `CONTRIBUTING.md` updated for the new name and the current source layout.

## 2026-06-03

### Changed
- Renamed the project from "PAT-286 Workbench" to **RealMode Workbench**. The
  former name reused the trainer's local lab designation ("PAT"); the new name
  describes the tool itself, a browser-based 8086 real-mode workbench.

  Correction recorded in the 2026-08-13 release: this entry originally stated
  that the live deployment moved to the site root
  (`https://natozenbilek.github.io/`). That move never happened. The deployment
  has stayed in its subdirectory,
  `https://natozenbilek.github.io/workbench86/`, and the in-page "natozenbilek"
  link still points one level up to the site root.

### Fixed
- **`TEST r/m, r` (opcodes 0x84 / 0x85)** were produced by the assembler but had
  no branch in the execution dispatcher, so a register-to-register `TEST`
  (e.g. `TEST AX, BX`) fell through to the "Unknown opcode" fault and halted.
  Added the handler in `core/cpu/exec.js`: it ANDs the operands, sets the logic
  flags (SF/ZF/PF, clears CF/OF) and discards the result, matching the 8086.

### Documentation
- The paper under `docs/paper/` rewritten: removed unsubstantiated
  classroom-deployment figures (the system is presented as an engineering
  contribution, with no claims from a controlled study); corrected the host
  department; added cross-institution motivation (Hacettepe Computer and
  Electrical Engineering, Istanbul Technical University, and an independently
  built emulator of the same board at the Lebanese American University) with
  references. Final length 9 pages.
- The appendix under `docs/paper/` cleaned for layout: zero overfull boxes,
  no undefined references; 42 pages. Both PDFs recompiled.

  Note recorded in the 2026-10-10 release: the paper and the appendix are kept
  outside the public repository, which has no `docs/paper/`.
- `README.md` updated for the new name and a note that the debug panel is live
  only in the simulator (it does not mirror a program running on the physical
  board after **Upload and Run**).

## 2026-05-27

### Removed
- `app/peripherals.js` (167 LOC). The SVG "applications module" panel was
  defined but never wired into `index.html`; the script tag, the host
  container element and the entry-point invocation were all absent, so the
  panel was invisible in production for the entire history of the project.
- `styles/peripherals.css` (77 LOC). Stylesheet for the removed module.
- `renderAppModule()` and `updateMotor()` from `app/render/io.js`
  (195 LOC reduced to 52). Both functions targeted DOM elements created by the
  removed SVG module.
- `motorAnimLoop()` and `motorAnimFrame` from `app/main/editor.js`. The
  animation loop only called `updateMotor()`, which is gone.
- `toggleObject()` and `toggleOptical()` from `app/main/sim.js`. UI hooks
  that were only callable from the removed SVG buttons.

### Changed
- `potChanged()` in `app/main/sim.js` made null-safe; it now no-ops if the
  slider element is absent.
- `index.html`: removed the orphan `<link>` to `styles/peripherals.css`.

### Preserved
- The peripheral state variables `motorDacVal`, `diskPulses`, `motorAngle`,
  `potValue`, `objectNear`, `opticalBlocked`, `piezoOn` and `piezoFreq`
  remain in `core/io/state.js`. The read and write handlers in
  `core/io/ports.js` continue to consult them; they sit at their reset
  values until a future UI re-introduces controls.

### Added
- The paper under `docs/paper/` (revised, 4 pages).
- The appendix under `docs/paper/` (12 + 7 = 19 sections).
- `docs/paper/*.pdf` (compiled PDFs of both).

  Note recorded in the 2026-10-10 release: the paper, the appendix and their
  PDFs are kept outside the public repository, which has no `docs/paper/`.
- `docs/figures/fig1_architecture.svg`,
  `docs/figures/fig2_memory_map.svg`,
  `docs/figures/fig3_exec_pipeline.svg`.
- `docs/ANALYSIS.md` (internal audit report; removed again in the 2026-08-13
  release).
- `LICENSE` (MIT).
- `CHANGELOG.md` (this file).
- `CONTRIBUTING.md` (contribution guidelines).

### Verified
- All distributed example programs
  (`examples/{pratikler,demos,hardware,scripts}/*.asm`, the first of these
  folders renamed to `assignments` in the 2026-08-13 release) re-assembled and
  re-executed on the 2026-05-27 tree without modification.
- Hardware bridge re-validated against the reference PAT-286 board over
  the 9600 8N2 serial line (both `uploadHexAndRun` and `uploadViaC`
  paths).

  Correction recorded in the 2026-10-10 release: there is no record of this
  board check. The 2026-05-27 tree carried the serial code of the build before
  it, and `uploadHexAndRun` has no caller in the page, so the HEX path cannot
  have been exercised from the user interface. Do not rely on this entry.
- Browser matrix: Chrome 121, Edge 121, Firefox 124 (sim only),
  Safari 17.4 (sim only).

## Before 2026-05-27

Incremental development versions reflected in the `?v=N` query strings
appended to script and stylesheet `<link>` tags in `index.html`. Each
version corresponds to a deploy of the static directory. Highlights:

- Last, a feature freeze ahead of the audit; rich debugger panel with ten
  collapsible cards; tab-aware editor; command palette; WebSerial bridge with
  two upload paths; transpiler accepting C / C++ / Python / Java / Go subsets.
- Before that, incremental UI polish (resize handles, keyboard navigation, ARIA
  roles, breakpoints in line gutter, execution-trace ring, snapshot-backed time
  travel with 500-entry history).
- Before that, assembler hardening (fixed-point convergence for forward jumps,
  segment-override prefix detection, full ALU immediate group,
  DAA/DAS/AAA/AAS/AAM/AAD); peripheral simulation (DC motor with encoder, piezo
  via WebAudio, ultrasonic pair, potentiometer ADC, optical link, programmable
  timer with IRQ2).
- First, the initial assembler-and-simulator skeleton; MUART port range `0x80`
  to `0x9E`; INT 28H PAT monitor calls; ROM-monitor-compatible upload path over
  serial.
