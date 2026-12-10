; PA10, made wrong on purpose: the steps are right, but ORG 2400H puts the
; program's first instruction on the byte the answer goes to.
        ORG     2400H

        MOV     AL,[2300H]
        CMP     AL,7FH
        JE      EQUAL
        JB      LESS
        MOV     DL,0FEH         ; greater
        JMP     STORE
EQUAL:  MOV     DL,0AAH
        JMP     STORE
LESS:   MOV     DL,01H
STORE:  MOV     [2400H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
