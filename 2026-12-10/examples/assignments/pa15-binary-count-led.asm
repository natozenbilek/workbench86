; PA15: Binary count + LED
; Counts up in binary on the eight LEDs of MUART Port 2, one step about
; every 82 ms (8 MHz), wrapping from FFH back to 00H, for ever.
        ORG     0500H
        INCLUDE PATCALLS.INC

        ; MUART start-up; mode 03H makes Port 2 drive the LEDs
        MOV     AL,0FFH
        OUT     UCRREG1,AL
        OUT     UCRREG2,AL
        OUT     UCRREG3,AL
        MOV     AL,03H
        OUT     UMODEREG,AL

        MOV     BL,00H          ; BL holds the count, shown first as 00H
SHOW:   MOV     AL,BL
        OUT     UPORT2,AL
        CALL    DELAY
        INC     BL              ; FFH + 1 gives 00H: the count wraps
        JMP     SHOW

; DELAY: about 81.9 ms at 8 MHz, as 8 rounds of an inner loop of
; 8192 LOOPs (each LOOP back to itself takes 10 clocks).
; Changes CX and DX.
DELAY:  MOV     DX,8
D_OUT:  MOV     CX,8192
D_IN:   LOOP    D_IN
        DEC     DX
        JNZ     D_OUT
        RET
