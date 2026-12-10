; PA10, made wrong on purpose: the answers for less and greater are swapped
; (0FEH for less, 01H for greater). Equal is right.
        ORG     0400H

        MOV     AL,[2300H]
        CMP     AL,7FH
        JE      EQUAL
        JB      LESS
        MOV     DL,01H          ; greater
        JMP     STORE
EQUAL:  MOV     DL,0AAH
        JMP     STORE
LESS:   MOV     DL,0FEH
STORE:  MOV     [2400H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
