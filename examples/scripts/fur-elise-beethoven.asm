; Fur Elise, by Ludwig van Beethoven (1810): the opening part, played twice
; A minor, one voice (the right hand). The work is in the public domain; these
; notes were written down for workbench86 from the melody itself, not copied
; from a published edition.
; DigiAC2000 piezo toggle: all UPORT1 bits
;
; PLAY: SI=half-period delay, DI=cycle count
; C4=900 E4=710 G#4=570 A4=535 B4=475 C5=450 D5=400 D#5=380 E5=360
;   C4 to C5 as in pa24-organ-keypad.asm, the others 900 x 262 / Hz
;   in steps of 5
;   The names give the steps: at 8 MHz every note sounds about six
;   semitones higher (the board's clock is not confirmed yet).
; Duration: s=sixteenth e=eighth q.=dotted quarter, R=rest
;   DI x SI = 40000 per sixteenth
; Two notes of the same pitch in a row have a 25 ms WTNMS pause between them.
        ORG     0100H
        INCLUDE PATCALLS.INC

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL

        ; === PART A ===
        ; E5(s) D#5(s) E5(s) D#5(s) E5(s) B4(s) D5(s) C5(s) A4(e) R(s) C4(s)
        ; E4(s) A4(s) B4(e) R(s) E4(s) G#4(s) B4(s) C5(e) R(s) E4(s) E5(s)
        ; D#5(s) E5(s) D#5(s) E5(s) B4(s) D5(s) C5(s) A4(e) R(s) C4(s) E4(s)
        ; A4(s) B4(e) R(s) E4(s) C5(s) B4(s) A4(e) R(e)
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,400
        MOV     DI,100
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,535
        MOV     DI,150
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,44
        CALL    PLAY
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,535
        MOV     DI,75
        CALL    PLAY
        MOV     SI,475
        MOV     DI,168
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,570
        MOV     DI,70
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,450
        MOV     DI,178
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,400
        MOV     DI,100
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,535
        MOV     DI,150
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,44
        CALL    PLAY
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,535
        MOV     DI,75
        CALL    PLAY
        MOV     SI,475
        MOV     DI,168
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,535
        MOV     DI,150
        CALL    PLAY
        MOV     BX,340
        MOV     AH,WTNMS
        INT     28H

        ; === PART A AGAIN ===
        ; E5(s) D#5(s) E5(s) D#5(s) E5(s) B4(s) D5(s) C5(s) A4(e) R(s) C4(s)
        ; E4(s) A4(s) B4(e) R(s) E4(s) G#4(s) B4(s) C5(e) R(s) E4(s) E5(s)
        ; D#5(s) E5(s) D#5(s) E5(s) B4(s) D5(s) C5(s) A4(e) R(s) C4(s) E4(s)
        ; A4(s) B4(e) R(s) E4(s) C5(s) B4(s) A4(q.)
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,400
        MOV     DI,100
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,535
        MOV     DI,150
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,44
        CALL    PLAY
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,535
        MOV     DI,75
        CALL    PLAY
        MOV     SI,475
        MOV     DI,168
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,570
        MOV     DI,70
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,450
        MOV     DI,178
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,380
        MOV     DI,105
        CALL    PLAY
        MOV     SI,360
        MOV     DI,111
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,400
        MOV     DI,100
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,535
        MOV     DI,150
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,900
        MOV     DI,44
        CALL    PLAY
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,535
        MOV     DI,75
        CALL    PLAY
        MOV     SI,475
        MOV     DI,168
        CALL    PLAY
        MOV     BX,170
        MOV     AH,WTNMS
        INT     28H
        MOV     SI,710
        MOV     DI,56
        CALL    PLAY
        MOV     SI,450
        MOV     DI,89
        CALL    PLAY
        MOV     SI,475
        MOV     DI,84
        CALL    PLAY
        MOV     SI,535
        MOV     DI,449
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
