# PA28: The timer drives the piezo

Let Timer 1 of the MUART interrupt the processor again and again, and change the piezo's line once for every interrupt; on the board this makes a 1 kHz tone. The piezo's line is Port 1 (`UPORT1`, 90H), bit 5, mask 20H.

- Timer 1's request comes to the 8259 on IR5, as `INT 25H`. Its vector is two words: the offset at 0000:0094H and the segment at 0000:0096H. Both are 0 when your program is loaded, so fill them in yourself: offset 0400H, where your handler is, and segment 0080H, the one your program is loaded into.
- The MUART takes three values: 02H in `UCRREG1` (the timer's clock), 08H in `UTIMER1` (Timer 1's count) and 01H in `UIRQEN` (Timer 1 may interrupt).
- Do all of this with interrupts off (`CLI`). Make bit 5 of Port 1 an output (20H in `UPORT1CTL`) and put the line low. Only then turn interrupts on with `STI`: a `HLT` reached with interrupts off stops the program.
- The main program then waits in a `HLT` loop and flips the line after each interrupt, so it goes high, low, high and so on.
- Timer 1 runs down once and then stops, so the handler sets it going again each time: it reads `UIRQADR` to acknowledge the MUART, writes 08H to `UTIMER1` and 01H to `UIRQEN` once more, and tells the 8259 the interrupt is over by writing 20H to port 40H (`PIC0`; 65H, the end of interrupt for level 5 only, also works) before `IRET`. Without that write the 8259 keeps IR5 in service and lets no further timer interrupt through. Save every register the handler changes and restore it before `IRET`.
- Leave the 8259's mask (port 42H) alone: a 1 bit there shuts off the level it stands for.
- `skeleton.asm` is your starting point: its `ORG 0300H` (main program) and `ORG 0400H` (handler) must not change. The program never stops on its own.
- The test watches the piezo's line from the start and compares its first 20 changes with those of the teacher's solution. Before change 1 it must sit low; the first takes it high (20H), the next low (00H), and so on.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
