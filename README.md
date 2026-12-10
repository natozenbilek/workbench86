# workbench86

Türkçe: [README.tr.md](README.tr.md)

workbench86 is the bench for the DIGIAC 2000 lab trainer, in a browser. You write 8086 real-mode assembly, run it in a simulator whose debugger steps backwards as well as forwards, watch the trainer board's I/O ports react, and upload the assembled bytes to the physical board over WebSerial.

Live demo: <https://natozenbilek.github.io/workbench86/>. Step by step guide: <https://natozenbilek.github.io/workbench86/howto/>.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png">
  <img src="docs/screenshots/overview.png" alt="The workbench86 main window in the light theme. The Explorer on the left has the demos folder open with fibonacci.asm selected. The editor in the middle marks line 14, NXTFIB, as the next instruction after 52 steps. The debug panel on the right shows the LOOP instruction that was just taken, with CX counting down from 3 to 2, above the general purpose, segment and control registers.">
</picture>

The page opens in the dark theme on a first visit. The Theme item of the header's ⋮ menu names the current theme, Dark or Light, switches to the other one, and the choice is remembered. GitHub shows the screenshot that matches your own theme.

This README describes v5. Changes are in [CHANGELOG.md](CHANGELOG.md), open problems in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

A note above the editor says that v5 is new and links to the previous version, v4.1, at its dated copy next to this page. That copy opens the same files. The note's × closes it in that browser until the next version.

## Why this exists

The target board is the DIGIAC 2000 Microprocessor Training System from LJ Technical Systems, specifically its 80286 CPU card. In the lab that card is called "PAT". That is a local term used at Hacettepe University, not a name the vendor uses. The board is used in BBM436 Microprocessors Lab at Hacettepe University Computer Engineering, and at Istanbul Technical University.

The board is modular. A chassis holds the CPU card and a keypad and display module, and an Applications Module carries the peripherals: LEDs, a DC motor with an optical disc encoder, a potentiometer, an ADC and a DAC, an ultrasonic transmitter and receiver, an optical link and a piezo sounder.

The way you write for this board is Merlin, the command line assembler that comes with it. You write the program, assemble it, and deposit the bytes into the board's ROM monitor, which is also where `PATCALLS.INC` and the INT 28H call set come from. What Merlin does not give you is a view of the machine: there is no register or memory display while the program runs, no way to go back one instruction after you miss what happened, and no way to try anything at all without a physical board in front of you, which in practice means waiting for a lab session.

workbench86 puts a full IDE around the same workflow without changing it. It does not replace the board, and it does not replace Merlin's conventions either: a program written against `INCLUDE PATCALLS.INC` assembles here unchanged, so the existing lab material still works. The byte stream the simulator executes is the byte stream the upload sends, so the simulator is where you get a program right before it goes to hardware.

workbench86 is a single page application. There is no build step, no backend and no library or framework. It is about 15.3 kLOC of JavaScript across 59 files and 2.2 kLOC of CSS across 7 files (lines that are not blank), all vanilla, with the font declarations in `fonts/fonts.css` besides. The How to use page adds one script and one stylesheet (about 0.7 kLOC together), and the test harness 15 scripts and `run.sh` (4.7 kLOC). It runs from any static host, and most of it runs from `file://`. The page makes no request to another host: its two web fonts, Atkinson Hyperlegible Next and JetBrains Mono, are in `fonts/`, which the How to use page shares.

## Quick start

Clone the repository and open `index.html`:

```bash
git clone https://github.com/natozenbilek/workbench86.git
cd workbench86
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

The editor, the assembler, the simulator and the debugger all work this way. Two things do not. The example corpus is loaded with `fetch`, which the browser blocks over `file://`, so the four example folders in the Explorer stay empty; the built-in samples under `languages` still open. WebSerial needs a secure context. For both, serve the directory over HTTP:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Your first program:

1. In the Explorer, open `demos` and click `fibonacci.asm`. Opening an example assembles it and loads it into the simulator. `Ctrl+Enter` assembles again after you edit it.
2. Press `Step` a few times. The Current instruction card at the top of the debug panel shows the mnemonic, what it did and the registers that changed.
3. Press `← Back` to undo a step and `Fwd →` to redo it. Registers, memory, ports and peripheral state rewind together.
4. Press `Run` (20 Hz by default) to run freely, and `Pause` to stop. A Run is one step of the history, so `← Back` after a Run returns to where the Run started.

## How to use page

![The first card of the How to use page. The page header has a link back to workbench86, the card counter 1 / 57, links to the README and the hardware guide, a Present button, the TR and EN language switch and the theme button. The card shows the title, the line 'An 8086 simulator in the browser, with upload to the DIGIAC 2000 board', the version number and a screenshot of the app.](docs/screenshots/howto.png)

