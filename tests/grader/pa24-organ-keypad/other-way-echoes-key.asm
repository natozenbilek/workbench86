; PA24, right another way: a * is shown on the display before every note, so
; each note starts a little later than with the solution.
        ORG     0800H
        INCLUDE PATCALLS.INC

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL    ; Port 1: all outputs
        MOV     AL,00H
        OUT     UPORT1,AL       ; piezo line low

KEY:    MOV     AH,GETIN        ; AL = key, 0FFH if none
        INT     28H
        CMP     AL,'0'
        JE      DONE
        CMP     AL,1BH          ; ESC
        JE      DONE
        CMP     AL,'1'
        JB      KEY
        CMP     AL,'8'
        JA      KEY
        PUSH    AX              ; keep the key
        MOV     AL,'*'
        MOV     AH,WRCHAR       ; show a * for every note
        INT     28H
        POP     AX

        SUB     AL,'1'          ; entry 0..7
        MOV     BL,AL
        MOV     BH,0
        SHL     BX,1
        SHL     BX,1            ; 4 bytes an entry
        MOV     SI,[BX+NOTES]   ; half period count
        MOV     DI,[BX+NOTES+2] ; periods
        CALL    PLAY
        JMP     KEY

DONE:   MOV     AL,00H
        OUT     UPORT1,AL
        MOV     AH,EXIT
        INT     28H

; PLAY: DI periods; each is lines high, SI rounds of NOP and LOOP, lines low,
; SI rounds again.
PLAY:   MOV     AL,0FFH
        OUT     UPORT1,AL
        MOV     CX,SI
PL1:    NOP
        LOOP    PL1
        MOV     AL,00H
        OUT     UPORT1,AL
        MOV     CX,SI
PL2:    NOP
        LOOP    PL2
        DEC     DI
        JNZ     PLAY
        RET

; Half period count, periods (keys 1 to 8: C4 D4 E4 F4 G4 A4 B4 C5)
NOTES   DW      900,65
        DW      800,73
        DW      710,82
        DW      675,87
        DW      600,98
        DW      535,109
        DW      475,123
        DW      450,130
