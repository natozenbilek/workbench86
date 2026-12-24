# workbench86 manual

Everything the page does, and how. [README.md](../README.md) has the quick start.

workbench86 is an IDE and an 80286 simulator that run in the browser. You write an 8086 assembly program, run it step by step in the simulator while you watch the registers and the memory, and then upload it to the lab board, the DIGIAC 2000 with its 80286 CPU board (see [The board](#the-board)).

Use Chrome or Edge. Every browser runs the editor and the simulator. Uploading a program to the board is tested in Chrome and Edge (see [Browser support](#browser-support)).

First time here? Do the first program in [README.md](../README.md), or the short one in [Your first program](#your-first-program) below. Then read [Editor](#editor), [Run controls](#run-controls), [Debug panel](#debug-panel) and [Worth knowing before you write a program](#worth-knowing-before-you-write-a-program). The rest of this manual is for looking things up.

## Your first program

The quickest start is on the page itself: press First lesson on the welcome screen, or How to use in the header's ⋮ menu. The first lesson runs a program of two lines with Step and goes back, in small steps. In the second you change the program and assemble it, the third is about Run, Pause, the speed and Reset, in the fourth Assemble finds an error, the fifth reads what a Step did, the sixth is about the list beside Step, the seventh about files and saving, the eighth about the cable to the board, the ninth about how a letter goes over it, the tenth about connecting the board, the eleventh about an upload, the twelfth about its errors, the thirteenth about the page while a board is connected, and the last puts all of them into one drawing. [Lessons](#lessons) says how they work. Below is a longer program, one you type yourself.

The page has three columns. On the left is the Explorer, with your files and the examples. In the middle is the editor. On the right is the Debug panel: the run buttons are at its top, and the registers and the memory are under them.

This program adds 5 and 3. To make it, click New at the top of the Explorer, type `add` and press `Enter`. New writes the first three lines. Type the other five lines under them. The comments after `;` are only for you, so you can leave them out.

```asm
; add
        ORG     0100H
        INCLUDE PATCALLS.INC

        MOV     AL,5        ; AL = 5
        MOV     BL,3        ; BL = 3
        ADD     AL,BL       ; AL = AL + BL = 8
        MOV     AH,EXIT     ; AH = 4: the EXIT call
        INT     28H         ; call the monitor: it ends the program
```

- `ORG 0100H` says where the program starts in memory: at offset 0100H (see [Worth knowing before you write a program](#worth-knowing-before-you-write-a-program)).
- `INCLUDE PATCALLS.INC` gives Merlin, the assembler that comes with the board, the names of the board's ports and INT 28H calls, such as `EXIT`. workbench86 knows these names already; the line is there so that the same file also works with Merlin.
- `MOV AH,EXIT` and `INT 28H` end the program. `INT 28H` calls the board's monitor, the program in the board's ROM, and AH says which service you want. `EXIT` (04H) ends the program (see [PAT monitor calls](#pat-monitor-calls-int-28h)).

Now run it one instruction at a time:

1. Press Assemble, or `Ctrl+Enter`. The status bar at the bottom of the page says `Assembled 5 instructions. CS:IP=0080:0100 SP=FFF0`. The editor marks line 5 with a blue bar: line 5 holds the next instruction to run.
2. Press Step. It runs `MOV AL,5`, and the editor marks line 6. The General purpose registers card shows AL = 05.
3. Press Step four more times. After `ADD AL,BL`, AL is 08. After `INT 28H`, the status label at the left end of the status bar says HALTED, and the status bar says `HALT. 5 instr.`
4. Press `← Back`. It undoes the last Step: the program is before `INT 28H` again, the editor marks line 9, and the status label says READY.
5. Press Reset, then Run. The program runs from its start to its end without a stop, and the status label says HALTED again.

The sections below explain each of these buttons.

## Feature tour

### Editor

The editor is the middle column. It has a tab for each open file. Hovering over a tab, or over the file type at the right of the status bar, shows the folder and the file. Syntax highlighting covers assembly and the five languages the transpiler reads.

`F1` opens the ISA reference guide, with Overview, Registers, Instructions, Addressing, and I/O & Peripherals tabs. Hovering over a mnemonic or a register also shows what it does. Hovering over a label or another name highlights its other uses.

`Enter` starts the new line at the indentation of the line above. In an `.asm` file, after a label at the start of the line, it starts the new line at the code column (8 spaces). `Shift+Enter` starts the new line at the left edge. `Tab` goes to the next tab stop (every 8 columns, the editor's tab size), or indents the selected lines.

In `.asm` tabs the editor offers ghost completion: it shows the rest of a word in grey after the cursor. For example, type `AD` at the start of a line. A grey `D` appears after it, to make `ADD`. Press `Tab` to accept it, or go on typing. While a suggestion shows, `Tab` accepts it and does not move to the next tab stop. When more than one word fits, `Alt+Down` and `Alt+Up` show the next and the previous one: `AD` and then `Alt+Down` shows `ADC`.

`Ctrl+F` in the editor opens find and replace. It matches plain text, not regular expressions. It ignores case unless the case button is on. It has Replace and Replace All. `Enter` and `Shift+Enter` go to the next and the previous match.

`Ctrl+Shift+P` opens the command palette: find a command by typing part of its name.

The editor has its own undo, not the browser's. It keeps 200 states. `Ctrl+Z` and `Ctrl+Y` work only in the editor. Switching tabs empties the undo list.

When Assemble finds errors, a banner above the editor lists them, one on each line. Their line numbers turn red, and the editor scrolls to the first one. With two or more errors, the status bar shows how many there are and the first one, such as `3 errors. Line 6: Unknown name SZTABLEX`; its tooltip shows the same. With one error, the status bar shows that error.

An `.asm` tab is also checked while you type. A moment after you stop typing, the text is assembled without loading anything: the registers, the memory and the status bar stay as they are. A line that would not assemble gets a red line number and a wavy line under its code. Point at either one to see the message. The line you are typing is not marked until the cursor leaves it. A button at the right of the tabs shows ✓ or the number of errors, and opens the Problems tab. `F8` goes to the next marked line, and `Shift+F8` to the previous one.

The Problems tab is in the panel under the editor, next to Terminal. It lists the errors that the button counts, one row each, such as `Line 14: Unknown label HERE1`. A click on a row, or `Enter`, puts the cursor at the start of that line and shows the message, as `F8` does. `Escape` goes back to the editor and leaves the panel open.

`Cmd+click` on a Mac, `Ctrl+click` elsewhere, goes to where a name is defined: a label, an `EQU` name, or a `DB` or `DW` line. On `INCLUDE PATCALLS.INC`, or on a PATCALLS name that the program does not define itself, it opens PATCALLS.INC (built-in). This is a read-only tab with every name, its value and a line on what it is. workbench86 writes it from its own table, so it is not the course's file.

#### Editor details

Ghost completion: at the start of a statement, it suggests mnemonics and the directives that can start one (`ORG`, `DB`, `DW`, `END`, `INCLUDE`). Some names come after the others that start the same way: `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ`, `LOOPNZ`, and the other names of eight jumps (`JNA`, `JNAE`, `JNB`, `JNBE`, `JNG`, `JNGE`, `JNL`, `JNLE`). So `AD` suggests `ADD` first, and `JN` suggests `JNC` first. A word that is already whole, such as `PUSH` or `JNA`, gets no suggestion. `PUS` shows `PUSH`, then `PUSHF` and `PUSHA`, so each word can be reached. In the operand field, ghost completion suggests registers first, then labels and `EQU` names, then the `PATCALLS.INC` symbols. Where a port goes (after `OUT`, and after `IN AL,`), the board's ports come first, then `DX`.

The command palette finds a command by a fuzzy match on part of its name. It has 37 commands: the lessons, assemble, the next and the previous error found while typing, Problems, go to definition, PATCALLS.INC (built-in), run, step, the five steps of the menu beside Step, step back and forward, a breakpoint on the cursor's line, reset, the theme, Ports, Export/Import, the ISA guide, Connect Device, Upload Program, the file actions including the two zip actions, closing a tab, collapsing or expanding all panels, Settings, and hiding or showing the files, the Debug panel and the bytes column.

With no tab open, a welcome screen offers New file, Open a file from this computer, First lesson (later Next lesson, with its name) and Start with assignment PA01. The editor behind it takes no focus and no typing. Assemble and Upload then say to open a file, and leave the loaded program as it is, running or not. The message goes when a file comes to the front. Reset starts that program again as it was loaded ([Run controls](#run-controls)).

The error banner: a long list scrolls inside the banner, which is about five errors high, and starts at its first error. A line cut at the bottom shows that there is more. `Tab` goes past the list to the banner's ×, Dismiss the errors, which gives the focus back to the editor. Problems lists the same errors, one row each. A screen reader reads the status bar's line once, without interrupting, not the whole list. The list is named Errors; a click focuses it, so that you can select and copy it. The banner stays until the next edit of that file, also with Check while typing off, or until another file comes to the front. Its line numbers are those of the text it assembled. The status bar's line goes with it. A refused Assemble (in a Markdown tab, or with no file open) and a refused Upload go the same way. If another message, such as a folder error, has taken the banner since then, it stays.

The check while typing: a change that does not reach the line you are typing, such as one from another workbench86 tab, leaves its marks. When such a change adds lines above, the line you are typing moves with them and is still not marked. A file of more than 256 K characters, or one whose check takes more than half a second, is not checked while typing, and the button shows …. Check while typing, in the View tab of Settings, turns the check off.

The Problems tab: the list follows your typing and the tab you switch to. With no error it says No problems. In a tab that is not an `.asm` file, it says that errors are found in `.asm` files, and the tab shows no count. The check does not run when Check while typing is off, when the file is too long for it, or when the file is an `.inc` or `.txt` file (Assemble takes those as assembly too). There Assemble fills the list: it shows the errors of the last Assemble of that file, the lines the red numbers show, until the next Assemble. A line above the rows says so. The pointer on a red number and `F8` show their messages too. Lines added or removed above an error move its row and its red number with it. An error on a line changed since then leaves both until the next Assemble, and the line above the rows says that the changed lines wait for it. When every error has left that way, the tab shows no count, and the list says to Assemble again, not that there are none. One step that changes two places, such as an Undo of quick edits or Replace All, keeps the errors on the lines between them. An Undo back to the text that was assembled brings back every error. A row keeps the focus when rows come or go above it, and the focus comes back to an error whose row was gone for a moment. After a reload the panel opens on Terminal again. The × at its right hides the panel. In a narrow editor column, the terminal's G, T and Copy buttons go to a second row of the panel's header. The panel grows by that row, so the terminal's text keeps its height.

Go to definition: when a name is defined twice, it goes to the definition above the click, or, with none above, to the last one, as the assembler reads it. With the key held, the pointer over such a name says where a click goes. In a file too long or too slow for the check while typing, it says so only after a click there, until the next edit. A click on a name that is defined nowhere says so. The command palette has Go to Definition, for the name at the cursor, and Open PATCALLS.INC (built-in). The PATCALLS.INC tab is not kept, downloaded, assembled or uploaded, and a reload closes it.

### Run controls

The run bar is at the top of the Debug panel, the right column. From left to right it has Assemble, `← Back`, Step with its `▾`, `Fwd →`, Run and Reset, and then the speed menu. The bar stays at the top while the panel scrolls.

Assemble turns the editor's text into bytes and loads them into the simulator's memory. It also sets the registers to their start values (see [Worth knowing before you write a program](#worth-knowing-before-you-write-a-program)), and the editor marks the line of the first instruction. Press the button, or `Ctrl+Enter`. On a `.c`, `.cpp`, `.py`, `.java` or `.go` tab, the same button reads Translate to ASM (see [Transpiler](#transpiler)). Opening an example, or switching back to its tab, assembles it and resets the simulator. Your own files and the language samples wait for Assemble.

Step runs the instruction on the line that the editor marks. The editor then marks the next line to run. Current instruction, the top card of the Debug panel, shows the instruction that has just run. In [Your first program](#your-first-program), the first Step runs `MOV AL,5` on line 5, and the editor then marks line 6. When the next line is out of view, the editor scrolls to it. A string instruction with a `REP` prefix runs to its end in one Step. When an interrupt is due, Step takes the interrupt in place of an instruction (see [Model and simplifications](#model-and-simplifications)).

The simulator keeps a history of your steps, so that you can go back. Every Step is one entry of the history. A whole Run is one entry too, and so is each bigger step from the `▾` menu (see [Bigger steps](#bigger-steps)). Back keeps the last 500 entries, and older ones are dropped.

`← Back` undoes the last entry of the history: the registers, the memory, the ports and the board's devices go back to what they were before it. `Fwd →` does again a step that Back undid, so Fwd works only after Back. In the first program, Back after the last Step goes back to before `INT 28H`. Back's tooltip says how many steps you can undo and what the last one was, as in `(3 steps to undo; the last is a Step)`. Fwd's tooltip says how many steps you can redo and what the next one is.

Run runs the program, one instruction after another, until something stops it. While it runs, the button reads Pause, and the status label says RUNNING. The speed menu next to the buttons sets how fast it runs: 5, 20, 100 or 500 Hz, or Max. Here Hz means instructions a second. At 20 Hz, the default, Run executes about 20 instructions a second, so you can follow the program in the editor. Max runs the instructions in batches of 500, as fast as the browser can.

A Run stops in one of these ways, and the status label then says what happened:

- The program ends with `INT 28H` `EXIT` or with `HLT`. The status label says HALTED, and the status bar says how many instructions ran, such as `HALT. 5 instr.` With the timer on, a `HLT` may wait for the timer's interrupt instead (see [Model and simplifications](#model-and-simplifications)).
- The program reaches a breakpoint (see [Breakpoints](#breakpoints)). The status label says READY, and the status bar says `Breakpoint: line n`.
- You press Pause. The status label says READY.
- An instruction fails: a divide by zero, a quotient that does not fit, or an unknown opcode. The status label says ERROR. The simulator does not take INT 0.

A program that ends in a loop, as many lab programs do, runs until you press Pause. After HALTED or ERROR, Step and Run do nothing: press Reset to start again, or `← Back` to go back. The status bar shows the last message. A message with a count, such as the message of a breakpoint set or of Translate to ASM, is shown in the longest form that fits the bar. When it is cut off or shortened, hover over it to read all of it.

During a Run, the editor follows the line; at 100 Hz and above it moves at most five times a second. When you scroll the editor yourself, or type a key in it, the view stays where it is until you press Run, Step, Back or Fwd, or until a new Assemble or Reset succeeds. A Run is one entry of the history: Back after a Run goes back to where the Run started (see [How the simulator works](#how-the-simulator-works)). When a program uses the MUART timer or `WTNMS` and runs below Max, the status bar shows `Tip: use Max speed (this program uses the MUART timer)`, or `WTNMS`. The MUART timer counts executed instructions, one tick per 50. A `WTNMS` wait is real time, but the instructions around it run at the chosen speed, so such programs take minutes at the slower speeds.

Reset starts the program again, as on a freshly opened page. It assembles the editor's text again, so the changes you made since the last Assemble count. It also stops a Run, and clears the keyboard queue, the timer, pending interrupts and the piezo. Like every Assemble, it stops Timer 1, clears a pending interrupt, and puts the motor's disc encoder and the ADC back as they are on a freshly opened page. Import does the same before it loads its bytes. So after Reset a program runs as on a freshly opened page, whatever ran before it.

When the editor's text does not assemble, Reset leaves the old program in place, paused: its sound comes back and its wait goes on at the next Run or Step. With no file open there is no text to assemble. Reset then starts the program in memory again as it was loaded: the last Assemble's bytes, or the last Import's, come back, and a Run stops as above.

#### Breakpoints

A breakpoint is a mark on a line number. Run stops before it runs the instruction on that line, and the status bar says `Breakpoint: line n`. Press Run to go on from there, or Step to run that line alone. To set or clear a breakpoint, click the line number. The number gets a purple mark.

`F9` in the editor, or the command palette's Toggle Breakpoint on This Line, does the same on the cursor's line. The status bar then says the line and how many breakpoints the file has, such as `Breakpoint on line 12 set (5 in all).`, in a shorter form when the window is narrow. Its tooltip lists them all, and a screen reader reads out the list (it cannot read the line numbers).

Run stops at the breakpoints of the file that was assembled, whichever tab is in front. A Run that starts at the breakpoint where a Run stopped does not stop there again, so Run goes on from a breakpoint. An interrupt taken is a step of its own, so a breakpoint on the first line of an interrupt handler stops a Run that enters the handler by the interrupt. A breakpoint on a line with no instruction never stops a Run.

Each file has its own breakpoints, and they come back after a reload. More about where they are kept, and how they follow the lines when you edit, is in [Breakpoints: details](#breakpoints-details).

#### Bigger steps

The `▾` beside Step opens a menu of bigger steps:

| Item | Key | What it does |
|---|---|---|
| Step over | `F10` | runs the `CALL` on the marked line until it returns |
| Step out | `Shift+F11` | runs until the `CALL` the program is in returns |
| Back out | | goes back to before the `CALL` the program is in |
| Next iteration | | runs one pass of the loop the program is in |
| To the loop's end | | runs the rest of that loop |

`F11` is Step. On a Mac, press these keys with `Fn`.

Step over, Step out, Next iteration and To the loop's end are each one entry of the history, as a Run is: one Back undoes the whole step. Current instruction then says what the step changed and how many instructions it ran. These steps run at full speed, whatever the speed setting. They stop at a breakpoint, at `HLT` and at Pause.

<img src="screenshots/step-over.png" width="420" alt="The Debug panel after Step over on the CALL ADD_NUMS line of subroutine-demo.asm. Current instruction shows RET, then RET → 0103, then three lines: Step over: 4 instructions; AX:0000→0030 | IP:0100→0103 | PF:0→1; Below SP: 2 bytes pushed and popped again. Below it, AX is 0030, SP is still FFF0 and IP is 0103.">

The examples below use this program. DELAY is a procedure: code that a `CALL` runs, and that goes back with `RET` to the line after the `CALL`. Here DELAY counts CX down from 3 to 0.

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        CALL DELAY
        MOV  AH,EXIT
        INT  28H
DELAY:  MOV  CX,3
D1:     LOOP D1
        RET
```

After Assemble the editor marks line 3, `CALL DELAY`. Step over runs the whole DELAY procedure, with its loop, and stops on line 4, the line after the `CALL`. Current instruction says `Step over: 6 instructions`. On a line that calls nothing, Step over is the same as Step. On an `INT` that the program handles itself, and on an interrupt that is about to be taken, Step over runs until their `IRET`. `INT 28H` is one instruction, for Step over too.

Step out is for after you have gone into a procedure with Step. Assemble again, and press Step on line 3: the program goes into DELAY, and the editor marks line 6. Press Step twice more: the editor marks line 7, and CX is 2. Now Step out runs the rest of DELAY and stops on line 4, after the `CALL`. Current instruction says `Step out: 3 instructions`. Step out works the same way in an interrupt handler that you have gone into with Step. When the program is in no procedure or handler, Step out says so and does nothing.

Back out goes the other way. Go into DELAY again as above: Step on line 3, then two more Steps. Back out goes back to before the `CALL`: the editor marks line 3 again, and the status bar says `Back out: 3 steps back, to before the CALL at line 3.` Back out takes as many Backs as it needs, so `Fwd →` brings the steps again one by one. Back out works the same way for an interrupt that you have gone into with Step. Back out adds no entry to the history: it only goes back.

In a few rare cases, Back out cannot go back to just before the `CALL`. An open `CALL` here means a `CALL` that has not returned yet; the simulator keeps the last 1,000 of them.

- If the `CALL` is older than the 500 steps Back keeps, Back out goes to the oldest step and says so.
- If a Step over or a Run went into the `CALL` from before an outer `CALL`, one Back undoes that whole step. Back out then names the outer `CALL` it went back to.
- If that step began elsewhere, such as in a procedure that has returned since, or if the outer `CALL` is older than the 1,000 open `CALL`s the simulator keeps, Back out names the line the step began on instead.

#### Loops

Next iteration and To the loop's end need a loop. A jump back is a conditional jump, `JMP`, `LOOP`, `LOOPZ`, `LOOPNZ` or `JCXZ` to its own line or to an earlier line. The loop is the lines that the program passes through on its way from the jump's target back to the jump. Take this loop:

```asm
        MOV  CX,3
TOP:    ADD  AL,2
        INC  BX
        LOOP TOP
```

The loop is the three lines from `TOP` to `LOOP TOP`. While the next line to run is in the loop, the line numbers of the loop have a green bar at their right. So you see what Next iteration and To the loop's end will run. When one loop is inside another, the bar marks the innermost loop around the next line. Here the bar shows after the first Step, when the program is at `TOP` with CX = 3. AL and BX are 0, as after every Assemble.

Next iteration runs one pass of the loop. It stops when the program is back on the loop's first line, here `TOP`. After it, AL is 2, BX is 1, and CX is 2. When the loop ends during the pass, Next iteration stops on the line after the loop and says so.

To the loop's end runs the rest of the loop and stops on the line after it. From `TOP` with CX = 3, it stops on the line after `LOOP TOP` with AL = 6, BX = 3 and CX = 0.

Each of the two is one entry of the history, as Step over is. Several jumps back to the same line make one loop. A `CALL` or an interrupt inside the loop runs whole, and the procedure it calls is not part of the loop. Code elsewhere that the loop jumps to, and that jumps back into the loop, is part of it. A jump back to code from which the program never comes back to the jump, such as an error routine that ends with `HLT`, makes no loop. An imported program has no loops.

#### When a step stops early

Sometimes a procedure does not go back to where it was called from. Then Step over and Step out stop where it went, and the status bar says why. The usual cause is a `PUSH` without its `POP`:

```asm
        ORG  100H
        MOV  AX,5
        CALL F
        HLT
F:      PUSH AX
        RET
```

Here `RET` takes the 0005 that `PUSH AX` left on the stack, not the return address. The status bar says `RET at line 6 went to 0005, not back after the CALL at line 3 (line 4): the stack had 2 bytes more than the CALL left on it (a PUSH without its POP?).`

Step over and Step out also stop with a message in three more cases:

- An interrupt handler ends with `RET`, or a procedure ends with `IRET`.
- A return address leaves the stack without a `RET` (by a `POP`, `ADD SP` or `MOV SP`), or `SS` changes.
- A procedure has not returned after 5,000,000 instructions, for example because it waits for a key. The message names the port the procedure reads, if it reads one.

Some loops have no way out: no jump in them leaves them, and none of their lines is a `CALL`, `RET`, `IRET`, `HLT` or `INT`. An example is `HERE: JMP HERE`. To the loop's end says so at once. A loop that has a way out but does not take it, such as a loop that waits for a key or a sensor, stops after 5,000,000 instructions. The message names the port the loop reads, if it reads one. A key read with `INT 28H` reads no port, so then the message says that the loop may wait for a key.

#### Regions

You can also mark steps of your own. A region is the lines from a line whose comment is `;@step` to a line whose comment is `;@end`. When the program comes to a region, Step runs the whole region as one step. The marks are comments, so Merlin assembles the file in the same way.

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        MOV  AL,1
;@step
        ADD  AL,AL         ; AL = 2
        ADD  AL,AL         ; AL = 4
        ADD  AL,AL         ; AL = 8
;@end
        MOV  AH,EXIT
        INT  28H
```

The first Step runs `MOV AL,1` and stops on line 5, the first line of the region. The second Step runs the three `ADD`s as one step and stops on line 9. AL is 8, and Current instruction says `Region: 3 instructions`. One Back undoes the whole region.

Step runs a region until the program leaves its lines, or returns from it. A `CALL` or an interrupt inside the region runs whole. Step over does at a region what Step does. One region may not begin inside another, and Assemble says so. To look inside a region, put a breakpoint on one of its lines. A Step or a Run stops there, and from there Step goes on one instruction at a time until the program leaves the region.

A region can also catch a common mistake: a procedure that changes a register in which its caller keeps a value. PA20 prevents this mistake with `PUSHA` and `POPA`. Write `changes` after `;@step`, and then what the region may change. After Step has run the region, the status bar compares this list with what the region really changed. In this program the caller counts in CX, and DELAY counts in CX too:

```asm
        ORG  0100H
        INCLUDE PATCALLS.INC
        MOV  CX,3          ; the caller counts in CX
AGAIN:  CALL DELAY
        LOOP AGAIN
        MOV  AH,EXIT
        INT  28H
;@step changes FLAGS
DELAY:  MOV  CX,100        ; DELAY counts in CX too
D1:     DEC  CX
        JNZ  D1
        RET
;@end
```

Step on `CALL DELAY` stops on line 9, the first line of the region. The next Step runs the region, returns to `LOOP AGAIN`, and the status bar says `The region at lines 9–12 changed CX too, which its ;@step line does not list.` DELAY has set CX to 0, so `LOOP AGAIN` no longer counts to 3. Make `PUSH CX` the first instruction of DELAY, and `POP CX` the last one before its `RET`. Then the status bar says that the region changed only what its `;@step` line lists.

The list after `changes` can hold registers (`AL` for half of `AX`), `FLAGS`, and places in memory. A place is one byte, such as `DS:1000H` or `DS:BUF`, or several bytes, such as `DS:1000H..1003H`, written without spaces. `changes nothing` says that the region changes nothing. When the program ends in the region's own lines (not in a procedure that the region calls), the status bar gives the same result after `HALT. n instr.`

Some things are not compared: IP; the bytes that pushes leave below SP; the room that a procedure makes there for its own variables with `SUB SP` and a number (`SUB SP,4`); ports; what an interrupt handler writes during the step; SP after a return out of the region; and CS and FLAGS after an `IRET`, which puts them back.

The ideas of these steps, which follow the program's calls, loops and regions, and of the net effect are Cyrus Omar's (University of Michigan).

#### Breakpoints: details

Breakpoints are for `.asm` files. In a `.c` or `.md` file, or in PATCALLS.INC (built-in), a click or `F9` says so in red in the status bar. If such a file shows a breakpoint mark, a click still removes it.

A rename or a move in My files takes the breakpoints along. A copy starts with the original's breakpoints, and the original keeps its own: the copy that an edit of an example makes, Make an editable copy and Duplicate. A new file starts with none, also under the name of a deleted file, and deleting a file drops them. Stop using the folder keeps them stored with each file's text. Binding the folder again, in this tab or in another, brings them back to a file that has not changed since; a file that has changed starts with none. Up to 100 lines in each of the 50 files changed last are kept. When the browser's storage is full or blocked, a line above the editor says so once, with the Watch rows if they cannot be kept either, and the breakpoints last while the page is open.

A breakpoint follows its line when the text changes: by typing, a paste, Undo, Replace All, Open over a file of My files, Translate to ASM again (in the file it writes), or a change from the bound folder or from another workbench86 tab. A line added or deleted above it moves it. A breakpoint on a line that is edited stays there, and one on a deleted line goes. A line moved in one change, such as two lines pasted in the other order, takes its breakpoint along. A cut and a paste are two changes, so the cut takes the breakpoint away. Where several lines were replaced at once, the first of the old lines goes to the first of the new ones, and so on while there are new ones.

The text alone decides this. So among identical lines, such as three `NOP`s, deleting the one with the breakpoint takes the last of them away and leaves the breakpoint. A new line typed the same as the line beside it can be taken for that line, and a breakpoint on it then stops at that line's instruction. Undo brings a deleted line back, but not its breakpoint. A breakpoint on a line with no instruction never stops a Run. For example: you press `Enter` on a label's line, the instruction moves to the next line, and the breakpoint stays on the label's line, which has no instruction.

Two workbench86 tabs show one file's breakpoints alike, as they show its text, and the change made last wins. In the other tab they move when the new text gets there. A breakpoint set there while this tab has typing that is not saved yet is moved onto that typing here. A file deleted in one tab keeps its breakpoints in a tab where it stays open, and Stop using the folder in one tab keeps them stored for both tabs.

When the assembled file has changed since Assemble, the lines of the program move with each change by the same steps as the breakpoints. So a breakpoint stops at the instruction of the line it is drawn on, also after a line was moved or copied, after Undo brought back a deleted or cut line, and when the change came from another workbench86 tab. A breakpoint on a line added since Assemble stops nowhere until the next Assemble. After a change since Assemble, the n of `Breakpoint: line n`, the line of IP that the editor marks, and the rows of the bytes column (see [Settings and cards](#settings-and-cards)) are where the instruction's line is now, also when the line was moved. An edit after the stop renumbers n, and when the edit deleted the line, the status bar says so.

### Debug panel

<img src="screenshots/debugger.png" width="420" alt="The workbench86 Debug panel after 52 steps of fibonacci.asm. At the top are the run controls, then Time and Stopwatch. Under them the cards are in one scrolling column: Current instruction with the Cycle and Instr counts, the general purpose, segment and control registers with the flags, the PAT Display, the stack at 0080:FFF0, and the Memory card at 0080:3000, which already holds the first Fibonacci numbers 00 01 01 02 03 05 08 0D. LEDs, Keypad, Execution Trace, Watch and I/O Log are closed, as buttons at the bottom.">

The Debug panel is the right column. Under the run bar it is a column of cards that open and close. Click a card's title to open or close it. At first only the register cards are open: Current instruction, General purpose registers and Control. A closed card's header still says what it holds: Stack its SS:SP, Control the flags that are set, Memory the address it shows.

| Card | Contents |
|---|---|
| Current instruction | The instruction that has just run, and in plain words what it did. Under them, what the last step changed (see below the table). This card cannot be collapsed |
| General purpose registers | AX, BX, CX and DX with their high and low bytes, then SI, DI, SP and BP. A register that changed flashes |
| Segment registers | CS, DS, SS, ES |
| Control | IP, FLAGS as hex, and the 20 bit physical address of CS:IP. Under them the flags OF, DF, IF, TF, SF, ZF, AF, PF, CF, with the set flags lit |
| PAT Display | The last 8 characters of INT 28H text output, drawn as a 7 segment display |
| LEDs | The two LED bars of the Applications Module, on `UPORT1` (90H) and `UPORT2` (92H), bit 7 on the left. A bit is lit when the model drives it as an output and the program wrote a 1 there. An input bit is drawn as a dashed ring. Port 1 bits are outputs where `UPORT1CTL` has a 1, and Port 2 is an input while `UMODEREG` is 00H. The number at the end of a row is the latch, the byte last written to the port |
| Keypad | Keys 0 to F. A key adds the ASCII code of its label, letters in upper case, to the keyboard queue that `INT 28H` `GETIN` reads, and the queue is shown under the keys. Clear empties it |
| Stack | 16 words from SS:SP upward, with the word at SP marked |
| Memory | 64 bytes in hex and ASCII, 8 to a row. Type `seg:off`, or a bare offset in segment 0080, and press View or `Enter`; the default is 0080:0100. The lab sheet's form works too, with a segment register and an optional `H` (`DS:1000H`), and so does `[1000]`. The IP and SP buttons make the view follow CS:IP or SS:SP; View or `Enter` stops that and shows the typed address. Bytes that changed are highlighted |
| Execution Trace | Instructions executed with Step, with their register changes. It keeps 500 and shows the last 80 |
| Watch | Up to 16 expressions (a 17th is refused, and the status bar says so): a register name, a hex `seg:off` such as `0080:1000`, a segment register and offset such as `DS:1000` or `DS:1000H`, a hex offset in DS such as `1000` or `[1000]`, a register in brackets such as `[SI]`, or a label, shown as its address and the byte at CS:label. The list comes back after a reload. When the browser's storage is full or blocked, a line above the editor says so, and the list lasts while the page is open |
| I/O Log | The last 30 IN and OUT operations, with a timeline strip of the last 60 above them |

Current instruction shows what the last step of the history changed: a Step, a Run, or a bigger step from the `▾` menu (see [Run controls](#run-controls)). Back out is not a step of its own, because it only goes back. The card has one line for each kind of change:

- every register that changed, and each flag on its own (`ZF:0→1`);
- the memory written. Bytes next to each other are one place (`DS:0300–0363: 100 bytes, all 55H`). Where ES is not DS, a place is also given by its `ES:` name. The words pushed on the stack are shown too, and the bytes that a push left below SP and a pop took back are counted apart;
- the ports written and read, with a count and the last value (`OUT 90H: 20 times, last 00H`);
- for a step of more than one instruction, or an interrupt taken, how many instructions and interrupts it took.

A byte that was written and then put back to its old value is not shown. During a Run or a bigger step, the card follows the step. The idea of showing a step by its net effect is Cyrus Omar's (University of Michigan).

The bytes column is a column next to the line numbers that shows each line's address and bytes. Turn it on in the View tab of Settings (see [Settings and cards](#settings-and-cards)). With it on, the bytes of the instruction that has just run also come under the mnemonic in Current instruction. Each byte is under the name of its field: a prefix such as `ES:` or `REP`, opcode, ModRM, displacement, immediate. The ModRM byte is also shown as its three parts in bits, with what each part says. Under all of this, the card shows the latest warning or note (see [Warnings](#warnings)).

In the Current instruction header, Cycle is the number of 80286 clock cycles the executed instructions take, and Instr is the number of instructions. Above the cards, Time is Cycle divided by the processor clock chosen next to it (8 MHz unless changed), plus the time that `WT1MS`, `WTNMS` and `TONE` wait. The cycle counts come from the real address mode column of the 80C286 datasheet (Renesas FN2947), which assumes no wait states. The datasheet adds that real programs take about 5% more on average. The code inside other `INT 28H` calls and a `HLT` waiting for the timer are not counted, and the board's clock has not been confirmed yet. Back and Fwd take Cycle and Time back and forward with the step. Stopwatch shows the time since its Zero button was pressed, or since Assemble. To time one part of a program, stop at a breakpoint before it, press Zero, then Run to a breakpoint after it. When Back goes to before the Zero point, the stopwatch counts from the start again.

### Warnings

While a program runs, the simulator notes four things under the Current instruction card. It never stops the program, and it never changes a register, a byte or a port. It only watches the memory addresses that the instructions use.

| Kind | When |
|---|---|
| Warning | `POP`, `RET`, `IRET`, `POPF` or `POPA` takes a stack word that nothing pushed: a `RET` too many, or a `POP` without its `PUSH` |
| Warning | The program writes into its own instructions: the stack has grown down into the code, or a pointer is wrong |
| Warning | An instruction starts where the program has no instruction: the program ran past its end without `EXIT`, into its data, or jumped or returned to a wrong address. The hardware guide gives this as the cause of `ERROR 30` (Invalid Opcode) on the board. Noted when the run leaves the program, not again for every step it stays out |
| Note | The program reads memory that it never wrote and that is not part of the program. Many lab programs do this on purpose: their input is entered on the board with the monitor before `G`. Here that memory reads 00. Noted once per address. The system RAM below 0080:0000 (00000H to 007FFH in the lab sheet's memory map: vectors and monitor data) is left out |

The card shows the latest warning, or the latest note when there is no warning, with the source line and the number of warnings and notes so far. Hover over it to see the last few. While the run is outside the program, only the first two kinds are noted, and the same warning is noted once. After an Import nothing is noted until the next Assemble. A warning belongs to the step that caused it, so `← Back` takes it away with the step. None of the 53 example programs gives a warning; 10 of them get a note for the input they read from memory. Code written as bytes with `DB` counts as data, so running it gives the third warning.

### Worth knowing before you write a program

- The program is loaded at 0080:ORG. After Assemble, CS, DS, SS and ES are 0080, SP is FFF0, the other registers are 0, and IP is the ORG of the first instruction (0100H when there is no `ORG`). A line whose bytes would go past FFFF, the end of the segment, is an error, and so is an `ORG` past FFFF. On the board SS and SP are different; see [Board notes](#board-notes).
- A bare label is its address, as an immediate: `MOV AX,TABLE` loads the address of TABLE. Write `[TABLE]` to read memory, and `LEA SI,[TABLE]`; `LEA SI,TABLE` is an error.
- A memory operand with nothing to give its size is a word: `MOV [BX],5` assembles as `C7 07 05 00`, and `INC [BX]`, `MUL [SI]` and `SHL [BX],1` use the word form too. Write `BYTE PTR` for the byte form.
- Numbers are decimal (`100`), hex with an `H` suffix and a leading digit (`0FFH`), binary with a `B` suffix and at least four digits (`0101B`, `10110110B`), octal with an `O` or `Q` suffix, or a quoted character (`'A'`, and `'AB'` for a word). Some forms are read as hex: a number with a leading `0` and more digits is hex (`0100` is `100H`), and hex digits without the `H` are hex (`3F`, `1B`, `FF`). That is why a binary number needs four digits: `11B` is `11BH`, so write `0011B`. `$` works inside expressions such as `DW $`, but not as a jump target: write `HERE: JMP HERE` instead of `JMP $`.
- Expressions take JavaScript's operators `+ - * / % & | ^ ~ << >> >>> **` with JavaScript's precedence. `/` divides as JavaScript does, and the result is rounded down at the end, so `7/2` is 3 but `7/2*2` is 7. The MASM operators `MOD`, `SHL`, `SHR`, `AND`, `OR`, `XOR`, `NOT`, `HIGH` and `LOW` work with MASM's precedence, so `1 SHL 2 + 1` is 5 but `1 << 2 + 1` is 8. `SEG` and the comparison operators are not supported.
- Values are 16-bit and wrap: `-1` is `FFFFH`, and `MOV AX,70000` loads `1170H`. A byte takes a value whose 16-bit form has `00` or `FF` above the low byte, so `255`, `-1`, `0FFFFH` and `NOT 80H` fit, while `MOV AL,300`, `DB 300` and `INT 300` are errors.
- A name that is not defined is an error (`Unknown name DELAY`), except a name made only of hex digits, such as `FF`, which is read as hex. A bare label used where its address cannot be meant gets an error that says what to write: `MOV AL,COLOR` for a `COLOR DB` variable (write `[COLOR]`), and `ADD COUNT,1` or `CMP COUNT,0` (write `BYTE PTR [COUNT]`).
- Each instruction checks its operands: their number (`ADD AX,BX,CX` is an error), their sizes (`ADD AL,BX`, `MOV AL,WORD PTR [BX]`), that the first operand of `ADD`, `CMP`, `TEST` and the like is a register or memory (`ADD 5,6`), the registers in an address (`[BX+BP]` and `[SI+DI]` are errors), the count of a shift (1, `CL` or a number) and the register of `IN` and `OUT` (`AL` or `AX`, with a port up to 255 or `DX`).
- A label may be defined twice: a jump goes to the nearest definition above it. A label named like a `PATCALLS.INC` constant, such as `EXIT:`, replaces that constant in the whole program.
- `MOVS`, `STOS`, `LODS`, `CMPS` and `SCAS` without the `B` or `W`, and `SEG`, are MASM words that this assembler does not take as instructions. Write `MOVSB` or `MOVSW` (and so on), and for `SEG` write the program's segment, `0080H`. In the editor these words are not coloured where they would be an instruction, and hovering over one says what to write instead. Elsewhere the assembler and the editor take them as names: a label `MOVS:`, a name `MOVS EQU 6` or `MOVS ORG 0100H`, and `JMP MOVS`. `SEG` in an operand is refused too, except as the whole target of a jump, a call or a loop.
- A shift or rotate by a number other than 1, such as `SHL AL,4`, assembles to the 80186 form `C0`/`C1` with the count as a byte. `IMUL BX,CX,10` and `IMUL BX,10` (meaning `IMUL BX,BX,10`) assemble to the 80186 forms `69`/`6B`. The board's 80286 runs them. `IMUL BX,CX` without a constant is an 80386 instruction, and an error.
- Conditional jumps, `JCXZ` and the `LOOP` family are short only, and a target out of range is an error (`Branch too far`). `JMP` picks the short or the near form, and `CALL` is near.

### Settings and cards

The page opens in the dark theme on a first visit. The Theme item of the header's ⋮ menu names the current theme, Dark or Light, and switches to the other one. The choice is remembered.

The cards on the right open and close with a click on their header, or with `Enter` or `Space` on it. At first the register cards are open (Current instruction, General purpose registers, and Control with the flags), and the other cards are closed. The browser remembers what you open and close. A closed card's header goes to a row at the bottom of the panel, so the open cards stand together at the top. An opened card goes back to its place.

The Settings button in the header opens a window with four tabs:

- General: the theme, the language of the How to use page, and the processor clock for Time. The Theme item of the ⋮ menu, the TR | EN switch of How to use and the clock list next to Time are the same choices.
- View: Check while typing, on or off; the bytes column; how the Memory and Stack cards show memory, and whether the Memory card shows what each Step wrote (below); where closed cards go, in the row at the bottom or in place; and a button that opens the cards as at first. The bytes column is next to the line numbers. It shows each line's address and bytes from the last Assemble, beside the assembled tab only. With it on, Current instruction also shows the fields of the last instruction's bytes.
- Ports: see [Ports and peripherals](#ports-and-peripherals).
- Export / Import: see [Export and import](#export-and-import).

The Memory and Stack choices of the View tab:

- Memory shows the 64-byte dump, or the program's data: the data the program defines, by its label (`ARRAY 0080:0114 01 02 03 ...`), and every other byte of segment 0080 that the program wrote, except the stack. With the program's data chosen, Program and All buttons on the card switch between the two.
- Stack shows the words from SP up, or a marked view: four free words below SP, SP itself, and the words pushed since 0080:FFF0.
- The second choice beside Memory is What a Step wrote. It starts as hidden; choose shown, and after a Step the Memory card marks the bytes the step wrote. It goes to them when they are out of view, unless it follows IP or SP or shows an address chosen with View. A line under the card says what went there and through which address registers, as in `Last step: AL → DS:1006 (BX+SI+4), was 00, now 34`. The register cards mark the same registers: the register of the value in purple and the address registers in blue. In the dump, the bytes that SI, DI, BX, BP and SP point at carry their names. After Back the line describes the step before, after Fwd the step done again, and after a Run how many bytes the Run wrote and where. An interrupt taken before the instruction gets its own line, `the interrupt pushed FLAGS, CS and IP → SS:FFEA (SP), 6 bytes`. When the line cannot name the registers, as when an instruction wrote over its own bytes, it says how many bytes the step wrote and where. A click on the address on the line (`DS:1006`) shows that place in the dump.

Every choice is remembered. With none made, the page shows no bytes column and no line of what a Step wrote, the Memory card shows the dump, and the Stack card shows the list. General and View change neither the assembler nor the simulator. Write in the Ports tab, and Import, do change the simulator.

### Explorer and files

The Explorer is the left column. It has New, Open and Download buttons at the top. Its folders are, in order, My files, assignments, demos, hardware, scripts and languages. My files holds your own files, and the next four folders hold the example programs (see [Example corpus](#example-corpus)). `languages` holds eight built-in samples: `c/led_blink.c`, `python/counter.py`, `go/chase.go`, `java/blink.java`, `cpp/counter.cpp`, and `led_blink.asm`, `knight_rider.asm` and `fibonacci.asm` under `asm/`. A `generated` folder appears when Translate to ASM writes its first file.

New asks for a name and makes the file in My files. A name without an extension makes an `.asm` file, which starts with `ORG 0100H` and `INCLUDE PATCALLS.INC`. A file with another extension starts empty.

Open takes `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files of up to 1 MB from your computer, and puts them in My files. A file named like an example or a sample (`Fibonacci`, `fibonacci.asm`) gets `-2` there, as a copy of the example does, so the example keeps its name. Open also takes a program's bytes, a `.hex` or `.bin` file, and loads them into memory as Import does (see [Export and import](#export-and-import)). These do not go to My files, and Open file here… in a folder of My files does not take them. Download, `Ctrl+S` or `Cmd+S` saves the open file under its own name, with CRLF line ends on Windows.

The examples and the samples cannot be renamed, deleted or changed. The first change you make to one turns its tab into a copy in My files, with the example's file name, and the status bar names the copy: editing PA01 gives `pa01-subtract-byte.asm`. When a file of that name already exists, `-2`, `-3` are added, so the Fibonacci demo becomes `fibonacci-2.asm` next to the sample `fibonacci.asm`. Your edit, the cursor and undo go to the copy, and the example stays as it was. Make an editable copy puts a copy named `my-<file name>` in My files before any change.

Each row shows buttons when you hover over it: Rename and Delete for your own files, Make an editable copy for the examples, and Download for both. Right-click a file, a folder, the empty part of the tree or a tab to open a context menu. An example folder's menu only opens, closes, collapses or expands folders. The tab menu has Close, Close others, Close all, Copy path, Download, and Duplicate or Make an editable copy. A dot on a tab marks edits made since the file was opened or downloaded.

My files can have folders. To make one, right-click My files, the empty part of the tree or one of your folders, and choose New folder. You can also type a path in the New or Rename box: `lab3/odev1` makes the folder `lab3` and the file `odev1.asm` in it. `lab7/` in the New box makes the folder alone, and in a file's Rename box it moves the file into that folder. New file here, in a folder's menu, opens the New box with the folder's path already typed.

#### Folders of My files: details

Folders come first, by name, with numbers in order (`lab2` before `lab10`). A row and a tab show the file's name, and the tooltip shows its path. When two open tabs have one name, they show their folders too.

As on Windows and macOS, a change of case does not make another name. `LAB3/x.asm` goes into `lab3`, the New and Rename boxes refuse `Odev.asm` next to `odev.asm`, and Open takes such a name as that file. `ı`, `I` and `i` count as one letter, as on Windows. `İ` does too here, so a name that Windows or a Mac would take may be refused.

The box refuses what a zip could not carry to Windows: `: * ? " < > |`, `CON`, `NUL` and the other device names, a name that starts or ends with a dot, and `.` and `..`. It also refuses more than 8 folders inside each other, a name longer than 100 characters (with the `.asm` it adds) and a path longer than 240. It says why.

A folder's menu has New file here, New folder, Open file here…, Rename (F2), Delete (Del) and Download as zip. Its row has Rename and Delete when you hover over it. The ContextMenu key or Shift+F10 opens a row's or a tab's menu from the keyboard, and Enter on the zip button opens its menu.

Renaming a folder moves what is in it, and so does a change of the folders in front of a file's name in the Rename box. Open tabs follow, with their edits, cursor and undo, and so does a `.md` kept beside the code. A file renamed into a folder shows there, with its row in focus. Two files whose names differ only in case, kept from an older build, still open. A move that would give two files one name (two names that differ only in case, or names an older build wrote) is refused, and the status bar names both files.

Once My files has a folder, you can also drag its rows: onto a folder, onto a file (into that file's folder) or onto My files (to the top). A drag stays inside its group (My files, In this browser, `generated`). A folder does not go into itself, and a name that is taken is refused, not changed. A closed folder held under a drag opens after a moment.

Deleting a folder with files in it opens a dialog. The dialog says how many files there are, and first offers them as a zip. An empty folder only asks. With no folder in My files, the Explorer shows My files as one list.

### Files kept in the browser

The page keeps your files in the browser's own storage (IndexedDB): My files with its folders, the `generated` folder, the open tabs, the active tab and its cursor. All of it comes back after a reload, and after the browser is closed and opened again. There is nothing to press. A change is written 300 ms after you stop typing, at least every 2 seconds while you type, and at once when the tab is hidden or closed. On a reload or close, the last changes also go to the browser's `localStorage`, in case the browser ends the page before its storage has them; the next start picks them up. A folder stays until you delete it, also after its last file goes: the empty folders are kept in a list of their own next to the files. The theme and the panel widths are remembered too, and each file's breakpoints and the Watch list are kept in `localStorage`.

What this does not cover:

- The files are in this browser on this computer only. Another browser or another computer does not see them. Each site keeps its own files: the live site, `http://localhost:8000` and a copy opened from `file://` do not share files. Two copies of workbench86 at different paths of one site do share them.
- A private window keeps the files until the window is closed. Clearing the browser's site data deletes them, and the browser itself may delete them when the disk is nearly full. The page asks the browser once to keep them (`navigator.storage.persist()`). Chrome and Safari decide on their own, and Firefox may ask you.
- Safari deletes the files after seven days of Safari use in which you did not open workbench86. In Safari, keep a zip of your files (see [Zip backup](#zip-backup)).
- On a shared computer, the next person who opens workbench86 in the same browser sees your files. Download what you need and delete the rest from My files before you leave.
- Two workbench86 tabs keep the same files, and both show a notice about it. A file changed in one tab changes in the other too. When both tabs change a file at about the same time, neither text is lost: the one saved second moves to a new name, with `-2` added, and a note above the editor says so. More is in [Two tabs and older builds](#two-tabs-and-older-builds).

When the browser gives the page no storage (site data blocked, some private windows), or the storage fails while you work, for example on a full disk, the page keeps the files only in its memory. A reload loses them, edits to an example stay in its tab, and closing an edited example asks first. A line above the editor says so once. When the storage has not answered after 3 seconds, on a slow computer just started for example, the page does not give it up. It starts without your saved files, says so, and brings them back into My files when the storage answers. Files made meanwhile stay, and are kept from then on. When the storage holds files from a newer workbench86, the line asks you to reload the page.

To take files out of the browser, download them: Download or `Ctrl+S` for the open file, Download all as zip for all of them.

#### Two tabs and older builds

Two workbench86 tabs share the files:

- A file changed in one tab changes in the other too, unless it was changed there as well; then it stays as it is there.
- The open tabs are shared as well, so a reload opens the tabs of the tab that saved last.
- A folder made, renamed or deleted in one tab shows in the other.
- A file moved in one tab (renamed, or moved with its folder), in My files, `generated` or a bound folder, moves in the other tab too, and its open tab follows with its edits. A change made in the other tab before it heard of the move goes to the new name. If the file changed there too, both texts are kept, with a note.
- A Rename box open on a file or folder that the other tab moves closes, and says why.
- A file deleted in one tab while it is open in the other stays open there. A note says so, and a change brings the file back.
- Folders whose names differ only in case, or in how accents are written, become one folder. This happens when two tabs make them at the same moment, or when they are kept from an older build. The folder is spelled as the folder list kept in the browser has it first, so a rename in one tab stands in the other; otherwise, as most of its files have it. A file whose name is taken there gets `-2`, and the note names it.
- A breakpoint set or cleared in one tab shows at once in the other, on the same file. For one file, the change made last wins. A file that moves aside with `-2` takes a copy of its breakpoints, and the file under the first name keeps them too.
- The Watch list is each tab's own, and a reload brings back the list changed last.

An older build, such as the dated copy next to this page, opens these files too. It shows a file in a folder under its whole path, `lab3/odev1.asm`, in its flat list. It can open, change, rename and delete the file. It does not show empty folders and leaves them as they are, and its zip writes `lab3_odev1.asm`. A tab of an older build, open next to this one, may change a file that this build moved. It then writes the old name again: the change is kept under that name, next to the moved file, with a note. Reload or close the older tab.

### My files in a folder (Chrome and Edge)

In Chrome and Edge, My files can be a folder on your computer, so that your programs are ordinary files there. To choose the folder, hover over the My files row, or move to it with the keyboard, and click the folder button. You can also right-click the Explorer and choose Use a folder on this computer…. Then pick a folder and let the page edit its files. The row then reads `My files · <folder name>`. It lists the folder's `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files, with the folders in it, up to 4 deep. The files kept in the browser stay visible in an In this browser folder, which follows My files in the Explorer.

Some things in the folder are left out, and a note says when a limit was reached: hidden files and folders (a name that starts with a dot, such as `.git`), files over 1 MB, and anything past the first 300 files, 200 folders or 3,000 entries. So a large folder chosen by mistake does not lock the page. A folder whose name the New box would refuse (`aux`, `v1.`) is left out with its files, and the note names it.

`Ctrl+S` writes the open file to the folder, into its own folder there, and makes that folder if needed. On any other file, `Ctrl+S` downloads the file. Nothing else writes to the folder except Rename, which can also move a file to another of its folders (so can a drag), and New folder, which makes the empty folder there at once. Your edits are kept in the browser until you save them there, so they survive a reload too. A dot on a tab or a row means "not saved in the folder yet". New, Open, Duplicate, an edited example and Load files from a zip add their files to the folder's list, and `Ctrl+S` puts them on the disk. A file that is in the folder has no Delete: delete it in Explorer or Finder, and My files follows. The same goes for renaming, moving or deleting one of its folders.

The page reads the folder again whenever its window gets the focus. A file changed only in the folder shows the new text, and one changed only here stays unsaved. A file changed in both places keeps the text here. A note above the editor says so, and `Ctrl+S` asks before it replaces the folder's copy. Saving over a file that the page did not know about asks too. A save keeps the file's line ends and UTF-8 BOM. A file that is not UTF-8 is read and written back as Windows-1254 (Turkish Windows), and a new file gets CRLF line ends on Windows.

The page remembers the folder. On the next visit, it connects again by itself if you chose Allow on every visit when Chrome asked. Otherwise My files shows the last copies of the files and a Reconnect button, and `Ctrl+S` asks for permission as well. A folder that cannot be found, for example on an unplugged USB stick, shows Try again. Read the folder again and Stop using this folder are on the My files row and in the right-click menu. Stopping leaves the folder as it is; files with changes not saved there stay in My files as browser files.

Firefox and Safari do not have the File System Access API. The folder also needs the browser storage above. Without either one, there is no folder button.

An older build that uses the same folder reads only its top level. It drops the files of the folders inside from its list and from its copies in the browser, and it does not touch them on the disk. A file with changes not saved there keeps its text, and its `Ctrl+S` fails without writing. Back in this build the files are read again, and a file changed in both places says so once.

### Zip backup

A zip button on the My files row, shown when you hover over the row, opens two actions. They are also in the Explorer's right-click menu and in the command palette, and they work in every browser:

- Download all as zip saves `workbench86-files.zip` with every file of yours, under its Explorer folder and in its own folders: `My files/lab3/odev1.asm`, `generated/`, and, with a folder in use, the folder's name and `In this browser/`. A folder's own menu has Download as zip too, which saves that folder alone, as `<folder>.zip`.
- Load files from a zip… puts the zip's `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files into My files, in their folders, and opens the first one. A backup comes back where it was, and loading the same zip twice adds nothing.

Use it to take your files to another computer, or to keep a copy before you clear the browser.

#### Zip details

Download all as zip:

- An empty folder is a folder entry, so the zip unpacks as the Explorer shows it.
- The files are stored uncompressed as UTF-8, with CRLF line ends on Windows.
- An older build's name that Windows cannot unpack, or that has no extension, is written as Load files from a zip gives it back (`aux.asm` as `aux_.asm`, `x.` as `x.asm`). A name that needs no change is kept first, and another file that would get that name, in any case, gets `-2`, `-3`.
- When the browser keeps no files, edited examples go in as `edited examples/`.
- A folder's own zip, loaded again, comes back as that folder, whatever its name.

Load files from a zip:

- A leading `My files/` or `In this browser/` is dropped, so a backup comes back where it was. The translated files of its `generated/` go to the top of My files, and its `edited examples/` becomes a folder of My files.
- A folder that My files has takes the files, whatever the case of its name. Empty folders come too, except into a folder on your computer, where the files wait for `Ctrl+S`.
- A path from the root or with `..` is not loaded.
- A name that Windows refuses, of a file or of a folder it is in, gets `_` for what Windows refuses: `aux.asm` becomes `aux_.asm`, and `lab3/aux/x.asm` goes into `lab3/aux_`. A file more than 8 folders deep goes to the top under its name. The note above the editor names the new paths: the first three, and how many more.
- A name that is taken, in any case, gets `-2`, `-3`, and the status bar names the first three new names in the same way.
- A file is not added again when My files already has it with the same text: under the same path (in any case), under the `-2` name it would get, or under the name that Download all as zip gives that file. So loading the same zip twice adds nothing, and neither does loading a backup back into the browser it came from.
- Zips made by Windows Explorer (Turkish file names included), by Finder's Compress on a Mac and by the `zip` tool load.
- At most 300 files of 1 MB each are loaded, a zip over 64 MB is not read, and the page says what it left out.

### Markdown files

A `.md` file opens as a document, not as code: headings, lists, tables, code blocks, quotes, bold, italic and links are laid out, and nothing in it can be typed over. Its first use is an assignment: a teacher hands out a zip with `odev.md` (the task) and a skeleton `.asm`, and Load files from a zip puts both into My files. Edit as text shows the file in the editor, and Preview shows the document again. Keep beside the code keeps the document in a pane to the right of the editor while another tab is open; the pane's × closes it. A `.md` file is not assembled.

Nothing in the file runs: HTML and scripts show as text, only `http` and `https` addresses become links (in a new tab), and images show their alt text instead of loading. The reader is `app/render/markdown.js`, with no library.

### Export and import

The Export / Import tab of Settings shows the program as an `addr: bb bb ...` dump of simulator memory in segment 0080, 8 bytes to a row from a multiple of 8. Before the dump is a line such as `; start 0300` that says where the program starts. The dump covers the program's code and data, from its lowest address to its highest, so a table after the code and a separate data `ORG` are in it. After an Import it covers the imported bytes, and the line above the dump says which of the two it shows. A row of zeros is left out, except the row the program starts in, so an Import of this text gives the same bytes and the same start. Copy puts the dump on the clipboard. Download saves it as `workbench86_program.hex`, which holds this plain dump, not Intel HEX.

Import puts a program into memory without its source. It reads a text line by line, and three kinds of line matter, from the smallest up.

1. **A row** is an address of up to four hex digits, a colon and bytes of two hex digits. `0100: B8 34 12` puts B8 at 0100, 34 at 0101 and 12 at 0102. A row may end in a comment (`0100: B8 34 12 ; MOV AX,1234H`). A place given twice keeps the last byte.
2. **The start line** says where the program starts: `; start`, a space and up to four hex digits, as in `; start 0300`. `// start 0300` is the same, and it may end in a comment too. With no start line, the program starts at 0100 when a byte came there, and otherwise at its lowest row.
3. **Every other line** is skipped: a blank line, a comment, a line of prose.

So this text is a program of three bytes that starts at 0300:

```text
; start 0300
0300: B0 01 F4
```

Import also takes Intel HEX records, with their own start record. A text is Intel HEX when its first line that is not blank or a comment is a record, or when it has no row and that line starts with a colon. How its addresses are read is in [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#import-and-export).

The text can be pasted, or come from a `.hex` or `.txt` file of up to 1 MB. Browse also takes a `.bin` file of up to 65,280 bytes and loads it as it is from 0080:0100. An invisible character, such as a zero-width space copied from a PDF or a chat, is read as a space.

Like Assemble, an Import stops a Run, clears memory and resets the registers, ports, cards and history. A note above the editor says how many bytes came, from which file and where the program starts. The status bar says it too, the start first (`Start 0300: imported 18 bytes from prog.hex.`). A screen reader hears all that the note says, from the status bar and from a second live region that is not seen.

The editor's text and its breakpoints do not apply to imported bytes, and `F9` says that a breakpoint applies after Assemble or Reset. Assemble, Reset, a click on an example, or Upload and Run puts the editor's program in place of the imported bytes if that program assembles, and the note then says that the imported program is gone.

When something is wrong, nothing is loaded. The dialog (the status bar, for Open) says what is wrong and on which line:

- a byte or an address of another form (`0100H:`, `O100:`);
- a row with no colon, or with another mark in its place (`0100 B8 34 12`, `0100. B8 34 12`), also with one more slip in it (`8 B8 34 12`, `0100 B8 34 O2`);
- a row or record past FFFF, or a record with a wrong checksum;
- a start line of another form (`; start 0300H`, `; start: 0300`, `; start O300`, `; start at 0300`);
- a file that cannot be read.

A comment can look like a start line. A comment line that begins with `start` and then an address, such as `; start: 0300` or `; start at 0300`, is read as a start line. It must then have the form `; start 0300`, or the Import is refused. A comment that begins with `start` and a number of three digits or more (`; start 8086 code`) is refused too. So begin such a comment with another word. Comments such as `; start of the table` stay comments. [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#import-and-export) gives the exact rules, every mark and word, and the rows with one slip that are refused.

## The board

The target board is the DIGIAC 2000 Microprocessor Training System from LJ Technical Systems, and in particular its 80286 CPU board. In the lab this board is called "PAT". This is a local name used at Hacettepe University, not a name the maker uses. The board is used in BBM436 Microprocessors Lab at Hacettepe University Computer Engineering, and at Istanbul Technical University.

The board is modular. A chassis holds the CPU board and a keypad and display module. An Applications Module carries the peripherals: LEDs, a DC motor with an optical disc encoder, a potentiometer, an ADC and a DAC, an ultrasonic transmitter and receiver, an optical link and a piezo sounder.

Programs for this board are written with Merlin, the command line assembler that comes with it. You write the program, assemble it, and put the bytes into memory through the board's ROM monitor. `PATCALLS.INC` and the INT 28H calls also come from this monitor. Merlin does not show you the machine: there is no register or memory display while the program runs, and no way to go back one instruction after you miss what happened. Without a physical board in front of you, you cannot try anything at all, so in practice you wait for a lab session.

workbench86 builds a full IDE around the same way of working, without changing it. It does not replace the board, and it does not replace Merlin's conventions. A program written with `INCLUDE PATCALLS.INC` assembles here unchanged, so the existing lab material still works. The bytes the simulator runs are the bytes the upload sends, so you can get a program right in the simulator before it goes to the hardware.

## Lessons

The lessons are the How to use page done instead of read, in the order of its slides, and three more after them. There are seventeen, and a lesson uses only what the ones before it gave:

1. Step and Back: the simulator, the editor, AL and the Debug panel, with a program of two lines that adds two numbers.
2. Assemble: what machine code is, the digits A to F in it, a change in the same program, the status bar and the Explorer.
3. Run and its speed: Run, Pause, the speed, Max, the programs that need it, and Reset, with a program of three lines that starts over with a `JMP`.
4. Errors: you write a label wrong on purpose, see the marked line, Problems and the banner of Assemble, and put it right. Then `Ctrl+Enter` and `Ctrl+click`.
5. Current instruction and IP: what the last Step did and changed, the place of the next instruction in the machine code, hex and the `H` at its end, the Memory section, and Fwd, with a program of three lines that adds and starts over.
6. The Step menu: Step out, Back out, Step over and Next iteration, with a program that does its adding in a `CALL`, inside a loop.
7. The Explorer and saving: the five folders of examples, an example of the `hardware` folder, the copy its first edit makes, where your files are kept, Download, Open and New. Nothing runs in this lesson.
8. Serial and RS-232: what a bit is and what it is worth, serial and parallel, TX, RX and GND, baud. This lesson is all drawings, and in four of them you press Send and watch the bits go.
9. The frame: how one letter goes over the wire, with its start bit, data bits and stop bits, what 8N2 means, how long it takes, and the voltages of RS-232. All drawings, like the eighth.
10. Device and PAT:: the converter and its driver, the port list, the Terminal, PAT RESET and the prompt of the board. No board is needed: you connect one in the drawings, and the real buttons are marked on the page.
11. Upload and Run: what one press does, the fresh `PAT:`, segment and offset, the `C` and `G` commands, the bytes one by one, the three results, and why PAT RESET comes before every upload. The board is in the drawings here too.
12. Error U01 and ERROR 30: an upload to a busy board and the way out, how long the page waits at each step and with which code it stops, `ORG`, a command you type yourself, what `ERROR 30` means, and an old copy of the page.
13. Board mode and error codes: the locked Debug panel and Simulate anyway, the status at the lower left, the five letters of the codes, and how to report a problem with Copy.
14. Simulator first, then the board: the whole way from the page to the board, what to do with and without a board, what only the board has, and a list of what the lessons taught.
15. A step of your own: `;@step` and `;@end`, a [region](#regions) that Step and Back pass in one step.
16. Interrupts, in drawings: what an interrupt is, its handler and `IRET`, the timer, `STI` and `CLI`, `INT` and its number, the list of places (the vector table), Step and Step over at an interrupt, and `ERROR 30` when there is no code at the place in the list.
17. Keys: a program that asks for a key with `INT 28H`, the 0 in front of `0EH`, the Keypad card and its Queue, the code of a key in AL, and the number in AH that ends a program.

A lesson runs on the page itself, with the real buttons. A balloon says one thing, and the amber ring beside it marks where: a button, a line of the program, the number in AL or a whole part of the page. Some steps show a drawing in the balloon, and an arrow beside the program shows where a `JMP`, a `CALL` or a `RET` goes. The rest of the page is dimmed, but it still works. When there is something to do, the balloon turns green once you have done it and says what happened. When a line runs, its number flies from the line to AL. When you change the program, the balloon shows your text beside the copy in the processor. On a narrow screen the balloon is a strip under the header. Next goes to the next step. Previous brings a step you have done, to read it again: your program stays where it is, the balloon says when the page has moved on since, and Next brings you back. Each step gives one new thing and uses only what the steps before it gave.

- The lessons open from the welcome screen, from How to use in the header's ⋮ menu and from the command palette: the first lesson you have not finished, or the first of all. On its first step the title is a list, where you choose another lesson; ✓ marks the ones whose last step you reached. This is kept in the browser. The last step of a lesson has a button to the next one. The × closes a lesson at any time, and it always starts from step 1.
- TR or EN on the first step switches its language. The How to use page uses the same choice.
- The lesson presses nothing for you. Its program (`first-lesson.asm`, `second-lesson.asm`, `third-lesson.asm`, `fourth-lesson.asm`, `fifth-lesson.asm` or `sixth-lesson.asm`) is an example that the Explorer does not list, so your change goes to a copy in My files, as with every example. The seventh lesson uses `hw-led-all-on.asm` of the Explorer itself.
- If you press another button, such as Run, the balloon says which one brings you back. If you open another file, the balloon waits, and Open it brings the lesson's program back. If the Debug panel or the Explorer is hidden when a step needs it, the ring marks the header button that shows it.
- With a board connected the simulator is paused, so the lesson waits until you press Disconnect or Simulate anyway.

## How to use page

![The first slide of the How to use page. The page header has a link back to workbench86, the slide counter 1 / 57, links to the README and the hardware guide, a Present button, the TR and EN language switch and the theme button. The slide shows the title, the line 'An 8086 simulator in the browser, with upload to the DIGIAC 2000 board', the date of the version and a screenshot of the app.](screenshots/howto.png)

A step by step guide is at [howto/](https://natozenbilek.github.io/workbench86/howto/). It opens from Slides, on the first step of a lesson: the lessons are the same guide, done on the page. It has 57 slides, each in Turkish and English: working in the simulator, serial basics (RS-232, TX and RX, 9600 8N2), uploading to the board (PAT RESET, a fresh `PAT:`, `C` and `G` with the 0080 segment), board mode and the error codes.

The page opens in English. `?lang=tr` or `?lang=en` in the address picks a language, and the TR | EN switch is remembered. The page opens in the app's theme. The arrow keys, Space, Page Up and Page Down, Home and End move between slides. Present (or `F`) shows one slide at a time, full screen, until `Esc`. Speaker notes, in Turkish only, appear when the address has `?notes`. The board's replies in its screenshots come from a model of the PAT monitor, so a real board may look slightly different.

## How the assembler works

The assembler reads Intel mnemonic syntax and produces one flat byte image. It finds the labels' addresses by running the encoding pass again until no address moves. So a forward reference that makes an instruction shorter settles, and does not give a wrong offset. Most programs take 2 or 3 passes. A program with thousands of forward jumps may take a few more. A program whose addresses move back and forth from one pass to the next, or have not settled after 100 passes, gets an error.

Directives: `ORG`, `EQU`, `DB`, `DW`, `END` and `INCLUDE PATCALLS.INC`. `DB` and `DW` take numbers, expressions and strings, `?` for a byte or word left at 0, and `count DUP (list)`, which can be nested. Expressions accept `OFFSET`, the location counter `$`, and arithmetic on labels and constants. Operands accept `BYTE PTR` and `WORD PTR`.

Addressing modes: register, immediate, direct `[disp16]`, register indirect, based, indexed, and based plus indexed, each with an optional segment override and an optional size qualifier. `[BX+SI+2]` can also be written `[BX][SI+2]`, `TABLE[BX][SI]`, `[BX]+2` or, for the override, `[ES:BX]`: the parts are added up.

The assembler does not guess: a line it cannot read is an error that says what to write. The bytes of 294 line forms are checked against NASM, an independent assembler (`tests/assembler.test.js`). The rules that matter most when you write a program are in [Worth knowing before you write a program](#worth-knowing-before-you-write-a-program).

`INCLUDE PATCALLS.INC` defines the port addresses and the INT 28H function numbers as constants, so a program can write `OUT UPORT1, AL` instead of `OUT 90H, AL`. The file is built into the assembler and is not read from disk. The names are defined even without that line, which is accepted and does nothing. Any other `INCLUDE` is an error.

## How the simulator works

The CPU model is 8086 real mode with a 1 MB memory image, the full register file, and FLAGS computed properly, including AF and OF on the arithmetic instructions. In three places where the board's 80286 differs from the 8086, the model follows the 80286: a shift or rotate uses the low 5 bits of its count, `PUSH SP` pushes the value SP had before the push, and `POPF` and `IRET` keep FLAGS bits 12 to 15 at 0. String operations run under the `REP`, `REPE`, `REPZ`, `REPNE` and `REPNZ` prefixes. Interrupts are taken from the modelled controller when IF is set.

Going back is exact, not approximate. Before each Step the engine saves a snapshot of the registers, the port array, the peripheral state and the interrupt state, and it gives the memory undo journal to that snapshot. The journal records the byte that was at an address before the first write since the previous snapshot, one entry per address. So undoing a step means writing that journal back. Stepping forward again works the same way in reverse, which is why memory comes back byte for byte in both directions. The history is 500 steps deep, and older steps are dropped as new ones arrive.

The history gets one entry for each instruction executed with Step, and one entry for each Run and each bigger step (Step over, a region and the others under [Run controls](#run-controls)), except Back out, which only goes back. A Run, at any speed, records no entry for each of its own instructions, and no trace. So after a Run, `← Back` returns to where the Run started, and a Run that executes at least one instruction drops the steps that `Fwd →` could redo. The keyboard queue goes back and forward with the rest: a key that the undone step read is in the queue again. A key you press after a step stays in the queue when you press Back, so when `GETIN` found no key, press one, then Back, then Step.

### Model and simplifications

The simulator models what each instruction does, not the hardware that does it. What follows from that:

- **No prefetch queue and no bus.** Each instruction is read from memory when it runs. The 80286 fetches the next bytes ahead into a queue. So an instruction that changes the bytes right after it may run differently on the board, where the queue can already hold the old bytes.
- **Cycle and Time are counted beside the model.** `core/cpu/timing.js` adds up the datasheet's clock count of each instruction, with no wait states and the instruction already fetched. Real programs take about 5% more on average (see [Debug panel](#debug-panel)).
- **The MUART timer counts instructions.** Timer 1 counts executed instructions, not time, so below Max a timer program is slow.
- **INT 28H is served by the simulator.** The PAT monitor's code is not in memory: the simulator does what each call does. A call's time counts as `INT` and `IRET` (`EXIT`, which does not return, as `INT` alone), plus the wait of `WT1MS`, `WTNMS` and `TONE`.
- **An interrupt is a step of its own.** When a request is pending, IF is set and its vector is not empty, a Step enters the handler and stops there, before its first instruction. Current instruction says which interrupt was taken, and the next Step runs the handler's first instruction. A Run takes the interrupt apart in the same way, so a breakpoint on a handler's first line stops it. Taking the interrupt as a step of its own does not change the Cycle and Instr counts.
- **`HLT` and the timer.** When IF is set and timer 1 is enabled, `HLT` waits for the timer interrupt if the timer reaches zero within 100 more counts and its `INT 25H` vector is set. Then the handler runs, and the program goes on after the `HLT`. In every other case the run stops at the `HLT`. With the vector not set, the board would take the request anyway and jump to whatever the vector holds, 0000:0000 when it is empty.
- **The panel only looks.** The cards, the step bytes and the line of what a Step wrote only read the state; they change nothing the program does. The Keypad card is the one exception: its keys go into the queue that `GETIN` reads.

### Instruction coverage

Implemented:

- Data movement: `MOV`, `XCHG` between registers or with memory, `PUSH`, `POP`, `PUSHA`, `POPA`, `PUSHF`, `POPF`, `LEA`, `IN`, `OUT`, `XLAT` (or `XLATB`), `CBW`, `CWD`, `LAHF`, `SAHF`, and `PUSH` and `POP` of the segment registers. `PUSHA` and `POPA` are 80186 additions, which the board's 80286 runs.
- Arithmetic: `ADD`, `SUB`, `ADC`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `MUL`, `IMUL` with one operand and with a constant (`IMUL BX,CX,10`, an 80186 form), `DIV`, `IDIV`, and the BCD and ASCII adjust instructions `DAA`, `DAS`, `AAA`, `AAS`, `AAM`, `AAD`.
- Logic, shifts and rotates: `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`, `SAL`, `SHR`, `SAR`, `ROL`, `ROR`, `RCL`, `RCR`, with a count of 1, `CL` or a number (a number other than 1 is the 80186 form). Like the 80286, the simulator uses the low 5 bits of the count.
- String operations: `MOVSB`, `MOVSW`, `STOSB`, `STOSW`, `LODSB`, `LODSW`, `CMPSB`, `CMPSW`, `SCASB` and `SCASW`, with the repeat prefixes. The forms with operands, such as `MOVS BYTE PTR [DI],[SI]`, are not accepted.
- Near control flow: `JMP` and `CALL` to a label, or to the address that a 16-bit register or a word in memory holds (`JMP BX`, `CALL [BX]`, `CALL TABLE[BX]`), `JMP SHORT` to a label (an error where the label is out of reach of the two-byte jump), the conditional jumps, `JCXZ`, `LOOP`, `LOOPE`, `LOOPZ`, `LOOPNE`, `LOOPNZ`, `RET`, `RET n`, `INT`, `IRET`. `INT n` for any n other than 28H jumps through the interrupt vector table when the vector is set, and otherwise does nothing.
- Flag control: `CLC`, `STC`, `CMC`, `CLD`, `STD`, `CLI`, `STI`.
- Prefixes: `LOCK`, before any instruction but a jump or a call (`LOCK INC BYTE PTR [200H]`); it changes nothing in the simulator, which has one processor. The segment overrides `CS:`, `DS:`, `ES:` and `SS:`, written in the operand, as in `MOV AL,ES:[BX]`. Before the instruction (`ES: MOV AL,[BX]`) they are an error.
- Also `NOP` and `HLT`.

Not implemented:

- Far `CALL`, far `JMP` and far `RET`.
- `LDS`, `LES`, `INTO`, `WAIT` and `ESC`.
- The 80186 and 80286 additions other than `PUSHA`, `POPA`, the shifts by a number and `IMUL` with a constant, such as `ENTER`, `LEAVE`, `BOUND` and `PUSH` with an immediate. `IMUL BX,CX` without a constant, which is an 80386 instruction.
- Protected mode.
- The FPU.

### PAT monitor calls (INT 28H)

`INT 28H` calls the PAT monitor, the program in the board's ROM. AH says which service you want. Each service has a number and a name in PATCALLS.INC, as in the table below. For example, these three lines write the letter A on the PAT Display:

```asm
        MOV  AL,'A'        ; the character to write
        MOV  AH,WRCHAR     ; AH = 0CH, the WRCHAR service
        INT  28H
```

On the board, while it is connected to the PC, this text goes to the serial terminal (see [Board notes](#board-notes)). In the simulator the monitor's code is not in memory: the simulator itself does what each call does, with the function number in AH. `INT USER` is the same instruction, since `USER` is 40, which is 28H. `Cmd+click` or `Ctrl+click` on `INCLUDE PATCALLS.INC` shows every name in PATCALLS.INC (built-in).

| AH | Name | In the simulator |
|---|---|---|
| 00H, 01H | `READ`, `READLN` | Accepted, does nothing |
| 02H, 03H | `WRITE`, `WRITLN` | Writes CX bytes from DS:DI, at most 256, to the PAT Display. The device in BL is ignored |
| 04H | `EXIT` | Halts the program |
| 05H to 0BH | `PERR`, `AHEXTO`, `ADECTO`, `TOAHEX`, `TOADEC`, `RDCHAR`, `RDBYTE` | Not implemented. The step reports `unhandled` and execution goes on |
| 0CH | `WRCHAR` | AL as a character on the PAT Display |
| 0DH | `WRBYTE` | AL as two hex digits on the PAT Display |
| 0EH | `GETIN` | The next key from the keyboard queue in AL, or FFH when it is empty |
| 0FH | `WT1MS` | Waits 1 ms during Run |
| 10H | `WTNMS` | Waits BX ms, in real time, during Run |
| 11H | `CRLF` | New line |
| 12H | `CLRSCR` | Clears the PAT Display |
| 13H, 14H | `LEDON`, `LEDOFF` | Accepted, does nothing |
| 15H | `TONE` | Simulator only. Plays BX Hz (BX = 0 stops it) and pauses the program for CX ms during Run |
| 16H | `NOTOFF` | Simulator only. Stops the tone |

## Ports and peripherals

The Intel 8256 MUART is modelled at ports 80H to 9EH. The interrupt controller is below it, at 40H and 42H.

| Port | Symbol | Access | Function |
|---|---|---|---|
| 40H | `PIC0` | W | Interrupt controller command. Writing 20H clears every pending request. |
| 42H | `PIC1` | W | Interrupt controller mask. Stored, but the model does not apply it. |
| 80H | `UCRREG1` | W | Control register 1. Also holds the timer clock select, which is stored but has no effect in the model. |
| 82H | `UCRREG2` | W | Control register 2. |
| 84H | `UCRREG3` | W | Control register 3. |
| 86H | `UMODEREG` | R/W | Port 2 mode. 00H is ADC input, 03H is DAC output. |
| 88H | `UPORT1CTL` | R/W | Port 1 direction, one bit per line. A 1 makes that line an output. |
| 8AH | `UIRQEN` | W | IRQ enable. Bit 0 enables timer 1. |
| 8CH | `UIRQADR` | R | IRQ acknowledge. A read clears every pending request and returns 00H. |
| 90H | `UPORT1` | R/W | Port 1 data. Bit map below. |
| 92H | `UPORT2` | R/W | Port 2 data. DAC value on write, ADC result on read. |
| 94H | `UTIMER1` | W | Timer 1 count. It counts down once while `UIRQEN` bit 0 is set, and stays at zero until the next write. |
| 9EH | `USTATUS` | R | Status register. Not modelled: a read returns whatever was last written there. |

`PATCALLS.INC` also defines `URCVBUF` at 8EH and `UTIMER2` to `UTIMER5` at 96H, 98H, 9AH and 9CH. The assembler accepts those names, and a write to them lands in the port array, but nothing in the model reacts to them.

The Ports tab of Settings shows ten of these registers, from `UCRREG1` to `USTATUS`. Read Current loads their values from the simulator, and Write stores yours back. It edits only the simulator, and while a board is connected it says so instead.

![The Ports tab of the Settings dialog in workbench86, beside the General, View and Export / Import tabs. Under the heading MUART port settings, the simulator's ten MUART registers, from UCRREG1 at 80H to USTATUS at 9EH, are listed by name next to their port addresses, each with an editable byte value. After the setup lines of hw-led-all-on.asm, UCRREG1 to UCRREG3, UMODEREG, UPORT1CTL and UPORT2 read FF and the others read 00. Read Current and Write buttons are at the bottom. The Ports tab of Settings edits only the simulator and says so while a board is connected.](screenshots/hardware.png)

### Port 1 bit assignments

| Bit | Name | Driven by | Function |
|---|---|---|---|
| 0 | `EN` | program | DAC enable, active low. The model does not read this bit. The mode register at 86H turns the DAC on instead. |
| 1 | `WR` | program | ADC start. A 1 to 0 transition begins a conversion. |
| 2 | `BSY` | model | ADC busy. Reads low for three reads of port 1 after a conversion starts, then high. |
| 3 | `RD` | program | ADC read enable, active low. Port 2 returns the converted value while this bit is low. |
| 4 | `DSC` | model | Optical disc encoder pulse. While the DAC value is above 10, it toggles as port 1 is read, faster for a larger DAC value, so a program can count motor revolutions. It follows reads, not time. |
| 5 | `PZO` | program | Piezo sounder. Setting the bit starts a fixed 1 kHz tone, and clearing it stops the tone. |
| 6 | `UTX` | program | Ultrasonic transmitter trigger. |
| 7 | `URX` | model | Ultrasonic receiver. Reads low only when the transmitter is on and an object is in range, otherwise high. No object is ever in range in the model. |

The direction register at 88H decides where a read of port 1 takes each bit from. A bit marked as an output reads back from the output latch, the value last written. The other bits read the value the model supplies.

### Interrupts

| Source | INT | Vector address |
|---|---|---|
| External IR0 | 20H | 0000:0080H |
| External IR1 | 21H | 0000:0084H |
| Timer 1 at zero, IR2 | 25H | 0000:0094H |
| PAT monitor call | 28H | 0000:00A0H |

A request whose vector is still empty (0000:0000) is not taken: it is left pending. The board does not do this: its CPU takes the request and jumps to whatever the vector holds. Here a handler installed later still gets the request. Also, a request with no handler does not block a request of a lower number that has one. A `HLT` that would wait for such a request stops the run (see [Model and simplifications](#model-and-simplifications)).

In the simulator only timer 1 raises a request. IR0 and IR1 are listed for their vectors but are never raised, and the simulator serves INT 28H without reading its vector. `examples/assignments/pa26-irq2-counter.asm` installs an INT 22H vector (0000:0088) for an external IR2, which the simulator does not raise either.

### Modelled peripherals

The LEDs are the bit patterns driven on port 1 and port 2, and the LEDs card draws them. The DC motor takes the DAC value written to port 2 while the mode register holds 03H, and its encoder produces pulses on the `DSC` line. The ADC returns the potentiometer reading on port 2 in mode 00H. The inputs have no controls, so they stay at fixed values: the potentiometer reads 80H, nothing is ever in front of the ultrasonic pair, and the optical link, which would weaken the ADC reading when blocked, is never blocked.

The piezo drives a WebAudio oscillator, so it makes real sound once you have clicked somewhere on the page. Setting `PZO` plays a fixed 1 kHz tone. On the board the pitch comes from toggling `PZO` at audio rate, which the simulator does not reproduce. So the two songs in `examples/scripts/` and the organ assignment (pa24) do not sound right here. `INT 28H` with `AH=TONE` plays BX Hz and pauses the program for CX ms during Run. The tone keeps sounding until `NOTOFF`, `TONE` with BX=0, Reset, a new Assemble, an Import, Back or Fwd. `TONE` and `NOTOFF` exist only in the simulator: the PAT monitor does not support them, so on the board the piezo is toggled through `UPORT1`.

Timer 1 counts down once per 50 executed instructions, not per unit of time, and raises IR2 at zero.

Keys typed on the page go into a queue that `INT 28H` with `AH=GETIN` reads, and so do the keys of the Keypad card. To give a key to a running program, click Run with the mouse: the focus then stays on the page, so the keys you type next go to the program. `GETIN` returns FFH when the queue is empty. One rule holds for every key typed on the page, in the clock list too: a printable ASCII character (20H to 7EH) goes in as its code, and Enter as 0DH. Nothing else goes in:

- no control character, and no DEL (7FH);
- no letter outside ASCII (`ı`, `ş`, `é`, `€`), because the program would read another byte;
- nothing typed with Ctrl or Cmd held (Ctrl+Enter is Assemble). AltGr, which Windows reports as Ctrl with Alt, types its character, such as `@` on a Turkish keyboard;
- no Alt+Enter (Option+Enter on a Mac);
- nothing while the focus is in the editor, a text box or the speed list, or while a menu or a dialog is open: the key goes to them.

`?` opens the list of keyboard shortcuts while no program runs; while one runs, `?` goes in as 3FH. Enter or Space on a focused button, link or row of the file tree only presses it, and Space on the clock list only opens it (its letters and Enter go in). Which codes the board's own keypad gives has not been recorded.

Peripheral state is read through the LEDs card, the I/O Log and its timeline, the PAT Display card, and the Ports tab of Settings. The motor, the encoder and the sensors are not drawn, and the inputs have no controls. On the board, the monitor resets the MUART ports on `EXIT`, so the LEDs go off when a program exits. The simulator keeps the ports as they were, so the LEDs card keeps showing the last pattern.

## Hardware bridge

The bridge sends the assembled bytes to the board over WebSerial and starts them there. The serial settings are 9600 baud, 8 data bits, no parity bit, 2 stop bits.

Click Device in the header, and pick the port of your USB to RS-232 converter in the browser's own port picker. The button turns into Disconnect, the dot at the left of the status bar turns green, and the status bar says `Board connected (9600 8N2)`. The terminal opens under the editor and asks for PAT RESET. Opening the port drops DTR and RTS for 100 ms and then raises them, which does not reset the board. Press PAT RESET on the board, and wait for `PAT:` in the terminal.

While a board is connected, the Debug panel is locked and a banner says so. The program runs on the board's own CPU, and no register or memory state comes back over the wire, so the panel cannot show it. Step, Back, Fwd, the menu of the `▾` beside Step, Run, Reset and the speed menu are disabled. A running simulation and its piezo stop, and the Ports tab of Settings shows a note in place of the MUART registers: it edits only the simulator. The status label shows BOARD, then UPLOADING during an upload, and BOARD RUNNING after `G` until the board is back at `PAT:`. The editor, Assemble and the Explorer keep working. To use the simulator again, press Disconnect or Simulate anyway. Simulate anyway keeps the connection and is refused while a board job is running; the next Upload locks the panel again. Debug in the simulator, then upload.

![workbench86 connected to a board. The header shows Upload and Run and a Disconnect button, and the left end of the status bar shows BOARD and a green dot. A banner above the dimmed Debug panel says the program runs on the board and offers Simulate anyway, and the step and run buttons are greyed out. The terminal under the editor shows the board's PAT: prompt after PAT RESET.](screenshots/board-mode.png)

Upload and Run assembles the code in the editor first, then sends it. So the board gets the code on screen, not memory that a Step or Run has changed since. It sends nothing from a tab that is not `.asm`, when the code does not assemble, or when there is nothing to send. Press PAT RESET on the board before every upload: after a program that ends in a loop, the board is still running it, even if an old `PAT:` is on screen.

The page first sends CR LF and waits for `PAT:`. If the prompt does not come, nothing else is sent. Then the page puts the bytes into memory one at a time with the monitor's `C` command, and waits for the monitor's prompt after each byte. It leaves memory edit mode with `ESC` followed by `CR`. Each `ORG` block of a program is sent on its own (two blocks that touch go as one), so the empty space between two blocks far apart is never sent; each later block waits 200 ms first. Every `C` and `G` that Upload and Run sends, and the terminal's G and T buttons, name segment 0080, for example `C 0080:0500`. Finally `G 0080:` and the ORG of the first instruction start the program, and the page waits 8 seconds for `PAT:`. There are three outcomes:

- `=== SUCCESS ===`: the program returned to the monitor, normally through EXIT, and the board is back at `PAT:`.
- `--- Program is running on the board. Press PAT RESET before the next upload.`: no prompt came within 8 seconds, which is expected for a program that ends in a loop. The status label shows BOARD RUNNING until a later `PAT:` arrives, and the terminal then prints `[OK] Board is back at PAT:`.
- `=== FAILED: the board reported ERROR ... ===`: the monitor printed an `ERROR` line after `G`, such as `ERROR 30` and a register dump.

The upload stops without `G` if the board leaves change-memory mode part way through, for example because PAT RESET was pressed. Bytes that got no reply are marked `[!]` in the byte stream and counted at the end.

![workbench86 after Upload and Run of pa02-add-bytes.asm. The terminal under the editor shows the end of the upload: the PAT: prompt, the G 0080:0100 command sent to the board and its echo, then === SUCCESS ===. The status bar starts with 'Program finished, board back at', and the rest is cut off.](screenshots/upload.png)

The board side of these two screenshots comes from a model of the PAT monitor, so a real board's echo may look slightly different.

Only one job uses the line at a time. While an upload runs, the Upload button shows `Uploading n/N` and then `Waiting for PAT:` and is disabled, and a second Upload, G, T, Send and Simulate anyway are refused. Disconnect stays available and stops the job at once. Leaving the page while a job runs asks first.

Every failure the page can detect has a short code, in the terminal as `[Error U01] ...` and in the status bar as `Error U01: ...`. C01 to C07 are connection errors, U01 to U06 and U09 upload errors, A01 to A03 uploads refused before anything was sent, and B01 an `ERROR` line from the board. W01 warns about a serial line error (Break, Framing, Parity or Overrun), after which the page keeps reading. W02 warns about bytes that got no reply. A lost link disconnects with C04. C07 means Windows could not open a converter with a Prolific PL2303 chip, which is usually its driver refusing the chip. W03 comes before it. On Windows, when the port picked in Device is a Prolific converter, the page says once that copies of this chip do not open with Prolific's current driver. It then opens the port anyway, because a genuine chip, or one with the old driver, works. Each code and what to do about it is in the [hardware guide](hardware-guide.md#error-codes), and in Turkish in the [lab handout](lab-hizli-kullanim.md#hata-kodları).

### Serial terminal

The terminal under the editor opens when the board connects and closes on Disconnect. Every coded message above opens it too, except U05, which follows your own Disconnect, and A02, which opens Problems instead, the list of the errors that stopped the upload. The terminal button at the left of the status bar, beside the board dot, shows or hides the terminal at any time; the log is kept while it is hidden. The terminal shares the panel with Problems. Connecting, every coded message except U05 and A02, and Upload and Run bring the terminal to the front. With Problems in front, the terminal button brings the terminal forward and does not hide the panel, and Disconnect leaves Problems open. Behind Problems the terminal still receives everything, and its tab gets a dot when new text comes.

The terminal shows the commands the page sends as lines starting with `TX:`, and what you type as lines starting with `>`, in one stream with what the board sends back. Non-printable bytes are shown in brackets, so a form feed appears as `[FF]` and an ESC as `[1B]`. The input box sends what you type followed by CR LF, on `Enter` or Send. G and T send `G 0080:` and `T 0080:` with the entry ORG of the last upload (before any upload, the ORG of the last assembled program), then wait up to 8 and 5 seconds for `PAT:`. Copy puts the log on the clipboard with one line in front of it: the build version, the browser, the last code and the last upload. The terminal keeps roughly the last 6000 to 8000 characters.

### Intel HEX path and probes

Lab boards carry two incompatible ROM monitor revisions, so a second upload path exists for monitor revisions that accept `L`. It sends `L`, `/t1`, Intel HEX records of up to 32 bytes and `G 0100`. Upload and Run never uses it. It has no button, is called from the browser's developer console, assumes `ORG 0100H`, and there is no record of it being checked on a board ([hardware guide, section 5](hardware-guide.md#5-the-two-upload-paths-and-how-to-choose)). The LED and display probes (`testLedAll()`, `probeDisplay()` to `probeDisplay4()` and others) are console only too ([section 7](hardware-guide.md#7-verifying-the-link-with-the-probes)). There is no live bridge port by port: a program's `IN` and `OUT` reach the board only as part of an uploaded program.

### Board notes

These come from the April 2026 lab sessions with a real board, and are kept in the hardware guide, sections 6, 7 and 9:

- On the board, CS = DS = 0080, but SS = 0F80 and SP = 0800. The simulator sets SS to 0080 and SP to FFF0, so the stack can behave differently. A program that relies on the stack should set SS and SP itself. SS takes no number directly, so load it through a register. These are the board's own values, so the program then runs the same in both:

  ```asm
          MOV     AX,0F80H
          MOV     SS,AX
          MOV     SP,0800H
  ```

- The monitor resets the MUART ports on EXIT, so the LEDs go off when a program exits. A program that must keep LEDs lit ends in a loop and is stopped with PAT RESET.
- While the board is connected to the PC, `INT 28H` `WRCHAR` text goes to the serial terminal, not to the 7 segment display.
- `INT 28H` may change registers, especially DX. Save what you need before the call.
- The address of the keypad and display controller is still unknown; none of the four display probes has been confirmed.

The full procedure is in [docs/hardware-guide.md](hardware-guide.md): the converter you need, the secure context requirement, the connect sequence, what each monitor command does, the terminal controls, board mode, load addresses, the link probes, the error codes and a troubleshooting table. Go there when the board does not respond. A one page Turkish handout for the lab is in [docs/lab-hizli-kullanim.md](lab-hizli-kullanim.md).

Upload with Chrome or Edge: the upload is tested there. Safari cannot upload, and Firefox 151 and later has not been tried (see [Browser support](#browser-support)).

## Transpiler

The transpiler turns small C, C++, Python, Java and Go snippets into assembly, so a student can see the same loop in both forms. The samples are in the Explorer, under `languages`. On a `.c`, `.cpp`, `.py`, `.java` or `.go` tab, the Assemble button reads Translate to ASM, and `Ctrl+Enter` does the same. The result goes to `generated/<name>.asm`, which opens in its own tab and is assembled. A second translation replaces it. When a file of yours, a file of the folder or a sample already has that name, the result is `<name>-2.asm`, so translating `blink.c` never overwrites your own `blink.asm`.

![workbench86 after Translate to ASM on languages/go/chase.go. The Explorer shows the languages folder with its c, python, go, java, cpp and asm samples, and a generated folder that now holds chase.asm. The editor has the chase.go and chase.asm tabs open. chase.asm shows the translated program: the MUART setup, a loop that writes BL to UPORT2, a LOOP delay and ROL BL,1. The status bar says 'Translated → chase.asm & assembled.'](screenshots/transpiler.png)

It reads only what is inside `main`: from its `{` to the `}` that closes it, or in Python the lines indented more than `def main():`. A prototype, a call of `main`, and a comment or a string that contains it, also a string over several lines, are not `main`, and the functions before and after it are not read. Comments, a docstring and the lines that `#if 0` leaves out are not code. `//` is a comment in C, C++, Java and Go, and a floor division in Python. The transpiler translates a line only when the assembly does what the line does:

- Variable declarations with a value, such as `unsigned char val = 0x01`, `val := 0x01` or `i = 0`, and plain assignments. The value is a number, a character such as `'A'`, or another variable, also inside a cast. Each variable is one byte, so a number must fit in one byte: from -128 to 255, `0x00` to `0xFF`, or a character up to U+00FF. A number that does not fit, such as `300` or `0x1234`, is left out. So is an octal number such as `010`, which C, Java and Go read as 8.
- Endless loops: `while (1)`, `while (true)`, Python's `while True:`, Go's `for {`, and `for (type i = x; ; i++)` with an empty condition.
- `port_init(PORT1, OUTPUT)` and `port_init(PORT2, OUTPUT)`, which write FFH to `UCRREG1` to `UCRREG3`, `UMODEREG` and `UPORT1CTL`.
- `outport(PORT1, v)` and `outport(PORT2, v)`, which go to `UPORT1` and `UPORT2`.
- `delay_ms(n)`: n times 130 turns of a `LOOP`, with an outer count in SI beyond FFFFH turns. It is not calibrated to real time.
- `x++`, `x--`, `x = x + 1`, `x = x - 1`, `x = x << n` with n up to 31 (the 80286 takes a shift count modulo 32), and the rotate idiom `(x << 1) | (x >> 7)`, which becomes `ROL`, the rotate of one byte.

Anything else becomes a `;` comment line: arithmetic such as `a = a * 3`, a call, another port, `*p = 5`, a line under `#ifdef` or under an `#if` with a condition (which part is built is not known here), and every line of an `if`, an `else`, a `switch` or a loop with a condition, its body included.

The status bar says how many lines are such comments, and which ones: `Translated → x.asm & assembled. 2 lines were not translated (lines 4 and 5): they are ; comments in x.asm.` In a narrow window it says less, but always the count, and its tooltip has all of it. Variables live in BL, DL, BH, DH, CL and CH, in that order. A seventh variable is left out, with the lines that use it. A delay keeps a variable in CL or CH with `PUSH CX` and `POP CX`. A file with no `main` gives an empty program, and the status bar says `Nothing was translated into x.asm: only what is inside main is translated, and this file has no main.` The listing has `ORG 0100H` and `INCLUDE PATCALLS.INC` at the top and ends with `MOV AH,04H` and `INT 28H`. `x = x << n` with n above 1 becomes `SHL` by n, the 80186 form, which the board's 80286 runs.

It is not a compiler: what it cannot translate exactly it leaves out, and says so. There are no conditions, no user defined functions, and no nested control flow. It exists to make visible how a loop in a high level language maps to a loop in assembly, and it stops there.

## Example corpus

53 assembly programs come with the tool, in four folders.

`examples/assignments/` holds 28 lab assignments, numbered PA01 to PA29 with PA18 absent. They follow the lab schedule: byte arithmetic and register copies, memory fills and string copies, comparisons and bit inspection, LED output, the motor disc counter, ultrasonic proximity, the potentiometer driving the motor, stack operations, the hex display, the piezo, the keypad organ, and finally interrupt vectors, the IR2 counter, the timer and motor speed on the display.

`examples/demos/` holds 10 algorithm programs: bubble sort, Fibonacci, factorial, string reversal through the stack, block copy with `REP MOVSB`, memory fill with `REP STOSB`, a `CALL` and `RET` demonstration, hex to ASCII on the display, a countdown, and the sum of an array, a first program for the Memory card's Program view.

`examples/hardware/` holds 9 short device programs, mostly LED patterns (blink, chase, knight rider, dice, all on, all off), plus a binary counter, a serial hello through `INT 28H`, and a piezo beep.

`examples/scripts/` holds 6 programs. Four were written while the hardware bridge was built: a display test through `INT 28H`, a display probe that writes 7 segment codes into `KYDBUF` (0000:047D), a piezo test, and a port bit scanner that finds the piezo bit. The other two play melodies by Beethoven on the piezo through `UPORT1`: Ode to Joy and the opening of Für Elise. Both works are in the public domain, and the notes were written down for workbench86.

The eight samples under `languages` are built into the page and are not part of the 53.

## Grading assignments

`grader/` grades students' `.asm` files on the teacher's computer; the page has no check button. A test names the inputs (registers, memory, a port) and the outputs to compare: registers, memory from an address or a label, the text on the PAT display, the values written with `OUT`. Nothing else is compared, so SP, IP and the registers a student chose do not matter. Each test runs on fixed cases and on random inputs from a seeded generator. The teacher's solution, run on the same inputs, gives the expected outputs. Every input runs twice: once with the registers at 0, and once with random values in them, as the board may leave them (DF, IF and TF stay as the loader sets them). A test can also require the bytes after an output to stay as they were.

Programs that use the board get a timeline of events, in ms of the board's time: a key, an object near or far, the potentiometer, an interrupt request. They are compared on what they drive: the levels on Port 1 and Port 2, the motor's DAC, the `OUT` writes, each change with its time. The order and the values come first. Then each duration may be off by the test's tolerance (10% by default). A duration is counted from the change before it, or, for an answer to an event, from the last event before the solution's change. The solution must pass with all its times that much shorter and that much longer, so the test is not tighter than the solution's own timing. A program that is right on the board, but differs from the solution in more than speed, can still fail: a tone that ends on the other level is one edge more, so each assignment says which level a line has at the end. The grader models the board's 8259 (end of interrupt, mask, priority, the instruction after `STI`) and a `HLT` that waits for an interrupt, which the page does not.

```bash
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json submissions/
```

This writes a CSV with a row per student, and a short feedback file for each student. The feedback gives the result (passed, wrong result, did not end, stopped on an error, does not assemble, nothing to grade, several .asm files), the first failing input with the expected and the actual values, and the smallest failing input found. `grader/examples` has eight assignments, each with the task, a skeleton and a test: PA04, PA09, PA10, PA11 and PA12 on memory and registers, and PA19 (the pot sets the motor's speed), PA24 (an organ on the keypad) and PA28 (the timer drives the piezo) on the board. Lab sheet 6 (motor speed) and the speed of sheet 9 cannot be graded: the simulator's timer counts instructions, and the motor disc's pulses come with each read of Port 1, not with time. The test format, and what each lab sheet allows, are in [grader/README.md](../grader/README.md).

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Ctrl+Enter` | Assemble and load, or Translate to ASM on a high level tab |
| `Ctrl+S` | Download the open file, or save it in the folder when it is a file of a folder used as My files |
| `Ctrl+Z` / `Ctrl+Y` or `Ctrl+Shift+Z` | Undo / redo, in the editor |
| `Ctrl+F` | Find and replace, from the editor |
| `F8` / `Shift+F8` | Next / previous line marked by the check while typing, in an `.asm` tab |
| `Cmd+click` on a Mac, `Ctrl+click` elsewhere | Go to where the name is defined; on `INCLUDE PATCALLS.INC` or a PATCALLS name, open PATCALLS.INC (built-in) |
| `Enter` / `Shift+Enter` in the find box | Next / previous match |
| `Tab` | Move to the next tab stop (every 8 columns), indent the selected lines by 8, or accept the ghost completion |
| `Alt+Down` / `Alt+Up` while the ghost completion shows | Show the next / previous word that fits, when more than one does (`AD`: `ADD`, then `ADC`) |
| `Shift+Tab` | Take the line, or the selected lines, back to the previous tab stop |
| `Backspace` in the blanks at the start of a line | Go back to the previous tab stop |
| `Escape`, then `Tab` or `Shift+Tab` | Leave the editor |
| `Enter` / `Shift+Enter` | New line at the indentation of the line above (the code column after a label) / at the left edge |
| `Ctrl+Shift+P` | Command palette |
| `F1` | Open or close the ISA reference guide |
| `?` | Keyboard shortcut list, when the focus is not in the editor or a text box and no program runs (while one runs, `?` goes to it) |
| `Escape` | Close the open dialog, the find bar, the palette, a context menu or the ghost completion. On the tabs and buttons of the panel under the editor, and in Problems, go back to the editor |
| `Alt+1` / `Alt+2` / `Alt+3` | Focus the Explorer (showing it if hidden), the editor, the Debug panel (showing it if hidden) |
| Up and down arrows | Move through the Explorer or the rows of Problems, or scroll the focused Debug panel |
| Left and right arrows in the Explorer | Close or open a folder, or move to the parent folder or the first item |
| Left and right arrows on the Terminal and Problems tabs | Switch between the two tabs |
| `Enter` | Open the selected file in the Explorer. On a row of Problems, go to its line. In the Memory card it does View, in the Watch card Add, in the terminal input Send. On a card's header in the Debug panel, `Enter` or `Space` opens or closes the card |
| `F2` / `Del` | Rename or delete the selected file in My files |
| Click a line number | Toggle a breakpoint (each file has its own) |
| `F9` in the editor | Toggle a breakpoint on the cursor's line, and say the file's breakpoints in the status bar |
| `F11` | Step: one instruction, or the interrupt that is due |
| `F10` | Step over: run a `CALL` or an interrupt until it returns |
| `Shift+F11` | Step out: run until the `CALL` or interrupt you are in returns |

On a Mac, `Cmd` works in place of `Ctrl` for Enter, S, Z, Y and F (find), and `Alt` is `Option`. `F10` and `F11` need `Fn`, unless the function keys are set to work as such. The command palette needs `Ctrl`. Go to definition is `Cmd+click` on a Mac, where `Ctrl+click` is the right button. On the How to use page, the arrow keys, Space, Page Up, Page Down, Home and End move between slides, `F` starts or ends Present, and `Esc` ends it.

## Directory layout

```
workbench86/
├── index.html                    entry point, loads every script
├── README.md, README.tr.md       the short start, in English and in Turkish
├── CHANGELOG.md                  one entry per build
├── CONTRIBUTING.md               bug reports, tests and the rules of the code
├── SECURITY.md                   how to report a security problem
├── CLA.md                        contributor license agreement
├── LICENSE                       AGPL-3.0-only
├── .github/workflows/test.yml    runs tests/run.sh on every push and pull request
├── core/
│   ├── cpu/
│   │   ├── core.js               memory, registers, snapshots, undo journal
│   │   ├── decode.js             fetch, ModR/M, string operations
│   │   ├── alu.js                ALU and condition tests
│   │   ├── exec.js               opcode dispatch
│   │   ├── int28.js              PAT monitor calls
│   │   ├── timing.js             80286 clock count for Cycle and Time
│   │   └── warnings.js           warnings and notes while a program runs
│   ├── assembler/
│   │   ├── parser.js             lines, directives, passes, regions
│   │   ├── expr.js               numbers, expressions, DB and DW lists
│   │   ├── operands.js           operands: registers, constants, memory
│   │   └── encoder.js            instruction encoding
│   ├── io/
│   │   ├── state.js              port map, peripheral state, timer, audio
│   │   └── ports.js              IN and OUT handlers
│   └── transpiler/
│       ├── compiler.js           high level language to assembly
│       └── bridge.js             UI glue
├── app/
│   ├── main/                     editor.js, sim.js,
│   │                             calls.js (the CALLs not yet returned from),
│   │                             loops.js (the program's loops),
│   │                             regions.js (the lines of ;@step ... ;@end)
│   ├── render/                   core.js, io.js, markdown.js (the .md reader)
│   ├── editor/                   tooltips.js, features.js, mdview.js (.md view),
│   │                             analysis.js (check while typing), goto.js and
│   │                             symbols.js (go to definition), patcalls-inc.js,
│   │                             problems.js (what the Problems tab lists)
│   ├── files/                    core.js, tree.js, store.js, save.js and
│   │                             sync.js (kept in the browser), paths.js,
│   │                             dirs.js and drag.js (folders of My files),
│   │                             folder.js, folder-io.js, zip.js,
│   │                             virtual.js (PATCALLS.INC (built-in))
│   ├── panels/                   layout.js, display.js, board.js (LEDs, keypad),
│   │                             settings.js (Settings, the cards, the views),
│   │                             stepfx.js (what a Step wrote),
│   │                             stepbytes.js (a step's bytes, by field),
│   │                             neteffect.js (all a step changed),
│   │                             bottom.js (the Terminal and Problems tabs)
│   ├── highlighter/              render.js, constants.js
│   ├── guide/                    data.js, ui.js
│   ├── lessons/                  data.js (the steps), ui.js (the balloon and the ring)
│   ├── serial/                   core.js, upload.js
│   ├── ui/                       command-palette.js, search-replace.js,
│   │                             resize-handles.js, keyboard-nav.js,
│   │                             dialog-keys.js (the dialogs and the keyboard)
│   └── examples.js               loads the example manifest
├── styles/                       8 stylesheets, no preprocessor
├── fonts/                        Atkinson Hyperlegible Next and JetBrains Mono for both pages, SIL OFL 1.1, see FONTS.md
├── howto/                        How to use page, Turkish and English, 57 slides
│   ├── index.html
│   ├── howto.js                  navigation, language, theme, Present
│   ├── howto.css
│   └── img/                      screenshots (WebP), diagrams and doodles (SVG)
├── grader/                       grading on the teacher's computer, see grader/README.md
│   ├── grade.js                  node grader/grade.js <test.json> <submissions>
│   ├── runner.js                 one run of one program in the engine, its time and 8259
│   ├── check.js                  the test, random inputs, comparison, feedback
│   └── examples/                 eight assignments with their tests
├── examples/                     53 .asm programs plus manifest.json
│   ├── assignments/
│   ├── demos/
│   ├── hardware/
│   └── scripts/
├── tests/
│   ├── run.sh                    runner: ./tests/run.sh [suite]
│   ├── stubs.js                  browser stand-ins and test helpers
│   ├── engine-files.txt          the engine's files in load order, read by the grader too
│   ├── assembler.test.js         the assembler against NASM
│   ├── engine.test.js            differential checks and pinned regressions
│   ├── examples.test.js          assembles and runs the example corpus
│   ├── timing.test.js            the 80286 clock count
│   ├── warnings.test.js          the warnings
│   ├── markdown.test.js          the Markdown reader
│   ├── grader.test.js            the grader on the example assignments
│   ├── grader-cli.test.js        grader/grade.js on a folder of submissions
│   ├── grader/                   hand-made mistakes and other correct programs
│   ├── assemble-source.test.js   assembleSource, the assembler without side effects
│   ├── patcalls.test.js          PATCALLS.INC (built-in) and go to definition
│   ├── paths.test.js             the paths of My files' folders
│   ├── problems.test.js          the rows of the Problems tab
│   ├── editor.test.js            word lists, tooltips, the ISA guide, breakpoints
│   ├── import.test.js            Export, Import, and Open of a .hex or .bin
│   ├── lessons.test.js           the lessons, on the assembler and the CPU
│   ├── html.test.js              page code that reads files and names
│   ├── steps.test.js             the steps of the history, loops and regions
│   └── README.md
└── docs/
    ├── manual.md                 this file
    ├── manual.tr.md              this file in Turkish
    ├── KNOWN_ISSUES.md           what is still open or not yet seen on a board
    ├── hardware-guide.md         board connection and troubleshooting, English
    ├── lab-hizli-kullanim.md     lab quick start, Turkish
    ├── figures/                  three SVG diagrams, not used in the docs
    └── screenshots/              the images of the READMEs and of this manual
```

## Browser support

| Browser | Simulator | WebSerial upload |
|---|---|---|
| Chrome 89 and later | Yes | Yes |
| Edge 89 and later | Yes | Yes |
| Other Chromium browsers such as Opera and Brave | Yes | Yes, if the build keeps the Web Serial API |
| Firefox 151 and later | Yes | The API is there, behind a per-site add-on prompt; not tried with workbench86 |
| Firefox before 151 | Yes | No |
| Safari | Yes | No, the API is not implemented |

WebSerial also needs a secure context, so upload works over `https://` or `http://localhost` but not from `file://`. Without WebSerial, the Device and Upload and Run buttons are disabled, with the tooltip `No WebSerial here: upload with Chrome or Edge, over https or localhost`.

Files are kept in the browser, and the zip backup works, in all of these browsers. My files in a folder needs the File System Access API, which only Chrome and Edge have.

The layout is three columns, made for a desktop window wider than 1024 px. The header keeps Upload and Run, Device and Settings. How to use, the ISA Guide, the theme and a link to the source code are in its ⋮ menu, and Ports and Export / Import are tabs of Settings. The button left of the title hides the files, and the editor takes their room; `Alt+1` or the button brings them back, and the choice is remembered. The button at the right end of the header hides the Debug panel in the same way. `Alt+3` or the button brings it back, and so do Run, Step, Back and Fwd from the command palette.

Below 1024 px the three columns stay side by side, each narrower, down to 641 px. At 640 px or less the page is one column that scrolls: the files, the editor, then the Debug panel. The editor's part is 60 % of the window high. It grows when the Assemble banner and the panel under it need room, so that at least six lines of code and a horizontal scrollbar show.

In a window 600 px high or less, such as a laptop at 150 to 200 % zoom, the banner is at most one and a half lines high, and in three columns the panel under the editor is lower. So the editor keeps four lines with the banner and Problems open, and the status bar stays in the window. This holds on a 1366×768 laptop at 200 %, in a browser window (683×309 to 683×324) as well as full screen (683×384). At 380 px or less, Problems then shows one or two lines of its list, and scrolls. At 640 px wide or less (a 1280×800 laptop at 200 % is 640×400), an Assemble with errors scrolls the column so that the banner, the editor and the status bar show. With the panel under the editor open, the banner, the editor and the top of the panel show, and the status bar is under the panel.

## Testing

The tests run the engine without a browser. `tests/run.sh` joins `tests/stubs.js` with the files under `core/cpu`, `core/io` and `core/assembler` and runs them outside the browser, so the assembler and the CPU can be driven without a page, a DOM or a device. It uses `node`, or JavaScriptCore through `osascript` when node is missing. Only `editor.test.js` loads the transpiler. GitHub runs the same script with `node` on every push and pull request (`.github/workflows/test.yml`).

```bash
./tests/run.sh           # every suite
./tests/run.sh engine    # one suite
```

There are seventeen suites:

1. A differential check of the assembler against NASM, an independent assembler. 294 source lines must give the bytes NASM gives for the same instruction (or an equivalent encoding, or, where marked, the bytes that workbench86 keeps from older builds), or an error. A few whole programs check label placement and forward references.
2. A differential check of results and flags against hand computed 8086 values, plus a pinned case for every defect that differential testing has found so far.
3. The example corpus: all 53 programs must assemble and run, up to 100,000 steps each, without reaching an unknown opcode or an unimplemented path.
4. The 80286 clock count behind Cycle and Time. The length it decodes for every instruction of the example programs must match the assembler's, and small programs must give the clock counts added up by hand from the datasheet.
5. The warnings: each kind at the step that causes it, none for a correct program, and none for any example program.
6. The Markdown reader: a script or HTML in a `.md` file stays text, a `javascript:` address is not a link, tables, lists and code blocks come out right, and odd input (thousands of nested quotes, a very long heading) does not hang it.
7. The grader on its eight example assignments. Each solution passes its own test. 42 mistakes made by hand are caught (17 of them on the board's devices: a wrong port or bit, no end of interrupt, a handler in the wrong vector, keys mapped in reverse, a note off pitch). 10 programs that are right in another way pass. 4 mistakes the tests cannot catch are listed with the reason. The timeline's interrupts, objects and ports work as on the board.
8. The grader's command line on a folder of submissions.
9. `assembleSource`, the assembler without the side effects of the Assemble button. On the example programs, two programs with DW lines and 36 broken copies of each, it changes no global of the engine. Assemble shows and loads what it returned (a failed Assemble keeps the program loaded before it), and 21 error messages stay as they were.
10. PATCALLS.INC (built-in) and go to definition. The text names each of the 51 names once and assembles to the values of the table. The rules of a click hold on small sources. On the example programs, and on copies with a label defined twice, each of 1,215 jumps goes to the line the assembler jumps to.
11. The paths of My files' folders (`app/files/paths.js`): what the New and Rename boxes accept and refuse, the names of older builds, the `-2` of a taken name, case (`ı` and `İ` too) and accents, a folder named `__proto__`, the new name of a zip's `aux.asm` (and of a name with a run of 200,000 dots, in well under a second), and a folder move that would give two files one name.
12. The Problems tab: `app/editor/problems.js`, with `app/editor/analysis.js` and `app/panels/bottom.js` loaded on a page made of plain objects. On the example programs and four broken copies of each, 265 sources, its rows must be the lines of the Assemble banner, and its count the one the button shows: after a check, while a line is being typed, and after a line added above. With Check while typing off, and in an `.inc` tab, Assemble must fill it, and its rows must follow the lines added above. It also checks these points:
   - an error on a line changed since leaves, and one step that changes two places keeps the errors between them;
   - the red numbers (an `.inc` tab and an Assemble refused in a `.md` tab too), the message hidden on a change with no typing, and `liveSame` on 400 random edits;
   - the banner goes at the first edit or when another file comes to the front, but another message that took it since stays;
   - the status bar and a screen reader get how many errors there are and the first one, in one polite live region, once, and lose them with the banner (its × too);
   - where the check does not run, the pointer and `F8` read the last Assemble's errors, and an Undo back to its text brings them all back;
   - the line being typed stays unmarked when another tab adds a line above it;
   - the Tab stop comes back to its error, in its own file only, and a click on a row follows a change made meanwhile;
   - a rename, an example's copy or a delete takes the rows with the file;
   - Assemble and Upload with no file open leave the program loaded, and Reset starts it again, or says that none is loaded. Their message goes when a file comes to the front, as a refused Assemble's does;
   - what `F8` says where nothing is marked.
13. The editor's word lists and the ISA guide against the engine:
   - every mnemonic of the highlighter's list that the assembler takes has a tooltip, `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ` and `LOOPNZ` among them, and each can be reached in the completion;
   - each instruction the guide writes assembles, and what the guide says of the segment registers, each `INT 28H` call, the timer, the motor, the ADC, the inputs, the interrupt controller, `IN`, `OUT`, `HLT` and `TF` is what the engine does;
   - the helpers that turn the pointer's column into a character and back agree with the way the editor draws a tab;
   - every word the highlighter colours is one the assembler takes, every word the assembler takes is coloured, and the six it refuses (`MOVS` and the like, `SEG`) are plain where they would be an instruction;
   - the guide's shortcut table is this manual's;
   - breakpoints, run on a page of plain objects with two tabs, go where `linesFollow` puts them when the text changes, on hand-made edits and 300 random ones. They stay right through renames, copies, a folder let go in either of two tabs, a delete, a reload and full storage. A Run stops at the instruction of each line they are drawn on, also after lines were moved, in 300 random rounds of edits, and after Undo and Redo, in one tab and in two, in 200 rounds each;
   - Translate to ASM reads `main` alone, translates a line only when the assembly does what the line does, and counts the lines it leaves out, values that do not fit in a byte among them, but not comments;
   - the Watch list comes back after a reload.
14. Export and Import (`app/main/editor.js`) on a page made of plain objects. It checks the readers of Export's form and of Intel HEX line by line (checksums, lengths, the end record, extended and start addresses, a record that wraps and one that does not, the start line, the lines refused), where an Import starts and what it counts, the note it leaves above the editor and what a screen reader hears, and Export's text. Export and then Import of it, on all 53 example programs, must give the same memory, start and text. The assembler must refuse a line or an `ORG` past FFFF. A `.hex` or `.bin` from Browse and from Open must go to memory, Open's other files must go to My files, and a file the browser cannot read must be named.
15. Without a browser, the page code that takes text or names from a file or a program: the highlighters of the six file types and the line a check marks, the Memory card's ASCII column, U+0000 in the coloured layer, how a file name or a watch is looked up (`constructor` or `__proto__` finds nothing), the work of the Markdown reader on long lines, and a zip's limits and note.
16. The steps of the history (`app/main/sim.js`, `app/main/calls.js`, `app/main/loops.js`, `app/main/regions.js`, `app/panels/neteffect.js`):
   - what Current instruction says a Step or a Run changed (every register and each flag, memory as places, the words pushed and the bytes left below SP, the ports with a count and the last value), also after Back and Fwd;
   - that an interrupt is a step of its own, at whose handler's first line a breakpoint stops a Run, and that this does not change the instruction and clock counts;
   - Step over and Step out: a `CALL`, a `CALL` that calls itself, an interrupt due or taken inside, a breakpoint, `HLT`, the limit, and the ways a return goes wrong, each with its message (a `PUSH` without its `POP`, before a `RET`, a `RET n` or an `IRET`; a return address changed or taken off; `SS` changed; `RET` and `IRET` swapped), SP round 0000, at most 1,000 open CALLs, and their keys;
   - the loops found from the jumps back (not a procedure they call, but code elsewhere that they pass through; no loop where the program does not come back; an inner loop entered at its test; 8,000 loops at once), Next iteration and To the loop's end with a `CALL` inside, a way out by a `RET` or a `CALL`, a loop with no way out and one that never takes its way out;
   - Back out, also past the 500 steps Back keeps and the 1,000 open CALLs kept, from a `CALL` that a Step over went into, after a Run that began in another procedure, also one that returned before the Run went past those 1,000, and after a Run that went through a `CALL` that returned;
   - the regions: their marks, the words after them and the errors, Step at a region and in one after a breakpoint, one on its first line too, Back and Fwd in a region, a routine and an interrupt handler marked, an interrupt due at a region, the limit, and what `changes` lists against what the region changed, also with an interrupt taken in it, past the 1,000 open CALLs kept too, locals below SP, also with a prefix, but not data below an SP moved with `MOV` or after an `ADD SP` that wraps past FFFF, ES loaded and put back, and a `HALT` in the region or in a procedure it calls.

17. The lessons (`app/lessons/data.js`). Each step teaches one new thing or none, and no sentence names an instruction, a register or a button that no step has taught yet. Then each lesson goes through the assembler and the CPU: a step is done when its work is done and not before, a button pressed too early or a change taken back leads back, another file in front makes the lesson wait, and the numbers in its sentences are the ones the CPU gives. Every sentence is there in English and in Turkish.

They run 373, 107, 55, 16, 17, 46, 311, 16, 44, 31, 82, 55, 218, 112, 99, 102 and 44 checks, none failing. The script exits with a non-zero status when a suite reports a failure. Details are in [tests/README.md](../tests/README.md).

Of the code under `app/`, the tests cover only these parts:

- the Markdown reader (`app/render/markdown.js`);
- Export, Import and Open (their sections of `app/main/editor.js`, with Step and Reset with no file open (`app/main/sim.js`), Open file here (`app/files/dirs.js`) and the name and size checks of My files (`nameClean` in `app/files/core.js`, `FD_MAX_SIZE` in `app/files/folder.js`));
- Step, Run, Back, Fwd, Step over, Step out, Back out, Next iteration, To the loop's end and the regions of `;@step`, with the net effect card (`app/main/sim.js`, `app/main/calls.js`, `app/main/loops.js`, `app/main/regions.js`, `app/panels/neteffect.js`);
- the paths of My files' folders (`app/files/paths.js`);
- the text and rules behind go to definition (`app/editor/patcalls-inc.js`, `app/editor/symbols.js`, with the word lists of `app/highlighter/constants.js`);
- what the Problems tab lists and counts (`app/editor/problems.js`, `app/editor/analysis.js`, `app/panels/bottom.js`, with what a rename, a copy or a delete moves in `app/files/dirs.js` and `app/files/save.js`, and `sLog` with the banner's helpers in `app/render/core.js`);
- the tooltips and the ISA guide (`app/editor/tooltips.js`, `app/guide/data.js`);
- the lines breakpoints go to when the text changes (`linesFollow` in `app/editor/analysis.js`, `bpProgram` and `lineNow` in `app/main/editor.js`);
- what the fifteenth suite reads (`app/highlighter/render.js`, `app/panels/display.js`, `app/examples.js`, `evalWatch` in `app/editor/features.js`, `getFileIcon` in `app/files/tree.js` and the zip reader in `app/files/zip.js`).

The rest of the editor, the panels and the serial bridge are still checked by hand. There is no automated browser test suite. The file storage, the folder and zip code, and the folders of My files were checked with scripted headless Chrome sessions that are not part of the repository.

workbench86 has also been used on the physical board. In the April 2026 lab sessions, uploads with `C 0080:0100` and `G 0080:0100` worked, and the board played two songs on its piezo. A lab session of a student other than the author found a bug in the program load path that showed only with programs whose `ORG` was not the default address. In October 2026, uploads from the students' own laptops failed after a serial port error. Both are fixed, and every `C`, `G` and `T` names segment 0080. The upload has been checked with scripts that run it against a model of the PAT monitor, and in Chrome against a fake serial port, but not yet on a real board; the scripts are not part of the repository. What still needs a board is listed in [KNOWN_ISSUES.md](KNOWN_ISSUES.md#not-yet-seen-on-a-board).

## Known limitations

- Upload is tested only in Chrome and Edge. Safari and Firefox before 151 have no WebSerial, so they cannot upload to a board. Firefox 151 and later has it behind a per-site add-on prompt, and has not been tried.
- `INCLUDE` accepts only `PATCALLS.INC`. Any other `INCLUDE` line is an assembler error.
- Check while typing skips a file longer than 262,144 characters (256 KB of plain ASCII) and a file whose check takes more than half a second; Assemble still checks them.
- Some rules of the assembler differ from MASM. A bare label is its address, so `MOV AX,COUNT` loads the address of a `COUNT DW` variable (write `[COUNT]`). A memory operand with nothing to give its size is a word. A leading `0`, and hex digits without the `H`, make a number hex. Values wrap at 16 bits. `/` is JavaScript's division. A label may be defined twice. The list is in [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md#assembler). The 80186 and 80286 additions other than `PUSHA`, `POPA`, the shifts by a number and `IMUL` with a constant are not assembled.
- Far `CALL`, far `JMP` and far `RET` are not implemented, and neither are protected mode or the FPU. The CPU model is a real mode subset.
- Back keeps up to 500 steps of the history. A Run is one of them: Back after a Run goes back to where the Run started, not to a point inside it. Steps older than the 500 are gone, and you have to reset and run again.
- The MUART timer counts executed instructions, not time. Below Max, timer and `WTNMS` programs take minutes. Cycle and Time count 80286 clocks, but the simulated timer does not use them.
- The potentiometer, ultrasonic and optical inputs have no controls and stay at fixed values. IR0 and IR1 are never raised, and the PIC mask and the timer clock select are ignored.
- The piezo plays a fixed 1 kHz tone, so a pitch made by toggling `PZO` is not reproduced. `TONE` and `NOTOFF` work only in the simulator.
- The simulator starts with SS=0080 and SP=FFF0. On the board, SS = 0F80 and SP = 0800 (see [Board notes](#board-notes)).
- Export writes the plain dump, not Intel HEX, of the program's span in segment 0080. What a program writes outside that span as it runs, such as its stack, is not in it.
- The Intel HEX upload path has no button and assumes `ORG 0100H`.
- The transpiler is deliberately restricted: no conditions (an `if`, an `else` or a loop with a condition is left out as comments, and counted), no user defined functions, no nested control flow, endless loops only, and six variables at most.
- Files are kept only in this browser on this computer. Another computer, cleared site data or a closed private window does not have them, Safari deletes them after seven days of Safari use in which you did not open workbench86, and on a shared computer the next person in the same browser sees them. Download them, one at a time or as a zip.
- My files in a folder works only in Chrome and Edge, reads its folders 4 deep, and does not delete files there, nor rename, move or delete its folders.
- Folders of My files are not in the command palette: New folder is in the Explorer's right-click menu, and a path typed in the New or Rename box makes one too. An older build shows a file of a folder by its whole path, in a flat list, and a change it makes to a file this build moved is kept under the old name, next to the moved file.
- Below about 1024 px the three columns are narrow, and on a phone the page is one long column to scroll.
- There is no automated browser test suite.
- Of the Applications Module only the two LED bars are drawn. The motor, the encoder and the sensors are read through the I/O Log, the Ports tab of Settings and the PAT Display card. After `EXIT` the LEDs card keeps the last pattern, while on the board the monitor resets the ports and the LEDs go off.
- While a board is connected, the Debug panel is locked. The board sends no state back, and there is no live bridge port by port.
- The keypad and display controller address on the board is unknown, and so are the codes the board's keypad gives. The Keypad card gives ASCII codes, like the PC keyboard.

The full list is in [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md).

## About this version

This manual describes the version of 24 December 2026. A note above the editor gives that date and links to an earlier version, that of 14 November 2026, at its copy next to this page. That copy opens the same files. The note's × closes the note in that browser until the next version.

workbench86 is a single page application of plain JavaScript and CSS files, which the browser loads as they are. It runs from any static host, and most of it runs from `file://`. The page makes no request to another host: its two web fonts, Atkinson Hyperlegible Next and JetBrains Mono, are in `fonts/`, which the How to use page shares.
