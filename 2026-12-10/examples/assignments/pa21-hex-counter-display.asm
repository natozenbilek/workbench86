; PA21: Hex counter display
; Shows a counter on the display as two hex digits, from 00 and one
; higher every second (one WTNMS wait of 1000 ms), for ever.
        ORG     0600H
        INCLUDE PATCALLS.INC

        MOV     AH,CLRSCR
        INT     28H
        MOV     DL,00H          ; DL holds the counter

        ; On the board INT 28H may change registers, DX above all, so the
        ; counter waits on the stack while the monitor calls run.
SHOW:   PUSH    DX
        MOV     AL,DL           ; two hex digits of the counter
        MOV     AH,WRBYTE
        INT     28H
        MOV     BX,1000         ; wait one second
        MOV     AH,WTNMS
        INT     28H
        MOV     AH,CLRSCR
        INT     28H
        POP     DX              ; the counter back, unchanged
        INC     DL              ; FFH + 1 gives 00H
        JMP     SHOW
