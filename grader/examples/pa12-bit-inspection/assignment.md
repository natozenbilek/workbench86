# PA12: Bit inspection

Check the low four bits of the value stored at `1200H` (bits 0 to 3). When all four are 1, put `77H` at `1300H`; when at least one of them is 0, put `0F0H` there instead.

- `skeleton.asm` is your starting point: its `ORG 0300H` and its three `FINISH` lines must not change.
- Whatever bits 4 to 7 hold, the answer stays the same.
- No byte starts at 0 for you: until your program writes a byte, its value is unknown, so store every result yourself.
- The test checks `1300H` alone, over a wide range of values placed at `1200H`.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
