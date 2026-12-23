# workbench86

Türkçe: [README.tr.md](README.tr.md)

workbench86 is a web page for the microprocessor lab. It has a code editor, an assembler and a simulator of the 80286 CPU board of the DIGIAC 2000 lab trainer. In the lab this board is called PAT. You write 8086 real-mode assembly and run it in the simulator one instruction at a time. You watch the registers, the memory and the board's ports change, and you can also step backwards. When the program works, you upload it to the real board through a serial cable.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png">
  <img src="docs/screenshots/overview.png" alt="The workbench86 window: files on the left, a program in the editor, the registers and the step just taken on the right.">
</picture>

Live site: <https://natozenbilek.github.io/workbench86/>. Step by step slides: <https://natozenbilek.github.io/workbench86/howto/>.

In the lab, programs are written for Merlin, the assembler that comes with the board. A Merlin program with `INCLUDE PATCALLS.INC` assembles here unchanged. The simulator runs the same bytes that the upload sends to the board. This README describes the version of 23 December 2026.

## Quick start

1. Open <https://natozenbilek.github.io/workbench86/> in Chrome or Edge. There is nothing to install. The simulator works in any browser. To upload to the board, use Chrome or Edge (see [Upload to the board](#upload-to-the-board)).
2. Click **New** at the top of the Explorer, the file list on the left. Type a name, for example `add`, and press Enter. The file `add.asm` opens with these lines:

   ```asm
   ; add
           ORG     0100H
           INCLUDE PATCALLS.INC
   ```

   `ORG 0100H` puts the first instruction at offset 0100H. `INCLUDE PATCALLS.INC` gives Merlin the names of the board's ports and INT 28H calls, such as `EXIT` below. workbench86 knows these names already; the line is there so that the same file also works with Merlin.
