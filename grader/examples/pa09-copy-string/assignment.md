# PA09: Copy a string

At `1000H` there is a string closed by a 0 byte. Make a copy of it at `2000H`, including that final 0.

- `skeleton.asm` is your starting point: its `ORG 0200H` and its three `FINISH` lines must not change.
- The string's length is between 0 and 40 characters; an empty string is just its closing 0 byte.
- No byte starts at 0 for you: until your program writes a byte, its value is unknown, so store every result yourself.
- Many different strings are tried. Each time, the bytes from `2000H` through the copied 0 must match the string, and the four bytes after that 0 must keep the values they had. No other memory takes part in the check.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
