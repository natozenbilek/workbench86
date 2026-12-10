# PA04: Add four bytes

Four bytes sit at `4000H` to `4003H`. Put their total into the single byte at `4004H`; when it is larger than FFH, store only its low eight bits.

- `skeleton.asm` is your starting point: its `ORG 0200H` and its three `FINISH` lines, the exit to the monitor, must not change.
- No byte starts at 0 for you: until your program writes a byte, its value is unknown, so store every result yourself.
- Many different sets of four bytes are tried. For each, the test reads the sum at `4004H` and also requires `4005H` and `4006H` to keep what they held before. Those three bytes are all it looks at, so use whichever registers you like.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
