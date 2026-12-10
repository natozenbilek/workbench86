; PA09, made wrong on purpose: SI starts at 0FFFH, one byte before the
; string, so what is copied starts with the byte at 0FFFH.
        ORG     0200H

        MOV     SI,0FFFH
        MOV     DI,2000H
COPY:   MOV     AL,[SI]
        MOV     [DI],AL
        INC     SI
        INC     DI
        CMP     AL,00H
        JNE     COPY

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
