; PA19: Read the pot (ADC) and give its value to the motor (DAC), over and over.
        INCLUDE PATCALLS.INC
        ORG     0700H

ROUND:
        ; your code here: one reading of the pot, then one write to the DAC

        JMP     ROUND           ; and again, for ever
