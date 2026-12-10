; PA24: Organ / piano (keypad)
; Keys 1 to 8 play the notes C4 to C5 on the piezo, one note of about
; 175 ms per key, by switching the Port 1 lines with timed delay loops.
; Key 0 or ESC turns the lines off and ends the program.
        ORG     0800H
        INCLUDE PATCALLS.INC

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL    ; all eight Port 1 lines are outputs
        MOV     AL,00H
        OUT     UPORT1,AL       ; the piezo line starts low

        ; Wait for a key. GETIN gives FFH when none is waiting.
KEY:    MOV     AH,GETIN
        INT     28H
        CMP     AL,'0'
        JE      DONE
        CMP     AL,1BH          ; ESC
        JE      DONE
        CMP     AL,'1'
        JB      KEY             ; below '1': not a note
        CMP     AL,'8'
        JA      KEY             ; above '8' (FFH too): not a note

        ; Key '1'..'8' -> entry 0..7 of NOTES, 4 bytes an entry
        SUB     AL,'1'
        MOV     BL,AL
        MOV     BH,0
        SHL     BX,1
        SHL     BX,1
        MOV     SI,[BX+NOTES]   ; half period: delay count
        MOV     DI,[BX+NOTES+2] ; number of periods
        CALL    PLAY
        JMP     KEY

DONE:   MOV     AL,00H
        OUT     UPORT1,AL       ; lines low before leaving
        MOV     AH,EXIT
        INT     28H

; ---- PLAY: the note routine of the songs in examples/scripts ----
; SI = half period (delay count, sets the pitch)
; DI = number of periods (sets the length)
; Each period: lines high, wait, lines low, wait. One pass of NOP and
; LOOP costs 12 clocks, so a count of 900 is 1.35 ms at 8 MHz.
; The table below names the notes by their steps: at 8 MHz the whole
; scale sounds about six semitones higher (key 1 near 370 Hz). The
; board's clock is not confirmed yet.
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

; Each entry: the half period count, then the periods. Multiplied, the two
; give close to 58,500 for each note, so the notes are all of nearly one length.
NOTES   DW      900,65          ; key 1: C4
        DW      800,73          ; key 2: D4
        DW      710,82          ; key 3: E4
        DW      675,87          ; key 4: F4
        DW      600,98          ; key 5: G4
        DW      535,109         ; key 6: A4
        DW      475,123         ; key 7: B4
        DW      450,130         ; key 8: C5
