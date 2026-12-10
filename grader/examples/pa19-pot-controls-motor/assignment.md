# PA19: The potentiometer sets the motor's speed

Make the motor's speed track the potentiometer: in an endless loop, take the pot's value from the ADC and hand it to the DAC, which drives the motor.

- Port 1 has three ADC lines: WR on bit 1, BSY on bit 2 and RD on bit 3. Make WR and RD outputs in `UPORT1CTL`, and leave BSY an input. Port 2 is shared by the ADC and the DAC, and `UMODEREG` decides who uses it: with 00H the ADC, with 03H the DAC. Before reading the pot, set `UMODEREG` to 00H. Start a conversion by pulling WR low and then high. Poll BSY on Port 1 until it reads 1. Then pull RD low; Port 2 now holds the pot's value. For the motor, set `UMODEREG` to 03H, then write the pot's value to Port 2.
- Start reading the pot at once. The first value (80H, where the pot starts) must reach the DAC within about 1 ms of the start, so a long setup or a wait before the loop fails the test.
- `skeleton.asm` is your starting point: its `ORG 0700H` must not change. The program never stops on its own.
- Every change of the DAC's value is recorded while the pot, which starts at 80H, moves at preset moments during the test. Those changes must equal the teacher's solution's, in the same order, and each new pot position's value must appear at the DAC within 30 ms.
- Give AX to DX, BP, SI and DI a value before your program reads them, and set any flag, such as CF, before your program relies on it. Each trial runs first with these registers and the status flags at 0. A program that passes the first run gets a second run in which they hold random values. The loader sets SP, the segment registers, DF, IF and TF the same way each time, with DS pointing at your data.
