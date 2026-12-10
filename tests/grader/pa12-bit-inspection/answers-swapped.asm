; PA12, made wrong on purpose: the two answers are swapped, 77H when a bit
; is 0 and 0F0H when all four are 1.
        ORG     0300H

        MOV     AL,[1200H]
        AND     AL,0FH
        MOV     DL,77H
        CMP     AL,0FH
        JNE     STORE
        MOV     DL,0F0H
STORE:  MOV     [1300H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
