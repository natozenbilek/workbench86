# Known issues

This is a living list of what is known to be wrong, missing or not yet verified
in workbench86. It replaces the older self-assessment (`docs/ANALYSIS.md`), which
claimed the project had no serious defects. That claim was not true: a later
review reproduced several defects. Fixed defects are no
longer listed here; they are in `CHANGELOG.md`, and each engine fix has a pinned
test in `tests/engine.test.js`.

Entries are not ranked by severity. If you hit something that is not listed here,
please open an issue with a minimal reproduction.

## Not yet seen on a board

The upload path changed in v2. It was checked with scripts that run it against a
model of the PAT monitor (they are not part of the repository), not on a real
board. The upload last seen working on a board, in April
2026, sent only `C 0080:0100` and `G 0080:0100`. Still to be
confirmed with a board:

- `C 0080:<ORG>` and `G 0080:<ORG>` for an ORG other than 0100H.
- Multi-ORG programs, uploaded as one `C 0080:...` block per segment.
- The `T 0080:xxxx` form sent by the terminal's T button.
- The check that stops an upload when the board prints `PAT:`, `ERROR` or a form
  feed in change-memory mode. It assumes the monitor never prints those there.
- Text on the keypad display through `INT 28H` `WRITE` with `BL=DKD`
  (`docs/hardware-guide.md`, section 7.3).
- Lighting the 7-segment display by writing 7-segment codes into `KYDBUF`
  (`0000:047D`). While the board is connected, `INT 28H` `WRCHAR` text goes to
  the serial terminal instead (observed on a board in April 2026).
- Recovery from serial line errors (`Warning W01`) on the students' own USB to
  RS-232 converters. The failure and the fix were reproduced only against that model.
- The flags after `POPF` and `IRET`. The simulator keeps bits 12-15, 5 and 3 at 0
  and bit 1 at 1, as Intel describes the 80286 in real mode; Intel's 80286
  manual itself only says real-mode programs should not rely on bits 12-15.
- The pitch of each key in `examples/assignments/pa24-organ-keypad.asm`. The
  simulator plays the same fixed tone for every key.
- `Warning W03` with a real Prolific converter on Windows. It was checked only with
  stubbed serial ports.
- The 80186 forms the assembler produces since v5: shifts and rotates by a number
  (`C0`, `C1`) and `IMUL` with a constant (`69`, `6B`). The 80286 has them, and the
  simulator follows Intel's description, including the 5-bit shift count; the
  bytes were checked against NASM, not yet run on a board.
- The LEDs card follows the simulator's rules: Port 1 bits light only where
  `UPORT1CTL` makes them outputs, and Port 2 lights for any `UMODEREG` other than
  00H. `hw-led-all-on.asm` (`UMODEREG`=FFH) is expected to light the Port 2 bar
  (`docs/hardware-guide.md`, section 7.1); which other mode values drive the Port 2
  LEDs on the board has not been checked.
- The codes `INT 28H` `GETIN` returns for the board's own keypad. The Keypad card
  gives the ASCII code of each label, letters in upper case, like the PC keyboard.
- The board's processor clock. Time on the panel is the 80286 clock count divided
  by the clock chosen next to it (8 MHz unless changed). Reading the crystal on
  the CPU board, or timing a long loop of known length on the board, would settle
  it.
- `AAA`, `AAS` and `DAS` where the 80286 differs from the 8086. `AAA` adds 106H
  to the whole of AX, so AL=FAH gives AX=0200H, not 0100H; `AAS` takes 6 from
  AX and then 1 from AH; `DAS` sets CF when AL - 6 borrows. The simulator
  follows the SingleStepTests records of a real 80286 and agrees with all
  5,000 cases of each, but this has not yet been run on the board.

## Still open

### Hardware

- The address of the keypad and display controller on the physical board has
  not been identified. Several probe programs ship under `examples/scripts/`
  instead of one supported path.
- Live per-port forwarding to the physical board is not implemented. The
  supported hardware path is program upload (Upload and Run), not a live port
  bridge while the simulator runs.
- The Intel HEX upload path (`L`, `/t1`) has no button and is called from the
  browser console. It assumes `ORG 0100H` and sends `G 0100` without the
  `0080:` segment.
- `Warning W03` is shown like an error: in red in the status bar and in the
  banner above the editor that otherwise shows assembler errors. The status bar
  has no style for warnings.

### Files

