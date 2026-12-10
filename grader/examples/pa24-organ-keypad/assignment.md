# PA24: An organ on the keypad

Turn the keypad into a small organ: when a key from 1 to 8 is pressed, play its note once on the piezo (Port 1, bit 5, mask 20H; set that bit as an output in `UPORT1CTL` first, or nothing you write reaches the piezo). The eight keys climb one octave in the steps of a major scale; the table names them C4 to C5. Keys outside 1 to 8 change nothing, with two exceptions: 0 and ESC stop the program.

| Key | Note | Count for half a period | Periods |
|---|---|---|---|
| 1 | C4 | 900 | 65 |
| 2 | D4 | 800 | 73 |
| 3 | E4 | 710 | 82 |
| 4 | F4 | 675 | 87 |
| 5 | G4 | 600 | 98 |
| 6 | A4 | 535 | 109 |
| 7 | B4 | 475 | 123 |
| 8 | C5 | 450 | 130 |

- A note is a number of periods (the last column). In each period, put the piezo's line high, wait half a period, put it low, and wait the same again.
- For each wait, load `CX` with the count from the table and run a `NOP` followed by a `LOOP` back to it. One round of that pair takes 12 clocks, 1.5 µs at 8 MHz, so a count of 900 waits 1.35 ms. Each count is 900 × 262 divided by the note's frequency in whole hertz (262 for C4, 330 for E4), rounded down to a multiple of 5, so the notes keep the steps of the scale. At this timing, though, the whole scale sounds about six semitones higher than those names: key 1 is near 370 Hz. Count × periods is close to 58,500 for every key, so each note sounds for about 175 ms.
- Keep the piezo's line low except while a note plays: at the start, in the gaps between notes, and after the program has stopped.
- The keys come from the monitor's `GETIN` call (`AH` = `GETIN`, then `INT 28H`): `AL` holds the key's ASCII code, or 0FFH if no key has come. A key pressed during a note waits until you call `GETIN` again.
- `skeleton.asm` is your starting point: its `ORG 0800H` must not change.
- During the test, keys arrive at fixed moments while the piezo's line is recorded. Between a key and the line's first change, at most 20 ms may pass; after that, each half period may differ from the teacher's solution's by no more than 5%, a margin smaller than one semitone (about 6%).
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
