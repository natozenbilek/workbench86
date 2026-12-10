; PA10, right another way: subtract 7FH and look at the result. Zero is
; equal; a borrow (CF) is less; anything else is greater. The MOVs between
; the SUB and the jumps leave the flags as SUB set them.
        ORG     0400H

        MOV     DL,0AAH         ; equal, unless the tests below say otherwise
        MOV     AL,[2300H]
        SUB     AL,7FH
        JZ      STORE
        MOV     DL,01H          ; less, if 7FH did not fit
        JB      STORE
        MOV     DL,0FEH         ; greater
STORE:  MOV     [2400H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
