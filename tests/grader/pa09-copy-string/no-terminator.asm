; PA09, made wrong on purpose: the 0 is looked for between the read and the
; write, so the loop ends without writing the 0: the copy has no end.
        ORG     0200H

        MOV     SI,1000H
        MOV     DI,2000H
COPY:   MOV     AL,[SI]
        CMP     AL,00H
        JE      FINISH
        MOV     [DI],AL
        INC     SI
        INC     DI
        JMP     COPY

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
