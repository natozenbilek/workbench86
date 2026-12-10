# PA10: Compare with 7FH

Read the byte at `2300H` as an unsigned number and see how it compares with `7FH`; then put a single byte at `2400H`, as the table shows:

| Value at 2300H | Byte for 2400H |
|---|---|
| equal to 7FH | `0AAH` |
| less than 7FH | `01H` |
| greater than 7FH | `0FEH` |

- `skeleton.asm` is your starting point: its `ORG 0400H` and its three `FINISH` lines must not change.
- No byte starts at 0 for you: until your program writes a byte, its value is unknown, so store every result yourself.
- The test checks `2400H` alone, over a wide range of values placed at `2300H`.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
