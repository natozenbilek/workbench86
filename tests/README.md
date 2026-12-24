# Tests

The engine runs outside a browser. `tests/run.sh` concatenates `tests/stubs.js`,
the engine's files in the order `tests/engine-files.txt` lists them,
`grader/runner.js`, `grader/check.js`, `app/render/markdown.js` and
`app/files/paths.js`, and executes the result, so the assembler and the CPU can
be driven without a page, a DOM or a device. The grader (`grader/grade.js`)
reads the same list.

```bash
./tests/run.sh            # every suite
./tests/run.sh engine     # one suite
```

Each suite prints a JSON summary with its `total` and `failed` counts. The
exit status is non zero if any suite reports a failure.

`run.sh` is a POSIX `sh` script. `node` is used when it is on the PATH.
Otherwise the script falls back to `osascript -l JavaScript`, which runs
JavaScriptCore and is present on any macOS install. On Windows, run it from
Git Bash or WSL with `node` on the PATH. On GitHub, `.github/workflows/test.yml`
runs the same script with `node` on Ubuntu for every push and pull request.

## Suites

`assembler.test.js` is a differential check of the assembler against NASM, an
independent assembler. Each row is one source line and the bytes NASM 3.02
gives for the same instruction (`bits 16`, `cpu 286`), or `null` where the line
must be an error: shifts by a count, the `IMUL` forms, operand counts and sizes,
`DB` and `DW` with `DUP` and `?`, the number forms, MASM operators and their
precedence, undefined names, `IN` and `OUT`, and the ways to write a memory
operand. Where NASM picks another encoding of the same instruction, the row keeps
the bytes workbench86 has always produced and names NASM's. Rows marked 'kept as
before' differ from NASM on purpose: there workbench86 keeps what it always read
(`0100` and `1B` are hex, values wrap at 16 bits, `/` is JavaScript's division),
so that a program that assembled before gives the same bytes. The suite ends with
whole programs: labels after `DUP` and `?`, forward references, a label defined
twice, 1,000 short jumps forward, which take more passes than the 8 the
assembler stopped at before, 20,000 jumps to the next line, 12,900 `JZ` each
past a `JMP` to the end, a program with two layouts in which no label moves,
one of them with a jump out of reach, a typo, which must give its own error
alone, a program whose eighth pass already gave the right bytes, which must
keep them, and a label that moves back and forth from one pass to the next,
which is an error. Before this suite existed the assembler turned many such
lines into wrong bytes without an error; a new line form gets a row here.

`assemble-source.test.js` checks `assembleSource(src)`
(`core/assembler/parser.js`), the assembler without the side effects of the
Assemble button: it returns the errors with their lines, the bytes, the labels
and where each name is defined, and loads nothing. The sources are the example
programs, two short programs with DW lines (no example has one), and 36 broken
copies of each, made with a fixed seed: lines deleted,
doubled or swapped, a label renamed or defined twice, a wrong line put in, an
`END` in the middle, a line just under or over the limit of 4,000 characters.
Before each call the loaded program has run a few steps, and around the call
every name the engine declares at the top level (read from its files, so a new
one is watched too) must keep its value and contents; memory is sampled on every
call and read in full on every 25th. Under JavaScriptCore, which is much slower,
every third source is tried. Then Assemble on the same source must show the same
errors and red lines, or load the same bytes into memory, labels and names and
clear the red lines; a failed Assemble must keep the program loaded before it
and change only the names, the red lines and the log. The suite pins 21 error
messages as the code before `assembleSource` gave them, and checks the table of
where names are defined (labels with and without a colon, `EQU`, `DB` and `DW`
names, small letters; not a name after `END`), that an exception inside
still puts back the two globals the expression code reads, and that `INCLUDE`
takes `PATCALLS.INC` exactly: `INCLUDE OTHER.INC` and `INCLUDE
PATCALLS.INC.BAK` give the same error.

`patcalls.test.js` checks Cmd+click and Ctrl+click in the editor without a
page: the text of the read-only PATCALLS.INC (built-in) tab
(`app/editor/patcalls-inc.js`) and the rules of where a click goes
(`app/editor/symbols.js`). The text must name each name of the engine's
`PATCALLS` table once and nothing else, fit in lines of 72 characters, and
assemble to the value the table gives each name. The rules are tried on a small
program: a name used before and after its definition, one defined twice, a
label on the same line, a PATCALLS name and the program's own name of that
spelling, `INCLUDE` (with `PATCALLS.INC.BAK`, another file), comments,
strings, numbers and `$`. Then, on the example
programs and copies of them with a label defined a second time, the line chosen
for every jump, `CALL` and `LOOP` to a name must be the one whose address the
assembler put in the bytes.

`editor.test.js` checks what the editor and the ISA guide say against the
engine. It loads `app/highlighter/constants.js`, `render.js`,
`app/editor/tooltips.js`, `app/guide/data.js`, `app/editor/patcalls-inc.js`
and `app/editor/symbols.js` with one direct `eval`. `ADC`, `SBB`, `PUSHA`,
`POPA`, `LAHF`, `SAHF`, `LOOPZ` and `LOOPNZ` must assemble, be in the
highlighter's list, have a tooltip and be in the guide's instruction tables,
and Cmd+click on one must go nowhere. Every mnemonic of the list that the
assembler takes must have a tooltip, and every tooltip must be for a word of
the lists. The guide must not name a Port Monitor or memory-mapped I/O; its
segment registers must be as `resetCpu286` and Assemble set them; each of its
`INT 28H` rows must carry the number `PATCALLS` gives the name and say Not
implemented exactly when `handleInt28` reports the call as `unhandled`.
`charAtColumn` and `columnOfChar`, which turn the pointer's column into a
character and a character into its column, are checked by hand with tab sizes
8 and 4, and both ways round on 300 lines made with a fixed seed with sizes 2,
4 and 8; that the
pointer and the tooltip call them is read from `features.js`.

The completion is `ghostCandidates` of `app/editor/features.js`, run here
with the lists above. `AD` must give `ADD`, `JN` `JNC` and `STO` `STOSB`;
every word of the lists and the five directives that start a statement must
be reachable from a prefix of it, with `Alt+Down` where it is not the first;
`Alt+Down` and `Alt+Up` go round the list and do nothing after the caret
moved; `O` must not offer `OFFSET`.

The same suite holds the editor to the assembler's vocabulary. `JNA`, `JNAE`,
`JNB`, `JNBE`, `JNG`, `JNGE`, `JNL` and `JNLE` must give the bytes of their
twins, be coloured and have a tooltip naming the twin. Every word the
highlighter colours as an instruction or directive must be one the assembler
takes, and every one it takes must be coloured; `MOVS`, `STOS`, `LODS`, `CMPS`,
`SCAS` and `SEG` must be plain exactly where the assembler refuses them, which a
table of places checks against the assembler itself (a label, the name of an
`EQU`, `DB` or `DW`, `SEG` in an operand and as a jump's target), have a tooltip
saying what to write there, not be completed and not be a Cmd+click target. A
tooltip that gives a number of cycles must give `clocks286`'s (only `NOP` does).

The guide is read against the engine row by row: each instruction it writes must
assemble; the timer must count down, raise INT 25H once and stay at 0, and not
count with `UIRQEN` bit 0 clear; Assemble must stop it and clear a pending
request, as the segment note says; the encoder bit's period at FFH and 0BH, Port
2 with RD high and low (the example value 02H leaves the piezo off) and PA19's
order of steps; the potentiometer, the optical sensor and the ultrasonic
receiver must read what the guide says; the clock select and the mask must
change nothing, a read of `UIRQADR` and `20H` to 40H must clear every request,
`IN` and `OUT` with AX must move one byte to the port DL names, `TF` must not
trap, `HLT` with no timer must stop the program, and the `HLT` row and tooltip
must say that the timer wakes it only with its vector set; `TEST` with memory
and no `PTR` must be a word, `INCLUDE` of another name an error, and `TONE`,
`PUSHA`, `POPA`, `UCRREG1` and `UTIMER1` said one way in the guide, the tooltips
and PATCALLS.INC (built-in); every conditional jump and every `REP` form it
names must be one that assembles. Its PA note is checked against the manifest,
its run buttons against `index.html`, and its shortcut table must be the one in
`docs/manual.md`,
cell by cell, and the "?" sheet's rows the guide's. The How to use page's folder
counts must be the manifest's. The tab helpers of `app/main/editor.js`,
`app/ui/search-replace.js` and the reading of the CSS `tab-size` must take the
editor's tab size, with no stop of 8 written in.

The breakpoints of `app/main/editor.js` run on a page of plain objects, two tabs
over one stored list, with the storage event between them. Where they go when
the text changes is `linesFollow` (`app/editor/analysis.js`), checked on
hand-made edits (lines added above, a line edited or deleted, a paste, Replace
All, an Undo that changes two places, a line moved past a blank one) and on 300
random edits that only add or only delete lines. Then: a breakpoint set in one
tab drawn in the other; a rename in either order; a copy, a duplicate and the
copy an edit of an example makes; an example edited while files are not kept; a
folder change read in two tabs; a folder let go and bound again, in the same tab
or the other, with the file changed or not; a delete; Open over a file; a late
restore; storage full; a file deleted in the other tab; a text not yet there; a
breakpoint set in one tab while the other has typing not saved; a file that is
not `.asm`; `F9`; the cap of 50 files and what the storage holds read with care.
`bpProgram` and `lineNow` are checked on a text changed after Assemble, a line
moved, the reviewers' moves, cut and paste and copies, an Assemble again and
another file assembled with the same text, and on 300 random rounds of edits
that also move, cut and paste and copy lines: a Run must stop at the instruction
of each line drawn, and nowhere else. The same holds on 200 rounds with Undo and
Redo, in one tab and in two that share the text as it is saved, on a line
brought back by Undo, 300 lines deleted and brought back, and lines brought back
in another order. Translate to ASM (`core/transpiler/`) must translate a line
only when the assembly does what it does (numbers, characters and variables as
values, a value that does not fit in a byte, an octal number and a shift above
31 left out; `main` alone, with comments, strings, docstrings and `#if` parts,
braces in strings and initializers, and an `import` counted; an `if`, an
`else` and a loop with a condition left out with their body, in
braces, without and by indent; a delay of more than 504 ms; a seventh variable),
list the lines it left out, say when a file has no `main`, move the breakpoints
of the file it replaces, and give a program that assembles for every built-in
sample; the Watch list must come back, refuse a 17th row with a word in red that
keeps the banner, name its remove buttons, and be named above the editor when it
cannot be kept. Last, each call the page makes to these pieces (the file hooks,
the pointer's column, `F9`, the palette, the live status bar) is read from the
file it is in, and so is the `autocomplete="off"` that keeps the browser from
putting back the speed box and the Memory address box after Back.

Against the files before this release the suite stops at its first lines, which
read a list those files do not have (`HL_KEYWORDS_LATER`). Changes that each
undo one fix of this release were made one at a time on a copy, with scripts
outside the repository. Of the builder's 247, 228 still apply to the code: 226
fail at least one check of the suites they touch, and the other 2 change nothing
a user can see (one is a shortcut, one gives the same program). The 19 that no
longer apply were written again for the code that replaced theirs, and are among
the 228. Two reviewers wrote 65 apart. Of the 34 of the first, 32 apply and 29
fail; of the 31 of the second, 24 apply and 17 fail. Each of the 10 left is one
its reviewer found changes nothing a user can see, and the 9 that no longer
apply were written again in the builder's set, where they fail.

`engine.test.js` has two halves. The first is a differential check of results
and flags against hand computed 8086 values: shift and rotate overflow, BCD
adjust, signed and unsigned multiply, signed compare, string moves with the
direction flag set. The second half pins defects that differential testing
found and that are now fixed, so a regression fails the suite instead of
passing quietly. Among them: the borrow `SBB` produced when the subtrahend
plus carry overflowed the operand width, an out of range `DIV` quotient being
truncated instead of faulting, an undefined label resolving to a hex number
rather than raising an error, the reverse debugger failing to undo the
first write to a memory page that was clean when the snapshot was taken, and
`POPF` and `IRET` loading bits 12-15, 5 and 3 of the flags word they pop,
which the 80286 keeps at 0 in real mode, the last program's timer and pending
interrupt running on after Assemble and Import, and `HLT` waking for a request
whose vector is not set. The keyboard queue must take a
printable ASCII character as its code and Enter as 0DH alone, and nothing else:
no control character (Safari on a Mac can name Shift+F10 `\u0010`), no DEL, no
letter outside ASCII (`ı` gave 31H), nothing with Ctrl or Cmd held (Ctrl+Enter
is Assemble) though AltGr's `@` goes in, no Alt+Enter, and nothing while the
focus is in a text box or the speed list or a menu is open.

The last block of `engine.test.js` checks that an expression is read, never
run: no call form calls a function, also one built from quotes and brackets
with no name in it; nothing is assigned and no property is added to `Object`
or `Array`; a name of the page or of JavaScript and a BigInt are errors; and
`X EQU ++Math` leaves `Math` alone.

`examples.test.js` walks `examples/manifest.json` and requires every program to
assemble and then execute without reaching an unknown opcode or an
unimplemented path. Programs that end in a deliberate infinite loop are cut off
at the step cap of 100,000 instructions, which is not a failure. A program
added to the manifest is picked up without any change to the suite. This is
the practical regression check: a change that breaks encoding or dispatch shows
up here immediately.

`markdown.test.js` checks the reader behind the read-only view of a `.md` file
(`app/render/markdown.js`, which `run.sh` loads with the core files because it
uses no DOM). A `<script>` or other HTML in the file must stay text, `javascript:`
and `data:` addresses must not become links, a quote in an address must not
leave the `href`, and headings, nested lists, tables with their alignment, code
blocks, bold and italic must come out right. Input made to hang it (thousands of
nested quotes, a 16,000 character heading, long runs of `[`) must finish within
three seconds, and short table rows get at most 10,000 empty cells in all.

`html.test.js` checks the page code that takes text or names from a file or a
program. The highlighters of the six file types, a line the check while
typing marks, and the Memory card's ASCII column must write a line of a file,
or a byte a program assembles or puts in memory, as text, never as a tag, and
the escape must cover quotes. The coloured layer must keep U+0000, which the
HTML parser drops, also between the two halves of an emoji. A file name or a
watch such as `constructor` must not be found among the examples or the
labels. The suite reads `app/highlighter/constants.js`,
`app/highlighter/render.js`, `app/panels/display.js` and `app/examples.js`,
which touch no DOM when they load, and runs them after the engine in one
`eval`, with the few DOM calls they make answered by plain objects.
`fileLabel`, `evalWatch` and `getFileIcon` it takes alone from
`app/files/core.js`, `app/editor/features.js` and `app/files/tree.js`. It
also checks that a Markdown document past its share of pattern work shows the
rest as plain text, and times 250 lines that end in two spaces after a long
run of spaces: they must render in under 5 s, and in at most four times the
time of the same lines without the two spaces, and 0.2 s (both take 0.2 to
0.3 s in osascript, under 10 ms in node). A zip is read once for each place
in it and at most 1,000 entries and 300 MB of it (an entry costs its packed
size when that is more), a compressed file is unpacked no further than the
size it claims, the page gets its turn every 50 ms, and a note says why the
rest was not read; `zipRead`, `zipData` and `zipAdd` run without their
awaits, on entries and a clock the suite makes up.

It also reads the files a release shows itself in. The day it went live
(`WB_DATE`, `app/serial/core.js`) must stand in the changelog, the READMEs, the
manuals, the How to use page and the note above the editor, no version number may
be seen in them, and every `?v=` must be the number of the release. `index.html`
must preload its scripts, in the order it runs them, above its Content Security
Policy.

`paths.test.js` checks the paths of My files' folders (`app/files/paths.js`,
which `run.sh` loads with the core files because it uses no DOM). A file is
keyed by its path: the folder, the name and the extension must come from the
right parts, old names with an empty part show without it, and case (`ı`, `I`,
`İ` and `i` as one letter; Windows has the first three) and accents written
apart (NFD, from macOS) are one name. A typed name must lose its spaces at the
ends and its invisible characters, and must be refused where Windows cannot hold
it: a reserved name (`CON`, `aux.asm`, `COM0`, `CONIN$`, and `nul .asm`, which
Windows before 11 opens as NUL), a character such as `:`, a name or path too
long (with the `.asm` the box adds counted), more than 8 folders. A name from a
zip that cannot be kept is changed the same way every time (`aux.asm` becomes
`aux_.asm`, `nul .asm` becomes `nul_ .asm`), in time that grows with the name's
length, not its square (a run of 200,000 dots inside a name, which took 26 s,
must take well under a second), and moving a folder must find two files that
would get one name. The name a download and a zip give a file must
have an extension and be one Load files from a zip takes back (`x.` is `x.asm`,
`.hidden` is `hidden.asm`). Folders that are one on Windows and macOS but
spelled apart must take one spelling: the one the browser's folder list has
first, else the one most files are in (files in deeper folders count), then NFC,
then the one that sorts first; each level on its own.

`problems.test.js` checks what the Problems tab under the editor shows
(`app/editor/problems.js`). It loads `app/editor/analysis.js`, `problems.js`
and `app/panels/bottom.js` with one direct `eval`, on a page made of plain
objects: the button at the right of the tabs is one of them, and the test
reads its text. The drawing, the keys and the terminal beside the tab are
checked in a browser. A row is one message, "Line n: message", the rows go in
the order of the lines and the messages of one line keep their order; the
tab's label and the name a screen reader reads carry the count, and a file
that is not checked (the check off, not an `.asm` file, too long, not checked
yet) has no count and a line that says why. On the example programs and four
broken copies of each, with a fixed seed, the rows must be the lines of the
Assemble banner, put in the order of the lines, and their count the one the
button shows: after a check, while a line with an error is being typed (its
errors wait, on the button and in the list), after the check of the typed text
and after a line added at the top, before the next check. With Check while
typing off, the list must wait for Assemble and then show its errors, with a
note that says where they come from; their rows must move with lines added
above, the error of a line changed since must leave, an error between two
places changed in one step (an Undo, Replace All) must stay, a row's message
must be hidden when the text changes with no typing, and another tab must show
none. An `.inc` tab is not checked while typing and lists Assemble's errors
the same way; the lines updLn marks red are the rows' lines, and an Assemble
refused in a `.md` tab leaves them. On 400 random edits, the lines `liveSame`
keeps must be the same texts, in order, as many as the longest common part of
the two texts. With the check off and every error's line changed since, the
tab must show no count and the list must say to Assemble again, not that there
is no error. With the check off, after an edit, the pointer on a red number
and `F8` must give the last Assemble's messages at their lines now, and an
Undo back to its text must bring all its rows back. The banner of an Assemble
must go at the first edit of its file, the check off too, and when another
file comes to the front, also in a file closed and opened again, but not a
message that took it since (Go to Definition's); a refused Assemble's (a `.md`
tab) must go when another file comes to the front, and at its own file's first
edit with the check off too. The status bar, its tooltip and what a screen
reader is told must say how many errors and the first, also under an Upload's
A02 line, while the banner keeps the whole list; one error is told as it is. A
screen reader is told in one polite live region, which `errorSayTo` picks: the
status bar where index.html makes it one, `#errorSay` (a status) otherwise.
The line is told once, emptied when the banner goes (its ×, which gives the
editor the focus back; the errors gone; an edit; another file, or none, in
front) and told again at the next Assemble; A02 is told once. This uses `sLog`
and the banner's helpers of `app/render/core.js`, with the 30 ms timers run by
the test. Another tab's change far from the cursor must leave the errors of
the cursor's line; typing on it hides them, also after the check, and when
another tab adds a line above it, the typed line stays hidden and the error
now on its old number shows. A change reaches the cursor's line at its ends: a
Backspace at its end, its first character deleted. The Tab stop must come back
to its error when the error's row comes back, also after a change too large to
follow, and not take a line wanted in another tab; a click and the button take
a want away. A row pressed while another tab changes the text must go to its
error's line now, and nowhere when that line changed. A rename, an example's
copy and a delete must carry or drop the rows, the red numbers, the Markdown
view and the Tab stop's text, and the banner; `fileKeyFollow`,
`fileViewsFollow` and `fileKeyForget` are taken from `app/files/dirs.js`,
`copyOnEdit` from `app/files/save.js`. With no file open, Assemble must say to
open one and leave the program loaded, Upload must say A01 and Reset must
start the program loaded again without an Assemble, or say that none is loaded
(`doReset`, `resetLoaded` and `assembleForUpload` are stand-ins that answer as
the page's do); each message must stay while no file is open and go when one
comes to the front. `F8` must say "No errors", "Not checked while typing" (a
file too long, no Assemble) or "No errors marked" (the check off, a clean
Assemble), and in a file too long it must go to the Assemble's errors.

`timing.test.js` checks the 80286 clock count behind the Cycle and Time
readouts (`core/cpu/timing.js`). First, the instruction length it decodes must
equal the length the assembler gave to every instruction of every example
program; the count needs it for m, the bytes of the next instruction after a
transfer. Then small programs are stepped and the clocks of each instruction
are compared with counts added up by hand from the real address mode column of
the 80C286 datasheet (Renesas FN2947, pages 51 to 62): register and memory
forms, the extra clock for base + index + displacement, shifts by CL and by a
count, `REP` strings including a zero count, taken and not taken branches,
transfers to the very next instruction, `CALL` and `RET`, `INT 28H` with the
time `WT1MS` and `WTNMS` wait, and a hardware interrupt. It ends by checking
that a snapshot restores the counters and that Assemble resets them.

`grader.test.js` checks the grader (`grader/`) on its eight example
assignments: five on memory and registers, three on the board with a timeline
of events (PA19, PA24, PA28). Each teacher's solution must pass its own test,
and the bare skeleton must not. Each program in `tests/grader/programs.json`
must get the result listed for it: 42 mistakes made by hand are caught (wrong
result, no end, a fault, an assembler error; 17 of them on the board's
devices), 10 programs that are right another way pass, and 4 mistakes these
tests cannot catch pass, each with the reason in its `what`. A program marked
`timing` differs from the solution mainly in its timing, and is `right` or
`wrong` on the board: the suite counts the right ones that fail (false fails of
the time tolerance, 0 of 5) and the wrong ones that pass (false passes, 2 of
5). The suite also checks that a seed gives the same inputs, that a failing
input is made smaller (the signed compare of PA10 down to 80H), that a broken
test definition or timeline is refused with a message, the runs with random
registers and the bytes after an output, IR0 and IR1 with and without an end of
interrupt, with a mask and with priority, an object near and far (PA17), a
port's value from the timeline, and a timeline too tight for its own solution.
Each bug a review found has a check on the program that showed it, and that
check fails on the code before the fix: requests of the timeline and the
timer's waiting together (none is lost at an end of interrupt), a request right
after a `HLT` on 150 seeded timings, a `HLT` that a key, the pot or a masked
request does not wake, the instruction after `STI`, the initialization words to
42H, the timer counting during a `HLT` (PA28 with 65H), an empty vector, the
display read after `until`, the cap on instructions and on a list, a run that
stops at a count of 50,000 writes within 10 s, `count` without a timeline, two
tests sharing a cache, DF kept for a copy without `CLD`, an answer that comes
before its event (PA23), the first duration off named before a change too many
(PA24's reversed keys), and the message for a timeline with no `until`. Later
checks added: a request whose vector is empty that held the ones below it,
random trials that try other registers when a test has no inputs (seeds 1 to
6), an answer to the wrong key counted from an earlier event (PA23), the CSV's
first duration counted from the start, the floor's warning for a tone an octave
low, a run of 2-clock instructions that reaches the end of its run, and an
`until` too long for 10,000,000 instructions; random trials that take the
cases' `until`, a `steps` that lets a 1 Hz counter in `WTNMS` run for seconds,
and the floor the warning suggests; an answer much sooner after its event than
the solution's (a counter that does not wait for the key), and a `steps` under
what `until` needs, with the warning and the student's feedback; a note instead
of a warning for `steps` with an `until` of 5 s; `react` the test must give, a
reaction anywhere within it (programs that read the keypad at once and every 30
and 90 ms pass where the solution reads it every 60 ms, every 110 ms fails), a
deliberate delay of 200 ms (forgetting it, or waiting 140 ms, fails), and the
refusals of events closer than `react`, of an event between another and its
answer, and of an answer in about `react`; the event answered by a solution
that ends on a later key, with no `until`, and what a refusal says to do: a
solution that polls and then waits cannot have its wait graded, one that only
polls needs `react` of at least 67 ms, a timed wait in about `react` gets the
values above and below it, and a 1 s wait after a look every 50 ms needs at
least 50 ms; a `react` under the solution's polling interval refused, as where
the event falls between its looks moves its answer by more than `react`: the
poll-then-wait solution at 40 and 20 ms; one that only polls, at 40 ms, where
the message asks for 62 or 67 ms, which are accepted; and the 1 s wait after a
look every 50 ms at 40 ms, where it asks for 50 ms, which grades the wait. And
the tests that stay accepted: sheet 3 with the sensor read all the time and
`react` 5, or every 50 ms and `react` 60 (at 20, too tight, the message asks
for 50 ms), a timed wait with `react` 5, and PA23 with `react` 20. Then a line
that blinks every 60 ms on the output that answers keys: at 62 and 200 ms the
answer may come on the other side of the blink, at 20 ms the time between them
changes by more than the tolerance allows, and all three are refused with what
to do (its own mask or port); the blink on an output of its own, where 20 ms is
refused with 67 asked for, and at 67 programs that look at other times pass;
the same on 1 ms ticks, a blink at tick 15 of every 100 and the key looked at
every 20 ticks: a key at 10 ms refused at 25 for the order, one at 30 ms for
the time between, at 5 with no `react` suggested as 22 is refused too, and with
the blink on a mask of its own programs that look every 1, 5 or 20 ticks pass;
a deliberate answer after such a blink (a count of 100 ticks started by the
key), refused, as there is no earlier event to queue behind and the answer is
not taken as queued, and with the blink on a mask of its own accepted, where
programs that look every 1, 5 or 20 ticks pass and one that counts 60 fails;
two keys with jobs of their own on one mask, the second key's answer (a count
of 200 ticks) after the first key's line goes off, refused, as that answer
moves with the second key and is not taken as queued, and with masks of their
own accepted, where programs that look every 1 or 20 ticks pass and one that
counts 100 fails, and the same with the second count started only after the
first key; an answer when an earlier key's job ends (a key during a 50-tick job
answered 2 ticks after it ends), accepted on one mask, as it stays where it is
with its key later and is taken as queued, where programs that look every 1, 5
or 20 ticks pass and ones that wait 17 ticks or not at all fail; PA23's queue
on 1 ms ticks with a blink at tick 80 between the first pulse and the queued
one, refused, and with masks of their own accepted, where programs that look
every 1, 5, 10 or 20 ticks pass and ones that forget the queue or wait 30 ticks
fail; an LED shown at the 200th tick of 1 ms if a key came before, accepted at
20 and 60 ms with the warning for keys after it and, at 150, refused with the
values around it; PA23 with S at 10 and 25 ms and `react` 20, accepted, as its
answer to the second S, queued behind the first tone, is timed from the change
before it; a count of looks written after the key, which the probe cannot
follow, accepted with the warning; a solution that looks once a second, whose
answer moves past `until`, refused at `react` 100 with 1002 asked for, which is
accepted (with `steps`), and one whose next look is past the longest run,
accepted with the warning; the timeline too tight for its own solution, which
with the event away from a look is refused only for its polling, and accepted
with the 7 ms asked for; the `react` a refusal suggests counted from the
changes that answer events only (with keys at 66 and 133 ms and the blink on a
mask of its own it asks for 32 ms, not 108, which would put the keys closer
than `react`) and never one the solution's own runs fail (a key at 62 ms with
the blink at tick 52 on the same mask suggests none, not 12 ms, where the
solution is too tight for itself); and every `react` that ten refusals suggest,
accepted.

`grader-cli.test.js` runs `grader/grade.js` on a folder of submissions made in a
temporary folder: names with Turkish letters, two names that would give one
feedback file, a student with two files, a UTF-16 file, an empty file, a name
that a spreadsheet would read as a formula, a `__MACOSX` folder. It checks the
CSV, the feedback files, a second run with fewer students, and that `--out`
may not be or hold the submissions folder. It needs Node; under `osascript` it
runs no checks.

`warnings.test.js` checks `core/cpu/warnings.js`. Small programs must give each
kind of warning at the step that causes it (a `RET` with nothing pushed, a `POP`
without its `PUSH`, a write into the program's instructions, running into data
after the last instruction, and the note for a read of memory never written,
once per address), and a correct program must give none, including reads of
its own data and of the vector table. `← Back` must take a warning away with
its step and a step taken again must note it once, a repeated mistake is noted
once, a note never hides a warning, nothing is noted after an Import, and
Assemble must clear them. Last, all example programs run up to
100,000 steps: none may give a warning, and the notes must be the 17 inputs
they read from memory.

`import.test.js` checks Export, Import and Open's `.hex` and `.bin` without a
page. It loads the EXPORT / IMPORT and OPEN LOCAL FILE sections of
`app/main/editor.js` with one direct `eval`, on a page made of plain objects:
the dialog's box and message, the note above the editor and the live region
beside it, My files as a list and a `FileReader` that reads at once, or fails
for a file the browser cannot read. It loads Step and Reset with no file open
(`app/main/sim.js`), `F9` (`bpToggleHere`) and "Open file here…"
(`app/files/dirs.js`) the same way, one function each. The two readers are
checked line by line. In Intel HEX: a wrong checksum or length ("1 byte" for
one), an end record with data or left out, another record type, extended and
start address records of the wrong length, offsets in segment 0080 and a
record past FFFF, 02 and 04 records other than 0 that make every address a
place in memory (an offset under a 02 that wraps, one under a 04 that does not
and one that goes on past a 64 KB line, a file that mixes 0 and 1), start
addresses of both kinds and two that differ, and which form a text is. In
Export's form: the `; start` line in any case, after `;` or `//` and with a
comment after it, with fewer than four digits and given twice; comments that
begin with the word, with a word, letters alone (four hex letters are a start,
as Export writes one) or a count after it, also with a colon as a label has;
the 66 start lines of another form that are refused, after a mark, an arrow, a
dash or a word such as `addr`, `at address` or `IP=`, in full-width digits
too; the lines refused (a wrong byte, an address of another form, a mistyped
one or none before bytes, no colon or another mark in its place, 14 rows with
no colon and one more slip such as a one-digit address or O typed in a byte,
bytes alone, a row past FFFF); prose that is skipped, and 31 lines of prose,
assembly and a table of 7-segment codes that are not rows with a slip; and
invisible characters, a soft hyphen and the bidi marks too, read as spaces.
Then what an Import loads and counts, that it stops a Run and leaves the timer
as Reset does, where it starts (0100 when a byte is there, also with a row
below it, and not at a row with no bytes), the note for one byte and for more,
scrolled into view, the status bar with the start first, the second live
region, emptied and then filled a moment later and emptied again some seconds
after, also for two Imports in a row, a Step that reaches `HLT`, Reset with no
file open, which puts an assembled or an imported program back as it was
loaded and does nothing where none was, `F9` over an imported program, and the
note after an Assemble over it, of a program, of data alone, of none and one
that fails; then the names of `index.html`'s three close buttons, the second
live region and the landmarks, and the import note's ×, which empties the live
region and gives the focus back to the editor, or with no editor shown to the
first button above a Markdown page or the welcome screen's. Export's text and
its heading: PA01, rows from a multiple of 8, a `DW`'s two bytes, data alone
and nothing, and the start after two Steps; the assembler's refusal of a line
or an `ORG` past FFFF and of more than 64 KB of data, and a program that ends
at FFFF; and Export and Import again on every example program, which must give
Assemble's memory and start and the same text. Last, a `.bin` and a `.hex`
from Browse and from Open, with an invisible mark after the name too, files
that cannot be read, "Open file here…", whose chooser does not offer them and
which refuses them, and an `.asm` and a `.txt`, which go to My files as
before. Each of 232 changes made to the code it checks, to test the suite (a
checksum not checked, Open's `.hex` in one case only, a start line of another
form taken as a comment, a row with one slip skipped, and 228 more), fails at
least one of its checks; three more cannot change what the code does.

`lessons.test.js` checks the two rules of the lessons
(`app/lessons/data.js`), then takes each through the assembler and the CPU. The
rules: a step teaches one new thing or none, and no sentence names an
instruction, a register, a button or a word such as "memory" that neither the
step nor one before it, in this lesson or an earlier one, teaches; a lesson's
program uses only taught names too.
Then a script does what a student would: open the program, Step, Back, in the
second lesson change line 2, Assemble and Step twice, and also what a student should not: Step or Run too
early, a Reset, another number, the change taken back, the old program loaded
again, another file in front. In the third lesson it runs, pauses, sets the
speed and resets, and does each at the wrong time too; in the fourth it writes
a label wrong, opens Problems, assembles and puts it right; in the fifth it reads
what a Step changed, IP and Fwd, and in the sixth it uses the list beside Step,
where the arrows must point to where the CPU goes. The seventh runs nothing: there
the open tabs and the Explorer's folder are the state. The eighth is all drawings:
the bits in them must be those of 5, and end where the drawing says. So is the
ninth: the line it draws must be the one the letter P makes, and its times those of
the frame the page uses. In the tenth the board is a drawing, and the words in it must be
those the page and its Terminal really show. So it is in the eleventh, whose upload must send
the bytes the assembler gives, and in the twelfth, whose codes and seconds must be those of the
upload. In the thirteenth every letter and code drawn must be one the page writes. In the fourteenth, each line of the list of what the student
can do must name the lesson that teaches it. The fifteenth takes a region with one Step and
one Back. In the sixteenth, all drawings, the interrupt drawn must be the one the engine takes
in `pa28-timer-piezo-1khz.asm`, and the empty place that of `pa26-irq2-counter.asm`. In the
seventeenth a key goes from the Keypad card to AL; with another key first, or none, the lesson
must lead back. A step the student looks back at must
say when the page has moved on. A step must be done only by its own work, and
otherwise name the button that brings the student back. The values the sentences
name (such as AL is 05 or IP is 0102) must be the ones the engine gives. Every sentence must be
there in both languages, with the same words marked, and every place and element
the balloon uses must exist. So must every drawing, in both languages, and the
machine code drawn must be the assembler's. The finished
lessons must be kept, also where the browser keeps nothing. It reads `lessonState`
and the functions of the finished lessons from `app/lessons/ui.js`; the
balloon and the ring themselves need a browser.

`steps.test.js` checks the steps of the history: `app/main/calls.js`,
`app/main/loops.js`, `app/main/regions.js`, `app/main/sim.js` and
`app/panels/neteffect.js`, each read whole with one direct `eval` (their
top-level `let` and `const` names made `var`, so that one file's names reach
the next, as on the page), with a Run driven by hand (`setInterval` keeps its
callback and the suite calls it).

The card first. After a Step, Current instruction must name every register
that changed, SI and ES too, and each flag on its own; `REP STOSB` must be one
place of 100 bytes, a `PUSH` a word on the stack, and a byte of data its old
and new value. After a Run: how many instructions, the bytes a `CALL` and a
`PUSH` left below SP counted apart, a byte put back not shown, ports written
and read with a count and the last value, and places past four counted. After
Back and Fwd the card must say what the step said, its port too.

Interrupts. A Step with an interrupt due must take only the interrupt, and the
next one the handler's first instruction, with the instruction and clock
counts `execOne()` gives taking both at once. A breakpoint on the handler's
first line must stop a Run that enters it by an interrupt, and Run must go on
from it with the breakpoint still there. A Run must count the interrupts it
took.

Step over and Step out. Step over must be a Step on an instruction that calls
nothing, and run a `CALL` to its `RET` as one step that one Back undoes; Step
out must run to the line after the `CALL`, and say so where none is open. A
breakpoint inside stops them, a `CALL` that calls itself ends when the first
one returns, an interrupt due runs its handler to `IRET`, and one taken inside
stays inside. `HLT` stops them as it stops a Run, and so does an opcode this
CPU lacks. A Step pressed while a Step over runs must do nothing.

A return that goes wrong. A `PUSH` without its `POP`, before a `RET`, an
`IRET` or a `RET n`, a return address taken off with a `POP` or changed on the
stack, and a new `SS` each stop them with their message; so do a handler ended
with `RET` and a procedure with `IRET`, each saying which it needs. One
instruction that closes the `CALL` stepped over and the one outside must be
told about its own. A `CALL` that never returns stops at the limit and names
the port it reads.

The open `CALL`s. Back and Fwd take them with the step. A `CALL` from SP 0000
must open one at FFFE, and one nested below 0000 close none. A `CALL` used as
a jump keeps at most 1,000 open, the oldest dropped and counted, and Step over
must still run its `CALL` then.

Loops. `app/main/loops.js` must find them from the jumps back before a step,
the innermost one around IP first, with the lines on the way round: not a
procedure the loop calls, though it lies between the loop's lines, but code
elsewhere the loop jumps to and comes back from; and no loop where the program
does not come round, as a jump back to an error routine that ends with `HLT`,
or ORG blocks out of order; an inner loop the program enters at its test has
its own lines, not the outer loop's, and 8,000 loops in 24,000 instructions
are found at once. Next iteration must run a one-line `LOOP` once and
say so, an outer loop once round to its first line with the delay inside it
run whole, and a loop round through code elsewhere. To the loop's end must run
the `LOOP` till `CX` is 0, say at once that a loop has no way out, and stop at
the limit in a loop that never takes its way out, naming the port a loop that
waits for an input reads. A `CALL` in the loop runs whole and is a way out,
as what it calls may end the program; a loop left for a `RET` ends at the
`RET`. Where no loop is, and in an imported program, Next
iteration must say why.

Back out must go back to before the innermost `CALL`, then the next, with Fwd
bringing each step again; undo a whole Run the `CALL` was in; name the outer
`CALL` when a Step over went into the inner one from before it, and the line
a Run began on when it began in another procedure, also when that one
returned before the Run went past the 1,000 open `CALL`s kept, when the
Run's first `CALL` is older than those 1,000, and when the Run went through a
`CALL` that returned before the one it names, but not after a `CALL` that
calls itself past them; and, for a `CALL` older
than the 500 steps Back keeps, go to the oldest and say so.

Regions. The marks: one region begun inside another, an `;@end` with no
`;@step`, a `;@step` with no `;@end`, a region with no instruction, and what
may follow the marks each give their error. `;@end` with other words after it
ends an open region and is an ordinary comment elsewhere, `;@step` with words
other than `changes` and `;@step-by-step` are ordinary comments, and after
`changes` a `;` with a blank beside it begins one (`AX;BX` is an error). The lines and the list of `changes` must be read, marks
on lines with code too. Step, and Step over, at a region the program has come
to must run it as one step; after a Run stopped at a breakpoint on its first
line, and with a breakpoint there and no Run, Step must go in one instruction
at a time to its end, and Back and Fwd must keep that, also Back to before the
region. A routine marked as a region must come after Step into its `CALL` and
run to its `RET`, with no SP to list; Step over its `CALL` stays a Step over.
An interrupt handler marked must run to its `IRET`, which puts FLAGS back; an
interrupt due when the program comes to a region is taken first. A region that
never ends stops at the limit. What `changes` lists against what the region
changed: what PUSHA, PUSHF, POPF and POPA put back is no change, a byte or
FLAGS not listed is named, the other half of a register half listed, the whole
of one not listed, and places past four counted. Not named: what an interrupt
handler writes during the step, also past the 1,000 open `CALL`s kept, room
made for locals with `SUB SP` and a number, also after a prefix, and a place listed by ES that the region loaded
and put back. Named: data written below an SP moved down with `MOV` and back,
and after an `ADD SP` that wraps past FFFF to 0000.
A region that ends the program in its own lines says what it changed after
`HALT`; one that ends it in a procedure it calls says `HALT` alone.

The keys. The keys' block of the page's keydown listener is run with made-up
events: `F10`, `F11` and `Shift+F11`, by `code` too as Safari sends them, must
call their step; `Shift+F10`, `Ctrl` and `Alt` must be left alone; and behind
each dialog, the palette and another menu the key must do nothing, but not
behind the menu beside Step, which it closes. The palette's commands and the
menu beside Step must call each step.

To get the bytes for a new row, assemble the line with NASM, writing the NASM
form of it (`byte [bx]` for `BYTE PTR [BX]`, `[es:bx]` for `ES:[BX]`):

```bash
printf 'bits 16\ncpu 286\norg 100h\nshl byte [bx],3\n' > /tmp/line.asm
nasm -f bin -o /tmp/line.bin /tmp/line.asm && xxd -p /tmp/line.bin
```

## Writing a test

`tests/stubs.js` provides the helpers. `assemble(src)` returns `{ok, log}` and
never throws. `step(cap)` runs until `HLT` or the cap. To assemble without
loading anything, call the engine's `assembleSource(src)`, which returns `{ok,
errors, output, labels, …}`. `peek(seg, off)` reads a byte. `flags()` returns
the flag bits. `fireDocEvent(type, ev)` calls the listeners the engine
registered on `document`, such as the keyboard queue, with a plain object like
`{ key: 'Enter' }`. `check(name, actual, expected)` compares with
`JSON.stringify`, and the file ends with `report('name')`.

A suite that needs a file under `app/` loads it with a direct `eval` of its
text, as `patcalls.test.js` does. Under Node the joined file runs as a module,
so its top-level `const` names, `PATCALLS` among them, are not global, and an
indirect `eval` would not see them.

Two things to know. Engine globals such as `AX`, `FLAGS`, `mem`, `halt` and
`curInstr` are in scope directly, because everything shares one global scope.
And never name anything `run` at the top level: `osascript` treats a global
`run` function as the script entry point and calls it instead of evaluating the
file, which makes a suite silently print a number and pass.

## Scope

This is not a browser test suite. It covers `core/`, which is the assembler,
the CPU, the I/O model and the interrupt logic, and the Markdown reader; the
transpiler under `core/transpiler/` is loaded only by `editor.test.js`, for
the lines it leaves out. Of `app/`, only the Markdown reader, the paths of My
files' folders, Export, Import and Open (sections of `app/main/editor.js`,
`import.test.js`, with Step and Reset with no file open (`app/main/sim.js`),
Open file here (`app/files/dirs.js`) and the name and size checks of My files
(`nameClean` in `app/files/core.js`, `FD_MAX_SIZE` in `app/files/folder.js`)),
Step, Run, Back, Fwd, Step over, Step out, Back out, Next iteration, To the
loop's end and the regions of `;@step` with the net effect card
(`app/main/sim.js`, `app/main/calls.js`, `app/main/loops.js`,
`app/main/regions.js` and `app/panels/neteffect.js`, `steps.test.js`), the three files `patcalls.test.js` loads, the three behind
the rows and the count of the Problems tab (`app/editor/problems.js`,
`analysis.js` and `app/panels/bottom.js`, without their drawing, with four
functions of `app/files/dirs.js` and `save.js` and `sLog` and the banner's
helpers of `app/render/core.js`), and the word lists, tooltips, guide,
completion, breakpoints, Watch list and transpiler message `editor.test.js`
reads, are exercised, so the editor (the click itself and the keys among it),
the panels, the file tree and the serial bridge are still checked by hand.

`html.test.js` adds, of `app/`, the four files it runs whole (the
highlighters, the Memory card's ASCII column and the tables of the examples)
and the functions it takes alone: `fileLabel`, `evalWatch`, `getFileIcon` and
five of `app/files/zip.js`.
