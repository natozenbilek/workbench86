; PA12, made wrong on purpose: the mask and the compare use 0F0H, so it is
; bits 4 to 7 that are tested, not bits 0 to 3.
        ORG     0300H

        MOV     AL,[1200H]
        AND     AL,0F0H
        MOV     DL,0F0H
        CMP     AL,0F0H
        JNE     STORE
        MOV     DL,77H
STORE:  MOV     [1300H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