- Files are kept only in this browser, on this computer, for this site.
  Another browser or computer does not have them, and the live site,
  `http://localhost:8000` and a copy opened from `file://` each keep their own.
  Two copies of workbench86 at different paths of one site share them. A
  private window keeps them until it is closed, and clearing the site data
  deletes them. Download what you need elsewhere, one file at a time or with
  Download all as zip.
- Safari deletes the files after seven days of Safari use in which the site was
  not opened (its tracking prevention clears a site's storage then). Safari
  users have no folder to fall back on, so a zip backup is their only copy.
- On a shared computer, the next person who opens workbench86 in the same
  browser sees your files. There is no sign-in and no way to hide them.
- Two workbench86 tabs share the files. When both change one file before
  either has saved it, the text saved second moves to `<name>-2` instead of
  replacing the other; nothing is merged. The open tabs are shared too, so a
  reload opens the tabs of whichever tab saved last. Without
  `BroadcastChannel` (Safari before 15.4) the tabs do not hear about each
  other, so a file changed in both becomes such a copy even when the changes
  were minutes apart.
- A file moved in one tab and changed in another that had not heard of the
  move yet: the change goes to the new name only when the file there is as the
  move left it. When it changed there too, both texts are kept, the change
  under the old name, and a note says so.
- A folder renamed in one tab waits in the other for its files' moves, which
  come with the first tab's next write; until then, at most 5 seconds, the
  other tab shows the old and the new folder side by side.
- A folder bound to My files in one tab shows in another workbench86 tab only
  after that tab is reloaded. A tab that reads the bound folder again (its
  window got the focus) in the moment between another tab's rename on the
  disk and that tab's next write sees the new name as a new file; the old
  name's tab stays open there, with a note that it moved.
- Breakpoints and the Watch list are kept in `localStorage`, beside the files
  and not in them, so Download all as zip leaves them out, and a file of a
  bound folder renamed or moved in Explorer or Finder loses its breakpoints.
  Without `localStorage`, or with it full, both last until a reload, and one
  line above the editor names the two, or the one that could not be written
  (the files' line names them when the site's storage is blocked from the
  start). A file changed in two workbench86 tabs keeps each tab's text
  (above), but its breakpoints are one set: an edit in one tab moves them for
  its own text, and the other tab shows them where that tab put them, also on
  its own text. When the text saved second moves to a `-2` name, that file
  takes a copy of the set. A tab moves lines set in the other one onto its own
  typing only from one of its last 32 texts; from an older one they wait for
  the other tab's text, and the next keystroke here drops them. The tab that
  assembled takes the other tab's steps for its program (how its lines moved)
  with the saved text; 16 saves are kept. A text that comes another way (the
  bound folder, Open over the file), or more than 16 saves after the last one
  this tab took, is compared with its own in one step: a line
  edited and a copy of its old text put below it at once can then stop Run at
  the copy, not at the line the breakpoint is drawn on.
- Two workbench86 tabs that store breakpoints in the same moment, each for
  another file, can lose one of the two changes: each reads the stored list,
  changes its own file and writes the list back, and the list written second
  then holds in both tabs.
- A breakpoint follows its line by the text alone, as `linesFollow` compares
  lines. Among identical lines, such as three `NOP`s, deleting the one with
  the breakpoint takes the last of them away and leaves the breakpoint on its
  neighbour; a line typed the same as the one beside it can take that line's
  place. Undo brings a deleted line back, not its breakpoint; it is the
  program's line again, so a breakpoint set on it stops there, when the text
  was one of the last 32 this tab had, or the line's text is found again
  between the same two lines. A cut and a paste
  are two changes, so a line cut and pasted elsewhere loses its breakpoint; a
  move in one change (two lines pasted in the other order) keeps it. Knowing
  which line was meant would need the caret's place in every change.
- Without storage (site data blocked, some private windows), or after storage
  fails, the page works as v2 did and a reload loses everything; a line above
  the editor says so once. A tab that could not restore every saved file does
  not save until it is reloaded. Storage that has not answered after 3 seconds
  holds the page up that long; the saved files then come back when it answers.
- A copy made by editing an example can have the example's file name, such as
  `pa01-subtract-byte.asm`, but New and Rename still refuse every name an
  example uses.
- My files in a folder needs the File System Access API, so it works only in
  Chrome and Edge, and only where the browser keeps files, because the folder's
  handle and the copies of its files are kept there too. The folders in it are
  read 4 deep; hidden files and folders, files over 1 MB and anything past the
  first 300 files, 200 folders or 3,000 entries are left out. So is a folder
  whose name the New box would refuse (`aux`, `v1.`), with its files; a note
  names it.
- Changes other programs make in the folder are picked up only when the
  workbench86 window gets the focus again, or with Read the folder again.
- A file that is in the folder cannot be deleted from the page; delete it in
  Explorer or Finder. Edits reach the folder only with `Ctrl+S`.
- The folders of a bound folder are made from the page (New folder, `Ctrl+S`
  of a file in a new folder, a move), but renamed, moved and deleted only in
  Explorer or Finder. An empty folder in a loaded zip is not made there.
- A file of the folder whose name a sample or a file kept in the browser
  already uses gets a separate internal name, such as `labs/fibonacci.asm`.
  Copy path and the tab's tooltip show that name.
- Load files from a zip keeps the zip's folders, but not every name: a name
  Windows refuses, of a file or of a folder it is in, gets `_` for what it
  refuses (`aux.asm` becomes `aux_.asm`, `lab3/aux/x.asm` goes into
  `lab3/aux_`), and a file more than 8 folders inside each other goes to the
  top of My files under its own name; the note above the editor lists them.
  The translated files of a backup's `generated/` go to the top of My files.
  My files keeps at most 1,000 folders, and the note says how many empty ones
  were not made. It loads at most 300 files of 1 MB each, does not read a zip
  over 64 MB, and leaves out encrypted files and compression methods other
  than stored and deflated. Deflated files need a browser with
  `DecompressionStream` (Chrome and Edge 103, Firefox 113, Safari 16.4 or
  later).
- Download all as zip does not compress the files.
- New, Rename and Open no longer make two files whose names differ only in
  case (`odev.asm` and `odev.ASM`, or `ışık.asm` and `IŞIK.asm`), but two such
  files kept from an earlier build still load and open. A folder that holds
  two of them cannot be renamed or moved, because the move would give them one
  name; rename one of the two first. The status bar names both.
- `ı`, `I`, `İ` and `i` count as one letter in names. Windows does the same
  for `ı`, `I` and `i` but keeps `İ` apart, and a Mac keeps both `ı` and `İ`
  apart from `i`, so `ışık` and `Işık`, or `İz.asm` and `iz.asm`, are one name
  here and can be two there. Such a name is refused here, never written over,
  also in a folder on your computer.
- The folders of My files are not in the command palette. New folder is in the
  Explorer's right-click menu, and a path typed in the New or Rename box makes
  one too. The right-click menu opens from the keyboard as well (the
  ContextMenu key or Shift+F10).
- An older build (the dated copies of v4.1 and before) shows a file of a folder
  by its whole path, `lab3/odev1.asm`, in a flat list, does not show empty
  folders and zips the file as `lab3_odev1.asm`. With a bound folder it reads
  only the top level and drops the other files from its list, not from the
  disk.
- A tab of an older build does not hear of moves. When it has a file open
  that this build moved, renamed or joined to its twin folder (`lab1/odev.asm`
  into `Lab1`), its next change writes the old name again. That change is kept
  under the old name, next to the moved file, with one note, since an older
  build does not say which version it changed. A reload of this build's tab
  while the older tab still has the file open joins the folders again, and the
  old name's file gets `-2` (`Lab1/odev-2.asm`, named in the note). Reload or
  close the older tab.

### Assembler

These are rules of this assembler that differ from MASM. They keep what
workbench86 always did, so a program that assembled before gives the same bytes.
Each is documented in [manual.md](manual.md#how-the-assembler-works).

- A bare label is its address, as an immediate, where MASM reads a variable:
  `MOV AX,COUNT` loads the address of a `COUNT DW` variable. Write `[COUNT]` to
  read it. Where the address cannot be meant (`MOV AL,COUNT`, `ADD COUNT,1`), the
  line is an error that says so.
- A memory operand with nothing to give its size is a word: `MOV [BX],5`,
  `INC [BX]` and `MUL [SI]` use the word form. MASM rejects these lines.
- A number with a leading `0` and more digits is hex (`0100` is `100H`), and hex
  digits without the `H` suffix are hex (`3F`, `1B`, `FF`). So a binary number
  needs at least four digits: `11B` is `11BH`. MASM reads `0100` as decimal,
  `11B` as binary and rejects `3F`.
- Values wrap at 16 bits: `MOV AX,70000` loads `1170H`, and `DW 70000` stores
  it. Only a byte that does not fit is an error.
- `/` is JavaScript's division and the expression is rounded down at the end:
  `7/2*2` is 7, where MASM gives 6.
- A label may be defined twice. A jump goes to the nearest definition above it,
  or, when there is none above, to the last one. MASM rejects the second
  definition.
- A label named like a `PATCALLS.INC` constant replaces that constant in the
  whole program, so after `EXIT:` the name `EXIT` is the label's address.

The assembler rejects these with an error:

- `LDS`, `LES`, `INTO`, `WAIT` and `ESC`, and `LOCK` before a jump or a call.
- A segment override before the instruction (`ES: MOV AL,[BX]`): it goes in the
  operand, `MOV AL,ES:[BX]`. `LODSB`, `MOVSB`, `CMPSB`, their word forms and
  `XLAT` have no operand for it, so put the prefix byte on the line above them:
  `DB 26H` for `ES`, `2EH` for `CS`, `36H` for `SS` and `3EH` for `DS`.
- Indirect `JMP` and `CALL` through a register or memory (`JMP BX`,
  `CALL [BX]`), which fail with `Unknown label`. The CPU model executes those
  opcodes (`FF /2` and `FF /4`); only the assembler lacks them.
- `JMP SHORT label`, a jump to an expression such as `JMP L1+2`, and `XCHG` with
  a memory operand.
- `TEST` between a register and memory (`TEST AL,[BX]`). `TEST` with a constant
  works on memory.
- The aliases `XLATB`, `JPE` and `JPO` (`XLAT`, `JP` and `JNP` work).
- The 80186 and 80286 additions other than `PUSHA`, `POPA`, the shifts by a
  number and `IMUL` with a constant: `ENTER`, `LEAVE`, `BOUND`, `PUSH` with an
  immediate, `INSB`/`INSW` and `OUTSB`/`OUTSW`.
- `IMUL` with two registers or a register and memory and no constant
  (`IMUL BX,CX`), which is an 80386 instruction.
- The MASM operators `SEG`, `TYPE`, `SIZE` and `LENGTH`, and the comparisons
  `EQ`, `NE`, `LT`, `LE`, `GT` and `GE`.

### Simulator

What the model leaves out on purpose (the prefetch queue, the bus, the PAT
monitor's own code) is in the manual's
[Model and simplifications](manual.md#model-and-simplifications).

- A letter outside ASCII (`ı`, `İ`, `ş`, `ğ`, `é`, `€`) typed for a running
  program does not reach `GETIN`: no code page for it is known on the board,
  and its low byte alone would be another character or a control code (`ı`
  would give 31H, the digit 1; `ğ` 1FH). The other keys of a Turkish keyboard, and `@` with
  AltGr, go in as on any keyboard.
- A Run is one step of the history: Back after a Run returns to where it
  started, not to a point inside it, and a Run adds nothing to the Execution
  Trace.
- Back and Fwd sound the piezo from the `PZO` bit alone. A `TONE` is not kept
  in the history: Back or Fwd to a step where it sounds plays nothing (`PZO`
  clear) or 1 kHz (`PZO` set), and after a `NOTOFF` or `TONE` with BX=0 that
  left `PZO` set, Back or Fwd plays the 1 kHz tone again.
- The PIC mask written to port 42H is stored but ignored: every enabled
  request is serviced. The initialization words (ICW1 to 40H, ICW2 to ICW4 to
  42H) are ignored as well; 42H keeps the last byte. The timer clock select
  written to port 80H is ignored too.
- An end of interrupt (20H to 40H) clears every pending request, not only the
  one in service, and so does a read of 8CH: a second request waiting then is
  lost. The timer's request (bit 2, INT 25H) is taken before IR3, IR4 and IR7,
  which the board's 8259 puts ahead of the timer's IR5.
- A `HLT` stops the run unless interrupts are enabled and Timer 1 runs. Then
  it counts the timer on by at most 100; a timer loaded with more than about
  100 (64H) still stops the run at the `HLT`. It wakes only for a request it
  can take, with its vector set: with no `INT 25H` vector the run stops at the
  `HLT`, where the board would jump to whatever the vector holds (`docs/manual.md`,
  Model and simplifications).
- No interrupt is held off for the instruction after `STI`: a request waiting
  at `STI` and `HLT` is taken before the `HLT`, and the `HLT` then stops. On
  the board the `HLT` runs first and the interrupt ends it.
- The Applications Module inputs have no controls: the
  potentiometer always reads 80H, nothing is ever in front of the ultrasonic
  pair, and the optical link is never blocked.
- Only timer 1 raises an interrupt request. IR0 and IR1 have vectors, but
  nothing in the simulator raises them.
- The piezo plays a fixed 1 kHz tone while `PZO` is high, so a pitch made by
  toggling `PZO` at audio rate (the songs in `examples/scripts/`, pa24) is not
  reproduced.
- `PZO` (Port 1 bit 5) sounds the piezo whatever `UPORT1CTL` says: on the board
  the bit is an input when its direction bit is 0, and writing it does nothing
  there. A write of 0F7H with bit 5 an input sounds the piezo in the simulator
  (`core/io/ports.js`, `handlePort1Write`).
- After Assemble, SS is 0080 and SP FFF0. On the board, SS = 0F80 and SP = 0800
  (`docs/hardware-guide.md`, section 6), so stack behaviour can differ.
- A jump through a register or memory (`JMP BX`), which an assembled program
  can hold only as bytes written with `DB`, goes nowhere that the loop finder
  knows. So it closes no loop for Next iteration and To the loop's end
  (`app/main/loops.js`).

### Import and Export

- Without a start (a dump of an older build or one written by hand, an Intel
  HEX file with no 03 or 05 record), an imported program starts at 0100 when a
  byte was loaded there and otherwise at the lowest address a row or record
  starts at, so a program whose data lies below its code starts at the data. A
  `; start` line, or a start record, says where it starts.
- How Intel HEX is read. Record types 00 to 05 are read; another type is
  refused. The end record may be left out, and its address is not read as a
  start. In a file with no extended address record (02 or 04) other than 0, an
  address is an offset in segment 0080, as the board's upload path writes it,
  and a record may not run past FFFF. In a file with one, every address is a
  place in memory, as the Intel HEX specification reads it, and must be in
  segment 0080 (00800 to 107FF); under a 02 a record's offset wraps within its
  64 KB, under a 04 it does not. A start record (03 CS:IP or 05) is read the
  same way, except that in a file of offsets one whose CS or upper half is 0
  gives an offset: 0000:0300 and 00000300 start at 0080:0300, 0070:0300 at
  0080:0200. Two start addresses that differ are refused.
- Export's form takes an address of one to four hex digits, as older builds
  did, so a source line such as `add: db 12` reads as a row (0ADD: DB 12); one
  with an instruction (`fade: MOV AL,1`) is refused.
- A place given twice holds the last byte given, and the count of bytes counts
  it once.
- A comment line can be read as a start line. The rules, one at a time:
  - It begins with `start` (or `starts`, `starting`), after `;` or `//`. A
    comment after a row is not a start line (`0100: 90 ; start 0300`).
  - Its next word reads as an address: hex digits, at least one of them a
    digit, also with O, l or I typed for 0 or 1, full-width digits, `0x`
    before or `h` after.
  - Marks may come before that word: `:` `=` `#` `$` `(` `[` `<` `"` `'` `.`
    `_` `@` `>` `-` `->` `=>` `→` `⇒`, a dash or minus sign, or the
    full-width form of any of these.
  - So may one or more of the words `at`, `from`, `address`, `addr`,
    `offset`, `cs`, `ip` and `is` (`; start CS:IP 0080:0300`,
    `; start at address 0300`).
  - Such a line must be `; start` or `// start` and up to four hex digits.
    Any other form is refused (`; start 0300H`, `; start: 0300`,
    `;start0300`, `; start O300`, `; start at 0300`, `; start IP=0300`).
- These stay comments, and the program then starts as if there were no start
  line, which the note says:
  - another word (`; start of the table`, `; start 2nd loop`);
  - letters alone (`; start add`, `; start: FADE`). Four hex letters (A-F)
    after `; start` or `// start` and a space are a start, though, as Export
    writes one (`; start FADE`);
  - a count of one or two digits followed by words, also with a colon as a
    label has (`; start 2 loops`, `; start_1: outer loop`).
- A comment that begins with `start` and a number of three digits or more
  (`; start 8086 code`) is refused; the message says not to begin a comment
  so.
- A line that begins with an address and has no colon is refused when what
  follows reads as bytes:
  - also with one more slip: a one-digit address before two bytes or more
    (`8 B8 34 12`), O, l or I typed in the address or in a byte
    (`O100 B8 34 12`, `0100 B8 34 O2`), or a dash, two hyphens, or a
    full-width stop or comma in place of the colon;
  - so a line of prose such as `Add 10 20` or `1 23 45` is refused too.
- These are skipped, as prose: a word with O, l or I in it and no digit
  (`Code 1`, `al 12`, `IF OF DF`), a letter before bytes (`a 12 34`), and a
  digit before one byte (`0 3F`, as in a table of 7-segment codes).
- The editor's source does not apply to imported bytes: breakpoints and the
  highlighted line need an assembled program. Reset assembles the editor's
  text: when it assembles, it replaces the imported bytes; when it does not,
  they stay as they were, and Run goes on with them.
- Export dumps the program's span in segment 0080, from its lowest byte of
  code or data to its highest (after an Import, the span of the imported
  bytes), as memory holds it. What a program writes outside that span as it
  runs, such as its stack, is not in it.

### Example programs

- `examples/assignments/pa26-irq2-counter.asm` installs an `INT 22H` vector
  (`0000:0088`), which it uses for IR2, pointing at `0080:0800`, but the
  program loads nothing at that address. An IR2 interrupt on a board would run
  whatever is in that memory. In the simulator IR2 is `INT 25H`
  (`0000:0094`), so this vector is not used there either.

### Not implemented

- Far `CALL`, far `JMP` and far `RET`. The CPU model is real mode only; there
  is no protected mode.
- No FPU.

### Limitations

- The Markdown reader knows headings (`#` and underlined), paragraphs, lists,
  fenced code blocks, quotes, tables, rules, code spans, bold, italic, links and
  backslash escapes. Other Markdown (footnotes, task lists, HTML blocks, indented
  code, reference links) shows as text, a fenced block inside a list item becomes
  one line of code in the item, a backslash inside a link's address cuts the
  link there, and images show only their alt text. A line over 4,000 characters is shown as
  plain text, and quotes nest at most 8 deep. Below 1024 px the pane beside the
  code and the editor share an already narrow space.
- The Memory card's view of the program's data (Settings, View) covers
  segment 0080 only. It leaves out the stack, which it follows from where the
  run starts; a jump of SP by more than 512 bytes (a `MOV SP`) starts a new
  stack, and the old stack's bytes then show as written. When that view or the
  marked Stack view is chosen in the middle of a run with SP within 512 bytes
  below FFF0, the stack is worked out from the bytes written below FFF0. After
  Back past a `MOV SP`, the later stack is kept until the next Step. The bytes
  column shows the last Assemble and fades when the text has changed since, but
  only for an Assemble made after one of these views or the column was first
  turned on in the page.
- The simulated MUART timer counts executed instructions (one tick per 50), not
  time, so even at Max it does not follow real time. Below Max, timer programs
  and loops paced with `WTNMS` take minutes; the status bar says so when such a
  program is run below Max.
- `INT 28H` `TONE` (15H) and `NOTOFF` (16H) work only in the simulator. The PAT
  monitor does not support them, so a program for the board toggles the piezo
  through `UPORT1`.
- Check while typing does not check a file longer than 262,144 characters
  (256 KB of plain ASCII) while it is that long, nor a file whose check took
  more than half a second; the button at the right of the tabs shows … and
  Assemble checks it. It checks `.asm` tabs only, not `.inc` or `.txt` files.
- A screen reader is told an Assemble's errors as one line, the status bar's:
  with two or more, how many and the first ("3 errors. Line 6: Unknown name
  SZTABLEX"), once and politely, in one live region: the status bar, which is
  one itself (`aria-live`); `#errorSay`, which takes the line where the status
  bar is not live, stays empty here. The status bar's tooltip, which a screen
  reader may take for its name, is that line too; the whole list is in the
  banner and in Problems. The banner's list is not a live region and not a `Tab`
  stop; Problems lists the same errors one row each, and `F8` reads them one at
  a time. A mouse click on the list focuses it (so it can be selected and
  copied); it is a region named Errors, so a screen reader that follows the
  focus says that name, not the list. This is checked in Chrome's accessibility
  tree only, not yet with VoiceOver, NVDA or JAWS.
- In a file near the 1 MB limit of Open, each key takes close to a second in the
  editor itself, which draws the line numbers and the colours again in full
  (measured with the check while typing on and off: the same).
- `INCLUDE` accepts only `PATCALLS.INC`, because the PATCALLS constants are built
  into the assembler rather than read from a file. Any other `INCLUDE` line is an
  assembler error (`INCLUDE takes PATCALLS.INC only: its names are built in`),
  and so is one with a label before it (`INCLUDE goes on a line of its own, with
  no label`). `INCLUDE:`, `INCLUDE EQU 5` and `INCLUDE DB 5` define a name
  `INCLUDE`, as in v4. Cmd+click or Ctrl+click on `INCLUDE PATCALLS.INC` opens
  PATCALLS.INC (built-in), workbench86's own list of those constants, not the
  course's file; on another `INCLUDE` it says that only PATCALLS.INC can be
  included.
- Off a Mac, Ctrl+click (go to definition) has been tried only in a Mac browser
  acting as Windows, not yet on a Windows or Linux PC.
- The transpiler is deliberately restricted: no `if`/`else` and no loop with a
  condition (left out as comments, and counted), no user-defined functions, no
  nested control flow, six variables at most. Each variable is one byte: a
  value that does not fit (`int x = 300`, `0x1234`, `'€'`) is left out and
  counted, with a cast too, and the rotate idiom is read as the rotate of one
  byte. It reads `main` alone. It does not run the preprocessor: a part under
  `#ifdef`, `#ifndef` or an `#if` with a condition is left out and counted
  (which part is built is not known), and a macro is a name like any other. A
  line of Python that goes on over lines, inside brackets, is read line by
  line: each line of it is left out and counted.
- With the files hidden, the Debug panel can be dragged only as wide as it could
  be with them shown.
- Below about 1024 px the three columns are narrow (at 800 px: 220 px for the
  files, 285 px each for the editor and the Debug panel), and at 640 px or less
  the page is one long column to scroll; after an Assemble with errors it
  scrolls so that the banner, the editor and the status bar show (a 1280×800
  laptop at 200 % is 640×400); with the panel under the editor open, the status
  bar is under the panel, a scroll away. In a window 600 px high or less (a
  laptop at 150 to 200 % zoom) the Assemble banner is at most one and a half
  lines high and, in three columns, the panel under the editor lower; at 380 px
  or less the panel has what four lines of code leave. With the banner and
  Problems both open, a 1366×768 laptop at 200 % shows four lines of code, in a
  browser window (683×309 to 683×324: the browser's bars and the taskbar take
  the rest) as well as full screen (683×384); at 175 % in a window (781×366),
  four and a half; at 150 % in a window (911×427), six and a half. Problems then
  shows a line and a half of its list at 683×309 and two lines at 683×324, and
  scrolls; closing the banner gives the editor about two lines more, closing the
  panel three and a half at 683×309 and seven at 683×384.

### Tooling

- There is no automated browser test suite. The tests run the engine without
  a browser, on the example corpus too; the user interface is checked by hand.

### Grader

- The grader models the board's 8259 for a run with a timeline: it keeps
  every request until it is taken, an interrupt stays in service until an end
  of interrupt, a mask written to 42H holds requests (the initialization words
  are not masks), no interrupt comes in the instruction after `STI`, and a
  `HLT` with interrupts enabled waits until an interrupt is taken while the
  timer counts on. The page does none of this (the lines on the PIC mask, the
  end of interrupt, `HLT` and `STI` under Simulator above), so a program the
  grader passes can stop in the page at its `HLT`, and one that never sends an
  end of interrupt can work in the page and fail in the grader, as on the board.
- The vectors are the simulator's (INT 20H for IR0, INT 25H for the timer),
  whatever ICW2 a program writes.
- The MUART timer counts instructions, not time, so a test of a timer program
  compares only the order of its changes (`"tolerance": null`): a timer loaded
  for the wrong frequency passes. The motor disc's pulses come with reads of
  Port 1, so a speed measured from them (lab sheets 6 and 9) cannot be graded.
- BSY stays low for three reads of Port 1 after a conversion starts, but
  Port 2 has the new value at once, so a program that reads Port 2 without
  waiting for BSY passes.
- An interrupt whose vector is empty is not taken: the simulator skips it and
  keeps the request, and so does the grader, which takes the requests below
  it and does not wake a `HLT` on it. On the board the processor would jump
  through whatever is in the vector. A program that puts its handler in the
  wrong vector fails when it waits in a `HLT`, and can pass when it runs on
  in a loop.
- The DF the PAT monitor leaves when it starts a program is not known. The
  grader's second run keeps DF as the loader sets it (0) and sets only CF, PF,
  AF, ZF, SF and OF at random.
- IR2 cannot be raised by a test: the simulator sends it to INT 25H, the
  timer's vector, not to 22H.
- The time tolerance allows what it says: with PA24's 5%, a note half a
  semitone flat passes. So does the floor: with 1 ms half periods and the
  default floor of 1 ms, a tone an octave low passes; `grade.js --check`
  warns of a floor that close.
- What `react` cannot tell apart (`grader/README.md`, `react`). A program
  that looks at its inputs less often than `react` passes or fails depending
  on where the events fall. A test where the solution's answers move with
  where the events fall between its looks by more than `react` (most
  `react`s under its polling interval) is refused: the grader moves each
  event the solution answers later, with the events after it, until the
  solution answers it at another time, and finds that answer by the lines it
  changes (or its value). It moves events later only. A moved answer that
  comes after `until` is waited for, up to the longest run the grader makes
  (what 10,000,000 instructions of 2 clocks cover, or the test's `steps`).
  An answer that comes with another value, or not at all, once its event
  comes later, or that has not come by the end of that run, is not checked,
  and `--check` warns of it; one that stays where it is however late its
  event comes, up to the answer itself (an LED shown at a set time if a key
  came before), is taken as given at that time and not refused. An answer
  timed by the solution's own clock rather than by its looks (an LED shown
  every 100 ms after a key) moves with the event the same way, and its test
  is refused unless `react` covers that period. A change that keeps the
  solution's own time (a line that blinks on its clock) on the same output
  as one that answers an event is checked against where a right program may
  give the answer: anywhere within `react` after the event for a reaction,
  within `react` of the solution's answer for a deliberate delay (the
  tolerance on that delay is left to the solution's runs faster and slower
  by it). Within that range the two can come in the other order; next to the
  answer outside it, the time between them can change by more than the
  tolerance and the floor allow. Either way the test is refused from the
  solution's own run, with no `react` suggested when none would do, and the
  message says to give the line that answers events its own output in the
  test: its own mask on the same lines, or its own port. A deliberate answer
  queued behind the answer to an earlier event (PA23's second S while the
  first tone plays) is timed from the change before it, not from its event:
  a right program that gives it up to `react` sooner or later can fail. The
  grader takes an answer as queued when it stays where it is with its event
  alone a little later (by `react`, or less when the next event is closer);
  a queued answer is checked against the changes that come without the
  earlier events too as if it moved by up to `react` either way, which may
  refuse a test a right program would pass. When the solution's run without
  the earlier events fails, a queued answer is not checked. When the change
  in the way is the answer to an earlier event on the same line (PA23 with
  the second S at 200 ms, as the first tone ends at 211, where a right
  program that looks late plays it at once), the refusal still calls that
  change a time of the solution's own and asks for an output of its own;
  moving the later event away from the earlier answer is the fix. The
  changes since an event are looked at up to the next event only: a later
  event, even one the solution ignores, ends that stretch, so an earlier
  answer's change next to a blink after that event is not checked (a key at
  1 ms that turns a line on for 50 ms with a blink near 80 ms on the same
  mask is refused; with a key the solution ignores at 21 ms, it is accepted,
  and programs that look every 5 or 20 ms fail). A solution that polls and
  then waits, with a wait about as long as its polling interval, cannot have
  its wait graded: no `react` grades it right, and when its test is refused
  the message says so (this solution polls and then waits; its wait can't be
  graded reliably. Make the solution read the input in a tight loop, so its
  delay is just the wait, or grade the order only). A wait after a poll is
  checked only when it is well over `react` and the polling interval
  together: a program that forgets a shorter one passes. A reaction is
  bounded only by `react`: a program that answers sooner than the solution
  passes, whatever made it quicker. An event the solution ignores may come
  closer than `react` before one it answers, so a program that reads one key
  per look may take two looks to reach the second and fail; keep such events
  `react` apart too. Which event a change answers is found by running the
  solution without it, with the floor as the margin: a change that an event
  moves by less than the floor counts as not answering it, and is timed from
  the change before it.
- Every edge of a line counts: a right tone that ends on the other level than
  the solution's fails, and the feedback names a duration. `assignment.md`
  must fix the levels (`grader/README.md`, Writing `assignment.md`).
