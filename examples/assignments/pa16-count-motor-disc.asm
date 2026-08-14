; PA16: Count + motor disc
; Counts up on MUART Port 2 (LEDs and motor DAC), one step about every
; 410 ms (8 MHz), for ever. Before each step it waits while the motor
; disc sensor (DSC, Port 1 bit 4) reads 1.
        ORG     0600H
        INCLUDE PATCALLS.INC

        MOV     AL,00H          ; all Port 1 lines are inputs
        OUT     UPORT1CTL,AL
        MOV     AL,03H          ; Port 2 in output mode: it feeds the DAC
        OUT     UMODEREG,AL
        MOV     BL,00H          ; BL holds the count
        MOV     AL,BL
        OUT     UPORT2,AL

DISC:   IN      AL,UPORT1       ; wait while DSC reads 1
        TEST    AL,10H
        JNZ     DISC
        INC     BL              ; next count (FFH wraps to 00H)
        MOV     AL,BL
        OUT     UPORT2,AL
        CALL    DELAY
        JMP     DISC

; DELAY: about 409.6 ms at 8 MHz, as 40 rounds of an inner loop of
; 8192 LOOPs (each LOOP back to itself takes 10 clocks).
; Changes CX and DX.
DELAY:  MOV     DX,40
D_OUT:  MOV     CX,8192
D_IN:   LOOP    D_IN
        DEC     DX
        JNZ     D_OUT
        RET
