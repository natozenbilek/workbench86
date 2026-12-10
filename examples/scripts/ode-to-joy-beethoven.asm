; Ode to Joy, from Symphony No. 9 by Ludwig van Beethoven (1824)
; Melody in C major, ~140 BPM. The work is in the public domain; these notes
; were written down for workbench86 from the melody itself, not copied from
; a published edition.
; DigiAC2000 piezo toggle: all UPORT1 bits
;
; PLAY: SI=half-period delay, DI=cycle count
; G3=1205 C4=900 D4=800 E4=710 F4=675 G4=600
;   C4 to C5 as in pa24-organ-keypad.asm, the others 900 x 262 / Hz
;   in steps of 5
;   The names give the steps: at 8 MHz every note sounds about six
;   semitones higher (the board's clock is not confirmed yet).
; Duration: e=eighth q=quarter q.=dotted quarter h=half
;   DI x SI = 50000 per eighth
; Two notes of the same pitch in a row have a 25 ms WTNMS pause between them.
        ORG     0100H
        INCLUDE PATCALLS.INC

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL

        ; === PHRASE 1 ===
        ; E4(q) E4(q) F4(q) G4(q) G4(q) F4(q) E4(q) D4(q) C4(q) C4(q) D4(q)
        ; E4(q) E4(q.) D4(e) D4(h)
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,211
        CALL    PLAY
        MOV     SI,800
        MOV     DI,62
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,800
        MOV     DI,250
        CALL    PLAY

        ; === PHRASE 2 ===
        ; E4(q) E4(q) F4(q) G4(q) G4(q) F4(q) E4(q) D4(q) C4(q) C4(q) D4(q)
        ; E4(q) D4(q.) C4(e) C4(h)
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,188
        CALL    PLAY
        MOV     SI,900
        MOV     DI,56
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,222
        CALL    PLAY

        ; === PHRASE 3 ===
        ; D4(q) D4(q) E4(q) C4(q) D4(q) E4(e) F4(e) E4(q) C4(q) D4(q) E4(e)
        ; F4(e) E4(q) D4(q) C4(q) D4(q) G3(h)
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,70
        CALL    PLAY
        MOV     SI,675
        MOV     DI,74
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,70
        CALL    PLAY
        MOV     SI,675
        MOV     DI,74
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,1205
        MOV     DI,166
        CALL    PLAY

        ; === PHRASE 4 ===
        ; E4(q) E4(q) F4(q) G4(q) G4(q) F4(q) E4(q) D4(q) C4(q) C4(q) D4(q)
        ; E4(q) D4(q.) C4(e) C4(h)
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,600
        MOV     DI,167
        CALL    PLAY
        MOV     SI,675
        MOV     DI,148
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,111
        CALL    PLAY
        MOV     SI,800
        MOV     DI,125
        CALL    PLAY
        MOV     SI,710
        MOV     DI,141
        CALL    PLAY
        MOV     SI,800
        MOV     DI,188
        CALL    PLAY
        MOV     SI,900
        MOV     DI,56
        CALL    PLAY
        MOV     BX,25
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,222
        CALL    PLAY

        ; === END ===
        MOV     AL,00H
        OUT     UPORT1,AL
        MOV     AH,EXIT
        INT     28H

; ---- PLAY subroutine ----
; SI = half-period delay (loop count, controls frequency)
; DI = number of full cycles (controls duration)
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
