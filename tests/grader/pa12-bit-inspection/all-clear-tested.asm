; PA12, made wrong on purpose: it asks whether bits 0 to 3 are all 0 (TEST
; and JZ), not whether any of them is: 0F0H only for a low half of 0, 77H
; for every other byte.
        ORG     0300H

        MOV     AL,[1200H]
        MOV     DL,0F0H
        TEST    AL,0FH
        JZ      STORE
        MOV     DL,77H
STORE:  MOV     [1300H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
