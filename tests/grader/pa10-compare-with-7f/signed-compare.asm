; PA10, made wrong on purpose: JL, a signed jump, where JB belongs. Signed,
; 80H..FFH are negative, so they count as less than 7FH and get 01H.
        ORG     0400H

        MOV     AL,[2300H]
        CMP     AL,7FH
        JE      EQUAL
        JL      LESS
        MOV     DL,0FEH         ; greater
        JMP     STORE
EQUAL:  MOV     DL,0AAH
        JMP     STORE
LESS:   MOV     DL,01H
STORE:  MOV     [2400H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
