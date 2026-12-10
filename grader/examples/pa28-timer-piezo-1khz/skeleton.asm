; PA28: Every interrupt of Timer 1 (INT 25H) changes the piezo line (Port 1, bit 5).
        INCLUDE PATCALLS.INC

        ORG     0300H
        ; your code here: Timer 1 and the INT 25H vector (with interrupts
        ; off while you set them), the piezo line as an output, low; then
        ; interrupts on, and wait with HLT, one change of the line for each
        ; interrupt.

        MOV     AH,EXIT         ; return to the monitor
        INT     28H

        ORG     0400H
        ; the handler: your code here
        IRET
