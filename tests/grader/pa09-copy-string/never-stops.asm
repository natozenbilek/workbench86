; PA09, made wrong on purpose: the loop jumps back after every byte and
; never looks for the 0, so it does not end.
        ORG     0200H

        MOV     SI,1000H
        MOV     DI,2000H
COPY:   MOV     AL,[SI]
        MOV     [DI],AL
        INC     SI
        INC     DI
        JMP     COPY

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