A step by step guide lives in [howto/](https://natozenbilek.github.io/workbench86/howto/) and opens from How to use, the first item of the header's ⋮ menu. It has 57 cards, each in Turkish and English: serial basics (RS-232, TX and RX, 9600 8N2), working in the simulator, uploading to the board (PAT RESET, a fresh `PAT:`, `C` and `G` with the 0080 segment), board mode and the error codes.

The page opens in English. `?lang=tr` or `?lang=en` in the address picks a language, and the TR | EN switch is remembered. The page opens in the app's theme. The arrow keys, Space, Page Up and Page Down, Home and End move between cards, and Present (or `F`) shows one card at a time, full screen, until `Esc`. Speaker notes, in Turkish only, appear when the address has `?notes`. The board replies in its screenshots come from a model of the PAT monitor, so a real board may look slightly different.

## Feature tour

### Explorer and files

The Explorer has New, Open and Download buttons at the top. The folders are, in order, My files, assignments, demos, hardware, scripts and languages. `languages` holds eight built-in samples: `c/led_blink.c`, `python/counter.py`, `go/chase.go`, `java/blink.java`, `cpp/counter.cpp`, and `led_blink.asm`, `knight_rider.asm` and `fibonacci.asm` under `asm/`. A `generated` folder appears when Translate to ASM writes its first file.

New asks for a name and creates the file in My files: without an extension it is an `.asm` file, which starts with `ORG 0100H` and `INCLUDE PATCALLS.INC`; a file with another extension starts empty. Open accepts `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files of up to 1 MB from your computer and puts them in My files. A file named as an example or a sample (`Fibonacci`, `fibonacci.asm`) gets `-2` there, as a copy of one does, so the example keeps its name. It also takes a program's bytes, a `.hex` or `.bin` file, and loads them into memory as Import does (see [Export and import](#export-and-import)); these do not go to My files, and Open file here… in a folder of My files does not take them. Download, `Ctrl+S` or `Cmd+S` saves the open file under its own name, with CRLF line ends on Windows.

The examples and the samples cannot be renamed, deleted or changed. The first change you make to one turns its tab into a copy in My files, under the example's file name, and the status bar names the copy: editing PA01 gives `pa01-subtract-byte.asm`. When a file of that name already exists, `-2`, `-3` are added, so the Fibonacci demo becomes `fibonacci-2.asm` next to the sample `fibonacci.asm`. Your edit, the cursor and undo carry over, and the example stays as it was. Make an editable copy puts a copy named `my-<file name>` in My files before any change. Each row shows buttons on hover: Rename and Delete for your own files, Make an editable copy for the examples, and Download for both. Right-clicking a file, a folder, the empty part of the tree or a tab opens a context menu; an example folder's menu only opens, closes, collapses or expands folders. The tab menu has Close, Close others, Close all, Copy path, Download, and Duplicate or Make an editable copy. A dot on a tab marks edits made since the file was opened or downloaded.

My files can have folders. Right-click My files, the empty part of the tree or one of your folders and choose New folder, or type a path in the New or Rename box: `lab3/odev1` makes the folder `lab3` and the file `odev1.asm` in it, `lab7/` in the New box makes the folder alone and in a file's Rename box moves the file into it, and New file here in a folder's menu opens the box with the folder's path already typed. Folders come first, by name and with numbers in order (`lab2` before `lab10`). A row and a tab show the file's name, the tooltip its path, and two open tabs with one name show their folders too. As on Windows and macOS, case does not make another name: `LAB3/x.asm` goes into `lab3`, the New and Rename boxes refuse `Odev.asm` next to `odev.asm` (`ı`, `I` and `i` count as one letter, as on Windows; `İ` does too here, so a name Windows or a Mac would take may be refused), and Open takes such a name as that file. The box refuses what a zip could not carry to Windows (`: * ? " < > |`, `CON`, `NUL` and the other device names, a name that starts or ends with a dot, `.` and `..`), more than 8 folders inside each other, a name longer than 100 characters (with the `.asm` it adds) and a path longer than 240, and says why. A folder's menu has New file here, New folder, Open file here…, Rename (F2), Delete (Del) and Download as zip, and its row has Rename and Delete on hover; the ContextMenu key or Shift+F10 opens a row's or a tab's menu from the keyboard, and Enter on the zip button opens its menu. Renaming a folder, or changing the folders in front of a file's name in the Rename box, moves what is in it; open tabs follow with their edits, cursor and undo, and so does a `.md` kept beside the code. A file renamed into a folder shows there, with its row in focus. Two such files kept from before still open, but a move that would give two files one name (two names that differ only in case, or names an older build wrote) is refused, and the status bar names both. Once My files has a folder, its rows can also be dragged: onto a folder, onto a file (into that file's folder) or onto My files (to the top). A drag stays inside its group (My files, In this browser, `generated`); a folder does not go into itself, and a name that is taken is refused, not changed. A closed folder held under a drag opens after a moment. Deleting a folder with files in it opens a dialog that says how many and offers them as a zip first; an empty folder only asks. With no folder in My files, the Explorer looks and works as before.

### Files kept in the browser

The page keeps My files with its folders, the `generated` folder, the open tabs, the active tab and its cursor in the browser's own storage (IndexedDB), so all of it comes back after a reload, and after the browser is closed and opened again. A folder stays until you delete it, also after its last file goes: the empty ones are a list of their own next to the files. There is nothing to press: a change is written 300 ms after you stop typing, at least every 2 seconds while you type, and at once when the tab is hidden or closed. On a reload or close the last changes also go to the browser's `localStorage`, in case the browser ends the page before its storage has them; the next start picks them up. The theme and the panel widths are remembered as before, and each file's breakpoints and the Watch list are kept in `localStorage`.

What this does not cover:

- The files are in this browser on this computer only. Another browser or another computer does not see them. Each site keeps its own: the live site, `http://localhost:8000` and a copy opened from `file://` do not share files, but two copies of workbench86 at different paths of one site do.
- A private window keeps them until the window is closed. Clearing the browser's site data deletes them, and so can the browser itself when the disk is nearly full. The page asks the browser once to keep them (`navigator.storage.persist()`); Chrome and Safari decide on their own, and Firefox may ask you.
- Safari deletes them after seven days of Safari use in which you did not open workbench86. In Safari, keep a zip of your files (below).
- On a shared computer, the next person who opens workbench86 in the same browser sees your files. Download what you need and delete the rest from My files before you leave.
- Two workbench86 tabs keep the same files, and both show a notice about it. A file changed in one tab changes in the other too, unless it was changed there as well; then it stays as it is there. When both change a file at about the same time, neither text is lost: the one saved second moves to a new name, `-2` added, and a note above the editor says so. The open tabs are shared as well, so a reload opens the tabs of the tab that saved last. A folder made, renamed or deleted in one tab shows in the other. A file moved in one tab (renamed, or moved with its folder), in My files, `generated` or a bound folder, moves in the other too, and its open tab follows with its edits. A change made in the other tab before it heard of the move goes to the new name; if the file changed there too, both texts are kept, with a note. A Rename box open on a file or folder the other tab moves closes and says why. A file deleted in one tab while it is open in the other stays open there, a note says so, and a change brings it back. Folders whose names differ only in case or in how accents are written, made in two tabs at the same moment or kept from an older build, become one: spelled as the folder list kept in the browser has it first, so a rename in one tab stands in the other, otherwise as most of its files have it. A file whose name is taken there gets `-2`, and the note names it. A breakpoint set or cleared in one tab shows at once in the other on the same file; for one file the change made last wins. A file that moves aside with `-2` takes a copy of its breakpoints, and the file under the first name keeps them too. The Watch list is each tab's own, and a reload brings back the list changed last.
- An older build (the dated copies of v4.1 and before) shows a file in a folder under its whole path, `lab3/odev1.asm`, in its flat list, and can open, change, rename and delete it. It does not show empty folders and leaves them as they are, and its zip writes `lab3_odev1.asm`. A tab of an older build that is open next to this one and changes a file this build moved writes the old name again; the change is kept under that name, next to the moved file, with a note. Reload or close the older tab.

When the browser gives the page no storage (site data blocked, some private windows), or storage fails while you work, for example on a full disk, the page works as v2 did. The files live in the page's memory and a reload loses them, edits to an example stay in its tab, and closing an edited example asks first. A line above the editor says so once. Storage that has not answered after 3 seconds, on a slow computer just started for example, is not given up: the page starts without your saved files, says so, and brings them back into My files when the storage answers. Files made meanwhile stay, and are kept from then on. When the storage holds files from a newer workbench86, the line asks you to reload the page.

Files still leave the browser by download: Download or `Ctrl+S` for the open file, Download all as zip for all of them.

### My files in a folder (Chrome and Edge)

In Chrome and Edge, My files can be a folder on your computer, so your programs are ordinary files there. Hover over the My files row, or move to it with the keyboard, and click the folder button, or right-click the Explorer and choose Use a folder on this computer…; then pick a folder and let the page edit its files. The row reads `My files · <folder name>` and lists the folder's `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files, with the folders in it, up to 4 deep. Hidden files and folders (a name that starts with a dot, such as `.git`), files over 1 MB and anything past the first 300 files, 200 folders or 3,000 entries are left out, and a note says when a limit was reached, so binding a large folder by mistake does not lock the page. A folder there whose name the New box would refuse (`aux`, `v1.`) is left out with its files, and the note names it. The files kept in the browser stay visible in an In this browser folder, which follows My files in the Explorer.

`Ctrl+S` writes the open file to the folder, into its own folder there, which it makes if need be; on any other file it downloads as before. Nothing else writes to the folder except Rename, which can also move a file to another of its folders (so can a drag), and New folder, which makes the empty folder there at once. Edits are kept in the browser until you save them there, so they survive a reload too, and a dot on a tab or a row means "not saved in the folder yet". New, Open, Duplicate, an edited example and Load files from a zip add their files to the folder's list, and `Ctrl+S` puts them on the disk. A file that is in the folder has no Delete: delete it in Explorer or Finder, and My files follows. The same goes for renaming, moving or deleting one of its folders.

The page reads the folder again whenever its window gets the focus. A file changed only in the folder shows the new text, and one changed only here stays unsaved. A file changed in both places keeps the text here, a note above the editor says so, and `Ctrl+S` asks before it replaces the folder's copy. Saving over a file the page did not know about asks too. A save keeps the file's line ends and UTF-8 BOM, a file that is not UTF-8 is read and written back as Windows-1254 (Turkish Windows), and a new file gets CRLF line ends on Windows.

The page remembers the folder. On the next visit it reconnects by itself if you chose Allow on every visit when Chrome asked; otherwise My files shows the last copies of the files and a Reconnect button, and `Ctrl+S` asks for permission as well. A folder that cannot be found, for example on an unplugged USB stick, shows Try again. Read the folder again and Stop using this folder are on the My files row and in the right-click menu. Stopping leaves the folder as it is; files with changes not saved there stay in My files as browser files.

Firefox and Safari do not have the File System Access API, and the folder also needs the browser storage above, so without either there is no folder button.

An older build that uses the same folder reads only its top level. It drops the files of the folders inside from its list and from its copies in the browser, and does not touch them on the disk; a file with changes not saved there keeps its text, and its `Ctrl+S` fails without writing. Back in this build the files are read again, and a file changed in both places says so once.

### Zip backup

A zip button on the My files row, shown on hover, opens two actions, which are also in the Explorer's right-click menu and the command palette and work in every browser:

- Download all as zip saves `workbench86-files.zip` with every file of yours under its Explorer folder and its own folders: `My files/lab3/odev1.asm`, `generated/`, and with a folder in use, the folder's name and `In this browser/`. An empty folder is a folder entry, so the zip unpacks as the Explorer shows it. The files are stored uncompressed as UTF-8, with CRLF line ends on Windows. An older build's name that Windows cannot unpack, or that has no extension, is written as Load files from a zip gives it back (`aux.asm` as `aux_.asm`, `x.` as `x.asm`); a name that needs no change is kept first, and another file whose name it becomes, in any case, gets `-2`, `-3`. When the browser keeps no files, edited examples go in as `edited examples/`. A folder's own menu has Download as zip too, which saves that folder alone, as `<folder>.zip`; loaded again, it comes back as that folder, whatever its name.
- Load files from a zip… puts the zip's `.asm`, `.inc`, `.c`, `.cpp`, `.py`, `.java`, `.go`, `.txt` and `.md` files into My files in their folders, and opens the first one. A leading `My files/` or `In this browser/` is dropped, so a backup comes back where it was; the translated files of its `generated/` go to the top of My files, and its `edited examples/` becomes a folder of My files. A folder My files has takes the files whatever the case of its name, empty folders come too (not into a folder on your computer: there the files wait for `Ctrl+S`), and a path from the root or with `..` is not loaded. A name Windows refuses, of a file or of a folder it is in, gets `_` for what it refuses (`aux.asm` becomes `aux_.asm`, `lab3/aux/x.asm` goes into `lab3/aux_`), a file more than 8 folders deep goes to the top under its name, and the note above the editor names the new paths: the first three, and how many more. A name that is taken, in any case, gets `-2`, `-3`, and the status bar names the first three new names in the same way. A file My files already has with the same path (in any case) and text, under the `-2` it would get, or under the name Download all as zip gives that file, is not added again, so loading the same zip twice adds nothing, and nor does loading a backup back into the browser it came from. Zips made by Windows Explorer (Turkish file names included), by Finder's Compress on a Mac and by the `zip` tool load. At most 300 files of 1 MB each are loaded, a zip over 64 MB is not read, and the page says what it left out.

Use it to take your files to another computer, or to keep a copy before you clear the browser.

### Markdown files

A `.md` file opens as a document, not as code: headings, lists, tables, code blocks, quotes, bold, italic and links are laid out, and nothing in it can be typed over. The first use is an assignment: a teacher hands out a zip with `odev.md` (the task) and a skeleton `.asm`, and Load files from a zip puts both into My files. Edit as text shows the file in the editor; Preview shows the document again. Keep beside the code keeps the document in a pane to the right of the editor while another tab is open; its × closes the pane. A `.md` file is not assembled.

Nothing in the file runs: HTML and scripts show as text, only `http` and `https` addresses become links (in a new tab), and images show their alt text instead of loading. The reader is `app/render/markdown.js`, with no library.

### Editor

Multi tab. Hovering a tab, or the file type at the right of the status bar, shows the folder and the file. With no tab open, a welcome screen offers New file, Open a file from this computer and Start with assignment PA01; the editor behind it takes no focus and no typing, and Assemble, Reset and Upload say to open a file and leave the program loaded as it is, running or not; the message goes when a file comes to the front. Syntax highlighting covers assembly and the five languages the transpiler reads. Hovering a mnemonic or a register shows what it does, and hovering a label or another name highlights its other uses. `MOVS`, `STOS`, `LODS`, `CMPS` and `SCAS` without the `B` or `W`, and `SEG`, are MASM words this assembler refuses as instructions: there they are not coloured, and hovering one says what to write instead (`MOVSB` or `MOVSW`, and for `SEG` the program's segment, `0080H`). Elsewhere, such as a label `MOVS:`, a name `MOVS EQU 6` or `MOVS ORG 0100H`, and `JMP MOVS`, the assembler takes them as names, and so does the editor; `SEG` in an operand is refused too, except as the whole target of a jump, a call or a loop.

`Enter` starts the new line at the indentation of the line above, and after a label at the start of an `.asm` line at the code column (8 spaces); `Shift+Enter` starts it at the left edge. Ghost completion works in `.asm` tabs. At the start of a statement it suggests mnemonics and the directives that can start one (`ORG`, `DB`, `DW`, `END`, `INCLUDE`), with `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ`, `LOOPNZ` and the other names of eight jumps (`JNA`, `JNAE`, `JNB`, `JNBE`, `JNG`, `JNGE`, `JNL`, `JNLE`) after the others that start the same way (`AD` suggests `ADD`, `JN` suggests `JNC`). A word that is already whole, such as `PUSH` or `JNA`, gets no suggestion. When more than one word fits, `Alt+Down` and `Alt+Up` show the next and the previous one, so each of them can be reached: `AD` then `Alt+Down` shows `ADC`, and `PUS` shows `PUSH`, then `PUSHF` and `PUSHA`. In the operand field it suggests registers first, then labels and `EQU` names, then the `PATCALLS.INC` symbols; where a port goes (after `OUT`, and after `IN AL,`), the board's ports come first, then `DX`. `Tab` accepts the suggestion; otherwise it goes to the next tab stop (every 8 columns, the editor's tab size), or indents the selected lines.

Find and replace is on `Ctrl+F` from the editor. It matches plain text, not regular expressions, ignores case unless the case toggle is on, and has Replace and Replace All. `Enter` and `Shift+Enter` move to the next and the previous match. The command palette on `Ctrl+Shift+P` finds its 31 commands by fuzzy match: assemble, the next and the previous error found while typing, Problems, go to definition, PATCALLS.INC (built-in), run, step, step back and forward, a breakpoint on the caret's line, reset, the theme, Ports, Export/Import, the ISA guide, Connect Device, Upload Program, the file actions including the two zip actions, closing a tab, collapsing or expanding all panels, Settings, hiding or showing the files, the debug panel and the bytes column.

The undo stack is the editor's own, not the browser's. It keeps 200 states, `Ctrl+Z` and `Ctrl+Y` act only in the editor, and switching tabs starts a fresh history.

When the assembler finds errors, the messages appear in a banner above the editor, one a line, the lines are marked red in the line numbers, and the editor scrolls to the first one. With two or more errors the status bar shows how many and the first, such as `3 errors. Line 6: Unknown name SZTABLEX`, and so does its tooltip; one error it shows as it is. A long list scrolls inside the banner, about five errors high, and starts at its first error; a line cut at the bottom shows there is more. `Tab` goes past the list to the banner's ×, Dismiss the errors, which gives the editor the focus back: Problems lists the same errors one row each. A screen reader is told the status bar's line once and politely, not the whole list; the list, which a click focuses to select and copy it, is named Errors. `F1` opens the ISA reference guide, with Overview, Registers, Instructions, Addressing, and I/O & Peripherals tabs.

An `.asm` tab is also checked while you type. A moment after typing stops, the text is assembled without loading anything: the registers, the memory and the status bar stay as they are. A line that would not assemble gets a red number and a wavy line under its code, and the pointer on either shows the message. The line you are typing is left alone until the cursor leaves it; a change that does not reach that line, such as one from another workbench86 tab, leaves its marks, and when it adds lines above, the line you are typing moves with them and is still left alone. A button at the right of the tabs shows ✓ or the number of errors, and opens the Problems tab under the editor. `F8` goes to the next marked line, `Shift+F8` to the previous one. Assemble still shows every error in the banner, which stays until the next edit of that file, also with Check while typing off, or until another file comes to the front: its line numbers are those of the text it assembled. The status bar's line goes with it. An Assemble refused in a Markdown tab, or with no file open, and an Upload refused go the same way; a message that took the banner since, such as a folder's error, stays. A file of more than 256 K characters, or one whose check takes more than half a second, is not checked while typing (the button shows …). Check while typing, in the View tab of Settings, turns it off.

The Problems tab is next to Terminal, in the panel under the editor. It lists the errors the button counts, one row each, such as `Line 14: Unknown label HERE1`. A click on a row, or `Enter`, puts the cursor at the start of that line and shows the message, as `F8` does. `Escape` goes back to the editor and leaves the panel open. The list follows your typing and the tab you switch to. With no error it says No problems. In a tab that is not an `.asm` file it says that errors are found in `.asm` files, and the tab shows no count. Where the check does not run, because Check while typing is off, the file is too long for it, or the file is an `.inc` or `.txt` file (Assemble takes those as assembly too), Assemble fills the list: it shows the errors of the last Assemble of that file, the lines the red numbers show, until the next Assemble. A line above the rows says so. The pointer on a red number and `F8` show their messages too. Lines added or removed above an error move its row and its red number with it; an error on a line changed since leaves both until the next Assemble, and the line above the rows says the changed lines wait for it. When every error has left that way, the tab shows no count and the list says to Assemble again, not that there are none. One step that changes two places, such as an Undo of quick edits or Replace All, keeps the errors on the lines between them, and an Undo back to the text it assembled brings back every error. A row keeps the focus when rows come or go above it, and the focus comes back to an error whose row was gone for a moment. After a reload the panel opens on Terminal again. The × at its right hides it. In a narrow editor column the terminal's G, T and Copy go to a second row of the panel's header, and the panel grows by that row, so the terminal's text keeps its height.

`Cmd+click` on a Mac, `Ctrl+click` elsewhere, goes to where a name is defined: a label, an `EQU` name or a `DB` or `DW` line. When a name is defined twice it goes to the definition above the click, or with none above to the last one, as the assembler reads it. On `INCLUDE PATCALLS.INC`, or on a PATCALLS name the program does not define itself, it opens PATCALLS.INC (built-in): a read-only tab with every name, its value and a line on what it is, written from workbench86's own table. It is not the course's file. With the key held, the pointer over such a name says where a click goes (in a file too long or too slow for the check while typing, only after a click there, until the next edit), and a click on a name defined nowhere says so. The command palette has Go to Definition, for the name at the cursor, and Open PATCALLS.INC (built-in). The tab is not kept, downloaded, assembled or uploaded, and a reload closes it.

### Debug panel

<img src="docs/screenshots/debugger.png" width="420" alt="The workbench86 debug panel after 52 steps of fibonacci.asm. Under the run controls the cards are stacked in one scrolling column: the current instruction, the general purpose, segment and control registers, the flag row, the PAT Display, the stack at 0080:FFF0, and the Memory card at 0080:3000, which already holds the first Fibonacci numbers 00 01 01 02 03 05 08 0D. Execution Trace, Watch and I/O Log are collapsed at the bottom.">

The right hand panel is a column of collapsible cards. A closed card's header still says what it holds: Stack its SS:SP, Control the flags that are set, Memory the address it shows.

| Card | Contents |
|---|---|
| Current instruction | Mnemonic, a plain description of the effect, and the change in AX, BX, CX, DX, SP, IP and FLAGS made by the last Step. With the bytes column on, the bytes of the instruction just run come under the mnemonic, each under the name of its field (a prefix such as `ES:` or `REP`, opcode, ModRM, displacement, immediate), with the ModRM byte's three parts in bits and what each says. Below them, the latest warning or note (see [Warnings](#warnings)). This card cannot be collapsed |
| General purpose registers | AX, BX, CX and DX with their high and low bytes, then SI, DI, SP and BP. A register that changed flashes |
| Segment registers | CS, DS, SS, ES |
| Control | IP, FLAGS as hex, and the 20 bit physical address of CS:IP. Under them the flags OF, DF, IF, TF, SF, ZF, AF, PF, CF, with the set flags lit |
| PAT Display | The last 8 characters of INT 28H text output, drawn as a 7 segment display |
| LEDs | The two LED bars of the Applications Module, on `UPORT1` (90H) and `UPORT2` (92H), bit 7 on the left. A bit is lit when the model drives it as an output and the program wrote a 1 there; an input bit is drawn as a dashed ring. Port 1 bits are outputs where `UPORT1CTL` has a 1, and Port 2 is an input while `UMODEREG` is 00H. The number at the end of a row is the latch, the byte last written to the port |
| Keypad | Keys 0 to F. A key adds the ASCII code of its label, letters in upper case, to the keyboard queue that `INT 28H` `GETIN` reads, and the queue is shown under the keys. Clear empties it |
| Stack | 16 words from SS:SP upward, with the word at SP marked |
| Memory | 64 bytes in hex and ASCII, 8 to a row. Type `seg:off`, or a bare offset in segment 0080, and press View or `Enter`; the default is 0080:0100. The lab sheet's form works too, with a segment register and an optional `H` (`DS:1000H`), and so does `[1000]`. The IP and SP buttons make the view follow CS:IP or SS:SP; View or `Enter` stops that and shows the typed address. Bytes that changed are highlighted |
| Execution Trace | Instructions executed with Step, with their register diffs. It keeps 500 and shows the last 80 |
| Watch | Up to 16 expressions (a 17th is refused, and the status bar says so): a register name, a hex `seg:off` such as `0080:1000`, a segment register and offset such as `DS:1000` or `DS:1000H`, a hex offset in DS such as `1000` or `[1000]`, a register in brackets such as `[SI]`, or a label, shown as its address and the byte at CS:label. The list comes back after a reload; when the browser's storage is full or blocked, a line above the editor says so, and the list lasts while the page is open |
| I/O Log | The last 30 IN and OUT operations, with a timeline strip of the last 60 above them |

In the Current instruction header, Cycle is the number of 80286 clock cycles the executed instructions take and Instr is the number of instructions. Above the cards, Time is Cycle divided by the processor clock chosen next to it (8 MHz unless changed), plus the time `WT1MS`, `WTNMS` and `TONE` wait. The cycle counts are the real address mode column of the 80C286 datasheet (Renesas FN2947), which assumes no wait states; the datasheet adds that real programs average about 5% more. The code inside other `INT 28H` calls and a `HLT` waiting for the timer are not counted, and the board's clock has not been confirmed yet. Back and Fwd take Cycle and Time back and forward with the step. Stopwatch shows the time since its Zero button was pressed, or since Assemble. To time one part of a program, stop at a breakpoint before it, press Zero, then Run to a breakpoint after it. Going Back before the Zero point makes the stopwatch count from the start again. Execution Trace, Watch and I/O Log start collapsed. Click a card's title to close or open it.

### Run controls

Assemble is `Ctrl+Enter` or the button. On a `.c`, `.cpp`, `.py`, `.java` or `.go` tab the same button reads Translate to ASM (see [Transpiler](#transpiler)). Opening an example, or switching back to its tab, assembles it and resets the simulator. Your own files and the language samples wait for Assemble.

Step executes one instruction. A string instruction with a `REP` prefix runs to the end in one Step. `← Back` undoes the last Step (or the last Run), and `Fwd →` redoes a step undone with Back, so Fwd is available only after Back. Back's tooltip says how many steps you can undo, as in `(52 steps to undo)`, and Fwd's how many you can redo. When the next instruction's line is out of view, the editor scrolls to it.

Run and Pause toggle free running at 5, 20, 100 or 500 Hz, or at Max, which runs instructions in batches of 500. The default is 20 Hz. During a Run the editor follows the line, at 100 Hz and above moving at most five times a second; a scroll of your own, or a key typed in the editor, keeps the view where it is until you press Run, Step, Back or Fwd, or a new Assemble or Reset succeeds. Run records no history of its own instructions; see [How the simulator works](#how-the-simulator-works). When a program uses the MUART timer or `WTNMS` and runs below Max, the status bar shows `Tip: use Max speed (this program uses the MUART timer)`, or `WTNMS`, because both are paced by executed instructions and take minutes at the slower speeds.

Reset assembles the editor text again and clears the keyboard queue, the timer, pending interrupts and the piezo. It does not go back to a snapshot. Assemble, and so Reset, also stops Timer 1, clears a pending interrupt and puts the motor's disc encoder and the ADC back as they are on a freshly opened page, and Import does the same before it loads its bytes. So after Reset a program runs as on a freshly opened page, whatever ran before it. When the editor text does not assemble, the old program stays, paused: its sound comes back and its wait goes on at the next Run or Step.

Clicking a line number sets or clears a breakpoint. So does `F9` in the editor, or the command palette's Toggle Breakpoint on This Line, on the caret's line; the status bar then says the line and how many the file has, such as `Breakpoint on line 12 set (5 in all).`, in a shorter form when the window is narrow. Its tooltip lists them all, and a screen reader reads out the list (it cannot read the line numbers). Breakpoints are for `.asm` files: in a `.c` or `.md` file, or in PATCALLS.INC (built-in), a click or `F9` says so in red in the status bar, and one that an older workbench86 set there can still be removed. Each file has its own, and they come back after a reload. A rename or a move in My files takes them along. A copy starts with the original's, and the original keeps its own: the copy an edit of an example makes, Make an editable copy and Duplicate. A new file starts with none, also under the name of a deleted file, and deleting a file drops them. Stop using the folder keeps them stored with each file's text: binding the folder again, in this tab or in another, brings them back to a file that has not changed since, and a file that has changed starts with none. Up to 100 lines in each of the 50 files changed last are kept. When the browser's storage is full or blocked, a line above the editor says so once, with the Watch rows if they cannot be kept either, and they last while the page is open.

A breakpoint follows its line when the text changes, by typing, a paste, Undo, Replace All, Open over a file of My files, Translate to ASM again (in the file it writes), or a change from the bound folder or from another workbench86 tab: a line added or deleted above it moves it, one on a line that is edited stays there, and one on a deleted line goes. A line moved in one change, such as two lines pasted in the other order, takes its breakpoint along; a cut and a paste are two changes, so the cut takes it away. Where several lines were replaced at once, the first of the old lines goes to the first of the new ones, and so on while there are new ones. The text alone decides this, so among identical lines, such as three `NOP`s, deleting the one with the breakpoint takes the last of them away and leaves the breakpoint, and a new line typed the same as the one beside it can be taken for that line, so a breakpoint on it stops at that line's instruction. Undo brings a deleted line back, not its breakpoint. A breakpoint on a line with no instruction never stops a Run, such as the line of a label after `Enter` there moved the instruction to the next line. Two workbench86 tabs show one file's breakpoints alike, as they show its text, and the change made last wins. In the other tab they move when the new text gets there; one set there while this tab has typing not saved yet is moved onto that typing here. A file deleted in one tab keeps them in a tab where it stays open, and Stop using the folder in one tab keeps them stored for both.

Run stops at the breakpoints of the file that was assembled, whichever tab is in front. When that file has changed since Assemble, the lines of the program move with each change by the same steps as the breakpoints, so a breakpoint stops at the instruction of the line it is drawn on, also after a line was moved or copied, after a line deleted or cut was brought back by Undo, and when the change came from another workbench86 tab; one on a line added since stops nowhere until the next Assemble. A breakpoint stops Run, not Step, before the instruction on that line is executed, and the status bar says `Breakpoint: line n`. After a change since Assemble, that n, the line of IP the editor marks and the rows of the bytes column are where the instruction's line is now, also when the line was moved; an edit after the stop renumbers n, and when the edit deleted the line, the status bar says so. A Run that starts at a breakpoint where a Run stopped does not check that line again, so Run goes on from a breakpoint. Taking an interrupt and the handler's first instruction are one step, so a breakpoint meant to stop in an interrupt handler goes on the line of its second instruction.

The pill at the left of the status bar shows READY, RUNNING, HALTED or ERROR. `INT 28H` EXIT and `HLT` halt the program, except that `HLT` with IF set and timer 1 enabled waits for the timer interrupt if the timer reaches zero within 100 more counts and its `INT 25H` vector is set; then the handler runs and the program goes on after the `HLT`. A divide by zero, a quotient that does not fit, or an unknown opcode stops the program with ERROR; the simulator does not take INT 0. The status bar shows the last message. A message with a count, such as that of a breakpoint set or of Translate to ASM, is shown in the longest form the bar holds whole; when it is cut off or shortened, hover over it to read all of it.

### Warnings

While a program runs, the simulator notes four things under the Current instruction card. It never stops the program and never changes a register, a byte or a port; it only watches the memory addresses the instructions use.

| Kind | When |
|---|---|
| Warning | `POP`, `RET`, `IRET`, `POPF` or `POPA` takes a stack word that nothing pushed: a `RET` too many, or a `POP` without its `PUSH` |
| Warning | The program writes into its own instructions: the stack has grown down into the code, or a pointer is wrong |
| Warning | An instruction starts where the program has no instruction: the program ran past its end without `EXIT`, into its data, or jumped or returned to a wrong address. The hardware guide gives this as the cause of `ERROR 30` (Invalid Opcode) on the board. Noted when the run leaves the program, not again for every step it stays out |
| Note | The program reads memory it never wrote and that is not part of the program. Many lab programs do this on purpose: their input is entered on the board with the monitor before `G`. Here that memory reads 00. Noted once per address. The system RAM below 0080:0000 (00000H to 007FFH in the lab sheet's memory map: vectors and monitor data) is left out |

The latest warning is shown, or the latest note when there is no warning, with the source line and the number of warnings and notes so far; hover over it for the last few. While the run is outside the program only the first two kinds are noted, the same warning is noted once, and after an Import nothing is noted until the next Assemble. A warning belongs to the step that caused it, so `← Back` takes it away with the step. None of the 53 example programs gives a warning; 10 of them get a note for the input they read from memory. Code written as bytes with `DB` counts as data, so running it gives the third warning.

### Settings and cards

The cards on the right open and close with a click on their header, or with `Enter` or `Space` on it. At first the registers are open (Current instruction, General purpose registers, and Control with the flags) and the other cards are closed; the browser remembers what you open and close. A closed card's header goes to a row at the bottom of the panel, so the open cards stand together at the top, and an opened card goes back to its place. The run bar (Assemble, Back, Step, Fwd, Run, Reset and the speed) stays at the top while the panel scrolls.

The Settings button in the header opens a window with four tabs:

- General: the theme, the language of the How to use page and the processor clock for Time. The Theme item of the ⋮ menu, the TR | EN switch of How to use and the clock list next to Time are the same choice.
- View: check while typing, on or off; the bytes column next to the line numbers, which shows each line's address and bytes from the last Assemble, beside the assembled tab only, and with it the fields of the last instruction's bytes under Current instruction; how the Memory and Stack cards show memory, and whether the Memory card shows what each Step wrote; where closed cards go, in the row at the bottom or in place; and a button that opens the cards as at first.
  - Memory shows the 64-byte dump, or the program's data: the data the program defines, by its label (`ARRAY 0080:0114 01 02 03 ...`), and every other byte of segment 0080 the program wrote, leaving out the stack. With the program's data chosen, Program and All buttons on the card switch between the two.
  - Stack shows the words from SP up, or a marked view: four free words below SP, SP itself, and the words pushed since 0080:FFF0.
  - What a Step wrote, the second choice beside Memory, is hidden unless chosen. Shown, after a Step the Memory card marks the bytes the step wrote, and goes to them when they are out of view, unless it follows IP or SP or shows an address chosen with View. A line under the card says what went there and through which address registers, as in `Last step: AL → DS:1006 (BX+SI+4), was 00, now 34`. The register cards mark the same registers, the value's in purple and the address registers in blue, and in the dump the bytes SI, DI, BX, BP and SP point at carry their names. After Back the line says the step before, after Fwd the step redone, and after a Run how many bytes the Run wrote and where. An interrupt taken before the instruction gets its own line, `the interrupt pushed FLAGS, CS and IP → SS:FFEA (SP), 6 bytes`. When the line cannot name the registers, as when an instruction wrote over its own bytes, it says how many bytes the step wrote and where. A click on the address on the line (`DS:1006`) shows that place in the dump.
- Ports: see [Ports and peripherals](#ports-and-peripherals).
- Export / Import: see below.

Every choice is remembered. With none made, the page shows no bytes column and no line of what a Step wrote, the Memory card's dump and the Stack card's list. General and View change neither the assembler nor the simulator; Write in Ports and Import do, as they did before.

### Export and import

The Export / Import tab of Settings shows the program as an `addr: bb bb ...` dump of simulator memory in segment 0080, 8 bytes to a row from a multiple of 8, after a line such as `; start 0300` that says where the program starts. It covers the program's code and data, from its lowest address to its highest, so a table after the code and a separate data `ORG` are in it; after an Import it covers the imported bytes, and the line above the dump says which of the two it shows. A row of zeros is left out, but not the row the program starts in, so an Import of this text gives the same bytes and the same start. Copy puts the dump on the clipboard. Download saves it as `workbench86_program.hex`, which holds this plain dump, not Intel HEX.

Import takes Export's form or Intel HEX records, pasted or from a `.hex` or `.txt` file of up to 1 MB; Browse also takes a `.bin` file of up to 65,280 bytes, loaded as it is from 0080:0100. Like Assemble, it stops a Run, clears memory and resets the registers, ports, cards and history. The program starts where the text says (Export's `; start` line or an Intel HEX start record), else at 0100 when a byte came there, else at its lowest row or record. A note above the editor says how many bytes came, from which file and where the program starts; the status bar says it too, the start first (`Start 0300: imported 18 bytes from prog.hex.`). The editor's text and its breakpoints do not apply to imported bytes, and `F9` says that a breakpoint applies after Assemble or Reset. Assemble, Reset, a click on an example or Upload and Run replaces them with the editor's program if that assembles, and the note then says the imported program is gone. A screen reader hears all the note says, from the status bar and from a second live region that is not seen.

- A row of Export's form is an address of up to four hex digits, a colon and bytes of two hex digits (`0100: B8 34 12`). A row and the `; start 0300` line (or `// start 0300`) may end in a comment, other lines are skipped, and a place given twice keeps the last byte. An invisible character, such as a zero-width space copied from a PDF or a chat, is read as a space.
- A text is Intel HEX when its first line that is not blank or a comment is a record, or when it has no row and that line starts with a colon. How its addresses are read is in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#import-and-export).
- When something is wrong, nothing is loaded, and the dialog (the status bar, for Open) says what and on which line: a byte or address of another form (`0100H:`, `O100:`); a missing address or colon, or another mark in its place (`0100 B8 34 12`, `0100. B8 34 12`); a row or record past FFFF or with a wrong checksum; a start line of another form (`; start 0300H`, `; start O300`); a file that cannot be read. A comment that begins with `start` is a start line when its next word, after a mark or `at`, `from`, `address` or `is`, reads as an address (hex digits, at least one of them a digit, also with O, l or I typed for 0 or 1, `0x` before or `h` after); another word (`; start of the table`, `; start 2nd loop`), or a count of one or two digits followed by words (`; start 2 loops`), leaves it a comment.

## How the assembler works

The assembler reads Intel mnemonic syntax and produces one flat byte image. Labels are resolved by running the encoding pass again until no address moves, up to eight passes, so a forward reference that shortens an instruction settles instead of producing a wrong offset.

Directives: `ORG`, `EQU`, `DB`, `DW`, `END` and `INCLUDE PATCALLS.INC`. `DB` and `DW` take numbers, expressions and strings, `?` for a byte or word left at 0, and `count DUP (list)`, which can be nested. Expressions accept `OFFSET`, the location counter `$`, and arithmetic on labels and constants; operands accept `BYTE PTR` and `WORD PTR`.

Addressing modes: register, immediate, direct `[disp16]`, register indirect, based, indexed and based plus indexed, each with an optional segment override and an optional size qualifier. `[BX+SI+2]` can also be written `[BX][SI+2]`, `TABLE[BX][SI]`, `[BX]+2` or, for the override, `[ES:BX]`: the parts are added up.

The assembler does not guess: a line it cannot read is an error that says what to write. A program that assembled before v5 gives the same bytes, unless those bytes did not do what the line says; the changelog lists those cases. The bytes of 294 line forms are checked against NASM, an independent assembler (`tests/assembler.test.js`).

`INCLUDE PATCALLS.INC` defines the port addresses and the INT 28H function numbers as constants, so a program can write `OUT UPORT1, AL` instead of `OUT 90H, AL`. The file is built into the assembler and is not read from disk. The names are defined even without that line, which is accepted and does nothing. Any other `INCLUDE` is an error.

Worth knowing before you write a program:

- The program is loaded at 0080:ORG. After Assemble, CS, DS, SS and ES are 0080, SP is FFF0 and IP is the ORG of the first instruction (0100H when there is no `ORG`). A line whose bytes would go past FFFF, the end of the segment, is an error, and so is an `ORG` past FFFF (`ORG 10000H` used to put the program at 0000). On the board SS and SP were different; see [Board notes](#board-notes).
- A bare label is its address, as an immediate: `MOV AX,TABLE` loads the address of TABLE. Write `[TABLE]` to read memory, and `LEA SI,[TABLE]`; `LEA SI,TABLE` is an error.
- A memory operand with nothing to give its size is a word: `MOV [BX],5` assembles as `C7 07 05 00`, and `INC [BX]`, `MUL [SI]` and `SHL [BX],1` use the word form too. Write `BYTE PTR` for the byte form.
- Numbers are decimal (`100`), hex with an `H` suffix and a leading digit (`0FFH`), binary with a `B` suffix and at least four digits (`0101B`, `10110110B`), octal with an `O` or `Q` suffix, or a quoted character (`'A'`, and `'AB'` for a word). Some forms keep the value they always had, so that older files give the same bytes: a number with a leading `0` and more digits is hex (`0100` is `100H`), and hex digits without the `H` are hex (`3F`, `1B`, `FF`). That is why a binary number needs four digits: `11B` is `11BH`, so write `0011B`. `$` works inside expressions such as `DW $`, but not as a jump target: write `HERE: JMP HERE` instead of `JMP $`.
- Expressions take JavaScript's operators `+ - * / % & | ^ ~ << >> >>> **` with JavaScript's precedence, as before. `/` divides as JavaScript does and the result is rounded down at the end, so `7/2` is 3 but `7/2*2` is 7. The MASM operators `MOD`, `SHL`, `SHR`, `AND`, `OR`, `XOR`, `NOT`, `HIGH` and `LOW` work with MASM's precedence, so `1 SHL 2 + 1` is 5 but `1 << 2 + 1` is 8. `SEG` and the comparison operators are not supported.
- Values are 16-bit and wrap, as before: `-1` is `FFFFH`, and `MOV AX,70000` loads `1170H`. A byte takes a value whose 16-bit form has `00` or `FF` above the low byte, so `255`, `-1`, `0FFFFH` and `NOT 80H` fit, while `MOV AL,300`, `DB 300` and `INT 300` are errors; they used to keep the low byte without an error.
- A name that is not defined is an error (`Unknown name DELAY`), unless it is made of hex digits, such as `FF`, which was always read as hex. A bare label used where its address cannot be meant gets an error that says what to write: `MOV AL,COLOR` for a `COLOR DB` variable (write `[COLOR]`), and `ADD COUNT,1` or `CMP COUNT,0` (write `BYTE PTR [COUNT]`); these used to load the low byte of the address, or to work on the word at `[BX+SI]`.
- Each instruction checks its operands: their number (`ADD AX,BX,CX` is an error), their sizes (`ADD AL,BX`, `MOV AL,WORD PTR [BX]`), that the first operand of `ADD`, `CMP`, `TEST` and the like is a register or memory (`ADD 5,6`), the registers in an address (`[BX+BP]` and `[SI+DI]` are errors), the count of a shift (1, `CL` or a number) and the register of `IN` and `OUT` (`AL` or `AX`, with a port up to 255 or `DX`).
- As before, a label may be defined twice: a jump goes to the nearest definition above it. A label named like a `PATCALLS.INC` constant, such as `EXIT:`, replaces that constant in the whole program.
- A shift or rotate by a number other than 1, such as `SHL AL,4`, assembles to the 80186 form `C0`/`C1` with the count as a byte, and `IMUL BX,CX,10` and `IMUL BX,10` (meaning `IMUL BX,BX,10`) to the 80186 forms `69`/`6B`. The board's 80286 runs them. `IMUL BX,CX` without a constant is an 80386 instruction and an error.
- Conditional jumps, `JCXZ` and the `LOOP` family are short only, and a target out of range is an error (`Branch too far`). `JMP` picks the short or the near form, and `CALL` is near.

## How the simulator works

The CPU model is 8086 real mode with a 1 MB memory image, the full register file, and FLAGS computed properly, including AF and OF on the arithmetic instructions. In three places where the board's 80286 differs from the 8086, it follows the 80286: a shift or rotate uses the low 5 bits of its count, `PUSH SP` pushes the value SP had before the push, and `POPF` and `IRET` keep FLAGS bits 12 to 15 at 0. String operations run under the `REP`, `REPE`, `REPZ`, `REPNE` and `REPNZ` prefixes. Interrupts are taken from the modelled controller when IF is set.

Reverse execution is exact, not approximate. Before each Step the engine captures the registers, the port array, the peripheral state and the interrupt state, and hands the memory undo journal to that snapshot. The journal records the byte that was at an address before the first write since the previous snapshot, one entry per address, so undoing a step means replaying that journal. Stepping forward again works the same way in reverse, which is why memory comes back byte for byte in both directions. The history is 500 steps deep. Older steps are dropped as new ones arrive.

History is recorded for each instruction executed with Step, and once for each Run. Run, at any speed, records no history of its own instructions and no trace: after a Run, `← Back` returns to where the Run started, and a Run that executes at least one instruction drops the steps `Fwd →` could redo. The keyboard queue is not rewound.

### Model and simplifications

The simulator models what each instruction does, not the hardware that does it. What follows from that:

- **No prefetch queue and no bus.** Each instruction is read from memory when it runs. The 80286 fetches the next bytes ahead into a queue, so an instruction that changes the bytes right after it may run differently on the board, where the queue can already hold the old bytes.
- **Cycle and Time are counted beside the model.** `core/cpu/timing.js` adds up the datasheet's clock count of each instruction, with no wait states and the instruction already fetched. Real programs average about 5% more (see [Debug panel](#debug-panel)).
- **The MUART timer counts instructions.** Timer 1 counts executed instructions, not time, so below Max a timer program is slow.
- **INT 28H is served by the simulator.** The PAT monitor's code is not in memory: the simulator does what each call does. A call's time counts as `INT` and `IRET` (`EXIT`, which does not return, as `INT` alone), plus the wait of `WT1MS`, `WTNMS` and `TONE`.
- **An interrupt is taken before an instruction, in the same Step.** When a request is pending, IF is set and its vector is not empty, a Step enters the handler and runs its first instruction. Current instruction shows that instruction.
- **A `HLT` with no vector stops.** With IF set and timer 1 on, `HLT` waits for the timer's request only when its `INT 25H` vector is set; otherwise the run stops there. The board would take the request and jump to whatever the vector holds, 0000:0000 when it is empty.
- **The panel only looks.** The cards, the step bytes and the line of what a Step wrote only read the state; they change nothing the program does. The Keypad card is the one exception: its keys go into the queue that `GETIN` reads.

### Instruction coverage

Implemented:

- Data movement: `MOV`, `XCHG` between registers, `PUSH`, `POP`, `PUSHA`, `POPA`, `PUSHF`, `POPF`, `LEA`, `IN`, `OUT`, `XLAT`, `CBW`, `CWD`, `LAHF`, `SAHF`, and `PUSH` and `POP` of the segment registers. `PUSHA` and `POPA` are 80186 additions, which the board's 80286 card runs.
- Arithmetic: `ADD`, `SUB`, `ADC`, `SBB`, `INC`, `DEC`, `NEG`, `CMP`, `MUL`, `IMUL` with one operand and with a constant (`IMUL BX,CX,10`, an 80186 form), `DIV`, `IDIV`, and the BCD and ASCII adjust instructions `DAA`, `DAS`, `AAA`, `AAS`, `AAM`, `AAD`.
- Logic, shifts and rotates: `AND`, `OR`, `XOR`, `NOT`, `TEST`, `SHL`, `SAL`, `SHR`, `SAR`, `ROL`, `ROR`, `RCL`, `RCR`, with a count of 1, `CL` or a number (a number other than 1 is the 80186 form). Like the 80286, the simulator uses the low 5 bits of the count.
- String operations: `MOVSB`, `MOVSW`, `STOSB`, `STOSW`, `LODSB`, `LODSW`, `CMPSB`, `CMPSW`, `SCASB` and `SCASW`, with the repeat prefixes. The forms with operands, such as `MOVS BYTE PTR [DI],[SI]`, are not accepted.
- Near control flow: `JMP` and `CALL` to a label, the conditional jumps, `JCXZ`, `LOOP`, `LOOPE`, `LOOPZ`, `LOOPNE`, `LOOPNZ`, `RET`, `RET n`, `INT`, `IRET`. `INT n` for any n other than 28H jumps through the interrupt vector table when the vector is set, and otherwise does nothing.
- Flag control: `CLC`, `STC`, `CMC`, `CLD`, `STD`, `CLI`, `STI`.
- Prefixes: the segment overrides `CS:`, `DS:`, `ES:` and `SS:`.
- Also `NOP` and `HLT`.

Not implemented:

- Far `CALL`, far `JMP` and far `RET`.
- Indirect `JMP` and `CALL` through a register or memory, `JMP SHORT`, and `XCHG` with a memory operand. The CPU model executes indirect `JMP` and `CALL`, but the assembler rejects them.
- `LDS`, `LES`, `INTO`, `LOCK`, `WAIT`, `ESC`, and the aliases `XLATB`, `JPE` and `JPO` (`XLAT`, `JP` and `JNP` work).
- The 80186 and 80286 additions other than `PUSHA`, `POPA`, the shifts by a number and `IMUL` with a constant, such as `ENTER`, `LEAVE`, `BOUND` and `PUSH` with an immediate. `IMUL BX,CX` without a constant, which is an 80386 instruction.
- Protected mode.
- The FPU.

### PAT monitor calls (INT 28H)

`INT 28H` (also written `INT USER`, since `USER` is 40, which is 28H) is handled by the simulator itself, with the function number in AH. `Cmd+click` or `Ctrl+click` on `INCLUDE PATCALLS.INC` shows every name in PATCALLS.INC (built-in).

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

The Intel 8256 MUART is modelled at ports 0x80 to 0x9E. The interrupt controller sits below it at 0x40 and 0x42.

| Port | Symbol | Access | Function |
|---|---|---|---|
| 0x40 | `PIC0` | W | Interrupt controller command. Writing 0x20 clears every pending request. |
| 0x42 | `PIC1` | W | Interrupt controller mask. Stored, but the model does not apply it. |
| 0x80 | `UCRREG1` | W | Control register 1. Also holds the timer clock select, which is stored but has no effect in the model. |
| 0x82 | `UCRREG2` | W | Control register 2. |
| 0x84 | `UCRREG3` | W | Control register 3. |
| 0x86 | `UMODEREG` | R/W | Port 2 mode. 0x00 is ADC input, 0x03 is DAC output. |
| 0x88 | `UPORT1CTL` | R/W | Port 1 direction, one bit per line. A 1 makes that line an output. |
| 0x8A | `UIRQEN` | W | IRQ enable. Bit 0 enables timer 1. |
| 0x8C | `UIRQADR` | R | IRQ acknowledge. A read clears every pending request and returns 0x00. |
| 0x90 | `UPORT1` | R/W | Port 1 data. Bit map below. |
| 0x92 | `UPORT2` | R/W | Port 2 data. DAC value on write, ADC result on read. |
| 0x94 | `UTIMER1` | W | Timer 1 count. It counts down once while `UIRQEN` bit 0 is set, and stays at zero until the next write. |
| 0x9E | `USTATUS` | R | Status register. Not modelled: a read returns whatever was last written there. |

`PATCALLS.INC` also defines `URCVBUF` at 0x8E and `UTIMER2` through `UTIMER5` at 0x96, 0x98, 0x9A and 0x9C. The assembler accepts those names and a write to them lands in the port array, but nothing in the model reacts to them.

The Ports tab of Settings shows ten of these registers, from `UCRREG1` to `USTATUS`. Read Current loads their values from the simulator and Write stores yours back. It edits only the simulator, and while a board is connected it says so instead.

![The MUART Port Settings dialog in workbench86. The simulator's ten MUART registers, from UCRREG1 at 80H to USTATUS at 9EH, are listed by name next to their port addresses, each with an editable byte value. After the setup lines of hw-led-all-on.asm, UCRREG1 to UCRREG3, UMODEREG, UPORT1CTL and UPORT2 read FF and the others read 00. Read Current and Write buttons are at the bottom. The Ports tab of Settings edits only the simulator and says so while a board is connected.](docs/screenshots/hardware.png)

### Port 1 bit assignments

| Bit | Name | Driven by | Function |
|---|---|---|---|
| 0 | `EN` | program | DAC enable, active low. The model does not consult this bit. The DAC path is gated by the mode register at 0x86 instead. |
| 1 | `WR` | program | ADC start. A 1 to 0 transition begins a conversion. |
| 2 | `BSY` | model | ADC busy. Reads low for three reads of port 1 after a conversion starts, then high. |
| 3 | `RD` | program | ADC read enable, active low. Port 2 returns the converted value while this bit is low. |
| 4 | `DSC` | model | Optical disc encoder pulse. While the DAC value is above 10 it toggles as port 1 is read, faster for a larger DAC value, so a program can count motor revolutions. It follows reads, not time. |
| 5 | `PZO` | program | Piezo sounder. Setting the bit starts a fixed 1 kHz tone and clearing it stops the tone. |
| 6 | `UTX` | program | Ultrasonic transmitter trigger. |
| 7 | `URX` | model | Ultrasonic receiver. Reads low only when the transmitter is on and an object is in range, otherwise high. No object is ever in range in the model. |

The direction register at 0x88 decides which side wins on a read. Bits marked as outputs read back from the output latch. The rest read the value the model supplies.

### Interrupts

| Source | INT | Vector address |
|---|---|---|
| External IR0 | 20H | 0000:0080H |
| External IR1 | 21H | 0000:0084H |
| Timer 1 at zero, IR2 | 25H | 0000:0094H |
| PAT monitor call | 28H | 0000:00A0H |

A request whose vector is still empty (0000:0000) is left pending rather than taken. The board does not do this: its CPU takes the request and jumps to whatever the vector holds. Here a handler installed later still gets serviced, and a lower numbered request that does have a handler is not starved by the one that does not. A `HLT` that would wait for such a request stops the run (see [Model and simplifications](#model-and-simplifications)).

In the simulator only timer 1 raises a request. IR0 and IR1 are listed for their vectors but are never raised, and INT 28H is serviced by the simulator without reading its vector. `examples/assignments/pa26-irq2-counter.asm` installs an INT 22H vector (0000:0088) for an external IR2, which the simulator does not raise either.

### Modelled peripherals

The LEDs are the bit patterns driven on port 1 and port 2, and the LEDs card draws them. The DC motor takes the DAC value written to port 2 while the mode register holds 0x03, and its encoder produces pulses on the `DSC` line. The ADC returns the potentiometer reading on port 2 in mode 0x00. The inputs have had no controls since build 15, so they stay at fixed values: the potentiometer reads 80H, nothing is ever in front of the ultrasonic pair, and the optical link, which would attenuate the ADC reading when blocked, is never blocked.

The piezo drives a WebAudio oscillator, so it makes real sound once you have clicked somewhere on the page. Setting `PZO` plays a fixed 1 kHz tone. On the board the pitch comes from toggling `PZO` at audio rate, which the simulator does not reproduce, so the two songs in `examples/scripts/` and the organ assignment (pa24) do not sound right here. `INT 28H` with `AH=TONE` plays BX Hz and pauses the program for CX ms during Run, and the tone keeps sounding until `NOTOFF`, `TONE` with BX=0, Reset, a new Assemble, an Import, Back or Fwd. `TONE` and `NOTOFF` exist only in the simulator: the PAT monitor does not support them, so on the board the piezo is toggled through `UPORT1`.

Timer 1 counts down once per 50 executed instructions, not per unit of time, and raises IR2 at zero. Keys typed on the page feed a queue that `INT 28H` with `AH=GETIN` drains, and so do the keys of the Keypad card. One rule holds for every key typed on the page, in the clock list too: a printable ASCII character (20H to 7EH) goes in as its code, and Enter as 0DH. Nothing else goes in: no control character, no DEL (7FH), no letter outside ASCII (`ı`, `ş`, `é`, `€`: the program would read another byte; `ı` gave 31H, the digit 1), nothing typed with Ctrl or Cmd held (Ctrl+Enter is Assemble; AltGr, which Windows reports as Ctrl with Alt, types its character, such as `@` on a Turkish keyboard), no Alt+Enter (Option+Enter on a Mac), and nothing while the focus is in the editor, a text box or the speed list, or a menu or a dialog is open: the key is theirs. `?` opens the list of keyboard shortcuts while no program runs; while one runs, it goes in as 3FH. Enter or Space on a focused button, link or row of the file tree only presses it, and Space on the clock list only opens it (its letters and Enter go in). A mouse click on Run leaves the focus on the page, so the keys typed next go to the program. `GETIN` returns FFH when the queue is empty. Which codes the board's own keypad gives has not been recorded.

Peripheral state is read through the LEDs card, the I/O Log and its timeline, the PAT Display card, and the Ports tab of Settings. The motor, the encoder and the sensors are not drawn, and the inputs have no controls. On the board the monitor resets the MUART ports on `EXIT`, so the LEDs go off when a program exits; the simulator keeps the ports as they were, so the LEDs card keeps showing the last pattern.

## Hardware bridge

The bridge sends the assembled bytes to the board over WebSerial and starts them there. The serial parameters are 9600 baud, 8 data bits, no parity, 2 stop bits.

Click Device in the header and pick the adapter's port in the browser's own port picker. The button turns into Disconnect, the dot at the left of the status bar turns green, the status bar says `Board connected (9600 8N2)`, and the terminal opens under the editor and asks for PAT RESET. Opening the port drops DTR and RTS for 100 ms and then raises them, which does not reset the board. Press PAT RESET on the board and wait for `PAT:` in the terminal.

While a board is connected the debug panel is locked and a banner says so. The program runs on the board's own CPU, and no register or memory state comes back over the wire, so the panel cannot show it. Step, Back, Fwd, Run, Reset and the speed menu are disabled, a running simulation and its piezo stop, and the Ports tab of Settings shows a note in place of the MUART registers: it edits only the simulator. The status bar pill shows BOARD, then UPLOADING during an upload and BOARD RUNNING after `G` until the board is back at `PAT:`. The editor, Assemble and the Explorer keep working. Disconnect, or press Simulate anyway, to use the simulator again. Simulate anyway keeps the connection, is refused while a board job is running, and the next Upload locks the panel again. Debug in the simulator, then upload.

![workbench86 connected to a board. The header shows the BOARD status, a green dot and a Disconnect button. A banner above the dimmed debug panel says the program runs on the board and offers Simulate anyway, and the step and run buttons are greyed out. The terminal under the editor shows the board's PAT: prompt after PAT RESET.](docs/screenshots/board-mode.png)

Upload and Run assembles the code in the editor first, then sends it, so the board gets the code on screen and not memory that a Step or Run has changed since. It sends nothing from a tab that is not `.asm`, when the code does not assemble, or when there is nothing to send. Press PAT RESET on the board before every upload: after a program that ends in a loop, the board is still running it, even if an old `PAT:` is on screen.

The page first sends CR LF and waits for `PAT:`. If the prompt does not come, nothing else is sent. Then it deposits the bytes one at a time through the monitor's `C` command, waiting for the monitor's prompt after each byte, and leaves memory edit mode with `ESC` followed by `CR`. A program with more than one `ORG` is deposited as separate contiguous segments, so the zero fill between two far apart origins is never transmitted; each later segment waits 200 ms first. Every `C` and `G` that Upload and Run sends, and the terminal's G and T buttons, name segment 0080, for example `C 0080:0500`. Finally `G 0080:` and the ORG of the first instruction start the program, and the page waits 8 seconds for `PAT:`. There are three outcomes:

- `=== SUCCESS ===`: the program returned to the monitor, normally through EXIT, and the board is back at `PAT:`.
- `--- Program is running on the board. Press PAT RESET before the next upload.`: no prompt within 8 seconds, which is expected for a program that ends in a loop. The pill shows BOARD RUNNING until a later `PAT:` arrives, and the terminal then prints `[OK] Board is back at PAT:`.
- `=== FAILED: the board reported ERROR ... ===`: the monitor printed an `ERROR` line after `G`, such as `ERROR 30` and a register dump.

The upload stops without `G` if the board leaves change-memory mode part way through, for example because PAT RESET was pressed. Bytes that got no reply are marked `[!]` in the byte stream and counted at the end.

![workbench86 after Upload and Run of pa02-add-bytes.asm. The terminal under the editor shows the end of the upload: the PAT: prompt, the G 0080:0100 command sent to the board and its echo, then === SUCCESS ===. The status bar says the program finished and the board is back at the PAT prompt.](docs/screenshots/upload.png)

The board side of these two screenshots comes from a model of the PAT monitor, so a real board's echo may look slightly different.

Only one job uses the line at a time. While an upload runs, the Upload button shows `Uploading n/N` and then `Waiting for PAT:` and is disabled, and a second Upload, G, T, Send and Simulate anyway are refused. Disconnect stays available and stops the job at once. Leaving the page while a job runs asks first.

Every failure the page can detect has a short code, in the terminal as `[Error U01] ...` and in the status bar as `Error U01: ...`. C01 to C07 are connection errors, U01 to U06 and U09 upload errors, A01 to A03 uploads refused before anything was sent, and B01 an `ERROR` line from the board. W01 warns about a serial line error (Break, Framing, Parity or Overrun), after which the page keeps reading, and W02 about bytes that got no reply. A lost link disconnects with C04. C07 means Windows could not open a Prolific PL2303 adapter, which is usually its driver refusing the chip. W03 comes before it: on Windows, when the port picked in Device is a Prolific adapter, the page says once that copies of this chip do not open with Prolific's current driver, then opens the port anyway, because a genuine chip, or one with the old driver, works. Each code and what to do about it is in the [hardware guide](docs/hardware-guide.md#error-codes), and in Turkish in the [lab handout](docs/lab-hizli-kullanim.md#hata-kodları).

### Serial terminal

The terminal under the editor opens when the board connects and closes on Disconnect. Every coded message above opens it too, except U05, which follows your own Disconnect, and A02, which opens Problems instead, the list of the errors that stopped the upload. The terminal button at the left of the status bar, beside the board dot, shows or hides it at any time; the log is kept while it is hidden. It shares the panel with Problems. Connecting, every coded message but A02 and Upload and Run bring the terminal to the front. With Problems in front, the terminal button brings the terminal forward rather than hiding the panel, and Disconnect leaves Problems open. Behind Problems the terminal still receives everything, and its tab gets a dot when new text comes. It shows the commands the page sends as lines starting with `TX:`, and what you type as lines starting with `>`, in one stream with what the board sends back. Non-printable bytes are shown in brackets, so a form feed appears as `[FF]` and an ESC as `[1B]`. The input box sends what you type followed by CR LF, on `Enter` or Send. G and T send `G 0080:` and `T 0080:` with the entry ORG of the last upload (before any upload, the ORG of the last assembled program), then wait up to 8 and 5 seconds for `PAT:`. Copy puts the log on the clipboard with one line in front of it: the build version, the browser, the last code and the last upload. The terminal keeps roughly the last 6000 to 8000 characters.

### Intel HEX path and probes

Lab boards carry two incompatible ROM monitor revisions, so a second upload path exists for monitor revisions that accept `L`. It sends `L`, `/t1`, Intel HEX records of up to 32 bytes and `G 0100`. Upload and Run never uses it: it has no button, is called from the browser's developer console, assumes `ORG 0100H`, and there is no record of it being checked on a board ([hardware guide, section 5](docs/hardware-guide.md#5-the-two-upload-paths-and-how-to-choose)). The LED and display probes (`testLedAll()`, `probeDisplay()` to `probeDisplay4()` and others) are console only too ([section 7](docs/hardware-guide.md#7-verifying-the-link-with-the-probes)). There is no live per-port bridge: a program's `IN` and `OUT` reach the board only as part of an uploaded program.

### Board notes

These come from the April 2026 lab sessions with a real board and are kept in the hardware guide, sections 6, 7 and 9:

- On the board, CS and DS were 0080 but SS was 0F80 and SP 0800. The simulator sets SS to 0080 and SP to FFF0, so stack behaviour can differ. A program that relies on the stack should set SS and SP itself.
- The monitor resets the MUART ports on EXIT, so LEDs go off when a program exits. A program that must keep LEDs lit ends in a loop and is stopped with PAT RESET.
- While the board is connected to the PC, `INT 28H` `WRCHAR` text goes to the serial terminal, not to the 7 segment display.
- `INT 28H` may clobber registers, especially DX. Save what you need before the call.
- The address of the keypad and display controller is still unknown; none of the four display probes has been confirmed.

The full procedure is in [docs/hardware-guide.md](docs/hardware-guide.md): the adapter you need, the secure context requirement, the connect sequence, what each monitor command does, the terminal controls, board mode, load addresses, the link probes, the error codes and a troubleshooting table. Go there when the board does not respond. A one page Turkish handout for the lab is in [docs/lab-hizli-kullanim.md](docs/lab-hizli-kullanim.md).

Chromium family browsers only. Firefox and Safari can run everything else but cannot upload.

## Transpiler

The transpiler turns small C, C++, Python, Java and Go snippets into assembly, so a student can see the same loop in both forms. The samples are in Explorer, under `languages`. On a `.c`, `.cpp`, `.py`, `.java` or `.go` tab the Assemble button reads Translate to ASM, and `Ctrl+Enter` does the same. The result goes to `generated/<name>.asm`, which is opened in its own tab and assembled. A second translation replaces it. When a file of yours, a file of the folder or a sample already has that name, the result is `<name>-2.asm`, so translating `blink.c` never overwrites your own `blink.asm`.

![workbench86 after Translate to ASM on languages/go/chase.go. The Explorer shows the languages folder with its c, python, go, java, cpp and asm samples, and a generated folder that now holds chase.asm. The editor has the chase.go and chase.asm tabs open. chase.asm shows the translated program: the MUART setup, a loop that writes BL to UPORT2, a LOOP delay and ROL BL,1. The status bar says 'Translated → chase.asm & assembled'.](docs/screenshots/transpiler.png)

It reads what is inside `main` only: from its `{` to the `}` that closes it, or in Python the lines indented more than `def main():`. A prototype, a call of `main`, and a comment or a string that has it, also a string over lines, are not `main`, and the functions before and after it are not read. Comments, a docstring and the lines `#if 0` leaves out are not code; `//` is a comment in C, C++, Java and Go, and a floor division in Python. It translates a line only when the assembly does what the line does:

- Variable declarations with a value, such as `unsigned char val = 0x01`, `val := 0x01` or `i = 0`, and plain assignments. The value is a number, a character such as `'A'`, or another variable, also inside a cast. Each variable is one byte, so a number must fit in one: from -128 to 255, `0x00` to `0xFF`, or a character up to U+00FF. One that does not fit, such as `300` or `0x1234`, is left out, as is an octal number such as `010`, which C, Java and Go read as 8.
- Endless loops: `while (1)`, `while (true)`, Python's `while True:`, Go's `for {`, and `for (type i = x; ; i++)` with an empty condition.
- `port_init(PORT1, OUTPUT)` and `port_init(PORT2, OUTPUT)`, which write FFH to `UCRREG1` to `UCRREG3`, `UMODEREG` and `UPORT1CTL`.
- `outport(PORT1, v)` and `outport(PORT2, v)`, which go to `UPORT1` and `UPORT2`.
- `delay_ms(n)`, n times 130 turns of a `LOOP`, with an outer count in SI beyond FFFFH turns; it is not calibrated to real time.
- `x++`, `x--`, `x = x + 1`, `x = x - 1`, `x = x << n` with n up to 31 (the 80286 takes a shift count modulo 32), and the rotate idiom `(x << 1) | (x >> 7)`, which becomes `ROL`, the rotate of one byte.

Anything else becomes a `;` comment line: arithmetic such as `a = a * 3`, a call, another port, `*p = 5`, a line under `#ifdef` or `#if` with a condition (which part is built is not known here), and every line of an `if`, an `else`, a `switch` or a loop with a condition, its body included.

The status bar says how many lines are such comments, and which: `Translated → x.asm & assembled. 2 lines were not translated (lines 4 and 5): they are ; comments in x.asm.` In a narrow window it says less, the count always, and its tooltip has all of it. Variables live in BL, DL, BH, DH, CL and CH, in that order; a seventh one is left out, with the lines that use it, and a delay keeps a variable in CL or CH with `PUSH CX` and `POP CX`. A file with no `main` gives an empty program, and the status bar says `Nothing was translated into x.asm: only what is inside main is translated, and this file has no main.` The listing has `ORG 0100H` and `INCLUDE PATCALLS.INC` at the top and ends with `MOV AH,04H` and `INT 28H`. `x = x << n` with n above 1 becomes `SHL` by n, the 80186 form, which the board's 80286 runs.

It is not a compiler: what it cannot translate exactly it leaves out, and says so. There are no conditions, no user defined functions, and no nested control flow. It exists to make the mapping from a loop in a high level language to a loop in assembly visible, and it stops there.

## Example corpus

53 assembly programs ship with the tool, in four folders.

`examples/assignments/` holds 28 lab assignments, numbered PA01 to PA29 with PA18 absent. They follow the lab schedule: byte arithmetic and register copies, memory fills and string copies, comparisons and bit inspection, LED output, the motor disc counter, ultrasonic proximity, the potentiometer driving the motor, stack operations, the hex display, the piezo, the keypad organ, and finally interrupt vectors, the IR2 counter, the timer and motor speed on the display.

`examples/demos/` holds 10 algorithm programs: bubble sort, Fibonacci, factorial, string reversal through the stack, block copy with `REP MOVSB`, memory fill with `REP STOSB`, a `CALL` and `RET` demonstration, hex to ASCII on the display, a countdown, and the sum of an array, a first program for the Memory card's Program view.

`examples/hardware/` holds 9 device level sketches, mostly LED patterns (blink, chase, knight rider, dice, all on, all off), plus a binary counter, a serial hello through `INT 28H`, and a piezo beep.

`examples/scripts/` holds 6 programs. Four were written while bringing the hardware bridge up: a display test through `INT 28H`, a display probe that writes 7 segment codes into `KYDBUF` (0000:047D), a piezo test and a port bit scanner that finds the piezo bit. The other two play melodies by Beethoven on the piezo through `UPORT1`, Ode to Joy and the opening of Für Elise; both works are in the public domain, and the notes were written down for workbench86.

The eight samples under `languages` are built into the page and are not part of the 53.

## Grading assignments

`grader/` grades students' `.asm` files on the teacher's computer; the page has no check button. A test names the inputs (registers, memory, a port) and the outputs to compare: registers, memory from an address or a label, the text on the PAT display, the values written with `OUT`. Nothing else is compared, so SP, IP and the registers a student chose do not matter. Each test runs on fixed cases and on random inputs from a seeded generator, and the teacher's solution, run on the same inputs, gives the expected outputs. Every input runs twice, once with the registers at 0 and once with random values in them, as the board may leave them (DF, IF and TF stay as the loader sets them), and a test can require the bytes after an output to stay as they were.

Programs that use the board get a timeline of events, in ms of the board's time: a key, an object near or far, the potentiometer, an interrupt request. They are compared on what they drive: the levels on Port 1 and Port 2, the motor's DAC, the `OUT` writes, each change with its time. The order and the values come first; then each duration may be off by the test's tolerance (10% by default), counted from the change before it or, for an answer to an event, from the last event before the solution's change. The solution must pass with all its times that much shorter and longer, so the test is not tighter than the solution's own timing. A program that is right on the board but differs from the solution in more than speed can still fail: a tone that ends on the other level is one edge more, so each assignment says which level a line has. The grader models the board's 8259 (end of interrupt, mask, priority, the instruction after `STI`) and a `HLT` that waits for an interrupt, which the page does not.

```bash
node grader/grade.js grader/examples/pa10-compare-with-7f/assignment.test.json submissions/
```

This writes a CSV with a row per student and a short feedback file for each: the result (passed, wrong result, did not end, stopped on an error, does not assemble, nothing to grade, several .asm files), the first failing input with the expected and the actual values, and the smallest failing input found. `grader/examples` has eight assignments, each with the task, a skeleton and a test: PA04, PA09, PA10, PA11 and PA12 on memory and registers, and PA19 (the pot sets the motor's speed), PA24 (an organ on the keypad) and PA28 (the timer drives the piezo) on the board. Lab sheet 6 (motor speed) and the speed of sheet 9 cannot be graded: the simulator's timer counts instructions, and the motor disc's pulses come with each read of Port 1, not with time. The test format, and what each lab sheet allows, are in [grader/README.md](grader/README.md).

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
| `Alt+1` / `Alt+2` / `Alt+3` | Focus the Explorer (showing it if hidden), the editor, the debug panel (showing it if hidden) |
| Up and down arrows | Move through the Explorer or the rows of Problems, or scroll the focused debug panel |
| Left and right arrows in the Explorer | Close or open a folder, or move to the parent folder or the first item |
| Left and right arrows on the Terminal and Problems tabs | Switch between the two tabs |
| `Enter` | Open the selected file in the Explorer. On a row of Problems, go to its line. In the Memory box it does View, in the Watch box Add, in the terminal input Send. On a card's header in the debug panel, `Enter` or `Space` opens or closes the card |
| `F2` / `Del` | Rename or delete the selected file in My files |
| Click a line number | Toggle a breakpoint (each file has its own) |
| `F9` in the editor | Toggle a breakpoint on the caret's line, and say the file's breakpoints in the status bar |

On a Mac, `Cmd` works in place of `Ctrl` for Enter, S, Z, Y and F (find), and `Alt` is `Option`. The command palette needs `Ctrl`. Go to definition is `Cmd+click` on a Mac, where `Ctrl+click` is the right button. On the How to use page, the arrow keys, Space, Page Up, Page Down, Home and End move between cards, `F` starts or ends Present, and `Esc` ends it.

## Directory layout

```
workbench86/
├── index.html                    entry point, loads every script
├── README.md, README.tr.md       this file, in English and in Turkish
├── CHANGELOG.md                  one entry per build
├── CONTRIBUTING.md               conventions and the pull request flow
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
│   │   ├── parser.js             lines, expressions, directives, passes
│   │   └── encoder.js            instruction encoding
│   ├── io/
│   │   ├── state.js              port map, peripheral state, timer, audio
│   │   └── ports.js              IN and OUT handlers
│   └── transpiler/
│       ├── compiler.js           high level language to assembly
│       └── bridge.js             UI glue
├── app/
│   ├── main/                     editor.js, sim.js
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
│   │                             bottom.js (the Terminal and Problems tabs)
│   ├── highlighter/              render.js, constants.js
│   ├── guide/                    data.js, ui.js
│   ├── serial/                   core.js, upload.js
│   ├── ui/                       command-palette.js, search-replace.js,
│   │                             resize-handles.js, keyboard-nav.js,
│   │                             dialog-keys.js (the dialogs and the keyboard)
│   └── examples.js               loads the example manifest
├── styles/                       7 stylesheets, no preprocessor
├── fonts/                        Atkinson Hyperlegible Next and JetBrains Mono for both pages, SIL OFL 1.1, see FONTS.md
├── howto/                        How to use page, Turkish and English, 57 cards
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
│   ├── grader.test.js            the grader on the example assignments
│   ├── grader-cli.test.js        grader/grade.js on a folder of submissions
│   ├── grader/                   hand-made mistakes and other correct programs
│   ├── engine.test.js            differential checks and pinned regressions
│   ├── examples.test.js          assembles and runs the example corpus
│   ├── paths.test.js             the paths of My files' folders
│   ├── problems.test.js          the rows of the Problems tab
│   ├── editor.test.js            word lists, tooltips, the ISA guide, columns
│   ├── import.test.js            Export, Import, and Open of a .hex or .bin
│   └── README.md
└── docs/
    ├── KNOWN_ISSUES.md           what is still open or not yet seen on a board
    ├── hardware-guide.md         board connection and troubleshooting, English
    ├── lab-hizli-kullanim.md     lab quick start, Turkish
    ├── figures/                  three SVG diagrams from build 15, not used in the docs
    └── screenshots/              the images in this README
```

## Browser support

| Browser | Simulator | WebSerial upload |
|---|---|---|
| Chrome 89 and later | Yes | Yes |
| Edge 89 and later | Yes | Yes |
| Other Chromium browsers such as Opera and Brave | Yes | Yes, if the build keeps the Web Serial API |
| Firefox | Yes | No, the API is not implemented |
| Safari | Yes | No, the API is not implemented |

WebSerial also needs a secure context, so upload works over `https://` or `http://localhost` but not from `file://`. Without WebSerial, the Device and Upload and Run buttons are disabled, with the tooltip `WebSerial: Chrome/Edge only`.

Files are kept in the browser, and the zip backup works, in all of these. My files in a folder needs the File System Access API, which only Chrome and Edge have.

The layout is three columns and is made for a desktop window wider than 1024 px. The header keeps Upload and Run, Device and Settings; How to use, the ISA Guide, the theme and a link to the source code are in its ⋮ menu, and Ports and Export / Import are tabs of Settings. The button left of the title hides the files, the editor takes their room, and `Alt+1` or the button brings them back; the choice is remembered. The button at the right end of the header hides the debug panel the same way. `Alt+3` or the button brings it back, and so do Run, Step, Back and Fwd from the command palette. Below 1024 px the three columns stay side by side, each narrower, down to 641 px. At 640 px or less the page is one column that scrolls: the files, the editor, then the debug panel. The editor's part is 60 % of the window high and grows when the Assemble banner and the panel under it need room, so at least six lines of code and a horizontal scrollbar show. In a window 600 px high or less, such as a laptop at 150 to 200 % zoom, the banner is at most one and a half lines high, and in three columns the panel under the editor is lower, so the editor keeps four lines with the banner and Problems open, and the status bar stays in the window: on a 1366×768 laptop at 200 %, in a browser window (683×309 to 683×324) as well as full screen (683×384). At 380 px or less, Problems then shows one or two lines of its list, and scrolls. At 640 px wide or less (a 1280×800 laptop at 200 % is 640×400), an Assemble with errors scrolls the column so that the banner, the editor and the status bar show; with the panel under the editor open, the banner, the editor and the top of the panel, and the status bar is under the panel.

## Testing

The engine is exercised by a headless harness. `tests/run.sh` concatenates `tests/stubs.js` with the files under `core/cpu`, `core/io` and `core/assembler` and runs them outside the browser, so the assembler and the CPU can be driven without a page, a DOM or a device. It uses `node`, or JavaScriptCore through `osascript` when node is missing. Only `editor.test.js` loads the transpiler. GitHub runs the same script with `node` on every push and pull request (`.github/workflows/test.yml`).

```bash
./tests/run.sh           # every suite
./tests/run.sh engine    # one suite
```

Fifteen suites. One is a differential check of the assembler against NASM, an independent assembler: 294 source lines must give the bytes NASM gives for the same instruction (or an equivalent encoding, or, where marked, the bytes workbench86 always gave), or an error, and a few whole programs check label placement and forward references. One is a differential check of results and flags against hand computed 8086 values, plus a pinned case for every defect that differential testing has found so far. The third walks the example corpus and requires all 53 programs to assemble and run, up to 100,000 steps each, without reaching an unknown opcode or an unimplemented path. The fourth checks the 80286 clock count behind Cycle and Time: the length it decodes for every instruction of the example programs must match the assembler's, and small programs must give the clock counts added up by hand from the datasheet. The fifth checks the warnings: each kind at the step that causes it, none for a correct program, and none for any example program. The sixth checks the Markdown reader: a script or HTML in a `.md` file stays text, a `javascript:` address is not a link, tables, lists and code blocks come out right, and odd input (thousands of nested quotes, a very long heading) does not hang it. The seventh checks the grader on its eight example assignments: each solution passes its own test, 42 mistakes made by hand are caught (17 of them on the board's devices: a wrong port or bit, no end of interrupt, a handler in the wrong vector, keys mapped the wrong way round, a note off pitch), 10 programs that are right another way pass, 4 mistakes the tests cannot catch are listed with the reason, and the timeline's interrupts, objects and ports work as on the board. The eighth runs the grader's command line on a folder of submissions. The ninth checks `assembleSource`, the assembler without the side effects of the Assemble button: on the example programs, two programs with DW lines and 36 broken copies of each it changes no global of the engine, Assemble shows and loads what it returned (a failed Assemble keeps the program loaded before it), and 21 error messages stay as they were. The tenth checks PATCALLS.INC (built-in) and go to definition: the text names each of the 51 names once and assembles to the values of the table, the rules of a click hold on small sources, and on the example programs and copies with a label defined twice, each of 1,215 jumps goes to the line the assembler jumps to. The eleventh checks the paths of My files' folders (`app/files/paths.js`): what the New and Rename boxes accept and refuse, the names of older builds, the `-2` of a taken name, case (`ı` and `İ` too) and accents, a folder named `__proto__`, the new name of a zip's `aux.asm` (and of a name with a run of 200,000 dots, in well under a second) and a folder move that would give two files one name. The twelfth checks the Problems tab: `app/editor/problems.js`, with `app/editor/analysis.js` and `app/panels/bottom.js` loaded on a page made of plain objects. On the example programs and four broken copies of each, 265 sources, its rows must be the lines of the Assemble banner and its count the one the button shows: after a check, while a line is being typed and after a line added above. With Check while typing off, and in an `.inc` tab, Assemble must fill it, and its rows must follow the lines added above. It also checks that an error on a line changed since leaves, that one step changing two places keeps the errors between them, the red numbers (an `.inc` tab and an Assemble refused in a `.md` tab too), the message hidden on a change with no typing and `liveSame` on 400 random edits; and that the banner goes at the first edit or when another file comes to the front, but not another message that took it since, that the status bar and a screen reader get how many errors and the first, in one polite live region, once, and lose them with the banner (its × too), that where the check does not run the pointer and `F8` read the last Assemble's errors and an Undo back to its text brings them all back, that the line being typed stays unmarked when another tab adds a line above it, that the Tab stop comes back to its error, in its own file only, that a click on a row follows a change made meanwhile, that a rename, an example's copy or a delete takes the rows with the file, that Assemble, Upload and Reset with no file open leave the program loaded and their message goes when a file comes to the front, as a refused Assemble's does, and what `F8` says where nothing is marked. The thirteenth checks the editor's word lists and the ISA guide against the engine: every mnemonic of the highlighter's list that the assembler takes has a tooltip, `ADC`, `SBB`, `PUSHA`, `POPA`, `LAHF`, `SAHF`, `LOOPZ` and `LOOPNZ` among them, and each can be reached in the completion; each instruction the guide writes assembles, and what it says of the segment registers, each `INT 28H` call, the timer, the motor, the ADC, the inputs, the interrupt controller, `IN`, `OUT`, `HLT` and `TF` is what the engine does; the helpers that turn the pointer's column into a character and back agree with the way the editor draws a tab; every word the highlighter colours is one the assembler takes, and the six it refuses (`MOVS` and the like, `SEG`) are plain where they would be an instruction; the guide's shortcut table is this README's; breakpoints, run on a page of plain objects with two tabs, go where `linesFollow` puts them when the text changes, on hand-made edits and 300 random ones, and stay right through renames, copies, a folder let go in either of two tabs, a delete, a reload and full storage, and a Run stops at the instruction of each line they are drawn on, also after lines were moved, in 300 random rounds of edits, and after Undo and Redo, in one tab and in two, in 200 rounds each; Translate to ASM reads `main` alone, translates a line only when the assembly does what it does, and counts the lines it leaves out, values that do not fit in a byte among them, but not comments; and the Watch list comes back after a reload. The fourteenth checks Export and Import (`app/main/editor.js`) on a page made of plain objects: the readers of Export's form and of Intel HEX line by line (checksums, lengths, the end record, extended and start addresses, a record that wraps and one that does not, the start line, the lines refused), where an Import starts and what it counts, the note it leaves above the editor and what a screen reader hears, and Export's text; Export and then Import of it, on all 53 example programs, must give the same memory, start and text; the assembler must refuse a line or an `ORG` past FFFF; a `.hex` or `.bin` from Browse and from Open must go to memory, Open's other files to My files as before, and a file the browser cannot read must be named. The fifteenth checks, without a browser, the page code that takes text or names from a file or a program: the highlighters of the six file types and the line a check marks, the Memory card's ASCII column, U+0000 in the coloured layer, how a file name or a watch is looked up (`constructor` or `__proto__` finds nothing), the work of the Markdown reader on long lines, and a zip's limits and note. They run 306, 96, 55, 16, 17, 46, 311, 16, 44, 31, 82, 55, 217, 98 and 94 checks, none failing. The script exits with a non-zero status when a suite reports a failure. Details are in [tests/README.md](tests/README.md).

Of the code under `app/`, only the Markdown reader (`app/render/markdown.js`), Export, Import and Open (their sections of `app/main/editor.js`), the paths of My files' folders (`app/files/paths.js`), the text and rules behind go to definition (`app/editor/patcalls-inc.js`, `app/editor/symbols.js`, with the word lists of `app/highlighter/constants.js`), what the Problems tab lists and counts (`app/editor/problems.js`, `app/editor/analysis.js`, `app/panels/bottom.js`, with what a rename, a copy or a delete moves in `app/files/dirs.js` and `app/files/save.js`, and `sLog` with the banner's helpers in `app/render/core.js`), the tooltips and the ISA guide (`app/editor/tooltips.js`, `app/guide/data.js`), the lines breakpoints go to when the text changes (`linesFollow` in `app/editor/analysis.js`, `bpProgram` and `lineNow` in `app/main/editor.js`), and what the fifteenth suite reads (`app/highlighter/render.js`, `app/panels/display.js`, `app/examples.js`, `evalWatch` in `app/editor/features.js`, `getFileIcon` in `app/files/tree.js` and the zip reader in `app/files/zip.js`) are covered, so the rest of the editor, the panels and the serial bridge are still checked by hand. There is no automated browser test suite. The file storage, folder and zip code of v3, and the folders of My files, were checked with scripted headless Chrome sessions that are not part of the repository.

workbench86 has also been used on the physical board. A lab session by a student other than the author is how a bug in the program load path was found, one that only appeared with programs whose `ORG` was not the default address. In the April 2026 board sessions, uploads with `C 0080:0100` and `G 0080:0100` worked, and that build played two songs on the board's piezo. In the first lab week of October 2026 students connected their own laptops, and uploads kept failing after the `PAT:` prompt; a lab report said they worked until a serial port error appeared. v2 fixes what was found in the code and restores the `0080:` segment prefix of the April build. It was checked with the test suite, with an offline harness that runs this code against a modelled PAT monitor, and in Chrome against a fake serial port, not yet on a real board. What still needs a board is listed in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#not-yet-seen-on-a-board).

## Known limitations

- WebSerial is Chromium only. Firefox and Safari can run the simulator and everything around it, but cannot upload to a board.
- `INCLUDE` accepts only `PATCALLS.INC`. Any other `INCLUDE` line is an assembler error.
- Check while typing skips a file longer than 262,144 characters (256 KB of plain ASCII) and one whose check takes more than half a second; Assemble still checks them.
- Some rules of the assembler differ from MASM, so that older programs keep their bytes: a bare label is its address, so `MOV AX,COUNT` loads the address of a `COUNT DW` variable (write `[COUNT]`); a memory operand with nothing to give its size is a word; a leading `0` and hex digits without the `H` make a number hex; values wrap at 16 bits; `/` is JavaScript's division; and a label may be defined twice. The list is in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md#assembler). The 80186 and 80286 additions other than `PUSHA`, `POPA`, the shifts by a number and `IMUL` with a constant are not assembled.
- Far `CALL`, far `JMP` and far `RET` are not implemented, and neither are indirect `JMP` and `CALL`, protected mode or the FPU. The CPU model is a real mode subset.
- Reverse debugging covers up to 500 Step presses, and nothing executed by Run. Beyond that the oldest steps are gone and you have to reset and run again.
- The MUART timer counts executed instructions, not time. Below Max, timer and `WTNMS` programs take minutes. Cycle and Time count 80286 clocks, but the simulated timer does not use them.
- The potentiometer, ultrasonic and optical inputs have no controls and stay at fixed values. IR0 and IR1 are never raised, and the PIC mask and the timer clock select are ignored.
- The piezo plays a fixed 1 kHz tone, so a pitch made by toggling `PZO` is not reproduced. `TONE` and `NOTOFF` work only in the simulator.
- The simulator starts with SS=0080 and SP=FFF0. On the board SS was 0F80 and SP 0800.
- Export writes the plain dump, not Intel HEX, of the program's span in segment 0080: what a program writes outside it as it runs, such as its stack, is not in it.
- The Intel HEX upload path has no button and assumes `ORG 0100H`.
- The transpiler is deliberately restricted: no conditions (an `if`, an `else` or a loop with a condition is left out as comments, and counted), no user defined functions, no nested control flow, endless loops only, and six variables at most.
- Files are kept only in this browser on this computer. Another computer, cleared site data or a closed private window does not have them, Safari deletes them after seven days without a visit, and on a shared computer the next person in the same browser sees them. Download them, one at a time or as a zip.
- My files in a folder works only in Chrome and Edge, reads its folders 4 deep, and does not delete files there, nor rename, move or delete its folders.
- Folders of My files are not in the command palette: New folder is in the Explorer's right-click menu, and a path typed in the New or Rename box makes one too. An older build shows a file of a folder by its whole path, flat, and a change it makes to a file this build moved is kept under the old name, next to the moved file.
- Below about 1024 px the three columns are narrow, and on a phone the page is one long column to scroll.
- There is no automated browser test suite.
- Of the Applications Module only the two LED bars are drawn. The motor, the encoder and the sensors are read through the I/O Log, the Ports tab of Settings and the PAT Display card. After `EXIT` the LEDs card keeps the last pattern, while on the board the monitor resets the ports and the LEDs go off.
- While a board is connected, the debug panel is locked. The board sends no state back, and there is no live per-port bridge.
- The keypad and display controller address on the board is unknown, and so are the codes the board's keypad gives. The Keypad card gives ASCII codes, like the PC keyboard.

The full list is in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Contributing

Issues and pull requests are welcome; a pull request is merged after its author signs [CLA.md](CLA.md). The project is plain modern JavaScript (ES2020, including optional chaining and `??`), loaded as classic scripts, and plain CSS, with no build step, no bundler and no framework, and it stays that way.

A few conventions worth knowing before you start:

- Two space indent, single quoted strings, functions at module level scope. The add-ons in `app/ui/` wrap themselves in an IIFE.
- A new peripheral needs a port handler in `core/io/ports.js`, its backing state in `core/io/state.js`, and an entry in the port documentation in `app/guide/data.js`.
- A new instruction needs the mnemonic in `isInstruction()` in `core/assembler/parser.js`, encoding in `core/assembler/encoder.js`, a case in `core/cpu/exec.js`, the keyword in `app/highlighter/constants.js`, a tooltip in `app/editor/tooltips.js`, and a row in `app/guide/data.js`.
- Run `./tests/run.sh` before pushing. It assembles and runs the whole example corpus, which is the regression suite.

Longer notes are in [CONTRIBUTING.md](CONTRIBUTING.md). For anything larger than a one file patch, open an issue first. A security problem is reported privately, not in an issue: see [SECURITY.md](SECURITY.md).

## Acknowledgements

workbench86 was built for the Microprocessors laboratory (BBM436) in the Department of Computer Engineering at Hacettepe University. My thanks to Assoc. Prof. Dr. Harun Artuner, who teaches the course, for setting the problem and for his guidance while I worked on it. The design and the implementation are my own.

The port map, the INT 28H call set and the C command upload protocol were reconstructed by observing the board's own ROM monitor. The Intel 8086 user's manual and the Intel 8256 MUART datasheet were the reference for the instruction and peripheral semantics.

## License

Copyright (C) 2025-2026 Nezih Arhan Tözenbilek. workbench86 is free software under the GNU Affero General Public License, version 3 only (AGPL-3.0-only); see [LICENSE](LICENSE). Every public commit up to 17 November 2026 was released under the MIT License and remains available under it. For uses the AGPL does not allow, such as a closed-source product or service, a commercial license is available from the author: <https://github.com/natozenbilek>.

The fonts bundled in `fonts/`, Atkinson Hyperlegible Next and JetBrains Mono, are under the SIL Open Font License 1.1 and have no Reserved Font Name; see [fonts/FONTS.md](fonts/FONTS.md).

The DIGIAC 2000 is made by LJ Technical Systems (LJ Create). workbench86 is not made, endorsed or supported by them; their product names are used only to say which trainer it works with.
