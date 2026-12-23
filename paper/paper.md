---
title: 'workbench86: a browser-based development environment with reverse debugging for an 8086 microprocessors lab'
tags:
  - JavaScript
  - 8086
  - assembly language
  - computer architecture education
  - simulator
  - reverse debugging
  - WebSerial
authors:
  - name: Nezih Arhan Tözenbilek
    orcid: 0009-0007-8412-9870
    affiliation: 1
  - name: Harun Artuner
    orcid: 0000-0002-6044-379X
    affiliation: 1
affiliations:
  - name: Department of Computer Engineering, Hacettepe University, Ankara, Türkiye
    index: 1
date: 17 November 2026
bibliography: paper.bib
---

# Summary

workbench86 is an open-source development environment for the DIGIAC 2000 microprocessor training system with its 80286 CPU card, the board used in the Microprocessors Lab of the Department of Computer Engineering at Hacettepe University. It runs in the browser. Students write 8086 real-mode assembly, assemble it, run it in a simulator whose debugger steps backwards as well as forwards, watch the trainer's I/O ports and peripherals react, and upload the assembled bytes to the physical board over WebSerial. The byte stream that the simulator executes is the byte stream that the upload sends, so the simulator is where a program is made correct before it goes to hardware.

The tool is a single page application with no build step, no backend and no framework: about 18.5 thousand lines of JavaScript in 63 files, released under the GNU Affero General Public License, version 3 only (AGPL-3.0-only). A headless test harness checks the engine against hand-computed 8086 results and flags, keeps a regression test for every fixed defect, and assembles and runs the whole example corpus.

# Statement of need

The lab's toolchain for this board is Merlin, the command line assembler that ships with it, and the board's ROM monitor, which provides a set of system calls through INT 28H. The workflow gives students no view of the machine while a program runs: there is no register or memory display, no way to go back one instruction after missing what happened, and no way to try a program without a physical board, which in practice means waiting for the next lab session.

Other instruction sets have educational simulators that make the machine visible, for example MARS for MIPS [@vollmar2006mars] and recent web-based simulators for RISC-V [@canoresa2026creatorsail; @giorgi2026freess]. Stepping backwards is also established in teaching tools. The simulator of MCU 8051 IDE, an open-source environment for 8051 microcontrollers, has been able to step back since 2007 [@osmera2014mcu8051ide]. Venus, the RISC-V simulator of Berkeley's CS 61C course, has single-step debugging with undo [@venus61c], and Saturn, an environment for teaching MIPS assembly [@engels2025saturn], can rewind a program's execution. ASM Visualizer [@newhall2025asmvisualizer] steps forward and backward through x86, x86-64 and ARM64 programs, and the C/x86 Emulator [@abuaitah2026cx86] does the same for x86-64 code generated from C. None of these tools targets the 8086. emu8086, a commercial 8086 development environment, has stepped backwards since at least 2006 and lets programs drive virtual devices through I/O ports [@emu8086faq], but neither it nor the general 8086 emulators reproduce this trainer's monitor calls, port map and peripherals, and none of them programs the board. workbench86 fills that gap without changing the lab's conventions: a program written against the lab's `PATCALLS.INC` include file assembles unchanged, so existing lab material keeps working, and the same program can be stepped in the simulator and then run on the board.

# Features

- **Assembler.** Intel syntax with `ORG`, `EQU`, `DB`, `DW`, `END` and `INCLUDE PATCALLS.INC`, all 8086 addressing modes with segment overrides and size qualifiers, and repeated encoding passes until no label address moves, so forward references that shorten an instruction settle instead of producing a wrong offset.
- **Simulator.** 8086 real mode with a 1 MB memory image, the full register file and flags, including AF and OF, string instructions with repeat prefixes, and interrupts from a modelled interrupt controller. The trainer's applications module is modelled as well: LEDs, a DC motor with an optical encoder, an ADC and a DAC, an ultrasonic pair, an optical link and a piezo sounder.
- **Exact reverse debugging.** Before each step the engine captures the registers, the port array, the peripheral state and the interrupt state, and attaches a memory undo journal that records the byte at an address before its first write since the previous snapshot, one entry per address. Undoing a step replays that journal, so memory returns byte for byte; the history is 500 steps deep.
- **Upload to the board.** The assembled bytes are sent to the board's monitor over WebSerial in Chrome and Edge. Every failure the page can detect carries a short code (for example `U01` or `C04`) that the lab guide explains, so a report from the lab says where an upload stopped.
- **Files.** Students' files are kept in the browser, can be linked to a folder on their computer, and can be backed up as a single zip archive.

# Use in teaching

The first author built the first versions in spring 2026 while taking the course, testing them on the lab's boards, and released the tool publicly in August 2026. In the fall 2026 semester the 89 students of the Microprocessors Lab use workbench86 in the weekly lab sessions, which the first author runs as a volunteer course assistant.

Use in the lab shaped the tool. In the first lab week of October, students connected their own laptops to the boards and uploads stopped after the monitor's prompt: a segment prefix added during board testing in April had been lost when the code was split into modules, and the release of 10 October restored it. In the second week many groups could not open the serial port at all; the cause was clone USB-to-serial adapters with the Prolific PL2303 chip, which the current Windows driver rejects. The page now recognises this adapter and explains which driver to install. Other reports led to the error codes and the lab guide, to locking the simulator panel while a board is connected because students took it for the board's state, and to keeping files across page reloads. Each release documents the classroom observation behind a change in its changelog.

# Acknowledgements

The authors thank the students of the Microprocessors Lab who reported bugs.

# References
