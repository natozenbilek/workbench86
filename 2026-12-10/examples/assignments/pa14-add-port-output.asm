; PA14: Add + Port output
; Adds the bytes at 1000H and 1100H and shows the 8-bit sum on the
; eight Port 1 LEDs of the MUART.
        ORG     0300H
        INCLUDE PATCALLS.INC

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL    ; 1 bits make Port 1 lines outputs
        MOV     AL,[1000H]
        ADD     AL,[1100H]      ; AL = the sum, kept to 8 bits
        OUT     UPORT1,AL       ; the LEDs show AL
        ; The simulator keeps this pattern after EXIT. On a real
        ; board the monitor resets the MUART ports at EXIT, so the
        ; LEDs go off there.

        MOV     BX,0000H
        MOV     AH,EXIT         ; EXIT is 04H in PATCALLS.INC
        INT     USER            ; USER is 28H, the PAT monitor
