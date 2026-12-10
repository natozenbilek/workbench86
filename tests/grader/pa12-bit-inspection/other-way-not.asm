; PA12, right another way: after NOT, bits 0 to 3 are all 0 exactly when
; they were all 1. 77H is written first and replaced with 0F0H when one of
; them was 0; only the last byte written to 1300H counts.
        ORG     0300H

        MOV     AL,[1200H]
        NOT     AL
        MOV     BYTE PTR [1300H],77H
        TEST    AL,0FH
        JZ      FINISH
        MOV     BYTE PTR [1300H],0F0H

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
