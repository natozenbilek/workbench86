; PA09, made wrong on purpose: stops before writing the 0, as in
; no-terminator, and counts on 64 zero bytes of its own at 2000H (DB).
; The output is filled before every run, so those zeros are not there.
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

        ORG     2000H
DEST    DB      64 DUP(0)       ; "already zero, so the end is there"
