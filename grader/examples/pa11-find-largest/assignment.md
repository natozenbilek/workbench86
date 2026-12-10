# PA11: Find the largest of three words

Find the highest unsigned value among the words at `2500H`, `2600H` and `2700H`, and store it, as a word, at `2800H`.

- `skeleton.asm` is your starting point: its `ORG 0500H` and its three `FINISH` lines must not change.
- Equal words are possible: two of them, or even all three, may match.
- No byte starts at 0 for you: until your program writes a byte, its value is unknown, so store every result yourself.
- The test checks the word at `2800H` alone, over many different sets of three words.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