3. Type the rest of the program under these lines:

   ```asm
           MOV     AL,5        ; AL = 5
           MOV     BL,3        ; BL = 3
           ADD     AL,BL       ; AL = AL + BL = 8
           MOV     AH,EXIT     ; AH = 4: the EXIT call
           INT     28H         ; call the monitor: the program ends
   ```

   The last two lines end the program. There is no DOS on the board, so `INT 21H` does not work there. The board's services come through `INT 28H` from the monitor, a small program in the board's ROM. The number in AH selects the service. EXIT is number 4. The manual lists all the calls in [PAT monitor calls (INT 28H)](docs/manual.md#pat-monitor-calls-int-28h).
4. Press `Ctrl+Enter` (on a Mac, `Cmd+Enter` also works), or press **▶ Assemble** at the top of the Debug panel on the right. The program is assembled and loaded into the simulator. If a line has an error, its line number turns red. The message appears above the editor and in the status bar at the bottom of the page.
5. Press **Step** (one of the buttons beside Assemble) once. The simulator runs one instruction, `MOV AL,5`. The **Current instruction** card at the top of the Debug panel shows the instruction and what it changed: AL is now 05. Press **Step** four more times. After `ADD AL,BL`, AL is 08. After `INT 28H` the program stops. The label at the left of the status bar shows HALTED, and the status bar says `HALT. 5 instr.` In the **General purpose registers** card, AX now shows 0408: AH is 04 from `MOV AH,EXIT`, and AL is 08.
6. Press **← Back** to undo the last step. Press **Fwd →** to do it again. The registers, the memory, the ports and the state of the peripherals go back and forward together.
7. Press **Reset**. Reset assembles the program again and starts it from the first line. Now press **Run**: the program runs without stopping. **Pause** stops a Run. The speed is in the list at the right of these buttons. Its unit, Hz, here means instructions per second: the default, 20 Hz, runs about 20 instructions a second. **← Back** after a Run goes back to where the Run started.
8. To try a longer program, open the `demos` folder in the Explorer and click `fibonacci.asm`. An example is assembled as soon as you open it.

The [manual](docs/manual.md) goes on from here: [Breakpoints](docs/manual.md#breakpoints), [Files kept in the browser](docs/manual.md#files-kept-in-the-browser) and the [Hardware bridge](docs/manual.md#hardware-bridge). The [lab handout](docs/lab-hizli-kullanim.md), in Turkish, covers the same topics briefly.

## Upload to the board

Upload with Chrome or Edge. Uploading needs WebSerial, the browser feature that lets a web page use a serial port. In a browser without WebSerial, the **Device** and **Upload and Run** buttons stay grey.

1. Connect the board to the computer with a USB to RS-232 converter. The converter's driver must be installed.
2. Click **Device** in the top bar, and choose the converter's port in the browser's list. A terminal opens under the editor. While the board is connected, the Debug panel is locked, because the board does not send its registers or memory to the page.
3. Press **PAT RESET** on the board, and wait for a new `PAT:` line in the terminal. `PAT:` is the prompt of the monitor. The monitor is the small program in the board's ROM, not a screen. Its prompt shows that it waits for a command.
4. Click **Upload and Run**. The page assembles the code in the editor and writes the bytes into the board's memory with the monitor's `C` command (change memory). Then it starts the program with the `G` command (Go). After a program that ends with EXIT, the terminal shows `=== SUCCESS ===`.

Press PAT RESET before every upload. The lab handout and the [hardware guide](docs/hardware-guide.md) tell the rest: what each message in the terminal means, the error codes, and what to do when the board does not answer.

## Run it on your own computer

You do not need this for the lab: the live site has everything. To run your own copy, you need git and Python 3:

```bash
git clone https://github.com/natozenbilek/workbench86.git
cd workbench86
python3 -m http.server 8000
```

Then open <http://localhost:8000> in Chrome or Edge. Any other static web server works too.

Do not open `index.html` with a double click. The address then starts with `file://`, and two things do not work. The browser does not let the page load the examples, so the four example folders in the Explorer (`assignments`, `demos`, `hardware` and `scripts`) stay empty; only the built-in samples under `languages` open. Uploading does not work either, because WebSerial needs a secure context: a page from an `https://` address or from `localhost`.

Each address keeps its own files. The files you made on the live site do not appear at `localhost`, and the files you make at `localhost` do not appear on the live site.

## Documentation

- [docs/manual.md](docs/manual.md): everything the page does, and how: files, the editor, the debugger and its steps, the ports, the upload, the transpiler, the grader, the keyboard shortcuts and the tests.
- The How to use page: 57 slides in Turkish and English, from working in the simulator to the board's error codes. Open it from How to use in the ⋮ menu of the top bar, or at <https://natozenbilek.github.io/workbench86/howto/>.
- [docs/hardware-guide.md](docs/hardware-guide.md): connecting the board, uploading and what to do when it goes wrong.
- [docs/lab-hizli-kullanim.md](docs/lab-hizli-kullanim.md): the lab handout, in Turkish.
- [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md): what is still open, or not yet seen on a board.
- [CHANGELOG.md](CHANGELOG.md): what changed in each version.
- [tests/README.md](tests/README.md) and [grader/README.md](grader/README.md): the tests, and grading on the teacher's computer.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). A security problem is reported privately, not in an issue: see [SECURITY.md](SECURITY.md).

## Acknowledgements

workbench86 was built for the Microprocessors laboratory (BBM436) in the Department of Computer Engineering at Hacettepe University. My thanks to Assoc. Prof. Dr. Harun Artuner, who teaches the course, for setting the problem and for his guidance while I worked on it. The design and the implementation are my own.

The ideas of stepping by the program's calls, loops and marked regions, and of the net effect of a step, are Cyrus Omar's (University of Michigan). The 80286 results of `DAA`, `DAS`, `AAA` and `AAS` were checked against the SingleStepTests records of a real 80286.

The port map, the INT 28H call set and the C command upload protocol were reconstructed by observing the board's own ROM monitor. The Intel 8086 user's manual and the Intel 8256 MUART datasheet were the reference for the instruction and peripheral semantics.

## License

Copyright (C) 2025-2026 Nezih Arhan Tözenbilek. workbench86 is free software under the GNU Affero General Public License, version 3 only (AGPL-3.0-only); see [LICENSE](LICENSE). Every public commit up to 17 November 2026 was released under the MIT License and remains available under it. For uses the AGPL does not allow, such as a closed-source product or service, a commercial license is available from the author: <https://github.com/natozenbilek>.

The fonts bundled in `fonts/`, Atkinson Hyperlegible Next and JetBrains Mono, are under the SIL Open Font License 1.1 and have no Reserved Font Name; see [fonts/FONTS.md](fonts/FONTS.md).

The DIGIAC 2000 is made by LJ Technical Systems (LJ Create). workbench86 is not made, endorsed or supported by them; their product names are used only to say which trainer it works with.
